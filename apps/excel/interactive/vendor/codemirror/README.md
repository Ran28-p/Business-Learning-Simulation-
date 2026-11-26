# CodeMirror 6 (vendor) untuk editor VBA

Editor kode di modul *Belajar VBA Interaktif* memakai **CodeMirror 6**, dibundel menjadi satu berkas statis agar tetap berjalan
offline dan lolos CSP (`script-src 'self'`) tanpa langkah build di repo utama.

| Berkas | Isi |
|---|---|
| `cm6-vba.min.js` | Bundel IIFE (global `CM6VBA`), minified. **Jangan diedit manual.** |
| `entry.js` | Sumber bundel: bahasa VBA, tema, autocomplete, lint, breakpoint, indentasi. |
| `build-package.json` | Versi persis paket npm yang dipakai. |
| `LICENSES.txt` | Lisensi MIT seluruh komponen yang tergabung. |

sha256: ef7ca9b87da3736b5a11801688903c1eb3beefcfa1eb1d76989a3ee73742f9e1

Guard `scripts/check-vba-lessons.mjs` menghitung ulang hash di atas; bila `cm6-vba.min.js` berubah tanpa memperbarui README ini, CI gagal.

## Membangun ulang
```bash
mkdir /tmp/cmbuild && cd /tmp/cmbuild
cp <repo>/apps/excel/interactive/vendor/codemirror/entry.js .
npm init -y && npm i --save-exact esbuild $(node -e "const d=require('<repo>/apps/excel/interactive/vendor/codemirror/build-package.json').dependencies;console.log(Object.entries(d).map(([k,v])=>k+'@'+v).join(' '))")
npx esbuild entry.js --bundle --format=iife --global-name=CM6VBA --minify --target=es2019 --legal-comments=none --outfile=cm6-vba.min.js
```
Salin hasilnya ke folder ini, hitung `sha256sum cm6-vba.min.js`, lalu perbarui baris `sha256:` di atas. Bundel dibangun ulang dengan esbuild 0.28.2.
Hasil bundel bisa sedikit berbeda antarversi esbuild; yang dijaga guard adalah hash berkas yang dikomit.

## Catatan keamanan
- Tidak ada `eval`/`new Function`; CodeMirror menyisipkan elemen `<style>` (diizinkan oleh `style-src 'unsafe-inline'` yang sudah ada pada halaman).
- Pembaruan versi dilakukan sadar: ubah `build-package.json`, bangun ulang, jalankan e2e `excel-interactive.spec.mjs`, lalu komit hasilnya.
