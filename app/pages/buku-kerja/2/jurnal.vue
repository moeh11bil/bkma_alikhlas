<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala', 'admin'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { formatDate, percent } from '~/utils/format'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myGuruId = computed(() => user.value?.guruId ?? 1)
const myGuru = computed(() => data.value.guru.find((item) => item.id === myGuruId.value))

const rows = computed(() => {
  const source =
    role.value === 'kepala' || role.value === 'admin'
      ? data.value.jurnal
      : data.value.jurnal.filter((item) => item.guruId === myGuruId.value)
  return source
    .map((item) => ({ ...item }))
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
})

const stats = computed(() => {
  const totalSiswa = rows.value.reduce((sum, item) => sum + Number(item.hadir), 0)
  const totalSlot = rows.value.reduce((sum, item) => sum + Number(item.total), 0)
  const kelasUnik = new Set(rows.value.map((item) => item.kelas)).size
  return [
    { label: 'Entri Jurnal', value: rows.value.length, icon: 'notebook-pen', tone: 'emerald' as const, hint: 'semester ini' },
    { label: 'Kelas Diajar', value: kelasUnik, icon: 'users', tone: 'blue' as const, hint: 'kelas berbeda' },
    { label: 'Kehadiran Tercatat', value: `${totalSiswa}`, icon: 'user-check', tone: 'violet' as const, hint: 'siswa-hadir' },
    { label: 'Rata-rata Hadir', value: `${percent(totalSiswa, totalSlot)}%`, icon: 'trending-up', tone: 'amber' as const, progress: percent(totalSiswa, totalSlot) },
  ]
})

const kelasOptions = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  const source = owned.length ? data.value.kelas.filter((item) => owned.includes(item.nama)) : data.value.kelas
  return source.map((item) => ({ value: item.nama, label: item.nama }))
})
const myMapelList = computed(() => {
  const ids = Array.isArray((myGuru.value as any)?.mapelIds) ? (myGuru.value as any).mapelIds.map(Number) : []
  const byIds = data.value.mapel.filter((m) => ids.includes(m.id)).map((m) => m.nama)
  if (byIds.length) return byIds
  return String(myGuru.value?.mapel || '').split(',').map((s) => s.trim()).filter(Boolean)
})
const mapelOptions = computed(() => {
  const list = myMapelList.value
  const source = list.length ? list : data.value.mapel.map((item) => item.nama)
  return source.map((nama) => ({ value: nama, label: nama }))
})
const columns = [
  { key: 'tanggal', label: 'Tanggal', kind: 'date' as const, width: '14%' },
  { key: 'kelas', label: 'Kelas', width: '10%' },
  { key: 'mapel', label: 'Mapel', width: '14%' },
  { key: 'materi', label: 'Materi / Kegiatan', kind: 'sub' as const, subKey: 'metode' },
  { key: 'hadir', label: 'Hadir', align: 'center' as const, display: (row: Record<string, any>) => `${row.hadir}/${row.total}` },
  { key: 'catatan', label: 'Catatan' },
]

const fields = computed(() => [
  { key: 'tanggal', label: 'Tanggal', type: 'date' as const, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'materi', label: 'Materi / Kegiatan', type: 'text' as const, required: true, span: 2 as const },
  { key: 'metode', label: 'Metode Pembelajaran', type: 'text' as const, required: true, placeholder: 'Diskusi kelompok, PBL, …' },
  { key: 'hadir', label: 'Jumlah Hadir', type: 'number' as const, required: true, min: 0 },
  { key: 'total', label: 'Jumlah Siswa', type: 'number' as const, required: true, min: 1 },
  { key: 'catatan', label: 'Catatan / Refleksi', type: 'textarea' as const, span: 2 as const, placeholder: 'Catatan singkat pelaksanaan pembelajaran…' },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  const body = { ...payload, guruId: row?.guruId ?? myGuruId.value, mapel: payload.mapel || row?.mapel || myMapelList.value[0] || myGuru.value?.mapel || '' }
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'jurnal', action:'update', id: row.id, payload: body } })
      const target = data.value.jurnal.find((item) => item.id === row.id)
      if (target) Object.assign(target, body)
      toast.success('Jurnal diperbarui', `${formatDate(payload.tanggal)} · ${payload.kelas}`)
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'jurnal', action:'create', payload: body } })
    data.value.jurnal.unshift({ id: res?.row?.id ?? nextId(data.value.jurnal), ...body } as any)
    toast.success('Jurnal tersimpan', `${formatDate(payload.tanggal)} · ${payload.kelas}`)
  } catch (e:any) {
    toast.error('Gagal menyimpan jurnal', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'jurnal', action:'delete', id: row.id } })
    data.value.jurnal = data.value.jurnal.filter((item) => item.id !== row.id)
  } catch (e:any) {
    toast.error('Gagal menghapus jurnal', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const latest = computed(() => rows.value[0])
const todayCount = computed(() => rows.value.filter((item) => item.tanggal === new Date().toISOString().slice(0, 10)).length)
</script>

<template>
  <CrudWorkspace
    title="Jurnal Agenda Guru"
    subtitle="Catat pelaksanaan pembelajaran, kehadiran siswa, dan refleksi singkat setiap pertemuan."
    eyebrow="Buku Kerja 2 · Administrasi"
    entity="Jurnal"
    add-label="Tulis Jurnal"
    print-to="/cetak/jurnal"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'kelas', label: 'Semua Kelas', options: kelasOptions }]"
    :search-keys="['materi', 'metode', 'catatan', 'kelas', 'tanggal']"
    search-placeholder="Cari materi, metode, atau catatan…"
    :initial="{ tanggal: new Date().toISOString().slice(0, 10), kelas: myGuru?.kelas?.[0] ?? '', mapel: myMapelList[0] || '', hadir: 30, total: 34 }"
    form-description="Jurnal yang lengkap menjadi bukti pelaksanaan pembelajaran dan dasar penyusunan laporan."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
        <div class="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <AppIcon name="notebook-pen" class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-slate-800">Jurnal terakhir</p>
            <p v-if="latest" class="mt-0.5 truncate text-[11px] text-slate-500">
              {{ formatDate(latest.tanggal, true) }} · {{ latest.kelas }} · {{ latest.materi }}
            </p>
            <p v-else class="mt-0.5 text-[11px] text-slate-600">Belum ada jurnal tercatat.</p>
          </div>
          <span class="badge badge-green shrink-0">{{ latest?.hadir ?? 0 }}/{{ latest?.total ?? 0 }} hadir</span>
        </div>
        <div class="card flex items-center gap-3 p-4">
          <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <AppIcon name="calendar-check" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-[10px] text-slate-600">Jurnal hari ini</p>
            <p class="text-sm font-bold text-slate-800">{{ todayCount }} entri</p>
            <p class="text-[10px] text-slate-600">{{ rows.length }} entri semester ini</p>
          </div>
        </div>
      </div>
    </template>

    <template #cell-materi="{ row }">
      <p class="max-w-sm font-medium leading-snug text-slate-700">{{ row.materi }}</p>
      <p class="mt-0.5 text-[10px] text-slate-600">{{ row.metode }}</p>
    </template>
    <template #cell-catatan="{ row }">
      <p class="max-w-xs text-[11px] leading-relaxed text-slate-500">{{ row.catatan || '-' }}</p>
    </template>
    <template #cell-hadir="{ row }">
      <span
        class="badge"
        :class="percent(row.hadir, row.total) >= 90 ? 'badge-green' : percent(row.hadir, row.total) >= 80 ? 'badge-amber' : 'badge-rose'"
      >
        {{ row.hadir }}/{{ row.total }}
      </span>
    </template>
  </CrudWorkspace>
</template>
