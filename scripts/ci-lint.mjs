#!/usr/bin/env node
// Lint generik untuk SEMUA modul (apps/*), bukan cuma apps/excel.
// Tidak butuh dependency apapun (cuma built-in Node) supaya job ini cepat
// dan tidak perlu npm install. Tiga pengecekan:
//   1. Syntax semua file .js/.mjs   (node --check)
//   2. Validitas semua file .json   (JSON.parse)
//   3. Link src="…"/href="…" statis di HTML yang menunjuk ke file lokal
//      tapi filenya tidak ada (skip URL eksternal, dan skip apapun di
//      dalam <script>…</script> karena itu template literal JS, bukan
//      markup statis)
//
// Exit code != 0 kalau ada error → job "lint" gagal → job "deploy" di-skip.

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', '.lighthouseci', 'playwright-report', 'test-results']);

let errorCount = 0;
const log = (msg) => console.log(msg);
const fail = (msg) => { errorCount++; console.log(`::error::${msg}`); };

function walk(dir, onFile) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, onFile);
    else onFile(full);
  }
}

// ---------- 1. Syntax JS/MJS ----------
log('== Cek syntax .js / .mjs ==');
let jsChecked = 0;
walk(ROOT, (file) => {
  if (!/\.(js|mjs)$/.test(file)) return;
  jsChecked++;
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    fail(`Syntax error di ${relative(ROOT, file)}:\n${err.stderr?.toString() || err.message}`);
  }
});
log(`  ${jsChecked} file .js/.mjs dicek.`);

// ---------- 2. Validitas JSON ----------
log('== Cek validitas .json ==');
let jsonChecked = 0;
walk(ROOT, (file) => {
  if (!/\.json$/.test(file)) return;
  jsonChecked++;
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`JSON tidak valid di ${relative(ROOT, file)}: ${err.message}`);
  }
});
log(`  ${jsonChecked} file .json dicek.`);

// ---------- 3. Link src/href statis di HTML ----------
log('== Cek link src=/href= statis di .html ==');
const REF_RE = /\b(?:src|href)\s*=\s*(["'])([^"']+)\1/gi;
let htmlChecked = 0;
let refsChecked = 0;
walk(ROOT, (file) => {
  if (!/\.html?$/.test(file)) return;
  htmlChecked++;
  let content = readFileSync(file, 'utf8');
  // Buang ISI <script>…</script> (tapi simpan tag pembuka/tutupnya supaya
  // atribut src="" di tag <script src="…"> sendiri tetap ikut dicek),
  // supaya template literal JS (mis. `${item.url}`) tidak ikut ke-scan.
  content = content.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi, '$1$3');

  const base = dirname(file);
  let m;
  while ((m = REF_RE.exec(content)) !== null) {
    const ref = m[2];
    if (/^(https?:)?\/\//.test(ref)) continue;      // eksternal / protocol-relative
    if (/^(data|mailto|tel|javascript):/.test(ref)) continue;
    if (ref.startsWith('#')) continue;               // anchor di halaman sama
    if (ref.includes('${') || ref.includes('{{')) continue; // template literal lolos filter script — jaga-jaga
    const cleanRef = ref.split('?')[0].split('#')[0];
    if (!cleanRef) continue;
    refsChecked++;
    const target = join(base, cleanRef);
    if (!existsSync(target)) {
      fail(`Link patah di ${relative(ROOT, file)} -> "${ref}" (file tidak ditemukan: ${relative(ROOT, target)})`);
    }
  }
});
log(`  ${htmlChecked} file .html dicek, ${refsChecked} link lokal diverifikasi.`);

// ---------- 4b. Integritas CSS ----------
// Komentar yang tidak tertutup atau kurung kurawal tak seimbang membuat SELURUH aturan sesudahnya
// diabaikan browser tanpa error apa pun (halaman tampil "polos"). Cek murah, menangkap kelas bug itu.
log('== Cek integritas .css (komentar & kurung kurawal) ==');
let cssChecked = 0;
walk(ROOT, (file) => {
  if (!/\.css$/.test(file) || /[\\/](vendor|node_modules)[\\/]/.test(file) || /\.min\.css$/.test(file)) return;
  cssChecked++;
  const css = readFileSync(file, 'utf8');
  const rel = relative(ROOT, file);
  const opens = css.split('/*').length - 1, closes = css.split('*/').length - 1;
  if (opens !== closes) { fail(`CSS: komentar tidak seimbang di ${rel} (buka ${opens}, tutup ${closes}) — aturan sesudah komentar yang tak tertutup akan hilang`); return; }
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
  const o = code.split('{').length - 1, c = code.split('}').length - 1;
  if (o !== c) fail(`CSS: kurung kurawal tidak seimbang di ${rel} ({ ${o} vs } ${c})`);
});
log(`  ${cssChecked} file .css dicek.`);

// ---------- 4. Konsistensi tarif PPN lintas-app ----------
// apps/spt (classic script) dan apps/accounting (ES module) TIDAK bisa saling
// import file konstanta yang sama (beda sistem modul), jadi tarif PPN yang
// "sama-sama harusnya 11% efektif (DPP Nilai Lain, PMK 131/2024)" berisiko
// diam-diam ngaco satu sama lain kalau salah satu diubah tanpa yang lain ikut
// diperbarui. Cek ini membandingkan angkanya lewat regex, bukan lewat import
// runtime — cukup untuk menangkap drift tanpa perlu menyatukan sistem modul
// kedua app tersebut.
log('== Cek konsistensi tarif PPN lintas-app (apps/spt vs apps/accounting) ==');
{
  const sptFile = join(ROOT, 'apps/spt/faktur_bupot/script.js');
  const accFile = join(ROOT, 'apps/accounting/js/tax/taxConstants.js');

  const sptSrc = existsSync(sptFile) ? readFileSync(sptFile, 'utf8') : null;
  const accSrc = existsSync(accFile) ? readFileSync(accFile, 'utf8') : null;

  if (!sptSrc) {
    fail(`Tidak menemukan ${relative(ROOT, sptFile)} — cek konsistensi tarif PPN dilewati/gagal.`);
  } else if (!accSrc) {
    fail(`Tidak menemukan ${relative(ROOT, accFile)} — cek konsistensi tarif PPN dilewati/gagal.`);
  } else {
    // apps/spt: rumus DPP Nilai Lain "ppn = dpp * <nominal> * <pembilang> / <penyebut> / 100"
    const sptMatch = sptSrc.match(/ppn\s*=\s*dpp\s*\*\s*(\d+)\s*\*\s*(\d+)\s*\/\s*(\d+)\s*\/\s*100/);
    // apps/accounting: "export const DEFAULT_VAT_RATE_PERCENT = <angka>;"
    const accMatch = accSrc.match(/export\s+const\s+DEFAULT_VAT_RATE_PERCENT\s*=\s*(\d+(?:\.\d+)?)\s*;/);

    if (!sptMatch) {
      fail(`Rumus DPP Nilai Lain tidak ditemukan/berubah bentuk di ${relative(ROOT, sptFile)} — perbarui regex cek ini kalau rumusnya memang sengaja diubah.`);
    } else if (!accMatch) {
      fail(`DEFAULT_VAT_RATE_PERCENT tidak ditemukan/berubah bentuk di ${relative(ROOT, accFile)} — perbarui regex cek ini kalau memang sengaja diubah.`);
    } else {
      const sptEffectiveRate = (Number(sptMatch[1]) * Number(sptMatch[2])) / Number(sptMatch[3]);
      const accRate = Number(accMatch[1]);
      if (Math.abs(sptEffectiveRate - accRate) > 0.001) {
        fail(
          `Tarif PPN efektif tidak sinkron: apps/spt/faktur_bupot (DPP Nilai Lain) = ${sptEffectiveRate}%, ` +
          `apps/accounting DEFAULT_VAT_RATE_PERCENT = ${accRate}%. Kalau salah satu memang sengaja diubah ` +
          `(mis. tarif PPN resmi berubah lagi), perbarui yang satunya juga supaya kedua app tetap mengajarkan ` +
          `angka yang sama.`
        );
      } else {
        log(`  Sinkron: kedua app memakai tarif PPN efektif ${accRate}%.`);
      }
    }
  }
}

// ---------- Dialog: tanpa confirm()/alert() native + helper dimuat ----------
// Semua dialog memakai window.BLSDialog (js/shared/bls-dialog.js): aksesibel (fokus, Escape, role).
// Cek 1: kode aplikasi tidak boleh memanggil confirm()/alert() native.
// Cek 2: tiap .html yang memuat skrip lokal pemakai BLSDialog harus memuat bls-dialog.js juga.
log('== Cek dialog: confirm()/alert() native & pemuatan bls-dialog.js ==');
{
  const NATIVE_RE = /(?:^|[^.\w$])(?:confirm|alert)\(/;
  const APP_DIRS = ['apps', 'js'];
  let scanned = 0;
  const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n');
  for (const top of APP_DIRS) {
    walk(join(ROOT, top), (file) => {
      const rel = relative(ROOT, file).replace(/\\/g, '/');
      if (!/\.js$/.test(rel) || /\/(vendor|tests|e2e)\//.test('/' + rel) || rel.endsWith('shared/bls-dialog.js')) return;
      scanned++;
      stripComments(readFileSync(file, 'utf8')).split('\n').forEach((line, i) => {
        if (NATIVE_RE.test(line)) fail(`${rel}:${i + 1}: confirm()/alert() native — pakai BLSDialog.confirm/alert.`);
      });
    });
  }
  const usesDialog = (p) => existsSync(p) && /BLSDialog\./.test(readFileSync(p, 'utf8'));
  let pages = 0;
  walk(ROOT, (file) => {
    if (!file.endsWith('.html')) return;
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    if (/(^|\/)(vendor|node_modules|e2e|test-results|playwright-report)\//.test(rel)) return;
    const html = readFileSync(file, 'utf8');
    const srcs = [...html.matchAll(/<script[^>]*\ssrc\s*=\s*["']([^"'#?]+)["']/gi)].map((m) => m[1]).filter((u) => !/^(https?:)?\/\//.test(u));
    const needs = srcs.some((u) => !u.endsWith('bls-dialog.js') && usesDialog(join(dirname(file), u)));
    if (!needs) return;
    pages++;
    if (!srcs.some((u) => u.endsWith('js/shared/bls-dialog.js'))) fail(`${rel}: memuat skrip pemakai BLSDialog tetapi tidak memuat js/shared/bls-dialog.js.`);
  });
  log(`  ${scanned} file .js dipindai; ${pages} halaman pemakai BLSDialog diperiksa.`);
}

// ---------- Ringkasan ----------
log('');
if (errorCount > 0) {
  console.log(`❌ Lint gagal: ${errorCount} error ditemukan.`);
  process.exit(1);
} else {
  console.log('✅ Lint lulus: semua file .js/.mjs valid, semua .json valid, tidak ada link lokal yang patah.');
}
