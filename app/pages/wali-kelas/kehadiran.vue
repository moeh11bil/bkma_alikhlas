<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { percent } from '~/utils/format'

definePageMeta({ roles: ['wali_kelas', 'kepala'] })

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
const isKepala = computed(() => role.value === 'kepala')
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
      const record = data.value.kehadiranSiswa.find((item) => item.siswaId === student.id)
      const hadir = record?.hadir ?? 0
      const sakit = record?.sakit ?? 0
      const izin = record?.izin ?? 0
      const alpa = record?.alpa ?? 0
      const total = hadir + sakit + izin + alpa
      return {
        ...student,
        hadir,
        sakit,
        izin,
        alpa,
        total,
        persen: percent(hadir, total),
        tidakHadir: sakit + izin + alpa,
      }
    })
    .sort((a, b) => b.tidakHadir - a.tidakHadir)
})

const totals = computed(() =>
  rows.value.reduce(
    (acc, row) => {
      acc.hadir += row.hadir
      acc.sakit += row.sakit
      acc.izin += row.izin
      acc.alpa += row.alpa
      acc.total += row.total
      return acc
    },
    { hadir: 0, sakit: 0, izin: 0, alpa: 0, total: 0 }
  )
)

const rataHadir = computed(() => percent(totals.value.hadir, totals.value.total))
const perluPerhatian = computed(() => rows.value.filter((row) => row.persen < 90))
const printTo = computed(
  () => `/cetak/absensi?kelas=${encodeURIComponent(selectedKelas.value)}`
)

const dialogOpen = ref(false)
const editing = ref<Record<string, any> | null>(null)
const form = reactive({ hadir: 0, sakit: 0, izin: 0, alpa: 0 })

function openEdit(row: Record<string, any>) {
  editing.value = row
  Object.assign(form, { hadir: row.hadir, sakit: row.sakit, izin: row.izin, alpa: row.alpa })
  dialogOpen.value = true
}

async function save() {
  if (isKepala.value) return
  if (!editing.value) return
  const payload = { siswaId: editing.value.id, kelasId: kelasInfo.value?.id ?? 1, ...form }
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'kehadiranSiswa', action:'upsert', where:{ siswaId: editing.value.id }, payload } })
    const record = data.value.kehadiranSiswa.find((item) => item.siswaId === editing.value?.id)
    if (record) Object.assign(record, { ...form })
    else data.value.kehadiranSiswa.push({ siswaId: editing.value.id, ...form } as any)
    toast.success('Kehadiran diperbarui', editing.value.nama)
    dialogOpen.value = false
  } catch (e:any) {
    toast.error('Gagal menyimpan kehadiran', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const totalSesi = computed(() => Math.max(1, ...rows.value.map((row) => row.total)))
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Rekap Kehadiran Kelas"
      subtitle="Pantau kehadiran seluruh siswa kelas binaan dan tindak lanjuti siswa dengan absensi rendah."
      eyebrow="Wali Kelas · Kehadiran"
    >
      <template #actions>
        <NuxtLink :to="printTo" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Rekap
        </NuxtLink>
        <NuxtLink to="/wali-kelas/rekap" class="btn btn-primary">
          <AppIcon name="chart-column" class="h-4 w-4" /> Rekap Nilai Kelas
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Siswa di Kelas" :value="rows.length" icon="users" :hint="selectedKelas" />
      <StatCard label="Rata-rata Kehadiran" :value="`${rataHadir}%`" icon="user-check" tone="blue" :progress="rataHadir" :hint="`${totals.total} catatan`" />
      <StatCard label="Sakit / Izin / Alpa" :value="totals.sakit + totals.izin + totals.alpa" icon="calendar-check" tone="amber" hint="seluruh sesi" />
      <StatCard label="Perlu Perhatian" :value="perluPerhatian.length" icon="triangle-alert" tone="rose" hint="kehadiran < 90%" />
    </div>

    <div class="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
      <div class="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
          <AppIcon name="user-check" class="h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold text-slate-800">Rekap kelas {{ selectedKelas }}</p>
          <p class="text-[11px] text-slate-500">
            {{ totals.hadir }} hadir · {{ totals.sakit }} sakit · {{ totals.izin }} izin · {{ totals.alpa }} alpa
          </p>
        </div>
        <select v-model="selectedKelas" class="form-select w-auto min-w-[8.5rem]" aria-label="Pilih kelas">
          <option v-for="option in kelasOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <div class="card flex items-center justify-between gap-3 p-4">
        <div>
          <p class="text-[10px] text-slate-600">Wali Kelas</p>
          <p class="text-xs font-semibold text-slate-800">{{ kelasInfo?.wali }}</p>
          <p class="mt-0.5 text-[10px] text-slate-600">{{ kelasInfo?.ruang }} · {{ rows.length }} siswa</p>
        </div>
        <span class="badge badge-green">{{ totalSesi }} sesi</span>
      </div>
    </div>

    <div v-if="perluPerhatian.length" class="card overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <p class="text-sm font-semibold text-slate-900">Perlu Perhatian</p>
          <p class="text-[11px] text-slate-500">Siswa dengan kehadiran di bawah 90%.</p>
        </div>
        <span class="badge badge-amber">{{ perluPerhatian.length }} siswa</span>
      </div>
      <div class="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-3">
        <div v-for="row in perluPerhatian.slice(0, 6)" :key="row.id" class="flex items-center gap-2.5 rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2">
          <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[10px] font-bold text-amber-700">{{ row.persen }}%</span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-semibold text-slate-700">{{ row.nama }}</p>
            <p class="text-[10px] text-slate-600">{{ row.tidakHadir }} kali tidak hadir</p>
          </div>
        </div>
      </div>
    </div>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <p class="text-sm font-semibold text-slate-900">Daftar Kehadiran - {{ selectedKelas }}</p>
        <span class="text-[11px] text-slate-600">Diurutkan dari ketidakhadiran tertinggi</span>
      </div>
      <DataTable
        :columns="[
          { key: 'nama', label: 'Nama Siswa' },
          { key: 'nis', label: 'NIS' },
          { key: 'hadir', label: 'Hadir', align: 'right' },
          { key: 'sakit', label: 'Sakit', align: 'right' },
          { key: 'izin', label: 'Izin', align: 'right' },
          { key: 'alpa', label: 'Alpa', align: 'right' },
          { key: 'persen', label: 'Kehadiran', align: 'right' },
          { key: 'actions', label: 'Aksi', align: 'right' },
        ]"
        :rows="rows"
        caption="Rekap kehadiran siswa"
      >
        <template #cell-nama="{ row }">
          <div class="flex items-center gap-2">
            <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-600">{{ row.gender }}</span>
            <span class="font-medium text-slate-700">{{ row.nama }}</span>
          </div>
        </template>
        <template #cell-nis="{ value }">
          <span class="font-mono text-[11px] text-slate-500">{{ value }}</span>
        </template>
        <template #cell-persen="{ value }">
          <span class="badge" :class="Number(value) >= 90 ? 'badge-green' : Number(value) >= 80 ? 'badge-amber' : 'badge-rose'">
            {{ value }}%
          </span>
        </template>
        <template #cell-actions="{ row }">
          <button v-if="!isKepala" type="button" class="btn btn-ghost btn-sm" @click="openEdit(row)">
            <AppIcon name="pencil" class="h-3.5 w-3.5" /> Ubah
          </button>
          <span v-else class="text-xs text-slate-600">—</span>
        </template>
      </DataTable>
    </section>

    <AppDialog v-model="dialogOpen" title="Perbarui Kehadiran" :description="editing ? `${editing.nama} · ${selectedKelas}` : ''" size="md">
      <form id="wali-attendance-form" class="grid grid-cols-2 gap-4" @submit.prevent="save">
        <div>
          <label class="form-label" for="wali-hadir">Hadir</label>
          <input id="wali-hadir" v-model.number="form.hadir" type="number" min="0" class="form-input" required />
        </div>
        <div>
          <label class="form-label" for="wali-sakit">Sakit</label>
          <input id="wali-sakit" v-model.number="form.sakit" type="number" min="0" class="form-input" required />
        </div>
        <div>
          <label class="form-label" for="wali-izin">Izin</label>
          <input id="wali-izin" v-model.number="form.izin" type="number" min="0" class="form-input" required />
        </div>
        <div>
          <label class="form-label" for="wali-alpa">Alpa</label>
          <input id="wali-alpa" v-model.number="form.alpa" type="number" min="0" class="form-input" required />
        </div>
        <p class="col-span-2 text-[11px] text-slate-600">
          Total sesi: {{ form.hadir + form.sakit + form.izin + form.alpa }}. Pastikan total sesuai dengan jumlah pertemuan.
        </p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="dialogOpen = false">Batal</button>
        <button v-if="!isKepala" type="submit" form="wali-attendance-form" class="btn btn-primary">
          <AppIcon name="save" class="h-4 w-4" /> Simpan
        </button>
      </template>
    </AppDialog>
  </div>
</template>
