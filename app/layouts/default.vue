<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { routeTitles, roleLabels } from '~/utils/navigation'
import { formatDateTime } from '~/utils/format'

const route = useRoute()
const { user, role, logout, impersonator, isImpersonating, stopImpersonate } = useAuth()
const data = useData()
const toast = useToast()
const loadError = useState<string | null>('bkma-load-error')

const drawer = ref<HTMLDialogElement | null>(null)
const menuButton = ref<HTMLButtonElement | null>(null)
const stopping = ref(false)

async function exitImpersonation() {
  if (stopping.value) return
  stopping.value = true
  const admin = await stopImpersonate()
  stopping.value = false
  if (admin) {
    toast.success('Kembali ke akun admin', `Anda masuk kembali sebagai ${admin.nama}.`)
  } else {
    toast.error('Gagal kembali ke akun admin', 'Sesi admin asal tidak ditemukan. Silakan login ulang.')
  }
}

const pageTitle = computed(() => {
  if (route.path.startsWith('/cetak/')) return 'Pratinjau Cetak PDF'
  return routeTitles[route.path] ?? 'BKMA Al-Ikhlas'
})

const semesterLabel = computed(() => {
  const pengaturan = data.value?.pengaturan
  return pengaturan ? `${pengaturan.semester} ${pengaturan.tahunAjaran}` : ''
})

const notifications = computed(() =>
  data.value?.kegiatanTerbaru?.slice(0, 3).map((item) => ({
    id: item.id,
    icon: item.icon,
    tone: toneClasses[item.tone] ?? 'bg-slate-100 text-slate-600',
    title: item.judul,
    detail: item.detail,
    time: item.waktu ? formatDateTime(item.waktu) : '',
  })) ?? []
)

useHead(() => ({
  title: `${pageTitle.value} - BKMA Al-Ikhlas`,
}))

const toneClasses: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  violet: 'bg-violet-50 text-violet-600',
  blue: 'bg-blue-50 text-blue-600',
}

function openDrawer() {
  drawer.value?.showModal()
}

function closeDrawer() {
  drawer.value?.close()
}

watch(
  () => route.fullPath,
  () => {
    if (drawer.value?.open) drawer.value.close()
  }
)
</script>

<template>
  <div class="flex min-h-dvh">
    <aside class="no-print sticky top-0 hidden h-dvh w-[17rem] shrink-0 lg:block">
      <AppSidebar />
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <header
        class="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 px-4 py-2.5 backdrop-blur-md sm:px-6"
      >
        <div class="mx-auto flex w-full max-w-[92rem] items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2">
            <button
              ref="menuButton"
              type="button"
              class="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu navigasi"
              aria-controls="mobile-navigation"
              :aria-expanded="drawer?.open ?? false"
              @click="openDrawer"
            >
              <AppIcon name="menu" class="h-5 w-5" />
            </button>
            <div class="hidden h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700 sm:grid">
              <AppIcon name="book-open-check" class="h-4 w-4" />
            </div>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-slate-800">{{ pageTitle }}</p>
              <p class="hidden text-[10px] text-slate-600 sm:block">
                MA Al-Ikhlas · {{ role ? roleLabels[role] : 'BKMA' }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 sm:gap-2.5">
            <span
              class="hidden items-center gap-1.5 rounded-lg bg-slate-100/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 md:inline-flex"
            >
              <AppIcon name="calendar-days" class="h-3.5 w-3.5 text-emerald-700" />
              {{ semesterLabel }}
            </span>

            <details class="group relative">
              <summary
                class="relative grid h-9 w-9 cursor-pointer list-none place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-700 [&::-webkit-details-marker]:hidden"
                aria-label="Notifikasi"
              >
                <AppIcon name="bell" class="h-4 w-4" />
              </summary>
              <div
                class="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
              >
                <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <p class="text-xs font-semibold text-slate-800">Aktivitas Terbaru</p>
                </div>
                <ul class="divide-y divide-slate-100">
                  <li v-if="!notifications.length" class="px-4 py-6 text-center text-[11px] leading-relaxed text-slate-600">
                    Belum ada aktivitas tercatat.
                  </li>
                  <li v-for="item in notifications" :key="item.id" class="flex gap-3 px-4 py-3">
                    <div class="grid h-8 w-8 shrink-0 place-items-center rounded-lg" :class="item.tone">
                      <AppIcon :name="item.icon" class="h-4 w-4" />
                    </div>
                    <div class="min-w-0">
                      <p class="text-xs font-semibold text-slate-700">{{ item.title }}</p>
                      <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        {{ item.detail }}
                      </p>
                      <p class="mt-1 text-[10px] text-slate-600">{{ item.time }}</p>
                    </div>
                  </li>
                </ul>
                <NuxtLink
                  to="/profil"
                  class="block border-t border-slate-100 px-4 py-2.5 text-center text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  Kelola profil & tanda tangan
                </NuxtLink>
              </div>
            </details>

            <div class="hidden h-6 w-px bg-slate-200 sm:block" />

            <details class="group relative">
              <summary
                class="flex cursor-pointer list-none items-center gap-2 rounded-lg py-1 pl-1 pr-1.5 transition hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
              >
                <span
                  class="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-emerald-700 to-emerald-800 text-[11px] font-bold text-white"
                >
                  {{ user?.avatar || 'BK' }}
                </span>
                <span class="hidden max-w-[9rem] truncate text-xs font-semibold text-slate-700 sm:block">
                  {{ user?.nama.split(',')[0] }}
                </span>
                <AppIcon name="chevron-down" class="hidden h-3.5 w-3.5 text-slate-600 sm:block" />
              </summary>
              <div
                class="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
              >
                <div class="border-b border-slate-100 px-4 py-3">
                  <p class="truncate text-xs font-semibold text-slate-800">{{ user?.nama }}</p>
                  <p class="truncate text-[10px] text-slate-500">{{ user?.email }}</p>
                </div>
                <div class="p-1.5">
                  <NuxtLink
                    to="/profil"
                    class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <AppIcon name="user" class="h-3.5 w-3.5" /> Profil & TTD
                  </NuxtLink>
                  <NuxtLink
                    to="/cetak"
                    class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <AppIcon name="printer" class="h-3.5 w-3.5" /> Pusat cetak
                  </NuxtLink>
                  <button
                    type="button"
                    class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-700 hover:bg-rose-50"
                    @click="logout"
                  >
                    <AppIcon name="log-out" class="h-3.5 w-3.5" /> Keluar
                  </button>
                </div>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main class="mx-auto w-full max-w-[92rem] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div
          v-if="isImpersonating"
          role="status"
          class="no-print mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-amber-900"
        >
          <AppIcon name="user-check" class="h-4 w-4 shrink-0 text-amber-700" />
          <p class="min-w-0 flex-1 text-[11px] leading-relaxed">
            Anda sedang masuk sebagai <strong>{{ user?.nama }}</strong> ({{ role ? roleLabels[role] : 'pengguna' }})
            melalui akun admin <strong>{{ impersonator?.nama }}</strong>.
          </p>
          <button
            type="button"
            class="btn btn-outline btn-sm border-amber-300 bg-white text-amber-800 hover:bg-amber-100"
            :disabled="stopping"
            @click="exitImpersonation"
          >
            <AppIcon name="undo-2" class="h-3.5 w-3.5" />
            {{ stopping ? 'Mengembalikan…' : 'Kembali ke akun admin' }}
          </button>
        </div>
        <div
          v-if="loadError"
          role="alert"
          class="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-800"
        >
          <AppIcon name="triangle-alert" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p class="leading-relaxed">{{ loadError }}</p>
        </div>
        <slot />
      </main>

      <footer class="no-print px-4 pb-6 text-center text-[11px] text-slate-600">
        © 2026 MA Al-Ikhlas · BKMA v2.1 · Sistem Buku Kerja Madrasah
      </footer>
    </div>

    <dialog
      id="mobile-navigation"
      ref="drawer"
      class="drawer-dialog"
      aria-label="Menu navigasi"
      @close="menuButton?.focus()"
    >
      <AppSidebar mobile @close="closeDrawer" />
    </dialog>

    <ToastStack />
    <ConfirmDialog />
  </div>
</template>

<style scoped>
.drawer-dialog {
  inset-block: 0;
  inset-inline-start: 0;
  width: min(18rem, 86vw);
  height: 100dvh;
  max-height: 100dvh;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: hidden;
}
.drawer-dialog::backdrop {
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(2px);
}
</style>
