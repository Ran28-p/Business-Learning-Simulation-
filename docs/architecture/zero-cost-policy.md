# Kebijakan biaya Rp0 — pembaruan regulasi

Target: seluruh fitur pembaruan regulasi berbiaya Rp0 dan tidak bergantung pada layanan berbayar.

| Komponen | Dipakai | Biaya |
|---|---|---|
| Penjadwal & CI | GitHub Actions (repo publik gratis; repo privat memakai kuota menit bulanan, job ini < 1 menit) | Rp0 |
| Notifikasi | Issue + assignee, notifikasi GitHub | Rp0 |
| Runtime skrip | Node.js bawaan runner, **tanpa dependensi npm** | Rp0 |
| Sumber data | halaman publik JDIH/BPK, satu permintaan per alamat per bulan | Rp0 |
| Penyimpanan | berkas JSON di repo | Rp0 |

Dilarang dan tidak ada di kode: API AI berbayar, OCR/PDF berbayar, database/hosting/monitoring berbayar, layanan yang butuh kartu kredit,
fallback otomatis ke AI berbayar, dan secret tambahan. AI hanya berjalan saat pengguna menjalankannya sendiri; Actions tidak memanggil AI.

Pemeriksaan: `grep -rniE "openai|anthropic|api[_-]?key|secrets\." scripts .github/workflows` tidak boleh menemukan pemakaian layanan berbayar
(`secrets.GITHUB_TOKEN` bawaan tidak dipakai; workflow memakai `github.token`).

Etika akses: `User-Agent` mengenali proyek, satu permintaan per alamat, batas waktu 20 detik, tanpa percobaan ulang beruntun. Jangan menambah
frekuensi di atas bulanan atau melewati blokir bot sebuah situs.
