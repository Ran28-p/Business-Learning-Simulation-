# Ringkasan implementasi
Pendekatan: perubahan terkecil yang lengkap di atas design system yang sudah ada.
- Fase 1: token motion (`--ds-dur-fast/base/slow`, `--ds-ease-out`) di `css/design-system.css`.
- Fase 2: `@view-transition` antar-halaman, `.ds-enter`, scroll reveal (`js/shared/motion.js`, satu IntersectionObserver), hover-angkat/press kartu & tombol, animasi dialog, transisi tema halus (`theme.js`).
- Fase 3: portal memakai reveal; kartu progres mendapat bar animasi dari `scorePct` nyata (hanya bila skor ada).
- Fase 7: perbaikan overflow Accounting; aksesibilitas dari audit sebelumnya (label, keyboard, `transition: all`, theme-color).
- Fase 4–6: mewarisi token/motion lewat design system bersama; tidak ada redesain tata letak per-modul.

## Putaran lanjutan (versi 137)
- Fase 1: tooltip `[data-tip]` (dipakai di tombol tema portal).
- Fase 3: navigasi bagian sticky di portal (`.hub-nav`, `js/shared/hub-nav.js`): tautan #hubTitle/#modulTitle/#recentTitle/#progressTitle/#analyticsTitle, penanda `aria-current`, tinggi header dibaca ResizeObserver ke `--hub-header-h`, `scroll-margin-top` agar judul tidak tertutup. Menggantikan sidebar kiri (lihat known-limitations).
- Fase 4–6: angka sejajar (`tabular-nums`) di SPT (input uang rata kanan), Accounting, Excel, SQL, papan skor Game Hub; sorotan baris tabel Accounting; target jawaban kuis 56px di layar sentuh.
- Service worker: `motion.js` dan `hub-nav.js` masuk precache; cache `portal-shell-v15-motion-nav`.
