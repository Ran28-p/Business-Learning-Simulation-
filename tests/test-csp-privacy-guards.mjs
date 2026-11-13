// Tes untuk penjaga scripts/check-csp.mjs dan scripts/check-privacy.mjs: penjaga yang tidak pernah diuji bisa diam-diam
// lulus untuk semua hal. Di sini setiap skrip disalin ke pohon sementara berisi fixture kecil, lalu dibuktikan bahwa
// ia (a) menulis CSP yang benar, (b) lulus pada hasil tulisnya, dan (c) GAGAL untuk tiap jenis pelanggaran.
// Tanpa dependency.     Jalankan: node tests/test-csp-privacy-guards.mjs
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const t = (c, l) => { if (c) passed++; else { failed++; console.log('  ✗ GAGAL: ' + l); } };

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'guard-'));
  mkdirSync(join(root, 'scripts'), { recursive: true });
  for (const s of ['check-csp.mjs', 'check-privacy.mjs']) copyFileSync(join(REPO, 'scripts', s), join(root, 'scripts', s));
  writeFileSync(join(root, 'database.rules.json'), JSON.stringify({ rules: { '.read': false, users: {}, portalSync: {} } }));
  for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), c); }
  return root;
}
const run = (root, script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const read = (root, p) => readFileSync(join(root, p), 'utf8');
const cspOf = (html) => (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/) || [])[1] || '';

const PAGE = (extra = '', nl = '\n') => `<!DOCTYPE html>${nl}<html lang="id">${nl}<head>${nl}  <meta charset="UTF-8">${nl}${extra}  <title>x</title>${nl}</head>${nl}<body></body>${nl}</html>${nl}`;
const FONTS = '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">\n';
const FB = '  <script src="js/shared/cloud-sync.js"></script>\n';

// ── CSP: --write menghitung kebijakan dari isi halaman
{
  const root = tree({ 'plain/index.html': PAGE(), 'fonts/index.html': PAGE(FONTS), 'fb/index.html': PAGE(FB), 'apps/sql-pq/index.html': PAGE(), 'data/index.html': PAGE('<script type="application/json">{}</script>\n'), '.lighthouseci/report.html': PAGE() });
  const w = run(root, 'check-csp.mjs', '--write');
  t(w.status === 0 && /5 halaman diperbarui dari 5/.test(w.stdout), 'write: 5 halaman diperbarui');
  const plain = cspOf(read(root, 'plain/index.html')), fonts = cspOf(read(root, 'fonts/index.html')), fb = cspOf(read(root, 'fb/index.html')), sql = cspOf(read(root, 'apps/sql-pq/index.html'));
  t(/connect-src 'self'(;|$)/.test(plain) && /frame-src 'none'/.test(plain) && !/https?:/.test(plain), 'halaman polos: tanpa host luar, connect self, frame none');
  t(plain.includes("object-src 'none'") && plain.includes("base-uri 'self'") && plain.includes("form-action 'self'"), 'dasar: object-src/base-uri/form-action');
  const plainScriptSrc = (plain.match(/script-src[^;]*/) || [''])[0];
  t(!/'unsafe-eval'|'unsafe-inline'/.test(plainScriptSrc) && plain.includes("style-src 'self' 'unsafe-inline'"), 'script-src ketat, inline style tetap diizinkan sementara');
  t(/style-src 'self' 'unsafe-inline' https:\/\/fonts\.googleapis\.com/.test(fonts) && /font-src 'self' data: https:\/\/fonts\.gstatic\.com/.test(fonts), 'Google Fonts → style-src + font-src');
  t(!/gstatic\.com(?!\/)/.test(fonts.replace('fonts.gstatic.com', '')) , 'Google Fonts tidak membuka Firebase');
  t(/script-src [^;]*https:\/\/www\.gstatic\.com/.test(fb) && /connect-src 'self'[^;]*https:\/\/\*\.firebasedatabase\.app[^;]*wss:\/\/\*\.firebasedatabase\.app/.test(fb) && /frame-src https:\/\/simulator-spt-db\.firebaseapp\.com/.test(fb), 'modul Firebase → gstatic + RTDB https/wss + frame authDomain');
  t(/'wasm-unsafe-eval'/.test(sql) && !/'wasm-unsafe-eval'/.test(plain), 'wasm hanya untuk SQL-PQ');
  t(read(root, 'plain/index.html').indexOf('Content-Security-Policy') < read(root, 'plain/index.html').indexOf('<title>'), 'meta CSP disisipkan tepat setelah charset, sebelum konten lain');
  const c = run(root, 'check-csp.mjs');
  t(c.status === 0 && /✅ CSP/.test(c.stdout), 'check: lulus pada hasil write');
  const again = run(root, 'check-csp.mjs', '--write');
  t(/0 halaman diperbarui/.test(again.stdout), 'write idempoten (tulis kedua kali tidak mengubah apa pun)');
  t(/Utang inline script\/handler: 0 blok <script> \+ 0 atribut handler/.test(run(root, 'check-csp.mjs').stdout), 'script type application/json tidak dihitung sebagai kode inline');

  // pelanggaran → gagal
  const tamper = (file, fn) => { const p = join(root, file); const orig = readFileSync(p, 'utf8'); writeFileSync(p, fn(orig)); const r = run(root, 'check-csp.mjs'); writeFileSync(p, orig); return r; };
  let r = tamper('fb/index.html', (h) => h.replace(/ frame-src [^;]*;/, ''));
  t(r.status === 1 && /frame-src hilang/.test(r.stdout), 'gagal: direktif hilang');
  r = tamper('plain/index.html', (h) => h.replace("connect-src 'self'", "connect-src 'self' https://evil.example"));
  t(r.status === 1 && /terlalu longgar: https:\/\/evil\.example/.test(r.stdout), 'gagal: host tak dipakai (terlalu longgar)');
  r = tamper('plain/index.html', (h) => h.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"));
  t(r.status === 1 && /script-src terlalu longgar: 'unsafe-inline'/.test(r.stdout), 'gagal: script-src unsafe-inline dilarang');
  r = tamper('fb/index.html', (h) => h.replace(' https://www.gstatic.com', ''));
  t(r.status === 1 && /script-src KURANG https:\/\/www\.gstatic\.com/.test(r.stdout), 'gagal: host dibutuhkan hilang (halaman bisa rusak)');
  r = tamper('plain/index.html', (h) => h.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'"));
  t(r.status === 1 && /unsafe-eval/.test(r.stdout), 'gagal: unsafe-eval dilarang');
  r = tamper('plain/index.html', (h) => h.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '\n'));
  t(r.status === 1 && /tidak ada <meta http-equiv/.test(r.stdout), 'gagal: CSP tidak ada');
  r = tamper('fonts/index.html', (h) => { const m = h.match(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>\n/)[0]; return h.replace(m, '\n').replace('<title>', m.trim() + '\n<title>').replace('<meta charset="UTF-8">', '<link rel="stylesheet" href="a.css"><meta charset="UTF-8">'); });
  t(r.status === 1 && /SEBELUM <script>\/<link>/.test(r.stdout), 'gagal: CSP datang setelah <link>/<script> pertama');
  rmSync(root, { recursive: true, force: true });
}

// ── CSP: utang executable inline harus nol, termasuk markup HTML yang dibuat JavaScript
{
  const debtPage = (handlers) => PAGE('<script></script>\n'.repeat(10))
    .replace('</body>', `${'<button onclick="x"></button>\n'.repeat(handlers)}</body>`);
  let root = tree({ 'index.html': PAGE() });
  let r = run(root, 'check-csp.mjs', '--write');
  t(r.status === 0 && run(root, 'check-csp.mjs').status === 0, 'ratchet menerima zero inline debt');
  rmSync(root, { recursive: true, force: true });

  root = tree({ 'index.html': debtPage(1) });
  r = run(root, 'check-csp.mjs', '--write');
  t(r.status === 1 && /utang inline 11 melewati batas 0/.test(r.stdout), 'ratchet menolak satu script/handler inline');
  rmSync(root, { recursive: true, force: true });

  root = tree({ 'index.html': PAGE(), 'js/generated-markup.js': `const button = '<button onclick="doIt()">';` });
  r = run(root, 'check-csp.mjs', '--write');
  t(r.status === 1 && /utang inline 1 melewati batas 0/.test(r.stdout), 'ratchet menangkap handler yang dibuat di JavaScript');
  rmSync(root, { recursive: true, force: true });
}

// ── CSP: berkas CRLF tetap CRLF
{
  const root = tree({ 'crlf/index.html': PAGE('', '\r\n') });
  run(root, 'check-csp.mjs', '--write');
  const out = read(root, 'crlf/index.html');
  t(!/[^\r]\n/.test(out) && out.includes('Content-Security-Policy'), 'write mempertahankan akhir baris CRLF');
  t(run(root, 'check-csp.mjs').status === 0, 'check lulus pada berkas CRLF');
  rmSync(root, { recursive: true, force: true });
}

// ── Privasi
{
  const bersih = { 'index.html': PAGE(), 'js/a.js': "localStorage.setItem('k','v'); firebase.database().ref('users/' + uid);\n", '.lighthouseci/report.html': PAGE('  <script src="https://evil.example/track.js"></script>\n') };
  let root = tree(bersih);
  let r = run(root, 'check-privacy.mjs');
  t(r.status === 0 && /✅ Privasi/.test(r.stdout), 'privasi: pohon bersih lulus');
  rmSync(root, { recursive: true, force: true });

  const kasus = [
    ['cookie', { 'js/a.js': "document.cookie = 'a=1';" }, /menulis cookie/],
    ['sendBeacon', { 'js/a.js': "navigator.sendBeacon('/x', d);" }, /sendBeacon/],
    ['analitik', { 'js/a.js': "gtag('event','x');" }, /Google Analytics/],
    ['sdk pelacak', { 'js/a.js': "var s='https://cdn.mixpanel.com/x.js';" }, /SDK analitik/],
    ['geolokasi', { 'js/a.js': 'navigator.geolocation.getCurrentPosition(f);' }, /geolokasi/],
    ['fetch luar', { 'js/a.js': "fetch('https://api.example.com/x');" }, /fetch ke URL luar/],
    ['XHR', { 'js/a.js': 'new XMLHttpRequest();' }, /XMLHttpRequest/],
    ['WebSocket', { 'js/a.js': "new WebSocket('wss://x');" }, /WebSocket langsung/],
    ['host tak terdaftar', { 'p/index.html': PAGE('  <script src="https://evil.example/x.js"></script>\n') }, /host tak terdaftar: https:\/\/evil\.example/],
    ['Google Fonts eksternal', { 'p/index.html': PAGE(FONTS) }, /host tak terdaftar: https:\/\/fonts\.googleapis\.com/],
    ['sumber runtime tak terdaftar', { 'js/a.js': "const XLSX_CDN = 'https://cdn.example/x.js';" }, /sumber daya dinamis dari host tak terdaftar: https:\/\/cdn\.example/],
    ['sumber CSS tak terdaftar', { 'css/a.css': "@import url('https://cdn.example/a.css');" }, /sumber daya CSS dari host tak terdaftar: https:\/\/cdn\.example/],
    ['ref tanpa aturan', { 'js/a.js': "db.ref('secretStuff/' + id).set(1);" }, /ref\('secretStuff\/…'\) tidak punya aturan/],
  ];
  for (const [nama, extra, re] of kasus) {
    root = tree({ ...bersih, ...extra });
    r = run(root, 'check-privacy.mjs');
    t(r.status === 1 && re.test(r.stdout), `privasi gagal: ${nama}`);
    rmSync(root, { recursive: true, force: true });
  }
  // SDK Firebase runtime diizinkan; Google Fonts tidak lagi menjadi host sumber daya.
  root = tree({ ...bersih, 'js/firebase.js': "const SDK = 'https://www.gstatic.com/firebasejs/9.6.1/';\n" });
  r = run(root, 'check-privacy.mjs');
  t(r.status === 0 && /www\.gstatic\.com/.test(r.stdout), 'privasi: SDK Firebase (terdaftar) lulus dan dilaporkan');
  rmSync(root, { recursive: true, force: true });
  // direktori vendor dilewati
  root = tree({ ...bersih, 'vendor/lib.js': "document.cookie='x=1'; new XMLHttpRequest();" });
  t(run(root, 'check-privacy.mjs').status === 0, 'privasi: folder vendor tidak dipindai');
  rmSync(root, { recursive: true, force: true });
  // inventaris
  root = tree({ 'js/a.js': "localStorage.getItem('alpha_key'); var STORAGE_KEY = 'beta_key';\n" });
  const inv = run(root, 'check-privacy.mjs', '--inventory').stdout;
  t(/^alpha_key\tjs\/a\.js$/m.test(inv) && /^beta_key\tjs\/a\.js$/m.test(inv), 'inventaris memuat kunci literal dan konstanta');
  rmSync(root, { recursive: true, force: true });
}

// ── kenyataan repo: kedua penjaga lulus pada repo ini
t(spawnSync(process.execPath, [join(REPO, 'scripts/check-csp.mjs')], { encoding: 'utf8' }).status === 0, 'repo ini: check-csp lulus');
t(spawnSync(process.execPath, [join(REPO, 'scripts/check-privacy.mjs')], { encoding: 'utf8' }).status === 0, 'repo ini: check-privacy lulus');

console.log(`\ntest-csp-privacy-guards: ${passed} lolos, ${failed} gagal`);
process.exit(failed ? 1 : 0);
