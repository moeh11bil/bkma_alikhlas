import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'

const tableMap: Record<string, any> = {
  guru: prisma.guru,
  mapel: prisma.mapel,
  kelas: prisma.kelas,
  siswa: prisma.siswa,
  jurnal: prisma.jurnal,
  jadwal: prisma.jadwal,
  analisis: prisma.analisis,
  silabus: prisma.silabus,
  rpp: prisma.rpp,
  kkm: prisma.kkm,
  kaldikEvent: prisma.kaldikEvent,
  alokasi: prisma.alokasiWaktu,
  prota: prisma.prota,
  promes: prisma.promes,
  kodeEtik: prisma.kodeEtik,
  nilai: prisma.nilai,
  kehadiranSiswa: prisma.kehadiranSiswa,
  butirSoal: prisma.butirSoal,
  remedial: prisma.remedial,
  dayaSerap: prisma.dayaSerap,
  evaluasiDiri: prisma.evaluasiDiri,
  tindakLanjut: prisma.tindakLanjut,
  agendaKelas: prisma.agendaKelas,
  persetujuan: prisma.persetujuan,
  konfigurasiCetak: prisma.konfigurasiCetak,
  pengaturan: prisma.pengaturan,
}

function toInt(v: any) {
  if (v === '' || v === null || v === undefined) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function normalizePayload(table: string, payload: any) {
  const p = { ...payload }
  // convert date strings
  for (const key of ['tanggal', 'target', 'diajukan', 'updatedAt']) {
    if (p[key] && typeof p[key] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(p[key])) {
      p[key] = new Date(p[key].length === 10 ? p[key] + 'T00:00:00+07:00' : p[key])
    } else if (p[key] === '') {
      p[key] = null
    }
  }
  // numeric coercions
  for (const key of ['guruId','mapelId','kelasId','siswaId','waliId','jam','jumlah','hadir','total','kkm','kompleksitas','dayaDukung','intake','alokasi','pertemuan','minggu','efektif','jp','tugas','uts','uas','no','benar','nilaiAwal','nilaiAkhir','progres','persen','tuntas']) {
    if (key in p) {
      const n = toInt(p[key])
      p[key] = n
    }
  }
  if (table === 'guru') {
    if (typeof p.kelasText === 'string') {
      p.kelasAjar = p.kelasText.split(',').map((s: string) => s.trim()).filter(Boolean)
      delete p.kelasText
    }
    if (Array.isArray(p.kelas)) { p.kelasAjar = p.kelas; delete p.kelas }
    if (typeof p.status === 'string') p.status = p.status.toUpperCase() === 'AKTIF' ? 'AKTIF' : 'NONAKTIF'
    delete p.kelengkapan
    delete p.completeness
    delete p.guruNama
  }
  if (table === 'siswa') {
    if (typeof p.status === 'string') p.status = p.status.toUpperCase() === 'AKTIF' ? 'AKTIF' : 'NONAKTIF'
    if (typeof p.gender === 'string') p.gender = p.gender.toUpperCase() === 'P' ? 'P' : 'L'
    delete p.kelasNama
  }
  if (table === 'kelas') {
    if (p.waliId === '' || p.waliId === undefined) p.waliId = null
    delete p.jumlahSiswa
    delete p.kapasitas
  }
  if (table === 'mapel') {
    if (p.guruId === '' || p.guruId === undefined) p.guruId = null
    if (typeof p.kode === 'string') p.kode = p.kode.toUpperCase()
    delete p.guruNama
    delete p.jadwal
    delete p.kelasCount
  }
  if (table === 'rpp') {
    if (p.tanggal === '' || p.tanggal === null) p.tanggal = null
  }
  if (table === 'kodeEtik') {
    if (p.updatedAt === '' || p.updatedAt === null) delete p.updatedAt
  }
  if (table === 'jurnal') {
    // ensure required ints
    if (p.hadir == null) p.hadir = 0
    if (p.total == null) p.total = 0
  }
  if (table === 'konfigurasiCetak') {
    if (typeof p.aktif === 'string') p.aktif = p.aktif === 'true'
  }
  // strip unknown display-only keys
  delete p.roleLabel
  return p
}

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const body = await readBody<{ table?: string; action?: string; id?: number; payload?: any; where?: any }>(event)
  const table = String(body?.table || '')
  const action = String(body?.action || '')
  const model = tableMap[table]
  if (!model) throw createError({ statusCode: 400, statusMessage: 'Tabel tidak didukung.' })

  if (action === 'create') {
    const payload = normalizePayload(table, body?.payload || {})
    // remove id if falsy to allow autoincrement
    if (!payload.id) delete payload.id
    const row = await model.create({ data: payload })
    return { row }
  }

  if (action === 'update') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    const payload = normalizePayload(table, body?.payload || {})
    delete payload.id
    const row = await model.update({ where: { id }, data: payload })
    return { row }
  }

  if (action === 'delete') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    await model.delete({ where: { id } })
    return { ok: true }
  }

  if (action === 'upsert') {
    const where = body?.where || {}
    const payload = normalizePayload(table, body?.payload || {})
    delete payload.id
    const row = await model.upsert({ where, create: payload, update: payload })
    return { row }
  }

  throw createError({ statusCode: 400, statusMessage: 'Aksi tidak didukung.' })
})
