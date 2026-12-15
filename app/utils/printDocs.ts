import { computeFinal, formatDate, percent } from './format'
import type { SeedData } from './seed'

export interface PrintOptions {
  guruId: number
  kelas: string
  semester: string
}

export interface PrintColumn {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
  width?: string
}

export interface PrintDocument {
  title: string
  subtitle?: string
  identity: Array<{ label: string; value: string }>
  columns?: PrintColumn[]
  rows?: Array<Record<string, string | number>>
  sections?: Array<{ heading: string; body: string }>
  summary?: Array<{ label: string; value: string }>
  notes?: string[]
}

export interface PrintDefinition {
  slug: string
  label: string
  group: string
  icon: string
  description: string
  pihak: string[]
  orientation: 'portrait' | 'landscape'
  configKey?: string
  build: (data: SeedData, options: PrintOptions) => PrintDocument
}

function getGuru(data: SeedData, options: PrintOptions) {
  return data.guru.find((item) => item.id === Number(options.guruId)) ?? data.guru[0]
}

function getKelas(data: SeedData, options: PrintOptions) {
  return data.kelas.find((item) => item.nama === options.kelas) ?? data.kelas[0]
}

function baseIdentity(data: SeedData, options: PrintOptions, withKelas = true) {
  const guru = getGuru(data, options)
  const identitas = guru?.nip
    ? { label: 'NIP', value: guru.nip }
    : guru?.nuptk
      ? { label: 'NUPTK', value: guru.nuptk }
      : { label: 'NIP / NUPTK', value: '-' }
  const identity = [
    { label: 'Nama Guru', value: guru?.nama ?? '-' },
    identitas,
    { label: 'Mata Pelajaran', value: guru?.mapel ?? '-' },
  ]
  if (withKelas) identity.push({ label: 'Kelas', value: options.kelas || '-' })
  identity.push(
    { label: 'Semester', value: options.semester },
    { label: 'Tahun Ajaran', value: data.pengaturan.tahunAjaran }
  )
  return identity
}

function predikat(score: number) {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  return 'D'
}

function classStudents(data: SeedData, options: PrintOptions) {
  const kelas = getKelas(data, options)
  return data.siswa.filter((item) => item.kelasId === kelas?.id)
}

function mapelIdForGuru(data: SeedData, options: PrintOptions) {
  return getGuru(data, options)?.mapelId ?? 1
}

export const printDefinitions: PrintDefinition[] = [
  {
    slug: 'cp',
    label: 'Capaian Pembelajaran (CP)',
    group: 'Buku Kerja 1',
    icon: 'target',
    description: 'Capaian pembelajaran per elemen pada fase yang diajarkan.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'CP',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = (data as any).cp ?? []
      return {
        title: 'CAPAIAN PEMBELAJARAN (CP)',
        subtitle: `${guru?.mapel ?? ''} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'elemen', label: 'Elemen', width: '22%' },
          { key: 'kode', label: 'Kode CP', align: 'center', width: '12%' },
          { key: 'deskripsi', label: 'Rumusan Capaian Pembelajaran', width: '60%' },
        ],
        rows: rows.map((item: any, index: number) => ({ no: index + 1, elemen: item.elemen, kode: item.kode, deskripsi: item.deskripsi })),
      }
    },
  },
  {
    slug: 'tp',
    label: 'Tujuan Pembelajaran (TP)',
    group: 'Buku Kerja 1',
    icon: 'list-checks',
    description: 'Penjabaran tujuan pembelajaran dan lingkup materi dari CP.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'TP',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = (data as any).tp ?? []
      return {
        title: 'TUJUAN PEMBELAJARAN (TP)',
        subtitle: `${guru?.mapel ?? ''} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'kodeCp', label: 'Kode CP', align: 'center', width: '10%' },
          { key: 'kodeTp', label: 'Kode TP', align: 'center', width: '10%' },
          { key: 'lingkupMateri', label: 'Lingkup Materi', width: '24%' },
          { key: 'tujuan', label: 'Rumusan Tujuan Pembelajaran', width: '50%' },
        ],
        rows: rows.map((item: any, index: number) => ({ no: index + 1, kodeCp: item.kodeCp, kodeTp: item.kodeTp, lingkupMateri: item.lingkupMateri, tujuan: item.tujuan })),
      }
    },
  },
  {
    slug: 'atp',
    label: 'Alur Tujuan Pembelajaran (ATP)',
    group: 'Buku Kerja 1',
    icon: 'arrow-up-right',
    description: 'Alur tujuan pembelajaran yang tersusun sistematis per fase.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'ATP',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = (data as any).atp ?? []
      const totalJp = rows.reduce((s: number, r: any) => s + Number(r.jp || 0), 0)
      return {
        title: 'ALUR TUJUAN PEMBELAJARAN (ATP)',
        subtitle: `${guru?.mapel ?? ''} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'Urutan', align: 'center', width: '8%' },
          { key: 'kodeTp', label: 'Kode TP', align: 'center', width: '12%' },
          { key: 'alur', label: 'Alur & Aktivitas Pembelajaran', width: '52%' },
          { key: 'jp', label: 'JP', align: 'center', width: '10%' },
          { key: 'semester', label: 'Semester', align: 'center', width: '18%' },
        ],
        rows: rows.map((item: any, index: number) => ({ no: index + 1, kodeTp: item.kodeTp, alur: item.alur, jp: item.jp, semester: item.semester })),
        summary: [{ label: 'Total Alokasi JP', value: `${totalJp} JP` }],
      }
    },
  },
  {
    slug: 'p5',
    label: 'Modul P5 / P5PPRA',
    group: 'Buku Kerja 1',
    icon: 'sparkles',
    description: 'Proyek Penguatan Profil Pelajar Pancasila dan PPRA.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'P5',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = (data as any).p5 ?? []
      return {
        title: 'MODUL P5 / P5PPRA',
        subtitle: `${data.pengaturan.namaMadrasah} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '5%' },
          { key: 'tema', label: 'Tema / Judul Proyek', width: '25%' },
          { key: 'dimensiP5', label: 'Dimensi P5', width: '20%' },
          { key: 'nilaiPPRA', label: 'Nilai PPRA', width: '20%' },
          { key: 'aktivitas', label: 'Alur Aktivitas Proyek', width: '30%' },
        ],
        rows: rows.map((item: any, index: number) => ({
          no: index + 1,
          tema: `${item.tema}\n${item.judulProyek}`.trim(),
          dimensiP5: item.dimensiP5,
          nilaiPPRA: item.nilaiPPRA,
          aktivitas: item.aktivitas,
        })),
      }
    },
  },
  {
    slug: 'rpp',
    label: 'Modul Ajar',
    group: 'Buku Kerja 1',
    icon: 'file-pen-line',
    description: 'Cetak modul ajar / rencana pembelajaran per pertemuan (Kurikulum Merdeka).',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'RPP',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.rpp.filter(
        (item) =>
          item.guruId === guru?.id && (!options.kelas || item.kelas === options.kelas)
      )
      return {
        title: 'MODUL AJAR',
        subtitle: `${guru?.mapel ?? ''} · Kelas ${options.kelas} · Semester ${options.semester}`,
        identity: baseIdentity(data, options),
        sections: rows.map((item) => ({
          heading: `Pertemuan ${item.pertemuan} — ${item.materi}`,
          body: [
            `Tujuan Pembelajaran: ${item.tujuan || '—'}`,
            `Alat Baca / Sumber: ${item.alatBaca || '—'}`,
            `Langkah Kegiatan: ${item.langkahKegiatan || '—'}`,
            `Teknik Penilaian: ${item.penilaian || '—'}`,
            item.refleksi ? `Refleksi: ${item.refleksi}` : null,
            item.file ? `Berkas Lampiran: ${item.file} (${item.tipe || '—'}, ${item.ukuran || '—'})` : null,
          ].filter(Boolean).join('\n\n'),
        })),
        summary: [
          { label: 'Total Pertemuan', value: String(rows.length) },
          { label: 'Dengan Isi Manual', value: String(rows.filter((item) => item.tujuan || item.langkahKegiatan).length) },
          { label: 'Dengan Berkas', value: String(rows.filter((item) => item.file).length) },
          { label: 'Mata Pelajaran', value: guru?.mapel ?? '-' },
          { label: 'Kelas', value: options.kelas },
        ],
        notes: rows.length
          ? [
              'Dokumen ini merupakan bagian dari Buku Kerja 1 guru mata pelajaran.',
              'Berkas asli (PDF/DOCX) tersimpan pada arsip digital guru jika diunggah.',
              'Setiap pertemuan dicetak dengan tujuan, langkah kegiatan, dan penilaian lengkap.',
            ]
          : ['Belum ada RPP untuk kelas dan guru yang dipilih.'],
      }
    },
  },
  {
    slug: 'kkm',
    label: 'Kriteria Ketuntasan (KKTP)',
    group: 'Buku Kerja 1',
    icon: 'target',
    description: 'Penetapan Kriteria Ketuntasan Tujuan Pembelajaran (KKTP).',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'KKM',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.kkm.filter(
        (item) => item.mapel === guru?.mapel && (!options.kelas || item.kelas === options.kelas)
      )
      return {
        title: 'KRITERIA KETUNTASAN TUJUAN PEMBELAJARAN (KKTP)',
        subtitle: `${guru?.mapel ?? ''} · Semester ${options.semester}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'kelas', label: 'Kelas', width: '20%' },
          { key: 'kkm', label: 'KKM', align: 'center', width: '12%' },
          { key: 'kompleksitas', label: 'Kompleksitas', align: 'center', width: '16%' },
          { key: 'dayaDukung', label: 'Daya Dukung', align: 'center', width: '16%' },
          { key: 'intake', label: 'Intake', align: 'center', width: '14%' },
          { key: 'kktp', label: 'KKTP', align: 'center', width: '16%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          kelas: item.kelas,
          kkm: item.kkm,
          kompleksitas: item.kompleksitas,
          dayaDukung: item.dayaDukung,
          intake: item.intake,
          kktp: Math.round((item.kompleksitas + item.dayaDukung + item.intake) / 3),
        })),
        notes: [
          'KKTP dihitung dari rata-rata komponen kompleksitas, daya dukung, dan intake siswa.',
          'Nilai KKM/KKTP digunakan sebagai batas ketuntasan pada analisis penilaian.',
        ],
      }
    },
  },
  {
    slug: 'kalender',
    label: 'Kalender Pendidikan',
    group: 'Buku Kerja 2',
    icon: 'calendar',
    description: 'Kalender pendidikan dan agenda kegiatan semester berjalan.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'KALENDER',
    build: (data, options) => ({
      title: 'KALENDER PENDIDIKAN',
      subtitle: `Semester ${data.kaldik.semester} · Tahun Ajaran ${data.kaldik.tahun}`,
      identity: [
        { label: 'Tahun Ajaran', value: data.kaldik.tahun },
        { label: 'Semester', value: data.kaldik.semester },
        { label: 'Awal Semester', value: formatDate(data.kaldik.awal) },
        { label: 'Akhir Semester', value: formatDate(data.kaldik.akhir) },
      ],
      columns: [
        { key: 'no', label: 'No', align: 'center', width: '7%' },
        { key: 'tanggal', label: 'Tanggal', width: '18%' },
        { key: 'judul', label: 'Kegiatan', width: '55%' },
        { key: 'jenis', label: 'Jenis', align: 'center', width: '20%' },
      ],
      rows: data.kaldik.events.map((item, index) => ({
        no: index + 1,
        tanggal: formatDate(item.tanggal, true),
        judul: item.judul,
        jenis: item.jenis,
      })),
      notes: ['Kalender pendidikan dapat disesuaikan dengan kebijakan madrasah dan Kementerian Agama.'],
    }),
  },
  {
    slug: 'alokasi',
    label: 'Analisis Alokasi Waktu',
    group: 'Buku Kerja 2',
    icon: 'clock',
    description: 'Perhitungan minggu efektif dan alokasi jam pelajaran per bulan.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'ALOKASI_WAKTU',
    build: (data, options) => {
      const totalMinggu = data.alokasi.reduce((sum, item) => sum + Number(item.minggu), 0)
      const totalEfektif = data.alokasi.reduce((sum, item) => sum + Number(item.efektif), 0)
      const totalJp = data.alokasi.reduce((sum, item) => sum + Number(item.jp), 0)
      return {
        title: 'ANALISIS ALOKASI WAKTU',
        subtitle: `Semester ${options.semester} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '7%' },
          { key: 'bulan', label: 'Bulan', width: '18%' },
          { key: 'minggu', label: 'Jumlah Minggu', align: 'center', width: '16%' },
          { key: 'efektif', label: 'Minggu Efektif', align: 'center', width: '16%' },
          { key: 'jp', label: 'Jam Pelajaran', align: 'center', width: '15%' },
          { key: 'keterangan', label: 'Keterangan', width: '28%' },
        ],
        rows: data.alokasi.map((item, index) => ({
          no: index + 1,
          bulan: item.bulan,
          minggu: item.minggu,
          efektif: item.efektif,
          jp: item.jp,
          keterangan: item.keterangan,
        })),
        summary: [
          { label: 'Total Minggu', value: String(totalMinggu) },
          { label: 'Minggu Efektif', value: String(totalEfektif) },
          { label: 'Total JP', value: `${totalJp} JP` },
          { label: 'Efektivitas', value: `${percent(totalEfektif, totalMinggu)}%` },
        ],
      }
    },
  },
  {
    slug: 'prota',
    label: 'Program Tahunan',
    group: 'Buku Kerja 2',
    icon: 'calendar-range',
    description: 'Distribusi materi dan alokasi waktu sepanjang tahun ajaran.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'PROTA',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.prota.filter((item) => !guru?.mapel || item.mapel === guru.mapel)
      return {
        title: 'PROGRAM TAHUNAN',
        subtitle: `${guru?.mapel ?? ''} · Tahun Ajaran ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '7%' },
          { key: 'semester', label: 'Semester', width: '16%' },
          { key: 'materi', label: 'Materi Pokok', width: '47%' },
          { key: 'alokasi', label: 'Alokasi (JP)', align: 'center', width: '15%' },
          { key: 'status', label: 'Status', align: 'center', width: '15%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          semester: item.semester,
          materi: item.materi,
          alokasi: item.alokasi,
          status: item.status,
        })),
        summary: [
          { label: 'Total Materi', value: String(rows.length) },
          { label: 'Total JP', value: `${rows.reduce((sum, item) => sum + Number(item.alokasi), 0)} JP` },
        ],
      }
    },
  },
  {
    slug: 'promes',
    label: 'Program Semester',
    group: 'Buku Kerja 2',
    icon: 'calendar-days',
    description: 'Rincian materi, minggu pelaksanaan, dan rencana penilaian per semester.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    configKey: 'PROMES',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.promes.filter(
        (item) => item.semester === options.semester && (!guru?.mapel || item.mapel === guru.mapel)
      )
      return {
        title: 'PROGRAM SEMESTER',
        subtitle: `${guru?.mapel ?? ''} · Semester ${options.semester} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'semester', label: 'Semester', width: '12%' },
          { key: 'minggu', label: 'Minggu Ke-', align: 'center', width: '12%' },
          { key: 'materi', label: 'Materi Pokok', width: '42%' },
          { key: 'jp', label: 'JP', align: 'center', width: '8%' },
          { key: 'penilaian', label: 'Rencana Penilaian', width: '20%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          semester: item.semester,
          minggu: item.minggu,
          materi: item.materi,
          jp: item.jp,
          penilaian: item.penilaian,
        })),
      }
    },
  },
  {
    slug: 'kode-etik',
    label: 'Kode Etik, Ikrar, Tatib & Pembiasaan',
    group: 'Buku Kerja 2',
    icon: 'shield-check',
    description: 'Kode etik, ikrar guru, tata tertib, dan pembiasaan guru di madrasah.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'KODE_ETIK',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.kodeEtik
      return {
        title: 'KODE ETIK, IKRAR, TATIB & PEMBIASAAN GURU',
        subtitle: `${guru?.mapel ?? ''} · ${data.pengaturan.tahunAjaran}`,
        identity: [
          { label: 'Nama Guru', value: guru?.nama ?? '-' },
          { label: 'Mata Pelajaran', value: guru?.mapel ?? '-' },
          { label: 'NIP / NUPTK', value: guru?.nip ?? guru?.nuptk ?? '-' },
          { label: 'Semester', value: options.semester },
          { label: 'Tahun Ajaran', value: data.pengaturan.tahunAjaran },
          { label: 'Madrasah', value: data.pengaturan.namaMadrasah },
        ],
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'judul', label: 'Dokumen', width: '30%' },
          { key: 'deskripsi', label: 'Deskripsi', width: '42%' },
          { key: 'updatedAt', label: 'Diperbarui', width: '14%' },
          { key: 'status', label: 'Status', align: 'center', width: '12%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          judul: item.judul,
          deskripsi: item.deskripsi,
          updatedAt: item.updatedAt ? formatDate(item.updatedAt) : '-',
          status: item.status,
        })),
        notes: ['Seluruh guru wajib memahami dan menandatangani kode etik pada awal tahun ajaran.'],
      }
    },
  },
  {
    slug: 'jurnal',
    label: 'Jurnal Agenda Guru',
    group: 'Buku Kerja 2',
    icon: 'notebook-pen',
    description: 'Catatan harian pelaksanaan pembelajaran, kehadiran, dan refleksi singkat.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    configKey: 'JURNAL',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.jurnal.filter(
        (item) => item.guruId === guru?.id && (!options.kelas || item.kelas === options.kelas)
      )
      return {
        title: 'JURNAL AGENDA GURU',
        subtitle: `${guru?.mapel ?? ''} · Semester ${options.semester} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '5%' },
          { key: 'tanggal', label: 'Tanggal', width: '12%' },
          { key: 'kelas', label: 'Kelas', width: '9%' },
          { key: 'materi', label: 'Materi / Kegiatan', width: '28%' },
          { key: 'metode', label: 'Metode', width: '16%' },
          { key: 'hadir', label: 'Hadir', align: 'center', width: '9%' },
          { key: 'catatan', label: 'Catatan', width: '21%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          tanggal: formatDate(item.tanggal),
          kelas: item.kelas,
          materi: item.materi,
          metode: item.metode,
          hadir: `${item.hadir}/${item.total}`,
          catatan: item.catatan,
        })),
      }
    },
  },
  {
    slug: 'absensi',
    label: 'Daftar Hadir',
    group: 'Buku Kerja 3',
    icon: 'user-check',
    description: 'Rekap kehadiran siswa per kelas beserta persentase kehadiran.',
    pihak: ['GURU', 'WALI_KELAS', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'ABSENSI',
    build: (data, options) => {
      const students = classStudents(data, options)
      return {
        title: 'DAFTAR HADIR SISWA',
        subtitle: `Kelas ${options.kelas} · Semester ${options.semester}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'nis', label: 'NIS', width: '14%' },
          { key: 'nama', label: 'Nama Siswa', width: '34%' },
          { key: 'hadir', label: 'H', align: 'center', width: '8%' },
          { key: 'sakit', label: 'S', align: 'center', width: '8%' },
          { key: 'izin', label: 'I', align: 'center', width: '8%' },
          { key: 'alpa', label: 'A', align: 'center', width: '8%' },
          { key: 'persen', label: '% Hadir', align: 'center', width: '14%' },
        ],
        rows: students.map((student, index) => {
          const record = data.kehadiranSiswa.find((item) => item.siswaId === student.id)
          const total =
            (record?.hadir ?? 0) + (record?.sakit ?? 0) + (record?.izin ?? 0) + (record?.alpa ?? 0)
          return {
            no: index + 1,
            nis: student.nis,
            nama: student.nama,
            hadir: record?.hadir ?? 0,
            sakit: record?.sakit ?? 0,
            izin: record?.izin ?? 0,
            alpa: record?.alpa ?? 0,
            persen: `${percent(record?.hadir ?? 0, total)}%`,
          }
        }),
        notes: ['H = Hadir, S = Sakit, I = Izin, A = Alpa. Rekap dihitung dari seluruh sesi pembelajaran.'],
      }
    },
  },
  {
    slug: 'nilai',
    label: 'Daftar Nilai',
    group: 'Buku Kerja 3',
    icon: 'clipboard-list',
    description: 'Daftar nilai tugas, STS, SAS/SAT, nilai akhir, dan predikat siswa.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    configKey: 'NILAI',
    build: (data, options) => {
      const uasColumnLabel = options.semester === 'Genap' ? 'SAT' : 'SAS'
      const mapelId = mapelIdForGuru(data, options)
      const students = classStudents(data, options)
      const rows = students
        .map((student) => {
          const score = data.nilai.find(
            (item) => item.siswaId === student.id && item.mapelId === mapelId
          )
          if (!score) return null
          const final = computeFinal(score.tugas, score.uts, score.uas)
          return {
            no: 0,
            nis: student.nis,
            nama: student.nama,
            tugas: score.tugas,
            uts: score.uts,
            uas: score.uas,
            akhir: final,
            predikat: predikat(final),
          }
        })
        .filter(Boolean)
        .map((item, index) => ({ ...item!, no: index + 1 }))
      const avg = rows.length
        ? Math.round(rows.reduce((sum, item) => sum + Number(item.akhir), 0) / rows.length)
        : 0
      return {
        title: 'DAFTAR NILAI SISWA',
        subtitle: `Kelas ${options.kelas} · Semester ${options.semester} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '5%' },
          { key: 'nis', label: 'NIS', width: '12%' },
          { key: 'nama', label: 'Nama Siswa', width: '31%' },
          { key: 'tugas', label: 'Tugas', align: 'center', width: '10%' },
          { key: 'uts', label: 'STS', align: 'center', width: '10%' },
          { key: 'uas', label: uasColumnLabel, align: 'center', width: '10%' },
          { key: 'akhir', label: 'Nilai Akhir', align: 'center', width: '12%' },
          { key: 'predikat', label: 'Predikat', align: 'center', width: '10%' },
        ],
        rows,
        summary: [
          { label: 'Jumlah Siswa', value: String(rows.length) },
          { label: 'Rata-rata', value: String(avg) },
          { label: 'Nilai Tertinggi', value: String(rows.length ? Math.max(...rows.map((item) => Number(item.akhir))) : 0) },
          { label: 'Nilai Terendah', value: String(rows.length ? Math.min(...rows.map((item) => Number(item.akhir))) : 0) },
        ],
      }
    },
  },
  {
    slug: 'butir-soal',
    label: 'Analisis Butir Soal',
    group: 'Buku Kerja 3',
    icon: 'check-square',
    description: 'Analisis validitas, tingkat kesukaran, daya beda, dan keputusan butir soal.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    build: (data, options) => {
      const rows = data.butirSoal.filter(
        (item) => item.kelas === options.kelas
      )
      return {
        title: 'ANALISIS BUTIR SOAL',
        subtitle: `Kelas ${options.kelas} · Semester ${options.semester}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No Soal', align: 'center', width: '7%' },
          { key: 'indikator', label: 'Indikator Soal', width: '34%' },
          { key: 'tingkat', label: 'Tingkat Kesukaran', align: 'center', width: '14%' },
          { key: 'dayaBeda', label: 'Daya Beda', align: 'center', width: '13%' },
          { key: 'validitas', label: 'Validitas', align: 'center', width: '12%' },
          { key: 'benar', label: 'Benar / Total', align: 'center', width: '12%' },
          { key: 'persen', label: '% Benar', align: 'center', width: '8%' },
        ],
        rows: rows.map((item) => ({
          no: item.no,
          indikator: item.indikator,
          tingkat: item.tingkat,
          dayaBeda: item.dayaBeda,
          validitas: item.validitas,
          benar: `${item.benar}/${item.total}`,
          persen: `${percent(item.benar, item.total)}%`,
        })),
        summary: [
          { label: 'Jumlah Butir', value: String(rows.length) },
          { label: 'Valid', value: String(rows.filter((item) => item.validitas === 'Valid').length) },
          { label: 'Perlu Revisi', value: String(rows.filter((item) => item.validitas !== 'Valid').length) },
          { label: 'Rata-rata Benar', value: `${rows.length ? Math.round(rows.reduce((sum, item) => sum + percent(item.benar, item.total), 0) / rows.length) : 0}%` },
        ],
      }
    },
  },
  {
    slug: 'remedial',
    label: 'Remedial & Pengayaan',
    group: 'Buku Kerja 3',
    icon: 'rotate-ccw',
    description: 'Daftar kegiatan remedial dan pengayaan beserta capaian nilai siswa.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.remedial.filter(
        (item) => item.mapel === guru?.mapel && (!options.kelas || item.kelas === options.kelas)
      )
      return {
        title: 'PROGRAM REMEDIAL DAN PENGAYAAN',
        subtitle: `${guru?.mapel ?? ''} · Kelas ${options.kelas}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'nama', label: 'Nama Siswa', width: '30%' },
          { key: 'jenis', label: 'Jenis', align: 'center', width: '14%' },
          { key: 'nilaiAwal', label: 'Nilai Awal', align: 'center', width: '12%' },
          { key: 'nilaiAkhir', label: 'Nilai Akhir', align: 'center', width: '12%' },
          { key: 'status', label: 'Status', align: 'center', width: '14%' },
          { key: 'tanggal', label: 'Tanggal', width: '12%' },
        ],
        rows: rows.map((item, index) => {
          const student = data.siswa.find((studentItem) => studentItem.id === item.siswaId)
          return {
            no: index + 1,
            nama: student?.nama ?? '-',
            jenis: item.jenis,
            nilaiAwal: item.nilaiAwal,
            nilaiAkhir: item.nilaiAkhir,
            status: item.status,
            tanggal: formatDate(item.tanggal),
          }
        }),
        notes: ['Program remedial diberikan kepada siswa yang belum mencapai KKM; pengayaan untuk siswa yang telah melampaui KKM.'],
      }
    },
  },
  {
    slug: 'daya-serap',
    label: 'Daya Serap Siswa',
    group: 'Buku Kerja 3',
    icon: 'activity',
    description: 'Persentase penguasaan materi dan jumlah siswa tuntas per materi.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.dayaSerap.filter(
        (item) => item.mapel === guru?.mapel && (!options.kelas || item.kelas === options.kelas)
      )
      return {
        title: 'ANALISIS DAYA SERAP SISWA',
        subtitle: `${guru?.mapel ?? ''} · Kelas ${options.kelas}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'materi', label: 'Materi Pokok', width: '36%' },
          { key: 'tuntas', label: 'Tuntas', align: 'center', width: '12%' },
          { key: 'total', label: 'Jumlah Siswa', align: 'center', width: '14%' },
          { key: 'persen', label: 'Daya Serap', align: 'center', width: '16%' },
          { key: 'kriteria', label: 'Kriteria', align: 'center', width: '16%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          materi: item.materi,
          tuntas: item.tuntas,
          total: item.total,
          persen: `${item.persen}%`,
          kriteria: item.persen >= 80 ? 'Sangat baik' : item.persen >= 70 ? 'Baik' : item.persen >= 60 ? 'Cukup' : 'Perlu perbaikan',
        })),
        summary: [
          { label: 'Jumlah Materi', value: String(rows.length) },
          { label: 'Rata-rata Daya Serap', value: `${rows.length ? Math.round(rows.reduce((sum, item) => sum + item.persen, 0) / rows.length) : 0}%` },
        ],
      }
    },
  },
  {
    slug: 'jadwal',
    label: 'Jadwal Mengajar',
    group: 'Buku Kerja 3',
    icon: 'calendar-clock',
    description: 'Jadwal mengajar mingguan guru per kelas, jam, dan ruang.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
      const rows = data.jadwal
        .filter((item) => item.guruId === guru?.id)
        .sort((a, b) => dayOrder.indexOf(a.hari) - dayOrder.indexOf(b.hari))
      return {
        title: 'JADWAL MENGAJAR GURU',
        subtitle: `${guru?.nama ?? ''} · Semester ${options.semester}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'hari', label: 'Hari', width: '14%' },
          { key: 'jam', label: 'Jam', width: '18%' },
          { key: 'kelas', label: 'Kelas', width: '16%' },
          { key: 'mapel', label: 'Mata Pelajaran', width: '26%' },
          { key: 'ruang', label: 'Ruang', align: 'center', width: '12%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          hari: item.hari,
          jam: item.jam,
          kelas: item.kelas,
          mapel: item.mapel,
          ruang: item.ruang,
        })),
        notes: [`Total jam mengajar: ${rows.length} sesi per minggu.`],
      }
    },
  },
  {
    slug: 'buku-pegangan',
    label: 'Daftar Buku Pegangan Guru',
    group: 'Buku Kerja 3',
    icon: 'book-open',
    description: 'Inventaris buku teks utama, kitab rujukan, modul, dan referensi pembelajaran.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'BUKU_PEGANGAN',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.bukuPegangan ?? []
      return {
        title: 'DAFTAR BUKU PEGANGAN GURU & SISWA',
        subtitle: `${guru?.mapel ?? ''} · ${data.pengaturan.tahunAjaran}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'judul', label: 'Judul Buku / Referensi', width: '34%' },
          { key: 'pengarang', label: 'Pengarang / Penyusun', width: '18%' },
          { key: 'penerbit', label: 'Penerbit', width: '18%' },
          { key: 'tahun', label: 'Tahun', align: 'center', width: '8%' },
          { key: 'jenis', label: 'Keterangan Jenis', width: '16%' },
        ],
        rows: rows.map((item: any, index: number) => ({
          no: index + 1,
          judul: item.judul,
          pengarang: item.pengarang,
          penerbit: item.penerbit,
          tahun: item.tahun,
          jenis: item.jenis,
        })),
        notes: ['Cantumkan seluruh buku pegangan guru/siswa dan referensi utama yang digunakan pada tahun ajaran berjalan.'],
      }
    },
  },
  {
    slug: 'kisi-kisi',
    label: 'Kumpulan Kisi-Kisi Soal',
    group: 'Buku Kerja 3',
    icon: 'file-spreadsheet',
    description: 'Matriks kisi-kisi soal asesmen formatif dan sumatif berbasis indikator pencapaian.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    configKey: 'KISI_KISI',
    build: (data, options) => {
      const guru = getGuru(data, options)
      const rows = data.kisiKisi ?? []
      return {
        title: 'KUMPULAN KISI-KISI SOAL',
        subtitle: `${guru?.mapel ?? ''} · Kelas ${options.kelas} · Semester ${options.semester}`,
        identity: baseIdentity(data, options),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '5%' },
          { key: 'kodeTp', label: 'Kode TP', width: '10%' },
          { key: 'materi', label: 'Lingkup Materi', width: '16%' },
          { key: 'indikatorSoal', label: 'Indikator Soal', width: '33%' },
          { key: 'levelKognitif', label: 'Level Kognitif', width: '14%' },
          { key: 'bentukSoal', label: 'Bentuk Soal', width: '14%' },
          { key: 'noSoal', label: 'No Soal', align: 'center', width: '8%' },
        ],
        rows: rows.map((item: any, index: number) => ({
          no: index + 1,
          kodeTp: item.kodeTp,
          materi: item.materi,
          indikatorSoal: item.indikatorSoal,
          levelKognitif: item.levelKognitif,
          bentukSoal: item.bentukSoal,
          noSoal: item.noSoal,
        })),
      }
    },
  },
  {
    slug: 'evaluasi-diri',
    label: 'Evaluasi Diri Kinerja Guru',
    group: 'Buku Kerja 4',
    icon: 'user-cog',
    description: 'Refleksi kinerja guru, kekuatan, kelemahan, dan rencana pengembangan.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'EVALUASI_DIRI',
    build: (data, options) => {
      const aspects: Array<[string, number]> = [
        ['Perencanaan pembelajaran', data.evaluasi.skor.perencanaan],
        ['Pelaksanaan pembelajaran', data.evaluasi.skor.pelaksanaan],
        ['Penilaian pembelajaran', data.evaluasi.skor.penilaian],
        ['Pengelolaan kelas', data.evaluasi.skor.pengelolaanKelas],
        ['Penggunaan media dan teknologi', data.evaluasi.skor.penggunaanMedia],
        ['Refleksi pembelajaran', data.evaluasi.skor.refleksi],
        ['Pengembangan diri', data.evaluasi.skor.pengembanganDiri],
        ['Kolaborasi dengan rekan sejawat', data.evaluasi.skor.kolaborasi],
      ]
      const total = aspects.reduce((sum, [, score]) => sum + score, 0)
      const average = total / aspects.length
      return {
        title: 'EVALUASI DIRI KINERJA GURU',
        subtitle: `Periode ${data.evaluasi.periode}`,
        identity: baseIdentity(data, options, false),
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '7%' },
          { key: 'aspek', label: 'Aspek Kinerja', width: '49%' },
          { key: 'skor', label: 'Skor (1–5)', align: 'center', width: '16%' },
          { key: 'predikat', label: 'Predikat', align: 'center', width: '28%' },
        ],
        rows: aspects.map(([label, score], index) => ({
          no: index + 1,
          aspek: label,
          skor: score,
          predikat: score >= 4 ? 'Sangat baik' : score >= 3 ? 'Baik' : 'Perlu pengembangan',
        })),
        summary: [
          { label: 'Total Skor', value: `${total} / 40` },
          { label: 'Rata-rata', value: average.toFixed(2) },
          { label: 'Predikat', value: average >= 4 ? 'Sangat Baik' : average >= 3 ? 'Baik' : 'Cukup' },
        ],
        sections: [
          { heading: 'Refleksi Pembelajaran', body: data.evaluasi.refleksi },
          { heading: 'Kekuatan', body: data.evaluasi.kekuatan },
          { heading: 'Kelemahan', body: data.evaluasi.kelemahan },
          { heading: 'Rencana Pengembangan', body: data.evaluasi.rencana },
        ],
      }
    },
  },
  {
    slug: 'tindak-lanjut',
    label: 'Program Tindak Lanjut',
    group: 'Buku Kerja 4',
    icon: 'arrow-up-right',
    description: 'Rencana tindak lanjut hasil evaluasi diri beserta target dan progres.',
    pihak: ['GURU', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    build: (data) => ({
      title: 'PROGRAM TINDAK LANJUT',
      subtitle: 'Hasil evaluasi diri kinerja guru',
      identity: [
        { label: 'Guru', value: data.evaluasi.guruId ? data.guru.find((item) => item.id === data.evaluasi.guruId)?.nama ?? '-' : '-' },
        { label: 'Periode', value: data.evaluasi.periode },
        { label: 'Tahun Ajaran', value: data.pengaturan.tahunAjaran },
      ],
      columns: [
        { key: 'no', label: 'No', align: 'center', width: '5%' },
        { key: 'program', label: 'Program Tindak Lanjut', width: '30%' },
        { key: 'sasaran', label: 'Sasaran', width: '16%' },
        { key: 'penanggungJawab', label: 'Penanggung Jawab', width: '17%' },
        { key: 'target', label: 'Target', width: '11%' },
        { key: 'status', label: 'Status', align: 'center', width: '11%' },
        { key: 'progres', label: 'Progres', align: 'center', width: '10%' },
      ],
      rows: data.tindakLanjut.map((item, index) => ({
        no: index + 1,
        program: item.program,
        sasaran: item.sasaran,
        penanggungJawab: item.penanggungJawab,
        target: formatDate(item.target),
        status: item.status,
        progres: `${item.progres}%`,
      })),
    }),
  },
  {
    slug: 'agenda-kelas',
    label: 'Agenda Kelas',
    group: 'Wali Kelas',
    icon: 'notebook-tabs',
    description: 'Catatan kegiatan, pembinaan, dan musyawarah kelas binaan wali kelas.',
    pihak: ['WALI_KELAS', 'KEPALA_MADRASAH'],
    orientation: 'portrait',
    configKey: 'AGENDA_KELAS',
    build: (data, options) => {
      const rows = data.agendaKelas.filter((item) => item.kelas === options.kelas)
      return {
        title: 'AGENDA KELAS',
        subtitle: `Kelas ${options.kelas} · Semester ${options.semester}`,
        identity: [
          { label: 'Kelas', value: options.kelas },
          { label: 'Wali Kelas', value: getKelas(data, options)?.wali ?? '-' },
          { label: 'Jumlah Siswa', value: String(classStudents(data, options).length) },
          { label: 'Semester', value: options.semester },
          { label: 'Tahun Ajaran', value: data.pengaturan.tahunAjaran },
        ],
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '6%' },
          { key: 'tanggal', label: 'Tanggal', width: '15%' },
          { key: 'kegiatan', label: 'Kegiatan', width: '32%' },
          { key: 'catatan', label: 'Catatan / Hasil', width: '32%' },
          { key: 'penanggungJawab', label: 'Penanggung Jawab', width: '15%' },
        ],
        rows: rows.map((item, index) => ({
          no: index + 1,
          tanggal: formatDate(item.tanggal),
          kegiatan: item.kegiatan,
          catatan: item.catatan,
          penanggungJawab: item.penanggungJawab,
        })),
      }
    },
  },
  {
    slug: 'rekap-kelas',
    label: 'Rekap Kelas',
    group: 'Wali Kelas',
    icon: 'chart-column',
    description: 'Rekap nilai, peringkat, dan kehadiran siswa dalam kelas binaan.',
    pihak: ['WALI_KELAS', 'KEPALA_MADRASAH'],
    orientation: 'landscape',
    build: (data, options) => {
      const students = classStudents(data, options)
      const rows = students
        .map((student) => {
          const scores = data.nilai.filter((item) => item.siswaId === student.id)
          const average = scores.length
            ? Math.round(
                scores.reduce(
                  (sum, item) => sum + computeFinal(item.tugas, item.uts, item.uas),
                  0
                ) / scores.length
              )
            : 0
          const record = data.kehadiranSiswa.find((item) => item.siswaId === student.id)
          const total =
            (record?.hadir ?? 0) + (record?.sakit ?? 0) + (record?.izin ?? 0) + (record?.alpa ?? 0)
          return {
            nis: student.nis,
            nama: student.nama,
            rata: average,
            kehadiran: percent(record?.hadir ?? 0, total),
            predikat: predikat(average),
          }
        })
        .sort((a, b) => b.rata - a.rata)
        .map((item, index) => ({ ...item, ranking: index + 1, no: index + 1 }))
      const classAverage = rows.length
        ? Math.round(rows.reduce((sum, item) => sum + item.rata, 0) / rows.length)
        : 0
      return {
        title: 'REKAPITULASI KELAS',
        subtitle: `Kelas ${options.kelas} · Semester ${options.semester}`,
        identity: [
          { label: 'Kelas', value: options.kelas },
          { label: 'Wali Kelas', value: getKelas(data, options)?.wali ?? '-' },
          { label: 'Jumlah Siswa', value: String(rows.length) },
          { label: 'Rata-rata Kelas', value: String(classAverage) },
          { label: 'Semester', value: options.semester },
          { label: 'Tahun Ajaran', value: data.pengaturan.tahunAjaran },
        ],
        columns: [
          { key: 'ranking', label: 'Rank', align: 'center', width: '7%' },
          { key: 'nis', label: 'NIS', width: '12%' },
          { key: 'nama', label: 'Nama Siswa', width: '34%' },
          { key: 'rata', label: 'Rata-rata Nilai', align: 'center', width: '15%' },
          { key: 'predikat', label: 'Predikat', align: 'center', width: '11%' },
          { key: 'kehadiran', label: 'Kehadiran', align: 'center', width: '13%' },
        ],
        rows: rows.map((item) => ({
          ranking: item.ranking,
          nis: item.nis,
          nama: item.nama,
          rata: item.rata,
          predikat: item.predikat,
          kehadiran: `${item.kehadiran}%`,
        })),
        summary: [
          { label: 'Rata-rata Kelas', value: String(classAverage) },
          { label: 'Nilai Tertinggi', value: String(rows[0]?.rata ?? 0) },
          { label: 'Nilai Terendah', value: String(rows[rows.length - 1]?.rata ?? 0) },
        ],
      }
    },
  },
  {
    slug: 'rekap-guru',
    label: 'Rekap Semua Guru',
    group: 'Kepala Madrasah',
    icon: 'school',
    description: 'Rekap kelengkapan Buku Kerja 1–4 seluruh guru madrasah.',
    pihak: ['KEPALA_MADRASAH'],
    orientation: 'landscape',
    configKey: 'REKAP_GURU',
    build: (data) => {
      const rows = data.guru.map((item, index) => {
        const total = Math.round(
          (item.completeness.bk1 +
            item.completeness.bk2 +
            item.completeness.bk3 +
            item.completeness.bk4) /
            4
        )
        return {
          no: index + 1,
          nama: item.nama,
          mapel: item.mapel,
          bk1: item.completeness.bk1,
          bk2: item.completeness.bk2,
          bk3: item.completeness.bk3,
          bk4: item.completeness.bk4,
          total,
          status: total >= 80 ? 'Lengkap' : total >= 60 ? 'Cukup' : 'Perlu pendampingan',
        }
      })
      return {
        title: 'REKAPITULASI BUKU KERJA GURU',
        subtitle: `Semester ${data.pengaturan.semester} · Tahun Ajaran ${data.pengaturan.tahunAjaran}`,
        identity: [
          { label: 'Madrasah', value: data.pengaturan.namaMadrasah },
          { label: 'Jumlah Guru', value: String(data.guru.length) },
          { label: 'Semester', value: data.pengaturan.semester },
          { label: 'Tahun Ajaran', value: data.pengaturan.tahunAjaran },
        ],
        columns: [
          { key: 'no', label: 'No', align: 'center', width: '5%' },
          { key: 'nama', label: 'Nama Guru', width: '26%' },
          { key: 'mapel', label: 'Mata Pelajaran', width: '17%' },
          { key: 'bk1', label: 'BK1', align: 'center', width: '7%' },
          { key: 'bk2', label: 'BK2', align: 'center', width: '7%' },
          { key: 'bk3', label: 'BK3', align: 'center', width: '7%' },
          { key: 'bk4', label: 'BK4', align: 'center', width: '7%' },
          { key: 'total', label: 'Rata-rata', align: 'center', width: '10%' },
          { key: 'status', label: 'Status', align: 'center', width: '14%' },
        ],
        rows,
        summary: [
          {
            label: 'Rata-rata Madrasah',
            value: `${Math.round(rows.reduce((sum, item) => sum + item.total, 0) / (rows.length || 1))}%`,
          },
          { label: 'Guru Lengkap', value: String(rows.filter((item) => item.total >= 80).length) },
          { label: 'Perlu Pendampingan', value: String(rows.filter((item) => item.total < 60).length) },
        ],
      }
    },
  },
  {
    slug: 'persetujuan',
    label: 'Lembar Persetujuan',
    group: 'Kepala Madrasah',
    icon: 'clipboard-check',
    description: 'Rekap pengajuan dan persetujuan dokumen buku kerja guru.',
    pihak: ['KEPALA_MADRASAH'],
    orientation: 'landscape',
    build: (data) => ({
      title: 'REKAP PERSETUJUAN BUKU KERJA',
      subtitle: `Semester ${data.pengaturan.semester} · ${data.pengaturan.tahunAjaran}`,
      identity: [
        { label: 'Madrasah', value: data.pengaturan.namaMadrasah },
        { label: 'Kepala Madrasah', value: data.pengaturan.kepala },
      ],
      columns: [
        { key: 'no', label: 'No', align: 'center', width: '5%' },
        { key: 'guru', label: 'Nama Guru', width: '19%' },
        { key: 'mapel', label: 'Mapel', width: '13%' },
        { key: 'modul', label: 'Modul', width: '25%' },
        { key: 'diajukan', label: 'Diajukan', width: '14%' },
        { key: 'status', label: 'Status', align: 'center', width: '11%' },
        { key: 'catatan', label: 'Catatan', width: '13%' },
      ],
      rows: data.persetujuan.map((item, index) => ({
        no: index + 1,
        guru: item.guru,
        mapel: item.mapel,
        modul: item.modul,
        diajukan: formatDate(String(item.diajukan).slice(0, 10)),
        status: item.status,
        catatan: item.catatan || '-',
      })),
    }),
  },
]

export const printGroups = Array.from(new Set(printDefinitions.map((item) => item.group)))

export function findPrintDefinition(slug: string) {
  return printDefinitions.find((item) => item.slug === slug)
}
