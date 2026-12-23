import { prisma } from '../utils/prisma'
import { requireUser } from '../utils/auth'
import { hashPassword } from '../utils/password'

const tableMap: Record<string, any> = {
  guru: prisma.guru,
  mapel: prisma.mapel,
  kelas: prisma.kelas,
  siswa: prisma.siswa,
  jurnal: prisma.jurnal,
  jadwal: prisma.jadwal,
  cp: prisma.cp,
  tp: prisma.tp,
  atp: prisma.atp,
  p5: prisma.p5,
  rpp: prisma.rpp,
  kkm: prisma.kkm,
  kaldikEvent: prisma.kaldikEvent,
  alokasi: prisma.alokasiWaktu,
  alokasiWaktu: prisma.alokasiWaktu,
  prota: prisma.prota,
  promes: prisma.promes,
  kodeEtik: prisma.kodeEtik,
  bukuPegangan: prisma.bukuPegangan,
  kisiKisi: prisma.kisiKisi,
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

// Nilai yang biasa diketik pengguna untuk menandai "tidak ada". Field unik
// seperti NIP/NUPTK harus dikosongkan (NULL), bukan disimpan sebagai teks,
// agar tidak bentrok dengan baris lain yang juga memakai placeholder serupa.
const EMPTY_PLACEHOLDERS = new Set(['', '-', '--', '—', '–', 'n/a', 'na', 'none', 'null', 'tidak ada'])

function normalizeOptionalCode(value: any) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return EMPTY_PLACEHOLDERS.has(text.toLowerCase()) ? null : text
}

// Kolom unik (NIP/NUPTK/email dsb.) menghasilkan error Prisma P2002 yang jika
// dibiarkan tampil sebagai "Server Error" tanpa menjelaskan apa yang salah.
function toFriendlyWriteError(error: any) {
  if (error?.code === 'P2002') {
    const target = String(error?.meta?.target || '')
    const field = target.split('_').slice(1, -1).join('_') || target
    const label = ({
      nip: 'NIP',
      nuptk: 'NUPTK',
      email: 'Email',
      kode: 'Kode',
    } as Record<string, string>)[field] || field
    return createError({
      statusCode: 409,
      statusMessage: `${label} sudah digunakan oleh data lain. Gunakan nilai yang berbeda atau kosongkan.`,
    })
  }
  if (error?.code === 'P2003') {
    return createError({
      statusCode: 400,
      statusMessage: 'Referensi data tidak valid. Pastikan kelas/guru terkait sudah terdaftar.',
    })
  }
  return error
}

function normalizeIds(value: any): number[] {
  if (!Array.isArray(value)) return []
  const ids = value
    .map((item) => Number(item))
    .filter((id) => Number.isInteger(id) && id > 0)
  return [...new Set(ids)]
}

function normalizePayload(table: string, payload: any) {
  const p = { ...payload }
  // convert date strings
  // Nilai tanggal tanpa jam disimpan sebagai tengah malam UTC agar tanggal
  // yang dikirim balik ke klien tidak bergeser satu hari karena konversi zona waktu.
  for (const key of ['tanggal', 'target', 'diajukan', 'updatedAt']) {
    if (p[key] && typeof p[key] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(p[key])) {
      p[key] = new Date(p[key].length === 10 ? p[key] + 'T00:00:00Z' : p[key])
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
    for (const key of ['nip', 'nuptk']) {
      if (!(key in p)) continue
      p[key] = normalizeOptionalCode(p[key])
    }
    if (typeof p.email === 'string') p.email = p.email.trim() || null
    if (typeof p.kelasText === 'string') {
      p.kelasAjar = p.kelasText.split(',').map((s: string) => s.trim()).filter(Boolean)
      delete p.kelasText
    }
    if (Array.isArray(p.kelas)) { p.kelasAjar = p.kelas; delete p.kelas }
    if (typeof p.status === 'string') p.status = p.status.toUpperCase() === 'AKTIF' ? 'AKTIF' : 'NONAKTIF'
    // mapelIds ditangani terpisah (relasi many-to-many), jangan dikirim ke Prisma.
    delete p.mapelIds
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
    // guruIds ditangani terpisah (relasi many-to-many)
    delete p.guruIds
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

async function sanitizePayload(table: string, payload: any) {
  if (table === 'guru' && Array.isArray(payload.kelasAjar)) {
    const kelas = await prisma.kelas.findMany({ select: { nama: true } })
    const valid = new Set(kelas.map((item) => item.nama))
    payload.kelasAjar = [...new Set(payload.kelasAjar.map(String).filter((nama) => valid.has(nama)))]
  }
  return payload
}

async function syncGuruKelas(oldName: string, newName: string | null) {
  const gurus = await prisma.guru.findMany({ select: { id: true, kelasAjar: true } })
  for (const guru of gurus) {
    const list = Array.isArray(guru.kelasAjar) ? guru.kelasAjar.map(String) : []
    if (!list.includes(oldName)) continue
    const next = newName
      ? [...new Set(list.map((nama) => (nama === oldName ? newName : nama)))].filter(Boolean)
      : list.filter((nama) => nama !== oldName)
    await prisma.guru.update({ where: { id: guru.id }, data: { kelasAjar: next } })
  }
}

function normalizeIdList(value: any): number[] {
  if (!Array.isArray(value)) return []
  const ids = value.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0)
  return [...new Set(ids)]
}

async function syncGuruMapelLinks(guruId: number, mapelIds: number[]) {
  const wanted = [...new Set(mapelIds.filter((n) => Number.isInteger(n) && n > 0))]
  const existing = await prisma.guruMapel.findMany({ where: { guruId }, select: { mapelId: true } })
  const existingIds = existing.map((r) => r.mapelId)
  const toDelete = existingIds.filter((id) => !wanted.includes(id))
  const toAdd = wanted.filter((id) => !existingIds.includes(id))
  if (toDelete.length) await prisma.guruMapel.deleteMany({ where: { guruId, mapelId: { in: toDelete } } })
  for (const mapelId of toAdd) {
    await prisma.guruMapel.create({ data: { guruId, mapelId } }).catch(() => {})
  }
  const mapels = wanted.length ? await prisma.mapel.findMany({ where: { id: { in: wanted } }, select: { id: true, nama: true } }) : []
  const nameById = new Map(mapels.map((m) => [m.id, m.nama]))
  const names = wanted.map((id) => nameById.get(id)).filter(Boolean) as string[]
  await prisma.guru.update({
    where: { id: guruId },
    data: {
      mapelId: wanted[0] ?? null,
      mapel: names.length ? names.join(', ') : '-',
    },
  })
  // keep Mapel.guruId as a convenient primary pointer (first linked guru) for compat
  for (const mapelId of toDelete) {
    const first = await prisma.guruMapel.findFirst({ where: { mapelId }, select: { guruId: true }, orderBy: { guruId: 'asc' } })
    await prisma.mapel.update({ where: { id: mapelId }, data: { guruId: first?.guruId ?? null } }).catch(() => {})
  }
  for (const mapelId of toAdd) {
    const current = await prisma.mapel.findUnique({ where: { id: mapelId }, select: { guruId: true } })
    if (!current?.guruId) await prisma.mapel.update({ where: { id: mapelId }, data: { guruId } }).catch(() => {})
  }
  return { mapelIds: wanted, mapelNames: names }
}

async function syncMapelGuruLinks(mapelId: number, guruIds: number[]) {
  const wanted = [...new Set(guruIds.filter((n) => Number.isInteger(n) && n > 0))]
  const existing = await prisma.guruMapel.findMany({ where: { mapelId }, select: { guruId: true } })
  const existingIds = existing.map((r) => r.guruId)
  const toDelete = existingIds.filter((id) => !wanted.includes(id))
  const toAdd = wanted.filter((id) => !existingIds.includes(id))
  if (toDelete.length) await prisma.guruMapel.deleteMany({ where: { mapelId, guruId: { in: toDelete } } })
  for (const guruId of toAdd) {
    await prisma.guruMapel.create({ data: { guruId, mapelId } }).catch(() => {})
  }
  // refresh denormalized fields for affected gurus
  const affected = [...new Set([...toDelete, ...toAdd, ...wanted])]
  for (const guruId of affected) {
    const links = await prisma.guruMapel.findMany({ where: { guruId }, select: { mapelId: true } })
    const ids = links.map((l) => l.mapelId)
    const mapels = ids.length ? await prisma.mapel.findMany({ where: { id: { in: ids } }, select: { id: true, nama: true } }) : []
    const nameById = new Map(mapels.map((m) => [m.id, m.nama]))
    const names = ids.map((id) => nameById.get(id)).filter(Boolean) as string[]
    await prisma.guru.update({ where: { id: guruId }, data: { mapelId: ids[0] ?? null, mapel: names.length ? names.join(', ') : '-' } }).catch(() => {})
  }
  const first = wanted[0] ?? null
  await prisma.mapel.update({ where: { id: mapelId }, data: { guruId: first } }).catch(() => {})
  return { guruIds: wanted }
}

const ADMIN_TABLES = new Set(['guru', 'mapel', 'kelas', 'siswa', 'konfigurasiCetak', 'pengaturan'])
const BULK_DELETE_TABLES = new Set(['guru', 'mapel', 'kelas', 'siswa'])
const BULK_DELETE_LIMIT = 500
const KEPALA_TABLES = new Set(['persetujuan'])
const WALI_TABLES = new Set(['agendaKelas'])
const TEACHER_TABLES = new Set([
  'jurnal', 'jadwal', 'cp', 'tp', 'atp', 'p5', 'rpp', 'kkm', 'kaldikEvent',
  'alokasi', 'alokasiWaktu', 'prota', 'promes', 'kodeEtik', 'bukuPegangan', 'kisiKisi', 'nilai',
  'kehadiranSiswa', 'butirSoal', 'remedial', 'dayaSerap', 'evaluasiDiri',
  'tindakLanjut',
])

const GURU_ID_TABLES = new Set(['jurnal', 'jadwal', 'rpp', 'evaluasiDiri', 'tindakLanjut', 'agendaKelas'])
const CLASS_TABLES = new Set([
  'jurnal', 'jadwal', 'rpp', 'kkm', 'butirSoal',
  'remedial', 'dayaSerap', 'agendaKelas',
])
const MAPEL_NAME_TABLES = new Set([
  'jurnal', 'jadwal', 'rpp', 'kkm', 'butirSoal',
  'remedial', 'dayaSerap', 'prota', 'promes',
])

function deny(message = 'Anda tidak berwenang mengubah data ini.') {
  throw createError({ statusCode: 403, statusMessage: message })
}

function canWrite(table: string, role: string) {
  if (ADMIN_TABLES.has(table)) return role === 'ADMIN'
  if (KEPALA_TABLES.has(table)) return role === 'KEPALA'
  if (WALI_TABLES.has(table)) return role === 'WALI_KELAS'
  if (TEACHER_TABLES.has(table)) return role === 'GURU' || role === 'WALI_KELAS'
  return false
}

async function buildScope(user: any) {
  if (!user.guruId) return null
  const guru = await prisma.guru.findUnique({ where: { id: user.guruId }, include: { mapelAjar: { select: { mapelId: true } } } })
  if (!guru) return null
  const ajar = Array.isArray(guru.kelasAjar) ? guru.kelasAjar.map(String) : []
  const waliRows = await prisma.kelas.findMany({
    where: { waliId: guru.id },
    select: { id: true, nama: true },
  })
  const ajarRows = ajar.length
    ? await prisma.kelas.findMany({ where: { nama: { in: ajar } }, select: { id: true, nama: true } })
    : []
  const mapelIds = Array.isArray((guru as any).mapelAjar)
    ? (guru as any).mapelAjar.map((x: any) => Number(x.mapelId)).filter((n: number) => Number.isFinite(n))
    : (guru.mapelId ? [Number(guru.mapelId)] : [])
  const mapelRows = mapelIds.length ? await prisma.mapel.findMany({ where: { id: { in: mapelIds } }, select: { id: true, nama: true } }) : []
  const mapelNames = mapelRows.map((m) => m.nama)
  // fallback compat
  if (!mapelNames.length && guru.mapel && guru.mapel !== '-') {
    guru.mapel.split(',').map((s) => s.trim()).filter(Boolean).forEach((n) => mapelNames.push(n))
  }
  return {
    guru,
    kelasNames: [...new Set([...ajar, ...waliRows.map((k) => k.nama)])],
    kelasIds: [...new Set([...ajarRows.map((k) => k.id), ...waliRows.map((k) => k.id)])],
    waliNames: waliRows.map((k) => k.nama),
    mapelIds,
    mapelNames: [...new Set(mapelNames)],
  }
}

function assertGuruScope(scope: any) {
  if (!scope?.guru) deny('Akun ini belum terhubung ke data guru.')
  return scope
}

function assertClass(scope: any, value: any) {
  if (!value) return
  if (!scope.kelasNames.includes(String(value))) deny('Kelas bukan kelas yang Anda ampu.')
}

function assertKelasId(scope: any, value: any) {
  if (value === null || value === undefined || value === '') return
  if (!scope.kelasIds.includes(Number(value))) deny('Kelas bukan kelas yang Anda ampu.')
}

function assertMapelName(scope: any, value: any) {
  if (!value) return
  const allowed = Array.isArray(scope.mapelNames) && scope.mapelNames.length
    ? scope.mapelNames
    : String(scope.guru.mapel || '').split(',').map((s: string) => s.trim()).filter(Boolean)
  if (!allowed.includes(String(value))) deny('Mata pelajaran bukan mata pelajaran Anda.')
}

async function assertMapelId(scope: any, value: any) {
  if (value === null || value === undefined || value === '') return
  const id = Number(value)
  const allowedIds: number[] = Array.isArray(scope.mapelIds) ? scope.mapelIds : []
  if (allowedIds.length) {
    if (!allowedIds.includes(id)) deny('Mata pelajaran bukan mata pelajaran Anda.')
    return
  }
  const mapel = await prisma.mapel.findUnique({ where: { id } })
  const allowedNames = String(scope.guru.mapel || '').split(',').map((s: string) => s.trim()).filter(Boolean)
  if (!mapel || !allowedNames.includes(mapel.nama)) deny('Mata pelajaran bukan mata pelajaran Anda.')
}

async function assertSiswa(scope: any, value: any) {
  if (value === null || value === undefined || value === '') return
  const siswa = await prisma.siswa.findUnique({ where: { id: Number(value) } })
  if (!siswa || !scope.kelasIds.includes(siswa.kelasId)) deny('Siswa bukan siswa kelas yang Anda ampu.')
}

async function enforceTeacherPayload(table: string, payload: any, scope: any) {
  if (GURU_ID_TABLES.has(table)) payload.guruId = scope.guru.id
  if (CLASS_TABLES.has(table)) assertClass(scope, payload.kelas)
  if (table === 'agendaKelas' && payload.kelas && !scope.waliNames.includes(String(payload.kelas))) {
    deny('Agenda hanya untuk kelas binaan Anda.')
  }
  if (MAPEL_NAME_TABLES.has(table)) assertMapelName(scope, payload.mapel)
  if (table === 'nilai') await assertMapelId(scope, payload.mapelId)
  if (table === 'kehadiranSiswa') assertKelasId(scope, payload.kelasId)
  if (['nilai', 'kehadiranSiswa', 'remedial'].includes(table)) await assertSiswa(scope, payload.siswaId)
}

async function enforceTeacherRow(table: string, row: any, scope: any) {
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Data tidak ditemukan.' })
  if (GURU_ID_TABLES.has(table) && row.guruId != null && row.guruId !== scope.guru.id) deny()
  if (CLASS_TABLES.has(table)) assertClass(scope, row.kelas)
  if (table === 'agendaKelas' && row.kelas && !scope.waliNames.includes(String(row.kelas))) deny()
  if (MAPEL_NAME_TABLES.has(table)) assertMapelName(scope, row.mapel)
  if (table === 'nilai') await assertMapelId(scope, row.mapelId)
  if (table === 'kehadiranSiswa') assertKelasId(scope, row.kelasId)
  if (['nilai', 'kehadiranSiswa', 'remedial'].includes(table)) await assertSiswa(scope, row.siswaId)
}

function slugifyName(s: string) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 40) || 'guru'
}

async function ensureUniqueEmail(base: string, excludeUserId?: number) {
  let email = base
  let i = 1
  while (true) {
    const found = await prisma.user.findUnique({ where: { email } })
    if (!found || (excludeUserId && found.id === excludeUserId)) return email
    i += 1
    const [local, domain] = base.split('@')
    email = `${local}${i}@${domain || 'bkma.local'}`
  }
}

async function buildGuruEmail(guru: any, excludeUserId?: number) {
  if (guru.email && String(guru.email).trim()) {
    return ensureUniqueEmail(String(guru.email).trim().toLowerCase(), excludeUserId)
  }
  const nip = String(guru.nip || guru.nuptk || '').trim()
  const base = nip ? `${nip}@bkma.local` : `${slugifyName(guru.nama)}@bkma.local`
  return ensureUniqueEmail(base, excludeUserId)
}

async function syncUserForGuru(guru: any) {
  if (!guru) return
  const existing = await prisma.user.findUnique({ where: { guruId: guru.id } })
  const status = String(guru.status || 'AKTIF').toUpperCase() === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF'
  if (existing) {
    const email = await buildGuruEmail(guru, existing.id)
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        nama: guru.nama,
        email,
        nip: guru.nip || null,
        jabatan: `Guru ${guru.mapel || ''}`.trim(),
        status,
        avatar: guru.nama ? guru.nama.split(/\s+/).filter(Boolean).slice(0,2).map((s:string)=>s[0]).join('').toUpperCase() : existing.avatar,
      },
    })
    return
  }
  const email = await buildGuruEmail(guru)
  const password = hashPassword('bkma123')
  await prisma.user.create({
    data: {
      nama: guru.nama,
      email,
      password,
      role: 'GURU',
      status,
      avatar: guru.nama ? guru.nama.split(/\s+/).filter(Boolean).slice(0,2).map((s:string)=>s[0]).join('').toUpperCase() : null,
      nip: guru.nip || null,
      jabatan: `Guru ${guru.mapel || ''}`.trim(),
      guruId: guru.id,
    },
  })
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<{ table?: string; action?: string; id?: number; ids?: any; payload?: any; where?: any }>(event)
  const table = String(body?.table || '')
  const action = String(body?.action || '')
  const model = tableMap[table]
  if (!model) throw createError({ statusCode: 400, statusMessage: 'Tabel tidak didukung.' })
  if (!canWrite(table, user.role)) deny()

  const teacherTable = TEACHER_TABLES.has(table) || WALI_TABLES.has(table)
  const scope = teacherTable ? assertGuruScope(await buildScope(user)) : null

  if (action === 'create') {
    const raw = (body?.payload || {}) as Record<string, any>
    const payload = await sanitizePayload(table, normalizePayload(table, raw))
    if (teacherTable) await enforceTeacherPayload(table, payload, scope)
    // remove id if falsy to allow autoincrement
    if (!payload.id) delete payload.id
    let row
    try {
      row = await model.create({ data: payload })
    } catch (error) {
      throw toFriendlyWriteError(error)
    }
    if (table === 'guru') {
      await syncUserForGuru(row)
      const mapelIds = raw.mapelIds !== undefined
        ? normalizeIdList(raw.mapelIds)
        : (row.mapelId ? [Number(row.mapelId)] : [])
      await syncGuruMapelLinks(row.id, mapelIds)
      row = await prisma.guru.findUnique({ where: { id: row.id } })
    }
    if (table === 'mapel') {
      const guruIds = raw.guruIds !== undefined
        ? normalizeIdList(raw.guruIds)
        : (row.guruId ? [Number(row.guruId)] : [])
      await syncMapelGuruLinks(row.id, guruIds)
      row = await prisma.mapel.findUnique({ where: { id: row.id } })
    }
    return { row }
  }

  if (action === 'update') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    const existing = await model.findUnique({ where: { id } })
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Data tidak ditemukan.' })
    if (teacherTable) {
      await enforceTeacherRow(table, existing, scope)
    }
    const raw = (body?.payload || {}) as Record<string, any>
    const payload = await sanitizePayload(table, normalizePayload(table, raw))
    if (teacherTable) await enforceTeacherPayload(table, payload, scope)
    delete payload.id
    const before = table === 'kelas' ? existing : null
    let row
    try {
      row = await model.update({ where: { id }, data: payload })
    } catch (error) {
      throw toFriendlyWriteError(error)
    }
    if (table === 'guru') {
      await syncUserForGuru(row)
      const mapelIds = raw.mapelIds !== undefined
        ? normalizeIdList(raw.mapelIds)
        : (row.mapelId ? [Number(row.mapelId)] : [])
      await syncGuruMapelLinks(row.id, mapelIds)
      row = await prisma.guru.findUnique({ where: { id: row.id } })
    }
    if (table === 'mapel') {
      const guruIds = raw.guruIds !== undefined
        ? normalizeIdList(raw.guruIds)
        : (row.guruId ? [Number(row.guruId)] : [])
      await syncMapelGuruLinks(row.id, guruIds)
      // Jaga nama mapel di data guru yang terhubung tetap sinkron saat mapel direname.
      const linked = await prisma.guruMapel.findMany({ where: { mapelId: row.id }, select: { guruId: true } })
      for (const g of linked) {
        const links = await prisma.guruMapel.findMany({ where: { guruId: g.guruId }, select: { mapelId: true } })
        const ids = links.map((l) => l.mapelId)
        const mapels = ids.length ? await prisma.mapel.findMany({ where: { id: { in: ids } }, select: { id: true, nama: true } }) : []
        const nameById = new Map(mapels.map((m) => [m.id, m.nama]))
        const names = ids.map((mid) => nameById.get(mid)).filter(Boolean) as string[]
        await prisma.guru.update({ where: { id: g.guruId }, data: { mapel: names.length ? names.join(', ') : '-', mapelId: ids[0] ?? null } }).catch(() => {})
      }
      row = await prisma.mapel.findUnique({ where: { id: row.id } })
    }
    if (before && typeof payload.nama === 'string' && payload.nama && payload.nama !== before.nama) {
      await syncGuruKelas(before.nama, payload.nama)
    }
    return { row }
  }

  if (action === 'delete') {
    const id = Number(body?.id)
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID wajib diisi.' })
    const existing = await model.findUnique({ where: { id } })
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Data tidak ditemukan.' })
    if (teacherTable) {
      await enforceTeacherRow(table, existing, scope)
    }
    const before = table === 'kelas' ? existing : null
    if (table === 'guru') {
      const affected = await prisma.guruMapel.findMany({ where: { guruId: id }, select: { mapelId: true } })
      // Akun dan data guru harus hilang bersama. Transaksi mencegah akun sudah
      // terhapus sementara data guru gagal dihapus (atau sebaliknya).
      await prisma.$transaction([
        prisma.mapel.updateMany({ where: { guruId: id }, data: { guruId: null } }),
        prisma.user.deleteMany({ where: { guruId: id } }),
        prisma.guru.delete({ where: { id } }),
      ])
      for (const a of affected) {
        const first = await prisma.guruMapel.findFirst({ where: { mapelId: a.mapelId }, select: { guruId: true }, orderBy: { guruId: 'asc' } })
        await prisma.mapel.update({ where: { id: a.mapelId }, data: { guruId: first?.guruId ?? null } }).catch(() => {})
      }
    } else if (table === 'mapel') {
      const affected = await prisma.guruMapel.findMany({ where: { mapelId: id }, select: { guruId: true } })
      await prisma.mapel.delete({ where: { id } }) // GuruMapel cascade
      for (const g of affected) {
        const links = await prisma.guruMapel.findMany({ where: { guruId: g.guruId }, select: { mapelId: true } })
        const ids = links.map((l) => l.mapelId)
        const mapels = ids.length ? await prisma.mapel.findMany({ where: { id: { in: ids } }, select: { id: true, nama: true } }) : []
        const nameById = new Map(mapels.map((m) => [m.id, m.nama]))
        const names = ids.map((mid) => nameById.get(mid)).filter(Boolean) as string[]
        await prisma.guru.update({ where: { id: g.guruId }, data: { mapelId: ids[0] ?? null, mapel: names.length ? names.join(', ') : '-' } }).catch(() => {})
      }
    } else {
      await model.delete({ where: { id } })
    }
    if (before) await syncGuruKelas(before.nama, null)
    return { ok: true }
  }

  if (action === 'deleteMany') {
    if (!BULK_DELETE_TABLES.has(table)) {
      throw createError({ statusCode: 400, statusMessage: 'Hapus massal tidak didukung untuk tabel ini.' })
    }
    const ids = normalizeIds(body?.ids)
    if (!ids.length) throw createError({ statusCode: 400, statusMessage: 'Pilih minimal satu data.' })
    if (ids.length > BULK_DELETE_LIMIT) {
      throw createError({ statusCode: 400, statusMessage: `Maksimal ${BULK_DELETE_LIMIT} data sekali hapus.` })
    }

    if (table === 'guru') {
      if (user.guruId && ids.includes(Number(user.guruId))) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Tidak dapat menghapus data guru yang terhubung dengan akun Anda sendiri.',
        })
      }
      // Akun guru ikut terhapus bersama datanya, dibungkus transaksi agar tidak
      // ada akun yang hilang tanpa data guru (atau sebaliknya).
      const affected = await prisma.guruMapel.findMany({ where: { guruId: { in: ids } }, select: { mapelId: true } })
      const affectedMapelIds = [...new Set(affected.map((a) => a.mapelId))]
      const [clearedMapel, users, gurus] = await prisma.$transaction([
        prisma.mapel.updateMany({ where: { guruId: { in: ids } }, data: { guruId: null } }),
        prisma.user.deleteMany({ where: { guruId: { in: ids } } }),
        prisma.guru.deleteMany({ where: { id: { in: ids } } }),
      ])
      for (const mapelId of affectedMapelIds) {
        const first = await prisma.guruMapel.findFirst({ where: { mapelId }, select: { guruId: true }, orderBy: { guruId: 'asc' } })
        await prisma.mapel.update({ where: { id: mapelId }, data: { guruId: first?.guruId ?? null } }).catch(() => {})
      }
      return { ok: true, count: gurus.count, users: users.count }
    }

    if (table === 'kelas') {
      const rows = await prisma.kelas.findMany({
        where: { id: { in: ids } },
        select: { nama: true },
      })
      const names = new Set(rows.map((row) => row.nama))
      const result = await prisma.$transaction(async (tx) => {
        const deleted = await tx.kelas.deleteMany({ where: { id: { in: ids } } })
        if (names.size) {
          const gurus = await tx.guru.findMany({ select: { id: true, kelasAjar: true } })
          for (const guru of gurus) {
            const list = Array.isArray(guru.kelasAjar) ? guru.kelasAjar.map(String) : []
            if (!list.some((nama) => names.has(nama))) continue
            await tx.guru.update({
              where: { id: guru.id },
              data: { kelasAjar: list.filter((nama) => !names.has(nama)) },
            })
          }
        }
        return deleted
      })
      return { ok: true, count: result.count }
    }

    if (table === 'mapel') {
      const affected = await prisma.guruMapel.findMany({ where: { mapelId: { in: ids } }, select: { guruId: true } })
      const affectedIds = [...new Set(affected.map((a) => a.guruId))]
      const result = await prisma.mapel.deleteMany({ where: { id: { in: ids } } }) // cascade GuruMapel
      for (const guruId of affectedIds) {
        const links = await prisma.guruMapel.findMany({ where: { guruId }, select: { mapelId: true } })
        const mids = links.map((l) => l.mapelId)
        const mapels = mids.length ? await prisma.mapel.findMany({ where: { id: { in: mids } }, select: { id: true, nama: true } }) : []
        const nameById = new Map(mapels.map((m) => [m.id, m.nama]))
        const names = mids.map((mid) => nameById.get(mid)).filter(Boolean) as string[]
        await prisma.guru.update({ where: { id: guruId }, data: { mapelId: mids[0] ?? null, mapel: names.length ? names.join(', ') : '-' } }).catch(() => {})
      }
      return { ok: true, count: result.count }
    }

    const result = await model.deleteMany({ where: { id: { in: ids } } })
    return { ok: true, count: result.count }
  }

  if (action === 'upsert') {
    const where = { ...(body?.where || {}) }
    if (teacherTable) {
      if (table === 'evaluasiDiri') where.guruId = scope.guru.id
      if (table === 'nilai') {
        await assertMapelId(scope, where.mapelId)
        await assertSiswa(scope, where.siswaId)
      }
      if (table === 'kehadiranSiswa') await assertSiswa(scope, where.siswaId)
    }
    const payload = await sanitizePayload(table, normalizePayload(table, body?.payload || {}))
    if (teacherTable) await enforceTeacherPayload(table, payload, scope)
    delete payload.id
    if (table === 'evaluasiDiri') payload.guruId = scope.guru.id
    const row = await model.upsert({ where, create: payload, update: payload })
    return { row }
  }

  throw createError({ statusCode: 400, statusMessage: 'Aksi tidak didukung.' })
})
