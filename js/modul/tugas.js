/* Modul Task Management: daftar, papan status, formulir, subtugas, lampiran, dan riwayat. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, laci, pesan, menu, tanya, bidang, pilihan, area, saklar, pilihZona, bidangOffset, pasangOffset, bacaOffset, salahIsi, kosong, kepalaHal, zonaBawaan } from '../inti/ui.js';
import { KATEGORI, STATUS, terbuka, terlambat, tenggatMs, tenggatTeks, urutTugas, tgl, isoKeTgl, wTambahHari, zona, jam, relatif, kecil } from '../inti/format.js';
import { wTambahMenit } from '../inti/waktu.js';
import { daftarBuka, daftarJadwal, daftarCari, daftarTambah, daftarPerhatian, bukaData, bisaBuka } from '../inti/layanan.js';
import { panelLampiran, bukaRiwayat, pilihWaktu } from '../inti/bersama.js';
import { unduhExcel, unduhPdf } from '../inti/ekspor.js';

const S = { q: '', saring: 'aktif', kategori: '', prioritas: '', proyek: '', tampil: 'daftar', filter: false };
const SARING = [['aktif', 'Aktif'], ['hari', 'Hari ini'], ['Belum Mulai', 'Belum Mulai'], ['Dikerjakan', 'Dikerjakan'], ['Menunggu', 'Menunggu'], ['Selesai', 'Selesai'], ['semua', 'Semua']];
/* Indeks dibuat sekali untuk setiap perubahan data, agar daftar panjang tetap ringan. */
const indeks = (ent, kunci) => { const sumber = D.semua(ent), m = indeks[ent]; if (m && m.sumber === sumber) return m.isi; const isi = {}; sumber.forEach((r) => (isi[r[kunci]] = isi[r[kunci]] || []).push(r)); indeks[ent] = { sumber, isi }; return isi; };
const sub = (id) => [...(indeks('SubTugas', 'TugasID')[id] || [])].sort((a, b) => a.Urutan - b.Urutan || (a.ID < b.ID ? -1 : 1));
const berkas = (id) => (indeks('Lampiran', 'TautanID')[id] || []).length;
export const ubahStatus = (t, st) => D.ubah('Tugas', t.ID, { Status: st, SelesaiPada: st === 'Selesai' ? new Date().toISOString() : '' });
function centang(t) { const sebelum = t.Status, selesai = t.Status !== 'Selesai'; ubahStatus(t, selesai ? 'Selesai' : 'Belum Mulai'); if (selesai) pesan('Tugas selesai.', { aksi: { label: 'Urungkan', fn: () => ubahStatus(D.ambil('Tugas', t.ID), sebelum) } }); }

const lolos = (t, st) => st === 'aktif' ? terbuka(t) : st === 'hari' ? terbuka(t) && (t.Tenggat === D.hariIni() || t.TanggalRencana === D.hariIni()) : st === 'semua' || t.Status === st;
function cocokSaring(t) {
  const q = S.q.toLowerCase();
  return (!q || `${t.Judul} ${t.Deskripsi} ${t.Proyek}`.toLowerCase().includes(q)) && (!S.kategori || t.Kategori === S.kategori) && (!S.prioritas || t.Prioritas === S.prioritas) && (!S.proyek || t.Proyek === S.proyek);
}
const cocok = (t) => cocokSaring(t) && lolos(t, S.saring);
const pilihStatus = (t) => html`<label class="status s-${t.Status.replace(' ', '')}"><select data-status="${t.ID}" aria-label="Status ${t.Judul}">${STATUS.map((x) => html`<option ${x === t.Status ? html`selected` : ''}>${x}</option>`)}</select></label>`;
export const baris = (t) => {
  const s = sub(t.ID), l = terlambat(t), n = berkas(t.ID), selesai = t.Status === 'Selesai', kini = t.Tenggat === D.hariIni() && terbuka(t);
  return html`<li class="tugas ${selesai ? 'selesai' : ''} ${t.Status === 'Dibatalkan' ? 'batal' : ''}"><button type="button" class="cek" role="checkbox" aria-checked="${selesai ? 'true' : 'false'}" aria-label="Tandai selesai: ${t.Judul}" data-cek="${t.ID}">${ikon('centang')}</button><div class="inti" role="button" tabindex="0" data-buka="Tugas:${t.ID}"><b>${t.Judul}</b><small><span>${ikon(t.Proyek ? 'kapal' : 'folder')}${t.Proyek || t.Kategori}</span></small></div><span class="k-pri"><span class="lencana titik-l p-${t.Prioritas}">${t.Prioritas}</span></span>${pilihStatus(t)}<span class="k-tgl ${l ? 'merah' : kini ? 'emas' : ''}">${t.Tenggat ? html`${ikon(l ? 'peringatan' : kini ? 'jam' : 'planner')}${tenggatTeks(t)}` : '—'}</span><span class="k-info">${s.length ? html`<span title="Subtugas">${ikon('cek')}${s.filter((x) => x.Selesai).length}/${s.length}</span>` : ''}${n ? html`<span title="Lampiran">${ikon('lampiran')}${n}</span>` : ''}${s.length || n ? '' : html`<i>—</i>`}</span></li>`;
};
function kelompok(d) {
  const h = D.hariIni(), m = wTambahHari(h, 7), g = [['Terlambat', terlambat], ['Hari ini', (t) => t.Tenggat === h || t.TanggalRencana === h], ['7 hari ke depan', (t) => t.Tenggat && t.Tenggat <= m], ['Nanti', (t) => t.Tenggat], ['Tanpa tenggat', () => true]], sisa = [...d];
  return g.map(([n, f]) => [n, sisa.filter(f).map((t) => (sisa.splice(sisa.indexOf(t), 1), t))]).filter((x) => x[1].length);
}
const KEPALA = html`<div class="t-kepala" aria-hidden="true"><span></span><span>Tugas dan proyek</span><span>Prioritas</span><span>Status</span><span>Tenggat waktu</span><span>Info</span></div>`;
function gambar() {
  const semua = D.semua('Tugas'), dasar = semua.filter(cocokSaring), d = dasar.filter((t) => lolos(t, S.saring)).sort(S.saring === 'Selesai' ? (a, b) => (a.SelesaiPada < b.SelesaiPada ? 1 : -1) : urutTugas), proyek = [...new Set(semua.map((t) => t.Proyek).filter(Boolean))].sort();
  const papan = S.tampil === 'papan', aktif = [S.kategori, S.prioritas, S.proyek].filter(Boolean).length;
  const isi = papan
    ? html`<div class="papan" data-gulir="papan">${STATUS.slice(0, 4).map((st) => { const k = dasar.filter((t) => t.Status === st && baruSelesai(t)).sort(urutTugas).slice(0, 60); return html`<section data-kolom="${st}"><h3>${st}<span>${k.length}</span></h3><ul>${k.map((t) => html`<li class="kartu kp" draggable="true" data-id="${t.ID}"><div role="button" tabindex="0" data-buka="Tugas:${t.ID}"><b>${t.Judul}</b><small class="${terlambat(t) ? 'merah' : ''}">${tenggatTeks(t) || t.Kategori}</small></div><div class="kp-kaki"><span class="lencana titik-l p-${t.Prioritas}">${t.Prioritas}</span>${pilihStatus(t)}</div></li>`)}</ul></section>`; })}</div>`
    : !d.length ? html`<div class="kartu">${S.q || aktif ? kosong('cari', 'Tidak ada tugas yang cocok', 'Ubah kata kunci atau filter di atas.') : kosong('tugas', 'Belum ada tugas di sini', 'Catat pekerjaan Anda beserta tenggatnya.', html`<button class="bt utama" type="button" data-tambah="tugas">${ikon('tambah')}Tambah Task</button>`)}</div>`
    : html`<div class="kartu tabel-t">${KEPALA}${S.saring === 'aktif' ? kelompok(d).map(([n, k]) => html`<section><h3 class="${n === 'Terlambat' ? 'merah' : ''}">${n}<span>${k.length}</span></h3><ul>${k.map(baris)}</ul></section>`) : html`<ul>${d.slice(0, 200).map(baris)}</ul>`}</div>`;
  const chip = (k, n, v) => html`<button type="button" class="cip ${k === 'prioritas' && v ? 'c-' + v : ''}" data-f="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${n}</button>`;
  return html`${kepalaHal('My Tasks', 'Kelola semua pekerjaan, proyek, dan prioritas Anda', html`<div class="seg" role="group" aria-label="Tampilan"><button type="button" data-tampil="daftar" aria-pressed="${!papan}">${ikon('daftar')}<span>Daftar</span></button><button type="button" data-tampil="papan" aria-pressed="${papan}">${ikon('papan')}<span>Papan Status</span></button></div><button class="bt" type="button" data-filter aria-expanded="${S.filter ? 'true' : 'false'}" aria-label="Filter">${ikon('saring')}<span>Filter</span>${aktif ? html`<em>${aktif}</em>` : ''}</button><button class="bt utama lebar" type="button" data-tambah="tugas">${ikon('tambah')}Tambah Task</button>`)}
<div class="kartu panel-saring"><div class="baris-saring"><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-tugas" value="${S.q}" placeholder="Cari tugas…" aria-label="Cari tugas"></label><button class="bt ikon" type="button" data-unduh aria-label="Unduh daftar" title="Unduh daftar">${ikon('unduh')}</button></div>
${papan ? '' : html`<div class="saring" data-gulir="saring">${SARING.map(([k, n]) => html`<button type="button" class="cip" data-saring="${k}" aria-pressed="${S.saring === k}">${n}<small>${dasar.filter((t) => lolos(t, k)).length}</small></button>`)}</div>`}
${S.filter ? html`<div class="filter"><div><b>Kategori</b>${chip('kategori', 'Semua', '')}${KATEGORI.map((k) => chip('kategori', k, k))}</div><div><b>Prioritas</b>${chip('prioritas', 'Semua', '')}${['Tinggi', 'Sedang', 'Rendah'].map((k) => chip('prioritas', k, k))}</div>${proyek.length ? html`<div><b>Proyek</b><select id="f-pro" data-pro aria-label="Proyek"><option value="">Semua proyek</option>${proyek.map((k) => html`<option ${S.proyek === k ? html`selected` : ''}>${k}</option>`)}</select></div>` : ''}</div>` : ''}</div>${isi}`;
}
/* Papan hanya menampilkan tugas yang selesai dalam 14 hari terakhir. */
const baruSelesai = (t) => t.Status !== 'Selesai' || (t.SelesaiPada && isoKeTgl(t.SelesaiPada) >= wTambahHari(D.hariIni(), -14));

/* Dipakai juga oleh dasbor: mencentang dan mengganti status dari daftar. */
export function pasangBaris(el) {
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-cek]'); if (b) centang(D.ambil('Tugas', b.dataset.cek)); });
  el.addEventListener('change', (e) => { const i = e.target.dataset.status; if (i) ubahStatus(D.ambil('Tugas', i), e.target.value); });
}
function pasang(el, ulang) {
  pasangBaris(el);
  el.addEventListener('input', (e) => { if (e.target.id === 'q-tugas') { S.q = e.target.value; ulang(); } });
  el.addEventListener('change', (e) => { if ('pro' in e.target.dataset) { S.proyek = e.target.value; ulang(); } });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { S[b.dataset.f] = b.dataset.v; ulang(); } if ('filter' in b.dataset) { S.filter = !S.filter; ulang(); }
    if (b.dataset.saring) { S.saring = b.dataset.saring; ulang(); } if (b.dataset.tampil) { S.tampil = b.dataset.tampil; ulang(); }
    if ('unduh' in b.dataset) menu(b, [{ label: 'Excel (.xlsx)', ikon: 'excel', fn: () => ekspor('excel') }, { label: 'PDF', ikon: 'pdf', fn: () => ekspor('pdf') }]);
  });
  let seret = null;
  el.addEventListener('dragstart', (e) => { const k = e.target.closest?.('[data-id]'); if (k) { seret = k.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', seret); k.classList.add('seret'); } });
  el.addEventListener('dragend', () => { seret = null; el.querySelectorAll('.seret,.tuju').forEach((x) => x.classList.remove('seret', 'tuju')); });
  el.querySelectorAll('[data-kolom]').forEach((k) => { k.ondragover = (e) => { if (seret) { e.preventDefault(); k.classList.add('tuju'); } }; k.ondragleave = (e) => { if (!k.contains(e.relatedTarget)) k.classList.remove('tuju'); }; k.ondrop = (e) => { e.preventDefault(); if (seret) ubahStatus(D.ambil('Tugas', seret), k.dataset.kolom); }; });
}
export const KOLOM = [['Judul', 42], ['Status', 14], ['Prioritas', 11], ['Kategori', 14], ['Proyek', 20], ['Tenggat', 13], ['Jam', 8], ['Zona', 7], ['Selesai pada', 13], ['Dibuat', 13], ['Deskripsi', 50]];
export const keBaris = (t) => [t.Judul, t.Status, t.Prioritas, t.Kategori, t.Proyek, t.Tenggat, t.JamTenggat, t.Tenggat ? zona(t.Zona) : '', t.SelesaiPada ? isoKeTgl(t.SelesaiPada) : '', isoKeTgl(t.DibuatPada), t.Deskripsi];
async function ekspor(jenis) {
  const d = D.semua('Tugas').filter(cocok).sort(urutTugas), nama = S.tampil === 'papan' ? 'Semua' : SARING.find((s) => s[0] === S.saring)[1];
  try {
    if (jenis === 'excel') unduhExcel([{ nama: 'Tugas', judul: `Daftar Tugas NEXIQ: ${nama}`, kolom: KOLOM, baris: d.map(keBaris) }], 'NEXIQ-tugas');
    else await unduhPdf({ judul: 'Daftar Tugas', ket: `Saringan: ${nama}`, tabel: { kolom: ['Judul', 'Status', 'Prioritas', 'Kategori', 'Proyek', 'Tenggat'], baris: d.map((t) => [t.Judul, t.Status, t.Prioritas, t.Kategori, t.Proyek, t.Tenggat ? `${tgl(t.Tenggat)} ${t.JamTenggat ? t.JamTenggat.replace(':', '.') + ' ' + zona(t.Zona) : ''}` : '']), lebar: { 0: { cellWidth: 95 } } } }, 'NEXIQ-tugas');
    pesan(`${d.length} tugas diunduh.`);
  } catch (e) { pesan(e.message, { jenis: 'galat' }); }
}

/* ---------- formulir */
function bukaTugas(id, awal = {}) {
  const t = id ? D.ambil('Tugas', id) : { ...skemaTugas(), ...awal }; if (!t) return pesan('Tugas ini sudah tidak ada.', { jenis: 'galat' });
  const proyek = [...new Set(D.semua('Tugas').map((x) => x.Proyek).filter(Boolean))], draf = [];
  laci({ judul: id ? 'Detail tugas' : 'Tugas baru', jaga: true, isi: html`
${bidang('Judul', 'Judul', t.Judul, { wajib: true, kelas: 'penuh judul', contoh: 'Misalnya: Finalisasi laporan inspeksi' })}
<div class="baris3">${pilihan('Status', 'Status', t.Status, STATUS)}${pilihan('Prioritas', 'Prioritas', t.Prioritas, ['Tinggi', 'Sedang', 'Rendah'])}${pilihan('Kategori', 'Kategori', t.Kategori, KATEGORI)}</div>
<div class="baris3">${bidang('Tenggat', 'Tenggat', t.Tenggat, { jenis: 'date' })}${bidang('JamTenggat', 'Jam', t.JamTenggat, { jenis: 'time' })}${pilihZona(t.Zona)}</div>
<div class="blok"><h3>Pengingat sebelum tenggat</h3>${bidangOffset(t.Pengingat)}${saklar('IngatTerlambat', 'Ingatkan setiap hari bila melewati tenggat', t.IngatTerlambat)}</div>
${area('Deskripsi', 'Deskripsi', t.Deskripsi)}
<div class="blok"><h3>Subtugas</h3><ul class="sub"></ul><div class="sub-baru"><input maxlength="200" placeholder="Tambah subtugas" aria-label="Subtugas baru"><button type="button" class="bt kecil">Tambah</button></div></div>
<details ${t.TanggalRencana || t.Proyek ? html`open` : ''}><summary>Rencana dan proyek</summary>${bidang('Proyek', 'Proyek atau kapal', t.Proyek, { kelas: 'penuh', saran: proyek, maks: 80 })}<div class="baris3">${bidang('TanggalRencana', 'Dikerjakan pada', t.TanggalRencana, { jenis: 'date' })}${bidang('JamRencana', 'Mulai jam', t.JamRencana, { jenis: 'time' })}${pilihan('DurasiRencana', 'Durasi', String(t.DurasiRencana || 60), [15, 30, 45, 60, 90, 120, 180, 240, 480].concat([15, 30, 45, 60, 90, 120, 180, 240, 480].includes(t.DurasiRencana || 60) ? [] : t.DurasiRencana).map((m) => [String(m), m < 60 ? `${m} menit` : `${String(m / 60).replace('.', ',')} jam`]))}</div></details>
${id ? html`<div class="lampiran"></div><div class="tertaut"></div>` : ''}`,
  kaki: html`${id ? html`<button type="button" class="bt ikon" data-lagi aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="button" class="bt" data-tutup2>Batal</button><button type="submit" class="bt utama">Simpan</button>`,
  pasang: (d, tutup, f) => {
    pasangOffset(d); const ul = $('.sub', d), baru = $('.sub-baru input', d);
    const gSub = () => { const s = id ? sub(id) : draf; ul.innerHTML = html`${s.map((x, i) => html`<li><label><input type="checkbox" data-s="${id ? x.ID : i}" ${x.Selesai ? html`checked` : ''}><span>${x.Judul}</span></label><button type="button" class="bt ikon" data-sx="${id ? x.ID : i}" aria-label="Hapus ${x.Judul}">${ikon('tutup')}</button></li>`)}`; }; gSub();
    const tambah = () => { const j = baru.value.trim(); if (!j) return; const o = { Judul: j, Selesai: false, Urutan: (id ? sub(id).reduce((a, b) => Math.max(a, b.Urutan), 0) : draf.length) + 1 }; id ? D.tambah('SubTugas', { ...o, TugasID: id }) : draf.push(o); baru.value = ''; gSub(); baru.focus(); };
    $('.sub-baru button', d).onclick = tambah; baru.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); tambah(); } };
    ul.onclick = (e) => { const x = e.target.closest('[data-sx]')?.dataset.sx; if (x === undefined) return; id ? D.hapus('SubTugas', x) : draf.splice(+x, 1); gSub(); };
    ul.onchange = (e) => { const s = e.target.dataset.s; id ? D.ubah('SubTugas', s, { Selesai: e.target.checked }) : draf[+s].Selesai = e.target.checked; };
    // pengingat bawaan dipasang begitu tenggat diisi pada tugas baru
    if (!id) f.elements.Tenggat.addEventListener('change', () => { const o = $('.offset', d); if (f.elements.Tenggat.value && o.dataset.v === '[]') { o.dataset.v = JSON.stringify(D.setelan().PengingatBawaan); pasangOffset(d); } });
    if (id) { panelLampiran($('.lampiran', d), 'Tugas', id); tertaut($('.tertaut', d), t, tutup); $('[data-lagi]', d).onclick = (e) => menu(e.currentTarget, aksi(t, tutup)); }
    $('[data-tutup2]', d).onclick = () => $('[data-tutup]', d).click();
    f.addEventListener('submit', () => {
      const v = Object.fromEntries(['Judul', 'Status', 'Prioritas', 'Kategori', 'Tenggat', 'JamTenggat', 'Zona', 'Deskripsi', 'Proyek', 'TanggalRencana', 'JamRencana'].map((k) => [k, f.elements[k].value.trim()]));
      if (!v.Judul) return salahIsi(f, 'Judul', 'Judul tugas wajib diisi.');
      if (v.JamTenggat && !v.Tenggat) return salahIsi(f, 'Tenggat', 'Isi tanggal tenggat terlebih dahulu.');
      if (v.JamRencana && !v.TanggalRencana) return salahIsi(f, 'TanggalRencana', 'Isi tanggal pengerjaan terlebih dahulu.');
      Object.assign(v, { Pengingat: bacaOffset(f), IngatTerlambat: f.elements.IngatTerlambat.checked, DurasiRencana: +f.elements.DurasiRencana.value });
      if (v.Status !== t.Status || !id) v.SelesaiPada = v.Status === 'Selesai' ? new Date().toISOString() : '';
      if (baru.value.trim()) tambah();
      const tid = id ? D.ubah('Tugas', id, v) : D.tambah('Tugas', v); draf.forEach((s) => D.tambah('SubTugas', { ...s, TugasID: tid }));
      tutup(tid); pesan(id ? 'Perubahan disimpan.' : 'Tugas ditambahkan.');
    }); if (!id) f.elements.Judul.focus();
  } });
}
function tertaut(el, t, tutup) {
  const c = D.semua('Catatan').filter((x) => x.TautanID === t.ID), p = D.semua('Pengingat').filter((x) => x.SumberID === t.ID); if (!c.length && !p.length) return;
  el.innerHTML = html`<div class="blok"><h3>Tertaut</h3><ul class="daftar">${p.map((x) => html`<li><button type="button" data-t="Pengingat:${x.ID}">${ikon('pengingat')}<span><b>${x.Judul}</b><small>${relatif(x.Waktu.slice(0, 10))}, ${jam(x.Waktu)} ${zona(x.Zona)}</small></span></button></li>`)}${c.map((x) => html`<li><button type="button" data-t="Catatan:${x.ID}">${ikon('catatan')}<span><b>${x.Judul || 'Tanpa judul'}</b></span></button></li>`)}</ul></div>`;
  el.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { const [a, i] = b.dataset.t.split(':'); tutup(); bukaData(a, i); } };
}
async function tunda(t) { const z = zonaBawaan(), w = await pilihWaktu('Tunda tenggat'); if (w) { D.ubah('Tugas', t.ID, { Tenggat: w.slice(0, 10), JamTenggat: w.slice(11), Zona: z }); pesan(`Tenggat dipindah ke ${kecil(relatif(w.slice(0, 10)))}, ${jam(w)} ${zona(z)}.`); } return w; }
const aksi = (t, tutup) => [
  terbuka(t) && { label: 'Tunda tenggat', ikon: 'tunda', fn: async () => { if (await tunda(t)) tutup(); } },
  bisaBuka('Pengingat') && { label: 'Pengingat waktu bebas', ikon: 'pengingat', fn: () => { tutup(); bukaData('Pengingat', null, { Judul: t.Judul, SumberJenis: 'Tugas', SumberID: t.ID }); } },
  bisaBuka('Catatan') && { label: 'Catatan untuk tugas ini', ikon: 'catatan', fn: () => { tutup(); bukaData('Catatan', null, { Judul: t.Judul, TautanJenis: 'Tugas', TautanID: t.ID }); } },
  bisaBuka('Pesan') && { label: 'Kirim lewat WhatsApp', ikon: 'pesan', fn: () => bukaData('Pesan', null, { Pesan: `*${t.Judul}*${t.Proyek ? '\n' + t.Proyek : ''}${t.Tenggat ? '\nTenggat: ' + tgl(t.Tenggat) + (t.JamTenggat ? ', ' + t.JamTenggat.replace(':', '.') + ' ' + zona(t.Zona) : '') : ''}${t.Deskripsi ? '\n\n' + t.Deskripsi : ''}`, RefID: t.ID }) },
  { label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => bukaRiwayat('Tugas', t.ID, tutup) },
  { label: 'Hapus', ikon: 'hapus', bahaya: true, fn: () => { tutup(); D.hapus('Tugas', t.ID); pesan('Tugas dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Tugas', t.ID) } }); } }
];
const skemaTugas = () => ({ Judul: '', Deskripsi: '', Kategori: 'Marine', Proyek: '', Prioritas: 'Sedang', Tenggat: '', JamTenggat: '', Zona: zonaBawaan(), Status: 'Belum Mulai', SelesaiPada: '', Pengingat: [], IngatTerlambat: true, TanggalRencana: '', JamRencana: '', DurasiRencana: 60 });

export default {
  skema: { Tugas: { awalan: 'TGS', kalender: true, bawaan: skemaTugas }, SubTugas: { awalan: 'SUB', bawaan: () => ({ TugasID: '', Judul: '', Selesai: false, Urutan: 0 }) } },
  halaman: [{ id: 'tugas', menu: 'My Tasks', judul: 'My Tasks', ikon: 'tugas', grup: 'utama', urut: 20, gambar, pasang }],
  siap() {
    daftarBuka('Tugas', bukaTugas);
    daftarTambah({ id: 'tugas', modul: 'tugas', urut: 1, label: 'Tugas', ikon: 'tugas', fn: () => bukaTugas(null) });
    daftarCari((q) => D.semua('Tugas').filter((t) => `${t.Judul} ${t.Deskripsi} ${t.Proyek}`.toLowerCase().includes(q)).map((t) => ({ ent: 'Tugas', id: t.ID, judul: t.Judul, ket: [t.Status, tenggatTeks(t)].filter(Boolean).join(', '), ikon: 'tugas' })));
    daftarPerhatian(() => D.semua('Tugas').filter(terlambat).map((t) => ({ kunci: t.ID, ent: 'Tugas', id: t.ID, judul: t.Judul, ms: tenggatMs(t), ket: 'Tenggat ' + tenggatTeks(t), ikon: 'peringatan' })));
    daftarJadwal((h) => D.semua('Tugas').filter((t) => t.Status !== 'Dibatalkan').flatMap((t) => {
      const o = { ent: 'Tugas', id: t.ID, judul: t.Judul, kategori: t.Kategori, zona: t.Zona, selesai: t.Status === 'Selesai' }, r = [];
      if (t.TanggalRencana === h) { const a = t.JamRencana; r.push({ ...o, jenis: 'rencana', mulai: a, akhir: a ? wTambahMenit(`${h}T${a}`, t.DurasiRencana || 60).slice(0, 10) > h ? '23:59' : wTambahMenit(`${h}T${a}`, t.DurasiRencana || 60).slice(11) : '' }); }
      if (t.Tenggat === h && terbuka(t)) r.push({ ...o, jenis: 'tenggat', mulai: t.TanggalRencana === h || !t.JamTenggat ? '' : t.JamTenggat, ket: t.JamTenggat ? `Tenggat ${t.JamTenggat.replace(':', '.')} ${zona(t.Zona)}` : 'Tenggat' });
      return r;
    }));
  }
};
