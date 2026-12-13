import { test, sama, benar } from './runner.js';
import { kosongkan, ambil } from '../js/state.js';
import { muatBerkas } from '../js/ui/contoh.js';
import { BERKAS } from '../demo/data-contoh.js';
import { hitungFunnel, hasilAkhir } from '../js/core/agregasi.js';
import { peringkatPT } from '../js/core/peringkat.js';
import { normJudul } from '../js/core/teks.js';
import { turunan } from '../js/ui/turunan.js';
import { bahanPenghargaan, juaraUmum, mahasiswaTerbanyak, terkontributif, terprogresif, medali } from '../js/core/penghargaan.js';

test('data contoh: semua berkas dikenali dan angka sama dengan demo/acuan-demo.json', async () => {
  const acuan = await (await fetch('../demo/acuan-demo.json')).json();
  kosongkan();
  const hasil = await muatBerkas(BERKAS);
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
  benar(BERKAS.length === 9);
  kosongkan();
});
import { muatContoh, perbaruiSpanduk } from '../js/ui/contoh.js';
import { prosesWorkbook } from '../js/ui/unggah.js';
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
test('muatContoh: unggah file asli sesudahnya menghapus tanda contoh', async () => {
  kosongkan();
  await muatContoh();
  prosesWorkbook('asli.xlsx', { 'Data Tim': dataTim });
  sama(ambil().contoh, false);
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
