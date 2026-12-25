// Tombol "Unduh Excel" halaman publik: pustaka Excel baru dimuat saat ditekan, jadi keadaan memuat dan gagal ditampilkan.
import { el } from './komponen.js';

export function tombolExcel(unduh) {
  return el('button', { type: 'button', class: 'tombol kecil unduh-publik', onclick: async (e) => {
    const b = e.currentTarget;
    b.disabled = true; b.textContent = 'Menyiapkan…';
    try { await unduh(); b.textContent = 'Unduh Excel'; } catch (err) { console.error(err); b.textContent = 'Gagal, coba lagi'; }
    b.disabled = false;
  } }, 'Unduh Excel');
}
