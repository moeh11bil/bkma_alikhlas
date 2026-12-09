<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    pihak: string[]
    tanggal: string
    tempat?: string
    guruNama?: string
    guruNip?: string
    guruNuptk?: string
    guruTtd?: string | null
    kepalaNama?: string
    kepalaNip?: string
    kepalaNuptk?: string
    kepalaTtd?: string | null
    waliNama?: string
    waliNip?: string
    waliNuptk?: string
    waliTtd?: string | null
    kelas?: string
  }>(),
  { tempat: 'Cibinong' }
)

function idLine(nip?: string, nuptk?: string) {
  if (nip) return `NIP. ${nip}`
  if (nuptk) return `NUPTK. ${nuptk}`
  return 'NIP/NUPTK. .........................'
}

const showKepala = computed(() => props.pihak.includes('KEPALA_MADRASAH'))
const showGuru = computed(() => props.pihak.includes('GURU') && !!props.guruNama)
const showWali = computed(() => props.pihak.includes('WALI_KELAS') && !!props.waliNama)
const columns = computed(() => [showKepala.value, showWali.value, showGuru.value].filter(Boolean).length || 1)
</script>

<template>
  <div class="print-signatures mt-10 break-inside-avoid text-[10pt] leading-relaxed">
    <div
      class="grid gap-6 text-center"
      :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
    >
      <div v-if="showKepala">
        <p v-if="!showGuru" class="mb-1">{{ tempat }}, {{ tanggal }}</p>
        <p class="mb-1">Mengetahui,</p>
        <p>Kepala Madrasah Al-Ikhlas,</p>
        <div class="signature-space">
          <img v-if="kepalaTtd" :src="kepalaTtd" :alt="`Tanda tangan ${kepalaNama}`" />
        </div>
        <p class="print-signature-name">{{ kepalaNama }}</p>
        <p class="text-[9.5pt]">{{ idLine(kepalaNip, kepalaNuptk) }}</p>
      </div>

      <div v-if="showWali">
        <p class="mb-1">Mengetahui,</p>
        <p>Wali Kelas {{ kelas || '' }},</p>
        <div class="signature-space">
          <img v-if="waliTtd" :src="waliTtd" :alt="`Tanda tangan ${waliNama}`" />
        </div>
        <p class="print-signature-name">{{ waliNama }}</p>
        <p class="text-[9.5pt]">{{ idLine(waliNip, waliNuptk) }}</p>
      </div>

      <div v-if="showGuru">
        <p class="mb-1">{{ tempat }}, {{ tanggal }}</p>
        <p>Guru Mata Pelajaran,</p>
        <div class="signature-space">
          <img v-if="guruTtd" :src="guruTtd" :alt="`Tanda tangan ${guruNama}`" />
        </div>
        <p class="print-signature-name">{{ guruNama }}</p>
        <p class="text-[9.5pt]">{{ idLine(guruNip, guruNuptk) }}</p>
      </div>
    </div>
  </div>
</template>
