import { wZona, wInstan, wTambahHari, wSelisihHari, wWall } from './waktu.js';
import { hariIni, setelan } from './data.js';
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const hariPendek = (t) => HARI[new Date(t + 'T00:00:00Z').getUTCDay()].slice(0, 3);
export const namaHari = (t) => HARI[new Date(t + 'T00:00:00Z').getUTCDay()];
export const tgl = (t, pendek) => t ? `${+t.slice(8, 10)} ${pendek ? BULAN[+t.slice(5, 7) - 1].slice(0, 3) : BULAN[+t.slice(5, 7) - 1]}${pendek && t.slice(0, 4) === hariIni().slice(0, 4) ? '' : ' ' + t.slice(0, 4)}` : '';
export const tglLengkap = (t) => `${namaHari(t)}, ${tgl(t)}`;
export const jam = (w) => w.slice(11, 16).replace(':', '.');
export const zona = (z) => wZona(z).label;
export function relatif(t) { const n = wSelisihHari(hariIni(), t); return n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : n === -1 ? 'Kemarin' : n > 1 && n < 7 ? namaHari(t) : tgl(t, true); }
export const kecil = (s) => s[0].toLowerCase() + s.slice(1);                 // untuk di tengah kalimat
export const waktuIso = (iso) => { const w = wWall(Date.parse(iso), setelan().Zona); return `${relatif(w.slice(0, 10))}, ${jam(w)}`; };
export const offsetTeks = (m) => m === 0 ? 'Tepat waktu' : m % 10080 === 0 ? `${m / 10080} minggu sebelumnya` : m % 1440 === 0 ? `${m / 1440} hari sebelumnya` : m % 60 === 0 ? `${m / 60} jam sebelumnya` : `${m} menit sebelumnya`;
export function ulangTeks(a) {
  if (!a || !a.frek) return '';
  const n = a.tiap || 1, s = { harian: n > 1 ? `Setiap ${n} hari` : 'Setiap hari', hari_kerja: 'Setiap hari kerja', mingguan: (n > 1 ? `Setiap ${n} minggu` : 'Setiap minggu') + (a.hari?.length ? ' pada ' + [...a.hari].sort((x, y) => (x + 6) % 7 - (y + 6) % 7).map((h) => HARI[h]).join(', ') : ''), bulanan: n > 1 ? `Setiap ${n} bulan` : 'Setiap bulan', tahunan: n > 1 ? `Setiap ${n} tahun` : 'Setiap tahun' }[a.frek];
  return s + (a.sampai ? `, sampai ${tgl(a.sampai, true)}` : '');
}
export const ukuran = (b) => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

/* ---------- arti data tugas, dipakai oleh beberapa halaman */
export const KATEGORI = ['Marine', 'Administrasi', 'Dokumen', 'Pribadi', 'Lainnya'];
export const STATUS = ['Belum Mulai', 'Dikerjakan', 'Menunggu', 'Selesai', 'Dibatalkan'];
export const terbuka = (t) => t.Status !== 'Selesai' && t.Status !== 'Dibatalkan';
export const tenggatMs = (t) => t.Tenggat ? wInstan(`${t.Tenggat}T${t.JamTenggat || setelan().JamTenggatBawaan}`, t.Zona) : Infinity;
export const terlambat = (t) => terbuka(t) && t.Tenggat && tenggatMs(t) < Date.now();
export const tenggatTeks = (t) => t.Tenggat ? relatif(t.Tenggat) + (t.JamTenggat ? `, ${t.JamTenggat.replace(':', '.')} ${zona(t.Zona)}` : '') : '';
export const urutTugas = (a, b) => tenggatMs(a) - tenggatMs(b) || ['Tinggi', 'Sedang', 'Rendah'].indexOf(a.Prioritas) - ['Tinggi', 'Sedang', 'Rendah'].indexOf(b.Prioritas) || (a.DibuatPada < b.DibuatPada ? -1 : 1);
export const isoKeTgl = (iso) => wWall(Date.parse(iso), setelan().Zona).slice(0, 10);
export { wTambahHari };
