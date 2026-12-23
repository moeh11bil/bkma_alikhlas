<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala', 'admin'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myGuruId = computed(() => user.value?.guruId ?? 1)
const myGuru = computed(() => data.value.guru.find((item) => item.id === myGuruId.value))

const rows = computed(() => {
  const source =
    role.value === 'kepala' || role.value === 'admin'
      ? data.value.jadwal
      : data.value.jadwal.filter((item) => item.guruId === myGuruId.value)
  return source.map((item) => ({ ...item }))
})

const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

const stats = computed(() => [
  { label: 'Sesi per Minggu', value: rows.value.length, icon: 'calendar-clock', tone: 'emerald' as const, hint: 'pertemuan terjadwal' },
  { label: 'Hari Aktif', value: new Set(rows.value.map((item) => item.hari)).size, icon: 'calendar-days', tone: 'blue' as const, hint: 'hari mengajar' },
  { label: 'Kelas Diajar', value: new Set(rows.value.map((item) => item.kelas)).size, icon: 'users', tone: 'violet' as const },
  { label: 'Ruang Digunakan', value: new Set(rows.value.map((item) => item.ruang)).size, icon: 'school', tone: 'amber' as const },
])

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
  { key: 'hari', label: 'Hari' },
  { key: 'jam', label: 'Jam' },
  { key: 'kelas', label: 'Kelas' },
  { key: 'mapel', label: 'Mata Pelajaran' },
  { key: 'ruang', label: 'Ruang', align: 'center' as const },
]

const fields = [
  { key: 'hari', label: 'Hari', type: 'select' as const, required: true, options: days.map((day) => ({ value: day, label: day })) },
  { key: 'jam', label: 'Jam Mengajar', type: 'text' as const, required: true, placeholder: '07.00–08.30' },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'ruang', label: 'Ruang', type: 'text' as const, required: true, placeholder: 'R-101' },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'jadwal', action:'update', id: row.id, payload } })
      const target = (data.value as any).jadwal.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'jadwal', action:'create', payload } })
    ;(data.value as any).jadwal.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).jadwal) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'jadwal', action:'delete', id: row.id } })
    ;(data.value as any).jadwal = (data.value as any).jadwal.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'jadwal'"
    :extra="{ guruId: myGuruId }"
    title="Jadwal Mengajar"
    subtitle="Atur jadwal mingguan mengajar per kelas, jam, dan ruang."
    eyebrow="Buku Kerja 3 · Pelaksanaan"
    entity="Jadwal"
    add-label="Tambah Jadwal"
    print-to="/cetak/jadwal"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'hari', label: 'Semua Hari', options: days.map((day) => ({ value: day, label: day })) }]"
    :search-keys="['hari', 'jam', 'kelas', 'mapel', 'ruang']"
    search-placeholder="Cari kelas, mapel, atau ruang…"
    :initial="{ hari: 'Senin', jam: '07.00–08.30', kelas: myGuru?.kelas?.[0] ?? '', mapel: myMapelList[0] || '', ruang: 'R-101' }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="card overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <div>
            <p class="text-sm font-semibold text-slate-900">Papan Jadwal Mingguan</p>
            <p class="text-[11px] text-slate-500">{{ myGuru?.nama }} · {{ myMapelList.join(', ') || myGuru?.mapel }}</p>
          </div>
          <span class="badge badge-green">{{ rows.length }} sesi</span>
        </div>
        <div class="scroll-thin overflow-x-auto p-4">
          <div class="grid min-w-[48rem] grid-cols-6 gap-2">
            <div v-for="day in days" :key="day" class="min-w-0">
              <p class="mb-1.5 rounded-md bg-slate-100 py-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-600">{{ day }}</p>
              <div class="space-y-1.5">
                <div
                  v-for="item in rows.filter((row) => row.hari === day)"
                  :key="item.id"
                  class="rounded-lg border border-emerald-100 bg-emerald-50/70 p-2"
                >
                  <p class="text-[10px] font-bold text-emerald-700">{{ item.jam }}</p>
                  <p class="mt-0.5 truncate text-[10px] font-semibold text-slate-700">{{ item.mapel }}</p>
                  <p class="text-[9px] text-slate-600">{{ item.kelas }} · {{ item.ruang }}</p>
                </div>
                <p v-if="!rows.some((row) => row.hari === day)" class="rounded-lg border border-dashed border-slate-200 py-3 text-center text-[9px] text-slate-500">Kosong</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
