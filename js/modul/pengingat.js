/* Modul Reminders: pengingat sekali atau berulang, tunda, dan tandai selesai. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, laci, pesan, menu, bidang, area, saklar, pilihZona, bidangOffset, pasangOffset, bacaOffset, bidangUlang, pasangUlang, bacaUlang, salahIsi, kosong, kepalaHal, zonaBawaan } from '../inti/ui.js';
import { jam, zona, relatif, ulangTeks, offsetTeks, kecil } from '../inti/format.js';
import { wKejadian, wBerikut, wTambahHari, wTambahMenit, wInstan, wWall, wCocok } from '../inti/waktu.js';
import { daftarBuka, daftarJadwal, daftarCari, daftarTambah, daftarPerhatian, bukaData } from '../inti/layanan.js';
import { bukaRiwayat, pilihWaktu } from '../inti/bersama.js';

/* Keadaan: lalu = kejadian terakhir yang sudah lewat dan belum ditandai, depan = kejadian berikutnya. */
function keadaan(p) {
  if (!p.Aktif) return { lalu: '', depan: '' };
  const kini = wWall(Date.now(), p.Zona), jauh = p.AturanUlang.frek === 'tahunan' ? 400 : 62;
  const lewat = p.AturanUlang.frek ? wKejadian(p.Waktu, p.AturanUlang, wTambahHari(kini.slice(0, 10), -jauh), kini.slice(0, 10)).filter((w) => w <= kini).pop() || '' : p.Waktu <= kini ? p.Waktu : '';
  const depan = p.AturanUlang.frek ? wBerikut(p.Waktu, p.AturanUlang, p.SelesaiSampai > kini ? p.SelesaiSampai : kini) : p.Waktu > kini && !(p.SelesaiSampai >= p.Waktu) ? p.Waktu : '';
  return { lalu: lewat > (p.SelesaiSampai || '') ? lewat : '', depan };
}
function selesai(p) { const k = keadaan(p), w = k.lalu || k.depan, lama = p.SelesaiSampai; if (!w) return; D.ubah('Pengingat', p.ID, { SelesaiSampai: w }); pesan(p.AturanUlang.frek ? 'Kejadian ini ditandai selesai.' : 'Pengingat selesai.', { aksi: { label: 'Urungkan', fn: () => D.ubah('Pengingat', p.ID, { SelesaiSampai: lama }) } }); }
async function tunda(p) {
  const w = await pilihWaktu('Tunda pengingat'); if (!w) return; const z = zonaBawaan();
  if (p.AturanUlang.frek) { const k = keadaan(p); D.ubah('Pengingat', p.ID, { SelesaiSampai: k.lalu || k.depan }); D.tambah('Pengingat', { ...bawaan(), Judul: p.Judul, Keterangan: p.Keterangan, Waktu: w, Zona: z, SumberJenis: p.SumberJenis, SumberID: p.SumberID }); }
  else D.ubah('Pengingat', p.ID, { Waktu: w, Zona: z, SelesaiSampai: '' });
  pesan(`Ditunda ke ${kecil(relatif(w.slice(0, 10)))}, ${jam(w)}.`);
}
const waktuTeks = (w, z) => `${relatif(w.slice(0, 10))}, ${jam(w)} ${zona(z)}`;
function baris({ p, k }, usai) {
  const w = k.lalu || k.depan || p.SelesaiSampai || p.Waktu;
  return html`<li class="ingat ${usai ? 'selesai' : ''}"><button type="button" class="cek" role="checkbox" aria-checked="${usai ? 'true' : 'false'}" ${usai ? html`disabled` : ''} data-ok="${p.ID}" aria-label="Tandai selesai: ${p.Judul}">${ikon('centang')}</button><div class="inti" role="button" tabindex="0" data-buka="Pengingat:${p.ID}"><b>${p.Judul}</b><small><span class="${k.lalu ? 'merah' : ''}">${ikon('jam')}${waktuTeks(w, p.Zona)}</span>${p.AturanUlang.frek ? html`<span>${ikon('ulang')}${ulangTeks(p.AturanUlang)}</span>` : ''}${p.Offset.length ? html`<span>${p.Offset.map(offsetTeks).join(', ')}</span>` : ''}</small></div>${usai ? '' : html`<button type="button" class="bt kecil" data-tunda="${p.ID}">${ikon('tunda')}<span>Tunda</span></button>`}</li>`;
}
function gambar() {
  const s = D.semua('Pengingat').map((p) => ({ p, k: keadaan(p) })), h = D.hariIni(), urut = (a, b) => wInstan(a.k.lalu || a.k.depan, a.p.Zona) - wInstan(b.k.lalu || b.k.depan, b.p.Zona);
  const lalu = s.filter((x) => x.k.lalu).sort(urut), depan = s.filter((x) => !x.k.lalu && x.k.depan).sort(urut), usai = s.filter((x) => !x.k.lalu && !x.k.depan).sort((a, b) => a.p.DiubahPada < b.p.DiubahPada ? 1 : -1).slice(0, 20);
  const g = [['Sudah waktunya', lalu], ['Hari ini', depan.filter((x) => x.k.depan.slice(0, 10) === h)], ['Mendatang', depan.filter((x) => x.k.depan.slice(0, 10) !== h)]].filter((x) => x[1].length);
  return html`${kepalaHal('Reminders', 'Notifikasi dikirim ke HP lewat Google Calendar', html`<button class="bt utama lebar" type="button" data-tambah="pengingat">${ikon('tambah')}Tambah Pengingat</button>`)}
${g.length ? g.map(([n, d]) => html`<section class="kel"><h3 class="${n === 'Sudah waktunya' ? 'merah' : ''}">${n}<span>${d.length}</span></h3><ul class="kartu rapat">${d.map((x) => baris(x))}</ul></section>`) : html`<div class="kartu">${kosong('pengingat', 'Belum ada pengingat aktif', 'Buat pengingat sekali saja atau berulang, misalnya Noon Report setiap hari.', html`<button class="bt utama" type="button" data-tambah="pengingat">${ikon('tambah')}Tambah pengingat</button>`)}</div>`}
${usai.length ? html`<details class="kel"><summary>Selesai dan nonaktif (${usai.length})</summary><ul class="kartu rapat">${usai.map((x) => baris(x, true))}</ul></details>` : ''}`;
}
function pasang(el) { el.addEventListener('click', (e) => { const a = e.target.closest('[data-ok]'), b = e.target.closest('[data-tunda]'); if (a) selesai(D.ambil('Pengingat', a.dataset.ok)); if (b) tunda(D.ambil('Pengingat', b.dataset.tunda)); }); }

const bawaan = () => ({ Judul: '', Keterangan: '', Waktu: wTambahMenit(D.kini().slice(0, 14) + '00', 60), Zona: zonaBawaan(), Offset: [], AturanUlang: {}, Aktif: true, SelesaiSampai: '', SumberJenis: '', SumberID: '' });
function bukaPengingat(id, awal = {}) {
  const p = id ? D.ambil('Pengingat', id) : { ...bawaan(), ...awal }; if (!p) return;
  laci({ judul: id ? 'Detail pengingat' : 'Pengingat baru', jaga: true, isi: html`${bidang('Judul', 'Ingatkan tentang', p.Judul, { wajib: true, kelas: 'penuh judul', contoh: 'Misalnya: Kirim Noon Report' })}<div class="baris3">${bidang('tg', 'Tanggal', p.Waktu.slice(0, 10), { jenis: 'date' })}${bidang('jm', 'Jam', p.Waktu.slice(11), { jenis: 'time' })}${pilihZona(p.Zona)}</div>${bidangUlang(p.AturanUlang)}<div class="blok"><h3>Ingatkan juga sebelumnya</h3>${bidangOffset(p.Offset, 4)}</div>${area('Keterangan', 'Keterangan', p.Keterangan, 2)}${saklar('Aktif', 'Pengingat aktif', p.Aktif)}${p.SumberID ? html`<button type="button" class="bt kecil" data-sumber>${ikon('tautan')}Buka ${p.SumberJenis.toLowerCase()} terkait</button>` : ''}`,
  kaki: html`${id ? html`<button type="button" class="bt ikon" data-lagi aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="button" class="bt" data-tutup2>Batal</button><button type="submit" class="bt utama">Simpan</button>`,
  pasang: (d, tutup, f) => {
    pasangOffset(d); pasangUlang(d); const E = f.elements; $('[data-tutup2]', d).onclick = () => $('[data-tutup]', d).click();
    const s = $('[data-sumber]', d); if (s) s.onclick = () => { tutup(); bukaData(p.SumberJenis, p.SumberID); };
    if (id) $('[data-lagi]', d).onclick = (e) => menu(e.currentTarget, [{ label: 'Tunda', ikon: 'tunda', fn: () => { tutup(); tunda(p); } }, { label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => bukaRiwayat('Pengingat', id, tutup) }, { label: 'Hapus', ikon: 'hapus', bahaya: true, fn: () => { tutup(); D.hapus('Pengingat', id); pesan('Pengingat dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Pengingat', id) } }); } }]);
    f.addEventListener('submit', () => {
      if (!E.Judul.value.trim()) return salahIsi(f, 'Judul', 'Isi hal yang ingin diingatkan.'); if (!E.tg.value) return salahIsi(f, 'tg', 'Pilih tanggal.'); if (!E.jm.value) return salahIsi(f, 'jm', 'Pilih jam.');
      const v = { Judul: E.Judul.value.trim(), Waktu: `${E.tg.value}T${E.jm.value}`, Zona: E.Zona.value, AturanUlang: bacaUlang(f), Offset: bacaOffset(f), Keterangan: E.Keterangan.value, Aktif: E.Aktif.checked };
      const jadwalBaru = v.Waktu !== p.Waktu || v.Zona !== p.Zona || JSON.stringify(v.AturanUlang) !== JSON.stringify(p.AturanUlang);
      if (!v.AturanUlang.frek && (jadwalBaru || !id) && v.Aktif && wInstan(v.Waktu, v.Zona) < Date.now()) return salahIsi(f, 'jm', 'Waktu ini sudah lewat. Pilih waktu yang akan datang.');
      if (jadwalBaru) v.SelesaiSampai = v.AturanUlang.frek && v.Waktu < wWall(Date.now(), v.Zona) ? wWall(Date.now(), v.Zona) : '';
      id ? D.ubah('Pengingat', id, v) : D.tambah('Pengingat', { ...p, ...v }); tutup(true); pesan(id ? 'Perubahan disimpan.' : 'Pengingat dibuat.');
    }); if (!id) E.Judul.focus();
  } });
}
export default {
  skema: { Pengingat: { awalan: 'PGT', kalender: true, bawaan } },
  halaman: [{ id: 'pengingat', menu: 'Reminders', judul: 'Reminders', ikon: 'pengingat', grup: 'utama', urut: 40, warna: 'emas', gambar, pasang }],
  siap() {
    daftarBuka('Pengingat', bukaPengingat);
    daftarTambah({ id: 'pengingat', modul: 'pengingat', urut: 3, label: 'Pengingat', ikon: 'pengingat', fn: () => bukaPengingat(null) });
    daftarCari((q) => D.semua('Pengingat').filter((p) => `${p.Judul} ${p.Keterangan}`.toLowerCase().includes(q)).map((p) => ({ ent: 'Pengingat', id: p.ID, judul: p.Judul, ket: waktuTeks(p.Waktu, p.Zona), ikon: 'pengingat' })));
    daftarPerhatian(() => D.semua('Pengingat').map((p) => ({ p, k: keadaan(p) })).filter((x) => x.k.lalu).map(({ p, k }) => ({ kunci: p.ID + k.lalu, ent: 'Pengingat', id: p.ID, judul: p.Judul, ms: wInstan(k.lalu, p.Zona), ket: waktuTeks(k.lalu, p.Zona), ikon: 'pengingat' })));
    daftarJadwal((h) => D.semua('Pengingat').filter((p) => p.Aktif && (p.AturanUlang.frek ? wCocok(h, p.Waktu.slice(0, 10), p.AturanUlang) : p.Waktu.slice(0, 10) === h)).map((p) => ({ ent: 'Pengingat', id: p.ID, judul: p.Judul, jenis: 'pengingat', mulai: p.Waktu.slice(11), akhir: '', zona: p.Zona, selesai: !!p.SelesaiSampai && p.SelesaiSampai >= h + p.Waktu.slice(10) })));
  }
};
