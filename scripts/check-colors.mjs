#!/usr/bin/env node
/* check-colors.mjs — "ratchet" warna hardcoded di CSS.
 * Menghitung warna literal (#hex, rgb()/rgba()/hsl()) yang dipakai LANGSUNG di properti aturan CSS,
 * di luar deklarasi custom property (--x: ...) — deklarasi token memang tempat warna boleh ditulis.
 * Hasil dibandingkan dengan history-dev/color-baseline.json: jumlah per file TIDAK boleh naik.
 * Migrasi warna ke var(--ds-*) menurunkan angka; jalankan `node scripts/check-colors.mjs --update`
 * untuk mengunci angka baru. `--report` mencetak warna terbanyak per file + token yang cocok persis.
 * Tanpa dependensi; hanya membaca file. */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(ROOT, 'history-dev/color-baseline.json');
const SKIP = /(^|\/)(node_modules|vendor|e2e|\.git|test-results|playwright-report)(\/|$)/;
const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)/g;

function walk(d, out = []) {
  for (const n of readdirSync(d)) {
    const p = join(d, n), rel = relative(ROOT, p).replace(/\\/g, '/');
    if (SKIP.test(rel)) continue;
    statSync(p).isDirectory() ? walk(p, out) : /\.css$/.test(n) && out.push(rel);
  }
  return out;
}
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
function scan(rel) {
  const css = strip(readFileSync(join(ROOT, rel), 'utf8'));
  const found = [];
  for (const raw of css.split(/[;{}]/)) {
    const decl = raw.trim();
    if (!decl || decl.startsWith('--')) continue;            // deklarasi token: diizinkan
    const m = decl.match(/^([a-z-]+)\s*:\s*([\s\S]+)$/i);
    if (!m) continue;
    for (const c of m[2].match(COLOR) || []) found.push(c.toLowerCase().replace(/\s+/g, ''));
  }
  return found;
}
const files = walk(ROOT).sort();
const now = {};
const detail = {};
for (const f of files) { const r = scan(f); now[f] = r.length; detail[f] = r; }
const total = Object.values(now).reduce((a, b) => a + b, 0);

if (process.argv.includes('--update')) {
  writeFileSync(BASE, JSON.stringify({ _: 'Jumlah warna hardcoded per file CSS (di luar deklarasi --token). Hanya boleh turun. Perbarui: node scripts/check-colors.mjs --update', files: now }, null, 2) + '\n');
  console.log(`Baseline ditulis: ${total} warna di ${files.length} file.`); process.exit(0);
}
if (process.argv.includes('--report')) {
  const ds = readFileSync(join(ROOT, 'css/design-system.css'), 'utf8');
  const tok = {}; for (const m of ds.matchAll(/(--ds-[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g)) (tok[m[2].toLowerCase()] ||= []).push(m[1]);
  for (const f of files) {
    if (!now[f]) continue;
    const cnt = {}; for (const c of detail[f]) cnt[c] = (cnt[c] || 0) + 1;
    console.log(`\n${f}  (${now[f]})`);
    Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([c, n]) => console.log(`  ${String(n).padStart(3)}× ${c}${tok[c] ? '  ≈ ' + tok[c].slice(0, 2).join(' / ') : ''}`));
  }
  console.log(`\nTotal: ${total}`); process.exit(0);
}
const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')).files : null;
if (!base) { console.log('check-colors: baseline belum ada (jalankan --update).'); process.exit(1); }
let bad = 0;
for (const f of files) {
  const b = base[f] ?? 0;
  if (now[f] > b) { bad++; console.log(`::error::${f}: warna hardcoded naik ${b} → ${now[f]}. Pakai var(--ds-*) atau token modul.`); }
}
const lower = files.filter((f) => now[f] < (base[f] ?? 0)).length;
console.log(`check-colors: total ${total} warna hardcoded di ${files.length} file CSS; ${bad ? bad + ' file naik' : 'tidak ada kenaikan'}${lower ? `; ${lower} file turun (jalankan --update untuk mengunci)` : ''}.`);
process.exit(bad ? 1 : 0);
