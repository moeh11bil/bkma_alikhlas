import { seedData, type SeedData } from '~/utils/seed'

export function useData() {
  return useState<SeedData>('bkma-data', () => seedData())
}

export function nextId(rows: Array<{ id: number }>): number {
  return rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1
}

export function resetData() {
  const data = useData()
  data.value = seedData()
}
