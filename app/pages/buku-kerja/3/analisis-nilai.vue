<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })
import { computed, ref } from 'vue'
import { computeFinal, percent } from '~/utils/format'
import { nextId } from '~/composables/useData'

const data = useData()
const { user, role } = useAuth()

const myGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))
const selectedKelas = ref(myGuru.value?.kelas?.[0] ?? '')
const selectedMapel = ref(myGuru.value?.mapelId ? String(myGuru.value.mapelId) : '')

const kelasOptions = computed(() => {
  if (role.value === 'kepala') {
    return data.value.kelas.map((item) => ({ value: item.nama, label: item.nama }))
  }
  const owned = myGuru.value?.kelas?.length ? myGuru.value.kelas : data.value.kelas.map((item) => item.nama)
  return data.value.kelas
    .filter((item) => owned.includes(item.nama))
    .map((item) => ({ value: item.nama, label: item.nama }))
})
const mapelOptions = computed(() => {
  if (role.value === 'kepala') {
    return data.value.mapel.map((item) => ({ value: String(item.id), label: item.nama }))
  }
  const owned = data.value.mapel.filter(
    (item) => item.id === myGuru.value?.mapelId || item.nama === myGuru.value?.mapel
  )
  return (owned.length ? owned : data.value.mapel).map((item) => ({
    value: String(item.id),
    label: item.nama,
  }))
})
const kelasInfo = computed(() => data.value.kelas.find((item) => item.nama === selectedKelas.value))
const mapelInfo = computed(() => data.value.mapel.find((item) => item.id === Number(selectedMapel.value)))
const kkm = computed(
  () =>
    data.value.kkm.find(
      (item) => item.mapel === mapelInfo.value?.nama && item.kelas === selectedKelas.value
    )?.kkm ?? 75
)

const rows = computed(() => {
  const students = data.value.siswa.filter((item) => item.kelasId === kelasInfo.value?.id)
  return students
    .map((student) => {
      const score = data.value.nilai.find(
        (item) => item.siswaId === student.id && item.mapelId === Number(selectedMapel.value)
      )
      if (!score) return null
      const final = computeFinal(score.tugas, score.uts, score.uas)
      return {
        ...student,
        final,
        predikat: final >= 90 ? 'A' : final >= 80 ? 'B' : final >= 70 ? 'C' : 'D',
        tuntas: final >= kkm.value,
      }
    })
    .filter(Boolean)
})

const average = computed(() =>
  rows.value.length
    ? Math.round(rows.value.reduce((sum, row) => sum + (row?.final ?? 0), 0) / rows.value.length)
    : 0
)
const tuntas = computed(() => rows.value.filter((row) => row?.tuntas).length)
const tertinggi = computed(() => (rows.value.length ? Math.max(...rows.value.map((row) => row?.final ?? 0)) : 0))
const terendah = computed(() => (rows.value.length ? Math.min(...rows.value.map((row) => row?.final ?? 0)) : 0))

const distribution = computed(() => {
  const bands = [
    { label: '90 – 100', min: 90, max: 100, tone: 'bg-emerald-500' },
    { label: '80 – 89', min: 80, max: 89, tone: 'bg-emerald-400' },
    { label: '70 – 79', min: 70, max: 79, tone: 'bg-amber-400' },
    { label: '60 – 69', min: 60, max: 69, tone: 'bg-orange-400' },
    { label: '< 60', min: 0, max: 59, tone: 'bg-rose-400' },
  ]
  return bands.map((band) => ({
    ...band,
    count: rows.value.filter((row) => (row?.final ?? 0) >= band.min && (row?.final ?? 0) <= band.max).length,
  }))
})

const remedial = computed(() =>
  [...rows.value]
    .filter((row) => !row?.tuntas)
    .sort((a, b) => (a?.final ?? 0) - (b?.final ?? 0))
    .slice(0, 5)
)

const printLink = computed(() => {
  const guru = myGuru.value ?? data.value.guru.find((item) => item.mapelId === Number(selectedMapel.value))
  return `/cetak/analisis-nilai?guruId=${guru?.id ?? 1}&kelas=${encodeURIComponent(selectedKelas.value)}`
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Analisis Hasil Penilaian"
      subtitle="Lihat distribusi nilai, tingkat ketuntasan, dan rekomendasi tindak lanjut."
      eyebrow="Buku Kerja 3 · Penilaian"
    >
      <template #actions>
        <NuxtLink :to="printLink" class="btn btn-primary">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Analisis
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Rata-rata Kelas" :value="average" icon="bar-chart-3" :progress="average" hint="skala 0–100" />
      <StatCard label="Tuntas" :value="tuntas" icon="check-circle-2" tone="blue" :hint="`KKM ${kkm}`" />
      <StatCard label="Belum Tuntas" :value="rows.length - tuntas" icon="triangle-alert" tone="rose" hint="prioritas remedial" />
      <StatCard label="Rentang Nilai" :value="`${terendah}–${tertinggi}`" icon="trending-up" tone="violet" :hint="`${percent(tuntas, rows.length)}% ketuntasan`" />
    </div>

    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <div>
          <label class="form-label" for="an-kelas">Kelas</label>
          <select id="an-kelas" v-model="selectedKelas" class="form-select">
            <option v-for="item in kelasOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </div>
        <div>
          <label class="form-label" for="an-mapel">Mata Pelajaran</label>
          <select id="an-mapel" v-model="selectedMapel" class="form-select">
            <option v-for="item in mapelOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </div>
        <div class="flex items-end">
          <div class="w-full rounded-lg bg-slate-50 px-3 py-2">
            <p class="text-[10px] text-slate-500">Ketuntasan kelas</p>
            <p class="text-lg font-bold text-emerald-700">{{ percent(tuntas, rows.length) }}%</p>
          </div>
        </div>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
      <SectionCard title="Distribusi Nilai" :subtitle="`${mapelInfo?.nama} · ${selectedKelas}`" icon="chart-column">
        <div class="space-y-3">
          <div v-for="band in distribution" :key="band.label">
            <div class="mb-1 flex items-center justify-between text-[11px]">
              <span class="font-medium text-slate-600">{{ band.label }}</span>
              <span class="text-slate-600">{{ band.count }} siswa</span>
            </div>
            <div class="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full rounded-full" :class="band.tone" :style="{ width: `${percent(band.count, rows.length)}%` }" />
            </div>
          </div>
        </div>
        <div class="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
          <div>
            <p class="text-lg font-bold text-emerald-700">{{ tertinggi }}</p>
            <p class="text-[10px] text-slate-600">Tertinggi</p>
          </div>
          <div>
            <p class="text-lg font-bold text-slate-700">{{ average }}</p>
            <p class="text-[10px] text-slate-600">Rata-rata</p>
          </div>
          <div>
            <p class="text-lg font-bold text-rose-700">{{ terendah }}</p>
            <p class="text-[10px] text-slate-600">Terendah</p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Perlu Remedial" subtitle="Nilai terendah di kelas" icon="rotate-ccw">
        <div v-if="remedial.length" class="space-y-2.5">
          <div v-for="row in remedial" :key="row?.id" class="flex items-center gap-2.5 rounded-lg border border-rose-100 bg-rose-50/60 px-3 py-2">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[10px] font-bold text-rose-700">{{ row?.final }}</span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-semibold text-slate-700">{{ row?.nama }}</p>
              <p class="text-[10px] text-slate-600">Di bawah KKM {{ kkm }}</p>
            </div>
            <span class="badge badge-rose">Remedial</span>
          </div>
        </div>
        <EmptyState v-else title="Semua tuntas" description="Tidak ada siswa yang memerlukan remedial pada kelas ini." icon="check-circle-2" />
      </SectionCard>
    </div>

    <section class="card overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <p class="text-sm font-semibold text-slate-900">Rincian Nilai per Siswa</p>
        <span class="text-[11px] text-slate-600">{{ rows.length }} siswa</span>
      </div>
      <DataTable
        :columns="[
          { key: 'nama', label: 'Nama Siswa' },
          { key: 'nis', label: 'NIS' },
          { key: 'final', label: 'Nilai', align: 'right' },
          { key: 'predikat', label: 'Predikat', align: 'center' },
          { key: 'status', label: 'Keterangan', align: 'center' },
        ]"
        :rows="rows as Record<string, any>[]"
        caption="Rincian nilai siswa"
      >
        <template #cell-nama="{ row }">
          <p class="font-medium text-slate-700">{{ row.nama }}</p>
        </template>
        <template #cell-nis="{ value }">
          <span class="font-mono text-[11px] text-slate-500">{{ value }}</span>
        </template>
        <template #cell-final="{ value }">
          <span class="font-bold" :class="Number(value) >= kkm ? 'text-emerald-700' : 'text-rose-700'">{{ value }}</span>
        </template>
        <template #cell-status="{ row }">
          <StatusBadge :status="row.tuntas ? 'Tuntas' : 'Belum tuntas'" />
        </template>
      </DataTable>
    </section>
  </div>
</template>
