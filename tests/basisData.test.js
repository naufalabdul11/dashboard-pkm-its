import { test, sama, benar } from './runner.js';
import { TAHAP, saringTim, rekapTahunan, rekapPer, tahapTertinggi } from '../js/core/basisData.js';
import { TABEL } from '../js/core/arsip.js';

const kosong = () => Object.fromEntries(TABEL.tim.map((c) => [c.kunci, null]));
const tim = (o) => ({ ...kosong(), ...o });
function dbSintetis() {
  const t23 = [
    tim({ tahun: 2023, id: 'R1', judul: 'Irigasi Tetes Hemat Air', bidang: 'RE', fakultas: 'SCIENTICS', departemen: 'Statistika', sumber: 'riwayat', didanai: true, insentif: false, pimnas: true }),
    tim({ tahun: 2023, id: 'R2', judul: 'Keripik Kelor', bidang: 'K', fakultas: 'SCIENTICS', departemen: 'Kimia', sumber: 'riwayat', didanai: true, insentif: false, pimnas: false }),
  ];
  const liga = (tahun, id, o) => tim({ tahun, id, sumber: 'liga', liga: true, minimal300: false, akun: false, didanai: false, insentif: false, pimnas: false, ...o });
  const t24 = [
    liga(2024, 'A1', { judul: 'Robot Pemilah Sampah', bidang: 'KC', fakultas: 'INDSYS', departemen: 'Teknik Mesin', minimal300: true, akun: true, didanai: true, pimnas: true }),
    liga(2024, 'A2', { judul: 'IRIGASI pintar', bidang: 'RE', fakultas: 'SCIENTICS', departemen: 'Statistika', minimal300: true }),
    liga(2024, 'A3', { judul: 'Batik Digital', bidang: 'K', fakultas: 'CREABIZ', departemen: 'Desain Produk' }),
  ];
  const t25 = [
    liga(2025, 'B1', { judul: 'Pupuk Organik Cair', bidang: 'RE', fakultas: 'SCIENTICS', departemen: 'Kimia', minimal300: true, akun: true, didanai: true }),
    liga(2025, 'B2', { judul: 'Esai Kota Masa Depan', bidang: 'GFT', fakultas: 'CIVPLAN', departemen: 'Arsitektur', minimal300: true, akun: true, insentif: true, pimnas: true }),
  ];
  const ang = [{ tahun: 2024, id: 'A3', urutan: 1, nama: 'Sekar Wulan', nrp: '5023229001', departemen: 'Desain Produk' }];
  return new Map([[2023, { tahun: 2023, tim: t23, anggota: [], pt: [] }], [2024, { tahun: 2024, tim: t24, anggota: ang, pt: [] }], [2025, { tahun: 2025, tim: t25, anggota: [], pt: [] }]]);
}

test('rekapTahunan: tahun tanpa data Liga bernilai null, bukan 0', () => {
  const r = rekapTahunan(dbSintetis());
  sama(r.map((x) => x.tahun), [2023, 2024, 2025]);
  sama(r[0], { tahun: 2023, pendaftar: null, minimal300: null, akun: null, didanai: 2, insentif: 0, pimnas: 1 });
  sama(r[1], { tahun: 2024, pendaftar: 3, minimal300: 2, akun: 1, didanai: 1, insentif: 0, pimnas: 1 });
  sama(r[2].insentif, 1);
});

test('saringTim: tahap, fakultas, tahun, dan cari (judul/ID/nama anggota, tanpa peka huruf besar)', () => {
  const db = dbSintetis();
  sama(saringTim(db, { tahap: 'pimnas', fakultas: ['SCIENTICS'] }).map((t) => t.id), ['R1']);
  sama(saringTim(db, { cari: 'irigasi' }).map((t) => t.id), ['A2', 'R1']);
  sama(saringTim(db, { cari: 'sekar' }).map((t) => t.id), ['A3']);
  sama(saringTim(db, { tahun: [2025] }).length, 2);
  sama(saringTim(db, { bidang: ['RE'], tahun: [2024, 2025] }).map((t) => t.id), ['B1', 'A2']);
  sama(saringTim(db, {}).length, 7);
});

test('rekapPer: angka per kategori per tahun; tahun tanpa data tahap = null; kategori nol tidak muncul', () => {
  const r = rekapPer(dbSintetis(), 'bidang', 'didanai');
  sama(r.tahun, [2023, 2024, 2025]);
  const baris = Object.fromEntries(r.kategori.map((k, i) => [k, r.nilai[i]]));
  sama(baris.RE, [1, 0, 1]);
  sama(baris.KC, [0, 1, 0]);
  benar(!('GFT' in baris));
  const p = rekapPer(dbSintetis(), 'fakultas', 'minimal300');
  sama(Object.fromEntries(p.kategori.map((k, i) => [k, p.nilai[i]])).SCIENTICS, [null, 1, 1]);
});

test('tahapTertinggi: tahap terjauh yang dicapai tim', () => {
  const [a1, a2, a3] = dbSintetis().get(2024).tim;
  sama([tahapTertinggi(a1), tahapTertinggi(a2), tahapTertinggi(a3)], ['PIMNAS', 'Nilai ≥ 300', 'Pendaftar Liga']);
  sama(tahapTertinggi(dbSintetis().get(2025).tim[1]), 'PIMNAS');
  sama(TAHAP.length, 6);
});
import { rekapMedali } from '../js/core/basisData.js';
test('rekapMedali: medali PT kita per tahun; tahun tanpa data medali = null', () => {
  const db = dbSintetis();
  const PT = 'Institut Teknologi Sepuluh Nopember';
  db.get(2024).medali = [
    { tahun: 2024, penilaian: 'presentasi', bidang: 'RE', kelas: '1', peringkat: 'emas', pt: PT, idTim: null },
    { tahun: 2024, penilaian: 'poster', bidang: 'RE', kelas: '1', peringkat: 'perak', pt: PT, idTim: null },
    { tahun: 2024, penilaian: 'presentasi', bidang: 'K', kelas: '1', peringkat: 'emas', pt: 'Universitas Lain', idTim: null },
    { tahun: 2024, penilaian: 'poster', bidang: 'K', kelas: '1', peringkat: 'favorit', pt: PT, idTim: null },
  ];
  const r = rekapMedali(db, PT);
  sama(r.find((x) => x.tahun === 2024), { tahun: 2024, emas: 1, perak: 1, perunggu: 0, favorit: 1, skor: 2.8 });
  sama(r.find((x) => x.tahun === 2023), { tahun: 2023, emas: null, perak: null, perunggu: null, favorit: null, skor: null });
});
