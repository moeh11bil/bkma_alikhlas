<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })
import { computed, reactive, ref } from 'vue'
import { percent } from '~/utils/format'
import ImportExcelDialog from '~/components/ImportExcelDialog.vue'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const isKepala = computed(() => role.value === 'kepala')
const myGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))

const defaultKelas = computed(() => {
  const wali = data.value.kelas.find(
    (item) => item.waliId === user.value?.guruId || item.wali === user.value?.nama
  )
  return wali?.nama ?? myGuru.value?.kelas?.[0] ?? data.value.kelas[0]?.nama ?? 'X IPA 1'
})

const selectedKelas = ref(defaultKelas.value)
const kelasInfo = computed(() => data.value.kelas.find((item) => item.nama === selectedKelas.value))

const rows = computed(() => {
  const students = data.value.siswa.filter((item) => item.kelasId === kelasInfo.value?.id)
  return students.map((student) => {
    const record = data.value.kehadiranSiswa.find((item) => item.siswaId === student.id)
    const hadir = record?.hadir ?? 0
    const sakit = record?.sakit ?? 0
    const izin = record?.izin ?? 0
    const alpa = record?.alpa ?? 0
    const total = hadir + sakit + izin + alpa
    return { ...student, hadir, sakit, izin, alpa, total, persen: percent(hadir, total) }
  })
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

const dialogOpen = ref(false)
const importOpen = ref(false)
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

async function onImported() {
  importOpen.value = false
  try {
    const boot = await $fetch<any>('/api/bootstrap')
    if (boot?.data) {
      data.value = { ...data.value, ...boot.data }
    }
    toast.success('Import kehadiran selesai', 'Data kehadiran telah diperbarui dari template Excel.')
  } catch {
    toast.info('Import selesai', 'Silakan segarkan halaman untuk melihat data terbaru.')
  }
}

const kelasOptions = computed(() => {
  if (role.value === 'kepala') {
    return data.value.kelas.map((item) => ({ value: item.nama, label: item.nama }))
  }
  const owned = myGuru.value?.kelas?.length ? myGuru.value.kelas : [defaultKelas.value]
  const list = data.value.kelas.filter((item) => owned.includes(item.nama))
  return (list.length ? list : data.value.kelas).map((item) => ({ value: item.nama, label: item.nama }))
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Daftar Hadir"
      subtitle="Pantau kehadiran siswa per kelas dan perbarui rekap ketidakhadiran secara manual."
      eyebrow="Buku Kerja 3 · Pelaksanaan"
    >
      <template #actions>
        <NuxtLink :to="`/cetak/absensi?kelas=${encodeURIComponent(selectedKelas)}`" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Daftar Hadir
        </NuxtLink>
        <button v-if="!isKepala" type="button" class="btn btn-primary" @click="importOpen = true">
          <AppIcon name="file-up" class="h-4 w-4" /> Impor Kehadiran Excel
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Siswa di Kelas" :value="rows.length" icon="users" hint="siswa aktif" />
      <StatCard label="Rata-rata Kehadiran" :value="`${rataHadir}%`" icon="user-check" tone="blue" :progress="rataHadir" hint="seluruh sesi" />
      <StatCard label="Total Ketidakhadiran" :value="totals.sakit + totals.izin + totals.alpa" icon="calendar-check" tone="amber" hint="sakit, izin, alpa" />
      <StatCard label="Alpa" :value="totals.alpa" icon="triangle-alert" tone="rose" hint="tanpa keterangan" />
    </div>

    <div class="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
      <div class="card flex items-center gap-3 p-4">
        <div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
          <AppIcon name="user-check" class="h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold text-slate-800">Rekap kehadiran kelas</p>
          <p class="text-[11px] text-slate-500">{{ totals.hadir }} hadir · {{ totals.sakit }} sakit · {{ totals.izin }} izin · {{ totals.alpa }} alpa</p>
        </div>
        <select v-model="selectedKelas" class="form-select w-auto min-w-[8.5rem]">
          <option v-for="option in kelasOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <div class="card p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-[10px] text-slate-600">Wali Kelas</p>
            <p class="text-xs font-semibold text-slate-800">{{ kelasInfo?.wali }}</p>
          </div>
          <span class="badge badge-green">{{ kelasInfo?.ruang }}</span>
        </div>
      </div>
    </div>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <p class="text-sm font-semibold text-slate-900">Daftar Hadir - {{ selectedKelas }}</p>
        <span class="text-[11px] text-slate-600">{{ rows.length }} siswa · {{ totals.total }} catatan kehadiran</span>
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
        caption="Daftar hadir siswa"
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
          <span v-else class="text-xs text-slate-600">-</span>
        </template>
      </DataTable>
    </section>

    <AppDialog v-model="dialogOpen" title="Perbarui Kehadiran" :description="editing ? `${editing.nama} · ${selectedKelas}` : ''" size="md">
      <form id="attendance-form" class="grid grid-cols-2 gap-4" @submit.prevent="save">
        <div>
          <label class="form-label" for="hadir">Hadir</label>
          <input id="hadir" v-model.number="form.hadir" type="number" min="0" class="form-input" required />
        </div>
        <div>
          <label class="form-label" for="sakit">Sakit</label>
          <input id="sakit" v-model.number="form.sakit" type="number" min="0" class="form-input" required />
        </div>
        <div>
          <label class="form-label" for="izin">Izin</label>
          <input id="izin" v-model.number="form.izin" type="number" min="0" class="form-input" required />
        </div>
        <div>
          <label class="form-label" for="alpa">Alpa</label>
          <input id="alpa" v-model.number="form.alpa" type="number" min="0" class="form-input" required />
        </div>
        <p class="col-span-2 text-[11px] text-slate-600">
          Total pertemuan: {{ form.hadir + form.sakit + form.izin + form.alpa }} sesi.
        </p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="dialogOpen = false">Batal</button>
        <button v-if="!isKepala" type="submit" form="attendance-form" class="btn btn-primary">
          <AppIcon name="save" class="h-4 w-4" /> Simpan Kehadiran
        </button>
      </template>
    </AppDialog>

    <ImportExcelDialog
      v-model="importOpen"
      type="kehadiran"
      label="Kehadiran Siswa"
      @imported="onImported"
    />
  </div>
</template>
