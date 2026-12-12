import ExcelJS from 'exceljs'

export type SheetName = 'mapel' | 'kelas' | 'guru' | 'siswa' | 'kehadiran' | 'nilai'

export interface SheetDef {
  label: string
  columns: string[]
  aliases: Record<string, string[]>
  widths: number[]
  notes: string[]
}

export const SHEET_DEFS: Record<SheetName, SheetDef> = {
  mapel: {
    label: 'Mapel',
    columns: ['Kode', 'Nama Mapel', 'Kelompok', 'Jam'],
    aliases: {
      kode: ['kode', 'kode mapel'],
      nama: ['nama', 'nama mapel', 'mapel', 'mata pelajaran'],
      kelompok: ['kelompok', 'kelompok mapel'],
      jam: ['jam', 'jp', 'jumlah jam'],
    },
    widths: [12, 32, 18, 8],
    notes: [
      'Kode mapel wajib unik, contoh: MTK, BIN, PAI.',
      'Jam = jumlah jam pelajaran per minggu (angka).',
      'Jika kode sudah ada, data mapel akan diperbarui.',
    ],
  },
  kelas: {
    label: 'Kelas',
    columns: ['Nama Kelas', 'Tingkat', 'Wali Kelas', 'Ruang'],
    aliases: {
      nama: ['nama', 'nama kelas', 'kelas'],
      tingkat: ['tingkat'],
      wali: ['wali', 'wali kelas', 'nama wali', 'nip wali', 'nuptk wali'],
      ruang: ['ruang', 'ruang kelas'],
    },
    widths: [22, 10, 32, 14],
    notes: [
      'Nama kelas wajib unik, contoh: X IPA 1.',
      'Tingkat: X, XI, atau XII.',
      'Wali Kelas diisi NIP/NUPTK atau nama guru yang sudah ada di sheet Guru.',
      'Jika nama kelas sudah ada, data kelas akan diperbarui.',
    ],
  },
  guru: {
    label: 'Guru',
    columns: ['Nama Guru', 'NIP', 'NUPTK', 'Email', 'Mata Pelajaran', 'Status', 'Kelas Ajar'],
    aliases: {
      nama: ['nama', 'nama guru', 'guru'],
      nip: ['nip'],
      nuptk: ['nuptk'],
      email: ['email'],
      mapel: ['mapel', 'mata pelajaran', 'nama mapel', 'kode mapel'],
      status: ['status', 'status kepegawaian'],
      kelasAjar: ['kelas ajar', 'kelas yang diajar', 'kelas'],
    },
    widths: [30, 22, 22, 30, 26, 12, 28],
    notes: [
      'Nama guru dan mata pelajaran wajib diisi.',
      'Mata Pelajaran harus cocok dengan kode/nama di sheet Mapel.',
      'NIP dan NUPTK opsional, tidak wajib keduanya. Bila diisi harus unik.',
      'Email wajib unik bila diisi.',
      'Kelas Ajar dipisahkan koma, contoh: X IPA 1, XI IPA 2.',
      'Status: Aktif atau Nonaktif.',
      'Jika NIP, NUPTK, atau Email sudah ada, data guru akan diperbarui.',
    ],
  },
  siswa: {
    label: 'Siswa',
    columns: ['NIS', 'NISN', 'Nama Siswa', 'Kelas', 'Jenis Kelamin', 'Status'],
    aliases: {
      nis: ['nis'],
      nisn: ['nisn'],
      nama: ['nama', 'nama siswa'],
      kelas: ['kelas', 'nama kelas'],
      gender: ['jenis kelamin', 'gender', 'jk', 'l/p'],
      status: ['status'],
    },
    widths: [14, 16, 30, 20, 16, 12],
    notes: [
      'NIS, nama siswa, dan kelas wajib diisi.',
      'Kelas harus cocok dengan nama di sheet Kelas.',
      'Jenis Kelamin: L atau P.',
      'Status: Aktif atau Nonaktif.',
      'Jika NIS sudah ada, data siswa akan diperbarui.',
    ],
  },
  kehadiran: {
    label: 'Kehadiran',
    columns: ['NIS', 'Hadir', 'Sakit', 'Izin', 'Alpa'],
    aliases: {
      nis: ['nis'],
      hadir: ['hadir', 'h'],
      sakit: ['sakit', 's'],
      izin: ['izin', 'i'],
      alpa: ['alpa', 'a'],
    },
    widths: [14, 10, 10, 10, 10],
    notes: [
      'NIS wajib diisi dan harus cocok dengan siswa yang sudah terdaftar.',
      'Hadir, Sakit, Izin, dan Alpa harus berupa angka bulat 0 atau lebih.',
      'Jika siswa sudah memiliki rekap kehadiran, data akan diperbarui.',
      'Jika belum ada, rekap baru akan dibuat.',
    ],
  },
  nilai: {
    label: 'Nilai',
    columns: ['NIS', 'Kelas', 'Mata Pelajaran', 'Tugas', 'UTS', 'UAS'],
    aliases: {
      nis: ['nis'],
      kelas: ['kelas', 'nama kelas'],
      mapel: ['mata pelajaran', 'mapel', 'nama mapel'],
      tugas: ['tugas', 'nilai tugas'],
      uts: ['uts', 'nilai uts'],
      uas: ['uas', 'nilai uas'],
    },
    widths: [14, 22, 26, 10, 10, 10],
    notes: [
      'NIS, Kelas, dan Mata Pelajaran wajib diisi.',
      'Tugas, UTS, dan UAS harus berupa angka 0 sampai 100.',
      'Kunci unik: NIS + Mata Pelajaran. Data yang sudah ada akan diperbarui.',
      'Nilai Akhir dihitung otomatis: Tugas 30% · UTS 35% · UAS 35%.',
    ],
  },
}

export function normalizeKey(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s+/g, ' ')
}

export interface ParsedRow {
  __row: number
  values: Record<string, string>
}

export function readSheetRows(ws: ExcelJS.Worksheet, def: SheetDef): ParsedRow[] {
  const headerMap = new Map<number, string>()
  const header = ws.getRow(1)

  header.eachCell({ includeEmpty: false }, (cell, col) => {
    const label = normalizeKey(cell.text)
    if (!label) return
    for (const [key, aliases] of Object.entries(def.aliases)) {
      const normalizedAliases = aliases.map(normalizeKey)
      normalizedAliases.push(normalizeKey(key))
      if (normalizedAliases.includes(label)) {
        headerMap.set(col, key)
        break
      }
    }
  })

  const rows: ParsedRow[] = []
  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return
    const values: Record<string, string> = {}
    let hasValue = false
    for (const [col, key] of headerMap.entries()) {
      const value = row.getCell(col).text.trim()
      values[key] = value
      if (value) hasValue = true
    }
    if (hasValue) rows.push({ __row: rowNumber, values })
  })

  return rows
}

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF065F46' },
}

function applySheetValidation(ws: ExcelJS.Worksheet, name: SheetName) {
  if (name === 'mapel') {
    ws.dataValidations.add('D2:D5000', {
      type: 'whole',
      operator: 'between',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Jam tidak valid',
      error: 'Isi jam dengan angka 1 sampai 40.',
      formulae: [1, 40],
    })
  }

  if (name === 'kelas') {
    ws.dataValidations.add('B2:B5000', {
      type: 'list',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Tingkat tidak valid',
      error: 'Pilih X, XI, atau XII.',
      formulae: ['"X,XI,XII"'],
    })
  }

  if (name === 'guru') {
    ws.dataValidations.add('F2:F5000', {
      type: 'list',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Status tidak valid',
      error: 'Pilih Aktif atau Nonaktif.',
      formulae: ['"Aktif,Nonaktif"'],
    })
  }

  if (name === 'siswa') {
    ws.dataValidations.add('E2:E5000', {
      type: 'list',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Jenis kelamin tidak valid',
      error: 'Pilih L atau P.',
      formulae: ['"L,P"'],
    })
    ws.dataValidations.add('F2:F5000', {
      type: 'list',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Status tidak valid',
      error: 'Pilih Aktif atau Nonaktif.',
      formulae: ['"Aktif,Nonaktif"'],
    })
  }

  if (name === 'kehadiran') {
    ws.dataValidations.add('B2:E5000', {
      type: 'whole',
      operator: 'between',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Nilai tidak valid',
      error: 'Isi angka bulat 0 atau lebih.',
      formulae: [0, 1000],
    })
  }

  if (name === 'nilai') {
    ws.dataValidations.add('D2:F5000', {
      type: 'whole',
      operator: 'between',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Nilai tidak valid',
      error: 'Isi angka 0 sampai 100.',
      formulae: [0, 100],
    })
  }
}

export async function buildImportTemplate(type?: SheetName): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'BKMA Al-Ikhlas'
  workbook.created = new Date()

  const names = type ? [type] : (Object.keys(SHEET_DEFS) as SheetName[])
  const title = type
    ? `TEMPLATE IMPORT ${SHEET_DEFS[type].label.toUpperCase()} — BKMA AL-IKHLAS`
    : 'TEMPLATE IMPORT DATA BKMA AL-IKHLAS'

  const guide = workbook.addWorksheet('Petunjuk')
  guide.columns = [{ width: 24 }, { width: 86 }]
  guide.mergeCells('A1:B1')
  guide.getCell('A1').value = title
  guide.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FF064E3B' } }
  guide.getRow(1).height = 26

  guide.getCell('A3').value = 'Cara pakai'
  guide.getCell('A3').font = { bold: true, size: 11 }
  const steps = type
    ? [
        `Isi data pada sheet ${SHEET_DEFS[type].label}.`,
        'Jangan mengubah baris judul (baris 1) dan nama kolom.',
        'Satu baris = satu data. Baris kosong dilewati.',
        'Simpan file sebagai .xlsx, lalu unggah lewat tombol Import Excel di halaman yang sesuai.',
        'Data yang sudah ada akan diperbarui berdasarkan kunci unik; data baru akan ditambahkan.',
        'Seluruh baris divalidasi dulu. Jika ada satu kesalahan, tidak ada data yang disimpan.',
      ]
    : [
        'Isi data pada sheet Mapel, Kelas, Guru, dan Siswa. Hapus sheet yang tidak dipakai bila tidak perlu.',
        'Jangan mengubah baris judul (baris 1) dan nama kolom.',
        'Satu baris = satu data. Baris kosong dilewati.',
        'Simpan file sebagai .xlsx, lalu unggah lewat menu import di halaman terkait.',
        'Import bersifat menambah atau memperbarui berdasarkan kunci unik.',
        'Seluruh baris divalidasi dulu. Jika ada satu kesalahan, tidak ada data yang disimpan.',
      ]
  steps.forEach((step, index) => {
    const row = guide.getRow(4 + index)
    row.getCell(1).value = `${index + 1}.`
    row.getCell(2).value = step
    row.getCell(2).alignment = { wrapText: true, vertical: 'top' }
  })

  let cursor = 4 + steps.length + 1
  for (const name of names) {
    const def = SHEET_DEFS[name]
    guide.getCell(`A${cursor}`).value = `Sheet ${def.label}`
    guide.getCell(`A${cursor}`).font = { bold: true, size: 11, color: { argb: 'FF047857' } }
    guide.getCell(`B${cursor}`).value = def.columns.join(' · ')
    guide.getCell(`B${cursor}`).font = { bold: true }
    cursor += 1
    for (const note of def.notes) {
      guide.getCell(`B${cursor}`).value = `• ${note}`
      guide.getCell(`B${cursor}`).alignment = { wrapText: true, vertical: 'top' }
      cursor += 1
    }
    cursor += 1
  }

  for (const name of names) {
    const def = SHEET_DEFS[name]
    const ws = workbook.addWorksheet(def.label)
    ws.columns = def.columns.map((_, index) => ({ width: def.widths[index] ?? 18 }))
    ws.views = [{ state: 'frozen', ySplit: 1 }]

    const header = ws.getRow(1)
    header.values = def.columns
    header.height = 24
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = HEADER_FILL
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FF047857' } },
      }
    })

    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: def.columns.length } }
    applySheetValidation(ws, name)
  }

  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}
