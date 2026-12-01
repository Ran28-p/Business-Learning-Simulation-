#!/usr/bin/env node
// Jalankan semua pemeriksaan yang tidak butuh peramban, urut dari yang tercepat, lalu ringkas.
//   node scripts/check-all.mjs           → semua guard + tes Node (jsdom dipasang otomatis bila belum ada)
//   node scripts/check-all.mjs --guards  → hanya guard statis (cepat, tanpa npm)
// Setara dengan job "lint" dan "test-portal" di .github/workflows/ci-deploy.yml. Playwright (e2e) tetap terpisah:
//   cd e2e && npm install && npx playwright install chromium && npm test
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOLO_GUARDS = process.argv.includes('--guards');

const GUARDS = [
  'scripts/ci-lint.mjs', 'scripts/check-colors.mjs', 'scripts/check-motion.mjs', 'scripts/check-sw.mjs', 'scripts/check-scripts.mjs',
  'scripts/check-csp.mjs', 'scripts/check-privacy.mjs', 'scripts/check-firebase-rules.mjs', 'scripts/check-staleness.mjs', 'scripts/check-knowledge.mjs',
  'scripts/check-vba-lessons.mjs',
];
const TESTS_TANPA_DEP = [
  'tests/test-regulasi.mjs', 'tests/test-discovery.mjs', 'tests/test-rencana-ai.mjs', 'tests/test-csp-privacy-guards.mjs', 'tests/test-knowledge-schema.mjs', 'tests/test-modul-pajak.mjs', 'tests/test-tax-career-pembahasan.mjs',
  'tests/test-form-pembahasan.mjs', 'tests/test-pembahasan-angka.mjs', 'tests/test-portal-progress.mjs', 'tests/test-livequiz.mjs',
  'tests/test-gamehub-audio.mjs', 'tests/test-cloudsync.mjs', 'tests/test-cloudsync-queue.mjs', 'tests/test-analytics.mjs', 'tests/test-portal-privacy.mjs', 'tests/test-payroll-ter.mjs',
  'apps/excel/tests/test-vba-engine.mjs', 'apps/excel/tests/test-vba-course.mjs', 'apps/excel/tests/test-vba-modules.mjs', 'apps/excel/tests/test-vba-conformance.mjs',
];
const TESTS_JSDOM = [
  'tests/test-livequiz-ui.mjs', 'tests/test-a11y-forms.mjs', 'tests/test-bls-dialog.mjs', 'tests/test-portal-structure.mjs',
  'tests/test-ui-helpers.mjs', 'tests/test-pengajar-ui.mjs', 'tests/test-portal-startguide.mjs',
];

const hasil = [];
function jalan(berkas) {
  if (!existsSync(join(ROOT, berkas))) { hasil.push([berkas, 'LEWAT', 'berkas tidak ada']); return; }
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [join(ROOT, berkas)], { cwd: ROOT, encoding: 'utf8' });
  const ok = r.status === 0;
  hasil.push([berkas, ok ? 'LULUS' : 'GAGAL', ((Date.now() - t0) / 1000).toFixed(1) + ' dtk']);
  if (!ok) console.log(`\n── ${berkas} ──\n${(r.stdout || '').split('\n').slice(-25).join('\n')}${r.stderr ? '\n' + r.stderr.split('\n').slice(-10).join('\n') : ''}`);
}

GUARDS.forEach(jalan);
if (!SOLO_GUARDS) {
  TESTS_TANPA_DEP.forEach(jalan);
  if (!existsSync(join(ROOT, 'node_modules/jsdom'))) {
    console.log('Memasang jsdom (--no-save)…');
    const r = spawnSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', 'jsdom'], { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0) hasil.push(['npm install jsdom', 'GAGAL', 'tes jsdom dilewati']);
  }
  if (existsSync(join(ROOT, 'node_modules/jsdom'))) TESTS_JSDOM.forEach(jalan);
}

const lebar = Math.max(...hasil.map((h) => h[0].length));
console.log('\nRingkasan');
for (const [n, s, d] of hasil) console.log(`  ${s === 'LULUS' ? '✓' : s === 'LEWAT' ? '–' : '✗'} ${n.padEnd(lebar)}  ${s.padEnd(5)} ${d}`);
const gagal = hasil.filter((h) => h[1] === 'GAGAL').length;
console.log(`\n${gagal ? '❌ ' + gagal + ' gagal' : '✅ semua lulus'} (${hasil.length} pemeriksaan). Belum termasuk Playwright, Lighthouse, dan uji manual — lihat docs/CI-DAN-KUALITAS.md.`);
process.exit(gagal ? 1 : 0);
