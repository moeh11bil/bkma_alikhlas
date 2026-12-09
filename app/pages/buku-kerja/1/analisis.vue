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
      ? data.value.analisis.filter((item) => item.mapel === myMapel.value)
      : data.value.analisis
  return source.map((item) => ({ ...item }))
})

const stats = computed(() => {
  const selesai = rows.value.filter((item) => item.status === 'Selesai').length
  const draft = rows.value.filter((item) => item.status === 'Draft').length
  return [
    { label: 'Total Kompetensi', value: rows.value.length, icon: 'list-checks', tone: 'emerald' as const, hint: 'KD terdaftar' },
    { label: 'Selesai Dianalisis', value: selesai, icon: 'check-circle-2', tone: 'blue' as const, hint: 'siap digunakan' },
    { label: 'Masih Draft', value: draft, icon: 'file-pen-line', tone: 'amber' as const, hint: 'perlu ditinjau' },
    {
      label: 'Cakupan',
      value: `${rows.value.length ? Math.round((selesai / rows.value.length) * 100) : 0}%`,
      icon: 'trending-up',
      tone: 'violet' as const,
      progress: rows.value.length ? Math.round((selesai / rows.value.length) * 100) : 0,
    },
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
  { key: 'kd', label: 'KD', kind: 'mono' as const, width: '8%' },
  { key: 'kompetensi', label: 'Kompetensi Dasar', kind: 'text' as const },
  { key: 'indikator', label: 'Indikator Pencapaian', kind: 'text' as const },
  { key: 'kelas', label: 'Kelas' },
  { key: 'semester', label: 'Semester' },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

const fields = [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'semester', label: 'Semester', type: 'select' as const, options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }], required: true },
  { key: 'kd', label: 'Kode KD', type: 'text' as const, placeholder: 'Contoh: 3.1', required: true },
  { key: 'kompetensi', label: 'Kompetensi Dasar', type: 'textarea' as const, required: true, span: 2 as const },
  { key: 'indikator', label: 'Indikator Pencapaian', type: 'textarea' as const, required: true, span: 2 as const },
  { key: 'status', label: 'Status', type: 'select' as const, options: [{ value: 'Draft', label: 'Draft' }, { value: 'Selesai', label: 'Selesai' }], required: true },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'analisis', action:'update', id: row.id, payload } })
      const target = (data.value as any).analisis.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'analisis', action:'create', payload } })
    ;(data.value as any).analisis.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).analisis) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'analisis', action:'delete', id: row.id } })
    ;(data.value as any).analisis = (data.value as any).analisis.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'analisis'"
    :extra="{ mapel: myMapel }"
    title="Analisis SKL, KI, KD"
    subtitle="Petakan kompetensi dasar dan indikator pencapaian untuk setiap kelas yang Anda ampu."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="Analisis"
    add-label="Tambah Analisis"
    print-to="/cetak/analisis"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'kelas', label: 'Semua Kelas', options: kelasOptions },
      { key: 'semester', label: 'Semester', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] },
      { key: 'status', label: 'Status', options: [{ value: 'Selesai', label: 'Selesai' }, { value: 'Draft', label: 'Draft' }] },
    ]"
    :search-keys="['kd', 'kompetensi', 'indikator', 'kelas']"
    search-placeholder="Cari KD, kompetensi, atau indikator…"
    :initial="{ mapel: myMapel, kelas: myGuru?.kelas?.[0] ?? '', semester: 'Ganjil', status: 'Draft' }"
    form-description="Analisis menjadi dasar penyusunan silabus dan modul ajar."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="flex flex-col gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
        <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
          <AppIcon name="info" class="h-4 w-4" />
        </div>
        <p class="text-[11px] leading-relaxed text-emerald-800">
          Klik <strong>Tambah Analisis</strong> untuk memetakan KD baru, atau gunakan tombol pensil untuk memperbarui
          indikator. Semua perubahan tersimpan otomatis dan siap dicetak.
        </p>
      </div>
    </template>
    <template #cell-kompetensi="{ row }">
      <p class="max-w-md font-medium leading-snug text-slate-700">{{ row.kompetensi }}</p>
    </template>
    <template #cell-indikator="{ row }">
      <p class="max-w-md text-[11px] leading-relaxed text-slate-500">{{ row.indikator }}</p>
    </template>
    <template #cell-kd="{ value }">
      <span class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">{{ value }}</span>
    </template>
  </CrudWorkspace>
</template>
