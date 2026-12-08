import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<{modul?: string; guru?: string; ukuran?: string; status?: string}>(event)
  if (!body?.modul || !body?.guru) throw createError({statusCode:400,statusMessage:'Data log tidak lengkap.'})
  await prisma.pdfLog.create({
    data: {
      modul: body.modul,
      guru: body.guru,
      guruId: user.guruId ?? null,
      ukuran: body.ukuran || '-',
      status: body.status || 'Berhasil',
    },
  })
  return { ok: true }
})
