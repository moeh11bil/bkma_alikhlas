import { mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { requireUser } from '../../utils/auth'
import { uploadsDir } from '../../utils/uploads'

const MAX_BYTES = 15 * 1024 * 1024
const ALLOWED = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp'])

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').slice(0, 120) || 'buku'
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (!['ADMIN', 'GURU', 'WALI_KELAS'].includes(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Anda tidak berwenang mengunggah berkas.' })
  }

  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'file' && part.data?.length)
  if (!file?.data?.length) {
    throw createError({ statusCode: 400, statusMessage: 'Berkas tidak ditemukan.' })
  }
  if (file.data.length > MAX_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'Ukuran berkas maksimal 15 MB.' })
  }

  const original = file.filename || 'buku.pdf'
  const ext = extname(original).toLowerCase()
  if (!ALLOWED.has(ext)) {
    throw createError({ statusCode: 415, statusMessage: 'Format berkas harus PDF, PNG, JPG, atau WebP.' })
  }

  const dir = join(uploadsDir(), 'buku-pegangan')
  await mkdir(dir, { recursive: true })
  const stored = `${Date.now()}-${safeName(original)}`
  await writeFile(join(dir, stored), file.data)

  const fileType = ext === '.pdf' ? 'PDF' : ext === '.png' ? 'PNG' : ext === '.webp' ? 'WEBP' : 'JPG'
  const sizeKb = file.data.length / 1024
  const fileSize = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(sizeKb))} KB`

  return {
    fileName: original,
    fileUrl: `/api/buku-pegangan/file?name=${encodeURIComponent(stored)}`,
    fileType,
    fileSize,
  }
})
