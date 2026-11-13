// Tes js/shared/bls-dialog.js (jsdom): semantik, hasil konfirmasi, Escape, trap Tab, fokus kembali, toast, XSS.
//   npm install --no-save jsdom && node tests/test-bls-dialog.mjs
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'js/shared/bls-dialog.js'), 'utf8');
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };
const tick = () => new Promise((r) => setTimeout(r, 5));
const win = new JSDOM('<body><button id="pemicu">x</button></body>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
win.eval(SRC);
const D = win.document, B = win.BLSDialog;
const key = (k, o = {}) => D.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
const dlg = () => D.querySelector('.bls-dlg');
const btn = (txt) => [...D.querySelectorAll('.bls-dlg__btn')].find((b) => b.textContent === txt);

D.getElementById('pemicu').focus();
let p = B.confirm('Hapus data?\nBaris kedua <b>x</b>', { danger: true });
t(!!dlg(), 'dialog muncul');
t(dlg().getAttribute('role') === 'dialog' && dlg().getAttribute('aria-modal') === 'true', 'role=dialog + aria-modal');
t(D.getElementById(dlg().getAttribute('aria-labelledby')).textContent === 'Konfirmasi', 'aria-labelledby → judul');
t(D.getElementById(dlg().getAttribute('aria-describedby')).textContent.includes('Baris kedua'), 'aria-describedby → pesan');
t(!D.querySelector('.bls-dlg__msg b'), 'pesan memakai textContent (tanpa HTML)');
t(D.activeElement === btn('Batal'), 'konfirmasi destruktif: fokus awal ke Batal');
btn('Lanjutkan').focus(); key('Tab'); t(D.activeElement === btn('Batal'), 'Tab dari tombol terakhir kembali ke pertama (terkurung)');
key('Tab', { shiftKey: true }); t(D.activeElement === btn('Lanjutkan'), 'Shift+Tab dari tombol pertama ke terakhir (terkurung)');
btn('Lanjutkan').click();
t((await p) === true, 'OK → true'); t(!dlg(), 'dialog ditutup'); t(D.activeElement === D.getElementById('pemicu'), 'fokus kembali ke pemicu');

p = B.confirm('x'); btn('Batal').click(); t((await p) === false, 'Batal → false');
p = B.confirm('x'); key('Escape'); t((await p) === false, 'Escape → false'); t(!dlg(), 'Escape menutup');
p = B.confirm('x'); dlg().querySelector('.bls-dlg__bd').click(); t((await p) === false, 'klik backdrop → false');
p = B.confirm('x', { okText: 'Ya', cancelText: 'Tidak', title: 'Judul' }); t(!!btn('Ya') && !!btn('Tidak') && D.querySelector('.bls-dlg__title').textContent === 'Judul', 'teks tombol/judul kustom'); btn('Ya').click(); await p;

p = B.alert('Info'); t(dlg().getAttribute('role') === 'alertdialog', 'alert → alertdialog'); t(!btn('Batal'), 'alert tanpa tombol Batal');
btn('OK').click(); t((await p) === undefined, 'alert resolve undefined'); t(!dlg(), 'alert ditutup');
p = B.alert('x'); key('Escape'); await p; t(!dlg(), 'Escape menutup alert');

B.toast('Tersimpan', { type: 'success', duration: 20 });
B.toast('Gagal', { type: 'error', duration: 20 });
const ts = D.querySelectorAll('.bls-toast');
t(ts.length === 2 && ts[0].getAttribute('role') === 'status' && ts[1].getAttribute('role') === 'alert', 'toast: status vs alert');
await new Promise((r) => setTimeout(r, 60)); t(D.querySelectorAll('.bls-toast').length === 0, 'toast hilang otomatis');
t(D.querySelectorAll('style[data-bls-dialog]').length === 1, 'gaya disuntik sekali');
console.log(`test-bls-dialog: ${ok} lulus, ${bad} gagal`); process.exit(bad ? 1 : 0);
