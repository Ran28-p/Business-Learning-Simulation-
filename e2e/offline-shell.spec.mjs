import { test, expect } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 4173);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const APPS = [
  { name: 'SPT', path: '/apps/spt/index.html', selector: '#page-title' },
  { name: 'Accounting', path: '/apps/accounting/index.html', selector: '#sidebar' },
  { name: 'Excel generator', path: '/apps/excel/index.html', selector: '#twoEnginePanel' },
  { name: 'Excel interaktif', installPath: '/apps/excel/index.html', path: '/apps/excel/interactive/index.html', selector: '.xl-shell' },
  { name: 'SQL-PQ', path: '/apps/sql-pq/index.html', selector: 'main.main-view' },
];

for (const app of APPS) {
  test(`${app.name}: shell tetap terbuka setelah kunjungan pertama offline`, async ({ browser }) => {
    test.setTimeout(60_000);
    const context = await browser.newContext({
      baseURL: BASE_URL,
      serviceWorkers: 'allow',
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await context.route('**/*', (route) => {
      const requestUrl = new URL(route.request().url());
      return requestUrl.origin === BASE_URL ? route.continue() : route.abort();
    });

    try {
      await page.goto(app.installPath || app.path, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
      if (app.installPath) {
        await page.goto(app.path, { waitUntil: 'domcontentloaded' });
      }
      await expect(page.locator(app.selector)).toBeVisible();

      await context.setOffline(true);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator(app.selector)).toBeVisible();
      if (app.name === 'Excel generator') {
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          page.locator('#btnGenerateDatasetXlsx').click(),
        ]);
        expect(download.suggestedFilename()).toMatch(/^dataset-.+\.xlsx$/);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
      await context.close();
    }
  });
}
