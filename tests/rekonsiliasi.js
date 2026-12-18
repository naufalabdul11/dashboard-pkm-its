// LOKAL: bandingkan pipeline dashboard dengan local/acuan.json (dibuat tools/turunkan_aturan.py).
import { XLSX } from '../js/lib.js';
import { deteksiWorkbook } from '../js/core/deteksi.js';
import { parseDataTim } from '../js/core/dataTim.js';
import { bersihkan } from '../js/core/bersih.js';
import { parseReview, progresDosen, selisihNilai, belumDinilai } from '../js/core/review.js';
import { rankingPerBidang } from '../js/core/ranking.js';
import { parseCalonAkun, cocokkanCalon, cocokkanKeTim } from '../js/core/calonAkun.js';
import { bacaPdf } from '../js/io/bacaPdf.js';
import { deteksiPdf, parsePengumuman } from '../js/core/pengumuman.js';
import { peringkatPT } from '../js/core/peringkat.js';
import { cariDepartemen } from '../js/core/rujukan.js';
import { normJudul } from '../js/core/teks.js';
import { bacaTempelan } from '../js/core/tempelan.js';
import { kenaliTempelan, normalkanBaris, gabungTempelan, ringkasUsulan, ringkasPelaporan } from '../js/core/simbelmawa.js';
import { hitungFunnel, gabungTim, rincian, rincianHasil, TIDAK_DIKENAL } from '../js/core/agregasi.js';
import { kodeHmd } from '../js/core/hmd.js';
import { parsePerangkingan } from '../js/core/perangkingan.js';
import { parseDataTimRingkas } from '../js/core/dataTimRingkas.js';
import { parseRiwayatKsn, parsePrestasiPimnas } from '../js/core/riwayat.js';
import { dariTemplateExcel, skorAwarding } from '../js/core/awarding.js';
import { bangunArsip, keSheet, dariSheet } from '../js/core/arsip.js';
import { rekapTahunan } from '../js/core/basisData.js';
import { bangunStatistik, periksaStatistik } from '../js/core/statistik.js';
import { prosesWorkbook, prosesPdf } from '../js/ui/unggah.js';
import { kosongkan, ambil, setelTahun } from '../js/state.js';
import { bahanPenghargaan, juaraUmum, terbanyakPerSkema, mahasiswaTerbanyak, terkontributif, terprogresif, medali } from '../js/core/penghargaan.js';

const el = document.getElementById('hasil');
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

async function bukuKerja(path) {
  const r = await fetch(`/_asli/${path}`);
  if (!r.ok) throw new Error(`Tidak bisa membaca /_asli/${path} (${r.status})`);
  const wb = XLSX.read(await r.arrayBuffer(), { cellDates: true });
  return Object.fromEntries(wb.SheetNames.map((n) => [n, XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null, raw: true, blankrows: true })]));
}

async function main() {
  const rAcuan = await fetch('/local/acuan.json');
  if (!rAcuan.ok) {
    el.innerHTML = '<p class="gagal">local/acuan.json tidak ada. Jalankan <code>python -I tools/turunkan_aturan.py</code> dulu.</p><pre id="hasil-akhir" data-lulus="0" data-gagal="1">LULUS: 0\nGAGAL: 1</pre>';
    return;
  }
  const acuan = await rAcuan.json();
  const wbDaftar = await bukuKerja(`1. Fase 1 (Liga PKM ITS)/${acuan.sumber.daftar}`);
  const wbReview = await bukuKerja(`1. Fase 1 (Liga PKM ITS)/${acuan.sumber.review}`);
  const dD = deteksiWorkbook(wbDaftar);
  const dR = deteksiWorkbook(wbReview);
  const p = parseDataTim(wbDaftar[dD.sheet]);
  const rv = parseReview(wbReview[dR.sheet]);
  // sama seperti aplikasi: dari duplikat, simpan yang sudah dinilai
  const b = bersihkan(p.tim, { dinilai: new Set(rv.tim.filter((t) => typeof t.nilaiRata === 'number' && t.nilaiRata > 0).map((t) => t.id)) });
  const f = Object.fromEntries(hitungFunnel({ mentah: p.tim, bersih: b.bersih, review: rv.tim }).map((x) => [x.kunci, x.nilai]));

  const baris = [];
  const info = [];
  // perbandingan tidak peka urutan kunci objek
  const kanonJson = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((y) => [y, x[y]])) : x));
  const cek = (kunci, dash, manual) => baris.push({ kunci, dash, manual, ok: kanonJson(dash) === kanonJson(manual) });
  cek('sheet Data Tim terdeteksi', dD.sheet, 'Data Tim');
  cek('sheet Review terdeteksi', dR.sheet, 'Data Review PKM');
  cek('pendaftar', f.pendaftar, acuan.pendaftar);
  cek('setelahUjiCoba', p.tim.length - b.dibuang.filter((d) => d.alasan === 'uji-coba').length, acuan.setelahUjiCoba);
  cek('setelahDuplikat', f.bersih, acuan.setelahDuplikat);
  cek('bernilai', f.bernilai, acuan.bernilai);
  cek('minimal300', f.minimal300, acuan.minimal300);
  cek('idUjiCoba (himpunan)', b.dibuang.filter((d) => d.alasan === 'uji-coba').map((d) => d.tim.id).sort(), acuan.idUjiCoba);
  cek('idDuplikat (himpunan)', b.dibuang.filter((d) => d.alasan === 'duplikat').map((d) => d.tim.id).sort(), acuan.idDuplikat);

  const perBidang = {};
  for (const t of b.bersih) perBidang[t.bidang ?? '?'] = (perBidang[t.bidang ?? '?'] || 0) + 1;
  cek('kode bidang (himpunan)', Object.keys(perBidang).sort(), Object.keys(acuan.perKodeBidangBersih ?? {}).sort());
  for (const k of Object.keys(acuan.perKodeBidangBersih ?? {})) cek(`bidang: ${k}`, perBidang[k] ?? 0, acuan.perKodeBidangBersih[k]);

  const perId = new Map(rv.tim.map((t) => [t.id, t]));
  const perDept = {};
  for (const t of b.bersih) {
    const d = perId.get(t.id)?.ketua?.departemen ?? '';
    perDept[d] = (perDept[d] || 0) + 1;
  }
  for (const k of Object.keys(acuan.perDepartemenKetuaBersih)) cek(`departemen ketua: ${k || '(kosong)'}`, perDept[k] ?? 0, acuan.perDepartemenKetuaBersih[k]);

  // departemen ketua kanonik (aturan (c2): NRP dulu, teks SIM cadangan) vs skrip Python independen
  const perDeptKanon = Object.fromEntries(rincian(gabungTim(b.bersih, rv.tim), 'departemen').map((r) => [r.nama, r.pendaftar]));
  cek('departemen ketua (NRP, teks SIM cadangan): per departemen', perDeptKanon, acuan.perDepartemenKanonBersih);

  // --- tahap 2: review, selisih, ranking, calon akun
  const g = gabungTim(b.bersih, rv.tim);
  const pd = progresDosen(g);
  cek('tugasReview', pd.dosen.reduce((n, d) => n + d.tugas, 0), acuan.tugasReview);
  cek('sudahReview', pd.dosen.reduce((n, d) => n + d.sudah, 0), acuan.sudahReview);
  cek('timTanpaReviewer', pd.tanpaReviewer, acuan.timTanpaReviewer);
  cek('belumUnggah', pd.dosen.reduce((n, d) => n + d.belumUnggah, 0), acuan.belumUnggah);
  cek('belumDinilai', belumDinilai(g).length, acuan.belumDinilai);
  cek('jumlahDosen', pd.dosen.length, acuan.jumlahDosen);
  cek('selisihLebih100', selisihNilai(g, 100).length, acuan.selisihLebih100);
  const rk = rankingPerBidang(g);
  cek('kode bidang ranking', Object.keys(rk).sort(), Object.keys(acuan.peringkat1PerBidang).sort());
  for (const [k, ids] of Object.entries(acuan.peringkat1PerBidang)) {
    cek(`peringkat 1: ${k}`, (rk[k] || []).filter((t) => t.peringkat === 1).map((t) => t.id).sort(), ids);
    cek(`bernilai per bidang: ${k}`, (rk[k] || []).length, acuan.bernilaiPerBidang[k]);
  }
  const wbCalon = await bukuKerja(`1. Fase 1 (Liga PKM ITS)/${acuan.sumber.calon}`);
  const dC = deteksiWorkbook(wbCalon);
  cek('sheet calon terdeteksi', [dC.jenis, dC.sheet], ['calonAkun', 'Lampiran 1']);
  const calon = parseCalonAkun(wbCalon[dC.sheet]).calon;
  cek('calonAkun', calon.length, acuan.calonAkun);
  const m = cocokkanCalon(calon, b.bersih);
  const per = { judulBidang: 0, judul: 0, ketuaBidang: 0 };
  const NAMA = { 'judul+bidang': 'judulBidang', judul: 'judul', 'ketua+bidang': 'ketuaBidang' };
  for (const x of m.cocok) per[NAMA[x.cara]]++;
  cek('calonCocok per cara', per, acuan.calonCocok);
  cek('calonTakCocok', m.takCocok.length, acuan.calonTakCocok);

  // --- tahap 3: PDF pengumuman (acuan dari olahan manual, sumber independen dari parser PDF)
  const KODE = '002002';
  const perIdBersih = new Map(b.bersih.map((t) => [t.id, t]));
  const rvBersih = rv.tim.filter((r) => perIdBersih.has(r.id));
  const nrpKetua = new Map(rvBersih.filter((r) => r.ketua?.nrp).map((r) => [r.ketua.nrp, perIdBersih.get(r.id)]));
  const nrpAnggota = new Map(rvBersih.flatMap((r) => r.anggota.slice(1).filter((x) => x.nrp).map((x) => [x.nrp, perIdBersih.get(r.id)])));
  const timGabung = new Map(gabungTim(b.bersih, rv.tim).map((t) => [t.id, t]));
  const hitungBidang = (daftar) => daftar.reduce((m, j) => ((m[j.bidang] = (m[j.bidang] || 0) + 1), m), {});
  const kanon = (d) => cariDepartemen(d)?.departemen ?? `?${d}`;
  const cocokPdf = {};
  const halPdf = {};
  for (const k of ['pendanaan', 'insentif', 'pimnas']) {
    const a = acuan.pdf[k];
    const h = await bacaPdf(await (await fetch(`/_asli_pdf/${k}`)).arrayBuffer());
    halPdf[k] = h.halaman;
    cek(`${k}: jenis PDF terdeteksi`, deteksiPdf(h.halaman), k);
    const p = parsePengumuman(k, h.halaman, KODE);
    const its = p.rekap.find((r) => r.kodePT === KODE);
    if (k !== 'pimnas') {
      cek(`${k}: jumlah PT di rekap`, p.rekap.length, a.jumlahPT);
      cek(`${k}: kode PT unik`, new Set(p.rekap.map((r) => r.kodePT)).size, p.rekap.length);
      cek(`${k}: ITS total`, its?.total, a.its.total);
      cek(`${k}: ITS dana`, its?.dana, a.its.dana);
      for (const [bd, n] of Object.entries(k === 'pendanaan' ? a.its.perBidang : { AI: a.its.AI, GFT: a.its.GFT })) cek(`${k}: ITS ${bd}`, its?.perBidang[bd], n);
      const pr = peringkatPT(p.rekap, KODE);
      cek(`${k}: peringkat total ITS`, pr.total, a.peringkatTotal);
      for (const [bd, v] of Object.entries(a.peringkatPerBidang)) cek(`${k}: peringkat ${bd}`, pr.perBidang[bd], v);
      const nimPdf = p.judulKita.map((j) => j.nim).filter(Boolean);
      cek(`${k}: NIM ketua ITS di PDF semuanya ada di olahan manual`, nimPdf.filter((n) => !a.nimIts.includes(n)), []);
      cek(`${k}: NIM olahan manual yang tidak tercantum di PDF = baris PDF tanpa NIM`, a.nimIts.filter((n) => !nimPdf.includes(n)).length, p.judulKita.filter((j) => !j.nim).length);
    }
    cek(`${k}: jumlah judul ITS`, p.judulKita.length, k === 'pimnas' ? a.jumlahJudulIts : a.its.total);
    cek(`${k}: judul ITS per bidang`, hitungBidang(p.judulKita), k === 'pimnas' ? a.perBidangIts
      : k === 'pendanaan' ? Object.fromEntries(Object.entries(a.its.perBidang).filter(([, n]) => n)) : { AI: a.its.AI, GFT: a.its.GFT });
    if (p.grandTotal.judul !== null) cek(`${k}: grand total judul = jumlah rekap`, p.grandTotal.judul, p.rekap.reduce((n, r) => n + r.total, 0));
    cek(`${k}: daftar judul semua PT = jumlah rekap`, p.judulSemua.length, p.rekap.reduce((n, r) => n + r.total, 0));
    cek(`${k}: semua kode PT di daftar judul ada di rekap`, [...new Set(p.judulSemua.map((j) => j.kodePT))].filter((kd) => !p.rekap.some((r) => r.kodePT === kd)), []);
    const m = cocokkanKeTim(p.judulKita, b.bersih, { nrpKetua, nrpAnggota });
    cocokPdf[k] = m;
    info.push(`${k}: ${m.cocok.length}/${p.judulKita.length} judul ITS cocok dengan tim Liga (` +
      Object.entries(m.cocok.reduce((c, x) => ((c[x.cara] = (c[x.cara] || 0) + 1), c), {})).map(([c, n]) => `${c} ${n}`).join(', ') + `); tidak cocok ${m.takCocok.length}`);
    if (k === 'pendanaan') {
      // departemen ketua tim didanai (aturan (g): dari NIM ketua di PDF) vs kolom Departemen olahan manual
      const deptDash = Object.fromEntries(rincianHasil({ didanai: m, insentif: null, pimnas: null }, timGabung, 'departemen').map((r) => [r.nama, r.didanai]));
      const deptManual = {};
      for (const [d, n] of Object.entries(a.deptIts)) deptManual[kanon(d)] = (deptManual[kanon(d)] || 0) + n;
      const semua = [...new Set([...Object.keys(deptDash), ...Object.keys(deptManual)])].sort();
      const beda = semua.filter((d) => (deptDash[d] || 0) !== (deptManual[d] || 0)).map((d) => `${d}: ${deptDash[d] || 0} vs ${deptManual[d] || 0}`);
      cek('pendanaan: departemen tim didanai (selisih)', beda, []);
    }
  }

  // --- tahap 4: tempelan Simbelmawa, disimulasikan dari sel sheet manual (HTML dan teks biasa)
  const sb = acuan.simbel;
  const HEADER_USULAN = ['No.', 'Pengusul', 'Judul', 'Isian identitas', '', 'Bidang', 'Status Submit', 'Validasi dosen', 'Validasi pimpinan', 'Aksi'];
  const HEADER_LAPOR = ['No.', 'Pengusul', 'Judul', 'Skema', 'Laporan Akhir', 'Validasi Dosen Pendamping'];
  const teksSel = (v) => (v === null || v === undefined ? '' : typeof v === 'number' && Number.isInteger(v) ? `${v}.` : String(v));
  const keHtml = (header, rows) => {
    const t = document.createElement('table');
    const tr0 = t.insertRow();
    header.forEach((h) => { const th = document.createElement('th'); th.textContent = h; tr0.append(th); });
    for (const r of rows) {
      const tr = t.insertRow();
      for (const v of r) {
        const td = tr.insertCell();
        teksSel(v).split('\n').forEach((g, i) => { if (i) td.append(document.createElement('br')); td.append(g); });
      }
    }
    return t.outerHTML;
  };
  const keTeks = (header, rows) => [header.join('\t'), ...rows.map((r) => r.map(teksSel).join('\t'))].join('\n');
  const proses = (lama, tempel) => {
    const tb = bacaTempelan(tempel);
    const j = kenaliTempelan(tb);
    return j ? { jenis: j, baris: gabungTempelan(lama, normalkanBaris(j, tb).baris) } : { jenis: null, baris: lama };
  };
  const wbTrack = await bukuKerja(sb.sumber.tracking);
  const [k0, k1] = sb.sumber.trackingKolom;
  let usulanFinal = [];
  for (const cara of ['html', 'teks']) {
    let usulan = [];
    for (const [nama, rows] of Object.entries(wbTrack)) {
      if (!nama.startsWith('PKM-')) continue;
      const data = rows.slice(1).filter((r) => r && r[1] && String(r[1]).trim() !== 'Pengusul').map((r) => r.slice(k0, k1));
      const h = proses(usulan, cara === 'html' ? { html: keHtml(HEADER_USULAN, data) } : { teks: keTeks(HEADER_USULAN, data) });
      cek(`simbel (${cara}): ${nama} dikenali sebagai usulan`, h.jenis, 'usulan');
      usulan = h.baris;
    }
    const r = ringkasUsulan(usulan);
    cek(`simbel (${cara}): total tim terdaftar`, r.total, sb.totalFinal);
    for (const [kode, v] of Object.entries(sb.rekapFinal)) {
      const d = r.perBidang[kode] || {};
      cek(`simbel (${cara}): ${kode} tahap`, [d.total, d.isian, d.submit, d.validasiDosen, d.validasiPimpinan],
        [v.usulan, v.isian, v.unggah, v.validasiDosen, v.validasiPimpinan]);
    }
    cek(`simbel (${cara}): NIM ketua terbaca untuk semua tim`, usulan.filter((u) => !u.nim).length, 0);
    usulanFinal = usulan;
  }
  // snapshot tengah proses
  const wbLamp = await (async () => { const r = await fetch(`/_asli/${sb.sumber.sheet21}`); const w = XLSX.read(await r.arrayBuffer()); return XLSX.utils.sheet_to_json(w.Sheets.Sheet21, { header: 1, defval: null, raw: true }); })();
  const [s0, s1] = sb.sumber.sheet21Kolom;
  const data21 = wbLamp.filter((r) => r && r[5] && String(r[10] ?? '').trim() && String(r[10]).trim() !== 'Status Submit').map((r) => r.slice(s0, s1));
  const r21 = ringkasUsulan(proses([], { html: keHtml(HEADER_USULAN, data21) }).baris);
  const jml = (k) => Object.values(r21.perBidang).reduce((n, b) => n + b[k], 0);
  cek('simbel snapshot: tim', r21.total, sb.snapshot21.tim);
  cek('simbel snapshot: sudah submit', jml('submit'), sb.snapshot21.submit['Sudah Submit'] || 0);
  cek('simbel snapshot: isian lengkap', jml('isian'), sb.snapshot21.isianLengkap);
  cek('simbel snapshot: disetujui dosen', jml('validasiDosen'), sb.snapshot21.dosen.Disetujui || 0);
  // laporan akhir
  const wbMon = await bukuKerja(sb.sumber.laporan);
  const [l0, l1] = sb.sumber.laporanKolom;
  const dataLap = wbMon.Validasi.slice(1).filter((r) => r && r[1]).map((r) => r.slice(l0, l1));
  const hl = proses([], { html: keHtml(HEADER_LAPOR, dataLap) });
  cek('simbel laporan: dikenali sebagai pelaporan', hl.jenis, 'pelaporan');
  const rl = ringkasPelaporan(hl.baris);
  cek('simbel laporan akhir: total/disetujui/belum', [rl.total, rl.disetujui, rl.belum], [sb.laporanAkhir.tim, sb.laporanAkhir.Disetujui, sb.laporanAkhir['Belum Diproses']]);

  // --- tahap 5: penghargaan Liga (rumus panduan) dengan bahan 2025
  const pg = acuan.penghargaan;
  const h25 = pg.hasil2025;
  const kodeDari = (nama) => kodeHmd(String(nama).split('/').pop()) ?? cariDepartemen(String(nama).split('/')[0])?.hmd ?? `?${nama}`;
  const dataHmd = {};
  for (const [nama, v] of Object.entries(pg.bahan.terprogresif)) {
    const kode = kodeHmd(nama);
    cek(`penghargaan: nama HMD form "${nama}" dikenali`, kode !== null, true);
    if (kode) dataHmd[kode] = { mahasiswa: v.mahasiswa, pengurus: v.pengurus, pengurusIkut: v.pengurusIkut, database: v.database, poin1: v.poin1, poin2: v.poin2 };
  }
  const nilaiNasional = new Map(Object.entries(pg.nilaiNasional2025));
  const dTim = gabungTim(b.bersih, rv.tim);
  const dSimbel = cocokkanKeTim(usulanFinal, b.bersih, { nrpKetua, nrpAnggota });
  const turunanRek = { tim: dTim, cocok: null, hasil: { didanai: cocokPdf.pendanaan, insentif: cocokPdf.insentif, simbelmawa: dSimbel } };
  const B = bahanPenghargaan({ dataHmd: { hmd: dataHmd }, penilaian: null }, turunanRek, { nilaiNasional });
  const top = (r, n = 3) => r.peringkat.filter((x) => x.peringkat <= n).map((x) => x.hmd);
  cek('penghargaan: Juara Umum', top(juaraUmum(B), 1), [kodeDari(h25.juaraUmum)]);
  // 3 besar dibandingkan sebagai himpunan: 2025 memecah seri/urutan dengan cara yang tidak tercatat
  const himpunan = (xs) => [...xs].sort();
  const mt = mahasiswaTerbanyak(B);
  cek('penghargaan: mahasiswa terbanyak (3 besar, himpunan)', himpunan(top(mt)), himpunan(h25.mahasiswaTerbanyak.map(kodeDari)));
  info.push(`penghargaan: urutan mahasiswa terbanyak dashboard ${mt.peringkat.slice(0, 3).map((x) => `${x.hmd} ${x.nilai}`).join(', ')}; 2025 ${h25.mahasiswaTerbanyak.join(', ')} (anggota dashboard = susunan tim saat Liga)`);
  cek('penghargaan: tim terbanyak didanai PKM-K (3 besar, himpunan)', himpunan(top(terbanyakPerSkema(B).K)), himpunan(h25.terbanyakSkemaK.map(kodeDari)));
  // Terkontributif: rumus pada bahan manual = hasil rumus panduan Python
  const Bk = { ...B, akun: Object.entries(pg.bahan.terkontributif).flatMap(([nama, v]) => Array.from({ length: v.proposal }, (_, i) => ({ hmd: kodeDari(nama), nilai: i === 0 ? v.totalNilai : 0 }))),
    dataHmd: Object.fromEntries(Object.entries(pg.bahan.terkontributif).map(([nama, v]) => [kodeDari(nama), { mahasiswa: v.mahasiswa }])) };
  cek('penghargaan: Terkontributif (rumus panduan, bahan manual)', top(terkontributif(Bk)), pg.rumusPanduan.terkontributif.map(kodeDari));
  // proposal ber-akun per HMD: dashboard (tempelan Simbelmawa 2025) vs sheet "Rank HMD Terkontributif" (sheet "Juara Umum" tidak lengkap: 240 proposal)
  const akunDash = B.akun.reduce((m, x) => ((m[x.hmd] = (m[x.hmd] || 0) + 1), m), {});
  const akunManual = Object.fromEntries(Object.entries(pg.bahan.terkontributif).map(([nama, v]) => [kodeDari(nama), v.proposal]));
  const bedaAkun = Object.keys(akunManual).sort().filter((k) => (akunDash[k] || 0) !== akunManual[k]);
  info.push(`penghargaan: proposal ber-akun sama dengan sheet Rank HMD Terkontributif untuk ${Object.keys(akunManual).length - bedaAkun.length}/${Object.keys(akunManual).length} HMD; beda: ${bedaAkun.map((k) => `${k} ${akunDash[k] || 0}/${akunManual[k]}`).join(', ') || '-'}`);
  const tk = terkontributif({ ...B, dataHmd: Bk.dataHmd });
  info.push(`penghargaan: Terkontributif dari data dashboard: ${top(tk).join(', ')} (bahan manual: ${pg.rumusPanduan.terkontributif.map(kodeDari).join(', ')})`);
  const tp = terprogresif(B);
  info.push(`penghargaan: Terprogresif dari data dashboard: ${top(tp).join(', ')} (bahan manual, poin 3 per mahasiswa: ${pg.rumusPanduan.terprogresif.map(kodeDari).join(', ')}); ${tp.pengecualian.length} catatan`);
  // medali: logika peringkat pada bahan manual (sheet Tim: Nilai Dosen ITS + Nilai Jurnas) = hasil 2025
  const Bm = { ...B, didanai: pg.bahan.tim.map((t) => ({ judul: t.judul, bidang: t.bidang, hmd: '-', nilaiLiga: t.nilaiLiga, nilaiNasional: t.nilaiJurnas })), insentif: [] };
  const mdM = medali(Bm);
  for (const [sk, juara] of Object.entries(h25.medali)) {
    const n = Math.min(3, mdM[sk].peringkat.length); // PI 2025: perunggu tidak ada di sheet Tim (bukan tim didanai/insentif)
    cek(`penghargaan: medali ${sk} pada bahan manual (judul 1-${n})`, mdM[sk].peringkat.filter((x) => x.peringkat <= n).map((x) => normJudul(x.tim.judul)), [1, 2, 3].slice(0, n).map((i) => normJudul(juara[i] ?? '')));
    if (n < 3) info.push(`penghargaan: medali ${sk} 2025 peringkat ${n + 1}–3 tidak berasal dari tim didanai/insentif di sheet Tim: ${[1, 2, 3].slice(n).map((i) => juara[i]).join('; ')}`);
  }
  const md = medali(B);
  const samaMedali = Object.entries(h25.medali).filter(([sk, juara]) => kanonJson(md[sk].peringkat.filter((x) => x.peringkat <= 3).map((x) => normJudul(x.tim.judul))) === kanonJson([1, 2, 3].map((i) => normJudul(juara[i] ?? '')))).map(([sk]) => sk);
  info.push(`penghargaan: medali dari data dashboard sama dengan 2025 di ${samaMedali.length}/10 skema (${samaMedali.join(', ') || '-'}); sisanya karena "Nilai Dosen ITS" 2025 tidak sama dengan rata-rata nilai Liga di file review final untuk sebagian tim`);

  // --- tahap 7: ekspor SIM format baru (Perangkingan, Data Tim ringkas)
  const fb = acuan.formatBaru || {};
  const bukuBerkas = async (k) => { const r = await fetch(`/_asli_berkas/${k}`); if (!r.ok) return null; const w = XLSX.read(await r.arrayBuffer());
    return Object.fromEntries(w.SheetNames.map((n) => [n, XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, defval: null, raw: true, blankrows: true })])); };
  const wbP = fb.perangkingan ? await bukuBerkas('perangkingan2025') : null;
  if (wbP) {
    const d = deteksiWorkbook(wbP);
    cek('perangkingan: jenis terdeteksi', d.jenis, 'perangkingan');
    const pr = parsePerangkingan(wbP[d.sheet]);
    const bern = pr.tim.filter((t) => t.nilaiRata > 0);
    cek('perangkingan: tim / bernilai / >=300', [pr.tim.length, bern.length, bern.filter((t) => t.nilaiRata >= 300).length], [fb.perangkingan.tim, fb.perangkingan.bernilai, fb.perangkingan.minimal300]);
    const perB = pr.tim.reduce((m, t) => ((m[t.bidang ?? '?'] = (m[t.bidang ?? '?'] || 0) + 1), m), {});
    cek('perangkingan: per bidang', perB, fb.perangkingan.perBidang);
    const rvId = new Map(rv.tim.map((t) => [t.id, t.nilaiRata ?? 0]));
    cek('perangkingan: nilai sama dengan BISMILLAH INI BENAR', pr.tim.filter((t) => rvId.has(t.id) && Math.abs((t.nilaiRata ?? 0) - rvId.get(t.id)) < 1e-9).length, fb.perangkingan.nilaiSamaDenganBenar);
  } else info.push('Perangkingan asli tidak tersedia (local/config.json berkas_asli) — dilewati.');
  const wbR = fb.dataTimRingkas ? await bukuBerkas('dataTimRingkas2025') : null;
  if (wbR) {
    const d = deteksiWorkbook(wbR);
    cek('data tim ringkas: jenis terdeteksi', d.jenis, 'dataTimRingkas');
    const rk = parseDataTimRingkas(wbR[d.sheet]);
    const status = rk.tim.reduce((m, t) => ((m[t.statusUpload] = (m[t.statusUpload] || 0) + 1), m), {});
    cek('data tim ringkas: tim / status', [rk.tim.length, status], [fb.dataTimRingkas.tim, fb.dataTimRingkas.status]);
    const lama = new Set(p.tim.map((t) => t.id));
    cek('data tim ringkas: irisan dengan Data Tim lama', rk.tim.filter((t) => lama.has(t.id)).length, fb.dataTimRingkas.irisanDataTimLama);
    cek('data tim ringkas: ketua per tim', [...rk.anggota.values()].filter((a) => a.length === 1).length, rk.tim.length - [...rk.anggota.values()].filter((a) => a.length === 0).length);
  } else info.push('Data Tim ringkas asli tidak tersedia — dilewati.');

  // --- tahap 8: riwayat database manual KSN, arsip tahunan
  const wbRiw = acuan.riwayat ? await bukuBerkas('riwayatKsn') : null;
  if (wbRiw) {
    cek('riwayat: jenis terdeteksi', deteksiWorkbook(wbRiw).jenis, 'riwayatKsn');
    const { db, peringatan } = parseRiwayatKsn(wbRiw);
    cek('riwayat: tahun', [...db.keys()].map(String), Object.keys(acuan.riwayat).sort());
    for (const [th, a] of Object.entries(acuan.riwayat)) {
      const tim = db.get(Number(th))?.tim || [];
      const n = (k) => tim.filter((t) => t[k] === true).length;
      cek(`riwayat ${th}: didanai / insentif / PIMNAS`, [n('didanai'), n('insentif'), n('pimnas')], [a.didanai, a.insentif, a.pimnas]);
      for (const k of ['didanai', 'insentif']) {
        cek(`riwayat ${th}: ${k} per bidang`, tim.filter((t) => t[k] === true).reduce((m, t) => ((m[t.bidang || '?'] = (m[t.bidang || '?'] || 0) + 1), m), {}), a.perBidang[k]);
      }
      cek(`riwayat ${th}: didanai per departemen ketua`, tim.filter((t) => t.didanai === true).reduce((m, t) => ((m[t.departemen] = (m[t.departemen] || 0) + 1), m), {}), a.perDepartemen.didanai);
    }
    const st = bangunStatistik(db, { ptKita: 'Institut Teknologi Sepuluh Nopember', kodePT: '002002', dibuat: '2026-12-18' });
    cek('statistik publik dari riwayat: lolos pemeriksaan privasi', periksaStatistik(st).ok, true);
    cek('statistik publik dari riwayat: didanai / insentif / PIMNAS per tahun', st.tahun.map((t) => [String(t.tahun), t.tahap.didanai, t.tahap.insentif, t.tahap.pimnas]),
      Object.entries(acuan.riwayat).sort().map(([th, a]) => [th, a.didanai, a.insentif, a.pimnas]));
    info.push(`riwayat: ${peringatan.length} peringatan impor (${peringatan.slice(0, 3).join(' | ')}${peringatan.length > 3 ? ' …' : ''})`);
  } else info.push('Database manual KSN asli tidak tersedia — dilewati.');
  // arsip 2025 lewat jalur unggah dashboard, bolak-balik Excel, lalu rekap tahunan
  kosongkan();
  prosesWorkbook(acuan.sumber.daftar, wbDaftar);
  prosesWorkbook(acuan.sumber.review, wbReview);
  for (const k of ['pendanaan', 'insentif', 'pimnas']) if (halPdf[k]) prosesPdf(`${k}.pdf`, halPdf[k]);
  setelTahun(2025);
  const ars = dariSheet(keSheet(bangunArsip(ambil())));
  cek('arsip 2025: terbaca kembali', ars.ok, true);
  const rk25 = rekapTahunan(ars.db)[0];
  cek('arsip 2025: pendaftar / ≥300 / didanai / insentif / PIMNAS', [rk25.pendaftar, rk25.minimal300, rk25.didanai, rk25.insentif, rk25.pimnas],
    [acuan.setelahDuplikat, acuan.minimal300, acuan.pdf.pendanaan.its.total, acuan.pdf.insentif.its.total, acuan.pdf.pimnas.jumlahJudulIts]);
  for (const th of ['2024', '2026']) {
    const a = fb[`dataTimRingkas${th}`];
    const wb = a ? await bukuBerkas(`dataTimRingkas${th}`) : null;
    if (!wb) { info.push(`Data Tim ${th} asli tidak tersedia — dilewati.`); continue; }
    kosongkan();
    const h = prosesWorkbook(`Data Tim ${th}.xlsx`, wb);
    setelTahun(Number(th));
    const s = ambil();
    const status = s.dataTim.mentah.reduce((m, t) => ((m[t.statusUpload] = (m[t.statusUpload] || 0) + 1), m), {});
    cek(`data tim ${th}: jenis / tim / status`, [h.jenis, s.dataTim.mentah.length, status], ['dataTimRingkas', a.tim, a.status]);
    const r = rekapTahunan(dariSheet(keSheet(bangunArsip(s))).db)[0];
    cek(`arsip ${th}: pendaftar = tim bersih; tahap lain tanpa data`, [r.tahun, r.pendaftar, r.minimal300, r.didanai], [Number(th), s.dataTim.bersih.length, null, null]);
    info.push(`Data Tim ${th}: ${s.dataTim.mentah.length} tim -> ${s.dataTim.bersih.length} bersih.`);
  }
  kosongkan();

  // --- tahap 9: awarding PIMNAS 38 dan rekap prestasi PIMNAS 37
  const aw = acuan.awarding || {};
  const wbAw = aw.pimnas38 ? await bukuBerkas('awarding38') : null;
  if (wbAw) {
    cek('awarding 38: jenis terdeteksi', deteksiWorkbook(wbAw).jenis, 'awarding');
    const isian = dariTemplateExcel(wbAw);
    const n = (pen) => Object.keys(isian.entri).filter((k) => k.startsWith(pen)).length;
    cek('awarding 38: kelas terisi presentasi / poster', [n('presentasi'), n('poster')], [aw.pimnas38.jumlahKelas.presentasi, aw.pimnas38.jumlahKelas.poster]);
    const r = skorAwarding(isian, []);
    cek('awarding 38: 10 besar (PT, skor)', r.slice(0, 10).map((x) => [x.pt, Math.round(x.skor * 1e6) / 1e6]), aw.pimnas38.peringkat10);
    const its = r.find((x) => x.pt === 'Institut Teknologi Sepuluh Nopember');
    cek('awarding 38: ITS skor / peringkat', [Math.round(its.skor * 1e6) / 1e6, its.peringkat], [aw.pimnas38.its.skor, aw.pimnas38.its.peringkat]);
    cek('awarding 38: PT bermedali', r.filter((x) => x.skor > 0).length, aw.pimnas38.ptBermedali);
  } else info.push('Awarding PIMNAS 38 asli tidak tersedia — dilewati.');
  const wbP37 = aw.pimnas37Its ? await bukuBerkas('prestasi37') : null;
  if (wbP37) {
    cek('prestasi 37: jenis terdeteksi', deteksiWorkbook(wbP37).jenis, 'prestasiPimnas');
    const m = parsePrestasiPimnas(wbP37, { tahun: 2024, ptKita: 'Institut Teknologi Sepuluh Nopember' });
    const hit = (pen) => m.filter((x) => x.penilaian === pen).reduce((o, x) => ((o[x.peringkat[0].toUpperCase() + x.peringkat.slice(1)] = (o[x.peringkat[0].toUpperCase() + x.peringkat.slice(1)] || 0) + 1), o), {});
    cek('prestasi 37: medali ITS presentasi', hit('presentasi'), aw.pimnas37Its.presentasi);
    cek('prestasi 37: medali ITS poster', hit('poster'), aw.pimnas37Its.poster);
  } else info.push('Rekap prestasi PIMNAS 37 asli tidak tersedia — dilewati.');

  const tidakDikenal = rincian(gabungTim(b.bersih, rv.tim), 'fakultas').find((r) => r.nama === TIDAK_DIKENAL);
  cek('tim tanpa fakultas (Tidak dikenal)', tidakDikenal ? tidakDikenal.pendaftar : 0, 0);

  const gagal = baris.filter((x) => !x.ok).length;
  const fmt = (v) => esc(Array.isArray(v) ? `${v.length} ID` : v);
  el.innerHTML = `<table><tr><th>Kunci</th><th>Dashboard</th><th>Acuan</th><th>Status</th></tr>${baris.map((x) =>
    `<tr><td>${esc(x.kunci)}</td><td>${fmt(x.dash)}</td><td>${fmt(x.manual)}</td><td class="${x.ok ? 'ok' : 'gagal'}">${x.ok ? 'cocok' : '✘ TIDAK COCOK'}</td></tr>`).join('')}</table>
    <p class="info">${info.map(esc).join('<br>')}</p><p class="info">Olahan manual 2025: ${acuan.manual2025.setelahUjiCoba} setelah uji coba, ${acuan.manual2025.setelahDuplikat} setelah duplikat
    (selisih dijelaskan di docs/aturan-2025.md).</p>
    <pre id="hasil-akhir" data-lulus="${baris.length - gagal}" data-gagal="${gagal}">TIDAK COCOK: ${gagal}\nLULUS: ${baris.length - gagal}\nGAGAL: ${gagal}</pre>`;
  for (const x of baris.filter((y) => !y.ok)) {
    const div = document.createElement('div');
    div.textContent = `✘ ${x.kunci}: dashboard ${JSON.stringify(x.dash).slice(0, 200)} vs acuan ${JSON.stringify(x.manual).slice(0, 200)}`;
    el.prepend(div);
  }
}

main().catch((e) => { el.innerHTML = `<p class="gagal">${esc(e.message)}</p><pre id="hasil-akhir" data-lulus="0" data-gagal="1">LULUS: 0\nGAGAL: 1</pre>`; console.error(e); });
