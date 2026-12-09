<script setup lang="ts">
import { computed } from 'vue'
import { DAYS_ID, formatDate, formatDateTime } from '~/utils/format'

const { user } = useAuth()
const data = useData()

const guru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))
const completeness = computed(
  () => guru.value?.completeness ?? { bk1: 0, bk2: 0, bk3: 0, bk4: 0 }
)
const overall = computed(() =>
  Math.round(
    (completeness.value.bk1 +
      completeness.value.bk2 +
      completeness.value.bk3 +
      completeness.value.bk4) /
      4
  )
)
const buku = computed(() => [
  {
    code: 'BK1',
    title: 'Perencanaan Pembelajaran',
    value: completeness.value.bk1,
    tone: 'amber',
    to: '/buku-kerja/1/analisis',
  },
  {
    code: 'BK2',
    title: 'Administrasi & Jurnal',
    value: completeness.value.bk2,
    tone: 'emerald',
    to: '/buku-kerja/2/jurnal',
  },
  {
    code: 'BK3',
    title: 'Pelaksanaan & Penilaian',
    value: completeness.value.bk3,
    tone: 'amber',
    to: '/buku-kerja/3/nilai',
  },
  {
    code: 'BK4',
    title: 'Refleksi & Tindak Lanjut',
    value: completeness.value.bk4,
    tone: 'rose',
    to: '/buku-kerja/4/evaluasi',
  },
])

const jurnalSaya = computed(() =>
  data.value.jurnal.filter((item) => item.guruId === user.value?.guruId)
)
const pdfSaya = computed(() =>
  data.value.pdfLogs.filter((item) => item.guru === user.value?.nama)
)
const ttdAktif = computed(() => !!user.value?.ttd)

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
})

const todayName = computed(() => DAYS_ID[new Date().getDay()])
const todayJadwal = computed(() =>
  data.value.jadwal.filter(
    (item) => item.guruId === user.value?.guruId && item.hari === todayName.value
  )
)
const jadwalTampil = computed(() => {
  if (todayJadwal.value.length) return todayJadwal.value
  return data.value.jadwal.filter((item) => item.guruId === user.value?.guruId).slice(0, 3)
})

const quickActions = [
  { label: 'Jurnal Mengajar', detail: 'Tambah entri baru', to: '/buku-kerja/2/jurnal', icon: 'notebook-pen' },
  { label: 'Input Nilai', detail: 'Tugas, UTS, UAS', to: '/buku-kerja/3/nilai', icon: 'clipboard-edit' },
  { label: 'Unggah TTD', detail: 'Tanda tangan digital', to: '/profil', icon: 'signature' },
  { label: 'Cetak PDF', detail: 'Laporan siap cetak', to: '/cetak', icon: 'printer' },
]

const lowModules = computed(() => {
  const items = []
  if (completeness.value.bk4 < 50)
    items.push({ title: 'Buku Kerja 4 belum lengkap', detail: 'Evaluasi diri dan program tindak lanjut masih perlu diisi.', to: '/buku-kerja/4/evaluasi' })
  if (completeness.value.bk3 < 75)
    items.push({ title: 'Analisis penilaian belum tuntas', detail: 'Lengkapi analisis butir soal dan daya serap siswa.', to: '/buku-kerja/3/analisis-butir' })
  if (!ttdAktif.value)
    items.push({ title: 'Tanda tangan belum diunggah', detail: 'Unggah TTD agar PDF dapat dicetak lengkap.', to: '/profil' })
  return items
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      :title="`${greeting}, ${user?.nama.split(',')[0]}`"
      subtitle="Berikut ringkasan kelengkapan Buku Kerja Anda semester ini."
      eyebrow="Dashboard Guru"
    >
      <template #actions>
        <NuxtLink to="/cetak" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Laporan
        </NuxtLink>
        <NuxtLink to="/buku-kerja/2/jurnal" class="btn btn-primary">
          <AppIcon name="plus" class="h-4 w-4" /> Isi Jurnal
        </NuxtLink>
      </template>
    </PageHeader>

    <div
      v-if="lowModules.length"
      class="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center"
    >
      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700">
        <AppIcon name="triangle-alert" class="h-4 w-4" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-semibold leading-snug text-amber-900 break-words">{{ lowModules[0].title }}</p>
        <p class="text-[11px] leading-snug text-amber-700 break-words">{{ lowModules[0].detail }}</p>
      </div>
      <NuxtLink :to="lowModules[0].to" class="btn btn-sm shrink-0 bg-amber-700 text-white hover:bg-amber-800">
        Lengkapi <AppIcon name="arrow-right" class="h-3.5 w-3.5" />
      </NuxtLink>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Kelengkapan Buku Kerja" :value="`${overall}%`" icon="trending-up" :progress="overall" hint="dari 4 buku kerja" class="fade-in delay-1" />
      <StatCard label="Jurnal Bulan Ini" :value="jurnalSaya.length" icon="notebook-pen" tone="blue" hint="entri tersimpan" class="fade-in delay-2">
        <p class="mt-2 flex items-center gap-1 text-[11px] text-slate-600">
          <AppIcon name="check-circle-2" class="h-3 w-3 text-emerald-700" /> Siap direkap
        </p>
      </StatCard>
      <StatCard label="Tanda Tangan" :value="ttdAktif ? 'Terunggah' : 'Belum'" :icon="ttdAktif ? 'signature' : 'pen-tool'" tone="violet" class="fade-in delay-3">
        <NuxtLink to="/profil" class="mt-2 inline-flex min-h-6 items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline">
          {{ ttdAktif ? 'Perbarui TTD' : 'Unggah sekarang' }}
          <AppIcon name="arrow-right" class="h-3 w-3" />
        </NuxtLink>
      </StatCard>
      <StatCard label="PDF Dicetak" :value="pdfSaya.length" icon="file-down" tone="amber" hint="bulan ini" class="fade-in delay-4" />
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
      <div class="space-y-4">
        <SectionCard title="Progress Buku Kerja 1-4" icon="bar-chart-3">
          <div class="space-y-4">
            <div v-for="book in buku" :key="book.code" class="flex items-center gap-3">
              <div
                class="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-xs font-bold"
                :class="{
                  'bg-amber-50 text-amber-700': book.tone === 'amber',
                  'bg-emerald-50 text-emerald-700': book.tone === 'emerald',
                  'bg-rose-50 text-rose-700': book.tone === 'rose',
                }"
              >
                {{ book.code }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span class="break-words font-medium text-slate-700">{{ book.title }}</span>
                  <span class="shrink-0 font-semibold text-slate-500">{{ book.value }}%</span>
                </div>
                <ProgressBar :value="book.value" :tone="book.tone as 'amber'" :label="book.title" />
              </div>
              <NuxtLink :to="book.to" class="btn btn-ghost btn-sm shrink-0">
                {{ book.value === 0 ? 'Mulai' : 'Isi' }}
              </NuxtLink>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Jadwal Mengajar" :subtitle="todayJadwal.length ? `Hari ini · ${todayName}` : 'Jadwal terdekat'" icon="calendar-clock">
          <template #actions>
            <NuxtLink to="/buku-kerja/3/jadwal" class="inline-flex min-h-6 items-center text-[11px] font-semibold text-emerald-700 hover:underline">
              Lihat semua
            </NuxtLink>
          </template>
          <div class="space-y-2.5">
            <div
              v-for="item in jadwalTampil"
              :key="item.id"
              class="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2.5"
            >
              <div class="w-16 shrink-0 text-[11px] font-semibold tabular-nums text-emerald-700">
                {{ item.jam }}
              </div>
              <div class="min-w-0 flex-1">
                <p class="break-words text-xs font-semibold text-slate-700">
                  {{ item.mapel }} · {{ item.kelas }}
                </p>
                <p class="text-[10px] text-slate-600">{{ item.hari }} · Ruang {{ item.ruang }}</p>
              </div>
              <span class="badge badge-green">Terjadwal</span>
            </div>
            <p v-if="!jadwalTampil.length" class="py-4 text-center text-xs text-slate-600">
              Tidak ada jadwal mengajar.
            </p>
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
              class="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50/50 hover:shadow-sm"
            >
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                <AppIcon :name="action.icon" class="h-4 w-4" />
              </span>
              <span class="min-w-0">
                <span class="block break-words text-xs font-semibold leading-snug text-slate-800">{{ action.label }}</span>
                <span class="block break-words text-[10px] leading-snug text-slate-600">{{ action.detail }}</span>
              </span>
              <AppIcon name="arrow-right" class="ml-auto h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-emerald-700" />
            </NuxtLink>
          </div>
        </SectionCard>

        <SectionCard title="Aktivitas Terakhir" icon="history">
          <template #actions>
            <span class="text-[10px] text-slate-600">7 hari terakhir</span>
          </template>
          <ul class="space-y-3.5">
            <li v-if="!data.kegiatanTerbaru.length" class="text-[11px] leading-relaxed text-slate-600">
              Belum ada aktivitas tercatat di database.
            </li>
            <li v-for="activity in data.kegiatanTerbaru" :key="activity.id" class="flex items-start gap-3">
              <div
                class="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                :class="{
                  'bg-emerald-50 text-emerald-700': activity.tone === 'emerald',
                  'bg-amber-50 text-amber-700': activity.tone === 'amber',
                  'bg-violet-50 text-violet-600': activity.tone === 'violet',
                  'bg-blue-50 text-blue-600': activity.tone === 'blue',
                }"
              >
                <AppIcon :name="activity.icon" class="h-4 w-4" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-medium leading-snug text-slate-700">{{ activity.judul }}</p>
                <p class="mt-0.5 break-words text-[10px] leading-snug text-slate-600">{{ activity.detail }}</p>
                <p class="mt-0.5 text-[10px] text-slate-600">{{ formatDateTime(activity.waktu) }}</p>
              </div>
            </li>
          </ul>
        </SectionCard>

        <div class="card p-4">
          <div class="flex items-start gap-2.5">
            <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <AppIcon name="check-circle-2" class="h-4 w-4" />
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-800">Periode aktif</p>
              <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                Semester {{ data.kaldik.semester }} {{ data.kaldik.tahun }} · {{ formatDate(data.kaldik.awal) }} – {{ formatDate(data.kaldik.akhir) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
