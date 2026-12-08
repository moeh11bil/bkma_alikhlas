<script setup lang="ts">
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { formatDate } from '~/utils/format'

definePageMeta({ roles: ['wali_kelas', 'kepala', 'admin'] })

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myKelas = computed(() => {
  if (user.value?.kelasWali) return user.value.kelasWali
  const owned = data.value.kelas.find((item) => item.waliId === user.value?.guruId)
  return owned?.nama ?? data.value.kelas[0]?.nama ?? 'X IPA 1'
})

const isWali = computed(() => role.value === 'wali_kelas')

const rows = computed(() => {
  const source = isWali.value
    ? data.value.agendaKelas.filter((item) => item.kelas === myKelas.value)
    : data.value.agendaKelas
  return source
    .map((item) => ({ ...item }))
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
})

const kelasOptions = computed(() =>
  isWali.value
    ? [{ value: myKelas.value, label: myKelas.value }]
    : data.value.kelas.map((item) => ({ value: item.nama, label: item.nama }))
)

const stats = computed(() => {
  const now = new Date()
  const month = now.getMonth()
  const year = now.getFullYear()
  const thisMonth = rows.value.filter((item) => {
    const date = new Date(`${item.tanggal}T00:00:00`)
    return date.getMonth() === month && date.getFullYear() === year
  }).length
  const kelasUnik = new Set(rows.value.map((item) => item.kelas)).size
  return [
    { label: 'Agenda Tercatat', value: rows.value.length, icon: 'notebook-tabs', tone: 'emerald' as const, hint: 'kegiatan kelas' },
    { label: 'Bulan Ini', value: thisMonth, icon: 'calendar-days', tone: 'blue' as const, hint: 'agenda terbaru' },
    { label: 'Kelas Binaan', value: isWali.value ? 1 : kelasUnik, icon: 'users', tone: 'violet' as const },
    { label: 'Agenda Terakhir', value: rows.value[0] ? formatDate(rows.value[0].tanggal) : '-', icon: 'history', tone: 'amber' as const },
  ]
})

const fields = computed(() => [
  { key: 'tanggal', label: 'Tanggal', type: 'date' as const, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'kegiatan', label: 'Kegiatan', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Contoh: Musyawarah kelas…' },
  { key: 'catatan', label: 'Catatan / Hasil', type: 'textarea' as const, required: true, span: 2 as const },
  { key: 'penanggungJawab', label: 'Penanggung Jawab', type: 'text' as const, required: true, span: 2 as const },
])

const columns = [
  { key: 'tanggal', label: 'Tanggal', kind: 'date' as const, width: '15%' },
  { key: 'kegiatan', label: 'Kegiatan', kind: 'sub' as const, subKey: 'kelas' },
  { key: 'catatan', label: 'Catatan / Hasil' },
  { key: 'penanggungJawab', label: 'Penanggung Jawab' },
]

const waliNama = computed(() => {
  const kelas = data.value.kelas.find((item) => item.nama === myKelas.value)
  return kelas?.wali ?? user.value?.nama ?? ''
})

const printTo = computed(() => `/cetak/agenda-kelas?kelas=${encodeURIComponent(myKelas.value)}`)

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'agendaKelas', action:'update', id: row.id, payload } })
      const target = (data.value as any).agendaKelas.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'agendaKelas', action:'create', payload } })
    ;(data.value as any).agendaKelas.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).agendaKelas) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'agendaKelas', action:'delete', id: row.id } })
    ;(data.value as any).agendaKelas = (data.value as any).agendaKelas.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'agendaKelas'"
    :extra="{ guruId: user?.guruId ?? null }"
    title="Agenda Kelas"
    subtitle="Catat kegiatan pembinaan, musyawarah, dan pendampingan kelas binaan Anda."
    eyebrow="Wali Kelas · Pembinaan"
    entity="Agenda"
    add-label="Tambah Agenda"
    :print-to="printTo"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="isWali ? [] : [{ key: 'kelas', label: 'Semua Kelas', options: kelasOptions }]"
    :search-keys="['kegiatan', 'catatan', 'penanggungJawab', 'kelas']"
    search-placeholder="Cari kegiatan atau catatan…"
    :initial="{ tanggal: new Date().toISOString().slice(0, 10), kelas: myKelas, penanggungJawab: waliNama }"
    form-description="Agenda kelas menjadi bukti pembinaan dan dapat dilampirkan pada laporan wali kelas."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <div class="card overflow-hidden bg-gradient-to-br from-violet-700 via-violet-600 to-emerald-600 p-5 text-white">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200">Kelas Binaan</p>
              <h2 class="mt-1 break-words text-xl font-bold leading-tight sm:text-2xl">{{ myKelas }}</h2>
              <p class="mt-1 text-[11px] text-violet-100/85">{{ waliNama }}</p>
            </div>
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <AppIcon name="notebook-tabs" class="h-5 w-5" />
            </span>
          </div>
          <div class="mt-4 flex flex-wrap gap-2 text-[11px]">
            <span class="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5">
              <AppIcon name="users" class="h-3.5 w-3.5" /> {{ data.siswa.filter((item) => data.kelas.find((k) => k.id === item.kelasId)?.nama === myKelas).length }} siswa
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5">
              <AppIcon name="calendar-check" class="h-3.5 w-3.5" /> {{ rows.length }} agenda
            </span>
          </div>
        </div>
        <div class="card p-4">
          <p class="text-xs font-semibold text-slate-800">Agenda terakhir</p>
          <template v-if="rows[0]">
            <p class="mt-2 line-clamp-2 text-[12px] font-medium leading-snug text-slate-700">{{ rows[0].kegiatan }}</p>
            <p class="mt-1 text-[10px] text-slate-400">{{ formatDate(rows[0].tanggal, true) }}</p>
            <p class="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{{ rows[0].catatan }}</p>
          </template>
          <p v-else class="mt-2 text-[11px] text-slate-400">Belum ada agenda tercatat.</p>
        </div>
      </div>
    </template>

    <template #cell-kegiatan="{ row }">
      <p class="max-w-md font-medium leading-snug text-slate-700">{{ row.kegiatan }}</p>
      <p class="mt-0.5 text-[10px] text-slate-400">{{ row.kelas }}</p>
    </template>
    <template #cell-catatan="{ row }">
      <p class="max-w-sm text-[11px] leading-relaxed text-slate-500">{{ row.catatan }}</p>
    </template>
  </CrudWorkspace>
</template>
