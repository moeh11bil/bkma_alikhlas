<script setup lang="ts">
import { computed } from 'vue'
import { formatDateTime } from '~/utils/format'

const data = useData()
const toast = useToast()

const guruAktif = computed(() => data.value.guru.filter((item) => item.status === 'Aktif'))
const avg = (key: 'bk1' | 'bk2' | 'bk3' | 'bk4') =>
  Math.round(
    guruAktif.value.reduce((sum, item) => sum + item.completeness[key], 0) /
      (guruAktif.value.length || 1)
  )
const overall = computed(() =>
  Math.round((avg('bk1') + avg('bk2') + avg('bk3') + avg('bk4')) / 4)
)
const menunggu = computed(() =>
  data.value.persetujuan.filter((item) => item.status === 'Menunggu')
)
const ttdBelum = computed(() => data.value.users.filter((item) => item.role === 'guru' && !item.ttd).length)

const sortedGuru = computed(() =>
  [...guruAktif.value]
    .map((item) => ({
      ...item,
      total: Math.round(
        (item.completeness.bk1 + item.completeness.bk2 + item.completeness.bk3 + item.completeness.bk4) / 4
      ),
    }))
    .sort((a, b) => a.total - b.total)
)

async function approve(id: number) {
  const target = data.value.persetujuan.find((item) => item.id === id)
  if (!target) return
  const catatan = 'Disetujui oleh kepala madrasah.'
  try {
    await $fetch('/api/crud', {
      method: 'POST',
      body: { table: 'persetujuan', action: 'update', id, payload: { status: 'Disetujui', catatan } },
    })
    target.status = 'Disetujui'
    target.catatan = catatan
    toast.success('Buku kerja disetujui', `${target.guru} · ${target.modul}`)
  } catch (e: any) {
    toast.error('Gagal menyetujui', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Rekap Buku Kerja Seluruh Guru"
      subtitle="Pantau kelengkapan, setujui laporan, dan siapkan cetak massal."
      eyebrow="Dashboard Kepala Madrasah"
    >
      <template #actions>
        <NuxtLink to="/kepala/rekap" class="btn btn-outline">
          <AppIcon name="school" class="h-4 w-4" /> Rekap Lengkap
        </NuxtLink>
        <NuxtLink to="/kepala/cetak-massal" class="btn btn-primary">
          <AppIcon name="file-archive" class="h-4 w-4" /> Cetak Massal
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Guru Aktif" :value="guruAktif.length" icon="users" :hint="`dari ${data.guru.length} guru terdaftar`" />
      <StatCard label="Rata-rata Kelengkapan" :value="`${overall}%`" icon="trending-up" tone="blue" :progress="overall" />
      <StatCard label="Menunggu Persetujuan" :value="menunggu.length" icon="clipboard-check" tone="amber" hint="perlu ditinjau" />
      <StatCard label="TTD Belum Lengkap" :value="ttdBelum" icon="signature" tone="rose" hint="guru tanpa TTD" />
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
      <div class="space-y-4">
        <SectionCard title="Kelengkapan per Buku Kerja" icon="bar-chart-3">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div v-for="item in [
              { label: 'BK1', value: avg('bk1'), tone: 'amber' },
              { label: 'BK2', value: avg('bk2'), tone: 'emerald' },
              { label: 'BK3', value: avg('bk3'), tone: 'amber' },
              { label: 'BK4', value: avg('bk4'), tone: 'rose' },
            ]" :key="item.label" class="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-500">{{ item.label }}</span>
                <span class="text-sm font-bold tabular-nums text-slate-800">{{ item.value }}%</span>
              </div>
              <ProgressBar class="mt-2" :value="item.value" :tone="item.tone as 'amber'" size="sm" :label="item.label" />
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Guru dengan Kelengkapan Terendah" subtitle="Prioritas pendampingan" icon="triangle-alert">
          <template #actions>
            <NuxtLink to="/kepala/rekap" class="inline-flex min-h-6 items-center text-[11px] font-semibold text-emerald-700 hover:underline">
              Lihat semua
            </NuxtLink>
          </template>
          <DataTable
            :columns="[
              { key: 'nama', label: 'Guru' },
              { key: 'mapel', label: 'Mapel' },
              { key: 'total', label: 'Kelengkapan', align: 'right' },
              { key: 'status', label: 'Status' },
              { key: 'actions', label: 'Aksi', align: 'right' },
            ]"
            :rows="sortedGuru.slice(0, 5)"
            caption="Daftar guru dengan kelengkapan terendah"
          >
            <template #cell-nama="{ row }">
              <p class="font-medium text-slate-700">{{ row.nama }}</p>
              <p class="text-[10px] text-slate-600">
                {{ row.nip ? `NIP ${row.nip}` : row.nuptk ? `NUPTK ${row.nuptk}` : 'NIP/NUPTK belum diisi' }}
              </p>
            </template>
            <template #cell-total="{ value }">
              <div class="flex items-center justify-end gap-2">
                <ProgressBar :value="Number(value)" :tone="Number(value) >= 75 ? 'emerald' : Number(value) >= 50 ? 'amber' : 'rose'" size="sm" class="max-w-[90px]" :label="`Kelengkapan ${value}%`" />
                <span class="w-8 text-right text-xs font-semibold">{{ value }}%</span>
              </div>
            </template>
            <template #cell-status="{ row }">
              <StatusBadge :status="row.status" />
            </template>
            <template #cell-actions="{ row }">
              <NuxtLink :to="`/kepala/rekap?guru=${row.id}`" class="btn btn-ghost btn-sm">Detail</NuxtLink>
            </template>
          </DataTable>
        </SectionCard>
      </div>

      <div class="space-y-4">
        <SectionCard title="Menunggu Persetujuan" icon="clipboard-check">
          <template #actions>
            <NuxtLink to="/kepala/persetujuan" class="inline-flex min-h-6 items-center text-[11px] font-semibold text-emerald-700 hover:underline">
              Semua
            </NuxtLink>
          </template>
          <div class="space-y-3">
            <div v-for="item in menunggu.slice(0, 4)" :key="item.id" class="rounded-xl border border-slate-100 p-3">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="break-words text-xs font-semibold leading-snug text-slate-700">{{ item.guru }}</p>
                  <p class="mt-0.5 break-words text-[10px] leading-snug text-slate-600">{{ item.modul }}</p>
                </div>
                <StatusBadge :status="item.status" />
              </div>
              <div class="mt-2 flex items-center justify-between">
                <span class="text-[10px] text-slate-600">{{ formatDateTime(item.diajukan) }}</span>
                <button type="button" class="btn btn-primary btn-sm" @click="approve(item.id)">
                  <AppIcon name="check" class="h-3 w-3" /> Setujui
                </button>
              </div>
            </div>
            <p v-if="!menunggu.length" class="py-4 text-center text-xs text-slate-600">
              Semua pengajuan sudah ditinjau.
            </p>
          </div>
        </SectionCard>

        <div class="card min-w-0 overflow-hidden bg-gradient-to-br from-emerald-700 to-emerald-900 p-5 text-white">
          <div class="flex items-start gap-3">
            <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <AppIcon name="file-archive" class="h-5 w-5 text-emerald-100" />
            </div>
            <div>
              <p class="text-sm font-semibold">Cetak rekap semua guru</p>
              <p class="mt-1 text-[11px] leading-relaxed text-emerald-100">
                Hasilkan satu PDF gabungan atau ZIP berisi PDF per guru, lengkap dengan TTD kepala madrasah.
              </p>
            </div>
          </div>
          <NuxtLink to="/kepala/cetak-massal" class="btn btn-sm mt-4 w-full bg-white text-emerald-800 hover:bg-emerald-50">
            Mulai cetak massal <AppIcon name="arrow-right" class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>

        <div class="card p-4">
          <div class="flex items-start gap-2.5">
            <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700">
              <AppIcon name="shield-check" class="h-4 w-4" />
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-800">Audit tanda tangan</p>
              <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                Setiap penggunaan TTD tercatat pada log audit berdasarkan pengguna, waktu, dan modul.
              </p>
              <NuxtLink to="/profil" class="mt-1.5 inline-flex text-[11px] font-semibold text-emerald-700 hover:underline">
                Lihat riwayat
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
