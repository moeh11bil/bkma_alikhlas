import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'
import { kepalaFromUsers } from '../utils/pengaturan'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (user.role !== 'ADMIN') throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  const body = await readBody<{
    namaMadrasah?: string
    namaSingkat?: string
    alamat?: string
    kontak?: string
    website?: string
    npsn?: string
    logo?: string
    kopSurat?: string | null
    semester?: string
    tahunAjaran?: string
    tempatCetak?: string
    kaldikAwal?: string
    kaldikAkhir?: string
  }>(event)
  // Nama/NIP kepala tidak lagi disimpan di pengaturan; nilainya diturunkan
  // dari akun ber-role KEPALA saat data dikirim ke klien.
  const data: any = {
    namaMadrasah: body.namaMadrasah,
    namaSingkat: body.namaSingkat,
    alamat: body.alamat,
    kontak: body.kontak,
    website: body.website,
    npsn: body.npsn,
    logo: body.logo,
    kopSurat: body.kopSurat,
    semester: body.semester,
    tahunAjaran: body.tahunAjaran,
    tempatCetak: body.tempatCetak,
  }
  if (body.kaldikAwal) data.kaldikAwal = new Date(body.kaldikAwal)
  if (body.kaldikAkhir) data.kaldikAkhir = new Date(body.kaldikAkhir)
  const row = await prisma.pengaturan.upsert({
    where: { id: 1 },
    update: data,
    // Kolom lama tetap diisi kosong saat baris pertama kali dibuat; nilai yang
    // dipakai aplikasi selalu diturunkan dari akun ber-role KEPALA.
    create: { id: 1, kepala: '', nipKepala: '', ...data },
  })
  const kepala = kepalaFromUsers(
    await prisma.user.findMany({ where: { role: 'KEPALA' }, include: { guru: true } })
  )
  return {
    pengaturan: {
      ...row,
      kepala: kepala.nama ?? row.kepala,
      nipKepala: kepala.nip ?? row.nipKepala,
    },
  }
})
