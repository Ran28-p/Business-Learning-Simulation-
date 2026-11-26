#!/usr/bin/env node
// Guard kurikulum VBA Interaktif: kualitas tiap pelajaran + ratchet (id pelajaran tidak boleh hilang/berubah; jumlah tidak boleh turun).
//   node scripts/check-vba-lessons.mjs            → periksa
//   node scripts/check-vba-lessons.mjs --update   → kunci baseline baru (setelah menambah pelajaran)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLessons } from '../apps/excel/tests/lib/vba-lesson-checks.mjs';

const BASE = join(dirname(fileURLToPath(import.meta.url)), 'vba-lessons-baseline.json');
const { problems, count, ids } = await checkLessons();
const errors = problems.slice();

if (process.argv.includes('--update')) {
  if (errors.length) { console.log(errors.map((e) => `✗ ${e}`).join('\n')); console.log('\nBaseline tidak diperbarui: perbaiki masalah di atas dulu.'); process.exit(1); }
  writeFileSync(BASE, `${JSON.stringify({ count, ids }, null, 2)}\n`);
  console.log(`Baseline diperbarui: ${count} pelajaran.`); process.exit(0);
}
if (existsSync(BASE)) {
  const base = JSON.parse(readFileSync(BASE, 'utf8'));
  const missing = base.ids.filter((id) => !ids.includes(id));
  if (missing.length) errors.push(`id pelajaran hilang/berubah (id harus permanen karena dipakai progres pelajar): ${missing.join(', ')}`);
  if (count < base.count) errors.push(`jumlah pelajaran turun: ${count} < baseline ${base.count}`);
  if (count > base.count) console.log(`ℹ️  ${count - base.count} pelajaran baru belum dikunci di baseline (jalankan: node scripts/check-vba-lessons.mjs --update).`);
}
// integritas vendor CodeMirror: hash berkas harus sama dengan yang tercatat di README vendor
{
  const dir = join(dirname(BASE), '..', 'apps', 'excel', 'interactive', 'vendor', 'codemirror');
  const readme = readFileSync(join(dir, 'README.md'), 'utf8'); const m = /sha256:\s*([0-9a-f]{64})/.exec(readme);
  const actual = createHash('sha256').update(readFileSync(join(dir, 'cm6-vba.min.js'))).digest('hex');
  if (!m) errors.push('vendor CodeMirror: README.md tidak memuat baris "sha256: <hash>"');
  else if (m[1] !== actual) errors.push(`vendor CodeMirror: hash cm6-vba.min.js (${actual.slice(0, 12)}…) tidak sama dengan README (${m[1].slice(0, 12)}…). Perbarui README bila perubahan disengaja.`);
}
if (errors.length) { console.log(errors.map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
console.log(`✅ Kurikulum VBA: ${count} pelajaran lulus pemeriksaan kualitas.`);
