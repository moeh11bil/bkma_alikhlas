<script setup lang="ts">
import { computed, ref, watch } from 'vue'

type ImportType = 'mapel' | 'kelas' | 'guru' | 'siswa' | 'kehadiran' | 'nilai'

const props = defineProps<{
  modelValue: boolean
  type: ImportType
  label: string
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'imported'): void
}>()

const data = useData()
const toast = useToast()

const fileInput = ref<HTMLInputElement | null>(null)
const file = ref<File | null>(null)
const dragging = ref(false)
const importing = ref(false)
const message = ref('')
const errors = ref<Array<{ sheet: string; row: number; message: string }>>([])
const summary = ref<Record<string, { created: number; updated: number }> | null>(null)

const templateUrl = computed(() => `/api/import/template?type=${props.type}`)

const total = computed(() => {
  if (!summary.value) return null
  const values = Object.values(summary.value)
  return {
    created: values.reduce((sum, item) => sum + item.created, 0),
    updated: values.reduce((sum, item) => sum + item.updated, 0),
  }
})

const notes: Record<ImportType, string[]> = {
  mapel: [
    'Kolom: Kode, Nama Mapel, Kelompok, Jam.',
    'Kunci unik: Kode. Kode yang sudah ada akan diperbarui.',
  ],
  kelas: [
    'Kolom: Nama Kelas, Tingkat, Wali Kelas, Ruang.',
    'Kunci unik: Nama Kelas. Wali dicocokkan dari NIP/NUPTK/nama guru yang sudah ada.',
  ],
  guru: [
    'Kolom: Nama Guru, NIP, NUPTK, Email, Mata Pelajaran, Status, Kelas Ajar.',
    'NIP dan NUPTK opsional. Kunci unik: NIP, NUPTK, atau Email.',
    'Mata pelajaran harus sudah ada di Data Mapel.',
    'Kelas Ajar dipisahkan koma. Tanpa nomor HP.',
  ],
  siswa: [
    'Kolom: NIS, NISN, Nama Siswa, Kelas, Jenis Kelamin, Status.',
    'Kunci unik: NIS. Kelas harus sudah ada di Data Kelas.',
    'Tanpa nomor HP.',
  ],
  kehadiran: [
    'Kolom: NIS, Hadir, Sakit, Izin, Alpa.',
    'Kunci unik: NIS. Data yang sudah ada akan diperbarui.',
    'NIS harus cocok dengan siswa yang sudah terdaftar.',
    'Semua nilai kehadiran harus berupa angka 0 atau lebih.',
  ],
  nilai: [
    'Kolom: NIS, Kelas, Mata Pelajaran, Tugas, STS, SAS/SAT.',
    'Kunci unik: NIS + Mata Pelajaran. Data yang sudah ada akan diperbarui.',
    'Tugas, STS, dan SAS/SAT harus berupa angka 0 sampai 100.',
    'Nilai akhir dihitung otomatis: Tugas 30% · STS 35% · SAS/SAT 35%.',
  ],
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    resetFile()
  }
)

function close() {
  if (importing.value) return
  emit('update:modelValue', false)
}

function openPicker() {
  fileInput.value?.click()
}

function setFile(next: File) {
  errors.value = []
  summary.value = null
  message.value = ''
  if (!next.name.toLowerCase().endsWith('.xlsx')) {
    toast.error('Format file salah', 'Gunakan file .xlsx dari template.')
    return
  }
  if (next.size > 8 * 1024 * 1024) {
    toast.error('File terlalu besar', 'Ukuran maksimal 8 MB.')
    return
  }
  file.value = next
}

function onFileChange(event: Event) {
  const next = (event.target as HTMLInputElement).files?.[0]
  if (next) setFile(next)
}

function onDrop(event: DragEvent) {
  dragging.value = false
  const next = event.dataTransfer?.files?.[0]
  if (next) setFile(next)
}

function resetFile() {
  file.value = null
  errors.value = []
  summary.value = null
  message.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`
  return `${Math.round(bytes / 104857.6) / 10} MB`
}

async function runImport() {
  if (!file.value || importing.value) return
  importing.value = true
  errors.value = []
  summary.value = null
  message.value = ''

  try {
    const form = new FormData()
    form.append('file', file.value)
    form.append('type', props.type)
    const res = await $fetch<any>(`/api/import/excel?type=${props.type}`, { method: 'POST', body: form })
    summary.value = res.summary
    toast.success('Import selesai', `${props.label} berhasil disimpan.`)
    try {
      const boot = await $fetch<any>('/api/bootstrap')
      if (boot?.data) data.value = { ...data.value, ...boot.data }
    } catch {
      // Data akan dimuat ulang saat navigasi berikutnya.
    }
    emit('imported')
  } catch (error: any) {
    const body = error?.data
    message.value = body?.message || error?.statusMessage || 'Import gagal.'
    errors.value = Array.isArray(body?.errors) ? body.errors : []
    if (!errors.value.length) {
      errors.value = [{ sheet: '-', row: 0, message: message.value }]
    }
    toast.error('Import gagal', message.value)
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <AppDialog
    :model-value="modelValue"
    :title="`Import ${label}`"
    :description="`Unggah file Excel (.xlsx) untuk menambah atau memperbarui data ${label.toLowerCase()}.`"
    size="lg"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="space-y-4">
      <div class="flex flex-wrap items-center gap-2">
        <a :href="templateUrl" class="btn btn-outline btn-sm">
          <AppIcon name="file-down" class="h-4 w-4" /> Unduh Template {{ label }}
        </a>
        <span class="text-[11px] text-slate-600">Format .xlsx · maks. 8 MB</span>
      </div>

      <ul class="space-y-1 rounded-xl bg-slate-50 px-3 py-2.5">
        <li v-for="note in notes[type]" :key="note" class="flex items-start gap-2 text-[11px] leading-relaxed text-slate-600">
          <span class="mt-1 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
          <span>{{ note }}</span>
        </li>
      </ul>

      <input ref="fileInput" type="file" accept=".xlsx" class="hidden" @change="onFileChange" />

      <div
        class="cursor-pointer rounded-xl border-2 border-dashed px-4 py-7 text-center transition"
        :class="dragging ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 bg-slate-50/60 hover:border-emerald-300 hover:bg-emerald-50/40'"
        role="button"
        tabindex="0"
        @click="openPicker"
        @keydown.enter.prevent="openPicker"
        @keydown.space.prevent="openPicker"
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <div class="mx-auto grid h-10 w-10 place-items-center rounded-full bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200">
          <AppIcon name="file-spreadsheet" class="h-5 w-5" />
        </div>
        <p class="mt-2.5 text-xs font-semibold text-slate-700">Tarik file .xlsx ke sini, atau klik untuk memilih</p>
        <p class="mt-1 text-[11px] text-slate-600">Satu sheet: {{ label }}</p>
      </div>

      <div v-if="file" class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
        <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
          <AppIcon name="file-spreadsheet" class="h-4 w-4" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-semibold text-slate-800">{{ file.name }}</p>
          <p class="text-[10px] text-slate-600">{{ formatSize(file.size) }}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="importing" @click="resetFile">Ganti</button>
      </div>

      <div v-if="summary" class="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-3">
        <div class="flex items-center gap-2 text-emerald-700">
          <AppIcon name="check-circle-2" class="h-4 w-4" />
          <p class="text-xs font-semibold">Import berhasil</p>
        </div>
        <p class="mt-1 text-[11px] text-emerald-700">
          {{ total?.created }} data baru · {{ total?.updated }} data diperbarui.
        </p>
      </div>

      <div v-if="errors.length" class="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
        <div class="flex items-center gap-2 text-rose-700">
          <AppIcon name="triangle-alert" class="h-4 w-4" />
          <p class="text-xs font-semibold">Import dibatalkan</p>
        </div>
        <p class="mt-1 text-[11px] text-rose-700">{{ message }}</p>
        <div class="mt-2 max-h-44 overflow-auto rounded-lg border border-rose-100 bg-white">
          <table class="table">
            <thead>
              <tr>
                <th scope="col" class="w-20">Sheet</th>
                <th scope="col" class="w-14">Baris</th>
                <th scope="col">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(error, index) in errors.slice(0, 80)" :key="index">
                <td class="text-slate-700">{{ error.sheet }}</td>
                <td class="text-slate-500">{{ error.row || '-' }}</td>
                <td class="text-slate-600">{{ error.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <template #footer>
      <button type="button" class="btn btn-ghost" :disabled="importing" @click="close">Tutup</button>
      <button type="button" class="btn btn-primary" :disabled="!file || importing" @click="runImport">
        <AppIcon name="file-up" class="h-4 w-4" />
        {{ importing ? 'Mengimpor…' : 'Import' }}
      </button>
    </template>
  </AppDialog>
</template>
