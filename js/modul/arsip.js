/* My Archives: tugas selesai, catatan yang diarsipkan, dan Sampah 30 hari. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { kosong, pesan, kepalaHal } from '../inti/ui.js';
import { waktuIso, kecil } from '../inti/format.js';
const S = { t: 'selesai', q: '' }, JENIS = { Tugas: ['Tugas', 'tugas'], Agenda: ['Agenda', 'planner'], Pengingat: ['Pengingat', 'pengingat'], Catatan: ['Catatan', 'catatan'], Lampiran: ['Lampiran', 'lampiran'], CRM_Kontak: ['Kontak', 'orang'], Dokumen: ['Draf surat', 'dokumen'], Template: ['Template', 'template'], Kapal: ['Data kapal', 'kapal'], RiwayatHitung: ['Perhitungan', 'riwayat'] };
const sampah = () => Object.keys(JENIS).flatMap((e) => D.terhapus(e).map((r) => ({ e, r, w: r.DihapusPada }))).filter((x) => x.e !== 'Lampiran' || !D.terhapus('Tugas').concat(D.terhapus('Catatan')).some((i) => i.ID === x.r.TautanID)).sort((a, b) => a.w < b.w ? 1 : -1);
function gambar() {
  const isi = { selesai: D.semua('Tugas').filter((t) => t.Status === 'Selesai' || t.Status === 'Dibatalkan').map((r) => ({ e: 'Tugas', r, w: r.SelesaiPada || r.DiubahPada })).sort((a, b) => a.w < b.w ? 1 : -1), catatan: D.semua('Catatan').filter((c) => c.Diarsipkan).map((r) => ({ e: 'Catatan', r, w: r.DiubahPada })), sampah: sampah() };
  const q = S.q.toLowerCase(), d = isi[S.t].filter((x) => !q || (x.r.Judul || x.r.Nama || x.r.Perihal || '').toLowerCase().includes(q)).slice(0, 200), sm = S.t === 'sampah';
  return html`${kepalaHal('My Archives', 'Pekerjaan selesai, catatan lama, dan Sampah 30 hari')}<div class="alat"><div class="seg" role="group">${[['selesai', 'Tugas selesai'], ['catatan', 'Catatan'], ['sampah', 'Sampah']].map(([k, n]) => html`<button type="button" data-t="${k}" aria-pressed="${S.t === k}">${n} (${isi[k].length})</button>`)}</div><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-arsip" value="${S.q}" placeholder="Cari arsip" aria-label="Cari arsip"></label></div>${sm ? html`<p class="redup">Data di Sampah dihapus permanen setelah 30 hari.</p>` : ''}
${d.length ? html`<ul class="kartu rapat arsip">${d.map((x) => html`<li>${ikon(JENIS[x.e][1])}<div class="inti" ${sm ? '' : html`role="button" tabindex="0" data-buka="${x.e}:${x.r.ID}"`}><b>${x.r.Judul || x.r.Nama || x.r.Perihal || 'Tanpa judul'}</b><small><span>${JENIS[x.e][0]}</span><span>${sm ? 'Dihapus' : x.r.Status === 'Dibatalkan' ? 'Dibatalkan' : S.t === 'catatan' ? 'Diubah' : 'Selesai'} ${kecil(waktuIso(x.w))}</span></small></div>${sm ? html`<button type="button" class="bt kecil" data-p="${x.e}:${x.r.ID}">${ikon('pulih')}Pulihkan</button>` : ''}</li>`)}</ul>` : html`<div class="kartu">${kosong(sm ? 'hapus' : 'arsip', sm ? 'Sampah kosong' : 'Arsip masih kosong', sm ? 'Data yang dihapus akan berada di sini selama 30 hari.' : 'Pekerjaan yang selesai dan catatan yang diarsipkan tampil di sini.')}</div>`}`;
}
function pasang(el, ulang) {
  el.addEventListener('input', (e) => { if (e.target.id === 'q-arsip') { S.q = e.target.value; ulang(); } });
  el.addEventListener('click', (e) => { const t = e.target.closest('[data-t]'), p = e.target.closest('[data-p]'); if (t) { S.t = t.dataset.t; ulang(); } if (p) { const [a, i] = p.dataset.p.split(':'); D.pulihkan(a, i); pesan('Data dipulihkan.'); } });
}
export default { halaman: [{ id: 'arsip', menu: 'My Archives', judul: 'My Archives', ikon: 'arsip', grup: 'workspace', urut: 70, gambar, pasang }] };
