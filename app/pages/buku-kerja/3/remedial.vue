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
const myKelasIds = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  return data.value.kelas.filter((item) => owned.includes(item.nama)).map((item) => item.id)
})

const rows = computed(() =>
  data.value.remedial
    .filter((item) => !myMapelList.value.length || myMapelList.value.includes(item.mapel))
    .map((item) => ({
      ...item,
      nama: data.value.siswa.find((student) => student.id === item.siswaId)?.nama ?? '-',
      nis: data.value.siswa.find((student) => student.id === item.siswaId)?.nis ?? '-',
    }))
)

const stats = computed(() => [
  { label: 'Program Remedial', value: rows.value.filter((item) => item.jenis === 'Remedial').length, icon: 'rotate-ccw', tone: 'rose' as const, hint: 'siswa di bawah KKM' },
  { label: 'Program Pengayaan', value: rows.value.filter((item) => item.jenis === 'Pengayaan').length, icon: 'star', tone: 'emerald' as const },
  { label: 'Tuntas Setelah Program', value: rows.value.filter((item) => item.status === 'Tuntas' || item.status === 'Selesai').length, icon: 'check-circle-2', tone: 'blue' as const },
  { label: 'Rata-rata Kenaikan', value: rows.value.length ? Math.round(rows.value.reduce((sum, item) => sum + (item.nilaiAkhir - item.nilaiAwal), 0) / rows.value.length) : 0, icon: 'trending-up', tone: 'violet' as const, hint: 'poin' },
])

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
const siswaOptions = computed(() => {
  const source = myKelasIds.value.length ? data.value.siswa.filter((item) => myKelasIds.value.includes(item.kelasId)) : data.value.siswa
  return source.map((item) => ({ value: item.id, label: `${item.nama} · ${data.value.kelas.find((k) => k.id === item.kelasId)?.nama ?? ''}` }))
})

const columns = [
  { key: 'nama', label: 'Nama Siswa', kind: 'sub' as const, subKey: 'nis' },
  { key: 'jenis', label: 'Jenis', kind: 'badge' as const, align: 'center' as const },
  { key: 'mapel', label: 'Mapel' },
  { key: 'nilaiAwal', label: 'Nilai Awal', align: 'right' as const, kind: 'number' as const },
  { key: 'nilaiAkhir', label: 'Nilai Akhir', align: 'right' as const, kind: 'number' as const },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
  { key: 'tanggal', label: 'Tanggal', kind: 'date' as const },
]

const fields = computed(() => [
  { key: 'siswaId', label: 'Siswa', type: 'select' as const, options: siswaOptions.value, required: true, span: 2 as const },
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'jenis', label: 'Jenis Program', type: 'select' as const, options: [{ value: 'Remedial', label: 'Remedial' }, { value: 'Pengayaan', label: 'Pengayaan' }], required: true },
  { key: 'status', label: 'Status', type: 'select' as const, options: [{ value: 'Tuntas', label: 'Tuntas' }, { value: 'Belum tuntas', label: 'Belum tuntas' }, { value: 'Selesai', label: 'Selesai' }], required: true },
  { key: 'nilaiAwal', label: 'Nilai Awal', type: 'number' as const, required: true, min: 0, max: 100 },
  { key: 'nilaiAkhir', label: 'Nilai Akhir', type: 'number' as const, required: true, min: 0, max: 100 },
  { key: 'tanggal', label: 'Tanggal Pelaksanaan', type: 'date' as const, required: true },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'remedial', action:'update', id: row.id, payload } })
      const target = (data.value as any).remedial.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'remedial', action:'create', payload } })
    ;(data.value as any).remedial.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).remedial) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'remedial', action:'delete', id: row.id } })
    ;(data.value as any).remedial = (data.value as any).remedial.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'remedial'"
    :extra="{ mapel: myMapel }"
    title="Remedial & Pengayaan"
    subtitle="Catat program perbaikan dan penguatan nilai siswa setelah asesmen."
    eyebrow="Buku Kerja 3 · Penilaian"
    entity="Program"
    add-label="Tambah Program"
    print-to="/cetak/remedial"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'jenis', label: 'Jenis', options: [{ value: 'Remedial', label: 'Remedial' }, { value: 'Pengayaan', label: 'Pengayaan' }] },
      { key: 'kelas', label: 'Kelas', options: kelasOptions },
      { key: 'status', label: 'Status', options: [{ value: 'Tuntas', label: 'Tuntas' }, { value: 'Belum tuntas', label: 'Belum tuntas' }, { value: 'Selesai', label: 'Selesai' }] },
    ]"
    :search-keys="['nama', 'nis', 'mapel', 'kelas']"
    search-placeholder="Cari siswa atau mata pelajaran…"
    :initial="{ jenis: 'Remedial', status: 'Belum tuntas', mapel: myMapel, kelas: myGuru?.kelas?.[0] ?? '', nilaiAwal: 65, nilaiAkhir: 75, tanggal: new Date().toISOString().slice(0, 10) }"
    form-description="Nilai akhir remedial menggantikan nilai awal apabila telah mencapai KKM."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="card flex items-start gap-3 p-4">
          <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-700">
            <AppIcon name="rotate-ccw" class="h-4 w-4" />
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-800">Remedial terarah</p>
            <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">Fokus pada indikator yang belum dikuasai. Berikan pendampingan dan asesmen ulang setelah program selesai.</p>
          </div>
        </div>
        <div class="card flex items-start gap-3 p-4">
          <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <AppIcon name="star" class="h-4 w-4" />
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-800">Pengayaan bermakna</p>
            <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">Berikan tantangan proyek atau soal HOTS bagi siswa yang telah mencapai KKM agar potensi mereka berkembang.</p>
          </div>
        </div>
      </div>
    </template>
    <template #cell-nama="{ row }">
      <p class="font-medium text-slate-700">{{ row.nama }}</p>
      <p class="text-[10px] text-slate-600">{{ row.nis }} · {{ row.kelas }}</p>
    </template>
    <template #cell-nilaiAwal="{ value }">
      <span class="tabular-nums text-slate-500">{{ value }}</span>
    </template>
    <template #cell-nilaiAkhir="{ row }">
      <span class="font-semibold" :class="row.nilaiAkhir >= row.nilaiAwal ? 'text-emerald-700' : 'text-rose-700'">
        {{ row.nilaiAkhir }}
      </span>
      <span class="ml-1 text-[10px] text-slate-600">({{ row.nilaiAkhir - row.nilaiAwal > 0 ? '+' : '' }}{{ row.nilaiAkhir - row.nilaiAwal }})</span>
    </template>
  </CrudWorkspace>
</template>
