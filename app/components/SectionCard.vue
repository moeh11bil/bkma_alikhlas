<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    icon?: string
    padded?: boolean
  }>(),
  { padded: true }
)
</script>

<template>
  <section class="card min-w-0 overflow-hidden">
    <div
      v-if="title || $slots.actions"
      class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5"
    >
      <div class="flex min-w-0 flex-1 items-start gap-2.5">
        <div
          v-if="icon"
          class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600"
        >
          <AppIcon :name="icon" class="h-4 w-4" />
        </div>
        <div class="min-w-0">
          <h2 class="break-words text-sm font-semibold leading-snug text-slate-900">{{ title }}</h2>
          <p v-if="subtitle" class="break-words text-[11px] leading-snug text-slate-500">{{ subtitle }}</p>
        </div>
      </div>
      <div v-if="$slots.actions" class="flex min-w-0 flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
    <div :class="padded ? 'p-4 sm:p-5' : ''">
      <slot />
    </div>
  </section>
</template>
