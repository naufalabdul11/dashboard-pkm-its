// Membaca isi clipboard (tabel yang disalin dari Simbelmawa) menjadi baris tabel.
// HTML didahulukan karena sel bermultibaris (mis. "NAMA - NIM" + prodi) tetap utuh; teks biasa sebagai cadangan.
// HTML hanya diurai dengan DOMParser (dokumen terpisah, skrip tidak dijalankan) dan tidak pernah disisipkan ke halaman.

const LABEL = ['No.', 'No', 'Pengusul', 'Judul', 'Isian identitas', 'Bidang', 'Status Submit', 'Validasi dosen', 'Validasi pimpinan',
  'Skema', 'Laporan Kemajuan', 'Laporan Akhir', 'Validasi Dosen Pendamping', 'Aksi',
  // tabel Simbelmawa 2026: Rekap Tahapan, Pelaksanaan, Registrasi PIMNAS
  'Usulan', 'Isian Identitas', 'Unggah Proposal', 'Validasi Dosen', 'Validasi Pimpinan', 'Pendanaan', 'Persentase Capaian', 'Sisa Dana',
  'Waktu Kegiatan (menit)', 'Keanggotaan', 'Kehadiran', 'Pendamping'].map((s) => s.toLowerCase());
export const TANDA_ADA = '✓';
export const TANDA_IKON_LAIN = '?';
const IKON_CENTANG = /fa-check-circle|fa-circle-check|fa-check\b/;
const IKON_ABAIKAN = /fa-file-pdf|fa-ellipsis|fa-download|fa-eye/;
const BLOK = new Set(['DIV', 'P', 'LI', 'UL', 'OL', 'SECTION', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TR']);

const rapi = (s) => s.split('\n').map((x) => x.replace(/[ \t ]+/g, ' ').trim()).filter(Boolean).join('\n');
const tampakHeader = (sel) => sel.filter((c) => LABEL.includes(c.trim().toLowerCase())).length >= 3;
// Awal baris tim: nomor 1-4 digit bertitik ("1."), atau tanpa titik bila berurutan dari tim sebelumnya.
// NIM (>= 8 digit) atau angka tahun di judul yang terbungkus tidak memulai tim baru.
function awalTim(c, nomorTerakhir) {
  const m = (c || '').trim().match(/^(\d{1,4})(\.?)$/);
  if (!m) return false;
  return m[2] === '.' || nomorTerakhir === null || Number(m[1]) === nomorTerakhir + 1;
}

function teksSel(el) {
  let s = '';
  const jalan = (n) => {
    if (n.nodeType === 3) { s += n.nodeValue; return; }
    if (n.nodeType !== 1) return;
    if (n.tagName === 'BR') { s += '\n'; return; }
    // status berupa ikon (Pelaporan Kegiatan): centang = ada
    const tag = n.tagName.toLowerCase();
    if (tag === 'svg' || (tag === 'i' && /\bfa/.test(n.getAttribute('class') || ''))) {
      const kelas = n.getAttribute('class') || '';
      if (IKON_CENTANG.test(kelas)) s += TANDA_ADA;
      else if (!IKON_ABAIKAN.test(kelas)) s += TANDA_IKON_LAIN; // ikon lain: status tidak bisa dipastikan
      return;
    }
    if (n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    const blok = BLOK.has(n.tagName);
    if (blok) s += '\n';
    n.childNodes.forEach(jalan);
    if (blok) s += '\n';
  };
  el.childNodes.forEach(jalan);
  return rapi(s);
}

function dariHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const tabel = [...doc.querySelectorAll('table')].find((t) => t.querySelector('td'));
  if (!tabel) return null;
  let kolom = null;
  const baris = [];
  for (const tr of tabel.querySelectorAll('tr')) {
    const sel = [...tr.children].filter((c) => c.tagName === 'TD' || c.tagName === 'TH');
    const isi = sel.map(teksSel);
    if (!isi.some(Boolean)) continue;
    const semuaTh = sel.every((c) => c.tagName === 'TH');
    if (!kolom && !baris.length && (semuaTh || tampakHeader(isi))) { kolom = isi; continue; }
    if (semuaTh || tampakHeader(isi)) continue; // header berulang
    baris.push(isi);
  }
  return { kolom, baris };
}

function dariTeks(teks) {
  const garis = String(teks || '').split(/\r?\n/);
  let kolom = null;
  const baris = [];
  let kini = null;
  let nomorTerakhir = null;
  for (const g of garis) {
    if (!g.trim()) continue;
    const sel = g.split('\t').map((c) => c.trim());
    if (!kolom && !baris.length && tampakHeader(sel)) { kolom = sel; continue; }
    if (awalTim(sel[0], nomorTerakhir)) {
      nomorTerakhir = Number(sel[0].replace('.', ''));
      kini = sel;
      baris.push(kini);
    } else if (kini) {
      // lanjutan sel bermultibaris: sel pertama menyambung sel terakhir, sisanya mengisi kolom berikutnya
      const [pertama, ...sisa] = sel;
      if (pertama) kini[kini.length - 1] = kini[kini.length - 1] ? `${kini[kini.length - 1]}\n${pertama}` : pertama;
      kini.push(...sisa);
    }
  }
  return { kolom, baris: baris.map((b) => b.map(rapi)) };
}

/** @returns {{kolom: string[]|null, baris: string[][]}} */
export function bacaTempelan({ html, teks } = {}) {
  if (html && /<table/i.test(html)) {
    const h = dariHtml(html);
    if (h && h.baris.length) return { ...h, sumber: 'html' };
  }
  return teks ? { ...dariTeks(teks), sumber: 'teks' } : { kolom: null, baris: [], sumber: null };
}
