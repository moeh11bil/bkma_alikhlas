<script setup lang="ts">
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

definePageMeta({ roles: ['admin'] })

const data = useData()
const toast = useToast()
const { refreshData } = useAuth()

const rows = computed(() =>
  data.value.siswa.map((item) => ({
    ...item,
    kelasNama: data.value.kelas.find((kelas) => kelas.id === item.kelasId)?.nama ?? '-',
  }))
)

const kelasOptions = computed(() =>
  data.value.kelas.map((item) => ({ value: item.id, label: `${item.nama} (${item.jumlah} siswa)` }))
)

const stats = computed(() => {
  const putra = data.value.siswa.filter((item) => item.gender === 'L').length
  const putri = data.value.siswa.filter((item) => item.gender === 'P').length
  return [
    { label: 'Total Siswa', value: data.value.siswa.length, icon: 'graduation-cap', tone: 'emerald' as const, hint: 'aktif terdaftar' },
    { label: 'Putra', value: putra, icon: 'user', tone: 'blue' as const, hint: 'siswa laki-laki' },
    { label: 'Putri', value: putri, icon: 'user-check', tone: 'violet' as const, hint: 'siswa perempuan' },
    { label: 'Rombel', value: data.value.kelas.length, icon: 'layers', tone: 'amber' as const, hint: 'kelas terisi' },
  ]
})

const fields = computed(() => [
  { key: 'nama', label: 'Nama Lengkap Siswa', type: 'text' as const, required: true, span: 2 as const },
  { key: 'nis', label: 'NIS', type: 'text' as const, required: true, placeholder: 'Nomor induk siswa' },
  { key: 'nisn', label: 'NISN', type: 'text' as const, placeholder: 'Nomor induk siswa nasional' },
  { key: 'kelasId', label: 'Kelas', type: 'select' as const, required: true, options: kelasOptions.value },
  { key: 'gender', label: 'Jenis Kelamin', type: 'select' as const, required: true, options: [
    { value: 'L', label: 'Laki-laki' },
    { value: 'P', label: 'Perempuan' },
  ] },
  { key: 'telepon', label: 'Nomor Telepon', type: 'text' as const, placeholder: '08xxxxxxxxxx' },
  { key: 'status', label: 'Status', type: 'select' as const, required: true, options: [
    { value: 'Aktif', label: 'Aktif' },
    { value: 'Lulus', label: 'Lulus' },
    { value: 'Pindah', label: 'Pindah' },
    { value: 'Nonaktif', label: 'Nonaktif' },
  ] },
])

const columns = [
  { key: 'nama', label: 'Nama Siswa' },
  { key: 'kelasNama', label: 'Kelas', align: 'center' as const },
  { key: 'nis', label: 'NIS', kind: 'mono' as const },
  { key: 'nisn', label: 'NISN', kind: 'mono' as const },
  { key: 'gender', label: 'JK', align: 'center' as const },
  { key: 'telepon', label: 'Telepon' },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  const patch: any = { ...payload, kelasId: Number(payload.kelasId), gender: payload.gender === 'P' ? 'P' : 'L' }
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'siswa', action:'update', id: row.id, payload: patch } })
      const target = data.value.siswa.find((item) => item.id === row.id)
      if (target) Object.assign(target, patch)
      toast.success('Data siswa diperbarui', payload.nama)
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'siswa', action:'create', payload: patch } })
    const created = res?.row
    data.value.siswa.push({ id: created?.id ?? nextId(data.value.siswa), ...patch } as any)
    toast.success('Siswa ditambahkan', `${payload.nama} · ${data.value.kelas.find((item) => item.id === Number(payload.kelasId))?.nama ?? ''}`)
  } catch (e:any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'siswa', action:'delete', id: row.id } })
    data.value.siswa = data.value.siswa.filter((item) => item.id !== row.id)
    data.value.kehadiranSiswa = data.value.kehadiranSiswa.filter((item) => item.siswaId !== row.id)
    data.value.nilai = data.value.nilai.filter((item) => item.siswaId !== row.id)
    toast.success('Siswa dihapus', row.nama)
  } catch (e:any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function bulkRemove(items: Record<string, any>[]) {
  try {
    await $fetch('/api/crud', {
      method: 'POST',
      body: { table: 'siswa', action: 'deleteMany', ids: items.map((item) => item.id) },
    })
    await refreshData()
    toast.success(`${items.length} siswa dihapus`, 'Catatan kehadiran dan nilai terkait juga dihapus.')
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    title="Data Siswa"
    subtitle="Kelola identitas siswa, kelas, dan status. Data ini menjadi sumber daftar hadir, nilai, dan rekap kelas."
    eyebrow="Administrasi · Master Data"
    entity="Siswa"
    import-type="siswa"
    import-label="Siswa"
    add-label="Tambah Siswa"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'kelasId', label: 'Semua Kelas', options: kelasOptions }]"
    :search-keys="['nama', 'nis', 'nisn', 'telepon', 'kelasNama']"
    search-placeholder="Cari nama, NIS, atau NISN…"
    :initial="{ kelasId: data.kelas[0]?.id ?? 1, gender: 'L', status: 'Aktif' }"
    form-description="Menghapus siswa juga menghapus catatan kehadiran dan nilai yang terkait."
    :page-size="10"
    bulk-delete
    @save="save"
    @delete="remove"
    @bulk-delete="bulkRemove"
  >
    <template #before>
      <div class="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <AppIcon name="graduation-cap" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">Data siswa terpadu</p>
            <p class="mt-0.5 max-w-xl text-[11px] leading-relaxed text-slate-500">
              Kelas siswa menentukan daftar hadir, daftar nilai, dan rekap wali kelas. Perubahan kelas
              langsung memindahkan siswa pada rekap kelas tujuan.
            </p>
          </div>
        </div>
        <div class="flex shrink-0 gap-2">
          <span class="badge badge-green">{{ data.siswa.length }} terdaftar</span>
          <span class="badge badge-slate">{{ data.kelas.length }} kelas</span>
        </div>
      </div>
    </template>

    <template #cell-nama="{ row }">
      <div class="flex items-center gap-2.5">
        <span
          class="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[10px] font-bold"
          :class="row.gender === 'P' ? 'bg-violet-50 text-violet-600' : 'bg-blue-50 text-blue-600'"
        >
          {{ row.nama.slice(0, 2).toUpperCase() }}
        </span>
        <div class="min-w-0">
          <p class="truncate font-medium text-slate-700">{{ row.nama }}</p>
          <p class="truncate text-[10px] text-slate-600">{{ row.kelasNama }} · {{ row.status }}</p>
        </div>
      </div>
    </template>
    <template #cell-kelasNama="{ value }">
      <span class="badge badge-slate">{{ value }}</span>
    </template>
    <template #cell-gender="{ value }">
      <span class="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold" :class="value === 'P' ? 'bg-violet-100 text-violet-700' : 'bg-blue-100 text-blue-700'">
        {{ value }}
      </span>
    </template>
  </CrudWorkspace>
</template>
