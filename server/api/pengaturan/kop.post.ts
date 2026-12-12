import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { prisma } from '../../utils/prisma'
import { requireUser } from '../../utils/auth'
import { uploadsDir } from '../../utils/uploads'

const MAX_BYTES = 4 * 1024 * 1024

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (user.role !== 'ADMIN') {
    throw createError({ statusCode: 403, statusMessage: 'Hanya admin yang dapat mengunggah kop surat.' })
  }

  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'kop' && part.data?.length)
  if (!file?.data?.length) {
    throw createError({ statusCode: 400, statusMessage: 'Berkas kop surat tidak ditemukan.' })
  }
  if (file.data.length > MAX_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'Ukuran kop surat maksimal 4 MB.' })
  }

  const isWebp =
    file.data.subarray(0, 4).toString('ascii') === 'RIFF' &&
    file.data.subarray(8, 12).toString('ascii') === 'WEBP'
  if (!isWebp) {
    throw createError({ statusCode: 415, statusMessage: 'Kop surat harus berupa gambar WebP.' })
  }

  const directory = uploadsDir()
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'kop-surat.webp'), file.data)

  const url = `/api/kop?v=${Date.now()}`
  const updated = await prisma.pengaturan.updateMany({ where: { id: 1 }, data: { kopSurat: url } })
  if (!updated.count) {
    throw createError({ statusCode: 404, statusMessage: 'Pengaturan madrasah belum tersedia.' })
  }

  return { url, bytes: file.data.length }
})
