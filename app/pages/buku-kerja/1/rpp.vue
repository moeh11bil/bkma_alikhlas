<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala', 'admin'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { formatDate, todayISO } from '~/utils/format'

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const myGuruId = computed(() => user.value?.guruId ?? 1)
const myGuru = computed(() => data.value.guru.find((item) => item.id === myGuruId.value))

const rows = computed(() => {
  const source =
    role.value === 'kepala' || role.value === 'admin'
      ? data.value.rpp
      : data.value.rpp.filter((item) => item.guruId === myGuruId.value)
  return source.map((item) => ({ ...item }))
})

const stats = computed(() => {
  const uploaded = rows.value.filter((item) => item.status === 'Ada').length
  const empty = rows.value.length - uploaded
  return [
    { label: 'Total RPP', value: rows.value.length, icon: 'file-text', tone: 'emerald' as const, hint: 'rencana pertemuan' },
    { label: 'Berkas Tersedia', value: uploaded, icon: 'file-check-2', tone: 'blue' as const, hint: 'siap dicetak' },
    { label: 'Belum Diunggah', value: empty, icon: 'upload-cloud', tone: 'rose' as const, hint: 'perlu dilengkapi' },
    { label: 'Kelengkapan', value: `${rows.value.length ? Math.round((uploaded / rows.value.length) * 100) : 0}%`, icon: 'trending-up', tone: 'violet' as const, progress: rows.value.length ? Math.round((uploaded / rows.value.length) * 100) : 0 },
  ]
})

const kelasOptions = computed(() => {
  const owned = myGuru.value?.kelas ?? []
  const source = owned.length ? data.value.kelas.filter((item) => owned.includes(item.nama)) : data.value.kelas
  return source.map((item) => ({ value: item.nama, label: item.nama }))
})
const myMapelList = computed(() => {
  const ids = Array.isArray((myGuru.value as any)?.mapelIds) ? (myGuru.value as any).mapelIds.map(Number) : []
  const byIds = data.value.mapel.filter((m) => ids.includes(m.id)).map((m) => m.nama)
  if (byIds.length) return byIds
  return String(myGuru.value?.mapel || '').split(',').map((s) => s.trim()).filter(Boolean)
})
const mapelOptions = computed(() => {
  const list = myMapelList.value
  const source = list.length ? list : data.value.mapel.map((item) => item.nama)
  return source.map((nama) => ({ value: nama, label: nama }))
})

const columns = [
  { key: 'pertemuan', label: 'Pertemuan', align: 'center' as const, kind: 'number' as const, width: '8%' },
  { key: 'materi', label: 'Materi', kind: 'sub' as const, subKey: 'mapel' },
  { key: 'kelas', label: 'Kelas' },
  { key: 'file', label: 'Berkas', display: (row: Record<string, any>) => row.file || 'Belum diunggah' },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

const fields = computed(() => [
  { key: 'mapel', label: 'Mata Pelajaran', type: 'select' as const, options: mapelOptions.value, required: true },
  { key: 'kelas', label: 'Kelas', type: 'select' as const, options: kelasOptions.value, required: true },
  { key: 'pertemuan', label: 'Pertemuan Ke-', type: 'number' as const, required: true, min: 1 },
  { key: 'materi', label: 'Materi', type: 'text' as const, required: true },
  { key: 'tujuan', label: 'Tujuan Pembelajaran', type: 'textarea' as const, required: true, span: 2 as const, hint: 'Contoh: Siswa dapat menyelesaikan persamaan kuadrat dengan rumus abc.' },
  { key: 'langkahKegiatan', label: 'Langkah Kegiatan', type: 'textarea' as const, required: true, span: 2 as const, hint: 'Contoh: Apersepsi → Presentasi materi → Latihan teserta → Refleksi.' },
  { key: 'alatBaca', label: 'Alat Baca / Sumber', type: 'text' as const, hint: 'Buku paket, lembar kerja, media pembelajaran, dll.' },
  { key: 'penilaian', label: 'Teknik Penilaian', type: 'text' as const, hint: 'Tes tertulis, unjuk kerja, portofolio, dll.' },
  { key: 'refleksi', label: 'Refleksi', type: 'textarea' as const, span: 2 as const, hint: 'Catatan pelaksanaan dan perbaikan untuk pertemuan berikutnya.' },
  { key: 'file', label: 'Nama Berkas', type: 'text' as const, hidden: true },
  { key: 'tipe', label: 'Jenis Berkas', type: 'select' as const, hidden: true, options: [{ value: 'PDF', label: 'PDF' }, { value: 'DOCX', label: 'DOCX' }] },
  { key: 'ukuran', label: 'Ukuran Berkas', type: 'text' as const, hidden: true },
  { key: 'tanggal', label: 'Tanggal Unggah', type: 'date' as const, hidden: true },
  { key: 'status', label: 'Status', type: 'select' as const, options: [{ value: 'Ada', label: 'Ada' }, { value: 'Kosong', label: 'Kosong' }], required: true },
])

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'rpp', action:'update', id: row.id, payload } })
      const target = (data.value as any).rpp.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'rpp', action:'create', payload } })
    ;(data.value as any).rpp.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).rpp) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'rpp', action:'delete', id: row.id } })
    ;(data.value as any).rpp = (data.value as any).rpp.filter((item: any) => item.id !== row.id)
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
  draft.tipe = /\.docx?$/i.test(file.name) ? 'DOCX' : 'PDF'
  draft.ukuran = fileSizeLabel(file.size)
  draft.status = 'Ada'
  // Tanggal unggah selalu mengikuti waktu berkas dipilih, bukan isian manual.
  draft.tanggal = todayISO()
  toast.info('Berkas dipilih', `${file.name} · ukuran dan tanggal terisi otomatis.`)
}
</script>

<template>
  <CrudWorkspace
        :extra="{ guruId: user?.guruId ?? 1 }"
    title="Modul Ajar"
    subtitle="Rencana pelaksanaan pembelajaran yang memuat tujuan, langkah kegiatan, dan asesmen (Kurikulum Merdeka)."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="RPP"
    add-label="Tambah RPP"
    print-to="/cetak/rpp"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'kelas', label: 'Semua Kelas', options: kelasOptions },
      { key: 'status', label: 'Status Berkas', options: [{ value: 'Ada', label: 'Tersedia' }, { value: 'Kosong', label: 'Belum ada' }] },
    ]"
    :search-keys="['materi', 'file', 'kelas', 'mapel']"
    search-placeholder="Cari materi atau nama berkas…"
        :initial="{ mapel: myMapelList[0] || '', kelas: myGuru?.kelas?.[0] ?? '', pertemuan: 1, status: 'Kosong', tipe: 'PDF' }"
    form-description="Isi manual (materi, tujuan, langkah kegiatan, dll.) cukup untuk mencetak RPP. Unggah berkas PDF/DOCX opsional — nama, jenis, ukuran, dan tanggal terisi otomatis jika berkas dipilih."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div class="card flex items-start gap-3 p-4">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <AppIcon name="file-up" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">RPP dapat diisi manual atau diunggah berkas</p>
            <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
              Isi materi, tujuan, dan langkah kegiatan secara manual untuk mencetak RPP. Unggah berkas PDF/DOCX
              bersamaan jika ingin melampirkan dokumen asli. Kedua opsi dapat dipakai bersama atau terpisah.
            </p>
          </div>
        </div>
        <div class="card p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Guru pemilik</p>
          <p class="mt-1 text-sm font-semibold text-slate-800">{{ myGuru?.nama }}</p>
          <p class="text-[11px] text-slate-500">{{ myMapelList.join(', ') || myGuru?.mapel }} · {{ myGuru?.kelas?.join(', ') }}</p>
        </div>
      </div>
    </template>

    <template #form-extra="{ draft }">
      <div class="sm:col-span-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3.5">
        <label for="rpp-upload" class="flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <AppIcon name="upload-cloud" class="h-4 w-4" /> Unggah berkas RPP (PDF/DOCX) — opsional
        </label>
        <input
          id="rpp-upload"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          class="form-input mt-2 bg-white py-1.5 text-xs"
          @change="applyFile(draft, $event)"
        />
        <p class="mt-1.5 text-[10px] leading-relaxed text-emerald-700">
          Nama, jenis, ukuran, dan tanggal unggah mengikuti berkas yang dipilih. Melewati unggah tidak masalah —
          RPP tetap dapat dicetak dari isian manual di atas. Mode demo: berkas belum dikirim ke server, hanya
          metadatanya yang disimpan.
        </p>
        <dl v-if="draft.file" class="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg bg-white/80 p-2.5 text-[11px] ring-1 ring-emerald-200/70">
          <div class="col-span-2">
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Berkas</dt>
            <dd class="truncate font-medium text-slate-800">{{ draft.file }}</dd>
          </div>
          <div>
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Jenis</dt>
            <dd class="font-medium text-slate-700">{{ draft.tipe || '-' }}</dd>
          </div>
          <div>
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Ukuran</dt>
            <dd class="font-medium text-slate-700">{{ draft.ukuran || '-' }}</dd>
          </div>
          <div class="col-span-2">
            <dt class="text-[10px] uppercase tracking-wide text-slate-500">Tanggal unggah</dt>
            <dd class="font-medium text-slate-700">{{ draft.tanggal ? formatDate(draft.tanggal) : '-' }}</dd>
          </div>
        </dl>
        <button
          v-if="draft.file"
          type="button"
          class="mt-2 btn btn-ghost btn-sm text-rose-700"
          @click="draft.file = draft.tipe = draft.ukuran = draft.tanggal = draft.status = 'Kosong'"
        >
          <AppIcon name="trash-2" class="h-3.5 w-3.5" /> Hapus berkas
        </button>
      </div>
    </template>

    <template #cell-file="{ row }">
      <div class="flex items-center gap-2">
        <span
          class="grid h-7 w-7 shrink-0 place-items-center rounded-md"
          :class="row.file ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'"
        >
          <AppIcon :name="row.file ? 'file-text' : 'upload-cloud'" class="h-3.5 w-3.5" />
        </span>
        <div class="min-w-0">
          <p class="truncate text-xs font-medium text-slate-700">{{ row.file || 'Belum diunggah' }}</p>
          <p v-if="row.file" class="text-[10px] text-slate-600">{{ row.tipe }} · {{ row.ukuran }}</p>
        </div>
      </div>
    </template>

    <template #row-actions="{ row }">
      <button
        v-if="row.file"
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        title="Unduh berkas"
        aria-label="Unduh berkas"
        @click.stop="toast.info('Unduh berkas', row.file)"
      >
        <AppIcon name="download" class="h-3.5 w-3.5" />
      </button>
    </template>
  </CrudWorkspace>
</template>
