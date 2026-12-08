import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `scrypt:${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string) {
  if (!stored.startsWith('scrypt:')) return password === stored
  const [, salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const derived = scryptSync(password, salt, 64)
  const saved = Buffer.from(hash, 'hex')
  if (saved.length !== derived.length) return false
  return timingSafeEqual(saved, derived)
}
