// Tes jsdom: panduan "Baru mulai?" di portal (Tahap 6) tampil hanya bila belum ada modul yang dimulai.
// Butuh: npm i --no-save jsdom     Jalankan: node tests/test-portal-startguide.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const check = (c, l) => { if (c) passed++; else { failed++; console.log('  ✗ GAGAL: ' + l); } };
const src = (rel) => readFileSync(join(ROOT, rel), 'utf8');

function boot(storage, { brokenStorage = false } = {}) {
  const dom = new JSDOM(src('index.html'), { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://127.0.0.1/index.html' });
  const w = dom.window;
  if (brokenStorage) Object.defineProperty(w, 'localStorage', { get() { throw new Error('SecurityError'); }, configurable: true });
  else for (const [k, v] of Object.entries(storage || {})) w.localStorage.setItem(k, v);
  w.eval(src('js/shared/progress-aggregator.js'));
  w.eval(src('js/portal-progress.js'));
  return w;
}
const guide = (w) => w.document.getElementById('startGuide');

// 1. baru: tidak ada progres → tampil, 4 tautan
{
  const w = boot({});
  check(!guide(w).hidden, 'tanpa progres: panduan tampil');
  const links = [...guide(w).querySelectorAll('a.start-guide__item')].map((a) => a.getAttribute('href'));
  check(links.length === 4 && links.every((h) => /^\.\/apps\/[a-z-]+\/index\.html$/.test(h)), 'panduan: 4 tautan modul lokal');
  check(w.document.getElementById('progressSub').textContent.startsWith('Belum ada progres'), 'teks progres tetap "Belum ada progres"');
}

// 2. sudah belajar: satu modul dimulai → panduan tersembunyi
{
  const w = boot({ 'efpg:progress': JSON.stringify({ soalDikerjakan: 3, jawabanBenar: 2, jawabanSalah: 1, xp: 20, levelAktif: 1, badges: [], rumusDipelajari: {}, riwayat: [] }) });
  check(guide(w).hidden, 'setelah ada progres: panduan tersembunyi');
  check(!/Belum ada progres/.test(w.document.getElementById('progressSub').textContent), 'teks progres berubah menjadi ringkasan');
}

// 3. data progres rusak (bukan JSON) dianggap belum mulai → panduan tampil, tidak error
{
  const w = boot({ 'efpg:progress': '{rusak', sqlpq_progress_v1: '[[[' });
  check(!guide(w).hidden, 'data rusak: dianggap belum mulai, panduan tampil');
}

// 4. penyimpanan peramban diblokir → panduan tampil (pengguna tak punya progres yang bisa dipakai)
{
  const w = boot({}, { brokenStorage: true });
  check(!guide(w).hidden, 'penyimpanan diblokir: panduan tampil');
  check(/Penyimpanan browser tidak tersedia/.test(w.document.getElementById('progressSub').textContent), 'penyimpanan diblokir: pesan jelas');
}

console.log(`\ntest-portal-startguide: ${passed} lolos, ${failed} gagal`);
process.exit(failed ? 1 : 0);
