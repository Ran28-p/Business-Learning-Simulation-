import { test, expect } from '@playwright/test';

test('Accounting: sticky header applies only to single-row tables', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hasVisited_ActMasterPro', 'true'));
  await page.goto('/apps/accounting/index.html');

  await page.locator('.sidebar-menu a[data-page="worksheet"]').click();
  const worksheetHeader = page.locator('#worksheetTable thead th').first();
  await expect.poll(() => worksheetHeader.evaluate((el) => getComputedStyle(el).position)).toBe('static');
  await expect(page.locator('#worksheet')).toHaveClass(/active/);

  await page.locator('.sidebar-menu a[data-page="jurnal"]').click();
  await expect(page.locator('#jurnal')).toHaveClass(/active/);
  const journalHeader = page.locator('#journalTable thead th').first();
  await expect.poll(() => journalHeader.evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
});
