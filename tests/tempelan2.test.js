import { test, sama, benar } from './runner.js';
import * as fx from './fixtures/tempelan2.js';
import { bacaTempelan } from '../js/core/tempelan.js';
import { kenaliTempelan, normalkanBaris, ringkasPelaporan } from '../js/core/simbelmawa.js';
import { kosongkan, ambil } from '../js/state.js';
import { prosesTempelan } from '../js/ui/unggah.js';

const baca = (html) => { const t = bacaTempelan({ html }); return { t, j: kenaliTempelan(t) }; };

test('tempelan 2026: jenis dikenali dari header', () => {
  sama([fx.htmlRekap, fx.htmlPelaksanaan, fx.htmlPelaporan, fx.htmlPimnas].map((h) => baca(h).j), ['rekapTahapan', 'pelaksanaan', 'pelaporan', 'pimnas']);
});
test('rekap tahapan: angka per bidang', () => {
  const { t } = baca(fx.htmlRekap);
  sama(normalkanBaris('rekapTahapan', t).baris[0], { bidang: 'PI', usulan: 12, isian: 12, unggah: 11, validasiDosen: 10, validasiPimpinan: 9 });
});
test('pelaksanaan: capaian, sisa dana, waktu, pendamping', () => {
  const { t } = baca(fx.htmlPelaksanaan);
  const b = normalkanBaris('pelaksanaan', t).baris;
  sama([b[0].nim, b[0].judul, b[0].bidang, b[0].dana, b[0].capaian, b[0].sisaDana, b[0].waktuMenit], ['5001219001', 'Sensor Banjir Murah', 'KC', 7800000, 100, 2189, 4823]);
  benar(b[0].pendamping.startsWith('Dr. Contoh Satu'));
});
test('pelaporan berikon: centang = Ada, kosong = Belum; ringkasan kemajuan/akhir', () => {
  const { t } = baca(fx.htmlPelaporan);
  const b = normalkanBaris('pelaporan', t).baris;
  sama(b.map((x) => [x.kemajuan, x.akhir]), [[true, true], [true, false], [false, false]]);
  const r = ringkasPelaporan(b);
  sama([r.total, r.kemajuan, r.akhir], [3, 2, 1]);
});
test('pelaporan teks biasa (ikon hilang): peringatan, tidak diam-diam "belum"', () => {
  kosongkan();
  const h = prosesTempelan({ teks: fx.teksPelaporan });
  benar(h.peringatan.some((p) => /ikon|HTML/i.test(p)), h.peringatan.join(' | '));
  kosongkan();
});
test('PIMNAS: judul, ketua-NIM, keanggotaan vs kehadiran', () => {
  const { t } = baca(fx.htmlPimnas);
  const b = normalkanBaris('pimnas', t).baris;
  sama(b.map((x) => [x.judul, x.nim, x.bidang, x.keanggotaan, x.kehadiran, x.pendamping]), [['SENSOR BANJIR MURAH', '5001219001', 'KC', 5, 5, 1], ['ROBOT PANEL SURYA', '5022219008', 'KI', 5, 4, 1]]);
});
test('state: tempelan jenis baru disimpan terpisah dan digabung per halaman tanpa duplikat', () => {
  kosongkan();
  prosesTempelan({ html: fx.htmlPimnas });
  prosesTempelan({ html: fx.htmlPimnas });
  prosesTempelan({ html: fx.htmlRekap });
  prosesTempelan({ html: fx.htmlPelaksanaan });
  const s = ambil().simbelmawa;
  sama([s.pimnas.length, s.rekapTahapan.length, s.pelaksanaan.length, s.usulan.length], [2, 3, 2, 0]);
  kosongkan();
});
test('halaman Simbelmawa: bagian rekap tahapan, pelaksanaan, pelaporan 2026, PIMNAS; funnel akun dari rekap', async () => {
  kosongkan();
  for (const h of [fx.htmlRekap, fx.htmlPelaksanaan, fx.htmlPelaporan, fx.htmlPimnas]) prosesTempelan({ html: h });
  const { render } = await import('../js/ui/simbelmawa.js');
  const d = document.createElement('div'); document.body.append(d); render(d);
  for (const id of ['#tabel-rekap-tahapan', '#tabel-pelaksanaan', '#tabel-pelaporan-belum', '#tabel-pimnas']) benar(d.querySelector(id), `${id} ada`);
  benar(d.querySelector('#tabel-pimnas').textContent.includes('ROBOT PANEL SURYA'), 'tim PIMNAS yang kehadirannya kurang tercantum');
  d.remove();
  const { render: rRingkas } = await import('../js/ui/ringkasan.js');
  const r = document.createElement('div'); document.body.append(r); rRingkas(r);
  sama([...r.querySelector('.kartu-baris').querySelectorAll('.kartu-nilai')].map((e) => e.textContent)[5], '72');
  r.remove();
  kosongkan();
});
test('pesan tempel menyebut jenis yang benar', async () => {
  const { labelTempelan } = await import('../js/ui/unggah.js');
  sama(['usulan', 'pelaporan', 'rekapTahapan', 'pelaksanaan', 'pimnas'].map(labelTempelan), ['daftar usulan', 'pelaporan', 'rekap tahapan', 'pelaksanaan kegiatan', 'registrasi PIMNAS']);
});
test('pelaporan 2026 teks biasa ditolak (status ikon hilang) dan tidak menimpa tempelan HTML sebelumnya', () => {
  kosongkan();
  prosesTempelan({ html: fx.htmlPelaporan });
  const h = prosesTempelan({ teks: fx.teksPelaporan });
  sama(h.jenis, null);
  benar(h.peringatan.some((p) => /HTML|tabel di browser/i.test(p)), h.peringatan.join(' | '));
  sama(ambil().simbelmawa.pelaporan.filter((x) => x.kemajuan).length, 2);
  kosongkan();
});
test('ikon centang varian (<i>, fa-circle-check) terbaca; ikon tak dikenal -> status tidak diketahui + peringatan', () => {
  const html = fx.htmlPelaporan.replace('<svg class="svg-inline--fa fa-check-circle fs-2"', '<i class="fa fa-circle-check"></i><svg class="x"')
    .replace(/<svg class="svg-inline--fa fa-check-circle fs-2"[^]*?<\/svg>/, '<svg class="svg-inline--fa fa-clock"><path d="M0"></path></svg>');
  const t = bacaTempelan({ html });
  const n = normalkanBaris('pelaporan', t);
  sama(n.baris[0].kemajuan, true);
  sama(n.baris[0].akhir, null);
  benar(n.peringatan.some((p) => /ikon/i.test(p)), n.peringatan.join(' | '));
});
test('pelaksanaan: capaian desimal "87,5" dan sisa dana negatif terbaca', () => {
  const html = fx.htmlPelaksanaan.replace('>100<', '>87,5<').replace('Rp2.189', '-Rp1.500');
  const b = normalkanBaris('pelaksanaan', bacaTempelan({ html })).baris[0];
  sama([b.capaian, b.sisaDana], [87.5, -1500]);
});
