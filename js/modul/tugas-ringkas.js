/* Aksi kecil pada tugas yang dipakai dasbor. */
import * as D from '../inti/data.js';
import { pesan } from '../inti/ui.js';
export function ubahStatus(id) {
  const t = D.ambil('Tugas', id), lama = { Status: t.Status, SelesaiPada: t.SelesaiPada }, selesai = t.Status !== 'Selesai';
  D.ubah('Tugas', id, { Status: selesai ? 'Selesai' : 'Belum Mulai', SelesaiPada: selesai ? new Date().toISOString() : '' });
  if (selesai) pesan('Tugas selesai.', { aksi: { label: 'Urungkan', fn: () => D.ubah('Tugas', id, lama) } });
}
