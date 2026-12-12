// Sepuluh bidang PKM dan penyeragaman nama bidang dari berbagai sumber
// (SIM Puspresnas, Simbelmawa, PDF Kemdiktisaintek, olahan manual).
import { normTeks } from './teks.js';

export const BIDANG = [
  { kode: 'RE', nama: 'PKM Riset Eksakta', skemaPendanaan: true, kunci: ['riset eksakta'] },
  { kode: 'RSH', nama: 'PKM Riset Sosial Humaniora', skemaPendanaan: true, kunci: ['riset sosial humaniora'] },
  { kode: 'K', nama: 'PKM Kewirausahaan', skemaPendanaan: true, kunci: ['kewirausahaan'] },
  { kode: 'PM', nama: 'PKM Pengabdian kepada Masyarakat', skemaPendanaan: true, kunci: ['pengabdian'] },
  { kode: 'PI', nama: 'PKM Penerapan IPTEK', skemaPendanaan: true, kunci: ['penerapan'] },
  { kode: 'KC', nama: 'PKM Karsa Cipta', skemaPendanaan: true, kunci: ['karsa cipta'] },
  { kode: 'KI', nama: 'PKM Karya Inovatif', skemaPendanaan: true, kunci: ['karya inovatif'] },
  { kode: 'VGK', nama: 'PKM Video Gagasan Konstruktif', skemaPendanaan: true, kunci: ['video gagasan'] },
  { kode: 'GFT', nama: 'PKM Gagasan Futuristik Tertulis', skemaPendanaan: false, kunci: ['gagasan futuristik'] },
  { kode: 'AI', nama: 'PKM Artikel Ilmiah', skemaPendanaan: false, kunci: ['artikel ilmiah'] },
];

const KODE = new Set(BIDANG.map((b) => b.kode));

/** Nama bidang apa pun -> kode ('RE', 'VGK', ...) atau null bila tidak dikenal. */
export function normBidang(nama) {
  const t = normTeks(nama);
  if (!t) return null;
  const besar = t.toUpperCase();
  // 1) kode eksplisit: "[PKM-VGK]", "PKM-RSH", "PKMVGK", "PKM RE", "K"
  const dalamKurung = besar.match(/\[\s*PKM[-\s]?([A-Z]+)\s*\]/);
  if (dalamKurung && KODE.has(dalamKurung[1])) return dalamKurung[1];
  const utuh = besar.match(/^(?:PKM[-\s]?)?([A-Z]+)$/);
  if (utuh && KODE.has(utuh[1])) return utuh[1];
  // 2) nama panjang
  const kecil = t.toLowerCase();
  const cocok = BIDANG.find((b) => b.kunci.some((k) => kecil.includes(k)));
  return cocok ? cocok.kode : null;
}
