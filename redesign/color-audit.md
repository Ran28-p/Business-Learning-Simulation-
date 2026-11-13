# Audit warna hardcoded (Phase 1, r143)

Dihasilkan oleh `node scripts/check-colors.mjs --report`. Hanya warna literal di properti aturan CSS (deklarasi `--token` tidak dihitung). Baseline terkunci di `redesign/color-baseline.json`; CI menolak kenaikan.

Temuan lapis token: `css/design-system.css` sudah punya 38 token warna light, 37 override dark; 5 sisanya (`--ds-navy-*`, `--ds-gold-bright`) memang konstan lintas tema. Jembatan ke variabel lama modul sudah ada (bagian 3 file itu). Jadi lapis alias **tidak perlu dibuat ulang**.

Migrasi nilai ke `var(--ds-*)` sengaja **belum** dilakukan: di dark mode token berbeda dari hex light, sehingga mengganti literal mengubah tampilan dan butuh perbandingan visual (Chromium).

```

apps/accounting/css/styles.css  (84)
    9× #0b1432  ≈ --ds-text
    8× #fff
    7× #e2dccb  ≈ --ds-border
    5× #172a66  ≈ --ds-primary / --ds-info
    4× #fdfcf9  ≈ --ds-on-primary / --ds-on-accent
    4× #b91c1c  ≈ --ds-danger
    3× #5b627f
    3× #f1ede3  ≈ --ds-surface-2

apps/excel/css/style.css  (28)
   13× #fff
    3× #ecd9a0
    2× rgba(60,42,0,0.04)
    2× rgba(11,20,50,0.03)
    2× rgba(11,20,50,0.035)
    2× rgba(201,150,43,0.14)
    2× rgba(11,20,50,0.04)
    1× #fdf7e6

apps/excel/interactive/css/style.css  (5)
    1× rgba(11,20,50,.04)
    1× #0b1432  ≈ --ds-text
    1× #e6eaf6
    1× #fff
    1× #b91c1c  ≈ --ds-danger

apps/game-hub/css/live.css  (24)
    8× #fff
    4× #e9b949  ≈ --ds-gold-bright
    3× #b4bad4
    2× #5b72b8
    1× #34457f
    1× rgba(0,0,0,.22)
    1× #b91c1c  ≈ --ds-danger
    1× #172a66  ≈ --ds-primary / --ds-info

apps/game-hub/css/quiz-theme.css  (20)
    4× #8d2530
    4× #c95b5b
    3× #f3ecd3
    2× #fbe6e3
    1× #f4efe0  ≈ --ds-text
    1× #0d1737  ≈ --ds-surface
    1× #2a3562
    1× #a9b2cf

apps/game-hub/css/style.css  (21)
    6× #fff
    6× #e9b949  ≈ --ds-gold-bright
    3× #b4bad4
    1× #34457f
    1× #5b72b8
    1× rgba(251,191,36,0.12)
    1× rgba(251,191,36,0.25)
    1× rgba(255,255,255,0.18)

apps/pengajar/css/style.css  (9)
    5× #fff
    2× #b4bad4
    1× #34457f
    1× #5b72b8

apps/spt/css/styles.css  (69)
   19× #fff
    5× rgba(255,255,255,0.1)
    3× rgba(255,255,255,0.14)
    2× rgba(255,255,255,0.08)
    2× #f0d98a
    2× #0b1432  ≈ --ds-text
    2× #e2dccb  ≈ --ds-border
    2× #5b627f

apps/spt/faktur_bupot/style.css  (24)
    8× #0b1330
    3× #fff
    2× rgba(11,20,50,.04)
    2× #c0392b
    2× #2a3562
    2× #eae6da
    1× rgba(180,83,9,0.08)
    1× rgba(180,83,9,0.25)

apps/spt/formulir_spt/style_formulir.css  (16)
    3× #cfc8b4
    2× #f1ede3  ≈ --ds-surface-2
    2× #8a91ad
    2× #172a66  ≈ --ds-primary / --ds-info
    1× rgba(0,0,0,0.1)
    1× #ddd8c9
    1× #c62828
    1× #e6f7ff

apps/spt/modul_pajak/style.css  (8)
    1× rgba(23,42,102,0.06)
    1× rgba(0,0,0,.03)
    1× #fff
    1× rgba(16,185,129,0.1)
    1× rgba(16,185,129,0.3)
    1× rgba(11,20,50,.04)
    1× #b45309  ≈ --ds-warning
    1× #047857

apps/spt/tax_career/style.css  (56)
    6× #fff
    5× #eceff8  ≈ --ds-primary-soft / --ds-info-soft
    4× #f7f4ed
    4× #faefcf  ≈ --ds-gold-soft / --ds-accent-spt-soft
    4× #fdf7e6
    3× #fdecea
    3× #ef9a9a
    2× #cfd6ec

apps/sql-pq/css/style.css  (40)
   12× #fff
    2× rgba(255,255,255,.2)
    2× #d9dee7
    1× #a9b6e0
    1× rgba(255,255,255,.1)
    1× rgba(255,255,255,.16)
    1× rgba(255,255,255,.12)
    1× #8fe3b0

css/design-system.css  (8)
    6× #fff
    1× rgba(5,11,31,0.6)
    1× #060c1f  ≈ --ds-bg

css/ds-modules.css  (1)
    1× rgba(5,11,31,0.6)

css/knowledge-base.css  (22)
    5× #fff
    2× #101d47  ≈ --ds-navy-800
    1× rgba(11,20,50,0.5)
    1× #182a63  ≈ --ds-navy-700
    1× rgba(0,0,0,0.25)
    1× rgba(255,255,255,0.3)
    1× rgba(255,255,255,0.1)
    1× rgba(255,255,255,0.2)

css/portal.css  (21)
    8× #fff
    6× #e9b949  ≈ --ds-gold-bright
    3× #34457f
    2× #b4bad4
    1× #5b72b8
    1× #cfd3e6

css/responsive-foundation.css  (9)
    4× #172a66  ≈ --ds-primary / --ds-info
    1× #e2dccb  ≈ --ds-border
    1× rgba(0,0,0,0.04)
    1× rgba(11,20,50,0.4)
    1× #fff
    1× rgba(23,42,102,0.25)

Total: 465
```
