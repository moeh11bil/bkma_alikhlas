<script setup lang="ts">
import { computed } from 'vue'
import { computeFinal, formatDate, percent } from '~/utils/format'

const { user } = useAuth()
const data = useData()

const kelasNama = computed(() => user.value?.kelasWali ?? 'X IPA 1')
const periodeLabel = computed(() => {
  const pengaturan = data.value.pengaturan
  return pengaturan ? `${pengaturan.semester} ${pengaturan.tahunAjaran}` : ''
})
const kelas = computed(() => data.value.kelas.find((item) => item.nama === kelasNama.value))
const siswaKelas = computed(() =>
  data.value.siswa.filter((item) => item.kelasId === kelas.value?.id)
)

const rekapKehadiran = computed(() =>
  siswaKelas.value.map((siswa) => {
    const record = data.value.kehadiranSiswa.find((item) => item.siswaId === siswa.id)
    const hadir = record?.hadir ?? 0
    const total = hadir + (record?.sakit ?? 0) + (record?.izin ?? 0) + (record?.alpa ?? 0)
    return { ...siswa, ...record, persen: percent(hadir, total) }
  })
)

const totals = computed(() =>
  rekapKehadiran.value.reduce(
    (acc, item) => {
      acc.hadir += item.hadir ?? 0
      acc.sakit += item.sakit ?? 0
      acc.izin += item.izin ?? 0
      acc.alpa += item.alpa ?? 0
      return acc
    },
    { hadir: 0, sakit: 0, izin: 0, alpa: 0 }
  )
)
const totalHari = computed(
  () => totals.value.hadir + totals.value.sakit + totals.value.izin + totals.value.alpa
)
const persenHadir = computed(() => percent(totals.value.hadir, totalHari.value))

const agenda = computed(() =>
  data.value.agendaKelas.filter((item) => item.kelas === kelasNama.value)
)

const mapelRekap = computed(() => {
  const classId = kelas.value?.id
  if (!classId) return []
  const rows = data.value.nilai.filter((item) => item.kelasId === classId)
  return data.value.mapel
    .map((mapel) => {
      const scores = rows
        .filter((row) => row.mapelId === mapel.id)
        .map((row) => computeFinal(row.tugas, row.uts, row.uas))
      const avg = scores.length
        ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
        : 0
      return { ...mapel, avg, jumlah: scores.length }
    })
    .filter((item) => item.jumlah > 0)
})

const lowAttendance = computed(() =>
  [...rekapKehadiran.value].sort((a, b) => a.persen - b.persen).slice(0, 5)
)

const quickActions = [
  { label: 'Agenda Kelas', detail: 'Catat kegiatan kelas', to: '/wali-kelas/agenda', icon: 'notebook-tabs' },
  { label: 'Rekap Kehadiran', detail: 'Harian & semester', to: '/wali-kelas/kehadiran', icon: 'calendar-check' },
  { label: 'Rekap Kelas', detail: 'Nilai & statistik', to: '/wali-kelas/rekap', icon: 'chart-column' },
  { label: 'Cetak Laporan', detail: 'TTD wali & kepala', to: '/cetak/absensi', icon: 'printer' },
]
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      :title="`Assalamualaikum, ${user?.nama.split(',')[0]}`"
      :subtitle="`Ringkasan kelas binaan ${kelasNama} · ${periodeLabel}.`"
      eyebrow="Dashboard Wali Kelas"
    >
      <template #actions>
        <NuxtLink to="/wali-kelas/agenda" class="btn btn-outline">
          <AppIcon name="plus" class="h-4 w-4" /> Agenda Kelas
        </NuxtLink>
        <NuxtLink to="/cetak/absensi" class="btn btn-primary">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Rekap Kelas
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Siswa Binaan" :value="kelas?.jumlah ?? siswaKelas.length" icon="users" hint="siswa aktif" />
      <StatCard label="Kehadiran Semester" :value="`${persenHadir}%`" icon="user-check" tone="blue" :progress="persenHadir" hint="dari seluruh sesi" />
      <StatCard label="Agenda Kelas" :value="agenda.length" icon="notebook-tabs" tone="violet" hint="catatan tersimpan" />
      <StatCard
        label="Rata-rata Kelas"
        :value="mapelRekap.length ? Math.round(mapelRekap.reduce((sum, item) => sum + item.avg, 0) / mapelRekap.length) : '-'"
        icon="chart-column"
        tone="amber"
        hint="semua mapel"
      />
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <div class="space-y-4">
        <SectionCard :title="`Rekap Kehadiran ${kelasNama}`" subtitle="Akumulasi semester ganjil" icon="calendar-check">
          <template #actions>
            <NuxtLink to="/wali-kelas/kehadiran" class="text-[11px] font-semibold text-emerald-700 hover:underline">
              Detail
            </NuxtLink>
          </template>
          <div class="mb-4 grid grid-cols-4 gap-2">
            <div v-for="item in [
              { label: 'Hadir', value: totals.hadir, tone: 'text-emerald-700 bg-emerald-50' },
              { label: 'Sakit', value: totals.sakit, tone: 'text-amber-700 bg-amber-50' },
              { label: 'Izin', value: totals.izin, tone: 'text-blue-700 bg-blue-50' },
              { label: 'Alpa', value: totals.alpa, tone: 'text-rose-700 bg-rose-50' },
            ]" :key="item.label" class="rounded-lg px-2.5 py-2" :class="item.tone">
              <p class="text-[10px] font-medium opacity-70">{{ item.label }}</p>
              <p class="text-base font-bold tabular-nums sm:text-lg">{{ item.value }}</p>
            </div>
          </div>
          <DataTable
            :columns="[
              { key: 'nama', label: 'Nama Siswa' },
              { key: 'hadir', label: 'Hadir', align: 'right' },
              { key: 'sakit', label: 'Sakit', align: 'right' },
              { key: 'izin', label: 'Izin', align: 'right' },
              { key: 'persen', label: 'Kehadiran', align: 'right' },
            ]"
            :rows="lowAttendance"
            caption="Rekap kehadiran siswa"
          >
            <template #cell-nama="{ row }">
              <div class="flex items-center gap-2">
                <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-500">
                  {{ row.gender }}
                </span>
                <span class="font-medium text-slate-700">{{ row.nama }}</span>
              </div>
            </template>
            <template #cell-persen="{ value }">
              <span
                class="badge"
                :class="Number(value) >= 90 ? 'badge-green' : Number(value) >= 80 ? 'badge-amber' : 'badge-rose'"
              >
                {{ value }}%
              </span>
            </template>
          </DataTable>
        </SectionCard>

        <SectionCard :title="`Agenda Kelas ${kelasNama}`" subtitle="Catatan kegiatan dan pembinaan" icon="notebook-tabs">
          <template #actions>
            <NuxtLink to="/wali-kelas/agenda" class="text-[11px] font-semibold text-emerald-700 hover:underline">
              Kelola
            </NuxtLink>
          </template>
          <div class="space-y-3">
            <div v-for="item in agenda.slice(0, 4)" :key="item.id" class="flex gap-3">
              <div class="w-14 shrink-0 rounded-lg bg-slate-100 px-2 py-1.5 text-center">
                <p class="text-[10px] text-slate-500">{{ formatDate(item.tanggal).split(' ')[0] }}</p>
                <p class="text-[10px] font-bold text-slate-700">{{ formatDate(item.tanggal).split(' ')[1] }}</p>
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-semibold text-slate-700">{{ item.kegiatan }}</p>
                <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">{{ item.catatan }}</p>
              </div>
            </div>
            <p v-if="!agenda.length" class="py-4 text-center text-xs text-slate-400">Belum ada agenda kelas.</p>
          </div>
        </SectionCard>
      </div>

      <div class="space-y-4">
        <SectionCard title="Aksi Cepat" icon="zap">
          <div class="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
            <NuxtLink
              v-for="action in quickActions"
              :key="action.label"
              :to="action.to"
              class="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white">
                <AppIcon :name="action.icon" class="h-4 w-4" />
              </span>
              <span class="min-w-0">
                <span class="block break-words text-xs font-semibold leading-snug text-slate-800">{{ action.label }}</span>
                <span class="block break-words text-[10px] leading-snug text-slate-400">{{ action.detail }}</span>
              </span>
            </NuxtLink>
          </div>
        </SectionCard>

        <SectionCard title="Rata-rata per Mapel" icon="chart-column">
          <div class="space-y-3.5">
            <div v-for="item in mapelRekap" :key="item.id">
              <div class="mb-1 flex items-center justify-between text-xs">
                <span class="min-w-0 break-words font-medium text-slate-600">{{ item.nama }}</span>
                <span class="shrink-0 font-semibold tabular-nums text-slate-500">{{ item.avg }}</span>
              </div>
              <ProgressBar :value="item.avg" :tone="item.avg >= 80 ? 'emerald' : 'amber'" size="sm" :label="item.nama" />
            </div>
          </div>
        </SectionCard>

        <div class="card p-4">
          <div class="flex items-start gap-2.5">
            <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
              <AppIcon name="info" class="h-4 w-4" />
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-800">Persetujuan kepala madrasah</p>
              <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                Laporan kelas yang Anda cetak akan memuat TTD wali kelas dan kepala madrasah secara otomatis.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
