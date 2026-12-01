// Inti discovery: identitas dokumen, dedup (identitas + hash), klasifikasi terhadap registry, laporan Markdown.
// Prinsip: hanya MELAPORKAN. Tidak menetapkan status hukum, tidak mengubah regulasi-terpantau.json.
import { createHash } from 'node:crypto';
import { extractRefs, normalize } from '../regulasi.mjs';
import jdihKemenkeu from './jdih-kemenkeu.mjs';
import bpk from './bpk.mjs';
import jdihn from './jdihn.mjs';

export const ADAPTERS = [jdihKemenkeu, bpk, jdihn];

const JENIS = { 'peraturan menteri keuangan': 'PMK', 'peraturan pemerintah': 'PP', 'undang-undang': 'UU' };
const RELEVAN = /pajak|perpajakan|\bPPh\b|\bPPN\b|\bPPnBM\b|bea meterai|\bSPT\b|faktur|core ?tax|penghasilan|\bNPWP\b|\bPTKP\b|\/PJ\b|sanksi administratif|pemotongan|pemungutan/i;

/** "PMK 77 TAHUN 2026 20 Okt 2026 ..." -> "PMK 77/2026"; "KEP-239/PJ/2026 ..." -> "KEP-239/PJ/2026"; selain itu rujukan pertama yang dikenali, atau null. */
export function identitasDariJudul(teks) {
  const s = String(teks || '').replace(/\s+/g, ' ').trim();
  let m = /^(PMK|PP|PERPRES|UU)\s+(\d{1,3})\s+TAHUN\s+(\d{4})/i.exec(s);
  if (m) return `${m[1].toUpperCase()} ${Number(m[2])}/${m[3]}`;
  m = /^(SE|PER|KEP)-\d+\/PJ(?:\.\d+)?\/\d{4}/i.exec(s);
  if (m) return m[0].toUpperCase();
  return extractRefs(s)[0] || null;
}

/** Dugaan dari JUDUL: dokumen ini mengubah/mencabut regulasi lain. Bukan fakta hukum; harus dibaca di naskah. */
export function dugaanMengubah(judul) {
  const out = [];
  const re = /\b(perubahan(?:\s+\w+)?\s+atas|pencabutan|mencabut)\s+(Peraturan Menteri Keuangan|Peraturan Pemerintah|Undang-Undang)\s+Nomor\s+(\d+)\s+Tahun\s+(\d{4})/gi;
  for (const m of String(judul || '').matchAll(re)) out.push({ ref: `${JENIS[m[2].toLowerCase()]} ${Number(m[3])}/${m[4]}`, aksi: /cabut/i.test(m[1]) ? 'cabut' : 'ubah' });
  return out;
}

export const hashIdentitas = (identitas, judul) => createHash('sha256').update(`${identitas || ''}|${String(judul || '').toLowerCase().replace(/\s+/g, ' ').trim()}`).digest('hex').slice(0, 16);
const kunci = (x) => x.identitas ? `id:${x.identitas}` : `h:${x.hash}`;

/**
 * hasilSumber: keluaran adapter.periksa(); idx: buildIndex(registry); triase: daftar {key,status,alasan} dari regulasi-kandidat.json.
 * status item: terdaftar | tidak-relevan | ditriase | kandidat
 */
export function klasifikasi(hasilSumber, idx, triase = []) {
  const peta = new Map();
  for (const h of hasilSumber) for (const it of h.items || []) {
    const identitas = identitasDariJudul(it.judul);
    const x = { sumber: h.id, judul: it.judul, url: it.url, identitas, hash: hashIdentitas(identitas, it.judul) };
    const k = kunci(x);
    if (!peta.has(k)) peta.set(k, { ...x, key: k, sumberLain: [] }); else if (!peta.get(k).sumberLain.includes(h.id) && peta.get(k).sumber !== h.id) peta.get(k).sumberLain.push(h.id);
  }
  const sudah = new Map(triase.map((t) => [t.key, t]));
  return [...peta.values()].map((x) => {
    const dugaan = dugaanMengubah(x.judul).map((d) => ({ ...d, terdaftar: idx.get(normalize(d.ref))?.id || null }));
    let status = 'kandidat';
    if (x.identitas && idx.get(normalize(x.identitas))) status = 'terdaftar';
    else if (!RELEVAN.test(`${x.identitas || ''} ${x.judul}`)) status = 'tidak-relevan';
    else if (sudah.has(x.key)) status = 'ditriase';
    return { ...x, dugaan, status, triase: sudah.get(x.key) || null };
  });
}

export async function kumpulkan(adapters, opsi) {
  const mulai = new Date().toISOString(), hasil = [];
  for (const a of adapters) {
    try { hasil.push(await a.periksa(opsi)); }
    catch (e) { hasil.push({ id: a.id, nama: a.nama, kemampuan: a.kemampuan, items: [], percobaan: [], status: 'gagal', catatan: `Adapter error: ${e.message}` }); }
  }
  return { mulai, selesai: new Date().toISOString(), sumber: hasil };
}

const LABEL = { ok: 'OK (daftar terbaca)', 'terjangkau-tanpa-daftar': 'Terjangkau, daftar tidak terbaca', gagal: 'GAGAL' };

export function buatLaporanSumber({ mulai, sumber }, dokumen) {
  const kand = dokumen.filter((d) => d.status === 'kandidat').sort((a, b) => (b.dugaan.some((x) => x.terdaftar) - a.dugaan.some((x) => x.terdaftar)) || String(a.identitas).localeCompare(String(b.identitas)));
  const hit = (s) => dokumen.filter((d) => d.status === s).length;
  const L = ['## Pemeriksaan sumber resmi', '', `Waktu akses (UTC): ${mulai}. Portal berikut adalah sumber primer resmi pemerintah; keaslian sumber tidak diragukan. Data di bawah menunjukkan hasil pembacaan otomatis, sedangkan verifikasi dampak ke materi dan status hukum tetap memerlukan pembacaan naskah.`, '',
    '| Sumber | Status sumber | Hasil akses | Rincian |', '|---|---|---|---|'];
  const primer = new Set(['jdih-kemenkeu', 'jdihn', 'bpk']);
  const labelPrimer = (s) => primer.has(s.id) ? 'Sumber primer resmi pemerintah' : 'Sumber publik';
  for (const s of sumber) {
    const rinci = (s.percobaan || []).map((p) => `${p.ok ? '✓' : '✗'} ${p.url.replace(/^https?:\/\//, '')} (${p.ok ? `${p.jumlah} dokumen` : p.error})`).join('<br>');
    L.push(`| ${s.nama} | ${labelPrimer(s)} | ${LABEL[s.status] || s.status} | ${rinci}${s.catatan ? `<br>_${s.catatan}_` : ''} |`);
  }
  const gagal = sumber.filter((s) => s.status === 'gagal');
  if (gagal.length) L.push('', `> ⚠ ${gagal.length} sumber gagal diperiksa (${gagal.map((s) => s.nama).join(', ')}). Issue ini tetap dibuat; periksa sumber tersebut manual atau unggah PDF (lihat bawah).`);
  L.push('', `Ringkasan: ${dokumen.length} dokumen dibaca · ${hit('terdaftar')} sudah terdaftar · ${hit('tidak-relevan')} tidak terkait pajak · ${hit('ditriase')} sudah ditriase · **${kand.length} kandidat baru**.`, '', '### Kandidat dokumen baru (belum terverifikasi)', '');
  if (!kand.length) L.push('_Tidak ada kandidat baru yang terbaca. Ini TIDAK membuktikan tidak ada regulasi baru: hanya sumber yang terbaca di atas yang diperiksa._');
  for (const d of kand) {
    L.push(`- [ ] **${d.identitas || '(nomor tidak terbaca)'}** — ${d.judul}`);
    L.push(`  - sumber: [${d.sumber}](${d.url})${d.sumberLain.length ? ` (juga ${d.sumberLain.join(', ')})` : ''} · hash identitas \`${d.hash}\``);
    for (const g of d.dugaan) L.push(`  - ⚠ dugaan dari judul: ${g.aksi === 'cabut' ? 'mencabut' : 'mengubah'} **${g.ref}**${g.terdaftar ? ' (TERDAFTAR di registry — prioritas tinjau)' : ' (belum di registry)'}; baca naskahnya untuk memastikan`);
  }
  L.push('', '### Menindaklanjuti kandidat', '',
    '- Baca naskah resmi; bila relevan, daftarkan di `scripts/regulasi-terpantau.json` (status hukum diisi manusia berdasarkan naskah).',
    '- Bila tidak relevan atau sudah diproses, catat di `scripts/regulasi-kandidat.json` (`status: "ditinjau"` atau `"ditolak"` + `alasan`) agar tidak muncul lagi.',
    '- Sumber tidak terbaca? Simpan PDF di `docs/sumber/` lalu jalankan `node scripts/regulasi-discover.mjs --pdf docs/sumber/<berkas>.pdf --id "PMK 77/2026"`.', '');
  return L.join('\n');
}
