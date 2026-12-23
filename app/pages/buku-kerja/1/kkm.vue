<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed, ref, watchEffect } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))
const myMapelList = computed(() => {
  const ids = Array.isArray((myGuru.value as any)?.mapelIds) ? (myGuru.value as any).mapelIds.map(Number) : []
  const byIds = data.value.mapel.filter((m) => ids.includes(m.id)).map((m) => m.nama)
  if (byIds.length) return byIds
  return String(myGuru.value?.mapel || '').split(',').map((s) => s.trim()).filter(Boolean)
})
const selectedMapel = ref('')
watchEffect(() => { if (!selectedMapel.value && myMapelList.value.length) selectedMapel.value = myMapelList.value[0] || '' })
const myMapel = computed(() => selectedMapel.value || myMapelList.value[0] || '')

const rows = computed(() => {
  const source =
    myMapelList.value.length && role.value !== 'kepala' && role.value !== 'admin'
      ? data.value.kkm.filter((item) => myMapelList.value.includes(item.mapel))
      : data.value.kkm
  return source.map((item) => ({
    ...item,
    kktp: Math.round((item.kompleksitas + item.dayaDukung + item.intake) / 3),
  }))
})

const stats = computed(() => {
  const avg = rows.value.length
    ? Math.round(rows.value.reduce((sum, item) => sum + item.kkm, 0) / rows.value.length)
    : 0
  const kktp = rows.value.length
    ? Math.round(rows.value.reduce((sum, item) => sum + item.kktp, 0) / rows.value.length)
    : 0
  const high = rows.value.filter((item) => item.kkm >= 78).length
  return [
    { label: 'Kelas Terdaftar', value: rows.value.length, icon: 'target', tone: 'emerald' as const, hint: 'penetapan KKM' },
    { label: 'Rata-rata KKM', value: avg, icon: 'award', tone: 'blue' as const },
    { label: 'Rata-rata KKTP', value: kktp, icon: 'trending-up', tone: 'violet' as const },
    { label: 'KKM Tinggi', value: high, icon: 'star', tone: 'amber' as const, hint: '≥ 78' },
  ]
})

const kelasOptions = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  const source = owned.length ? data.value.kelas.filter((item) => owned.includes(item.nama)) : data.value.kelas
  return source.map((item) => ({ value: item.nama, label: item.nama }))
})
const mapelOptions = computed(() => {
  const list = myMapelList.value
  const source = list.length ? list : data.value.mapel.map((item) => item.nama)
  return source.map((nama) => ({ value: nama, label: nama }))
})

const columns = [
  { key: 'kelas', label: 'Kelas', kind: 'sub' as const, subKey: 'mapel' },
  { key: 'kkm', label: 'KKM', align: 'center' as const, kind: 'number' as const },
  { key: 'kompleksitas', label: 'Kompleksitas', align: 'center' as const, kind: 'number' as const },
  { key: 'dayaDukung', label: 'Daya Dukung', align: 'center' as const, kind: 'number' as const },
  { key: 'intake', label: 'Intake', align: 'center' as const, kind: 'number' as const },
  { key: 'kktp', label: 'KKTP', align: 'center' as const },
  { key: 'kriteria', label: 'Kriteria', align: 'center' as const, kind: 'badge' as const },
]

const fields = computed(() => [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'kkm', label: 'Nilai KKM', type: 'number' as const, required: true, min: 0, max: 100 },
  { key: 'kompleksitas', label: 'Kompleksitas', type: 'number' as const, required: true, min: 0, max: 100, hint: 'Semakin tinggi semakin kompleks' },
  { key: 'dayaDukung', label: 'Daya Dukung', type: 'number' as const, required: true, min: 0, max: 100 },
  { key: 'intake', label: 'Intake Siswa', type: 'number' as const, required: true, min: 0, max: 100 },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'kkm', action:'update', id: row.id, payload } })
      const target = (data.value as any).kkm.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'kkm', action:'create', payload } })
    ;(data.value as any).kkm.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).kkm) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'kkm', action:'delete', id: row.id } })
    ;(data.value as any).kkm = (data.value as any).kkm.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'kkm'"
    :extra="{ mapel: myMapel }"
    title="Kriteria Ketuntasan Tujuan Pembelajaran (KKTP)"
    subtitle="Tetapkan kriteria ketuntasan tujuan pembelajaran (KKTP) per kelas dan mata pelajaran."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="KKM"
    add-label="Tambah KKM"
    print-to="/cetak/kkm"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'kelas', label: 'Semua Kelas', options: kelasOptions }]"
    :search-keys="['kelas', 'mapel']"
    search-placeholder="Cari kelas atau mata pelajaran…"
    :initial="{ mapel: myMapel, kelas: myGuru?.kelas?.[0] ?? '', kkm: 75, kompleksitas: 72, dayaDukung: 80, intake: 78 }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 lg:grid-cols-3">
        <div class="card p-4 lg:col-span-2">
          <div class="flex items-start gap-3">
            <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
              <AppIcon name="target" class="h-4 w-4" />
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-800">Rumus KKTP</p>
              <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
                KKTP dihitung otomatis dari rata-rata komponen <strong>kompleksitas</strong>,
                <strong>daya dukung</strong>, dan <strong>intake siswa</strong>. Nilai KKM dapat disesuaikan dengan
                karakteristik kelas.
              </p>
            </div>
          </div>
        </div>
        <div class="rounded-xl bg-gradient-to-br from-emerald-700 to-emerald-900 p-4 text-white">
          <p class="text-[10px] font-medium uppercase tracking-wide text-emerald-100">Rata-rata KKM</p>
          <p class="mt-1 break-words text-2xl font-bold leading-tight sm:text-3xl">{{ stats[1].value }}</p>
          <p class="mt-1 text-[11px] text-emerald-100">dari {{ rows.length }} kelas aktif</p>
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
