import { test, expect } from '@playwright/test';

// Tahap 8 — CSP (<meta>) tidak boleh memblokir apa pun yang dibutuhkan halaman.
// Guard statis `scripts/check-csp.mjs` membuktikan kebijakan sesuai isi HTML; spec ini membuktikan di browser sungguhan
// bahwa tidak ada `securitypolicyviolation` saat halaman dibuka dan dipakai sebentar. Permintaan ke host luar
// (Google Fonts, Firebase, cdnjs) diblokir jaringan uji, jadi yang dihitung hanya pelanggaran CSP, bukan kegagalan jaringan.
const PAGES = [
  '/index.html',
  '/apps/spt/index.html',
  '/apps/spt/modul_pajak/index.html',
  '/apps/spt/faktur_bupot/index.html',
  '/apps/spt/tax_career/index.html',
  '/apps/spt/formulir_spt/1771_induk.html',
  '/apps/spt/formulir_spt/1771_Lampiran_I.html',
  '/apps/spt/formulir_spt/1771_Lampiran_II.html',
  '/apps/spt/formulir_spt/1771_Lampiran_III.html',
  '/apps/spt/formulir_spt/1771_Lampiran_IV.html',
  '/apps/accounting/index.html',
  '/apps/excel/index.html',
  '/apps/excel/interactive/index.html',
  '/apps/sql-pq/index.html',
  '/apps/game-hub/index.html',
  '/apps/game-hub/live/index.html',
  '/apps/pengajar/index.html',
];

for (const path of PAGES) {
  test(`CSP: ${path} terbuka tanpa pelanggaran`, async ({ page }) => {
    const violations = [];
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective} ← ${e.blockedURI || 'inline'} (${(e.sourceFile || '').split('/').pop()}:${e.lineNumber || 0})`);
      });
    });
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push('console: ' + m.text().slice(0, 200)); });
    // host luar diblokir; localhost lolos
    await page.route('**/*', (route) => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    await page.goto(path);
    await page.waitForLoadState('load');
    await page.waitForTimeout(600);
    const dom = await page.evaluate(() => window.__cspViolations);
    // pelanggaran terhadap host yang memang tidak diizinkan tidak boleh ada; permintaan ke host yang DIIZINKAN
    // lalu gagal di jaringan bukan pelanggaran CSP, jadi tidak muncul di sini.
    expect([...dom, ...violations], `Pelanggaran CSP di ${path}`).toEqual([]);
  });
}

test('CSP: setiap halaman mendeklarasikan object-src none, base-uri self, dan tanpa unsafe-eval', async ({ request }) => {
  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    const csp = (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i) || [])[1] || '';
    expect(csp, `${path}: meta CSP ada`).not.toBe('');
    expect(csp, `${path}: object-src`).toContain("object-src 'none'");
    expect(csp, `${path}: base-uri`).toContain("base-uri 'self'");
    expect(csp, `${path}: unsafe-eval`).not.toMatch(/'unsafe-eval'/);
    const scriptSrc = csp.split(';').find((directive) => directive.trim().startsWith('script-src')) || '';
    expect(scriptSrc, `${path}: script-src tidak mengizinkan unsafe-inline`).not.toContain("'unsafe-inline'");
  }
});

test('CSP: Ruang Pengajar tidak mengizinkan host luar sama sekali', async ({ request }) => {
  const html = await (await request.get('/apps/pengajar/index.html')).text();
  const csp = (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i) || [])[1] || '';
  expect(csp).not.toMatch(/https?:\/\//);
  expect(csp).toContain("connect-src 'self'");
});

test('SPT: halaman berita tidak meminta feed pihak ketiga', async ({ page }) => {
  const thirdPartyFeeds = [];
  page.on('request', (request) => {
    if (new URL(request.url()).hostname === 'api.rss2json.com') thirdPartyFeeds.push(request.url());
  });

  await page.goto('/apps/spt/index.html');
  await page.locator('.nav-item[data-view="tabloid"]').click();

  expect(thirdPartyFeeds).toEqual([]);
  await expect(page.getByText('Aplikasi tidak mengambil feed berita pihak ketiga.')).toBeVisible();
  await expect(page.locator('#tabloid-links-container a')).toHaveCount(4);
});

test('SPT: aksi cetak dan tutup formulir memakai handler lokal', async ({ page }) => {
  await page.addInitScript(() => {
    window.__formActions = [];
    window.print = () => window.__formActions.push('print');
    window.close = () => window.__formActions.push('close');
  });

  const forms = [
    '/apps/spt/formulir_spt/1771_Lampiran_I.html',
    '/apps/spt/formulir_spt/1771_Lampiran_II.html',
    '/apps/spt/formulir_spt/1771_Lampiran_III.html',
    '/apps/spt/formulir_spt/1771_Lampiran_IV.html',
    '/apps/spt/formulir_spt/1771_induk.html',
  ];

  for (const path of forms) {
    await page.goto(path);
    await page.locator('[data-form-action="print"]').click();
    expect(await page.evaluate(() => window.__formActions)).toEqual(['print']);
  }
  await page.locator('[data-form-action="close"]').click();
  expect(await page.evaluate(() => window.__formActions)).toEqual(['print', 'close']);
});

test('SPT: dispatcher menangani navigasi dan baris formulir dinamis', async ({ page }) => {
  await page.goto('/apps/spt/index.html');

  await page.locator('[data-view="tabloid"]').dispatchEvent('click');
  await expect(page.locator('#view-tabloid')).toHaveClass(/active/);

  await page.evaluate(() => addKoreksiPositifRow1770());
  const row = page.locator('[id^="f1770-koreksi-row-"]');
  await expect(row).toHaveCount(1);
  await expect(row.locator('[onclick], [oninput]')).toHaveCount(0);
  await row.locator('[data-action="remove-form-row"]').dispatchEvent('click');
  await expect(row).toHaveCount(0);
});

test('SPT: kuis topik bekerja tanpa atribut event inline', async ({ page }) => {
  await page.goto('/apps/spt/modul_pajak/index.html');
  await page.locator('#topic-pph').click();

  const startButton = page.getByRole('button', { name: 'Mulai Kuis' });
  await expect(startButton).toBeVisible();
  await expect(startButton).not.toHaveAttribute('onclick', /.+/);
  await startButton.click();
  await expect(page.locator('#submit-quiz')).toBeVisible();
});
