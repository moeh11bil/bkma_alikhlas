<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { printDefinitions } from '~/utils/printDocs'
import { formatDate } from '~/utils/format'

definePageMeta({ roles: ['kepala', 'admin'] })

const data = useData()
const { user } = useAuth()
const toast = useToast()

const filters = reactive({
  guruId: user.value?.guruId ?? data.value.guru[0]?.id ?? 1,
  kelas: '',
  semester: data.value.pengaturan.semester,
})

const guru = computed(() => data.value.guru.find((item) => item.id === Number(filters.guruId)))
const kelasOptions = computed(() => {
  const list = guru.value?.kelas ?? data.value.kelas.map((item) => item.nama)
  return list
})

if (!filters.kelas) filters.kelas = kelasOptions.value[0] ?? data.value.kelas[0]?.nama ?? ''

function syncKelas() {
  filters.kelas = kelasOptions.value[0] ?? ''
}

const semesterOptions = ['Ganjil', 'Genap']

const kepalaOnly = new Set(['rekap-guru', 'persetujuan'])
const available = computed(() => printDefinitions.filter((item) => !kepalaOnly.has(item.slug)))

const selected = ref<string[]>(
  ['analisis', 'silabus', 'rpp', 'kkm', 'jurnal', 'nilai', 'absensi', 'evaluasi-diri'].filter((slug) =>
    available.value.some((item) => item.slug === slug)
  )
)

const groups = computed(() => {
  const map = new Map<string, typeof printDefinitions>()
  for (const definition of available.value) {
    const list = map.get(definition.group) ?? []
    list.push(definition)
    map.set(definition.group, list)
  }
  return [...map.entries()].map(([label, items]) => ({ label, items }))
})

const selectedDefinitions = computed(() =>
  available.value.filter((item) => selected.value.includes(item.slug))
)

function toggleGroup(items: typeof printDefinitions, check: boolean) {
  const slugs = items.map((item) => item.slug)
  if (check) {
    selected.value = [...new Set([...selected.value, ...slugs])]
  } else {
    selected.value = selected.value.filter((slug) => !slugs.includes(slug))
  }
}

function groupChecked(items: typeof printDefinitions) {
  return items.every((item) => selected.value.includes(item.slug))
}

function groupIndeterminate(items: typeof printDefinitions) {
  const count = items.filter((item) => selected.value.includes(item.slug)).length
  return count > 0 && count < items.length
}

function linkFor(slug: string) {
  return `/cetak/${slug}?guruId=${filters.guruId}&kelas=${encodeURIComponent(filters.kelas)}&semester=${encodeURIComponent(filters.semester)}`
}

async function openAll() {
  if (!selectedDefinitions.value.length) {
    toast.info('Belum ada dokumen dipilih', 'Centang minimal satu modul untuk dicetak.')
    return
  }
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const guruNama = guru.value?.nama ?? user.value?.nama ?? '-'
  try {
    await Promise.all(selectedDefinitions.value.flatMap((item) => {
      const modul = printDefinitions.find((d) => d.slug === item.slug)?.configKey || item.slug.toUpperCase()
      return [
        $fetch('/api/audit-ttd', { method:'POST', body:{ modul, aksi:'Cetak massal (pratinjau)' } }).catch(() => null),
        $fetch('/api/pdf-log', { method:'POST', body:{ modul: item.label, guru: guruNama, ukuran: '-', status:'Pratinjau' } }).catch(() => null),
      ]
    }))
    for (const item of selectedDefinitions.value) {
      const modul = printDefinitions.find((d) => d.slug === item.slug)?.configKey || item.slug.toUpperCase()
      data.value.ttdAudit.unshift({ id: Math.max(0, ...data.value.ttdAudit.map((i:any)=>Number(i.id)||0))+1, userId: user.value?.id ?? 0, nama: user.value?.nama ?? 'Sistem', waktu: now, modul, aksi:'Cetak massal (pratinjau)' } as any)
      data.value.pdfLogs.unshift({ id: Math.max(0, ...data.value.pdfLogs.map((i:any)=>Number(i.id)||0))+1, modul: item.label, guru: guruNama, waktu: now, ukuran:'-', status:'Pratinjau' } as any)
    }
  } catch {}
  selectedDefinitions.value.forEach((item, index) => {
    if (index === 0) return
    window.setTimeout(() => window.open(linkFor(item.slug), '_blank'), index * 120)
  })
  toast.success(
    `${selectedDefinitions.value.length} pratinjau dibuka`,
    'Log cetak massal dicatat. Gunakan tombol Cetak pada setiap tab.'
  )
  window.open(linkFor(selectedDefinitions.value[0].slug), '_blank')
}

const logs = computed(() => data.value.pdfLogs.slice(0, 4))

const stats = computed(() => [
  {
    label: 'Guru Dipilih',
    value: guru.value?.nama.split(',')[0] ?? '-',
    icon: 'user',
    tone: 'emerald' as const,
    hint: guru.value?.mapel,
  },
  {
    label: 'Dokumen Terpilih',
    value: selectedDefinitions.value.length,
    icon: 'file-check-2',
    tone: 'blue' as const,
    hint: `dari ${available.value.length} modul`,
  },
  {
    label: 'Kelas & Semester',
    value: filters.kelas,
    icon: 'layers',
    tone: 'violet' as const,
    hint: `Semester ${filters.semester} · ${data.value.pengaturan.tahunAjaran}`,
  },
  {
    label: 'Cetak Tercatat',
    value: data.value.pdfLogs.length,
    icon: 'history',
    tone: 'amber' as const,
    hint: logs.value[0]?.waktu ?? 'belum ada',
  },
])
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Cetak Massal Buku Kerja"
      subtitle="Pilih guru, kelas, dan modul, lalu buka seluruh pratinjau cetak dalam satu klik. Setiap dokumen membawa kop madrasah dan tanda tangan otomatis."
      eyebrow="Kepala Madrasah · Produksi Dokumen"
    >
      <template #actions>
        <NuxtLink to="/cetak" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Pusat Cetak
        </NuxtLink>
        <button type="button" class="btn btn-primary" @click="openAll">
          <AppIcon name="file-archive" class="h-4 w-4" /> Buka {{ selectedDefinitions.length }} Pratinjau
        </button>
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
          <label for="mass-guru" class="form-label">Guru</label>
          <select id="mass-guru" v-model.number="filters.guruId" class="form-select" @change="syncKelas">
            <option v-for="item in data.guru" :key="item.id" :value="item.id">
              {{ item.nama }} - {{ item.mapel }}
            </option>
          </select>
        </div>
        <div>
          <label for="mass-kelas" class="form-label">Kelas</label>
          <select id="mass-kelas" v-model="filters.kelas" class="form-select">
            <option v-for="nama in kelasOptions" :key="nama" :value="nama">{{ nama }}</option>
          </select>
        </div>
        <div>
          <label for="mass-semester" class="form-label">Semester</label>
          <select id="mass-semester" v-model="filters.semester" class="form-select">
            <option v-for="item in semesterOptions" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
      <div class="space-y-4">
        <section v-for="group in groups" :key="group.label" class="card overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div class="flex items-center gap-2.5">
              <div class="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                <AppIcon name="folder-open" class="h-4 w-4" />
              </div>
              <div>
                <p class="text-sm font-semibold text-slate-900">{{ group.label }}</p>
                <p class="text-[11px] text-slate-500">{{ group.items.length }} modul tersedia</p>
              </div>
            </div>
            <label class="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-500">
              <input
                type="checkbox"
                class="form-check"
                :checked="groupChecked(group.items)"
                :indeterminate.prop="groupIndeterminate(group.items)"
                @change="toggleGroup(group.items, ($event.target as HTMLInputElement).checked)"
              />
              Pilih semua
            </label>
          </div>

          <div class="divide-y divide-slate-100">
            <label
              v-for="definition in group.items"
              :key="definition.slug"
              class="flex cursor-pointer items-start gap-3 px-4 py-3 transition hover:bg-slate-50/80"
            >
              <input v-model="selected" type="checkbox" :value="definition.slug" class="form-check mt-0.5" />
              <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                <AppIcon :name="definition.icon" class="h-4 w-4" />
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <p class="text-xs font-semibold text-slate-800">{{ definition.label }}</p>
                  <span class="badge badge-slate text-[9px]">{{ definition.orientation }}</span>
                </div>
                <p class="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{{ definition.description }}</p>
                <div class="mt-1 flex flex-wrap gap-1">
                  <span
                    v-for="pihak in definition.pihak"
                    :key="pihak"
                    class="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-500"
                  >
                    {{ pihak.replace('_', ' ') }}
                  </span>
                </div>
              </div>
              <NuxtLink
                :to="linkFor(definition.slug)"
                target="_blank"
                class="grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                title="Buka pratinjau"
                aria-label="Buka pratinjau"
                @click.stop
              >
                <AppIcon name="external-link" class="h-3.5 w-3.5" />
              </NuxtLink>
            </label>
          </div>
        </section>
      </div>

      <div class="space-y-4">
        <SectionCard title="Ringkasan Antrean" :subtitle="`${selectedDefinitions.length} dokumen siap dibuka`" icon="layers">
          <div class="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            <div
              v-for="definition in selectedDefinitions"
              :key="definition.slug"
              class="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-2"
            >
              <AppIcon :name="definition.icon" class="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <p class="min-w-0 flex-1 truncate text-[11px] font-medium text-slate-700">{{ definition.label }}</p>
              <NuxtLink :to="linkFor(definition.slug)" target="_blank" class="text-slate-400 hover:text-emerald-700" aria-label="Buka">
                <AppIcon name="arrow-up-right" class="h-3.5 w-3.5" />
              </NuxtLink>
            </div>
            <p v-if="!selectedDefinitions.length" class="py-6 text-center text-[11px] text-slate-400">
              Belum ada modul dipilih.
            </p>
          </div>
          <button type="button" class="btn btn-primary btn-sm mt-3 w-full" @click="openAll">
            <AppIcon name="printer" class="h-3.5 w-3.5" /> Buka Semua Pratinjau
          </button>
          <p class="mt-2 text-center text-[10px] leading-relaxed text-slate-400">
            Jika peramban memblokir pop-up, buka dokumen satu per satu dari daftar di atas.
          </p>
        </SectionCard>

        <SectionCard title="Identitas Cetak" icon="school">
          <div class="space-y-2.5 text-[11px]">
            <div class="flex items-start justify-between gap-3">
              <span class="shrink-0 text-slate-400">Madrasah</span>
              <span class="text-right font-medium text-slate-700">{{ data.pengaturan.namaMadrasah }}</span>
            </div>
            <div class="flex items-start justify-between gap-3">
              <span class="shrink-0 text-slate-400">Kepala</span>
              <span class="text-right font-medium text-slate-700">{{ data.pengaturan.kepala }}</span>
            </div>
            <div class="flex items-start justify-between gap-3">
              <span class="shrink-0 text-slate-400">Tahun Ajaran</span>
              <span class="text-right font-medium text-slate-700">{{ data.pengaturan.tahunAjaran }}</span>
            </div>
            <div class="flex items-start justify-between gap-3">
              <span class="shrink-0 text-slate-400">Tempat Cetak</span>
              <span class="text-right font-medium text-slate-700">{{ data.pengaturan.tempatCetak }}, {{ formatDate(new Date()) }}</span>
            </div>
          </div>
          <NuxtLink to="/admin/template-cetak" class="btn btn-outline btn-sm mt-3 w-full">
            <AppIcon name="settings" class="h-3.5 w-3.5" /> Atur Kop & Template
          </NuxtLink>
        </SectionCard>

        <SectionCard title="Riwayat Cetak" icon="history">
          <ul class="space-y-2.5">
            <li v-for="log in logs" :key="log.id" class="flex items-start gap-2.5">
              <span class="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                <AppIcon name="file-text" class="h-3.5 w-3.5" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-[11px] font-medium text-slate-700">{{ log.modul }}</p>
                <p class="truncate text-[10px] text-slate-400">{{ log.guru }} · {{ log.waktu }}</p>
              </div>
              <StatusBadge :status="log.status" />
            </li>
            <li v-if="!logs.length" class="py-4 text-center text-[11px] text-slate-400">Belum ada riwayat cetak.</li>
          </ul>
        </SectionCard>
      </div>
    </div>
  </div>
</template>
