// Test Paket Rencana Kerja AI (Fase 4). Tanpa jaringan.   node tests/test-rencana-ai.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { buatRencanaAI, kategoriBerkas } from '../scripts/lib/rencana-ai.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };
const NOW = new Date(Date.UTC(2026, 11, 2));
const regAwal = readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8');

const r = buatRencanaAI({ root: ROOT, now: NOW });
for (const h of ['## A. PROJECT CONTEXT', '## B. REGULATION INVENTORY', '## C. RESEARCH TASK', '## D. IMPACT ANALYSIS', '## E. EXECUTION PLAN', '## F. COMPLETION REPORT']) t(r.penuh.includes(h), `bagian ${h}`);
t(r.penuh.includes('regulasi/2026-12') && /bukan langsung di `main`/.test(r.penuh), 'aturan: branch khusus, tidak langsung ke main');
t(/Jangan menghapus regulasi historis/.test(r.penuh) && /Jangan mengabaikan tes yang gagal/.test(r.penuh) && /Jangan mengarang hasil penelitian/.test(r.penuh), 'aturan AI: historis, tes, tidak mengarang');
t(/\[DATA REPO\]/.test(r.penuh) && /\[KANDIDAT/.test(r.penuh) && /\[BELUM TERVERIFIKASI\]/.test(r.penuh), 'label data aktual / kandidat / belum terverifikasi dibedakan');
const jumlahReg = JSON.parse(regAwal).regulasi.length;
t(r.penuh.includes(`${jumlahReg} entri`) && (r.penuh.match(/^\| (UU|PP|PMK|SE|PSAK)/gm) || []).length >= jumlahReg - 5, 'inventaris memuat seluruh regulasi registry');
t(/Hasil pemeriksaan sumber tidak disertakan/.test(r.penuh), 'tanpa discovery: dinyatakan tidak disertakan (tidak mengarang)');
t(r.penuh.includes('sim-spt-shell-'), 'nama cache Service Worker dibaca dari sw.js aktual');
t(/`node tests\/test-regulasi\.mjs`/.test(r.penuh) && !/test-tidak-ada/.test(r.penuh), 'perintah uji berasal dari berkas yang ada');
t(r.ringkas.length <= 12000 && /artifact `rencana-kerja-ai`/.test(r.ringkas), 'ringkasan Issue dibatasi dan menunjuk artifact');
t(r.fokus.length > 0 && r.fokus.length <= 25, 'daftar kerja terisi dan dibatasi');

// kandidat dari discovery mempengaruhi prioritas dan dibedakan
const disc = { sumber: [{ nama: 'JDIH Kemenkeu', status: 'ok' }, { nama: 'BPK', status: 'gagal', catatan: 'timeout' }],
  dokumen: [{ status: 'kandidat', identitas: 'PMK 77/2026', judul: 'Perubahan atas Peraturan Menteri Keuangan Nomor 131 Tahun 2024 tentang Pajak', sumber: 'jdih-kemenkeu', url: 'https://jdih.kemenkeu.go.id/dok/pmk-77-tahun-2026', dugaan: [{ ref: 'PMK 131/2024', aksi: 'ubah', terdaftar: 'PMK 131/2024' }] }] };
const r2 = buatRencanaAI({ root: ROOT, now: NOW, discovery: disc });
t(r2.fokus[0] === 'PMK 131/2024', 'regulasi yang diduga diubah kandidat berada di urutan teratas');
t(/PMK 77\/2026/.test(r2.penuh) && /dugaan dari judul/.test(r2.penuh) && /BPK\*\*: gagal — timeout/.test(r2.penuh), 'kandidat dan kegagalan sumber dilaporkan jujur');
t(r2.kandidat === 1, 'jumlah kandidat');

// kategori berkas
t(kategoriBerkas('apps/spt/data/knowledge-spt.js') === 'Materi' && kategoriBerkas('apps/spt/js/shared/tax-engine.js') === 'Rumus' && kategoriBerkas('apps/spt/tests/test-tax-engine.mjs') === 'Test' && kategoriBerkas('apps/excel/data/payroll-ter.js') === 'Modul lain' && kategoriBerkas('apps/spt/modul_pajak/questions.json') === 'Soal & pembahasan', 'kategori berkas');

// CLI: tulis ke path absolut, tidak mengubah registry
const dir = mkdtempSync(join(tmpdir(), 'rk-')), out = join(dir, 'p.md'), rg = join(dir, 'r.md'), dj = join(dir, 'd.json');
writeFileSync(dj, JSON.stringify(disc));
const c = spawnSync('node', [join(ROOT, 'scripts/regulasi-review-pack.mjs'), '--rencana-ai', '--discovery', dj, '--out', out, '--ringkas', rg], { encoding: 'utf8' });
t(c.status === 0 && existsSync(out) && existsSync(rg) && /## F\. COMPLETION REPORT/.test(readFileSync(out, 'utf8')), 'CLI --rencana-ai menulis paket dan ringkasan (path absolut)');
t(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8') === regAwal, 'tidak mengubah registry');

console.log(`\ntest-rencana-ai: ${ok} lolos, ${bad} gagal`);
process.exit(bad ? 1 : 0);
