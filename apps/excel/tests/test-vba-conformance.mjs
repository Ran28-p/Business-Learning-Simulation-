// Membandingkan simulator VBA dengan hasil Excel asli (golden/vba-golden.txt).
//  - Tanpa berkas golden: pemeriksaan swadaya saja (semua kasus bisa dijalankan tanpa crash) + daftar kasus "unverified".
//  - Dengan golden: setiap kasus harus sama persis; selisih dilaporkan dan menggagalkan tes.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../interactive/js/vba-sheet.js';
import '../interactive/js/vba-interpreter.js';
import { CASES } from './vba-conformance-cases.mjs';
import { functionsSource } from './generate-vba-conformance-bas.mjs';

const { VBASheet: S, VBAEngine: E } = globalThis;
const here = dirname(fileURLToPath(import.meta.url));

function simulate() {
  const wb = S.Workbook.fromSpec({ sheets: { Data: [['x']] } });
  const prog = E.parse(functionsSource());
  const out = new Map();
  for (const c of CASES) {
    const r = E.run(prog, wb, `K_${c.id}`, [], {});
    if (r.error) out.set(c.id, `ERR-ENGINE ${r.error.title}: ${r.error.message}`);
    else {
      const v = r.returned;
      out.set(c.id, v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'True' : 'False') : typeof v === 'number' ? S.numStr(v) : v instanceof E.VBDate ? S.formatDate(v.serial, 'dd/mm/yyyy') : String(v));
    }
  }
  return out;
}

const sim = simulate();
let bad = 0;
for (const c of CASES) if (String(sim.get(c.id)).startsWith('ERR-ENGINE')) { bad++; console.log(`FAIL (mesin gagal menjalankan ${c.id}: ${c.expr}) -> ${sim.get(c.id)}`); }

const goldenPath = join(here, 'golden', 'vba-golden.txt');
if (!existsSync(goldenPath)) {
  const un = CASES.filter((c) => c.unverified);
  console.log(`SKIP konformansi Excel: golden/vba-golden.txt belum ada (butuh Excel asli, lihat tests/golden/README.md).`);
  console.log(`  ${CASES.length} kasus dijalankan di simulator tanpa crash; ${un.length} di antaranya ditandai unverified:`);
  console.log(`  ${un.map((c) => c.id).join(', ')}`);
  console.log(`\nVBA conformance: ${bad ? 'gagal' : 'swadaya lulus'} (golden belum tersedia)`);
  process.exit(bad ? 1 : 0);
}

const golden = new Map(readFileSync(goldenPath, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { const i = l.indexOf('\t'); return [l.slice(0, i), l.slice(i + 1)]; }));
const norm = (v) => String(v).replace(/^ERR (\d+)$/, 'ERR $1');
const toErr = (v) => { const m = /^ERR-ENGINE .*$/.exec(v); return m ? v : v; };
let diff = 0;
for (const c of CASES) {
  if (!golden.has(c.id)) { console.log(`FAIL ${c.id}: tidak ada di golden`); diff++; continue; }
  // galat: golden menulis "ERR <nomor>"; simulator menulis "ERR <nomor>" juga lewat penangan Galat yang sama
  const a = norm(toErr(sim.get(c.id))); const b = norm(golden.get(c.id));
  if (a !== b) { diff++; console.log(`BEDA ${c.id}${c.unverified ? ' [unverified]' : ''}: ${c.expr}\n   Excel : ${JSON.stringify(b)}\n   Simulator: ${JSON.stringify(a)}`); }
}
console.log(`\nVBA conformance: ${CASES.length - diff} cocok, ${diff} beda dari Excel asli`);
process.exit(diff || bad ? 1 : 0);
