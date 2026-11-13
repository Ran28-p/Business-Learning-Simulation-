# Audit (Fase 0)
Basis: Business-Learning-Simulation--main_updated_134.zip. Semua temuan dari pemeriksaan nyata (grep + Playwright).

- Design system sudah ada dan konsisten (`css/design-system.css`, token `--ds-*`, Midnight·Pearl·Gold, light/dark via `data-theme`, `theme.js` terpusat). Tidak dibuat sistem kedua.
- Portal sudah punya hero, ringkasan progres nyata, banner lanjutkan, kartu modul, aktivitas, pencapaian, analitik. Semua angka dari `PP.summarize()`; tidak ada data dummy.
- Celah: motion belum terpusat (hanya `--ds-dur` + reduced-motion); `transition: all` di 3 CSS; 14 kartu `div onclick` di SPT tanpa keyboard; ~211 kontrol form tanpa label terhubung; overflow horizontal di Accounting pada 1024px (header `.navbar` tinggi tetap 64px).
- Tidak diubah: Firebase config/rules, auth/guest, penyimpanan progres, engine (pajak/akuntansi/SQL/grading), export/import, service worker, routing.
