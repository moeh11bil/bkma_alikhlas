import { deleteCookie, getCookie, H3Event, setCookie } from 'h3'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { prisma } from './prisma'

const SESSION_COOKIE = 'bkma_session'
const IMPERSONATOR_COOKIE = 'bkma_impersonator'

function signImpersonation(adminId: number, targetId: number, secret: string) {
  return createHmac('sha256', secret).update(`${adminId}:${targetId}`).digest('hex')
}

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
  deleteCookie(event, IMPERSONATOR_COOKIE, { path: '/' })
}

export function setImpersonation(
  event: H3Event,
  admin: { id: number; password: string },
  targetId: number
) {
  const signature = signImpersonation(admin.id, targetId, admin.password)
  setCookie(event, IMPERSONATOR_COOKIE, `${admin.id}:${signature}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
}

export function clearImpersonation(event: H3Event) {
  deleteCookie(event, IMPERSONATOR_COOKIE, { path: '/' })
}

export async function getImpersonator(event: H3Event) {
  const raw = getCookie(event, IMPERSONATOR_COOKIE)
  if (!raw) return null

  const [rawId, signature] = raw.split(':')
  const id = Number(rawId)
  const targetId = Number(getCookie(event, SESSION_COOKIE))
  if (!id || !signature || !targetId) {
    clearImpersonation(event)
    return null
  }

  const admin = await prisma.user.findUnique({
    where: { id },
    include: { guru: true, ttd: true },
  })
  if (!admin || admin.role !== 'ADMIN' || admin.status !== 'AKTIF') {
    clearImpersonation(event)
    return null
  }

  const expected = signImpersonation(admin.id, targetId, admin.password)
  const given = Buffer.from(signature)
  const valid = Buffer.from(expected)
  if (given.length !== valid.length || !timingSafeEqual(given, valid)) {
    clearImpersonation(event)
    return null
  }
  return admin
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
