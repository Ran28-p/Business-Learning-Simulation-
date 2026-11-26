import { test, expect } from '@playwright/test';

// Kursus VBA interaktif v2: simulator VBA sungguhan + editor CodeMirror 6 + debugger + jenis latihan + alat bantu belajar.
const PAGE = '/apps/excel/interactive/index.html';
const setCode = (page, code) => page.evaluate((c) => window.VBAApp.setCode(c), code);
const lessonField = (page, id, field) => page.evaluate(([i, f]) => window.VBALessons.LESSONS.find((l) => l.id === i)[f], [id, field]);
const guard = (page) => { const errs = []; page.on('pageerror', (e) => errs.push(e.message)); return errs; };

test('alur inti: contoh, jawaban salah/benar, progres tersimpan, tautan dalam, hasil di buku kerja', async ({ page }) => {
  const errs = guard(page);
  await page.goto(PAGE);
  await expect(page.getByRole('heading', { name: 'Belajar VBA Interaktif' })).toBeVisible();
  await expect(page.locator('#xlCodeHint')).toHaveCSS('padding-top', '10px');
  await expect(page.locator('#xlLessonList li button')).toHaveCount(46);
  await expect(page.locator('#xlScore')).toContainText('0 dari 46 latihan selesai');
  await expect(page.locator('#xlCodeHost .cm-editor')).toBeVisible();

  await page.locator('.xl-fig .xl-button--run').first().click();
  await expect(page.locator('.xl-fig .xl-msgbox__text').first()).toHaveText('Halo dari VBA!');

  await setCode(page, 'Sub SapaPengguna()\n    MsgBox "salah"\nEnd Sub');
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Pesan MsgBox sesuai permintaan');
  await page.locator('#xlShowHint').click();
  await expect(page.locator('#xlHints .xl-hint-item')).toHaveCount(1);

  await setCode(page, 'Sub SapaPengguna()\n    MsgBox "Selamat belajar VBA!"\nEnd Sub');
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Benar!');
  await expect(page.locator('#xlScore')).toContainText('1 dari 46 latihan selesai');

  await page.reload();
  await expect(page.locator('#xlScore')).toContainText('1 dari 46 latihan selesai');

  await page.goto(`${PAGE}?lesson=for-total`);
  await expect(page.locator('#xlLessonTitle')).toContainText('For');
  await setCode(page, 'Option Explicit\nSub HitungSemuaTotal()\n    Dim baris As Long\n    For baris = 2 To 6\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub');
  await page.locator('#xlRun').click();
  await expect(page.locator('#xlDataGrid')).toContainText('375.000');
  await expect(page.locator('#xlDataGrid td.xl-cell--changed')).toHaveCount(5);

  await setCode(page, 'Option Explicit\nSub HitungSemuaTotal()\n    Dim i As Long\n    For i = 2 To 6\n        Cells(i, 5).Value = Cells(i, 3).Value * tarif\n    Next i\nEnd Sub');
  await page.locator('#xlRun').click();
  await expect(page.locator('#xlOutput')).toContainText('belum dideklarasikan');

  await page.goto(`${PAGE}?lesson=sel-dasar`);
  await setCode(page, 'Sub HitungTotalBarisPertama()\n    Range("E2").Value = 375000\nEnd Sub');
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('data uji');
  await expect(page.locator('#xlResult .xl-tips')).toContainText('angkanya langsung');
  expect(errs).toEqual([]);
});

test('editor CodeMirror: lint langsung dan saran kode', async ({ page }) => {
  const errs = guard(page);
  await page.goto(`${PAGE}?lesson=for-total`);
  await setCode(page, 'Sub X()\n    Dim a As Long\n    a = Foo(\nEnd Sub');
  await expect(page.locator('.cm-lint-marker')).not.toHaveCount(0, { timeout: 5000 });
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('\nMsgB');
  await expect(page.locator('.cm-tooltip-autocomplete li').first()).toBeVisible();
  expect(errs).toEqual([]);
});

test('debugger: breakpoint, Step Over/Out, tumpukan panggilan, Watch, Immediate', async ({ page }) => {
  const errs = guard(page);
  await page.goto(`${PAGE}?lesson=function-pakai`);
  await setCode(page, await lessonField(page, 'function-pakai', 'solution'));
  await page.evaluate(() => window.VBAApp.editor.setBreakpoints([17]));
  await page.locator('#xlStep').click();
  await expect(page.locator('#xlTrace')).toBeVisible();
  await page.locator('#xlTraceCont').click();
  await expect(page.locator('.xl-trace__msg')).toContainText('Baris 17');
  await page.locator('#xlTraceNext').click();
  await page.locator('#xlTraceNext').click();
  await expect(page.locator('.xl-trace__stack')).toContainText('IsiKomisi › KomisiPenjualan');
  await page.locator('#xlTraceOut').click();
  await expect(page.locator('.xl-trace__stack')).toContainText('IsiKomisi');
  await expect(page.locator('.xl-trace__stack')).not.toContainText('KomisiPenjualan');
  await page.locator('#xlWatchInput').fill('Cells(2, 5).Value * 2');
  await page.locator('#xlWatchAdd').click();
  await expect(page.locator('.xl-watch-box tbody')).toContainText('750000');
  await page.locator('#xlImmediate summary').click();
  await page.locator('#xlImmInput').fill('?Cells(2, 3).Value + 100');
  await page.locator('#xlImmInput').press('Enter');
  await expect(page.locator('#xlImmLog')).toContainText('103');
  await page.locator('#xlStep').click();
  await expect(page.locator('#xlTrace')).toBeHidden();
  expect(errs).toEqual([]);
});

test('jenis latihan: prediksi, susun baris, temukan bug, refaktor', async ({ page }) => {
  const errs = guard(page);
  await page.goto(`${PAGE}?lesson=prediksi-byref`);
  await expect(page.locator('#xlQuiz h3')).toHaveText('Prediksi Anda');
  await page.getByRole('button', { name: '11,1', exact: true }).click();
  await expect(page.locator('.xl-quiz__fb')).toContainText('Belum tepat');
  await page.getByRole('button', { name: '1,11', exact: true }).click();
  await expect(page.locator('#xlScore')).toContainText('1 dari 46');
  await page.locator('#xlRun').click();
  await expect(page.locator('#xlOutput')).toContainText('1,11');

  // susun baris: terapkan susunan benar lewat draf lalu periksa
  await page.goto(`${PAGE}?lesson=susun-for`);
  const items = await page.evaluate(() => { const les = window.VBALessons.LESSONS.find((l) => l.id === 'susun-for'); const keep = []; const drop = []; les.parsons.lines.forEach((l, i) => (l.d ? drop : keep).push({ i, drop: !!l.d })); return keep.concat(drop); });
  await page.evaluate(([its]) => { const s = JSON.parse(localStorage.getItem('bls.excel.vba.v1')); s.drafts['susun-for'] = JSON.stringify(its); localStorage.setItem('bls.excel.vba.v1', JSON.stringify(s)); }, [items]);
  await page.goto(`${PAGE}?lesson=susun-for`);
  await expect(page.locator('.xl-pz-row')).toHaveCount(9);
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Benar!');

  await page.goto(`${PAGE}?lesson=debug-akumulasi`);
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult .xl-tips')).toContainText('jumlah = 0');
  await setCode(page, await lessonField(page, 'debug-akumulasi', 'solution'));
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Benar!');

  await page.goto(`${PAGE}?lesson=refaktor-select`);
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Konsep diminta');
  expect(errs).toEqual([]);
});

test('alat bantu: tes penempatan, ulangan berjarak, ekspor/impor progres, rekap, .bas', async ({ page }) => {
  const errs = guard(page);
  await page.goto(PAGE);
  await page.locator('#xlPlacementBtn').click();
  const ans = await page.evaluate(() => window.VBAPlacement.QUESTIONS.map((q) => [q.id, q.answer]));
  for (const [id, a] of ans) await page.locator(`#xlPlacementForm input[name="${id}"][value="${a}"]`).check();
  await page.locator('#xlPlacementSubmit').click();
  await expect(page.locator('#xlPlacementResult')).toContainText('Skor 12 dari 12');
  await page.locator('#xlPlacementGo').click();
  await expect(page.locator('#xlLessonTitle')).toContainText('Tanggal');

  // ulangan: selesaikan satu pelajaran, jadikan jatuh tempo, jawab
  await page.goto(`${PAGE}?lesson=sapa`);
  await setCode(page, 'Sub SapaPengguna()\n    MsgBox "Selamat belajar VBA!"\nEnd Sub');
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Benar!');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('bls.excel.vba.v1')); s.review.sapa.due = 0; localStorage.setItem('bls.excel.vba.v1', JSON.stringify(s)); });
  await page.reload();
  await expect(page.locator('#xlReviewBtn')).toContainText('Ulangan (1)');
  await page.locator('#xlReviewBtn').click();
  await page.locator('#xlReviewBox .xl-quiz__opt', { hasText: 'End Sub' }).click();
  await expect(page.locator('#xlReviewBox')).toContainText('Tepat!');
  await page.locator('#xlReviewNext').click();
  await expect(page.locator('#xlReviewBox')).toContainText('Selesai: 1 dari 1 benar');
  await page.locator('#xlDialogClose').click();

  // ekspor progres lalu hapus lalu impor
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#xlExportProgress').click()]);
  expect(dl.suggestedFilename()).toMatch(/^vba-progres-\d{8}\.json$/);
  const path = await dl.path(); const fs = await import('node:fs'); const text = fs.readFileSync(path, 'utf8');
  expect(JSON.parse(text).format).toBe('bls-vba-progress');
  await page.evaluate(() => localStorage.removeItem('bls.excel.vba.v1'));
  await page.reload();
  await expect(page.locator('#xlScore')).toContainText('0 dari 46');
  await page.locator('#xlFileInput').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await page.locator('#xlImportReplace').click();
  await expect(page.locator('#xlScore')).toContainText('1 dari 46');

  // rekap CSV
  await page.locator('#xlRecap').click();
  await page.locator('#xlRecapName').fill('Ani');
  const [csv] = await Promise.all([page.waitForEvent('download'), page.locator('#xlRecapDownload').click()]);
  expect(csv.suggestedFilename()).toMatch(/^rekap-vba-ani-\d{8}\.csv$/);

  // unduh .bas
  await page.goto(`${PAGE}?lesson=for-total`);
  const [bas] = await Promise.all([page.waitForEvent('download'), page.locator('#xlExportBas').click()]);
  expect(bas.suggestedFilename()).toBe('latihan-for-total.bas');
  expect(fs.readFileSync(await bas.path(), 'utf8')).toMatch(/^Attribute VB_Name = "Latihan_for_total"/);
  await page.locator('#xlDialogClose').click();
  expect(errs).toEqual([]);
});

test('paket pengajar: buat dari solusi, simpan, tampil di Level 8, nilai, lalu hapus', async ({ page }) => {
  const errs = guard(page);
  await page.goto(PAGE);
  await page.locator('#xlPackBtn').click();
  await page.locator('#xlPackTab-create').click();
  await page.locator('#xlPk-ptitle').fill('Kelas Uji');
  await page.locator('#xlPk-ltitle').fill('Nilai akhir');
  await page.locator('#xlPk-ltask').fill('Isi kolom D dengan UTS x 0,4 + UAS x 0,6.');
  await page.locator('#xlPk-lentry').fill('HitungAkhir');
  await page.locator('#xlPk-lstarter').fill('Sub HitungAkhir()\n\nEnd Sub');
  const solusi = 'Sub HitungAkhir()\n    Dim i As Long\n    For i = 2 To Cells(Rows.Count, 1).End(xlUp).Row\n        Cells(i, 4).Value = Cells(i, 2).Value * 0.4 + Cells(i, 3).Value * 0.6\n    Next i\nEnd Sub';
  await page.locator('#xlPk-lsolution').fill(solusi);
  await page.locator('#xlPk-ldata0').fill('Nama\tUTS\tUAS\tAkhir\nAni\t80\t90\t\nBudi\t60\t70\t');
  await page.locator('#xlPk-ldata1').fill('Nama\tUTS\tUAS\tAkhir\nCici\t50\t50\t\nDedi\t100\t100\t\nEka\t0\t10\t');
  await page.locator('#xlPkAdd').click();
  await expect(page.locator('#xlPkStatus')).toContainText('2 skenario data');
  await page.locator('#xlPkSave').click();
  await expect(page.locator('#xlLessonList')).toContainText('8. Paket Pengajar');
  await page.locator('#xlLessonList button', { hasText: 'Nilai akhir' }).click();
  await setCode(page, solusi);
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('Benar!');
  await setCode(page, 'Sub HitungAkhir()\n    Cells(2, 4).Value = 86\n    Cells(3, 4).Value = 66\nEnd Sub');
  await page.locator('#xlCheckVba').click();
  await expect(page.locator('#xlResult')).toContainText('data uji');
  // bertahan setelah muat ulang, lalu hapus
  await page.reload();
  await expect(page.locator('#xlLessonList')).toContainText('Nilai akhir');
  await page.locator('#xlPackBtn').click();
  await page.locator('#xlDialogBody .xl-pack-row button', { hasText: 'Hapus' }).click();
  await page.locator('.bls-dlg__btn--danger').click();
  await expect(page.locator('#xlLessonList')).not.toContainText('Nilai akhir');
  expect(errs).toEqual([]);
});

test('tata letak: tanpa luapan horizontal pada ponsel dan tema gelap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(`${PAGE}?lesson=kasus-akhir`);
  await expect(page.locator('#xlCodeHost .cm-editor')).toBeAttached();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
});
