import { prisma } from '../../utils/prisma'
import { requireUser } from '../../utils/auth'
import { hashPassword } from '../../utils/password'
import { serializeUser } from '../../utils/serialize'

function toRole(role: string) {
  const r = String(role || '').toLowerCase()
  if (r === 'wali_kelas') return 'WALI_KELAS'
  if (r === 'kepala') return 'KEPALA'
  if (r === 'admin') return 'ADMIN'
  return 'GURU'
}

function normalizeIds(value: any): number[] {
  if (!Array.isArray(value)) return []
  const ids = value
    .map((item) => Number(item))
    .filter((id) => Number.isInteger(id) && id > 0)
  return [...new Set(ids)]
}

const BULK_DELETE_LIMIT = 500

export default defineEventHandler(async (event) => {
  const actor = await requireUser(event)
  if (actor.role !== 'ADMIN') throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  const body = await readBody<{ action?: string; id?: number; ids?: any; payload?: any }>(event)
  const action = String(body?.action || '')
  const payload = body?.payload || {}

  if (action === 'create') {
    const role = toRole(payload.role) as any
    if (role === 'GURU' || role === 'WALI_KELAS') {
      throw createError({ statusCode: 400, statusMessage: 'Akun guru/wali kelas dibuat otomatis dari Data Guru. Tambah guru di menu Data Guru.' })
    }
    const password = String(payload.password || 'demo123')
    const user = await prisma.user.create({
      data: {
        nama: payload.nama,
        email: String(payload.email).toLowerCase(),
        password: hashPassword(password),
        role,
        status: payload.status === 'NONAKTIF' || payload.status === 'Nonaktif' ? 'NONAKTIF' : 'AKTIF',
        avatar: payload.avatar || null,
        nip: payload.nip || null,
        jabatan: payload.jabatan || null,
        guruId: payload.guruId ? Number(payload.guruId) : null,
      },
      include: { guru: true, ttd: true },
    })
    return { user: serializeUser(user) }
  }

  if (action === 'update') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    const data: any = {
      nama: payload.nama,
      email: String(payload.email).toLowerCase(),
      role: toRole(payload.role),
      status: payload.status === 'NONAKTIF' || payload.status === 'Nonaktif' ? 'NONAKTIF' : 'AKTIF',
      avatar: payload.avatar || null,
      nip: payload.nip || null,
      jabatan: payload.jabatan || null,
      guruId: payload.guruId ? Number(payload.guruId) : null,
    }
    if (payload.password) data.password = hashPassword(String(payload.password))
    const user = await prisma.user.update({ where: { id }, data, include: { guru: true, ttd: true } })
    return { user: serializeUser(user) }
  }

  if (action === 'delete') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    if (id === actor.id) throw createError({ statusCode: 400, statusMessage: 'Tidak dapat menghapus akun sendiri.' })
    await prisma.user.delete({ where: { id } })
    return { ok: true }
  }

  if (action === 'delete-many') {
    const ids = normalizeIds(body?.ids)
    if (!ids.length) throw createError({ statusCode: 400, statusMessage: 'Pilih minimal satu akun.' })
    if (ids.length > BULK_DELETE_LIMIT) {
      throw createError({ statusCode: 400, statusMessage: `Maksimal ${BULK_DELETE_LIMIT} akun sekali hapus.` })
    }
    // Akun yang sedang dipakai tidak boleh ikut terhapus, walaupun terpilih.
    const deletable = ids.filter((id) => id !== actor.id)
    if (!deletable.length) {
      throw createError({ statusCode: 400, statusMessage: 'Tidak dapat menghapus akun sendiri.' })
    }
    const result = await prisma.user.deleteMany({ where: { id: { in: deletable } } })
    return { ok: true, count: result.count, skippedSelf: deletable.length !== ids.length }
  }

  if (action === 'reset-password') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    const password = String(payload.password || 'demo123')
    await prisma.user.update({ where: { id }, data: { password: hashPassword(password) } })
    return { ok: true }
  }

  if (action === 'toggle-status') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'User tidak ditemukan.' })
    const user = await prisma.user.update({
      where: { id },
      data: { status: existing.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF' },
      include: { guru: true, ttd: true },
    })
    return { user: serializeUser(user) }
  }

  throw createError({ statusCode: 400, statusMessage: 'Aksi tidak didukung.' })
})
