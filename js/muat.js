// Skrip biasa (bukan modul): bila halaman gagal dimuat, ganti "Memuat…" dengan pesan dan tombol muat ulang.
(function () {
  var selesai = false;
  function gagal() {
    var w = document.querySelector('main');
    if (selesai || !w || (w.children.length && !w.querySelector('p.memuat'))) return; // sudah tergambar
    selesai = true;
    var p = document.createElement('p');
    p.className = 'galat';
    p.setAttribute('role', 'alert');
    p.textContent = 'Halaman belum bisa dimuat. Situs mungkin baru saja diperbarui atau koneksi terputus. ';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tombol utama';
    b.textContent = 'Muat ulang';
    b.addEventListener('click', function () { location.reload(); });
    w.replaceChildren(p, b);
  }
  window.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') return; // gambar gagal tidak membuat halaman macet
    setTimeout(gagal, 500);
  }, true);
  setTimeout(gagal, 20000);
}());
