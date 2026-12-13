import { test, sama, benar } from './runner.js';
import { skorTerkontributif, juaraUmum, terbanyakPerSkema, mahasiswaTerbanyak, terkontributif, terprogresif, medali, bahanPenghargaan } from '../js/core/penghargaan.js';

// Bahan SINTETIS. Kode HMD asli (organisasi), tim dan angka buatan.
const tim = (hmd, bidang, nilaiLiga, o = {}) => ({ judul: `${hmd}-${bidang}-${nilaiLiga}`, bidang, hmd, nilaiLiga, anggota: o.anggota ?? null, nilaiNasional: o.nn ?? null });
const dasar = () => ({
  hmd: ['HIMATEKTRO', 'HIMKA', 'HMTF', 'HMSI'],
  timLiga: [], mhsLiga: {}, akun: [], sumberAkun: 'simbelmawa', didanai: [], insentif: [], dataHmd: null,
});

// Panduan (Gambar 3.2) menulis 73,6 karena membulatkan langkah antara (0,083; 0,857); presisi penuh = 73,65.
test('skorTerkontributif: contoh panduan -> 73,65 (panduan: 73,6)', () => {
  const r = skorTerkontributif({ proposal: 50, mahasiswa: 600, totalNilai: 30000, kuantitasTertinggi: 0.15 });
  sama([Math.round(r.kuantitas * 10000) / 10000, Math.round(r.kualitas * 10000) / 10000, Math.round(r.skor * 100) / 100], [0.0833, 0.8571, 73.65]);
});
test('juaraUmum: jumlah tim didanai, seri dipecah akumulasi nilai Liga; Tidak dikenal dikecualikan', () => {
  const B = dasar();
  B.didanai = [tim('HIMATEKTRO', 'KC', 500), tim('HIMATEKTRO', 'K', 400), tim('HIMKA', 'RE', 600), tim('HIMKA', 'RE', 450), tim('HMTF', 'PI', 700), tim('Tidak dikenal', 'K', 300)];
  const r = juaraUmum(B);
  sama(r.peringkat.map((x) => [x.peringkat, x.hmd, x.nilai]), [[1, 'HIMKA', 2], [2, 'HIMATEKTRO', 2], [3, 'HMTF', 1]]);
  sama(r.peringkat[0].rincian.akumulasiNilai, 1050);
  benar(r.pengecualian.length === 1);
});
test('terbanyakPerSkema: 8 skema, seri berperingkat sama, insentif tidak dihitung', () => {
  const B = dasar();
  B.didanai = [tim('HIMKA', 'RE', 1), tim('HMTF', 'RE', 1), tim('HIMATEKTRO', 'RE', 1), tim('HIMATEKTRO', 'RE', 1), tim('HMSI', 'K', 1)];
  B.insentif = [tim('HMSI', 'AI', 1)];
  const r = terbanyakPerSkema(B);
  sama(Object.keys(r).sort(), ['K', 'KC', 'KI', 'PI', 'PM', 'RE', 'RSH', 'VGK']);
  sama(r.RE.peringkat.map((x) => [x.peringkat, x.hmd, x.nilai]), [[1, 'HIMATEKTRO', 2], [2, 'HIMKA', 1], [2, 'HMTF', 1]]);
  sama(r.KC.peringkat, []);
});
test('mahasiswaTerbanyak: departemen tiap mahasiswa (NRP), HMD dua departemen dijumlahkan; tim tanpa anggota dilaporkan', () => {
  const B = dasar();
  // 5022 = Teknik Elektro, 5048 = Teknik Telekomunikasi (keduanya HIMATEKTRO), 5004 = Kimia (HIMKA)
  B.didanai = [
    tim('HIMKA', 'RE', 1, { anggota: ['5004219001', '5022219002', '5048219003'] }),
    tim('HIMATEKTRO', 'KC', 1, { anggota: ['5022219004', '5022219005'] }),
    tim('HMTF', 'K', 1),
  ];
  const r = mahasiswaTerbanyak(B);
  sama(r.peringkat.map((x) => [x.peringkat, x.hmd, x.nilai]), [[1, 'HIMATEKTRO', 4], [2, 'HIMKA', 1]]);
  benar(r.pengecualian.length === 1);
});
test('terkontributif: rumus panduan satu ranking; mahasiswa 0/kosong dikecualikan; akun tanpa nilai tidak masuk kualitas', () => {
  const B = dasar();
  B.dataHmd = { HIMKA: { mahasiswa: 600 }, HMTF: { mahasiswa: 200 }, HIMATEKTRO: { mahasiswa: 0 }, HMSI: { mahasiswa: null } };
  B.akun = [
    ...Array.from({ length: 30 }, () => ({ hmd: 'HMTF', nilai: 350 })),
    ...Array.from({ length: 50 }, () => ({ hmd: 'HIMKA', nilai: 600 })), { hmd: 'HIMKA', nilai: null },
    { hmd: 'HIMATEKTRO', nilai: 500 }, { hmd: 'HMSI', nilai: 500 },
  ];
  const r = terkontributif(B);
  // HMTF kuantitas 0,15 (tertinggi), kualitas 0,5 -> 70; HIMKA kuantitas 51/600=0,085, kualitas 30000/35000 -> 0,4*0,5667+0,6*0,8571 = 74,1
  sama(r.peringkat.map((x) => [x.peringkat, x.hmd, Math.round(x.nilai * 10) / 10]), [[1, 'HIMKA', 74.1], [2, 'HMTF', 70]]);
  sama(r.peringkat[0].rincian.proposal, 51);
  sama(r.peringkat[0].rincian.proposalBernilai, 50);
  benar(r.pengecualian.some((p) => p.includes('HIMATEKTRO')) && r.pengecualian.some((p) => p.includes('HMSI')));
});
test('terprogresif: bobot panduan, capaian > 1 dibatasi dan diperingatkan, data kosong -> belum lengkap', () => {
  const B = dasar();
  B.timLiga = [...Array.from({ length: 10 }, () => ({ hmd: 'HIMKA' })), ...Array.from({ length: 4 }, () => ({ hmd: 'HMTF' }))];
  B.akun = [...Array.from({ length: 5 }, () => ({ hmd: 'HIMKA', nilai: 1 })), ...Array.from({ length: 4 }, () => ({ hmd: 'HMTF', nilai: 1 }))];
  B.mhsLiga = { HIMKA: 40, HMTF: 900 };
  B.dataHmd = {
    HIMKA: { mahasiswa: 400, pengurus: 100, pengurusIkut: 50, database: true, poin1: 1, poin2: 0.5 },
    HMTF: { mahasiswa: 100, pengurus: 50, pengurusIkut: 50, database: false, poin1: 0, poin2: 0 },
    HMSI: { mahasiswa: 300, pengurus: null, pengurusIkut: 5, database: true, poin1: 1, poin2: 1 },
  };
  const r = terprogresif(B);
  // HIMKA: 15*1 + 20*0,5 + 20*(5/10) + 10*(40/400) + 10*(50/100) + 25 = 66; HMTF: 0+0+20*1+10*1(dibatasi)+10*1+0 = 40
  sama(r.peringkat.map((x) => [x.peringkat, x.hmd, Math.round(x.nilai * 10) / 10]), [[1, 'HIMKA', 66], [2, 'HMTF', 40]]);
  sama(r.peringkat[0].rincian.capaian.map((c) => Math.round(c * 100) / 100), [1, 0.5, 0.5, 0.1, 0.5, 1]);
  benar(r.pengecualian.some((p) => p.includes('HMTF') && p.includes('dibatasi')));
  benar(r.pengecualian.some((p) => p.includes('HMSI') && p.includes('belum lengkap')));
});
test('medali: didanai + insentif dengan nilai nasional, per skema; tanpa nilai nasional dikecualikan', () => {
  const B = dasar();
  B.didanai = [tim('HIMKA', 'RE', 600, { nn: 1200 }), tim('HMTF', 'RE', 650, { nn: 1100 }), tim('HMSI', 'RE', 500, { nn: 1300 }), tim('HMSI', 'RE', 700)];
  B.insentif = [tim('HIMATEKTRO', 'GFT', 500, { nn: 1000 })];
  const r = medali(B);
  sama(r.RE.peringkat.map((x) => [x.peringkat, x.tim.judul, x.nilai]), [[1, 'HIMKA-RE-600', 1800], [1, 'HMSI-RE-500', 1800], [3, 'HMTF-RE-650', 1750]]);
  sama(r.GFT.peringkat.map((x) => x.nilai), [1500]);
  benar(r.RE.pengecualian.length === 1);
});
test('bahanPenghargaan: HMD didanai dari NIM ketua di PDF, anggota dari Liga, akun dari tempelan Simbelmawa', () => {
  const tLiga = (id, hmd, nilaiRata, nrp) => ({ id, bidang: 'RE', judul: id, hmd, departemen: '-', review: { nilaiRata, anggota: nrp.map((n) => ({ nrp: n })) } });
  const d = {
    tim: [tLiga('a', 'HIMKA', 600, ['5004219001', '5022219002']), tLiga('b', 'HMTF', 400, ['5009219003'])],
    hasil: {
      didanai: { cocok: [{ item: { nim: '5022219002', bidang: 'RE', judul: 'a' }, tim: { id: 'a' } }], takCocok: [{ nim: '5009219009', bidang: 'K', judul: 'x' }] },
      insentif: null,
      simbelmawa: { cocok: [{ item: { nim: '5009219003' }, tim: { id: 'b' } }], takCocok: [] },
    },
  };
  const B = bahanPenghargaan({ dataHmd: null, penilaian: { proposal: [{ nim: '5022219002', totalNilai: 1100 }] }, calonAkun: null }, d);
  sama(B.didanai.map((t) => [t.hmd, t.nilaiLiga, t.anggota, t.nilaiNasional]), [['HIMATEKTRO', 600, ['5004219001', '5022219002'], 1100], ['HMTF', null, null, null]]);
  sama([B.sumberAkun, B.akun], ['simbelmawa', [{ hmd: 'HMTF', nilai: 400 }]]);
  sama(B.timLiga.map((t) => t.hmd), ['HIMKA', 'HMTF']);
  sama(B.mhsLiga, { HIMKA: 1, HIMATEKTRO: 1, HMTF: 1 });
});
test('juaraUmum dan mahasiswaTerbanyak: tim insentif ikut dihitung sebagai mendapat pendanaan (praktik 2025)', () => {
  const B = dasar();
  B.didanai = [tim('HIMKA', 'RE', 600), tim('HIMKA', 'RE', 500), tim('HIMATEKTRO', 'KC', 400)];
  B.insentif = [tim('HIMATEKTRO', 'GFT', 450, { anggota: ['5022219001', '5022219002'] }), tim('HIMATEKTRO', 'GFT', 300)];
  sama(juaraUmum(B).peringkat.map((x) => [x.hmd, x.nilai, x.rincian.insentif]), [['HIMATEKTRO', 3, 2], ['HIMKA', 2, 0]]);
  sama(mahasiswaTerbanyak(B).peringkat.map((x) => [x.hmd, x.nilai]), [['HIMATEKTRO', 2]]);
  sama(terbanyakPerSkema(B).RE.peringkat.map((x) => x.hmd), ['HIMKA']);
});
test('juaraUmum: tim tanpa nilai Liga dilaporkan (akumulasi tidak lengkap)', () => {
  const B = dasar();
  B.didanai = [tim('HIMKA', 'RE', 600), tim('HMTF', 'RE', null)];
  const r = juaraUmum(B);
  benar(r.pengecualian.some((p) => p.includes('HMTF') && p.includes('nilai Liga')), r.pengecualian.join(' | '));
});
test('terbanyakPerSkema: catatan tidak digandakan per skema', () => {
  const B = dasar();
  B.didanai = [tim('Tidak dikenal', 'RE', 1)];
  const r = terbanyakPerSkema(B);
  sama(Object.values(r).flatMap((x) => x.pengecualian).length, 1);
});
test('terprogresif: catatan bila anggota tim Liga hanya diketahui ketuanya', () => {
  const B = dasar();
  B.timLiga = [{ hmd: 'HIMKA' }];
  B.akun = [{ hmd: 'HIMKA', nilai: 1 }];
  B.mhsLiga = { HIMKA: 1 };
  B.anggotaTerbatas = 1;
  B.dataHmd = { HIMKA: { mahasiswa: 100, pengurus: 10, pengurusIkut: 1, database: true, poin1: 1, poin2: 1 } };
  benar(terprogresif(B).pengecualian.some((p) => /ketua/.test(p)));
});
