import { prisma } from '../../utils/prisma'
import { getImpersonator, requireUser, setImpersonation, setSession } from '../../utils/auth'
import { serializeUser } from '../../utils/serialize'

export default defineEventHandler(async (event) => {
  const actor = await requireUser(event)
  if (actor.role !== 'ADMIN') {
    throw createError({ statusCode: 403, statusMessage: 'Hanya admin yang dapat masuk ke akun lain.' })
  }

  const body = await readBody<{ id?: number }>(event)
  const id = Number(body?.id)
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Akun tujuan wajib dipilih.' })

  // Jika admin sudah sedang impersonate admin lain, pertahankan admin asli sebagai pemilik sesi.
  const owner = (await getImpersonator(event)) ?? actor
  if (id === owner.id) {
    throw createError({ statusCode: 400, statusMessage: 'Anda tidak dapat masuk ke akun Anda sendiri.' })
  }

  const target = await prisma.user.findUnique({
    where: { id },
    include: { guru: true, ttd: true },
  })
  if (!target) throw createError({ statusCode: 404, statusMessage: 'Akun tujuan tidak ditemukan.' })
  if (target.status !== 'AKTIF') {
    throw createError({ statusCode: 400, statusMessage: 'Akun tujuan sedang tidak aktif.' })
  }

  setImpersonation(event, owner, target.id)
  setSession(event, target.id)

  return {
    user: serializeUser(target),
    impersonator: serializeUser(owner),
  }
})
