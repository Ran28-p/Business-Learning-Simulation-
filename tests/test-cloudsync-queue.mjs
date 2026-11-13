// Uji antrean syncNow() di js/shared/cloud-sync.js: TIDAK boleh ada dua sinkron berjalan bersamaan,
// dan banyak permintaan saat sinkron berjalan digabung menjadi tepat satu putaran lanjutan.
// Fungsi diambil langsung dari sumber (bukan salinan) lalu dijalankan dengan doSync() tiruan.
//
// Jalankan: node tests/test-cloudsync-queue.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(ROOT, 'js/shared/cloud-sync.js'), 'utf8');
const m = src.match(/function syncNow\(reason\) \{[\s\S]*?\n  \}\n/);
if (!m) { console.log('FATAL: syncNow() tidak ditemukan di cloud-sync.js'); process.exit(1); }

let pass = 0, fail = 0;
const check = (label, actual, expected) => {
  if (JSON.stringify(actual) === JSON.stringify(expected)) pass++;
  else { fail++; console.log(`FAIL: ${label}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`); }
};
const tick = () => new Promise((r) => setTimeout(r, 0));

function harness(doSyncImpl) {
  const stats = { started: [], active: 0, maxActive: 0 };
  const factory = new Function('doSync', `var running = null, again = null, deletingAccount = false; ${m[0]}; return syncNow;`);
  const doSync = (reason) => {
    stats.started.push(reason); stats.active++; stats.maxActive = Math.max(stats.maxActive, stats.active);
    return doSyncImpl(reason).finally(() => { stats.active--; });
  };
  return { syncNow: factory(doSync), stats };
}

// 1) Skenario audit: panggilan 1 berjalan, 2 dan 3 datang saat berjalan — tak boleh ada yang paralel.
{
  const { syncNow, stats } = harness(() => tick().then(tick).then(() => ({ ok: true })));
  const p1 = syncNow('load');
  await tick();
  const p2 = syncNow('hide');
  const p3 = syncNow('pagehide');
  await Promise.all([p1, p2, p3]);
  await tick(); await tick(); await tick();
  check('tidak pernah ada 2 sinkron bersamaan', stats.maxActive, 1);
  check('permintaan saat berjalan digabung: total 2 putaran (awal + 1 lanjutan)', stats.started.length, 2);
  check('putaran lanjutan memakai alasan terakhir', stats.started[1], 'pagehide');
}

// 2) Panggilan tunggal: satu putaran, hasil dikembalikan.
{
  const { syncNow, stats } = harness(() => Promise.resolve({ ok: 'x' }));
  const r = await syncNow('load');
  check('panggilan tunggal = satu putaran', stats.started.length, 1);
  check('hasil dikembalikan', r, { ok: 'x' });
}

// 3) Setelah selesai, panggilan baru boleh mulai lagi (running dibersihkan).
{
  const { syncNow, stats } = harness(() => Promise.resolve(1));
  await syncNow('a'); await tick();
  await syncNow('b');
  check('sinkron berikutnya setelah selesai tetap jalan', stats.started, ['a', 'b']);
}

// 4) Gagal: error diteruskan, lanjutan tetap jalan, state bersih.
{
  let n = 0;
  const { syncNow, stats } = harness(() => (++n === 1 ? tick().then(() => { throw new Error('boom'); }) : Promise.resolve('ok')));
  const p1 = syncNow('a');
  const settled = p1.then(() => null, (e) => e.message); // pasang handler SEGERA: promise ditolak saat timer berikutnya
  await tick();
  syncNow('b');
  const err = await settled;
  await tick(); await tick();
  check('error sinkron pertama diteruskan', err, 'boom');
  check('lanjutan tetap berjalan setelah gagal', stats.started, ['a', 'b']);
  check('tidak paralel saat gagal', stats.maxActive, 1);
  await syncNow('c');
  check('bisa mulai lagi setelah gagal', stats.started.length, 3);
}

// 5) Skenario persis laporan audit: panggilan ke-3 datang SETELAH sinkron pertama selesai tetapi
//    sinkron antrean masih berjalan — kode lama memulai sinkron paralel di sini.
{
  const { syncNow, stats } = harness(() => tick().then(tick));
  const p1 = syncNow('a');
  syncNow('b');                    // masuk antrean
  await p1;                        // sinkron pertama selesai; yang antrean sedang jalan
  syncNow('c');                    // datang saat antrean berjalan
  for (let i = 0; i < 8; i++) await tick();
  check('panggilan ke-3 tidak memulai sinkron paralel', stats.maxActive, 1);
}

console.log(`\n${fail ? '❌' : '✅'} cloudsync-queue: ${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
