<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { printDefinitions, printGroups } from '~/utils/printDocs'
import { formatDate } from '~/utils/format'

definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala', 'admin'] })

const data = useData()
const { user, role } = useAuth()

const isKepala = computed(() => role.value === 'kepala')
const isAdmin = computed(() => role.value === 'admin')
const canSelectGuru = computed(() => isKepala.value || isAdmin.value)

const filters = reactive({
  guruId: user.value?.guruId ?? data.value.guru[0]?.id ?? 1,
  kelas: '',
  semester: data.value.pengaturan.semester,
})

const guru = computed(() => data.value.guru.find((item) => item.id === Number(filters.guruId)))
const kelasOptions = computed(() => guru.value?.kelas ?? data.value.kelas.map((item) => item.nama))
if (!filters.kelas) filters.kelas = kelasOptions.value[0] ?? ''

function syncKelas() {
  filters.kelas = kelasOptions.value[0] ?? ''
}

const search = ref('')
const group = ref('Semua')

const available = computed(() =>
  printDefinitions.filter((item) => {
    if (item.group === 'Kepala Madrasah') return isKepala.value
    if (item.group === 'Wali Kelas') {
      return role.value === 'wali_kelas' || isKepala.value || isAdmin.value
    }
    return true
  })
)

const groupOptions = computed(() => [
  'Semua',
  ...printGroups.filter((item) => item !== 'Kepala Madrasah' || isKepala.value),
])

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return available.value.filter((item) => {
    if (group.value !== 'Semua' && item.group !== group.value) return false
    if (term) {
      const haystack = `${item.label} ${item.description} ${item.group} ${item.pihak.join(' ')}`.toLowerCase()
      if (!haystack.includes(term)) return false
    }
    return true
  })
})

const grouped = computed(() => {
  const map = new Map<string, typeof printDefinitions>()
  for (const item of filtered.value) {
    const list = map.get(item.group) ?? []
    list.push(item)
    map.set(item.group, list)
  }
  return [...map.entries()].map(([label, items]) => ({ label, items }))
})

function linkFor(slug: string) {
  return `/cetak/${slug}?guruId=${filters.guruId}&kelas=${encodeURIComponent(filters.kelas)}&semester=${encodeURIComponent(filters.semester)}`
}

const stats = computed(() => [
  { label: 'Modul Tersedia', value: available.value.length, icon: 'printer', tone: 'emerald' as const, hint: 'siap dicetak' },
  { label: 'Kelompok Dokumen', value: groupOptions.value.length - 1, icon: 'layers', tone: 'blue' as const, hint: 'buku kerja & peran' },
  { label: 'TTD Anda', value: user.value?.ttd ? 'Aktif' : 'Belum ada', icon: 'signature', tone: user.value?.ttd ? ('violet' as const) : ('amber' as const), hint: user.value?.ttdUpdatedAt ?? 'atur di profil' },
  { label: 'Cetak Terakhir', value: data.value.pdfLogs[0]?.waktu.slice(0, 10) ?? '-', icon: 'history', tone: 'amber' as const, hint: data.value.pdfLogs[0]?.modul },
])

const logs = computed(() => data.value.pdfLogs.slice(0, 5))
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Pusat Cetak PDF"
      subtitle="Semua dokumen buku kerja dalam satu tempat. Pilih guru, kelas, dan semester, lalu buka pratinjau cetak bertanda tangan."
      eyebrow="Dokumen & Arsip"
    >
      <template #actions>
        <NuxtLink v-if="isKepala" to="/kepala/cetak-massal" class="btn btn-outline">
          <AppIcon name="file-archive" class="h-4 w-4" /> Cetak Massal
        </NuxtLink>
        <NuxtLink v-if="isAdmin" to="/admin/template-cetak" class="btn btn-outline">
          <AppIcon name="settings" class="h-4 w-4" /> Template
        </NuxtLink>
        <NuxtLink to="/profil" class="btn btn-primary">
          <AppIcon name="signature" class="h-4 w-4" /> Atur TTD
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard
        v-for="(stat, index) in stats"
        :key="stat.label"
        :label="stat.label"
        :value="stat.value"
        :icon="stat.icon"
        :tone="stat.tone"
        :hint="stat.hint"
        :class="['fade-in', `delay-${Math.min(index + 1, 4)}`]"
      />
    </div>

    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <div>
          <label for="cetak-guru" class="form-label">Guru</label>
          <select id="cetak-guru" v-model.number="filters.guruId" class="form-select" :disabled="!canSelectGuru" @change="syncKelas">
            <option v-for="item in data.guru" :key="item.id" :value="item.id">
              {{ item.nama }} - {{ item.mapel }}
            </option>
          </select>
        </div>
        <div>
          <label for="cetak-kelas" class="form-label">Kelas</label>
          <select id="cetak-kelas" v-model="filters.kelas" class="form-select">
            <option v-for="nama in kelasOptions" :key="nama" :value="nama">{{ nama }}</option>
          </select>
        </div>
        <div>
          <label for="cetak-semester" class="form-label">Semester</label>
          <select id="cetak-semester" v-model="filters.semester" class="form-select">
            <option value="Ganjil">Ganjil</option>
            <option value="Genap">Genap</option>
          </select>
        </div>
      </div>
      <div class="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="relative min-w-0 flex-1">
          <span class="pointer-events-none absolute inset-y-0 left-0 grid w-9 place-items-center text-slate-400">
            <AppIcon name="search" class="h-4 w-4" />
          </span>
          <label class="visually-hidden" for="cetak-search">Cari dokumen</label>
          <input id="cetak-search" v-model="search" type="search" class="form-input pl-9" placeholder="Cari nama dokumen atau modul…" />
        </div>
        <div class="scroll-thin flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            v-for="option in groupOptions"
            :key="option"
            type="button"
            class="tab-pill"
            :aria-selected="group === option"
            @click="group = option"
          >
            {{ option }}
          </button>
        </div>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.9fr_1fr]">
      <div class="space-y-4">
        <section v-for="section in grouped" :key="section.label" class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-semibold text-slate-800">{{ section.label }}</h2>
            <span class="text-[11px] text-slate-400">{{ section.items.length }} dokumen</span>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <NuxtLink
              v-for="definition in section.items"
              :key="definition.slug"
              :to="linkFor(definition.slug)"
              class="card group flex flex-col gap-2.5 p-4 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                  <AppIcon :name="definition.icon" class="h-5 w-5" />
                </div>
                <span class="badge badge-slate text-[9px]">{{ definition.orientation === 'landscape' ? 'Landscape' : 'Portrait' }}</span>
              </div>
              <div class="min-w-0">
                <p class="text-xs font-semibold text-slate-800">{{ definition.label }}</p>
                <p class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{{ definition.description }}</p>
              </div>
              <div class="mt-auto flex flex-wrap items-center gap-1">
                <span v-for="pihak in definition.pihak" :key="pihak" class="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-500">
                  {{ pihak.replace('_', ' ') }}
                </span>
                <span class="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                  Pratinjau <AppIcon name="arrow-right" class="h-3 w-3" />
                </span>
              </div>
            </NuxtLink>
          </div>
        </section>

        <EmptyState v-if="!filtered.length" title="Dokumen tidak ditemukan" description="Ubah kata kunci atau pilih kelompok dokumen lain." icon="search" />
      </div>

      <div class="space-y-4">
        <SectionCard title="Kop Dokumen" subtitle="Identitas pada semua PDF" icon="school">
          <div class="rounded-xl border border-slate-200 p-3">
            <div class="flex items-center gap-2 border-b-2 border-slate-800 pb-2">
              <img :src="data.pengaturan.logo" alt="Logo" class="h-10 w-10 object-contain" />
              <div class="min-w-0 flex-1 text-center">
                <p class="break-words text-[10px] font-bold uppercase leading-tight text-slate-800">{{ data.pengaturan.namaMadrasah }}</p>
                <p class="break-words text-[8px] leading-snug text-slate-500">{{ data.pengaturan.alamat }}</p>
                <p class="break-words text-[8px] leading-snug text-slate-500">{{ data.pengaturan.kontak }}</p>
              </div>
            </div>
            <div class="mt-2 space-y-1">
              <div class="h-1 w-full rounded bg-slate-100" />
              <div class="h-1 w-10/12 rounded bg-slate-100" />
            </div>
          </div>
          <dl class="mt-3 space-y-2 text-[11px]">
            <div class="flex justify-between gap-2"><dt class="text-slate-400">Kepala</dt><dd class="text-right font-medium text-slate-700">{{ data.pengaturan.kepala }}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-slate-400">Tahun Ajaran</dt><dd class="text-right font-medium text-slate-700">{{ data.pengaturan.tahunAjaran }}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-slate-400">Tempat Cetak</dt><dd class="text-right font-medium text-slate-700">{{ data.pengaturan.tempatCetak }}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-slate-400">Tanggal</dt><dd class="text-right font-medium text-slate-700">{{ formatDate(new Date()) }}</dd></div>
          </dl>
        </SectionCard>

        <SectionCard title="Riwayat Cetak" icon="history">
          <ul class="space-y-2.5">
            <li v-for="log in logs" :key="log.id" class="flex items-start gap-2.5">
              <span class="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                <AppIcon name="file-text" class="h-3.5 w-3.5" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="break-words text-[11px] font-medium leading-snug text-slate-700">{{ log.modul }}</p>
                <p class="break-words text-[10px] leading-snug text-slate-400">{{ log.guru }}</p>
                <p class="text-[10px] text-slate-400">{{ log.waktu }} / {{ log.ukuran }}</p>
              </div>
              <StatusBadge :status="log.status" />
            </li>
            <li v-if="!logs.length" class="py-4 text-center text-[11px] text-slate-400">Belum ada riwayat cetak.</li>
          </ul>
        </SectionCard>

        <div class="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-4">
          <p class="flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <AppIcon name="sparkles" class="h-4 w-4" /> Cetak sekali, tanda tangan otomatis
          </p>
          <p class="mt-1 text-[11px] leading-relaxed text-emerald-700/80">
            TTD guru, wali kelas, dan kepala madrasah disisipkan sesuai modul. Pastikan TTD sudah
            diatur pada halaman profil sebelum mencetak.
          </p>
          <NuxtLink to="/profil" class="btn btn-outline btn-sm mt-2.5 w-full">
            <AppIcon name="pen-tool" class="h-3.5 w-3.5" /> Kelola Tanda Tangan
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
