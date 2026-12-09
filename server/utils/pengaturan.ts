type UserLike = {
  role: string
  status?: string | null
  nama: string
  nip?: string | null
  guru?: { nip?: string | null } | null
}

// Nama dan NIP kepala madrasah mengikuti akun ber-role KEPALA, bukan lagi
// kolom terpisah di pengaturan. Akun aktif diprioritaskan jika ada lebih dari satu.
export function kepalaFromUsers(users: UserLike[]) {
  const kepala =
    users.find((user) => user.role === 'KEPALA' && user.status === 'AKTIF') ??
    users.find((user) => user.role === 'KEPALA')
  return {
    nama: kepala?.nama ?? null,
    nip: kepala?.nip || kepala?.guru?.nip || null,
  }
}
