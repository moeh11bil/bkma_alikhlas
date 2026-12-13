<script setup lang="ts">
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { percent } from '~/utils/format'

definePageMeta({ roles: ['admin'] })

const data = useData()
const toast = useToast()
const { refreshData } = useAuth()

const rows = computed(() =>
  data.value.kelas.map((item) => {
    const jumlahSiswa = data.value.siswa.filter((siswa) => siswa.kelasId === item.id).length
    return {
      ...item,
      jumlahSiswa,
      kapasitas: percent(jumlahSiswa, item.jumlah),
    }
  })
)

const stats = computed(() => {
  const totalSiswa = data.value.siswa.length
  const totalKapasitas = data.value.kelas.reduce((sum, item) => sum + Number(item.jumlah), 0)
  const tanpaWali = data.value.kelas.filter((item) => !item.waliId).length
  return [
    { label: 'Total Kelas', value: data.value.kelas.length, icon: 'layers', tone: 'emerald' as const, hint: 'rombel aktif' },
    { label: 'Total Siswa', value: totalSiswa, icon: 'graduation-cap', tone: 'blue' as const, hint: 'seluruh kelas' },
    { label: 'Okupansi', value: `${percent(totalSiswa, totalKapasitas)}%`, icon: 'chart-column', tone: 'violet' as const, progress: percent(totalSiswa, totalKapasitas), hint: 'terhadap kapasitas' },
    { label: 'Tanpa Wali', value: tanpaWali, icon: 'user-cog', tone: 'amber' as const, hint: 'perlu ditetapkan' },
  ]
})

const guruOptions = computed(() =>
  data.value.guru.map((item) => ({ value: item.id, label: `${item.nama} - ${item.mapel}` }))
)

const fields = computed(() => [
  { key: 'nama', label: 'Nama Kelas', type: 'text' as const, required: true, placeholder: 'Contoh: X IPA 1' },
  { key: 'tingkat', label: 'Tingkat', type: 'select' as const, required: true, options: [
    { value: 'X', label: 'X' },
    { value: 'XI', label: 'XI' },
    { value: 'XII', label: 'XII' },
  ] },
  { key: 'waliId', label: 'Wali Kelas', type: 'select' as const, options: guruOptions.value, span: 2 as const, hint: 'Wali kelas akan muncul pada blok tanda tangan dokumen wali kelas.' },
  { key: 'jumlah', label: 'Kapasitas Siswa', type: 'number' as const, required: true, min: 1, max: 60 },
  { key: 'ruang', label: 'Ruang Kelas', type: 'text' as const, required: true, placeholder: 'Contoh: R-101' },
])

const columns = [
  { key: 'nama', label: 'Kelas', kind: 'sub' as const, subKey: 'tingkat', width: '18%' },
  { key: 'wali', label: 'Wali Kelas' },
  { key: 'ruang', label: 'Ruang', kind: 'mono' as const, align: 'center' as const },
  { key: 'jumlahSiswa', label: 'Siswa', kind: 'number' as const, align: 'center' as const },
  { key: 'jumlah', label: 'Kapasitas', kind: 'number' as const, align: 'center' as const },
  { key: 'kapasitas', label: 'Okupansi', kind: 'progress' as const },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  const wali = data.value.guru.find((item) => item.id === Number(payload.waliId))
  const patch: any = {
    nama: payload.nama,
    tingkat: payload.tingkat,
    waliId: Number(payload.waliId) || null,
    jumlah: Number(payload.jumlah),
    ruang: payload.ruang,
  }
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'kelas', action:'update', id: row.id, payload: patch } })
      const target = data.value.kelas.find((item) => item.id === row.id)
      if (target) Object.assign(target, { ...patch, wali: wali?.nama ?? 'Belum ditetapkan' })
      if (row.nama !== patch.nama) {
        for (const guru of data.value.guru) {
          guru.kelas = guru.kelas.map((nama) => (nama === row.nama ? patch.nama : nama))
        }
      }
      toast.success('Data kelas diperbarui', payload.nama)
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'kelas', action:'create', payload: patch } })
    const created = res?.row
    data.value.kelas.push({ id: created?.id ?? nextId(data.value.kelas), ...patch, wali: wali?.nama ?? 'Belum ditetapkan' } as any)
    toast.success('Kelas ditambahkan', payload.nama)
  } catch (e:any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'kelas', action:'delete', id: row.id } })
    data.value.kelas = data.value.kelas.filter((item) => item.id !== row.id)
    for (const guru of data.value.guru) {
      guru.kelas = guru.kelas.filter((nama) => nama !== row.nama)
    }
    toast.success('Kelas dihapus', row.nama)
  } catch (e:any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function bulkRemove(items: Record<string, any>[]) {
  try {
    await $fetch('/api/crud', {
      method: 'POST',
      body: { table: 'kelas', action: 'deleteMany', ids: items.map((item) => item.id) },
    })
    await refreshData()
    toast.success(`${items.length} kelas dihapus`, 'Kelas juga dilepas dari daftar kelas ajar guru.')
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    title="Data Kelas"
    subtitle="Atur rombongan belajar, wali kelas, kapasitas, dan ruang. Data kelas dipakai lintas modul buku kerja."
    eyebrow="Administrasi · Master Data"
    entity="Kelas"
    import-type="kelas"
    import-label="Kelas"
    add-label="Tambah Kelas"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'tingkat', label: 'Semua Tingkat', options: [
        { value: 'X', label: 'Kelas X' },
        { value: 'XI', label: 'Kelas XI' },
        { value: 'XII', label: 'Kelas XII' },
      ] },
    ]"
    :search-keys="['nama', 'wali', 'ruang', 'tingkat']"
    search-placeholder="Cari kelas, wali, atau ruang…"
    :initial="{ tingkat: 'X', jumlah: 32, waliId: data.guru[0]?.id ?? 1 }"
    form-description="Satu kelas memiliki satu wali kelas. Pastikan kapasitas sesuai jumlah siswa aktif."
    bulk-delete
    @save="save"
    @delete="remove"
    @bulk-delete="bulkRemove"
  >
    <template #before>
      <div class="grid gap-3 sm:grid-cols-3">
        <div
          v-for="item in [
            { label: 'Kelas X', count: rows.filter((row) => row.tingkat === 'X').length, tone: 'bg-emerald-50 text-emerald-700', icon: 'layers' },
            { label: 'Kelas XI', count: rows.filter((row) => row.tingkat === 'XI').length, tone: 'bg-blue-50 text-blue-700', icon: 'layers' },
            { label: 'Kelas XII', count: rows.filter((row) => row.tingkat === 'XII').length, tone: 'bg-violet-50 text-violet-700', icon: 'layers' },
          ]"
          :key="item.label"
          class="card flex items-center gap-3 p-4"
        >
          <div class="grid h-10 w-10 place-items-center rounded-xl" :class="item.tone">
            <AppIcon :name="item.icon" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-lg font-bold leading-none text-slate-800">{{ item.count }}</p>
            <p class="mt-1 text-[11px] text-slate-500">{{ item.label }}</p>
          </div>
        </div>
      </div>
    </template>

    <template #cell-nama="{ row }">
      <p class="font-semibold text-slate-700">{{ row.nama }}</p>
      <p class="text-[10px] text-slate-600">Tingkat {{ row.tingkat }}</p>
    </template>
    <template #cell-wali="{ row }">
      <p class="text-xs font-medium text-slate-700">{{ row.wali }}</p>
      <p class="text-[10px] text-slate-600">{{ row.jumlahSiswa }} siswa terdaftar</p>
    </template>
    <template #cell-kapasitas="{ row }">
      <div class="flex items-center justify-end gap-2">
        <ProgressBar :value="row.kapasitas" :tone="row.kapasitas >= 90 ? 'amber' : 'emerald'" size="sm" class="max-w-[90px]" label="Okupansi" />
        <span class="w-9 text-right text-[11px] font-semibold text-slate-600">{{ row.kapasitas }}%</span>
      </div>
    </template>
  </CrudWorkspace>
</template>
