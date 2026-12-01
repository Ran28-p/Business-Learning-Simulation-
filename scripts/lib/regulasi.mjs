// Fungsi murni untuk pemeliharaan materi (Fase 5): ekstraksi rujukan regulasi, validasi daftar,
// dan perhitungan umur. Dipakai scripts/check-staleness.mjs dan tests/test-regulasi.mjs.

/** Berkas materi/soal/pembahasan yang dipindai untuk rujukan regulasi (dipakai check-staleness & regulasi-review-pack). */
export const SUMBER_RUJUKAN = [
  'apps/spt/data/knowledge-spt.js', 'apps/accounting/data/knowledge-accounting.js', 'apps/excel/data/knowledge-excel.js',
  'apps/sql-pq/data/knowledge-sqlpq.js',
  'apps/spt/modul_pajak/questions.json', 'apps/spt/tax_career/data/questions.js', 'apps/spt/tax_career/data/questions-pembahasan.js',
  'apps/spt/js/data/form-pembahasan.js', 'apps/spt/js/data/kasus-spt.js',
  'apps/accounting/js/business/aiTutor.js', 'apps/accounting/js/accounting/validationEngine.js',
  // Fase 5: semua berkas apps/spt lain yang menyebut nomor regulasi (rujukan wajib terdaftar)
  'apps/spt/faktur_bupot/index.html', 'apps/spt/faktur_bupot/script.js', 'apps/spt/index.html', 'apps/spt/js/app-form1771.js', 'apps/spt/js/app-main.js', 'apps/spt/js/knowledge-spt.js', 'apps/spt/js/shared/npwp-utils.js', 'apps/spt/js/shared/tax-engine.js', 'apps/spt/modul_pajak/index.html', 'apps/spt/tax_career/data/tracks.js',
];

export const STATUS = ['berlaku', 'diubah', 'historis', 'dicabut'];
export const VERIFIKASI = ['teks-resmi', 'sumber-sekunder', 'pengetahuan-umum'];
/** Status tinjauan: dimensi TERPISAH dari `status` (hukum) dan `verifikasi` (seberapa dekat ke naskah). Tanpa field = belum-ditinjau. */
export const STATUS_TINJAUAN = ['belum-ditinjau', 'dalam-tinjauan', 'selesai', 'perlu-tindak-lanjut'];
const TGL = /^(\d{4})-(\d{2})-(\d{2})$/;
export function tanggalValid(s) {
  const m = TGL.exec(String(s)); if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// Siklus tinjau (bulan) menurut jenis regulasi. Batas satu angka untuk semua regulasi tidak masuk akal:
// UU dan PSAK jarang berubah, sedangkan PMK/PP/SE/PER turunan bisa berubah beberapa kali sebulan.
// Entri yang angkanya dipakai langsung oleh mesin hitung/soal dan sering berubah diberi `siklusCekBulan: 1`.
// Aturan: entri dianggap KEDALUWARSA bila umur terakhirDicek-nya LEBIH dari siklus (jadi siklus 1 = jeda maksimal ~2 bulan
// pada pemeriksaan tiap tanggal 1). `siklusCekBulan` di entri mengalahkan bawaan jenis.
export const SIKLUS_BAWAAN = { stabil: 12, turunan: 3 };
export function jenisRegulasi(id) { return /^(UU|PSAK)\b/.test(String(id)) ? 'stabil' : 'turunan'; }
export function siklusBulan(e) {
  if (e && Number.isInteger(e.siklusCekBulan)) return e.siklusCekBulan;
  return SIKLUS_BAWAAN[jenisRegulasi(e && e.id)];
}
const YM = /^(\d{4})-(0[1-9]|1[0-2])$/;

// Pola rujukan yang dikenali di teks materi/soal.
const PATTERNS = [
  /PMK[ -]?\d{1,3}\/PMK\.\d+\/\d{4}/g,
  /PMK[ -]?\d{1,3}\/\d{4}/g,
  /PP[ ]?\d{1,3}\/\d{4}/g,
  /UU[ ]\d{1,2}\/\d{4}/g,
  /SE-\d+\/PJ(?:\.\d+)?\/\d{4}/g,
  /PSAK[ ]\d{1,3}/g,
];

export function normalize(ref) {
  return String(ref).replace(/^PMK-/, 'PMK ').replace(/\s+/g, ' ').trim();
}

/** Ambil semua rujukan regulasi unik dari teks (urutan kemunculan). */
export function extractRefs(text) {
  const found = new Set();
  const t = String(text || '');
  for (const re of PATTERNS) for (const m of t.matchAll(new RegExp(re.source, 'g'))) found.add(normalize(m[0]));
  return [...found];
}

/** Buat indeks id/alias -> entri. */
export function buildIndex(registry) {
  const idx = new Map();
  for (const e of registry) {
    idx.set(normalize(e.id), e);
    for (const a of e.alias || []) idx.set(normalize(a), e);
  }
  return idx;
}

export function ymToMonths(ym) {
  const m = YM.exec(String(ym || ''));
  return m ? +m[1] * 12 + (+m[2] - 1) : null;
}
export function nowMonths(now = new Date()) { return now.getUTCFullYear() * 12 + now.getUTCMonth(); }
export function ageMonths(ym, now = new Date()) { const v = ymToMonths(ym); return v === null ? null : nowMonths(now) - v; }

/** Validasi struktur daftar regulasi. Mengembalikan {errors, warnings}. */
export function validateRegistry(registry, now = new Date()) {
  const errors = [], warnings = [], ids = new Set();
  if (!Array.isArray(registry) || !registry.length) return { errors: ['regulasi kosong'], warnings };
  for (const e of registry) {
    const w = `regulasi "${e && e.id}"`;
    if (!e || !e.id || typeof e.id !== 'string') { errors.push('entri tanpa id'); continue; }
    const key = normalize(e.id);
    if (ids.has(key)) errors.push(`${w}: id duplikat`); ids.add(key);
    if (!e.judul || e.judul.length < 8) errors.push(`${w}: judul wajib`);
    if (!STATUS.includes(e.status)) errors.push(`${w}: status harus salah satu ${STATUS.join('/')}`);
    if (!VERIFIKASI.includes(e.verifikasi)) errors.push(`${w}: verifikasi harus salah satu ${VERIFIKASI.join('/')}`);
    if (!Array.isArray(e.topik) || !e.topik.length) errors.push(`${w}: topik wajib (modul yang memakainya)`);
    const age = ageMonths(e.terakhirDicek, now);
    if (age === null) errors.push(`${w}: terakhirDicek harus 'YYYY-MM'`);
    else if (age < 0) errors.push(`${w}: terakhirDicek di masa depan`);
    if ((e.status === 'historis' || e.status === 'dicabut') && !e.digantiOleh) warnings.push(`${w}: status ${e.status} sebaiknya punya digantiOleh`);
    if (e.url !== undefined && !/^https:\/\/[^\s"'<>]+$/i.test(e.url)) errors.push(`${w}: url harus https://`);
    if (e.siklusCekBulan !== undefined && !(Number.isInteger(e.siklusCekBulan) && e.siklusCekBulan >= 1 && e.siklusCekBulan <= 24)) errors.push(`${w}: siklusCekBulan harus bilangan bulat 1–24`);
    if (e.alias !== undefined && !Array.isArray(e.alias)) errors.push(`${w}: alias harus array`);
    if (e.dipantau !== undefined && typeof e.dipantau !== 'boolean') errors.push(`${w}: dipantau harus true/false`);
    // Field opsional Fase 5 (semua boleh kosong; jangan diisi tanpa membaca naskah).
    if (e.berlakuMulai !== undefined && !tanggalValid(e.berlakuMulai)) errors.push(`${w}: berlakuMulai harus tanggal YYYY-MM-DD`);
    if (e.berlakuSampai !== undefined && !tanggalValid(e.berlakuSampai)) errors.push(`${w}: berlakuSampai harus tanggal YYYY-MM-DD`);
    else if (e.berlakuMulai !== undefined && e.berlakuSampai !== undefined && tanggalValid(e.berlakuMulai) && e.berlakuSampai < e.berlakuMulai) errors.push(`${w}: berlakuSampai lebih awal dari berlakuMulai`);
    if (e.periodePajak !== undefined) {
      const m = /^(\d{4})-(\d{4})?$/.exec(String(e.periodePajak));
      if (!m) errors.push(`${w}: periodePajak harus "YYYY-" (sejak tahun pajak itu) atau "YYYY-YYYY"`);
      else if (m[2] && +m[2] < +m[1]) errors.push(`${w}: periodePajak berakhir sebelum mulai`);
    }
    if ((e.hashDokumen === undefined) !== (e.berkas === undefined)) errors.push(`${w}: berkas dan hashDokumen harus diisi berpasangan`);
    if (e.hashDokumen !== undefined && !/^[0-9a-f]{64}$/.test(String(e.hashDokumen))) errors.push(`${w}: hashDokumen harus sha256 heksadesimal huruf kecil (64 karakter)`);
    if (e.berkas !== undefined && !/^docs\/sumber\/[^\s\\/]+\.pdf$/i.test(String(e.berkas))) errors.push(`${w}: berkas harus docs/sumber/<nama>.pdf`);
    if (e.statusTinjauan !== undefined && !STATUS_TINJAUAN.includes(e.statusTinjauan)) errors.push(`${w}: statusTinjauan harus salah satu ${STATUS_TINJAUAN.join('/')}`);
  }
  for (const e of registry) if (e.digantiOleh && !ids.has(normalize(e.digantiOleh))) errors.push(`regulasi "${e.id}": digantiOleh "${e.digantiOleh}" tidak ada di daftar`);
  return { errors, warnings };
}

/**
 * Tautan sumber resmi untuk meninjau satu entri. Urutan: `url` di entri (naskah), lalu halaman "evaluasi" JDIH Kemenkeu
 * (memuat "Dokumen ini diubah oleh / dicabut oleh" — tempat terbaik melihat perubahan), lalu database peraturan BPK.
 * Pola slug JDIH mengikuti tautan yang ada (pmk-81-tahun-2024, 242-pmk-03-2014); bila 404, cari nomornya manual.
 */
export function tautanSumber(e) {
  const out = [];
  if (e.url) out.push({ label: 'naskah/sumber di daftar', url: e.url });
  const id = normalize(e.id);
  let m = /^PMK (\d+)\/(\d{4})$/.exec(id), slug = null;
  if (m) slug = `pmk-${m[1]}-tahun-${m[2]}`;
  else if ((m = /^PMK (\d+)\/PMK\.(\d+)\/(\d{4})$/.exec(id))) slug = `${m[1]}-pmk-${m[2]}-${m[3]}`;
  if (slug) out.push({ label: 'JDIH Kemenkeu: diubah/dicabut oleh', url: `https://jdih.kemenkeu.go.id/dok/${slug}/evaluasi` });
  if (/^(UU|PP|PMK|SE-|PER-)/.test(id)) out.push({ label: 'database peraturan BPK (cari nomornya)', url: 'https://peraturan.bpk.go.id/' });
  return out;
}

/** Judul Issue bulanan yang tetap (dipakai workflow untuk mencegah duplikat): `Pembaruan Regulasi Pajak — YYYY-MM` (bulan UTC). */
export function judulIssueBulanan(now = new Date()) {
  return `Pembaruan Regulasi Pajak — ${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Badan Issue GitHub berisi daftar regulasi jatuh tempo (due: [{e, umur, siklus}]) dan subbab materi lama. Selalu dibuat, juga saat tidak ada yang jatuh tempo. */
export function buatLaporanMarkdown(due, subbabLama, now = new Date()) {
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const L = [`# Tinjau materi — ${due.length} regulasi jatuh tempo (${ym})`, '',
    'Dibuat otomatis oleh `.github/workflows/materi-review.yml`. Issue ini TIDAK ditutup otomatis: tutup setelah pekerjaan tinjauan bulan ini selesai.', '',
    '## Regulasi yang perlu diverifikasi ulang', ''];
  if (!due.length) L.push('_Tidak ada regulasi jatuh tempo bulan ini. Pemeriksaan bulanan tetap dicatat sebagai pengingat._', '');
  for (const { e, umur, siklus } of due) {
    L.push(`- [ ] **${e.id}** — ${e.judul}`);
    L.push(`  - terakhir dicek ${e.terakhirDicek} (${umur} bulan lalu; siklus ${siklus} bulan) · status \`${e.status}\` · verifikasi \`${e.verifikasi}\` · topik ${e.topik.join(', ')}`);
    const t = tautanSumber(e);
    if (t.length) L.push('  - sumber: ' + t.map((x) => `[${x.label}](${x.url})`).join(' · '));
    if (e.catatan) L.push(`  - catatan: ${e.catatan}`);
  }
  if (subbabLama && subbabLama.length) {
    L.push('', '## Subbab materi yang tanggal `reviewed`-nya sudah lama', '');
    for (const x of subbabLama) L.push(`- ${x}`);
  }
  L.push('', '## Cara menutup', '',
    '1. Buka teks resmi (cek juga halaman "diubah oleh / dicabut oleh"). Ada regulasi baru yang mengubah atau mencabutnya?',
    '2. Bila ada perubahan: perbaiki materi/soal/pembahasan, lalu `status`, `digantiOleh`, `catatan` di `scripts/regulasi-terpantau.json`.',
    '3. Isi `terakhirDicek` (YYYY-MM), dan `verifikasi: "teks-resmi"` bila dibaca dari naskah aslinya. Naskah simpan di `docs/sumber/`.',
    '4. Jalankan `node scripts/check-staleness.mjs --fail-on-stale` sampai lolos. Panduan lengkap: `docs/PEMELIHARAAN-MATERI.md`.', '');
  return L.join('\n');
}
