export type Role = 'guru' | 'wali_kelas' | 'kepala' | 'admin'

export interface NavLink {
  label: string
  to: string
  icon: string
  roles?: Role[]
}

export interface NavGroup {
  label: string
  tone?: 'amber' | 'emerald' | 'rose' | 'violet'
  roles?: Role[]
  items: NavLink[]
}

export const roleLabels: Record<Role, string> = {
  guru: 'Guru Mata Pelajaran',
  wali_kelas: 'Wali Kelas',
  kepala: 'Kepala Madrasah',
  admin: 'Admin / Tata Usaha',
}

export const navGroups: NavGroup[] = [
  {
    label: 'Buku Kerja 1',
    tone: 'amber',
    roles: ['guru', 'wali_kelas'],
    items: [
      { label: 'Capaian Pembelajaran (CP)', to: '/buku-kerja/1/cp', icon: 'target' },
      { label: 'Tujuan Pembelajaran (TP)', to: '/buku-kerja/1/tp', icon: 'list-checks' },
      { label: 'Alur Tujuan Pembelajaran (ATP)', to: '/buku-kerja/1/atp', icon: 'arrow-up-right' },
      { label: 'Modul Ajar', to: '/buku-kerja/1/rpp', icon: 'file-pen-line' },
      { label: 'Modul P5 / P5PPRA', to: '/buku-kerja/1/p5', icon: 'sparkles' },
      { label: 'Kriteria Ketuntasan (KKTP)', to: '/buku-kerja/1/kkm', icon: 'target' },
    ],
  },
  {
    label: 'Buku Kerja 2',
    tone: 'emerald',
    roles: ['guru', 'wali_kelas'],
    items: [
      { label: 'Kode Etik, Ikrar, Tatib & Pembiasaan', to: '/buku-kerja/2/kode-etik', icon: 'shield-check' },
      { label: 'Kalender Pendidikan', to: '/buku-kerja/2/kalender', icon: 'calendar' },
      { label: 'Analisis Alokasi Waktu', to: '/buku-kerja/2/alokasi', icon: 'clock' },
      { label: 'Program Tahunan (Prota)', to: '/buku-kerja/2/prota', icon: 'calendar-range' },
      { label: 'Program Semester (Promes)', to: '/buku-kerja/2/promes', icon: 'calendar-days' },
      { label: 'Agenda Kerja / Jurnal Mengajar', to: '/buku-kerja/2/jurnal', icon: 'notebook-pen' },
    ],
  },
  {
    label: 'Buku Kerja 3',
    tone: 'amber',
    roles: ['guru', 'wali_kelas'],
    items: [
      { label: 'Daftar Hadir Peserta Didik', to: '/buku-kerja/3/kehadiran', icon: 'user-check' },
      { label: 'Daftar Nilai Peserta Didik', to: '/buku-kerja/3/nilai', icon: 'clipboard-list' },
      { label: 'Analisis Butir Soal', to: '/buku-kerja/3/analisis-butir', icon: 'check-square' },
      { label: 'Daya Serap', to: '/buku-kerja/3/daya-serap', icon: 'activity' },
      { label: 'Daftar Buku Pegangan Guru', to: '/buku-kerja/3/buku-pegangan', icon: 'book-open' },
      { label: 'Jadwal Mengajar', to: '/buku-kerja/3/jadwal', icon: 'calendar-clock' },
      { label: 'Kumpulan Kisi-Kisi Soal', to: '/buku-kerja/3/kisi-kisi', icon: 'file-spreadsheet' },
      { label: 'Program Perbaikan & Pengayaan', to: '/buku-kerja/3/remedial', icon: 'rotate-ccw' },
    ],
  },
  {
    label: 'Buku Kerja 4',
    tone: 'rose',
    roles: ['guru', 'wali_kelas'],
    items: [
      { label: 'Evaluasi Diri', to: '/buku-kerja/4/evaluasi', icon: 'user-cog' },
      { label: 'Program Tindak Lanjut', to: '/buku-kerja/4/tindak-lanjut', icon: 'arrow-up-right' },
    ],
  },
  {
    label: 'Wali Kelas',
    tone: 'violet',
    roles: ['wali_kelas', 'kepala'],
    items: [
      { label: 'Agenda Kelas', to: '/wali-kelas/agenda', icon: 'notebook-tabs' },
      { label: 'Rekap Kehadiran', to: '/wali-kelas/kehadiran', icon: 'calendar-check' },
      { label: 'Rekap Kelas', to: '/wali-kelas/rekap', icon: 'chart-column' },
    ],
  },
  {
    label: 'Kepala Madrasah',
    tone: 'emerald',
    roles: ['kepala'],
    items: [
      { label: 'Rekap Semua Guru', to: '/kepala/rekap', icon: 'school' },
      { label: 'Persetujuan', to: '/kepala/persetujuan', icon: 'clipboard-check' },
      { label: 'Cetak Massal', to: '/kepala/cetak-massal', icon: 'file-archive' },
    ],
  },
  {
    label: 'Administrasi',
    tone: 'rose',
    roles: ['admin'],
    items: [
      { label: 'Data Guru', to: '/admin/guru', icon: 'users' },
      { label: 'Data Kelas', to: '/admin/kelas', icon: 'layers' },
      { label: 'Data Siswa', to: '/admin/siswa', icon: 'graduation-cap' },
      { label: 'Mata Pelajaran', to: '/admin/mapel', icon: 'book-open' },
      { label: 'Akun Pengguna', to: '/admin/akun', icon: 'key-round' },
      { label: 'Template Cetak', to: '/admin/template-cetak', icon: 'settings' },
    ],
  },
  {
    label: 'Akun',
    tone: 'emerald',
    items: [
      { label: 'Cetak PDF', to: '/cetak', icon: 'printer', roles: ['guru', 'wali_kelas', 'kepala', 'admin'] },
      { label: 'Profil & TTD', to: '/profil', icon: 'pen-tool' },
    ],
  },
]

export const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/buku-kerja/1/cp': 'Capaian Pembelajaran (CP)',
  '/buku-kerja/1/tp': 'Tujuan Pembelajaran (TP)',
  '/buku-kerja/1/atp': 'Alur Tujuan Pembelajaran (ATP)',
  '/buku-kerja/1/p5': 'Modul P5 / P5PPRA',
  '/buku-kerja/1/rpp': 'Modul Ajar',
  '/buku-kerja/1/kkm': 'Kriteria Ketuntasan (KKTP)',
  '/buku-kerja/2/kode-etik': 'Kode Etik, Ikrar, Tatib & Pembiasaan',
  '/buku-kerja/2/kalender': 'Kalender Pendidikan',
  '/buku-kerja/2/alokasi': 'Analisis Alokasi Waktu',
  '/buku-kerja/2/prota': 'Program Tahunan (Prota)',
  '/buku-kerja/2/promes': 'Program Semester (Promes)',
  '/buku-kerja/2/jurnal': 'Agenda Kerja / Jurnal Mengajar',
  '/buku-kerja/3/kehadiran': 'Daftar Hadir Peserta Didik',
  '/buku-kerja/3/nilai': 'Daftar Nilai Peserta Didik',
  '/buku-kerja/3/analisis-butir': 'Analisis Butir Soal',
  '/buku-kerja/3/daya-serap': 'Daya Serap Siswa',
  '/buku-kerja/3/buku-pegangan': 'Daftar Buku Pegangan Guru',
  '/buku-kerja/3/jadwal': 'Jadwal Mengajar',
  '/buku-kerja/3/kisi-kisi': 'Kumpulan Kisi-Kisi Soal',
  '/buku-kerja/3/remedial': 'Program Perbaikan & Pengayaan',
  '/buku-kerja/4/evaluasi': 'Evaluasi Diri Guru',
  '/buku-kerja/4/tindak-lanjut': 'Program Tindak Lanjut',
  '/wali-kelas/agenda': 'Agenda Kelas',
  '/wali-kelas/kehadiran': 'Rekap Kehadiran Kelas',
  '/wali-kelas/rekap': 'Rekap Kelas',
  '/kepala/rekap': 'Rekap Semua Guru',
  '/kepala/persetujuan': 'Persetujuan Buku Kerja',
  '/kepala/cetak-massal': 'Cetak Massal',
  '/admin/guru': 'Data Guru',
  '/admin/kelas': 'Data Kelas',
  '/admin/siswa': 'Data Siswa',
  '/admin/mapel': 'Mata Pelajaran',
  '/admin/akun': 'Akun Pengguna',
  '/admin/template-cetak': 'Template Cetak',
  '/profil': 'Profil & Tanda Tangan',
  '/cetak': 'Pusat Cetak PDF',
}


export function canAccess(role: Role | null | undefined, roles?: Role[]) {
  if (!role) return false
  if (!roles || roles.length === 0) return true
  return roles.includes(role)
}
