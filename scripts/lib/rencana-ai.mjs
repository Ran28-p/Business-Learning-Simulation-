// Penyusun "Paket Rencana Kerja AI" (Fase 4). Fungsi murni atas isi repo: tanpa jaringan, tanpa AI, tanpa dependensi.
// Hanya MENYUSUN instruksi dari kondisi repo aktual. Tidak memverifikasi hukum, tidak mengubah registry.
// Tiga jenis informasi selalu dibedakan: [DATA REPO] hasil baca berkas, [KANDIDAT] pembacaan otomatis sumber resmi
// (belum terverifikasi), [BELUM TERVERIFIKASI] hal yang belum dibaca dari naskah resmi.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { extractRefs, normalize, buildIndex, ageMonths, siklusBulan, tautanSumber } from './regulasi.mjs';

const SKIP = new Set(['node_modules', 'vendor', 'assets', 'icons', '.git', 'history-dev']);
const POLA = /\.(js|mjs|json|html)$/;

function jalan(root, rel, out) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return out;
  for (const n of readdirSync(abs, { withFileTypes: true })) {
    if (SKIP.has(n.name)) continue;
    const r = `${rel}/${n.name}`;
    if (n.isDirectory()) jalan(root, r, out);
    else if (POLA.test(n.name) && statSync(join(root, r)).size < 3_000_000) out.push(r);
  }
  return out;
}

export function kategoriBerkas(rel) {
  if (/^tests\/|\/tests\//.test(rel)) return 'Test';
  if (!rel.startsWith('apps/spt/')) return 'Modul lain';
  if (/knowledge/.test(rel)) return 'Materi';
  if (/tax-engine|calculators/.test(rel)) return 'Rumus';
  if (/valid/i.test(rel)) return 'Validasi';
  if (/formulir|faktur_bupot|app-form/.test(rel)) return 'Formulir';
  if (/question|pembahasan|kasus/.test(rel)) return 'Soal & pembahasan';
  return 'Lainnya';
}
const URUT_KAT = ['Materi', 'Rumus', 'Formulir', 'Validasi', 'Soal & pembahasan', 'Lainnya', 'Test', 'Modul lain'];

/** Peta regulasi (id terdaftar) -> Set(berkas) dari seluruh apps/ dan tests/, plus rujukan yang tidak terdaftar. */
export function pindaiRujukan(root, idx) {
  const dipakai = new Map(), tidakTerdaftar = new Map();
  for (const rel of [...jalan(root, 'apps', []), ...jalan(root, 'tests', [])]) {
    for (const r of extractRefs(readFileSync(join(root, rel), 'utf8'))) {
      const e = idx.get(normalize(r));
      const peta = e ? dipakai : tidakTerdaftar, k = e ? e.id : normalize(r);
      if (!peta.has(k)) peta.set(k, new Set());
      peta.get(k).add(rel);
    }
  }
  return { dipakai, tidakTerdaftar };
}

const sel = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const potong = (s, n) => { s = sel(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const bn = (rel) => basename(rel);
const BOBOT = { 'pengetahuan-umum': 3, 'sumber-sekunder': 2, 'teks-resmi': 0 };

export function buatRencanaAI({ root, now = new Date(), discovery = null }) {
  const reg = JSON.parse(readFileSync(join(root, 'scripts/regulasi-terpantau.json'), 'utf8')).regulasi;
  const idx = buildIndex(reg);
  const { dipakai, tidakTerdaftar } = pindaiRujukan(root, idx);
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const berkasMateri = (id) => [...(dipakai.get(id) || [])].filter((f) => kategoriBerkas(f) !== 'Test');
  const aktif = reg.filter((e) => e.status !== 'historis' && e.status !== 'dicabut');
  const dirSumber = join(root, 'docs/sumber');
  const pdfs = existsSync(dirSumber) ? readdirSync(dirSumber).filter((n) => /\.pdf$/i.test(n)) : [];
  const terhubung = new Set(reg.map((e) => e.berkas && basename(e.berkas)).filter(Boolean));
  const yatim = pdfs.filter((n) => !terhubung.has(n));
  const terisi = (k) => reg.filter((e) => e[k] !== undefined).length;
  const siapBaca = aktif.filter((e) => e.berkas && e.verifikasi !== 'teks-resmi'); // naskah sudah ada di repo, tinggal dibaca dan dicocokkan

  // ── bahan kerja
  const jatuhTempo = aktif.filter((e) => { const a = ageMonths(e.terakhirDicek, now); return a !== null && a > siklusBulan(e); });
  const skor = (e) => BOBOT[e.verifikasi] * 10 + berkasMateri(e.id).length * 3 + e.topik.length * 2 + (e.siklusCekBulan ? 15 : 0);
  const lemah = aktif.filter((e) => e.verifikasi !== 'teks-resmi' && berkasMateri(e.id).length).sort((a, b) => skor(b) - skor(a) || a.id.localeCompare(b.id));
  const kritis = aktif.filter((e) => e.siklusCekBulan);
  const kandidat = discovery ? (discovery.dokumen || []).filter((d) => d.status === 'kandidat') : [];
  const diubahKandidat = new Map(); // id terdaftar -> [kandidat]
  for (const k of kandidat) for (const g of k.dugaan || []) if (g.terdaftar) { if (!diubahKandidat.has(g.terdaftar)) diubahKandidat.set(g.terdaftar, []); diubahKandidat.get(g.terdaftar).push({ k, g }); }

  const alasan = new Map(); // id -> [alasan]
  const tambah = (e, a) => { if (!alasan.has(e.id)) alasan.set(e.id, []); alasan.get(e.id).push(a); };
  for (const id of diubahKandidat.keys()) { const e = idx.get(normalize(id)); if (e) tambah(e, 'ada kandidat dokumen yang diduga mengubah/mencabutnya'); }
  jatuhTempo.forEach((e) => tambah(e, `jatuh tempo (dicek ${e.terakhirDicek}, siklus ${siklusBulan(e)} bln)`));
  kritis.forEach((e) => tambah(e, 'entri kritis (siklusCekBulan)'));
  lemah.slice(0, 12).forEach((e) => tambah(e, `verifikasi lemah (${e.verifikasi}) dan banyak dipakai`));
  const fokus = [...alasan.keys()].map((id) => idx.get(normalize(id))).filter(Boolean)
    .sort((a, b) => (diubahKandidat.has(b.id) - diubahKandidat.has(a.id)) || skor(b) - skor(a) || a.id.localeCompare(b.id)).slice(0, 25);

  // ── file kandidat untuk diubah (tanpa Test & Modul lain), terurut per kategori
  const kandidatBerkas = new Map();
  for (const e of fokus) for (const f of berkasMateri(e.id)) if (kategoriBerkas(f) !== 'Modul lain') kandidatBerkas.set(f, kategoriBerkas(f));
  const perKat = URUT_KAT.map((k) => [k, [...kandidatBerkas].filter(([, c]) => c === k).map(([f]) => f).sort()]).filter(([, l]) => l.length);

  // ── perintah uji yang benar-benar ada
  const PERINTAH = [['npm test --prefix apps/spt', 'apps/spt/package.json'], ['node scripts/check-staleness.mjs', 'scripts/check-staleness.mjs'], ['node scripts/regulasi-review-pack.mjs --stdout', 'scripts/regulasi-review-pack.mjs'],
    ['node tests/test-regulasi.mjs', 'tests/test-regulasi.mjs'], ['node tests/test-discovery.mjs', 'tests/test-discovery.mjs'], ['node scripts/check-knowledge.mjs', 'scripts/check-knowledge.mjs'],
    ['node tests/test-pembahasan-angka.mjs', 'tests/test-pembahasan-angka.mjs'], ['node scripts/check-all.mjs', 'scripts/check-all.mjs']].filter(([, f]) => existsSync(join(root, f))).map(([c]) => c);
  const swNama = (/CACHE_NAME\s*=\s*'([^']+)'/.exec(existsSync(join(root, 'apps/spt/sw.js')) ? readFileSync(join(root, 'apps/spt/sw.js'), 'utf8') : '') || [])[1];
  const apps = existsSync(join(root, 'apps')) ? readdirSync(join(root, 'apps'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
  const wf = existsSync(join(root, '.github/workflows')) ? readdirSync(join(root, '.github/workflows')).filter((n) => /\.ya?ml$/.test(n)) : [];
  const ada = (p) => (existsSync(join(root, p)) ? '✓' : '✗ (tidak ada)');
  let skripSpt = []; try { skripSpt = Object.keys(JSON.parse(readFileSync(join(root, 'apps/spt/package.json'), 'utf8')).scripts || {}); } catch { /* biarkan kosong */ }

  const L = [];
  const P = (...x) => L.push(...x);
  P(`# Paket Rencana Kerja AI — pembaruan regulasi ${ym}`, '',
    `_Disusun otomatis oleh \`node scripts/regulasi-review-pack.mjs --rencana-ai\` pada ${now.toISOString().slice(0, 10)} dari isi repository. Jangan disunting tangan; jalankan ulang._`, '',
    '> **ATURAN UNTUK AI YANG MENJALANKAN PAKET INI**',
    '> 1. Pembaruan dikerjakan di branch khusus (`regulasi/' + ym + '`), bukan langsung di `main`. Semua perubahan lewat CI dan persetujuan pemilik repo sebelum merge.',
    '> 2. Jangan menyatakan status hukum tanpa bukti naskah resmi. Jangan mengisi `verifikasi: "teks-resmi"` kecuali naskah aslinya sudah dibaca.',
    '> 3. Jangan menghapus regulasi historis (dibutuhkan simulasi tahun pajak lama). Jangan mengaktifkan regulasi baru yang belum diverifikasi.',
    '> 4. Jangan mengabaikan tes yang gagal. Jangan memakai layanan berbayar atau mengirim data ke layanan eksternal berbayar.',
    '> 5. Jangan mengarang hasil penelitian. Beri label tiap temuan: **[DATA REPO]**, **[KANDIDAT]** (pembacaan otomatis, belum diverifikasi), atau **[BELUM TERVERIFIKASI]**. Bila tidak menemukan naskah, tulis "tidak ditemukan".', '');

  // A
  P('## A. PROJECT CONTEXT  `[DATA REPO]`', '',
    `- Aplikasi (\`apps/\`): ${apps.join(', ') || '—'}. Fokus pembaruan: \`apps/spt\`. Situs statis HTML/CSS/JS di GitHub Pages; Firebase untuk fungsi tertentu (\`firebase.json\` ${ada('firebase.json')}).`,
    `- Service Worker SPT: cache \`${swNama || 'tidak terbaca'}\`; bila berkas di \`apps/spt\` berubah, naikkan versi cache dan jalankan \`node scripts/check-sw.mjs\` (${ada('scripts/check-sw.mjs')}).`,
    `- Skrip \`apps/spt/package.json\`: ${skripSpt.join(', ') || '—'}.`,
    `- Workflow: ${wf.join(', ') || '—'}.`,
    `- Berkas pemeliharaan regulasi: registry \`scripts/regulasi-terpantau.json\` ${ada('scripts/regulasi-terpantau.json')} · kandidat \`scripts/regulasi-kandidat.json\` ${ada('scripts/regulasi-kandidat.json')} · \`scripts/check-staleness.mjs\` ${ada('scripts/check-staleness.mjs')} · \`scripts/lib/regulasi.mjs\` ${ada('scripts/lib/regulasi.mjs')} · \`Documentation/PEMELIHARAAN-MATERI.md\` ${ada('Documentation/PEMELIHARAAN-MATERI.md')} · \`Documentation/ARCHITECTURE.md\` ${ada('Documentation/ARCHITECTURE.md')} · \`docs/TINJAUAN-REGULASI.md\` ${ada('docs/TINJAUAN-REGULASI.md')} · naskah resmi di \`docs/sumber/\` ${ada('docs/sumber')}.`,
    '- Teknologi: Node.js tanpa dependensi untuk skrip pemeliharaan; tes `.mjs` mandiri. Biaya wajib Rp0 (lihat `docs/architecture/zero-cost-policy.md`).', '');

  // B
  P(`## B. REGULATION INVENTORY  \`[DATA REPO]\` — ${reg.length} entri`, '',
    'Status hukum, verifikasi, dan tanggal cek di bawah adalah isi registry apa adanya; **belum tentu mutakhir**. Hash naskah hanya membuktikan keutuhan berkas, bukan bahwa isinya sudah diverifikasi.',
    `Kelengkapan field opsional: berlakuMulai ${terisi('berlakuMulai')}/${reg.length} · periodePajak ${terisi('periodePajak')}/${reg.length} · statusTinjauan ${terisi('statusTinjauan')}/${reg.length} · naskah lokal (berkas+hashDokumen) ${terisi('berkas')}/${reg.length}. Yang kosong = belum diisi dari naskah, bukan "tidak ada".`, '',
    '| Nomor | Judul | Status hukum | Verifikasi | Dicek | Siklus | Sumber resmi | Naskah di repo (sha256) | Dipakai di |', '|---|---|---|---|---|---:|---|---|---|');
  for (const e of reg) {
    const f = berkasMateri(e.id).map(bn), t = tautanSumber(e).filter((x) => /^https?:/.test(x.url))[0];
    P(`| ${sel(e.id)} | ${potong(e.judul, 70)} | ${e.status} | ${e.verifikasi} | ${e.terakhirDicek} | ${siklusBulan(e)} bln | ${t ? `[${potong(t.label, 28)}](${t.url})` : '—'} | ${e.berkas ? `\`${basename(e.berkas)}\` ${String(e.hashDokumen).slice(0, 8)}` : '—'} | ${f.length ? potong(f.slice(0, 4).join(', ') + (f.length > 4 ? ` (+${f.length - 4})` : ''), 80) : '—'} |`);
  }
  if (tidakTerdaftar.size) P('', `**Rujukan di kode yang TIDAK ada di registry** \`[DATA REPO]\` (${tidakTerdaftar.size}): ${[...tidakTerdaftar].slice(0, 15).map(([k, v]) => `${k} (${[...v].map(bn).slice(0, 2).join(', ')})`).join('; ')}${tidakTerdaftar.size > 15 ? '; …' : ''}`);
  P('');

  // C
  P('## C. RESEARCH TASK', '', '### C1. Regulasi yang harus diperiksa  `[DATA REPO]`', '', `Terpilih ${fokus.length} regulasi (urut prioritas). Tiap butir: baca naskah resmi, cocokkan, catat hasilnya sebagai bukti. Naskah di \`docs/sumber/\` memiliki lapisan teks hasil OCR yang bisa berderau (mis. angka 2021 terbaca "2O2I"): cocokkan angka dan pasal dengan teliti, bila ragu lihat halaman PDF-nya.`, '');
  for (const e of fokus) {
    P(`- [ ] **${e.id}** — ${potong(e.judul, 110)}`, `  - alasan masuk daftar: ${alasan.get(e.id).join('; ')}`,
      `  - status registry: ${e.status} · verifikasi **${e.verifikasi}** · dicek ${e.terakhirDicek}${e.digantiOleh ? ` · diganti oleh ${e.digantiOleh}` : ''}`,
      `  - tautan resmi: ${tautanSumber(e).map((x) => `[${potong(x.label, 40)}](${x.url})`).join(' · ') || '_cari manual di jdih.kemenkeu.go.id / peraturan.bpk.go.id_'}`);
    if (e.berkas) P(`  - naskah sudah ada di repo: \`${e.berkas}\` (sha256 ${String(e.hashDokumen).slice(0, 12)}…); baca: \`pdftotext -layout ${e.berkas} -\``);
    if (e.catatan) P(`  - bagian yang perlu dicocokkan (catatan registry): ${potong(e.catatan, 300)}`);
  }
  P('', '### C2. Dokumen baru dari pemeriksaan sumber  `[KANDIDAT — belum terverifikasi]`', '');
  if (!discovery) P('_Hasil pemeriksaan sumber tidak disertakan pada paket ini. Jalankan `node scripts/regulasi-discover.mjs --json /tmp/d.json` lalu `--discovery /tmp/d.json`._');
  else {
    for (const s of discovery.sumber || []) P(`- Sumber **${sel(s.nama)}**: ${s.status}${s.catatan ? ` — ${potong(s.catatan, 160)}` : ''}`);
    P('');
    if (!kandidat.length) P('_Tidak ada kandidat baru yang terbaca. Ini tidak membuktikan tidak ada regulasi baru; hanya sumber berstatus "ok" yang terbaca daftarnya._');
    for (const k of kandidat) {
      P(`- [ ] **${k.identitas || '(nomor tidak terbaca)'}** — ${potong(k.judul, 160)} · [${k.sumber}](${k.url})`);
      for (const g of k.dugaan || []) P(`  - dugaan dari judul: ${g.aksi === 'cabut' ? 'mencabut' : 'mengubah'} ${g.ref}${g.terdaftar ? ' (terdaftar)' : ''} — pastikan dari naskah`);
    }
  }
  const belum = reg.filter((e) => e.status !== 'historis' && e.verifikasi === 'pengetahuan-umum');
  P('', '### C3. Informasi yang belum terverifikasi  `[BELUM TERVERIFIKASI]`', '',
    `- ${aktif.filter((e) => e.verifikasi !== 'teks-resmi').length} dari ${aktif.length} regulasi aktif belum dibaca dari teks resmi; ${belum.length} hanya pengetahuan umum${belum.length ? `: ${belum.slice(0, 12).map((e) => e.id).join(', ')}${belum.length > 12 ? ', …' : ''}` : ''}.`,
    `- ${siapBaca.length} regulasi aktif sudah punya naskah di \`docs/sumber/\` tetapi belum \`teks-resmi\` (tinggal dibaca dan dicocokkan)${siapBaca.length ? `: ${siapBaca.map((e) => e.id).join(', ')}` : ''}.`,
    yatim.length ? `- Naskah di \`docs/sumber/\` **tanpa entri registry** (${yatim.length}): ${yatim.join(', ')}. Baca naskahnya, lalu daftarkan entri (status hukum diisi dari naskah, bukan dari dugaan) dan isi \`berkas\`+\`hashDokumen\`.` : '- Semua naskah di `docs/sumber/` sudah tertaut ke entri registry.',
    `- Field opsional yang masih kosong (diisi dari naskah, jangan ditebak): berlakuMulai ${reg.length - terisi('berlakuMulai')}, periodePajak ${reg.length - terisi('periodePajak')}, statusTinjauan ${reg.length - terisi('statusTinjauan')} entri.`,
    '- Subbab materi yang tanggal `reviewed`-nya lama: lihat laporan `check-staleness` pada Issue bulanan.', '');

  // D
  P('## D. IMPACT ANALYSIS  `[DATA REPO]` (dari rujukan tertulis di kode)', '',
    'Dampak dihitung dari berkas yang **menyebut nomor** regulasi. Angka tarif/ambang yang tertanam tanpa menyebut nomor **tidak terdeteksi**: untuk entri kritis periksa juga konstanta di `apps/spt/js/shared/tax-engine.js` dan `apps/spt/js/calculators.js` secara manual. Modul selain SPT hanya dicatat, tidak diubah tanpa alasan langsung.', '');
  for (const e of fokus) {
    const fs = [...(dipakai.get(e.id) || [])].sort(), per = URUT_KAT.map((k) => [k, fs.filter((f) => kategoriBerkas(f) === k)]).filter(([, l]) => l.length);
    P(`### ${e.id}`, '');
    if (!per.length) P('- Tidak ada berkas yang menyebut regulasi ini.');
    for (const [k, l] of per) P(`- ${k === 'Modul lain' ? 'Modul lain (catat dampak, jangan ubah tanpa alasan langsung)' : k === 'Test' ? 'Test yang harus dijalankan' : k}: ${l.slice(0, 8).map((f) => `\`${f}\``).join(', ')}${l.length > 8 ? ` (+${l.length - 8})` : ''}`);
    if (e.siklusCekBulan) P('- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.');
    P('');
  }

  // E
  P('## E. EXECUTION PLAN', '', '### Urutan pekerjaan', '',
    `1. Buat branch \`regulasi/${ym}\` dari \`main\`.`,
    '2. Kerjakan C1 satu per satu, mulai dari yang teratas. Untuk tiap regulasi: buka naskah resmi, cocokkan angka/pasal/tanggal berlaku dengan berkas di bagian D, cek halaman "diubah/dicabut oleh". Simpan naskah di `docs/sumber/` bila dibaca dari PDF.',
    '3. Untuk tiap kandidat di C2: tentukan relevan atau tidak dari naskahnya. Relevan → daftarkan di `scripts/regulasi-terpantau.json` (status hukum diisi berdasarkan naskah, regulasi lama tetap dipertahankan sebagai `historis`/`diubah`). Tidak relevan → catat `ditolak` + `alasan` di `scripts/regulasi-kandidat.json`.',
    '4. Bila materi/rumus/formulir/validasi/soal tidak cocok dengan naskah: perbaiki berkas kandidat di bawah; tiap materi yang diubah harus menyebut dasar hukumnya.',
    '5. Perbarui entri registry (`terakhirDicek`, `verifikasi`, `status`, `digantiOleh`, `catatan`) hanya untuk yang benar-benar dibaca. Isi juga `berlakuMulai`, `periodePajak`, dan `statusTinjauan` bila naskahnya menyatakan; bila naskah baru disimpan di `docs/sumber/`, isi `berkas` + `hashDokumen` (`sha256sum`). Regulasi lama tidak dihapus: ubah `status`/`digantiOleh`.',
    swNama ? `6. Bila ada berkas di \`apps/spt\` yang berubah: naikkan versi cache \`${swNama}\` di \`apps/spt/sw.js\`.` : '6. Periksa kebijakan cache Service Worker bila berkas aplikasi berubah.',
    '7. Jalankan semua tes (di bawah), perbaiki sampai hijau, lalu buka Pull Request ke `main` dengan Laporan Penyelesaian (bagian F) di deskripsinya. Pemilik repo menyetujui sebelum merge.', '',
    '### Daftar berkas kandidat  `[DATA REPO]`', '');
  if (!perKat.length) P('_Tidak ada berkas yang menyebut regulasi terpilih._');
  for (const [k, l] of perKat) P(`- **${k}**: ${l.slice(0, 12).map((f) => `\`${f}\``).join(', ')}${l.length > 12 ? ` (+${l.length - 12})` : ''}`);
  P('', '### Persyaratan implementasi', '',
    '- Perubahan sekecil mungkin yang didukung naskah; satu commit per regulasi bila memungkinkan, pesan commit memuat nomor regulasi.',
    '- Regulasi historis tetap tersedia; jangan menghapus entri lama karena ada regulasi baru.',
    '- Tanpa dependensi baru berbayar; tanpa secret tambahan.', '',
    '### Persyaratan pengujian (hanya perintah yang ada di repo ini)', '', ...PERINTAH.map((c) => `- \`${c}\``), '',
    '### Acceptance criteria', '',
    '- [ ] Setiap perubahan materi/rumus/soal dapat ditelusuri ke nomor regulasi dan pasal yang dibaca dari naskah.',
    '- [ ] Registry tetap valid; `verifikasi: "teks-resmi"` hanya untuk yang naskahnya dibaca.',
    '- [ ] Regulasi historis masih ada.',
    '- [ ] Semua perintah uji di atas lulus (bukti keluaran dilampirkan di F).',
    '- [ ] CI pada Pull Request hijau; pemilik repo menyetujui.', '');

  // F
  P('## F. COMPLETION REPORT  (diisi AI setelah bekerja; kosongkan yang tidak dikerjakan, jangan mengarang)', '',
    '### Perubahan yang dilakukan', '', '| Berkas | Perubahan | Regulasi |', '|---|---|---|', '| | | |', '',
    '### Dasar hukum', '', '| Regulasi | Pasal/bagian yang dibaca | Naskah dibaca dari | Label (DATA/KANDIDAT/BELUM TERVERIFIKASI) |', '|---|---|---|---|', '| | | | |', '',
    '### Hasil pengujian', '', '| Perintah | Hasil (lulus/gagal) | Ringkasan keluaran |', '|---|---|---|', ...PERINTAH.map((c) => `| \`${c}\` | | |`), '',
    '### Perubahan yang belum disetujui / menunggu pemilik repo', '', '- ', '',
    '### Masalah yang belum terselesaikan', '', '- ', '');

  const penuh = L.join('\n');

  // ringkasan untuk badan Issue (batas GitHub 65.536 karakter; dibatasi agar muat bersama laporan lain)
  const R = [`## Rencana kerja AI (${ym})`, '',
    `Paket lengkap (bagian A–F: konteks, inventaris, riset, dampak, rencana eksekusi, laporan penyelesaian) ada di artifact \`rencana-kerja-ai\` pada run workflow ini, atau jalankan lokal: \`node scripts/regulasi-discover.mjs --json /tmp/d.json && node scripts/regulasi-review-pack.mjs --rencana-ai --discovery /tmp/d.json\`. AI berjalan hanya saat kamu menjalankannya.`, '',
    `Ringkasan \`[DATA REPO]\`: ${reg.length} regulasi terdaftar · ${aktif.length} aktif · ${aktif.filter((e) => e.verifikasi === 'teks-resmi').length} teks resmi · ${jatuhTempo.length} jatuh tempo · ${fokus.length} masuk daftar kerja · ${kandidat.length} kandidat baru \`[KANDIDAT]\`.`, '',
    '**Daftar kerja teratas:**', ''];
  for (const e of fokus.slice(0, 10)) R.push(`- **${e.id}** — ${alasan.get(e.id).slice(0, 2).join('; ')}`);
  if (fokus.length > 10) R.push(`- … dan ${fokus.length - 10} lainnya di paket lengkap`);
  let ringkas = R.join('\n');
  if (ringkas.length > 12000) ringkas = ringkas.slice(0, 11900) + '\n…(dipotong)';
  return { penuh, ringkas, fokus: fokus.map((e) => e.id), kandidat: kandidat.length, jatuhTempo: jatuhTempo.length };
}
