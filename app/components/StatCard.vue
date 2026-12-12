<script setup lang="ts">
import { computed } from 'vue'

type Tone = 'emerald' | 'amber' | 'violet' | 'blue' | 'rose' | 'slate'

const props = withDefaults(
  defineProps<{
    label: string
    value: string | number
    icon?: string
    tone?: Tone
    hint?: string
    trend?: string
    progress?: number
  }>(),
  { tone: 'emerald', icon: 'trending-up' }
)

const tones: Record<Tone, { icon: string; bar: string; text: string }> = {
  emerald: { icon: 'bg-emerald-50 text-emerald-700', bar: 'from-emerald-400 to-emerald-700', text: 'text-emerald-700' },
  amber: { icon: 'bg-amber-50 text-amber-700', bar: 'from-amber-400 to-amber-500', text: 'text-amber-700' },
  violet: { icon: 'bg-violet-50 text-violet-600', bar: 'from-violet-400 to-violet-600', text: 'text-violet-700' },
  blue: { icon: 'bg-blue-50 text-blue-600', bar: 'from-blue-400 to-blue-600', text: 'text-blue-700' },
  rose: { icon: 'bg-rose-50 text-rose-700', bar: 'from-rose-400 to-rose-500', text: 'text-rose-700' },
  slate: { icon: 'bg-slate-100 text-slate-600', bar: 'from-slate-400 to-slate-500', text: 'text-slate-700' },
}

const style = computed(() => tones[props.tone])

const valueTextSize = computed(() => {
  const len = String(props.value ?? '').length
  const base = len <= 2 ? 'text-xl' : len <= 4 ? 'text-lg' : 'text-base'
  const sm = len <= 2 ? 'text-2xl' : len <= 4 ? 'text-xl' : 'text-lg'
  return `${base} font-bold leading-tight tracking-tight text-slate-900 sm:${sm}`
})
</script>

<template>
  <div class="card card-hover min-w-0 p-4 sm:p-5">
    <div class="flex items-start justify-between gap-2">
      <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl" :class="style.icon">
        <AppIcon :name="icon" class="h-4 w-4" />
      </div>
      <span
        v-if="trend"
        class="max-w-[60%] rounded-full bg-emerald-50 px-2 py-0.5 text-right text-[10px] font-semibold leading-snug text-emerald-700 break-words"
      >
        {{ trend }}
      </span>
    </div>
    <p class="mt-3 text-xs leading-snug text-slate-500 break-words">{{ label }}</p>
    <p class="mt-1 break-words [overflow-wrap:anywhere]" :class="valueTextSize">
      {{ value }}
    </p>
    <slot />
    <div
      v-if="typeof progress === 'number'"
      class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      :aria-valuenow="progress"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="label"
    >
      <div
        class="bar-fill h-full rounded-full bg-gradient-to-r"
        :class="style.bar"
        :style="{ width: `${Math.max(0, Math.min(100, progress))}%` }"
      />
    </div>
    <p v-if="hint" class="mt-2 break-words text-[11px] leading-snug text-slate-600">{{ hint }}</p>
  </div>
</template>
