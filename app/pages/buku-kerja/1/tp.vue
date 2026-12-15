<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const toast = useToast()
const rows = computed(() => (data.value.tp ?? []).map((item: any) => ({ ...item })))

const stats = computed(() => [
  { label: 'Total TP', value: rows.value.length, icon: 'list-checks', tone: 'emerald' as const },
  { label: 'Kode CP', value: new Set(rows.value.map((r: any) => r.kodeCp).filter(Boolean)).size, icon: 'target', tone: 'blue' as const },
  { label: 'Lingkup Materi', value: new Set(rows.value.map((r: any) => r.lingkupMateri).filter(Boolean)).size, icon: 'book-open', tone: 'violet' as const },
  { label: 'Tujuan Terisi', value: rows.value.filter((r: any) => r.tujuan).length, icon: 'check-circle', tone: 'amber' as const },
])

const columns = [
  { key: 'kodeCp', label: 'Kode CP', align: 'center' as const },
  { key: 'kodeTp', label: 'Kode TP', align: 'center' as const },
  { key: 'lingkupMateri', label: 'Lingkup Materi' },
  { key: 'tujuan', label: 'Rumusan Tujuan Pembelajaran' },
]

const fields = [
  { key: 'kodeCp', label: 'Kode CP', type: 'text' as const, required: true, placeholder: 'CP-01' },
  { key: 'kodeTp', label: 'Kode TP', type: 'text' as const, required: true, placeholder: 'TP.10.1' },
  { key: 'lingkupMateri', label: 'Lingkup Materi', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Lingkup materi' },
  { key: 'tujuan', label: 'Rumusan Tujuan Pembelajaran', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Rumusan tujuan pembelajaran...' },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method: 'POST', body: { table: 'tp', action: 'update', id: row.id, payload } })
      const list = ((data.value as any).tp ??= [])
      const target = list.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method: 'POST', body: { table: 'tp', action: 'create', payload } })
    ;((data.value as any).tp ??= []).unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId(((data.value as any).tp ?? [])) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method: 'POST', body: { table: 'tp', action: 'delete', id: row.id } })
    ;(data.value as any).tp = ((data.value as any).tp || []).filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'tp'"
    title="Tujuan Pembelajaran (TP)"
    subtitle="Penjabaran kompetensi dan lingkup materi yang diturunkan dari Capaian Pembelajaran."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="TP"
    add-label="Tambah TP"
    print-to="/cetak/tp"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :search-keys="['kodeCp', 'kodeTp', 'lingkupMateri', 'tujuan']"
    search-placeholder="Cari kode TP atau materi…"
    :initial="{ kodeCp: 'CP-01', kodeTp: `TP.10.${rows.length + 1}` }"
    @save="save"
    @delete="remove"
  />
</template>
