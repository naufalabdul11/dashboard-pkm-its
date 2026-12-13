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
