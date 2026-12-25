import { test, sama, benar } from './runner.js';
import { kosongkan, ambil } from '../js/state.js';
import { muatBerkas } from '../js/ui/contoh.js';
import { BERKAS, TAHUN } from '../demo/data-contoh.js';
import { hitungFunnel, hasilAkhir } from '../js/core/agregasi.js';
import { peringkatPT } from '../js/core/peringkat.js';
import { normJudul } from '../js/core/teks.js';
import { turunan } from '../js/ui/turunan.js';
import { bahanPenghargaan, juaraUmum, mahasiswaTerbanyak, terkontributif, terprogresif, medali } from '../js/core/penghargaan.js';

test('data contoh: semua berkas dikenali dan angka sama dengan demo/acuan-demo.json', async () => {
  const acuan = await (await fetch('../demo/acuan-demo.json')).json();
  kosongkan();
  const hasil = await muatBerkas(BERKAS, TAHUN);
  sama(hasil.filter((h) => !h.jenis).map((h) => h.nama), []);
  const s = ambil();
  const f = Object.fromEntries(hitungFunnel({ mentah: s.dataTim.mentah, bersih: s.dataTim.bersih, review: s.review.tim, calon: s.calonAkun.calon, akun: s.simbelmawa.usulan.length }).map((x) => [x.kunci, x.nilai]));
  sama([f.pendaftar, f.bersih, f.bernilai, f.minimal300, f.calonAkun, f.akun], [acuan.pendaftar, acuan.bersih, acuan.bernilai, acuan.minimal300, acuan.calonAkun, acuan.akun]);
  sama(hasilAkhir(s).map((h) => h.nilai), [acuan.didanai, acuan.insentif, acuan.pimnas]);
  sama([peringkatPT(s.pendanaan.rekap, s.kodePT).total.peringkat, peringkatPT(s.insentif.rekap, s.kodePT).total.peringkat], [acuan.peringkatPendanaan, acuan.peringkatInsentif]);
  const peringatanPdf = ['pendanaan', 'insentif', 'pimnas'].flatMap((k) => s[k].peringatan);
  sama(peringatanPdf, []);
  const B = bahanPenghargaan(s, turunan(s));
  const satu = (r) => r.peringkat.filter((x) => x.peringkat === 1).map((x) => x.hmd).sort();
  sama({ juaraUmum: satu(juaraUmum(B)), mahasiswaTerbanyak: satu(mahasiswaTerbanyak(B)), terkontributif: satu(terkontributif(B)), terprogresif: satu(terprogresif(B)) },
    { juaraUmum: acuan.juara.juaraUmum, mahasiswaTerbanyak: acuan.juara.mahasiswaTerbanyak, terkontributif: acuan.juara.terkontributif, terprogresif: acuan.juara.terprogresif });
  const md = medali(B);
  sama(Object.fromEntries(Object.keys(acuan.juara.medaliEmas).map((k) => [k, md[k].peringkat.filter((x) => x.peringkat === 1).map((x) => normJudul(x.tim.judul)).sort()])), acuan.juara.medaliEmas);
  benar(BERKAS.length === 13);
  const { skorAwarding, pesertaDariState } = await import('../js/core/awarding.js');
  const { daftar, kita } = pesertaDariState(s);
  const aw = skorAwarding(s.awarding, daftar);
  sama([aw[0].pt, aw[0].skor, aw.find((x) => x.pt === kita)?.skor, aw.find((x) => x.pt === kita)?.peringkat],
    [acuan.awarding.peringkat1, acuan.awarding.skor1, acuan.awarding.skorKita, acuan.awarding.peringkatKita]);
  const m24 = s.basisData.get(2024).medali;
  sama(['emas', 'perak', 'perunggu'].map((p) => m24.filter((x) => x.peringkat === p).length), [acuan.prestasi2024.emas, acuan.prestasi2024.perak, acuan.prestasi2024.perunggu]);
  const db = ambil().basisData;
  sama(Object.fromEntries(['2023', '2024'].map((t) => [t, ['didanai', 'insentif', 'pimnas'].map((k) => db.get(Number(t)).tim.filter((x) => x[k] === true).length)])),
    Object.fromEntries(Object.entries(acuan.riwayat).map(([t, a]) => [t, [a.didanai, a.insentif, a.pimnas]])));
  kosongkan();
});
import { muatContoh, perbaruiSpanduk } from '../js/ui/contoh.js';
import { prosesWorkbook, prosesTempelan } from '../js/ui/unggah.js';
import { htmlUsulan } from './fixtures/tempelan.js';
import { dataTim } from './fixtures/dataTim.js';

test('muatContoh: data contoh dimuat, ditandai, dan spanduk tampil; hilang setelah kosongkan', async () => {
  kosongkan();
  const sp = document.createElement('div');
  perbaruiSpanduk(sp, ambil());
  sama(sp.hidden, true);
  sama(await muatContoh(), true);
  sama([ambil().contoh, ambil().dataTim.mentah.length], [true, 618]);
  perbaruiSpanduk(sp, ambil());
  benar(!sp.hidden && sp.textContent.includes('DATA CONTOH'));
  kosongkan();
  perbaruiSpanduk(sp, ambil());
  sama([ambil().contoh, sp.hidden], [false, true]);
});
test('muatContoh: unggahan asli sesudahnya membuang SEMUA data contoh (tidak tercampur)', async () => {
  kosongkan();
  await muatContoh();
  prosesWorkbook('asli.xlsx', { 'Data Tim': dataTim });
  const s = ambil();
  sama([s.contoh, s.dataTim.mentah.length, s.review, s.pendanaan, s.simbelmawa, s.dataHmd, s.penilaian], [false, 11, null, null, null, null, null]);
  await muatContoh({ tanpaKonfirmasi: true });
  prosesTempelan({ html: htmlUsulan });
  sama([ambil().simbelmawa.usulan.length, ambil().dataTim], [3, null]);
  kosongkan();
});
test('muatContoh: spanduk tampil sejak awal pemuatan; klik ganda tidak memuat dua kali', async () => {
  kosongkan();
  const p1 = muatContoh();
  sama(ambil().contoh, true);
  const p2 = muatContoh();
  sama([await p1, await p2], [true, true]);
  sama(ambil().dataTim.mentah.length, 618);
  kosongkan();
});
test('data contoh: semua NRP 10 digit dengan nomor urut 9000–9999', async () => {
  kosongkan();
  await muatContoh();
  const nrp = ambil().review.tim.flatMap((t) => t.anggota.map((a) => String(a.nrp)));
  benar(nrp.length > 1000);
  sama(nrp.filter((n) => !/^\d{6}9\d{3}$/.test(n)).length, 0);
  kosongkan();
});
test('muatContoh: data asli yang sudah dimuat tidak diganti bila pengguna membatalkan', async () => {
  kosongkan();
  prosesWorkbook('asli.xlsx', { 'Data Tim': dataTim });
  const asli = window.confirm;
  let ditanya = '';
  window.confirm = (t) => { ditanya = t; return false; };
  try {
    sama(await muatContoh(), false);
  } finally { window.confirm = asli; }
  benar(ditanya.includes('diganti'));
  sama(ambil().dataTim.mentah.length, 11);
  kosongkan();
});
import { tahapPerjalanan } from '../js/ui/turunan.js';
import { prosesWorkbook as pw10 } from '../js/ui/unggah.js';
import { dataTim as dt10 } from './fixtures/dataTim.js';
test('perjalanan PKM: lima tahap dari data contoh; tahap tanpa data "belum diunggah"; puncak = PIMNAS', async () => {
  kosongkan();
  await muatContoh({ tanpaKonfirmasi: true });
  const t = tahapPerjalanan(ambil());
  const ac = await (await fetch('../demo/acuan-demo.json')).json();
  sama(t.map((x) => x.angka), [ac.bersih, ac.minimal300, ac.akun, ac.didanai + ac.insentif, ac.pimnas]);
  sama([...ambil().basisData.keys()], [2023, 2024, 2025], 'Muat data contoh mengisi database 3 tahun');
  sama(t.map((x) => !!x.puncak), [false, false, false, false, true]);
  kosongkan();
  pw10('t.xlsx', { 'Data Tim': dt10 });
  const u = tahapPerjalanan(ambil());
  sama(u.map((x) => x.angka), [8, null, null, null, null]);
  benar(u.slice(1).every((x) => x.ket === 'belum diunggah'));
  kosongkan();
});
import { STATISTIK as statistikRepo } from '../data/statistik.js';
import { NASIONAL as nasionalRepo } from '../data/nasional.js';
import { periksaStatistik as periksaStat11 } from '../js/core/statistik.js';
test('data/statistik.js di repo: angka asli agregat, lolos pemeriksaan privasi, sama dengan data nasional ITS', () => {
  sama(periksaStat11(statistikRepo), { ok: true, masalah: [] });
  sama(statistikRepo.contoh, false);
  sama(statistikRepo.tahun.map((t) => String(t.tahun)), Object.keys(nasionalRepo.tahun).sort());
  for (const t of statistikRepo.tahun) {
    const n = nasionalRepo.tahun[t.tahun];
    sama([t.tahap.didanai, t.tahap.insentif, t.tahap.pimnas], ['pendanaan', 'insentif', 'pimnas'].map((j) => n[j]?.['002002']?.total ?? null));
    for (const k of ['didanai', 'insentif', 'pimnas']) {
      if (t.tahap[k] !== null) sama(Object.values(t.perBidang[k]).reduce((a, b) => a + b, 0), t.tahap[k]);
      if (t.perFakultas[k]) {
        const n2 = Object.values(t.perFakultas[k]).reduce((a, b) => a + b, 0);
        benar(n2 <= t.tahap[k] && n2 >= 0.85 * t.tahap[k], `${t.tahun} ${k}: fakultas dikenali ${n2} dari ${t.tahap[k]}`);
      }
    }
  }
  const p = Object.fromEntries(statistikRepo.tahun.map((t) => [t.tahun, t.tahap.pendaftar]));
  sama([p[2024], p[2025], p[2026], p[2020]], [2491, 2169, 1696, null]);
});
