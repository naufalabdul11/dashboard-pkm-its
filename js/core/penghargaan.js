// Penghargaan Liga PKM ITS (Panduan Liga PKM ITS 2025 §3.3–3.4; rumus panduan — keputusan pemilik 12 Des 2026).
// Fungsi murni: bahanPenghargaan() mengumpulkan bahan dari state, enam fungsi kategori menghitung peringkat.
import { BIDANG } from './bidang.js';
import { normJudul } from './teks.js';
import { departemenDariNrp } from './rujukan.js';
import { TIDAK_DIKENAL } from './agregasi.js';
import { RUJUKAN } from '../data/rujukan.js';

const SKEMA_PENDANAAN = BIDANG.filter((b) => b.skemaPendanaan).map((b) => b.kode);
const SEMUA_SKEMA = BIDANG.map((b) => b.kode);
export const BOBOT_TERPROGRESIF = [15, 20, 20, 10, 10, 25];

/** Peringkat kompetisi (1, 2, 2, 4) dari daftar yang sudah diurutkan; `sama(a, b)` menentukan seri. */
function beriPeringkat(urut, sama) {
  return urut.map((x, i) => ({ ...x, peringkat: i > 0 && sama(urut[i - 1], x) ? null : i + 1 }))
    .map((x, i, arr) => { if (x.peringkat === null) x.peringkat = arr[i - 1].peringkat; return x; });
}
function hitungPer(daftar, kunci) {
  const m = new Map();
  for (const x of daftar) {
    const k = kunci(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}
const tanpaTakDikenal = (daftar, label, pengecualian) => daftar.filter((t) => {
  if (t.hmd && t.hmd !== TIDAK_DIKENAL) return true;
  pengecualian.push(`${label} "${t.judul ?? '(tanpa judul)'}": HMD ketua tidak dikenal.`);
  return false;
});
const urutNama = (a, b) => a.hmd.localeCompare(b.hmd, 'id');

// "Mendapat pendanaan" = didanai skema pendanaan + skema insentif (praktik penetapan Liga 2025; docs/aturan-2025.md (i)).
const mendapatDana = (B) => [...B.didanai.map((t) => ({ ...t, insentif: false })), ...B.insentif.map((t) => ({ ...t, insentif: true }))];

/** 1. Juara Umum: jumlah tim mendapat pendanaan per HMD (afiliasi ketua); seri dipecah akumulasi nilai Liga. */
export function juaraUmum(B) {
  const pengecualian = [];
  const per = hitungPer(tanpaTakDikenal(mendapatDana(B), 'Tim', pengecualian), (t) => t.hmd);
  for (const [hmd, ts] of per) {
    const tanpa = ts.filter((t) => typeof t.nilaiLiga !== 'number').length;
    if (tanpa) pengecualian.push(`${hmd}: ${tanpa} tim tanpa nilai Liga (tidak cocok ke tim Liga atau belum dinilai) — akumulasi nilai untuk pemecah seri tidak lengkap.`);
  }
  const baris = [...per].map(([hmd, ts]) => ({ hmd, nilai: ts.length,
    rincian: { tim: ts.length, insentif: ts.filter((t) => t.insentif).length, akumulasiNilai: ts.reduce((s, t) => s + (t.nilaiLiga ?? 0), 0) } }));
  baris.sort((a, b) => b.nilai - a.nilai || b.rincian.akumulasiNilai - a.rincian.akumulasiNilai || urutNama(a, b));
  return { peringkat: beriPeringkat(baris, (a, b) => a.nilai === b.nilai && a.rincian.akumulasiNilai === b.rincian.akumulasiNilai), pengecualian };
}

/** 2. HMD tim terbanyak didanai tiap skema (8 skema pendanaan). */
export function terbanyakPerSkema(B) {
  const pengecualian = [];
  const tidakDikenal = B.didanai.filter((t) => !t.hmd || t.hmd === TIDAK_DIKENAL);
  const didanai = tanpaTakDikenal(B.didanai, 'Tim didanai', pengecualian);
  return Object.fromEntries(SKEMA_PENDANAAN.map((sk) => {
    const per = hitungPer(didanai.filter((t) => t.bidang === sk), (t) => t.hmd);
    const baris = [...per].map(([hmd, ts]) => ({ hmd, nilai: ts.length, rincian: { tim: ts.length } }));
    baris.sort((a, b) => b.nilai - a.nilai || urutNama(a, b));
    // catatan (HMD tak dikenal) hanya untuk skema timnya, tidak diulang di tiap skema
    return [sk, { peringkat: beriPeringkat(baris, (a, b) => a.nilai === b.nilai), pengecualian: pengecualian.filter((_, i) => tidakDikenal[i]?.bidang === sk) }];
  }));
}

/** 3. HMD dengan mahasiswa terbanyak mendapat pendanaan: tiap anggota dihitung ke HMD departemennya (dari NRP). */
export function mahasiswaTerbanyak(B) {
  const pengecualian = [];
  const per = new Map();
  const hanyaKetua = mendapatDana(B).filter((t) => t.anggota?.length === 1).length;
  if (hanyaKetua) pengecualian.push(`${hanyaKetua} tim hanya diketahui ketuanya (Perangkingan/Data Tim ringkas tanpa Laporan Review); anggota lain tidak terhitung. Unggah Laporan Review untuk anggota lengkap.`);
  for (const t of mendapatDana(B)) {
    if (!t.anggota?.length) { pengecualian.push(`Tim "${t.judul}": susunan anggota tidak diketahui (tidak cocok ke tim Liga).`); continue; }
    for (const nrp of new Set(t.anggota)) {
      const hmd = departemenDariNrp(nrp)?.hmd;
      if (!hmd) { pengecualian.push(`Mahasiswa dengan kode NRP ${String(nrp).slice(0, 4)} tidak dikenal (tim "${t.judul}").`); continue; }
      per.set(hmd, (per.get(hmd) ?? 0) + 1);
    }
  }
  const baris = [...per].map(([hmd, n]) => ({ hmd, nilai: n, rincian: { mahasiswa: n } }));
  baris.sort((a, b) => b.nilai - a.nilai || urutNama(a, b));
  return { peringkat: beriPeringkat(baris, (a, b) => a.nilai === b.nilai), pengecualian };
}

/** Rumus HMD Terkontributif (Panduan Gambar 3.1): [0,4 × kuantitas/kuantitas tertinggi + 0,6 × kualitas] × 100. */
export function skorTerkontributif({ proposal, mahasiswa, totalNilai, proposalBernilai = proposal, kuantitasTertinggi }) {
  const kuantitas = proposal / mahasiswa;
  const kualitas = proposalBernilai > 0 ? totalNilai / (700 * proposalBernilai) : 0;
  return { kuantitas, kualitas, skor: (0.4 * (kuantitas / kuantitasTertinggi) + 0.6 * kualitas) * 100 };
}

/** 4. HMD Terkontributif: satu ranking gabungan dari proposal ber-akun Simbelmawa. */
export function terkontributif(B) {
  const pengecualian = [];
  if (B.sumberAkun === 'calonAkun') pengecualian.push('Tempelan daftar usulan Simbelmawa belum ada; proposal ber-akun diambil dari calon akun yang cocok.');
  const per = hitungPer(tanpaTakDikenal(B.akun, 'Proposal ber-akun', pengecualian), (t) => t.hmd);
  const dasar = [];
  for (const [hmd, ts] of per) {
    const mahasiswa = B.dataHmd?.[hmd]?.mahasiswa;
    if (!(mahasiswa > 0)) { pengecualian.push(`${hmd}: jumlah mahasiswa aktif belum diisi atau 0 — data belum lengkap.`); continue; }
    const bernilai = ts.filter((t) => typeof t.nilai === 'number');
    if (bernilai.length < ts.length) pengecualian.push(`${hmd}: ${ts.length - bernilai.length} proposal ber-akun tanpa nilai Liga tidak masuk skor kualitas.`);
    dasar.push({ hmd, proposal: ts.length, mahasiswa, proposalBernilai: bernilai.length, totalNilai: bernilai.reduce((s, t) => s + t.nilai, 0) });
  }
  const kuantitasTertinggi = Math.max(0, ...dasar.map((x) => x.proposal / x.mahasiswa));
  const baris = dasar.map((x) => {
    const r = skorTerkontributif({ ...x, kuantitasTertinggi });
    return { hmd: x.hmd, nilai: r.skor, rincian: { ...x, kuantitasTertinggi, kuantitas: r.kuantitas, kuantitasRelatif: r.kuantitas / kuantitasTertinggi, kualitas: r.kualitas } };
  });
  baris.sort((a, b) => b.nilai - a.nilai || urutNama(a, b));
  return { peringkat: beriPeringkat(baris, (a, b) => Math.abs(a.nilai - b.nilai) < 1e-9), pengecualian };
}

/** 5. HMD Terprogresif: Σ bobot × capaian (0–1), bobot 15/20/20/10/10/25. */
export function terprogresif(B) {
  const pengecualian = [];
  if (B.anggotaTerbatas) pengecualian.push(`${B.anggotaTerbatas} tim Liga hanya diketahui ketuanya (tanpa Laporan Review): poin 4 (mahasiswa ikut Liga) terhitung lebih kecil. Unggah Laporan Review untuk anggota lengkap.`);
  const liga = hitungPer(B.timLiga, (t) => t.hmd);
  const akun = hitungPer(B.akun, (t) => t.hmd);
  const baris = [];
  for (const [hmd, d] of Object.entries(B.dataHmd || {})) {
    const kosong = ['poin1', 'poin2', 'mahasiswa', 'pengurus', 'pengurusIkut', 'database'].filter((k) => d[k] === null || d[k] === undefined);
    const nLiga = liga.get(hmd)?.length ?? 0;
    if (!(d.mahasiswa > 0) || !(d.pengurus > 0)) kosong.push(...['mahasiswa', 'pengurus'].filter((k) => !(d[k] > 0) && !kosong.includes(k)));
    if (nLiga === 0) kosong.push('proposal Liga');
    if (kosong.length) { pengecualian.push(`${hmd}: data belum lengkap (${[...new Set(kosong)].join(', ')}).`); continue; }
    const mentah = [d.poin1, d.poin2, (akun.get(hmd)?.length ?? 0) / nLiga, (B.mhsLiga[hmd] ?? 0) / d.mahasiswa, d.pengurusIkut / d.pengurus, d.database ? 1 : 0];
    const label = ['poin 1', 'poin 2', 'poin 3', 'poin 4', 'poin 5', 'poin 6'];
    const capaian = mentah.map((c, i) => {
      if (c > 1) { pengecualian.push(`${hmd}: capaian ${label[i]} = ${Math.round(c * 100) / 100} lebih dari 1, dibatasi menjadi 1 (periksa datanya).`); return 1; }
      return Math.max(0, c);
    });
    const nilaiPoin = capaian.map((c, i) => c * BOBOT_TERPROGRESIF[i]);
    baris.push({ hmd, nilai: nilaiPoin.reduce((s, x) => s + x, 0), rincian: { capaian, nilaiPoin, proposalLiga: nLiga, proposalAkun: akun.get(hmd)?.length ?? 0, mahasiswaLiga: B.mhsLiga[hmd] ?? 0 } });
  }
  baris.sort((a, b) => b.nilai - a.nilai || urutNama(a, b));
  return { peringkat: beriPeringkat(baris, (a, b) => Math.abs(a.nilai - b.nilai) < 1e-9), pengecualian };
}

/** 6. Medali per skema: tim didanai + insentif, total = nilai Liga + nilai penilai nasional. */
export function medali(B) {
  const semua = [...B.didanai, ...B.insentif];
  return Object.fromEntries(SEMUA_SKEMA.map((sk) => {
    const pengecualian = [];
    const baris = [];
    for (const t of semua.filter((x) => x.bidang === sk)) {
      if (typeof t.nilaiNasional !== 'number' || typeof t.nilaiLiga !== 'number') {
        pengecualian.push(`"${t.judul}": ${typeof t.nilaiLiga !== 'number' ? 'nilai Liga' : 'nilai penilai nasional'} tidak ada.`);
        continue;
      }
      baris.push({ tim: t, hmd: t.hmd, nilai: t.nilaiLiga + t.nilaiNasional, rincian: { nilaiLiga: t.nilaiLiga, nilaiNasional: t.nilaiNasional } });
    }
    baris.sort((a, b) => b.nilai - a.nilai || a.tim.judul.localeCompare(b.tim.judul, 'id'));
    return [sk, { peringkat: beriPeringkat(baris, (a, b) => a.nilai === b.nilai), pengecualian }];
  }));
}

/**
 * Kumpulkan bahan penghargaan dari state dan turunan(s).
 * @param {object} s state (dataHmd, penilaian, calonAkun)
 * @param {{tim: object[], cocok: object|null, hasil: {didanai, insentif, simbelmawa}}} d keluaran turunan(s)
 * @param {{nilaiNasional?: Map<string, number>}} opsi nilai nasional per NIM (menggantikan PDF Hasil Penilaian)
 */
export function bahanPenghargaan(s, d, opsi = {}) {
  const perId = new Map((d.tim || []).map((t) => [t.id, t]));
  const nilaiLiga = (t) => (typeof t?.review?.nilaiRata === 'number' && t.review.nilaiRata > 0 ? t.review.nilaiRata : null);
  const nn = opsi.nilaiNasional ?? new Map((s.penilaian?.proposal || []).filter((p) => typeof p.totalNilai === 'number').map((p) => [p.nim, p.totalNilai]));
  const nnJudul = new Map((s.penilaian?.proposal || []).filter((p) => typeof p.totalNilai === 'number').map((p) => [normJudul(p.judul), p.totalNilai]));
  const dariPdf = (h) => {
    if (!h) return [];
    const semua = [...h.cocok.map((x) => ({ item: x.item, tim: perId.get(x.tim.id) || null })), ...h.takCocok.map((item) => ({ item, tim: null }))];
    return semua.map(({ item, tim }) => ({
      judul: item.judul ?? tim?.judul ?? '', bidang: item.bidang ?? tim?.bidang ?? null,
      hmd: departemenDariNrp(item.nim)?.hmd ?? tim?.hmd ?? TIDAK_DIKENAL,
      nilaiLiga: nilaiLiga(tim), anggota: (tim?.anggota ?? tim?.review?.anggota)?.length ? (tim.anggota ?? tim.review.anggota).map((a) => a.nrp).filter(Boolean) : null,
      nilaiNasional: nn.get(item.nim) ?? (item.judul ? nnJudul.get(normJudul(item.judul)) : undefined) ?? null,
    }));
  };
  let akun = [];
  let sumberAkun = null;
  if (d.hasil?.simbelmawa) {
    sumberAkun = 'simbelmawa';
    const h = d.hasil.simbelmawa;
    akun = [...h.cocok.map((x) => { const t = perId.get(x.tim.id); return { hmd: t?.hmd ?? departemenDariNrp(x.item.nim)?.hmd ?? TIDAK_DIKENAL, nilai: nilaiLiga(t) }; }),
      ...h.takCocok.map((item) => ({ hmd: departemenDariNrp(item.nim)?.hmd ?? TIDAK_DIKENAL, nilai: null }))];
  } else if (d.cocok) {
    sumberAkun = 'calonAkun';
    akun = d.cocok.cocok.map((x) => { const t = perId.get(x.tim.id); return { hmd: t?.hmd ?? TIDAK_DIKENAL, nilai: nilaiLiga(t) }; });
  }
  const mhsLiga = {};
  const sudah = new Set();
  for (const t of d.tim || []) {
    for (const a of t.anggota ?? t.review?.anggota ?? []) {
      if (!a.nrp || sudah.has(a.nrp)) continue;
      sudah.add(a.nrp);
      const hmd = departemenDariNrp(a.nrp)?.hmd;
      if (hmd) mhsLiga[hmd] = (mhsLiga[hmd] ?? 0) + 1;
    }
  }
  return {
    hmd: [...new Set(RUJUKAN.map((r) => r.hmd))],
    timLiga: (d.tim || []).map((t) => ({ hmd: t.hmd, bidang: t.bidang, nilai: nilaiLiga(t) })),
    mhsLiga, akun, sumberAkun,
    anggotaTerbatas: (d.tim || []).filter((t) => (t.anggota ?? t.review?.anggota ?? []).length === 1).length,
    didanai: dariPdf(d.hasil?.didanai), insentif: dariPdf(d.hasil?.insentif),
    dataHmd: s.dataHmd?.hmd ?? null,
  };
}
