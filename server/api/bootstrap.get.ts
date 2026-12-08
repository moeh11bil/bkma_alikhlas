import { prisma } from '../utils/prisma'
import { getSessionUser } from '../utils/auth'
import { serializeUser } from '../utils/serialize'

function toRole(role: string) { return role.toLowerCase() }

export default defineEventHandler(async (event) => {
  const sessionUser = await getSessionUser(event)
  const [mapel, kelas, siswa, guru, users, jurnal, jadwal, analisis, silabus, rpp, kkm, kaldikEvents, alokasi, prota, promes, kodeEtik, nilai, kehadiranSiswa, butirSoal, remedial, dayaSerap, evaluasi, tindakLanjut, agendaKelas, persetujuan, konfigurasiCetak, pengaturan, ttdAudit, pdfLogs] = await Promise.all([
    prisma.mapel.findMany({ orderBy: { id: 'asc' } }),
    prisma.kelas.findMany({ orderBy: { id: 'asc' } }),
    prisma.siswa.findMany({ orderBy: { id: 'asc' } }),
    prisma.guru.findMany({ orderBy: { id: 'asc' } }),
    prisma.user.findMany({ include: { guru: true, ttd: true }, orderBy: { id: 'asc' } }),
    prisma.jurnal.findMany({ orderBy: { tanggal: 'desc' } }),
    prisma.jadwal.findMany({ orderBy: [{ hari: 'asc' }, { jam: 'asc' }] }),
    prisma.analisis.findMany({ orderBy: { id: 'asc' } }),
    prisma.silabus.findMany({ orderBy: { id: 'asc' } }),
    prisma.rpp.findMany({ orderBy: { id: 'asc' } }),
    prisma.kkm.findMany({ orderBy: { id: 'asc' } }),
    prisma.kaldikEvent.findMany({ orderBy: { tanggal: 'asc' } }),
    prisma.alokasiWaktu.findMany({ orderBy: { id: 'asc' } }),
    prisma.prota.findMany({ orderBy: { id: 'asc' } }),
    prisma.promes.findMany({ orderBy: { id: 'asc' } }),
    prisma.kodeEtik.findMany({ orderBy: { id: 'asc' } }),
    prisma.nilai.findMany({ orderBy: { id: 'asc' } }),
    prisma.kehadiranSiswa.findMany({ orderBy: { id: 'asc' } }),
    prisma.butirSoal.findMany({ orderBy: { id: 'asc' } }),
    prisma.remedial.findMany({ orderBy: { id: 'asc' } }),
    prisma.dayaSerap.findMany({ orderBy: { id: 'asc' } }),
    prisma.evaluasiDiri.findMany({ orderBy: { id: 'asc' } }),
    prisma.tindakLanjut.findMany({ orderBy: { id: 'asc' } }),
    prisma.agendaKelas.findMany({ orderBy: { tanggal: 'desc' } }),
    prisma.persetujuan.findMany({ orderBy: { diajukan: 'desc' } }),
    prisma.konfigurasiCetak.findMany({ orderBy: { id: 'asc' } }),
    prisma.pengaturan.findUnique({ where: { id: 1 } }),
    prisma.ttdAudit.findMany({ orderBy: { waktu: 'desc' }, take: 50 }),
    prisma.pdfLog.findMany({ orderBy: { waktu: 'desc' }, take: 50 }),
  ])

  const kelasById = new Map(kelas.map(k => [k.id, k.nama]))
  const mapelById = new Map(mapel.map(m => [m.id, m.nama]))

  return {
    user: sessionUser ? serializeUser(sessionUser) : null,
    data: {
      version: 2,
      mapel: mapel.map(m => ({ id: m.id, kode: m.kode, nama: m.nama, kelompok: m.kelompok, jam: m.jam, guruId: m.guruId })),
      kelas: kelas.map(k => ({ id: k.id, nama: k.nama, tingkat: k.tingkat, wali: k.wali || '', waliId: k.waliId, jumlah: k.jumlah, ruang: k.ruang || '' })),
      siswa: siswa.map(s => ({ id: s.id, nis: s.nis, nisn: s.nisn || '', nama: s.nama, kelasId: s.kelasId, gender: s.gender, status: s.status === 'AKTIF' ? 'Aktif' : 'Nonaktif', telepon: s.telepon || '' })),
      guru: guru.map(g => ({ id: g.id, nama: g.nama, nip: g.nip || '', email: g.email || '', mapel: g.mapel, mapelId: g.mapelId || 0, kelas: Array.isArray(g.kelasAjar) ? g.kelasAjar : [], status: g.status === 'AKTIF' ? 'Aktif' : 'Cuti', completeness: (g.completeness as any) || { bk1: 0, bk2: 0, bk3: 0, bk4: 0 } })),
      users: users.map(u => {
        const base = serializeUser(u)
        const waliKelas = kelas.find(k => k.waliId === u.guruId)?.nama
        return { ...base, kelasWali: waliKelas || (u.role === 'WALI_KELAS' ? '' : undefined) }
      }),
      jurnal: jurnal.map(j => ({ id: j.id, guruId: j.guruId, tanggal: j.tanggal.toISOString().slice(0,10), kelas: j.kelas, mapel: j.mapel, materi: j.materi, metode: j.metode || '', hadir: j.hadir, total: j.total, catatan: j.catatan || '' })),
      jadwal: jadwal.map(j => ({ id: j.id, guruId: j.guruId, hari: j.hari, jam: j.jam, kelas: j.kelas, mapel: j.mapel, ruang: j.ruang || '' })),
      analisis: analisis.map(a => ({ ...a })),
      silabus: silabus.map(s => ({ ...s })),
      rpp: rpp.map(r => ({ id: r.id, guruId: r.guruId, kelas: r.kelas, mapel: r.mapel, pertemuan: r.pertemuan, materi: r.materi, file: r.file || '', tanggal: r.tanggal ? r.tanggal.toISOString().slice(0,10) : '', status: r.status })),
      kkm: kkm.map(k => ({ ...k })),
      kaldik: {
        tahun: pengaturan?.tahunAjaran || '2026/2027',
        semester: pengaturan?.semester || 'Ganjil',
        awal: pengaturan?.kaldikAwal ? pengaturan.kaldikAwal.toISOString().slice(0,10) : '2026-07-14',
        akhir: pengaturan?.kaldikAkhir ? pengaturan.kaldikAkhir.toISOString().slice(0,10) : '2026-12-20',
        events: kaldikEvents.map(e => ({ id: e.id, tanggal: e.tanggal.toISOString().slice(0,10), judul: e.judul, jenis: e.jenis })),
      },
      alokasi: alokasi.map(a => ({ ...a, keterangan: a.keterangan || '' })),
      prota: prota.map(p => ({ ...p })),
      promes: promes.map(p => ({ ...p })),
      kodeEtik: kodeEtik.map(k => ({ id: k.id, judul: k.judul, deskripsi: k.deskripsi, file: k.file || '', jenis: k.jenis || '', updatedAt: k.updatedAt ? k.updatedAt.toISOString().slice(0,10) : '', status: k.status })),
      nilai: nilai.map(n => ({ id: n.id, siswaId: n.siswaId, kelasId: n.kelasId, mapelId: n.mapelId, tugas: n.tugas, uts: n.uts, uas: n.uas })),
      kehadiranSiswa: kehadiranSiswa.map(k => ({ siswaId: k.siswaId, hadir: k.hadir, sakit: k.sakit, izin: k.izin, alpa: k.alpa })),
      butirSoal: butirSoal.map(b => ({ ...b })),
      remedial: remedial.map(r => ({ id: r.id, siswaId: r.siswaId, mapel: r.mapel, kelas: r.kelas, jenis: r.jenis, nilaiAwal: r.nilaiAwal, nilaiAkhir: r.nilaiAkhir, status: r.status, tanggal: r.tanggal.toISOString().slice(0,10) })),
      dayaSerap: dayaSerap.map(d => ({ ...d })),
      evaluasi: evaluasi[0] ? { id: evaluasi[0].id, guruId: evaluasi[0].guruId, periode: evaluasi[0].periode, skor: evaluasi[0].skor, refleksi: evaluasi[0].refleksi, kekuatan: evaluasi[0].kekuatan, kelemahan: evaluasi[0].kelemahan, rencana: evaluasi[0].rencana, updatedAt: evaluasi[0].updatedAt.toISOString().slice(0,16).replace('T',' ') } : null,
      tindakLanjut: tindakLanjut.map(t => ({ id: t.id, program: t.program, sasaran: t.sasaran, penanggungJawab: t.penanggungJawab, target: t.target.toISOString().slice(0,10), status: t.status, progres: t.progres })),
      agendaKelas: agendaKelas.map(a => ({ id: a.id, tanggal: a.tanggal.toISOString().slice(0,10), kelas: a.kelas, kegiatan: a.kegiatan, catatan: a.catatan || '', penanggungJawab: a.penanggungJawab })),
      persetujuan: persetujuan.map(p => ({ id: p.id, guruId: p.guruId, guru: guru.find(g=>g.id===p.guruId)?.nama || '', mapel: p.mapel, modul: p.modul, periode: p.periode, diajukan: p.diajukan.toISOString().slice(0,16).replace('T',' '), status: p.status, catatan: p.catatan || '' })),
      konfigurasiCetak: konfigurasiCetak.map(k => ({ modul: k.modul, label: k.label, pihak: k.pihak, orientasi: k.orientasi, kertas: k.kertas, aktif: k.aktif })),
      pengaturan: pengaturan ? { namaMadrasah: pengaturan.namaMadrasah, namaSingkat: pengaturan.namaSingkat, alamat: pengaturan.alamat, kontak: pengaturan.kontak, website: pengaturan.website, npsn: pengaturan.npsn, logo: pengaturan.logo, kepala: pengaturan.kepala, nipKepala: pengaturan.nipKepala, semester: pengaturan.semester, tahunAjaran: pengaturan.tahunAjaran, tempatCetak: pengaturan.tempatCetak } : null,
      kegiatanTerbaru: [],
      ttdAudit: ttdAudit.map(a => ({ id: a.id, userId: a.userId, nama: a.nama, waktu: a.waktu.toISOString().slice(0,16).replace('T',' '), modul: a.modul, aksi: a.aksi })),
      pdfLogs: pdfLogs.map(l => ({ id: l.id, modul: l.modul, guru: l.guru, waktu: l.waktu.toISOString().slice(0,16).replace('T',' '), ukuran: l.ukuran, status: l.status })),
    },
  }
})
