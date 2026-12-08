import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<{modul?: string; aksi?: string}>(event)
  if (!body?.modul || !body?.aksi) throw createError({statusCode:400,statusMessage:'Data audit tidak lengkap.'})
  await prisma.ttdAudit.create({
    data: { userId: user.id, nama: user.nama, modul: body.modul, aksi: body.aksi },
  })
  return { ok: true }
})
