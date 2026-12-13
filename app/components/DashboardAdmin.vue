<script setup lang="ts">
import { computed } from 'vue'

const data = useData()
const toast = useToast()

const aktifTemplate = computed(() => data.value.konfigurasiCetak.filter((item) => item.aktif).length)
const ttdLengkap = computed(() => data.value.users.filter((item) => !!item.ttd).length)
const recentUsers = computed(() =>
  [...data.value.users]
    .sort((a, b) => String(b.lastLogin).localeCompare(String(a.lastLogin)))
    .slice(0, 5)
)

const quickLinks = [
  { label: 'Data Guru', detail: 'Kelola profil & penugasan', to: '/admin/guru', icon: 'users' },
  { label: 'Data Kelas', detail: 'Rombel & wali kelas', to: '/admin/kelas', icon: 'layers' },
  { label: 'Data Siswa', detail: 'NIS, kelas, status', to: '/admin/siswa', icon: 'graduation-cap' },
  { label: 'Akun Pengguna', detail: 'Import CSV & reset', to: '/admin/akun', icon: 'key-round' },
]

const roleLabel: Record<string, string> = {
  guru: 'Guru',
  wali_kelas: 'Wali Kelas',
  kepala: 'Kepala',
  admin: 'Admin',
}

function downloadBackup() {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  const payload = { dibuat: new Date().toISOString(), data: data.value }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `bkma-backup-${stamp}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(link.href)
  toast.success('Cadangan diunduh', link.download)
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="Panel Administrasi Madrasah"
      subtitle="Kelola data master, akun guru, dan konfigurasi format cetak."
      eyebrow="Dashboard Admin / TU"
    >
      <template #actions>
        <NuxtLink to="/admin/akun" class="btn btn-outline">
          <AppIcon name="key-round" class="h-4 w-4" /> Akun Pengguna
        </NuxtLink>
        <NuxtLink to="/admin/guru" class="btn btn-primary">
          <AppIcon name="plus" class="h-4 w-4" /> Tambah Guru
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Akun Terdaftar" :value="data.users.length" icon="users" hint="semua peran" />
      <StatCard label="Guru & Wali" :value="data.guru.length" icon="graduation-cap" tone="blue" hint="aktif & cuti" />
      <StatCard label="Rombongan Belajar" :value="data.kelas.length" icon="layers" tone="violet" :hint="`${data.siswa.length} siswa contoh`" />
      <StatCard label="Template Cetak Aktif" :value="`${aktifTemplate}/${data.konfigurasiCetak.length}`" icon="settings" tone="amber" :progress="Math.round((aktifTemplate / data.konfigurasiCetak.length) * 100)" />
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
      <div class="space-y-4">
        <SectionCard title="Pintasan Data Master" icon="database">
          <div class="grid gap-2.5 sm:grid-cols-2">
            <NuxtLink
              v-for="link in quickLinks"
              :key="link.to"
              :to="link.to"
              class="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-700 group-hover:text-white">
                <AppIcon :name="link.icon" class="h-4 w-4" />
              </span>
              <span class="min-w-0">
                <span class="block break-words text-xs font-semibold leading-snug text-slate-800">{{ link.label }}</span>
                <span class="block break-words text-[10px] leading-snug text-slate-600">{{ link.detail }}</span>
              </span>
              <AppIcon name="chevron-right" class="ml-auto h-3.5 w-3.5 shrink-0 text-slate-500" />
            </NuxtLink>
          </div>
        </SectionCard>

        <SectionCard title="Akun Terbaru" subtitle="Berdasarkan aktivitas masuk terakhir" icon="history">
          <template #actions>
            <NuxtLink to="/admin/akun" class="text-[11px] font-semibold text-emerald-700 hover:underline">
              Kelola akun
            </NuxtLink>
          </template>
          <DataTable
            :columns="[
              { key: 'nama', label: 'Pengguna' },
              { key: 'role', label: 'Peran' },
              { key: 'lastLogin', label: 'Masuk terakhir' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="recentUsers"
            caption="Akun pengguna terbaru"
          >
            <template #cell-nama="{ row }">
              <div class="flex items-center gap-2">
                <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-600">
                  {{ row.avatar }}
                </span>
                <div class="min-w-0">
                  <p class="break-words font-medium text-slate-700">{{ row.nama }}</p>
                  <p class="break-words text-[10px] text-slate-600">{{ row.email }}</p>
                </div>
              </div>
            </template>
            <template #cell-role="{ value }">
              <span class="badge badge-blue">{{ roleLabel[String(value)] }}</span>
            </template>
            <template #cell-status="{ value }">
              <StatusBadge :status="String(value)" />
            </template>
          </DataTable>
        </SectionCard>
      </div>

      <div class="space-y-4">
        <SectionCard title="Kesiapan Sistem" icon="shield-check">
          <ul class="space-y-3">
            <li class="flex items-center justify-between gap-3">
              <span class="flex items-center gap-2 text-xs text-slate-600">
                <AppIcon name="signature" class="h-4 w-4 text-slate-600" /> TTD elektronik terunggah
              </span>
              <span class="text-xs font-semibold text-slate-800">{{ ttdLengkap }}/{{ data.users.length }}</span>
            </li>
            <li class="flex items-center justify-between gap-3">
              <span class="flex items-center gap-2 text-xs text-slate-600">
                <AppIcon name="file-check-2" class="h-4 w-4 text-slate-600" /> Modul buku kerja
              </span>
              <span class="text-xs font-semibold text-slate-800">19 modul</span>
            </li>
            <li class="flex items-center justify-between gap-3">
              <span class="flex items-center gap-2 text-xs text-slate-600">
                <AppIcon name="database" class="h-4 w-4 text-slate-600" /> Basis data
              </span>
              <span class="badge badge-green">MySQL siap</span>
            </li>
            <li class="flex items-center justify-between gap-3">
              <span class="flex items-center gap-2 text-xs text-slate-600">
                <AppIcon name="printer" class="h-4 w-4 text-slate-600" /> Format cetak
              </span>
              <span class="badge badge-green">{{ aktifTemplate }} aktif</span>
            </li>
          </ul>
        </SectionCard>

        <div class="card p-5">
          <div class="flex items-start gap-3">
            <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
              <AppIcon name="wand-2" class="h-4 w-4" />
            </div>
            <div>
              <p class="text-sm font-semibold text-slate-800">Format baku MA Al-Ikhlas</p>
              <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
                Kop, urutan kolom, dan penempatan tanda tangan dapat diubah tanpa deploy ulang.
              </p>
            </div>
          </div>
          <NuxtLink to="/admin/template-cetak" class="btn btn-outline btn-sm mt-3 w-full">
            <AppIcon name="settings" class="h-3.5 w-3.5" /> Atur template cetak
          </NuxtLink>
        </div>

        <div class="card p-5">
          <p class="text-xs font-semibold text-slate-800">Cadangan data</p>
          <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
            Unduh salinan data yang saat ini tampil dalam format JSON untuk arsip manual.
          </p>
          <button
            type="button"
            class="btn btn-ghost btn-sm mt-3 w-full"
            @click="downloadBackup"
          >
            <AppIcon name="download" class="h-3.5 w-3.5" /> Unduh Cadangan JSON
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
