#!/usr/bin/env node
/* check-motion.mjs — guardrail motion (ratchet + aturan keras), tanpa dependensi.
 * ATURAN KERAS (selalu gagal bila dilanggar):
 *   A. Tidak ada `transition: all` / `transition-property: all`.
 *   C. Kode JS tidak boleh memakai behavior:'smooth' literal; pakai ekspresi yang memeriksa reduced-motion.
 *   B. Tiap halaman .html yang memuat CSS ber-animasi/transisi harus terlindung reduced-motion:
 *      salah satu CSS yang dimuat (mis. css/design-system.css) memuat @media (prefers-reduced-motion).
 * RATCHET (jumlah per file CSS tidak boleh naik; baseline: history-dev/motion-baseline.json):
 *   layout  = transisi/keyframes pada properti layout (width/height/top/left/margin/padding/…)
 *   infinite= animation ... infinite (ambient motion; spinner/indikator status dihitung juga)
 *   hover   = aturan :hover di luar @media (hover: hover) (hover lengket di layar sentuh)
 * Perbarui baseline setelah menurunkan angka:  node scripts/check-motion.mjs --update
 * Laporan per file:                            node scripts/check-motion.mjs --report */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(ROOT, 'history-dev/motion-baseline.json');
const SKIP = /(^|\/)(node_modules|vendor|e2e|\.git|test-results|playwright-report)(\/|$)/;
const LAYOUT = /(?:^|[\s,])(?:width|height|top|left|right|bottom|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|max-height|min-height|flex(?:-[a-z]+)?|font-size|border-width)(?=[\s,;]|$)/i;
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

function walk(d, ext, out = []) {
  for (const n of readdirSync(d)) {
    const p = join(d, n), rel = relative(ROOT, p).replace(/\\/g, '/');
    if (SKIP.test(rel)) continue;
    statSync(p).isDirectory() ? walk(p, ext, out) : n.endsWith(ext) && out.push(rel);
  }
  return out;
}

/* Parser aturan sederhana: menghasilkan daftar {prelude, body, ancestors[]} untuk tiap blok berisi deklarasi. */
function rules(css) {
  const out = [], stack = []; let buf = '', i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '{') { stack.push(buf.trim()); buf = ''; }
    else if (c === '}') {
      const body = buf.trim(); const prelude = stack.pop() ?? '';
      if (body && !/\{/.test(body)) out.push({ prelude, body, ancestors: [...stack] });
      buf = '';
    } else buf += c;
    i++;
  }
  return out;
}

function scan(rel) {
  const css = strip(readFileSync(join(ROOT, rel), 'utf8'));
  const r = { all: 0, layout: 0, infinite: 0, hover: 0, motion: false, reduced: /prefers-reduced-motion/.test(css) };
  const notes = [];
  for (const { prelude, body, ancestors } of rules(css)) {
    const inKeyframes = ancestors.some((a) => /^@(-webkit-)?keyframes/.test(a)) || /^@(-webkit-)?keyframes/.test(prelude);
    if (/^@/.test(prelude) && !inKeyframes) continue;
    if (/:hover/.test(prelude) && !ancestors.some((a) => /hover\s*:\s*hover/.test(a))) { r.hover++; }
    for (const d of body.split(';')) {
      const m = d.match(/^\s*(transition(?:-property)?|animation(?:-name)?|[a-z-]+)\s*:\s*([\s\S]+)$/i);
      if (!m) continue;
      const prop = m[1].toLowerCase(), val = m[2];
      if (prop === 'transition' || prop === 'transition-property') {
        r.motion = true;
        if (/(^|[\s,])all(?=[\s,;]|$)/i.test(val)) { r.all++; notes.push(`transition all: ${prelude}`); }
        if (LAYOUT.test(val)) { r.layout++; notes.push(`transition layout: ${prelude} → ${val.trim().slice(0, 60)}`); }
      } else if (prop === 'animation' || prop === 'animation-name') {
        r.motion = true;
        if (/\binfinite\b/.test(val)) { r.infinite++; notes.push(`infinite: ${prelude}`); }
      } else if (inKeyframes && LAYOUT.test(' ' + prop)) { r.layout++; notes.push(`keyframes layout: ${prelude} → ${prop}`); }
    }
  }
  return { r, notes };
}

const cssFiles = walk(ROOT, '.css').sort();
const res = Object.fromEntries(cssFiles.map((f) => [f, scan(f)]));
const KEYS = ['layout', 'infinite', 'hover'];
const now = Object.fromEntries(cssFiles.map((f) => [f, Object.fromEntries(KEYS.map((k) => [k, res[f].r[k]]))]));

if (process.argv.includes('--update')) {
  writeFileSync(BASE, JSON.stringify({ _: 'Ratchet motion per file CSS: layout=transisi properti layout, infinite=animasi tak berhingga, hover=:hover tanpa @media(hover:hover). Hanya boleh turun. Perbarui: node scripts/check-motion.mjs --update', files: now }, null, 2) + '\n');
  console.log('Baseline motion ditulis.'); process.exit(0);
}
if (process.argv.includes('--report')) {
  for (const f of cssFiles) { const n = res[f].notes, t = now[f]; if (t.layout || t.infinite || t.hover) { console.log(`\n${f}  layout=${t.layout} infinite=${t.infinite} hover=${t.hover}`); n.filter((x) => !x.startsWith('hover')).forEach((x) => console.log('  ' + x)); } }
  process.exit(0);
}

let bad = 0; const err = (m) => { bad++; console.log('::error::' + m); };
// A. transition: all
for (const f of cssFiles) if (res[f].r.all) err(`${f}: ${res[f].r.all}× "transition: all" — sebutkan properti (opacity/transform/color/…).`);
// B. halaman ber-motion harus terlindung reduced-motion
const protectedBy = (cssList) => cssList.some((c) => res[c]?.r.reduced);
for (const html of walk(ROOT, '.html').sort()) {
  if (/(^|\/)tests?\//.test(html)) continue;
  const src = readFileSync(join(ROOT, html), 'utf8');
  const links = [...src.matchAll(/<link[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/gi)].map((m) => (m[0].match(/href\s*=\s*["']([^"'#?]+)/i) || [])[1]).filter((h) => h && !/^(https?:)?\/\//.test(h));
  const css = links.map((h) => relative(ROOT, join(ROOT, dirname(html), h)).replace(/\\/g, '/')).filter((c) => res[c]);
  const inlineMotion = /<style[^>]*>[\s\S]*?(transition|animation)\s*:[\s\S]*?<\/style>/i.test(src);
  if ((css.some((c) => res[c].r.motion) || inlineMotion) && !protectedBy(css) && !/prefers-reduced-motion/.test(src)) err(`${html}: memuat CSS ber-motion tanpa perlindungan prefers-reduced-motion (muat css/design-system.css).`);
}
// C. JS: scroll halus harus menghormati reduced-motion (CSS tidak menimpa behavior:'smooth' dari JS)
for (const top of ['js', 'apps']) for (const f of walk(join(ROOT, top), '.js')) {
  const rel = f;
  if (/(^|\/)(tests?|vendor)\//.test(rel)) continue;
  const code = strip(readFileSync(join(ROOT, f), 'utf8'));
  code.split('\n').forEach((l, i) => { if (/behavior\s*:\s*['"]smooth['"]/.test(l)) err(`${rel}:${i + 1}: behavior:'smooth' tanpa cek prefers-reduced-motion.`); });
}
// Ratchet
const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')).files : null;
if (!base) { console.log('check-motion: baseline belum ada (jalankan --update).'); process.exit(1); }
let tot = { layout: 0, infinite: 0, hover: 0 }, down = 0;
for (const f of cssFiles) for (const k of KEYS) {
  tot[k] += now[f][k]; const b = base[f]?.[k] ?? 0;
  if (now[f][k] > b) err(`${f}: ${k} naik ${b} → ${now[f][k]}${k === 'hover' ? ' (bungkus dalam @media (hover: hover))' : k === 'layout' ? ' (animasikan transform/opacity)' : ' (hindari ambient motion)'}.`);
  if (now[f][k] < b) down++;
}
console.log(`check-motion: layout=${tot.layout} infinite=${tot.infinite} hover-tanpa-guard=${tot.hover}; ${bad ? bad + ' pelanggaran' : 'tidak ada pelanggaran'}${down ? `; ${down} angka turun (jalankan --update)` : ''}.`);
process.exit(bad ? 1 : 0);
