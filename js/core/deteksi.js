// Mengenali jenis sheet dari baris header-nya, bukan dari nama file.
import { normTeks } from './teks.js';

// Jenis tingkat workbook (dikenali dari nama/isi sheet, bukan header): arsip dashboard dan database manual KSN.
export const JENIS_WORKBOOK = {
  arsip: { label: 'Arsip dashboard (Excel bertabel)' },
  riwayatKsn: { label: 'Database manual KSN (Pendanaan/PIMNAS per tahun)' },
  awarding: { label: 'Rekap awarding PIMNAS (template KSN)' },
  prestasiPimnas: { label: 'Rekap prestasi kontingen PIMNAS' },
};
const POLA_RIWAYAT = /^(Pendanaan|PIMNAS)\s+\d{4}$/;

export const JENIS = {
  dataTim: { label: 'Data Tim (SIM Puspresnas)', wajib: ['ID Tim', 'Judul Luaran', 'Bidang Kompetisi'] },
  review: { label: 'Laporan Review (SIM Puspresnas)', wajib: ['Tim/Judul', 'Review Dosen', 'Nilai Rata-rata'] },
  perangkingan: { label: 'Perangkingan (SIM Puspresnas)', wajib: ['ID Tim', 'Nilai Rata-rata', 'Reviewer Dosen 1', 'Nilai Dosen 1'] },
  // setelah 'review': header Laporan Review juga memuat semua kolom ini (+ Review Dosen)
  dataTimRingkas: { label: 'Data Tim ringkas (SIM Puspresnas)', wajib: ['Tim/Judul', 'Status Upload', 'Mahasiswa', 'Dosen', 'ID Tim'] },
  calonAkun: { label: 'Pengumuman calon akun Simbelmawa (ITS)', wajib: ['Bidang PKM', 'Judul PKM', 'Nama Ketua', 'Departemen Ketua'] },
  dataHmdTemplat: { label: 'Templat Data HMD (dashboard)', wajib: ['HMD', 'Mahasiswa aktif', 'Nilai poin 1 (0-1)'] },
  dataHmdForm: { label: 'Form Data HMD (Google Form)', wajib: ['Nama HMD', 'Total jumlah mahasiswa aktif departemen'] },
};

const BATAS_BARIS_HEADER = 15;

/** Indeks baris header (0-based) yang memuat semua label wajib, atau -1. */
export function cariBarisHeader(baris, wajib) {
  const n = Math.min(baris.length, BATAS_BARIS_HEADER);
  for (let i = 0; i < n; i++) {
    const sel = new Set((baris[i] || []).map(normTeks));
    if (wajib.every((w) => sel.has(w))) return i;
  }
  return -1;
}

/** Jenis sebuah sheet: 'dataTim' | 'review' | null. */
export function jenisSheet(baris) {
  for (const [jenis, { wajib }] of Object.entries(JENIS)) {
    if (cariBarisHeader(baris || [], wajib) >= 0) return jenis;
  }
  return null;
}

/**
 * @param {{[nama: string]: any[][]}} sheets
 * @returns {{jenis: 'dataTim'|'review'|null, sheet: string|null, peringatan: string[]}}
 */
export function deteksiWorkbook(sheets) {
  const meta = sheets?.meta;
  if (meta && (meta || []).some((r) => r && normTeks(r[0]) === 'skema')) return { jenis: 'arsip', sheet: 'meta', peringatan: [] };
  if (Object.keys(sheets || {}).some((n) => POLA_RIWAYAT.test(normTeks(n)))) return { jenis: 'riwayatKsn', sheet: null, peringatan: [] };
  if (Object.values(sheets || {}).some((aoa) => (aoa || []).slice(0, 5).some((r) => (r || []).some((c) => normTeks(c) === 'Bidang dan Kelas') && (r || []).some((c) => normTeks(c) === 'Juara')))) {
    return { jenis: 'prestasiPimnas', sheet: null, peringatan: [] };
  }
  const aw = sheets?.Awarding;
  if (aw && aw.slice(0, 10).some((r) => (r || []).some((c) => normTeks(c) === 'Penilaian') && (r || []).some((c) => normTeks(c).toUpperCase() === 'EMAS'))) {
    return { jenis: 'awarding', sheet: 'Awarding', peringatan: [] };
  }
  let hasil = { jenis: null, sheet: null, peringatan: [] };
  const takDikenal = [];
  for (const [nama, baris] of Object.entries(sheets || {})) {
    const jenis = jenisSheet(baris);
    if (!jenis) { takDikenal.push(nama); continue; }
    if (!hasil.sheet) {
      hasil = { jenis, sheet: nama, peringatan: [] };
    } else {
      hasil.peringatan.push(`Sheet "${nama}" juga berformat ${JENIS[jenis].label} dan diabaikan; yang dipakai sheet "${hasil.sheet}".`);
    }
  }
  // Pengumuman calon akun sering memuat lampiran lain; sebutkan supaya pengguna tahu.
  if (hasil.jenis === 'calonAkun') takDikenal.forEach((n) => hasil.peringatan.push(`Sheet "${n}" tidak dikenali dan diabaikan.`));
  return hasil;
}
