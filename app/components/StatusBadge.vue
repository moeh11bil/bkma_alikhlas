<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string }>()

const groups: Record<string, string[]> = {
  green: [
    'selesai',
    'aktif',
    'disetujui',
    'tuntas',
    'ada',
    'valid',
    'diunggah',
    'berhasil',
    'baik',
    'mudah',
    'sudah',
    'lengkap',
    'terunggah',
  ],
  amber: [
    'draft',
    'menunggu',
    'sedang',
    'cukup',
    'berjalan',
    'direncanakan',
    'proses',
    'revisi kecil',
  ],
  rose: [
    'revisi',
    'kosong',
    'belum tuntas',
    'sulit',
    'perlu revisi',
    'cuti',
    'belum diunggah',
    'gagal',
    'belum',
    'tidak aktif',
  ],
  blue: ['pengayaan', 'pdf', 'docx', 'info', 'remedial'],
}

const tone = computed(() => {
  const key = (props.status || '').toLowerCase()
  return Object.keys(groups).find((group) => groups[group].includes(key)) ?? 'slate'
})
</script>

<template>
  <span class="badge" :class="`badge-${tone}`">
    <span class="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
    {{ status }}
  </span>
</template>
