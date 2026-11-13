# Rencana implementasi (setelah Phase 0)

Selesai di r140: Phase 0 (4 dokumen); Phase 2 hampir tuntas (label SPT, semantik tabel Accounting, `BLSDialog` + migrasi 54 `confirm/alert`, guard CI, tes). Phase 2 selesai di r142 (heading/landmark + helper tabel di 4 halaman lain); sisa kecil: landmark `faktur_bupot`, toast untuk pesan sukses.

Urutan berikut, satu fase per putaran, tes hijau sebelum lanjut:
1. ~~Phase 2~~ selesai r142. **Berikutnya Phase 1** (token/warna) — sebaiknya dengan Chromium untuk perbandingan visual.
2. **Phase 1:** lapis token sudah lengkap; ratchet warna terpasang (r143, `scripts/check-colors.mjs`, 465 warna hardcoded dikunci). Sisa: migrasi nilai ke `var(--ds-*)` per modul — **butuh Chromium** untuk bandingkan light/dark.
3. ~~Phase 3~~ selesai r144: `scripts/check-motion.mjs` (aturan keras + ratchet), hover tombol dibungkus `@media (hover: hover)`, scroll JS hormati reduced-motion.
4. **Phase 4–7:** workspace per modul (portal → SPT/Accounting → Excel/SQL → Game Hub/Pengajar). Perlu browser untuk verifikasi visual — **butuh Chromium terpasang**.
5. **Phase 8 (bagian non-browser selesai r145):** peta pemuatan, `defer` di `<head>`, precache lengkap + validasi (`check-sw`, `check-scripts`). Sisa: E2E, visual regression, responsif, uji offline nyata, lazy-load ExcelJS (menunggu uji browser).
6. **Phase 9:** QA penuh (E2E, viewport 360–1440, light/dark).

Blocker: Playwright Chromium tidak tersedia di sandbox ini → E2E, screenshot baseline, dan tes viewport NOT RUN/BLOCKED sampai dijalankan di mesin Ran (`cd e2e && npx playwright install chromium && npm test`).

## Status r149
Tahap B–F dikerjakan (tanpa verifikasi browser). Sisa: Tahap G (QA/rilis) dan penutupan checklist `CHECKLIST-uji.md`; uji nyata Kuis Langsung 3 perangkat; ExcelJS lazy-load setelah uji ekspor offline.
