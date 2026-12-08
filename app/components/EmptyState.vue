<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    description?: string
    icon?: string
  }>(),
  {
    title: 'Belum ada data',
    description: 'Data akan tampil di sini setelah ditambahkan.',
    icon: 'database',
  }
)
</script>

<template>
  <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
    <div class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
      <AppIcon :name="icon" class="h-5 w-5" />
    </div>
    <p class="mt-3 break-words text-sm font-semibold text-slate-700">{{ title }}</p>
    <p class="mt-1 max-w-sm break-words text-xs leading-relaxed text-slate-500">{{ description }}</p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
