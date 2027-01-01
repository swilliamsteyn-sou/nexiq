/* Klien API. Semua permintaan adalah POST teks biasa, sehingga tidak memicu preflight CORS. */
import { ls } from './simpan.js';
export class Galat extends Error { constructor(kode, pesan) { super(pesan); this.kode = kode; } }
let saatHabis = () => {};
export const pasangHabis = (f) => { saatHabis = f; };
/* Permintaan dapat membawa penanda sinkron, sehingga data terbaru ikut kembali tanpa panggilan kedua. */
let sinkronTitipan = { kirim: () => null, terima: () => {} };
export const pasangSinkron = (o) => { sinkronTitipan = o; };
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

export async function panggil(aksi, isi = {}, { batas = 45000, ulang = 0, segar = false } = {}) {
  const C = window.NEXIQ || {};
  for (let coba = 0; ; coba++) {
    let r;
    try {
      const badan = JSON.stringify({ aksi, isi, token: ls.ambil('token'), ...(segar ? { sinkron: sinkronTitipan.kirim() } : {}) });
      if (C.kirim) r = await C.kirim(badan);                     // dipakai pratinjau dan pengujian
      else {
        const q = await fetch(C.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: badan, redirect: 'follow', credentials: 'omit', signal: AbortSignal.timeout(batas) });
        r = JSON.parse(await q.text());
      }
    } catch { if (coba < ulang) { await jeda(800 * (coba + 1)); continue; } throw new Galat('JARINGAN', 'Tidak dapat terhubung ke server.'); }
    if (r.ok) { if (r.sinkron) await sinkronTitipan.terima(r.sinkron, aksi); return r.data; }
    const g = r.galat || {};
    if (g.kode === 'SIBUK' && coba < 3) { await jeda(900 * (coba + 1)); continue; }
    if (g.kode === 'PERLU_LOGIN') saatHabis(g.pesan);
    throw new Galat(g.kode || 'SERVER', g.pesan || 'Terjadi gangguan di server.');
  }
}
