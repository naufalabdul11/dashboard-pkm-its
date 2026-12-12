// Menyusun tabel dari butir teks PDF berkoordinat (y diukur dari atas halaman).
// Sel PDF Kemdiktisaintek rata tengah secara vertikal: teks yang terbungkus bisa muncul di atas DAN di bawah
// baris bernomor ("jangkar"). Setiap baris teks diberikan ke jangkar terdekat, tanpa melewati baris subtotal.

/** Gabungkan butir yang y-nya berdekatan menjadi baris, urut menurut y lalu x. */
export function susunBaris(butir, toleransi = 2.5) {
  const urut = [...butir].sort((a, b) => a.y - b.y || a.x - b.x);
  const baris = [];
  for (const b of urut) {
    const akhir = baris[baris.length - 1];
    if (akhir && Math.abs(b.y - akhir.y) <= toleransi) akhir.butir.push(b);
    else baris.push({ y: b.y, butir: [b] });
  }
  for (const r of baris) r.butir.sort((a, b) => a.x - b.x);
  return baris;
}

/** Nama kolom untuk posisi x: kolom dengan x0 terbesar yang <= x + 1. */
function kolomUntuk(x, kolom) {
  let pilih = null;
  for (const k of kolom) if (k.x0 <= x + 1) pilih = k.nama;
  return pilih;
}

/** Potong satu baris teks per kolom: {kolom: [{x, y, s, w}]}. */
function potong(baris, kolom) {
  const sel = {};
  for (const b of baris.butir) {
    const k = kolomUntuk(b.x, kolom);
    if (!k) continue;
    (sel[k] ||= []).push(b);
  }
  return sel;
}

/** Sambung butir: sebaris dan bersentuhan -> tanpa spasi; selain itu dengan spasi. */
function sambung(butir) {
  const urut = [...butir].sort((a, b) => a.y - b.y || a.x - b.x);
  let teks = '';
  let sebelum = null;
  for (const b of urut) {
    const nempel = sebelum && Math.abs(b.y - sebelum.y) <= 2.5 && b.x - (sebelum.x + (sebelum.w || 0)) < 0.8;
    teks += teks === '' ? b.s.trim() : (nempel ? '' : ' ') + b.s.trim();
    sebelum = b;
  }
  return teks.replace(/\s+/g, ' ').trim();
}

const teksBaris = (r) => r.butir.map((b) => b.s).join(' ');

/** Baris subtotal: tanpa nomor, teks paling kiri BERAKHIR dengan "Total" (mis. "141010 Total", "Grand Total", "TOTAL"),
 *  dan memuat angka. Judul yang memuat kata "total" (tanpa angka) bukan subtotal. */
const barisSubtotal = (r) => /\btotal$/i.test((r.butir[0]?.s || '').trim()) && r.butir.some((b) => /^[\d.]+$/.test(b.s.trim()));
const JARAK_BLOK = 6; // jarak vertikal maksimum antarbaris di dalam satu sel (PDF Kemdiktisaintek ~5)

/**
 * @param {{butir: {s: string, x: number, y: number, w?: number}[]}[]} halaman
 * @param {{kolom: {nama: string, x0: number}[], kolomNomor: string, batasAtas: (baris: {y: number, butir: object[]}) => boolean}} spek
 * @returns {{baris: {[kolom: string]: string}[], total: {[kolom: string]: string}[]}}
 */
export function barisTabel(halaman, spek) {
  const kolom = [...spek.kolom].sort((a, b) => a.x0 - b.x0);
  const hasil = [];
  const total = [];
  for (const h of halaman) {
    const semua = susunBaris(h.butir || []);
    let iHeader = -1;
    semua.forEach((r, i) => { if (spek.batasAtas(r)) iHeader = i; });
    if (iHeader < 0) continue;
    const isi = semua.slice(iHeader + 1);

    // kelompokkan per segmen yang dipisah baris subtotal
    const segmen = [[]];
    for (const r of isi) {
      const sel = potong(r, kolom);
      const nomor = sambung(sel[spek.kolomNomor] || []);
      if (/^\d+$/.test(nomor)) {
        segmen[segmen.length - 1].push({ r, sel, jangkar: true });
      } else if (barisSubtotal(r)) {
        total.push(Object.fromEntries(Object.entries(sel).map(([k, v]) => [k, sambung(v)])));
        segmen.push([]);
      } else {
        segmen[segmen.length - 1].push({ r, sel, jangkar: false });
      }
    }

    for (const seg of segmen) {
      const jangkar = seg.filter((x) => x.jangkar).map((x) => ({ y: x.r.y, potongan: [] }));
      if (!jangkar.length) continue;
      const terdekat = (y) => {
        let terbaik = null;
        for (const j of jangkar) {
          const dy = Math.abs(j.y - y);
          if (!terbaik || dy < terbaik.dy || (dy === terbaik.dy && j.y > terbaik.j.y)) terbaik = { j, dy };
        }
        return terbaik.j;
      };
      // per kolom: potongan yang berdekatan secara vertikal membentuk satu blok sel
      const perKolom = new Map();
      let iJ = 0;
      for (const x of seg) {
        const milik = x.jangkar ? jangkar[iJ++] : null;
        for (const [k, v] of Object.entries(x.sel)) {
          if (!perKolom.has(k)) perKolom.set(k, []);
          perKolom.get(k).push({ y: x.r.y, k, v, milik });
        }
      }
      for (const daftar of perKolom.values()) {
        daftar.sort((a, b) => a.y - b.y);
        const blok = [];
        for (const e of daftar) {
          const akhir = blok[blok.length - 1];
          if (akhir && e.y - akhir[akhir.length - 1].y <= JARAK_BLOK) akhir.push(e);
          else blok.push([e]);
        }
        for (const bl of blok) {
          const pemilik = [...new Set(bl.filter((e) => e.milik).map((e) => e.milik))];
          if (pemilik.length === 1) {
            for (const e of bl) pemilik[0].potongan.push({ [e.k]: e.v });
          } else if (pemilik.length === 0) {
            const j = terdekat((bl[0].y + bl[bl.length - 1].y) / 2); // sel rata tengah: pusat blok
            for (const e of bl) j.potongan.push({ [e.k]: e.v });
          } else {
            for (const e of bl) (e.milik || terdekat(e.y)).potongan.push({ [e.k]: e.v });
          }
        }
      }
      for (const j of jangkar) {
        const gabung = {};
        for (const p of j.potongan) for (const [k, v] of Object.entries(p)) (gabung[k] ||= []).push(...v);
        hasil.push(Object.fromEntries(Object.entries(gabung).map(([k, v]) => [k, sambung(v)])));
      }
    }
  }
  return { baris: hasil, total };
}
