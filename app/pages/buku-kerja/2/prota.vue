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
    ? data.value.prota.filter((item) => list.includes(item.mapel))
    : data.value.prota
  return source.map((item) => ({ ...item }))
})
const totals = computed(() => ({
  ganjil: rows.value.filter((item) => item.semester === 'Ganjil').reduce((sum, item) => sum + Number(item.alokasi), 0),
  genap: rows.value.filter((item) => item.semester === 'Genap').reduce((sum, item) => sum + Number(item.alokasi), 0),
}))

const stats = computed(() => [
  { label: 'Materi Tahunan', value: rows.value.length, icon: 'calendar-range', tone: 'emerald' as const, hint: 'program tahunan' },
  { label: 'JP Semester Ganjil', value: `${totals.value.ganjil} JP`, icon: 'calendar-days', tone: 'blue' as const },
  { label: 'JP Semester Genap', value: `${totals.value.genap} JP`, icon: 'calendar-days', tone: 'violet' as const },
  { label: 'Total Alokasi', value: `${totals.value.ganjil + totals.value.genap} JP`, icon: 'clock', tone: 'amber' as const },
])

const mapelOptions = computed(() => {
  const list = myMapelList.value
  const source = list.length ? list : data.value.mapel.map((item) => item.nama)
  return source.map((nama) => ({ value: nama, label: nama }))
})

const columns = [
  { key: 'mapel', label: 'Mata Pelajaran' },
  { key: 'semester', label: 'Semester', kind: 'badge' as const },
  { key: 'materi', label: 'Materi Pokok' },
  { key: 'alokasi', label: 'Alokasi', align: 'right' as const, kind: 'number' as const, display: (row: Record<string, any>) => `${row.alokasi} JP` },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

const fields = computed(() => [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, required: true, options: mapelOptions.value },
  { key: 'semester', label: 'Semester', type: 'select' as const, required: true, options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] },
  { key: 'materi', label: 'Materi Pokok', type: 'text' as const, required: true },
  { key: 'alokasi', label: 'Alokasi (JP)', type: 'number' as const, required: true, min: 1 },
  { key: 'status', label: 'Status', type: 'select' as const, required: true, options: [{ value: 'Draft', label: 'Draft' }, { value: 'Selesai', label: 'Selesai' }] },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'prota', action:'update', id: row.id, payload } })
      const target = (data.value as any).prota.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'prota', action:'create', payload } })
    ;(data.value as any).prota.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).prota) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'prota', action:'delete', id: row.id } })
    ;(data.value as any).prota = (data.value as any).prota.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'prota'"
    :extra="{ mapel: myMapel }"
    title="Program Tahunan"
    subtitle="Rencanakan distribusi materi dan alokasi waktu untuk satu tahun ajaran."
    eyebrow="Buku Kerja 2 · Administrasi"
    entity="Program Tahunan"
    add-label="Tambah Materi"
    print-to="/cetak/prota"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'semester', label: 'Semester', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] }]"
    :search-keys="['materi', 'semester', 'mapel']"
    search-placeholder="Cari materi pokok…"
    :initial="{ semester: 'Ganjil', alokasi: 16, status: 'Draft', mapel: myMapel }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="card p-4">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-700">Semester Ganjil</span>
            <span class="font-bold text-emerald-700">{{ totals.ganjil }} JP</span>
          </div>
          <ProgressBar class="mt-2" :value="Math.min(100, Math.round((totals.ganjil / 40) * 100))" tone="emerald" size="sm" label="Alokasi ganjil" />
          <p class="mt-1.5 text-[10px] text-slate-600">{{ rows.filter((item) => item.semester === 'Ganjil').length }} materi terencana</p>
        </div>
        <div class="card p-4">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-700">Semester Genap</span>
            <span class="font-bold text-violet-700">{{ totals.genap }} JP</span>
          </div>
          <ProgressBar class="mt-2" :value="Math.min(100, Math.round((totals.genap / 40) * 100))" tone="violet" size="sm" label="Alokasi genap" />
          <p class="mt-1.5 text-[10px] text-slate-600">{{ rows.filter((item) => item.semester === 'Genap').length }} materi terencana</p>
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
