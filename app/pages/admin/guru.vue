<script setup lang="ts">
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

definePageMeta({ roles: ['admin'] })

const data = useData()
const toast = useToast()
const { refreshData } = useAuth()

const rows = computed(() =>
  data.value.guru.map((item) => ({
    ...item,
    kelasText: item.kelas.join(', '),
    kelengkapan: Math.round(
      (item.completeness.bk1 + item.completeness.bk2 + item.completeness.bk3 + item.completeness.bk4) / 4
    ),
  }))
)

const stats = computed(() => {
  const aktif = data.value.guru.filter((item) => item.status === 'Aktif').length
  const average = rows.value.length
    ? Math.round(rows.value.reduce((sum, row) => sum + row.kelengkapan, 0) / rows.value.length)
    : 0
  return [
    { label: 'Total Guru', value: data.value.guru.length, icon: 'users', tone: 'emerald' as const, hint: 'tenaga pendidik' },
    { label: 'Guru Aktif', value: aktif, icon: 'user-check', tone: 'blue' as const, hint: 'status aktif' },
    { label: 'Mata Pelajaran', value: data.value.mapel.length, icon: 'book-open', tone: 'violet' as const, hint: 'mapel terdaftar' },
    { label: 'Rata-rata Kelengkapan', value: `${average}%`, icon: 'trending-up', tone: 'amber' as const, progress: average, hint: 'buku kerja 1–4' },
  ]
})

const mapelOptions = computed(() => data.value.mapel.map((item) => ({ value: item.id, label: item.nama })))
const mapelFilterOptions = computed(() => data.value.mapel.map((item) => ({ value: item.nama, label: item.nama })))
const kelasOptions = computed(() => data.value.kelas.map((item) => ({ value: item.nama, label: item.nama })))

const fields = computed(() => [
  { key: 'nama', label: 'Nama Lengkap & Gelar', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Contoh: Siti Aminah, S.Pd' },
  { key: 'nip', label: 'NIP', type: 'text' as const, placeholder: '18 digit NIP (opsional)' },
  { key: 'nuptk', label: 'NUPTK', type: 'text' as const, placeholder: '16 digit NUPTK (opsional)' },
  { key: 'email', label: 'Email', type: 'email' as const, required: true, placeholder: 'nama@alikhlas.sch.id' },
  { key: 'status', label: 'Status Kepegawaian', type: 'select' as const, required: true, options: [
    { value: 'Aktif', label: 'Aktif' },
    { value: 'Cuti', label: 'Cuti' },
    { value: 'Nonaktif', label: 'Nonaktif' },
  ] },
  { key: 'mapelIds', label: 'Mata Pelajaran Diampu', type: 'checkbox-group' as const, required: true, span: 2 as const, options: mapelOptions.value, hint: 'Pilih satu atau lebih mapel yang diampu guru ini.' },
  { key: 'kelas', label: 'Kelas yang Diajar', type: 'checkbox-group' as const, span: 2 as const, options: kelasOptions.value, hint: 'Pilih dari kelas yang terdaftar di halaman Data Kelas. Kelas baru harus ditambahkan di sana lebih dulu.' },
])

const columns = [
  { key: 'nama', label: 'Nama Guru', kind: 'sub' as const, subKey: 'nip' },
  { key: 'mapel', label: 'Mata Pelajaran', kind: 'badge' as const },
  { key: 'kelasText', label: 'Kelas Diajar' },
  { key: 'kelengkapan', label: 'Kelengkapan', kind: 'progress' as const },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  const selectedMapelIds = Array.isArray(payload.mapelIds) ? payload.mapelIds.map(Number).filter(Boolean) : []
  const selectedMapels = data.value.mapel.filter((item) => selectedMapelIds.includes(item.id))
  const selected = Array.isArray(payload.kelas) ? payload.kelas.map(String) : []
  const kelasAjar = data.value.kelas.map((item) => item.nama).filter((nama) => selected.includes(nama))
  const patch: any = {
    nama: payload.nama,
    nip: payload.nip || '',
    nuptk: payload.nuptk || '',
    email: payload.email,
    mapel: selectedMapels.map((m) => m.nama).join(', ') || '-',
    mapelId: selectedMapelIds[0] ?? null,
    mapelIds: selectedMapelIds,
    status: payload.status === 'Aktif' ? 'AKTIF' : 'NONAKTIF',
    kelasAjar,
  }
  try {
    if (row) {
      const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'guru', action:'update', id: row.id, payload: patch } })
      const saved = res?.row
      const target = data.value.guru.find((item) => item.id === row.id)
      if (target) Object.assign(target, {
        ...patch,
        mapel: saved?.mapel ?? patch.mapel,
        mapelId: saved?.mapelId ?? patch.mapelId,
        mapelIds: selectedMapelIds,
        status: payload.status,
        kelas: patch.kelasAjar,
      })
      toast.success('Data guru diperbarui', payload.nama)
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'guru', action:'create', payload: { ...patch, completeness: { bk1:0,bk2:0,bk3:0,bk4:0 } } } })
    const created = res?.row
    data.value.guru.push({
      id: created?.id ?? nextId(data.value.guru),
      ...payload,
      mapel: created?.mapel ?? patch.mapel,
      mapelId: created?.mapelId ?? patch.mapelId,
      mapelIds: selectedMapelIds,
      kelas: patch.kelasAjar,
      status: payload.status,
      completeness: created?.completeness ?? { bk1:0,bk2:0,bk3:0,bk4:0 },
    } as any)
    toast.success('Guru ditambahkan', 'Akun pengguna otomatis dibuat (email dari data guru / NIP@bkma.local, kata sandi awal: bkma123).')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'guru', action:'delete', id: row.id } })
    data.value.guru = data.value.guru.filter((item) => item.id !== row.id)
    data.value.users = data.value.users.filter((item) => item.guruId !== row.id)
    toast.success('Guru dihapus', 'Data guru dan akun pengguna terkait telah dihapus.')
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function bulkRemove(items: Record<string, any>[]) {
  try {
    await $fetch('/api/crud', {
      method: 'POST',
      body: { table: 'guru', action: 'deleteMany', ids: items.map((item) => item.id) },
    })
    await refreshData()
    toast.success(`${items.length} guru dihapus`, 'Data guru dan akun pengguna terkait telah dihapus.')
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    title="Data Guru"
    subtitle="Kelola identitas guru, mata pelajaran yang diampu, kelas yang diajar, serta status kepegawaian."
    eyebrow="Administrasi · Master Data"
    entity="Guru"
    import-type="guru"
    import-label="Guru"
    add-label="Tambah Guru"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'status', label: 'Semua Status', options: [
        { value: 'Aktif', label: 'Aktif' },
        { value: 'Cuti', label: 'Cuti' },
        { value: 'Nonaktif', label: 'Nonaktif' },
      ] },
      { key: 'mapel', label: 'Semua Mapel', options: mapelFilterOptions },
    ]"
    :search-keys="['nama', 'nip', 'nuptk', 'email', 'mapel', 'kelasText']"
    search-placeholder="Cari nama guru, NIP/NUPTK, atau mapel…"
    :initial="{ status: 'Aktif', kelas: [] }"
    form-description="Data guru digunakan pada seluruh dokumen buku kerja dan blok tanda tangan cetak."
    :page-size="8"
    bulk-delete
    @save="save"
    @delete="remove"
    @bulk-delete="bulkRemove"
  >
    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div class="card flex items-start gap-3 p-4">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <AppIcon name="users" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">Sumber tunggal data guru</p>
            <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
              Perubahan nama, NIP/NUPTK, dan mapel di sini otomatis dipakai pada kop identitas dokumen,
              daftar nilai, jurnal, dan blok tanda tangan. Pastikan penulisan gelar konsisten.
            </p>
          </div>
        </div>
        <div class="card p-4">
          <p class="text-xs font-semibold text-slate-800">Butuh akun login?</p>
          <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
            Tambahkan akun pada menu Akun Pengguna dan hubungkan dengan guru yang sesuai.
          </p>
          <NuxtLink to="/admin/akun" class="btn btn-outline btn-sm mt-2.5 w-full">
            <AppIcon name="key-round" class="h-3.5 w-3.5" /> Kelola Akun
          </NuxtLink>
        </div>
      </div>
    </template>

    <template #cell-nama="{ row }">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-[10px] font-bold text-emerald-700">
          {{ row.nama.slice(0, 2).toUpperCase() }}
        </span>
        <div class="min-w-0">
          <p class="truncate font-medium text-slate-700">{{ row.nama }}</p>
          <p class="truncate text-[10px] text-slate-600">
            {{ row.nip ? `NIP ${row.nip}` : row.nuptk ? `NUPTK ${row.nuptk}` : 'NIP/NUPTK belum diisi' }}
          </p>
        </div>
      </div>
    </template>
    <template #cell-kelasText="{ row }">
      <div class="flex flex-wrap gap-1">
        <span v-for="kelas in row.kelas" :key="kelas" class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
          {{ kelas }}
        </span>
        <span v-if="!row.kelas.length" class="text-[11px] text-slate-600">-</span>
      </div>
    </template>
  </CrudWorkspace>
</template>
