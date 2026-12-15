<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const toast = useToast()
const rows = computed(() => (data.value.p5 ?? []).map((item: any) => ({ ...item })))

const stats = computed(() => [
  { label: 'Total Proyek', value: rows.value.length, icon: 'sparkles', tone: 'emerald' as const },
  { label: 'Tema', value: new Set(rows.value.map((r: any) => r.tema).filter(Boolean)).size, icon: 'layers', tone: 'blue' as const },
  { label: 'Dimensi P5 Terisi', value: rows.value.filter((r: any) => r.dimensiP5).length, icon: 'target', tone: 'violet' as const },
  { label: 'Aktivitas Terisi', value: rows.value.filter((r: any) => r.aktivitas).length, icon: 'list-checks', tone: 'amber' as const },
])

const columns = [
  { key: 'judulProyek', label: 'Judul Proyek', kind: 'sub' as const, subKey: 'tema' },
  { key: 'dimensiP5', label: 'Dimensi P5' },
  { key: 'nilaiPPRA', label: 'Nilai PPRA' },
]

const fields = [
  { key: 'tema', label: 'Tema Proyek P5', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Contoh: Gaya Hidup Berkelanjutan' },
  { key: 'judulProyek', label: 'Judul Proyek', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Judul proyek' },
  { key: 'dimensiP5', label: 'Dimensi Profil Pelajar Pancasila (P5)', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Dimensi P5 yang dituju' },
  { key: 'nilaiPPRA', label: 'Nilai Profil Pelajar Rahmatan lil Alamin (PPRA)', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Nilai PPRA' },
  { key: 'aktivitas', label: 'Alur Aktivitas Proyek (Pengenalan, Kontekstualisasi, Aksi, Refleksi)', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Uraikan alur aktivitas proyek...' },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method: 'POST', body: { table: 'p5', action: 'update', id: row.id, payload } })
      const list = ((data.value as any).p5 ??= [])
      const target = list.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method: 'POST', body: { table: 'p5', action: 'create', payload } })
    ;((data.value as any).p5 ??= []).unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId(((data.value as any).p5 ?? [])) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method: 'POST', body: { table: 'p5', action: 'delete', id: row.id } })
    ;(data.value as any).p5 = ((data.value as any).p5 || []).filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'p5'"
    title="Modul P5 / P5PPRA"
    subtitle="Proyek Penguatan Profil Pelajar Pancasila dan Profil Pelajar Rahmatan lil Alamin khas Madrasah."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="Proyek P5PPRA"
    add-label="Tambah Modul P5PPRA"
    print-to="/cetak/p5"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :search-keys="['tema', 'judulProyek', 'dimensiP5', 'nilaiPPRA', 'aktivitas']"
    search-placeholder="Cari tema atau judul proyek…"
    :initial="{ tema: 'Gaya Hidup Berkelanjutan' }"
    @save="save"
    @delete="remove"
  />
</template>
