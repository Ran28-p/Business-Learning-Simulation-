#!/usr/bin/env node
// Penjaga privasi (Tahap 8). Tanpa dependency.
//
//   node scripts/check-privacy.mjs              → periksa; gagal bila ada pelacak/jaringan luar tak terdaftar
//   node scripts/check-privacy.mjs --inventory  → cetak inventaris kunci penyimpanan peramban (untuk docs/PRIVASI-DAN-KEAMANAN.md)
//
// Yang dijaga (kode aplikasi saja; vendor/ dan node_modules/ dilewati):
//   1. Tidak ada SDK analitik/pelacak, cookie, sendBeacon, atau geolokasi/kamera/mikrofon.
//   2. Tidak ada fetch/XMLHttpRequest/WebSocket ke URL http(s) tertulis di kode (semua data keluar hanya lewat Firebase SDK).
//   3. Sumber daya eksternal di HTML hanya dari daftar IZIN di bawah; menambah host = keputusan sadar + ubah daftar ini.
//   4. Data pribadi (nama, email, NPWP) tidak boleh dikirim ke Firebase di luar jalur yang sudah dikenal di database.rules.json.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', 'vendor', 'e2e', 'tests', 'scripts', 'docs', 'history-dev', 'playwright-report', 'test-results', '.lighthouseci']);

// Host sumber daya eksternal yang sengaja diizinkan. Selaras dengan scripts/check-csp.mjs.
const IZIN = {
  'https://www.gstatic.com': 'Firebase SDK 9.6.1 (cloud sync & Kuis Langsung), dimuat hanya saat fitur dipakai.',
};

function* walk(dir, exts) {
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) yield* walk(p, exts);
    else if (exts.some((e) => n.endsWith(e))) yield p;
  }
}
const rel = (f) => relative(ROOT, f).split('\\').join('/');

const POLA_TERLARANG = [
  [/document\.cookie\s*=/, 'menulis cookie'],
  [/navigator\.sendBeacon\s*\(/, 'sendBeacon (pengiriman diam-diam)'],
  [/\bgtag\s*\(|google-analytics\.com|googletagmanager\.com|\bga\s*\(\s*['"]send/, 'Google Analytics/Tag Manager'],
  [/\bfbq\s*\(|connect\.facebook\.net/, 'Facebook Pixel'],
  [/hotjar|mixpanel|amplitude\.com|segment\.(?:com|io)|clarity\.ms|sentry\.io|datadoghq|logrocket|fullstory/i, 'SDK analitik/pemantau pihak ketiga'],
  [/navigator\.geolocation/, 'geolokasi'],
  [/getUserMedia\s*\(/, 'kamera/mikrofon'],
  [/fetch\(\s*['"`]https?:\/\//, 'fetch ke URL luar yang tertulis di kode'],
  [/new\s+XMLHttpRequest\s*\(/, 'XMLHttpRequest'],
  [/new\s+WebSocket\s*\(/, 'WebSocket langsung (Firebase SDK yang boleh membuka koneksi)'],
];

let gagal = 0, berkas = 0;
const err = (m) => { gagal++; console.log('  ✗ ' + m); };

if (process.argv.includes('--inventory')) {
  const lit = new Map(), konstanta = new Map();
  for (const f of walk(ROOT, ['.js', '.html'])) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*['"]([A-Za-z0-9_.:-]+)['"]/g)) {
      const e = lit.get(m[1]) || new Set(); e.add(rel(f)); lit.set(m[1], e);
    }
    for (const m of s.matchAll(/\b([A-Z][A-Z0-9_]*(?:KEY|PREFIX)[A-Z0-9_]*)\s*[:=]\s*['"]([A-Za-z0-9_.:-]+)['"]/g)) {
      const e = konstanta.get(m[2]) || new Set(); e.add(rel(f)); konstanta.set(m[2], e);
    }
  }
  const all = new Map([...lit, ...konstanta]);
  for (const k of [...all.keys()].sort()) console.log(`${k}\t${[...all.get(k)].sort().join(', ')}`);
  process.exit(0);
}

for (const f of walk(ROOT, ['.js', '.mjs'])) {
  berkas++;
  const s = readFileSync(f, 'utf8');
  for (const [re, nama] of POLA_TERLARANG) {
    const m = s.match(re);
    if (m) {
      const baris = s.slice(0, m.index).split('\n').length;
      // SDK Firebase dimuat dari gstatic via elemen <script>, bukan fetch; sw.js memakai fetch relatif — keduanya tidak cocok pola di atas.
      err(`${rel(f)}:${baris} — ${nama}`);
    }
  }
}

// host eksternal yang dimuat HTML (script/link/img/iframe/form action)
const dipakai = new Map();
const runtimeHosts = new Map();
for (const f of walk(ROOT, ['.html'])) {
  berkas++;
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/<(?:script|link|img|iframe|source|audio|video|form)\b[^>]*\b(?:src|href|action)=["'](https?:\/\/[^"']+)["']/gi)) {
    let o; try { o = new URL(m[1]).origin; } catch { continue; }
    if (!dipakai.has(o)) dipakai.set(o, new Set()); dipakai.get(o).add(rel(f));
    if (!(o in IZIN)) err(`${rel(f)} — memuat sumber dari host tak terdaftar: ${o}`);
  }
}

// Runtime CDN/SDK yang dimuat dari JavaScript tetap harus melewati allowlist.
for (const f of walk(ROOT, ['.js', '.mjs'])) {
  const s = readFileSync(f, 'utf8');
  const sourcePattern = /\b(?:SDK|[A-Z0-9_]*_CDN|CDN(?:_[A-Z0-9_]+)?)\s*=\s*['"`](https?:\/\/[^/'"`\s$]+)/g;
  for (const m of s.matchAll(sourcePattern)) {
    let o; try { o = new URL(m[1]).origin; } catch { continue; }
    if (!runtimeHosts.has(o)) runtimeHosts.set(o, new Set());
    runtimeHosts.get(o).add(rel(f));
    if (!(o in IZIN)) err(`${rel(f)} — memuat sumber daya dinamis dari host tak terdaftar: ${o}`);
  }
}

// CSS juga dapat memuat font, gambar, atau stylesheet tanpa atribut HTML.
for (const f of walk(ROOT, ['.css'])) {
  berkas++;
  const s = readFileSync(f, 'utf8');
  const cssPattern = /(?:@import\s*|url\(\s*)['"]?(https?:\/\/[^)'"\s;]+)/gi;
  for (const m of s.matchAll(cssPattern)) {
    let o; try { o = new URL(m[1]).origin; } catch { continue; }
    if (!(o in IZIN)) err(`${rel(f)} — memuat sumber daya CSS dari host tak terdaftar: ${o}`);
  }
}

// kode Firebase hanya boleh berbicara lewat jalur yang dikenal rules
const rules = JSON.parse(readFileSync(join(ROOT, 'database.rules.json'), 'utf8')).rules;
const jalurRules = Object.keys(rules).filter((k) => !k.startsWith('.'));
for (const f of walk(ROOT, ['.js'])) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\.ref\(\s*['"]([A-Za-z0-9_]+)\//g)) {
    if (!jalurRules.includes(m[1])) err(`${rel(f)} — ref('${m[1]}/…') tidak punya aturan di database.rules.json (akan ditolak atau tak terlindungi)`);
  }
}

console.log(`  ${berkas} berkas diperiksa. Host sumber daya eksternal: ${[...new Set([...dipakai.keys(), ...runtimeHosts.keys()])].sort().join(', ') || '(tidak ada)'}.`);
for (const [o, set] of dipakai) console.log(`    - ${o}: ${IZIN[o] || '?'} [${set.size} halaman]`);
for (const [o, set] of runtimeHosts) console.log(`    - ${o}: ${IZIN[o] || '?'} [runtime: ${set.size} berkas]`);
if (gagal) { console.log(`\n❌ Privasi: ${gagal} masalah.`); process.exit(1); }
console.log('\n✅ Privasi: tanpa pelacak, tanpa cookie, tanpa permintaan jaringan luar yang tak terdaftar.');
