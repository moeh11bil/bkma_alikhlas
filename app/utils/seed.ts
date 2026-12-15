import { DEMO_TTD } from './signature'

export const DATA_KEY = 'bkma-data-v1'
export const DATA_VERSION = 2

const mapel = [
  { id: 1, kode: 'MTK', nama: 'Matematika', kelompok: 'MIPA', jam: 4, guruId: 1 },
  { id: 2, kode: 'BIN', nama: 'Bahasa Indonesia', kelompok: 'Umum', jam: 4, guruId: 2 },
  { id: 3, kode: 'BIG', nama: 'Bahasa Inggris', kelompok: 'Umum', jam: 3, guruId: 6 },
  { id: 4, kode: 'FIS', nama: 'Fisika', kelompok: 'MIPA', jam: 3, guruId: 3 },
  { id: 5, kode: 'KIM', nama: 'Kimia', kelompok: 'MIPA', jam: 3, guruId: 5 },
  { id: 6, kode: 'BIO', nama: 'Biologi', kelompok: 'MIPA', jam: 3, guruId: 4 },
  { id: 7, kode: 'PAI', nama: 'Pendidikan Agama Islam', kelompok: 'PABP', jam: 2, guruId: 7 },
  { id: 8, kode: 'EKO', nama: 'Ekonomi', kelompok: 'IPS', jam: 3, guruId: 8 },
]

const kelas = [
  { id: 1, nama: 'X IPA 1', tingkat: 'X', wali: 'Dewi Lestari, S.Pd', waliId: 2, jumlah: 34, ruang: 'R-101' },
  { id: 2, nama: 'X IPA 2', tingkat: 'X', wali: 'Rina Marlina, S.Pd', waliId: 4, jumlah: 32, ruang: 'R-102' },
  { id: 3, nama: 'XI IPA 1', tingkat: 'XI', wali: 'Siti Aminah, S.Pd', waliId: 1, jumlah: 30, ruang: 'R-201' },
  { id: 4, nama: 'XI IPS 1', tingkat: 'XI', wali: 'Sri Wahyuni, S.E', waliId: 8, jumlah: 31, ruang: 'R-202' },
  { id: 5, nama: 'XII IPA 1', tingkat: 'XII', wali: 'Budi Santoso, S.Pd', waliId: 5, jumlah: 29, ruang: 'R-301' },
  { id: 6, nama: 'XII IPS 1', tingkat: 'XII', wali: 'Muhammad Yusuf, S.Ag', waliId: 7, jumlah: 28, ruang: 'R-302' },
]

const namaSiswa = [
  'Ahmad Fauzi',
  'Budi Santoso',
  'Citra Dewi',
  'Dinda Ayu Lestari',
  'Eko Prasetyo',
  'Fajar Nugroho',
  'Gita Permata Sari',
  'Hendra Wijaya',
  'Indah Puspita',
  'Joko Susilo',
  'Kartika Wulandari',
  'Lukman Hakim',
  'Maya Anggraini',
  'Naufal Rizky',
  'Olivia Maharani',
  'Putra Aditya',
  'Qori Amalia',
  'Rizki Ramadhan',
  'Salsabila Putri',
  'Taufik Hidayat',
  'Umi Kalsum',
  'Vina Oktaviani',
  'Wahyu Setiawan',
  'Yulia Rachmawati',
  'Zainal Abidin',
  'Anisa Fitriani',
  'Bayu Kurniawan',
  'Cahaya Ningsih',
  'Dimas Saputra',
  'Eka Rahayu',
  'Farhan Maulana',
  'Gita Nuraini',
  'Hadi Purnomo',
  'Intan Sari',
  'Jihan Aulia',
  'Kevin Pratama',
  'Laila Fitri',
  'Miftahul Huda',
  'Nabila Zahra',
  'Oscar Mahendra',
  'Pratiwi Handayani',
  'Rafi Alfarizi',
  'Sinta Amelia',
  'Teguh Wibowo',
  'Ulfa Ramadhani',
  'Vito Alfarizi',
  'Wulan Sari',
  'Yusuf Hamdani',
]

const guru = [
  {
    id: 1,
    nama: 'Siti Aminah, S.Pd',
    nip: '198504122010012001',
    nuptk: '',
    email: 'siti.aminah@alikhlas.sch.id',
    mapel: 'Matematika',
    mapelId: 1,
    kelas: ['X IPA 1', 'X IPA 2', 'XI IPA 1'],
    status: 'Aktif',
    completeness: { bk1: 75, bk2: 90, bk3: 55, bk4: 20 },
  },
  {
    id: 2,
    nama: 'Dewi Lestari, S.Pd',
    nip: '198809182011012003',
    nuptk: '',
    email: 'dewi.lestari@alikhlas.sch.id',
    mapel: 'Bahasa Indonesia',
    mapelId: 2,
    kelas: ['X IPA 1', 'XI IPS 1'],
    status: 'Aktif',
    completeness: { bk1: 100, bk2: 95, bk3: 88, bk4: 60 },
  },
  {
    id: 3,
    nama: 'Ahmad Fauzi, S.Pd',
    nip: '199003052015021002',
    nuptk: '',
    email: 'ahmad.fauzi@alikhlas.sch.id',
    mapel: 'Fisika',
    mapelId: 4,
    kelas: ['X IPA 1', 'XI IPA 1', 'XII IPA 1'],
    status: 'Aktif',
    completeness: { bk1: 80, bk2: 70, bk3: 62, bk4: 40 },
  },
  {
    id: 4,
    nama: 'Rina Marlina, S.Pd',
    nip: '198711232012012004',
    nuptk: '',
    email: 'rina.marlina@alikhlas.sch.id',
    mapel: 'Biologi',
    mapelId: 6,
    kelas: ['X IPA 2', 'XI IPA 1'],
    status: 'Aktif',
    completeness: { bk1: 90, bk2: 85, bk3: 75, bk4: 50 },
  },
  {
    id: 5,
    nama: 'Budi Santoso, S.Pd',
    nip: '198406152009011005',
    nuptk: '',
    email: 'budi.santoso@alikhlas.sch.id',
    mapel: 'Kimia',
    mapelId: 5,
    kelas: ['XI IPA 1', 'XII IPA 1'],
    status: 'Aktif',
    completeness: { bk1: 65, bk2: 60, bk3: 48, bk4: 10 },
  },
  {
    id: 6,
    nama: 'Nur Hidayah, S.Pd',
    nip: '199208142016012006',
    nuptk: '',
    email: 'nur.hidayah@alikhlas.sch.id',
    mapel: 'Bahasa Inggris',
    mapelId: 3,
    kelas: ['X IPA 1', 'X IPA 2', 'XI IPS 1'],
    status: 'Aktif',
    completeness: { bk1: 85, bk2: 78, bk3: 70, bk4: 35 },
  },
  {
    id: 7,
    nama: 'Muhammad Yusuf, S.Ag',
    nip: '198209102008011007',
    nuptk: '',
    email: 'muhammad.yusuf@alikhlas.sch.id',
    mapel: 'PAI',
    mapelId: 7,
    kelas: ['X IPA 1', 'XII IPS 1'],
    status: 'Aktif',
    completeness: { bk1: 95, bk2: 92, bk3: 82, bk4: 70 },
  },
  {
    id: 8,
    nama: 'Sri Wahyuni, S.E',
    nip: '198910172014022008',
    nuptk: '',
    email: 'sri.wahyuni@alikhlas.sch.id',
    mapel: 'Ekonomi',
    mapelId: 8,
    kelas: ['XI IPS 1', 'XII IPS 1'],
    status: 'Cuti',
    completeness: { bk1: 40, bk2: 35, bk3: 20, bk4: 0 },
  },
]

const users = [
  {
    id: 1,
    nama: 'Siti Aminah, S.Pd',
    email: 'siti.aminah@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 1,
    nip: '198504122010012001',
    jabatan: 'Guru Matematika',
    avatar: 'SA',
    status: 'Aktif',
    lastLogin: '2026-12-07 07:12',
    ttd: DEMO_TTD,
    ttdUpdatedAt: '2026-11-28 09:40',
    kelasWali: null,
  },
  {
    id: 2,
    nama: 'Dewi Lestari, S.Pd',
    email: 'dewi.lestari@alikhlas.sch.id',
    password: 'wali123',
    role: 'wali_kelas',
    guruId: 2,
    nip: '198809182011012003',
    jabatan: 'Wali Kelas X IPA 1',
    avatar: 'DL',
    status: 'Aktif',
    lastLogin: '2026-12-07 06:55',
    ttd: DEMO_TTD,
    ttdUpdatedAt: '2026-11-20 13:15',
    kelasWali: 'X IPA 1',
  },
  {
    id: 3,
    nama: 'Drs. H. Abdul Rahman, M.Pd',
    email: 'kepala@alikhlas.sch.id',
    password: 'kepala123',
    role: 'kepala',
    guruId: null,
    nip: '196805121994031004',
    jabatan: 'Kepala Madrasah',
    avatar: 'AR',
    status: 'Aktif',
    lastLogin: '2026-12-07 05:30',
    ttd: DEMO_TTD,
    ttdUpdatedAt: '2026-10-02 08:00',
    kelasWali: null,
  },
  {
    id: 4,
    nama: 'Nur Aisyah, S.Kom',
    email: 'admin@alikhlas.sch.id',
    password: 'admin123',
    role: 'admin',
    guruId: null,
    nip: '199105062018012009',
    jabatan: 'Admin / Tata Usaha',
    avatar: 'NA',
    status: 'Aktif',
    lastLogin: '2026-12-07 06:10',
    ttd: null,
    ttdUpdatedAt: null,
    kelasWali: null,
  },
  {
    id: 5,
    nama: 'Ahmad Fauzi, S.Pd',
    email: 'ahmad.fauzi@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 3,
    nip: '199003052015021002',
    jabatan: 'Guru Fisika',
    avatar: 'AF',
    status: 'Aktif',
    lastLogin: '2026-12-06 20:15',
    ttd: null,
    ttdUpdatedAt: null,
    kelasWali: null,
  },
  {
    id: 6,
    nama: 'Rina Marlina, S.Pd',
    email: 'rina.marlina@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 4,
    nip: '198711232012012004',
    jabatan: 'Guru Biologi',
    avatar: 'RM',
    status: 'Aktif',
    lastLogin: '2026-12-05 16:20',
    ttd: DEMO_TTD,
    ttdUpdatedAt: '2026-11-12 10:05',
    kelasWali: 'X IPA 2',
  },
  {
    id: 7,
    nama: 'Budi Santoso, S.Pd',
    email: 'budi.santoso@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 5,
    nip: '198406152009011005',
    jabatan: 'Guru Kimia',
    avatar: 'BS',
    status: 'Aktif',
    lastLogin: '2026-12-04 11:42',
    ttd: null,
    ttdUpdatedAt: null,
    kelasWali: 'XII IPA 1',
  },
  {
    id: 8,
    nama: 'Nur Hidayah, S.Pd',
    email: 'nur.hidayah@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 6,
    nip: '199208142016012006',
    jabatan: 'Guru Bahasa Inggris',
    avatar: 'NH',
    status: 'Aktif',
    lastLogin: '2026-12-03 09:27',
    ttd: DEMO_TTD,
    ttdUpdatedAt: '2026-09-19 14:00',
    kelasWali: null,
  },
  {
    id: 9,
    nama: 'Muhammad Yusuf, S.Ag',
    email: 'muhammad.yusuf@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 7,
    nip: '198209102008011007',
    jabatan: 'Guru PAI',
    avatar: 'MY',
    status: 'Aktif',
    lastLogin: '2026-11-30 08:11',
    ttd: DEMO_TTD,
    ttdUpdatedAt: '2026-10-10 10:10',
    kelasWali: 'XII IPS 1',
  },
  {
    id: 10,
    nama: 'Sri Wahyuni, S.E',
    email: 'sri.wahyuni@alikhlas.sch.id',
    password: 'guru123',
    role: 'guru',
    guruId: 8,
    nip: '198910172014022008',
    jabatan: 'Guru Ekonomi',
    avatar: 'SW',
    status: 'Cuti',
    lastLogin: '2026-11-18 13:45',
    ttd: null,
    ttdUpdatedAt: null,
    kelasWali: 'XI IPS 1',
  },
]

const siswa = namaSiswa.map((nama, index) => ({
  id: index + 1,
  nis: `2425${String(index + 1).padStart(3, '0')}`,
  nisn: `00${String(51000000 + index * 713).padStart(8, '0')}`,
  nama,
  kelasId: Math.floor(index / 8) + 1,
  gender: index % 2 === 0 ? 'L' : 'P',
  status: 'Aktif',
  telepon: `0812${String(30000000 + index * 13579).slice(0, 8)}`,
}))

const nilai = siswa.flatMap((s, index) =>
  [1, 2, 4].map((mapelId, mapelIndex) => ({
    id: index * 3 + mapelIndex + 1,
    siswaId: s.id,
    kelasId: s.kelasId,
    mapelId,
    tugas: 72 + ((index * 7 + mapelIndex * 11) % 24),
    uts: 68 + ((index * 9 + mapelIndex * 5) % 28),
    uas: 70 + ((index * 5 + mapelIndex * 13) % 27),
  })),
)

const kehadiranSiswa = siswa.map((s, index) => {
  const sakit = index % 4 === 0 ? 2 : index % 3 === 0 ? 1 : 0
  const izin = index % 5 === 0 ? 2 : index % 4 === 0 ? 1 : 0
  const alpa = index % 11 === 0 ? 1 : 0
  const hadir = 48 - sakit - izin - alpa
  return { siswaId: s.id, hadir, sakit, izin, alpa }
})

const jurnal = [
  {
    id: 1,
    guruId: 1,
    tanggal: '2026-12-05',
    kelas: 'X IPA 1',
    mapel: 'Matematika',
    materi: 'Fungsi Kuadrat — grafik dan titik puncak',
    metode: 'Diskusi kelompok',
    hadir: 32,
    total: 34,
    catatan: 'Pembelajaran berjalan lancar, 2 siswa sakit.',
  },
  {
    id: 2,
    guruId: 1,
    tanggal: '2026-12-04',
    kelas: 'XI IPA 1',
    mapel: 'Matematika',
    materi: 'Limit Fungsi Aljabar',
    metode: 'Problem based learning',
    hadir: 29,
    total: 30,
    catatan: 'Siswa antusias mengerjakan latihan limit.',
  },
  {
    id: 3,
    guruId: 1,
    tanggal: '2026-12-03',
    kelas: 'X IPA 2',
    mapel: 'Matematika',
    materi: 'Persamaan Kuadrat — pemfaktoran',
    metode: 'Ceramah & latihan terbimbing',
    hadir: 31,
    total: 32,
    catatan: 'Perlu pendampingan tambahan untuk 3 siswa.',
  },
  {
    id: 4,
    guruId: 1,
    tanggal: '2026-12-02',
    kelas: 'X IPA 1',
    mapel: 'Matematika',
    materi: 'Persamaan Kuadrat — rumus abc',
    metode: 'Penemuan terbimbing',
    hadir: 34,
    total: 34,
    catatan: 'Semua siswa hadir.',
  },
  {
    id: 5,
    guruId: 1,
    tanggal: '2026-12-01',
    kelas: 'XI IPA 1',
    mapel: 'Matematika',
    materi: 'Fungsi Komposisi',
    metode: 'Diskusi & presentasi',
    hadir: 28,
    total: 30,
    catatan: 'Dua siswa izin kegiatan lomba.',
  },
  {
    id: 6,
    guruId: 1,
    tanggal: '2026-11-28',
    kelas: 'X IPA 1',
    mapel: 'Matematika',
    materi: 'Ulangan Harian — Persamaan Kuadrat',
    metode: 'Penilaian tertulis',
    hadir: 33,
    total: 34,
    catatan: 'Satu siswa mengikuti asesmen susulan.',
  },
]

const jadwal = [
  { id: 1, guruId: 1, hari: 'Senin', jam: '07.00–08.30', kelas: 'X IPA 1', mapel: 'Matematika', ruang: 'R-101' },
  { id: 2, guruId: 1, hari: 'Senin', jam: '09.00–10.30', kelas: 'XI IPA 1', mapel: 'Matematika', ruang: 'R-201' },
  { id: 3, guruId: 1, hari: 'Selasa', jam: '07.00–08.30', kelas: 'X IPA 2', mapel: 'Matematika', ruang: 'R-102' },
  { id: 4, guruId: 1, hari: 'Rabu', jam: '10.45–12.15', kelas: 'X IPA 1', mapel: 'Matematika', ruang: 'R-101' },
  { id: 5, guruId: 1, hari: 'Kamis', jam: '07.00–08.30', kelas: 'XI IPA 1', mapel: 'Matematika', ruang: 'R-201' },
  { id: 6, guruId: 1, hari: 'Jumat', jam: '08.30–10.00', kelas: 'X IPA 2', mapel: 'Matematika', ruang: 'R-102' },
]

const rpp = [
  { id: 1, guruId: 1, pertemuan: 1, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Eksponen', file: 'RPP-01-Eksponen.pdf', tipe: 'PDF', ukuran: '1,2 MB', tanggal: '2026-07-20', status: 'Ada' },
  { id: 2, guruId: 1, pertemuan: 2, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Logaritma', file: 'RPP-02-Logaritma.pdf', tipe: 'PDF', ukuran: '980 KB', tanggal: '2026-07-27', status: 'Ada' },
  { id: 3, guruId: 1, pertemuan: 3, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Persamaan Kuadrat', file: '', tipe: '', ukuran: '', tanggal: '', status: 'Kosong' },
  { id: 4, guruId: 1, pertemuan: 4, mapel: 'Matematika', kelas: 'XI IPA 1', materi: 'Limit Fungsi', file: 'Modul-Ajar-Limit.docx', tipe: 'DOCX', ukuran: '2,4 MB', tanggal: '2026-09-02', status: 'Ada' },
]

const kkm = [
  { id: 1, mapel: 'Matematika', kelas: 'X IPA 1', kkm: 75, kompleksitas: 72, dayaDukung: 80, intake: 78 },
  { id: 2, mapel: 'Matematika', kelas: 'X IPA 2', kkm: 75, kompleksitas: 70, dayaDukung: 78, intake: 76 },
  { id: 3, mapel: 'Matematika', kelas: 'XI IPA 1', kkm: 78, kompleksitas: 75, dayaDukung: 82, intake: 80 },
]

const kaldik = {
  tahun: '2026/2027',
  semester: 'Ganjil',
  awal: '2026-07-13',
  akhir: '2026-12-19',
  events: [
    { id: 1, tanggal: '2026-07-13', judul: 'Hari pertama masuk madrasah', jenis: 'Kegiatan' },
    { id: 2, tanggal: '2026-08-17', judul: 'HUT Kemerdekaan RI', jenis: 'Libur Nasional' },
    { id: 3, tanggal: '2026-09-21', judul: 'Asesmen Tengah Semester', jenis: 'Asesmen' },
    { id: 4, tanggal: '2026-11-30', judul: 'Asesmen Akhir Semester', jenis: 'Asesmen' },
    { id: 5, tanggal: '2026-12-19', judul: 'Pembagian rapor semester ganjil', jenis: 'Kegiatan' },
    { id: 6, tanggal: '2026-12-21', judul: 'Libur semester ganjil', jenis: 'Libur Semester' },
  ],
}

const alokasi = [
  { id: 1, bulan: 'Juli', minggu: 3, efektif: 2, jp: 8, keterangan: 'Masa pengenalan lingkungan madrasah' },
  { id: 2, bulan: 'Agustus', minggu: 4, efektif: 4, jp: 16, keterangan: 'Pembelajaran efektif' },
  { id: 3, bulan: 'September', minggu: 4, efektif: 4, jp: 16, keterangan: 'Asesmen tengah semester' },
  { id: 4, bulan: 'Oktober', minggu: 4, efektif: 4, jp: 16, keterangan: 'Pembelajaran efektif' },
  { id: 5, bulan: 'November', minggu: 4, efektif: 3, jp: 12, keterangan: 'Persiapan asesmen akhir' },
  { id: 6, bulan: 'Desember', minggu: 3, efektif: 2, jp: 8, keterangan: 'Asesmen akhir & pembagian rapor' },
]

const prota = [
  { id: 1, mapel: 'Matematika', semester: 'Ganjil', materi: 'Eksponen dan Logaritma', alokasi: 16, status: 'Selesai' },
  { id: 2, mapel: 'Matematika', semester: 'Ganjil', materi: 'Persamaan dan Fungsi Kuadrat', alokasi: 20, status: 'Selesai' },
  { id: 3, mapel: 'Matematika', semester: 'Genap', materi: 'Trigonometri', alokasi: 24, status: 'Draft' },
  { id: 4, mapel: 'Matematika', semester: 'Genap', materi: 'Statistika', alokasi: 18, status: 'Draft' },
]

const promes = [
  { id: 1, mapel: 'Matematika', semester: 'Ganjil', minggu: '1–2', materi: 'Eksponen', jp: 4, penilaian: 'Kuis' },
  { id: 2, mapel: 'Matematika', semester: 'Ganjil', minggu: '3–4', materi: 'Logaritma', jp: 4, penilaian: 'Tugas' },
  { id: 3, mapel: 'Matematika', semester: 'Ganjil', minggu: '5–6', materi: 'Persamaan Kuadrat', jp: 4, penilaian: 'Tes tertulis' },
  { id: 4, mapel: 'Matematika', semester: 'Ganjil', minggu: '7–8', materi: 'Fungsi Kuadrat', jp: 4, penilaian: 'Unjuk kerja' },
  { id: 5, mapel: 'Matematika', semester: 'Genap', minggu: '1–2', materi: 'Trigonometri Dasar', jp: 4, penilaian: 'Kuis' },
  { id: 6, mapel: 'Matematika', semester: 'Genap', minggu: '3–4', materi: 'Identitas Trigonometri', jp: 4, penilaian: 'Tugas' },
]

const kodeEtik = [
  { id: 1, judul: 'Kode Etik Guru Indonesia', deskripsi: 'Pedoman perilaku dan etika profesi guru madrasah.', file: 'Kode-Etik-Guru-2026.pdf', jenis: 'PDF', updatedAt: '2026-07-15', status: 'Diunggah' },
  { id: 2, judul: 'Ikrar Guru Madrasah', deskripsi: 'Naskah ikrar yang dibacakan pada awal tahun ajaran.', file: 'Ikrar-Guru-MA-Al-Ikhlas.pdf', jenis: 'PDF', updatedAt: '2026-07-16', status: 'Diunggah' },
  { id: 3, judul: 'Tata Tertib Guru & Tenaga Kependidikan', deskripsi: 'Aturan kedisiplinan, kehadiran, dan pelaksanaan tugas.', file: '', jenis: '', updatedAt: '', status: 'Belum diunggah' },
  { id: 4, judul: 'Pembiasaan & Keteladanan Guru', deskripsi: 'Program pembiasaan 5S, tadarus, shalat berjamaah, dan keteladanan di lingkungan madrasah.', file: '', jenis: '', updatedAt: '', status: 'Belum diunggah' },
]

const bukuPegangan = [
  { id: 1, judul: 'Akidah Akhlak MA Kelas X (KMA 183 / Kurikulum Merdeka)', pengarang: 'Direktorat KSKK Madrasah Kemenag RI', penerbit: 'Kementerian Agama RI', tahun: '2023', jenis: 'Buku Pegangan Guru & Siswa', fileName: '', fileUrl: '', fileType: '', fileSize: '' },
  { id: 2, judul: 'Al-Qur\'an Hadis MA Kelas X', pengarang: 'Tim Kemenag', penerbit: 'Kementerian Agama RI', tahun: '2023', jenis: 'Buku Pegangan Guru & Siswa', fileName: '', fileUrl: '', fileType: '', fileSize: '' },
  { id: 3, judul: 'Modul Ajar Kurikulum Merdeka', pengarang: 'Guru Mata Pelajaran', penerbit: 'MA Al Ikhlas', tahun: '2026', jenis: 'Modul Ajar', fileName: '', fileUrl: '', fileType: '', fileSize: '' },
]

const kisiKisi = [
  { id: 1, kodeTp: 'TP.10.1', materi: 'Eksponen dan Logaritma', indikatorSoal: 'Peserta didik dapat menentukan hasil operasi eksponen dengan benar.', levelKognitif: 'L2 (Aplikasi)', bentukSoal: 'Pilihan Ganda', noSoal: '1-3' },
  { id: 2, kodeTp: 'TP.10.2', materi: 'Persamaan Kuadrat', indikatorSoal: 'Peserta didik dapat menyelesaikan masalah kontekstual persamaan kuadrat.', levelKognitif: 'L3 (Penalaran)', bentukSoal: 'Uraian', noSoal: '4-5' },
  { id: 3, kodeTp: 'TP.10.3', materi: 'Fungsi Kuadrat', indikatorSoal: 'Peserta didik dapat menentukan titik puncak dan grafik fungsi kuadrat.', levelKognitif: 'L2 (Aplikasi)', bentukSoal: 'Pilihan Ganda', noSoal: '6-8' },
]

const cp = [
  { id: 1, elemen: 'Al-Qur\'an Hadis', kode: 'CP-01', deskripsi: 'Peserta didik mampu membaca, menghafal, memahami, dan mengamalkan ayat Al-Qur\'an dan hadis terkait pokok ajaran Islam serta menampilkan perilaku yang mencerminkan kandungannya.' },
  { id: 2, elemen: 'Akidah', kode: 'CP-02', deskripsi: 'Peserta didik mampu memahami dan menginternalisasi akidah Islam yang benar sehingga terwujud keimanan yang kokoh dalam kehidupan sehari-hari.' },
  { id: 3, elemen: 'Akhlak', kode: 'CP-03', deskripsi: 'Peserta didik mampu membiasakan akhlak terpuji dan menjauhi akhlak tercela dalam kehidupan pribadi, bermasyarakat, berbangsa, dan bernegara.' },
]

const tp = [
  { id: 1, kodeCp: 'CP-01', kodeTp: 'TP.10.1', lingkupMateri: 'Al-Qur\'an & Hadis', tujuan: 'Peserta didik dapat membaca dan mengidentifikasi hukum bacaan pada ayat yang dipelajari dengan tepat.' },
  { id: 2, kodeCp: 'CP-02', kodeTp: 'TP.10.2', lingkupMateri: 'Akidah Islam', tujuan: 'Peserta didik dapat menjelaskan makna iman kepada Allah dan sifat-sifat-Nya serta mengaitkannya dengan perilaku sehari-hari.' },
  { id: 3, kodeCp: 'CP-03', kodeTp: 'TP.10.3', lingkupMateri: 'Akhlak Terpuji', tujuan: 'Peserta didik dapat menganalisis contoh akhlak terpuji dan menerapkannya dalam interaksi di madrasah.' },
]

const atp = [
  { id: 1, kodeTp: 'TP.10.1', alur: 'Membaca ayat, mengidentifikasi hukum tajwid, diskusi makna, dan presentasi hasil kajian.', jp: 8, semester: 'Ganjil' },
  { id: 2, kodeTp: 'TP.10.2', alur: 'Menggali konsep iman, studi dalil, diskusi kasus, dan refleksi penerapan dalam kehidupan.', jp: 8, semester: 'Ganjil' },
  { id: 3, kodeTp: 'TP.10.3', alur: 'Observasi perilaku, analisis kasus akhlak, proyek keteladanan, dan asesmen formatif.', jp: 6, semester: 'Genap' },
]

const p5 = [
  { id: 1, tema: 'Gaya Hidup Berkelanjutan', judulProyek: 'Madrasah Bersih, Hati Jernih', dimensiP5: 'Beriman dan bertakwa, Bergotong royong, Bernalar kritis', nilaiPPRA: 'Qudwah (keteladanan), Muwathanah (cinta tanah air), Tasamuh (toleransi)', aktivitas: 'Pengenalan: observasi lingkungan madrasah. Kontekstualisasi: diskusi masalah kebersihan. Aksi: program piket dan daur ulang. Refleksi: presentasi dampak perubahan perilaku.' },
]

const butirSoal = [
  { id: 1, no: 1, mapel: 'Matematika', kelas: 'X IPA 1', indikator: 'Menentukan hasil operasi eksponen', tingkat: 'Mudah', dayaBeda: 'Baik', validitas: 'Valid', benar: 30, total: 34 },
  { id: 2, no: 2, mapel: 'Matematika', kelas: 'X IPA 1', indikator: 'Menyederhanakan bentuk logaritma', tingkat: 'Sedang', dayaBeda: 'Cukup', validitas: 'Valid', benar: 24, total: 34 },
  { id: 3, no: 3, mapel: 'Matematika', kelas: 'X IPA 1', indikator: 'Menyusun persamaan kuadrat baru', tingkat: 'Sulit', dayaBeda: 'Perlu revisi', validitas: 'Revisi', benar: 11, total: 34 },
  { id: 4, no: 4, mapel: 'Matematika', kelas: 'X IPA 1', indikator: 'Menentukan titik puncak fungsi kuadrat', tingkat: 'Sedang', dayaBeda: 'Baik', validitas: 'Valid', benar: 22, total: 34 },
  { id: 5, no: 5, mapel: 'Matematika', kelas: 'X IPA 1', indikator: 'Menyelesaikan masalah kontekstual', tingkat: 'Sulit', dayaBeda: 'Cukup', validitas: 'Valid', benar: 15, total: 34 },
  { id: 6, no: 6, mapel: 'Matematika', kelas: 'X IPA 1', indikator: 'Membaca grafik fungsi kuadrat', tingkat: 'Mudah', dayaBeda: 'Baik', validitas: 'Valid', benar: 31, total: 34 },
]

const remedial = [
  { id: 1, siswaId: 2, mapel: 'Matematika', kelas: 'X IPA 1', jenis: 'Remedial', nilaiAwal: 68, nilaiAkhir: 78, status: 'Tuntas', tanggal: '2026-11-25' },
  { id: 2, siswaId: 3, mapel: 'Matematika', kelas: 'X IPA 1', jenis: 'Pengayaan', nilaiAwal: 92, nilaiAkhir: 96, status: 'Selesai', tanggal: '2026-11-25' },
  { id: 3, siswaId: 5, mapel: 'Matematika', kelas: 'X IPA 1', jenis: 'Remedial', nilaiAwal: 65, nilaiAkhir: 74, status: 'Belum tuntas', tanggal: '2026-11-26' },
  { id: 4, siswaId: 7, mapel: 'Matematika', kelas: 'X IPA 1', jenis: 'Pengayaan', nilaiAwal: 88, nilaiAkhir: 93, status: 'Selesai', tanggal: '2026-11-26' },
]

const dayaSerap = [
  { id: 1, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Eksponen', persen: 85, tuntas: 29, total: 34 },
  { id: 2, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Logaritma', persen: 70, tuntas: 24, total: 34 },
  { id: 3, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Persamaan Kuadrat', persen: 76, tuntas: 26, total: 34 },
  { id: 4, mapel: 'Matematika', kelas: 'X IPA 1', materi: 'Fungsi Kuadrat', persen: 62, tuntas: 21, total: 34 },
  { id: 5, mapel: 'Matematika', kelas: 'XI IPA 1', materi: 'Limit Fungsi', persen: 72, tuntas: 22, total: 30 },
]

const evaluasi = {
  id: 1,
  guruId: 1,
  periode: 'Ganjil 2026/2027',
  skor: {
    perencanaan: 4,
    pelaksanaan: 3,
    penilaian: 3,
    pengelolaanKelas: 4,
    penggunaanMedia: 3,
    refleksi: 3,
    pengembanganDiri: 3,
    kolaborasi: 4,
  },
  refleksi:
    'Pembelajaran matematika berjalan cukup baik. Siswa aktif dalam diskusi kelompok, namun masih memerlukan latihan tambahan pada materi fungsi kuadrat dan penerapan rumus abc.',
  kekuatan: 'Penggunaan media visual dan latihan kontekstual membantu siswa memahami konsep grafik fungsi kuadrat.',
  kelemahan: 'Alokasi waktu untuk latihan mandiri masih kurang, terutama di kelas XI IPA 1.',
  rencana: 'Menambah bank soal bertingkat dan menerapkan tutor sebaya pada pertemuan berikutnya.',
  updatedAt: '2026-12-03 14:20',
}

const tindakLanjut = [
  { id: 1, program: 'Pendampingan tutor sebaya untuk materi fungsi kuadrat', sasaran: 'X IPA 1', penanggungJawab: 'Siti Aminah, S.Pd', target: '2026-12-15', status: 'Berjalan', progres: 60 },
  { id: 2, program: 'Bank soal bertingkat berbasis literasi numerasi', sasaran: 'X IPA 1 & XI IPA 1', penanggungJawab: 'Siti Aminah, S.Pd', target: '2027-01-10', status: 'Direncanakan', progres: 20 },
  { id: 3, program: 'Kolaborasi MGMP matematika kabupaten', sasaran: 'Guru Matematika', penanggungJawab: 'Siti Aminah, S.Pd', target: '2027-02-05', status: 'Direncanakan', progres: 0 },
]

const agendaKelas = [
  { id: 1, tanggal: '2026-12-05', kelas: 'X IPA 1', kegiatan: 'Musyawarah kelas: evaluasi kebersihan dan ketertiban', catatan: 'Dibentuk piket tambahan untuk jumat bersih.', penanggungJawab: 'Dewi Lestari, S.Pd' },
  { id: 2, tanggal: '2026-12-03', kelas: 'X IPA 1', kegiatan: 'Sosialisasi asesmen akhir semester', catatan: 'Siswa menyusun jadwal belajar kelompok.', penanggungJawab: 'Dewi Lestari, S.Pd' },
  { id: 3, tanggal: '2026-11-28', kelas: 'X IPA 1', kegiatan: 'Home visit siswa dengan kehadiran rendah', catatan: 'Orang tua bersedia mendampingi belajar di rumah.', penanggungJawab: 'Dewi Lestari, S.Pd' },
  { id: 4, tanggal: '2026-11-20', kelas: 'X IPA 1', kegiatan: 'Pembinaan karakter dan doa bersama', catatan: 'Kegiatan berjalan tertib.', penanggungJawab: 'Muhammad Yusuf, S.Ag' },
]

const persetujuan = [
  { id: 1, guruId: 2, guru: 'Dewi Lestari, S.Pd', mapel: 'Bahasa Indonesia', modul: 'Buku Kerja 2 — Jurnal Agenda Guru', periode: 'Ganjil 2026/2027', diajukan: '2026-12-06 10:20', status: 'Menunggu', catatan: '' },
  { id: 2, guruId: 4, guru: 'Rina Marlina, S.Pd', mapel: 'Biologi', modul: 'Buku Kerja 3 — Daftar Nilai', periode: 'Ganjil 2026/2027', diajukan: '2026-12-05 14:05', status: 'Menunggu', catatan: '' },
  { id: 3, guruId: 7, guru: 'Muhammad Yusuf, S.Ag', mapel: 'PAI', modul: 'Buku Kerja 4 — Evaluasi Diri', periode: 'Ganjil 2026/2027', diajukan: '2026-12-04 09:40', status: 'Disetujui', catatan: 'Dokumen lengkap.' },
  { id: 4, guruId: 3, guru: 'Ahmad Fauzi, S.Pd', mapel: 'Fisika', modul: 'Buku Kerja 1 — Modul Ajar', periode: 'Ganjil 2026/2027', diajukan: '2026-12-03 16:15', status: 'Revisi', catatan: 'Lengkapi langkah kegiatan pada pertemuan 2.' },
  { id: 5, guruId: 6, guru: 'Nur Hidayah, S.Pd', mapel: 'Bahasa Inggris', modul: 'Buku Kerja 3 — Analisis Butir Soal', periode: 'Ganjil 2026/2027', diajukan: '2026-12-02 11:00', status: 'Disetujui', catatan: '' },
  { id: 6, guruId: 5, guru: 'Budi Santoso, S.Pd', mapel: 'Kimia', modul: 'Buku Kerja 2 — Program Semester', periode: 'Ganjil 2026/2027', diajukan: '2026-12-01 08:30', status: 'Menunggu', catatan: '' },
]

const konfigurasiCetak = [
  { modul: 'CP', label: 'Capaian Pembelajaran (CP)', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'TP', label: 'Tujuan Pembelajaran (TP)', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'ATP', label: 'Alur Tujuan Pembelajaran (ATP)', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'RPP', label: 'Modul Ajar', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'P5', label: 'Modul P5 / P5PPRA', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'KKM', label: 'Kriteria Ketuntasan (KKTP)', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'KODE_ETIK', label: 'Kode Etik, Ikrar, Tatib & Pembiasaan', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'KALENDER', label: 'Kalender Pendidikan', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'ALOKASI_WAKTU', label: 'Analisis Alokasi Waktu', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'PROTA', label: 'Program Tahunan (Prota)', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'PROMES', label: 'Program Semester (Promes)', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'landscape', kertas: 'A4', aktif: true },
  { modul: 'JURNAL', label: 'Agenda Kerja / Jurnal Mengajar', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'ABSENSI', label: 'Daftar Hadir Peserta Didik', pihak: ['GURU', 'WALI_KELAS', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'NILAI', label: 'Daftar Nilai Peserta Didik', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'landscape', kertas: 'A4', aktif: true },
  { modul: 'REMEDIAL', label: 'Program Perbaikan & Pengayaan', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'landscape', kertas: 'A4', aktif: true },
  { modul: 'KISI_KISI', label: 'Kumpulan Kisi-Kisi Soal', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'landscape', kertas: 'A4', aktif: true },
  { modul: 'DAYA_SERAP', label: 'Daya Serap Siswa', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'JADWAL', label: 'Jadwal Mengajar', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'BUKU_PEGANGAN', label: 'Daftar Buku Pegangan Guru', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'EVALUASI_DIRI', label: 'Evaluasi Diri Guru', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'TINDAK_LANJUT', label: 'Program Tindak Lanjut', pihak: ['GURU', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'AGENDA_KELAS', label: 'Agenda Kelas', pihak: ['WALI_KELAS', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'REKAP_KEHADIRAN', label: 'Rekap Kehadiran Siswa', pihak: ['WALI_KELAS', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'REKAP_KELAS', label: 'Rekap Nilai Kelas', pihak: ['WALI_KELAS', 'KEPALA_MADRASAH'], orientasi: 'portrait', kertas: 'A4', aktif: true },
  { modul: 'REKAP_GURU', label: 'Rekap Administrasi Guru', pihak: ['KEPALA_MADRASAH'], orientasi: 'landscape', kertas: 'A4', aktif: true },
]

const pengaturan = {
  namaMadrasah: 'Madrasah Aliyah Al-Ikhlas',
  namaSingkat: 'MA Al-Ikhlas',
  alamat: 'Jl. Raya Al-Ikhlas No. 12, Cibinong, Kabupaten Bogor, Jawa Barat 16912',
  kontak: '(021) 8765 4321 · ma.alikhlas@kemenag.go.id',
  website: 'www.maalikhlas.sch.id',
  npsn: '20212345',
  logo: '/logo.svg',
  kepala: 'Drs. H. Abdul Rahman, M.Pd',
  nipKepala: '196805121994031004',
  semester: 'Ganjil',
  tahunAjaran: '2026/2027',
  tempatCetak: 'Cibinong',
}

const kegiatanTerbaru = [
  { id: 1, icon: 'notebook-pen', tone: 'emerald', judul: 'Jurnal mengajar kelas X IPA 1 disimpan', detail: 'Materi Fungsi Kuadrat · 32 dari 34 siswa hadir', waktu: '2026-12-05T09:14:00' },
  { id: 2, icon: 'clipboard-edit', tone: 'amber', judul: 'Nilai STS Matematika kelas XI IPS 2 diinput', detail: '30 siswa · rata-rata 78,4', waktu: '2026-12-04T14:02:00' },
  { id: 3, icon: 'signature', tone: 'violet', judul: 'Tanda tangan diperbarui', detail: 'Tanda tangan elektronik tersimpan untuk seluruh cetak PDF', waktu: '2026-11-28T10:30:00' },
  { id: 4, icon: 'file-check-2', tone: 'blue', judul: 'Modul Ajar diverifikasi kepala madrasah', detail: 'Buku Kerja 1 · Matematika X IPA 1', waktu: '2026-11-25T08:20:00' },
]

const ttdAudit = [
  { id: 1, userId: 1, nama: 'Siti Aminah, S.Pd', waktu: '2026-12-05 09:15', modul: 'JURNAL', aksi: 'Cetak PDF' },
  { id: 2, userId: 1, nama: 'Siti Aminah, S.Pd', waktu: '2026-12-04 14:10', modul: 'NILAI', aksi: 'Cetak PDF' },
  { id: 3, userId: 3, nama: 'Drs. H. Abdul Rahman, M.Pd', waktu: '2026-12-05 10:00', modul: 'REKAP_GURU', aksi: 'Persetujuan' },
  { id: 4, userId: 1, nama: 'Siti Aminah, S.Pd', waktu: '2026-11-28 09:40', modul: 'PROFIL', aksi: 'Perbarui TTD' },
]

const pdfLogs = [
  { id: 1, modul: 'Jurnal Agenda Guru', guru: 'Siti Aminah, S.Pd', waktu: '2026-12-05 09:15', ukuran: '412 KB', status: 'Berhasil' },
  { id: 2, modul: 'Daftar Nilai', guru: 'Siti Aminah, S.Pd', waktu: '2026-12-04 14:10', ukuran: '388 KB', status: 'Berhasil' },
  { id: 3, modul: 'Rekap Semua Guru', guru: 'Drs. H. Abdul Rahman, M.Pd', waktu: '2026-12-05 10:00', ukuran: '1,8 MB', status: 'Berhasil' },
]

// Data contoh untuk mata pelajaran selain Matematika. Matematika punya data
// rinci tersendiri di atas; guru mapel lain hanya menerima data yang sesuai
// dengan mapel dan kelas yang benar-benar mereka ampu.
interface SubjectTopic {
  materi: string[]
  indikator: string[]
  soal: string[]
}

const subjectTopics: Record<string, SubjectTopic> = {
  'Bahasa Indonesia': {
    materi: ['Teks Laporan Hasil Observasi', 'Teks Eksposisi', 'Teks Anekdot', 'Teks Negosiasi'],
    indikator: [
      'Mengidentifikasi struktur dan kaidah teks laporan hasil observasi',
      'Menganalisis gagasan pokok dan pendukung teks eksposisi',
      'Menilai kritik, sindiran, dan humor dalam teks anekdot',
      'Menyusun teks negosiasi secara tertulis sesuai konteks',
    ],
    soal: [
      'Menentukan struktur teks laporan hasil observasi',
      'Mengidentifikasi kalimat fakta dan opini pada teks',
      'Menganalisis makna tersirat dalam teks anekdot',
      'Menentukan bagian orientasi teks negosiasi',
      'Menyimpulkan gagasan utama teks eksposisi',
    ],
  },
  'Bahasa Inggris': {
    materi: ['Announcement Text', 'Narrative Text', 'Descriptive Text', 'Procedure Text'],
    indikator: [
      'Mengidentifikasi tujuan komunikatif dan struktur announcement',
      'Menganalisis alur dan pesan moral narrative text',
      'Mendeskripsikan objek secara rinci dalam descriptive text',
      'Menyusun langkah-langkah procedure text secara runtut',
    ],
    soal: [
      'Menentukan tujuan penulisan announcement text',
      'Mengidentifikasi konflik pada narrative text',
      'Menemukan ciri kebahasaan descriptive text',
      'Mengurutkan langkah pada procedure text',
      'Menyimpulkan pesan moral sebuah cerita',
    ],
  },
  Fisika: {
    materi: ['Pengukuran dan Besaran', 'Kinematika Gerak Lurus', 'Hukum Newton tentang Gerak', 'Usaha dan Energi'],
    indikator: [
      'Menggunakan alat ukur dan melaporkan hasil dengan angka penting',
      'Menganalisis grafik gerak lurus berubah beraturan',
      'Menerapkan hukum Newton pada sistem benda',
      'Menghitung usaha dan perubahan energi mekanik',
    ],
    soal: [
      'Menentukan hasil pengukuran dengan angka penting',
      'Menghitung percepatan dari grafik kecepatan-waktu',
      'Menganalisis gaya gesek pada bidang miring',
      'Menghitung energi kinetik dan potensial',
      'Menerapkan hukum kekekalan energi mekanik',
    ],
  },
  Kimia: {
    materi: ['Struktur Atom', 'Sistem Periodik Unsur', 'Ikatan Kimia', 'Stoikiometri'],
    indikator: [
      'Menjelaskan konfigurasi elektron dan bilangan kuantum',
      'Menganalisis tren sifat periodik unsur',
      'Menentukan jenis ikatan berdasarkan elektronegativitas',
      'Menyelesaikan perhitungan stoikiometri reaksi',
    ],
    soal: [
      'Menentukan konfigurasi elektron suatu unsur',
      'Membandingkan jari-jari atom dalam satu golongan',
      'Memprediksi jenis ikatan senyawa',
      'Menghitung mol dari massa zat',
      'Menentukan pereaksi pembatas pada reaksi',
    ],
  },
  Biologi: {
    materi: ['Ruang Lingkup Biologi', 'Keanekaragaman Hayati', 'Sel dan Organel', 'Sistem Gerak Manusia'],
    indikator: [
      'Menjelaskan objek dan permasalahan biologi pada berbagai tingkat organisasi',
      'Menganalisis keanekaragaman hayati Indonesia',
      'Mengidentifikasi struktur dan fungsi organel sel',
      'Menjelaskan mekanisme kerja sistem gerak manusia',
    ],
    soal: [
      'Menentukan tingkat organisasi kehidupan',
      'Mengidentifikasi ancaman keanekaragaman hayati',
      'Membedakan sel prokariotik dan eukariotik',
      'Menjelaskan fungsi mitokondria',
      'Menganalisis mekanisme kontraksi otot',
    ],
  },
  PAI: {
    materi: ['Kewajiban Menuntut Ilmu', 'Iman kepada Allah', 'Akhlak Terpuji', 'Fikih Ibadah'],
    indikator: [
      'Menganalisis dalil kewajiban menuntut ilmu',
      'Menjelaskan makna iman kepada Allah melalui Asmaul Husna',
      'Menerapkan akhlak terpuji dalam kehidupan sehari-hari',
      'Menjelaskan tata cara ibadah sesuai fikih',
    ],
    soal: [
      'Menemukan dalil tentang kewajiban menuntut ilmu',
      'Menjelaskan kandungan makna Asmaul Husna',
      'Menentukan contoh akhlak terpuji',
      'Mengurutkan tata cara ibadah yang benar',
      'Menerapkan adab menuntut ilmu',
    ],
  },
  Ekonomi: {
    materi: ['Kebutuhan dan Kelangkaan', 'Kegiatan Ekonomi', 'Permintaan dan Penawaran', 'Keseimbangan Pasar'],
    indikator: [
      'Membedakan kebutuhan dan keinginan serta penyebab kelangkaan',
      'Menganalisis peran pelaku kegiatan ekonomi',
      'Menerapkan hukum permintaan dan penawaran',
      'Menentukan harga keseimbangan pasar',
    ],
    soal: [
      'Mengidentifikasi jenis kebutuhan manusia',
      'Menjelaskan peran rumah tangga produsen',
      'Menganalisis pergeseran kurva permintaan',
      'Menghitung harga keseimbangan pasar',
      'Menerapkan konsep elastisitas permintaan',
    ],
  },
}

function buildSubjectData() {
  const extra = {
    kkm: [] as Array<Record<string, any>>,
    rpp: [] as Array<Record<string, any>>,
    jurnal: [] as Array<Record<string, any>>,
    jadwal: [] as Array<Record<string, any>>,
    butirSoal: [] as Array<Record<string, any>>,
    remedial: [] as Array<Record<string, any>>,
    dayaSerap: [] as Array<Record<string, any>>,
    prota: [] as Array<Record<string, any>>,
    promes: [] as Array<Record<string, any>>,
    nilai: [] as Array<Record<string, any>>,
  }

  const nilaiMapelSeeded = new Set(nilai.map((item) => item.mapelId))
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat']
  const slots = ['07.00–08.30', '08.30–10.00', '10.15–11.45', '13.00–14.30']
  const statuses = ['Selesai', 'Selesai', 'Draft', 'Draft']
  const pick = (list: string[], index: number) => list[index % list.length]
  const kelasByName = new Map(kelas.map((item) => [item.nama, item]))
  const siswaByKelas = new Map<string, typeof siswa>()
  for (const item of kelas) {
    siswaByKelas.set(item.nama, siswa.filter((s) => s.kelasId === item.id))
  }

  let seq = 1000
  const nid = () => seq++

  for (const g of guru) {
    if (g.mapel === 'Matematika') continue
    const topic = subjectTopics[g.mapel]
    if (!topic) continue
    const kelasAjar: string[] = Array.isArray(g.kelas) ? g.kelas : []
    if (!kelasAjar.length) continue
    const primary = kelasAjar[0]
    const primarySiswa = siswaByKelas.get(primary) ?? []
    const totalSiswa = primarySiswa.length || 8

    topic.materi.forEach((materi, i) => {
      extra.prota.push({
        id: nid(),
        mapel: g.mapel,
        semester: i < 2 ? 'Ganjil' : 'Genap',
        materi,
        alokasi: 12 + i * 4,
        status: pick(statuses, i),
      })
      extra.promes.push({
        id: nid(),
        mapel: g.mapel,
        semester: i < 2 ? 'Ganjil' : 'Genap',
        minggu: `${(i % 2) * 2 + 1}–${(i % 2) * 2 + 2}`,
        materi,
        jp: 4,
        penilaian: pick(['Kuis', 'Tugas', 'Tes tertulis', 'Unjuk kerja'], i),
      })
    })

    kelasAjar.forEach((namaKelas, i) => {
      extra.kkm.push({
        id: nid(),
        mapel: g.mapel,
        kelas: namaKelas,
        kkm: 75,
        kompleksitas: 70 + (i % 3) * 3,
        dayaDukung: 78 + (i % 3) * 2,
        intake: 76 + (i % 3) * 2,
      })
    })

    ;[0, 1, 2].forEach((i) => {
      const materi = pick(topic.materi, i)
      const kelasNama = pick(kelasAjar, i)
      extra.rpp.push({
        id: nid(),
        guruId: g.id,
        pertemuan: i + 1,
        mapel: g.mapel,
        kelas: kelasNama,
        materi,
        file: i < 2 ? `RPP-${g.id}-${i + 1}-${materi.replace(/[^a-zA-Z0-9]+/g, '-')}.pdf` : '',
        tipe: i < 2 ? 'PDF' : '',
        ukuran: i < 2 ? '1,1 MB' : '',
        tanggal: i < 2 ? `2026-07-2${i + 1}` : '',
        status: i < 2 ? 'Ada' : 'Kosong',
      })
      extra.jurnal.push({
        id: nid(),
        guruId: g.id,
        tanggal: `2026-12-0${5 - i}`,
        kelas: kelasNama,
        mapel: g.mapel,
        materi,
        metode: pick(['Diskusi kelompok', 'Problem based learning', 'Ceramah & latihan terbimbing'], i),
        hadir: Math.max(0, totalSiswa - (i % 3)),
        total: totalSiswa,
        catatan: i === 0
          ? 'Pembelajaran berjalan lancar.'
          : i === 1
            ? 'Siswa antusias mengikuti kegiatan.'
            : 'Perlu pendampingan tambahan bagi beberapa siswa.',
      })
      extra.jadwal.push({
        id: nid(),
        guruId: g.id,
        hari: pick(days, i),
        jam: pick(slots, i),
        kelas: kelasNama,
        mapel: g.mapel,
        ruang: kelasByName.get(kelasNama)?.ruang ?? 'R-101',
      })
    })

    topic.soal.forEach((indikator, i) => {
      extra.butirSoal.push({
        id: nid(),
        no: i + 1,
        mapel: g.mapel,
        kelas: primary,
        indikator,
        tingkat: pick(['Mudah', 'Sedang', 'Sulit'], i),
        dayaBeda: pick(['Baik', 'Cukup', 'Perlu revisi'], i),
        validitas: i === 2 ? 'Revisi' : 'Valid',
        benar: Math.max(0, totalSiswa - ((i * 3) % 6)),
        total: totalSiswa,
      })
    })

    primarySiswa.slice(0, 3).forEach((s, i) => {
      const awal = 62 + i * 4
      extra.remedial.push({
        id: nid(),
        siswaId: s.id,
        mapel: g.mapel,
        kelas: primary,
        jenis: i === 1 ? 'Pengayaan' : 'Remedial',
        nilaiAwal: i === 1 ? 88 : awal,
        nilaiAkhir: i === 1 ? 93 : awal + 10,
        status: i === 2 ? 'Belum tuntas' : i === 1 ? 'Selesai' : 'Tuntas',
        tanggal: `2026-11-2${5 - i}`,
      })
    })

    topic.materi.slice(0, 4).forEach((materi, i) => {
      const persen = 68 + ((i * 7) % 18)
      extra.dayaSerap.push({
        id: nid(),
        mapel: g.mapel,
        kelas: primary,
        materi: materi.split(' ').slice(0, 2).join(' '),
        persen,
        tuntas: Math.round((totalSiswa * persen) / 100),
        total: totalSiswa,
      })
    })

    if (!nilaiMapelSeeded.has(g.mapelId)) {
      for (const namaKelas of kelasAjar) {
        for (const s of siswaByKelas.get(namaKelas) ?? []) {
          extra.nilai.push({
            id: nid(),
            siswaId: s.id,
            kelasId: s.kelasId,
            mapelId: g.mapelId,
            tugas: 72 + ((s.id * 7) % 20),
            uts: 70 + ((s.id * 5) % 22),
            uas: 71 + ((s.id * 3) % 21),
          })
        }
      }
    }
  }

  return extra
}

const subjectData = buildSubjectData()

export function seedData() {
  const kepala = users.find((item) => item.role === 'kepala')
  return {
    version: DATA_VERSION,
    mapel,
    kelas,
    siswa,
    guru,
    users,
    jurnal: [...jurnal, ...subjectData.jurnal],
    jadwal: [...jadwal, ...subjectData.jadwal],
    rpp: [...rpp, ...subjectData.rpp],
    kkm: [...kkm, ...subjectData.kkm],
    kaldik,
    alokasi,
    prota: [...prota, ...subjectData.prota],
    promes: [...promes, ...subjectData.promes],
    kodeEtik,
    bukuPegangan,
    kisiKisi,
    cp,
    tp,
    atp,
    p5,
    nilai: [...nilai, ...subjectData.nilai],
    kehadiranSiswa,
    butirSoal: [...butirSoal, ...subjectData.butirSoal],
    remedial: [...remedial, ...subjectData.remedial],
    dayaSerap: [...dayaSerap, ...subjectData.dayaSerap],
    evaluasi,
    tindakLanjut,
    agendaKelas,
    persetujuan,
    konfigurasiCetak,
    pengaturan: {
      ...pengaturan,
      kepala: kepala?.nama ?? pengaturan.kepala,
      nipKepala: kepala?.nip ?? pengaturan.nipKepala,
    },
    kegiatanTerbaru,
    ttdAudit,
    pdfLogs,
  }
}

export type SeedData = ReturnType<typeof seedData>
