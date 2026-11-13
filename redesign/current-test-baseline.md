# Baseline tes — Phase 0 (r140)

- **Basis:** working tree hasil ekstraksi `build.zip`; HEAD git `82344dd` (2026-11-03) + perubahan tak ter-commit (versi arsip 139). Tidak ada `git push`/deploy.
- **Tanggal:** 2026-11-10 · **Environment:** Linux sandbox, Node v22.23.4, `jsdom` tersedia di `node_modules` ZIP.
- Status: PASS / FAIL / BLOCKED / NOT RUN. Bukti lama (`final-qa-report.md` putaran 136/137) berstatus **historis**.

| Command | Status | Hasil |
|---|---|---|
| `node scripts/ci-lint.mjs` | PASS | 19 HTML, 203 link lokal, 20 CSS, PPN sinkron 11% |
| `node scripts/check-firebase-rules.mjs` | PASS | 209 lulus, 0 gagal |
| `npm --prefix apps/spt test` | PASS | semua file lulus |
| `npm --prefix apps/accounting test` | PASS | 8310 + 17 assertion, 0 gagal |
| `npm --prefix apps/sql-pq test` | PASS | termasuk 1040 assertion pembahasan |
| `npm --prefix apps/excel test` | PASS | 420 assertion; `jsdom` ada, tes workbook berjalan |
| 15 file `tests/*.mjs` (root) | PASS | analytics 130, cloudsync 106+11, gamehub 96+8, livequiz 37286+31, modul-pajak 257, payroll-ter 134, portal-progress 132, regulasi 49, knowledge-schema 38, form-pembahasan 42, pembahasan-angka 50, tax-career 231 |
| `node tests/test-a11y-forms.mjs` (baru, r140) | PASS | 169 lulus, 0 gagal |
| Playwright E2E (`e2e/`) | **PASS 139/139** (dilaporkan Ran, 11 Nov, ZIP _147) | gagal sebelumnya (`gamehub-quiz` esai) diperbaiki dengan klik `.bls-dlg__btn--ok`; hijau setelah perbaikan |
| Login Firebase nyata, Kuis Langsung lintas perangkat | NOT RUN | butuh proyek Firebase + perangkat nyata |
| Screenshot baseline / visual regression | NOT RUN | butuh browser (lihat E2E) |
| Android fisik | NOT RUN | — |

Catatan: kegagalan `jsdom` yang dilaporkan di audit awal tidak terulang di ZIP ini; di CI, `npm install --no-save jsdom` sudah ada pada job Excel/portal.
