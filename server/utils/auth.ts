import { deleteCookie, getCookie, H3Event, setCookie } from 'h3'
import { prisma } from './prisma'

const SESSION_COOKIE = 'bkma_session'

export function setSession(event: H3Event, userId: number) {
  setCookie(event, SESSION_COOKIE, String(userId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
}

export function clearAuthSession(event: H3Event) {
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}

export async function getSessionUser(event: H3Event) {
  const raw = getCookie(event, SESSION_COOKIE)
  const id = Number(raw)
  if (!raw || !id) return null
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      guru: true,
      ttd: true,
    },
  })
  if (!user || user.status !== 'AKTIF') {
    if (user) clearAuthSession(event)
    return null
  }
  return user
}

export async function requireUser(event: H3Event) {
  const user = await getSessionUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
  return user
}
