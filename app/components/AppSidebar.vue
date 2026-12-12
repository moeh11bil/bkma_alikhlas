<script setup lang="ts">
import { computed } from 'vue'
import { navGroups, roleLabels } from '~/utils/navigation'

const props = withDefaults(defineProps<{ mobile?: boolean }>(), { mobile: false })
const emit = defineEmits<{ (event: 'close'): void }>()

const route = useRoute()
const { user, role, logout } = useAuth()
const data = useData()

const groups = computed(() =>
  navGroups
    .filter((group) => !group.roles || (role.value && group.roles.includes(role.value)))
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.roles || (role.value && item.roles.includes(role.value))
      ),
    }))
    .filter((group) => group.items.length > 0)
)

const myProfile = computed(() => data.value?.guru.find((item) => item.id === user.value?.guruId))
const overall = computed(() => {
  const c = myProfile.value?.completeness
  if (!c) return null
  return Math.round((c.bk1 + c.bk2 + c.bk3 + c.bk4) / 4)
})

const semesterLabel = computed(() => {
  const pengaturan = data.value?.pengaturan
  return pengaturan ? `${pengaturan.semester} ${pengaturan.tahunAjaran}` : ''
})

const brandLogo = computed(() => data.value?.pengaturan?.logo || '/logo.svg')

function groupProgress(label: string) {
  const c = myProfile.value?.completeness
  if (!c) return null
  const map: Record<string, number> = {
    'Buku Kerja 1': c.bk1,
    'Buku Kerja 2': c.bk2,
    'Buku Kerja 3': c.bk3,
    'Buku Kerja 4': c.bk4,
  }
  return map[label] ?? null
}

const toneClass: Record<string, string> = {
  amber: 'bg-amber-500/20 text-amber-100',
  emerald: 'bg-emerald-500/20 text-emerald-100',
  rose: 'bg-rose-500/20 text-rose-100',
  violet: 'bg-violet-500/20 text-violet-100',
}

function isActive(path: string) {
  return route.path === path
}

function navigate() {
  if (props.mobile) emit('close')
}

function signOut() {
  emit('close')
  logout()
}
</script>

<template>
  <div class="sidebar flex h-full flex-col text-white">
    <div class="flex items-center gap-3 border-b border-white/10 px-5 py-5">
      <div
        class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur"
      >
        <img :src="brandLogo" alt="" class="h-7 w-7 object-contain" width="28" height="28" />
      </div>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-bold leading-tight tracking-tight">BKMA Al-Ikhlas</h1>
        <p class="text-[10px] font-medium uppercase tracking-wide text-emerald-100">
          Buku Kerja Guru
        </p>
      </div>
      <button
        v-if="mobile"
        type="button"
        class="-mr-1 grid h-8 w-8 place-items-center rounded-lg text-emerald-100 transition hover:bg-white/10 hover:text-white"
        aria-label="Tutup menu navigasi"
        @click="emit('close')"
      >
        <AppIcon name="x" class="h-4 w-4" />
      </button>
    </div>

    <div class="mx-4 mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
      <p class="text-[10px] uppercase tracking-[0.12em] text-emerald-100">Tahun Ajaran</p>
      <p class="mt-0.5 text-xs font-semibold">{{ semesterLabel }}</p>
      <div v-if="overall !== null" class="mt-2 flex items-center gap-2">
        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-black/20">
          <div class="h-full rounded-full bg-emerald-300" :style="{ width: `${overall}%` }" />
        </div>
        <span class="text-[10px] font-semibold text-emerald-100">{{ overall }}%</span>
      </div>
    </div>

    <nav class="scroll-thin flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Navigasi utama">
      <NuxtLink
        to="/"
        class="nav-item"
        :class="{ active: isActive('/') }"
        @click="navigate"
      >
        <AppIcon name="layout-dashboard" class="h-4 w-4" />
        Dashboard
      </NuxtLink>

      <template v-for="group in groups" :key="group.label">
        <div class="pt-3">
          <div
            class="flex items-center justify-between px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-100"
          >
            <span>{{ group.label }}</span>
            <span
              v-if="groupProgress(group.label) !== null"
              class="rounded px-1.5 py-0.5 text-[9px] font-bold"
              :class="toneClass[group.tone || 'emerald']"
            >
              {{ groupProgress(group.label) }}%
            </span>
          </div>
          <NuxtLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="nav-sub"
            :class="{ active: isActive(item.to) }"
            @click="navigate"
          >
            <AppIcon :name="item.icon" class="h-3.5 w-3.5" />
            <span class="truncate">{{ item.label }}</span>
          </NuxtLink>
        </div>
      </template>
    </nav>

    <div class="m-3 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/10 p-2.5 backdrop-blur">
      <div
        class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-300 to-emerald-400 text-[11px] font-bold text-emerald-950 ring-2 ring-white/20"
      >
        {{ user?.avatar || 'BK' }}
      </div>
      <div class="min-w-0 flex-1">
        <p class="truncate text-[11px] font-semibold">{{ user?.nama || 'Pengguna' }}</p>
        <p class="truncate text-[10px] text-emerald-100">
          {{ role ? roleLabels[role] : '-' }}
        </p>
      </div>
      <button
        type="button"
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-emerald-100 transition hover:bg-white/10 hover:text-white"
        title="Keluar"
        aria-label="Keluar dari akun"
        @click="signOut"
      >
        <AppIcon name="log-out" class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
