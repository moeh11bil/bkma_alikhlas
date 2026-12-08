<script setup lang="ts">
import { computed, ref } from 'vue'
import { nextId } from '~/composables/useData'

definePageMeta({ roles: ['kepala', 'admin'] })

const data = useData()
const { user } = useAuth()
const toast = useToast()
const { ask } = useConfirm()

type TabValue = 'Menunggu' | 'Disetujui' | 'Revisi' | 'Semua'

const active = ref<TabValue>('Menunggu')
const search = ref('')

const tabs = [
  { value: 'Menunggu', label: 'Menunggu', icon: 'clock' },
  { value: 'Disetujui', label: 'Disetujui', icon: 'badge-check' },
  { value: 'Revisi', label: 'Perlu Revisi', icon: 'rotate-ccw' },
  { value: 'Semua', label: 'Semua', icon: 'layers' },
]

const counts = computed(() => ({
  Menunggu: data.value.persetujuan.filter((item) => item.status === 'Menunggu').length,
  Disetujui: data.value.persetujuan.filter((item) => item.status === 'Disetujui').length,
  Revisi: data.value.persetujuan.filter((item) => item.status === 'Revisi').length,
  Semua: data.value.persetujuan.length,
}))

const stats = computed(() => [
  { label: 'Total Pengajuan', value: counts.value.Semua, icon: 'clipboard-check', tone: 'emerald' as const, hint: 'semester ini' },
  { label: 'Menunggu', value: counts.value.Menunggu, icon: 'clock', tone: 'amber' as const, hint: 'perlu ditinjau' },
  { label: 'Disetujui', value: counts.value.Disetujui, icon: 'badge-check', tone: 'blue' as const, hint: 'dokumen valid' },
  { label: 'Perlu Revisi', value: counts.value.Revisi, icon: 'rotate-ccw', tone: 'rose' as const, hint: 'dikembalikan' },
])

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return data.value.persetujuan.filter((item) => {
    if (active.value !== 'Semua' && item.status !== active.value) return false
    if (term) {
      const haystack = `${item.guru} ${item.mapel} ${item.modul} ${item.catatan}`.toLowerCase()
      if (!haystack.includes(term)) return false
    }
    return true
  })
})

function now() {
  return new Date().toISOString().slice(0, 16).replace('T', ' ')
}

async function logAudit(action: string) {
  try {
    await $fetch('/api/audit-ttd', { method:'POST', body:{ modul:'PERSETUJUAN', aksi: action } })
  } catch {}
  data.value.ttdAudit.unshift({
    id: nextId(data.value.ttdAudit),
    userId: user.value?.id ?? 3,
    nama: user.value?.nama ?? data.value.pengaturan.kepala,
    waktu: now(),
    modul: 'PERSETUJUAN',
    aksi: action,
  })
}

async function approve(row: (typeof data.value.persetujuan)[number]) {
  const confirmed = await ask({
    title: 'Setujui dokumen?',
    message: `${row.guru} - ${row.modul} akan ditandai disetujui dan siap dicetak.`,
    confirmLabel: 'Setujui',
    tone: 'primary',
  })
  if (!confirmed) return
  const target = data.value.persetujuan.find((item) => item.id === row.id)
  if (!target) return
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'persetujuan', action:'update', id: row.id, payload:{ status:'Disetujui', catatan: target.catatan || 'Dokumen lengkap dan disetujui.' } } })
    target.status = 'Disetujui'
    target.catatan = target.catatan || 'Dokumen lengkap dan disetujui.'
    await logAudit('Persetujuan')
    toast.success('Dokumen disetujui', `${row.guru} · ${row.mapel}`)
  } catch (e:any) {
    toast.error('Gagal menyetujui', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const revisionOpen = ref(false)
const revising = ref<(typeof data.value.persetujuan)[number] | null>(null)
const revisionNote = ref('')
const detailOpen = ref(false)
const detailRow = ref<(typeof data.value.persetujuan)[number] | null>(null)

function openRevision(row: (typeof data.value.persetujuan)[number]) {
  revising.value = row
  revisionNote.value = row.catatan || ''
  revisionOpen.value = true
}

async function submitRevision() {
  if (!revising.value) return
  const target = data.value.persetujuan.find((item) => item.id === revising.value?.id)
  if (!target) return
  const catatan = revisionNote.value.trim() || 'Mohon lengkapi dokumen dan ajukan kembali.'
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'persetujuan', action:'update', id: revising.value.id, payload:{ status:'Revisi', catatan } } })
    target.status = 'Revisi'
    target.catatan = catatan
    await logAudit('Revisi')
    toast.info('Dokumen dikembalikan', `${revising.value.guru} akan menerima catatan revisi.`)
    revisionOpen.value = false
  } catch (e:any) {
    toast.error('Gagal menyimpan revisi', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

function openDetail(row: (typeof data.value.persetujuan)[number]) {
  detailRow.value = row
  detailOpen.value = true
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Persetujuan Buku Kerja"
      subtitle="Tinjau pengajuan dokumen guru, berikan persetujuan, atau kembalikan dengan catatan revisi."
      eyebrow="Kepala Madrasah · Verifikasi"
    >
      <template #actions>
        <NuxtLink to="/cetak/persetujuan" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak Rekap
        </NuxtLink>
        <NuxtLink to="/kepala/rekap" class="btn btn-primary">
          <AppIcon name="school" class="h-4 w-4" /> Rekap Guru
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard v-for="(stat, index) in stats" :key="stat.label" :label="stat.label" :value="stat.value" :icon="stat.icon" :tone="stat.tone" :hint="stat.hint" :class="`fade-in delay-${Math.min(index + 1, 4)}`" />
    </div>

    <div class="card p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <AppTabs v-model="active" :tabs="tabs" label="Filter status persetujuan" />
        <div class="flex items-center gap-2">
          <div class="relative min-w-0 flex-1 lg:w-64">
            <span class="pointer-events-none absolute inset-y-0 left-0 grid w-9 place-items-center text-slate-400">
              <AppIcon name="search" class="h-4 w-4" />
            </span>
            <label class="visually-hidden" for="persetujuan-search">Cari pengajuan</label>
            <input id="persetujuan-search" v-model="search" type="search" class="form-input pl-9" placeholder="Cari guru atau modul…" />
          </div>
          <span class="hidden shrink-0 text-[11px] text-slate-400 sm:block">{{ filtered.length }} data</span>
        </div>
      </div>
    </div>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <p class="text-sm font-semibold text-slate-900">{{ active === 'Semua' ? 'Semua Pengajuan' : `Pengajuan ${active}` }}</p>
          <p class="text-[11px] text-slate-500">Semester {{ data.pengaturan.semester }} · {{ data.pengaturan.tahunAjaran }}</p>
        </div>
        <span class="badge badge-slate">{{ filtered.length }} dokumen</span>
      </div>

      <DataTable
        :columns="[
          { key: 'guru', label: 'Guru' },
          { key: 'modul', label: 'Modul' },
          { key: 'diajukan', label: 'Diajukan' },
          { key: 'status', label: 'Status', align: 'center' },
          { key: 'catatan', label: 'Catatan' },
          { key: 'actions', label: 'Aksi', align: 'right' },
        ]"
        :rows="filtered"
        caption="Daftar pengajuan persetujuan"
        empty-title="Tidak ada pengajuan"
        empty-description="Belum ada dokumen pada status ini."
      >
        <template #cell-guru="{ row }">
          <div class="min-w-0">
            <p class="truncate font-medium text-slate-700">{{ row.guru }}</p>
            <p class="text-[10px] text-slate-400">{{ row.mapel }} · {{ row.periode }}</p>
          </div>
        </template>
        <template #cell-modul="{ row }">
          <p class="max-w-xs text-[11px] leading-relaxed text-slate-600">{{ row.modul }}</p>
        </template>
        <template #cell-diajukan="{ value }">
          <span class="text-[11px] text-slate-500">{{ value }}</span>
        </template>
        <template #cell-status="{ value }">
          <StatusBadge :status="String(value)" />
        </template>
        <template #cell-catatan="{ value }">
          <p class="max-w-[12rem] text-[11px] leading-relaxed text-slate-500">{{ value || '-' }}</p>
        </template>
        <template #cell-actions="{ row }">
          <div class="flex items-center justify-end gap-1">
            <template v-if="row.status === 'Menunggu'">
              <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700" title="Setujui" aria-label="Setujui dokumen" @click="approve(row)">
                <AppIcon name="check" class="h-3.5 w-3.5" />
              </button>
              <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600" title="Minta revisi" aria-label="Minta revisi" @click="openRevision(row)">
                <AppIcon name="rotate-ccw" class="h-3.5 w-3.5" />
              </button>
            </template>
            <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600" title="Lihat detail" aria-label="Lihat detail" @click="openDetail(row)">
              <AppIcon name="eye" class="h-3.5 w-3.5" />
            </button>
          </div>
        </template>
      </DataTable>
    </section>

    <AppDialog v-model="revisionOpen" title="Kembalikan untuk Revisi" :description="revising ? `${revising.guru} · ${revising.modul}` : ''" size="md">
      <form id="revision-form" class="space-y-3" @submit.prevent="submitRevision">
        <div>
          <label for="revision-note" class="form-label">Catatan Revisi <span class="text-rose-500">*</span></label>
          <textarea id="revision-note" v-model="revisionNote" class="form-textarea" rows="4" required placeholder="Tuliskan bagian yang perlu dilengkapi…" />
        </div>
        <p class="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-700">
          <AppIcon name="info" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Catatan akan tampil pada halaman guru dan diteruskan sebagai notifikasi.
        </p>
      </form>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="revisionOpen = false">Batal</button>
        <button type="submit" form="revision-form" class="btn btn-danger">
          <AppIcon name="rotate-ccw" class="h-4 w-4" /> Kirim Revisi
        </button>
      </template>
    </AppDialog>

    <AppDialog v-model="detailOpen" title="Detail Pengajuan" :description="detailRow ? detailRow.modul : ''" size="md">
      <div v-if="detailRow" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-[10px] text-slate-400">Guru</p>
            <p class="text-xs font-semibold text-slate-700">{{ detailRow.guru }}</p>
            <p class="text-[10px] text-slate-400">{{ detailRow.mapel }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-[10px] text-slate-400">Status</p>
            <StatusBadge :status="detailRow.status" />
            <p class="mt-1 text-[10px] text-slate-400">Diajukan {{ detailRow.diajukan }}</p>
          </div>
        </div>
        <div class="rounded-xl border border-slate-100 p-3">
          <p class="text-[10px] text-slate-400">Modul</p>
          <p class="text-xs font-medium leading-relaxed text-slate-700">{{ detailRow.modul }}</p>
          <p class="mt-1 text-[10px] text-slate-400">{{ detailRow.periode }}</p>
        </div>
        <div class="rounded-xl border border-slate-100 p-3">
          <p class="text-[10px] text-slate-400">Catatan</p>
          <p class="text-xs leading-relaxed text-slate-600">{{ detailRow.catatan || 'Belum ada catatan.' }}</p>
        </div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="detailOpen = false">Tutup</button>
        <template v-if="detailRow?.status === 'Menunggu'">
          <button type="button" class="btn btn-outline" @click="detailOpen = false; openRevision(detailRow!)">
            <AppIcon name="rotate-ccw" class="h-4 w-4" /> Revisi
          </button>
          <button type="button" class="btn btn-primary" @click="detailOpen = false; approve(detailRow!)">
            <AppIcon name="check" class="h-4 w-4" /> Setujui
          </button>
        </template>
      </template>
    </AppDialog>
  </div>
</template>
