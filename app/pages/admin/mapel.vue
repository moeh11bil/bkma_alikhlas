<script setup lang="ts">
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

definePageMeta({ roles: ['admin'] })

const data = useData()
const toast = useToast()
const { refreshData } = useAuth()

function pengampuFor(item: any) {
  const ids = Array.isArray(item.guruIds) ? item.guruIds.map(Number) : []
  if (ids.length) {
    const byIds = ids.map((id: number) => data.value.guru.find((g) => g.id === id)).filter(Boolean) as any[]
    if (byIds.length) return byIds
  }
  const byId = item.guruId ? data.value.guru.find((guru) => guru.id === item.guruId) : null
  if (byId && (!byId.mapelId || byId.mapelId === item.id || String(byId.mapel || '').split(',').map((s:string)=>s.trim()).includes(item.nama))) return [byId]
  return data.value.guru.filter((guru) => {
    const mids = Array.isArray((guru as any).mapelIds) ? (guru as any).mapelIds.map(Number) : []
    if (mids.includes(item.id)) return true
    return String((guru as any).mapel || '').split(',').map((s: string) => s.trim()).includes(item.nama)
  })
}

const rows = computed(() =>
  data.value.mapel.map((item) => {
    const pengampu = pengampuFor(item)
    return {
      ...item,
      guruIds: Array.isArray(item.guruIds) && item.guruIds.length ? item.guruIds : pengampu.map((g: any) => g.id),
      guruNama: pengampu.length ? pengampu.map((guru: any) => guru.nama).join(', ') : 'Belum ditetapkan',
      jadwal: data.value.jadwal.filter((jadwal) => jadwal.mapel === item.nama).length,
      kelasCount: pengampu.reduce((sum: number, guru: any) => sum + (Array.isArray(guru.kelas) ? guru.kelas.length : 0), 0),
    }
  })
)

const stats = computed(() => {
  const totalJam = data.value.mapel.reduce((sum, item) => sum + Number(item.jam), 0)
  const pengampu = data.value.mapel.filter((item) => pengampuFor(item).length > 0).length
  const kelompok = new Set(data.value.mapel.map((item) => item.kelompok)).size
  return [
    { label: 'Mata Pelajaran', value: data.value.mapel.length, icon: 'book-open', tone: 'emerald' as const, hint: 'mapel aktif' },
    { label: 'Total Jam / Minggu', value: `${totalJam} JP`, icon: 'clock', tone: 'blue' as const, hint: 'seluruh kelas' },
    { label: 'Guru Pengampu', value: pengampu, icon: 'users', tone: 'violet' as const, hint: 'mapel terhubung ke guru' },
    { label: 'Kelompok', value: kelompok, icon: 'layers', tone: 'amber' as const, hint: 'rumpun mapel' },
  ]
})

const guruOptions = computed(() =>
  data.value.guru.map((item) => ({ value: item.id, label: `${item.nama} - ${item.mapel}` }))
)

const kelompokOptions = [
  { value: 'MIPA', label: 'MIPA' },
  { value: 'IPS', label: 'IPS' },
  { value: 'PABP', label: 'PABP' },
  { value: 'Umum', label: 'Umum' },
  { value: 'Bahasa', label: 'Bahasa' },
]

const fields = computed(() => [
  { key: 'kode', label: 'Kode Mapel', type: 'text' as const, required: true, placeholder: 'Contoh: MTK' },
  { key: 'nama', label: 'Nama Mata Pelajaran', type: 'text' as const, required: true, span: 2 as const },
  { key: 'kelompok', label: 'Kelompok', type: 'select' as const, required: true, options: kelompokOptions },
  { key: 'jam', label: 'Jam per Minggu', type: 'number' as const, required: true, min: 1, max: 12 },
  { key: 'guruIds', label: 'Guru Pengampu', type: 'checkbox-group' as const, options: guruOptions.value, span: 2 as const, hint: 'Bisa pilih lebih dari satu guru (mis. beda kelas).' },
])

const columns = [
  { key: 'kode', label: 'Kode', kind: 'mono' as const, width: '8%' },
  { key: 'nama', label: 'Mata Pelajaran', kind: 'sub' as const, subKey: 'kelompok' },
  { key: 'kelompok', label: 'Kelompok', kind: 'badge' as const, align: 'center' as const },
  { key: 'jam', label: 'Jam / Minggu', kind: 'number' as const, align: 'center' as const },
  { key: 'guruNama', label: 'Guru Pengampu' },
  { key: 'jadwal', label: 'Jadwal', kind: 'number' as const, align: 'center' as const },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  const guruIds = Array.isArray(payload.guruIds) ? payload.guruIds.map(Number).filter(Boolean) : []
  const patch: any = {
    kode: String(payload.kode).toUpperCase(),
    nama: payload.nama,
    kelompok: payload.kelompok,
    jam: Number(payload.jam),
    guruId: guruIds[0] ?? null,
    guruIds,
  }
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'mapel', action:'update', id: row.id, payload: patch } })
      const target = data.value.mapel.find((item) => item.id === row.id)
      if (target) Object.assign(target, patch)
      // refresh guru mapelIds in local store (server synced denormalized fields)
      await refreshData()
      toast.success('Mata pelajaran diperbarui', payload.nama)
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'mapel', action:'create', payload: patch } })
    const created = res?.row
    data.value.mapel.push({ id: created?.id ?? nextId(data.value.mapel), ...patch } as any)
    await refreshData()
    toast.success('Mata pelajaran ditambahkan', payload.nama)
  } catch (e:any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'mapel', action:'delete', id: row.id } })
    data.value.mapel = data.value.mapel.filter((item) => item.id !== row.id)
    toast.success('Mapel dihapus', row.nama)
  } catch (e:any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function bulkRemove(items: Record<string, any>[]) {
  try {
    await $fetch('/api/crud', {
      method: 'POST',
      body: { table: 'mapel', action: 'deleteMany', ids: items.map((item) => item.id) },
    })
    await refreshData()
    toast.success(`${items.length} mata pelajaran dihapus`, 'Daftar mapel sudah diperbarui.')
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    title="Mata Pelajaran"
    subtitle="Kelola daftar mata pelajaran, kode, kelompok, jam per minggu, dan guru pengampu."
    eyebrow="Administrasi · Master Data"
    entity="Mata Pelajaran"
    import-type="mapel"
    import-label="Mapel"
    add-label="Tambah Mapel"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'kelompok', label: 'Semua Kelompok', options: kelompokOptions }]"
    :search-keys="['kode', 'nama', 'kelompok', 'guruNama']"
    search-placeholder="Cari mapel, kode, atau guru…"
    :initial="{ kelompok: 'MIPA', jam: 3, guruId: data.guru[0]?.id ?? 1 }"
    form-description="Kode mapel dipakai pada ringkasan jadwal dan dokumen cetak."
    bulk-delete
    @save="save"
    @delete="remove"
    @bulk-delete="bulkRemove"
  >
    <template #before>
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="item in [
            { label: 'MIPA', tone: 'bg-emerald-50 text-emerald-700' },
            { label: 'IPS', tone: 'bg-blue-50 text-blue-700' },
            { label: 'PABP', tone: 'bg-violet-50 text-violet-700' },
            { label: 'Umum', tone: 'bg-amber-50 text-amber-700' },
          ]"
          :key="item.label"
          class="card flex items-center justify-between gap-2 p-3.5"
        >
          <div class="flex items-center gap-2.5">
            <span class="grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold" :class="item.tone">
              {{ item.label.slice(0, 2) }}
            </span>
            <p class="text-xs font-semibold text-slate-700">{{ item.label }}</p>
          </div>
          <p class="text-lg font-bold text-slate-800">{{ rows.filter((row) => row.kelompok === item.label).length }}</p>
        </div>
      </div>
    </template>

    <template #cell-nama="{ row }">
      <p class="font-medium text-slate-700">{{ row.nama }}</p>
      <p class="text-[10px] text-slate-600">{{ row.kelompok }} · {{ row.jam }} JP / minggu</p>
    </template>
    <template #cell-guruNama="{ row }">
      <div class="min-w-0">
        <p class="truncate text-xs font-medium text-slate-700">{{ row.guruNama }}</p>
        <p class="text-[10px] text-slate-600">{{ row.kelasCount }} kelas diajar</p>
      </div>
    </template>
  </CrudWorkspace>
</template>
