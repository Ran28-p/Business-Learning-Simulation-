# CI dan kualitas — apa yang diperiksa, apa yang belum

Satu halaman untuk menjawab: *"Kalau semua hijau, apa yang sebenarnya terbukti?"* dan *"Apa yang masih harus saya lakukan sendiri sebelum rilis?"*

## 1. Pemeriksaan lokal tanpa peramban

```bash
node scripts/check-all.mjs            # semua guard + tes Node + tes jsdom (jsdom dipasang --no-save bila belum ada)
node scripts/check-all.mjs --guards   # hanya guard statis, tanpa npm (cepat)
```

Ini menjalankan guard statis dan tes lokal utama. Tes Firebase Realtime Database Emulator punya dependensi serta perintah terpisah; CI menjalankannya di job `lint`. Suite per aplikasi tetap terpisah: `npm test --prefix apps/{spt,accounting,sql-pq,excel}` (Excel butuh `npm ci --prefix apps/excel`).

| Guard / tes | Membuktikan | **Tidak** membuktikan |
|---|---|---|
| `ci-lint` | Sintaks JS/JSON valid, tautan lokal tidak patah, `BLSDialog` dimuat di halaman pemakainya | Halaman benar-benar berjalan |
| `check-colors`, `check-motion` | Warna literal dan hover tak berpelindung tidak bertambah | Tampilan benar, kontras cukup |
| `check-sw`, `check-scripts` | Daftar aset service worker lengkap, urutan skrip di `<head>` | Offline sungguh bekerja di peramban |
| `check-csp` | CSP `<meta>` tiap halaman **tepat** sama dengan kebutuhan halaman (tidak kurang, tidak berlebih), tanpa `'unsafe-eval'` | Tidak ada pelanggaran saat runtime (itu tugas `e2e/csp.spec.mjs`) |
| `check-privacy` | Tanpa pelacak/cookie/permintaan luar tertulis di kode; host eksternal terdaftar; `ref()` Firebase punya aturan | Data tidak bocor lewat jalur yang tidak terduga |
| `check-firebase-rules` | `database.rules.json` tidak membuka akses publik dan sinkron dengan kode; simulator cepat menguji contoh payload | Simulator bukan Firebase; Rules yang aktif di Firebase Console tetap harus diverifikasi |
| Firebase Realtime Database Emulator | Otorisasi Rules sesungguhnya untuk pemilik, pengguna lain, akun anonim, host, dan pemain; dijalankan di CI | Konfigurasi produksi sama dengan berkas lokal; verifikasi deploy tetap perlu |
| `check-vba-lessons` | Mutu kurikulum VBA, ratchet ID pelajaran, dan integritas vendor | Kesetaraan simulator dengan Excel asli |
| `check-staleness`, `test-regulasi` | Daftar regulasi valid, rujukan materi terdaftar, umur pengecekan | **Isi regulasi benar.** Katalog memuat 61 entri: 48 aktif, 41 dipakai dalam materi tanpa verifikasi naskah resmi, dan 6 dipantau |
| `test-csp-privacy-guards` | Guard CSP/privasi benar-benar GAGAL untuk tiap jenis pelanggaran (diuji pada fixture) | — |
| `test-pengajar-ui`, `test-portal-startguide` | Perilaku UI di jsdom | Tampilan di peramban nyata |

## 2. Workflow GitHub Actions

| Workflow | Kapan | Syarat deploy? |
|---|---|---|
| `ci-deploy.yml` | Push dan PR ke `main` | **Ya** — `deploy` menunggu semua job |
| `lighthouse.yml` | PR yang menyentuh HTML/CSS/JS, atau manual | **Belum.** Skor awal lokal tersedia, tetapi belum ada baseline CI yang stabil; jadikan *required check* setelah temuan diperbaiki dan beberapa run stabil |
| `visual-baseline.yml` | Hanya manual | Tidak |
| `materi-review.yml` | (lihat berkas) | Tidak |

Perubahan pada `ci-deploy.yml` di putaran ini: guard CSP, privasi, dan kurikulum VBA masuk job `lint`; tes terkait berjalan di job aplikasi masing-masing (`test-excel` dan `test-portal`). `deploy` punya antrean sendiri (`group: pages`, tanpa pembatalan) sedangkan CI per cabang/PR (`ci-<workflow>-<ref>`). Sebelumnya semua run berbagi grup `pages` dengan `cancel-in-progress: true`, sehingga sebuah run PR bisa membatalkan deploy `main` yang sedang berjalan.

Tes emulator Rules berada di `tests/firebase-rules/` dan berjalan dengan `npm ci --prefix tests/firebase-rules && npm test --prefix tests/firebase-rules`. `check-firebase-rules.mjs` tetap menjadi guard cepat untuk skema dan pemindaian statis; tes emulator memeriksa perilaku Firebase yang sebenarnya.

Emulator menemukan `numChildren()` pada Rules rubric esai tidak didukung. Validasi kini mewajibkan indeks rubric `0` dan `1`; wildcard hanya menerima indeks `0`–`7`, sehingga jumlah kriteria tetap 2–8. Jawaban Kuis Langsung juga kini hanya dapat ditulis oleh UID yang sudah terdaftar sebagai pemain.

### Lighthouse
`lighthouserc.json` menilai 7 halaman (portal, SPT, Accounting, Excel, SQL-PQ, Game Hub, Pengajar), 2 kali lari tiap halaman. **Menggagalkan job:** skor aksesibilitas < 0,9, dan pelanggaran kontras, label formulir, nama tombol/tautan, alt gambar, judul, `lang`, viewport. **Hanya peringatan:** best-practices < 0,9, SEO < 0,85, performa < 0,7, `target-size`, total byte > 3,5 MB. Performa di runner CI berfluktuasi ±10 poin; jangan jadikan error tanpa data beberapa minggu.

#### Pengukuran lokal

Diukur 2026-11-13 pada Windows dengan Lighthouse 12.1.0, Chromium Playwright, dan `e2e/serve.mjs`; dua kali per halaman. Laporan tetap lokal. Server uji tidak mengompresi respons, jadi audit kompresi tidak mewakili hosting produksi. Ini bukan baseline CI Ubuntu.

| Halaman | Aksesibilitas | Praktik terbaik | SEO | Performa (dua run) |
|---|---:|---:|---:|---:|
| Portal | 100% | 93% | 100% | 83–84% |
| SPT | 100% | 93% | 90% | 65% |
| Accounting | 72% | 96% | 90% | 62–63% |
| Excel | 95% | 96% | 100% | 58% |
| SQL-PQ | 100% | 96% | 100% | 62–85% |
| Game Hub | 100% | 100% | 100% | 90–96% |
| Pengajar | 100% | 96% | 100% | 99% |

Tindak lanjut lokal 2026-11-26: Accounting dan Excel mencapai aksesibilitas 100% tanpa audit berbobot yang gagal pada dua run masing-masing; temuan ARIA, kontras, dan `target-size` lokal sudah diperbaiki. Ini belum membuktikan hasil Lighthouse CI Ubuntu atau kondisi semua perangkat. Performa dua run: Accounting 38–39%, Excel 59–66%; tetap sebagai peringatan karena server uji lokal tidak mengompresi respons dan pengukuran CI belum tersedia. Jangan turunkan ambang untuk menyamarkan temuan.

ExcelJS kini baru dimuat saat ekspor. Skor Excel naik dari 41% ke 58%; potensi penghematan JavaScript tak terpakai turun dari 764 KiB ke 127 KiB. Service worker tetap menyimpan ExcelJS saat instalasi agar ekspor pertama tetap bekerja offline. Audit kompresi lokal masih memperkirakan penghematan 367 KiB karena server uji tidak mengompresi berkas.

Lighthouse 12 memakai ID audit `target-size`, bukan `tap-targets`. Konfigurasi memakai ID yang tercatat oleh run; audit ini tetap berstatus peringatan.

### Uji visual
4 tes visual di `e2e/portal-visual.spec.mjs` dilewati selama tidak ada baseline. Cara membuatnya:
1. Actions → **Visual baseline** → Run workflow (pada cabang yang tampilannya sudah Anda setujui).
2. Unduh artifact, **lihat gambarnya**, lalu commit `e2e/portal-visual.spec.mjs-snapshots/`.
3. Tambahkan `env: VISUAL: '1'` pada langkah Playwright di job `e2e`.

Baseline dibuat di CI (ubuntu) karena render font berbeda antar OS. Baseline yang tidak dilihat dulu mengesahkan tampilan yang salah.

## 3. Bukti dan validasi yang masih diperlukan

- Baseline visual resmi di GitHub Actions (Ubuntu); snapshot lokal Windows tidak dipakai karena beda render.
- Run Lighthouse di GitHub Actions untuk membandingkan hasil lintas-platform.
- Firebase nyata: satu guru dan dua siswa di perangkat berbeda.
- Staging dengan DevTools Console: login email-link, Kuis Langsung, sinkron cloud, dan pembaruan service worker.
- Perangkat fisik: Android Chrome, iOS Safari, dan tablet; NVDA atau TalkBack pada portal dan Ruang Pengajar.
- Cetak/PDF dan uji pengguna.
- Tinjauan regulasi oleh ahli.

Playwright penuh sebelumnya lulus secara lokal: 168 tes lulus dan 4 tes visual dilewati karena baseline resmi belum ada. Setelah perubahan ExcelJS, `payroll.spec.mjs` lulus 9 tes dan `offline-shell.spec.mjs` lulus 5 tes; tiga uji privasi terarah juga lulus. `e2e/csp.spec.mjs` lulus, termasuk uji bahwa halaman berita SPT tidak meminta feed pihak ketiga.

Validasi tambahan 2026-11-26:

- Preview lokal `http://127.0.0.1:5500/` dan GitHub Pages merespons HTTP 200. Smoke test produksi hanya membaca halaman.
- Playwright terarah ke preview lokal lulus 22/22: cloud sync memakai Firebase tiruan; Kuis Langsung memakai mode lokal; offline shell menguji service worker. Ini bukan bukti alur Firebase live atau perangkat fisik.
- Perbandingan read-only Rules di Firebase Console menemukan divergensi dari `database.rules.json`: Rules aktif tidak memiliki `liveRooms`; karena itu pembuatan room ditolak di `liveRooms/$code/meta` (`permission_denied`). Aktif `portalSync` juga mengizinkan `gamehub` dan semua provider terautentikasi, termasuk anonim; berkas lokal hanya mengizinkan `accounting|excel|sqlpq` dan menolak provider anonim. Tidak ada Rules yang diubah atau dipublikasikan.
- Uji Firebase live membuat akun anonim sementara, tetapi tidak membuat room. Akun uji dihapus. Jangan samakan Emulator dengan Rules aktif atau deploy berkas lokal sebelum tinjauan dan izin terpisah.
- Lighthouse CI Ubuntu run [45859490197](https://github.com/Ran28-p/Business-Learning-Simulation-/actions/runs/45859490197) menyelesaikan 14 pengukuran, tetapi job gagal: SPT dan Excel gagal audit kontras; Accounting mendapat aksesibilitas 0,72 dan gagal kontras. Performa SPT menjadi peringatan (0,53–0,64). Laporan ada di log run; GitHub artifact tidak terbentuk.
- Lighthouse CI run [45861175134](https://github.com/Ran28-p/Business-Learning-Simulation-/actions/runs/45861175134) (run #2 di `main`) selesai dengan 14 pengukuran, tetapi tetap gagal pada kontras SPT, Accounting, dan Excel; aksesibilitas Accounting 0,72. Ada peringatan performa Accounting (0,52–0,58) dan ukuran target. Run #3 belum disetujui atau dijalankan.
- Visual baseline run [45861371296](https://github.com/Ran28-p/Business-Learning-Simulation-/actions/runs/45861371296) gagal saat memasang Chromium: Playwright 1.55.0 tidak mendukung `ubuntu26.04-x64`; pembuatan baseline dilewati dan artifact tidak terbentuk. Workflow kini dipatok ke `ubuntu-24.04`; retry menunggu persetujuan baru.
- Tiga run Lighthouse yang selesai, baseline yang ditinjau, dan gate CI tetap belum terpenuhi.

## 4. Urutan sebelum rilis
1. `node scripts/check-all.mjs` → hijau.
2. `cd e2e && npm ci && npx playwright install chromium && npm test` → hijau (termasuk `csp.spec.mjs`).
3. Staging: buka tiap modul dengan DevTools → Console; coba masuk email-link dan Kuis Langsung (CSP).
4. Lighthouse → tidak ada error aksesibilitas. Pengukuran lokal saat ini masih gagal pada Accounting dan Excel; tinjau ulang sesudah temuan diperbaiki.
5. Tinjauan ahli atas `docs/TINJAUAN-REGULASI.md` (`node scripts/regulasi-review-pack.mjs` untuk menyegarkan).
