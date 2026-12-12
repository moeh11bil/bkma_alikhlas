<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { percent } from '~/utils/format'
import { nextId } from '~/composables/useData'

definePageMeta({ roles: ['kepala'] })

const data = useData()
const toast = useToast()
const { user } = useAuth()
const route = useRoute()

const search = ref('')
const statusFilter = ref('')
const selected = ref<Record<string, any> | null>(null)
const detailOpen = ref(false)

const rows = computed(() =>
  data.value.guru.map((item) => {
    const total = Math.round(
      (item.completeness.bk1 +
        item.completeness.bk2 +
        item.completeness.bk3 +
        item.completeness.bk4) /
        4
    )
    return {
      ...item,
      total,
      status: total >= 80 ? 'Lengkap' : total >= 60 ? 'Cukup' : 'Perlu pendampingan',
    }
  })
)

function openFromQuery() {
  const id = Number(route.query.guru)
  if (!id) return
  const found = rows.value.find((row) => row.id === id)
  if (!found) return
  selected.value = found
  detailOpen.value = true
}

onMounted(openFromQuery)
watch(() => route.query.guru, openFromQuery)

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    if (term) {
      const haystack = `${row.nama} ${row.mapel} ${row.nip} ${row.nuptk} ${row.kelas.join(' ')}`.toLowerCase()
      if (!haystack.includes(term)) return false
    }
    if (statusFilter.value && row.status !== statusFilter.value) return false
    return true
  })
})

const average = computed(() =>
  rows.value.length ? Math.round(rows.value.reduce((sum, row) => sum + row.total, 0) / rows.value.length) : 0
)
const pending = computed(() => data.value.persetujuan.filter((item) => item.status === 'Menunggu').length)
const complete = computed(() => rows.value.filter((row) => row.total >= 80).length)
const needHelp = computed(() => rows.value.filter((row) => row.total < 60).length)

const bkAverages = computed(() => {
  const keys = ['bk1', 'bk2', 'bk3', 'bk4'] as const
  return keys.map((key) => ({
    key,
    label: `Buku Kerja ${key.slice(2)}`,
    value: rows.value.length
      ? Math.round(rows.value.reduce((sum, row) => sum + row.completeness[key], 0) / rows.value.length)
      : 0,
  }))
})

function openDetail(row: Record<string, any>) {
  selected.value = row
  detailOpen.value = true
}

async function remind(row: Record<string, any>) {
  try {
    await $fetch('/api/audit-ttd', { method:'POST', body:{ modul: 'REKAP_GURU', aksi: `Pengingat kelengkapan dikirim ke ${row.nama}` } })
    data.value.ttdAudit.unshift({
      id: nextId(data.value.ttdAudit),
      userId: user.value?.id ?? null,
      nama: user.value?.nama ?? 'Sistem',
      waktu: new Date().toISOString().slice(0,16).replace('T',' '),
      modul: 'REKAP_GURU',
      aksi: `Pengingat kelengkapan dikirim ke ${row.nama}`,
    } as any)
    toast.success('Pengingat dicatat', `Pengingat kelengkapan untuk ${row.nama} tersimpan.`)
  } catch (e:any) {
    toast.error('Gagal mengirim pengingat', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Rekap Semua Guru"
      subtitle="Pantau kelengkapan Buku Kerja 1–4 seluruh guru dan tentukan prioritas pendampingan."
      eyebrow="Kepala Madrasah · Monitoring"
    >
      <template #actions>
        <NuxtLink to="/cetak/rekap-guru" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Rekap
        </NuxtLink>
        <NuxtLink to="/kepala/persetujuan" class="btn btn-primary">
          <AppIcon name="clipboard-check" class="h-4 w-4" /> Persetujuan
          <span v-if="pending" class="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">{{ pending }}</span>
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Total Guru" :value="rows.length" icon="users" hint="guru mata pelajaran" />
      <StatCard label="Rata-rata Madrasah" :value="`${average}%`" icon="trending-up" tone="blue" :progress="average" hint="kelengkapan buku kerja" />
      <StatCard label="Sudah Lengkap" :value="complete" icon="check-circle-2" tone="violet" hint="≥ 80% lengkap" />
      <StatCard label="Perlu Pendampingan" :value="needHelp" icon="triangle-alert" tone="rose" hint="< 60% lengkap" />
    </div>

    <div class="grid gap-3 lg:grid-cols-[1fr_1.65fr]">
      <div class="card p-4">
        <p class="text-xs font-semibold text-slate-800">Rata-rata per Buku Kerja</p>
        <div class="mt-3 space-y-2.5">
          <div v-for="item in bkAverages" :key="item.key">
            <div class="mb-1 flex items-center justify-between text-[11px]">
              <span class="text-slate-500">{{ item.label }}</span>
              <span class="font-semibold text-slate-700">{{ item.value }}%</span>
            </div>
            <ProgressBar :value="item.value" :tone="item.value >= 80 ? 'emerald' : item.value >= 60 ? 'amber' : 'rose'" size="sm" :label="item.label" />
          </div>
        </div>
      </div>

      <div class="card flex flex-col justify-center gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <AppIcon name="clipboard-check" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">{{ pending }} pengajuan menunggu persetujuan</p>
            <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              Dokumen guru telah diajukan dan menunggu verifikasi kepala madrasah.
            </p>
          </div>
        </div>
        <NuxtLink to="/kepala/persetujuan" class="btn btn-outline btn-sm shrink-0">
          Tinjau pengajuan <AppIcon name="arrow-right" class="h-3.5 w-3.5" />
        </NuxtLink>
      </div>
    </div>

    <section class="card overflow-hidden">
      <div class="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
        <div class="relative min-w-0 flex-1">
          <span class="pointer-events-none absolute inset-y-0 left-0 grid w-9 place-items-center text-slate-600">
            <AppIcon name="search" class="h-4 w-4" />
          </span>
          <label class="visually-hidden" for="rekap-search">Cari guru</label>
          <input id="rekap-search" v-model="search" type="search" class="form-input pl-9" placeholder="Cari nama guru, mapel, NIP/NUPTK…" />
        </div>
        <select v-model="statusFilter" class="form-select py-1.5 text-xs lg:w-52" aria-label="Filter status">
          <option value="">Semua Status</option>
          <option value="Lengkap">Lengkap</option>
          <option value="Cukup">Cukup</option>
          <option value="Perlu pendampingan">Perlu pendampingan</option>
        </select>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <caption class="visually-hidden">Rekap kelengkapan buku kerja guru</caption>
          <thead>
            <tr>
              <th scope="col">Nama Guru</th>
              <th scope="col">Mapel</th>
              <th scope="col" class="text-center">BK1</th>
              <th scope="col" class="text-center">BK2</th>
              <th scope="col" class="text-center">BK3</th>
              <th scope="col" class="text-center">BK4</th>
              <th scope="col" class="text-center">Total</th>
              <th scope="col" class="text-center">Status</th>
              <th scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filtered" :key="row.id">
              <td data-label="">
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
              </td>
              <td data-label="Mapel"><span class="badge badge-slate">{{ row.mapel }}</span></td>
              <td data-label="BK1" class="text-center">
                <span class="text-xs font-semibold" :class="row.completeness.bk1 >= 80 ? 'text-emerald-700' : row.completeness.bk1 >= 60 ? 'text-amber-700' : 'text-rose-700'">{{ row.completeness.bk1 }}%</span>
              </td>
              <td data-label="BK2" class="text-center">
                <span class="text-xs font-semibold" :class="row.completeness.bk2 >= 80 ? 'text-emerald-700' : row.completeness.bk2 >= 60 ? 'text-amber-700' : 'text-rose-700'">{{ row.completeness.bk2 }}%</span>
              </td>
              <td data-label="BK3" class="text-center">
                <span class="text-xs font-semibold" :class="row.completeness.bk3 >= 80 ? 'text-emerald-700' : row.completeness.bk3 >= 60 ? 'text-amber-700' : 'text-rose-700'">{{ row.completeness.bk3 }}%</span>
              </td>
              <td data-label="BK4" class="text-center">
                <span class="text-xs font-semibold" :class="row.completeness.bk4 >= 80 ? 'text-emerald-700' : row.completeness.bk4 >= 60 ? 'text-amber-700' : 'text-rose-700'">{{ row.completeness.bk4 }}%</span>
              </td>
              <td data-label="Total" class="text-center">
                <span class="text-sm font-bold text-slate-800">{{ row.total }}%</span>
              </td>
              <td data-label="Status" class="text-center">
                <StatusBadge :status="row.status" />
              </td>
              <td data-label="Aksi" class="cell-actions text-right">
                <div class="flex items-center justify-end gap-1">
                  <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700" title="Lihat detail" aria-label="Lihat detail" @click="openDetail(row)">
                    <AppIcon name="eye" class="h-3.5 w-3.5" />
                  </button>
                  <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-amber-50 hover:text-amber-700" title="Kirim pengingat" aria-label="Kirim pengingat" @click="remind(row)">
                    <AppIcon name="bell" class="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="!filtered.length" class="p-6">
        <EmptyState title="Tidak ada guru" description="Ubah kata kunci atau filter status yang dipilih." icon="search" />
      </div>
    </section>

    <AppDialog v-model="detailOpen" title="Detail Kelengkapan Guru" :description="selected ? `${selected.nama} · ${selected.mapel}` : ''" size="lg">
      <div v-if="selected" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-[10px] text-slate-600">{{ selected.nip ? 'NIP' : selected.nuptk ? 'NUPTK' : 'NIP / NUPTK' }}</p>
            <p class="text-xs font-semibold text-slate-700">{{ selected.nip || selected.nuptk || '-' }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-[10px] text-slate-600">Email</p>
            <p class="truncate text-xs font-semibold text-slate-700">{{ selected.email }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-[10px] text-slate-600">Status</p>
            <StatusBadge :status="selected.status" />
          </div>
        </div>

        <div class="rounded-xl border border-slate-100 p-4">
          <div class="mb-3 flex items-center justify-between">
            <p class="text-xs font-semibold text-slate-700">Kelengkapan Buku Kerja</p>
            <span class="badge badge-green">{{ selected.total }}%</span>
          </div>
          <div class="space-y-3">
            <div v-for="key in (['bk1', 'bk2', 'bk3', 'bk4'] as const)" :key="key">
              <div class="mb-1 flex items-center justify-between text-[11px]">
                <span class="text-slate-500">Buku Kerja {{ key.slice(2) }}</span>
                <span class="font-semibold text-slate-700">{{ selected.completeness[key] }}%</span>
              </div>
              <ProgressBar :value="selected.completeness[key]" :tone="selected.completeness[key] >= 80 ? 'emerald' : selected.completeness[key] >= 60 ? 'amber' : 'rose'" size="sm" label="Kelengkapan" />
            </div>
          </div>
        </div>

        <div>
          <p class="mb-1.5 text-xs font-semibold text-slate-700">Kelas yang Diajar</p>
          <div class="flex flex-wrap gap-1.5">
            <span v-for="kelas in selected.kelas" :key="kelas" class="badge badge-slate">{{ kelas }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="detailOpen = false">Tutup</button>
        <NuxtLink to="/kepala/persetujuan" class="btn btn-primary">
          <AppIcon name="clipboard-check" class="h-4 w-4" /> Buka Persetujuan
        </NuxtLink>
      </template>
    </AppDialog>
  </div>
</template>
