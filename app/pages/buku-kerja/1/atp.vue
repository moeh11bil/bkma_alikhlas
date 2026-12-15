<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const toast = useToast()
const rows = computed(() => (data.value.atp ?? []).map((item: any) => ({ ...item })))

const totalJp = computed(() => rows.value.reduce((sum: number, r: any) => sum + Number(r.jp || 0), 0))

const stats = computed(() => [
  { label: 'Total Alur', value: rows.value.length, icon: 'route', tone: 'emerald' as const },
  { label: 'Total JP', value: totalJp.value, icon: 'clock', tone: 'blue' as const },
  { label: 'Ganjil', value: rows.value.filter((r: any) => r.semester === 'Ganjil').length, icon: 'calendar', tone: 'violet' as const },
  { label: 'Genap', value: rows.value.filter((r: any) => r.semester === 'Genap').length, icon: 'calendar-days', tone: 'amber' as const },
])

const columns = [
  { key: 'kodeTp', label: 'Kode TP', align: 'center' as const },
  { key: 'alur', label: 'Alur & Aktivitas Pembelajaran' },
  { key: 'jp', label: 'JP', align: 'center' as const },
  { key: 'semester', label: 'Semester', kind: 'badge' as const, align: 'center' as const },
]

const fields = [
  { key: 'kodeTp', label: 'Kode TP', type: 'text' as const, required: true, placeholder: 'TP.10.1' },
  { key: 'jp', label: 'Alokasi JP', type: 'number' as const, required: true, placeholder: '4' },
  { key: 'semester', label: 'Semester', type: 'select' as const, required: true, options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] },
  { key: 'alur', label: 'Alur & Aktivitas Pembelajaran', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Rangkaian aktivitas pembelajaran...' },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method: 'POST', body: { table: 'atp', action: 'update', id: row.id, payload } })
      const list = ((data.value as any).atp ??= [])
      const target = list.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method: 'POST', body: { table: 'atp', action: 'create', payload } })
    ;((data.value as any).atp ??= []).unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId(((data.value as any).atp ?? [])) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method: 'POST', body: { table: 'atp', action: 'delete', id: row.id } })
    ;(data.value as any).atp = ((data.value as any).atp || []).filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'atp'"
    title="Alur Tujuan Pembelajaran (ATP)"
    subtitle="Rangkaian tujuan pembelajaran yang tersusun secara sistematis dan logis dalam satu fase."
    eyebrow="Buku Kerja 1 · Perencanaan"
    entity="Alur TP"
    add-label="Tambah Alur"
    print-to="/cetak/atp"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[{ key: 'semester', label: 'Semester', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] }]"
    :search-keys="['kodeTp', 'alur', 'semester']"
    search-placeholder="Cari kode TP atau alur…"
    :initial="{ kodeTp: 'TP.10.X', jp: 4, semester: 'Ganjil' }"
    @save="save"
    @delete="remove"
  >
    <template #after>
      <div class="flex justify-end">
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
          Total Alokasi JP: {{ totalJp }} JP
        </div>
      </div>
    </template>
  </CrudWorkspace>
</template>
