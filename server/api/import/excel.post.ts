import ExcelJS from 'exceljs'
import { prisma } from '../../utils/prisma'
import { requireUser } from '../../utils/auth'
import { SHEET_DEFS, normalizeKey, readSheetRows, type SheetName } from '../../utils/excelImport'

type RowError = { sheet: string; row: number; message: string }

const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_ROWS = 5000

const txt = (value?: string) => String(value ?? '').trim()

function normalizeStatus(value: string): 'AKTIF' | 'NONAKTIF' | null {
  const key = normalizeKey(value)
  if (!key) return 'AKTIF'
  if (['aktif', 'active', 'ya', 'y', '1'].includes(key)) return 'AKTIF'
  if (['nonaktif', 'non aktif', 'tidak aktif', 'cuti', 'inactive', 'tidak', '0'].includes(key)) {
    return 'NONAKTIF'
  }
  return null
}

function normalizeGender(value: string): 'L' | 'P' | null {
  const key = normalizeKey(value)
  if (['l', 'laki laki', 'pria', 'm', 'male'].includes(key)) return 'L'
  if (['p', 'perempuan', 'wanita', 'f', 'female'].includes(key)) return 'P'
  return null
}

function normalizeTingkat(value: string, nama: string): 'X' | 'XI' | 'XII' | null {
  const raw = txt(value).toUpperCase()
  if (raw) return ['X', 'XI', 'XII'].includes(raw) ? (raw as 'X' | 'XI' | 'XII') : null
  const match = nama.match(/^(XII|XI|X)(?=\s|$)/i)
  if (!match) return null
  return match[1].toUpperCase() as 'X' | 'XI' | 'XII'
}

interface MapelInput {
  row: number
  kode: string
  nama: string
  kelompok: string
  jam: number
}

interface KelasInput {
  row: number
  nama: string
  tingkat: 'X' | 'XI' | 'XII'
  wali: string
  ruang: string
}

interface GuruInput {
  row: number
  nama: string
  nip: string
  nuptk: string
  email: string
  mapel: string
  status: 'AKTIF' | 'NONAKTIF'
  kelasAjar: string[]
}

interface SiswaInput {
  row: number
  nis: string
  nisn: string
  nama: string
  kelas: string
  gender: 'L' | 'P'
  status: 'AKTIF' | 'NONAKTIF'
}

interface KehadiranInput {
  row: number
  nis: string
  hadir: number
  sakit: number
  izin: number
  alpa: number
}

interface NilaiInput {
  row: number
  nis: string
  kelas: string
  mapel: string
  tugas: number
  uts: number
  uas: number
}

export default defineEventHandler(async (event) => {
  const actor = await requireUser(event)

  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'file' && part.data?.length)
  if (!file?.data?.length) {
    throw createError({ statusCode: 400, statusMessage: 'File Excel belum dipilih.' })
  }
  if (file.data.length > MAX_FILE_BYTES) {
    throw createError({ statusCode: 400, statusMessage: 'Ukuran file melebihi 8 MB.' })
  }
  if (!String(file.filename || '').toLowerCase().endsWith('.xlsx')) {
    throw createError({ statusCode: 400, statusMessage: 'Format file harus .xlsx.' })
  }

  const rawType =
    String(getQuery(event).type || '').toLowerCase().trim() ||
    String(parts?.find((part) => part.name === 'type')?.data?.toString() || '')
      .toLowerCase()
      .trim()
  const type = (rawType && rawType in SHEET_DEFS ? rawType : undefined) as SheetName | undefined
  const targetNames = type ? [type] : (Object.keys(SHEET_DEFS) as SheetName[])

  const allowedRoles = type === 'kehadiran' || type === 'nilai' ? ['ADMIN', 'GURU', 'WALI_KELAS'] : ['ADMIN']
  if (!allowedRoles.includes(actor.role)) throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(file.data as any)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'File Excel tidak bisa dibaca. Gunakan template resmi.' })
  }

  const tables = {} as Record<SheetName, ReturnType<typeof readSheetRows>>
  for (const name of Object.keys(SHEET_DEFS) as SheetName[]) {
    if (!targetNames.includes(name)) {
      tables[name] = []
      continue
    }
    const def = SHEET_DEFS[name]
    const ws = workbook.worksheets.find((sheet) => normalizeKey(sheet.name) === normalizeKey(def.label))
    if (!ws) {
      tables[name] = []
      continue
    }
    if (ws.rowCount > MAX_ROWS + 1) {
      throw createError({
        statusCode: 400,
        statusMessage: `Sheet ${def.label} melebihi batas ${MAX_ROWS} baris.`,
      })
    }
    tables[name] = readSheetRows(ws, def)
  }

  const totalRows = Object.values(tables).reduce((sum, rows) => sum + rows.length, 0)
  if (totalRows === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: type
        ? `Sheet ${SHEET_DEFS[type].label} tidak ditemukan atau kosong. Pastikan pakai template ${SHEET_DEFS[type].label}.`
        : 'Tidak ada baris data yang bisa diimpor.',
    })
  }

  const [mapels, kelasList, guruList, siswaList] = await Promise.all([
    prisma.mapel.findMany(),
    prisma.kelas.findMany(),
    prisma.guru.findMany(),
    prisma.siswa.findMany(),
  ])

  const mapelByKey = new Map<string, { id: number }>()
  for (const mapel of mapels) {
    mapelByKey.set(normalizeKey(mapel.kode), mapel)
    mapelByKey.set(normalizeKey(mapel.nama), mapel)
  }

  const kelasByName = new Map<string, { id: number; nama: string }>()
  for (const kelas of kelasList) kelasByName.set(normalizeKey(kelas.nama), kelas)

  const guruByNip = new Map<string, { id: number; nama: string; nip: string | null; nuptk: string | null; email: string | null }>()
  const guruByNuptk = new Map<string, { id: number; nama: string; nip: string | null; nuptk: string | null; email: string | null }>()
  const guruByEmail = new Map<string, { id: number; nama: string; nip: string | null; nuptk: string | null; email: string | null }>()
  const guruByName = new Map<string, Array<{ id: number; nama: string; nip: string | null; nuptk: string | null; email: string | null }>>()
  for (const guru of guruList) {
    const entry = { id: guru.id, nama: guru.nama, nip: guru.nip, nuptk: guru.nuptk, email: guru.email }
    if (guru.nip) guruByNip.set(normalizeKey(guru.nip), entry)
    if (guru.nuptk) guruByNuptk.set(normalizeKey(guru.nuptk), entry)
    if (guru.email) guruByEmail.set(guru.email.toLowerCase(), entry)
    const nameKey = normalizeKey(guru.nama)
    guruByName.set(nameKey, [...(guruByName.get(nameKey) ?? []), entry])
  }

  const siswaByNis = new Map<string, { id: number; nis: string }>()
  const nisnOwner = new Map<string, string>()
  for (const siswa of siswaList) {
    siswaByNis.set(normalizeKey(siswa.nis), siswa)
    if (siswa.nisn) nisnOwner.set(normalizeKey(siswa.nisn), siswa.nis)
  }

  const errors: RowError[] = []
  const addError = (sheet: string, row: number, message: string) => {
    errors.push({ sheet, row, message })
  }

  // ---------- Mapel ----------
  const mapelInputs: MapelInput[] = []
  const seenMapel = new Map<string, number>()
  for (const item of tables.mapel) {
    const kode = txt(item.values.kode)
    const nama = txt(item.values.nama)
    if (!kode) addError('Mapel', item.__row, 'Kode wajib diisi.')
    if (!nama) addError('Mapel', item.__row, 'Nama mapel wajib diisi.')

    if (kode) {
      const key = normalizeKey(kode)
      const duplicateRow = seenMapel.get(key)
      if (duplicateRow) addError('Mapel', item.__row, `Kode "${kode}" duplikat dengan baris ${duplicateRow}.`)
      else seenMapel.set(key, item.__row)
    }

    const rawJam = txt(item.values.jam)
    const jam = rawJam ? Number(rawJam) : 2
    if (!Number.isFinite(jam) || !Number.isInteger(jam) || jam < 1 || jam > 40) {
      addError('Mapel', item.__row, 'Jam harus bilangan bulat antara 1 sampai 40.')
    }

    if (kode && nama) {
      mapelInputs.push({
        row: item.__row,
        kode,
        nama,
        kelompok: txt(item.values.kelompok) || 'Umum',
        jam: Number.isFinite(jam) ? Math.trunc(jam) : 2,
      })
    }
  }

  // ---------- Kelas ----------
  const kelasInputs: KelasInput[] = []
  const seenKelas = new Map<string, number>()
  for (const item of tables.kelas) {
    const nama = txt(item.values.nama)
    if (!nama) addError('Kelas', item.__row, 'Nama kelas wajib diisi.')

    if (nama) {
      const key = normalizeKey(nama)
      const duplicateRow = seenKelas.get(key)
      if (duplicateRow) addError('Kelas', item.__row, `Kelas "${nama}" duplikat dengan baris ${duplicateRow}.`)
      else seenKelas.set(key, item.__row)
    }

    const tingkat = normalizeTingkat(txt(item.values.tingkat), nama)
    if (!tingkat) {
      addError('Kelas', item.__row, 'Tingkat wajib X, XI, atau XII (atau awali nama kelas dengan X/XI/XII).')
    }

    if (nama && tingkat) {
      kelasInputs.push({
        row: item.__row,
        nama,
        tingkat,
        wali: txt(item.values.wali),
        ruang: txt(item.values.ruang),
      })
    }
  }

  const knownMapel = new Set(mapelByKey.keys())
  for (const item of mapelInputs) {
    knownMapel.add(normalizeKey(item.kode))
    knownMapel.add(normalizeKey(item.nama))
  }

  const knownKelas = new Set(kelasByName.keys())
  for (const item of kelasInputs) knownKelas.add(normalizeKey(item.nama))

  const knownGuru = new Set<string>()
  for (const guru of guruList) {
    if (guru.nip) knownGuru.add(normalizeKey(guru.nip))
    if (guru.nuptk) knownGuru.add(normalizeKey(guru.nuptk))
    if (guru.email) knownGuru.add(normalizeKey(guru.email))
    knownGuru.add(normalizeKey(guru.nama))
  }

  // ---------- Guru ----------
  const guruInputs: GuruInput[] = []
  const seenNip = new Map<string, number>()
  const seenNuptk = new Map<string, number>()
  const seenEmail = new Map<string, number>()
  const seenGuruName = new Map<string, number>()
  for (const item of tables.guru) {
    const nama = txt(item.values.nama)
    const nip = txt(item.values.nip)
    const nuptk = txt(item.values.nuptk)
    const emailRaw = txt(item.values.email)
    const email = emailRaw.toLowerCase()
    const mapel = txt(item.values.mapel)
    const status = normalizeStatus(txt(item.values.status))
    const kelasAjar = txt(item.values.kelasAjar)
      .split(/[,;]+/)
      .map((value) => value.trim())
      .filter(Boolean)

    if (!nama) addError('Guru', item.__row, 'Nama guru wajib diisi.')
    if (!mapel) addError('Guru', item.__row, 'Mata pelajaran wajib diisi.')
    else if (!knownMapel.has(normalizeKey(mapel))) {
      addError('Guru', item.__row, `Mata pelajaran "${mapel}" tidak ada di sheet Mapel.`)
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      addError('Guru', item.__row, `Email "${emailRaw}" tidak valid.`)
    }
    if (!status) addError('Guru', item.__row, 'Status harus Aktif atau Nonaktif.')

    if (nip) {
      const key = normalizeKey(nip)
      const duplicateRow = seenNip.get(key)
      if (duplicateRow) addError('Guru', item.__row, `NIP duplikat dengan baris ${duplicateRow}.`)
      else seenNip.set(key, item.__row)
    }
    if (nuptk) {
      const key = normalizeKey(nuptk)
      const duplicateRow = seenNuptk.get(key)
      if (duplicateRow) addError('Guru', item.__row, `NUPTK duplikat dengan baris ${duplicateRow}.`)
      else seenNuptk.set(key, item.__row)
    }
    if (email) {
      const duplicateRow = seenEmail.get(email)
      if (duplicateRow) addError('Guru', item.__row, `Email duplikat dengan baris ${duplicateRow}.`)
      else seenEmail.set(email, item.__row)
    }

    if (nip && email) {
      const byNip = guruByNip.get(normalizeKey(nip))
      const byEmail = guruByEmail.get(email)
      if (byNip && byEmail && byNip.id !== byEmail.id) {
        addError('Guru', item.__row, 'NIP dan Email merujuk ke dua guru berbeda di database.')
      }
    }
    if (nip && nuptk) {
      const byNip = guruByNip.get(normalizeKey(nip))
      const byNuptk = guruByNuptk.get(normalizeKey(nuptk))
      if (byNip && byNuptk && byNip.id !== byNuptk.id) {
        addError('Guru', item.__row, 'NIP dan NUPTK merujuk ke dua guru berbeda di database.')
      }
    }
    if (nuptk && email) {
      const byNuptk = guruByNuptk.get(normalizeKey(nuptk))
      const byEmail = guruByEmail.get(email)
      if (byNuptk && byEmail && byNuptk.id !== byEmail.id) {
        addError('Guru', item.__row, 'NUPTK dan Email merujuk ke dua guru berbeda di database.')
      }
    }

    for (const kelas of kelasAjar) {
      if (!knownKelas.has(normalizeKey(kelas))) {
        addError('Guru', item.__row, `Kelas ajar "${kelas}" tidak ada di sheet Kelas.`)
      }
    }

    if (!nip && !nuptk && !email && nama) {
      const key = normalizeKey(nama)
      const duplicateRow = seenGuruName.get(key)
      if (duplicateRow) {
        addError('Guru', item.__row, `Guru tanpa NIP/NUPTK/Email tidak boleh duplikat (baris ${duplicateRow}).`)
      } else {
        seenGuruName.set(key, item.__row)
      }
    }

    if (nama && mapel && status) {
      guruInputs.push({ row: item.__row, nama, nip, nuptk, email, mapel, status, kelasAjar })
      if (nip) knownGuru.add(normalizeKey(nip))
      if (nuptk) knownGuru.add(normalizeKey(nuptk))
      if (email) knownGuru.add(normalizeKey(email))
      knownGuru.add(normalizeKey(nama))
    }
  }

  // ---------- Siswa ----------
  const siswaInputs: SiswaInput[] = []
  const seenNis = new Map<string, number>()
  const seenNisn = new Map<string, number>()
  for (const item of tables.siswa) {
    const nis = txt(item.values.nis)
    const nisn = txt(item.values.nisn)
    const nama = txt(item.values.nama)
    const kelas = txt(item.values.kelas)
    const gender = normalizeGender(txt(item.values.gender))
    const status = normalizeStatus(txt(item.values.status))

    if (!nis) addError('Siswa', item.__row, 'NIS wajib diisi.')
    if (!nama) addError('Siswa', item.__row, 'Nama siswa wajib diisi.')
    if (!kelas) addError('Siswa', item.__row, 'Kelas wajib diisi.')
    else if (!knownKelas.has(normalizeKey(kelas))) {
      addError('Siswa', item.__row, `Kelas "${kelas}" tidak ada di sheet Kelas.`)
    }
    if (!gender) addError('Siswa', item.__row, 'Jenis kelamin harus L atau P.')
    if (!status) addError('Siswa', item.__row, 'Status harus Aktif atau Nonaktif.')

    if (nis) {
      const key = normalizeKey(nis)
      const duplicateRow = seenNis.get(key)
      if (duplicateRow) addError('Siswa', item.__row, `NIS "${nis}" duplikat dengan baris ${duplicateRow}.`)
      else seenNis.set(key, item.__row)
    }

    if (nisn) {
      const key = normalizeKey(nisn)
      const duplicateRow = seenNisn.get(key)
      if (duplicateRow) addError('Siswa', item.__row, `NISN duplikat dengan baris ${duplicateRow}.`)
      else seenNisn.set(key, item.__row)

      const ownerNis = nisnOwner.get(key)
      if (ownerNis && nis && normalizeKey(ownerNis) !== normalizeKey(nis)) {
        addError('Siswa', item.__row, `NISN "${nisn}" sudah dipakai NIS ${ownerNis}.`)
      }
    }

    if (nis && nama && kelas && gender && status) {
      siswaInputs.push({ row: item.__row, nis, nisn, nama, kelas, gender, status })
    }
  }

  // ---------- Kehadiran ----------
  const kehadiranInputs: KehadiranInput[] = []
  const seenKehadiran = new Map<string, number>()
  for (const item of tables.kehadiran) {
    const nis = txt(item.values.nis)
    const hadir = Number(txt(item.values.hadir) || 0)
    const sakit = Number(txt(item.values.sakit) || 0)
    const izin = Number(txt(item.values.izin) || 0)
    const alpa = Number(txt(item.values.alpa) || 0)

    if (!nis) {
      addError('Kehadiran', item.__row, 'NIS wajib diisi.')
    } else if (!siswaByNis.has(normalizeKey(nis))) {
      addError('Kehadiran', item.__row, `NIS "${nis}" tidak ada di data siswa.`)
    }

    const allValid = [hadir, sakit, izin, alpa].every((v) => Number.isFinite(v) && v >= 0)
    if (!allValid) {
      addError('Kehadiran', item.__row, 'Hadir, Sakit, Izin, dan Alpa harus angka 0 atau lebih.')
    }

    if (nis && allValid) {
      const key = normalizeKey(nis)
      const duplicateRow = seenKehadiran.get(key)
      if (duplicateRow) {
        addError('Kehadiran', item.__row, `NIS "${nis}" duplikat dengan baris ${duplicateRow}.`)
      } else {
        seenKehadiran.set(key, item.__row)
        kehadiranInputs.push({ row: item.__row, nis, hadir, sakit, izin, alpa })
      }
    }
  }

  // ---------- Nilai ----------
  const nilaiInputs: NilaiInput[] = []
  const seenNilai = new Map<string, number>()
  for (const item of tables.nilai) {
    const nis = txt(item.values.nis)
    const kelas = txt(item.values.kelas)
    const mapel = txt(item.values.mapel)
    const tugas = Number(txt(item.values.tugas) || 0)
    const uts = Number(txt(item.values.uts) || 0)
    const uas = Number(txt(item.values.uas) || 0)

    if (!nis) {
      addError('Nilai', item.__row, 'NIS wajib diisi.')
    } else if (!siswaByNis.has(normalizeKey(nis))) {
      addError('Nilai', item.__row, `NIS "${nis}" tidak ada di data siswa.`)
    }

    if (!kelas) {
      addError('Nilai', item.__row, 'Kelas wajib diisi.')
    } else if (!knownKelas.has(normalizeKey(kelas))) {
      addError('Nilai', item.__row, `Kelas "${kelas}" tidak ada di data kelas.`)
    }

    if (!mapel) {
      addError('Nilai', item.__row, 'Mata pelajaran wajib diisi.')
    } else if (!knownMapel.has(normalizeKey(mapel))) {
      addError('Nilai', item.__row, `Mata pelajaran "${mapel}" tidak ada di data mata pelajaran.`)
    }

    const allValid = [tugas, uts, uas].every((v) => Number.isFinite(v) && v >= 0 && v <= 100)
    if (!allValid) {
      addError('Nilai', item.__row, 'Tugas, UTS, dan UAS harus angka 0 sampai 100.')
    }

    if (nis && kelas && mapel && allValid) {
      const key = `${normalizeKey(nis)}|${normalizeKey(mapel)}`
      const duplicateRow = seenNilai.get(key)
      if (duplicateRow) {
        addError('Nilai', item.__row, `NIS "${nis}" + Mapel "${mapel}" duplikat dengan baris ${duplicateRow}.`)
      } else {
        seenNilai.set(key, item.__row)
        nilaiInputs.push({ row: item.__row, nis, kelas, mapel, tugas, uts, uas })
      }
    }
  }

  if (errors.length) {
    setResponseStatus(event, 400)
    return {
      ok: false,
      message: `${errors.length} baris bermasalah. Tidak ada data yang disimpan.`,
      errors: errors.slice(0, 300),
      totalErrors: errors.length,
    }
  }

  const summary: Record<string, { created: number; updated: number }> = {
    mapel: { created: 0, updated: 0 },
    kelas: { created: 0, updated: 0 },
    guru: { created: 0, updated: 0 },
    siswa: { created: 0, updated: 0 },
    kehadiran: { created: 0, updated: 0 },
    nilai: { created: 0, updated: 0 },
  }

  try {
    await prisma.$transaction(
      async (tx) => {
        // Mapel
        for (const item of mapelInputs) {
          const existing = mapelByKey.get(normalizeKey(item.kode))
          if (existing) {
            await tx.mapel.update({
              where: { id: existing.id },
              data: { nama: item.nama, kelompok: item.kelompok, jam: item.jam },
            })
            summary.mapel.updated += 1
          } else {
            const created = await tx.mapel.create({
              data: {
                kode: item.kode,
                nama: item.nama,
                kelompok: item.kelompok,
                jam: item.jam,
              },
            })
            mapelByKey.set(normalizeKey(created.kode), created)
            mapelByKey.set(normalizeKey(created.nama), created)
            summary.mapel.created += 1
          }
        }

        // Kelas
        for (const item of kelasInputs) {
          const existing = kelasByName.get(normalizeKey(item.nama))
          if (existing) {
            await tx.kelas.update({
              where: { id: existing.id },
              data: { tingkat: item.tingkat, ruang: item.ruang || null },
            })
            summary.kelas.updated += 1
          } else {
            const created = await tx.kelas.create({
              data: {
                nama: item.nama,
                tingkat: item.tingkat,
                ruang: item.ruang || null,
                jumlah: 0,
              },
            })
            kelasByName.set(normalizeKey(created.nama), created)
            summary.kelas.created += 1
          }
        }

        // Guru
        for (const item of guruInputs) {
          const nipKey = item.nip ? normalizeKey(item.nip) : ''
          const nuptkKey = item.nuptk ? normalizeKey(item.nuptk) : ''
          const emailKey = item.email ? item.email.toLowerCase() : ''
          let existing = nipKey ? guruByNip.get(nipKey) : undefined
          if (!existing && nuptkKey) existing = guruByNuptk.get(nuptkKey)
          if (!existing && emailKey) existing = guruByEmail.get(emailKey)
          if (!existing && !nipKey && !nuptkKey && !emailKey) {
            const candidates = guruByName.get(normalizeKey(item.nama)) ?? []
            if (candidates.length === 1) existing = candidates[0]
          }

          const data: Record<string, unknown> = {
            nama: item.nama,
            mapel: item.mapel,
            mapelId: mapelByKey.get(normalizeKey(item.mapel))?.id ?? null,
            status: item.status,
            kelasAjar: item.kelasAjar,
          }
          if (item.nip) data.nip = item.nip
          if (item.nuptk) data.nuptk = item.nuptk
          if (item.email) data.email = item.email

          let saved
          if (existing) {
            saved = await tx.guru.update({ where: { id: existing.id }, data })
            summary.guru.updated += 1
          } else {
            saved = await tx.guru.create({
              data: {
                ...data,
                completeness: { bk1: 0, bk2: 0, bk3: 0, bk4: 0 },
              } as any,
            })
            summary.guru.created += 1
          }

          const entry = { id: saved.id, nama: saved.nama, nip: saved.nip, nuptk: saved.nuptk, email: saved.email }
          if (entry.nip) guruByNip.set(normalizeKey(entry.nip), entry)
          if (entry.nuptk) guruByNuptk.set(normalizeKey(entry.nuptk), entry)
          if (entry.email) guruByEmail.set(entry.email.toLowerCase(), entry)
          const nameKey = normalizeKey(entry.nama)
          const sameName = (guruByName.get(nameKey) ?? []).filter((g) => g.id !== entry.id)
          guruByName.set(nameKey, [...sameName, entry])
        }

        // Wali kelas (setelah guru tersimpan)
        for (const item of kelasInputs) {
          if (!item.wali) continue
          const key = normalizeKey(item.wali)
          let wali = guruByNip.get(key) ?? guruByNuptk.get(key) ?? guruByEmail.get(key.toLowerCase())
          if (!wali) {
            const candidates = guruByName.get(key) ?? []
            if (candidates.length === 1) wali = candidates[0]
          }
          if (!wali) continue
          const kelas = kelasByName.get(normalizeKey(item.nama))
          if (!kelas) continue
          await tx.kelas.update({
            where: { id: kelas.id },
            data: { wali: wali.nama, waliId: wali.id },
          })
        }

        // Siswa
        for (const item of siswaInputs) {
          const existing = siswaByNis.get(normalizeKey(item.nis))
          const kelas = kelasByName.get(normalizeKey(item.kelas))!
          const data: Record<string, unknown> = {
            nis: item.nis,
            nama: item.nama,
            kelasId: kelas.id,
            gender: item.gender,
            status: item.status,
          }
          if (item.nisn) data.nisn = item.nisn

          if (existing) {
            await tx.siswa.update({ where: { id: existing.id }, data })
            summary.siswa.updated += 1
          } else {
            const created = await tx.siswa.create({ data: data as any })
            siswaByNis.set(normalizeKey(created.nis), created)
            summary.siswa.created += 1
          }
        }

        // Kehadiran (upsert per siswa)
        for (const item of kehadiranInputs) {
          const siswa = siswaByNis.get(normalizeKey(item.nis))
          if (!siswa) continue
          const existing = await tx.kehadiranSiswa.findUnique({ where: { siswaId: siswa.id } })
          const data = {
            siswaId: siswa.id,
            kelasId: siswa.kelasId,
            hadir: item.hadir,
            sakit: item.sakit,
            izin: item.izin,
            alpa: item.alpa,
          }
          if (existing) {
            await tx.kehadiranSiswa.update({ where: { siswaId: siswa.id }, data })
            summary.kehadiran.updated += 1
          } else {
            await tx.kehadiranSiswa.create({ data })
            summary.kehadiran.created += 1
          }
        }

        // Nilai (upsert per siswa + mapel)
        for (const item of nilaiInputs) {
          const siswa = siswaByNis.get(normalizeKey(item.nis))
          if (!siswa) continue
          const kelas = kelasByName.get(normalizeKey(item.kelas))
          const mapel = mapelByKey.get(normalizeKey(item.mapel))
          if (!kelas || !mapel) continue

          const existing = await tx.nilai.findUnique({
            where: { siswaId_mapelId: { siswaId: siswa.id, mapelId: mapel.id } },
          })
          const data = {
            siswaId: siswa.id,
            kelasId: kelas.id,
            mapelId: mapel.id,
            tugas: item.tugas,
            uts: item.uts,
            uas: item.uas,
          }
          if (existing) {
            await tx.nilai.update({ where: { id: existing.id }, data })
            summary.nilai.updated += 1
          } else {
            await tx.nilai.create({ data })
            summary.nilai.created += 1
          }
        }

        // Sinkronkan jumlah siswa per kelas
        const grouped = await tx.siswa.groupBy({ by: ['kelasId'], _count: { _all: true } })
        const counts = new Map(grouped.map((row) => [row.kelasId, row._count._all]))
        const allKelas = await tx.kelas.findMany({ select: { id: true } })
        for (const kelas of allKelas) {
          await tx.kelas.update({
            where: { id: kelas.id },
            data: { jumlah: counts.get(kelas.id) ?? 0 },
          })
        }
      },
      { timeout: 120000, maxWait: 15000 }
    )
  } catch (error: any) {
    if (error?.code === 'P2002') {
      setResponseStatus(event, 400)
      return {
        ok: false,
        message:
          'Ada data yang bentrok dengan aturan unik database (NIP/NIS/NISN/email sudah dipakai). Periksa kembali file Anda.',
        errors: [{ sheet: '-', row: 0, message: 'Pelanggaran data unik (unique constraint).' }],
        totalErrors: 1,
      }
    }
    throw error
  }

  const resultSummary = type ? { [type]: summary[type] } : summary
  return { ok: true, summary: resultSummary }
})
