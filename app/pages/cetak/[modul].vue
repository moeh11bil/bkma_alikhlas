<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { findPrintDefinition, type PrintOptions } from '~/utils/printDocs'
import { formatDate } from '~/utils/format'
import { nextId } from '~/composables/useData'

definePageMeta({ layout: 'print', roles: ['guru', 'wali_kelas', 'kepala', 'admin'] })

const route = useRoute()
const data = useData()
const { user, role, refreshData } = useAuth()
const toast = useToast()

const isKepala = computed(() => role.value === 'kepala')
const isAdmin = computed(() => role.value === 'admin')
const canSelectGuru = computed(() => isKepala.value || isAdmin.value)
const selfGuruId = computed(() => user.value?.guruId ?? null)

const slug = computed(() => String(route.params.modul || ''))
const definition = computed(() => findPrintDefinition(slug.value))

const guruId = ref(
  canSelectGuru.value
    ? Number(route.query.guruId) || data.value.guru[0]?.id || null
    : selfGuruId.value || data.value.guru[0]?.id || null
)
const semester = ref(String(route.query.semester || data.value?.pengaturan?.semester || 'Ganjil'))

const guru = computed(
  () => data.value.guru.find((item) => item.id === Number(guruId.value || 0)) ?? data.value.guru[0] ?? null
)

const kelas = ref(
  canSelectGuru.value
    ? String(route.query.kelas || guru.value?.kelas[0] || data.value.kelas[0]?.nama || '')
    : String(guru.value?.kelas[0] || data.value.kelas[0]?.nama || '')
)

const kelasOptions = computed(() => {
  if (!canSelectGuru.value) {
    return guru.value?.kelas?.length ? [...guru.value.kelas] : data.value.kelas.map((item) => item.nama)
  }
  const names = data.value.kelas.map((item) => item.nama)
  for (const name of guru.value?.kelas ?? []) {
    if (!names.includes(name)) names.push(name)
  }
  return names
})

const options = computed<PrintOptions>(() => ({
  guruId: Number(guruId.value),
  kelas: kelas.value,
  semester: semester.value,
}))

const doc = computed(() => definition.value?.build(data.value, options.value) ?? null)

const config = computed(() =>
  definition.value?.configKey
    ? data.value.konfigurasiCetak.find((item) => item.modul === definition.value?.configKey)
    : undefined
)

const isActive = computed(() => config.value?.aktif !== false)
const pihak = computed(() => config.value?.pihak ?? definition.value?.pihak ?? [])
const orientation = computed(() => config.value?.orientasi ?? definition.value?.orientation ?? 'portrait')
const paper = computed(() => config.value?.kertas ?? 'A4')
const kopSurat = computed(() => data.value?.pengaturan?.kopSurat || null)

const kelasInfo = computed(() => data.value.kelas.find((item) => item.nama === kelas.value))
const guruUser = computed(() => data.value.users.find((item) => item.guruId === guru.value?.id))
const waliGuru = computed(() =>
  data.value.guru.find((item) => item.id === kelasInfo.value?.waliId)
)
const waliUser = computed(() => data.value.users.find((item) => item.guruId === kelasInfo.value?.waliId))
const kepalaUser = computed(() => data.value.users.find((item) => item.role === 'kepala'))

// TTD dicari per pengguna. Nama dipakai sebagai cadangan jika akun belum tertaut,
// sehingga TTD yang sudah diunggah tetap tampil pada nama yang benar.
const ttdByName = computed(() => {
  const map = new Map<string, string>()
  for (const item of data.value.users) {
    if (item.ttd) map.set(item.nama.trim().toLowerCase(), item.ttd)
  }
  return map
})

function resolveTtd(
  row: { id?: number; ttd?: string | null; nama?: string } | undefined,
  name?: string
) {
  if (row?.id && user.value?.id === row.id && user.value.ttd) return user.value.ttd
  if (row?.ttd) return row.ttd
  const key = (name || row?.nama || '').trim().toLowerCase()
  return key ? ttdByName.value.get(key) ?? null : null
}

const guruTtd = computed(() => resolveTtd(guruUser.value, guru.value?.nama))
const waliTtd = computed(() => resolveTtd(waliUser.value, kelasInfo.value?.wali))
const kepalaTtd = computed(() => resolveTtd(kepalaUser.value, kepalaUser.value?.nama ?? data.value?.pengaturan?.kepala))
const kepalaNama = computed(() => kepalaUser.value?.nama ?? data.value?.pengaturan?.kepala)
const kepalaNip = computed(() => kepalaUser.value?.nip ?? data.value?.pengaturan?.nipKepala)
const kepalaNuptk = computed(() => (kepalaUser.value as any)?.nuptk ?? '')

const tanggal = computed(() => formatDate(new Date()))

const pageStyle = computed(
  () => `@page {
    size: ${paper.value} ${orientation.value};
    margin: 12mm 13mm;
    @bottom-left {
      content: "BKMA Al-Ikhlas / ${tanggal.value}";
      font-size: 7pt;
      color: #94a3b8;
    }
    @bottom-center {
      content: "Halaman " counter(page) " dari " counter(pages);
      font-size: 7pt;
      color: #64748b;
    }
    @bottom-right {
      content: "${data.value?.pengaturan?.tahunAjaran ?? ''} / Semester ${semester.value}";
      font-size: 7pt;
      color: #94a3b8;
    }
  }`
)

let styleEl: HTMLStyleElement | null = null

onMounted(() => {
  styleEl = document.createElement('style')
  styleEl.id = 'bkma-page-orientation'
  styleEl.textContent = pageStyle.value
  document.head.appendChild(styleEl)
  // Pastikan TTD terbaru dari pengguna lain (guru/wali/kepala) ikut terbaca.
  void refreshData()
})

watch(pageStyle, (value) => {
  if (styleEl) styleEl.textContent = value
})

onBeforeUnmount(() => {
  styleEl?.remove()
  styleEl = null
})

useHead(() => ({
  title: doc.value ? `${doc.value.title} - Cetak BKMA` : 'Cetak BKMA Al-Ikhlas',
}))

async function printDoc() {
  if (!doc.value || !definition.value) return
  if (!isActive.value) {
    toast.error('Template dinonaktifkan', 'Aktifkan template ini di menu Template & Kop Cetak sebelum mencetak.')
    return
  }
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const modul = config.value?.modul ?? definition.value.slug.toUpperCase()
  const guruNama = guru.value?.nama ?? user.value?.nama ?? '-'
  const ukuran = `+- ${Math.max(180, 120 + (doc.value.rows?.length ?? 0) * 18)} KB`
  try {
    await Promise.all([
      $fetch('/api/audit-ttd', { method:'POST', body:{ modul, aksi:'Cetak PDF' } }).catch(() => null),
      $fetch('/api/pdf-log', { method:'POST', body:{ modul: definition.value.label, ukuran, status:'Berhasil' } }).catch(() => null),
    ])
  } catch {}
  if (user.value) {
    data.value.ttdAudit.unshift({ id: nextId(data.value.ttdAudit), userId: user.value.id, nama: user.value.nama, waktu: now, modul, aksi: 'Cetak PDF' })
  }
  data.value.pdfLogs.unshift({ id: nextId(data.value.pdfLogs), modul: definition.value.label, guru: guruNama, waktu: now, ukuran, status: 'Berhasil' })
  window.setTimeout(() => window.print(), 260)
  toast.success('Dokumen disiapkan', 'Pilih "Simpan sebagai PDF" untuk mengarsipkan.')
}

const signatureReady = computed(() => ({
  guru: !!guruTtd.value,
  wali: !!waliTtd.value,
  kepala: !!kepalaTtd.value,
}))

useHead(() => ({
  title: definition.value ? `${definition.value.label} - Cetak BKMA Al-Ikhlas` : 'Pratinjau Cetak - BKMA Al-Ikhlas',
}))
</script>

<template>
  <div class="mx-auto w-full max-w-[120rem] px-3 py-2 sm:px-5">
    <div v-if="!definition || !doc" class="mx-auto mt-10 max-w-lg rounded-2xl bg-white p-6 shadow-sm">
      <EmptyState
        title="Dokumen tidak ditemukan"
        description="Modul cetak yang Anda tuju tidak tersedia. Kembali ke pusat cetak untuk memilih dokumen."
        icon="file-text"
      >
        <template #action>
          <NuxtLink to="/cetak" class="btn btn-primary btn-sm">
            <AppIcon name="arrow-left" class="h-3.5 w-3.5" /> Pusat Cetak
          </NuxtLink>
        </template>
      </EmptyState>
    </div>

    <template v-else>
      <div class="no-print sticky top-0 z-20 -mx-3 mb-4 border-b border-slate-200/80 bg-slate-100/90 px-3 py-2.5 backdrop-blur-md sm:-mx-5 sm:px-5">
        <div class="mx-auto flex w-full max-w-[92rem] flex-col gap-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-2">
              <NuxtLink to="/cetak" class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:text-emerald-700" title="Kembali" aria-label="Kembali ke pusat cetak">
                <AppIcon name="arrow-left" class="h-4 w-4" />
              </NuxtLink>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-slate-800">{{ doc.title }}</p>
                <p class="truncate text-[10px] text-slate-500">
                  {{ definition.group }} · {{ paper }} {{ orientation }} · {{ guru?.mapel }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <span v-if="!isActive" class="badge badge-amber">Template dinonaktifkan</span>
              <NuxtLink to="/profil" class="btn btn-ghost btn-sm">
                <AppIcon name="signature" class="h-3.5 w-3.5" /> TTD
              </NuxtLink>
              <button type="button" class="btn btn-primary btn-sm" :disabled="!isActive" @click="printDoc">
                <AppIcon name="printer" class="h-3.5 w-3.5" /> Cetak / Simpan PDF
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[52rem]">
            <div>
              <label for="preview-guru" class="visually-hidden">Guru</label>
              <select id="preview-guru" v-model.number="guruId" class="form-select py-1.5 text-xs" :disabled="!canSelectGuru">
                <option v-for="item in data.guru" :key="item.id" :value="item.id">{{ item.nama }}</option>
              </select>
            </div>
            <div>
              <label for="preview-kelas" class="visually-hidden">Kelas</label>
              <select id="preview-kelas" v-model="kelas" class="form-select py-1.5 text-xs">
                <option v-for="name in kelasOptions" :key="name" :value="name">{{ name }}</option>
              </select>
            </div>
            <div>
              <label for="preview-semester" class="visually-hidden">Semester</label>
              <select id="preview-semester" v-model="semester" class="form-select py-1.5 text-xs">
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div class="flex items-center justify-end gap-1.5 rounded-lg bg-white px-2 py-1 text-[10px] font-medium text-slate-500 shadow-sm">
              <span class="inline-flex items-center gap-1" :class="signatureReady.guru ? 'text-emerald-700' : 'text-slate-600'">
                <AppIcon name="signature" class="h-3 w-3" /> Guru
              </span>
              <span class="text-slate-500">|</span>
              <span class="inline-flex items-center gap-1" :class="signatureReady.wali ? 'text-emerald-700' : 'text-slate-600'">
                Wali
              </span>
              <span class="text-slate-500">|</span>
              <span class="inline-flex items-center gap-1" :class="signatureReady.kepala ? 'text-emerald-700' : 'text-slate-600'">
                Kepala
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800 no-print">
        <p class="flex items-center gap-1.5">
          <AppIcon name="info" class="h-3.5 w-3.5 shrink-0" />
          Pratinjau ini mengikuti data terkini. Perubahan pada halaman formulir langsung terlihat di sini.
        </p>
        <p class="flex items-center gap-1.5 font-medium">
          <AppIcon name="shield-check" class="h-3.5 w-3.5 shrink-0" /> {{ pihak.join(' · ').replaceAll('_', ' ') }}
        </p>
      </div>

      <article class="print-sheet" :class="{ landscape: orientation === 'landscape' }">
        <header class="print-kop" :class="{ 'kop-surat-mode': kopSurat }">
          <!-- Kop surat yang diunggah menggantikan seluruh isian kop manual (logo, nama, alamat, kontak, website, NPSN). -->
          <img v-if="kopSurat" :src="kopSurat" alt="Kop surat madrasah" class="kop-surat" />

          <div v-else class="flex items-center gap-12">
            <img :src="data.pengaturan.logo" alt="Logo madrasah" />
            <div class="min-w-0 flex-1 text-center">
              <p class="text-[8.5pt] font-semibold uppercase tracking-[0.12em]">Kementerian Agama Republik Indonesia</p>
              <p class="text-[13pt] font-bold uppercase leading-tight">{{ data.pengaturan.namaMadrasah }}</p>
              <p class="text-[8.5pt] leading-snug">{{ data.pengaturan.alamat }}</p>
              <p class="text-[8.5pt]">
                {{ data.pengaturan.kontak }} · {{ data.pengaturan.website }}
              </p>
              <p class="text-[8pt]">NPSN {{ data.pengaturan.npsn }}</p>
            </div>
          </div>
          <div class="hidden w-16 sm:block" aria-hidden="true" />
        </header>

        <div class="mt-4 text-center">
          <h1 class="text-[12pt] font-bold uppercase tracking-wide">{{ doc.title }}</h1>
          <p v-if="doc.subtitle" class="mt-0.5 text-[9.5pt] text-slate-600">{{ doc.subtitle }}</p>
        </div>

        <dl v-if="doc.identity.length" class="mt-4 grid gap-x-8 gap-y-1 text-[9.5pt] sm:grid-cols-2">
          <div v-for="item in doc.identity" :key="item.label" class="flex gap-2">
            <dt class="w-32 shrink-0 text-slate-500">{{ item.label }}</dt>
            <dd class="min-w-0 flex-1 font-medium text-slate-900">: {{ item.value }}</dd>
          </div>
        </dl>

        <div v-if="doc.columns?.length" class="mt-4">
          <table>
            <thead>
              <tr>
                <th
                  v-for="column in doc.columns"
                  :key="column.key"
                  :style="column.width ? { width: column.width } : undefined"
                  :class="{ 'text-right': column.align === 'right', 'text-center': column.align === 'center' }"
                >
                  {{ column.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in doc.rows ?? []" :key="index">
                <td
                  v-for="column in doc.columns"
                  :key="column.key"
                  :class="{ 'text-right': column.align === 'right', 'text-center': column.align === 'center' }"
                >
                  {{ row[column.key] ?? '-' }}
                </td>
              </tr>
              <tr v-if="!doc.rows?.length">
                <td :colspan="doc.columns.length" class="py-6 text-center text-slate-500">
                  Belum ada data untuk dicetak pada pilihan ini.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="doc.summary?.length" class="mt-4 break-inside-avoid">
          <p class="mb-1 text-[9pt] font-semibold uppercase tracking-wide text-slate-500">Ringkasan</p>
          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div v-for="item in doc.summary" :key="item.label" class="rounded border border-slate-300 px-2.5 py-1.5">
              <p class="text-[8pt] text-slate-500">{{ item.label }}</p>
              <p class="text-[10pt] font-bold text-slate-900">{{ item.value }}</p>
            </div>
          </div>
        </div>

        <div v-if="doc.sections?.length" class="mt-4 space-y-2.5">
          <div v-for="section in doc.sections" :key="section.heading" class="break-inside-avoid">
            <p class="text-[9.5pt] font-semibold">{{ section.heading }}</p>
            <p class="whitespace-pre-line text-[9.5pt] leading-relaxed text-slate-700">{{ section.body }}</p>
          </div>
        </div>

        <div v-if="doc.notes?.length" class="mt-4 break-inside-avoid rounded border border-slate-300 px-3 py-2">
          <p class="text-[8.5pt] font-semibold uppercase tracking-wide text-slate-500">Catatan</p>
          <ul class="mt-1 list-inside list-disc space-y-0.5 text-[9pt] leading-relaxed text-slate-600">
            <li v-for="note in doc.notes" :key="note">{{ note }}</li>
          </ul>
        </div>

        <PrintSignatures
          :pihak="pihak"
          :tanggal="tanggal"
          :tempat="data.pengaturan.tempatCetak"
          :kelas="kelas"
          :guru-nama="guru?.nama"
          :guru-nip="guru?.nip"
          :guru-nuptk="guru?.nuptk"
          :guru-ttd="guruTtd"
          :wali-nama="kelasInfo?.wali"
          :wali-nip="waliGuru?.nip"
          :wali-nuptk="waliGuru?.nuptk"
          :wali-ttd="waliTtd"
          :kepala-nama="kepalaNama"
          :kepala-nip="kepalaNip"
          :kepala-nuptk="kepalaNuptk"
          :kepala-ttd="kepalaTtd"
        />

        <footer class="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-300 pt-1.5 text-[7.5pt] text-slate-600 break-inside-avoid">
          <span>Dicetak dari BKMA Al-Ikhlas · {{ tanggal }}</span>
          <span>· {{ data.pengaturan.tahunAjaran }} · Semester {{ semester }}</span>
        </footer>
      </article>

      <div class="no-print mx-auto mt-4 flex max-w-[92rem] flex-wrap items-center justify-between gap-2 pb-6 text-[11px] text-slate-500">
        <NuxtLink to="/cetak" class="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline">
          <AppIcon name="arrow-left" class="h-3.5 w-3.5" /> Kembali ke pusat cetak
        </NuxtLink>
        <p>Ukuran kertas {{ paper }} · {{ orientation === 'landscape' ? 'Mendatar' : 'Tegak' }} · {{ doc.rows?.length ?? 0 }} baris data</p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.print-sheet.landscape {
  width: min(297mm, 100%);
  min-height: 210mm;
}

.print-kop .kop-surat {
  width: auto;
  height: auto;
  display: block;
  object-fit: contain;
}

.print-kop.kop-surat-mode {
  justify-content: center;
  border-bottom: none;
  padding-bottom: 0;
}
.print-kop.kop-surat-mode .kop-surat {
  flex: 0 0 auto;
  max-width: 180mm;
}

@media print {
  .no-print {
    display: none !important;
  }
  .print-sheet.landscape {
    width: auto;
    min-height: 0;
  }
  .print-sheet {
    break-inside: avoid;
  }
  .print-sheet .print-kop.kop-surat-mode {
    border-bottom: none;
    padding-bottom: 0;
    justify-content: center;
  }
  .print-sheet .print-kop.kop-surat-mode .kop-surat {
    width: auto;
    height: auto;
    max-width: 180mm;
  }
}
</style>
