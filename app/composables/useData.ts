import { seedData, type SeedData } from '~/utils/seed'

export function useData() {
  const data = useState<SeedData>('bkma-data', () => seedData())
  // Jaga agar data dan pengaturan selalu terdefinisi, mencegah crash "data.value is undefined"
  if (!data.value) data.value = seedData()
  if (!data.value.pengaturan) data.value.pengaturan = seedData().pengaturan
  return data
}

export function nextId(rows: Array<{ id: number }>): number {
  if (!rows.length) return 1
  const maxId = rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0)
  return maxId + 1
}

export function resetData() {
  const data = useData()
  data.value = seedData()
}
