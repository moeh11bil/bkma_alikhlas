<script setup lang="ts">
const { state, resolve } = useConfirm()
</script>

<template>
  <AppDialog
    :model-value="state.open"
    :title="state.title"
    size="sm"
    @update:model-value="resolve"
  >
    <div class="flex gap-3">
      <div
        class="grid h-10 w-10 shrink-0 place-items-center rounded-full"
        :class="state.tone === 'danger' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'"
      >
        <AppIcon
          :name="state.tone === 'danger' ? 'triangle-alert' : 'circle-help'"
          class="h-5 w-5"
        />
      </div>
      <p class="pt-1.5 text-sm leading-relaxed text-slate-600">{{ state.message }}</p>
    </div>

    <template #footer>
      <button type="button" class="btn btn-ghost" autofocus @click="resolve(false)">
        {{ state.cancelLabel }}
      </button>
      <button
        type="button"
        class="btn"
        :class="state.tone === 'danger' ? 'btn-danger' : 'btn-primary'"
        @click="resolve(true)"
      >
        {{ state.confirmLabel }}
      </button>
    </template>
  </AppDialog>
</template>
