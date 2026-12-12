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
import { hitungFunnel, gabungTim, rincian, rincianHasil, TIDAK_DIKENAL } from '../js/core/agregasi.js';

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
  const b = bersihkan(p.tim);
  const rv = parseReview(wbReview[dR.sheet]);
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
  for (const k of ['pendanaan', 'insentif', 'pimnas']) {
    const a = acuan.pdf[k];
    const h = await bacaPdf(await (await fetch(`/_asli_pdf/${k}`)).arrayBuffer());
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
    const m = cocokkanKeTim(p.judulKita, b.bersih, { nrpKetua, nrpAnggota });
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
