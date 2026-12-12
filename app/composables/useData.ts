import { seedData, type SeedData } from '~/utils/seed'

export function useData() {
  const data = useState<SeedData>('bkma-data', () => seedData())
  // Jaga agar data dan pengaturan selalu terdefinisi, mencegah crash "data.value is undefined"
  if (!data.value) data.value = seedData()
  if (!data.value.pengaturan) data.value.pengaturan = seedData().pengaturan
  return data
}

export function nextId(rows: Array<{ id: number }>): number {
  return rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1
}

export function resetData() {
  const data = useData()
  data.value = seedData()
}
