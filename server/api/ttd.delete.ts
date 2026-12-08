import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'
import { serializeUser } from '../utils/serialize'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  await prisma.tandaTangan.deleteMany({ where: { userId: user.id } })
  await prisma.ttdAudit.create({ data: { userId: user.id, nama: user.nama, modul: 'PROFIL', aksi: 'Hapus TTD' } })
  const fresh = await prisma.user.findUnique({ where: { id: user.id }, include: { guru: true, ttd: true } })
  return { user: serializeUser(fresh) }
})
