<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const toast = useToast()
const rows = computed(() => (data.value.cp ?? []).map((item: any) => ({ ...item })))

const stats = computed(() => [
  { label: 'Total CP', value: rows.value.length, icon: 'target', tone: 'emerald' as const },
  { label: 'Elemen', value: new Set(rows.value.map((r: any) => r.elemen).filter(Boolean)).size, icon: 'layers', tone: 'blue' as const },
  { label: 'Kode Terisi', value: rows.value.filter((r: any) => r.kode).length, icon: 'file-text', tone: 'violet' as const },
  { label: 'Deskripsi Terisi', value: rows.value.filter((r: any) => r.deskripsi).length, icon: 'file-text', tone: 'amber' as const },
])

const columns = [
  { key: 'kode', label: 'Kode CP', align: 'center' as const },
  { key: 'elemen', label: 'Elemen' },
  { key: 'deskripsi', label: 'Rumusan Capaian Pembelajaran' },
]

const fields = [
  { key: 'elemen', label: 'Elemen', type: 'text' as const, required: true, placeholder: 'Contoh: Akidah' },
  { key: 'kode', label: 'Kode CP', type: 'text' as const, required: true, placeholder: 'CP-01' },
  { key: 'deskripsi', label: 'Rumusan Capaian Pembelajaran', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Rumusan capaian pembelajaran...' },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method: 'POST', body: { table: 'cp', action: 'update', id: row.id, payload } })
      const list = ((data.value as any).cp ??= [])
      const target = list.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method: 'POST', body: { table: 'cp', action: 'create', payload } })
    ;((data.value as any).cp ??= []).unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId(((data.value as any).cp ?? [])) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method: 'POST', body: { table: 'cp', action: 'delete', id: row.id } })
    ;(data.value as any).cp = ((data.value as any).cp || []).filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'cp'"
    title="Capaian Pembelajaran (CP)"
    subtitle="Kompetensi pembelajaran yang harus dicapai peserta didik pada setiap fase perkembangan."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="CP"
    add-label="Tambah CP"
    print-to="/cetak/cp"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :search-keys="['elemen', 'kode', 'deskripsi']"
    search-placeholder="Cari elemen atau kode CP…"
    :initial="{ kode: `CP-0${rows.length + 1}` }"
    @save="save"
    @delete="remove"
  />
</template>
