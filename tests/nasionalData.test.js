// Rekonsiliasi data/nasional.js (data publik) dengan angka acuan yang sudah diverifikasi dari olahan manual KSN.
import { test, sama, benar } from './runner.js';
import { NASIONAL } from '../data/nasional.js';
import { periksaNasional, totalNasional, ringkasPT, klasemenMedali, perBidang } from '../js/core/nasional.js';

test('data nasional: lolos pemeriksa privasi (hanya angka, kode PT, nama lembaga)', () => {
  const p = periksaNasional(NASIONAL);
  benar(p.ok, p.masalah.join('; '));
});

test('data nasional 2025 = acuan tahap 3: pendanaan 1.590 judul / 357 PT, ITS 44 peringkat 3; insentif ITS 13; PIMNAS ITS 12', () => {
  const t = totalNasional(NASIONAL, 2025);
  sama([t.pendanaan.judul, t.pendanaan.pt], [1590, 357]);
  const its = ringkasPT(NASIONAL, 2025, '002002');
  sama([its.pendanaan.total, its.pendanaan.peringkat], [44, 3]);
  sama(its.insentif.total, 13);
  sama(its.pimnas.total, 12);
});

test('data nasional 2025 medali = acuan awarding PIMNAS 38 (Unhas 32,4; ITS 11,4)', () => {
  const k = klasemenMedali(NASIONAL, 2025);
  sama(k.baris[0].nama, 'Universitas Hasanuddin');
  sama(k.baris[0].skor, 32.4);
  sama(k.baris.find((b) => b.kode === '002002').skor, 11.4);
  sama(k.sumber, 'rekap awarding KSN');
});

test('data nasional: 2026 pendanaan 1.121 judul; peserta PIMNAS ITS 2020/2022/2023/2024 = 33/30/35/44; tahun tanpa data = null', () => {
  sama(totalNasional(NASIONAL, 2026).pendanaan.judul, 1121);
  sama([2020, 2022, 2023, 2024].map((th) => ringkasPT(NASIONAL, th, '002002').pimnas.total), [33, 30, 35, 44]);
  sama(NASIONAL.tahun[2021].pimnas, null);
  sama([2020, 2023, 2024, 2026].map((th) => NASIONAL.tahun[th].medali), [null, null, null, null]);
});

test('data nasional: Vokasi 2022–2024 lengkap per bidang (Grand Total 260/403/401), sumber Vokasi 2023 dicatat', () => {
  sama(totalNasional(NASIONAL, 2023).pendanaan.judul, 5102 + 403);
  for (const th of [2022, 2023, 2024]) sama(perBidang(NASIONAL, th, 'pendanaan').tanpaRincian, 0, `tanpa rincian ${th}`);
  sama(perBidang(NASIONAL, 2024, 'pendanaan').bidang.VGK > 0, true);
  benar(NASIONAL.tahun[2023].catatan.some((c) => c.includes('0598/D4/KM.01.00/2023')));
  benar(!totalNasional(NASIONAL, 2022).pendanaan.danaLengkap && totalNasional(NASIONAL, 2024).pendanaan.danaLengkap);
});
