import { PrismaClient, Role, UserStatus, Gender, StatusUmum } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { seedData } from '../app/utils/seed'

const prisma = new PrismaClient()

async function main() {
  const data = seedData()
  const password = await bcrypt.hash('demo123', 10)

  await prisma.ttdAudit.deleteMany()
  await prisma.pdfLog.deleteMany()
  await prisma.persetujuan.deleteMany()
  await prisma.agendaKelas.deleteMany()
  await prisma.tindakLanjut.deleteMany()
  await prisma.evaluasiDiri.deleteMany()
  await prisma.remedial.deleteMany()
  await prisma.kehadiranSiswa.deleteMany()
  await prisma.nilai.deleteMany()
  await prisma.butirSoal.deleteMany()
  await prisma.dayaSerap.deleteMany()
  await prisma.jurnal.deleteMany()
  await prisma.jadwal.deleteMany()
  await prisma.rpp.deleteMany()
  await prisma.analisis.deleteMany()
  await prisma.silabus.deleteMany()
  await prisma.kkm.deleteMany()
  await prisma.prota.deleteMany()
  await prisma.promes.deleteMany()
  await prisma.alokasiWaktu.deleteMany()
  await prisma.kaldikEvent.deleteMany()
  await prisma.kodeEtik.deleteMany()
  await prisma.konfigurasiCetak.deleteMany()
  await prisma.tandaTangan.deleteMany()
  await prisma.user.deleteMany()
  await prisma.siswa.deleteMany()
  await prisma.kelas.deleteMany()
  await prisma.guru.deleteMany()
  await prisma.mapel.deleteMany()
  await prisma.pengaturan.deleteMany()

  for (const m of data.mapel) {
    await prisma.mapel.create({ data: { id: m.id, kode: m.kode, nama: m.nama, kelompok: m.kelompok, jam: m.jam, guruId: m.guruId } })
  }

  for (const g of data.guru) {
    await prisma.guru.create({
      data: {
        id: g.id,
        nama: g.nama,
        nip: g.nip,
        email: g.email,
        mapel: g.mapel,
        mapelId: g.mapelId,
        status: g.status === 'Aktif' ? StatusUmum.AKTIF : StatusUmum.NONAKTIF,
        kelasAjar: g.kelas as any,
        completeness: g.completeness as any,
      },
    })
  }

  for (const k of data.kelas) {
    await prisma.kelas.create({
      data: { id: k.id, nama: k.nama, tingkat: k.tingkat, wali: k.wali, waliId: k.waliId, jumlah: k.jumlah, ruang: k.ruang },
    })
  }

  for (const s of data.siswa) {
    await prisma.siswa.create({
      data: { id: s.id, nis: s.nis, nisn: s.nisn, nama: s.nama, kelasId: s.kelasId, gender: s.gender as Gender, status: StatusUmum.AKTIF, telepon: s.telepon },
    })
  }

  const roleMap: Record<string, Role> = { guru: Role.GURU, wali_kelas: Role.WALI_KELAS, kepala: Role.KEPALA, admin: Role.ADMIN }
  for (const u of data.users) {
    await prisma.user.create({
      data: {
        id: u.id,
        nama: u.nama,
        email: u.email.toLowerCase(),
        password,
        role: roleMap[u.role],
        status: u.status === 'Aktif' ? UserStatus.AKTIF : UserStatus.NONAKTIF,
        avatar: u.avatar,
        nip: u.nip || null,
        jabatan: u.jabatan || null,
        lastLogin: u.lastLogin ? new Date(u.lastLogin.replace(' ', 'T') + ':00+07:00') : null,
        guruId: u.guruId || null,
      },
    })
    if (u.ttd) {
      await prisma.tandaTangan.create({
        data: {
          userId: u.id,
          gambarUrl: u.ttd,
          nip: u.nip || null,
          updatedAt: u.ttdUpdatedAt ? new Date(u.ttdUpdatedAt.replace(' ', 'T') + ':00+07:00') : new Date(),
        },
      })
    }
  }

  for (const j of data.jurnal) await prisma.jurnal.create({ data: { id: j.id, guruId: j.guruId, tanggal: new Date(j.tanggal), kelas: j.kelas, mapel: j.mapel, materi: j.materi, metode: j.metode, hadir: j.hadir, total: j.total, catatan: j.catatan } })
  for (const j of data.jadwal) await prisma.jadwal.create({ data: { id: j.id, guruId: j.guruId, hari: j.hari, jam: j.jam, kelas: j.kelas, mapel: j.mapel, ruang: j.ruang } })
  for (const a of data.analisis) await prisma.analisis.create({ data: a as any })
  for (const s of data.silabus) await prisma.silabus.create({ data: s as any })
  for (const r of data.rpp) await prisma.rpp.create({ data: { id: r.id, guruId: r.guruId, kelas: r.kelas, mapel: r.mapel, pertemuan: r.pertemuan, materi: r.materi, file: r.file || null, tipe: r.tipe || null, ukuran: r.ukuran || null, tanggal: r.tanggal ? new Date(r.tanggal) : null, status: r.status } })
  for (const k of data.kkm) await prisma.kkm.create({ data: k as any })
  for (const e of data.kaldik.events) await prisma.kaldikEvent.create({ data: { id: e.id, tanggal: new Date(e.tanggal), judul: e.judul, jenis: e.jenis } })
  for (const a of data.alokasi) await prisma.alokasiWaktu.create({ data: a as any })
  for (const p of data.prota) await prisma.prota.create({ data: p as any })
  for (const p of data.promes) await prisma.promes.create({ data: p as any })
  for (const k of data.kodeEtik) await prisma.kodeEtik.create({ data: { id: k.id, judul: k.judul, deskripsi: k.deskripsi, file: k.file || null, jenis: k.jenis || null, updatedAt: k.updatedAt ? new Date(k.updatedAt) : null, status: k.status } })
  for (const n of data.nilai) await prisma.nilai.create({ data: n as any })
  for (const k of data.kehadiranSiswa) {
    const siswa = data.siswa.find((s: any) => s.id === k.siswaId)
    await prisma.kehadiranSiswa.create({ data: { siswaId: k.siswaId, kelasId: siswa?.kelasId || 1, hadir: k.hadir, sakit: k.sakit, izin: k.izin, alpa: k.alpa } })
  }
  for (const b of data.butirSoal) await prisma.butirSoal.create({ data: b as any })
  for (const r of data.remedial) await prisma.remedial.create({ data: { id: r.id, siswaId: r.siswaId, mapel: r.mapel, kelas: r.kelas, jenis: r.jenis, nilaiAwal: r.nilaiAwal, nilaiAkhir: r.nilaiAkhir, status: r.status, tanggal: new Date(r.tanggal) } })
  for (const d of data.dayaSerap) await prisma.dayaSerap.create({ data: d as any })
  await prisma.evaluasiDiri.create({ data: { id: data.evaluasi.id, guruId: data.evaluasi.guruId, periode: data.evaluasi.periode, skor: data.evaluasi.skor as any, refleksi: data.evaluasi.refleksi, kekuatan: data.evaluasi.kekuatan, kelemahan: data.evaluasi.kelemahan, rencana: data.evaluasi.rencana, updatedAt: new Date(data.evaluasi.updatedAt.replace(' ','T')+':00+07:00') } })
  for (const t of data.tindakLanjut) await prisma.tindakLanjut.create({ data: { id: t.id, program: t.program, sasaran: t.sasaran, penanggungJawab: t.penanggungJawab, target: new Date(t.target), status: t.status, progres: t.progres, guruId: 1 } })
  for (const a of data.agendaKelas) await prisma.agendaKelas.create({ data: { id: a.id, tanggal: new Date(a.tanggal), kelas: a.kelas, kegiatan: a.kegiatan, catatan: a.catatan, penanggungJawab: a.penanggungJawab, guruId: 2 } })
  for (const p of data.persetujuan) await prisma.persetujuan.create({ data: { id: p.id, guruId: p.guruId, mapel: p.mapel, modul: p.modul, periode: p.periode, diajukan: new Date(p.diajukan.replace(' ','T')+':00+07:00'), status: p.status, catatan: p.catatan || null } })
  for (const k of data.konfigurasiCetak) await prisma.konfigurasiCetak.create({ data: { modul: k.modul, label: k.label, pihak: k.pihak as any, orientasi: k.orientasi, kertas: k.kertas, aktif: k.aktif } })
  await prisma.pengaturan.create({ data: { id: 1, ...data.pengaturan } as any })
  for (const a of data.ttdAudit) await prisma.ttdAudit.create({ data: { id: a.id, userId: a.userId, nama: a.nama, waktu: new Date(a.waktu.replace(' ','T')+':00+07:00'), modul: a.modul, aksi: a.aksi } })
  for (const l of data.pdfLogs) await prisma.pdfLog.create({ data: { id: l.id, modul: l.modul, guru: l.guru, guruId: 1, waktu: new Date(l.waktu.replace(' ','T')+':00+07:00'), ukuran: l.ukuran, status: l.status } })

  console.log('Seed selesai.')
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(async () => { await prisma.$disconnect() })
