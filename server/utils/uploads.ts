import { join } from 'node:path'

// Saat pratinjau/produksi, Nitro dijalankan dari dalam folder .output, sedangkan
// berkas unggahan disimpan di folder .data milik proyek. Arahkan ke folder proyek
// agar logo yang diunggah tetap terbaca.
export function uploadsDir() {
  const configured = process.env.BKMA_DATA_DIR
  if (configured) return join(configured, 'uploads')
  const cwd = process.cwd()
  const base = /[\\/]\.output$/.test(cwd) ? join(cwd, '..') : cwd
  return join(base, '.data', 'uploads')
}
