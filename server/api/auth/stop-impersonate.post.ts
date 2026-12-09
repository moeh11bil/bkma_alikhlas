import { prisma } from '../../utils/prisma'
import { clearImpersonation, getImpersonator, setSession } from '../../utils/auth'
import { serializeUser } from '../../utils/serialize'

export default defineEventHandler(async (event) => {
  const admin = await getImpersonator(event)
  if (!admin) {
    throw createError({ statusCode: 400, statusMessage: 'Tidak ada sesi impersonate yang aktif.' })
  }

  const fresh = await prisma.user.findUnique({
    where: { id: admin.id },
    include: { guru: true, ttd: true },
  })
  if (!fresh || fresh.status !== 'AKTIF') {
    clearImpersonation(event)
    throw createError({ statusCode: 403, statusMessage: 'Akun admin asal tidak lagi aktif.' })
  }

  setSession(event, fresh.id)
  clearImpersonation(event)

  return { user: serializeUser(fresh) }
})
