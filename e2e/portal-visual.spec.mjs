// Baseline visual portal. DIMATIKAN secara default agar tidak merusak suite biasa.
//   Buat baseline : VISUAL=1 npx playwright test portal-visual --update-snapshots
//   Bandingkan    : VISUAL=1 npx playwright test portal-visual
// Jalankan "Buat baseline" pada ZIP SEBELUM perubahan layout, lalu "Bandingkan" sesudahnya.
import { test, expect } from '@playwright/test';
const SIZES = [['360', { width: 360, height: 800 }], ['1280', { width: 1280, height: 900 }]];
test.describe('portal visual', () => {
  test.skip(!process.env.VISUAL, 'set VISUAL=1 untuk menjalankan uji visual');
  for (const theme of ['light', 'dark']) for (const [name, vp] of SIZES) {
    test(`portal ${theme} ${name}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.addInitScript((th) => { try { localStorage.setItem('hasVisited_ActMasterPro', 'true'); if (th === 'dark') { localStorage.setItem('theme', 'dark'); localStorage.setItem('portal_theme', 'dark'); } } catch (e) {} }, theme);
      await page.goto('/index.html');
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
      await page.waitForLoadState('networkidle').catch(() => {});
      await expect(page).toHaveScreenshot(`portal-${theme}-${name}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
    });
  }
});
