<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { percent } from '~/utils/format'

const data = useData()
const toast = useToast()

const rows = computed(() => data.value.alokasi.map((item) => ({ ...item })))
const totals = computed(() => ({
  minggu: rows.value.reduce((sum, item) => sum + Number(item.minggu), 0),
  efektif: rows.value.reduce((sum, item) => sum + Number(item.efektif), 0),
  jp: rows.value.reduce((sum, item) => sum + Number(item.jp), 0),
}))

const stats = computed(() => [
  { label: 'Total Minggu', value: totals.value.minggu, icon: 'calendar', tone: 'emerald' as const, hint: 'satu semester' },
  { label: 'Minggu Efektif', value: totals.value.efektif, icon: 'calendar-check', tone: 'blue' as const, hint: `${percent(totals.value.efektif, totals.value.minggu)}% efektif` },
  { label: 'Total Jam Pelajaran', value: `${totals.value.jp} JP`, icon: 'clock', tone: 'violet' as const, hint: 'akumulasi' },
  { label: 'Efektivitas', value: `${percent(totals.value.efektif, totals.value.minggu)}%`, icon: 'trending-up', tone: 'amber' as const, progress: percent(totals.value.efektif, totals.value.minggu) },
])

const columns = [
  { key: 'bulan', label: 'Bulan' },
  { key: 'minggu', label: 'Jumlah Minggu', align: 'center' as const, kind: 'number' as const },
  { key: 'efektif', label: 'Minggu Efektif', align: 'center' as const, kind: 'number' as const },
  { key: 'jp', label: 'Jam Pelajaran', align: 'center' as const, kind: 'number' as const },
  { key: 'keterangan', label: 'Keterangan' },
]

const fields = [
  { key: 'bulan', label: 'Bulan', type: 'select' as const, required: true, options: ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'].map((bulan) => ({ value: bulan, label: bulan })) },
  { key: 'minggu', label: 'Jumlah Minggu', type: 'number' as const, required: true, min: 1, max: 6 },
  { key: 'efektif', label: 'Minggu Efektif', type: 'number' as const, required: true, min: 0, max: 6 },
  { key: 'jp', label: 'Jam Pelajaran', type: 'number' as const, required: true, min: 0 },
  { key: 'keterangan', label: 'Keterangan', type: 'text' as const, span: 2 as const, placeholder: 'Contoh: Asesmen tengah semester' },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'alokasiWaktu', action:'update', id: row.id, payload } })
      const target = (data.value as any).alokasi.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'alokasiWaktu', action:'create', payload } })
    ;(data.value as any).alokasi.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).alokasi) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'alokasiWaktu', action:'delete', id: row.id } })
    ;(data.value as any).alokasi = (data.value as any).alokasi.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'alokasiWaktu'"
    title="Analisis Alokasi Waktu"
    subtitle="Hitung minggu efektif dan jam pelajaran yang tersedia setiap bulan."
    eyebrow="Buku Kerja 2 · Administrasi"
    entity="Alokasi Waktu"
    add-label="Tambah Bulan"
    print-to="/cetak/alokasi"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :search-keys="['bulan', 'keterangan']"
    search-placeholder="Cari bulan atau keterangan…"
    :initial="{ bulan: 'Juli', minggu: 4, efektif: 4, jp: 16 }"
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="card p-5">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold text-slate-900">Minggu Efektif per Bulan</h2>
            <p class="text-[11px] text-slate-500">Perbandingan minggu efektif terhadap total minggu kalender.</p>
          </div>
          <span class="badge badge-green">{{ totals.efektif }} minggu efektif</span>
        </div>
        <div class="mt-4 space-y-3">
          <div v-for="item in rows" :key="item.id">
            <div class="mb-1 flex items-center justify-between text-[11px]">
              <span class="font-medium text-slate-600">{{ item.bulan }}</span>
              <span class="text-slate-400">{{ item.efektif }}/{{ item.minggu }} minggu · {{ item.jp }} JP</span>
            </div>
            <ProgressBar :value="percent(item.efektif, item.minggu)" :tone="item.efektif === item.minggu ? 'emerald' : 'amber'" size="sm" :label="item.bulan" />
          </div>
        </div>
      </div>
    </template>

    <template #between>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          v-for="item in [
            { label: 'Minggu Kalender', value: totals.minggu, icon: 'calendar' },
            { label: 'Minggu Efektif', value: totals.efektif, icon: 'calendar-check' },
            { label: 'Jam Pelajaran', value: `${totals.jp} JP`, icon: 'clock' },
            { label: 'Rasio Efektif', value: `${percent(totals.efektif, totals.minggu)}%`, icon: 'trending-up' },
          ]"
          :key="item.label"
          class="card flex items-center gap-2.5 p-3.5"
        >
          <div class="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
            <AppIcon :name="item.icon" class="h-4 w-4" />
          </div>
          <div>
            <p class="text-[10px] text-slate-400">{{ item.label }}</p>
            <p class="text-sm font-bold text-slate-800">{{ item.value }}</p>
          </div>
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
