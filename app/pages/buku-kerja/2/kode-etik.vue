<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { formatDate, todayISO } from '~/utils/format'

const data = useData()
const toast = useToast()

const rows = computed(() => data.value.kodeEtik.map((item) => ({ ...item })))

const stats = computed(() => {
  const uploaded = rows.value.filter((item) => item.status === 'Diunggah').length
  return [
    { label: 'Dokumen Wajib', value: rows.value.length, icon: 'shield-check', tone: 'emerald' as const },
    { label: 'Sudah Diunggah', value: uploaded, icon: 'file-check-2', tone: 'blue' as const },
    { label: 'Belum Diunggah', value: rows.value.length - uploaded, icon: 'upload-cloud', tone: 'rose' as const },
    { label: 'Kelengkapan', value: `${rows.value.length ? Math.round((uploaded / rows.value.length) * 100) : 0}%`, icon: 'trending-up', tone: 'violet' as const, progress: rows.value.length ? Math.round((uploaded / rows.value.length) * 100) : 0 },
  ]
})

const columns = [
  { key: 'judul', label: 'Dokumen', kind: 'sub' as const, subKey: 'deskripsi' },
  { key: 'file', label: 'Berkas', display: (row: Record<string, any>) => row.file || 'Belum diunggah' },
  { key: 'updatedAt', label: 'Diperbarui', kind: 'date' as const },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

const fields = [
  { key: 'judul', label: 'Judul Dokumen', type: 'text' as const, required: true, span: 2 as const },
  { key: 'deskripsi', label: 'Deskripsi', type: 'textarea' as const, required: true, span: 2 as const },
  { key: 'file', label: 'Nama Berkas', type: 'text' as const, hidden: true },
  { key: 'jenis', label: 'Jenis Berkas', type: 'select' as const, hidden: true, options: [{ value: 'PDF', label: 'PDF' }, { value: 'DOCX', label: 'DOCX' }] },
  { key: 'updatedAt', label: 'Tanggal Diperbarui', type: 'date' as const, hidden: true },
  { key: 'status', label: 'Status', type: 'select' as const, required: true, options: [{ value: 'Diunggah', label: 'Diunggah' }, { value: 'Belum diunggah', label: 'Belum diunggah' }] },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'kodeEtik', action:'update', id: row.id, payload } })
      const target = (data.value as any).kodeEtik.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'kodeEtik', action:'create', payload } })
    ;(data.value as any).kodeEtik.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).kodeEtik) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'kodeEtik', action:'delete', id: row.id } })
    ;(data.value as any).kodeEtik = (data.value as any).kodeEtik.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

function fileSizeLabel(bytes: number) {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function applyFile(draft: Record<string, any>, event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  draft.file = file.name
  draft.jenis = /\.docx?$/i.test(file.name) ? 'DOCX' : 'PDF'
  draft.updatedAt = todayISO()
  draft.status = 'Diunggah'
  toast.info('Berkas dipilih', `${file.name} · jenis dan tanggal terisi otomatis.`)
}

const principles = [
  { icon: 'award', title: 'Beriman & Bertakwa', text: 'Menjunjung nilai keislaman dalam setiap tindakan.' },
  { icon: 'users', title: 'Humanis', text: 'Menghargai martabat dan potensi setiap peserta didik.' },
  { icon: 'shield-check', title: 'Integritas', text: 'Jujur, adil, dan bertanggung jawab dalam tugas.' },
  { icon: 'sparkles', title: 'Profesional', text: 'Meningkatkan kompetensi secara berkelanjutan.' },
]
</script>

<template>
  <CrudWorkspace
    :persist-table="'kodeEtik'"
    title="Kode Etik, Ikrar, Tatib & Pembiasaan"
    subtitle="Pedoman kode etik, ikrar guru, tata tertib, dan pembiasaan/keteladanan guru di madrasah."
    eyebrow="Buku Kerja 2 · Administrasi"
    entity="Dokumen"
    add-label="Tambah Dokumen"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'status', label: 'Status', options: [{ value: 'Diunggah', label: 'Diunggah' }, { value: 'Belum diunggah', label: 'Belum diunggah' }] }]"
    :search-keys="['judul', 'deskripsi', 'file']"
    search-placeholder="Cari dokumen kode etik…"
    :initial="{ status: 'Belum diunggah', jenis: 'PDF' }"
    form-description="Isi judul dan deskripsi dokumen kode etik secara manual. Unggah berkas PDF/DOCX opsional — nama, jenis, dan tanggal diperbarui otomatis jika berkas dipilih."
    @save="save"
    @delete="remove"
  >
    <template #actions>
      <NuxtLink
        :to="{
          name: 'cetak-modul',
          params: { modul: 'kode-etik' },
          query: {
            guruId: myGuru?.id ?? 1,
            kelas: kelasInfo?.nama ?? selectedKelas,
            semester: data.value?.pengaturan?.semester ?? 'Ganjil',
          },
        }"
        class="btn btn-outline"
      >
        <AppIcon name="printer" class="h-4 w-4" /> Cetak Kode Etik
      </NuxtLink>
    </template>
    <template #before>
      <div class="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div v-for="principle in principles" :key="principle.title" class="card p-3.5">
          <div class="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <AppIcon :name="principle.icon" class="h-4 w-4" />
          </div>
          <p class="mt-2 text-[11px] font-semibold text-slate-800">{{ principle.title }}</p>
          <p class="mt-0.5 text-[10px] leading-relaxed text-slate-500">{{ principle.text }}</p>
        </div>
      </div>
    </template>

    <template #cell-file="{ row }">
      <div class="flex items-center gap-2">
        <span class="grid h-7 w-7 shrink-0 place-items-center rounded-md" :class="row.file ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'">
          <AppIcon :name="row.file ? 'file-text' : 'upload-cloud'" class="h-3.5 w-3.5" />
        </span>
        <span class="truncate text-xs text-slate-600">{{ row.file || 'Belum diunggah' }}</span>
      </div>
    </template>
    <template #cell-updatedAt="{ value }">
      <span class="text-xs text-slate-500">{{ value ? formatDate(value) : '-' }}</span>
    </template>

    <template #row-actions="{ row, readOnly }">
      <button
        v-if="row.file"
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        title="Unduh dokumen"
        aria-label="Unduh dokumen"
        @click.stop="toast.info('Unduh dokumen', row.file)"
      >
        <AppIcon name="download" class="h-3.5 w-3.5" />
      </button>
    </template>

    <template #form-extra="{ draft }">
      <div class="sm:col-span-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3.5">
        <label for="kode-etik-upload" class="flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <AppIcon name="upload-cloud" class="h-4 w-4" /> Unggah berkas Kode Etik (PDF/DOCX) — opsional
        </label>
        <input
          id="kode-etik-upload"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          class="form-input mt-2 bg-white py-1.5 text-xs"
          @change="applyFile(draft, $event)"
        />
        <p class="mt-1.5 text-[10px] leading-relaxed text-emerald-700">
          Nama berkas, jenis, dan tanggal diperbarui otomatis mengikuti berkas yang dipilih. Melewati unggah tidak masalah —
          dokumen kode etik tetap dapat dicetak dari isian manual di atas. Mode demo: berkas belum dikirim ke server, hanya
          metadatanya yang disimpan.
        </p>
        <dl v-if="draft.file" class="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg bg-white/80 p-2.5 text-[11px] ring-1 ring-emerald-200/70">
          <div>
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Berkas</dt>
            <dd class="truncate font-medium text-slate-800">{{ draft.file }}</dd>
          </div>
          <div>
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Jenis</dt>
            <dd class="font-medium text-slate-700">{{ draft.jenis || '-' }}</dd>
          </div>
          <div class="col-span-2">
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Tanggal diperbarui</dt>
            <dd class="font-medium text-slate-700">{{ draft.updatedAt ? formatDate(draft.updatedAt) : '-' }}</dd>
          </div>
        </dl>
        <button
          v-if="draft.file"
          type="button"
          class="mt-2 btn btn-ghost btn-sm text-rose-700"
          @click="draft.file = draft.jenis = draft.updatedAt = draft.status = 'Belum diunggah'"
        >
          <AppIcon name="trash-2" class="h-3.5 w-3.5" /> Hapus berkas
        </button>
      </div>
    </template>
  </CrudWorkspace>
</template>
