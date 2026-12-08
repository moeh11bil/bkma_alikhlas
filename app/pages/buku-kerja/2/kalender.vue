<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })
import { computed, reactive, ref } from 'vue'
import { nextId } from '~/composables/useData'
import { formatDate } from '~/utils/format'

const data = useData()
const toast = useToast()

const rows = computed(() => data.value.kaldik.events.map((item) => ({ ...item })))
const jenisOptions = computed(() => Array.from(new Set(data.value.kaldik.events.map((item) => item.jenis))).map((jenis) => ({ value: jenis, label: jenis })))

const stats = computed(() => [
  { label: 'Awal Semester', value: formatDate(data.value.kaldik.awal), icon: 'calendar', tone: 'emerald' as const, hint: data.value.kaldik.tahun },
  { label: 'Akhir Semester', value: formatDate(data.value.kaldik.akhir), icon: 'calendar-check', tone: 'blue' as const, hint: `Semester ${data.value.kaldik.semester}` },
  { label: 'Agenda Tercatat', value: rows.value.length, icon: 'list-checks', tone: 'violet' as const, hint: 'kegiatan & libur' },
  { label: 'Asesmen', value: rows.value.filter((item) => item.jenis === 'Asesmen').length, icon: 'clipboard-check', tone: 'amber' as const, hint: 'jadwal penilaian' },
])

const columns = [
  { key: 'tanggal', label: 'Tanggal', kind: 'date' as const, width: '18%' },
  { key: 'judul', label: 'Kegiatan' },
  { key: 'jenis', label: 'Jenis', align: 'center' as const, kind: 'badge' as const },
]

const fields = [
  { key: 'tanggal', label: 'Tanggal', type: 'date' as const, required: true },
  { key: 'judul', label: 'Nama Kegiatan', type: 'text' as const, required: true, span: 2 as const },
  { key: 'jenis', label: 'Jenis Kegiatan', type: 'select' as const, required: true, options: [
    { value: 'Kegiatan', label: 'Kegiatan Madrasah' },
    { value: 'Libur Nasional', label: 'Libur Nasional' },
    { value: 'Libur Semester', label: 'Libur Semester' },
    { value: 'Asesmen', label: 'Asesmen' },
    { value: 'Libur Keagamaan', label: 'Libur Keagamaan' },
  ] },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'kaldikEvent', action:'update', id: row.id, payload } })
      const target = data.value.kaldik.events.find((item) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Agenda kalender diperbarui', payload.judul)
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'kaldikEvent', action:'create', payload } })
    data.value.kaldik.events.push({ id: res?.row?.id ?? nextId(data.value.kaldik.events), ...payload } as any)
    data.value.kaldik.events.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
    toast.success('Agenda ditambahkan', formatDate(payload.tanggal))
  } catch (e:any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'kaldikEvent', action:'delete', id: row.id } })
    data.value.kaldik.events = data.value.kaldik.events.filter((item) => item.id !== row.id)
  } catch (e:any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const editPeriod = ref(false)
const period = reactive({ ...data.value.kaldik })
async function savePeriod() {
  try {
    await $fetch('/api/pengaturan', { method:'PUT', body: { ...data.value.pengaturan, semester: period.semester, tahunAjaran: period.tahun, kaldikAwal: period.awal, kaldikAkhir: period.akhir } })
    Object.assign(data.value.kaldik, period)
    Object.assign(data.value.pengaturan, { semester: period.semester, tahunAjaran: period.tahun })
    editPeriod.value = false
    toast.success('Periode semester diperbarui', `${formatDate(period.awal)} – ${formatDate(period.akhir)}`)
  } catch (e:any) {
    toast.error('Gagal menyimpan periode', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const monthGroups = computed(() => {
  const groups = new Map<string, typeof rows.value>()
  for (const event of rows.value) {
    const key = formatDate(event.tanggal).split(' ').slice(1).join(' ')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)?.push(event)
  }
  return [...groups.entries()].map(([label, items]) => ({ label, items }))
})
</script>

<template>
  <CrudWorkspace
    title="Kalender Pendidikan"
    subtitle="Atur agenda semester, hari libur, dan jadwal asesmen madrasah."
    eyebrow="Buku Kerja 2 · Administrasi"
    entity="Agenda Kalender"
    add-label="Tambah Agenda"
    print-to="/cetak/kalender"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'jenis', label: 'Semua Jenis', options: jenisOptions }]"
    :search-keys="['judul', 'jenis', 'tanggal']"
    search-placeholder="Cari agenda atau jenis kegiatan…"
    :initial="{ tanggal: new Date().toISOString().slice(0, 10), jenis: 'Kegiatan' }"
    @save="save"
    @delete="remove"
  >
    <template #actions>
      <button type="button" class="btn btn-outline" @click="editPeriod = true">
        <AppIcon name="pencil" class="h-4 w-4" /> Ubah Periode
      </button>
    </template>

    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.55fr_1fr]">
        <div class="card overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-600 p-5 text-white">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200">Semester Aktif</p>
              <h2 class="mt-1 break-words text-xl font-bold leading-tight sm:text-2xl">{{ data.kaldik.semester }} {{ data.kaldik.tahun }}</h2>
            </div>
            <span class="grid h-11 w-11 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <AppIcon name="calendar-days" class="h-5 w-5" />
            </span>
          </div>
          <div class="mt-5 flex items-center gap-3 text-[11px]">
            <div class="rounded-lg bg-white/10 px-3 py-2">
              <p class="text-emerald-200">Awal</p>
              <p class="font-semibold">{{ formatDate(data.kaldik.awal) }}</p>
            </div>
            <AppIcon name="arrow-right" class="h-4 w-4 text-emerald-300" />
            <div class="rounded-lg bg-white/10 px-3 py-2">
              <p class="text-emerald-200">Akhir</p>
              <p class="font-semibold">{{ formatDate(data.kaldik.akhir) }}</p>
            </div>
          </div>
          <p class="mt-4 flex items-center gap-1.5 text-[11px] text-emerald-100/80">
            <AppIcon name="info" class="h-3.5 w-3.5" /> {{ rows.length }} agenda tercatat pada semester ini
          </p>
        </div>

        <div class="card p-4">
          <p class="text-xs font-semibold text-slate-800">Sorotan Terdekat</p>
          <ul class="mt-2.5 space-y-2">
            <li v-for="event in rows.slice(0, 3)" :key="event.id" class="flex items-start gap-2.5">
              <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                <AppIcon :name="event.jenis === 'Asesmen' ? 'clipboard-check' : event.jenis.includes('Libur') ? 'calendar-check' : 'calendar'" class="h-3.5 w-3.5" />
              </div>
              <div class="min-w-0">
                <p class="truncate text-[11px] font-semibold text-slate-700">{{ event.judul }}</p>
                <p class="text-[10px] text-slate-400">{{ formatDate(event.tanggal, true) }}</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </template>

    <template #between>
      <div class="card overflow-hidden">
        <div class="border-b border-slate-100 px-5 py-3.5">
          <h2 class="text-sm font-semibold text-slate-900">Linimasa Semester</h2>
          <p class="text-[11px] text-slate-500">Agenda dikelompokkan berdasarkan bulan pelaksanaan.</p>
        </div>
        <div class="scroll-thin flex gap-3 overflow-x-auto p-4">
          <div v-for="group in monthGroups" :key="group.label" class="min-w-[13rem] flex-1 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
            <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">{{ group.label }}</p>
            <ul class="mt-2 space-y-2">
              <li v-for="event in group.items" :key="event.id" class="rounded-lg bg-white p-2 shadow-sm">
                <p class="text-[11px] font-semibold leading-snug text-slate-700">{{ event.judul }}</p>
                <p class="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                  <span class="h-1.5 w-1.5 rounded-full" :class="event.jenis === 'Asesmen' ? 'bg-amber-400' : event.jenis.includes('Libur') ? 'bg-rose-400' : 'bg-emerald-400'" />
                  {{ formatDate(event.tanggal) }} · {{ event.jenis }}
                </p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </template>
  </CrudWorkspace>

  <AppDialog v-model="editPeriod" title="Ubah Periode Semester" description="Perbarui rentang tanggal semester aktif pada kalender pendidikan." size="md">
    <form id="period-form" class="grid gap-4 sm:grid-cols-2" @submit.prevent="savePeriod">
      <div>
        <label class="form-label" for="tahun">Tahun Ajaran</label>
        <input id="tahun" v-model="period.tahun" class="form-input" required />
      </div>
      <div>
        <label class="form-label" for="semester">Semester</label>
        <select id="semester" v-model="period.semester" class="form-select">
          <option value="Ganjil">Ganjil</option>
          <option value="Genap">Genap</option>
        </select>
      </div>
      <div>
        <label class="form-label" for="awal">Awal Semester</label>
        <input id="awal" v-model="period.awal" type="date" class="form-input" required />
      </div>
      <div>
        <label class="form-label" for="akhir">Akhir Semester</label>
        <input id="akhir" v-model="period.akhir" type="date" class="form-input" required />
      </div>
    </form>
    <template #footer>
      <button type="button" class="btn btn-ghost" @click="editPeriod = false">Batal</button>
      <button type="submit" form="period-form" class="btn btn-primary">
        <AppIcon name="save" class="h-4 w-4" /> Simpan Periode
      </button>
    </template>
  </AppDialog>
</template>
