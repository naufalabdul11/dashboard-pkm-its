// Membuat PDF satu halaman yang valid (tanpa pustaka) berisi teks pada posisi tertentu. Data SINTETIS.
// baris: {teks, x, y} dengan y diukur dari BAWAH halaman (koordinat PDF).
export function buatPdfMini(baris, lebar = 600, tinggi = 800) {
  const isi = baris.map((b) => `BT /F1 10 Tf ${b.x} ${b.y} Td (${b.teks.replace(/[()\\]/g, '\\$&')}) Tj ET`).join('\n');
  const obj = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${lebar} ${tinggi}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offset = [];
  obj.forEach((o, i) => { offset.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${offset.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
