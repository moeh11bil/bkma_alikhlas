<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed, ref, watchEffect } from 'vue'
import { nextId } from '~/composables/useData'
import { percent } from '~/utils/format'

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

const rows = computed(() =>
  data.value.butirSoal
    .filter((item) => !myMapelList.value.length || myMapelList.value.includes(item.mapel))
    .map((item) => ({ ...item, persen: percent(item.benar, item.total) }))
)

const stats = computed(() => {
  const valid = rows.value.filter((item) => item.validitas === 'Valid').length
  const sulit = rows.value.filter((item) => item.tingkat === 'Sulit').length
  const avg = rows.value.length
    ? Math.round(rows.value.reduce((sum, item) => sum + item.persen, 0) / rows.value.length)
    : 0
  return [
    { label: 'Total Butir Soal', value: rows.value.length, icon: 'check-square', tone: 'emerald' as const },
    { label: 'Butir Valid', value: valid, icon: 'badge-check', tone: 'blue' as const, hint: `${percent(valid, rows.value.length)}% dari total` },
    { label: 'Butir Sulit', value: sulit, icon: 'triangle-alert', tone: 'amber' as const, hint: 'perlu ditinjau' },
    { label: 'Rata-rata Benar', value: `${avg}%`, icon: 'bar-chart-3', tone: 'violet' as const, progress: avg },
  ]
})

const kelasOptions = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  const source = owned.length ? data.value.kelas.filter((item) => owned.includes(item.nama)) : data.value.kelas
  return source.map((item) => ({ value: item.nama, label: item.nama }))
})
const columns = [
  { key: 'no', label: 'No', align: 'center' as const, width: '6%' },
  { key: 'indikator', label: 'Indikator Soal' },
  { key: 'tingkat', label: 'Tingkat', kind: 'badge' as const, align: 'center' as const },
  { key: 'dayaBeda', label: 'Daya Beda', align: 'center' as const },
  { key: 'validitas', label: 'Validitas', kind: 'badge' as const, align: 'center' as const },
  { key: 'benar', label: 'Benar/Total', align: 'center' as const, display: (row: Record<string, any>) => `${row.benar}/${row.total}` },
  { key: 'persen', label: '% Benar', align: 'center' as const, kind: 'progress' as const },
]

const fields = computed(() => [
  { key: 'no', label: 'Nomor Soal', type: 'number' as const, required: true, min: 1 },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'indikator', label: 'Indikator Soal', type: 'textarea' as const, required: true, span: 2 as const },
  { key: 'tingkat', label: 'Tingkat Kesukaran', type: 'select' as const, required: true, options: [{ value: 'Mudah', label: 'Mudah' }, { value: 'Sedang', label: 'Sedang' }, { value: 'Sulit', label: 'Sulit' }] },
  { key: 'dayaBeda', label: 'Daya Beda', type: 'select' as const, required: true, options: [{ value: 'Baik', label: 'Baik' }, { value: 'Cukup', label: 'Cukup' }, { value: 'Perlu revisi', label: 'Perlu revisi' }] },
  { key: 'validitas', label: 'Validitas', type: 'select' as const, required: true, options: [{ value: 'Valid', label: 'Valid' }, { value: 'Revisi', label: 'Perlu revisi' }] },
  { key: 'benar', label: 'Jumlah Benar', type: 'number' as const, required: true, min: 0 },
  { key: 'total', label: 'Jumlah Siswa', type: 'number' as const, required: true, min: 1 },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'butirSoal', action:'update', id: row.id, payload } })
      const target = (data.value as any).butirSoal.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'butirSoal', action:'create', payload } })
    ;(data.value as any).butirSoal.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).butirSoal) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'butirSoal', action:'delete', id: row.id } })
    ;(data.value as any).butirSoal = (data.value as any).butirSoal.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'butirSoal'"
    :extra="{ mapel: myMapel }"
    title="Analisis Butir Soal"
    subtitle="Tinjau validitas, tingkat kesukaran, dan daya beda setiap butir soal asesmen."
    eyebrow="Buku Kerja 3 · Penilaian"
    entity="Butir Soal"
    add-label="Tambah Butir"
    print-to="/cetak/butir-soal"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'kelas', label: 'Semua Kelas', options: kelasOptions },
      { key: 'tingkat', label: 'Tingkat', options: [{ value: 'Mudah', label: 'Mudah' }, { value: 'Sedang', label: 'Sedang' }, { value: 'Sulit', label: 'Sulit' }] },
      { key: 'validitas', label: 'Validitas', options: [{ value: 'Valid', label: 'Valid' }, { value: 'Revisi', label: 'Perlu revisi' }] },
    ]"
    :search-keys="['indikator', 'kelas']"
    search-placeholder="Cari indikator soal…"
    :initial="{ no: rows.length + 1, kelas: myGuru?.kelas?.[0] ?? '', tingkat: 'Sedang', dayaBeda: 'Baik', validitas: 'Valid', benar: 24, total: 34 }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 sm:grid-cols-3">
        <div v-for="item in [
          { label: 'Valid', value: rows.filter((row) => row.validitas === 'Valid').length, tone: 'bg-emerald-50 text-emerald-700', icon: 'badge-check' },
          { label: 'Perlu Revisi', value: rows.filter((row) => row.validitas !== 'Valid').length, tone: 'bg-amber-50 text-amber-700', icon: 'triangle-alert' },
          { label: 'Butir Sulit', value: rows.filter((row) => row.tingkat === 'Sulit').length, tone: 'bg-rose-50 text-rose-700', icon: 'circle-help' },
        ]" :key="item.label" class="card flex items-center gap-3 p-4">
          <div class="grid h-9 w-9 place-items-center rounded-lg" :class="item.tone">
            <AppIcon :name="item.icon" class="h-4 w-4" />
          </div>
          <div>
            <p class="text-[10px] text-slate-600">{{ item.label }}</p>
            <p class="text-lg font-bold text-slate-800">{{ item.value }}</p>
          </div>
        </div>
      </div>
    </template>
    <template #cell-indikator="{ row }">
      <div class="max-w-md">
        <p class="font-medium leading-snug text-slate-700">{{ row.indikator }}</p>
        <p class="mt-0.5 text-[10px] text-slate-600">{{ row.mapel }} · {{ row.kelas }}</p>
      </div>
    </template>
    <template #cell-persen="{ value }">
      <div class="flex items-center justify-end gap-2">
        <ProgressBar :value="Number(value)" :tone="Number(value) >= 70 ? 'emerald' : Number(value) >= 50 ? 'amber' : 'rose'" size="sm" class="max-w-[80px]" />
        <span class="w-8 text-right text-xs font-semibold">{{ value }}%</span>
      </div>
    </template>
  </CrudWorkspace>
</template>
