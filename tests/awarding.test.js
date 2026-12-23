import { test, sama, benar } from './runner.js';
import { KELAS_AWAL, isianKosong, normPT, skorAwarding, medaliKita, dariTemplateExcel, keSheetAwarding, setelEntri } from '../js/core/awarding.js';

const PT = ['Universitas Contoh Satu', 'Universitas Contoh Dua', 'Institut Contoh Tiga', 'Universitas Gadjah Mada', 'Institut Teknologi Sepuluh Nopember'];
const ITS = 'Institut Teknologi Sepuluh Nopember';
function contoh() {
  let i = isianKosong({ RE: 2, KC: 1, GFT: 1 });
  i = setelEntri(i, 'presentasi', 'RE', 1, { emas: 'Universitas Contoh Satu', perak: ITS, perunggu: 'UGM', favorit: 'Institut Contoh Tiga' });
  i = setelEntri(i, 'presentasi', 'RE', 2, { emas: 'universitas  contoh\nsatu', perak: 'Universitas Contoh Satu', perunggu: 'Universitas Contoh Dua' });
  i = setelEntri(i, 'poster', 'KC', 1, { emas: ITS, perak: 'Universitas Contoh Dua', perunggu: 'Kampus Asing' });
  i = setelEntri(i, 'presentasi', 'GFT', 1, { emas: 'Universitas Contoh Dua' });
  return i;
}

test('awarding: kelas awal PIMNAS 38 (20 kelas per penilaian)', () => {
  sama(Object.values(KELAS_AWAL).reduce((a, b) => a + b, 0), 20);
  sama([KELAS_AWAL.RE, KELAS_AWAL.RSH, KELAS_AWAL.KC, KELAS_AWAL.GFT], [5, 3, 2, 1]);
});

test('normPT: spasi/baris baru, huruf besar, singkatan, nama asing', () => {
  sama(normPT('universitas  contoh\nsatu', PT), { nama: 'Universitas Contoh Satu', dikenal: true });
  sama(normPT('UGM', PT), { nama: 'Universitas Gadjah Mada', dikenal: true });
  sama(normPT('Kampus Asing', PT), { nama: 'Kampus Asing', dikenal: false });
  sama(normPT('  ', PT), null);
});

test('skorAwarding: 0,8 presentasi + 0,2 poster; Favorit tidak menambah skor; PT sama dua kali dihitung dua kali', () => {
  const r = skorAwarding(contoh(), PT);
  const per = Object.fromEntries(r.map((x) => [x.pt, x]));
  // Contoh Satu: presentasi emas 2 + perak 1 -> 0,8*(3*2+2*1) = 6,4
  sama([per['Universitas Contoh Satu'].emasPresentasi, per['Universitas Contoh Satu'].perakPresentasi, per['Universitas Contoh Satu'].skor], [2, 1, 6.4]);
  // Contoh Dua: presentasi emas 1 + perunggu 1 -> 0,8*4 = 3,2; poster perak 1 -> 0,2*2 = 0,4; total 3,6
  sama(per['Universitas Contoh Dua'].skor, 3.6);
  // ITS: presentasi perak (0,8*2 = 1,6) + poster emas (0,2*3 = 0,6) = 2,2
  sama(per[ITS].skor, 2.2);
  sama([per['Institut Contoh Tiga'].favorit, per['Institut Contoh Tiga'].skor], [1, 0]);
  sama([per['Kampus Asing'].dikenal, per['Kampus Asing'].skor], [false, 0.2]);
  sama(r.map((x) => x.pt).slice(0, 3), ['Universitas Contoh Satu', 'Universitas Contoh Dua', ITS]);
  sama(r[0].peringkat, 1);
});

test('skorAwarding: nilai seri -> peringkat sama (1, 2, 2, 4)', () => {
  let i = isianKosong({ RE: 3 });
  i = setelEntri(i, 'presentasi', 'RE', 1, { emas: 'A', perak: 'B', perunggu: 'D' });
  i = setelEntri(i, 'presentasi', 'RE', 2, { emas: 'C', perak: 'A' });
  i = setelEntri(i, 'presentasi', 'RE', 3, { perak: 'B' });
  const r = skorAwarding(i, []);
  sama(r.map((x) => [x.pt, x.peringkat]), [['A', 1], ['B', 2], ['C', 3], ['D', 4]]);
  const j = setelEntri(i, 'presentasi', 'RE', 3, { perak: 'B', perunggu: 'C' });
  sama(skorAwarding(j, []).map((x) => x.peringkat), [1, 2, 2, 4]);
});

test('medaliKita: hitung medali PT kita dan entrinya', () => {
  let i = contoh();
  i = setelEntri(i, 'poster', 'KC', 1, { emas: ITS, perak: 'Universitas Contoh Dua', perunggu: 'Kampus Asing', timKita: { emas: 'T-9001' } });
  const m = medaliKita(i, ITS, PT);
  sama([m.presentasi.perak, m.poster.emas, m.skor], [1, 1, 2.2]);
  sama(m.entri.find((e) => e.penilaian === 'poster').timKita, 'T-9001');
});

test('template Excel: impor bentuk sheet Awarding dan bolak-balik ekspor', () => {
  const sh = keSheetAwarding(contoh(), PT);
  const kepala = sh.Awarding[0];
  benar(['Penilaian', 'Bidang', 'Kelas', 'EMAS', 'PERAK', 'PERUNGGU', 'FAVORIT'].every((k) => kepala.includes(k)));
  const kembali = dariTemplateExcel(sh);
  sama(skorAwarding(kembali, PT), skorAwarding(contoh(), PT));
  sama(kembali.kelas, { RE: 2, KC: 1, GFT: 1 });
  const p = sh['Peringkat PT'];
  sama([p[0][0], p[1][1], p[1][p[0].indexOf('Total Nilai PT')]], ['Peringkat', 'Universitas Contoh Satu', 6.4]);
  sama(dariTemplateExcel({ Lain: [['x']] }), null);
});
test('skorAwarding tanpa daftar peserta: beda huruf besar-kecil tetap satu PT; PT kita dikenali', () => {
  let i = isianKosong({ RE: 2 });
  i = setelEntri(i, 'presentasi', 'RE', 1, { emas: 'Universitas Gadjah Mada', perak: 'institut teknologi sepuluh nopember' });
  i = setelEntri(i, 'presentasi', 'RE', 2, { emas: 'universitas gadjah mada' });
  const r = skorAwarding(i, []);
  sama([r.length, r[0].pt, r[0].emasPresentasi], [2, 'Universitas Gadjah Mada', 2]);
  sama(medaliKita(i, ITS, []).presentasi.perak, 1);
});

test('awarding: peringkat mengikuti aturan tahun isian (2025 skor 3-2-1; mulai 2026 emas dulu, 85/15)', () => {
  let i = isianKosong(undefined, 2025);
  i = setelEntri(i, 'presentasi', 'RE', 1, { emas: 'Universitas A', perak: 'Universitas B' });
  i = setelEntri(i, 'presentasi', 'RE', 2, { emas: 'Universitas C', perak: 'Universitas B' });
  i = setelEntri(i, 'presentasi', 'RE', 3, { perak: 'Universitas B' });
  sama(skorAwarding(i)[0].pt, 'Universitas B');
  const r = skorAwarding({ ...i, tahun: 2026 });
  sama(r.map((x) => [x.pt, x.peringkat, x.skor]), [['Universitas A', 1, 0.85], ['Universitas C', 1, 0.85], ['Universitas B', 3, 0]]);
});
