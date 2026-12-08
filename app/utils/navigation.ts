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
    roles: ['guru', 'wali_kelas', 'kepala'],
    items: [
      { label: 'Analisis SKL/KI/KD', to: '/buku-kerja/1/analisis', icon: 'list-checks' },
      { label: 'Silabus', to: '/buku-kerja/1/silabus', icon: 'file-text' },
      { label: 'RPP / Modul Ajar', to: '/buku-kerja/1/rpp', icon: 'file-pen-line' },
      { label: 'KKM / KKTP', to: '/buku-kerja/1/kkm', icon: 'target' },
    ],
  },
  {
    label: 'Buku Kerja 2',
    tone: 'emerald',
    roles: ['guru', 'wali_kelas', 'kepala'],
    items: [
      { label: 'Kalender Pendidikan', to: '/buku-kerja/2/kalender', icon: 'calendar' },
      { label: 'Analisis Alokasi Waktu', to: '/buku-kerja/2/alokasi', icon: 'clock' },
      { label: 'Program Tahunan', to: '/buku-kerja/2/prota', icon: 'calendar-range' },
      { label: 'Program Semester', to: '/buku-kerja/2/promes', icon: 'calendar-days' },
      { label: 'Kode Etik Guru', to: '/buku-kerja/2/kode-etik', icon: 'shield-check' },
      { label: 'Jurnal Agenda Guru', to: '/buku-kerja/2/jurnal', icon: 'notebook-pen' },
    ],
  },
  {
    label: 'Buku Kerja 3',
    tone: 'amber',
    roles: ['guru', 'wali_kelas', 'kepala'],
    items: [
      { label: 'Daftar Hadir', to: '/buku-kerja/3/kehadiran', icon: 'user-check' },
      { label: 'Daftar Nilai', to: '/buku-kerja/3/nilai', icon: 'clipboard-list' },
      { label: 'Analisis Penilaian', to: '/buku-kerja/3/analisis-nilai', icon: 'bar-chart-3' },
      { label: 'Analisis Butir Soal', to: '/buku-kerja/3/analisis-butir', icon: 'check-square' },
      { label: 'Remedial & Pengayaan', to: '/buku-kerja/3/remedial', icon: 'rotate-ccw' },
      { label: 'Daya Serap', to: '/buku-kerja/3/daya-serap', icon: 'activity' },
      { label: 'Jadwal Mengajar', to: '/buku-kerja/3/jadwal', icon: 'calendar-clock' },
    ],
  },
  {
    label: 'Buku Kerja 4',
    tone: 'rose',
    roles: ['guru', 'wali_kelas', 'kepala'],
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
      { label: 'Cetak PDF', to: '/cetak', icon: 'printer', roles: ['guru', 'wali_kelas', 'kepala'] },
      { label: 'Profil & TTD', to: '/profil', icon: 'pen-tool' },
    ],
  },
]

export const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/buku-kerja/1/analisis': 'Analisis SKL, KI, KD',
  '/buku-kerja/1/silabus': 'Silabus',
  '/buku-kerja/1/rpp': 'RPP / Modul Ajar',
  '/buku-kerja/1/kkm': 'KKM / KKTP',
  '/buku-kerja/2/kalender': 'Kalender Pendidikan',
  '/buku-kerja/2/alokasi': 'Analisis Alokasi Waktu',
  '/buku-kerja/2/prota': 'Program Tahunan',
  '/buku-kerja/2/promes': 'Program Semester',
  '/buku-kerja/2/kode-etik': 'Kode Etik Guru',
  '/buku-kerja/2/jurnal': 'Jurnal Agenda Guru',
  '/buku-kerja/3/kehadiran': 'Daftar Hadir',
  '/buku-kerja/3/nilai': 'Daftar Nilai',
  '/buku-kerja/3/analisis-nilai': 'Analisis Hasil Penilaian',
  '/buku-kerja/3/analisis-butir': 'Analisis Butir Soal',
  '/buku-kerja/3/remedial': 'Remedial & Pengayaan',
  '/buku-kerja/3/daya-serap': 'Daya Serap Siswa',
  '/buku-kerja/3/jadwal': 'Jadwal Mengajar',
  '/buku-kerja/4/evaluasi': 'Evaluasi Diri Kinerja Guru',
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
