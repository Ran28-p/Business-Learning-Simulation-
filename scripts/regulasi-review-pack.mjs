#!/usr/bin/env node
// Paket tinjauan regulasi untuk ahli pajak/akuntansi (Tahap 5). Tanpa dependency.
//
//   node scripts/regulasi-review-pack.mjs                 → tulis docs/TINJAUAN-REGULASI.md
//   node scripts/regulasi-review-pack.mjs --out berkas.md → tulis ke berkas lain
//   node scripts/regulasi-review-pack.mjs --stdout        → cetak ke layar
//   node scripts/regulasi-review-pack.mjs --rencana-ai [--discovery d.json] [--out berkas.md] [--ringkas berkas.md] [--stdout]
//        → Paket Rencana Kerja AI (bagian A–F, scripts/lib/rencana-ai.mjs); bawaan docs/RENCANA-KERJA-AI.md (diabaikan git)
//
// Skrip ini TIDAK memverifikasi apa pun dan TIDAK mengubah `scripts/regulasi-terpantau.json`.
// Ia hanya menyusun daftar kerja berurutan prioritas dari data yang sudah ada: regulasi mana yang paling banyak
// dipakai materi, seberapa lemah verifikasinya, dan tautan sumber resmi untuk dibuka ahli. Status "teks-resmi"
// hanya boleh diisi manusia setelah membaca naskah aslinya.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buatRencanaAI } from './lib/rencana-ai.mjs';
import { buildIndex, extractRefs, normalize, ageMonths, siklusBulan, tautanSumber, SUMBER_RUJUKAN } from './lib/regulasi.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const NOW = new Date();

if (argv.includes('--rencana-ai')) {
  const dFile = opt('--discovery');
  const discovery = dFile ? JSON.parse(readFileSync(dFile, 'utf8')) : null;
  const r = buatRencanaAI({ root: ROOT, now: NOW, discovery });
  if (opt('--ringkas')) writeFileSync(opt('--ringkas'), r.ringkas, 'utf8');
  if (argv.includes('--stdout')) process.stdout.write(r.penuh);
  else {
    const dest = resolve(ROOT, opt('--out', 'docs/RENCANA-KERJA-AI.md'));
    writeFileSync(dest, r.penuh, 'utf8');
    console.log(`rencana-kerja-ai: ${r.fokus.length} regulasi di daftar kerja, ${r.kandidat} kandidat, ${r.jatuhTempo} jatuh tempo → ${dest.replace(ROOT + '/', '')}`);
  }
  process.exit(0);
}

const reg = JSON.parse(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8')).regulasi;
const idx = buildIndex(reg);

// ── siapa memakai siapa
const used = new Map(); // id -> Set(nama berkas)
for (const f of SUMBER_RUJUKAN) {
  for (const r of extractRefs(readFileSync(join(ROOT, f), 'utf8'))) {
    const e = idx.get(normalize(r)); if (!e) continue;
    if (!used.has(e.id)) used.set(e.id, new Set());
    used.get(e.id).add(f.split('/').pop());
  }
}

// ── skor prioritas: makin lemah verifikasinya dan makin banyak dipakai, makin atas
const BOBOT_VERIF = { 'pengetahuan-umum': 3, 'sumber-sekunder': 2, 'teks-resmi': 0 };
function skor(e) {
  const berkas = used.has(e.id) ? used.get(e.id).size : 0;
  return BOBOT_VERIF[e.verifikasi] * 10 + berkas * 3 + e.topik.length * 2 + (e.siklusCekBulan ? 15 : 0);
}
const aktif = reg.filter((e) => e.status !== 'historis' && e.status !== 'dicabut');
const perlu = aktif.filter((e) => e.verifikasi !== 'teks-resmi' && used.has(e.id)).sort((a, b) => skor(b) - skor(a) || a.id.localeCompare(b.id));
const dipantau = aktif.filter((e) => e.dipantau && !used.has(e.id));
const sudah = aktif.filter((e) => e.verifikasi === 'teks-resmi');

const potong = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const tautan = (e) => tautanSumber(e).map((x) => `[${x.label}](${x.url})`).join(' · ') || '_cari manual di jdih.kemenkeu.go.id / peraturan.bpk.go.id_';

function butir(e, tingkat) {
  const L = [];
  const dipakai = used.has(e.id) ? [...used.get(e.id)].sort() : [];
  const umur = ageMonths(e.terakhirDicek, NOW);
  L.push(`- [ ] **${e.id}** — ${e.judul}`);
  L.push(`  - status: ${e.status} · verifikasi: **${e.verifikasi}** · terakhir dicek ${e.terakhirDicek}${umur !== null ? ` (${umur} bln lalu; siklus ${siklusBulan(e)} bln)` : ''} · modul: ${e.topik.join(', ')}`);
  if (dipakai.length) L.push(`  - dipakai di: ${dipakai.join(', ')}`);
  if (e.catatan) L.push(`  - catatan di daftar: ${potong(e.catatan, tingkat === 1 ? 420 : 260)}`);
  L.push(`  - sumber: ${tautan(e)}`);
  if (e.digantiOleh) L.push(`  - diganti oleh: ${e.digantiOleh}`);
  return L.join('\n');
}

const bagi = (arr, n) => [arr.slice(0, n), arr.slice(n)];
const [t1, t2] = bagi(perlu, 12);

const out = [];
out.push('# Paket tinjauan regulasi untuk ahli');
out.push('');
out.push(`_Dibuat otomatis oleh \`node scripts/regulasi-review-pack.mjs\` pada ${NOW.toISOString().slice(0, 10)}. Jangan disunting tangan; jalankan ulang skripnya._`);
out.push('');
out.push('> **Dokumen ini bukan hasil verifikasi dampak materi.** Ia hanya mengurutkan pekerjaan berdasarkan registry dan dependensi proyek. JDIH Kemenkeu, JDIHN, dan Database Peraturan BPK adalah sumber primer resmi pemerintah; hasil pembacaan otomatis dari portal tersebut tetap tidak mengubah registry, status hukum, atau materi. Status `teks-resmi` hanya boleh diisi setelah ahli membaca naskah asli dan mencatat dasar pemeriksaannya.');
out.push('');
out.push('## Ringkasan');
out.push('');
out.push('| Ukuran | Jumlah |');
out.push('|---|---:|');
out.push(`| Regulasi terdaftar | ${reg.length} |`);
out.push(`| Aktif (bukan historis/dicabut) | ${aktif.length} |`);
out.push(`| Sudah diverifikasi dari teks resmi | ${sudah.length} |`);
out.push(`| Dipakai materi dan **belum** teks resmi | ${perlu.length} |`);
out.push(`| — di antaranya hanya pengetahuan umum | ${perlu.filter((e) => e.verifikasi === 'pengetahuan-umum').length} |`);
out.push(`| Sengaja dipantau, belum dirujuk materi | ${dipantau.length} |`);
out.push('');
out.push('## Cara meninjau satu entri');
out.push('');
out.push('1. Buka tautan sumber. Baca **naskah aslinya**, bukan ringkasan media atau slide.');
out.push('2. Cocokkan setiap angka, tarif, ambang, pasal, dan tanggal berlaku yang dipakai materi dengan naskah. Berkas yang memakainya tertera di tiap butir.');
out.push('3. Cek halaman "evaluasi" JDIH: apakah sudah diubah atau dicabut sejak terakhir dicek?');
out.push('4. Bila cocok: di `scripts/regulasi-terpantau.json` ubah `verifikasi` menjadi `"teks-resmi"` dan `terakhirDicek` ke bulan ini (`YYYY-MM`). Simpan naskah di `docs/sumber/`.');
out.push('5. Bila tidak cocok: perbaiki materi/soal/pembahasan dahulu, jalankan tes angka (`node tests/test-pembahasan-angka.mjs`, `npm test --prefix apps/spt`), baru perbarui daftar.');
out.push('6. Jalankan `node scripts/check-staleness.mjs` dan `node tests/test-regulasi.mjs` sebelum commit.');
out.push('');
out.push(`## Prioritas 1 — ${t1.length} regulasi (verifikasi terlemah dan paling banyak dipakai)`);
out.push('');
out.push(t1.map((e) => butir(e, 1)).join('\n\n') || '_tidak ada_');
out.push('');
out.push(`## Prioritas 2 — ${t2.length} regulasi`);
out.push('');
out.push(t2.map((e) => butir(e, 2)).join('\n\n') || '_tidak ada_');
out.push('');
out.push(`## Dipantau (belum dirujuk materi) — ${dipantau.length} regulasi`);
out.push('');
out.push('Ada di daftar agar perubahan aturannya terpantau. Tinjau hanya bila materi mulai memakainya.');
out.push('');
out.push(dipantau.map((e) => butir(e, 2)).join('\n\n') || '_tidak ada_');
out.push('');
out.push('## Hal yang tidak bisa diputuskan oleh skrip ini');
out.push('');
out.push('- Apakah tafsir materi atas sebuah pasal benar. Itu penilaian profesional.');
out.push('- Apakah aturan yang tercatat "berlaku" memang masih berlaku hari ini. Cek halaman evaluasi JDIH dan pengumuman DJP terbaru.');
out.push('- Apakah angka contoh hitung di pembahasan sesuai naskah. Tes angka hanya membuktikan mesin hitung konsisten dengan angka yang tertulis, bukan bahwa angka itu benar menurut hukum.');
out.push('');

const text = out.join('\n');
if (argv.includes('--stdout')) process.stdout.write(text);
else {
  const dest = join(ROOT, opt('--out', 'docs/TINJAUAN-REGULASI.md'));
  writeFileSync(dest, text, 'utf8');
  console.log(`regulasi-review-pack: ${perlu.length} regulasi perlu tinjauan, ${dipantau.length} dipantau → ${dest.replace(ROOT + '/', '')}`);
}
