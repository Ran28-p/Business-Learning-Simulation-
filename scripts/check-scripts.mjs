#!/usr/bin/env node
/* check-scripts.mjs — script sinkron di <head> memblokir render. Hanya theme bootstrap
 * (cegah kedip tema) yang boleh sinkron di <head>; skrip lain wajib `defer`/`async`/`type=module`.
 * Skrip di akhir <body> tidak dicek (tidak memblokir render awal). Tanpa dependensi. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = /(^|\/)(node_modules|vendor|e2e|\.git|tests?|test-results|playwright-report)(\/|$)/;
const ALLOW = /(^|\/)(theme|theme-bootstrap)\.js$/;
const walk = (d, o = []) => { for (const n of readdirSync(d)) { const p = join(d, n), r = relative(ROOT, p).replace(/\\/g, '/'); if (SKIP.test(r)) continue; statSync(p).isDirectory() ? walk(p, o) : n.endsWith('.html') && o.push(r); } return o; };
let bad = 0, n = 0;
for (const f of walk(ROOT)) {
  const src = readFileSync(join(ROOT, f), 'utf8');
  const head = (src.match(/<head[\s>][\s\S]*?<\/head>/i) || [''])[0];
  for (const m of head.matchAll(/<script\b([^>]*)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>/gi)) {
    n++;
    const attrs = m[1] + ' ' + m[3];
    if (/\b(defer|async)\b|type\s*=\s*["']module["']/i.test(attrs) || ALLOW.test(m[2])) continue;
    bad++; console.log(`::error::${f}: <script src="${m[2]}"> sinkron di <head> — tambahkan defer (atau pindah ke akhir <body>).`);
  }
}
console.log(`check-scripts: ${n} script di <head> diperiksa; ${bad ? bad + ' pelanggaran' : 'tidak ada pelanggaran'}.`);
process.exit(bad ? 1 : 0);
