<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { computeFinal, percent } from '~/utils/format'

definePageMeta({ roles: ['wali_kelas', 'kepala', 'admin'] })

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myKelas = computed(() => {
  if (user.value?.kelasWali) return user.value.kelasWali
  const owned = data.value.kelas.find((item) => item.waliId === user.value?.guruId)
  return owned?.nama ?? data.value.kelas[0]?.nama ?? 'X IPA 1'
})

const selectedKelas = ref(myKelas.value)
const isWali = computed(() => role.value === 'wali_kelas')
const kelasOptions = computed(() =>
  isWali.value
    ? [{ value: myKelas.value, label: myKelas.value }]
    : data.value.kelas.map((item) => ({ value: item.nama, label: item.nama }))
)
const kelasInfo = computed(() => data.value.kelas.find((item) => item.nama === selectedKelas.value))

watch(myKelas, (value) => {
  if (!selectedKelas.value) selectedKelas.value = value
})

const rows = computed(() => {
  const students = data.value.siswa.filter((item) => item.kelasId === kelasInfo.value?.id)
  return students
    .map((student) => {
      const scores = data.value.nilai.filter((item) => item.siswaId === student.id)
      const rata = scores.length
        ? Math.round(
            scores.reduce((sum, item) => sum + computeFinal(item.tugas, item.uts, item.uas), 0) /
              scores.length
          )
        : 0
      const record = data.value.kehadiranSiswa.find((item) => item.siswaId === student.id)
      const total =
        (record?.hadir ?? 0) + (record?.sakit ?? 0) + (record?.izin ?? 0) + (record?.alpa ?? 0)
      return {
        ...student,
        rata,
        mapelCount: scores.length,
        predikat: rata >= 90 ? 'A' : rata >= 80 ? 'B' : rata >= 70 ? 'C' : 'D',
        kehadiran: percent(record?.hadir ?? 0, total),
      }
    })
    .sort((a, b) => b.rata - a.rata)
    .map((item, index) => ({ ...item, ranking: index + 1 }))
})

const classAverage = computed(() =>
  rows.value.length ? Math.round(rows.value.reduce((sum, row) => sum + row.rata, 0) / rows.value.length) : 0
)
const attendanceAverage = computed(() =>
  rows.value.length
    ? Math.round(rows.value.reduce((sum, row) => sum + row.kehadiran, 0) / rows.value.length)
    : 0
)
const top = computed(() => rows.value.slice(0, 3))

const distribution = computed(() => {
  const bands = [
    { label: 'A · 90–100', min: 90, max: 100, tone: 'bg-emerald-500' },
    { label: 'B · 80–89', min: 80, max: 89, tone: 'bg-emerald-400' },
    { label: 'C · 70–79', min: 70, max: 79, tone: 'bg-amber-400' },
    { label: 'D · < 70', min: 0, max: 69, tone: 'bg-rose-400' },
  ]
  return bands.map((band) => ({
    ...band,
    count: rows.value.filter((row) => row.rata >= band.min && row.rata <= band.max).length,
  }))
})

const subjectAverages = computed(() => {
  const ids = new Set<number>()
  for (const student of data.value.siswa.filter((item) => item.kelasId === kelasInfo.value?.id)) {
    for (const score of data.value.nilai.filter((item) => item.siswaId === student.id)) ids.add(score.mapelId)
  }
  return [...ids]
    .map((mapelId) => {
      const mapel = data.value.mapel.find((item) => item.id === mapelId)
      const scores = data.value.nilai.filter(
        (item) =>
          item.mapelId === mapelId &&
          data.value.siswa.find((student) => student.id === item.siswaId)?.kelasId === kelasInfo.value?.id
      )
      const average = scores.length
        ? Math.round(
            scores.reduce((sum, item) => sum + computeFinal(item.tugas, item.uts, item.uas), 0) /
              scores.length
          )
        : 0
      return { id: mapelId, nama: mapel?.nama ?? 'Mata Pelajaran', average, count: scores.length }
    })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.average - a.average)
})

const printTo = computed(() => `/cetak/rekap-kelas?kelas=${encodeURIComponent(selectedKelas.value)}`)

function downloadCsv() {
  const header = 'Rank,NIS,Nama,Rata-rata,Predikat,Kehadiran\n'
  const body = rows.value
    .map((row) => [row.ranking, row.nis, row.nama, row.rata, row.predikat, `${row.kehadiran}%`].join(','))
    .join('\n')
  const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `rekap-${selectedKelas.value.replace(/\s+/g, '-')}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
  toast.success('CSV diunduh', link.download)
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Rekap Kelas"
      subtitle="Lihat peringkat, rata-rata nilai, dan kehadiran siswa dalam kelas binaan."
      eyebrow="Wali Kelas · Rekapitulasi"
    >
      <template #actions>
        <button type="button" class="btn btn-outline" @click="downloadCsv">
          <AppIcon name="download" class="h-4 w-4" /> Unduh CSV
        </button>
        <NuxtLink :to="printTo" class="btn btn-primary">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Rekap
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Siswa di Kelas" :value="rows.length" icon="users" :hint="selectedKelas" />
      <StatCard label="Rata-rata Kelas" :value="classAverage" icon="chart-column" tone="blue" :progress="classAverage" hint="semua mapel" />
      <StatCard label="Nilai Tertinggi" :value="rows[0]?.rata ?? 0" icon="award" tone="violet" :hint="rows[0]?.nama ?? '-'" />
      <StatCard label="Rata-rata Kehadiran" :value="`${attendanceAverage}%`" icon="user-check" tone="amber" :progress="attendanceAverage" />
    </div>

    <div class="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <div class="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600">
          <AppIcon name="graduation-cap" class="h-5 w-5" />
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-800">{{ kelasInfo?.wali }}</p>
          <p class="text-[11px] text-slate-500">{{ selectedKelas }} · {{ kelasInfo?.ruang }} · {{ rows.length }} siswa</p>
        </div>
      </div>
      <select v-model="selectedKelas" class="form-select w-full sm:w-auto sm:min-w-[10rem]" aria-label="Pilih kelas">
        <option v-for="option in kelasOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
      <SectionCard title="Tiga Peringkat Teratas" subtitle="Berdasarkan rata-rata seluruh mata pelajaran" icon="award">
        <div class="grid gap-2.5 sm:grid-cols-3">
          <div
            v-for="(student, index) in top"
            :key="student.id"
            class="rounded-xl border p-3.5"
            :class="index === 0 ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-100 bg-slate-50/60'"
          >
            <div class="flex items-center justify-between">
              <span class="grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold" :class="index === 0 ? 'bg-emerald-600 text-white' : 'bg-white text-slate-500 shadow-sm'">
                {{ index + 1 }}
              </span>
              <span class="text-lg font-bold text-slate-800">{{ student.rata }}</span>
            </div>
            <p class="mt-2 truncate text-xs font-semibold text-slate-700">{{ student.nama }}</p>
            <p class="mt-0.5 text-[10px] text-slate-400">{{ student.nis }} · Kehadiran {{ student.kehadiran }}%</p>
          </div>
          <p v-if="!top.length" class="col-span-3 text-xs text-slate-400">Belum ada data nilai pada kelas ini.</p>
        </div>
      </SectionCard>

      <SectionCard title="Sebaran Predikat" icon="chart-pie">
        <div class="space-y-3">
          <div v-for="band in distribution" :key="band.label">
            <div class="mb-1 flex items-center justify-between text-[11px]">
              <span class="font-medium text-slate-600">{{ band.label }}</span>
              <span class="text-slate-400">{{ band.count }} siswa</span>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full rounded-full" :class="band.tone" :style="{ width: `${percent(band.count, rows.length)}%` }" />
            </div>
          </div>
        </div>
      </SectionCard>
    </div>

    <SectionCard title="Rata-rata per Mata Pelajaran" :subtitle="`Kelas ${selectedKelas}`" icon="book-open">
      <div v-if="subjectAverages.length" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="subject in subjectAverages" :key="subject.id" class="rounded-xl border border-slate-100 p-3.5">
          <p class="truncate text-xs font-semibold text-slate-700">{{ subject.nama }}</p>
          <div class="mt-2 flex items-end justify-between gap-2">
            <p class="text-xl font-bold text-slate-900">{{ subject.average }}</p>
            <span class="text-[10px] text-slate-400">{{ subject.count }} nilai</span>
          </div>
          <ProgressBar class="mt-2" :value="subject.average" :tone="subject.average >= 80 ? 'emerald' : subject.average >= 70 ? 'amber' : 'rose'" size="sm" :label="subject.nama" />
        </div>
      </div>
      <EmptyState v-else title="Belum ada nilai" description="Nilai siswa akan tampil setelah guru mata pelajaran menginputnya." icon="clipboard-list" />
    </SectionCard>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <p class="text-sm font-semibold text-slate-900">Peringkat Kelas - {{ selectedKelas }}</p>
        <span class="text-[11px] text-slate-400">{{ rows.length }} siswa</span>
      </div>
      <DataTable
        :columns="[
          { key: 'ranking', label: 'Rank', align: 'center' },
          { key: 'nama', label: 'Nama Siswa' },
          { key: 'nis', label: 'NIS' },
          { key: 'rata', label: 'Rata-rata', align: 'right' },
          { key: 'predikat', label: 'Predikat', align: 'center' },
          { key: 'kehadiran', label: 'Kehadiran', align: 'right' },
        ]"
        :rows="rows"
        caption="Peringkat kelas"
      >
        <template #cell-ranking="{ value }">
          <span class="inline-grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold" :class="Number(value) <= 3 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'">
            {{ value }}
          </span>
        </template>
        <template #cell-nama="{ row }">
          <p class="font-medium text-slate-700">{{ row.nama }}</p>
          <p class="text-[10px] text-slate-400">{{ row.mapelCount }} mata pelajaran dinilai</p>
        </template>
        <template #cell-nis="{ value }">
          <span class="font-mono text-[11px] text-slate-500">{{ value }}</span>
        </template>
        <template #cell-rata="{ value }">
          <span class="font-bold" :class="Number(value) >= 80 ? 'text-emerald-700' : Number(value) >= 70 ? 'text-amber-600' : 'text-rose-600'">{{ value }}</span>
        </template>
        <template #cell-predikat="{ value }">
          <span class="badge" :class="value === 'A' ? 'badge-green' : value === 'B' ? 'badge-blue' : value === 'C' ? 'badge-amber' : 'badge-rose'">{{ value }}</span>
        </template>
        <template #cell-kehadiran="{ value }">
          <StatusBadge :status="Number(value) >= 90 ? 'Baik' : Number(value) >= 80 ? 'Cukup' : 'Perlu perbaikan'" />
        </template>
      </DataTable>
    </section>
  </div>
</template>
