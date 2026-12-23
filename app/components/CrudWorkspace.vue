<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { formatDate } from '~/utils/format'

export interface CrudColumn {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  kind?: 'text' | 'badge' | 'progress' | 'sub' | 'mono' | 'number' | 'date'
  subKey?: string
  width?: string
  display?: (row: Record<string, any>) => string | number
  badge?: (row: Record<string, any>) => string
  tone?: (row: Record<string, any>) => 'emerald' | 'amber' | 'rose' | 'violet' | 'blue'
}

export interface CrudField {
  key: string
  label: string
  type?: 'text' | 'email' | 'number' | 'date' | 'textarea' | 'select' | 'checkbox' | 'checkbox-group' | 'password'
  options?: Array<{ value: string | number; label: string }>
  required?: boolean
  placeholder?: string
  hint?: string
  span?: 1 | 2
  min?: number
  max?: number
  step?: number
  hidden?: boolean
}

export interface CrudFilter {
  key: string
  label: string
  options: Array<{ value: string | number; label: string }>
}

export interface CrudStat {
  label: string
  value: string | number
  icon?: string
  tone?: 'emerald' | 'amber' | 'violet' | 'blue' | 'rose' | 'slate'
  hint?: string
  progress?: number
}

type ImportType = 'mapel' | 'kelas' | 'guru' | 'siswa'

const props = withDefaults(
  defineProps<{
    rows: Record<string, any>[]
    columns: CrudColumn[]
    fields?: CrudField[]
    filters?: CrudFilter[]
    stats?: CrudStat[]
    title: string
    subtitle?: string
    eyebrow?: string
    entity?: string
    searchKeys?: string[]
    searchPlaceholder?: string
    addLabel?: string
    printTo?: string
    printLabel?: string
    canAdd?: boolean
    canEdit?: boolean
    canDelete?: boolean
    initial?: Record<string, any>
    pageSize?: number
    emptyTitle?: string
    emptyDescription?: string
    formDescription?: string
    modalSize?: 'md' | 'lg' | 'xl'
    idKey?: string
    persistTable?: string
    extra?: Record<string, any>
    importType?: ImportType
    importLabel?: string
    bulkDelete?: boolean
  }>(),
  {
    entity: 'Data',
    searchKeys: () => ['nama'],
    searchPlaceholder: 'Cari data…',
    addLabel: 'Tambah',
    printLabel: 'Cetak PDF',
    canAdd: true,
    canEdit: true,
    canDelete: true,
    initial: () => ({}),
    pageSize: 0,
    emptyTitle: 'Belum ada data',
    emptyDescription: 'Tambahkan data baru untuk mulai mengisi tabel ini.',
    modalSize: 'lg',
    idKey: 'id',
    extra: () => ({}),
    bulkDelete: false,
  }
)

const emit = defineEmits<{
  (event: 'save', payload: Record<string, any>, row: Record<string, any> | null): void
  (event: 'delete', row: Record<string, any>): void
  (event: 'bulk-delete', rows: Record<string, any>[]): void
  (event: 'row-click', row: Record<string, any>): void
  (event: 'imported'): void
}>()

const toast = useToast()
const { ask } = useConfirm()
const { crud, deleteMany } = useApi()
const { role, refreshData } = useAuth()

const isReadOnly = computed(() => role.value === 'kepala')
const allowAdd = computed(() => props.canAdd && !isReadOnly.value)
const allowEdit = computed(() => props.canEdit && !isReadOnly.value)
const allowDelete = computed(() => props.canDelete && !isReadOnly.value)

const search = ref('')
const filterState = reactive<Record<string, string | number>>({})
const page = ref(1)
const open = ref(false)
const editing = ref<Record<string, any> | null>(null)
const draft = reactive<Record<string, any>>({})
const formRef = ref<HTMLFormElement | null>(null)
const importOpen = ref(false)

for (const filter of props.filters ?? []) filterState[filter.key] = ''

const hasFilters = computed(
  () =>
    !!search.value ||
    Object.values(filterState).some((value) => value !== '' && value !== null && value !== undefined)
)

// Hidden fields tetap ikut dihitung dan dikirim saat simpan, tetapi tidak
// ditampilkan di formulir karena nilainya diisi otomatis oleh slot form-extra.
const visibleFields = computed(() => (props.fields ?? []).filter((field) => !field.hidden))

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return props.rows.filter((row) => {
    if (term) {
      const haystack = props.searchKeys
        .map((key) => String(row[key] ?? ''))
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(term)) return false
    }
    for (const filter of props.filters ?? []) {
      const value = filterState[filter.key]
      if (value !== '' && value !== null && value !== undefined) {
        const rowVal = String(row[filter.key] ?? '')
        const filterVal = String(value)
        const match = rowVal === filterVal || rowVal.split(',').map((s) => s.trim()).includes(filterVal)
        if (!match) return false
      }
    }
    return true
  })
})

const pageCount = computed(() =>
  props.pageSize > 0 ? Math.max(1, Math.ceil(filtered.value.length / props.pageSize)) : 1
)

const visibleRows = computed(() => {
  if (!props.pageSize) return filtered.value
  const start = (page.value - 1) * props.pageSize
  return filtered.value.slice(start, start + props.pageSize)
})

watch([search, filterState, () => props.rows], () => {
  page.value = 1
})

watch(pageCount, (count) => {
  if (page.value > count) page.value = count
})

function resetFilters() {
  search.value = ''
  for (const key of Object.keys(filterState)) filterState[key] = ''
}

function defaultFor(field: CrudField) {
  const initial = props.initial[field.key]
  if (Array.isArray(initial)) return [...initial]
  if (initial !== undefined) return initial
  if (field.type === 'number') return 0
  if (field.type === 'checkbox') return false
  if (field.type === 'checkbox-group') return []
  return ''
}

function defaults() {
  const value: Record<string, any> = {}
  for (const field of props.fields ?? []) value[field.key] = defaultFor(field)
  return value
}

function openAdd() {
  editing.value = null
  const base = defaults()
  Object.keys(draft).forEach((key) => delete draft[key])
  Object.assign(draft, base)
  open.value = true
}

function openEdit(row: Record<string, any>) {
  editing.value = row
  const value: Record<string, any> = {}
  for (const field of props.fields ?? []) {
    const raw = row[field.key]
    if (Array.isArray(raw)) value[field.key] = [...raw]
    else if (raw === undefined || raw === null) value[field.key] = field.type === 'checkbox-group' ? [] : ''
    else value[field.key] = raw
  }
  Object.keys(draft).forEach((key) => delete draft[key])
  Object.assign(draft, value)
  open.value = true
}

async function submit() {
  if (formRef.value && !formRef.value.checkValidity()) {
    formRef.value.reportValidity()
    return
  }
  const payload: Record<string, any> = { ...(props.extra || {}) }
  for (const field of props.fields ?? []) {
    const value = draft[field.key]
    if (field.required && field.type === 'checkbox-group' && (!Array.isArray(value) || !value.length)) {
      toast.error('Lengkapi data', `${field.label} wajib dipilih minimal satu.`)
      return
    }
    payload[field.key] = Array.isArray(value) ? [...value] : value
  }
  if (props.persistTable) {
    try {
      if (editing.value) {
        await crud(props.persistTable, 'update', payload, Number(editing.value[props.idKey]))
      } else {
        await crud(props.persistTable, 'create', payload)
      }
      // `rows` biasanya berupa computed turunan dari data bersama, jadi menambah
      // atau mengubah array di sini tidak memperbarui sumbernya. Muat ulang data
      // dari server agar tabel, statistik, dan halaman lain ikut sinkron.
      await refreshData()
      toast.success(
        editing.value ? `${props.entity} diperbarui` : `${props.entity} ditambahkan`,
        'Data tersimpan.'
      )
      open.value = false
      return
    } catch (e: any) {
      toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
      return
    }
  }
  emit('save', payload, editing.value)
  open.value = false
}

async function remove(row: Record<string, any>) {
  const name = row.nama || row.judul || row.materi || row.program || row.modul || row.label || 'data ini'
  const confirmed = await ask({
    title: `Hapus ${props.entity.toLowerCase()}?`,
    message: `“${String(name)}” akan dihapus dari daftar. Tindakan ini tidak dapat dibatalkan.`,
    confirmLabel: 'Hapus',
    cancelLabel: 'Batal',
    tone: 'danger',
  })
  if (!confirmed) return
  if (props.persistTable) {
    try {
      await crud(props.persistTable, 'delete', {}, Number(row[props.idKey]))
      // Sama seperti simpan: sinkronkan ulang dari server karena `rows` adalah
      // computed turunan, bukan sumber data yang bisa diubah langsung.
      await refreshData()
      toast.success(`${props.entity} dihapus`, 'Perubahan tersimpan.')
      return
    } catch (e: any) {
      toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
      return
    }
  }
  emit('delete', row)
}

const selectable = computed(() => props.bulkDelete && allowDelete)
const selected = ref<Set<number>>(new Set())

// Baris di halaman bisa berupa computed turunan, jadi identitas baris selalu
// dibaca dari idKey milik tabel, bukan dari referensi objek.
function rowId(row: Record<string, any>) {
  return Number(row[props.idKey])
}

function isSelected(row: Record<string, any>) {
  return selected.value.has(rowId(row))
}

function toggleSelect(row: Record<string, any>) {
  const id = rowId(row)
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

const allVisibleSelected = computed(() => {
  const visible = visibleRows.value
  return visible.length > 0 && visible.every((row) => selected.value.has(rowId(row)))
})

const someVisibleSelected = computed(() => {
  const visible = visibleRows.value
  const count = visible.filter((row) => selected.value.has(rowId(row))).length
  return count > 0 && count < visible.length
})

function toggleSelectAllVisible() {
  const next = new Set(selected.value)
  if (allVisibleSelected.value) {
    for (const row of visibleRows.value) next.delete(rowId(row))
  } else {
    for (const row of visibleRows.value) next.add(rowId(row))
  }
  selected.value = next
}

const selectedRows = computed(() =>
  props.rows.filter((row) => selected.value.has(rowId(row)))
)

const selectedCount = computed(() => selectedRows.value.length)

function clearSelection() {
  selected.value = new Set()
}

// Setelah data dimuat ulang dari server, kosongkan pilihan supaya toolbar tidak
// terus menghitung baris yang sudah berubah atau terhapus.
watch(
  () => props.rows,
  () => {
    if (selected.value.size) selected.value = new Set()
  }
)

async function bulkRemove() {
  if (!selectedCount.value) return
  const count = selectedCount.value
  const rowsToDelete = [...selectedRows.value]
  const confirmed = await ask({
    title: `Hapus ${count} ${props.entity.toLowerCase()}?`,
    message: `${count} data terpilih akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
    confirmLabel: `Hapus ${count}`,
    cancelLabel: 'Batal',
    tone: 'danger',
  })
  if (!confirmed) return

  if (props.persistTable) {
    try {
      await deleteMany(
        props.persistTable,
        rowsToDelete.map((row) => rowId(row))
      )
      await refreshData()
      toast.success(`${count} ${props.entity.toLowerCase()} dihapus`, 'Perubahan tersimpan.')
    } catch (e: any) {
      toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
    }
    return
  }

  // Halaman yang memakai data bersama menangani API dan memuat ulang data,
  // lalu watch di atas merapikan pilihan yang sudah terhapus.
  emit('bulk-delete', rowsToDelete)
}

function cellText(column: CrudColumn, row: Record<string, any>) {
  if (column.display) return column.display(row)
  const value = row[column.key]
  if (column.kind === 'date') return formatDate(String(value))
  return value ?? '-'
}

function badgeValue(column: CrudColumn, row: Record<string, any>) {
  return column.badge ? column.badge(row) : String(row[column.key] ?? '-')
}

function progressTone(column: CrudColumn, row: Record<string, any>) {
  if (column.tone) return column.tone(row)
  const value = Number(row[column.key] ?? 0)
  return value >= 80 ? 'emerald' : value >= 60 ? 'amber' : 'rose'
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader :title="title" :subtitle="subtitle" :eyebrow="eyebrow">
      <template #actions>
        <slot name="actions" />
        <button v-if="importType" type="button" class="btn btn-outline" @click="importOpen = true">
          <AppIcon name="file-up" class="h-4 w-4" /> Import Excel
        </button>
        <NuxtLink v-if="printTo" :to="printTo" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> {{ printLabel }}
        </NuxtLink>
        <button v-if="allowAdd && fields?.length" type="button" class="btn btn-primary" @click="openAdd">
          <AppIcon name="plus" class="h-4 w-4" /> {{ addLabel }}
        </button>
      </template>
    </PageHeader>

    <slot name="before" />

    <div v-if="stats?.length" class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard
        v-for="(stat, index) in stats"
        :key="stat.label"
        :label="stat.label"
        :value="stat.value"
        :icon="stat.icon"
        :tone="stat.tone"
        :hint="stat.hint"
        :progress="stat.progress"
      />
    </div>

    <slot name="between" />

    <section class="card min-w-0 overflow-hidden">
      <div class="space-y-3 border-b border-slate-100 p-4">
        <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div class="relative min-w-0 flex-1">
            <span class="pointer-events-none absolute inset-y-0 left-0 grid w-9 place-items-center text-slate-600">
              <AppIcon name="search" class="h-4 w-4" />
            </span>
            <label class="visually-hidden" for="crud-search">Cari data</label>
            <input
              id="crud-search"
              v-model="search"
              type="search"
              class="form-input pl-9"
              :placeholder="searchPlaceholder"
            />
          </div>

          <div
            v-if="filters?.length"
            class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center"
          >
            <div v-for="filter in filters" :key="filter.key" class="min-w-0">
              <label class="visually-hidden" :for="`filter-${filter.key}`">{{ filter.label }}</label>
              <select
                :id="`filter-${filter.key}`"
                v-model="filterState[filter.key]"
                class="form-select py-1.5 text-xs sm:w-auto"
              >
                <option value="">{{ filter.label }}</option>
                <option v-for="option in filter.options" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </div>
            <button
              v-if="hasFilters"
              type="button"
              class="btn btn-ghost btn-sm"
              @click="resetFilters"
            >
              <AppIcon name="undo-2" class="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>
            Menampilkan <strong class="text-slate-600">{{ filtered.length }}</strong> dari
            {{ rows.length }} data
          </span>
          <slot name="table-actions" />
        </div>
      </div>

      <div
        v-if="selectable && selectedCount"
        class="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 bg-rose-50/70 px-4 py-2.5"
      >
        <p class="text-xs font-semibold text-rose-800" aria-live="polite">
          {{ selectedCount }} {{ entity.toLowerCase() }} dipilih
        </p>
        <div class="flex items-center gap-1.5">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearSelection">
            Batalkan pilihan
          </button>
          <button type="button" class="btn btn-danger btn-sm" @click="bulkRemove">
            <AppIcon name="trash-2" class="h-3.5 w-3.5" /> Hapus terpilih
          </button>
        </div>
      </div>

      <EmptyState
        v-if="!filtered.length"
        :title="hasFilters ? 'Tidak ada hasil' : emptyTitle"
        :description="
          hasFilters
            ? 'Coba ubah kata kunci atau filter yang dipilih.'
            : emptyDescription
        "
        icon="search"
      >
        <template #action>
          <button v-if="hasFilters" type="button" class="btn btn-outline btn-sm" @click="resetFilters">
            <AppIcon name="undo-2" class="h-3.5 w-3.5" /> Reset filter
          </button>
          <button
            v-else-if="allowAdd && fields?.length"
            type="button"
            class="btn btn-primary btn-sm"
            @click="openAdd"
          >
            <AppIcon name="plus" class="h-3.5 w-3.5" /> {{ addLabel }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="table-wrap">
        <table class="data-table">
          <caption class="visually-hidden">
            {{ title }}
          </caption>
          <thead>
            <tr>
              <th v-if="selectable" scope="col" class="cell-select">
                <input
                  type="checkbox"
                  class="form-check"
                  :checked="allVisibleSelected"
                  :indeterminate.prop="someVisibleSelected"
                  aria-label="Pilih semua data di halaman ini"
                  @change="toggleSelectAllVisible"
                />
              </th>
              <th
                v-for="column in columns"
                :key="column.key"
                scope="col"
                :style="column.width ? { width: column.width } : undefined"
                :class="{
                  'text-right': column.align === 'right',
                  'text-center': column.align === 'center',
                }"
              >
                {{ column.label }}
              </th>
              <th
                v-if="allowEdit || allowDelete || $slots['row-actions']"
                scope="col"
                class="text-right"
              >
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in visibleRows"
              :key="row[idKey]"
              :class="{
                'cursor-pointer': $attrs.onRowClick,
                'row-selectable': selectable,
                'is-selected': selectable && isSelected(row),
              }"
              @click="$attrs.onRowClick ? emit('row-click', row) : undefined"
            >
              <td v-if="selectable" class="cell-select" data-label="">
                <input
                  type="checkbox"
                  class="form-check"
                  :checked="isSelected(row)"
                  :aria-label="`Pilih ${row.nama ?? entity}`"
                  @click.stop
                  @change="toggleSelect(row)"
                />
              </td>
              <td
                v-for="(column, index) in columns"
                :key="column.key"
                :data-label="index === 0 ? '' : column.label"
                :class="{
                  'num': column.align === 'right',
                  'text-center': column.align === 'center',
                }"
              >
                <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]">
                  <StatusBadge
                    v-if="column.kind === 'badge'"
                    :status="badgeValue(column, row)"
                  />
                  <div
                    v-else-if="column.kind === 'progress'"
                    class="flex items-center justify-end gap-2"
                  >
                    <ProgressBar
                      :value="Number(row[column.key] ?? 0)"
                      :tone="progressTone(column, row)"
                      size="sm"
                      class="max-w-[100px]"
                      :label="column.label"
                    />
                    <span class="w-9 text-right text-xs font-semibold tabular-nums text-slate-600">
                      {{ row[column.key] }}%
                    </span>
                  </div>
                  <div v-else-if="column.kind === 'sub'" class="min-w-0">
                    <p class="break-words font-medium text-slate-700">{{ cellText(column, row) }}</p>
                    <p v-if="column.subKey" class="break-words text-[10px] leading-snug text-slate-600">
                      {{ row[column.subKey] }}
                    </p>
                  </div>
                  <span
                    v-else-if="column.kind === 'mono'"
                    class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600"
                  >
                    {{ cellText(column, row) }}
                  </span>
                  <span
                    v-else
                    :class="{
                      'tabular-nums': column.kind === 'number' || column.align === 'right',
                      'font-medium text-slate-700': index === 0,
                    }"
                  >
                    {{ cellText(column, row) }}
                  </span>
                </slot>
              </td>

              <td v-if="allowEdit || allowDelete || $slots['row-actions']" class="cell-actions" data-label="Aksi">
                <div class="flex items-center justify-end gap-1">
                  <slot name="row-actions" :row="row" :read-only="isReadOnly" />
                  <button
                    v-if="allowEdit && fields?.length"
                    type="button"
                    class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700"
                    title="Ubah"
                    aria-label="Ubah data"
                    @click.stop="openEdit(row)"
                  >
                    <AppIcon name="pencil" class="h-3.5 w-3.5" />
                  </button>
                  <button
                    v-if="allowDelete"
                    type="button"
                    class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
                    title="Hapus"
                    aria-label="Hapus data"
                    @click.stop="remove(row)"
                  >
                    <AppIcon name="trash-2" class="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="pageSize > 0 && filtered.length > pageSize"
        class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3"
      >
        <p class="text-[11px] text-slate-500">
          Halaman {{ page }} dari {{ pageCount }}
        </p>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="page <= 1"
            @click="page -= 1"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="page >= pageCount"
            @click="page += 1"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </section>

    <slot name="after" />

    <AppDialog
      v-model="open"
      :title="editing ? `Ubah ${entity}` : `Tambah ${entity}`"
      :description="formDescription"
      :size="modalSize"
    >
      <form id="crud-form" ref="formRef" class="grid gap-4 sm:grid-cols-2" @submit.prevent="submit">
        <div
          v-for="field in visibleFields"
          :key="field.key"
          :class="field.span === 2 || field.type === 'textarea' || field.type === 'checkbox-group' ? 'sm:col-span-2' : ''"
        >
          <label v-if="field.type !== 'checkbox'" :for="`field-${field.key}`" class="form-label">
            {{ field.label }}
            <span v-if="field.required" class="text-rose-700">*</span>
          </label>

          <select
            v-if="field.type === 'select'"
            :id="`field-${field.key}`"
            v-model="draft[field.key]"
            class="form-select"
            :required="field.required"
          >
            <option value="" disabled>Pilih {{ field.label.toLowerCase() }}</option>
            <option v-for="option in field.options" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>

          <textarea
            v-else-if="field.type === 'textarea'"
            :id="`field-${field.key}`"
            v-model="draft[field.key]"
            class="form-textarea"
            :required="field.required"
            :placeholder="field.placeholder"
            rows="3"
          />

          <div
            v-else-if="field.type === 'checkbox-group'"
            class="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
          >
            <div class="grid gap-1.5 sm:grid-cols-2">
              <label
                v-for="option in field.options"
                :key="option.value"
                class="flex cursor-pointer items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-xs text-slate-600 ring-1 ring-slate-200/70"
              >
                <input
                  v-model="draft[field.key]"
                  type="checkbox"
                  class="form-check"
                  :value="option.value"
                />
                <span class="truncate">{{ option.label }}</span>
              </label>
            </div>
            <p v-if="!field.options?.length" class="text-[11px] text-amber-700">
              Belum ada data kelas. Tambahkan dulu di halaman Data Kelas.
            </p>
          </div>

          <label
            v-else-if="field.type === 'checkbox'"
            class="flex cursor-pointer items-center gap-2 pt-5 text-xs text-slate-600"
          >
            <input v-model="draft[field.key]" type="checkbox" class="form-check" />
            {{ field.label }}
          </label>

          <input
            v-else
            :id="`field-${field.key}`"
            v-model="draft[field.key]"
            :type="field.type || 'text'"
            class="form-input"
            :required="field.required"
            :placeholder="field.placeholder"
            :min="field.min"
            :max="field.max"
            :step="field.step"
          />
          <p v-if="field.hint" class="form-hint">{{ field.hint }}</p>
        </div>
        <slot name="form-extra" :draft="draft" />
      </form>

      <template #footer>
        <button type="button" class="btn btn-ghost" @click="open = false">Batal</button>
        <button type="submit" form="crud-form" class="btn btn-primary">
          <AppIcon name="save" class="h-4 w-4" /> Simpan
        </button>
      </template>
    </AppDialog>

    <ImportExcelDialog
      v-if="importType"
      v-model="importOpen"
      :type="importType"
      :label="importLabel || entity"
      @imported="emit('imported')"
    />
  </div>
</template>
