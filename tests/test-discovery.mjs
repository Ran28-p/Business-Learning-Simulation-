// Test discovery regulasi (Fase 3): parser, identitas, dedup, klasifikasi, laporan, kegagalan sumber, CLI. Tanpa jaringan.
//   node tests/test-discovery.mjs
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildIndex } from '../scripts/lib/regulasi.mjs';
import { parseFeed, parseDokLinks } from '../scripts/lib/discovery/parse.mjs';
import { ambil } from '../scripts/lib/discovery/http.mjs';
import jdih from '../scripts/lib/discovery/jdih-kemenkeu.mjs';
import bpk from '../scripts/lib/discovery/bpk.mjs';
import { identitasDariJudul, dugaanMengubah, hashIdentitas, klasifikasi, kumpulkan, buatLaporanSumber, ADAPTERS } from '../scripts/lib/discovery/index.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };

// identitas & dugaan
t(identitasDariJudul('PMK 77 TAHUN 2026 20 Okt 2026 Pajak Pertambahan Nilai') === 'PMK 77/2026', 'identitas PMK "N TAHUN Y"');
t(identitasDariJudul('KEP-239/PJ/2026 08 Okt 2026 Kebijakan Perpajakan') === 'KEP-239/PJ/2026', 'identitas keputusan DJP');
t(identitasDariJudul('PER-11/PJ/2025 judul') === 'PER-11/PJ/2025', 'identitas PER DJP');
t(identitasDariJudul('Judul tanpa nomor') === null, 'tanpa nomor = null');
t(JSON.stringify(dugaanMengubah('Perubahan atas Peraturan Menteri Keuangan Nomor 118 Tahun 2024 tentang Tata Cara')) === '[{"ref":"PMK 118/2024","aksi":"ubah"}]', 'dugaan: perubahan atas PMK');
t(dugaanMengubah('Perubahan Kedua atas Peraturan Pemerintah Nomor 55 Tahun 2022')[0]?.ref === 'PP 55/2022', 'dugaan: perubahan kedua');
t(dugaanMengubah('Pencabutan Peraturan Menteri Keuangan Nomor 242 Tahun 2014')[0]?.aksi === 'cabut', 'dugaan: pencabutan');
t(dugaanMengubah('Standar Biaya Masukan').length === 0, 'tanpa dugaan');
t(hashIdentitas('PMK 1/2026', 'A  b') === hashIdentitas('PMK 1/2026', 'a b') && hashIdentitas('PMK 1/2026', 'a') !== hashIdentitas('PMK 2/2026', 'a'), 'hash identitas stabil terhadap spasi/kapital');

// parser
const rss = '<rss><channel><item><title><![CDATA[PMK 80 TAHUN 2026 Pajak X]]></title><link>https://jdih.kemenkeu.go.id/dok/pmk-80-tahun-2026</link></item></channel></rss>';
const atom = '<feed><entry><title>PMK 81 TAHUN 2026 Pajak Y</title><link href="/dok/pmk-81-tahun-2026"/></entry></feed>';
const jf = JSON.stringify({ items: [{ title: 'PMK 82 TAHUN 2026 Pajak Z', url: 'https://jdih.kemenkeu.go.id/dok/pmk-82-tahun-2026' }] });
t(parseFeed(rss, 'https://jdih.kemenkeu.go.id/rss.xml')[0]?.judul === 'PMK 80 TAHUN 2026 Pajak X', 'parse RSS (CDATA)');
t(parseFeed(atom, 'https://jdih.kemenkeu.go.id/atom.xml')[0]?.url === 'https://jdih.kemenkeu.go.id/dok/pmk-81-tahun-2026', 'parse Atom (href relatif)');
t(parseFeed(jf, 'https://x/')[0]?.judul === 'PMK 82 TAHUN 2026 Pajak Z', 'parse JSON Feed');
t(parseFeed('{bukan json', 'https://x/').length === 0 && parseFeed('', 'https://x/').length === 0, 'feed rusak/kosong = tanpa item, tanpa error');
const html = '<a href="/dok/pmk-77-tahun-2026"><div>PMK 77 TAHUN 2026 20 Okt 2026 <b>Pajak Pertambahan Nilai</b></div></a><a href="https://jdih.kemenkeu.go.id/dok/pmk-77-tahun-2026">dup</a><a href="/dok/pmk-77-tahun-2026/evaluasi">evaluasi</a><a href="/tentang-jdih">x</a>';
const dl = parseDokLinks(html, 'https://jdih.kemenkeu.go.id/home');
t(dl.length === 1 && dl[0].judul === 'PMK 77 TAHUN 2026 20 Okt 2026 Pajak Pertambahan Nilai' && dl[0].url === 'https://jdih.kemenkeu.go.id/dok/pmk-77-tahun-2026', 'parse tautan /dok/: bersihkan tag, dedup, abaikan /evaluasi dan non-dok');

// http: timeout & galat jaringan dilaporkan, tidak melempar
const lambat = (_u, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => { const e = new Error('abort'); e.name = 'AbortError'; rej(e); }));
const r1 = await ambil('https://x/', { fetchFn: lambat, timeoutMs: 30 }); t(!r1.ok && /timeout/.test(r1.error), 'ambil: timeout dilaporkan');
const r2 = await ambil('https://x/', { fetchFn: async () => ({ ok: false, status: 403 }) }); t(!r2.ok && r2.status === 403 && r2.error === 'HTTP 403', 'ambil: HTTP 403 dilaporkan');

// kumpulkan dengan fetch palsu: sebagian sumber gagal, sisanya tetap jalan
const respons = {
  'https://jdih.kemenkeu.go.id/feed.json': { ok: false, status: 404 },
  'https://jdih.kemenkeu.go.id/rss.xml': { ok: true, status: 200, text: rss },
  'https://jdih.kemenkeu.go.id/atom.xml': 'error',
  'https://jdih.kemenkeu.go.id/home': { ok: true, status: 200, text: '<a href="/dok/pmk-80-tahun-2026">PMK 80 TAHUN 2026 Pajak X</a><a href="/dok/pmk-71-tahun-2026">PMK 71 TAHUN 2026 02 Okt 2026 Perubahan atas Peraturan Menteri Keuangan Nomor 118 Tahun 2024 tentang Tata Cara Pembetulan di Bidang Perpajakan</a><a href="/dok/pmk-54-tahun-2026">PMK 54 TAHUN 2026 Standar Biaya Masukan</a><a href="/dok/pmk-131-tahun-2024">PMK 131 TAHUN 2024 Pajak Penghasilan</a>' },
};
const fetchPalsu = async (u) => {
  const r = respons[u];
  if (r === 'error') throw Object.assign(new Error('x'), { cause: { code: 'ECONNRESET' } });
  if (r) return { ok: r.ok, status: r.status, text: async () => r.text || '' };
  if (u.includes('bpk')) return { ok: false, status: 403, text: async () => '' };
  throw Object.assign(new Error('x'), { cause: { code: 'ENOTFOUND' } });
};
const k = await kumpulkan(ADAPTERS, { fetchFn: fetchPalsu });
const st = Object.fromEntries(k.sumber.map((s) => [s.id, s]));
t(st['jdih-kemenkeu'].status === 'ok' && st['jdih-kemenkeu'].items.length >= 4, 'JDIH Kemenkeu ok walau feed.json 404 dan atom.xml error');
t(st['jdih-kemenkeu'].percobaan.length === 5 && st['jdih-kemenkeu'].percobaan.some((p) => p.error === 'HTTP 404') && st['jdih-kemenkeu'].percobaan.some((p) => p.error === 'ECONNRESET'), 'hasil per alamat dicatat dengan penyebab gagal');
t(st.bpk.status === 'gagal' && /403/.test(st.bpk.catatan) && st.jdihn.status === 'gagal', 'BPK 403 dan JDIHN tak terjangkau = gagal, tanpa melempar');
t(st['jdih-kemenkeu'].percobaan.every((p) => typeof p.waktu === 'string'), 'waktu akses tercatat');

// klasifikasi
const regTes = [
  { id: 'PMK 131/2024', judul: 'TER', status: 'berlaku', verifikasi: 'teks-resmi', terakhirDicek: '2026-11', topik: ['SPT'] },
  { id: 'PMK 118/2024', judul: 'Tata cara', status: 'berlaku', verifikasi: 'sumber-sekunder', terakhirDicek: '2026-11', topik: ['SPT'] },
];
const idx = buildIndex(regTes);
const dok = klasifikasi(k.sumber, idx, []);
const by = (id) => dok.find((d) => d.identitas === id);
t(dok.filter((d) => d.identitas === 'PMK 80/2026').length === 1, 'dedup: dokumen sama dari RSS dan HTML jadi satu');
t(by('PMK 131/2024').status === 'terdaftar', 'sudah di registry = terdaftar');
t(by('PMK 54/2026').status === 'tidak-relevan', 'non-pajak = tidak-relevan');
t(by('PMK 80/2026').status === 'kandidat' && by('PMK 71/2026').status === 'kandidat', 'dokumen pajak baru = kandidat');
t(by('PMK 71/2026').dugaan[0]?.terdaftar === 'PMK 118/2024', 'dugaan mengubah regulasi terdaftar ditandai');
const tri = klasifikasi(k.sumber, idx, [{ key: 'id:PMK 80/2026', status: 'ditolak', alasan: 'uji' }]);
t(tri.find((d) => d.identitas === 'PMK 80/2026').status === 'ditriase', 'kandidat yang sudah ditriase tidak muncul lagi');

// laporan
const md = buatLaporanSumber(k, dok);
t(/## Pemeriksaan sumber resmi/.test(md) && /sumber primer resmi pemerintah/.test(md) && /verifikasi dampak ke materi/.test(md), 'laporan: sumber primer dan batas verifikasi dijelaskan');
t(/2 sumber gagal diperiksa \(Database Peraturan BPK, JDIH Nasional\)/.test(md) && /tetap dibuat/.test(md), 'laporan: kegagalan sumber dilaporkan jujur');
t(md.indexOf('PMK 71/2026') < md.indexOf('PMK 80/2026') && /TERDAFTAR di registry — prioritas/.test(md), 'laporan: dugaan atas regulasi terdaftar diprioritaskan');
t(!/status hukum: /i.test(md) && !/\*\*berlaku\*\*/.test(md), 'laporan tidak menetapkan status hukum');
const mdKosong = buatLaporanSumber({ mulai: 'x', sumber: [{ nama: 'A', status: 'gagal', percobaan: [], items: [] }] }, []);
t(/TIDAK membuktikan/.test(mdKosong), 'laporan tanpa kandidat tidak mengklaim "tidak ada regulasi baru"');

// adapter jangkauan tidak membaca daftar
const jb = await bpk.periksa({ fetchFn: async () => ({ ok: true, status: 200, text: async () => '<a href="/dok/x">PMK 1 TAHUN 2026 Pajak</a>' }) });
t(jb.status === 'terjangkau-tanpa-daftar' && jb.items.length === 0, 'adapter uji jangkauan tidak mengarang daftar dokumen');
const jj = await jdih.periksa({ fetchFn: async () => ({ ok: true, status: 200, text: async () => '<html>kosong</html>' }) });
t(jj.status === 'terjangkau-tanpa-daftar' && /Periksa manual/.test(jj.catatan), 'JDIH terjangkau tanpa daftar terbaca dilaporkan');

// CLI: offline tetap exit 0 dan menulis laporan; registry & berkas kandidat tidak berubah; --pdf dedup
const dir = mkdtempSync(join(tmpdir(), 'disc-')), stateF = join(dir, 'state.json'), mdF = join(dir, 'o.md'), jsF = join(dir, 'o.json');
const regAwal = readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8'), kandAwal = readFileSync(join(ROOT, 'scripts/regulasi-kandidat.json'), 'utf8');
const cli = (...a) => spawnSync('node', [join(ROOT, 'scripts/regulasi-discover.mjs'), '--state', stateF, ...a], { encoding: 'utf8' });
const c1 = cli('--offline', '--markdown', mdF, '--json', jsF);
t(c1.status === 0 && existsSync(mdF) && /3 sumber gagal diperiksa/.test(readFileSync(mdF, 'utf8')) && JSON.parse(readFileSync(jsF, 'utf8')).sumber.length === 3, 'CLI offline: exit 0, laporan + JSON ditulis, semua kegagalan dilaporkan');
t(!existsSync(stateF), 'CLI tanpa --simpan tidak menulis berkas kandidat');
const pdf = join(dir, 'a.pdf'); writeFileSync(pdf, 'pdf-palsu');
const c2 = cli('--pdf', pdf, '--id', 'PMK 99/2026'); const c3 = cli('--pdf', pdf);
t(c2.status === 0 && JSON.parse(readFileSync(stateF, 'utf8')).kandidat[0].sha256.length === 64 && /Duplikat/.test(c3.stdout) && JSON.parse(readFileSync(stateF, 'utf8')).kandidat.length === 1, 'CLI --pdf: catat sha256 dan tolak duplikat');
t(cli('--pdf', join(dir, 'tidak-ada.pdf')).status === 2, 'CLI --pdf berkas tidak ada = exit 2');
t(readFileSync(join(ROOT, 'scripts/regulasi-terpantau.json'), 'utf8') === regAwal && readFileSync(join(ROOT, 'scripts/regulasi-kandidat.json'), 'utf8') === kandAwal, 'discovery tidak mengubah registry maupun regulasi-kandidat.json repo');
const kd = JSON.parse(kandAwal); t(kd.versi === 1 && Array.isArray(kd.kandidat), 'regulasi-kandidat.json valid');

console.log(`\ntest-discovery: ${ok} lolos, ${bad} gagal`);
process.exit(bad ? 1 : 0);
