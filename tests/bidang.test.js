import { test, sama } from './runner.js';
import { normBidang, BIDANG } from '../js/core/bidang.js';
import { normTeks, normJudul, parseAngka } from '../js/core/teks.js';

test('bidang: variasi nama VGK', () => {
  sama(normBidang('PKM Video Gagasan Kreatif'), 'VGK');
  sama(normBidang('PKM Video Gagasan Konstruktif - [PKM-VGK]'), 'VGK');
  sama(normBidang('PKMVGK'), 'VGK');
});
test('bidang: PI dengan spasi dan kapital acak', () => {
  sama(normBidang('  pkm  penerapan ilmu pengetahuan & teknologi '), 'PI');
  sama(normBidang('PKM Penerapan IPTEK - [PKM-PI]'), 'PI');
});
test('bidang: PM dan RSH', () => {
  sama(normBidang('PKM Pengabdian Kepada Masyarakat - [PKM-PM]'), 'PM');
  sama(normBidang('PKM Pengabdian Masyarakat'), 'PM');
  sama(normBidang('PKM-RSH'), 'RSH');
  sama(normBidang('PKM Riset Sosial Humaniora'), 'RSH');
});
test('bidang: kode pendek K tidak tertukar KC/KI', () => {
  sama(normBidang('K'), 'K');
  sama(normBidang('KC'), 'KC');
  sama(normBidang('PKM-KI'), 'KI');
  sama(normBidang('PKM Kewirausahaan'), 'K');
  sama(normBidang('PKM Karsa Cipta'), 'KC');
  sama(normBidang('PKM Karya Inovatif'), 'KI');
});
test('bidang: semua nama ekspor SIM 2025 dikenali', () => {
  const nama = ['PKM Artikel Ilmiah', 'PKM Gagasan Futuristik Tertulis', 'PKM Riset Eksakta',
    'PKM Penerapan Ilmu Pengetahuan & Teknologi'];
  sama(nama.map(normBidang), ['AI', 'GFT', 'RE', 'PI']);
});
test('bidang: nama tidak dikenal menjadi null', () => {
  sama(normBidang('Lomba Lain'), null);
  sama(normBidang(''), null);
  sama(normBidang(null), null);
});
test('bidang: daftar skema pendanaan', () => {
  sama(BIDANG.length, 10);
  sama(BIDANG.filter((b) => b.skemaPendanaan).map((b) => b.kode), ['RE', 'RSH', 'K', 'PM', 'PI', 'KC', 'KI', 'VGK']);
});
test('teks: parseAngka koma, #N/A, spasi, angka', () => {
  sama(parseAngka('567,5'), 567.5);
  sama(parseAngka('#N/A'), null);
  sama(parseAngka(' '), null);
  sama(parseAngka(null), null);
  sama(parseAngka(420), 420);
  sama(parseAngka(true), null);
});
test('teks: normTeks dan normJudul', () => {
  sama(normTeks('  a \n  b  c '), 'a b c');
  sama(normTeks(null), '');
  sama(normJudul(' Sistem  IoT\nUntuk Air '), 'sistem iot untuk air');
});
