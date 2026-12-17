/**
 * Dashboard PKM ITS — Apps Script untuk spreadsheet database KSN.
 *
 * Spreadsheet ini menjadi database bersama: satu sheet per tabel (tim, anggota, pt) berisi semua tahun,
 * plus sheet "meta". Dashboard tidak pernah mengirim data ke sini: pengurus mengimpor arsip Excel
 * secara manual (File > Impor > Unggah > "Sisipkan sheet baru"), lalu menjalankan menu
 * "Dashboard PKM > Gabungkan arsip yang diimpor". Untuk memuat ke dashboard: File > Download > .xlsx.
 *
 * Panduan lengkap: docs/google-sheets.md di repositori dashboard.
 */

var TABEL_ = ['tim', 'anggota', 'pt', 'medali'];
var POLA_IMPOR_ = /^(\d{4})_(tim|anggota|pt|medali)$/;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Dashboard PKM')
    .addItem('Gabungkan arsip yang diimpor', 'gabungkanArsip')
    .addToUi();
}

/**
 * Gabungkan baris impor satu tahun ke tabel master: baris master bertahun sama dibuang, baris impor ditambahkan.
 * @param {Array<Array<*>>} master isi sheet master (baris 0 = kepala) atau [] bila belum ada
 * @param {Array<Array<*>>} impor isi sheet impor (baris 0 = kepala)
 * @param {number} tahun
 * @return {Array<Array<*>>}
 */
function gabungBaris_(master, impor, tahun) {
  var kepala = impor[0];
  if (!master.length || !master[0].length) return impor.map(function (r) { return r.slice(); });
  if (master[0].join('\u0001') !== kepala.join('\u0001')) {
    throw new Error('Susunan kolom arsip tidak sama dengan tabel di spreadsheet (kolom arsip tidak sama). Pastikan arsip berasal dari versi dashboard yang sama.');
  }
  var iTahun = kepala.indexOf('tahun');
  var tetap = master.slice(1).filter(function (r) { return Number(r[iTahun]) !== Number(tahun); });
  return [kepala.slice()].concat(tetap, impor.slice(1).map(function (r) { return r.slice(); }));
}

/**
 * Rencanakan penggabungan SEMUA sheet impor sebelum ada yang ditulis: bila satu sheet tidak cocok, galat dilempar
 * dan spreadsheet tidak berubah sama sekali.
 * @param {Object<string, Array<Array<*>>>} master isi sheet master per nama tabel (boleh tidak ada)
 * @param {Array<{nama: string, isi: Array<Array<*>>}>} impor sheet impor ("2025_tim", ...)
 * @return {{hasil: Object<string, Array<Array<*>>>, tahun: number[]}}
 */
function siapkanGabung_(master, impor) {
  var hasil = {};
  var tahun = [];
  impor.forEach(function (s) {
    var m = s.nama.match(POLA_IMPOR_);
    var t = Number(m[1]);
    var nama = m[2];
    try {
      hasil[nama] = gabungBaris_(hasil[nama] || master[nama] || [], s.isi, t);
    } catch (e) {
      throw new Error('Sheet "' + s.nama + '": ' + e.message);
    }
    if (tahun.indexOf(t) < 0) tahun.push(t);
  });
  return { hasil: hasil, tahun: tahun };
}

function gabungkanArsip() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ui = SpreadsheetApp.getUi();
  var impor = ss.getSheets().filter(function (sh) { return POLA_IMPOR_.test(sh.getName()); });
  if (!impor.length) {
    ui.alert('Tidak ada sheet arsip yang diimpor (nama seperti "2025_tim"). Impor dulu berkas "Arsip PKM <tahun>.xlsx" lewat File > Impor > Unggah > Sisipkan sheet baru.');
    return;
  }
  // 1) baca dan periksa semuanya dulu; 2) baru tulis. Galat di langkah 1 tidak mengubah spreadsheet.
  var master = {};
  TABEL_.forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow()) master[n] = sh.getDataRange().getValues();
  });
  var rencana;
  try {
    rencana = siapkanGabung_(master, impor.map(function (sh) { return { nama: sh.getName(), isi: sh.getDataRange().getValues() }; }));
  } catch (e) {
    ui.alert('Penggabungan dibatalkan, spreadsheet tidak diubah. ' + e.message);
    return;
  }
  Object.keys(rencana.hasil).forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n);
    var isi = rencana.hasil[n];
    sh.clearContents();
    sh.getRange(1, 1, isi.length, isi[0].length).setValues(isi);
  });
  impor.forEach(function (sh) { ss.deleteSheet(sh); });
  var tahunDigabung = {};
  rencana.tahun.forEach(function (t) { tahunDigabung[t] = true; });
  // sheet "meta" dari arsip yang diimpor bisa bernama lain karena bentrok (mis. "meta 2", "Salinan meta"): buang
  ss.getSheets().forEach(function (sh) {
    var n = sh.getName();
    if (n !== 'meta' && /meta/i.test(n) && sh.getRange(1, 1).getValue() === 'kunci') ss.deleteSheet(sh);
  });
  var meta = ss.getSheetByName('meta') || ss.insertSheet('meta');
  meta.clearContents();
  meta.getRange(1, 1, 4, 2).setValues([['kunci', 'nilai'], ['skema', 'dashboard-pkm-its'], ['versi', 1],
    ['diperbarui', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd')]]);
  ui.alert('Arsip tahun ' + Object.keys(tahunDigabung).join(', ') + ' sudah digabung. Untuk memuat ke dashboard: File > Download > Microsoft Excel (.xlsx), lalu unggah di halaman Unggah Data.');
}
