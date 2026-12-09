<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { nextId } from '~/composables/useData'
import { initials } from '~/utils/format'
import { roleLabels } from '~/utils/navigation'

definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala', 'admin'] })

const data = useData()
const { user, role, updateUser, syncUser } = useAuth()
const toast = useToast()
const { ask } = useConfirm()

const active = ref('profil')
const tabs = [
  { value: 'profil', label: 'Identitas', icon: 'user' },
  { value: 'ttd', label: 'Tanda Tangan', icon: 'signature' },
  { value: 'keamanan', label: 'Keamanan', icon: 'lock' },
  { value: 'audit', label: 'Jejak TTD', icon: 'history' },
]

const profile = reactive({
  nama: user.value?.nama ?? '',
  email: user.value?.email ?? '',
  nip: user.value?.nip ?? '',
  nuptk: (user.value as any)?.nuptk ?? '',
  jabatan: user.value?.jabatan ?? '',
})

const nomorIdentitas = computed(() => {
  const nip = user.value?.nip?.trim()
  const nuptk = String((user.value as any)?.nuptk ?? '').trim()
  if (nip) return { label: 'NIP', value: nip }
  if (nuptk) return { label: 'NUPTK', value: nuptk }
  return { label: 'NIP / NUPTK', value: '-' }
})

function nowText() {
  return new Date().toISOString().slice(0, 16).replace('T', ' ')
}

async function logAudit(aksi: string) {
  if (!user.value) return
  try { await $fetch('/api/audit-ttd', { method:'POST', body:{ modul:'PROFIL', aksi } }) } catch {}
  data.value.ttdAudit.unshift({
    id: nextId(data.value.ttdAudit),
    userId: user.value.id,
    nama: user.value.nama,
    waktu: nowText(),
    modul: 'PROFIL',
    aksi,
  })
}

async function saveProfile() {
  if (!profile.nama.trim() || !profile.email.trim()) {
    toast.error('Data belum lengkap', 'Nama dan email wajib diisi.')
    return
  }
  try {
    await updateUser({
      nama: profile.nama.trim(),
      email: profile.email.trim(),
      nip: profile.nip.trim(),
      nuptk: profile.nuptk.trim(),
      jabatan: profile.jabatan.trim(),
      avatar: initials(profile.nama),
    })
    toast.success('Profil diperbarui', 'Perubahan identitas dipakai pada dokumen cetak berikutnya.')
  } catch (e: any) {
    toast.error('Gagal menyimpan profil', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const signaturePad = ref<{ clear: () => void } | null>(null)
const pendingTtd = ref<string | null>(null)
const signatureTouched = ref(false)

function onSignatureChange(value: string | null) {
  pendingTtd.value = value
  signatureTouched.value = true
}

async function saveSignature() {
  if (!pendingTtd.value) {
    toast.info('Belum ada tanda tangan', 'Gambar atau unggah tanda tangan terlebih dahulu.')
    return
  }
  try {
    const res = await $fetch<any>('/api/ttd', { method: 'PUT', body: { gambarUrl: pendingTtd.value } })
    if (res?.user) user.value = res.user
    if (res?.user) syncUser(res.user)
    // audit dicatat server
    toast.success('Tanda tangan tersimpan', 'TTD akan disisipkan otomatis pada seluruh dokumen cetak.')
    pendingTtd.value = null
    signatureTouched.value = false
    signaturePad.value?.clear()
  } catch (e: any) {
    toast.error('Gagal menyimpan TTD', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function removeSignature() {
  const confirmed = await ask({
    title: 'Hapus tanda tangan?',
    message: 'Dokumen yang dicetak setelah ini tidak akan menampilkan tanda tangan Anda sampai TTD diunggah kembali.',
    confirmLabel: 'Hapus TTD',
  })
  if (!confirmed) return
  try {
    const res = await $fetch<any>('/api/ttd', { method: 'DELETE' })
    if (res?.user) user.value = res.user
    if (res?.user) syncUser(res.user)
    // audit dicatat server
    pendingTtd.value = null
    signatureTouched.value = false
    signaturePad.value?.clear()
    toast.success('Tanda tangan dihapus', 'Anda dapat menggambar atau mengunggah TTD baru kapan saja.')
  } catch (e: any) {
    toast.error('Gagal menghapus TTD', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

const password = reactive({ lama: '', baru: '', ulang: '' })

async function savePassword() {
  if (!user.value) return
  if (password.baru.length < 6) {
    toast.error('Kata sandi terlalu pendek', 'Gunakan minimal 6 karakter.')
    return
  }
  if (password.baru !== password.ulang) {
    toast.error('Konfirmasi tidak cocok', 'Ulangi penulisan kata sandi baru dengan benar.')
    return
  }
  try {
    await $fetch('/api/profile', { method: 'PUT', body: { currentPassword: password.lama, newPassword: password.baru } })
    await logAudit('Ubah Kata Sandi')
    password.lama = ''
    password.baru = ''
    password.ulang = ''
    toast.success('Kata sandi diperbarui', 'Gunakan kata sandi baru pada login berikutnya.')
  } catch (e: any) {
    toast.error('Gagal memperbarui kata sandi', e?.data?.statusMessage || 'Periksa kata sandi saat ini.')
  }
}

const showAllAudit = role.value === 'admin' || role.value === 'kepala'
const auditScope = ref<'mine' | 'all'>('mine')
const auditRows = computed(() => {
  const rows = data.value.ttdAudit
  const filtered = showAllAudit && auditScope.value === 'all'
    ? rows
    : rows.filter((item) => item.userId === user.value?.id)
  return [...filtered].sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))
})

const stats = computed(() => [
  {
    label: 'Peran Akun',
    value: role.value ? roleLabels[role.value] : '-',
    icon: 'shield-check',
    tone: 'emerald' as const,
    hint: user.value?.status,
  },
  {
    label: 'Status TTD',
    value: user.value?.ttd ? 'Aktif' : 'Belum ada',
    icon: 'signature',
    tone: user.value?.ttd ? ('blue' as const) : ('amber' as const),
    hint: user.value?.ttdUpdatedAt ?? 'silakan unggah',
  },
  {
    label: 'Login Terakhir',
    value: user.value?.lastLogin ?? '-',
    icon: 'clock',
    tone: 'violet' as const,
    hint: 'perangkat ini',
  },
  {
    label: 'Jejak TTD',
    value: data.value.ttdAudit.filter((item) => item.userId === user.value?.id).length,
    icon: 'history',
    tone: 'amber' as const,
    hint: 'aktivitas tercatat',
  },
])

const linkedGuru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))
const myKelas = computed(() =>
  linkedGuru.value
    ? data.value.kelas.filter((item) => item.waliId === linkedGuru.value?.id).map((item) => item.nama)
    : []
)
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Profil & Tanda Tangan"
      subtitle="Kelola identitas akun, tanda tangan elektronik, keamanan, dan jejak penggunaan TTD pada dokumen."
      eyebrow="Akun Pengguna"
    >
      <template #actions>
        <NuxtLink to="/cetak" class="btn btn-outline">
          <AppIcon name="printer" class="h-4 w-4" /> Pusat Cetak
        </NuxtLink>
        <button v-if="active === 'profil'" type="button" class="btn btn-primary" @click="saveProfile">
          <AppIcon name="save" class="h-4 w-4" /> Simpan Profil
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

    <div class="grid gap-4 xl:grid-cols-[1fr_1.9fr]">
      <div class="space-y-4">
        <section class="card min-w-0 overflow-hidden">
          <div class="relative bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-700 px-5 pb-6 pt-6 text-white">
            <div class="absolute inset-0 opacity-30" aria-hidden="true">
              <div class="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-300/40 blur-2xl" />
              <div class="absolute -bottom-10 -left-6 h-28 w-28 rounded-full bg-emerald-200/30 blur-2xl" />
            </div>
            <div class="relative flex items-center gap-3.5">
              <span class="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-xl font-bold ring-2 ring-white/30 backdrop-blur">
                {{ user?.avatar }}
              </span>
              <div class="min-w-0">
                <p class="break-words text-base font-bold leading-snug">{{ user?.nama }}</p>
                <p class="mt-0.5 text-[11px] text-emerald-100">{{ user?.jabatan }}</p>
                <span class="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold ring-1 ring-white/20">
                  <AppIcon name="badge-check" class="h-3 w-3" /> {{ role ? roleLabels[role] : '' }}
                </span>
              </div>
            </div>
          </div>
          <div class="mt-3 px-5 pb-5">
            <div class="rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm">
              <dl class="space-y-2.5 text-[11px]">
                <div class="flex items-start justify-between gap-3">
                  <dt class="shrink-0 text-slate-600">Email</dt>
                  <dd class="break-words text-right font-medium text-slate-700 [overflow-wrap:anywhere]">{{ user?.email }}</dd>
                </div>
                <div class="flex items-start justify-between gap-3">
                  <dt class="shrink-0 text-slate-600">{{ nomorIdentitas.label }}</dt>
                  <dd class="font-mono text-right text-slate-700">{{ nomorIdentitas.value }}</dd>
                </div>
                <div class="flex items-start justify-between gap-3">
                  <dt class="shrink-0 text-slate-600">Guru Tertaut</dt>
                  <dd class="text-right font-medium text-slate-700">{{ linkedGuru?.nama ?? 'Tidak tertaut' }}</dd>
                </div>
                <div class="flex items-start justify-between gap-3">
                  <dt class="shrink-0 text-slate-600">Kelas Binaan</dt>
                  <dd class="text-right font-medium text-slate-700">{{ myKelas.length ? myKelas.join(', ') : '-' }}</dd>
                </div>
                <div class="flex items-start justify-between gap-3">
                  <dt class="shrink-0 text-slate-600">Status</dt>
                  <dd><StatusBadge :status="user?.status ?? 'Aktif'" /></dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <SectionCard title="Status Tanda Tangan" icon="signature">
          <div class="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-3">
            <img
              v-if="user?.ttd"
              :src="user.ttd"
              alt="Tanda tangan tersimpan"
              class="mx-auto h-20 max-w-full object-contain"
            />
            <div v-else class="grid h-20 place-items-center text-center text-[11px] text-slate-600">
              Belum ada tanda tangan tersimpan
            </div>
          </div>
          <p class="mt-2 text-center text-[10px] text-slate-600">
            Diperbarui {{ user?.ttdUpdatedAt || '-' }}
          </p>
          <div class="mt-3 grid grid-cols-2 gap-2">
            <button type="button" class="btn btn-outline btn-sm" @click="active = 'ttd'">
              <AppIcon name="pen-tool" class="h-3.5 w-3.5" /> Kelola
            </button>
            <NuxtLink to="/cetak" class="btn btn-ghost btn-sm">
              <AppIcon name="printer" class="h-3.5 w-3.5" /> Uji Cetak
            </NuxtLink>
          </div>
        </SectionCard>
      </div>

      <div class="space-y-4">
        <div class="card flex flex-wrap items-center justify-between gap-2 p-3">
          <AppTabs v-model="active" :tabs="tabs" label="Bagian profil" />
          <span class="hidden text-[11px] text-slate-600 sm:block">Akun #{{ user?.id }} / {{ user?.email }}</span>
        </div>

        <SectionCard v-if="active === 'profil'" title="Identitas Akun" subtitle="Perubahan berlaku pada dokumen dan tampilan aplikasi" icon="user">
          <form id="profile-form" class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveProfile">
            <div class="sm:col-span-2">
              <label for="profil-nama" class="form-label">Nama Lengkap & Gelar</label>
              <input id="profil-nama" v-model="profile.nama" class="form-input" required />
              <p class="form-hint">Nama ini tercetak pada blok tanda tangan dokumen.</p>
            </div>
            <div class="sm:col-span-2">
              <label for="profil-email" class="form-label">Email</label>
              <input id="profil-email" v-model="profile.email" type="email" class="form-input" required />
            </div>
            <div :class="user?.guruId ? '' : 'sm:col-span-2'">
              <label for="profil-nip" class="form-label">NIP</label>
              <input id="profil-nip" v-model="profile.nip" class="form-input" placeholder="Opsional" />
            </div>
            <div v-if="user?.guruId">
              <label for="profil-nuptk" class="form-label">NUPTK</label>
              <input id="profil-nuptk" v-model="profile.nuptk" class="form-input" placeholder="Opsional" />
            </div>
            <div class="sm:col-span-2">
              <label for="profil-jabatan" class="form-label">Jabatan</label>
              <input id="profil-jabatan" v-model="profile.jabatan" class="form-input" />
            </div>
            <div class="sm:col-span-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
              <p class="flex items-center gap-1.5 font-semibold text-slate-700">
                <AppIcon name="info" class="h-3.5 w-3.5" /> Peran & akses
              </p>
              <p class="mt-1">
                Peran <strong>{{ role ? roleLabels[role] : '-' }}</strong> menentukan menu dan data yang
                dapat Anda akses. Hubungi admin madrasah bila peran perlu diubah.
              </p>
            </div>
          </form>
          <template #actions>
            <button type="submit" form="profile-form" class="btn btn-primary btn-sm">
              <AppIcon name="save" class="h-3.5 w-3.5" /> Simpan
            </button>
          </template>
        </SectionCard>

        <SectionCard v-else-if="active === 'ttd'" title="Tanda Tangan Elektronik" subtitle="Gambar langsung atau unggah berkas PNG transparan" icon="pen-tool">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
            <div class="flex items-center gap-2 text-[11px]">
              <AppIcon name="signature" class="h-4 w-4 text-emerald-700" />
              <span class="text-slate-600">TTD saat ini:</span>
              <StatusBadge :status="user?.ttd ? 'Aktif' : 'Kosong'" />
            </div>
            <button v-if="user?.ttd" type="button" class="btn btn-ghost btn-sm text-rose-700" @click="removeSignature">
              <AppIcon name="trash-2" class="h-3.5 w-3.5" /> Hapus TTD
            </button>
          </div>

          <div v-if="user?.ttd" class="mb-3 rounded-xl border border-slate-200 bg-white p-3">
            <p class="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">Tersimpan</p>
            <img :src="user.ttd" alt="Tanda tangan tersimpan" class="mx-auto h-24 max-w-full object-contain" />
          </div>

          <SignaturePad ref="signaturePad" :height="190" @change="onSignatureChange" />

          <div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/60 px-3 py-2.5">
            <p class="text-[11px] text-emerald-800">
              <span v-if="signatureTouched && pendingTtd">Tanda tangan baru siap disimpan.</span>
              <span v-else-if="signatureTouched" class="text-amber-700">Area tanda tangan kosong.</span>
              <span v-else>Gambar atau unggah TTD, lalu simpan.</span>
            </p>
            <button type="button" class="btn btn-primary btn-sm" :disabled="!pendingTtd" @click="saveSignature">
              <AppIcon name="save" class="h-3.5 w-3.5" /> Simpan TTD
            </button>
          </div>

          <div class="mt-3 rounded-xl border border-slate-100 p-3 text-[10px] leading-relaxed text-slate-500">
            <p class="font-semibold text-slate-600">Tips tanda tangan yang baik</p>
            <ul class="mt-1 list-inside list-disc space-y-0.5">
              <li>Gunakan latar transparan agar menyatu dengan kertas putih.</li>
              <li>Tanda tangan akan tampil dengan tinggi maksimal 62 px pada dokumen.</li>
              <li>Setiap pembaruan dan pencetakan dicatat pada jejak TTD.</li>
            </ul>
          </div>
        </SectionCard>

        <SectionCard v-else-if="active === 'keamanan'" title="Keamanan Akun" subtitle="Ganti kata sandi secara berkala" icon="lock">
          <form id="password-form" class="grid gap-4 sm:max-w-md" @submit.prevent="savePassword">
            <div>
              <label for="pass-lama" class="form-label">Kata Sandi Saat Ini</label>
              <input id="pass-lama" v-model="password.lama" type="password" class="form-input" autocomplete="current-password" required />
            </div>
            <div>
              <label for="pass-baru" class="form-label">Kata Sandi Baru</label>
              <input id="pass-baru" v-model="password.baru" type="password" class="form-input" autocomplete="new-password" minlength="6" required />
              <p class="form-hint">Minimal 6 karakter. Gunakan kombinasi huruf dan angka.</p>
            </div>
            <div>
              <label for="pass-ulang" class="form-label">Ulangi Kata Sandi Baru</label>
              <input id="pass-ulang" v-model="password.ulang" type="password" class="form-input" autocomplete="new-password" minlength="6" required />
            </div>
            <div class="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-[11px] leading-relaxed text-amber-800">
              <p class="flex items-center gap-1.5 font-semibold"><AppIcon name="shield-check" class="h-3.5 w-3.5" /> Perhatian</p>
              <p class="mt-1">Setelah kata sandi diubah, gunakan kata sandi baru pada login berikutnya. Jangan bagikan kata sandi kepada siapa pun.</p>
            </div>
            <div>
              <button type="submit" class="btn btn-primary">
                <AppIcon name="key-round" class="h-4 w-4" /> Perbarui Kata Sandi
              </button>
            </div>
          </form>
        </SectionCard>

        <SectionCard v-else title="Jejak Audit Tanda Tangan" subtitle="Riwayat pembaruan TTD, persetujuan, dan pencetakan dokumen" icon="history">
          <template #actions>
            <select v-if="showAllAudit" v-model="auditScope" class="form-select py-1 text-[11px]" aria-label="Cakupan jejak audit">
              <option value="mine">Aktivitas saya</option>
              <option value="all">Semua pengguna</option>
            </select>
          </template>
          <div class="overflow-x-auto">
            <table class="data-table">
              <caption class="visually-hidden">Jejak audit tanda tangan</caption>
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Pengguna</th>
                  <th scope="col">Modul</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in auditRows" :key="item.id">
                  <td data-label="Waktu"><span class="font-mono text-[10px] text-slate-500">{{ item.waktu }}</span></td>
                  <td data-label="Pengguna"><span class="text-xs font-medium text-slate-700">{{ item.nama }}</span></td>
                  <td data-label="Modul"><span class="badge badge-slate">{{ item.modul }}</span></td>
                  <td data-label="Aksi"><StatusBadge :status="item.aksi === 'Hapus TTD' ? 'Revisi' : item.aksi === 'Cetak PDF' ? 'Berhasil' : 'Valid'" /><span class="ml-1.5 text-[11px] text-slate-500">{{ item.aksi }}</span></td>
                </tr>
                <tr v-if="!auditRows.length">
                  <td colspan="4" class="py-8 text-center text-xs text-slate-600">Belum ada aktivitas tanda tangan.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="mt-3 text-[10px] leading-relaxed text-slate-600">
            Jejak audit mencatat pembaruan TTD, persetujuan kepala madrasah, dan pencetakan PDF.
            Data ini tidak dapat diubah dari antarmuka pengguna.
          </p>
        </SectionCard>
      </div>
    </div>
  </div>
</template>
