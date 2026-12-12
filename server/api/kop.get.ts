import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { uploadsDir } from '../utils/uploads'

export default defineEventHandler(async (event) => {
  try {
    const data = await readFile(join(uploadsDir(), 'kop-surat.webp'))
    setHeader(event, 'Content-Type', 'image/webp')
    setHeader(event, 'Content-Length', String(data.length))
    setHeader(event, 'Cache-Control', getQuery(event).v ? 'public, max-age=31536000, immutable' : 'no-cache')
    return data
  } catch {
    setHeader(event, 'Cache-Control', 'no-store')
    return sendRedirect(event, '/logo.svg', 302)
  }
})
