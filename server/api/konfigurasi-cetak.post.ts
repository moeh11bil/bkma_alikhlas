import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'

function normalizePihak(value: unknown) {
  if (Array.isArray(value)) return value
  return String(value || '').split(',').map((s) => s.trim()).filter(Boolean)
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (user.role !== 'ADMIN') throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  const body = await readBody<{
    action?: string
    modul?: string
    payload?: {
      modul?: string
      label?: string
      pihak?: string | string[]
      orientasi?: string
      kertas?: string
      aktif?: boolean | string
    }
  }>(event)
  const action = String(body?.action || 'upsert')
  if (action === 'delete') {
    const modul = String(body?.modul || '')
    if (!modul) throw createError({ statusCode: 400, statusMessage: 'Modul wajib diisi.' })
    await prisma.konfigurasiCetak.delete({ where: { modul } })
    return { ok: true }
  }
  const payload = body?.payload || body
  const modul = String(payload.modul || '').trim().toUpperCase()
  if (!modul || !payload.label) throw createError({ statusCode: 400, statusMessage: 'Data tidak lengkap.' })
  const row = await prisma.konfigurasiCetak.upsert({
    where: { modul },
    update: {
      label: payload.label,
      pihak: normalizePihak(payload.pihak) as any,
      orientasi: payload.orientasi || 'portrait',
      kertas: payload.kertas || 'A4',
      aktif: !!payload.aktif,
    },
    create: {
      modul,
      label: payload.label,
      pihak: normalizePihak(payload.pihak) as any,
      orientasi: payload.orientasi || 'portrait',
      kertas: payload.kertas || 'A4',
      aktif: !!payload.aktif,
    },
  })
  return { row }
})
