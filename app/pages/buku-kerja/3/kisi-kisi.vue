<script setup lang="ts">
definePageMeta({ roles: ['guru', 'wali_kelas'] })
import { computed } from 'vue'
import { nextId } from '~/composables/useData'

const data = useData()
const toast = useToast()

const rows = computed(() => (data.value.kisiKisi ?? []).map((item: any) => ({ ...item })))

const stats = computed(() => {
  const levels = new Set(rows.value.map((item: any) => item.levelKognitif).filter(Boolean))
  const bentuk = new Set(rows.value.map((item: any) => item.bentukSoal).filter(Boolean))
  return [
    { label: 'Total Kisi-Kisi', value: rows.value.length, icon: 'file-spreadsheet', tone: 'emerald' as const },
    { label: 'Level Kognitif', value: levels.size, icon: 'layers', tone: 'blue' as const },
    { label: 'Bentuk Soal', value: bentuk.size, icon: 'check-square', tone: 'violet' as const },
    { label: 'Cakupan Materi', value: new Set(rows.value.map((item: any) => item.materi).filter(Boolean)).size, icon: 'book-open', tone: 'amber' as const },
  ]
})

const columns = [
  { key: 'kodeTp', label: 'Kode TP', align: 'center' as const },
  { key: 'materi', label: 'Lingkup Materi' },
  { key: 'indikatorSoal', label: 'Indikator Soal' },
  { key: 'levelKognitif', label: 'Level Kognitif', kind: 'badge' as const },
  { key: 'bentukSoal', label: 'Bentuk Soal' },
  { key: 'noSoal', label: 'No Soal', align: 'center' as const },
]

const fields = [
  { key: 'kodeTp', label: 'Kode TP', type: 'text' as const, required: true, placeholder: 'Contoh: TP.10.1' },
  { key: 'noSoal', label: 'Nomor Soal', type: 'text' as const, required: true, placeholder: '1-3' },
  { key: 'materi', label: 'Lingkup Materi', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Materi yang diujikan' },
  { key: 'indikatorSoal', label: 'Indikator Soal', type: 'textarea' as const, required: true, span: 2 as const, placeholder: 'Rumusan indikator soal yang terukur' },
  { key: 'levelKognitif', label: 'Level Kognitif', type: 'select' as const, required: true, options: [
    { value: 'L1 (Pemahaman)', label: 'L1 (Pemahaman)' },
    { value: 'L2 (Aplikasi)', label: 'L2 (Aplikasi)' },
    { value: 'L3 (Penalaran)', label: 'L3 (Penalaran)' },
  ] },
  { key: 'bentukSoal', label: 'Bentuk Soal', type: 'select' as const, required: true, options: [
    { value: 'Pilihan Ganda', label: 'Pilihan Ganda' },
    { value: 'Pilihan Ganda Kompleks', label: 'Pilihan Ganda Kompleks' },
    { value: 'Isian Singkat', label: 'Isian Singkat' },
    { value: 'Uraian', label: 'Uraian' },
    { value: 'Menjodohkan', label: 'Menjodohkan' },
    { value: 'Benar/Salah', label: 'Benar/Salah' },
  ] },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method: 'POST', body: { table: 'kisiKisi', action: 'update', id: row.id, payload } })
      const list = ((data.value as any).kisiKisi ??= [])
      const target = list.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method: 'POST', body: { table: 'kisiKisi', action: 'create', payload } })
    ;((data.value as any).kisiKisi ??= []).unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId(((data.value as any).kisiKisi ?? [])) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method: 'POST', body: { table: 'kisiKisi', action: 'delete', id: row.id } })
    ;(data.value as any).kisiKisi = ((data.value as any).kisiKisi || []).filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'kisiKisi'"
    title="Kumpulan Kisi-Kisi Soal"
    subtitle="Matriks penyusunan instrumen asesmen formatif dan sumatif berbasis indikator pencapaian."
    eyebrow="Buku Kerja 3 · Pelaksanaan"
    entity="Kisi-Kisi"
    add-label="Tambah Kisi-Kisi"
    print-to="/cetak/kisi-kisi"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :search-keys="['kodeTp', 'materi', 'indikatorSoal', 'levelKognitif', 'bentukSoal', 'noSoal']"
    search-placeholder="Cari kode TP, materi, atau indikator soal…"
    :initial="{ levelKognitif: 'L2 (Aplikasi)', bentukSoal: 'Pilihan Ganda' }"
    @save="save"
    @delete="remove"
  />
</template>
