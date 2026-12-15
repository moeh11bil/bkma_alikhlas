import { readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { requireUser } from '../../utils/auth'
import { uploadsDir } from '../../utils/uploads'

const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
}

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const query = getQuery(event)
  const name = String(query.name || '')
  if (!name) throw createError({ statusCode: 400, statusMessage: 'Nama berkas tidak valid.' })

  // cegah path traversal
  const safe = basename(name)
  if (safe !== name) throw createError({ statusCode: 400, statusMessage: 'Nama berkas tidak valid.' })

  const ext = extname(safe).toLowerCase()
  const contentType = MIME[ext]
  if (!contentType) throw createError({ statusCode: 400, statusMessage: 'Tipe berkas tidak didukung.' })

  const path = join(uploadsDir(), 'buku-pegangan', safe)
  try {
    const data = await readFile(path)
    setResponseHeader(event, 'Content-Type', contentType)
    setResponseHeader(event, 'Content-Disposition', `inline; filename="${safe}"`)
    setResponseHeader(event, 'Cache-Control', 'private, max-age=3600')
    return data
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Berkas tidak ditemukan.' })
  }
})
