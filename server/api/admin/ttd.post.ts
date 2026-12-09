import { prisma } from '../../utils/prisma'
import { requireUser } from '../../utils/auth'
import { serializeUser } from '../../utils/serialize'

// Admin dapat memasang atau menghapus TTD milik akun mana pun. Dipakai agar
// tanda tangan kepala madrasah/guru dapat langsung ditautkan ke akun yang benar.
export default defineEventHandler(async (event) => {
  const actor = await requireUser(event)
  if (actor.role !== 'ADMIN') {
    throw createError({ statusCode: 403, statusMessage: 'Hanya admin yang dapat mengatur TTD pengguna.' })
  }

  const body = await readBody<{ userId?: number; gambarUrl?: string | null }>(event)
  const userId = Number(body?.userId)
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'Akun pengguna wajib dipilih.' })
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    include: { guru: true, ttd: true },
  })
  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'Akun pengguna tidak ditemukan.' })
  }

  const gambarUrl = body?.gambarUrl ? String(body.gambarUrl) : ''
  if (gambarUrl) {
    if (gambarUrl.length < 20) {
      throw createError({ statusCode: 400, statusMessage: 'Tanda tangan tidak valid.' })
    }
    const nip = target.nip || target.guru?.nip || target.guru?.nuptk || null
    await prisma.tandaTangan.upsert({
      where: { userId },
      update: { gambarUrl, nip },
      create: { userId, gambarUrl, nip },
    })
    await prisma.ttdAudit.create({
      data: { userId, nama: target.nama, modul: 'PROFIL', aksi: 'Perbarui TTD' },
    })
  } else {
    await prisma.tandaTangan.deleteMany({ where: { userId } })
    await prisma.ttdAudit.create({
      data: { userId, nama: target.nama, modul: 'PROFIL', aksi: 'Hapus TTD' },
    })
  }

  const fresh = await prisma.user.findUnique({
    where: { id: userId },
    include: { guru: true, ttd: true },
  })
  return { user: serializeUser(fresh) }
})
