// Halaman butir SINTETIS meniru PDF "Hasil Penilaian" Simbelmawa (label kiri, nilai kanan, y dari atas).
const halaman = (baris) => {
  const butir = [];
  baris.forEach((isi, i) => isi.forEach(([s, x]) => butir.push({ s, x, y: 40 + i * 12, w: s.length * 4 })));
  return { butir, teks: butir.map((b) => b.s).join(' ') };
};
// variasi dari PDF asli 2024: NIM & kode bidang terpecah oleh pdf.js, "Kelolosan : Ya"
export const terpecah = [halaman([
  [['Hasil Penilaian', 200]], [['Program Kreativitas Mahasiswa Tahun 2024', 160]],
  [['Bidang kegiatan', 60], [': Skema pendanaan / PKM 8 Bidang / P KMKC', 200]],
  [['Ketua Tim', 60], [': 50 05211003 / NAMA KETUA TIGA', 200]],
  [['Judul Proposal', 60], [': Robot Panel Surya', 200]], [['(1) PROPOSAL', 60]],
  [['(2) PENILAIAN TAHAP 1', 60]], [['Kelolosan', 60], [': Ya', 200]], [['Alasan Penolakan', 60], [':', 200]],
  [['Total Nilai', 100], ['1 120', 500]], [['Disetujuai Belmawa (Rp.)', 60], [':', 200], ['8 000000', 220]],
])];
export const penilaian = [
  halaman([
    [['Hasil Penilaian', 200]], [['Program Kreativitas Mahasiswa Tahun 2024', 160]], [['No urut. 1001', 60]],
    [['Perguruan Tinggi', 60], [': 002002 / Institut Teknologi Sepuluh Nopember', 200]],
    [['Bidang kegiatan', 60], [': Skema pendanaan / PKM 8 Bidang / PKMK', 200]],
    [['Ketua Tim', 60], [': 5005211001 / NAMA KETUA SATU', 200]],
    [['Dosen pendamping', 60], [': 0011223344 / NAMA DOSEN SATU', 200]],
    [['Judul Proposal', 60], [': Plester Hidrogel Daun Sirsak', 200]], [['untuk Luka Jahitan', 200]],
    [['(1) PROPOSAL', 60]], [['Validasi Pimpinan : Ya', 60]], [['(2) PENILAIAN TAHAP 1', 60]], [['Kelolosan', 60], ['Ya', 200]],
    [['(3) PENILAIAN TAHAP 2', 60]], [['No', 60], ['Kriteria', 100], ['Nilai', 500]], [['1', 60], ['Kreativitas', 100], ['135', 500]],
    [['Total Nilai', 100], ['815', 500]], [['(4) PENDANAAN', 60]], [['Usulan Pendanaan (Rp.)', 60], [':', 200], ['7510000', 220]],
    [['Disetujuai Belmawa (Rp.)', 60], [':', 200], ['7510000', 220]],
    [['Hasil Penilaian', 200]], [['Program Kreativitas Mahasiswa Tahun 2024', 160]],
    [['Bidang kegiatan', 60], [': Skema insentif / PKM Gagasan Futuristik Tertulis / PKMGFT', 200]],
  ]),
  halaman([
    [['Ketua Tim', 60], [': 5009221002 / NAMA KETUA DUA', 200]],
    [['Judul Proposal', 60], [': Gagasan Kota Terapung', 200]],
    [['(1) PROPOSAL', 60]], [['(2) PENILAIAN TAHAP 1', 60]], [['Kelolosan', 60], ['Tidak', 200]], [['Alasan Penolakan', 60], ['Format tidak sesuai', 200]],
    [['(4) PENDANAAN', 60]], [['Disetujuai Belmawa (Rp.)', 60], [':', 200]],
  ]),
];
