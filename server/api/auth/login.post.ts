import { prisma } from '../../utils/prisma'
import { clearImpersonation, setSession } from '../../utils/auth'
import { hashPassword, verifyPassword } from '../../utils/password'
import { serializeUser } from '../../utils/serialize'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event)
  const email = String(body?.email || '').trim().toLowerCase()
  const password = String(body?.password || '')
  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'Email dan kata sandi wajib diisi.' })
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { guru: true, ttd: true },
  })

  if (!user || !user.password) {
    throw createError({ statusCode: 401, statusMessage: 'Email atau kata sandi salah.' })
  }

  const ok = verifyPassword(password, user.password)
  if (!ok) {
    throw createError({ statusCode: 401, statusMessage: 'Email atau kata sandi salah.' })
  }

  if (user.status !== 'AKTIF') {
    throw createError({ statusCode: 403, statusMessage: 'Akun Anda tidak aktif. Hubungi admin madrasah.' })
  }

  // upgrade plaintext legacy password
  if (!user.password.startsWith('scrypt:')) {
    await prisma.user.update({ where: { id: user.id }, data: { password: hashPassword(password) } })
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } })
  const fresh = await prisma.user.findUnique({ where: { id: user.id }, include: { guru: true, ttd: true } })
  clearImpersonation(event)
  setSession(event, user.id)
  return { user: serializeUser(fresh) }
})
