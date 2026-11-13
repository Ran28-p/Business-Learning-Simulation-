// Dialog login portal: semantik, Tab terkurung, fokus kembali ke pemicu, Escape menutup.
import { test, expect } from '@playwright/test';

test('dialog login: role/aria, Tab terkurung, fokus kembali ke tombol Masuk', async ({ page }) => {
  await page.goto('/index.html');
  const modal = page.locator('#loginModal');
  await expect(modal).toHaveAttribute('role', 'dialog');
  await expect(modal).toHaveAttribute('aria-modal', 'true');
  const labelId = await modal.getAttribute('aria-labelledby');
  await expect(page.locator('#' + labelId)).toHaveText('Masuk dengan Email');

  await page.locator('#btn-login').focus();
  await page.keyboard.press('Enter');
  await expect(modal).toHaveClass(/show/);
  await expect(page.locator('#login-email')).toBeFocused();

  // Tab berulang tidak boleh keluar dari kartu dialog.
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('#loginModal'))).toBe(true);
  }
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement.closest('#loginModal'))).toBe(true);

  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveClass(/show/);
  await expect(page.locator('#btn-login')).toBeFocused();
});
