import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'
import { hashPassword, verifyPassword } from '../utils/password'
import { serializeUser } from '../utils/serialize'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody(event) || {}
  if (body.email && typeof body.email !== 'string') throw createError({statusCode:400,statusMessage:'Email tidak valid'})
  if (body.newPassword && String(body.newPassword).length < 6) throw createError({statusCode:400,statusMessage:'Kata sandi baru minimal 6 karakter'})

  const data: any = {}
  if (body.nama) data.nama = body.nama
  if (body.email) data.email = body.email.toLowerCase()
  if (body.nip !== undefined) data.nip = body.nip
  if (body.jabatan !== undefined) data.jabatan = body.jabatan

  if (body.newPassword) {
    if (!body.currentPassword) throw createError({ statusCode: 400, statusMessage: 'Kata sandi saat ini wajib diisi.' })
    const ok = verifyPassword(body.currentPassword, user.password)
    if (!ok) throw createError({ statusCode: 400, statusMessage: 'Kata sandi saat ini tidak sesuai.' })
    data.password = await hashPassword(body.newPassword)
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    include: { guru: true, ttd: true },
  })

  // sync guru basic fields
  if (updated.guruId) {
    await prisma.guru.update({ where: { id: updated.guruId }, data: { nama: updated.nama, email: updated.email, nip: updated.nip || undefined } }).catch(() => {})
  }

  return { user: serializeUser(updated) }
})
