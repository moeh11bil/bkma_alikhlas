export function toRole(role: string) {
  return role.toLowerCase()
}

export function serializeUser(user: any) {
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: toRole(user.role),
    avatar:
      user.avatar ||
      user.nama
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s: string) => s[0])
        .join('')
        .toUpperCase(),
    status: user.status === 'AKTIF' ? 'Aktif' : 'Nonaktif',
    guruId: user.guruId ?? null,
    nip: user.nip || user.guru?.nip || '',
    nuptk: user.nuptk || user.guru?.nuptk || '',
    jabatan: user.jabatan ?? (user.role === 'KEPALA' ? 'Kepala Madrasah' : user.guru ? `Guru ${user.guru.mapel}` : 'Administrator'),
    lastLogin: user.lastLogin ? new Date(user.lastLogin).toISOString().slice(0, 16).replace('T', ' ') : null,
    ttd: user.ttd?.gambarUrl ?? null,
    ttdUpdatedAt: user.ttd?.updatedAt ? new Date(user.ttd.updatedAt).toISOString().slice(0, 16).replace('T', ' ') : null,
    kelasWali: user.role === 'WALI_KELAS' && Array.isArray(user.guru?.waliKelas) && user.guru.waliKelas.length
      ? user.guru.waliKelas[0].nama
      : undefined,
  }
}
