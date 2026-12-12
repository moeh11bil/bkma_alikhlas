<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { printDefinitions } from '~/utils/printDocs'
import { seedData } from '~/utils/seed'

definePageMeta({ roles: ['admin'] })

const data = useData()
const toast = useToast()
const { ask } = useConfirm()

const kop = reactive({ ...data.value.pengaturan })
delete (kop as any).kepala
delete (kop as any).nipKepala

const kepalaUser = computed(
  () =>
    data.value.users.find((item) => item.role === 'kepala' && item.status === 'Aktif') ??
    data.value.users.find((item) => item.role === 'kepala')
)
const kepalaNama = computed(() => kepalaUser.value?.nama ?? data.value?.pengaturan?.kepala ?? '')
const kepalaNip = computed(() => kepalaUser.value?.nip ?? data.value?.pengaturan?.nipKepala ?? '')
const kepalaNuptk = computed(() => (kepalaUser.value as any)?.nuptk ?? '')

async function saveKop() {
  try {
    const res = await $fetch<any>('/api/pengaturan', { method:'PUT', body: kop })
    if (!data.value.pengaturan) data.value.pengaturan = seedData().pengaturan
    if (res?.pengaturan) Object.assign(data.value.pengaturan, res.pengaturan)
    else Object.assign(data.value.pengaturan, kop)
    toast.success('Kop madrasah disimpan', 'Seluruh dokumen cetak akan memakai identitas terbaru.')
  } catch (e:any) {
    toast.error('Gagal menyimpan kop', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const logoBusy = ref(false)
const kopBusy = ref(false)

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Berkas gambar tidak dapat dibaca.'))
    image.src = src
  })
}

async function svgRatio(file: File) {
  if (file.type !== 'image/svg+xml') return null
  const source = await file.text()
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement
  const box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number)
  if (box.length === 4 && box[2] > 0 && box[3] > 0) return { width: box[2], height: box[3] }
  const width = Number.parseFloat(svg.getAttribute('width') || '')
  const height = Number.parseFloat(svg.getAttribute('height') || '')
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? { width, height }
    : null
}

async function toWebp(file: File, maxSize = 512) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)
    const ratio = (await svgRatio(file)) ?? {
      width: image.naturalWidth || image.width || 512,
      height: image.naturalHeight || image.height || 512,
    }
    const scale = Math.min(1, maxSize / Math.max(ratio.width, ratio.height))
    const width = Math.max(1, Math.round(ratio.width * scale))
    const height = Math.max(1, Math.round(ratio.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Peramban tidak mendukung konversi gambar.')
    context.drawImage(image, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9))
    if (!blob) throw new Error('Gagal mengonversi gambar ke WebP.')
    return blob
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function onLogoChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    toast.error('Berkas tidak didukung', 'Pilih gambar PNG, JPG, SVG, atau WebP.')
    input.value = ''
    return
  }
  if (file.size > 8 * 1024 * 1024) {
    toast.error('Ukuran terlalu besar', 'Maksimal 8 MB sebelum dikonversi.')
    input.value = ''
    return
  }
  logoBusy.value = true
  try {
    const blob = await toWebp(file)
    const form = new FormData()
    form.append('logo', blob, 'logo.webp')
    const result = await $fetch<{ url: string; bytes: number }>('/api/pengaturan/logo', { method: 'POST', body: form })
    kop.logo = result.url
    if (!data.value.pengaturan) data.value.pengaturan = seedData().pengaturan
    data.value.pengaturan.logo = result.url
    toast.success('Logo diperbarui', `WebP ${Math.max(1, Math.round(result.bytes / 1024))} KB, langsung dipakai di seluruh dokumen.`)
  } catch (error: any) {
    toast.error('Gagal memproses logo', error?.data?.statusMessage || error?.message || 'Coba berkas lain.')
  } finally {
    logoBusy.value = false
    input.value = ''
  }
}

async function onKopChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    toast.error('Berkas tidak didukung', 'Pilih gambar PNG, JPG, SVG, atau WebP.')
    input.value = ''
    return
  }
  if (file.size > 8 * 1024 * 1024) {
    toast.error('Ukuran terlalu besar', 'Maksimal 8 MB sebelum dikonversi.')
    input.value = ''
    return
  }
  kopBusy.value = true
  try {
    // Kop surat adalah cetak seluruh halaman, jadi gunakan resolusi lebih tinggi
    // agar tetap tajam ketika dicetak pada kertas A4/F4/Legal.
    const blob = await toWebp(file, 1600)
    const form = new FormData()
    form.append('kop', blob, 'kop-surat.webp')
    const result = await $fetch<{ url: string; bytes: number }>('/api/pengaturan/kop', { method: 'POST', body: form })
    kop.kopSurat = result.url
    if (!data.value.pengaturan) data.value.pengaturan = seedData().pengaturan
    data.value.pengaturan.kopSurat = result.url
    toast.success('Kop surat diperbarui', `WebP ${Math.max(1, Math.round(result.bytes / 1024))} KB, akan digunakan pada seluruh dokumen cetak.`)
  } catch (error: any) {
    toast.error('Gagal memproses kop surat', error?.data?.statusMessage || error?.message || 'Coba berkas lain.')
  } finally {
    kopBusy.value = false
    input.value = ''
  }
}

const configs = computed(() => data.value.konfigurasiCetak)

const pihakOptions = [
  { value: 'GURU', label: 'Guru Mata Pelajaran' },
  { value: 'WALI_KELAS', label: 'Wali Kelas' },
  { value: 'KEPALA_MADRASAH', label: 'Kepala Madrasah' },
]

function previewLink(config: Record<string, any>) {
  const def = printDefinitions.find((item) => item.configKey === String(config.modul))
  if (!def) return null
  return `/cetak/${def.slug}`
}

const activeCount = computed(() => configs.value.filter((item) => item.aktif).length)
const landscapeCount = computed(() => configs.value.filter((item) => item.orientasi === 'landscape').length)
const coveredCount = computed(() => configs.value.filter((item) => printDefinitions.some((def) => def.configKey === item.modul)).length)

const stats = computed(() => [
  { label: 'Modul Cetak', value: configs.value.length, icon: 'printer', tone: 'emerald' as const, hint: 'template terdaftar' },
  { label: 'Template Aktif', value: activeCount.value, icon: 'badge-check', tone: 'blue' as const, hint: 'siap digunakan' },
  { label: 'Format Landscape', value: landscapeCount.value, icon: 'file-spreadsheet', tone: 'violet' as const, hint: 'tabel lebar' },
  { label: 'Definisi Dokumen', value: printDefinitions.length, icon: 'layers', tone: 'amber' as const, hint: 'seluruh buku kerja' },
])

function normalizePihak(value: unknown) {
  if (Array.isArray(value)) return value as string[]
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function togglePihak(config: Record<string, any>, value: string, checked: boolean) {
  const current = new Set(normalizePihak(config.pihak))
  if (checked) current.add(value)
  else current.delete(value)
  config.pihak = [...current]
}

async function saveConfig(config: Record<string, any>) {
  try {
    await $fetch('/api/konfigurasi-cetak', { method:'POST', body:{ action:'upsert', payload: config } })
    toast.success('Konfigurasi cetak disimpan', config.label)
  } catch (e:any) {
    toast.error('Gagal menyimpan konfigurasi', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const dialogOpen = ref(false)
const form = reactive({
  modul: '',
  label: '',
  pihak: ['GURU', 'KEPALA_MADRASAH'] as string[],
  orientasi: 'portrait' as 'portrait' | 'landscape',
  kertas: 'A4',
  aktif: true,
})

function openAdd() {
  form.modul = ''
  form.label = ''
  form.pihak = ['GURU', 'KEPALA_MADRASAH']
  form.orientasi = 'portrait'
  form.kertas = 'A4'
  form.aktif = true
  dialogOpen.value = true
}

async function addConfig() {
  if (!form.modul.trim() || !form.label.trim()) return
  if (data.value.konfigurasiCetak.some((item) => item.modul === form.modul.trim().toUpperCase())) {
    toast.error('Kode modul sudah ada', 'Gunakan kode lain atau ubah konfigurasi yang sudah terdaftar.')
    return
  }
  const payload = {
    modul: form.modul.trim().toUpperCase(),
    label: form.label.trim(),
    pihak: [...form.pihak],
    orientasi: form.orientasi,
    kertas: form.kertas,
    aktif: form.aktif,
  }
  try {
    await $fetch('/api/konfigurasi-cetak', { method:'POST', body:{ action:'upsert', payload } })
    data.value.konfigurasiCetak.push(payload as any)
    toast.success('Template cetak ditambahkan', form.label)
    dialogOpen.value = false
  } catch (e:any) {
    toast.error('Gagal menambah template', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function removeConfig(config: Record<string, any>) {
  const confirmed = await ask({
    title: 'Hapus konfigurasi cetak?',
    message: `Template “${config.label}” akan dihapus dari daftar konfigurasi.`,
    confirmLabel: 'Hapus',
  })
  if (!confirmed) return
  try {
    await $fetch('/api/konfigurasi-cetak', { method:'POST', body:{ action:'delete', modul: config.modul } })
    data.value.konfigurasiCetak = data.value.konfigurasiCetak.filter((item) => item.modul !== config.modul)
    toast.success('Konfigurasi dihapus', config.label)
  } catch (e:any) {
    toast.error('Gagal menghapus konfigurasi', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Template & Kop Cetak"
      subtitle="Atur identitas madrasah pada kop dokumen, orientasi kertas, dan pihak penanda tangan untuk setiap modul cetak."
      eyebrow="Administrasi · Konfigurasi Dokumen"
    >
      <template #actions>
        <NuxtLink to="/cetak" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Pusat Cetak
        </NuxtLink>
        <button type="button" class="btn btn-primary" @click="openAdd">
          <AppIcon name="plus" class="h-4 w-4" /> Tambah Template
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
      />
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
      <SectionCard title="Identitas Kop Madrasah" subtitle="Tampil pada seluruh dokumen cetak PDF" icon="school">
        <form id="kop-form" class="grid gap-3.5 sm:grid-cols-2" @submit.prevent="saveKop">
          <div class="sm:col-span-2">
            <label for="kop-nama" class="form-label">Nama Madrasah</label>
            <input id="kop-nama" v-model="kop.namaMadrasah" class="form-input" required />
          </div>
          <div>
            <label for="kop-singkat" class="form-label">Nama Singkat</label>
            <input id="kop-singkat" v-model="kop.namaSingkat" class="form-input" required />
          </div>
          <div>
            <label for="kop-npsn" class="form-label">NPSN</label>
            <input id="kop-npsn" v-model="kop.npsn" class="form-input" required />
          </div>
          <div class="sm:col-span-2">
            <label for="kop-alamat" class="form-label">Alamat</label>
            <input id="kop-alamat" v-model="kop.alamat" class="form-input" required />
          </div>
          <div>
            <label for="kop-kontak" class="form-label">Kontak</label>
            <input id="kop-kontak" v-model="kop.kontak" class="form-input" />
          </div>
          <div>
            <label for="kop-website" class="form-label">Situs Web</label>
            <input id="kop-website" v-model="kop.website" class="form-input" />
          </div>
          <div class="sm:col-span-2">
            <div class="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div class="min-w-0">
                <p class="form-label">Kepala Madrasah</p>
                <p class="text-sm font-semibold text-slate-800">{{ kepalaNama }}</p>
                <p class="mt-0.5 text-[11px] text-slate-600">
                  {{ kepalaNip ? `NIP. ${kepalaNip}` : kepalaNuptk ? `NUPTK. ${kepalaNuptk}` : 'NIP/NUPTK. -' }}
                </p>
              </div>
              <NuxtLink to="/admin/akun" class="btn btn-outline btn-sm shrink-0">
                <AppIcon name="users" class="h-3.5 w-3.5" /> Kelola Akun
              </NuxtLink>
            </div>
            <p class="form-hint">
              Nama dan NIP/NUPTK kepala madrasah diambil otomatis dari akun dengan peran Kepala Madrasah.
            </p>
          </div>
          <div>
            <label for="kop-tahun" class="form-label">Tahun Ajaran</label>
            <input id="kop-tahun" v-model="kop.tahunAjaran" class="form-input" required />
          </div>
          <div>
            <label for="kop-semester" class="form-label">Semester</label>
            <select id="kop-semester" v-model="kop.semester" class="form-select">
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div>
            <label for="kop-tempat" class="form-label">Tempat Cetak</label>
            <input id="kop-tempat" v-model="kop.tempatCetak" class="form-input" required />
          </div>
          <div class="sm:col-span-2">
            <label for="kop-logo" class="form-label">Berkas Logo</label>
            <div class="flex items-center gap-3">
              <img
                :src="kop.logo || '/logo.svg'"
                alt="Pratinjau logo madrasah"
                class="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
              />
              <div class="min-w-0 flex-1">
                <input
                  id="kop-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
                  class="form-input cursor-pointer p-1.5 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-emerald-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-800"
                  :disabled="logoBusy"
                  @change="onLogoChange"
                />
                <p class="form-hint">
                  {{ logoBusy ? 'Mengonversi dan mengunggah…' : 'PNG, JPG, SVG, GIF, atau WebP. Otomatis dikonversi ke WebP maks. 512 px.' }}
                </p>
              </div>
            </div>
          </div>

          <div class="sm:col-span-2">
            <label for="kop-surat" class="form-label">Berkas Kop Surat (seluruh halaman)</label>
            <div class="flex items-center gap-3">
              <img
                v-if="kop.kopSurat"
                :src="kop.kopSurat"
                alt="Pratinjau kop surat madrasah"
                class="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
              />
              <img
                v-else
                :src="kop.logo || '/logo.svg'"
                alt="Cadangan logo madrasah"
                class="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1 opacity-50"
              />
              <div class="min-w-0 flex-1">
                <input
                  id="kop-surat"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
                  class="form-input cursor-pointer p-1.5 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-amber-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-amber-800"
                  :disabled="kopBusy"
                  @change="onKopChange"
                />
                <p class="form-hint">
                  {{ kopBusy ? 'Mengonversi dan mengunggah…' : kop.kopSurat ? 'Kop surat aktif — isian kop manual (termasuk logo) akan diabaikan pada setiap cetak.' : 'PNG, JPG, SVG, GIF, atau WebP. Otomatis dikonversi ke WebP maks. 1600 px.' }}
                </p>
                <button
                  v-if="kop.kopSurat"
                  type="button"
                  class="btn btn-ghost btn-sm text-[10px] text-rose-600 hover:bg-rose-50"
                  @click="() => { kop.kopSurat = null; saveKop() }"
                >
                  <AppIcon name="trash-2" class="h-3 w-3" /> Hapus kop surat
                </button>
              </div>
            </div>
          </div>
        </form>
        <template #actions>
          <button type="submit" form="kop-form" class="btn btn-primary btn-sm">
            <AppIcon name="save" class="h-3.5 w-3.5" /> Simpan Kop
          </button>
        </template>
      </SectionCard>

      <div class="space-y-4">
        <SectionCard title="Pratinjau Kop" subtitle="Tampilan pada dokumen A4" icon="eye">
          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <div
              class="pb-2"
              :class="kop.kopSurat ? '' : 'border-b-2 border-slate-800'"
            >
              <img
                v-if="kop.kopSurat"
                :src="kop.kopSurat"
                alt="Kop surat madrasah"
                class="w-full h-auto object-contain max-w-[180mm] mx-auto"
              />
              <div v-else class="flex items-center gap-3">
                <img :src="kop.logo" alt="Logo madrasah" class="h-14 w-14 object-contain" />
                <div class="min-w-0 flex-1 text-center">
                  <p class="text-[9px] font-semibold uppercase tracking-widest text-slate-500">Kementerian Agama Republik Indonesia</p>
                  <p class="text-sm font-bold uppercase leading-tight text-slate-900">{{ kop.namaMadrasah }}</p>
                  <p class="mt-0.5 text-[9px] leading-snug text-slate-500">{{ kop.alamat }}</p>
                  <p class="text-[9px] text-slate-500">{{ kop.kontak }} · NPSN {{ kop.npsn }}</p>
                </div>
              </div>
            </div>
            <p class="mt-3 text-center text-[10px] font-bold uppercase tracking-wide text-slate-700">
              Nama Dokumen Buku Kerja
            </p>
            <p class="text-center text-[9px] text-slate-600">Tahun Ajaran {{ kop.tahunAjaran }} · Semester {{ kop.semester }}</p>
            <div class="mt-3 space-y-1.5">
              <div class="h-1.5 w-full rounded bg-slate-100" />
              <div class="h-1.5 w-11/12 rounded bg-slate-100" />
              <div class="h-1.5 w-4/5 rounded bg-slate-100" />
            </div>
            <div class="mt-5 grid grid-cols-2 gap-6 text-center text-[8px] text-slate-500">
              <div>
                <p>Guru Mata Pelajaran,</p>
                <div class="signature-space"><span class="text-[7px] text-slate-500">TTD</span></div>
                <p class="border-t border-slate-300 pt-0.5 font-semibold text-slate-600">{{ data.guru[0]?.nama ?? 'Nama Guru' }}</p>
              </div>
              <div>
                <p>Kepala Madrasah,</p>
                <div class="signature-space"><span class="text-[7px] text-slate-500">TTD</span></div>
                <p class="border-t border-slate-300 pt-0.5 font-semibold text-slate-600">{{ kepalaNama }}</p>
              </div>
            </div>
          </div>
        </SectionCard>

        <div class="rounded-2xl border border-dashed border-amber-200 bg-amber-50/50 p-4">
          <p class="flex items-center gap-2 text-xs font-semibold text-amber-800">
            <AppIcon name="info" class="h-4 w-4" /> Catatan
          </p>
          <p class="mt-1 text-[11px] leading-relaxed text-amber-700">
            Logo diunggah dari perangkat, dikonversi otomatis ke WebP, lalu disimpan di server. Orientasi kertas
            mengikuti konfigurasi modul dan akan tertulis otomatis pada aturan <code>@page</code> saat mencetak.
          </p>
        </div>
      </div>
    </div>

    <SectionCard title="Konfigurasi Cetak per Modul" subtitle="Orientasi, kertas, pihak tanda tangan, dan status aktif" icon="sliders-horizontal">
      <div class="overflow-x-auto">
        <table class="data-table">
          <caption class="visually-hidden">Konfigurasi cetak per modul</caption>
          <thead>
            <tr>
              <th scope="col">Modul</th>
              <th scope="col">Pihak Tanda Tangan</th>
              <th scope="col">Orientasi</th>
              <th scope="col">Kertas</th>
              <th scope="col" class="text-center">Aktif</th>
              <th scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="config in configs" :key="config.modul">
              <td data-label="">
                <p class="font-medium text-slate-700">{{ config.label }}</p>
                <code class="text-[10px] text-slate-600">{{ config.modul }}</code>
              </td>
              <td data-label="Pihak">
                <div class="flex flex-wrap gap-1">
                  <label
                    v-for="pihak in pihakOptions"
                    :key="pihak.value"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition"
                    :class="normalizePihak(config.pihak).includes(pihak.value) ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'"
                  >
                    <input
                      type="checkbox"
                      class="sr-only"
                      :checked="normalizePihak(config.pihak).includes(pihak.value)"
                      @change="togglePihak(config, pihak.value, ($event.target as HTMLInputElement).checked)"
                    />
                    {{ pihak.value === 'KEPALA_MADRASAH' ? 'Kepala' : pihak.value === 'WALI_KELAS' ? 'Wali' : 'Guru' }}
                  </label>
                </div>
              </td>
              <td data-label="Orientasi">
                <select v-model="config.orientasi" class="form-select py-1 text-xs">
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </td>
              <td data-label="Kertas">
                <select v-model="config.kertas" class="form-select py-1 text-xs">
                  <option value="A4">A4</option>
                  <option value="F4">F4</option>
                  <option value="Legal">Legal</option>
                </select>
              </td>
              <td data-label="Aktif" class="text-center">
                <input v-model="config.aktif" type="checkbox" class="form-check" :aria-label="`Aktifkan ${config.label}`" />
              </td>
              <td data-label="Aksi" class="cell-actions text-right">
                <div class="flex items-center justify-end gap-1">
                  <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700" title="Simpan" aria-label="Simpan konfigurasi" @click="saveConfig(config)">
                    <AppIcon name="save" class="h-3.5 w-3.5" />
                  </button>
                  <NuxtLink
                    v-if="previewLink(config)"
                    :to="previewLink(config) || '/cetak'"
                    target="_blank"
                    class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                    title="Pratinjau"
                    aria-label="Pratinjau dokumen"
                  >
                    <AppIcon name="eye" class="h-3.5 w-3.5" />
                  </NuxtLink>
                  <button type="button" class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-rose-50 hover:text-rose-700" title="Hapus" aria-label="Hapus konfigurasi" @click="removeConfig(config)">
                    <AppIcon name="trash-2" class="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!configs.length">
              <td colspan="6" class="py-8 text-center text-xs text-slate-600">Belum ada konfigurasi cetak.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </SectionCard>

    <AppDialog v-model="dialogOpen" title="Tambah Template Cetak" description="Daftarkan modul cetak baru beserta orientasi dan pihak penanda tangan." size="md">
      <form id="template-form" class="grid gap-3.5 sm:grid-cols-2" @submit.prevent="addConfig">
        <div>
          <label for="template-modul" class="form-label">Kode Modul</label>
          <input id="template-modul" v-model="form.modul" class="form-input" placeholder="Contoh: RPP" required />
        </div>
        <div>
          <label for="template-label" class="form-label">Nama Template</label>
          <input id="template-label" v-model="form.label" class="form-input" placeholder="Contoh: RPP / Modul Ajar" required />
        </div>
        <div>
          <label for="template-orientasi" class="form-label">Orientasi</label>
          <select id="template-orientasi" v-model="form.orientasi" class="form-select">
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>
        <div>
          <label for="template-kertas" class="form-label">Ukuran Kertas</label>
          <select id="template-kertas" v-model="form.kertas" class="form-select">
            <option value="A4">A4</option>
            <option value="F4">F4</option>
            <option value="Legal">Legal</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <p class="form-label">Pihak Tanda Tangan</p>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="pihak in pihakOptions"
              :key="pihak.value"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition"
              :class="form.pihak.includes(pihak.value) ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500'"
            >
              <input v-model="form.pihak" type="checkbox" :value="pihak.value" class="form-check" />
              {{ pihak.label }}
            </label>
          </div>
        </div>
        <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-600 sm:col-span-2">
          <input v-model="form.aktif" type="checkbox" class="form-check" /> Aktifkan template ini
        </label>
      </form>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="dialogOpen = false">Batal</button>
        <button type="submit" form="template-form" class="btn btn-primary">
          <AppIcon name="save" class="h-4 w-4" /> Simpan Template
        </button>
      </template>
    </AppDialog>
  </div>
</template>
