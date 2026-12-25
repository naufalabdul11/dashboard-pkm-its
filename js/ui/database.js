// Halaman Database: semua tim dari semua tahun di database, dengan saringan dan unduhan Excel hasil saringan.
import { ambil, setel } from '../state.js';
import { el, isi, judulHalaman, bagian, kartu, tabel, ajakan } from './komponen.js';
import { saringTim, tahapTertinggi, TAHAP, LABEL_TAHAP } from '../core/basisData.js';
import { BIDANG } from '../core/bidang.js';
import { namaFakultas } from '../core/rujukan.js';
import * as lokal from '../io/simpanLokal.js';
import { dbKeSheet } from '../core/arsip.js';
import { unduhSheet, unduhTeks } from '../io/unduh.js';
import { bangunStatistik, gabungStatistik, periksaStatistik, keModul } from '../core/statistik.js';
import { STATISTIK } from '../../data/statistik.js';
import { pesertaDariState } from '../core/awarding.js';

const NAMA_BIDANG = Object.fromEntries(BIDANG.map((b) => [b.kode, b.nama]));
const BATAS_TAMPIL = 500;
let saring = { tahun: '', bidang: '', fakultas: '', departemen: '', tahap: '', cari: '' };
let pesan = null;

const pilihan = (id, label, opsi, nilai, ubah) => el('label', { class: 'isian-saring', for: id }, label,
  el('select', { id, onchange: (e) => ubah(e.target.value) },
    el('option', { value: '' }, 'Semua'), opsi.map(([v, t]) => el('option', { value: String(v), selected: String(v) === nilai ? '' : null }, t))));

function hasil(db) {
  const f = {
    tahun: saring.tahun ? [Number(saring.tahun)] : undefined, bidang: saring.bidang ? [saring.bidang] : undefined,
    fakultas: saring.fakultas ? [saring.fakultas] : undefined, departemen: saring.departemen ? [saring.departemen] : undefined,
    tahap: saring.tahap || undefined, cari: saring.cari || undefined,
  };
  const tim = saringTim(db, f);
  const ketua = new Map();
  for (const a of db.values()) for (const g of a.anggota) if (g.urutan === 1) ketua.set(`${g.tahun}|${g.id}`, g.nama);
  const baris = tim.map((t) => ({
    tahun: String(t.tahun), id: t.id, judul: t.judul, bidang: NAMA_BIDANG[t.bidang] || t.bidang || '—', departemen: t.departemen,
    fakultas: namaFakultas(t.fakultas), ketua: ketua.get(`${t.tahun}|${t.id}`) || '—', tahap: tahapTertinggi(t),
  }));
  const kolom = [{ kunci: 'tahun', label: 'Tahun' }, { kunci: 'id', label: 'ID', ringkas: true }, { kunci: 'judul', label: 'Judul' }, { kunci: 'bidang', label: 'Bidang' },
    { kunci: 'departemen', label: 'Departemen ketua' }, { kunci: 'fakultas', label: 'Fakultas' }, { kunci: 'ketua', label: 'Ketua' }, { kunci: 'tahap', label: 'Tahap tertinggi' }];
  const t = tabel(kolom, baris.slice(0, BATAS_TAMPIL), { namaUnduh: 'database-pkm-tersaring', namaLembar: 'Tim' });
  // tombol Unduh Excel mengunduh SEMUA hasil saringan, bukan hanya yang tampil
  const tombolUnduh = t.querySelector('.aksi button');
  if (tombolUnduh) tombolUnduh.replaceWith(tabel(kolom, baris, { namaUnduh: 'database-pkm-tersaring', namaLembar: 'Tim' }).querySelector('.aksi button'));
  return el('div', {},
    el('p', { id: 'hasil-saring', class: 'kecil' }, `${baris.length.toLocaleString('id-ID')} tim cocok dengan saringan.`,
      baris.length > BATAS_TAMPIL ? ` Yang tampil ${BATAS_TAMPIL} pertama; Unduh Excel memuat semuanya.` : ''),
    el('div', { id: 'tabel-database' }, t));
}

function panelSimpan(db, gambar) {
  const nyala = lokal.aktif();
  const contoh = ambil().contoh;
  return bagian('Simpan di laptop ini', 'database',
    el('p', { class: 'catatan' }, 'Bila dinyalakan, database antar-tahun disimpan di browser laptop ini (IndexedDB) dan dimuat lagi saat dashboard dibuka. ',
      'Data tidak dikirim ke mana pun. Jangan nyalakan di komputer bersama.'),
    el('label', { class: 'baris-isian', for: 'sakelar-simpan' },
      el('input', { type: 'checkbox', id: 'sakelar-simpan', checked: nyala ? '' : null, disabled: contoh ? '' : null,
        onchange: async (e) => {
          if (e.target.checked) {
            // gabungkan dulu dengan yang sudah tersimpan (tahun di memori menang), lalu simpan
            const tersimpan = (await lokal.muat()) || new Map();
            const gabung = new Map([...tersimpan, ...(ambil().basisData || new Map())].sort((a, b) => a[0] - b[0]));
            const h = await lokal.simpan(gabung);
            lokal.setelAktif(h.ok);
            if (h.ok && gabung.size) setel('basisData', gabung);
            pesan = h.ok ? { jenis: 'ok', teks: `Database (${gabung.size} tahun) disimpan di laptop ini.` } : { jenis: 'galat', teks: h.pesan };
          } else {
            lokal.setelAktif(false);
            pesan = { jenis: 'ok', teks: 'Penyimpanan di laptop dimatikan. Data yang sudah tersimpan tetap ada sampai dihapus.' };
          }
          gambar();
        } }),
      ' Simpan database di laptop ini'),
    contoh ? el('p', { class: 'kecil' }, 'Tidak tersedia selama dashboard berisi data contoh, supaya data yang tersimpan tidak tertimpa data sintetis.') : null,
    el('button', { id: 'tombol-hapus-tersimpan', class: 'tombol bahaya', type: 'button',
      onclick: async () => {
        if (!globalThis.confirm('Hapus semua data yang tersimpan di laptop ini? Database di tab ini juga dikosongkan. Tindakan ini tidak bisa dibatalkan.')) return;
        await lokal.hapusSemua();
        setel('basisData', null);
        pesan = { jenis: 'ok', teks: 'Semua data tersimpan di laptop ini sudah dihapus.' };
        gambar();
      } }, 'Hapus semua data tersimpan'),
    pesan ? el('ul', { class: 'pesan' }, el('li', { class: pesan.jenis }, pesan.teks)) : null);
}

/**
 * Bagian "Statistik untuk mahasiswa": pratinjau angka agregat, pemeriksaan privasi, dan tombol unduh data/statistik.js.
 * @param {{periksa?: Function}} opsi pemeriksa bisa diganti untuk tes
 */
export function bagianTerbit(s, opsi = {}) {
  const db = s.basisData;
  const { kita } = pesertaDariState(s);
  const stat = gabungStatistik(STATISTIK, bangunStatistik(db, { ptKita: kita, kodePT: s.kodePT, contoh: !!s.contoh }));
  const hasil = (opsi.periksa || periksaStatistik)(stat);
  const terbaru = stat.tahun[stat.tahun.length - 1];
  const angka = (v) => (v === null || v === undefined ? '—' : v.toLocaleString('id-ID'));
  const bag = bagian('Statistik untuk mahasiswa', 'banding',
    el('p', { class: 'catatan' }, 'Halaman publik "PKM ITS dalam Angka" (publik.html) hanya menampilkan angka agregat per tahun, per bidang, dan per fakultas: tanpa nama, NRP, judul, maupun departemen. Tahun yang sudah terbit tetap ikut; angka dari database ini menggantikan yang lama.'),
    s.contoh ? el('p', { class: 'peringatan' }, 'Dashboard berisi DATA CONTOH: berkas yang diterbitkan akan bertanda data contoh.') : null,
    el('p', {}, `${stat.tahun.length} tahun (${stat.tahun.map((t) => t.tahun).join(', ')}). PKM ${terbaru.tahun}: pendaftar ${angka(terbaru.tahap.pendaftar)}, didanai ${angka(terbaru.tahap.didanai)}, insentif ${angka(terbaru.tahap.insentif)}, PIMNAS ${angka(terbaru.tahap.pimnas)}.`),
    hasil.ok ? el('p', { class: 'ok' }, 'Lolos pemeriksaan privasi: hanya angka dan label yang diizinkan.')
      : el('div', {}, el('p', { class: 'galat' }, 'Tidak bisa diterbitkan: ada isi yang tidak diizinkan.'), el('ul', { class: 'pesan' }, hasil.masalah.slice(0, 10).map((m) => el('li', { class: 'galat' }, m)))),
    el('button', { id: 'tombol-terbitkan', class: 'tombol', type: 'button', disabled: hasil.ok ? null : '',
      onclick: () => unduhTeks('statistik.js', keModul(stat)) }, 'Terbitkan statistik (unduh statistik.js)'),
    el('ol', { class: 'kecil' },
      el('li', {}, 'Buka repositori dashboard di GitHub, masuk ke folder data.'),
      el('li', {}, 'Add file → Upload files → pilih statistik.js yang baru diunduh (menggantikan yang lama).'),
      el('li', {}, 'Commit changes. Halaman publik diperbarui dalam beberapa menit.')));
  bag.id = 'bagian-terbit';
  bag.statistik = stat;
  return bag;
}

export function render(wadah) {
  const gambar = () => {
    const db = ambil().basisData;
    const judul = judulHalaman('Database', 'Semua tim PKM dari setiap tahun yang dimuat, bisa disaring dan diunduh.');
    if (!db?.size) {
      isi(wadah, judul,
        ajakan('Database masih kosong. Unggah arsip tahunan atau database manual KSN, atau masukkan tahun yang sedang dimuat dari halaman Unggah Data.', '#unggah', 'Buka halaman Unggah Data'),
        panelSimpan(db, gambar));
      return;
    }
    const tahun = [...db.keys()].sort((a, b) => b - a);
    const semua = [...db.values()].flatMap((a) => a.tim);
    const bidang = [...new Set(semua.map((t) => t.bidang).filter(Boolean))].sort();
    const fakultas = [...new Set(semua.map((t) => t.fakultas).filter(Boolean))].sort();
    const departemen = [...new Set(semua.map((t) => t.departemen).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
    const wadahHasil = el('div', {}, hasil(db));
    const segarkan = () => wadahHasil.replaceChildren(hasil(db));
    const ubah = (k) => (v) => { saring = { ...saring, [k]: v }; segarkan(); };
    isi(wadah, judul,
      el('div', { class: 'kartu-baris' },
        kartu('Tahun dalam database', tahun.length, tahun.join(', '), { ikon: 'database' }),
        kartu('Tim', semua.length, 'Semua tahun, semua tahap', { ikon: 'orang' }),
        kartu('Tim PIMNAS', semua.filter((t) => t.pimnas === true).length, 'Semua tahun', { ikon: 'pimnas' })),
      el('div', { class: 'aksi-judul' },
        el('button', { id: 'tombol-unduh-db', class: 'tombol garis', type: 'button', onclick: () => unduhSheet(`Database PKM ${tahun[tahun.length - 1]}-${tahun[0]}`, dbKeSheet(db)) },
          'Unduh seluruh database (Excel)'),
        el('span', { class: 'kecil' }, ' Semua tahun dalam satu berkas, untuk diimpor ke Google Sheets KSN. Berisi data pribadi.')),
      bagian('Saring tim', 'saring',
        el('div', { class: 'baris-saring' },
          pilihan('saring-tahun', 'Tahun ', tahun.map((t) => [t, String(t)]), saring.tahun, ubah('tahun')),
          pilihan('saring-bidang', 'Bidang ', bidang.map((b) => [b, NAMA_BIDANG[b] || b]), saring.bidang, ubah('bidang')),
          pilihan('saring-fakultas', 'Fakultas ', fakultas.map((f) => [f, namaFakultas(f)]), saring.fakultas, ubah('fakultas')),
          pilihan('saring-departemen', 'Departemen ketua ', departemen.map((d) => [d, d]), saring.departemen, ubah('departemen')),
          pilihan('saring-tahap', 'Mencapai tahap ', TAHAP.map((t) => [t, LABEL_TAHAP[t]]), saring.tahap, ubah('tahap')),
          el('label', { class: 'isian-saring', for: 'saring-cari' }, 'Cari ',
            el('input', { id: 'saring-cari', type: 'search', value: saring.cari, placeholder: 'Judul, ID, atau nama anggota', oninput: (e) => ubah('cari')(e.target.value) }))),
        wadahHasil),
      bagianTerbit(ambil()),
      panelSimpan(db, gambar));
  };
  gambar();
}
