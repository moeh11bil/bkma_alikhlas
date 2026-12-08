PRD.md — Aplikasi Buku Kerja Madrasah Aliyah Al-Ikhlas (BKMA Al-Ikhlas)

Versi: 2.1 (Multi-Guru + Standar Format Madrasah + PDF & Tanda Tangan)
Stack: Nuxt 3/4 + Prisma + MySQL + Tailwind CSS
1. Ringkasan Produk

Sistem Buku Kerja untuk seluruh guru Madrasah Aliyah Al-Ikhlas. Setiap guru mengisi Buku Kerja 1–4 miliknya sendiri; wali kelas dan kepala madrasah dapat melihat, merekap, dan mencetak. Semua laporan dapat diekspor ke PDF dengan kolom tanda tangan masing-masing pihak sesuai standar format buku kerja yang berlaku di MA Al-Ikhlas.
2. Prinsip Utama (Penegasan)

    Multi-Guru (Multi-Tenant Internal): Satu instalasi melayani semua guru. Data setiap guru terisolasi; kepala madrasah/admin dapat melihat seluruh data.

    Standar Format Madrasah: Template cetak (kop, urutan kolom, penempatan tanda tangan) mengikuti format baku MA Al-Ikhlas. Format disimpan sebagai konfigurasi, bukan hard-code, agar mudah disesuaikan.

    Tanda Tangan per Pihak: Setiap PDF memuat tanda tangan pihak yang berwenang sesuai modul (Guru Mapel, Wali Kelas, Kepala Madrasah), masing-masing dengan nama + NIP + gambar tanda tangan.

    Cetak Sekali Klik: Dari halaman data mana pun, guru/kepala madrasah dapat langsung menghasilkan PDF siap laporan.

3. Peran & Hak Akses (Multi-Guru)
Peran	Cakupan Data	Hak
Guru Mata Pelajaran	Hanya data miliknya	Isi/edit Buku Kerja 1–4 miliknya, unggah TTD sendiri, cetak PDF miliknya
Wali Kelas	Data kelas yang diampu + data dirinya	Isi agenda kelas, rekap kehadiran kelas, cetak laporan kelas (TTD wali kelas + kepala madrasah)
Kepala Madrasah	Seluruh guru & kelas	Lihat semua, rekap, setujui, cetak PDF massal (TTD kepala madrasah)
Admin/TU	Seluruh data master	Kelola guru/kelas/siswa/mapel, konfigurasi template cetak & TTD, reset akun

    Catatan penting: Setiap guru memiliki akun sendiri. Tidak ada skenario "satu akun untuk semua". Admin membuat akun massal (import CSV) saat awal deployment.

4. Cakupan Buku Kerja 1–4 (Standar Madrasah)

Sistem menyediakan template modul untuk setiap komponen. Admin dapat menonaktifkan/menyesuaikan modul agar persis mengikuti format MA Al-Ikhlas. (Pembagian di bawah adalah default umum; dapat dikonfigurasi.)
Buku Kerja 1 — Perencanaan

    Analisis SKL/KI/KD, Silabus, RPP/Modul Ajar, KKM/KKTP

    Dukungan: input teks terstruktur atau unggah file (Word/PDF) + metadata

Buku Kerja 2 — Administrasi & Jurnal

    Kalender Pendidikan, Analisis Alokasi Waktu, Prota, Promes

    Kode Etik/Ikrar/Tata Tertib Guru

    Jurnal Agenda Guru (input per pertemuan)

Buku Kerja 3 — Pelaksanaan & Penilaian

    Daftar Hadir, Daftar Nilai

    Analisis Hasil Penilaian, Analisis Butir Soal

    Program Remedial & Pengayaan, Daya Serap Siswa

    Jadwal Mengajar

Buku Kerja 4 — Refleksi & Tindak Lanjut

    Evaluasi Diri Kinerja Guru, Program Tindak Lanjut

5. Standar Format Cetak & Tanda Tangan (Inti Permintaan)
5.1 Tata Letak PDF (mengikuti format madrasah)

    Kop: logo, nama madrasah, alamat, kontak (dari tabel PengaturanCetak)

    Judul: nama buku kerja + identitas guru (nama, NIP, mapel) + semester/tahun ajaran

    Tabel: header berulang tiap halaman; footer "Halaman X dari Y" + tanggal cetak

    Blok Tanda Tangan (bawah): mengikuti format madrasah, contoh:

text

        Mengetahui,                          Al-Ikhlas, [tanggal]
   Kepala Madrasah Al-Ikhlas,              Guru Mata Pelajaran,


   [ttd Kepala]                             [ttd Guru]
   (Nama Kepala)                            (Nama Guru)
   NIP. .........................           NIP. .........................

    Modul yang memerlukan wali kelas menambahkan kolom ketiga sesuai format madrasah.

    Konfigurasi: urutan & pihak penanda tangan per modul disimpan di KonfigurasiCetak (JSON), sehingga admin dapat mengubah tanpa deploy ulang.

5.2 Tanda Tangan Elektronik (per guru)

    Setiap guru mengunggah gambar tanda tangannya sendiri (PNG transparan) melalui profilnya, atau menggambar di kanvas.

    Kepala madrasah mengunggah TTD-nya; admin dapat melengkapi jika diperlukan.

    Saat cetak, sistem menyisipkan TTD pihak terkait otomatis pada posisi yang ditentukan.

    Setiap TTD tercatat: userId, waktu, dan modul — untuk audit.

    Opsi validitas: MVP = gambar TTD (untuk arsip internal). Jika perlu validitas hukum, tambahkan sertifikat digital di fase lanjut.

5.3 Alur Cetak PDF (Nuxt)

    Guru membuka data (mis. Jurnal) → klik Cetak PDF.

    Frontend memanggil server/api/cetak/[modul].get.ts.

    Server merender halaman preview Vue (Tailwind + @media print) via Puppeteer → PDF.

    pdf-lib menyisipkan gambar TTD pihak terkait pada koordinat blok tanda tangan.

    PDF dikembalikan ke browser untuk diunduh/dicetak.

5.4 Cetak Massal (Kepala Madrasah / Admin)

    Pilih guru/kelas/periode → Cetak Rekap Semua Guru.

    Sistem menghasilkan satu PDF gabungan (setiap guru satu bagian), dengan TTD kepala madrasah di bagian akhir, atau file ZIP berisi PDF per guru.

6. Tambahan Skema Prisma (Multi-Guru + TTD)
prisma

model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  password  String
  nama      String
  role      Role
  guru      Guru?
  ttd       TandaTangan?
  createdAt DateTime @default(now())
}

model TandaTangan {
  id        Int      @id @default(autoincrement())
  userId    Int      @unique
  user      User     @relation(fields: [userId], references: [id])
  gambarUrl String
  nip       String?
  updatedAt DateTime @updatedAt
}

model KonfigurasiCetak {
  id               Int    @id @default(autoincrement())
  modul            String @unique // "JURNAL", "NILAI", "ABSENSI", "EVALUASI_DIRI", ...
  pihakTandaTangan String // JSON: ["GURU","KEPALA_MADRASAH"] atau + "WALI_KELAS"
  orientasi        String @default("portrait")
  ukuranKertas     String @default("A4")
}

    Skema lain (Guru, Kelas, Siswa, Jurnal, Absensi, Nilai, DokumenGuru, dll.) mengikuti versi 2.0 sebelumnya, dengan tambahan relasi ttd pada User.

7. Alur Kerja Khas (Semua Guru)

    Admin membuat akun semua guru (import CSV) + mengatur kelas/mapel.

    Setiap guru login → lengkapi profil → unggah TTD.

    Guru mengisi modul Buku Kerja sesuai tugasnya.

    Guru mencetak PDF modul miliknya (TTD guru + kepala madrasah otomatis).

    Kepala Madrasah memantau kelengkapan semua guru → cetak rekap massal.

    Admin memelihara data master & template format madrasah.
