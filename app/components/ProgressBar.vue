<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number
    tone?: 'emerald' | 'amber' | 'rose' | 'violet' | 'blue'
    size?: 'sm' | 'md'
    label?: string
  }>(),
  { tone: 'emerald', size: 'md' }
)

const toneClass = computed(
  () =>
    ({
      emerald: 'from-emerald-400 to-emerald-600',
      amber: 'from-amber-400 to-amber-500',
      rose: 'from-rose-400 to-rose-500',
      violet: 'from-violet-400 to-violet-600',
      blue: 'from-blue-400 to-blue-600',
    })[props.tone]
)
</script>

<template>
  <div
    class="w-full overflow-hidden rounded-full bg-slate-100"
    :class="size === 'sm' ? 'h-1.5' : 'h-2'"
    role="progressbar"
    :aria-valuenow="Math.round(value)"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="label || 'Progres'"
  >
    <div
      class="bar-fill h-full rounded-full bg-gradient-to-r"
      :class="toneClass"
      :style="{ width: `${Math.max(0, Math.min(100, value))}%` }"
    />
  </div>
</template>
