<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })
import { computed, ref, watch } from 'vue'
import { computeFinal, percent } from '~/utils/format'
import { nextId } from '~/composables/useData'
import ImportExcelDialog from '~/components/ImportExcelDialog.vue'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const isKepala = computed(() => role.value === 'kepala')
const myGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))

const kelasOptions = computed(() => {
  if (role.value === 'kepala') {
    return data.value.kelas.map((item) => ({ value: item.nama, label: item.nama }))
  }
  const owned = myGuru.value?.kelas?.length ? myGuru.value.kelas : data.value.kelas.map((item) => item.nama)
  return data.value.kelas
    .filter((item) => owned.includes(item.nama))
    .map((item) => ({ value: item.nama, label: item.nama }))
})

const myMapelIds = computed(() => {
  const ids = Array.isArray((myGuru.value as any)?.mapelIds) ? (myGuru.value as any).mapelIds.map(Number) : []
  if (ids.length) return ids
  return myGuru.value?.mapelId ? [Number(myGuru.value.mapelId)] : []
})
const mapelOptions = computed(() => {
  if (role.value === 'kepala') {
    return data.value.mapel.map((item) => ({ value: String(item.id), label: item.nama }))
  }
  const owned = data.value.mapel.filter((item) => myMapelIds.value.includes(item.id) || String(myGuru.value?.mapel || '').split(',').map((s)=>s.trim()).includes(item.nama))
  return (owned.length ? owned : data.value.mapel).map((item) => ({
    value: String(item.id),
    label: item.nama,
  }))
})

const selectedKelas = ref(myGuru.value?.kelas?.[0] ?? '')
const selectedMapel = ref(myMapelIds.value[0] ? String(myMapelIds.value[0]) : (myGuru.value?.mapelId ? String(myGuru.value.mapelId) : ''))
const importOpen = ref(false)

const kelasInfo = computed(() => data.value.kelas.find((item) => item.nama === selectedKelas.value))
const mapelInfo = computed(() => data.value.mapel.find((item) => item.id === Number(selectedMapel.value)))

interface ScoreRow {
  siswaId: number
  nis: string
  nama: string
  gender: string
  tugas: number
  uts: number
  uas: number
  exists: boolean
}

const scores = ref<ScoreRow[]>([])

function loadScores() {
  const students = data.value.siswa.filter((item) => item.kelasId === kelasInfo.value?.id)
  scores.value = students.map((student) => {
    const record = data.value.nilai.find(
      (item) => item.siswaId === student.id && item.mapelId === Number(selectedMapel.value)
    )
    return {
      siswaId: student.id,
      nis: student.nis,
      nama: student.nama,
      gender: student.gender,
      tugas: record?.tugas ?? 0,
      uts: record?.uts ?? 0,
      uas: record?.uas ?? 0,
      exists: !!record,
    }
  })
}

watch([selectedKelas, selectedMapel], loadScores, { immediate: true })

const kkm = computed(() => {
  const found = data.value.kkm.find(
    (item) => item.mapel === mapelInfo.value?.nama && item.kelas === selectedKelas.value
  )
  return found?.kkm ?? 75
})

const computedRows = computed(() =>
  scores.value.map((row) => {
    const final = computeFinal(row.tugas, row.uts, row.uas)
    return { ...row, final, tuntas: final >= kkm.value }
  })
)

const stats = computed(() => {
  const rows = computedRows.value
  const average = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.final, 0) / rows.length) : 0
  const tuntas = rows.filter((row) => row.tuntas).length
  return [
    { label: 'Siswa Dinilai', value: rows.length, icon: 'users', hint: `${selectedKelas.value}`, tone: 'emerald' as const },
    { label: 'Rata-rata Nilai', value: average, icon: 'chart-column', hint: `KKM ${kkm.value}`, tone: 'blue' as const, progress: average },
    { label: 'Tuntas', value: tuntas, icon: 'check-circle-2', hint: `${percent(tuntas, rows.length)}% siswa`, tone: 'violet' as const },
    { label: 'Belum Tuntas', value: rows.length - tuntas, icon: 'triangle-alert', hint: 'perlu remedial', tone: 'rose' as const },
  ]
})

async function save() {
  if (isKepala.value) return
  let created = 0
  let updated = 0
  try {
    for (const row of scores.value) {
      const payload = { siswaId: row.siswaId, kelasId: kelasInfo.value?.id ?? 1, mapelId: Number(selectedMapel.value), tugas: row.tugas, uts: row.uts, uas: row.uas }
      const existing = data.value.nilai.find((item) => item.siswaId === row.siswaId && item.mapelId === Number(selectedMapel.value))
      if (existing) {
        await $fetch('/api/crud', { method:'POST', body:{ table:'nilai', action:'update', id: existing.id, payload } })
        Object.assign(existing, { tugas: row.tugas, uts: row.uts, uas: row.uas })
        updated += 1
      } else {
        const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'nilai', action:'create', payload } })
        data.value.nilai.push({ id: res?.row?.id ?? nextId(data.value.nilai), ...payload })
        created += 1
      }
    }
    loadScores()
    toast.success('Nilai tersimpan', `${updated} diperbarui, ${created} ditambahkan pada ${mapelInfo.value?.nama}.`)
  } catch (e:any) {
    toast.error('Gagal menyimpan nilai', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function onImported() {
  importOpen.value = false
  try {
    const boot = await $fetch<any>('/api/bootstrap')
    if (boot?.data) {
      data.value = { ...data.value, ...boot.data }
    }
    toast.success('Import nilai selesai', 'Data nilai telah diperbarui dari template Excel.')
  } catch {
    toast.info('Import selesai', 'Silakan segarkan halaman untuk melihat data terbaru.')
  }
}

function downloadCsv() {
  const header = `NIS,Nama,Tugas,STS,${uasLabel.value},Nilai Akhir,Status\n`
  const body = computedRows.value
    .map((row) => [row.nis, row.nama, row.tugas, row.uts, row.uas, row.final, row.tuntas ? 'Tuntas' : 'Belum tuntas'].join(','))
    .join('\n')
  const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `nilai-${selectedKelas.value}-${mapelInfo.value?.nama}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
  toast.success('CSV diunduh', link.download)
}

const uasLabel = computed(() => {
  const semester = data.value?.pengaturan?.semester
  return semester === 'Genap' ? 'SAT' : 'SAS'
})

const printLink = computed(() => {
  const guru = myGuru.value ?? data.value.guru.find((item) => item.mapelId === Number(selectedMapel.value))
  return `/cetak/nilai?guruId=${guru?.id ?? 1}&kelas=${encodeURIComponent(selectedKelas.value)}`
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Daftar Nilai"
      :subtitle="'Input dan perbarui nilai tugas, STS, dan ' + uasLabel.value + '. Nilai akhir dihitung otomatis.'"
      eyebrow="Buku Kerja 3 · Penilaian"
    >
      <template #actions>
        <button type="button" class="btn btn-outline" @click="downloadCsv">
          <AppIcon name="download" class="h-4 w-4" /> Unduh CSV
        </button>
        <button v-if="!isKepala" type="button" class="btn btn-primary" @click="importOpen = true">
          <AppIcon name="file-up" class="h-4 w-4" /> Impor Nilai Excel
        </button>
        <NuxtLink :to="printLink" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Nilai
        </NuxtLink>
        <button v-if="!isKepala" type="button" class="btn btn-primary" @click="save">
          <AppIcon name="save" class="h-4 w-4" /> Simpan Nilai
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard v-for="(stat, index) in stats" :key="stat.label" :label="stat.label" :value="stat.value" :icon="stat.icon" :tone="stat.tone" :hint="stat.hint" :progress="stat.progress" />
    </div>

    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <div>
          <label class="form-label" for="pilih-kelas">Kelas</label>
          <select id="pilih-kelas" v-model="selectedKelas" class="form-select">
            <option v-for="item in kelasOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </div>
        <div>
          <label class="form-label" for="pilih-mapel">Mata Pelajaran</label>
          <select id="pilih-mapel" v-model="selectedMapel" class="form-select">
            <option v-for="item in mapelOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </div>
        <div class="flex items-end">
          <div class="w-full rounded-lg bg-emerald-50 px-3 py-2">
            <p class="text-[10px] text-emerald-700">KKM / KKTP berlaku</p>
            <p class="text-lg font-bold text-emerald-800">{{ kkm }}</p>
          </div>
        </div>
      </div>
    </div>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <p class="text-sm font-semibold text-slate-900">{{ mapelInfo?.nama }} - {{ selectedKelas }}</p>
          <p class="text-[11px] text-slate-500">Bobot nilai: Tugas 30% · STS 35% · {{ uasLabel.value }} 35%</p>
        </div>
        <span class="badge badge-slate">{{ scores.length }} siswa</span>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <caption class="visually-hidden">Daftar nilai siswa {{ selectedKelas }}</caption>
          <thead>
            <tr>
              <th scope="col" style="width: 4%">No</th>
              <th scope="col">Nama Siswa</th>
              <th scope="col" class="text-center" style="width: 12%">Tugas</th>
              <th scope="col" class="text-center" style="width: 12%">STS</th>
              <th scope="col" class="text-center" style="width: 12%">{{ uasLabel }}</th>
              <th scope="col" class="text-center" style="width: 12%">Akhir</th>
              <th scope="col" class="text-center" style="width: 14%">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in scores" :key="row.siswaId">
              <td data-label="" class="text-slate-600">{{ index + 1 }}</td>
              <td data-label="Nama Siswa">
                <div class="flex items-center gap-2">
                  <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-600">{{ row.gender }}</span>
                  <div class="min-w-0">
                    <p class="truncate font-medium text-slate-700">{{ row.nama }}</p>
                    <p class="text-[10px] text-slate-600">{{ row.nis }}</p>
                  </div>
                </div>
              </td>
              <td data-label="Tugas">
                <input v-model.number="row.tugas" type="number" min="0" max="100" class="form-input px-2 py-1 text-center text-xs" :disabled="isKepala" :aria-label="'Nilai tugas ' + row.nama" />
              </td>
              <td data-label="STS">
                <input v-model.number="row.uts" type="number" min="0" max="100" class="form-input px-2 py-1 text-center text-xs" :disabled="isKepala" :aria-label="'Nilai STS ' + row.nama" />
              </td>
              <td :data-label="uasLabel">
                <input v-model.number="row.uas" type="number" min="0" max="100" class="form-input px-2 py-1 text-center text-xs" :disabled="isKepala" :aria-label="'Nilai ' + uasLabel.value + ' ' + row.nama" />
              </td>
              <td data-label="Nilai Akhir">
                <span class="text-sm font-bold tabular-nums" :class="computeFinal(row.tugas, row.uts, row.uas) >= kkm ? 'text-emerald-700' : 'text-rose-700'">{{ computeFinal(row.tugas, row.uts, row.uas) }}</span>
              </td>
              <td data-label="Status">
                <StatusBadge :status="computeFinal(row.tugas, row.uts, row.uas) >= kkm ? 'Tuntas' : 'Belum tuntas'" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
        <p class="text-[11px] text-slate-500">
          {{ isKepala ? 'Mode baca saja. Nilai hanya dapat diubah oleh guru mata pelajaran.' : 'Perubahan belum tersimpan sebelum Anda menekan tombol Simpan Nilai.' }}
        </p>
        <button v-if="!isKepala" type="button" class="btn btn-primary btn-sm" @click="save">
          <AppIcon name="save" class="h-3.5 w-3.5" /> Simpan Nilai
        </button>
      </div>
    </section>

    <ImportExcelDialog
      v-model="importOpen"
      type="nilai"
      label="Nilai Siswa"
      @imported="onImported"
    />
  </div>
</template>
