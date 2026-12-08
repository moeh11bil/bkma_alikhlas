<script setup lang="ts">
import { computed } from 'vue'
import { nextId } from '~/composables/useData'
import { formatDate } from '~/utils/format'

definePageMeta({ roles: ['guru', 'wali_kelas', 'kepala'] })

const data = useData()
const { user, role } = useAuth()
const toast = useToast()

const isKepala = computed(() => role.value === 'kepala')
const guru = computed(() => data.value.guru.find((item) => item.id === user.value?.guruId))

const rows = computed(() =>
  data.value.tindakLanjut
    .filter((item) => isKepala.value || item.guruId == null || item.guruId === user.value?.guruId)
    .map((item) => ({ ...item }))
)

const stats = computed(() => {
  const aktif = rows.value.filter((item) => item.status === 'Berjalan').length
  const selesai = rows.value.filter((item) => item.status === 'Selesai').length
  const progres = rows.value.length
    ? Math.round(rows.value.reduce((sum, item) => sum + Number(item.progres), 0) / rows.value.length)
    : 0
  return [
    { label: 'Program Tercatat', value: rows.value.length, icon: 'arrow-up-right', tone: 'emerald' as const, hint: 'tindak lanjut' },
    { label: 'Sedang Berjalan', value: aktif, icon: 'activity', tone: 'blue' as const },
    { label: 'Selesai', value: selesai, icon: 'check-circle-2', tone: 'violet' as const },
    { label: 'Rata-rata Progres', value: `${progres}%`, icon: 'trending-up', tone: 'amber' as const, progress: progres },
  ]
})

const fields = [
  { key: 'program', label: 'Program Tindak Lanjut', type: 'text' as const, required: true, span: 2 as const, placeholder: 'Contoh: Pendampingan tutor sebaya…' },
  { key: 'sasaran', label: 'Sasaran', type: 'text' as const, required: true, placeholder: 'Kelas / kelompok guru' },
  { key: 'penanggungJawab', label: 'Penanggung Jawab', type: 'text' as const, required: true },
  { key: 'target', label: 'Target Selesai', type: 'date' as const, required: true },
  { key: 'status', label: 'Status', type: 'select' as const, required: true, options: [
    { value: 'Direncanakan', label: 'Direncanakan' },
    { value: 'Berjalan', label: 'Berjalan' },
    { value: 'Selesai', label: 'Selesai' },
  ] },
  { key: 'progres', label: 'Progres (%)', type: 'number' as const, required: true, min: 0, max: 100 },
]

const columns = [
  { key: 'program', label: 'Program Tindak Lanjut', kind: 'sub' as const, subKey: 'sasaran' },
  { key: 'penanggungJawab', label: 'Penanggung Jawab' },
  { key: 'target', label: 'Target', kind: 'date' as const },
  { key: 'status', label: 'Status', kind: 'badge' as const, align: 'center' as const },
  { key: 'progres', label: 'Progres', kind: 'progress' as const, align: 'center' as const },
]

async function save(payload: Record<string, any>, row: Record<string, any> | null) {
  try {
    if (row) {
      await $fetch('/api/crud', { method:'POST', body:{ table:'tindakLanjut', action:'update', id: row.id, payload } })
      const target = (data.value as any).tindakLanjut.find((item: any) => item.id === row.id)
      if (target) Object.assign(target, payload)
      toast.success('Data diperbarui')
      return
    }
    const res = await $fetch<any>('/api/crud', { method:'POST', body:{ table:'tindakLanjut', action:'create', payload } })
    ;(data.value as any).tindakLanjut.unshift({ ...(res?.row || {}), ...payload, id: res?.row?.id ?? nextId((data.value as any).tindakLanjut) })
    toast.success('Data ditambahkan')
  } catch (e: any) {
    toast.error('Gagal menyimpan', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}

async function remove(row: Record<string, any>) {
  try {
    await $fetch('/api/crud', { method:'POST', body:{ table:'tindakLanjut', action:'delete', id: row.id } })
    ;(data.value as any).tindakLanjut = (data.value as any).tindakLanjut.filter((item: any) => item.id !== row.id)
  } catch (e: any) {
    toast.error('Gagal menghapus', e?.data?.statusMessage || 'Periksa koneksi server.')
  }
}
</script>

<template>
  <CrudWorkspace
    :persist-table="'tindakLanjut'"
    :extra="{ guruId: user?.guruId ?? null }"
    title="Program Tindak Lanjut"
    subtitle="Ubah hasil evaluasi diri menjadi program nyata dengan target dan progres terukur."
    eyebrow="Buku Kerja 4 · Refleksi & Pengembangan"
    entity="Program"
    add-label="Tambah Program"
    print-to="/cetak/tindak-lanjut"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :stats="stats"
    :filters="[
      { key: 'status', label: 'Semua Status', options: [
        { value: 'Direncanakan', label: 'Direncanakan' },
        { value: 'Berjalan', label: 'Berjalan' },
        { value: 'Selesai', label: 'Selesai' },
      ] },
    ]"
    :search-keys="['program', 'sasaran', 'penanggungJawab', 'status']"
    search-placeholder="Cari program atau sasaran…"
    :initial="{
      penanggungJawab: guru?.nama || user?.nama || '',
      target: new Date().toISOString().slice(0, 10),
      status: 'Direncanakan',
      progres: 0,
    }"
    form-description="Program yang baik memiliki sasaran jelas, penanggung jawab, dan tenggat waktu."
    @save="save"
    @delete="remove"
  >
    <template #before>
      <div class="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div class="card flex items-start gap-3 p-4">
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <AppIcon name="arrow-up-right" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-800">Dari refleksi menuju perbaikan</p>
            <p class="mt-1 text-[11px] leading-relaxed text-slate-500">
              Setiap program tindak lanjut sebaiknya menjawab satu kelemahan yang tercatat pada evaluasi diri.
              Tinjau progres secara berkala agar tidak berhenti di perencanaan.
            </p>
          </div>
        </div>
        <div class="card p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Evaluasi terkait</p>
          <p class="mt-1 text-xs font-semibold text-slate-800">{{ data.evaluasi?.periode || 'Belum ada evaluasi' }}</p>
          <p class="mt-0.5 text-[11px] text-slate-500">Diperbarui {{ data.evaluasi?.updatedAt || '—' }}</p>
          <NuxtLink to="/buku-kerja/4/evaluasi" class="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline">
            Buka evaluasi diri <AppIcon name="arrow-right" class="h-3 w-3" />
          </NuxtLink>
        </div>
      </div>
    </template>

    <template #cell-program="{ row }">
      <p class="max-w-sm font-medium leading-snug text-slate-700">{{ row.program }}</p>
      <p class="mt-0.5 text-[10px] text-slate-400">{{ row.sasaran }}</p>
    </template>
    <template #cell-target="{ row }">
      <span class="text-xs text-slate-500">{{ formatDate(row.target) }}</span>
    </template>
  </CrudWorkspace>
</template>
