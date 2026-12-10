<script setup lang="ts">
const { toasts, remove } = useToast()

const toneClass = {
  success: 'bg-emerald-50 text-emerald-700',
  error: 'bg-rose-50 text-rose-700',
  info: 'bg-blue-50 text-blue-600',
}

const iconName = {
  success: 'check-circle-2',
  error: 'x-circle',
  info: 'info',
}
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-3 bottom-4 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="pointer-events-auto no-print flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/10"
        >
          <div
            class="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
            :class="toneClass[toast.tone]"
          >
            <AppIcon :name="iconName[toast.tone]" class="h-4 w-4" />
          </div>
          <div class="min-w-0 flex-1 pt-0.5">
            <p class="text-sm font-semibold leading-snug text-slate-800">{{ toast.title }}</p>
            <p v-if="toast.message" class="mt-0.5 text-xs leading-relaxed text-slate-500">
              {{ toast.message }}
            </p>
          </div>
          <button
            type="button"
            class="-mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup notifikasi"
            @click="remove(toast.id)"
          >
            <AppIcon name="x" class="h-3.5 w-3.5" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}
.toast-move {
  transition: transform 0.25s ease;
}
</style>
