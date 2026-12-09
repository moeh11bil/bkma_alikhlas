import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'
import { serializeUser } from '../utils/serialize'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<{gambarUrl?: string}>(event)
  if (!body?.gambarUrl || String(body.gambarUrl).length < 20) throw createError({statusCode:400,statusMessage:'Tanda tangan tidak valid.'})

  await prisma.tandaTangan.upsert({
    where: { userId: user.id },
    update: { gambarUrl: body.gambarUrl, nip: user.nip || user.guru?.nip || user.guru?.nuptk || null },
    create: { userId: user.id, gambarUrl: body.gambarUrl, nip: user.nip || user.guru?.nip || user.guru?.nuptk || null },
  })

  await prisma.ttdAudit.create({
    data: { userId: user.id, nama: user.nama, modul: 'PROFIL', aksi: 'Perbarui TTD' },
  })

  const fresh = await prisma.user.findUnique({ where: { id: user.id }, include: { guru: true, ttd: true } })
  return { user: serializeUser(fresh) }
})
