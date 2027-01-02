/* Marine Tools: UKC Calculator, Draft Survey Calculator, Data Kapal, dan Riwayat Hitung. Rumusnya ada di marine-rumus.js. */
import { html, ikon, ikon3d } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, laci, pesan, menu, tanya, bidang, pilihan, area, salahIsi, kosong, kepalaHal } from '../inti/ui.js';
import { waktuIso, tgl, isoKeTgl, kecil } from '../inti/format.js';
import { ls } from '../inti/simpan.js';
import { daftarBuka, daftarCari } from '../inti/layanan.js';
import { bukaRiwayat } from '../inti/bersama.js';
import { unduhPdf } from '../inti/ekspor.js';
import * as R from './marine-rumus.js';

const ALAT = { ukc: { nama: 'UKC Calculator', hash: 'ukc', ikon: 'jangkar', warna: 'emas', ket: 'Sisa air di bawah lunas, squat, dan batas kecepatan', hitung: (x) => R.hitungUkc(x) }, draft: { nama: 'Draft Survey Calculator', hash: 'draft-survey', ikon: 'mistar', warna: 'biru', ket: 'Displacement dan muatan dari pembacaan draf', hitung: (x, k) => R.hitungDraft(x, k) } };
const STATUS = { cukup: ['Memenuhi batas', 'ok'], kurang: ['Di bawah batas', 'p-Sedang'], kandas: ['Tidak ada ruang di bawah lunas', 'p-Tinggi'], tanpa: ['Belum dinilai', ''] };
const kapal = () => D.semua('Kapal').sort((a, b) => a.Nama.localeCompare(b.Nama, 'id')), riwayat = () => D.semua('RiwayatHitung').sort((a, b) => a.DibuatPada < b.DibuatPada ? 1 : -1);
const S = { q: '', j: '' };

/* ---------- isian yang sedang dikerjakan, tetap ada bila aplikasi tertutup */
const baruF = () => ({ isi: {}, satuan: { p: 'm', v: 'knot', t: 't' }, kapal: '', judul: '' });
let F = null;
function isian(kode) {
  if (!F || F.uid !== D.saya().ID) { try { F = JSON.parse(ls.ambil('hitung') || 'null'); } catch { F = null; } if (!F || F.uid !== D.saya().ID) F = { uid: D.saya().ID }; }
  const f = F[kode] = F[kode] || baruF(); if (f.kapal && !D.semua('Kapal').some((k) => k.ID === f.kapal)) f.kapal = ''; if (!f.kapal && !f.dipilih && kapal().length === 1) pakaiKapal(kode, f, kapal()[0].ID); return f;
}
const catat = () => ls.taruh('hitung', JSON.stringify(F));
const keTeks = (n, d = 4) => String(+n.toFixed(d)).replace('.', ',');
function pakaiKapal(kode, f, id) {
  const d = D.ambil('Kapal', id)?.Data || {}; f.kapal = id; f.dipilih = true;
  R.ISIAN[kode].forEach((g) => g.isi.forEach((x) => { if (x.kapal) f.isi[x.k] = typeof d[x.kapal] === 'number' ? keTeks(d[x.kapal] / (R.SATUAN[x.j]?.[f.satuan[x.j]] || 1)) : ''; }));
}
const dataKapal = (f) => { const k = f.kapal && D.ambil('Kapal', f.kapal); return k ? { ...k.Data, tabel: k.Tabel, Nama: k.Nama } : null; };
function hitung(kode, f) {
  const { x, galat } = R.bacaIsian(kode, f.isi, f.satuan), salah = Object.keys(galat); if (kode === 'draft') { const b = R.kapalSiap(dataKapal(f)); if (b.length) return { galat, kapal: b }; }
  if (salah.length) return { galat, kurang: salah.length };
  try { return { galat, h: ALAT[kode].hitung(x, dataKapal(f)) }; } catch (e) { if (!(e instanceof R.Salah)) throw e; return { galat: e.k ? { [e.k]: e.message } : {}, salah: e.message }; }
}

/* ---------- tampilan angka */
const SAT = { rho: 't/m3', mm: 'mm', deg: 'derajat', '%': '%', x: '', tcm: 't/cm', m: 'm' };
const satuan = (j, s) => s[j] || (SAT[j] ?? '');
function nilai(b, s) { const d = b.d ?? (b.j === 't' ? 2 : b.j === 'p' ? 3 : b.j === 'm' ? 3 : 3); return `${R.teksAngka(b.n / (R.SATUAN[b.j]?.[s[b.j]] || 1), d)} ${satuan(b.j, s)}`.trim(); }
const tandaS = (u) => u.j === 'p' && STATUS[u.status] ? html`<span class="lencana ${STATUS[u.status][1]}">${STATUS[u.status][0]}</span>` : '';
const keduaT = (u, s) => u.j === 't' ? `${R.teksAngka(u.n / R.SATUAN.t[s.t === 't' ? 'LT' : 't'], 2)} ${s.t === 't' ? 'long ton' : 'ton metrik'}` : '';
function gambarHasil(h, s) {
  return html`<div class="mt-utama ${h.utama.status}"><span>${h.utama.l}</span><b>${nilai(h.utama, s)}</b>${tandaS(h.utama)}${keduaT(h.utama, s) ? html`<small>${keduaT(h.utama, s)}</small>` : ''}</div>
${h.per.length ? html`<ul class="mt-per">${h.per.map((p) => html`<li>${ikon('peringatan')}<span>${p}</span></li>`)}</ul>` : ''}
${h.bagian.map((g, i) => html`<details class="mt-rinci" ${i === h.bagian.length - 1 || h.bagian.length === 1 ? html`open` : ''}><summary>${g.judul}</summary><dl>${g.b.map((b) => html`<div><dt>${b.l}<small>${b.r}</small></dt><dd>${nilai(b, s)}</dd></div>`)}</dl></details>`)}
${h.laju ? html`<details class="mt-rinci"><summary>UKC pada kecepatan lain</summary><table class="mt-laju"><thead><tr><th>Kecepatan</th><th>Squat</th><th>UKC</th></tr></thead><tbody>${h.laju.map((l) => html`<tr class="${l.ukc <= 0 || (h.angka?.min ?? h.min ?? -1e9) > l.ukc ? 'merah' : ''}"><td>${nilai({ n: l.v, j: 'v', d: 1 }, s)}</td><td>${nilai({ n: l.sq, j: 'p', d: 2 }, s)}</td><td>${nilai({ n: l.ukc, j: 'p', d: 2 }, s)}</td></tr>`)}</tbody></table></details>` : ''}`;
}
const penjelasan = (kode) => { const p = R.PENJELASAN[kode]; return html`<details class="mt-rinci"><summary>Rumus, batas pemakaian, dan sumber</summary><div class="mt-jelas"><ul class="rumus">${p.inti.map((x) => html`<li>${x}</li>`)}</ul><dl>${p.simbol.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl><h4>Batas pemakaian</h4><ul class="butir-l">${p.batas.map((x) => html`<li>${x}</li>`)}</ul><h4>Pemeriksaan</h4><p>${p.uji}</p><h4>Sumber</h4><ul class="butir-l">${p.sumber.map(([a, b]) => html`<li><a href="${b}" target="_blank" rel="noopener noreferrer">${a}</a></li>`)}</ul></div></details>`; };
const penafian = () => html`<p class="mt-nafi">${ikon('info')}<span>${R.STATUS_RUMUS} ${R.PENAFIAN}</span></p>`;

/* ---------- halaman utama */
const barisR = (r) => html`<li><button type="button" data-buka="RiwayatHitung:${r.ID}">${ikon(ALAT[r.Kode].ikon)}<span><b>${r.Judul}</b><small>${ALAT[r.Kode].nama}, ${kecil(waktuIso(r.DibuatPada))}</small></span><em class="${{ kurang: 'awas', kandas: 'merah' }[r.Hasil.utama.status] || ''}">${nilai(r.Hasil.utama, r.Satuan)}</em></button></li>`;
function gambarUtama() {
  const r = riwayat(), k = kapal();
  return html`${kepalaHal('Marine Tools', 'Kalkulator maritim dengan rumus, sumber, dan riwayat hitung', html`<a class="bt" href="#riwayat-hitung">${ikon('riwayat')}Riwayat Hitung</a>`)}
<div class="mt-alat">${Object.values(ALAT).map((a) => html`<a class="kartu" href="#${a.hash}">${ikon3d(a.ikon, a.warna)}<b>${a.nama}</b><p>${a.ket}</p></a>`)}<a class="kartu" href="#data-kapal">${ikon3d('kapal', 'hijau')}<b>Data Kapal</b><p>${k.length ? `${k.length} kapal tersimpan` : 'Ukuran kapal dan tabel hidrostatik'}</p></a></div>
<section class="kartu mt-baru"><header><h3>Riwayat Hitung Terbaru</h3>${r.length > 5 ? html`<a href="#riwayat-hitung">Lihat semua</a>` : ''}</header>${r.length ? html`<ul class="daftar mt-daftar">${r.slice(0, 5).map(barisR)}</ul>` : kosong('riwayat', 'Belum ada perhitungan', 'Hasil yang Anda simpan tampil di sini.')}</section>`;
}

/* ---------- kalkulator */
const bidangK = (f, s, v) => f.j === 'pilih' ? pilihan(f.k, f.label, v || f.a, f.opsi, 'penuh') : html`<label class="bd" data-f="${f.k}"><span>${f.label}</span><span class="mt-in"><input name="${f.k}" value="${v ?? f.a ?? ''}" inputmode="${f.min < 0 ? 'text' : 'decimal'}" autocomplete="off" maxlength="16"><i>${satuan(f.j, s)}</i></span><small>${f.ket || ''}</small></label>`;
const SATJ = { ukc: [['p', 'Panjang'], ['v', 'Kecepatan']], draft: [['p', 'Draf'], ['t', 'Berat']] };
const grup = (kode, f) => { const m = { ...Object.fromEntries(R.ISIAN[kode].flatMap((g) => g.isi).map((x) => [x.k, x.a])), ...f.isi }; return R.ISIAN[kode].filter((g) => !g.bila || g.bila(m)).map((g) => html`<fieldset class="mt-grup"><legend>${kode === 'draft' && g.s === 'a' && m.mode === 'satu' ? 'Pembacaan' : g.judul}</legend>${g.ket ? html`<p class="redup">${g.ket}</p>` : ''}<div class="mt-bid">${g.isi.filter((x) => !x.bila || x.bila(m)).map((x) => bidangK(x, f.satuan, f.isi[x.k]))}</div></fieldset>`); };
const opsiKapal = (f) => pilihan('_kapal', 'Kapal', f.kapal, [['', 'Tanpa data kapal'], ...kapal().map((k) => [k.ID, k.Nama])]);
function gambarAlat(kode) {
  const f = isian(kode), a = ALAT[kode];
  return html`${kepalaHal(a.nama, a.ket, html`<a class="bt ikon-hp" href="#marine" aria-label="Kembali ke Marine Tools">${ikon('kiri')}<span>Marine Tools</span></a><button type="button" class="bt ikon" data-lagi-m aria-label="Tindakan lain">${ikon('lagi')}</button>`)}
<div class="mt-kerja"><form class="kartu mt-form" novalidate><div class="mt-kapal"><div data-kapal>${opsiKapal(f)}</div><button type="button" class="bt" data-ubah-kapal>${ikon('kapal')}${f.kapal ? 'Ubah data' : 'Tambah kapal'}</button></div><div class="baris2">${SATJ[kode].map(([j, n]) => pilihan('_s' + j, n, f.satuan[j], Object.keys(R.SATUAN[j])))}</div><div data-grup>${grup(kode, f)}</div>${bidang('_judul', 'Keterangan (lokasi atau pelayaran)', f.judul, { maks: 120, contoh: 'Misalnya: Alur masuk Galala' })}</form><section class="kartu mt-hasil" aria-live="polite" data-hasil></section></div><button type="button" class="mt-strip" data-ke-hasil hidden></button>`;
}
function pasangAlat(kode, el) {
  const f = isian(kode), form = $('form', el), k = $('[data-hasil]', el); let sentuh = {}, semua = false, akhir = null, t = 0;
  const lukis = () => {
    const r = hitung(kode, f); akhir = r.h || null; form.querySelectorAll('[data-f]').forEach((l) => { const n = l.dataset.f, g = r.galat[n], isi = (f.isi[n] ?? '') !== '', tampil = g && (semua || (isi && sentuh[n])), i = $('input', l), s = $('small', l), d = R.ISIAN[kode].flatMap((x) => x.isi).find((x) => x.k === n); tampil ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); s.textContent = tampil ? g : d.ket || ''; s.className = tampil ? 'merah' : ''; });
    const buka = [...k.querySelectorAll('details')].map((d) => [d.querySelector('summary').textContent, d.open]);
    k.innerHTML = r.h ? html`${gambarHasil(r.h, f.satuan)}<div class="tombol"><button type="button" class="bt utama" data-simpan>${ikon('centang')}Simpan hasil</button><button type="button" class="bt" data-pdf>${ikon('pdf')}PDF</button></div>${penjelasan(kode)}${penafian()}` : html`${r.kapal ? kosong('kapal', f.kapal ? 'Data kapal belum lengkap' : 'Pilih atau tambah kapal', f.kapal ? `Lengkapi ${r.kapal.join(', ')}.` : 'Draft survey memerlukan LBP, letak tanda draf, dan tabel hidrostatik.', html`<button type="button" class="bt utama" data-ubah-kapal>${f.kapal ? 'Lengkapi data kapal' : 'Tambah kapal'}</button>`) : r.salah ? kosong('peringatan', 'Belum dapat dihitung', r.salah) : kosong(ALAT[kode].ikon, 'Hasil tampil di sini', `${r.kurang} isian perlu dilengkapi atau diperbaiki.`)}${penjelasan(kode)}${penafian()}`;
    const g = $('.mt-strip', el); g.hidden = !r.h; if (r.h) g.innerHTML = html`<span>${r.h.utama.l}</span><b>${nilai(r.h.utama, f.satuan)}</b>${tandaS(r.h.utama)}${ikon('bawah')}`;
    buka.forEach(([s, o]) => { const d = [...k.querySelectorAll('details')].find((x) => x.querySelector('summary').textContent === s); if (d) d.open = o; });
  };
  const segera = () => { catat(); clearTimeout(t); t = setTimeout(lukis, 60); }, ulangGrup = () => { $('[data-grup]', el).innerHTML = html`${grup(kode, f)}`; catat(); lukis(); };
  const gantiKapal = (id) => { if (id) pakaiKapal(kode, f, id); else { f.kapal = ''; f.dipilih = true; } $('[data-kapal]', el).innerHTML = opsiKapal(f); $('.mt-kapal [data-ubah-kapal]', el).innerHTML = html`${ikon('kapal')}${f.kapal ? 'Ubah data' : 'Tambah kapal'}`; ulangGrup(); };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => { const n = e.target.name; if (!n || e.target.tagName === 'SELECT') return; if (n === '_judul') { f.judul = e.target.value; return catat(); } f.isi[n] = e.target.value; segera(); });
  form.addEventListener('focusout', (e) => { if (e.target.name && !sentuh[e.target.name]) { sentuh[e.target.name] = 1; segera(); } });
  form.addEventListener('change', (e) => {
    const n = e.target.name, v = e.target.value; if (n === '_kapal') return gantiKapal(v); if (e.target.tagName !== 'SELECT') return;
    if (n.startsWith('_s')) { const j = n.slice(2), lama = R.SATUAN[j][f.satuan[j]], baru = R.SATUAN[j][v]; R.ISIAN[kode].flatMap((g) => g.isi).filter((x) => x.j === j).forEach((x) => { const a = R.angka(f.isi[x.k]); if (a !== '' && !Number.isNaN(a)) f.isi[x.k] = keTeks(a * lama / baru, j === 't' ? 2 : 4); }); f.satuan[j] = v; } else f.isi[n] = v; ulangGrup();
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('ubahKapal' in b.dataset) { const id = await aturKapal(f.kapal); if (id) gantiKapal(id); }
    if ('simpan' in b.dataset && akhir) { simpan(kode, f, akhir); pesan('Hasil disimpan di Riwayat Hitung.', { aksi: { label: 'Lihat', fn: () => { location.hash = 'riwayat-hitung'; } } }); }
    if ('pdf' in b.dataset && akhir) cetak(b, susun(kode, f, akhir));
    if ('keHasil' in b.dataset) k.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if ('lagiM' in b.dataset) menu(b, [{ label: 'Kosongkan isian', ikon: 'putar', fn: () => { const x = baruF(); x.satuan = f.satuan; Object.assign(f, x, { dipilih: false }); sentuh = {}; semua = false; gantiKapal(kapal().length === 1 ? kapal()[0].ID : ''); $('[name=_judul]', el).value = ''; } }, { label: 'Tandai isian yang kurang', ikon: 'cek', fn: () => { semua = true; lukis(); form.querySelector('[aria-invalid]')?.focus(); } }, { label: 'Riwayat Hitung', ikon: 'riwayat', fn: () => { location.hash = 'riwayat-hitung'; } }]);
  });
  lukis();
}

/* ---------- simpan, buka, dan unduh */
function susun(kode, f, h) {
  const k = f.kapal && D.ambil('Kapal', f.kapal), { angka, ...hasil } = h, Input = {}; R.ISIAN[kode].forEach((g) => g.isi.forEach((x) => { const v = f.isi[x.k] ?? x.a; if (v !== undefined && v !== '') Input[x.k] = String(v); }));
  if (kode === 'ukc') hasil.min = angka.min;
  return { Kode: kode, VersiRumus: R.VERSI_RUMUS[kode], KapalID: k ? k.ID : '', NamaKapal: k ? k.Nama : '', Judul: [k?.Nama, f.judul.trim()].filter(Boolean).join(', ') || `${ALAT[kode].nama}, ${tgl(D.hariIni())}`, Input, Satuan: { ...f.satuan }, DataKapal: k ? { ...k.Data, Tabel: kode === 'draft' ? k.Tabel : [] } : {}, Hasil: bulat(hasil), Catatan: '' };
}
/* Enam angka di belakang koma cukup untuk mengulang tampilan, dan menjaga ukuran data. */
const bulat = (o) => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));
const simpan = (kode, f, h) => D.tambah('RiwayatHitung', susun(kode, f, h));
function daftarInput(r) {
  const m = { ...r.Input }; return R.ISIAN[r.Kode].filter((g) => !g.bila || g.bila(m)).flatMap((g) => g.isi.filter((x) => (!x.bila || x.bila(m)) && m[x.k] !== undefined).map((x) => [g.judul, x.label, x.j === 'pilih' ? x.opsi.find((o) => o[0] === m[x.k])?.[1] || m[x.k] : `${m[x.k]} ${satuan(x.j, r.Satuan)}`.trim()]));
}
async function cetak(b, r) {
  const h = r.Hasil, p = R.PENJELASAN[r.Kode], s = r.Satuan; b.disabled = true;
  const baris = [...daftarInput(r).map(([g, l, v]) => ['Isian: ' + g, l, v, '']), ...h.bagian.flatMap((g) => g.b.map((x) => [g.judul, x.l, nilai(x, s), x.r])), ...(h.laju || []).map((l) => ['Kecepatan lain', nilai({ n: l.v, j: 'v', d: 1 }, s), 'UKC ' + nilai({ n: l.ukc, j: 'p', d: 2 }, s), 'squat ' + nilai({ n: l.sq, j: 'p', d: 2 }, s)]), ...h.per.map((x) => ['Peringatan', x, '', '']), ...p.batas.map((x) => ['Batas pemakaian', x, '', '']), ...p.sumber.map(([a]) => ['Sumber', a, '', '']), ['Status rumus', `${R.STATUS_RUMUS.replace('sumber di bawah', 'sumber di atas')} ${R.PENAFIAN}`, r.VersiRumus, '']];
  try { await unduhPdf({ judul: ALAT[r.Kode].nama, ket: `${r.Judul}, ${tgl(r.DibuatPada ? isoKeTgl(r.DibuatPada) : D.hariIni())}`, ringkasan: [[h.utama.l, nilai(h.utama, s)], h.utama.j === 'p' ? ['Penilaian', STATUS[h.utama.status][0]] : ['Dalam satuan lain', keduaT(h.utama, s)], ['Kapal', r.NamaKapal || 'Tanpa data kapal']], tabel: { kolom: ['Bagian', 'Besaran', 'Nilai', 'Rumus'], baris, lebar: { 0: { cellWidth: 45 }, 2: { cellWidth: 42 }, 3: { cellWidth: 80 } } } }, 'NEXIQ-' + r.Kode); pesan('PDF diunduh.'); } catch (e) { pesan(e.message, { jenis: 'galat' }); } b.disabled = false;
}
function bukaHitung(id) {
  const r = D.ambil('RiwayatHitung', id); if (!r || r.DihapusPada) return; const a = ALAT[r.Kode];
  laci({ judul: a.nama, kelas: 'lebar', jaga: true, isi: html`<div class="mt-lama"><div><b>${r.Judul}</b><small class="redup">Dihitung ${kecil(waktuIso(r.DibuatPada))}, rumus ${r.VersiRumus}</small></div>${gambarHasil(r.Hasil, r.Satuan)}<details class="mt-rinci"><summary>Isian yang dipakai</summary><dl>${daftarInput(r).map(([g, l, v]) => html`<div><dt>${l}<small>${g}</small></dt><dd>${v}</dd></div>`)}</dl></details>${penjelasan(r.Kode)}${area('Catatan', 'Catatan', r.Catatan, 3)}${penafian()}</div>`,
    kaki: html`<button type="button" class="bt ikon" data-x="hapus" aria-label="Hapus">${ikon('hapus')}</button><button type="button" class="bt" data-x="pdf">${ikon('pdf')}PDF</button><span class="jarak"></span><button type="button" class="bt" data-x="salin">${ikon('salin')}Hitung ulang</button><button type="submit" class="bt utama">Simpan</button>`, pasang: (d, tutup, f) => {
      f.addEventListener('submit', () => { D.ubah('RiwayatHitung', id, { Catatan: f.elements.Catatan.value.trim() }); tutup(); pesan('Catatan disimpan.'); });
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x; if (x === 'pdf') cetak(b, r);
        if (x === 'hapus') { tutup(); D.hapus('RiwayatHitung', id); pesan('Perhitungan dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('RiwayatHitung', id) } }); }
        if (x === 'salin') { isian(r.Kode); F[r.Kode] = { isi: { ...r.Input }, satuan: { ...r.Satuan }, kapal: r.KapalID && D.semua('Kapal').some((k) => k.ID === r.KapalID) ? r.KapalID : '', dipilih: true, judul: r.NamaKapal ? r.Judul.slice(r.NamaKapal.length + 2) : r.Judul.startsWith(a.nama + ', ') ? '' : r.Judul }; catat(); tutup(); location.hash === '#' + a.hash ? dispatchEvent(new Event('hashchange')) : location.hash = a.hash; pesan('Isian lama disalin. Hasil sebelumnya tidak berubah.'); } });
    } });
}

/* ---------- riwayat */
function gambarRiwayat() {
  const q = S.q.trim().toLowerCase(), semua = riwayat(), d = semua.filter((r) => (!S.j || r.Kode === S.j) && (!q || `${r.Judul} ${r.NamaKapal} ${ALAT[r.Kode].nama} ${tgl(isoKeTgl(r.DibuatPada))} ${r.Catatan}`.toLowerCase().includes(q)));
  return html`${kepalaHal('Riwayat Hitung', 'Hasil tersimpan tidak berubah walaupun rumus atau data kapal diperbarui', html`<a class="bt ikon-hp" href="#marine" aria-label="Kembali ke Marine Tools">${ikon('kiri')}<span>Marine Tools</span></a>`)}<div class="alat"><div class="seg" role="group">${[['', 'Semua'], ['ukc', 'UKC'], ['draft', 'Draft Survey']].map(([k, n]) => html`<button type="button" data-j="${k}" aria-pressed="${S.j === k}">${n}</button>`)}</div><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-hitung" value="${S.q}" placeholder="Cari kapal, lokasi, atau tanggal" aria-label="Cari perhitungan"></label></div>
<section class="kartu mt-baru">${d.length ? html`<ul class="daftar mt-daftar">${d.slice(0, 200).map(barisR)}</ul>` : kosong('riwayat', semua.length ? 'Tidak ada yang cocok' : 'Belum ada perhitungan', semua.length ? 'Coba kata kunci lain.' : 'Buka kalkulator, lalu simpan hasilnya.')}</section>`;
}
function pasangRiwayat(el, ulang) { el.addEventListener('input', (e) => { if (e.target.id === 'q-hitung') { S.q = e.target.value; ulang(); } }); el.addEventListener('click', (e) => { const b = e.target.closest('[data-j]'); if (b) { S.j = b.dataset.j; ulang(); } }); }

/* ---------- data kapal */
function gambarKapal() {
  const k = kapal(); return html`${kepalaHal('Data Kapal', 'Ukuran dan tabel hidrostatik dari dokumen kapal', html`<a class="bt ikon-hp" href="#marine" aria-label="Kembali ke Marine Tools">${ikon('kiri')}<span>Marine Tools</span></a><button type="button" class="bt utama" data-kapal-baru>${ikon('tambah')}Tambah kapal</button>`)}<section class="kartu mt-baru">${k.length ? html`<ul class="daftar mt-daftar">${k.map((x) => { const b = R.kapalSiap({ ...x.Data, tabel: x.Tabel }); return html`<li><button type="button" data-buka="Kapal:${x.ID}">${ikon('kapal')}<span><b>${x.Nama}</b><small>${x.Data.LBP ? `LBP ${R.teksAngka(x.Data.LBP, 2)} m, ` : ''}${x.Tabel.length ? `${x.Tabel.length} baris hidrostatik` : 'belum ada tabel hidrostatik'}</small></span><em class="lencana ${b.length ? '' : 'ok'}">${b.length ? 'Belum lengkap' : 'Siap draft survey'}</em></button></li>`; })}</ul>` : kosong('kapal', 'Belum ada kapal', 'Isi sekali, lalu dipakai berulang di semua kalkulator.')}</section>`;
}
const KF = [['LBP', 'LBP (m)', 1, 500], ['B', 'Lebar (m)', 1, 80], ['Cb', 'Koefisien blok (Cb)', 0.3, 1], ['y', 'Jarak garis tengah ke bilga (m)', 0, 40], ['FWA', 'FWA di sertifikat garis muat (mm)', 0, 1000], ['dF', 'Tanda haluan ke belakang FP (m)', -50, 50], ['dM', 'Tanda tengah ke belakang midship (m)', -50, 50], ['dA', 'Tanda buritan ke depan AP (m)', -50, 50], ['lightship', 'Lightship (ton)', 0, 600000], ['konstanta', 'Konstanta (ton)', -5000, 50000], ['rhoTabel', 'Densitas tabel hidrostatik (t/m3)', 0.98, 1.05]];
function aturKapal(id) {
  const k = id ? D.ambil('Kapal', id) : null, d = k?.Data || { rhoTabel: 1.025, acuanLCF: 'belakang' }, b = (i) => bidang(KF[i][0], KF[i][1], typeof d[KF[i][0]] === 'number' ? String(d[KF[i][0]]).replace('.', ',') : '', { maks: 16 });
  return laci({ judul: k ? 'Data kapal' : 'Kapal baru', kelas: 'lebar', jaga: true, isi: html`<div class="baris2">${bidang('Nama', 'Nama kapal', k?.Nama || '', { maks: 120, contoh: 'Misalnya: KMP. Terubuk' })}${bidang('IMO', 'Nomor IMO (opsional)', k?.IMO || '', { maks: 20 })}</div><div class="baris2">${b(0)}${b(1)}${b(2)}${b(3)}${b(4)}</div>
<div class="blok"><h3>Untuk Draft Survey</h3><div class="baris2">${b(5)}${b(6)}${b(7)}${b(8)}${b(9)}${b(10)}</div><p class="redup">Beri tanda minus bila letaknya di arah sebaliknya, misalnya tanda haluan di depan FP.</p>${pilihan('acuanLCF', 'Cara penulisan LCF di tabel', d.acuanLCF || 'belakang', [['belakang', 'Dari tengah kapal, positif ke buritan'], ['depan', 'Dari tengah kapal, positif ke haluan'], ['AP', 'Jarak dari garis tegak buritan (AP)']])}
<label class="bd penuh"><span>Tabel hidrostatik: draf (m), displacement (ton), TPC, LCF (m), MTC</span><textarea name="Tabel" rows="8" class="mono" spellcheck="false" placeholder="Salin kelima kolom dari Excel, lalu tempel di sini">${(k?.Tabel || []).map((r) => r.map((v) => v === null ? '' : String(v).replace('.', ',')).join('\t')).join('\n')}</textarea><small class="redup" data-info-t></small></label></div>${area('Catatan', 'Catatan, misalnya sumber data', k?.Catatan || '', 2)}`,
  kaki: html`${k ? html`<button type="button" class="bt ikon" data-lagi-k aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="submit" class="bt utama">Simpan</button>`, pasang: (l, tutup, f) => {
    const E = f.elements, info = $('[data-info-t]', l), periksa = () => { if (!E.Tabel.value.trim()) { info.textContent = 'MTC boleh kosong, tetapi diperlukan bila kapal memiliki trim.'; info.className = 'redup'; return []; } try { const t = R.bacaTabel(E.Tabel.value); info.textContent = `${t.length} baris terbaca, draf ${R.teksAngka(t[0][0], 2)} sampai ${R.teksAngka(t[t.length - 1][0], 2)} m, displacement ${R.teksAngka(t[0][1], 0)} sampai ${R.teksAngka(t[t.length - 1][1], 0)} ton.`; info.className = 'baik'; return t; } catch (e) { info.textContent = e.message; info.className = 'merah'; return null; } };
    periksa(); E.Tabel.addEventListener('input', periksa);
    if (k) $('[data-lagi-k]', l).onclick = (e) => menu(e.currentTarget, [{ label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => { tutup(); bukaRiwayat('Kapal', id); } }, { label: 'Hapus kapal', ikon: 'hapus', bahaya: true, fn: async () => { if (!(await tanya({ judul: 'Hapus kapal?', isi: 'Perhitungan yang sudah disimpan tidak ikut terhapus.', ya: 'Hapus', bahaya: true }))) return; tutup(); D.hapus('Kapal', id); pesan('Data kapal dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Kapal', id) } }); } }]);
    f.addEventListener('submit', () => {
      const Nama = E.Nama.value.trim(), Data = { acuanLCF: E.acuanLCF.value }; if (!Nama) return salahIsi(f, 'Nama', 'Isi nama kapal.');
      for (const [n, label, mn, mk] of KF) { const s = E[n].value; let v = R.angka(s); if (v === '') continue; if (Number.isNaN(v)) return salahIsi(f, n, `${label}: tulis angka, misalnya 5,25.`); if ((n === 'lightship' || n === 'konstanta') && R.ribuanRancu(s)) return salahIsi(f, n, `Tulis ${s.trim().replace(/[.,]/, '')} tanpa pemisah ribuan.`); if (n === 'rhoTabel' && v > 900) v /= 1000; if (v < mn || v > mk) return salahIsi(f, n, `${label}: nilai antara ${keTeks(mn)} dan ${keTeks(mk)}.`); Data[n] = v; }
      if (Data.B && Data.y > Data.B / 2) return salahIsi(f, 'y', 'Jarak ke bilga tidak boleh lebih dari setengah lebar kapal.'); const Tabel = periksa(); if (!Tabel) return salahIsi(f, 'Tabel', info.textContent);
      const isi = { Nama, IMO: E.IMO.value.trim(), Data, Tabel, Catatan: E.Catatan.value.trim() }, baru = k ? D.ubah('Kapal', id, isi) : D.tambah('Kapal', isi); tutup(baru); pesan('Data kapal disimpan.');
    });
  } });
}

const hal = (id, judul, x) => ({ id, menu: judul, judul, ikon: 'kapal', grup: 'workspace', urut: 55, sub: 'marine', ...x });
const halAlat = (kode) => hal(ALAT[kode].hash, ALAT[kode].nama, { gambar: () => gambarAlat(kode), pasang: (el) => pasangAlat(kode, el), segar: () => true });
export default {
  skema: { Kapal: { awalan: 'KPL', bawaan: () => ({ Data: {}, Tabel: [], IMO: '', Catatan: '' }) }, RiwayatHitung: { awalan: 'HTG', bawaan: () => ({ Input: {}, Satuan: {}, DataKapal: {}, Hasil: {}, Catatan: '', KapalID: '', NamaKapal: '' }) } },
  halaman: [hal('marine', 'Marine Tools', { sub: '', warna: 'biru', gambar: gambarUtama }), halAlat('ukc'), halAlat('draft'), hal('riwayat-hitung', 'Riwayat Hitung', { gambar: gambarRiwayat, pasang: pasangRiwayat }), hal('data-kapal', 'Data Kapal', { gambar: gambarKapal, pasang: (el) => el.addEventListener('click', (e) => { if (e.target.closest('[data-kapal-baru]')) aturKapal(''); }) })],
  siap() {
    daftarBuka('Kapal', aturKapal); daftarBuka('RiwayatHitung', bukaHitung);
    daftarCari((q) => [...kapal().filter((k) => `${k.Nama} ${k.IMO}`.toLowerCase().includes(q)).map((k) => ({ ent: 'Kapal', id: k.ID, judul: k.Nama, ket: 'Data kapal', ikon: 'kapal' })), ...riwayat().filter((r) => `${r.Judul} ${ALAT[r.Kode].nama}`.toLowerCase().includes(q)).map((r) => ({ ent: 'RiwayatHitung', id: r.ID, judul: r.Judul, ket: `${ALAT[r.Kode].nama}, ${nilai(r.Hasil.utama, r.Satuan)}`, ikon: ALAT[r.Kode].ikon }))]);
  }
};
