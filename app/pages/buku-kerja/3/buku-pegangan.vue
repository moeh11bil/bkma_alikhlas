<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed, ref } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const toast = useToast()

const rows = computed(() => (data.value.bukuPegangan ?? []).map((item: any) => ({ ...item })))

const previewRow = ref<Record<string, any> | null>(null)
const uploading = ref(false)

const stats = computed(() => {
  const guru = rows.value.filter((item: any) => /guru/i.test(String(item.jenis))).length
  const siswa = rows.value.filter((item: any) => /siswa/i.test(String(item.jenis))).length
  const adaBerkas = rows.value.filter((item: any) => item.fileUrl).length
  return [
    { label: 'Total Buku', value: rows.value.length, icon: 'book-open', tone: 'emerald' as const },
    { label: 'Pegangan Guru', value: guru, icon: 'user', tone: 'blue' as const },
    { label: 'Pegangan Siswa', value: siswa, icon: 'users', tone: 'violet' as const },
    { label: 'Berkas Terunggah', value: adaBerkas, icon: 'file-check-2', tone: 'amber' as const },
  ]
})

const columns = [
  { key: 'judul', label: 'Judul Buku / Referensi', kind: 'sub' as const, subKey: 'pengarang' },
  { key: 'penerbit', label: 'Penerbit' },
  { key: 'tahun', label: 'Tahun', align: 'center' as const },
  { key: 'jenis', label: 'Keterangan Jenis', kind: 'badge' as const },
  { key: 'fileName', label: 'Berkas', display: (row: Record<string, any>) => row.fileName || 'Belum ada berkas' },
]

const fields = [
  { key: 'judul', label: 'Judul Buku / Kitab Referensi', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Contoh: Akidah Akhlak MA Kelas X' },
  { key: 'pengarang', label: 'Pengarang / Penyusun', type: 'text' as const, required: true, placeholder: 'Nama pengarang' },
  { key: 'penerbit', label: 'Penerbit', type: 'text' as const, required: true, placeholder: 'Nama penerbit' },
  { key: 'tahun', label: 'Tahun', type: 'text' as const, required: true, placeholder: '2026' },
  { key: 'jenis', label: 'Keterangan Jenis', type: 'select' as const, required: true, options: [
    { value: 'Buku Pegangan Guru', label: 'Buku Pegangan Guru' },
    { value: 'Buku Pegangan Siswa', label: 'Buku Pegangan Siswa' },
    { value: 'Buku Pegangan Guru & Siswa', label: 'Buku Pegangan Guru & Siswa' },
    { value: 'Modul Ajar', label: 'Modul Ajar' },
    { value: 'Referensi Lain', label: 'Referensi Lain' },
  ] },
  { key: 'fileName', label: 'Nama Berkas', type: 'text' as const, hidden: true },
  { key: 'fileUrl', label: 'URL Berkas', type: 'text' as const, hidden: true },
  { key: 'fileType', label: 'Tipe Berkas', type: 'text' as const, hidden: true },
  { key: 'fileSize', label: 'Ukuran Berkas', type: 'text' as const, hidden: true },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method: 'POST', body: { table: 'bukuPegangan', action: 'update', id: row.id, payload } })
      const list = ((data.value as any).bukuPegangan ??= [])
      const target = list.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method: 'POST', body: { table: 'bukuPegangan', action: 'create', payload } })
    ;((data.value as any).bukuPegangan ??= []).unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId(((data.value as any).bukuPegangan ?? [])) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method: 'POST', body: { table: 'bukuPegangan', action: 'delete', id: row.id } })
    ;(data.value as any).bukuPegangan = ((data.value as any).bukuPegangan || []).filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function uploadFile(draft: Record<string, any>, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const form = new FormData()
    form.append('file', file)
    const res = await $fetch<any>('/api/buku-pegangan/upload', { method: 'POST', body: form })
    draft.fileName = res.fileName
    draft.fileUrl = res.fileUrl
    draft.fileType = res.fileType
    draft.fileSize = res.fileSize
    toast.success('Berkas diunggah', `${res.fileName} (${res.fileSize})`)
  } catch (e: any) {
    toast.error('Gagal mengunggah', e?.data?.statusMessage || 'Periksa format/ukuran berkas.')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

function clearFile(draft: Record<string, any>) {
  draft.fileName = ''
  draft.fileUrl = ''
  draft.fileType = ''
  draft.fileSize = ''
}

function isPdf(row: Record<string, any>) {
  return String(row.fileType || '').toUpperCase() === 'PDF' || String(row.fileUrl || '').toLowerCase().includes('.pdf')
}
function isImage(row: Record<string, any>) {
  return ['PNG', 'JPG', 'JPEG', 'WEBP'].includes(String(row.fileType || '').toUpperCase())
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'bukuPegangan'"
    title="Daftar Buku Pegangan Guru & Siswa"
    subtitle="Inventaris buku teks utama, kitab rujukan, modul, dan referensi pembelajaran."
    eyebrow="Buku Kerja 3 · Pelaksanaan"
    entity="Buku"
    add-label="Tambah Buku"
    print-to="/cetak/buku-pegangan"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :search-keys="['judul', 'pengarang', 'penerbit', 'tahun', 'jenis', 'fileName']"
    search-placeholder="Cari judul, pengarang, atau penerbit…"
    :initial="{ tahun: '2026', jenis: 'Buku Pegangan Guru', fileName: '', fileUrl: '', fileType: '', fileSize: '' }"
    @save="save"
    @delete="remove"
  >
    <template #cell-fileName="{ row }">
      <div class="flex items-center gap-2">
        <span class="grid h-7 w-7 shrink-0 place-items-center rounded-md" :class="row.fileUrl ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
          <AppIcon :name="row.fileUrl ? 'file-text' : 'upload-cloud'" class="h-3.5 w-3.5" />
        </span>
        <div class="min-w-0">
          <p class="truncate text-xs text-slate-700">{{ row.fileName || 'Belum ada berkas' }}</p>
          <p v-if="row.fileSize" class="text-[10px] text-slate-400">{{ row.fileType }} · {{ row.fileSize }}</p>
        </div>
      </div>
    </template>

    <template #row-actions="{ row }">
      <button
        v-if="row.fileUrl"
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-emerald-700 hover:bg-emerald-50"
        title="Pratinjau buku"
        aria-label="Pratinjau buku"
        @click.stop="previewRow = row"
      >
        <AppIcon name="eye" class="h-3.5 w-3.5" />
      </button>
      <a
        v-if="row.fileUrl"
        :href="row.fileUrl"
        target="_blank"
        rel="noopener"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        title="Buka / unduh berkas"
        aria-label="Buka berkas"
        @click.stop
      >
        <AppIcon name="download" class="h-3.5 w-3.5" />
      </a>
    </template>

    <template #form-extra="{ draft }">
      <div class="sm:col-span-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3.5">
        <label for="buku-upload" class="flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <AppIcon name="upload-cloud" class="h-4 w-4" /> Unggah berkas buku (PDF/gambar) — opsional
        </label>
        <input
          id="buku-upload"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
          class="form-input mt-2 bg-white py-1.5 text-xs"
          :disabled="uploading"
          @change="uploadFile(draft, $event)"
        />
        <p class="mt-1.5 text-[10px] leading-relaxed text-emerald-700">
          Berkas akan disimpan ke server dan bisa dipratinjau. Format: PDF/PNG/JPG/WebP, maks. 15 MB.
        </p>
        <p v-if="uploading" class="mt-2 text-[11px] font-medium text-emerald-700">Mengunggah berkas…</p>

        <dl v-if="draft.fileUrl" class="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg bg-white/80 p-2.5 text-[11px] ring-1 ring-emerald-200/70">
          <div class="col-span-2">
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Berkas</dt>
            <dd class="truncate font-medium text-slate-800">{{ draft.fileName }}</dd>
          </div>
          <div>
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Jenis</dt>
            <dd class="font-medium text-slate-700">{{ draft.fileType || '-' }}</dd>
          </div>
          <div>
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Ukuran</dt>
            <dd class="font-medium text-slate-700">{{ draft.fileSize || '-' }}</dd>
          </div>
        </dl>

        <div v-if="draft.fileUrl" class="mt-2 flex flex-wrap gap-2">
          <button type="button" class="btn btn-outline btn-sm" @click="previewRow = { ...draft }">
            <AppIcon name="eye" class="h-3.5 w-3.5" /> Pratinjau
          </button>
          <button type="button" class="btn btn-ghost btn-sm text-rose-700" @click="clearFile(draft)">
            <AppIcon name="trash-2" class="h-3.5 w-3.5" /> Hapus berkas
          </button>
        </div>
      </div>
    </template>

    <template #after>
      <div v-if="previewRow" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau buku" @click.self="previewRow = null">
        <div class="flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div class="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-slate-900">{{ previewRow.judul || previewRow.fileName || 'Pratinjau Buku' }}</p>
              <p class="truncate text-[11px] text-slate-500">{{ previewRow.fileName }} <span v-if="previewRow.fileSize">· {{ previewRow.fileSize }}</span></p>
            </div>
            <div class="flex items-center gap-2">
              <a :href="previewRow.fileUrl" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                <AppIcon name="download" class="h-3.5 w-3.5" /> Buka
              </a>
              <button type="button" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Tutup pratinjau" @click="previewRow = null">
                <AppIcon name="x" class="h-4 w-4" />
              </button>
            </div>
          </div>
          <div class="flex-1 bg-slate-100">
            <iframe v-if="isPdf(previewRow)" :src="previewRow.fileUrl" class="h-full w-full" title="Pratinjau buku PDF"></iframe>
            <div v-else-if="isImage(previewRow)" class="flex h-full items-center justify-center overflow-auto p-4">
              <img :src="previewRow.fileUrl" :alt="previewRow.judul || 'Pratinjau buku'" class="max-h-full max-w-full rounded-lg object-contain shadow" />
            </div>
            <div v-else class="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-600">
              <AppIcon name="file-text" class="h-10 w-10 text-slate-400" />
              <p class="text-sm">Pratinjau tidak tersedia untuk tipe berkas ini.</p>
              <a :href="previewRow.fileUrl" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Buka berkas</a>
            </div>
          </div>
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
