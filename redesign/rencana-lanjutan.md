# Rencana Pengembangan Lanjutan (setelah r145)

Dikerjakan **di lokal** (butuh browser). Basis: ZIP `_145`. Tiap tahap = satu putaran: ubah → tes hijau → naikkan cache SW → commit.

## Status terkini
**Sudah selesai (r140–r145):** Phase 0 (baseline/audit) · Phase 2 (label SPT, semantik tabel, `BLSDialog` ganti 54 `confirm/alert`, heading/landmark) · Phase 1 (lapis token + ratchet warna) · Phase 3 (guard motion, hover, reduced-motion JS) · Phase 8 non-browser (`defer` head, precache lengkap).

**Belum:** semua yang butuh browser — E2E, visual regression, responsif, offline nyata, migrasi warna, redesign layout (Phase 4–7), QA akhir (Phase 9).

**Guard otomatis yang sudah aktif (jangan dilanggar, jalankan sebelum commit):**
```
node scripts/ci-lint.mjs && node scripts/check-colors.mjs && node scripts/check-motion.mjs \
  && node scripts/check-sw.mjs && node scripts/check-scripts.mjs && node scripts/check-firebase-rules.mjs
npm --prefix apps/spt test; npm --prefix apps/accounting test; npm --prefix apps/sql-pq test; npm --prefix apps/excel test
for t in tests/*.mjs; do node $t || echo FAIL $t; done      # test-a11y-forms & test-bls-dialog butuh: npm i --no-save jsdom
```
Aturan emas tiap tahap: **ID/name elemen, struktur data localStorage/Firebase, engine hitung (PPh/PPN/jurnal/rumus/SQL) tidak diubah.** Layout boleh berubah, logika tidak.

---

## Tahap A — Gerbang verifikasi lokal (WAJIB pertama, ±1 hari)
Tujuan: tahu kondisi nyata sebelum mengubah apa pun.
1. `cd e2e && npm i && npx playwright install chromium && npm test`. Catat lulus/gagal.
2. **Kemungkinan gagal yang sudah saya antisipasi:** `gamehub-quiz.spec.mjs` (konfirmasi "Akhiri" kini `BLSDialog`: klik `.bls-dlg__btn--ok`), spec dialog/formulir SPT. Perbaiki *spec* bila hanya selektor yang berubah; perbaiki *kode* bila perilaku rusak.
3. **Offline nyata:** buka tiap app online → DevTools › Application › Service Workers → Offline → muat ulang. Harus tampil penuh di kunjungan pertama (precache baru r145). Catat aset yang gagal.
4. **Baseline visual:** screenshot portal, SPT, Accounting, Excel, SQL-PQ, Game Hub, Pengajar × lebar 360 / 768 / 1280 × light/dark → simpan `e2e/__screenshots__/` (atau pakai `toHaveScreenshot`, `npm run test:update` untuk membuatnya).
5. Uji manual dialog baru: Tab terkurung, Escape, fokus kembali, di Chrome Android (360 px).
6. Lighthouse (Accessibility, Best Practices, Performance) per halaman utama → simpan skor sebagai pembanding.
**Selesai bila:** E2E hijau (atau kegagalan terdaftar & dipahami), baseline screenshot tersimpan, `current-test-baseline.md` diperbarui (E2E: PASS/FAIL).

## Tahap B — Phase 4: Portal (±1–2 hari) — r148: urutan bagian + warna emas selesai; sisa: verifikasi visual
**Tujuan pengguna:** langsung lanjut belajar; tahu progres.
- Hero ringkas + kartu **"Lanjutkan belajar"** (dari data progres yang sudah ada — tanpa field baru).
- Urutan: Lanjutkan → Modul → Progres → Pencapaian → Cloud/Pengajar (yang sekunder dilipat).
- Empty state ramah untuk pengguna baru; skeleton/loading untuk sinkron cloud.
- Migrasi warna portal ke `var(--ds-*)` (`css/portal.css`), lalu `node scripts/check-colors.mjs --update`.
- Verifikasi dark mode & 360 px.
**Tes pelindung:** `test-portal-progress`, `test-cloudsync`, `test-analytics`, e2e portal. **Jangan ubah:** kunci localStorage, alur login/impor/cloud.
**Selesai bila:** screenshot portal 3 lebar × 2 tema tidak ada overflow/teks terpotong; skor a11y ≥ baseline; `color-baseline` turun.

## Tahap C — Phase 5: SPT + Accounting (±3–5 hari, pecah dua putaran)
**C1 SPT** — workspace: sidebar langkah (Induk → Lampiran I–IV), indikator kelengkapan per lampiran, tombol Simpan/Reset konsisten, panel hasil/pembahasan rapi. Tabel formulir: bungkus overflow horizontal di 360 px (jangan ubah struktur tabel/ID). Muat `a11y-tables.js` bila ada tabel ber-`th`.
**C2 Accounting** — panel siklus akuntansi (Jurnal → Buku Besar → Neraca Saldo → Laporan), ringkasan di atas, tabel sticky header, rapikan `style=` inline bertahap (ratchet warna turun). Persediaan/Faktur/PPN: hanya tampilan.
**Tes pelindung:** `npm test` SPT (semua) & Accounting (8300+ assertion), `test-form-pembahasan`, `test-pembahasan-angka`, `test-a11y-forms`. **Jangan ubah:** `tax-engine`, engine jurnal, answer key.
**Selesai bila:** semua tes angka identik hijau; isi 1 formulir lengkap & selesaikan 1 kasus siklus end-to-end manual; screenshot 3 lebar.

## Tahap D — Phase 6: Excel + SQL/Power Query (±3 hari)
- **Excel:** formula bar + umpan balik hasil di samping grid; grid tetap bisa discroll di 360 px; pesan benar/salah via `BLSDialog.toast` (non-blokir).
- **SQL-PQ:** editor | hasil | skema dalam tab di mobile; status eksekusi jelas; riwayat dataset.
- Pertimbangkan `exceljs.min.js` (947 KB) lazy-load **hanya** setelah uji offline ekspor lulus (precache-kan dulu).
**Tes pelindung:** `npm test` Excel (420) & SQL-PQ (1040+), e2e excel-interactive. **Jangan ubah:** generator soal, grader, SQL.js.

## Tahap E — Phase 7: Game Hub + Pengajar (±2 hari)
- Game Hub: lobi/soal/papan peringkat jelas di mobile; animasi hanya `opacity/transform`; timer terbaca; `BLSDialog` sudah dipakai.
- Pengajar: tabel impor/analitik responsif, status validasi impor, ekspor CSV jelas.
**Tes pelindung:** `test-livequiz`, `test-livequiz-ui`, `test-analytics`, e2e gamehub-quiz (2 peserta). **Jangan ubah:** state Firebase realtime, skema ruang.
**Uji nyata:** Kuis Langsung 1 guru + 2 siswa di perangkat berbeda (butuh proyek Firebase).

## Tahap F — Sisa utang teknis (selipkan antar tahap)
- Migrasi warna per modul sambil mengerjakan layoutnya (`--update` baseline tiap selesai; target: hanya turun).
- 86 `:hover` tanpa `@media (hover: hover)` → bungkus saat menyentuh file CSS tersebut (ratchet motion).
- Landmark `main` di `faktur_bupot`; toast untuk pesan sukses non-blokir.
- Pesan sukses/gagal: pilih `toast` (informasi) vs `alert` (butuh keputusan) — konsisten.

## Tahap G — Phase 9: QA & rilis (±2 hari)
1. Semua guard + semua tes + E2E hijau; `redesign/final-qa-report.md` diperbarui dengan bukti **nyata** (bukan historis).
2. Matriks: Chrome desktop, Chrome Android (360×800), Safari iOS bila ada; light/dark; offline kunjungan kedua & pertama.
3. Lighthouse ≥ baseline Tahap A di tiap halaman.
4. Bump semua `CACHE_NAME`; commit; deploy staging; cek SW ter-update (tidak ada cache usang).
5. Catat `known-limitations.md` yang masih terbuka. Baru boleh disebut release-ready.

---

## Cara kerja per putaran
1. Branch baru → ubah **satu modul** → jalankan guard + tes modul → screenshot → bandingkan baseline.
2. Naikkan `CACHE_NAME` app yang disentuh (`check-sw` memastikan precache lengkap).
3. `node scripts/check-colors.mjs --update` / `check-motion.mjs --update` **hanya** bila angka turun.
4. Perbarui `redesign/final-qa-report.md` (bagian putaran) dengan hasil tes asli.
5. ZIP/commit: struktur folder sama persis dengan aslinya.

## Risiko & mitigasi
| Risiko | Mitigasi |
|---|---|
| Layout baru merusak input/ID yang dipakai engine | Jangan ubah ID/name; tes angka tiap modul |
| Cache lama menampilkan CSS/JS usang | Bump `CACHE_NAME` + uji "update SW" |
| Dark mode berubah saat ganti hex → token | Bandingkan screenshot light/dark sebelum `--update` |
| Dialog baru memblokir alur lama | Handler yang memakai `BLSDialog.confirm` kini `async`; uji klik batal/lanjut |
| Kuis Langsung hanya teruji di jsdom | Uji 3 perangkat nyata di Tahap E |

## Urutan ringkas
**A (verifikasi) → B (portal) → C1 (SPT) → C2 (Accounting) → D (Excel+SQL) → E (Game Hub+Pengajar) → G (QA/rilis)**, dengan F (utang teknis) dikerjakan bersama tiap tahap.
