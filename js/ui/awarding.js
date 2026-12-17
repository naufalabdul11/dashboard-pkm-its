// Halaman Awarding PIMNAS: isi peraih medali per kelas, peringkat perguruan tinggi langsung, medali PT kita.
// Halaman ini menggambar bagiannya sendiri (seperti Unggah) supaya fokus kotak isian tidak hilang saat mengetik.
import { ambil, setel, langgan } from '../state.js';
import { el, isi, judulHalaman, bagian, kartu, tabel, grafik, WARNA } from './komponen.js';
import { ikon } from './ikon.js';
import { KELAS_AWAL, PENILAIAN, PERINGKAT, isianKosong, setelEntri, setelJumlahKelas, kunciEntri, skorAwarding, medaliKita, normPT, keSheetAwarding, dariTemplateExcel, pesertaDariState } from '../core/awarding.js';
import { simpanIsian, muatIsian, hapusIsian } from '../io/simpanAwarding.js';
import { tahunDataset, judulPT } from './turunan.js';
import { BIDANG } from '../core/bidang.js';
import { unduhSheet } from '../io/unduh.js';
import { bacaFile } from '../io/bacaFile.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const LABEL = { emas: 'Emas', perak: 'Perak', perunggu: 'Perunggu', favorit: 'Favorit' };
const LABEL_PEN = { presentasi: 'Presentasi', poster: 'Poster' };
const angka = (v) => Number(v).toLocaleString('id-ID', { maximumFractionDigits: 2 });

/** Nama perguruan tinggi peserta dan nama PT kita (lihat core/awarding.js). */
export const daftarPeserta = pesertaDariState;

/** Isian awarding tahun berjalan: dari state, dari penyimpanan browser, atau kosong. */
function isianSekarang(s) {
  if (s.awarding) return s.awarding;
  const tersimpan = s.contoh ? null : muatIsian(tahunDataset(s));
  const i = tersimpan || isianKosong(KELAS_AWAL);
  setel('awarding', i);
  return i;
}

// Isian terakhir yang ditulis halaman ini sendiri; perubahan lain (data contoh, impor di Unggah) menggambar ulang halaman.
let terakhir = null;
let lepas = null;

/** Simpan isian ke state dan (bila bukan data contoh) ke browser. */
function simpan(isian) {
  const s = ambil();
  terakhir = isian;
  setel('awarding', isian);
  if (!s.contoh) simpanIsian(tahunDataset(s), isian);
}

export function render(wadah) {
  lepas?.();
  const s0 = ambil();
  terakhir = isianSekarang(s0);
  // wadah #isi dipakai bersama semua halaman: berhenti bila elemen halaman ini sudah tidak tampil
  let tanda = null;
  lepas = langgan((s) => {
    if (!tanda?.isConnected) { lepas?.(); lepas = null; return; }
    if (s.awarding !== terakhir) render(wadah);
  });
  const { daftar, kita } = daftarPeserta(ambil());
  const idList = 'aw-daftar-pt';
  const datalist = el('datalist', { id: idList }, daftar.map((n) => el('option', { value: n })));
  const ringkas = el('div', {});
  const peringkat = el('div', {});
  const form = el('div', {});
  let pesan = null;

  const timKitaPilihan = (bidang) => judulPT(ambil(), 'pimnas').filter((j) => j.bidang === bidang);

  function gambarRingkas() {
    const isian = ambil().awarding;
    const m = medaliKita(isian, kita, daftar);
    const r = skorAwarding(isian, daftar);
    const pk = r.find((x) => x.pt === normPT(kita, daftar)?.nama);
    ringkas.replaceChildren(
      el('div', { class: 'kartu-baris' },
        kartu('Skor PT kita', angka(m.skor), pk ? `Peringkat ${pk.peringkat} dari ${r.length} PT bermedali` : kita || 'Kode PT kita belum dikenal', { ikon: 'pimnas', kelas: m.skor > 0 ? 'emas' : '' }),
        kartu('Emas presentasi', m.presentasi.emas, `Perak ${m.presentasi.perak}, Perunggu ${m.presentasi.perunggu}`, { ikon: 'pimnas' }),
        kartu('Emas poster', m.poster.emas, `Perak ${m.poster.perak}, Perunggu ${m.poster.perunggu}`, { ikon: 'pimnas' }),
        kartu('Favorit', m.presentasi.favorit + m.poster.favorit, 'Dicatat, tidak masuk skor', { ikon: 'penghargaan' })));
    const atas = r.slice(0, 15);
    peringkat.replaceChildren(
      r.length ? grafik({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
        xAxis: { type: 'category', data: atas.map((x) => x.pt), axisLabel: { interval: 0, rotate: 35, width: 140, overflow: 'truncate' } },
        yAxis: { type: 'value' },
        series: [{ type: 'bar', data: atas.map((x) => ({ value: Math.round(x.skor * 100) / 100, itemStyle: { color: x === pk ? WARNA.emas : WARNA.kesatria } })), label: { show: true, position: 'top' } }],
      }, { namaUnduh: 'peringkat-awarding-pimnas', label: 'Peringkat perguruan tinggi awarding PIMNAS', tinggi: 380 }) : el('p', { class: 'kosong' }, 'Belum ada medali yang diisi.'),
      el('div', { id: 'tabel-peringkat-aw' }, tabel([
        { kunci: 'peringkat', label: 'Peringkat' }, { kunci: 'pt', label: 'Perguruan tinggi' },
        { kunci: 'emasPresentasi', label: 'Emas presentasi' }, { kunci: 'perakPresentasi', label: 'Perak presentasi' }, { kunci: 'perungguPresentasi', label: 'Perunggu presentasi' },
        { kunci: 'emasPoster', label: 'Emas poster' }, { kunci: 'perakPoster', label: 'Perak poster' }, { kunci: 'perungguPoster', label: 'Perunggu poster' },
        { kunci: 'favorit', label: 'Favorit' }, { kunci: 'skorTeks', label: 'Skor' }, { kunci: 'catatan', label: 'Catatan' },
      ], r.map((x) => ({ ...x, skorTeks: angka(x.skor), catatan: x.dikenal || !daftar.length ? '' : 'nama tidak ada di daftar peserta' })), { namaUnduh: 'peringkat-awarding-pimnas' })));
  }

  function barisKelas(pen, bid, k) {
    const isian = ambil().awarding;
    const e = isian.entri[kunciEntri(pen, bid, k)] || {};
    const sel = PERINGKAT.map((p) => {
      const id = `aw-${pen}-${bid}-${k}-${p}`;
      const masukan = el('input', { id, class: 'isian-pt', list: idList, value: e[p] || '', 'aria-label': `${LABEL_PEN[pen]} ${bid} kelas ${k} ${LABEL[p]}`,
        onchange: (ev) => {
          const lama = ambil().awarding.entri[kunciEntri(pen, bid, k)] || {};
          simpan(setelEntri(ambil().awarding, pen, bid, k, { ...lama, [p]: ev.target.value }));
          gambarRingkas();
          baris.replaceWith(barisKelas(pen, bid, k));
          document.getElementById(id)?.focus?.();
        } });
      const kitaDiSini = kita && normPT(e[p], daftar)?.nama === normPT(kita, daftar)?.nama;
      const pilihan = kitaDiSini ? timKitaPilihan(bid) : [];
      const pilihTim = kitaDiSini && pilihan.length ? el('select', { class: 'pilih-tim', 'aria-label': `Tim kita peraih ${LABEL[p]}`,
        onchange: (ev) => {
          const lama = ambil().awarding.entri[kunciEntri(pen, bid, k)] || {};
          simpan(setelEntri(ambil().awarding, pen, bid, k, { ...lama, timKita: { ...(lama.timKita || {}), [p]: ev.target.value } }));
        } }, el('option', { value: '' }, 'Pilih tim kita…'), pilihan.map((j) => el('option', { value: j.nim, selected: e.timKita?.[p] === j.nim ? '' : null }, j.judul))) : null;
      return el('div', { class: `sel-medali ${p}` }, el('label', { for: id, class: k > 1 ? 'kecil sr' : 'kecil' }, LABEL[p]), masukan, pilihTim);
    });
    const baris = el('div', { class: 'baris-kelas' }, el('div', { class: `nama-kelas${k > 1 ? ' tanpa-label' : ''}` }, `Kelas ${k}`), ...sel);
    return baris;
  }

  function gambarForm() {
    const isian = ambil().awarding;
    form.replaceChildren(...PENILAIAN.map((pen) => el('details', { class: 'penilaian', open: '' },
      el('summary', {}, `${LABEL_PEN[pen]} (${pen === 'presentasi' ? '80%' : '20%'} skor)`),
      ...Object.entries(isian.kelas).filter(([, n]) => n > 0).map(([bid, n]) => el('div', { class: 'blok-bidang' },
        el('h4', {}, NAMA_BIDANG[bid] || bid),
        ...Array.from({ length: n }, (_, i) => barisKelas(pen, bid, i + 1)))))));
  }

  const pengaturan = () => {
    const isian = ambil().awarding;
    return el('div', { class: 'baris-saring' }, Object.keys({ ...KELAS_AWAL, ...isian.kelas }).map((bid) => el('label', { class: 'isian-saring', for: `aw-kelas-${bid}` },
      `${bid} `, el('input', { id: `aw-kelas-${bid}`, type: 'number', min: '0', max: '20', value: String(isian.kelas[bid] ?? 0),
        onchange: (ev) => { simpan(setelJumlahKelas(ambil().awarding, bid, ev.target.value)); gambarForm(); } }))));
  };

  const pesanEl = el('div', {});
  const tulisPesan = (p) => { pesan = p; pesanEl.replaceChildren(pesan ? el('ul', { class: 'pesan' }, el('li', { class: pesan.jenis }, pesan.teks)) : ''); };
  const inputImpor = el('input', { type: 'file', accept: '.xlsx,.xls', id: 'aw-impor', class: 'tersembunyi',
    onchange: async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      const i = dariTemplateExcel(await bacaFile(f));
      if (!i) { tulisPesan({ jenis: 'galat', teks: `"${f.name}" tidak berisi sheet "Awarding" berbentuk template.` }); return; }
      if (Object.keys(ambil().awarding.entri).length && !globalThis.confirm('Isian awarding yang ada akan diganti isi berkas ini. Lanjutkan?')) return;
      simpan(i); gambarForm(); gambarRingkas();
      tulisPesan({ jenis: 'ok', teks: `"${f.name}" dimuat: ${Object.keys(i.entri).length} kelas terisi.` });
    } });

  isi(wadah,
    judulHalaman('Awarding PIMNAS', 'Isi peraih medali setiap kelas saat pengumuman; peringkat perguruan tinggi diperbarui langsung.',
      el('button', { class: 'tombol garis', type: 'button', onclick: () => unduhSheet(`Awarding PIMNAS ${tahunDataset(ambil())}`, keSheetAwarding(ambil().awarding, daftar)) }, ikon('unggah'), 'Unduh Excel'),
      el('label', { class: 'tombol garis', for: 'aw-impor' }, 'Impor template Excel'), inputImpor),
    pesanEl,
    el('p', { class: 'catatan' }, `Skor PT = 0,8 × (3·Emas + 2·Perak + 1·Perunggu) presentasi + 0,2 × (3·Emas + 2·Perak + 1·Perunggu) poster. Favorit dicatat, tidak masuk skor. `,
      ambil().contoh ? 'Data contoh: isian tidak disimpan.' : 'Isian tersimpan otomatis di browser ini, per tahun.',
      daftar.length ? '' : ' Unggah PDF peserta PIMNAS supaya nama perguruan tinggi bisa dipilih dari daftar.'),
    datalist,
    ringkas,
    bagian('Peringkat perguruan tinggi', 'pimnas', peringkat),
    bagian('Isian per kelas', 'penghargaan', form),
    bagian('Jumlah kelas per bidang', 'saring', el('p', { class: 'kecil' }, 'Bawaan PIMNAS 38. Mengubah jumlah kelas tidak menghapus isian kelas lain.'), pengaturan(),
      el('button', { class: 'tombol bahaya', type: 'button', onclick: () => {
        if (!globalThis.confirm('Kosongkan semua isian awarding tahun ini? Tindakan ini tidak bisa dibatalkan.')) return;
        const i = isianKosong(ambil().awarding.kelas);
        simpan(i);
        if (!ambil().contoh) hapusIsian(tahunDataset(ambil()));
        gambarForm(); gambarRingkas();
      } }, 'Kosongkan isian awarding')));
  gambarRingkas();
  gambarForm();
  tanda = wadah.firstElementChild;
}
