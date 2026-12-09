<script setup lang="ts">
import { computed, ref } from 'vue'
import { nextId } from '~/composables/useData'
import { initials } from '~/utils/format'
import { roleLabels, type Role } from '~/utils/navigation'

definePageMeta({ roles: ['admin'] })

const data = useData()
const toast = useToast()
const { ask } = useConfirm()
const { user: currentUser, impersonate, syncUser } = useAuth()

const roleOptions = (Object.keys(roleLabels) as Role[]).map((value) => ({
  value,
  label: roleLabels[value],
}))

const rows = computed(() =>
  data.value.users.map((item) => ({
    ...item,
    roleLabel: roleLabels[item.role as Role] ?? item.role,
    guruNama: item.guruId
      ? data.value.guru.find((guru) => guru.id === item.guruId)?.nama ?? '-'
      : 'Tidak terhubung',
  }))
)

const guruOptions = computed(() => [
  { value: '', label: 'Tidak terhubung ke guru' },
  ...data.value.guru.map((item) => ({ value: item.id, label: `${item.nama} - ${item.mapel}` })),
])

const stats = computed(() => {
  const aktif = data.value.users.filter((item) => item.status === 'Aktif').length
  const guruAccounts = data.value.users.filter((item) => item.role === 'guru' || item.role === 'wali_kelas').length
  const ttdReady = data.value.users.filter((item) => !!item.ttd).length
  return [
    { label: 'Total Akun', value: data.value.users.length, icon: 'key-round', tone: 'emerald' as const, hint: 'pengguna aplikasi' },
    { label: 'Akun Aktif', value: aktif, icon: 'user-check', tone: 'blue' as const, hint: 'dapat masuk' },
    { label: 'Akun Guru', value: guruAccounts, icon: 'users', tone: 'violet' as const, hint: 'guru & wali kelas' },
    { label: 'TTD Siap', value: ttdReady, icon: 'signature', tone: 'amber' as const, hint: 'tanda tangan tersimpan' },
  ]
})

const fields = computed(() => [
  { key: 'nama', label: 'Nama Lengkap', type: 'text' as const, required: true, span: 2 as const },
  { key: 'email', label: 'Email Login', type: 'email' as const, required: true },
  { key: 'password', label: 'Kata Sandi', type: 'password' as const, required: true, hint: 'Minimal 6 karakter. Bagikan hanya kepada pemilik akun.' },
  { key: 'role', label: 'Peran / Hak Akses', type: 'select' as const, required: true, options: roleOptions },
  { key: 'status', label: 'Status Akun', type: 'select' as const, required: true, options: [
    { value: 'Aktif', label: 'Aktif' },
    { value: 'Nonaktif', label: 'Nonaktif' },
  ] },
  { key: 'guruId', label: 'Terhubung ke Guru', type: 'select' as const, options: guruOptions.value, span: 2 as const, hint: 'Diperlukan agar dokumen dan tanda tangan terhubung ke data guru.' },
  { key: 'nip', label: 'NIP', type: 'text' as const },
  { key: 'jabatan', label: 'Jabatan', type: 'text' as const },
])

const columns = [
  { key: 'nama', label: 'Pengguna' },
  { key: 'roleLabel', label: 'Peran' },
  { key: 'guruNama', label: 'Terhubung Guru' },
  { key: 'lastLogin', label: 'Login Terakhir' },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  const patch: any = {
    nama: payload.nama,
    email: String(payload.email).toLowerCase(),
    role: payload.role,
    status: payload.status,
    guruId: Number(payload.guruId) || null,
    nip: payload.nip || '',
    jabatan: payload.jabatan || roleLabels[payload.role as Role],
    avatar: initials(payload.nama),
  }
  if (payload.password) patch.password = payload.password
  try {
    if (row) {
      const res = await $fetch<any>('/api/admin/user', { method:'POST', body:{ action:'update', id: row.id, payload: patch } })
      const target = data.value.users.find((item) => item.id === row.id)
      if (target && res?.user) Object.assign(target, res.user)
      toast.success('Akun diperbarui', `${payload.nama} · ${roleLabels[payload.role as Role]}`)
      return
    }
    const res = await $fetch<any>('/api/admin/user', { method:'POST', body:{ action:'create', payload: { ...patch, password: payload.password || 'demo123' } } })
    if (res?.user) data.value.users.push(res.user)
    toast.success('Akun ditambahkan', `${payload.email} dapat langsung digunakan untuk masuk.`)
  } catch (e:any) {
    toast.error('Gagal menyimpan akun', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  if (row.id === 1) {
    toast.error('Tidak dapat menghapus akun utama', 'Akun demo guru utama dilindungi.')
    return
  }
  const confirmed = await ask({ title: 'Hapus akun?', message: `Akun ${row.nama} akan dihapus.`, confirmLabel: 'Hapus' })
  if (!confirmed) return
  try {
    await $fetch('/api/admin/user', { method:'POST', body:{ action:'delete', id: row.id } })
    data.value.users = data.value.users.filter((item) => item.id !== row.id)
    toast.success('Akun dihapus', row.nama)
  } catch (e:any) {
    toast.error('Gagal menghapus akun', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function toggleStatus(row: Record<string, any>) {
  const confirmed = await ask({
    title: row.status === 'Aktif' ? 'Nonaktifkan akun?' : 'Aktifkan akun?',
    message: `${row.nama} akan ${row.status === 'Aktif' ? 'kehilangan' : 'kembali mendapatkan'} akses masuk ke aplikasi.`,
    confirmLabel: row.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan',
    tone: row.status === 'Aktif' ? 'danger' : 'primary',
  })
  if (!confirmed) return
  try {
    const res = await $fetch<any>('/api/admin/user', { method:'POST', body:{ action:'toggle-status', id: row.id } })
    const target = data.value.users.find((item) => item.id === row.id)
    if (target && res?.user) Object.assign(target, res.user)
    toast.success('Status akun diperbarui', `${row.nama} kini ${(res?.user?.status || '').toLowerCase()}.`)
  } catch (e:any) {
    toast.error('Gagal memperbarui status', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function resetPassword(row: Record<string, any>) {
  const confirmed = await ask({
    title: 'Reset kata sandi?',
    message: `Kata sandi ${row.nama} akan direset menjadi demo123. Sampaikan kata sandi baru kepada pemilik akun.`,
    confirmLabel: 'Reset Sandi',
  })
  if (!confirmed) return
  try {
    await $fetch('/api/admin/user', { method:'POST', body:{ action:'reset-password', id: row.id, payload: { password: 'demo123' } } })
    toast.success('Kata sandi direset', `Kata sandi ${row.nama} direset menjadi demo123.`)
  } catch (e:any) {
    toast.error('Gagal reset kata sandi', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const ttdOpen = ref(false)
const ttdTarget = ref<Record<string, any> | null>(null)
const ttdPending = ref<string | null>(null)
const ttdBusy = ref(false)

function openTtd(row: Record<string, any>) {
  ttdTarget.value = row
  ttdPending.value = null
  ttdOpen.value = true
}

function onTtdChange(value: string | null) {
  ttdPending.value = value
}

async function saveTtd() {
  if (!ttdTarget.value || !ttdPending.value) {
    toast.info('Belum ada tanda tangan', 'Gambar atau unggah TTD terlebih dahulu.')
    return
  }
  ttdBusy.value = true
  try {
    const res = await $fetch<any>('/api/admin/ttd', {
      method: 'POST',
      body: { userId: ttdTarget.value.id, gambarUrl: ttdPending.value },
    })
    if (res?.user) syncUser(res.user)
    toast.success(
      'TTD tersimpan',
      `Tanda tangan ${ttdTarget.value.nama} akan dipakai pada dokumen cetak berikutnya.`
    )
    ttdOpen.value = false
  } catch (e: any) {
    toast.error('Gagal menyimpan TTD', e?.data?.statusMessage || 'Periksa koneksi server.')
  } finally {
    ttdBusy.value = false
  }
}

async function removeTtd() {
  if (!ttdTarget.value) return
  const confirmed = await ask({
    title: 'Hapus tanda tangan?',
    message: `TTD milik ${ttdTarget.value.nama} akan dihapus dari seluruh dokumen cetak.`,
    confirmLabel: 'Hapus TTD',
  })
  if (!confirmed) return
  ttdBusy.value = true
  try {
    const res = await $fetch<any>('/api/admin/ttd', {
      method: 'POST',
      body: { userId: ttdTarget.value.id, gambarUrl: null },
    })
    if (res?.user) syncUser(res.user)
    ttdOpen.value = false
    toast.success('TTD dihapus', `Tanda tangan ${ttdTarget.value.nama} telah dihapus.`)
  } catch (e: any) {
    toast.error('Gagal menghapus TTD', e?.data?.statusMessage || 'Periksa koneksi server.')
  } finally {
    ttdBusy.value = false
  }
}

const importOpen = ref(false)
const csvText = ref('')
const csvError = ref('')
const csvImported = ref(0)

async function impersonateAccount(row: Record<string, any>) {
  if (row.id === currentUser.value?.id) {
    toast.error('Tidak dapat masuk ke akun sendiri', 'Gunakan akun admin lain atau akun pengguna yang dituju.')
    return
  }
  if (row.status !== 'Aktif') {
    toast.error('Akun tidak aktif', 'Aktifkan akun terlebih dahulu sebelum masuk ke dalamnya.')
    return
  }
  const confirmed = await ask({
    title: 'Masuk sebagai akun ini?',
    message: `Anda akan masuk sebagai ${row.nama} (${row.roleLabel}) tanpa kata sandi. Sesi admin tetap tersimpan dan dapat dilanjutkan lewat tombol “Kembali ke akun admin”.`,
    confirmLabel: 'Masuk Sekarang',
    tone: 'primary',
  })
  if (!confirmed) return

  const target = await impersonate(row.id)
  if (target) {
    toast.success('Berhasil masuk ke akun lain', `Sekarang Anda masuk sebagai ${target.nama}.`)
  } else {
    toast.error('Gagal masuk ke akun', 'Periksa koneksi server atau status akun tujuan.')
  }
}

const csvSample = `nama,email,password,role,nipeg
Ahmad Fauzi,ahmad.fauzi@alikhlas.sch.id,guru123,guru,199003052015021002
Nur Hidayah,nur.hidayah@alikhlas.sch.id,guru123,guru,`

function openImport() {
  csvText.value = ''
  csvError.value = ''
  csvImported.value = 0
  importOpen.value = true
}

function readCsvFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    csvText.value = String(reader.result || '')
    csvError.value = ''
  }
  reader.readAsText(file)
}

async function importCsv() {
  csvError.value = ''
  const lines = csvText.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 2) {
    csvError.value = 'Tempelkan minimal satu baris data setelah baris judul.'
    return
  }
  const headers = lines[0].split(',').map((item) => item.trim().toLowerCase())
  const required = ['nama', 'email', 'password', 'role']
  if (required.some((key) => !headers.includes(key))) {
    csvError.value = 'Baris judul wajib memuat kolom: nama, email, password, role.'
    return
  }
  const rolesByLabel = new Map(roleOptions.map((item) => [item.label.toLowerCase(), item.value]))
  let added = 0
  for (const line of lines.slice(1)) {
    const cells = line.split(',').map((item) => item.trim())
    const record: Record<string, string> = {}
    headers.forEach((header, index) => { record[header] = cells[index] ?? '' })
    const email = record.email?.toLowerCase()
    const role = rolesByLabel.get(record.role?.toLowerCase()) ?? record.role?.toLowerCase()
    if (!record.nama || !email || !record.password || !role) continue
    if (!roleOptions.some((item) => item.value === role)) continue
    if (data.value.users.some((item) => item.email.toLowerCase() === email)) continue
    const nip = record.nip || record.nipeg || ''
    const guru = data.value.guru.find((item) => item.nip === nip)
    try {
      const res = await $fetch<any>('/api/admin/user', { method:'POST', body:{ action:'create', payload: { nama: record.nama, email, password: record.password, role, status:'Aktif', guruId: guru?.id ?? null, nip } } })
      if (res?.user) data.value.users.push(res.user)
      added += 1
    } catch (e:any) {
      // skip duplicate/invalid row, continue others
    }
  }
  if (!added) {
    csvError.value = 'Tidak ada baris baru yang dapat diimpor. Periksa duplikasi email dan nilai peran.'
    return
  }
  csvImported.value = added
  toast.success(`${added} akun diimpor`, 'Akun baru dapat langsung digunakan untuk masuk.')
  importOpen.value = false
}
</script>

<template>
  <CrudWorkspace
    title="Akun Pengguna"
    subtitle="Kelola akses masuk, peran, dan tautan akun ke data guru. Peran menentukan menu dan data yang dapat diakses."
    eyebrow="Administrasi · Keamanan Akses"
    entity="Akun"
    add-label="Tambah Akun"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'role', label: 'Semua Peran', options: roleOptions },
      { key: 'status', label: 'Semua Status', options: [
        { value: 'Aktif', label: 'Aktif' },
        { value: 'Nonaktif', label: 'Nonaktif' },
      ] },
    ]"
    :search-keys="['nama', 'email', 'nip', 'jabatan', 'roleLabel', 'guruNama']"
    search-placeholder="Cari nama, email, atau peran…"
    :initial="{ role: 'guru', status: 'Aktif', guruId: '', password: 'guru123' }"
    form-description="Gunakan kata sandi kuat dan unik. Perubahan peran langsung berlaku pada sesi pengguna terkait."
    @save="save"
    @delete="remove"
  >
    <template #actions>
      <button type="button" class="btn btn-outline" @click="openImport">
        <AppIcon name="upload-cloud" class="h-4 w-4" /> Import CSV
      </button>
    </template>
    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div class="card flex items-start gap-3 p-4">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <AppIcon name="shield-check" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">Empat peran, data terpisah</p>
            <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
              Guru mengelola buku kerja pribadi, wali kelas memegang pembinaan kelas, kepala madrasah
              memantau dan menyetujui, admin mengelola master data. Pastikan tautan guru benar agar
              data tidak tertukar.
            </p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <span v-for="role in roleOptions" :key="role.value" class="badge badge-slate text-[10px]">{{ role.label }}</span>
            </div>
          </div>
        </div>
        <div class="card p-4">
          <p class="text-xs font-semibold text-slate-800">Akun demo</p>
          <ul class="mt-2 space-y-1.5 text-[11px] text-slate-500">
            <li class="flex justify-between gap-2"><span>Guru</span><code class="text-slate-700">guru123</code></li>
            <li class="flex justify-between gap-2"><span>Wali Kelas</span><code class="text-slate-700">wali123</code></li>
            <li class="flex justify-between gap-2"><span>Kepala</span><code class="text-slate-700">kepala123</code></li>
            <li class="flex justify-between gap-2"><span>Admin</span><code class="text-slate-700">admin123</code></li>
          </ul>
          <p class="mt-3 flex items-start gap-1.5 border-t border-slate-100 pt-2 text-[10px] leading-relaxed text-slate-600">
            <AppIcon name="user-check" class="mt-0.5 h-3 w-3 shrink-0 text-emerald-700" />
            <span>Gunakan ikon ini di kolom Aksi untuk masuk sebagai akun tersebut tanpa kata sandi.</span>
          </p>
        </div>
      </div>
    </template>

    <template #cell-nama="{ row }">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-700 to-emerald-800 text-[10px] font-bold text-white">
          {{ row.avatar }}
        </span>
        <div class="min-w-0">
          <p class="truncate font-medium text-slate-700">{{ row.nama }}</p>
          <p class="truncate text-[10px] text-slate-600">{{ row.email }}</p>
        </div>
      </div>
    </template>
    <template #cell-roleLabel="{ row }">
      <span class="badge" :class="row.role === 'kepala' ? 'badge-green' : row.role === 'admin' ? 'badge-rose' : row.role === 'wali_kelas' ? 'badge-blue' : 'badge-slate'">
        {{ row.roleLabel }}
      </span>
    </template>
    <template #cell-guruNama="{ row }">
      <p class="text-[11px] text-slate-600">{{ row.guruNama }}</p>
      <p v-if="row.ttd" class="text-[10px] text-emerald-700">TTD tersedia</p>
      <p v-else class="text-[10px] text-slate-600">TTD belum ada</p>
    </template>
    <template #cell-lastLogin="{ value }">
      <span class="font-mono text-[10px] text-slate-500">{{ value }}</span>
    </template>
    <template #row-actions="{ row }">
      <button
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
        title="Atur tanda tangan"
        aria-label="Atur tanda tangan pengguna"
        @click.stop="openTtd(row)"
      >
        <AppIcon name="signature" class="h-3.5 w-3.5" />
      </button>
      <button
        v-if="row.id !== currentUser?.id"
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-900"
        title="Masuk sebagai akun ini"
        aria-label="Masuk sebagai akun ini"
        :disabled="row.status !== 'Aktif'"
        @click.stop="impersonateAccount(row)"
      >
        <AppIcon name="user-check" class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
        title="Reset kata sandi"
        aria-label="Reset kata sandi"
        @click.stop="resetPassword(row)"
      >
        <AppIcon name="refresh-cw" class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        class="grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-amber-50 hover:text-amber-700"
        :title="row.status === 'Aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun'"
        :aria-label="row.status === 'Aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun'"
        @click.stop="toggleStatus(row)"
      >
        <AppIcon :name="row.status === 'Aktif' ? 'lock' : 'badge-check'" class="h-3.5 w-3.5" />
      </button>
    </template>

    <template #after>
      <AppDialog
        v-model="importOpen"
        title="Import Akun dari CSV"
        description="Tambahkan banyak akun sekaligus. Kolom wajib: nama, email, password, role. Kolom opsional: nip."
        size="lg"
      >
        <div class="space-y-3">
          <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p class="text-[11px] font-semibold text-slate-600">Format baris judul</p>
            <code class="mt-1 block overflow-x-auto text-[10px] text-slate-500">nama,email,password,role,nip</code>
            <p class="mt-1 text-[10px] text-slate-600">
              Peran yang diterima: guru, wali_kelas, kepala, admin. NIP dipakai untuk menautkan akun ke data guru.
            </p>
          </div>
          <div>
            <label for="csv-file" class="form-label">Berkas CSV</label>
            <input id="csv-file" type="file" accept=".csv,text/csv" class="form-input py-1.5 text-xs" @change="readCsvFile" />
          </div>
          <div>
            <label for="csv-text" class="form-label">Atau tempel data CSV</label>
            <textarea
              id="csv-text"
              v-model="csvText"
              class="form-textarea font-mono text-[11px]"
              rows="7"
              :placeholder="csvSample"
              spellcheck="false"
            />
          </div>
          <p v-if="csvError" class="flex items-start gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
            <AppIcon name="triangle-alert" class="mt-0.5 h-3.5 w-3.5 shrink-0" /> {{ csvError }}
          </p>
          <p v-if="csvImported" class="text-[11px] text-emerald-700">{{ csvImported }} akun berhasil diimpor.</p>
        </div>
        <template #footer>
          <button type="button" class="btn btn-ghost" @click="importOpen = false">Batal</button>
          <button type="button" class="btn btn-primary" @click="importCsv">
            <AppIcon name="upload-cloud" class="h-4 w-4" /> Import Akun
          </button>
        </template>
      </AppDialog>

      <AppDialog
        v-model="ttdOpen"
        title="Atur Tanda Tangan Pengguna"
        :description="ttdTarget ? `${ttdTarget.nama} · ${ttdTarget.roleLabel}` : ''"
        size="lg"
      >
        <div class="space-y-3">
          <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-xs font-semibold text-slate-700">{{ ttdTarget?.nama }}</p>
                <p class="text-[10px] text-slate-600">{{ ttdTarget?.email }}</p>
              </div>
              <StatusBadge :status="ttdTarget?.ttd ? 'Aktif' : 'Kosong'" />
            </div>
            <img
              v-if="ttdTarget?.ttd"
              :src="ttdTarget.ttd"
              alt="Tanda tangan tersimpan"
              class="mx-auto mt-2 h-20 max-w-full object-contain"
            />
            <p v-else class="mt-2 text-[11px] text-slate-600">
              Belum ada TTD tersimpan. Gambar atau unggah tanda tangan di bawah.
            </p>
          </div>

          <SignaturePad :key="ttdTarget?.id" :height="170" @change="onTtdChange" />

          <p class="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-700">
            <AppIcon name="info" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
            TTD ini akan dipakai khusus untuk nama <strong>{{ ttdTarget?.nama }}</strong> pada dokumen cetak.
            TTD pengguna lain tidak berubah.
          </p>
        </div>
        <template #footer>
          <button type="button" class="btn btn-ghost" @click="ttdOpen = false">Batal</button>
          <button
            v-if="ttdTarget?.ttd"
            type="button"
            class="btn btn-danger"
            :disabled="ttdBusy"
            @click="removeTtd"
          >
            <AppIcon name="trash-2" class="h-4 w-4" /> Hapus TTD
          </button>
          <button type="button" class="btn btn-primary" :disabled="!ttdPending || ttdBusy" @click="saveTtd">
            <AppIcon name="save" class="h-4 w-4" /> {{ ttdBusy ? 'Menyimpan…' : 'Simpan TTD' }}
          </button>
        </template>
      </AppDialog>
    </template>
  </CrudWorkspace>
</template>
