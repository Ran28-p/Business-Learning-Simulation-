#!/usr/bin/env node
/* check-sw.mjs — validasi service worker (tanpa dependensi).
 * 1. Tiap entri APP_SHELL_LOCAL benar-benar ada di disk (entri yang hilang membuat cache.addAll gagal → SW tidak terpasang).
 * 2. CACHE_NAME terisi dan unik antar-SW (nama kembar = cache saling menimpa).
 * 3. Tiap .js/.css lokal yang dimuat index.html (dalam scope SW itu) wajib ada di APP_SHELL_LOCAL,
 *    supaya kunjungan pertama bisa dibuka offline sepenuhnya. */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sws = ['sw.js', ...readdirSync(join(ROOT, 'apps'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `apps/${d.name}/sw.js`)].filter((f) => existsSync(join(ROOT, f)));
let bad = 0, warn = 0; const names = {};
const err = (m) => { bad++; console.log('::error::' + m); };
for (const sw of sws) {
  const src = readFileSync(join(ROOT, sw), 'utf8'); const dir = dirname(join(ROOT, sw));
  const name = (src.match(/const\s+CACHE_NAME\s*=\s*['"]([^'"]+)['"]/) || [])[1];
  if (!name) { err(`${sw}: CACHE_NAME tidak ditemukan.`); continue; }
  (names[name] ||= []).push(sw);
  const list = (src.match(/APP_SHELL_LOCAL\s*=\s*\[([\s\S]*?)\]/) || [])[1];
  if (!list) { err(`${sw}: APP_SHELL_LOCAL tidak ditemukan.`); continue; }
  const entries = [...list.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
  for (const e of entries) {
    const p = e.split(/[?#]/)[0]; const target = p === './' ? dir : resolve(dir, p);
    if (!existsSync(target)) err(`${sw}: entri precache tidak ada di disk → ${e}`);
  }
  // peringatan kelengkapan: aset yang dimuat halaman utama scope ini
  const entryHtml = join(dir, 'index.html');
  if (existsSync(entryHtml)) {
    const html = readFileSync(entryHtml, 'utf8');
    const refs = [...html.matchAll(/<(?:script|link)[^>]*\s(?:src|href)\s*=\s*["']([^"'#?]+)["']/gi)].map((m) => m[1]).filter((u) => !/^(https?:)?\/\//.test(u) && /\.(js|css)$/.test(u));
    const have = new Set(entries.map((e) => resolve(dir, e.split(/[?#]/)[0])));
    const miss = refs.filter((u) => { const abs = resolve(dir, u); return abs.startsWith(dir) && !have.has(abs); });
    if (miss.length) err(`${sw}: ${miss.length} aset yang dimuat index.html belum ada di APP_SHELL_LOCAL (offline kunjungan pertama tidak lengkap), mis. ${miss.slice(0, 3).join(', ')}`);
  }
}
for (const [n, f] of Object.entries(names)) if (f.length > 1) err(`CACHE_NAME kembar "${n}" di: ${f.join(', ')}`);
console.log(`check-sw: ${sws.length} service worker diperiksa; ${bad} error, ${warn} peringatan.`);
process.exit(bad ? 1 : 0);
