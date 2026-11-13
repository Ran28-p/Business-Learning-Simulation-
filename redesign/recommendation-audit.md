# Audit rekomendasi vs source aktual (r140)

Sumber: `Rencana pengembangan web.md` (evaluasi 10 Nov 2026). Dicocokkan dengan source.

| Klaim rencana | Verifikasi di source | Status |
|---|---|---|
| ±77 input SPT tanpa label | Terbukti: 77 statis (Induk 38, L-I 12, L-II 6, L-III 3, L-IV 18) + 11 input dinamis (L-II 4/baris, L-III 7/baris) | **Diperbaiki r140** (`aria-label`, tes `test-a11y-forms.mjs`) |
| Tabel Accounting tanpa `caption`/`scope` | Terbukti: 0 `<caption>`/`scope=` di 23 `<table>` | **Diperbaiki r140** via `js/shared/a11y-tables.js` (scope + nama tabel dari judul terdekat) |
| `confirm()`/`alert()` banyak | Grep: spt 31, accounting 13, game-hub 6, excel 3, js/ 1 → kini 0 native | **Diperbaiki r140**: semua diganti `BLSDialog` (`js/shared/bls-dialog.js`); guard di `scripts/ci-lint.mjs` |
| Script sinkron | `<script src>` tanpa `defer`: spt 26, sql-pq 26, portal 16, accounting 9, game-hub 11, excel 8 | Terbuka (Phase 8; perlu load-order map) |
| `transition: all`, `console.log` | 0 temuan | Sudah bersih |
| Warna hardcoded | ±402 hex di CSS shared+modul | Diukur 465 literal di properti aturan; dikunci ratchet (r143); migrasi nilai menunggu verifikasi visual |
| Cache SW rawan lupa dinaikkan | Terbukti manual; r140 menaikkan SPT & Accounting | Terbuka (validasi CI) |
| Laporan QA tidak sinkron | `final-qa-report.md` memuat 136/137 | Ditandai historis; bagian r140 ditambahkan |
| Excel `jsdom` hilang | Tidak terulang di ZIP ini | Tidak berlaku di sini |
| Layout per-modul belum dirombak | Sesuai `known-limitations.md` | Terbuka (Phase 4–7) |
