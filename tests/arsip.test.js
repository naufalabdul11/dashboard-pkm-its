import { test, sama, benar } from './runner.js';
import { kosongkan, ambil, setelTahun } from '../js/state.js';
import { prosesWorkbook, prosesPdf } from '../js/ui/unggah.js';
import { judulPT, turunan } from '../js/ui/turunan.js';
import { dataTim } from './fixtures/dataTim.js';
import { review } from './fixtures/review.js';
import * as fp from './fixtures/pdfPengumuman.js';
import { TABEL, bangunArsip, keSheet, dbKeSheet, dariSheet, gabungArsip } from '../js/core/arsip.js';

function muat({ pdf = true } = {}) {
  kosongkan();
  prosesWorkbook('a.xlsx', { 'Data Tim': dataTim });
  prosesWorkbook('r.xlsx', { R: review });
  if (pdf) { prosesPdf('p.pdf', fp.pendanaan); prosesPdf('i.pdf', fp.insentif); prosesPdf('m.pdf', fp.pimnas); }
  setelTahun(2025);
  return ambil();
}

test('arsip: tim Liga + tim pengumuman tak cocok; jumlah tahap = daftar judul PT kita', () => {
  const s = muat();
  const a = bangunArsip(s);
  const t = turunan(s);
  sama(a.tahun, 2025);
  const liga = a.tim.filter((x) => x.sumber === 'liga');
  sama(liga.length, t.tim.length);
  benar(liga.every((x) => x.liga === true));
  for (const [k, pdf] of [['didanai', 'pendanaan'], ['insentif', 'insentif'], ['pimnas', 'pimnas']]) {
    sama(a.tim.filter((x) => x[k] === true).length, judulPT(s, pdf).length, k);
  }
  benar(a.tim.filter((x) => x.sumber === 'pengumuman').every((x) => x.id.startsWith('P-') && x.liga === false));
  const ids = new Set(a.anggota.filter((x) => x.urutan === 1).map((x) => x.id));
  const punya = new Set(a.anggota.map((x) => x.id));
  benar([...punya].every((id) => ids.has(id)), 'anggota setiap tim mulai dari urutan 1 (ketua)');
  benar(a.tim.filter((x) => x.sumber === 'pengumuman').every((x) => ids.has(x.id)), 'tim pengumuman selalu punya ketua');
  benar(a.pt.some((r) => r.jenis === 'pendanaan' && r.kodePT === '002002'));
  benar(a.tim.every((x) => Object.keys(x).join() === TABEL.tim.map((k) => k.kunci).join()), 'kolom tim sesuai skema');
  kosongkan();
});

test('arsip: tanpa PDF, tahap pendanaan/insentif/PIMNAS = null (bukan false)', () => {
  const a = bangunArsip(muat({ pdf: false }));
  benar(a.tim.length > 0 && a.tim.every((x) => x.didanai === null && x.insentif === null && x.pimnas === null && x.akun === null));
  benar(a.tim.some((x) => x.minimal300 === true) && a.tim.every((x) => typeof x.minimal300 === 'boolean'));
  kosongkan();
});

test('arsip: bolak-balik keSheet/dariSheet dan dbKeSheet/dariSheet tanpa perubahan', () => {
  const a = bangunArsip(muat());
  const r1 = dariSheet(keSheet(a));
  benar(r1.ok, r1.pesan);
  sama(JSON.stringify(r1.db.get(2025)), JSON.stringify(a));
  const b = { ...a, tahun: 2024, tim: a.tim.map((x) => ({ ...x, tahun: 2024 })), anggota: a.anggota.map((x) => ({ ...x, tahun: 2024 })), pt: a.pt.map((x) => ({ ...x, tahun: 2024 })) };
  const db = new Map([[2024, b], [2025, a]]);
  const r2 = dariSheet(dbKeSheet(db));
  benar(r2.ok, r2.pesan);
  sama([...r2.db.keys()], [2024, 2025]);
  sama(JSON.stringify(r2.db.get(2024)), JSON.stringify(b));
  kosongkan();
});

test('arsip: sel dari Excel/Sheets (kosong, "TRUE", angka teks) dibaca sesuai tipe kolom', () => {
  const a = bangunArsip(muat());
  const sh = keSheet(a);
  const k = `${a.tahun}_tim`;
  const kepala = sh[k][0];
  const iDid = kepala.indexOf('didanai');
  const iNilai = kepala.indexOf('nilai');
  const baris = sh[k][1].slice();
  baris[iDid] = 'TRUE'; baris[iNilai] = '412,5';
  const baris2 = sh[k][2].slice();
  baris2[iDid] = undefined;
  const r = dariSheet({ ...sh, [k]: [kepala, baris, baris2, ...sh[k].slice(3)] });
  const t = r.db.get(a.tahun).tim;
  sama([t[0].didanai, t[0].nilai, t[1].didanai], [true, 412.5, null]);
  kosongkan();
});

test('arsip: workbook bukan arsip atau versi lain ditolak', () => {
  const a = bangunArsip(muat());
  const sh = keSheet(a);
  const tanpaMeta = { ...sh };
  delete tanpaMeta.meta;
  const r1 = dariSheet(tanpaMeta);
  benar(!r1.ok && r1.pesan.includes('bukan arsip dashboard'), r1.pesan);
  const v2 = { ...sh, meta: sh.meta.map((b) => (b[0] === 'versi' ? ['versi', 2] : b)) };
  const r2 = dariSheet(v2);
  benar(!r2.ok && r2.pesan.includes('versi'), r2.pesan);
  const asing = { ...sh, meta: [['kunci', 'nilai'], ['skema', 'lain']] };
  benar(!dariSheet(asing).ok);
  kosongkan();
});

test('arsip: gabungArsip mengganti tahun yang sama seluruhnya', () => {
  const a = bangunArsip(muat());
  const b = { ...a, tim: a.tim.slice(0, 2) };
  const g1 = gabungArsip(new Map(), a);
  sama([g1.db.size, g1.diganti], [1, false]);
  const g2 = gabungArsip(g1.db, b);
  sama([g2.db.size, g2.diganti, g2.db.get(a.tahun).tim.length], [1, true, 2]);
  sama(g1.db.get(a.tahun).tim.length, a.tim.length, 'db lama tidak diubah');
  kosongkan();
});
import { setel as setel9 } from '../js/state.js';
import { isianKosong, setelEntri } from '../js/core/awarding.js';
test('arsip: isian awarding -> tabel medali untuk semua PT; tim kita diberi ID tim arsip', () => {
  const s0 = muat();
  const j = judulPT(s0, 'pimnas')[0];
  let i = isianKosong({ RE: 1, KC: 1 });
  i = setelEntri(i, 'presentasi', 'RE', 1, { emas: 'Institut Teknologi Sepuluh Nopember', perak: 'Universitas Contoh', timKita: { emas: j.nim } });
  i = setelEntri(i, 'poster', 'KC', 1, { favorit: 'Universitas Lain' });
  setel9('awarding', i);
  const a = bangunArsip(ambil());
  sama(a.medali.length, 3);
  const kita = a.medali.find((m) => m.peringkat === 'emas');
  const tim = a.tim.find((t) => t.id === kita.idTim);
  benar(tim && tim.pimnas === true, `idTim ${kita.idTim} menunjuk tim PIMNAS di arsip`);
  sama(a.medali.find((m) => m.peringkat === 'perak').idTim, null);
  const r = dariSheet(keSheet(a));
  sama(r.db.get(2025).medali.length, 3);
  kosongkan();
});
test('arsip: arsip tanpa sheet medali tetap terbaca dengan medali kosong', () => {
  const a = bangunArsip(muat());
  const sh = keSheet(a);
  delete sh[`${a.tahun}_medali`];
  const r = dariSheet(sh);
  benar(r.ok);
  sama(r.db.get(a.tahun).medali, []);
  kosongkan();
});
