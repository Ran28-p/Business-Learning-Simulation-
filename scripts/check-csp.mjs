#!/usr/bin/env node
// Content-Security-Policy per halaman (Tahap 8). Tanpa dependency.
//
//   node scripts/check-csp.mjs          → periksa: setiap halaman punya CSP yang PAS dengan kebutuhannya
//   node scripts/check-csp.mjs --write  → tulis/perbarui <meta http-equiv="Content-Security-Policy"> di tiap halaman
//
// Hosting statis (GitHub Pages) tidak bisa mengirim header HTTP, jadi kebijakan dipasang lewat <meta>.
// Keterbatasan meta: tidak mendukung frame-ancestors/report-uri/sandbox. Itu dicatat di docs/PRIVASI-DAN-KEAMANAN.md.
//
// Kebijakan DIHITUNG dari isi halaman, bukan ditulis tangan:
//   • host skrip/gaya/font eksternal yang benar-benar dipakai halaman,
//   • apakah halaman memuat modul yang menarik Firebase (cloud-sync, livequiz-room, auth),
//   • apakah halaman butuh WebAssembly (sql.js).
// Pemeriksaan GAGAL bila CSP kurang (aplikasi bisa rusak), terlalu longgar (host tak dipakai),
// memakai 'unsafe-eval', atau tidak ada. Utang script-src harus nol; inline style masih terpisah.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WRITE = process.argv.includes('--write');
const INLINE_DEBT_MAX = 0;
const SKIP_DIR = new Set(['node_modules', '.git', 'e2e', 'docs', 'history-dev', 'scripts', 'vendor', 'playwright-report', 'test-results', 'tests', '.lighthouseci']);

// Halaman yang sengaja tidak diberi CSP (halaman uji internal, tidak dideploy sebagai materi).
const KECUALI = new Set(['apps/excel/tests/test-engine.html']);

const FIREBASE = {
  script: ['https://www.gstatic.com'],
  connect: ['https://*.firebasedatabase.app', 'wss://*.firebasedatabase.app', 'https://*.firebaseio.com', 'wss://*.firebaseio.com',
    'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'],
  frame: ['https://simulator-spt-db.firebaseapp.com'],
};
// Modul yang, bila dimuat sebuah halaman, membuat halaman itu berbicara dengan Firebase.
const MODUL_FIREBASE = /(?:cloud-sync|livequiz-room|firebase-config|\/auth)\.js/;

function* htmlFiles(dir) {
  for (const n of readdirSync(dir)) {
    if (SKIP_DIR.has(n)) continue;
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) yield* htmlFiles(p);
    else if (n.endsWith('.html')) yield p;
  }
}
function* jsFiles(dir) {
  for (const n of readdirSync(dir)) {
    if (SKIP_DIR.has(n)) continue;
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) yield* jsFiles(p);
    else if (n.endsWith('.js')) yield p;
  }
}

const originOf = (u) => { try { const x = new URL(u); return x.origin; } catch { return null; } };

function kebutuhan(html, rel) {
  const need = { script: new Set(), style: new Set(), font: new Set(), connect: new Set(), frame: new Set(), wasm: false, firebase: false };
  // skrip & gaya eksternal yang dimuat langsung
  for (const m of html.matchAll(/<script\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi)) { const o = originOf(m[1]); if (o) need.script.add(o); }
  for (const m of html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["'](https?:\/\/[^"']+)["']/gi)) { const o = originOf(m[1]); if (o) need.style.add(o); }
  for (const m of html.matchAll(/<link\b[^>]*\bhref=["'](https?:\/\/[^"']+)["'][^>]*\brel=["']stylesheet["']/gi)) { const o = originOf(m[1]); if (o) need.style.add(o); }
  if (need.style.has('https://fonts.googleapis.com')) need.font.add('https://fonts.gstatic.com');
  // Firebase lewat modul lokal
  const lokal = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js)["']/gi)].map((m) => m[1]);
  if (lokal.some((s) => !/^https?:/.test(s) && MODUL_FIREBASE.test(s))) {
    need.firebase = true;
    FIREBASE.script.forEach((x) => need.script.add(x));
    FIREBASE.connect.forEach((x) => need.connect.add(x));
    FIREBASE.frame.forEach((x) => need.frame.add(x));
  }
  if (rel.startsWith('apps/sql-pq/')) need.wasm = true; // sql.js memuat sql-wasm.wasm
  return need;
}

const j = (base, extra) => [...base, ...[...extra].sort()].join(' ');
function susun(need) {
  const d = [];
  d.push(`default-src 'self'`);
  d.push(`script-src ${j(["'self'", ...(need.wasm ? ["'wasm-unsafe-eval'"] : [])], need.script)}`);
  d.push(`style-src ${j(["'self'", "'unsafe-inline'"], need.style)}`);
  d.push(`font-src ${j(["'self'", 'data:'], need.font)}`);
  d.push(`img-src 'self' data: blob:`);
  d.push(`media-src 'self' data: blob:`);
  d.push(`connect-src ${j(["'self'"], need.connect)}`);
  d.push(need.frame.size ? `frame-src ${j([], need.frame)}` : `frame-src 'none'`);
  d.push(`worker-src 'self' blob:`);
  d.push(`manifest-src 'self'`);
  d.push(`object-src 'none'`);
  d.push(`base-uri 'self'`);
  d.push(`form-action 'self'`);
  return d.join('; ');
}

const META_RE = /[ \t]*<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>[ \t]*(?:\r?\n)?/i;
const pasang = (html, csp) => {
  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  const tag = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;
  if (META_RE.test(html)) return html.replace(META_RE, (m) => m.replace(/<meta[^>]*>/i, tag));
  // taruh persis setelah <meta charset>, supaya mendahului skrip & gaya apa pun
  const cs = html.match(/<meta\s+charset=[^>]*>[ \t]*(\r?\n)?/i);
  if (!cs) throw new Error('tidak ada <meta charset> untuk titik sisip');
  const i = cs.index + cs[0].length;
  const indent = (html.slice(0, cs.index).match(/[ \t]*$/) || [''])[0];
  return html.slice(0, i) + (cs[0].endsWith('\n') ? '' : nl) + indent + tag + nl + html.slice(i);
};
const bacaCsp = (html) => { const m = html.match(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content="([^"]*)"/i); return m ? m[1] : null; };
const parse = (csp) => Object.fromEntries(csp.split(';').map((s) => s.trim()).filter(Boolean).map((s) => { const [k, ...v] = s.split(/\s+/); return [k, v]; }));

let gagal = 0, tulis = 0, inlineHandler = 0, inlineScript = 0, n = 0;
const err = (rel, msg) => { gagal++; if (gagal <= 40) console.log(`  ✗ ${rel}: ${msg}`); else if (gagal === 41) console.log('  … (masalah lain disembunyikan)'); };

for (const f of htmlFiles(ROOT)) {
  const rel = relative(ROOT, f).split('\\').join('/');
  if (KECUALI.has(rel)) continue;
  let html = readFileSync(f, 'utf8'); n++;
  inlineHandler += (html.match(/\son(?:click|change|input|submit|load|keydown|keyup|error|focus|blur|mouse\w+)=/gi) || []).length;
  for (const script of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = script[1];
    const type = (attrs.match(/\btype=["']([^"']+)["']/i) || [])[1]?.toLowerCase();
    const executable = !type || ['module', 'text/javascript', 'application/javascript', 'text/ecmascript', 'application/ecmascript'].includes(type);
    if (executable && !/\bsrc\s*=/.test(attrs)) inlineScript++;
  }
  const want = susun(kebutuhan(html, rel));

  if (WRITE) {
    const baru = pasang(html, want);
    if (baru !== html) { writeFileSync(f, baru, 'utf8'); tulis++; console.log(`  ✎ ${rel}`); }
    continue;
  }

  const have = bacaCsp(html);
  if (!have) { err(rel, 'tidak ada <meta http-equiv="Content-Security-Policy"> (jalankan: node scripts/check-csp.mjs --write)'); continue; }
  if (/'unsafe-eval'/.test(have)) { err(rel, "memakai 'unsafe-eval' — dilarang"); continue; }
  const H = parse(have), W = parse(want);
  const idxMeta = html.search(/<meta\s+http-equiv=["']Content-Security-Policy/i), idxScript = html.search(/<(script|link)\b/i);
  if (idxScript >= 0 && idxMeta > idxScript) err(rel, 'CSP harus berada SEBELUM <script>/<link> pertama (meta hanya berlaku bagi yang muncul sesudahnya)');
  for (const d of Object.keys(W)) {
    if (!H[d]) { err(rel, `direktif ${d} hilang`); continue; }
    const kurang = W[d].filter((x) => !H[d].includes(x)), lebih = H[d].filter((x) => !W[d].includes(x));
    if (kurang.length) err(rel, `${d} KURANG ${kurang.join(' ')} — halaman bisa rusak`);
    if (lebih.length) err(rel, `${d} terlalu longgar: ${lebih.join(' ')} tidak dipakai halaman`);
  }
  for (const d of Object.keys(H)) if (!W[d]) err(rel, `direktif tak dikenal: ${d}`);
}

for (const f of jsFiles(ROOT)) {
  const rel = relative(ROOT, f).split('\\').join('/');
  const source = readFileSync(f, 'utf8');
  inlineHandler += (source.match(/\son(?:click|change|input|submit|load|keydown|keyup|error|focus|blur|mouse\w+)\s*=\s*["']/gi) || []).length;
}

if (inlineScript + inlineHandler > INLINE_DEBT_MAX) {
  err('repo', `utang inline ${inlineScript + inlineHandler} melewati batas ${INLINE_DEBT_MAX} (${inlineScript} blok <script> + ${inlineHandler} atribut handler)`);
}

if (WRITE) {
  console.log(`\ncheck-csp --write: ${tulis} halaman diperbarui dari ${n}.`);
  if (gagal) { console.log(`\n❌ CSP: ${gagal} masalah.`); process.exit(1); }
}
else {
  console.log(`  ${n} halaman diperiksa. Utang inline script/handler: ${inlineScript} blok <script> + ${inlineHandler} atribut handler.`);
  if (gagal) { console.log(`\n❌ CSP: ${gagal} masalah.`); process.exit(1); }
  console.log('\n✅ CSP: setiap halaman punya kebijakan yang pas dengan kebutuhannya.');
}
