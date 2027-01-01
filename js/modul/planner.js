/* Modul Planner & Calendar: susunan hari per jam, minggu, bulan, agenda berulang, dan Google Calendar (baca saja). */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { panggil } from '../inti/api.js';
import { $, laci, pesan, menu, bidang, pilihan, area, saklar, pilihZona, bidangOffset, pasangOffset, bacaOffset, bidangUlang, pasangUlang, bacaUlang, salahIsi, kepalaHal, zonaBawaan } from '../inti/ui.js';
import { KATEGORI, tgl, tglLengkap, namaHari, hariPendek, BULAN, jam, zona, relatif, ulangTeks, terbuka, urutTugas, tenggatTeks, terlambat, kecil } from '../inti/format.js';
import { wKejadian, wSenin, wTambahHari, wTambahMenit, wSelisihHari } from '../inti/waktu.js';
import { daftarBuka, daftarJadwal, daftarCari, daftarTambah, jadwalHari } from '../inti/layanan.js';
import { bukaRiwayat } from '../inti/bersama.js';

const S = { tampil: 'hari', tgl: '', bln: '' }, PX = 58, KIRI = 62, google = { hari: {}, kunci: '', galat: '' };
const menit = (j) => +j.slice(0, 2) * 60 + +j.slice(3, 5), keJam = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/* Bagian sebuah agenda pada tanggal h, termasuk agenda beberapa hari dan berulang. */
function potong(a, h) {
  const d0 = a.Mulai.slice(0, 10), lama = wSelisihHari(d0, a.Selesai.slice(0, 10));
  return wKejadian(a.Mulai, a.AturanUlang, wTambahHari(h, -lama), h, 60).filter((w) => wTambahHari(w.slice(0, 10), lama) >= h).map((w) => {
    const m = w.slice(0, 10) === h, s = wTambahHari(w.slice(0, 10), lama) === h, penuh = a.SehariPenuh || (!m && !s);
    return { mulai: penuh ? '' : m ? a.Mulai.slice(11) : '00:00', akhir: penuh ? '' : s ? a.Selesai.slice(11) : '23:59' };
  }).filter((x) => x.mulai === '' || x.akhir !== '00:00' || x.mulai === '00:00' && lama === 0);
}
const acaraGoogle = (h) => D.setelan().TampilGoogle ? (google.hari[h.slice(0, 7)] || []).flatMap((a) => potong(a, h).map((p) => ({ ent: '', id: a.ID, judul: a.Judul, jenis: 'google', lokasi: a.Lokasi, zona: a.Zona, ...p }))) : [];
const isiHari = (h) => [...jadwalHari(h), ...acaraGoogle(h)].sort((a, b) => (a.mulai || '') < (b.mulai || '') ? -1 : 1);
async function muatGoogle() {
  if (!D.setelan().TampilGoogle || D.saya().Peran !== 'Owner') return;
  const b = S.tgl.slice(0, 7), k = b + D.setelan().Zona; if (google.kunci === k && Date.now() - google.t < 300000) return; google.kunci = k; google.t = Date.now();
  try { const a = await panggil('kalender.google', { dari: wTambahHari(b + '-01', -7), sampai: wTambahHari(b + '-01', 45) }), teks = JSON.stringify(a), beda = teks !== google.teks; google.teks = teks; google.hari = {}; for (const m of [-1, 0, 1]) google.hari[geserBulan(b + '-01', m).slice(0, 7)] = a; google.galat = ''; if (beda) gambarUlang?.(); } catch { google.kunci = ''; google.t = 0; }
}
const geserBulan = (t, n) => { const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 10); };
let gambarUlang = null;

const IK = { agenda: 'planner', rencana: 'tugas', tenggat: 'bendera', pengingat: 'pengingat', google: 'planner' };
const buka = (x) => x.ent ? html`role="button" tabindex="0" data-buka="${x.ent}:${x.id}"` : '';
const keping = (x) => html`<div class="keping j-${x.jenis} ${x.selesai ? 'usai' : ''}" ${buka(x)}>${x.mulai ? html`<time>${jam('T'.padStart(11) + x.mulai)}</time>` : ikon(IK[x.jenis])}<span>${x.judul}</span></div>`;

/* ---------- hari */
function tampilHari() {
  const h = S.tgl, isi = isiHari(h), penuh = isi.filter((x) => !x.mulai), blok = isi.filter((x) => x.mulai).map((x) => { const a = menit(x.mulai), b = x.akhir ? Math.max(a + 25, menit(x.akhir)) : a + 25; return { ...x, a, b }; }).sort((x, y) => x.a - y.a || y.b - x.b);
  // kolom berdampingan untuk acara yang bertumpuk
  let gugus = [], ujung = -1; const tutup = () => { const n = Math.max(0, ...gugus.map((x) => x.k)) + 1; gugus.forEach((x) => { x.n = n; }); gugus = []; };
  blok.forEach((x) => { if (x.a >= ujung) { tutup(); ujung = -1; } const pakai = gugus.filter((y) => y.b > x.a).map((y) => y.k); x.k = 0; while (pakai.includes(x.k)) x.k++; gugus.push(x); ujung = Math.max(ujung, x.b); }); tutup();
  const ini = D.hariIni(), kini = D.kini();
  const buat = D.semua('Tugas').filter((t) => terbuka(t)), lama = buat.filter((t) => t.TanggalRencana && t.TanggalRencana < ini), antre = buat.filter((t) => !t.TanggalRencana || (t.TanggalRencana === h && !t.JamRencana)).sort(urutTugas).slice(0, 12);
  const judul = h === ini ? 'Jadwal Hari Ini' : 'Jadwal ' + namaHari(h), cip = (x) => x.jenis === 'google' ? html`<em>GCal • Hanya Baca</em>` : x.jenis === 'rencana' && D.ambil('Tugas', x.id)?.Prioritas === 'Tinggi' ? html`<em class="p-Tinggi">Prioritas Tinggi</em>` : x.kategori ? html`<em>${x.kategori}</em>` : '';
  const rentang = (x) => `${x.mulai.replace(':', '.')}${x.akhir ? ' - ' + x.akhir.replace(':', '.') : ''} ${zona(x.zona)}`;
  return html`<div class="hari"><section class="kartu jadwal"><header><h3>${ikon('jam')}${judul} - ${tgl(h, true)}</h3><span class="redup">${isi.length} acara</span></header>${penuh.length ? html`<div class="penuh-hari">${penuh.map(keping)}</div>` : ''}
<div class="jam-gulir" data-gulir="jam" tabindex="0" aria-label="Jadwal per jam"><div class="jam-isi" style="height:${24 * PX}px">${Array.from({ length: 24 }, (_, i) => html`<div class="jm" style="top:${i * PX}px"><span>${String(i).padStart(2, '0')}.00</span><button type="button" data-jam="${keJam(i * 60)}" aria-label="Tambah agenda pukul ${i}.00"></button></div>`)}
${blok.map((x) => html`<div class="bl j-${x.jenis} ${x.selesai ? 'usai' : ''} ${x.b - x.a < 50 ? 'pendek' : ''}" ${buka(x)} ${x.jenis === 'rencana' ? html`draggable="true" data-id="${x.id}"` : ''} style="top:${x.a / 60 * PX}px;height:${(x.b - x.a) / 60 * PX - 3}px;left:calc(${KIRI}px + (100% - ${KIRI + 8}px) * ${x.k / x.n});width:calc((100% - ${KIRI + 8}px) / ${x.n} - 4px)"><div><b>${x.judul}</b><small>${rentang(x)}${x.lokasi ? ' • ' + x.lokasi : ''}</small></div>${x.n < 3 ? cip(x) : ''}</div>`)}
${h === ini ? html`<div class="sekarang" style="top:${menit(kini.slice(11)) / 60 * PX}px"><span>${jam(kini)}</span></div>` : ''}</div></div></section>
<section class="hp-hari"><header><h3>${judul} (${tgl(h, true)})</h3><span class="redup">${isi.length} acara</span></header>${isi.length ? html`<ul>${isi.map((x) => html`<li class="kartu j-${x.jenis} ${x.selesai ? 'usai' : ''}" ${buka(x)}><small>${ikon(x.mulai ? 'jam' : IK[x.jenis])}${x.mulai ? rentang(x) : x.ket || 'Sehari penuh'}</small>${cip(x)}<b>${x.judul}</b>${x.lokasi ? html`<small>${ikon('lokasi')}${x.lokasi}</small>` : ''}</li>`)}</ul>` : html`<p class="kartu kosong">Belum ada jadwal pada hari ini.</p>`}</section>
<aside>${miniBulan()}<section class="kartu susun"><header><h3>Tugas Belum Terjadwal</h3><span class="lencana">${antre.length} tugas</span></header>${antre.length ? html`<ul>${antre.map((t) => html`<li draggable="true" data-id="${t.ID}">${ikon('geser', 'pegang')}<div class="isi-t"><div role="button" tabindex="0" data-buka="Tugas:${t.ID}"><b>${t.Judul}</b></div><div class="bawah-t"><span class="lencana p-${t.Prioritas}">${t.Prioritas}</span><small class="${terlambat(t) ? 'merah' : ''}">${t.Tenggat ? tgl(t.Tenggat, true) : t.Kategori}</small><button type="button" class="tt" data-besok="${t.ID}">Bawa ke Besok</button><button type="button" class="tt" data-atur="${t.ID}" aria-label="Jadwalkan ${t.Judul}" title="Jadwalkan">${ikon('jam')}</button></div></div></li>`)}</ul>` : html`<p class="redup">Semua tugas aktif sudah punya jadwal.</p>`}</section>
${lama.length ? html`<section class="kartu susun"><header><h3>Belum selesai dari hari sebelumnya</h3></header><ul class="polos-t">${lama.slice(0, 8).map((t) => html`<li><div role="button" tabindex="0" data-buka="Tugas:${t.ID}"><b>${t.Judul}</b><small>Direncanakan ${kecil(relatif(t.TanggalRencana))}</small></div></li>`)}</ul><button type="button" class="bt utama lebar" data-bawa>Bawa ${lama.length} tugas ke ${h > ini ? kecil(relatif(h)) : 'hari ini'}</button></section>` : ''}
${depan(h)}</aside></div>`;
}
/* Kalender kecil dengan titik pada tanggal yang berisi acara. */
function miniBulan() {
  const b = S.bln || S.tgl.slice(0, 7), s = wSenin(b + '-01'), ini = D.hariIni(), n = wSelisihHari(s, geserBulan(b + '-01', 1)) > 35 ? 42 : 35;
  return html`<section class="kartu mini-bln"><header><h3>${BULAN[+b.slice(5, 7) - 1]} ${b.slice(0, 4)}</h3><div><button type="button" class="bt ikon" data-bln="-1" aria-label="Bulan sebelumnya">${ikon('kiri')}</button><button type="button" class="bt ikon" data-bln="1" aria-label="Bulan berikutnya">${ikon('kanan')}</button></div></header><div class="mb">${Array.from({ length: 7 }, (_, i) => html`<span>${hariPendek(wTambahHari(s, i))}</span>`)}${Array.from({ length: n }, (_, i) => { const h = wTambahHari(s, i), x = isiHari(h); return html`<button type="button" data-hari="${h}" class="${h.slice(0, 7) !== b ? 'luar' : ''} ${h === ini ? 'ini' : ''}" aria-pressed="${h === S.tgl}" aria-label="${tglLengkap(h)}, ${x.length} acara">${+h.slice(8)}${x.length ? html`<i class="j-${x[0].jenis}"></i>` : ''}</button>`; })}</div></section>`;
}
function depan(h) {
  const r = []; for (let i = 1; i < 15 && r.length < 3; i++) { const t = wTambahHari(h, i); isiHari(t).filter((x) => x.jenis === 'agenda' || x.jenis === 'google').forEach((x) => r.push({ ...x, tgl: t })); }
  return r.length ? html`<section class="kartu susun"><header><h3>Agenda Mendatang</h3></header><ul class="agenda">${r.slice(0, 3).map((x) => html`<li ${buka(x)}><time><b>${x.tgl.slice(8)}</b>${BULAN[+x.tgl.slice(5, 7) - 1].slice(0, 3)}</time><span><b>${x.judul}</b><small>${[x.lokasi, x.mulai ? `${x.mulai.replace(':', '.')} ${zona(x.zona)}` : 'Sehari penuh'].filter(Boolean).join(', ')}</small></span></li>`)}</ul></section>` : '';
}
function pitaMinggu() { const s = wSenin(S.tgl); return html`<div class="pita-mg">${Array.from({ length: 7 }, (_, i) => { const h = wTambahHari(s, i), x = isiHari(h); return html`<button type="button" data-hari="${h}" aria-pressed="${h === S.tgl}" aria-label="${tglLengkap(h)}, ${x.length} acara"><small>${hariPendek(h)}</small><b>${h.slice(8)}</b><i class="${x.length ? 'j-' + x[0].jenis : ''}"></i></button>`; })}</div>`; }
/* ---------- minggu dan bulan */
function tampilMinggu() {
  const s = wSenin(S.tgl), ini = D.hariIni();
  return html`<div class="minggu">${Array.from({ length: 7 }, (_, i) => { const h = wTambahHari(s, i), x = isiHari(h); return html`<section class="kartu ${h === ini ? 'ini' : ''}"><button type="button" class="kh" data-tgl="${h}"><span>${namaHari(h)}</span><b>${+h.slice(8)}</b></button><div>${x.length ? x.map(keping) : html`<span class="redup kecil">Kosong</span>`}</div></section>`; })}</div>`;
}
function tampilBulan() {
  const b = S.tgl.slice(0, 7), s = wSenin(b + '-01'), ini = D.hariIni(), n = wSelisihHari(s, geserBulan(b + '-01', 1)) > 35 ? 42 : 35;
  return html`<div class="kartu bulan"><div class="bh">${Array.from({ length: 7 }, (_, i) => html`<span>${hariPendek(wTambahHari(s, i))}</span>`)}</div><div class="bg">${Array.from({ length: n }, (_, i) => { const h = wTambahHari(s, i), x = isiHari(h); return html`<div class="${h.slice(0, 7) !== b ? 'luar' : ''} ${h === ini ? 'ini' : ''}"><button type="button" data-tgl="${h}" aria-label="${tglLengkap(h)}, ${x.length} acara"><span>${+h.slice(8)}</span></button><div class="bi">${x.slice(0, 3).map(keping)}${x.length > 3 ? html`<small>+${x.length - 3} lagi</small>` : ''}</div><div class="titik">${x.slice(0, 4).map((y) => html`<i class="j-${y.jenis}"></i>`)}</div></div>`; })}</div></div>`;
}
function gambar() {
  if (!S.tgl) S.tgl = D.hariIni();
  const s = wSenin(S.tgl), judul = S.tampil === 'hari' ? tglLengkap(S.tgl) : S.tampil === 'minggu' ? `${tgl(s, true).replace(/ \d{4}$/, '')} - ${tgl(wTambahHari(s, 6), true).replace(/ \d{4}$/, '')} ${wTambahHari(s, 6).slice(0, 4)}` : `${BULAN[+S.tgl.slice(5, 7) - 1]} ${S.tgl.slice(0, 4)}`;
  return html`${kepalaHal('Planner & Calendar', 'Susun jadwal harian per jam dan pantau agenda maritim Anda')}<div class="alat planner-alat"><div class="seg" role="group" aria-label="Tampilan">${[['hari', 'Hari'], ['minggu', 'Minggu'], ['bulan', 'Bulan']].map(([k, n]) => html`<button type="button" data-tampil="${k}" aria-pressed="${S.tampil === k}">${n}</button>`)}</div><div class="geser"><button class="bt ikon" type="button" data-geser="-1" aria-label="Sebelumnya">${ikon('kiri')}</button><button class="bt" type="button" data-geser="0">Hari Ini</button><span>${judul}</span><button class="bt ikon" type="button" data-geser="1" aria-label="Berikutnya">${ikon('kanan')}</button></div><button class="bt utama lebar" type="button" data-agenda>${ikon('tambah')}Tambah Agenda</button></div>
${S.tampil === 'hari' ? pitaMinggu() : ''}${S.tampil === 'hari' ? tampilHari() : S.tampil === 'minggu' ? tampilMinggu() : tampilBulan()}
<div class="kunci">${[['agenda', 'Agenda'], ['rencana', 'Rencana tugas'], ['tenggat', 'Tenggat'], ['pengingat', 'Pengingat'], ['google', 'Google Calendar']].map(([k, n]) => k === 'google' && !D.setelan().TampilGoogle ? '' : html`<span><i class="j-${k}"></i>${n}</span>`)}</div>`;
}
const jadwalkan = (id, j) => { D.ubah('Tugas', id, { TanggalRencana: S.tgl, JamRencana: j }); pesan(`Dijadwalkan pukul ${j.replace(':', '.')}.`); };
let posisi = '';
function pasang(el, ulang, baru) {
  gambarUlang = ulang; muatGoogle();
  const g = $('.jam-gulir', el), k = S.tgl + S.tampil; if (g && (baru || posisi !== k)) g.scrollTop = (S.tgl === D.hariIni() ? Math.max(0, menit(D.kini().slice(11)) - 120) : 420) / 60 * PX; posisi = k;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.geser || d.tampil || d.hari || d.tgl) S.bln = '';
    if (d.hari) { S.tgl = d.hari; ulang(); } if (d.bln) { S.bln = geserBulan((S.bln || S.tgl.slice(0, 7)) + '-01', +d.bln).slice(0, 7); ulang(); }
    if (d.besok) { const t = D.ambil('Tugas', d.besok), sb = { TanggalRencana: t.TanggalRencana, JamRencana: t.JamRencana }, bs = wTambahHari(D.hariIni(), 1); D.ubah('Tugas', t.ID, { TanggalRencana: bs, JamRencana: '' }); pesan('Direncanakan untuk besok.', { aksi: { label: 'Urungkan', fn: () => D.ubah('Tugas', t.ID, sb) } }); }
    if (d.geser) { const n = +d.geser; S.tgl = !n ? D.hariIni() : S.tampil === 'hari' ? wTambahHari(S.tgl, n) : S.tampil === 'minggu' ? wTambahHari(S.tgl, 7 * n) : geserBulan(S.tgl, n); ulang(); }
    if (d.tampil) { S.tampil = d.tampil; ulang(); } if (d.tgl) { S.tgl = d.tgl; S.tampil = 'hari'; ulang(); }
    if (d.jam) bukaAgenda(null, { Mulai: `${S.tgl}T${d.jam}`, Selesai: wTambahMenit(`${S.tgl}T${d.jam}`, 60) });
    if ('agenda' in d) bukaAgenda(null, { Mulai: `${S.tgl}T09:00`, Selesai: `${S.tgl}T10:00` });
    if (d.atur) laci({ judul: 'Jadwalkan tugas', kelas: 'kecil', isi: html`${bidang('j', `Mulai jam pada ${tgl(S.tgl)}`, '09:00', { jenis: 'time' })}`, kaki: html`<button type="submit" class="bt utama">Jadwalkan</button>`, pasang: (x, tutup, f) => f.addEventListener('submit', () => { if (f.elements.j.value) { jadwalkan(d.atur, f.elements.j.value); tutup(); } }) });
    if ('bawa' in d) { const ini = D.hariIni(), ke = S.tgl > ini ? S.tgl : ini, l = D.semua('Tugas').filter((t) => terbuka(t) && t.TanggalRencana && t.TanggalRencana < ini); l.forEach((t) => D.ubah('Tugas', t.ID, { TanggalRencana: ke, JamRencana: '' })); pesan(`${l.length} tugas dibawa ke ${kecil(relatif(ke))}.`); }
  });
  let id = null; el.addEventListener('dragstart', (e) => { const x = e.target.closest?.('[draggable][data-id]'); if (x) { id = x.dataset.id; e.dataTransfer.setData('text/plain', id); } });
  const isi = $('.jam-isi', el); if (!isi) return; const ke = (e) => keJam(Math.max(0, Math.min(1425, Math.round((e.clientY - isi.getBoundingClientRect().top) / PX * 4) * 15)));
  isi.ondragover = (e) => { if (!id) return; e.preventDefault(); isi.dataset.tuju = ke(e).replace(':', '.'); isi.style.setProperty('--y', menit(ke(e)) / 60 * PX + 'px'); isi.classList.add('tuju'); }; isi.ondragleave = (e) => { if (!isi.contains(e.relatedTarget)) isi.classList.remove('tuju'); }; isi.ondrop = (e) => { e.preventDefault(); if (id) jadwalkan(id, ke(e)); id = null; };
}

/* ---------- formulir agenda */
const bawaan = () => { const m = wTambahMenit(D.kini().slice(0, 14) + '00', 60); return { Judul: '', Mulai: m, Selesai: wTambahMenit(m, 60), SehariPenuh: false, Zona: zonaBawaan(), Lokasi: '', Deskripsi: '', Kategori: 'Marine', TugasID: '', Pengingat: [], AturanUlang: {} }; };
function bukaAgenda(id, awal = {}) {
  const a = id ? D.ambil('Agenda', id) : { ...bawaan(), Pengingat: [60], ...awal }; if (!a) return;
  laci({ judul: id ? 'Detail agenda' : 'Agenda baru', jaga: true, isi: html`${bidang('Judul', 'Judul', a.Judul, { wajib: true, kelas: 'penuh judul', contoh: 'Misalnya: Docking meeting' })}
${saklar('SehariPenuh', 'Sehari penuh', a.SehariPenuh)}
<div class="baris2">${bidang('m1', 'Mulai', a.Mulai.slice(0, 10), { jenis: 'date' })}${bidang('m2', 'Jam mulai', a.Mulai.slice(11), { jenis: 'time', kelas: 'pakai-jam' })}${bidang('s1', 'Selesai', a.Selesai.slice(0, 10), { jenis: 'date' })}${bidang('s2', 'Jam selesai', a.Selesai.slice(11), { jenis: 'time', kelas: 'pakai-jam' })}</div>
<div class="baris2">${pilihZona(a.Zona)}${pilihan('Kategori', 'Kategori', a.Kategori, KATEGORI)}</div>${bidang('Lokasi', 'Lokasi atau kapal', a.Lokasi, { kelas: 'penuh' })}
${bidangUlang(a.AturanUlang)}<div class="blok"><h3>Pengingat</h3>${bidangOffset(a.Pengingat)}</div>${area('Deskripsi', 'Catatan', a.Deskripsi)}`,
  kaki: html`${id ? html`<button type="button" class="bt ikon" data-lagi aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="button" class="bt" data-tutup2>Batal</button><button type="submit" class="bt utama">Simpan</button>`,
  pasang: (d, tutup, f) => {
    pasangOffset(d); pasangUlang(d); const E = f.elements, u = () => d.querySelectorAll('.pakai-jam').forEach((x) => { x.hidden = E.SehariPenuh.checked; }); E.SehariPenuh.onchange = u; u();
    let lama = wSelisihHari(a.Mulai.slice(0, 10), a.Selesai.slice(0, 10)); E.m1.onchange = () => { if (E.m1.value) E.s1.value = wTambahHari(E.m1.value, lama); }; E.s1.onchange = () => { if (E.s1.value && E.m1.value) lama = Math.max(0, wSelisihHari(E.m1.value, E.s1.value)); };
    if (id) $('[data-lagi]', d).onclick = (e) => menu(e.currentTarget, [{ label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => bukaRiwayat('Agenda', id, tutup) }, { label: a.AturanUlang.frek ? 'Hapus semua pengulangan' : 'Hapus', ikon: 'hapus', bahaya: true, fn: () => { tutup(); D.hapus('Agenda', id); pesan('Agenda dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Agenda', id) } }); } }]);
    $('[data-tutup2]', d).onclick = () => $('[data-tutup]', d).click();
    f.addEventListener('submit', () => {
      const p = E.SehariPenuh.checked; if (!E.Judul.value.trim()) return salahIsi(f, 'Judul', 'Judul agenda wajib diisi.');
      for (const k of p ? ['m1', 's1'] : ['m1', 'm2', 's1', 's2']) if (!E[k].value) return salahIsi(f, k, 'Lengkapi tanggal dan jam.');
      const m = `${E.m1.value}T${p ? '00:00' : E.m2.value}`, s = `${E.s1.value}T${p ? '23:59' : E.s2.value}`; if (s < m) return salahIsi(f, p ? 's1' : 's2', 'Waktu selesai harus setelah waktu mulai.');
      const v = { Judul: E.Judul.value.trim(), SehariPenuh: p, Mulai: m, Selesai: s, Zona: E.Zona.value, Kategori: E.Kategori.value, Lokasi: E.Lokasi.value.trim(), Deskripsi: E.Deskripsi.value, Pengingat: bacaOffset(f), AturanUlang: bacaUlang(f) };
      id ? D.ubah('Agenda', id, v) : D.tambah('Agenda', { ...a, ...v }); tutup(true); pesan(id ? 'Perubahan disimpan.' : 'Agenda ditambahkan.');
    }); if (!id) E.Judul.focus();
  } });
}
export default {
  skema: { Agenda: { awalan: 'AGD', kalender: true, bawaan } },
  halaman: [{ id: 'planner', menu: 'Planner & Calendar', judul: 'Planner & Calendar', ikon: 'planner', grup: 'utama', urut: 30, gambar, pasang }],
  siap() {
    daftarBuka('Agenda', bukaAgenda);
    daftarTambah({ id: 'agenda', modul: 'planner', urut: 2, label: 'Agenda', ikon: 'planner', fn: () => bukaAgenda(null) });
    daftarCari((q) => D.semua('Agenda').filter((a) => `${a.Judul} ${a.Lokasi} ${a.Deskripsi}`.toLowerCase().includes(q)).map((a) => ({ ent: 'Agenda', id: a.ID, judul: a.Judul, ket: [relatif(a.Mulai.slice(0, 10)), a.Lokasi, ulangTeks(a.AturanUlang)].filter(Boolean).join(', '), ikon: 'planner' })));
    daftarJadwal((h) => D.semua('Agenda').flatMap((a) => potong(a, h).map((p) => ({ ent: 'Agenda', id: a.ID, judul: a.Judul, jenis: 'agenda', kategori: a.Kategori, lokasi: a.Lokasi, zona: a.Zona, ...p }))));
  }
};
