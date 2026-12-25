"""Bangun data/statistik.js (angka asli ITS, agregat) untuk halaman publik "PKM ITS dalam Angka".

Pakai:  python -I tools/buat_statistik_its.py
- didanai, insentif, PIMNAS, per bidang, medali, peringkat: dari data/nasional.js (pengumuman resmi)
- pendaftar Liga, nilai >= 300, akun, per fakultas: dari folder lokal "Data PKM per Tahun" (berkas internal KSN).
Yang ditulis hanya jumlah; tidak ada nama, NRP, judul, maupun departemen.
"""
import datetime
import json
import re
from collections import Counter
from pathlib import Path

import openpyxl

AKAR = Path(__file__).resolve().parent.parent
KODE, PT = "002002", "Institut Teknologi Sepuluh Nopember"


def modul(berkas):
    t = (AKAR / berkas).read_text(encoding="utf-8")
    m = re.search(r"export const \w+ = ", t)
    return json.JSONDecoder().raw_decode(t[m.end():])[0]


def peringkat(isi):
    if not isi or not isi.get(KODE, {}).get("total"):
        return None
    ada = [x["total"] for x in isi.values() if x["total"] > 0]
    return {"peringkat": 1 + sum(v > isi[KODE]["total"] for v in ada), "dari": len(ada)}


def main():
    folder = Path(json.loads((AKAR / "local/config.json").read_text(encoding="utf-8"))["folder_asli"]).parent / "Data PKM per Tahun"
    internal = next(p for p in folder.iterdir() if p.name.startswith("INTERNAL"))
    fak = {}
    for r in modul("js/data/rujukan.js"):
        for n in [r["departemen"], *r.get("alias", [])]:
            fak.setdefault(n.lower(), r["fakultas"])

    def tim(tahun, tahap, sheet="Tim"):
        f = next(internal.rglob(f"{tahun} - {tahap}*.xlsx"), None)
        if not f:
            return None
        b = list(openpyxl.load_workbook(f, read_only=True)[sheet].iter_rows(values_only=True))
        return [dict(zip(b[0], x)) for x in b[1:]]

    def per_fakultas(baris, total):
        if baris is None:
            return None
        assert len(baris) == total, (len(baris), total)
        c = Counter(x.get("Fakultas") or fak.get(re.sub(r"^departemen\s+", "", str(x.get("Departemen ketua") or "").lower())) for x in baris)
        return {k: v for k, v in c.most_common() if k and k != "Tidak dikenal"}

    nas = modul("data/nasional.js")["tahun"]
    tahun = []
    for th in sorted(nas):
        n = nas[th]
        kita = {k: (n[j] or {}).get(KODE) for k, j in (("didanai", "pendanaan"), ("insentif", "insentif"), ("pimnas", "pimnas"))}
        jml = {k: v["total"] if v else None for k, v in kita.items()}
        daftar, semua = tim(th, "1 "), tim(th, "0 ")
        usulan = tim(th, "4 ", "Usulan")
        m = (n.get("medali") or {}).get(KODE)
        tahun.append({
            "tahun": int(th),
            "tahap": {"pendaftar": len(daftar) if daftar else None,
                      "minimal300": sum(x["Nilai ≥ 300"] == "Ya" for x in semua) if semua else None,
                      "akun": len(usulan) if usulan else None, **jml},
            "perBidang": {k: dict(sorted(kita[k]["bidang"].items(), key=lambda x: -x[1])) if kita[k] else None for k in ("didanai", "insentif", "pimnas")},
            "perFakultas": {k: per_fakultas(tim(th, t), jml[k]) if jml[k] is not None else None for k, t in (("didanai", "5 "), ("insentif", "6 "), ("pimnas", "7 "))},
            "medali": {k: sum(m[j].get(k, 0) for j in ("presentasi", "poster") if j in m) if "presentasi" in m else m[k] for k in ("emas", "perak", "perunggu")} if m else None,
            "peringkat": {j: peringkat(n[j]) for j in ("pendanaan", "insentif", "pimnas")},
        })
        print(th, tahun[-1]["tahap"], tahun[-1]["medali"], tahun[-1]["peringkat"]["pendanaan"])
    dibuat = datetime.date.today().isoformat()
    stat = {"versi": 1, "contoh": False, "dibuat": dibuat, "pt": PT, "tahun": tahun}
    (AKAR / "data/statistik.js").write_text(
        f"// Statistik PKM {PT} untuk halaman publik (diterbitkan {dibuat} dari Dashboard PKM ITS).\n"
        "// Hanya angka agregat. Dibuat otomatis: jangan diedit manual.\n"
        f"export const STATISTIK = {json.dumps(stat, ensure_ascii=False, separators=(',', ':'))};\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
