// Test fungsi pemeliharaan materi (Fase 5): ekstraksi rujukan, validasi daftar, umur.
//   node tests/test-regulasi.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extractRefs, normalize, validateRegistry, buildIndex, ageMonths, ymToMonths, siklusBulan, jenisRegulasi, tautanSumber, buatLaporanMarkdown, judulIssueBulanan } from '../scripts/lib/regulasi.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };
const NOW = new Date(Date.UTC(2026, 9, 15)); // Okt 2026
const NOW_DAFTAR = new Date(Date.UTC(2026, 10, 15)); // Nov 2026 — tanggal terbaru yang dipakai entri daftar nyata (PMK 131/2024 dicek 2026-11); naikkan bila ada entri yang lebih baru

// ekstraksi
const refs = extractRefs('Sesuai PMK 131/2024, PMK-02/PMK.03/2010, PP 20/2026, UU 7/2021, SE-02/PJ/2024 dan PSAK 201 (dahulu PSAK 1).');
for (const r of ['PMK 131/2024', 'PMK 02/PMK.03/2010', 'PP 20/2026', 'UU 7/2021', 'SE-02/PJ/2024', 'PSAK 201', 'PSAK 1']) t(refs.includes(r), 'ekstraksi ' + r);
t(extractRefs('tidak ada rujukan di sini 12/2024 saja').length === 0, 'angka biasa bukan rujukan');
t(extractRefs('SE-22/PJ.24/1990 dan SE-02/PJ/2024').join() === 'SE-22/PJ.24/1990,SE-02/PJ/2024', 'SE bernomor PJ.24 (format lama) dan format baru sama-sama dikenali');
t(normalize('PMK-02/PMK.03/2010') === 'PMK 02/PMK.03/2010', 'normalisasi PMK-');
t(extractRefs('PMK 18/PMK.03/2021').includes('PMK 18/PMK.03/2021') && !extractRefs('PMK 18/PMK.03/2021').includes('PMK 18/PMK'), 'pola PMK panjang tidak terpotong');

// umur
t(ymToMonths('2026-10') - ymToMonths('2026-04') === 6, 'selisih bulan');
t(ageMonths('2026-04', NOW) === 6 && ageMonths('2026-10', NOW) === 0 && ageMonths('bad', NOW) === null, 'ageMonths');

// validasi daftar
const base = () => [{ id: 'PP 1/2020', judul: 'Judul peraturan contoh', status: 'berlaku', verifikasi: 'sumber-sekunder', topik: ['SPT'], terakhirDicek: '2026-09' }];
t(validateRegistry(base(), NOW).errors.length === 0, 'daftar valid lolos');
const mut = (f) => { const r = base(); f(r[0]); return validateRegistry(r, NOW).errors; };
t(mut((e) => { e.status = 'aneh'; }).length === 1, 'status tak dikenal ditolak');
t(mut((e) => { e.verifikasi = 'katanya'; }).length === 1, 'verifikasi tak dikenal ditolak');
t(mut((e) => { e.terakhirDicek = '2027-01'; }).some((m) => /masa depan/.test(m)), 'tanggal masa depan ditolak');
t(mut((e) => { e.terakhirDicek = '26-10'; }).length === 1, 'format tanggal salah ditolak');
t(mut((e) => { e.topik = []; }).length === 1, 'topik kosong ditolak');
t(mut((e) => { e.url = 'http://x.go.id'; }).length === 1, 'url non-https ditolak');
t(mut((e) => { e.status = 'historis'; e.digantiOleh = 'PP 9/9999'; }).some((m) => /tidak ada di daftar/.test(m)), 'digantiOleh harus ada di daftar');
t(validateRegistry([...base(), ...base()], NOW).errors.some((m) => /duplikat/.test(m)), 'id duplikat ditolak');
const idx = buildIndex([{ ...base()[0], alias: ['PP 1/20'] }]);
t(idx.has('PP 1/2020') && idx.has('PP 1/20'), 'indeks memuat alias');

// daftar nyata
const real = JSON.parse(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8')).regulasi;
const rv = validateRegistry(real, NOW_DAFTAR);
t(rv.errors.length === 0, 'daftar nyata valid: ' + rv.errors.slice(0, 2).join(' | '));
t(real.length >= 45, 'daftar nyata ≥ 45 entri');
for (const id of ['PP 20/2026', 'PMK 131/2024', 'PMK 111/2025', 'PMK 168/2023']) t(real.some((e) => e.id === id), 'terdaftar: ' + id);
t(real.filter((e) => e.status === 'historis').every((e) => e.digantiOleh), 'semua entri historis punya digantiOleh');

// skrip penuh
const run = (...a) => spawnSync('node', [join(ROOT, 'scripts/check-staleness.mjs'), ...a], { encoding: 'utf8' });
const r0 = run(); t(r0.status === 0, 'check-staleness lolos pada kondisi sekarang');
const r1 = run('--now', '2027-06', '--fail-on-stale'); t(r1.status === 1 && /terakhir dicek/.test(r1.stdout), 'kedaluwarsa terdeteksi (+8 bulan) dengan --fail-on-stale');
const r2 = run('--now', '2027-06'); t(r2.status === 0 && /terakhir dicek/.test(r2.stdout), 'tanpa --fail-on-stale hanya peringatan');
const r3 = run('--now', '2027-01', '--max-age-months', '24', '--fail-on-stale'); t(r3.status === 1 && /PMK 168\/2023.*siklus 1 bulan/.test(r3.stdout), '--max-age-months hanya untuk subbab materi; entri kritis (siklus 1 bulan) tetap kedaluwarsa pada Jan 2027');
const r4 = run('--now', '2026-11', '--fail-on-stale'); t(r4.status === 0, 'tidak ada yang kedaluwarsa pada Nov 2026');

// siklus per jenis
t(jenisRegulasi('UU 7/2021') === 'stabil' && jenisRegulasi('PSAK 201') === 'stabil' && jenisRegulasi('PMK 131/2024') === 'turunan' && jenisRegulasi('SE-02/PJ/2024') === 'turunan' && jenisRegulasi('PP 20/2026') === 'turunan', 'jenis regulasi: UU/PSAK stabil, PMK/PP/SE turunan');
t(siklusBulan({ id: 'UU 7/2021' }) === 12 && siklusBulan({ id: 'PMK 1/2026' }) === 3 && siklusBulan({ id: 'PMK 1/2026', siklusCekBulan: 1 }) === 1, 'siklusBulan: bawaan jenis, entri boleh menimpa');
const rs = (f) => { const r = base(); f(r[0]); return validateRegistry(r, NOW).errors; };
t(rs((e) => { e.siklusCekBulan = 0; }).length === 1 && rs((e) => { e.siklusCekBulan = 1.5; }).length === 1 && rs((e) => { e.siklusCekBulan = 25; }).length === 1 && rs((e) => { e.siklusCekBulan = 2; }).length === 0, 'siklusCekBulan harus bilangan bulat 1–24');
t(real.filter((e) => e.siklusCekBulan === 1).map((e) => e.id).sort().join() === ['PMK 1/2026', 'PMK 111/2025', 'PMK 131/2024', 'PMK 168/2023', 'PMK 81/2024', 'PP 20/2026', 'PP 58/2023'].sort().join(), 'entri kritis (angka dipakai mesin/soal) bersiklus 1 bulan');
const p242 = real.find((e) => e.id === 'PMK 242/PMK.03/2014'); t(p242 && p242.status === 'dicabut' && p242.digantiOleh === 'PMK 81/2024', 'PMK 242/2014 dicabut PMK 81/2024');
t(real.filter((e) => e.status === 'dicabut' || e.status === 'historis').every((e) => e.digantiOleh), 'semua entri dicabut/historis punya digantiOleh');

// laporan Issue (workflow materi-review)
const lnk = (id, extra) => tautanSumber({ id, ...(extra || {}) }).map((x) => x.url);
t(lnk('PMK 81/2024').includes('https://jdih.kemenkeu.go.id/dok/pmk-81-tahun-2024/evaluasi'), 'tautan JDIH untuk PMK n/tahun');
t(lnk('PMK 242/PMK.03/2014').includes('https://jdih.kemenkeu.go.id/dok/242-pmk-03-2014/evaluasi'), 'tautan JDIH untuk PMK n/PMK.03/tahun');
t(lnk('PMK 34/PMK.010/2017').includes('https://jdih.kemenkeu.go.id/dok/34-pmk-010-2017/evaluasi'), 'tautan JDIH untuk PMK.010');
t(lnk('PSAK 201').length === 0 && lnk('PSAK 201', { url: 'https://x.id/a' })[0] === 'https://x.id/a', 'PSAK tanpa tautan tebakan; url entri didahulukan');
t(lnk('PP 58/2023').includes('https://peraturan.bpk.go.id/'), 'PP/UU diarahkan ke database BPK');
const dueContoh = [{ e: { id: 'PMK 168/2023', judul: 'Pelaksanaan PP 58/2023', status: 'berlaku', verifikasi: 'sumber-sekunder', terakhirDicek: '2026-10', topik: ['SPT', 'Excel'], catatan: 'cek TER' }, umur: 2, siklus: 1 }];
const md = buatLaporanMarkdown(dueContoh, ['KNOWLEDGE_CONTENT_SPT: 2 subbab (a, b)'], NOW_DAFTAR);
t(/^# Tinjau materi — 1 regulasi jatuh tempo \(2026-11\)/.test(md) && md.includes('- [ ] **PMK 168/2023**') && md.includes('siklus 1 bulan') && md.includes('KNOWLEDGE_CONTENT_SPT') && md.includes('## Cara menutup') && md.includes('/evaluasi)'), 'laporan Markdown: judul, daftar centang, tautan, subbab, cara menutup');
t(!md.includes('ditutup otomatis saat') && md.includes('TIDAK ditutup otomatis'), 'laporan: Issue tidak ditutup otomatis');
t(judulIssueBulanan(new Date(Date.UTC(2026, 11, 2))) === 'Pembaruan Regulasi Pajak — 2026-12', 'judul Issue bulanan konsisten');
t(buatLaporanMarkdown([], [], NOW_DAFTAR).includes('Tidak ada regulasi jatuh tempo bulan ini'), 'laporan tetap dibuat saat tidak ada yang jatuh tempo');
const dir = mkdtempSync(join(tmpdir(), 'lap-')), f1 = join(dir, 'a.md'), f2 = join(dir, 'b.md');
const rm1 = run('--now', '2027-01', '--fail-on-stale', '--markdown', f1); t(rm1.status === 1 && existsSync(f1) && /PP 20\/2026/.test(readFileSync(f1, 'utf8')), '--markdown menulis berkas saat ada yang jatuh tempo');
const rm2 = run('--now', '2026-11', '--fail-on-stale', '--markdown', f2); t(rm2.status === 0 && existsSync(f2) && /Tidak ada regulasi jatuh tempo bulan ini/.test(readFileSync(f2, 'utf8')), '--markdown tetap menulis berkas saat tidak ada yang jatuh tempo (Issue bulanan selalu dibuat)');

// dipantau: entri sengaja tanpa rujukan tidak memicu peringatan; tipe harus boolean
const dp = base(); dp[0].dipantau = true;
t(validateRegistry(dp, NOW).errors.length === 0, 'dipantau: true valid');
const dpBad = base(); dpBad[0].dipantau = 'ya';
t(validateRegistry(dpBad, NOW).errors.some((m) => /dipantau harus true\/false/.test(m)), 'dipantau bukan boolean ditolak');
const stal = spawnSync(process.execPath, [join(ROOT, 'scripts/check-staleness.mjs')], { encoding: 'utf8' });
t(stal.status === 0 && !/tidak dirujuk materi mana pun/.test(stal.stdout) && /sengaja dipantau tanpa rujukan materi/.test(stal.stdout), 'check-staleness: entri dipantau dilaporkan sebagai info, bukan peringatan');

// paket tinjauan: tidak mengubah daftar, tidak mengklaim verifikasi, mencantumkan tautan sumber
const before = readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8');
const pack = spawnSync(process.execPath, [join(ROOT, 'scripts/regulasi-review-pack.mjs'), '--stdout'], { encoding: 'utf8' });
t(pack.status === 0 && /Dokumen ini bukan hasil verifikasi/.test(pack.stdout), 'paket tinjauan: pernyataan bukan hasil verifikasi');
t(/## Prioritas 1/.test(pack.stdout) && /- \[ \] \*\*PMK 168\/2023\*\*/.test(pack.stdout) && /https:\/\/jdih\.kemenkeu\.go\.id\/dok\/pmk-168-tahun-2023\/evaluasi/.test(pack.stdout), 'paket tinjauan: daftar centang + tautan JDIH');
t(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8') === before, 'paket tinjauan tidak mengubah regulasi-terpantau.json');
t(!/\*\*PMK 51\/2025\*\*[\s\S]*?## Dipantau/.test(pack.stdout.split('## Dipantau')[0]), 'paket tinjauan: entri dipantau hanya di bagian Dipantau');

// Fase 5: field opsional skema (berlaku, periode pajak, tinjauan, naskah+hash)
const f5 = (m) => { const r = base(); Object.assign(r[0], m); return validateRegistry(r, NOW).errors; };
const H = 'a'.repeat(64);
t(f5({ berlakuMulai: '2024-01-01', berlakuSampai: '2025-12-31', periodePajak: '2024-', statusTinjauan: 'selesai', berkas: 'docs/sumber/x.pdf', hashDokumen: H }).length === 0, 'field Fase 5 yang benar diterima');
t(f5({ periodePajak: '2022-2023' }).length === 0, 'periodePajak rentang diterima');
t(f5({ berlakuMulai: '2024-02-30' }).some((m) => /berlakuMulai/.test(m)), 'tanggal mustahil ditolak');
t(f5({ berlakuMulai: '2025-01-01', berlakuSampai: '2024-01-01' }).some((m) => /lebih awal/.test(m)), 'berlakuSampai < berlakuMulai ditolak');
t(f5({ periodePajak: '24-' }).some((m) => /periodePajak/.test(m)) && f5({ periodePajak: '2025-2024' }).some((m) => /sebelum mulai/.test(m)), 'periodePajak salah format/terbalik ditolak');
t(f5({ statusTinjauan: 'ok' }).some((m) => /statusTinjauan/.test(m)), 'statusTinjauan di luar daftar ditolak');
t(f5({ berkas: 'docs/sumber/x.pdf' }).some((m) => /berpasangan/.test(m)) && f5({ hashDokumen: H }).some((m) => /berpasangan/.test(m)), 'berkas dan hashDokumen harus berpasangan');
t(f5({ berkas: 'docs/sumber/x.pdf', hashDokumen: 'XYZ' }).some((m) => /sha256/.test(m)) && f5({ berkas: '../x.pdf', hashDokumen: H }).some((m) => /berkas harus/.test(m)) && f5({ berkas: 'docs/sumber/a/b.pdf', hashDokumen: H }).some((m) => /berkas harus/.test(m)), 'hash dan path berkas divalidasi (tanpa traversal)');
// naskah tertaut: setiap entri dengan berkas harus cocok sha256-nya (check-staleness juga memeriksa ini)
{
  const { createHash } = await import('node:crypto');
  const live = JSON.parse(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8')).regulasi.filter((e) => e.berkas);
  t(live.length >= 10 && live.every((e) => createHash('sha256').update(readFileSync(join(ROOT, e.berkas))).digest('hex') === e.hashDokumen), 'registry nyata: tiap berkas+hashDokumen cocok dengan isi berkas');
  const idxLive = buildIndex(JSON.parse(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8')).regulasi);
  t(idxLive.get('PMK 141/2015')?.id === 'PMK 141/PMK.03/2015' && idxLive.get('PMK 101/2016')?.id === 'PMK 101/PMK.010/2016', 'alias penulisan singkat PMK 141/2015 dan PMK 101/2016 terpetakan');
}

  // Traceability engine: rule set periode dan metadata dasar hukum
  {
    const engineSrc = readFileSync(join(ROOT, 'apps/spt/js/shared/tax-engine.js'), 'utf8');
    t(/const TAX_RULESETS =/.test(engineSrc) && /calculateTax: function/.test(engineSrc), 'engine memiliki rule set periode dan API calculateTax');
    t(/taxYear == null \? 2026/.test(engineSrc) && /Rule set untuk tahun pajak tersebut belum tersedia/.test(engineSrc), 'engine menolak konteks periode yang tidak didukung');
    t(/ruleSet: ruleSet\.id/.test(engineSrc) && /legalBasis: ruleSet\.legalBasis/.test(engineSrc), 'hasil engine membawa rule set dan dasar hukum');
    const swSrc = readFileSync(join(ROOT, 'apps/spt/sw.js'), 'utf8');
    t(/sim-spt-shell-v39-period-rules/.test(swSrc), 'Service Worker SPT memakai cache baru untuk engine berbasis periode');
  }

console.log(`\ntest-regulasi: ${ok} lolos, ${bad} gagal`);
process.exit(bad ? 1 : 0);
