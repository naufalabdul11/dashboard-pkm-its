// Peringkat perguruan tinggi pada rekap pengumuman (docs/aturan-2025.md (g)).
// Urut jumlah judul menurun; nilai sama = peringkat sama (1, 2, 2, 4); hanya PT dengan nilai > 0.

function peringkatSatu(nilaiPerPT, kodePT) {
  const ada = nilaiPerPT.filter(([, v]) => v > 0);
  const kita = ada.find(([k]) => k === kodePT);
  if (!kita) return { peringkat: null, dari: ada.length, nilai: 0 };
  return { peringkat: 1 + ada.filter(([, v]) => v > kita[1]).length, dari: ada.length, nilai: kita[1] };
}

/**
 * @param {{kodePT: string, nama: string, total: number, perBidang: {[kode: string]: number}}[]} rekap
 * @returns {{total: {peringkat: number|null, dari: number, nilai: number}, perBidang: {[kode: string]: object},
 *   teratas: {kodePT: string, nama: string, total: number, peringkat: number}[]}}
 */
export function peringkatPT(rekap, kodePT) {
  const total = peringkatSatu(rekap.map((r) => [r.kodePT, r.total]), kodePT);
  const bidang = [...new Set(rekap.flatMap((r) => Object.keys(r.perBidang || {})))];
  const perBidang = Object.fromEntries(bidang.map((b) => [b, peringkatSatu(rekap.map((r) => [r.kodePT, r.perBidang?.[b] || 0]), kodePT)]));
  const urut = rekap.filter((r) => r.total > 0).sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama, 'id'));
  const berperingkat = urut.map((r) => ({ kodePT: r.kodePT, nama: r.nama, total: r.total, peringkat: 1 + urut.filter((x) => x.total > r.total).length }));
  const teratas = berperingkat.slice(0, 10);
  const kita = berperingkat.find((r) => r.kodePT === kodePT);
  if (kita && !teratas.includes(kita)) teratas.push(kita);
  return { total, perBidang, teratas };
}
