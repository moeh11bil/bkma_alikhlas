<script setup lang="ts">
export interface TabItem {
  value: string
  label: string
  icon?: string
}

const props = defineProps<{
  modelValue: string
  tabs: TabItem[]
  label: string
}>()

const emit = defineEmits<{ (event: 'update:modelValue', value: string): void }>()

function select(value: string) {
  emit('update:modelValue', value)
}

function onKeydown(event: KeyboardEvent, index: number) {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  let next = index
  if (event.key === 'ArrowLeft') next = (index - 1 + props.tabs.length) % props.tabs.length
  if (event.key === 'ArrowRight') next = (index + 1) % props.tabs.length
  if (event.key === 'Home') next = 0
  if (event.key === 'End') next = props.tabs.length - 1
  select(props.tabs[next].value)
  const buttons = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')
  buttons?.[next]?.focus()
}
</script>

<template>
  <div
    class="scroll-thin flex gap-1.5 overflow-x-auto rounded-lg bg-slate-100/80 p-1"
    role="tablist"
    :aria-label="label"
  >
    <button
      v-for="(tab, index) in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      class="tab-pill inline-flex items-center gap-1.5"
      :aria-selected="modelValue === tab.value"
      :tabindex="modelValue === tab.value ? 0 : -1"
      @click="select(tab.value)"
      @keydown="onKeydown($event, index)"
    >
      <AppIcon v-if="tab.icon" :name="tab.icon" class="h-3.5 w-3.5" />
      {{ tab.label }}
    </button>
  </div>
</template>
