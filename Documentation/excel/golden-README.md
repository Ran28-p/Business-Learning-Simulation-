# Konformansi simulator VBA terhadap Excel asli

Simulator VBA (`interactive/js/vba-interpreter.js`) hanya boleh dipercaya sebagai alat belajar jika perilakunya sama dengan Excel.
Karena perilaku asli tidak bisa dipastikan dari dokumentasi saja, ada **suite golden**:

1. `node tests/generate-vba-conformance-bas.mjs` membuat `golden/KonformansiVBA.bas` (sudah dikomit).
2. Di **Excel desktop dengan pengaturan regional Indonesia** (pemisah desimal koma): buat buku kerja baru, simpan sebagai `.xlsm`,
   tekan `Alt+F11` → *File → Import File…* → pilih `KonformansiVBA.bas`.
3. Jalankan makro `JalankanKonformansi` (F5). Hasil ditulis ke `vba-golden.txt` di folder yang sama dengan `.xlsm`.
4. Salin `vba-golden.txt` ke `tests/golden/vba-golden.txt` lalu jalankan `node tests/test-vba-conformance.mjs`.
5. Setiap kasus `BEDA` berarti simulator berbeda dari Excel: perbaiki simulator (bukan golden), lalu ulangi.

Kasus bertanda `unverified` di `vba-conformance-cases.mjs` adalah perilaku yang belum bisa dipastikan tanpa Excel asli.
Selama golden belum ada, tes hanya memeriksa bahwa semua kasus bisa dijalankan tanpa crash dan mencetak daftar `unverified`.
