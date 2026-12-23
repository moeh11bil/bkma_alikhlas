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
  data.value.dayaSerap
    .filter((item) => !myMapelList.value.length || myMapelList.value.includes(item.mapel))
    .map((item) => ({
      ...item,
      kriteria: item.persen >= 80 ? 'Sangat baik' : item.persen >= 70 ? 'Baik' : item.persen >= 60 ? 'Cukup' : 'Perlu perbaikan',
    }))
)

const stats = computed(() => {
  const avg = rows.value.length ? Math.round(rows.value.reduce((sum, item) => sum + item.persen, 0) / rows.value.length) : 0
  const low = rows.value.filter((item) => item.persen < 70).length
  return [
    { label: 'Materi Dianalisis', value: rows.value.length, icon: 'activity', tone: 'emerald' as const },
    { label: 'Rata-rata Daya Serap', value: `${avg}%`, icon: 'bar-chart-3', tone: 'blue' as const, progress: avg },
    { label: 'Materi Kuat', value: rows.value.filter((item) => item.persen >= 80).length, icon: 'trending-up', tone: 'violet' as const, hint: '≥ 80%' },
    { label: 'Perlu Perbaikan', value: low, icon: 'triangle-alert', tone: 'rose' as const, hint: '< 70%' },
  ]
})

const kelasOptions = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  const source = owned.length ? data.value.kelas.filter((item) => owned.includes(item.nama)) : data.value.kelas
  return source.map((item) => ({ value: item.nama, label: item.nama }))
})
const mapelOptions = computed(() => {
  const list = myMapelList.value
  const source = list.length ? list : data.value.mapel.map((item) => item.nama)
  return source.map((nama) => ({ value: nama, label: nama }))
})

const columns = [
  { key: 'materi', label: 'Materi Pokok', kind: 'sub' as const, subKey: 'mapel' },
  { key: 'kelas', label: 'Kelas' },
  { key: 'tuntas', label: 'Tuntas', align: 'center' as const },
  { key: 'total', label: 'Jumlah Siswa', align: 'center' as const },
  { key: 'persen', label: 'Daya Serap', kind: 'progress' as const, align: 'center' as const },
  { key: 'kriteria', label: 'Kriteria', kind: 'badge' as const, align: 'center' as const },
]

const fields = computed(() => [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'materi', label: 'Materi Pokok', type: 'text' as const, required: true, span: 2 as const },
  { key: 'tuntas', label: 'Jumlah Siswa Tuntas', type: 'number' as const, required: true, min: 0 },
  { key: 'total', label: 'Jumlah Siswa', type: 'number' as const, required: true, min: 1 },
  { key: 'persen', label: 'Daya Serap (%)', type: 'number' as const, required: true, min: 0, max: 100 },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'dayaSerap', action:'update', id: row.id, payload } })
      const target = (data.value as any).dayaSerap.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'dayaSerap', action:'create', payload } })
    ;(data.value as any).dayaSerap.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).dayaSerap) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'dayaSerap', action:'delete', id: row.id } })
    ;(data.value as any).dayaSerap = (data.value as any).dayaSerap.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'dayaSerap'"
    :extra="{ mapel: myMapel }"
    title="Daya Serap Siswa"
    subtitle="Ukur tingkat penguasaan materi untuk menentukan prioritas pendampingan."
    eyebrow="Buku Kerja 3 · Penilaian"
    entity="Daya Serap"
    add-label="Tambah Materi"
    print-to="/cetak/daya-serap"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'kelas', label: 'Semua Kelas', options: kelasOptions },
      { key: 'kriteria', label: 'Kriteria', options: [{ value: 'Sangat baik', label: 'Sangat baik' }, { value: 'Baik', label: 'Baik' }, { value: 'Cukup', label: 'Cukup' }, { value: 'Perlu perbaikan', label: 'Perlu perbaikan' }] },
    ]"
    :search-keys="['materi', 'mapel', 'kelas']"
    search-placeholder="Cari materi pokok…"
    :initial="{ mapel: myMapel, kelas: myGuru?.kelas?.[0] ?? '', tuntas: 26, total: 34, persen: 76 }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="card p-5">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-sm font-semibold text-slate-900">Peta Daya Serap</h2>
            <p class="text-[11px] text-slate-500">Semakin tinggi persentase, semakin baik penguasaan materi oleh siswa.</p>
          </div>
          <span class="badge badge-slate">Ambang baik: 70%</span>
        </div>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <div v-for="item in rows" :key="item.id" class="flex items-center gap-3">
            <div class="w-28 shrink-0 truncate text-[11px] font-medium text-slate-600">{{ item.materi }}</div>
            <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full rounded-full" :class="item.persen >= 80 ? 'bg-emerald-500' : item.persen >= 70 ? 'bg-amber-400' : 'bg-rose-400'" :style="{ width: `${item.persen}%` }" />
            </div>
            <span class="w-9 text-right text-[11px] font-semibold text-slate-600">{{ item.persen }}%</span>
          </div>
        </div>
      </div>
    </template>
    <template #cell-materi="{ row }">
      <p class="font-medium text-slate-700">{{ row.materi }}</p>
      <p class="text-[10px] text-slate-600">{{ row.mapel }} · {{ row.kelas }}</p>
    </template>
    <template #cell-tuntas="{ row }">
      <span class="tabular-nums text-slate-600">{{ row.tuntas }}/{{ row.total }}</span>
    </template>
    <template #cell-kriteria="{ row }">
      <StatusBadge :status="row.kriteria" />
    </template>
  </CrudWorkspace>
</template>
