/* Dashboard: ringkasan tugas, agenda, dan produktivitas minggu ini. */
import { html, ikon, ikon3d } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, kosong } from '../inti/ui.js';
import { terbuka, terlambat, urutTugas, tglLengkap, tgl, hariPendek, isoKeTgl, zona, BULAN, relatif, tenggatTeks, kecil } from '../inti/format.js';
import { wTambahHari, wSenin } from '../inti/waktu.js';
import { jadwalHari, pilihanTambah } from '../inti/layanan.js';
import { donat, legenda, pasangGaris, legendaSeri } from '../inti/grafik.js';
import { ubahStatus } from './tugas-ringkas.js';

const SERI = [{ nama: 'Selesai', warna: '--baik' }, { nama: 'Dibuat', warna: '--g1' }];
const agendaDepan = () => { const h = D.hariIni(), k = D.kini().slice(11), r = []; for (let i = 0; i < 21 && r.length < 5; i++) { const t = wTambahHari(h, i); jadwalHari(t).filter((x) => x.jenis === 'agenda' && (i || !x.akhir || x.akhir > k)).forEach((x) => r.push({ ...x, tgl: t })); } return r.slice(0, 4); };
function gambar() {
  const h = D.hariIni(), jam = +D.kini().slice(11, 13), sapa = jam < 11 ? 'Pagi' : jam < 15 ? 'Siang' : jam < 19 ? 'Sore' : 'Malam', semua = D.semua('Tugas').filter((t) => t.Status !== 'Dibatalkan');
  const n = { total: semua.length, kerja: semua.filter((t) => t.Status === 'Dikerjakan').length, selesai: semua.filter((t) => t.Status === 'Selesai').length, lambat: semua.filter(terlambat).length };
  const hari = semua.filter((t) => terbuka(t) && (terlambat(t) || t.Tenggat === h || t.TanggalRencana === h)).sort(urutTugas), beres = semua.filter((t) => t.Status === 'Selesai' && t.SelesaiPada && isoKeTgl(t.SelesaiPada) === h);
  const s = wSenin(h), mg = semua.filter((t) => (t.SelesaiPada && isoKeTgl(t.SelesaiPada) >= s) || (terbuka(t) && t.Tenggat && t.Tenggat <= wTambahHari(s, 6))), m = { selesai: mg.filter((t) => t.Status === 'Selesai').length, lambat: mg.filter(terlambat).length, kerja: mg.filter((t) => t.Status === 'Dikerjakan' && !terlambat(t)).length };
  const bagian = [{ nama: 'Selesai', n: m.selesai, warna: '--baik' }, { nama: 'Dikerjakan', n: m.kerja, warna: '--g2' }, { nama: 'Belum selesai', n: mg.length - m.selesai - m.lambat - m.kerja, warna: '--g1' }, { nama: 'Terlambat', n: m.lambat, warna: '--buruk' }], ag = agendaDepan(), nama = (D.saya().Nama || '').split(' ')[0];
  const kpi = (i, w, l, v, ke) => html`<a class="kartu kpi" href="#${ke}">${ikon3d(i, w)}<span>${l}<b>${v}</b></span></a>`;
  return html`<section class="kepala"><div><p>Selamat ${sapa}${nama ? `, ${nama}` : ''}</p><h2>${n.lambat ? `${n.lambat} tugas melewati tenggat` : hari.length ? `${hari.length} tugas untuk hari ini` : 'Hari ini bebas tugas'}</h2><span>${tglLengkap(h)}</span></div></section>
<div class="kpis">${kpi('tugas', 'biru', 'Total Tasks', n.total, 'tugas')}${kpi('jam', 'emas', 'In Progress', n.kerja, 'tugas')}${kpi('centang', 'hijau', 'Completed', n.selesai, 'laporan')}${kpi('peringatan', 'merah', 'Overdue', n.lambat, 'tugas')}</div>
<div class="dasbor"><section class="kartu d-tugas"><header><h3>Task Hari Ini</h3><button class="bt utama kecil" type="button" data-tambah="tugas">${ikon('tambah')}Tambah Task</button></header>${hari.length || beres.length ? html`<ul>${[...hari.slice(0, 6), ...beres.slice(0, Math.max(0, 6 - hari.length))].map(ringkas)}</ul>${hari.length > 6 ? html`<a class="semua" href="#tugas">Lihat ${hari.length - 6} tugas lainnya</a>` : ''}` : kosong('centang', 'Tidak ada tugas hari ini', 'Rencanakan pekerjaan berikutnya di Planner.')}</section>
<section class="kartu d-donat"><header><h3>Produktivitas Minggu Ini</h3></header>${mg.length ? html`<div class="dd">${donat(bagian, Math.round(m.selesai / mg.length * 100) + '%', 'selesai')}${legenda(bagian)}</div>` : kosong('laporan', 'Belum ada data minggu ini', 'Grafik muncul setelah ada tugas dengan tenggat minggu ini.')}</section>
<section class="kartu d-agenda"><header><h3>Agenda Mendatang</h3><a href="#planner">Lihat Semua</a></header>${ag.length ? html`<ul class="agenda">${ag.map((x) => html`<li role="button" tabindex="0" data-buka="${x.ent}:${x.id}"><time><b>${x.tgl.slice(8)}</b>${BULAN[+x.tgl.slice(5, 7) - 1].slice(0, 3)}</time><span><b>${x.judul}</b>${x.lokasi ? html`<small>${x.lokasi}</small>` : ''}<small class="emas">${x.mulai ? `${x.mulai.replace(':', '.')} ${zona(x.zona)}` : 'Sehari penuh'}</small></span></li>`)}</ul>` : kosong('planner', 'Belum ada agenda', 'Agenda tiga minggu ke depan tampil di sini.')}</section>
<section class="kartu d-cepat"><header><h3>Quick Access</h3></header><div class="ubin">${pilihanTambah().map((p) => html`<button type="button" data-tambah="${p.id}">${ikon3d(p.ikon, { tugas: 'biru', agenda: 'merah', pengingat: 'emas', catatan: 'hijau', surat: 'emas' }[p.id] || 'biru')}<span>${p.label} baru</span></button>`)}</div></section>
<section class="kartu d-garis"><header><h3>Aktivitas 7 Hari</h3>${legendaSeri(SERI)}</header><div class="plot" id="g-aktif"></div></section></div>`;
}
const ringkas = (t) => { const s = t.Status === 'Selesai', l = terlambat(t); return html`<li class="rk ${s ? 'selesai' : ''}"><button type="button" class="cek" role="checkbox" aria-checked="${s ? 'true' : 'false'}" data-cek="${t.ID}" aria-label="Tandai selesai: ${t.Judul}">${ikon('centang')}</button><div role="button" tabindex="0" data-buka="Tugas:${t.ID}"><b>${t.Judul}</b>${t.Tenggat && !s ? html`<small class="${l ? 'merah' : ''}">${l ? 'Terlambat, ' : ''}${l ? kecil(relatif(t.Tenggat)) : tenggatTeks(t)}</small>` : ''}</div>${s ? html`<span class="lencana ok">Selesai</span>` : t.Status === 'Dikerjakan' ? html`<span class="lencana kerja">Dikerjakan</span>` : html`<span class="lencana p-${t.Prioritas}">${t.Prioritas}</span>`}</li>`; };
function pasang(el) {
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-cek]'); if (b) ubahStatus(b.dataset.cek); });
  const h = D.hariIni(), t = D.semua('Tugas'), p = $('#g-aktif', el); if (!p) return;
  pasangGaris(p, Array.from({ length: 7 }, (_, i) => { const x = wTambahHari(h, i - 6); return { label: hariPendek(x), judul: tgl(x), a: t.filter((y) => y.SelesaiPada && isoKeTgl(y.SelesaiPada) === x).length, b: t.filter((y) => isoKeTgl(y.DibuatPada) === x).length }; }), SERI, 'batang');
}
export default { halaman: [{ id: 'dasbor', menu: 'Dashboard', judul: 'Dashboard', ikon: 'dasbor', grup: 'utama', urut: 10, gambar, pasang }] };
