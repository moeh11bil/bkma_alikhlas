import { prisma } from '../utils/prisma'
import { getImpersonator, requireUser } from '../utils/auth'
import { serializeUser } from '../utils/serialize'
import { kepalaFromUsers } from '../utils/pengaturan'

function toRole(role: string) { return role.toLowerCase() }

export default defineEventHandler(async (event) => {
  const sessionUser = await requireUser(event)
  const impersonator = await getImpersonator(event)
  const [mapel, kelas, siswa, guru, users, jurnal, jadwal, cp, tp, atp, p5, rpp, kkm, kaldikEvents, alokasi, prota, promes, kodeEtik, bukuPegangan, kisiKisi, nilai, kehadiranSiswa, butirSoal, remedial, dayaSerap, evaluasi, tindakLanjut, agendaKelas, persetujuan, konfigurasiCetak, pengaturan, ttdAudit, pdfLogs] = await Promise.all([
    prisma.mapel.findMany({ orderBy: { id: 'asc' }, include: { guruAjar: { select: { guruId: true } } } }),
    prisma.kelas.findMany({ orderBy: { id: 'asc' } }),
    prisma.siswa.findMany({ orderBy: { id: 'asc' } }),
    prisma.guru.findMany({ orderBy: { id: 'asc' }, include: { mapelAjar: { select: { mapelId: true } } } }),
    prisma.user.findMany({ include: { guru: true, ttd: true }, orderBy: { id: 'asc' } }),
    prisma.jurnal.findMany({ orderBy: { tanggal: 'desc' } }),
    prisma.jadwal.findMany({ orderBy: [{ hari: 'asc' }, { jam: 'asc' }] }),
    prisma.cp.findMany({ orderBy: { id: 'asc' } }),
    prisma.tp.findMany({ orderBy: { id: 'asc' } }),
    prisma.atp.findMany({ orderBy: { id: 'asc' } }),
    prisma.p5.findMany({ orderBy: { id: 'asc' } }),
    prisma.rpp.findMany({ orderBy: { id: 'asc' } }),
    prisma.kkm.findMany({ orderBy: { id: 'asc' } }),
    prisma.kaldikEvent.findMany({ orderBy: { tanggal: 'asc' } }),
    prisma.alokasiWaktu.findMany({ orderBy: { id: 'asc' } }),
    prisma.prota.findMany({ orderBy: { id: 'asc' } }),
    prisma.promes.findMany({ orderBy: { id: 'asc' } }),
    prisma.kodeEtik.findMany({ orderBy: { id: 'asc' } }),
    prisma.bukuPegangan.findMany({ orderBy: { id: 'asc' } }),
    prisma.kisiKisi.findMany({ orderBy: { id: 'asc' } }),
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

  // Batasi data operasional untuk guru dan wali. Kepala dan admin tetap menerima data penuh.
  const isTeacher = sessionUser.role === 'GURU' || sessionUser.role === 'WALI_KELAS'
  const isWali = sessionUser.role === 'WALI_KELAS'
  const scopeGuruId = sessionUser.guruId ?? null
  const scopeGuru = guru.find(g => g.id === scopeGuruId)
  const ajarNames: string[] = scopeGuru && Array.isArray(scopeGuru.kelasAjar) ? scopeGuru.kelasAjar.map(String) : []
  const waliNames = kelas.filter(k => k.waliId === scopeGuruId).map(k => k.nama)
  const scopedKelasNames = [...new Set([...ajarNames, ...waliNames])]
  const scopedKelasIds = new Set(kelas.filter(k => scopedKelasNames.includes(k.nama)).map(k => k.id))
  const scopedSiswa = siswa.filter(s => scopedKelasIds.has(s.kelasId))
  const scopedSiswaIds = new Set(scopedSiswa.map(s => s.id))
  const ownMapelIdsArr = Array.isArray((scopeGuru as any)?.mapelAjar)
    ? (scopeGuru as any).mapelAjar.map((x: any) => Number(x.mapelId)).filter((n: number) => Number.isFinite(n))
    : (scopeGuru?.mapelId ? [Number(scopeGuru.mapelId)] : [])
  const ownMapelIds = new Set<number>(ownMapelIdsArr)
  const ownMapelNames = new Set<string>(
    mapel.filter((m) => ownMapelIds.has(m.id)).map((m) => m.nama)
  )
  // fallback compat: guru.mapel string lama (bisa koma-separated)
  if (scopeGuru?.mapel) {
    String(scopeGuru.mapel).split(',').map((s) => s.trim()).filter(Boolean).forEach((n) => ownMapelNames.add(n))
  }
  const ownMapelName = scopeGuru?.mapel || ''
  const inOwnKelas = (row: { kelas?: string | null }) =>
    !row.kelas || scopedKelasNames.includes(String(row.kelas))
  const inOwnMapelKelas = (row: { mapel?: string | null; kelas?: string | null }) =>
    (row.mapel ? ownMapelNames.has(String(row.mapel)) : false) && inOwnKelas(row)

  const visSiswa = isTeacher ? scopedSiswa : siswa
  const visJurnal = isTeacher ? jurnal.filter(j => j.guruId === scopeGuruId) : jurnal
  const visJadwal = isTeacher ? jadwal.filter(j => j.guruId === scopeGuruId) : jadwal
  const visRpp = isTeacher ? rpp.filter(r => r.guruId === scopeGuruId) : rpp
  const visKkm = isTeacher ? kkm.filter(inOwnMapelKelas) : kkm
  const visButirSoal = isTeacher ? butirSoal.filter(inOwnMapelKelas) : butirSoal
  const visRemedial = isTeacher ? remedial.filter(inOwnMapelKelas) : remedial
  const visDayaSerap = isTeacher ? dayaSerap.filter(inOwnMapelKelas) : dayaSerap
  const visNilai = isTeacher
    ? nilai.filter(n => scopedKelasIds.has(n.kelasId) && (isWali || ownMapelIds.has(n.mapelId)))
    : nilai
  const visProta = isTeacher ? prota.filter(p => ownMapelNames.has(String(p.mapel ?? ''))) : prota
  const visPromes = isTeacher ? promes.filter(p => ownMapelNames.has(String(p.mapel ?? ''))) : promes
  const visKehadiran = isTeacher ? kehadiranSiswa.filter(k => scopedSiswaIds.has(k.siswaId)) : kehadiranSiswa
  const visEvaluasi = isTeacher
    ? evaluasi.find(e => e.guruId === scopeGuruId) ?? null
    : evaluasi[0] ?? null
  const visTindakLanjut = isTeacher ? tindakLanjut.filter(t => t.guruId === scopeGuruId) : tindakLanjut
  const visAgendaKelas = isTeacher ? agendaKelas.filter(a => inOwnKelas(a)) : agendaKelas
  const visPersetujuan = isTeacher ? persetujuan.filter(p => p.guruId === scopeGuruId) : persetujuan
  const visPdfLogs = isTeacher ? pdfLogs.filter(l => l.guruId === scopeGuruId) : pdfLogs
  const visTtdAudit = isTeacher ? ttdAudit.filter(a => a.userId === sessionUser.id) : ttdAudit
  const waliGuruIds = new Set(
    kelas.filter(k => scopedKelasNames.includes(k.nama)).map(k => k.waliId).filter((id): id is number => id != null)
  )
  const visUsers = isTeacher
    ? users.filter(u => u.id === sessionUser.id || u.role === 'KEPALA' || (u.guruId != null && waliGuruIds.has(u.guruId)))
    : users
  const kepala = kepalaFromUsers(users)

  // Aktivitas terbaru diturunkan dari data yang benar-benar tersimpan di database.
  const scopedToGuru = isTeacher
  const inScope = (guruId?: number | null) => !scopedToGuru || (guruId != null && guruId === scopeGuruId)

  const activities: Array<{ icon: string; tone: string; judul: string; detail: string; waktu: Date }> = []

  for (const j of jurnal) {
    if (!inScope(j.guruId)) continue
    activities.push({
      icon: 'notebook-pen',
      tone: 'emerald',
      judul: `Jurnal mengajar kelas ${j.kelas} disimpan`,
      detail: `Materi ${j.materi} · ${j.hadir} dari ${j.total} siswa hadir`,
      waktu: j.tanggal,
    })
  }

  for (const p of persetujuan) {
    if (!inScope(p.guruId)) continue
    const revisi = p.status === 'Revisi'
    activities.push({
      icon: revisi ? 'file-pen-line' : 'file-check-2',
      tone: revisi ? 'amber' : 'blue',
      judul: `Pengajuan ${p.modul} ${revisi ? 'dikembalikan untuk revisi' : p.status.toLowerCase()}`,
      detail: `${guru.find(g => g.id === p.guruId)?.nama || 'Guru'} · ${p.mapel} · ${p.periode}`,
      waktu: p.diajukan,
    })
  }

  for (const a of ttdAudit) {
    if (scopedToGuru && a.userId !== sessionUser?.id) continue
    activities.push({
      icon: 'signature',
      tone: 'violet',
      judul: a.aksi === 'Perbarui TTD' ? 'Tanda tangan diperbarui' : `${a.aksi} ${a.modul.toLowerCase()}`,
      detail: `${a.nama} · modul ${a.modul}`,
      waktu: a.waktu,
    })
  }

  for (const l of pdfLogs) {
    if (!inScope(l.guruId)) continue
    activities.push({
      icon: 'printer',
      tone: 'blue',
      judul: `Cetak PDF ${l.modul}`,
      detail: `${l.guru} · ${l.ukuran} · ${l.status}`,
      waktu: l.waktu,
    })
  }

  for (const a of agendaKelas) {
    if (!inScope(a.guruId)) continue
    activities.push({
      icon: 'calendar-check',
      tone: 'amber',
      judul: `Agenda kelas ${a.kelas} dicatat`,
      detail: `${a.kegiatan} · ${a.penanggungJawab}`,
      waktu: a.tanggal,
    })
  }

  const kegiatanTerbaru = activities
    .sort((a, b) => b.waktu.getTime() - a.waktu.getTime())
    .slice(0, 6)
    .map((a, index) => ({
      id: index + 1,
      icon: a.icon,
      tone: a.tone,
      judul: a.judul,
      detail: a.detail,
      waktu: a.waktu.toISOString(),
    }))

  return {
    user: sessionUser ? serializeUser(sessionUser) : null,
    impersonator: impersonator ? serializeUser(impersonator) : null,
    data: {
      version: 2,
      mapel: mapel.map(m => {
        const guruIds = Array.isArray((m as any).guruAjar) ? (m as any).guruAjar.map((x: any) => Number(x.guruId)).filter(Boolean) : []
        return { id: m.id, kode: m.kode, nama: m.nama, kelompok: m.kelompok, jam: m.jam, guruId: m.guruId, guruIds }
      }),
      kelas: kelas.map(k => ({ id: k.id, nama: k.nama, tingkat: k.tingkat, wali: k.wali || '', waliId: k.waliId, jumlah: k.jumlah, ruang: k.ruang || '' })),
      siswa: visSiswa.map(s => ({ id: s.id, nis: s.nis, nisn: s.nisn || '', nama: s.nama, kelasId: s.kelasId, gender: s.gender, status: s.status === 'AKTIF' ? 'Aktif' : 'Nonaktif', telepon: s.telepon || '' })),
      guru: guru.map(g => {
        const mapelIds = Array.isArray((g as any).mapelAjar) ? (g as any).mapelAjar.map((x: any) => Number(x.mapelId)).filter(Boolean) : (g.mapelId ? [Number(g.mapelId)] : [])
        const mapelNama = mapelIds.length
          ? mapel.filter((m) => mapelIds.includes(m.id)).map((m) => m.nama)
          : (g.mapel && g.mapel !== '-' ? [String(g.mapel)] : [])
        return {
          id: g.id,
          nama: g.nama,
          nip: g.nip || '',
          nuptk: g.nuptk || '',
          email: g.email || '',
          mapel: mapelNama.join(', ') || '-',
          mapelId: g.mapelId || 0,
          mapelIds,
          kelas: Array.isArray(g.kelasAjar) ? g.kelasAjar : [],
          status: g.status === 'AKTIF' ? 'Aktif' : 'Cuti',
          completeness: (g.completeness as any) || { bk1: 0, bk2: 0, bk3: 0, bk4: 0 },
        }
      }),
      users: visUsers.map(u => {
        const base = serializeUser(u)
        const waliKelas = kelas.find(k => k.waliId === u.guruId)?.nama
        return { ...base, kelasWali: waliKelas || (u.role === 'WALI_KELAS' ? '' : undefined) }
      }),
      jurnal: visJurnal.map(j => ({ id: j.id, guruId: j.guruId, tanggal: j.tanggal.toISOString().slice(0,10), kelas: j.kelas, mapel: j.mapel, materi: j.materi, metode: j.metode || '', hadir: j.hadir, total: j.total, catatan: j.catatan || '' })),
      jadwal: visJadwal.map(j => ({ id: j.id, guruId: j.guruId, hari: j.hari, jam: j.jam, kelas: j.kelas, mapel: j.mapel, ruang: j.ruang || '' })),
      cp: cp.map((c: any) => ({ id: c.id, elemen: c.elemen, kode: c.kode, deskripsi: c.deskripsi })),
      tp: tp.map((t: any) => ({ id: t.id, kodeCp: t.kodeCp, kodeTp: t.kodeTp, lingkupMateri: t.lingkupMateri, tujuan: t.tujuan })),
      atp: atp.map((a: any) => ({ id: a.id, kodeTp: a.kodeTp, alur: a.alur, jp: a.jp, semester: a.semester })),
      p5: p5.map((p: any) => ({ id: p.id, tema: p.tema, judulProyek: p.judulProyek, dimensiP5: p.dimensiP5, nilaiPPRA: p.nilaiPPRA, aktivitas: p.aktivitas })),
      rpp: visRpp.map(r => ({ id: r.id, guruId: r.guruId, kelas: r.kelas, mapel: r.mapel, pertemuan: r.pertemuan, materi: r.materi, file: r.file || '', tipe: r.tipe || '', ukuran: r.ukuran || '', tanggal: r.tanggal ? r.tanggal.toISOString().slice(0,10) : '', status: r.status })),
      kkm: visKkm.map(k => ({ ...k })),
      kaldik: {
        tahun: pengaturan?.tahunAjaran || '2026/2027',
        semester: pengaturan?.semester || 'Ganjil',
        awal: pengaturan?.kaldikAwal ? pengaturan.kaldikAwal.toISOString().slice(0,10) : '2026-07-14',
        akhir: pengaturan?.kaldikAkhir ? pengaturan.kaldikAkhir.toISOString().slice(0,10) : '2026-12-20',
        events: kaldikEvents.map(e => ({ id: e.id, tanggal: e.tanggal.toISOString().slice(0,10), judul: e.judul, jenis: e.jenis })),
      },
      alokasi: alokasi.map(a => ({ ...a, keterangan: a.keterangan || '' })),
      prota: visProta.map(p => ({ ...p })),
      promes: visPromes.map(p => ({ ...p })),
      kodeEtik: kodeEtik.map(k => ({ id: k.id, judul: k.judul, deskripsi: k.deskripsi, file: k.file || '', jenis: k.jenis || '', updatedAt: k.updatedAt ? k.updatedAt.toISOString().slice(0,10) : '', status: k.status })),
      bukuPegangan: bukuPegangan.map((b: any) => ({ id: b.id, judul: b.judul, pengarang: b.pengarang, penerbit: b.penerbit, tahun: b.tahun, jenis: b.jenis, fileName: b.fileName || '', fileUrl: b.fileUrl || '', fileType: b.fileType || '', fileSize: b.fileSize || '' })),
      kisiKisi: kisiKisi.map(k => ({ id: k.id, kodeTp: k.kodeTp, materi: k.materi, indikatorSoal: k.indikatorSoal, levelKognitif: k.levelKognitif, bentukSoal: k.bentukSoal, noSoal: k.noSoal })),
      nilai: visNilai.map(n => ({ id: n.id, siswaId: n.siswaId, kelasId: n.kelasId, mapelId: n.mapelId, tugas: n.tugas, uts: n.uts, uas: n.uas })),
      kehadiranSiswa: visKehadiran.map(k => ({ siswaId: k.siswaId, hadir: k.hadir, sakit: k.sakit, izin: k.izin, alpa: k.alpa })),
      butirSoal: visButirSoal.map(b => ({ ...b })),
      remedial: visRemedial.map(r => ({ id: r.id, siswaId: r.siswaId, mapel: r.mapel, kelas: r.kelas, jenis: r.jenis, nilaiAwal: r.nilaiAwal, nilaiAkhir: r.nilaiAkhir, status: r.status, tanggal: r.tanggal.toISOString().slice(0,10) })),
      dayaSerap: visDayaSerap.map(d => ({ ...d })),
      evaluasi: visEvaluasi ? { id: visEvaluasi.id, guruId: visEvaluasi.guruId, periode: visEvaluasi.periode, skor: visEvaluasi.skor, refleksi: visEvaluasi.refleksi, kekuatan: visEvaluasi.kekuatan, kelemahan: visEvaluasi.kelemahan, rencana: visEvaluasi.rencana, updatedAt: visEvaluasi.updatedAt.toISOString().slice(0,16).replace('T',' ') } : null,
      tindakLanjut: visTindakLanjut.map(t => ({ id: t.id, guruId: t.guruId, program: t.program, sasaran: t.sasaran, penanggungJawab: t.penanggungJawab, target: t.target.toISOString().slice(0,10), status: t.status, progres: t.progres })),
      agendaKelas: visAgendaKelas.map(a => ({ id: a.id, guruId: a.guruId, tanggal: a.tanggal.toISOString().slice(0,10), kelas: a.kelas, kegiatan: a.kegiatan, catatan: a.catatan || '', penanggungJawab: a.penanggungJawab })),
      persetujuan: visPersetujuan.map(p => ({ id: p.id, guruId: p.guruId, guru: guru.find(g=>g.id===p.guruId)?.nama || '', mapel: p.mapel, modul: p.modul, periode: p.periode, diajukan: p.diajukan.toISOString().slice(0,16).replace('T',' '), status: p.status, catatan: p.catatan || '' })),
      konfigurasiCetak: konfigurasiCetak.map(k => ({ modul: k.modul, label: k.label, pihak: k.pihak, orientasi: k.orientasi, kertas: k.kertas, aktif: k.aktif })),
      pengaturan: pengaturan ? { namaMadrasah: pengaturan.namaMadrasah, namaSingkat: pengaturan.namaSingkat, alamat: pengaturan.alamat, kontak: pengaturan.kontak, website: pengaturan.website, npsn: pengaturan.npsn, logo: pengaturan.logo, kopSurat: pengaturan.kopSurat, kepala: kepala.nama ?? pengaturan.kepala, nipKepala: kepala.nip ?? pengaturan.nipKepala, semester: pengaturan.semester, tahunAjaran: pengaturan.tahunAjaran, tempatCetak: pengaturan.tempatCetak } : { namaMadrasah: 'Madrasah Aliyah Al-Ikhlas', namaSingkat: 'MA Al-Ikhlas', alamat: '', kontak: '', website: '', npsn: '', logo: '/logo.svg', kopSurat: null, kepala: '', nipKepala: '', semester: 'Ganjil', tahunAjaran: '2026/2027', tempatCetak: '' },
      kegiatanTerbaru,
      ttdAudit: visTtdAudit.map(a => ({ id: a.id, userId: a.userId, nama: a.nama, waktu: a.waktu.toISOString().slice(0,16).replace('T',' '), modul: a.modul, aksi: a.aksi })),
      pdfLogs: visPdfLogs.map(l => ({ id: l.id, guruId: l.guruId, modul: l.modul, guru: l.guru, waktu: l.waktu.toISOString().slice(0,16).replace('T',' '), ukuran: l.ukuran, status: l.status })),
    },
  }
})
