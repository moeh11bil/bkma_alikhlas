export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export function formatDate(value?: string | Date | null, withDay = false): string {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return String(value)
  const day = withDay ? `${DAYS_ID[date.getDay()]}, ` : ''
  return `${day}${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const time = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
  return `${formatDate(date)} · ${time}`
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function computeFinal(tugas: number, uts: number, uas: number): number {
  return Math.round(tugas * 0.3 + uts * 0.35 + uas * 0.35)
}

export function scoreTone(score: number, kkm = 75): 'green' | 'amber' | 'rose' {
  if (score >= kkm + 10) return 'green'
  if (score >= kkm) return 'green'
  if (score >= kkm - 8) return 'amber'
  return 'rose'
}

export function initials(name = ''): string {
  return name
    .replace(/[^A-Za-z\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function percent(part: number, total: number): number {
  if (!total) return 0
  return Math.round((part / total) * 100)
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}
