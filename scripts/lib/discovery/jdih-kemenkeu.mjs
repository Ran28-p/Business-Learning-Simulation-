// JDIH Kemenkeu — satu-satunya sumber dengan struktur yang terverifikasi: beranda menampilkan tautan /dok/<slug> terbaru dan
// mengumumkan feed publik /feed.json, /rss.xml, /atom.xml. Tiap alamat dicoba terpisah; hasil per alamat dilaporkan.
import { ambil } from './http.mjs';
import { parseFeed, parseDokLinks } from './parse.mjs';

const B = 'https://jdih.kemenkeu.go.id';
const ALAMAT = [
  { url: `${B}/feed.json`, jenis: 'feed' }, { url: `${B}/rss.xml`, jenis: 'feed' }, { url: `${B}/atom.xml`, jenis: 'feed' },
  { url: `${B}/home`, jenis: 'html' },
  { url: `${B}/search?teu=Kementerian+Keuangan&bentuk=Peraturan+Menteri&order=desc`, jenis: 'html' },
];

export default {
  id: 'jdih-kemenkeu', nama: 'JDIH Kemenkeu', situs: `${B}/`, kemampuan: 'daftar dokumen terbaru',
  async periksa(opsi) {
    const percobaan = [], items = [];
    for (const a of ALAMAT) {
      const r = await ambil(a.url, opsi);
      const baca = r.ok ? (a.jenis === 'feed' ? parseFeed(r.body, a.url) : parseDokLinks(r.body, a.url)) : [];
      percobaan.push({ url: a.url, status: r.status, ok: r.ok, ms: r.ms, error: r.error, jumlah: baca.length, waktu: r.waktu });
      items.push(...baca);
    }
    const terjangkau = percobaan.some((p) => p.ok);
    return {
      id: this.id, nama: this.nama, kemampuan: this.kemampuan, percobaan, items,
      status: !terjangkau ? 'gagal' : items.length ? 'ok' : 'terjangkau-tanpa-daftar',
      catatan: terjangkau && !items.length ? 'Situs terjangkau tetapi tidak ada daftar dokumen yang terbaca (halaman mungkin dirender di sisi klien atau strukturnya berubah). Periksa manual.' : '',
    };
  },
};
