import { test, sama } from './runner.js';
import * as fx from './fixtures/penilaian.js';
import * as fp from './fixtures/pdfPengumuman.js';
import { deteksiPenilaian, parsePenilaian } from '../js/core/penilaian.js';

test('penilaian: deteksi', () => {
  sama([deteksiPenilaian(fx.penilaian), deteksiPenilaian(fp.pendanaan)], [true, false]);
});
test('penilaian: proposal lolos dengan Total Nilai, judul dua baris, tahun', () => {
  const p = parsePenilaian(fx.penilaian);
  sama(p.tahun, 2024);
  sama(p.proposal.length, 2);
  sama(p.proposal[0], { nim: '5005211001', bidang: 'K', judul: 'Plester Hidrogel Daun Sirsak untuk Luka Jahitan', lolosTahap1: true, totalNilai: 815, danaDisetujui: 7510000 });
});
test('penilaian: proposal tidak lolos -> total null (bukan 0), blok lintas halaman', () => {
  const q = parsePenilaian(fx.penilaian).proposal[1];
  sama(q, { nim: '5009221002', bidang: 'GFT', judul: 'Gagasan Kota Terapung', lolosTahap1: false, totalNilai: null, danaDisetujui: null });
});
test('penilaian: NIM, kode bidang, dan angka yang terpecah pdf.js; "Kelolosan : Ya"', () => {
  sama(parsePenilaian(fx.terpecah).proposal, [{ nim: '5005211003', bidang: 'KC', judul: 'Robot Panel Surya', lolosTahap1: true, totalNilai: 1120, danaDisetujui: 8000000 }]);
});
