import { test, expect } from '@playwright/test';

test('portal tamu menghapus data lokal hanya setelah konfirmasi', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hasVisited_ActMasterPro', 'true');
    localStorage.setItem('spt_npwp', '123456789');
    localStorage.setItem('efpg:progress', '{"xp":20}');
  });
  await page.goto('/index.html');

  await page.getByRole('button', { name: 'Hapus data saya' }).click();
  await expect(page.getByRole('dialog')).toContainText('Tutup tab modul lain');
  await page.getByRole('button', { name: 'Batal' }).click();
  expect(await page.evaluate(() => localStorage.getItem('spt_npwp'))).toBe('123456789');

  await page.getByRole('button', { name: 'Hapus data saya' }).click();
  await page.getByRole('button', { name: 'Hapus data', exact: true }).click();
  await expect(page.locator('#delete-data-feedback')).toContainText('Data lokal berhasil dihapus');
  expect(await page.evaluate(() => localStorage.getItem('spt_npwp'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('efpg:progress'))).toBeNull();
});

test('formulir 1771 memperingatkan penggunaan data fiktif', async ({ page }) => {
  await page.goto('/apps/spt/formulir_spt/1771_induk.html');
  await expect(page.locator('.privacy-warning')).toContainText('Gunakan data fiktif');
  await expect(page.locator('.privacy-warning a')).toHaveAttribute('href', '../../../privacy.html');
});

test('kebijakan privasi menjelaskan penyimpanan dan batas penghapusan', async ({ page }) => {
  await page.goto('/privacy.html');
  await expect(page.getByRole('heading', { name: 'Kebijakan privasi' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Menghapus data' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Hapus data saya' })).toHaveAttribute('href', './index.html#privacyTitle');
});
