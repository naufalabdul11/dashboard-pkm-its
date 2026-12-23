"""Pembaca tabel rekap PDF berbasis posisi kata (pymupdf), untuk pengumuman PKM nasional.

Prinsip: setiap halaman rekap punya baris kepala kolom (label bidang, Total, dsb.). Angka pada baris data dicocokkan
ke kolom yang pusat x-nya terdekat, sehingga sel kosong tidak menggeser angka. Baris data dimulai dengan nomor urut;
baris tanpa nomor urut adalah sambungan nama PT dari baris sebelumnya.
"""
import re

import pymupdf

RE_ANGKA = re.compile(r"^\d{1,3}(?:[.,]\d{3})*(?:,\d+)?$|^\d+$")


def kata_halaman(hal):
    """Daftar kata (x0, y0, x1, y1, teks) urut baris lalu x."""
    return [(w[0], w[1], w[2], w[3], w[4]) for w in hal.get_text("words")]


def kelompok_baris(kata, toleransi=3.0):
    """Kelompokkan kata menjadi baris berdasarkan pusat y."""
    baris = []
    for w in sorted(kata, key=lambda w: ((w[1] + w[3]) / 2, w[0])):
        yc = (w[1] + w[3]) / 2
        if baris and abs(baris[-1]["y"] - yc) <= toleransi:
            baris[-1]["kata"].append(w)
        else:
            baris.append({"y": yc, "kata": [w]})
    for b in baris:
        b["kata"].sort(key=lambda w: w[0])
        b["teks"] = " ".join(w[4] for w in b["kata"])
    return baris


def angka(t):
    t = t.strip().replace("Rp", "").strip()
    if not t:
        return None
    if re.fullmatch(r"\d{1,3}(?:\.\d{3})+(?:,\d+)?", t):
        return int(float(t.replace(".", "").replace(",", ".")))
    if re.fullmatch(r"\d{1,3}(?:,\d{3})+", t):
        return int(t.replace(",", ""))
    if re.fullmatch(r"\d+", t):
        return int(t)
    return None


def cari_kepala(baris, label, min_cocok, peka_huruf=False):
    """Baris kepala: baris dengan label kolom terbanyak (boleh digabung dengan baris tepat di bawahnya untuk label dua tingkat).
    Posisi label diambil dari baris terbaik, sehingga kata yang sama di judul halaman tidak terpakai.
    @returns ({label: x_pusat}, y) atau (None, None)."""
    norm = lambda s: re.sub(r"[\s\-_.:]", "", s if peka_huruf else s.upper())  # tanda kurung tetap: "(PKM-AI)" di judul halaman bukan label kolom
    target = {norm(l): l for l in label}
    def cocok(kata):
        pos = {}
        for w in kata:
            k = norm(w[4])
            if k in target and target[k] not in pos:
                pos[target[k]] = ((w[0] + w[2]) / 2, w[2])  # (pusat, tepi kanan)
        return pos
    terbaik = (None, None, 0, None)
    for i in range(len(baris)):
        if any(angka(w[4]) is not None for w in baris[i]["kata"]):
            continue  # baris berangka (judul "... TAHUN 2022", baris total) bukan kepala kolom
        pos = cocok(baris[i]["kata"])
        sendiri = len(pos)
        y_akhir = baris[i]["y"]
        for j in range(i + 1, len(baris)):  # label dua/tiga tingkat: gabungkan baris dalam 16 pt di bawahnya
            if baris[j]["y"] - baris[i]["y"] >= 16 or any(angka(w[4]) is not None for w in baris[j]["kata"]):
                break  # baris data (berangka) bukan bagian kepala
            tambah = cocok(baris[j]["kata"])
            if tambah:  # hanya baris yang memuat label; baris nama PT pertama tetap baris data
                y_akhir = baris[j]["y"]
            for k, v in tambah.items():
                pos.setdefault(k, v)
        # utamakan baris dengan label terbanyak setelah digabung; seri -> label di baris itu sendiri lebih banyak
        skor = len(pos) * 100 + sendiri
        if len(pos) >= min_cocok and skor > terbaik[2]:
            terbaik = (pos, baris[i]["y"], skor, y_akhir)
    cari_kepala.y_akhir = terbaik[3] if terbaik[0] else None
    return (terbaik[0], terbaik[1]) if terbaik[0] else (None, None)


def baca_rekap(pdf, halaman, kolom, label_nama=("Perguruan", "Nama"), min_cocok=None, kunci_total=("grand total", "jumlah total", "total"),
               debug=False, berhenti_di_total=True, jangkar_kode=False, jarak_maks=None, rata="tengah", x_nama_tetap=None, peka_huruf=False):
    """Baca tabel rekap per PT.
    Baris bernomor urut = jangkar satu PT; baris lain (sambungan nama di atas/bawah, angka terpisah) ditempelkan ke jangkar
    terdekat secara vertikal pada halaman yang sama (sebelum jangkar pertama halaman: ke PT terakhir halaman sebelumnya).
    @returns (rekaman: [{no, kode, nama, nilai:{kolom:int}}], total: {kolom:int}|None)
    """
    d = pymupdf.open(pdf)
    min_cocok = min_cocok or max(2, len(kolom) - 2)
    pos, x_nama = None, None
    rekaman, total = [], None
    for h in halaman:
        if berhenti_di_total and total is not None:
            break
        if h > d.page_count:
            break
        baris = kelompok_baris(kata_halaman(d[h - 1]))
        p, y_kepala = cari_kepala(baris, kolom, min_cocok, peka_huruf)
        if p:
            # rata 'kanan': angka rata kanan di bawah label rata kiri -> bandingkan tepi kanan
            pos = {k: (v[1] if rata == "kanan" else v[0]) for k, v in p.items()}
            for b in baris:
                if 0 <= b["y"] - y_kepala < 14 or abs(b["y"] - y_kepala) < 3:
                    for w in b["kata"]:
                        if any(w[4].lower().startswith(l.lower()) for l in label_nama):
                            x_nama = w[0] - 4
        if not pos:
            continue
        xs = sorted(pos.values())
        celah = min((b - a for a, b in zip(xs, xs[1:])), default=40)
        x_kiri = xs[0] - max(10, celah * 0.6)
        mulai = (max(y_kepala + 6, (cari_kepala.y_akhir or 0) + 3)) if p else -1
        jangkar, lain = [], []
        y_subtotal = []
        tunggu_total = False
        # batas kiri kolom nama diukur dari kata sesudah kode PT di halaman ini (judul kolom sering di tengah kolom)
        x_sesudah_kode = [b["kata"][i + 1][0] for b in baris for i, w in enumerate(b["kata"][:-1])
                          if re.fullmatch(r"\d{6}", w[4]) and not re.fullmatch(r"[\d.,]+", b["kata"][i + 1][4])]
        x_nama_hal = (min(x_sesudah_kode) - 4) if x_sesudah_kode else None
        for b in baris:
            if b["y"] <= mulai:
                continue
            teks_kecil = b["teks"].lower()
            if re.search(r"page \d+ of|halaman \d+ dari|^~ *\d+ *~$|^lampiran|^nomor|^tanggal|dokumen ini telah|balai besar sertifikasi", teks_kecil):
                continue
            nilai = {}
            batas = jarak_maks if jarak_maks is not None else 9999
            for w in b["kata"]:
                xc = w[2] if rata == "kanan" else (w[0] + w[2]) / 2
                v = angka(w[4])
                if (w[0] + w[2]) / 2 >= x_kiri and v is not None:
                    lab = min(pos, key=lambda l: abs(pos[l] - xc))
                    if abs(pos[lab] - xc) <= batas:  # angka jauh dari semua kolom (mis. kolom uang yang tidak dipakai) diabaikan
                        nilai[lab] = v
            if any(teks_kecil.startswith(k) for k in kunci_total) and nilai:
                total = nilai
                continue
            if re.fullmatch(r"(grand|grand total|jumlah|jumlah total)", teks_kecil.strip()) and not nilai:
                tunggu_total = True  # "Grand" / angka / "Total" pada baris terpisah
                continue
            if tunggu_total and nilai and not [w for w in b["kata"] if (w[0] + w[2]) / 2 < x_kiri]:
                total = nilai
                tunggu_total = False
                continue
            kiri = [w for w in b["kata"] if (w[0] + w[2]) / 2 < x_kiri]
            no = kiri[0][4].rstrip(".") if kiri and re.fullmatch(r"\d{1,4}\.?", kiri[0][4]) and kiri[0][0] < (x_nama if x_nama else 9999) - 20 else None
            if no and len(kiri) > 1 and kiri[1][4].lower() == "total":
                no = None  # "3 Total 99": subtotal per Kopertis, bukan PT nomor 3
            if jangkar_kode and not no and kiri and re.fullmatch(r"\d{6}", kiri[0][4]):
                no = str(len(rekaman) + len(jangkar) + 1)  # tabel tanpa nomor urut: kode PT di awal baris = PT baru
            if not no and re.search(r"\btotal\b", teks_kecil):
                if re.search(r"grand\s*total|jumlah\s*total", teks_kecil) and nilai:
                    total = nilai
                y_subtotal.append(b["y"])
                continue  # subtotal per pembina/LLDIKTI
            kode = next((w[4] for w in kiri if re.fullmatch(r"\d{6}", w[4])), None)
            batas_nama = x_nama_tetap if x_nama_tetap is not None else (x_nama_hal if x_nama_hal is not None else x_nama)
            i_kode = next((i for i, w in enumerate(kiri) if re.fullmatch(r"\d{6}", w[4])), None)
            if i_kode is not None and x_nama_tetap is None:
                nama = [w[4] for w in kiri[i_kode + 1:]]  # nama PT = kata sesudah kode PT
            else:
                nama = [w[4] for w in kiri if (batas_nama is None or w[0] >= batas_nama) and not re.fullmatch(r"\d{6}", w[4])
                        and not (no and w is kiri[0] and not re.fullmatch(r"\d{6}", w[4]))]
            if not no and not nama and not kode and len(nilai) >= max(3, len(kolom) - 2):
                total = nilai  # baris total tanpa label: hanya angka di hampir semua kolom
                continue
            item = {"y": b["y"], "kode": kode, "nama": nama, "nilai": nilai, "teks": b["teks"]}
            (jangkar if no else lain).append({**item, "no": int(no)} if no else item)
        for j in jangkar:
            j["bagian"] = [(j["y"], j["nama"])]
        for x in lain:
            if not x["nama"] and not x["nilai"] and not x["kode"]:
                continue
            if x["nilai"] and not x["nama"] and not x["kode"] and any(abs(x["y"] - ys) <= 12 for ys in y_subtotal):
                continue  # angka subtotal yang labelnya ("LLDIKTI-VII … Total") terpecah ke baris lain
            if jangkar and (x["y"] >= jangkar[0]["y"] - 12 or not rekaman):
                tuj = min(jangkar, key=lambda j: abs(j["y"] - x["y"]))
            elif rekaman:
                tuj = None
                r = rekaman[-1]
                r["nama"] = (r["nama"] + " " + " ".join(x["nama"])).strip()
                for k, v in x["nilai"].items():
                    r["nilai"].setdefault(k, v)
                continue
            else:
                continue
            tuj["bagian"].append((x["y"], x["nama"]))
            if x["kode"] and not tuj["kode"]:
                tuj["kode"] = x["kode"]
            for k, v in x["nilai"].items():
                tuj["nilai"].setdefault(k, v)
        for j in jangkar:
            nama = " ".join(" ".join(n) for _, n in sorted(j["bagian"]) if n)
            rekaman.append({"no": j["no"], "kode": j["kode"], "nama": re.sub(r"\s+", " ", nama).strip(), "nilai": j["nilai"], "hal": h})
        if debug:
            for b in baris:
                print(h, round(b["y"]), "|", b["teks"][:110])
    return rekaman, total


AWAL_PT = re.compile(r"^(Universitas|Institut|Politeknik|Sekolah|Akademi|STKIP|STIKES|STIE|STMIK|IKIP)$")  # kata pertama nama PT: selalu sel baru
KATA_JUDUL = {"no", "no.", "nomor", "bidang", "skema", "nama", "ketua", "tim", "perguruan", "tinggi", "judul", "jenis", "pt", "kode",
              "kelas", "peraihan", "anggota", "pembimbing", "dosen", "proposal", "luaran", "nim"}


def judul_kolom(b):
    """Baris yang seluruh katanya label judul kolom ("No Bidang Nama Ketua Perguruan Tinggi Judul")."""
    return bool(b["kata"]) and all(w[4].lower().strip(".:") in KATA_JUDUL for w in b["kata"])


def baca_daftar(pdf, halaman, x_pt, x_jangkar=(0, 80), pola_jangkar=r"\d{1,4}\.?", kolom_extra=None, kunci_bagian=None,
                mulai_setelah=None, token_jangkar=1, berhenti_pada=None, pita_bawah=False, pt_blok=False, jarak_blok=16, debug=False):
    """Baca daftar tim: satu baris jangkar per tim (nomor urut atau "Juara n"), sel PT/judul bisa terbungkus beberapa baris.
    Hanya teks kolom PT dan kolom tambahan pada baris jangkar yang diambil; nama ketua dan judul tidak disimpan.
    @param x_pt: (x_kiri, x_kanan) kolom perguruan tinggi (dari posisi kata di PDF)
    @param x_jangkar: rentang x token jangkar; pola_jangkar: regex token jangkar (mis. nomor urut)
    @param kolom_extra: {nama: (x_kiri, x_kanan)} kolom yang dibaca dari baris jangkar (bidang, kelas, peringkat)
    @param kunci_bagian: fungsi(teks_baris) -> label bagian (mis. 'poster'/'presentasi' atau bidang) atau None
    @param mulai_setelah: regex; halaman sebelum teks ini muncul dilewati (surat pengantar)
    @returns [{no, pt, kolom: {nama: teks}, bagian, hal}]
    """
    d = pymupdf.open(pdf)
    hasil, bagian, aktif = [], None, mulai_setelah is None
    for h in halaman:
        if h > d.page_count:
            break
        teks_hal = d[h - 1].get_text()
        if not aktif:
            if re.search(mulai_setelah, teks_hal, re.I):
                aktif = True
            else:
                continue
        if berhenti_pada and re.search(berhenti_pada, teks_hal, re.I):
            break  # lampiran berikutnya (jadwal, pembagian kelas)
        baris = [b for b in kelompok_baris(kata_halaman(d[h - 1]))
                 if not re.search(r"page \d+ of|halaman \d+ dari|^\d+ dari \d+$|dokumen ini telah|sertifikat elektronik", b["teks"].lower())]
        jangkar = []
        xp = x_pt
        if x_pt == "auto" and not pita_bawah:  # kolom PT per halaman: mulai dari judul "Perguruan"; berakhir di tepi kiri kolom di kanannya
            kp = next((w for b in baris for w in b["kata"] if w[4].startswith("Perguruan")), None)
            if not kp:
                continue
            kiri = kp[0] - 40
            import collections as _c
            awal = _c.Counter(round(next((w[0] for w in b["kata"] if w[0] > kiri + 70), 0)) for b in baris if b["y"] > kp[1])
            awal.pop(0, None)
            xp = (kiri, (awal.most_common(1)[0][0] - 3) if awal else 9999)
        for b in baris:
            if kunci_bagian:
                bg = kunci_bagian(b["teks"])
                if bg:
                    jangkar.append({"y": b["y"], "bagian": bg})
                    continue
            tok = b["kata"][:token_jangkar]  # token paling kiri saja (kolom nama bisa mulai dekat kolom nomor)
            if len(tok) == token_jangkar and all(x_jangkar[0] <= w[0] < x_jangkar[1] for w in tok) and re.fullmatch(pola_jangkar, " ".join(w[4] for w in tok)):
                jangkar.append({"y": b["y"], "no": " ".join(w[4] for w in tok), "b": b})
        kepala = []  # judul kolom PT (bisa lebih dari satu tabel per halaman): (y, x_kiri)
        if pita_bawah:
            for b in baris:
                kp = [w for w in b["kata"] if w[4].startswith("Perguruan")]
                if kp:
                    kiri = min([w[0] for w in b["kata"] if w[4] in ("Nama",) and abs(w[0] - kp[0][0]) < 40] + [kp[0][0]])
                    kepala.append((b["y"], kiri - 25))
        pasangan = {}
        if pt_blok:  # sel PT terpusat pada nomor: baris kolom PT berjarak <= 16 pt = satu sel; tiap sel ke nomor terdekat
            blok = []
            for b in baris:
                ws = [w for w in b["kata"] if xp[0] <= w[0] < xp[1]]
                if not ws or judul_kolom(b) or any(w[4].startswith("Perguruan") for w in ws):
                    continue
                if blok and b["y"] - blok[-1]["y1"] <= jarak_blok and not AWAL_PT.match(ws[0][4]):
                    blok[-1]["kata"] += [w[4] for w in ws]; blok[-1]["y1"] = b["y"]
                else:
                    blok.append({"y0": b["y"], "y1": b["y"], "kata": [w[4] for w in ws]})
            nomor = [i for i, j in enumerate(jangkar) if "no" in j]
            calon = sorted((abs((bl["y0"] + bl["y1"]) / 2 - jangkar[i]["y"]), bi, i) for bi, bl in enumerate(blok) for i in nomor)
            dipakai_b, dipakai_j = set(), set()
            for jarak, bi, i in calon:  # pasangan terdekat lebih dulu, satu sel untuk satu nomor
                if bi in dipakai_b or i in dipakai_j or jarak > 30:
                    continue
                pasangan[i] = " ".join(blok[bi]["kata"]); dipakai_b.add(bi); dipakai_j.add(i)
        for idx, j in enumerate(jangkar):
            if "bagian" in j:
                bagian = j["bagian"]
                continue
            if pt_blok:
                kol = {nama: " ".join(w[4] for b in baris if abs(b["y"] - j["y"]) <= 3 for w in b["kata"] if a <= w[0] < z)
                       for nama, (a, z) in (kolom_extra or {}).items()}
                hasil.append({"no": j["no"], "pt": pasangan.get(idx, ""), "kolom": kol, "bagian": bagian, "hal": h})
                continue
            if pita_bawah:  # sel PT mulai sejajar/di bawah jangkar dan berakhir sebelum jangkar berikutnya
                atas = j["y"] - 8
                y_sesudah = next((x["y"] for x in jangkar[idx + 1:]), 99999)
                bawah = y_sesudah - 8
                kp = [k for k in kepala if k[0] < j["y"]]
                tetap = isinstance(xp, tuple)
                kiri = xp[0] if tetap else (kp[-1][1] if kp else 0)
                kanan = xp[1] if tetap else 99999
                kata_pt = [(b["y"], w[0], w[4]) for b in baris if atas <= b["y"] < bawah
                           and not any(-12 <= b["y"] - k[0] <= 20 for k in kepala) for w in b["kata"] if kiri <= w[0] < kanan]
                kol = {nama: " ".join(w[4] for b in baris if atas <= b["y"] < bawah for w in b["kata"] if a <= w[0] < z)
                       for nama, (a, z) in (kolom_extra or {}).items()}
                pt = re.sub(r"\s+", " ", " ".join(t for _, _, t in sorted(kata_pt))).strip()
                hasil.append({"no": j["no"], "pt": pt, "kolom": kol, "bagian": bagian, "hal": h})
                continue
            y_sebelum = next((x["y"] for x in reversed(jangkar[:idx]) if "no" in x), None)
            y_sesudah = next((x["y"] for x in jangkar[idx + 1:] if "no" in x), None)
            y_bagian = next((x["y"] for x in reversed(jangkar[:idx]) if "bagian" in x), -1)
            atas = max((y_sebelum + j["y"]) / 2 if y_sebelum is not None else j["y"] - 45, y_bagian + 2)
            bawah = (y_sesudah + j["y"]) / 2 if y_sesudah is not None else j["y"] + 45
            y_bagian_bawah = next((x["y"] for x in jangkar[idx + 1:] if "bagian" in x), 99999)
            bawah = min(bawah, y_bagian_bawah - 2)
            isi = [b for b in baris if atas < b["y"] <= bawah and not judul_kolom(b)]
            kata_pt = [(b["y"], w[0], w[4]) for b in isi for w in b["kata"] if xp[0] <= w[0] < xp[1]]
            kol = {nama: " ".join(w[4] for b in isi for w in b["kata"] if a <= w[0] < z)
                   for nama, (a, z) in (kolom_extra or {}).items()}  # dari seluruh rentang baris tim
            pt = re.sub(r"\s+", " ", " ".join(t for _, _, t in sorted(kata_pt))).strip()
            pt = re.sub(r"^(Nama\s+)?Perguruan\s+Tinggi\s*", "", pt)  # judul kolom yang ikut terbaca
            hasil.append({"no": j["no"], "pt": pt, "kolom": kol, "bagian": bagian, "hal": h})
    return hasil
