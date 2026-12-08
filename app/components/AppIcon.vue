<script setup lang="ts">
import { computed } from 'vue'
import { iconMap } from '~/utils/icons'

const props = defineProps<{ name: string }>()
const icon = computed(() => iconMap[props.name] ?? iconMap.circle)
</script>

<template>
  <component :is="icon" aria-hidden="true" />
</template>
