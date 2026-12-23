<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed, ref, watchEffect } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const { user } = useAuth()
const toast = useToast()

const myGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))
const myMapelList = computed(() => {
  const ids = Array.isArray((myGuru.value as any)?.mapelIds) ? (myGuru.value as any).mapelIds.map(Number) : []
  const byIds = data.value.mapel.filter((m) => ids.includes(m.id)).map((m) => m.nama)
  if (byIds.length) return byIds
  return String(myGuru.value?.mapel || '').split(',').map((s) => s.trim()).filter(Boolean)
})
const selectedMapel = ref('')
watchEffect(() => { if (!selectedMapel.value && myMapelList.value.length) selectedMapel.value = myMapelList.value[0] || '' })
const myMapel = computed(() => selectedMapel.value || myMapelList.value[0] || '')

const rows = computed(() => {
  const list = myMapelList.value
  const source = list.length
    ? data.value.promes.filter((item) => list.includes(item.mapel))
    : data.value.promes
  return source.map((item) => ({ ...item }))
})

const stats = computed(() => [
  { label: 'Baris Program', value: rows.value.length, icon: 'calendar-days', tone: 'emerald' as const },
  { label: 'Semester Ganjil', value: rows.value.filter((item) => item.semester === 'Ganjil').length, icon: 'calendar', tone: 'blue' as const, hint: 'materi' },
  { label: 'Semester Genap', value: rows.value.filter((item) => item.semester === 'Genap').length, icon: 'calendar-range', tone: 'violet' as const, hint: 'materi' },
  { label: 'Total JP', value: `${rows.value.reduce((sum, item) => sum + Number(item.jp), 0)} JP`, icon: 'clock', tone: 'amber' as const },
])

const mapelOptions = computed(() => {
  const list = myMapelList.value
  const source = list.length ? list : data.value.mapel.map((item) => item.nama)
  return source.map((nama) => ({ value: nama, label: nama }))
})

const columns = [
  { key: 'mapel', label: 'Mata Pelajaran' },
  { key: 'semester', label: 'Semester', kind: 'badge' as const },
  { key: 'minggu', label: 'Minggu Ke-', align: 'center' as const },
  { key: 'materi', label: 'Materi Pokok' },
  { key: 'jp', label: 'JP', align: 'center' as const, kind: 'number' as const },
  { key: 'penilaian', label: 'Rencana Penilaian' },
]

const fields = computed(() => [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, required: true, options: mapelOptions.value },
  { key: 'semester', label: 'Semester', type: 'select' as const, required: true, options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] },
  { key: 'minggu', label: 'Minggu Ke-', type: 'text' as const, required: true, placeholder: 'Contoh: 1–2' },
  { key: 'materi', label: 'Materi Pokok', type: 'text' as const, required: true, span: 2 as const },
  { key: 'jp', label: 'Jam Pelajaran', type: 'number' as const, required: true, min: 1 },
  { key: 'penilaian', label: 'Rencana Penilaian', type: 'text' as const, required: true },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'promes', action:'update', id: row.id, payload } })
      const target = (data.value as any).promes.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'promes', action:'create', payload } })
    ;(data.value as any).promes.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).promes) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'promes', action:'delete', id: row.id } })
    ;(data.value as any).promes = (data.value as any).promes.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const weeks = Array.from({ length: 18 }, (_, index) => index + 1)
</script>

<template>
  <CrudWorkspace
    :persist-table="'promes'"
    :extra="{ mapel: myMapel }"
    title="Program Semester"
    subtitle="Petakan materi ke minggu pelaksanaan beserta rencana penilaian."
    eyebrow="Buku Kerja 2 · Administrasi"
    entity="Program Semester"
    add-label="Tambah Materi"
    print-to="/cetak/promes"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'semester', label: 'Semester', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] }]"
    :search-keys="['materi', 'penilaian', 'minggu', 'mapel']"
    search-placeholder="Cari materi atau rencana penilaian…"
    :initial="{ semester: 'Ganjil', jp: 4, minggu: '1–2', mapel: myMapel }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div>
            <h2 class="text-sm font-semibold text-slate-900">Peta Minggu Semester</h2>
            <p class="text-[11px] text-slate-500">Distribusi materi pada 18 minggu efektif.</p>
          </div>
          <span class="badge badge-green">{{ rows.length }} materi</span>
        </div>
        <div class="scroll-thin overflow-x-auto p-4">
          <div class="flex min-w-[42rem] gap-1.5">
            <div v-for="week in weeks" :key="week" class="flex-1">
              <div class="rounded-t-md bg-slate-100 py-1 text-center text-[10px] font-semibold text-slate-600">{{ week }}</div>
              <div class="mt-1 space-y-1">
                <div
                  v-for="item in rows.filter((row) => row.minggu === String(week) || row.minggu === `${week - 1}–${week}`)"
                  :key="item.id"
                  class="rounded bg-emerald-100 px-1.5 py-1 text-[9px] font-medium leading-tight text-emerald-800"
                >
                  {{ item.materi }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
