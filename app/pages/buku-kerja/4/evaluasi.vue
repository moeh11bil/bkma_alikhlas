<script setup lang="ts">
import { computed, reactive } from 'vue'
import { percent } from '~/utils/format'

definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const isKepala = computed(() => role.value === 'kepala')

const aspects = [
  { key: 'perencanaan', label: 'Perencanaan Pembelajaran', desc: 'Kelengkapan RPP, modul ajar, dan perangkat pendukung.' },
  { key: 'pelaksanaan', label: 'Pelaksanaan Pembelajaran', desc: 'Keterlaksanaan sintaks, pengelolaan waktu, dan interaksi kelas.' },
  { key: 'penilaian', label: 'Penilaian Pembelajaran', desc: 'Asesmen formatif, sumatif, dan umpan balik yang bermakna.' },
  { key: 'pengelolaanKelas', label: 'Pengelolaan Kelas', desc: 'Iklim kelas yang aman, tertib, dan mendukung partisipasi.' },
  { key: 'penggunaanMedia', label: 'Media & Teknologi', desc: 'Pemanfaatan media visual, digital, dan sumber belajar kontekstual.' },
  { key: 'refleksi', label: 'Refleksi Pembelajaran', desc: 'Kebiasaan meninjau praktik mengajar dan hasil belajar siswa.' },
  { key: 'pengembanganDiri', label: 'Pengembangan Diri', desc: 'Keikutsertaan pelatihan, literasi, dan pengembangan profesi.' },
  { key: 'kolaborasi', label: 'Kolaborasi', desc: 'Kerja sama dengan rekan sejawat, wali kelas, dan orang tua.' },
] as const

type AspectKey = (typeof aspects)[number]['key']

const savedRecord = data.value.evaluasi
const saved =
  !isKepala.value && savedRecord?.guruId != null && savedRecord.guruId !== user.value?.guruId
    ? null
    : savedRecord

const form = reactive({
  periode: saved?.periode ?? '',
  refleksi: saved?.refleksi ?? '',
  kekuatan: saved?.kekuatan ?? '',
  kelemahan: saved?.kelemahan ?? '',
  rencana: saved?.rencana ?? '',
})

const scores = reactive<Record<AspectKey, number>>(
  aspects.reduce(
    (acc, aspect) => {
      acc[aspect.key] = Number((saved?.skor as Record<string, number> | undefined)?.[aspect.key] ?? 3)
      return acc
    },
    {} as Record<AspectKey, number>
  )
)

const total = computed(() =>
  aspects.reduce((sum, aspect) => sum + Number(scores[aspect.key] ?? 0), 0)
)
const average = computed(() => total.value / aspects.length)
const rataPersen = computed(() => percent(average.value, 5))
const predikat = computed(() =>
  average.value >= 4.5
    ? 'Istimewa'
    : average.value >= 4
      ? 'Sangat Baik'
      : average.value >= 3
        ? 'Baik'
        : average.value >= 2
          ? 'Cukup'
          : 'Perlu Pengembangan'
)
const predikatTone = computed(() =>
  average.value >= 4 ? 'badge-green' : average.value >= 3 ? 'badge-amber' : 'badge-rose'
)
const guru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))

const scale = [
  { value: 1, label: 'Perlu' },
  { value: 2, label: 'Cukup' },
  { value: 3, label: 'Baik' },
  { value: 4, label: 'Sangat baik' },
  { value: 5, label: 'Istimewa' },
]

async function save() {
  if (isKepala.value) return
  const payload = {
    guruId: user.value?.guruId ?? 1,
    periode: form.periode,
    skor: { ...scores },
    refleksi: form.refleksi,
    kekuatan: form.kekuatan,
    kelemahan: form.kelemahan,
    rencana: form.rencana,
  }
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'evaluasiDiri', action:'upsert', where:{ guruId: payload.guruId }, payload } })
    data.value.evaluasi = { ...(data.value.evaluasi || { id: 1 }), ...payload, updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') } as any
    toast.success('Evaluasi diri tersimpan', `Rata-rata ${average.value.toFixed(2)} · ${predikat.value}`)
  } catch (e:any) {
    toast.error('Gagal menyimpan evaluasi', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Evaluasi Diri Kinerja Guru"
      subtitle="Refleksikan praktik mengajar Anda, identifikasi kekuatan, dan susun rencana pengembangan."
      eyebrow="Buku Kerja 4 · Refleksi & Pengembangan"
    >
      <template #actions>
        <NuxtLink to="/cetak/evaluasi-diri" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Cetak PDF
        </NuxtLink>
        <button v-if="!isKepala" type="button" class="btn btn-primary" @click="save">
          <AppIcon name="save" class="h-4 w-4" /> Simpan Evaluasi
        </button>
      </template>
    </PageHeader>

    <section class="card overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-600 p-5 text-white lg:p-6">
      <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200">
            Periode {{ form.periode }}
          </p>
          <h2 class="mt-1 break-words text-lg font-bold leading-tight sm:text-xl lg:text-2xl">Bagaimana praktik mengajar Anda semester ini?</h2>
          <p class="mt-1.5 max-w-xl text-xs leading-relaxed text-emerald-100/85">
            Evaluasi diri bukan penilaian atasan, melainkan cermin untuk perbaikan berkelanjutan. Jawab secara jujur
            agar rencana tindak lanjut benar-benar tepat sasaran.
          </p>
          <div class="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
            <span class="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 ring-1 ring-white/15">
              <AppIcon name="user" class="h-3.5 w-3.5" /> {{ guru?.nama || user?.nama }}
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 ring-1 ring-white/15">
              <AppIcon name="book-open" class="h-3.5 w-3.5" /> {{ guru?.mapel || 'Guru Mata Pelajaran' }}
            </span>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
          <div class="relative grid h-24 w-24 place-items-center">
            <svg class="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="9" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#a7f3d0"
                stroke-width="9"
                stroke-linecap="round"
                :stroke-dasharray="`${rataPersen * 2.64} 264`"
              />
            </svg>
            <div class="text-center">
              <p class="text-xl font-bold leading-none sm:text-2xl">{{ average.toFixed(1) }}</p>
              <p class="text-[9px] text-emerald-200">dari 5,0</p>
            </div>
          </div>
          <div>
            <p class="text-[10px] uppercase tracking-wide text-emerald-200">Predikat</p>
            <p class="text-lg font-bold">{{ predikat }}</p>
            <p class="mt-1 text-[10px] text-emerald-100/75">{{ total }} dari 40 poin</p>
          </div>
        </div>
      </div>
    </section>

    <div class="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
      <div class="space-y-4">
        <section class="card overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 class="text-sm font-semibold text-slate-900">Aspek Kinerja</h2>
              <p class="text-[11px] text-slate-500">Beri skor 1–5 pada setiap aspek sesuai kondisi nyata.</p>
            </div>
            <span class="badge badge-slate">{{ aspects.length }} aspek</span>
          </div>
          <div class="divide-y divide-slate-100">
            <div v-for="(aspect, index) in aspects" :key="aspect.key" class="p-4 sm:px-5">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-slate-800">
                    <span class="mr-1.5 text-slate-400">{{ index + 1 }}.</span>{{ aspect.label }}
                  </p>
                  <p class="mt-0.5 max-w-xl text-[11px] leading-relaxed text-slate-500">{{ aspect.desc }}</p>
                </div>
                <span class="badge" :class="scores[aspect.key] >= 4 ? 'badge-green' : scores[aspect.key] >= 3 ? 'badge-amber' : 'badge-rose'">
                  {{ scores[aspect.key] }} / 5
                </span>
              </div>
              <div class="mt-2.5 grid grid-cols-5 gap-1.5" role="group" :aria-label="`Skor ${aspect.label}`">
                <button
                  v-for="option in scale"
                  :key="option.value"
                  type="button"
                  class="rounded-lg border px-1 py-1.5 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-70"
                  :class="
                    scores[aspect.key] === option.value
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700'
                  "
                  :aria-pressed="scores[aspect.key] === option.value"
                  :title="option.label"
                  :disabled="isKepala"
                  @click="scores[aspect.key] = option.value"
                >
                  {{ option.value }}
                  <span class="mt-0.5 block text-[8px] font-normal opacity-80">{{ option.label }}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <SectionCard title="Refleksi & Rencana" subtitle="Tuliskan refleksi singkat yang dapat ditindaklanjuti." icon="notebook-pen">
          <form id="evaluasi-form" class="grid gap-4" @submit.prevent="save">
            <div>
              <label for="periode" class="form-label">Periode Evaluasi</label>
              <input id="periode" v-model="form.periode" class="form-input" :disabled="isKepala" required />
            </div>
            <div>
              <label for="refleksi" class="form-label">Refleksi Pembelajaran</label>
              <textarea id="refleksi" v-model="form.refleksi" class="form-textarea" rows="3" :disabled="isKepala" required />
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="kekuatan" class="form-label">Kekuatan</label>
                <textarea id="kekuatan" v-model="form.kekuatan" class="form-textarea" rows="3" :disabled="isKepala" required />
              </div>
              <div>
                <label for="kelemahan" class="form-label">Kelemahan</label>
                <textarea id="kelemahan" v-model="form.kelemahan" class="form-textarea" rows="3" :disabled="isKepala" required />
              </div>
            </div>
            <div>
              <label for="rencana" class="form-label">Rencana Pengembangan</label>
              <textarea id="rencana" v-model="form.rencana" class="form-textarea" rows="3" :disabled="isKepala" required />
            </div>
          </form>
        </SectionCard>
      </div>

      <div class="space-y-4">
        <SectionCard title="Ringkasan Skor" subtitle="Pemetaan aspek kinerja" icon="chart-column">
          <div class="space-y-2.5">
            <div v-for="aspect in aspects" :key="aspect.key">
              <div class="mb-1 flex items-center justify-between text-[11px]">
                <span class="truncate font-medium text-slate-600">{{ aspect.label }}</span>
                <span class="ml-2 shrink-0 font-semibold text-slate-500">{{ scores[aspect.key] }}</span>
              </div>
              <div class="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full rounded-full transition-all"
                  :class="scores[aspect.key] >= 4 ? 'bg-emerald-500' : scores[aspect.key] >= 3 ? 'bg-amber-400' : 'bg-rose-400'"
                  :style="{ width: `${(scores[aspect.key] / 5) * 100}%` }"
                />
              </div>
            </div>
          </div>
          <div class="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <div class="rounded-lg bg-slate-50 p-2.5 text-center">
              <p class="text-lg font-bold text-slate-800">{{ total }}</p>
              <p class="text-[10px] text-slate-400">Total poin</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-2.5 text-center">
              <p class="text-lg font-bold text-slate-800">{{ rataPersen }}%</p>
              <p class="text-[10px] text-slate-400">Capaian</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Status Dokumen" icon="file-check-2">
          <div class="space-y-3 text-[11px]">
            <div class="flex items-center justify-between">
              <span class="text-slate-500">Predikat</span>
              <span class="badge" :class="predikatTone">{{ predikat }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-slate-500">Terakhir diperbarui</span>
              <span class="font-medium text-slate-700">{{ data.evaluasi?.updatedAt || 'Belum ada' }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-slate-500">Tanda tangan</span>
              <span class="badge" :class="user?.ttd ? 'badge-green' : 'badge-amber'">
                {{ user?.ttd ? 'Aktif' : 'Belum ada' }}
              </span>
            </div>
          </div>
          <div class="mt-4 rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
            <p class="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
              <AppIcon name="info" class="h-3.5 w-3.5" /> Tips
            </p>
            <p class="mt-1 text-[10px] leading-relaxed text-emerald-700/80">
              Gunakan bukti nyata seperti catatan jurnal, hasil asesmen, atau umpan balik siswa agar refleksi lebih
              objektif.
            </p>
          </div>
          <NuxtLink to="/buku-kerja/4/tindak-lanjut" class="btn btn-outline btn-sm mt-3 w-full">
            <AppIcon name="arrow-up-right" class="h-3.5 w-3.5" /> Susun Tindak Lanjut
          </NuxtLink>
        </SectionCard>

        <div class="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-4">
          <p class="flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <AppIcon name="signature" class="h-4 w-4" /> Tanda tangan otomatis
          </p>
          <p class="mt-1 text-[11px] leading-relaxed text-emerald-700/80">
            Saat mencetak, TTD Anda dan kepala madrasah akan disisipkan otomatis pada lembar evaluasi.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
