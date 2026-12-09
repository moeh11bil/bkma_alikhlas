<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))
const myMapel = computed(() => myGuru.value?.mapel)

const rows = computed(() => {
  const source =
    myMapel.value && role.value !== 'kepala' && role.value !== 'admin'
      ? data.value.silabus.filter((item) => item.mapel === myMapel.value)
      : data.value.silabus
  return source.map((item) => ({ ...item }))
})

const stats = computed(() => {
  const totalJp = rows.value.reduce((sum, item) => sum + Number(item.alokasi), 0)
  const selesai = rows.value.filter((item) => item.status === 'Selesai').length
  return [
    { label: 'Kompetensi Dasar', value: rows.value.length, icon: 'file-text', tone: 'emerald' as const, hint: 'baris silabus' },
    { label: 'Total Alokasi', value: `${totalJp} JP`, icon: 'clock', tone: 'blue' as const, hint: 'jam pelajaran' },
    { label: 'Silabus Selesai', value: selesai, icon: 'check-circle-2', tone: 'violet' as const },
    { label: 'Rerata per KD', value: `${rows.value.length ? Math.round(totalJp / rows.value.length) : 0} JP`, icon: 'bar-chart-3', tone: 'amber' as const },
  ]
})

const kelasOptions = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  const source = owned.length ? data.value.kelas.filter((item) => owned.includes(item.nama)) : data.value.kelas
  return source.map((item) => ({ value: item.nama, label: item.nama }))
})
const mapelOptions = computed(() =>
  myMapel.value
    ? [{ value: myMapel.value, label: myMapel.value }]
    : data.value.mapel.map((item) => ({ value: item.nama, label: item.nama }))
)

const columns = [
  { key: 'kd', label: 'KD', kind: 'mono' as const, width: '7%' },
  { key: 'materi', label: 'Materi Pokok', kind: 'sub' as const, subKey: 'mapel' },
  { key: 'kegiatan', label: 'Kegiatan Pembelajaran' },
  { key: 'penilaian', label: 'Penilaian' },
  { key: 'alokasi', label: 'JP', align: 'right' as const, kind: 'number' as const },
  { key: 'kelas', label: 'Kelas' },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

const fields = [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'kd', label: 'Kode KD', type: 'text' as const, required: true, placeholder: 'Contoh: 3.1' },
  { key: 'alokasi', label: 'Alokasi (JP)', type: 'number' as const, required: true, min: 1 },
  { key: 'materi', label: 'Materi Pokok', type: 'text' as const, required: true, span: 2 as const },
  { key: 'kegiatan', label: 'Kegiatan Pembelajaran', type: 'textarea' as const, required: true, span: 2 as const },
  { key: 'penilaian', label: 'Teknik Penilaian', type: 'text' as const, required: true, span: 2 as const },
  { key: 'status', label: 'Status', type: 'select' as const, options: [{ value: 'Draft', label: 'Draft' }, { value: 'Selesai', label: 'Selesai' }], required: true },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'silabus', action:'update', id: row.id, payload } })
      const target = (data.value as any).silabus.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'silabus', action:'create', payload } })
    ;(data.value as any).silabus.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).silabus) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'silabus', action:'delete', id: row.id } })
    ;(data.value as any).silabus = (data.value as any).silabus.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'silabus'"
    :extra="{ mapel: myMapel }"
    title="Silabus"
    subtitle="Susun silabus berbasis kompetensi dengan kegiatan pembelajaran dan teknik penilaian."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="Silabus"
    add-label="Tambah Silabus"
    print-to="/cetak/silabus"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'kelas', label: 'Semua Kelas', options: kelasOptions },
      { key: 'status', label: 'Status', options: [{ value: 'Selesai', label: 'Selesai' }, { value: 'Draft', label: 'Draft' }] },
    ]"
    :search-keys="['kd', 'materi', 'kegiatan', 'penilaian', 'kelas']"
    search-placeholder="Cari materi atau kegiatan pembelajaran…"
    :initial="{ mapel: myMapel, kelas: myGuru?.kelas?.[0] ?? '', status: 'Draft', alokasi: 8 }"
    form-description="Gunakan bahasa yang ringkas dan terukur agar mudah diturunkan menjadi modul ajar."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 sm:grid-cols-3">
        <div class="card p-4 sm:col-span-2">
          <div class="flex items-start gap-3">
            <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <AppIcon name="sparkles" class="h-4 w-4" />
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-800">Silabus yang baik, pembelajaran yang terarah</p>
              <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                Pastikan setiap KD memiliki kegiatan pembelajaran yang mendorong berpikir kritis, kolaborasi, dan
                penerapan kontekstual.
              </p>
            </div>
          </div>
        </div>
        <div class="card flex items-center gap-3 p-4">
          <div class="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-700">
            <AppIcon name="clock" class="h-4 w-4" />
          </div>
          <div>
            <p class="text-[10px] text-slate-600">Total jam pelajaran</p>
            <p class="text-sm font-bold text-slate-800">{{ stats[1].value }}</p>
          </div>
        </div>
      </div>
    </template>
    <template #cell-materi="{ row }">
      <p class="font-medium text-slate-700">{{ row.materi }}</p>
      <p class="text-[10px] text-slate-600">{{ row.mapel }} · {{ row.kelas }}</p>
    </template>
    <template #cell-kegiatan="{ row }">
      <p class="max-w-md text-[11px] leading-relaxed text-slate-500">{{ row.kegiatan }}</p>
    </template>
    <template #cell-penilaian="{ row }">
      <span class="badge badge-slate">{{ row.penilaian }}</span>
    </template>
  </CrudWorkspace>
</template>
