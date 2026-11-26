# Privasi dan keamanan klien — audit Tahap 8

Dokumen ini melengkapi `SECURITY.md` (model ancaman, aturan Firebase). Fokusnya: **data apa yang disimpan atau keluar dari peramban**, ke mana, dan apa yang menjaganya. Ringkasan untuk pengguna ada di [`privacy.html`](../privacy.html). Penjaga otomatis memeriksa sumber daya eksternal dan jalur Firebase; pembaruan dokumen ini tetap perlu dilakukan saat alur data berubah.

| Penjaga | Perintah | Yang dibuktikan |
|---|---|---|
| Privasi | `node scripts/check-privacy.mjs` | Tanpa SDK analitik, cookie, `sendBeacon`, geolokasi, kamera/mikrofon; sumber daya HTML/CSS/runtime hanya dari Firebase yang diizinkan; tanpa `fetch`/XHR/WebSocket langsung; semua `ref('…/')` Firebase punya aturan di `database.rules.json`. |
| CSP | `node scripts/check-csp.mjs` | Setiap halaman punya `<meta http-equiv="Content-Security-Policy">` yang **tepat** sama dengan kebutuhan halaman itu (tidak kurang, tidak berlebih), tanpa `'unsafe-eval'`. `--write` menulis ulang kebijakan dari isi halaman. |
| CSP di peramban | `cd e2e && npx playwright test csp.spec.mjs` | Tidak ada `securitypolicyviolation` saat 13 halaman dibuka. **Belum pernah dijalankan** (lihat "Belum terverifikasi"). |

## 1. Apa yang meninggalkan peramban

Sumber daya otomatis hanya berasal dari Firebase. Font dan Intro.js kini disajikan dari berkas lokal. Tautan rujukan materi membuka situs luar hanya setelah pengguna memilihnya.

| Jalur | Kapan | Data yang terkirim | Halaman |
|---|---|---|---|
| Firebase (`gstatic.com` untuk SDK; `*.firebasedatabase.app`, `identitytoolkit`, `securetoken` untuk data) | Hanya setelah pengguna **masuk** (email link) atau memakai **Kuis Langsung** | Lihat bagian 2. | Portal, SPT, Accounting, Excel, SQL-PQ, Game Hub |

Tidak ada cookie, analitik, iklan, atau pelacak pihak ketiga. Ruang Pengajar (`apps/pengajar`) **tidak melakukan permintaan jaringan sama sekali**: berkas rekap dibaca di peramban dan CSP-nya menolak semua host luar.

Intro.js 7.2.0 yang dipakai untuk tur Accounting berlisensi AGPL-3.0 dan juga ditawarkan dengan lisensi komersial. Lihat `vendor/introjs/LICENSE.md` dan `vendor/introjs/SOURCE.md`; tinjau ketentuan sebelum distribusi komersial.

## 2. Data di Firebase (hanya bila pengguna masuk/memakai Kuis Langsung)

| Jalur RTDB | Isi | Siapa bisa baca | Dasar |
|---|---|---|---|
| `users/{uid}` | XP, level, riwayat skor SPT, **email**, nama tampilan | Hanya pemilik uid | `database.rules.json` |
| `portalSync/{uid}/{unit}` | Progres Accounting/Excel/SQL-PQ (JSON string, ≤ 2.000.000 karakter) | Hanya pemilik uid | idem |
| `liveRooms/{KODE}` | Soal, jawaban, skor kuis; nama panggilan peserta (login anonim) | Host penuh; peserta harus bergabung sebelum menulis jawaban dan hanya dapat menulis miliknya; nama terlihat di ruang itu | idem |

**Data pribadi yang dikumpulkan:** email dan nama tampilan (akun), nama panggilan (kuis). NPWP dan nama WP di formulir SPT **tidak pernah dikirim**; hanya `localStorage` (bagian 3). Formulir kini menampilkan peringatan untuk memakai data fiktif.

**Penghapusan:** tombol **Hapus data saya** di portal menghapus data latihan yang terdaftar di browser ini dan, untuk akun email yang masuk, menghapus `users/{uid}` serta `portalSync/{uid}` dengan satu update multi-path. Aturan mengizinkan hanya pemilik uid. Tutup tab modul lain sebelum menghapus agar data yang masih terbuka tidak tersimpan ulang. Tombol tidak menghapus akun autentikasi Firebase, ekspor yang sudah diunduh, data perangkat lain, atau `liveRooms`. Hapus ruang Kuis Langsung dari layar host. Firebase Realtime Database Emulator menguji Rules lokal di CI; staging tetap diperlukan untuk memastikan Rules produksi sama dengan berkas ini.

## 3. Data di peramban (localStorage / sessionStorage)

Daftar di bawah dihasilkan oleh `node scripts/check-privacy.mjs --inventory`. Tidak ada data yang dikirim dari kunci-kunci ini ke luar, kecuali yang tertulis di bagian 2 (`unified_portal_session`, `cloudsync_*`).

| Kunci | Berkas pemakai | Sifat data |
|---|---|---|
| `unified_portal_session`, `emailForSignIn`, `portal_display_name`, `portal_user_name`, `unified_last_module`, `spt_pending_email`, `spt_pending_name` | `js/auth.js`, `js/portal.js`, `js/shared/cloud-sync.js`, `apps/spt/*` | **Pribadi**: sesi, email/nama |
| `cloudsync_v1`, `cloudsync_device_v1` | `js/shared/cloud-sync.js` | Status sinkron, id perangkat acak |
| `spt_npwp`, `spt_nama_wp`, `draft_lampiran_*`, `nilai_lampiran_*`, `draft_spt_1771_induk`, `L2_*`, `L3_*`, `L4_*`, `spt_1771_induk_kasus_id` | `apps/spt/formulir_spt/*` | Isian formulir latihan (diharapkan data fiktif) |
| `spt_simulator_data`, `spt_tax_career_progress` | `apps/spt/*` | Progres belajar |
| `ACT_MASTER_PROGRESS` | `apps/accounting` | Progres belajar |
| `progress`, `excel_question_history` | `apps/excel` | Progres belajar |
| `bls.excel.vba.v1`, `bls.excel.vba.packs.v1` | `apps/excel/interactive` | Progres, draf kode, dan paket pengajar VBA. `v1` tampil di kartu Excel Progres Saya dan ikut ekspor/impor portal; tidak disinkronkan ke cloud |
| `sqlpq_progress_v1`, `sqlpq_dataset_history_v1`, `sqlpq_theme` | `apps/sql-pq` | Progres dan preferensi |
| `simspt_bupot_history_v1`, `simspt_faktur_history_v1` | `apps/spt/faktur_bupot` | Riwayat latihan faktur/bupot (fiktif) |
| `gamehub_state_v1`, `livequiz_host_v1`, `livequiz_name_v1`, `livequiz_local_uid` | `apps/game-hub`, `js/shared/livequiz-room.js` | Progres, kuis tersimpan, dan nama panggilan |
| `theme`, `portal_theme`, `preferredPaperSize` | beberapa | Preferensi tampilan |

Tombol hapus juga membersihkan riwayat Excel (`excel_question_history`), kunci progres lama (`progress`), dan data VBA Interaktif (`bls.excel.vba.*`). Preferensi tampilan tidak dihapus.

## 4. Content-Security-Policy

Dipasang lewat `<meta>` karena hosting statis tidak mengirim header HTTP. Dasar kebijakan (semua halaman):

```
default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';
img-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'none' (atau authDomain Firebase)
script-src 'self' [+ host yang dipakai halaman]
```

- Halaman tanpa Firebase tidak mengizinkan Firebase; halaman Firebase mengizinkan hanya host SDK/auth/RTDB yang dipakai.
- `'wasm-unsafe-eval'` hanya untuk SQL-PQ (sql.js).
- `'unsafe-eval'` dilarang oleh penjaga.
- **JavaScript inline:** `'unsafe-inline'` sudah dihapus dari `script-src`. `scripts/check-csp.mjs` mewajibkan nol blok skrip executable dan nol atribut handler, termasuk markup HTML yang dibentuk di berkas JavaScript. Blok `application/json` dikecualikan karena tidak dieksekusi. `style-src` masih mengizinkan inline style.
- **Keterbatasan `<meta>`:** `frame-ancestors`, `report-uri`, dan `sandbox` tidak didukung. Perlindungan clickjacking dan pelaporan pelanggaran butuh header HTTP (mis. lewat Cloudflare/Netlify bila hosting dipindah).

## 5. Belum terverifikasi

- Full Playwright suite sudah dijalankan ulang: 168 tes lulus dan 4 tes visual dilewati karena baseline belum diaktifkan. Tiga uji browser privasi terarah juga lulus.
- Daftar `connect-src`/`frame-src` Firebase disusun dari kode dan dokumentasi SDK 9.6.1, bukan dari pengamatan lalu lintas nyata.
- Penghapusan Firebase belum diuji pada proyek staging nyata. Jalankan dengan akun uji dan periksa kedua jalur sudah tidak ada.
- Tidak ada uji penetrasi, pemindaian kerentanan dependensi pihak ketiga yang divendor, atau tinjauan hukum (UU PDP).

## 6. Kekurangan yang diketahui

1. Tinjauan kepatuhan UU PDP dan penetapan pengendali data/kontak resmi masih memerlukan pihak yang berwenang.
2. Tombol hapus tidak menghapus akun autentikasi Firebase atau ruang Kuis Langsung; pengguna perlu menghapus ruang dari layar host.
3. Email tersimpan di `users/{uid}` dan sesi autentikasi dikelola Firebase di browser tanpa enkripsi tambahan.
