<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title: string
    description?: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
    bodyClass?: string
  }>(),
  { size: 'md' }
)

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'closed'): void
}>()

const dialogRef = ref<HTMLDialogElement | null>(null)
const titleId = useId()

const widths: Record<string, string> = {
  sm: '30rem',
  md: '44rem',
  lg: '56rem',
  xl: '68rem',
}

watch(
  () => props.modelValue,
  async (value) => {
    await nextTick()
    const dialog = dialogRef.value
    if (!dialog) return
    if (value && !dialog.open) dialog.showModal()
    if (!value && dialog.open) dialog.close()
  },
  { immediate: true }
)

function close() {
  emit('update:modelValue', false)
}

function onClose() {
  emit('update:modelValue', false)
  emit('closed')
}
</script>

<template>
  <dialog
    ref="dialogRef"
    class="app-dialog"
    :aria-labelledby="titleId"
    :style="{ width: `min(${widths[size]}, calc(100vw - 2rem))` }"
    @close="onClose"
  >
    <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
      <div>
        <h1 :id="titleId" class="text-base font-bold text-slate-900">{{ title }}</h1>
        <p v-if="description" class="mt-0.5 text-xs leading-relaxed text-slate-500">
          {{ description }}
        </p>
      </div>
      <button
        type="button"
        class="btn btn-ghost btn-icon shrink-0"
        aria-label="Tutup dialog"
        @click="close"
      >
        <AppIcon name="x" class="h-4 w-4" />
      </button>
    </div>

    <div class="dialog-body p-5 sm:p-6" :class="bodyClass">
      <slot />
    </div>

    <div
      v-if="$slots.footer"
      class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 sm:px-6"
    >
      <slot name="footer" />
    </div>
  </dialog>
</template>
