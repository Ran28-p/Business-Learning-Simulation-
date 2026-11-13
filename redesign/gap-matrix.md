# Gap matrix (Phase 0, r140)

Berdasarkan pembacaan source, `known-limitations.md`, dan metrik grep. Kolom "Tes pelindung" = tes yang harus tetap hijau.

| Halaman | Tujuan pengguna | Kondisi & masalah | Fungsi berisiko | Rekomendasi | Tes pelindung |
|---|---|---|---|---|---|
| Portal (`index.html`) | Lanjut belajar, lihat progres | Nav bagian sticky; Continue Learning ada. 16 script sinkron | progres lintas modul, cloud sync, auth | Poles empty/loading state; `defer` selektif | test-portal-progress, cloudsync, e2e portal-ui |
| SPT | Isi 1771 + lampiran, kuis | Layout lama. Label input kini lengkap (r140). 31 `confirm/alert`; 26 script sinkron | ID/name input dipakai engine, simpan draft, PPh | Workspace dengan status kelengkapan; helper dialog | spt `npm test`, test-form-pembahasan, test-a11y-forms |
| Accounting | Siklus akuntansi, faktur/PPN, Kartu Persediaan | Tabel kini ber-scope + nama (r140). 13 `confirm/alert`; style inline di beberapa tabel | engine, answer key, persediaan | Panel siklus; rapikan style inline bertahap | accounting `npm test` (8300+) |
| Excel | Latihan rumus + ekspor | Grid sudah ada; 8 script | generator, ekspor workbook | Formula bar/feedback tanpa ubah engine | excel `npm test`, e2e excel-interactive |
| SQL/Power Query | Editor, hasil, transformasi | 26 script sinkron; 0 dialog native | SQL.js/WASM, grading | Load-order map → `defer` aman | sql-pq `npm test` |
| Game Hub | Kuis langsung | 6 `confirm/alert` | state Firebase realtime, timer | Animasi hanya visual; state tak disentuh | test-livequiz(-ui), e2e gamehub-quiz |
| Ruang Pengajar | Impor, validasi, ekspor | 5 script | parsing CSV lokal, analitik | Tabel terbaca, status impor | test-analytics |

Keputusan: **tidak ada** rewrite; perubahan r140 hanya atribut aksesibilitas + 1 helper + bump cache SW.
