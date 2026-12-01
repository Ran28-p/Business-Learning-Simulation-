// Adapter uji jangkauan: hanya memastikan situs dapat diakses dari runner dan mencatat waktunya. TIDAK membaca daftar dokumen,
// karena struktur halaman sumber ini belum terverifikasi (dan sebagian situs memakai deteksi bot). Isi `periksa` bila parser
// yang benar sudah terbukti; sampai saat itu pemeriksaan manual lewat tautan di Issue.
import { ambil } from './http.mjs';

export function buatAdapterJangkauan({ id, nama, situs, catatan }) {
  return {
    id, nama, situs, kemampuan: 'uji jangkauan saja',
    async periksa(opsi) {
      const r = await ambil(situs, opsi);
      return {
        id, nama, kemampuan: this.kemampuan, items: [],
        percobaan: [{ url: situs, status: r.status, ok: r.ok, ms: r.ms, error: r.error, jumlah: 0, waktu: r.waktu }],
        status: r.ok ? 'terjangkau-tanpa-daftar' : 'gagal',
        catatan: r.ok ? catatan : `${catatan} (situs tidak terjangkau dari runner: ${r.error}).`,
      };
    },
  };
}
