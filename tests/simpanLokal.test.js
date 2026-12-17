import { test, sama, benar } from './runner.js';
import { simpan, muat, hapusSemua, aktif, setelAktif } from '../js/io/simpanLokal.js';
import { idbPalsu } from './fixtures/idbPalsu.js';

const arsip = (tahun) => ({ tahun, tim: [{ tahun, id: 'A1', judul: 'Contoh' }], anggota: [], pt: [] });

test('simpan lokal: simpan lalu muat mengembalikan database yang sama; hapus semua -> null', async () => {
  const idb = idbPalsu();
  const db = new Map([[2024, arsip(2024)], [2025, arsip(2025)]]);
  const r = await simpan(db, idb);
  benar(r.ok, r.pesan);
  const m = await muat(idb);
  sama([...m.keys()], [2024, 2025]);
  sama(m.get(2025), arsip(2025));
  await hapusSemua(idb);
  sama(await muat(idb), null);
});

test('simpan lokal: browser menolak IndexedDB -> pesan, tanpa melempar galat', async () => {
  const idb = idbPalsu({ gagal: true });
  const r = await simpan(new Map([[2025, arsip(2025)]]), idb);
  benar(!r.ok && r.pesan.includes('tidak bisa menyimpan'), r.pesan);
  sama(await muat(idb), null);
  sama((await simpan(new Map(), null)).ok, false);
});

test('simpan lokal: sakelar mati secara bawaan dan bisa dinyalakan/dimatikan', () => {
  setelAktif(false);
  sama(aktif(), false);
  setelAktif(true);
  sama(aktif(), true);
  setelAktif(false);
  sama(aktif(), false);
});
test('simpan lokal: menyimpan sebagian tahun TIDAK menghapus tahun lain yang sudah tersimpan', async () => {
  const idb = idbPalsu();
  await simpan(new Map([[2024, arsip(2024)], [2025, arsip(2025)]]), idb);
  await simpan(new Map([[2026, arsip(2026)]]), idb);
  sama([...(await muat(idb)).keys()], [2024, 2025, 2026]);
});
