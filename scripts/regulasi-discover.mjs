#!/usr/bin/env node
// Pemeriksaan sumber regulasi (Fase 3). Tanpa dependency, tanpa biaya, satu permintaan per alamat publik.
//   node scripts/regulasi-discover.mjs [--markdown berkas] [--json berkas] [--simpan]
//   Opsi uji: --offline (semua permintaan gagal, tanpa jaringan)  --state <berkas> (pakai berkas kandidat lain)
//   node scripts/regulasi-discover.mjs --pdf docs/sumber/berkas.pdf [--id "PMK 77/2026"]   (fallback manual, mencatat sha256 berkas)
// Kegagalan sumber DILAPORKAN, bukan membuat skrip gagal. Tidak mengubah regulasi-terpantau.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildIndex } from './lib/regulasi.mjs';
import { ADAPTERS, kumpulkan, klasifikasi, buatLaporanSumber } from './lib/discovery/index.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const KANDIDAT = opt('--state') || join(ROOT, 'scripts/regulasi-kandidat.json');
const muat = () => (existsSync(KANDIDAT) ? JSON.parse(readFileSync(KANDIDAT, 'utf8')) : { versi: 1, kandidat: [] });
const simpan = (s) => writeFileSync(KANDIDAT, JSON.stringify(s, null, 2) + '\n');
const hariIni = () => new Date().toISOString().slice(0, 10);

if (opt('--pdf')) {
  const berkas = opt('--pdf');
  if (!existsSync(berkas)) { console.error(`Berkas tidak ada: ${berkas}`); process.exit(2); }
  const sha = createHash('sha256').update(readFileSync(berkas)).digest('hex');
  const st = muat();
  const dup = st.kandidat.find((k) => k.sha256 === sha);
  if (dup) { console.log(`Duplikat: berkas ini sudah tercatat sebagai ${dup.identitas || dup.key}.`); process.exit(0); }
  const identitas = opt('--id') || null;
  st.kandidat.push({ key: identitas ? `id:${identitas}` : `pdf:${sha.slice(0, 16)}`, identitas, judul: basename(berkas), sumber: 'unggah-manual', sha256: sha, pertamaDilihat: hariIni(), terakhirDilihat: hariIni(), status: 'baru' });
  simpan(st); console.log(`Tercatat di regulasi-kandidat.json (sha256 ${sha.slice(0, 16)}…). Tinjau lalu daftarkan di regulasi-terpantau.json bila relevan.`);
  process.exit(0);
}

const reg = JSON.parse(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8')).regulasi;
const st = muat();
const hasil = await kumpulkan(ADAPTERS, argv.includes('--offline') ? { fetchFn: async () => { throw new Error('offline (uji)'); } } : {});
const dokumen = klasifikasi(hasil.sumber, buildIndex(reg), st.kandidat.filter((k) => k.status === 'ditinjau' || k.status === 'ditolak'));
const md = buatLaporanSumber(hasil, dokumen);

for (const s of hasil.sumber) console.log(`${s.status === 'gagal' ? '::warning::' : ''}${s.nama}: ${s.status} (${s.items.length} dokumen)${s.catatan ? ' — ' + s.catatan : ''}`);
console.log(`${dokumen.filter((d) => d.status === 'kandidat').length} kandidat baru dari ${dokumen.length} dokumen.`);
if (opt('--markdown')) writeFileSync(opt('--markdown'), md);
if (opt('--json')) writeFileSync(opt('--json'), JSON.stringify({ ...hasil, dokumen }, null, 2));
if (argv.includes('--simpan')) {
  for (const d of dokumen.filter((x) => x.status === 'kandidat')) {
    const ada = st.kandidat.find((k) => k.key === d.key);
    if (ada) ada.terakhirDilihat = hariIni();
    else st.kandidat.push({ key: d.key, identitas: d.identitas, judul: d.judul, url: d.url, sumber: d.sumber, hash: d.hash, pertamaDilihat: hariIni(), terakhirDilihat: hariIni(), status: 'baru' });
  }
  simpan(st); console.log('regulasi-kandidat.json diperbarui.');
}
