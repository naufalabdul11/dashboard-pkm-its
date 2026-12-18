import { TABEL } from '../../js/core/arsip.js';

const kosong = () => Object.fromEntries(TABEL.tim.map((c) => [c.kunci, null]));
const tim = (o) => ({ ...kosong(), ...o });
export function dbSintetis() {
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

