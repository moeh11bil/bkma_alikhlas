<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
  eyebrow?: string
}>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between fade-in">
    <div class="min-w-0">
      <p
        v-if="eyebrow"
        class="mb-1 break-words text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700"
      >
        {{ eyebrow }}
      </p>
      <h1 class="break-words text-xl font-bold leading-tight tracking-tight text-slate-900 lg:text-2xl">{{ title }}</h1>
      <p v-if="subtitle" class="mt-1 max-w-2xl break-words text-sm leading-relaxed text-slate-500">
        {{ subtitle }}
      </p>
    </div>
    <div v-if="$slots.actions" class="flex min-w-0 flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
