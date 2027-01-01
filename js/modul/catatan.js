/* Modul My Notes: dua panel di laptop, laci di HP. Teks berformat, daftar centang, label, sematan, tautan, dan lampiran. */
import { html, ikon, saring, mentah, keTeks } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, laci, pesan, menu, bidang, kosong, pilihan, kepalaHal } from '../inti/ui.js';
import { waktuIso, terbuka } from '../inti/format.js';
import { daftarBuka, daftarCari, daftarTambah, bukaData } from '../inti/layanan.js';
import { panelLampiran, bukaRiwayat } from '../inti/bersama.js';

const S = { q: '', label: '', pilih: '' }, teks = new Map(), lebar = matchMedia('(min-width: 1024px)');
const isiTeks = (c) => { const k = c.ID + c.DiubahPada; if (!teks.has(k)) { if (teks.size > 500) teks.clear(); teks.set(k, keTeks(c.Isi)); } return teks.get(k); };
const taut = (c) => c.TautanID && D.ambil('Tugas', c.TautanID);
const ISTIMEWA = { '*semat': (c) => c.Disematkan, '*tugas': (c) => !!c.TautanID };

/* ---------- daftar */
const kartu = (c) => html`<li class="cat ${c.ID === S.pilih ? 'dipilih' : ''}" role="button" tabindex="0" ${lebar.matches ? html`data-c="${c.ID}"` : html`data-buka="Catatan:${c.ID}"`}>${c.Disematkan ? ikon('sematkan', 'emas') : ''}<b>${c.Judul || 'Tanpa judul'}</b><p class="cuplik">${isiTeks(c).slice(0, 140) || 'Belum ada isi'}</p><small>${c.Label.slice(0, 3).map((l) => html`<span class="label">${l}</span>`)}<time>${waktuIso(c.DiubahPada)}</time></small></li>`;
function saringan() {
  const semua = D.semua('Catatan').filter((c) => !c.Diarsipkan), label = [...new Set(semua.flatMap((c) => c.Label))].sort(), q = S.q.toLowerCase(); if (S.label && !ISTIMEWA[S.label] && !label.includes(S.label)) S.label = '';
  const pas = ISTIMEWA[S.label] || ((c) => !S.label || c.Label.includes(S.label));
  return { semua, label, d: semua.filter((c) => (!q || `${c.Judul} ${isiTeks(c)} ${c.Label.join(' ')}`.toLowerCase().includes(q)) && pas(c)).sort((a, b) => (a.DiubahPada < b.DiubahPada ? 1 : -1)) };
}
function isiDaftar({ semua, label, d }) {
  const a = d.filter((c) => c.Disematkan), b = d.filter((c) => !c.Disematkan), chip = (v, n) => html`<button type="button" class="cip" data-label="${v}" aria-pressed="${S.label === v}">${n}</button>`;
  return html`<div class="saring" data-gulir="label">${chip('', `Semua (${semua.length})`)}${chip('*semat', 'Disematkan')}${chip('*tugas', 'Tugas')}${label.map((l) => chip(l, l))}</div><div class="cat-gulir" data-gulir="catatan">${d.length ? [['Disematkan', a], [a.length ? 'Terbaru' : 'Semua Catatan', b]].filter((x) => x[1].length).map(([n, x]) => html`<h3>${n}</h3><ul class="catatan">${x.map(kartu)}</ul>`) : S.q || S.label ? kosong('cari', 'Tidak ada catatan yang cocok', 'Coba kata kunci atau label lain.') : kosong('catatan', 'Belum ada catatan', 'Simpan hasil rapat, temuan inspeksi, atau ide di sini.')}</div>`;
}
function gambar() {
  const x = saringan();
  if (lebar.matches && S.pilih !== 'baru' && !x.semua.some((c) => c.ID === S.pilih)) S.pilih = (x.d.find((c) => c.Disematkan) || x.d[0])?.ID || '';
  return html`${kepalaHal('My Notes', 'Catatan operasional, inspeksi kapal, dan ide pribadi', html`<button class="bt utama lebar" type="button" data-tambah="catatan">${ikon('tambah')}Catatan Baru</button>`)}<div class="dua"><section class="kartu panel-daftar"><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-catatan" value="${S.q}" placeholder="Cari catatan…" aria-label="Cari catatan"></label><div data-daftar>${isiDaftar(x)}</div></section><section class="kartu panel-isi" data-panel></section></div>`;
}

/* ---------- kertas: teks berformat dan daftar centang. Butir centang disimpan sebagai paragraf berawalan ☐ atau ☑. */
const ALAT = [['bold', 'tebal', 'Tebal'], ['italic', 'miring', 'Miring'], ['underline', 'garis', 'Garis bawah'], ['formatBlock:h3', 'judul', 'Judul bagian'], ['insertUnorderedList', 'poin', 'Daftar poin'], ['insertOrderedList', 'nomor', 'Daftar bernomor'], ['centang', 'cek', 'Daftar centang']];
const alatTeks = html`<div class="alat-teks" role="toolbar" aria-label="Format teks">${ALAT.map(([k, i, n]) => html`<button type="button" class="bt ikon" data-f="${k}" aria-label="${n}" title="${n}">${ikon(i)}</button>`)}</div>`;
const kertas = (isi) => html`<div class="kertas" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Isi catatan" data-kosong="Tulis catatan di sini">${mentah(saring(isi))}</div>`;
const CK = /^\s*[☐☑]/;
function pasangKertas(akar) {
  const k = $('.kertas', akar), alat = $('.alat-teks', akar); try { document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false); } catch { }
  const hias = () => k.querySelectorAll('p').forEach((p) => { const t = p.textContent; p.classList.toggle('ck', CK.test(t)); p.classList.toggle('ya', /^\s*☑/.test(t)); });
  const blok = () => { let n = getSelection().anchorNode; while (n && n !== k && n.parentNode !== k) n = n.parentNode; return n && n !== k && n.nodeName === 'P' ? n : null; };
  const awal = (p) => { const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data.trim()) return n; return null; };
  const ubah = () => k.dispatchEvent(new InputEvent('input', { bubbles: true }));
  const tukar = (p) => { const n = awal(p); n.data = n.data.replace(/[☐☑]/, (c) => c === '☐' ? '☑' : '☐'); hias(); ubah(); };
  alat.addEventListener('mousedown', (e) => e.preventDefault());
  alat.onclick = (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return; if (!k.contains(getSelection().anchorNode)) k.focus(); const [x, v] = b.dataset.f.split(':');
    if (x !== 'centang') return void document.execCommand(x, false, v && document.queryCommandValue('formatBlock').toLowerCase() === v ? 'p' : v);
    if (!blok()) document.execCommand('formatBlock', false, 'p');
    const p = blok(); if (!p) return; const n = awal(p);
    if (n && CK.test(n.data)) n.data = n.data.replace(/^\s*[☐☑]\s?/, '');
    else { if (!n) p.textContent = ''; const t = document.createTextNode('☐\u00a0'); p.insertBefore(t, p.firstChild); const r = document.createRange(); if (n) { r.selectNodeContents(p); r.collapse(false); } else r.setStart(t, 2); getSelection().removeAllRanges(); getSelection().addRange(r); }
    hias(); ubah();
  };
  k.addEventListener('click', (e) => { const p = e.target.closest?.('p.ck'); if (p && e.clientX - p.getBoundingClientRect().left < 38) { e.preventDefault(); tukar(p); } });
  k.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey) return; const p = blok(); if (!p || !CK.test(p.textContent)) return; e.preventDefault();
    if (!p.textContent.replace(/[☐☑\s]/g, '')) { p.textContent = ''; p.append(document.createElement('br')); hias(); const r = document.createRange(); r.setStart(p, 0); getSelection().removeAllRanges(); getSelection().addRange(r); return ubah(); }
    document.execCommand('insertParagraph'); document.execCommand('insertText', false, '☐\u00a0'); hias();
  });
  k.addEventListener('input', hias);
  k.addEventListener('paste', (e) => { e.preventDefault(); const h = e.clipboardData.getData('text/html'); if (h) document.execCommand('insertHTML', false, saring(h)); else document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); hias(); });
  hias(); return () => { const isi = saring(k.innerHTML); return keTeks(isi) ? isi : ''; };
}
const bacaLabel = (v) => [...new Set(v.split(',').map((x) => x.trim().slice(0, 30)).filter(Boolean))].slice(0, 10);
const opsiTugas = (c) => [['', 'Tidak ditautkan'], ...D.semua('Tugas').filter((t) => terbuka(t) || t.ID === c.TautanID).map((t) => [t.ID, t.Judul.slice(0, 70)])];
const hapus = (id) => { D.hapus('Catatan', id); pesan('Catatan dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Catatan', id) } }); };
const arsipkan = (c) => { D.ubah('Catatan', c.ID, { Diarsipkan: !c.Diarsipkan }); pesan(c.Diarsipkan ? 'Catatan dikembalikan.' : 'Catatan diarsipkan.'); };

/* ---------- panel kanan (laptop): tersimpan otomatis saat jeda mengetik */
let P = null;                                                     // { id, awal, kotor, simpan, dari }
function pasangPanel(el) {
  if (!el) return; P?.simpan(); P = null; const baru = S.pilih === 'baru', c = baru ? { ...bawaan(), ...S.awal } : D.ambil('Catatan', S.pilih);
  if (!c) { el.innerHTML = kosong('catatan', 'Pilih atau buat catatan', 'Isi catatan tampil di sini.', html`<button class="bt utama" type="button" data-tambah="catatan">${ikon('tambah')}Catatan Baru</button>`); return; }
  const t = taut(c);
  el.innerHTML = html`<header class="alat-isi"><button type="button" class="bt ikon" data-semat aria-pressed="${c.Disematkan}" aria-label="Sematkan" title="Sematkan">${ikon('sematkan')}</button>${alatTeks}<span class="jarak"></span><small class="simpanan" role="status"></small>${baru ? '' : html`<button type="button" class="bt ikon" data-hapus aria-label="Hapus catatan" title="Hapus">${ikon('hapus')}</button><button type="button" class="bt ikon" data-lagi aria-label="Tindakan lain">${ikon('lagi')}</button>`}</header>
<div class="lembar" data-gulir="lembar"><input class="judul-c" id="judul-c" value="${c.Judul}" maxlength="200" placeholder="Judul catatan" aria-label="Judul catatan" autocomplete="off"><div class="meta-c"><span>${baru ? 'Catatan baru' : 'Diubah: ' + waktuIso(c.DiubahPada)}</span><label class="label-c">${ikon('label')}<input id="label-c" value="${c.Label.join(', ')}" placeholder="+ Label, pisahkan dengan koma" aria-label="Label" autocomplete="off"></label>${t ? html`<button type="button" class="cip" data-buka="Tugas:${t.ID}">${ikon('tautan')}<span>${t.Judul}</span></button>` : ''}</div>${kertas(c.Isi)}<div class="bawah-c">${pilihan('Tautan', 'Tautkan ke tugas', c.TautanID, opsiTugas(c))}${baru ? '' : html`<div class="lampiran"></div>`}</div></div>`;
  const baca = pasangKertas(el), q = (s) => $(s, el), st = q('.simpanan'); let semat = c.Disematkan, tunggu = 0;
  const isi = () => { const v = q('[name=Tautan]').value; return { Judul: q('#judul-c').value.trim(), Isi: baca(), Label: bacaLabel(q('#label-c').value), Disematkan: semat, TautanID: v, TautanJenis: v ? 'Tugas' : '' }; };
  P = { id: baru ? '' : c.ID, dari: c.DiubahPada, kotor: false, simpan: () => {
    clearTimeout(tunggu); const me = P; if (!me || !me.kotor) return; const v = isi(); if (v.Isi.length > 44000) { st.textContent = 'Terlalu panjang, bagi menjadi dua'; return; } if (!me.id && !v.Judul && !v.Isi) return; me.kotor = false;
    if (me.id) D.ubah('Catatan', me.id, v); else { me.id = D.tambah('Catatan', v); if (S.pilih === 'baru') S.pilih = me.id; }
    me.dari = D.ambil('Catatan', me.id)?.DiubahPada; st.textContent = 'Tersimpan';
  } };
  const ubah = () => { P.kotor = true; st.textContent = 'Menyimpan…'; clearTimeout(tunggu); tunggu = setTimeout(() => P?.simpan(), 1800); };
  el.oninput = (e) => { if (e.target.type !== 'file') ubah(); }; el.onchange = (e) => { if (e.target.name === 'Tautan') { ubah(); P.simpan(); } };
  q('[data-semat]').onclick = (e) => { semat = !semat; e.currentTarget.setAttribute('aria-pressed', semat); ubah(); P.simpan(); };
  q('#judul-c').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); q('.kertas').focus(); } };
  if (!baru) {
    panelLampiran(q('.lampiran'), 'Catatan', c.ID); q('[data-hapus]').onclick = () => { P.kotor = false; hapus(c.ID); };
    q('[data-lagi]').onclick = (e) => { P.simpan(); menu(e.currentTarget, [{ label: 'Arsipkan', ikon: 'arsip', fn: () => arsipkan(D.ambil('Catatan', c.ID)) }, { label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => bukaRiwayat('Catatan', c.ID, () => pasangPanel(el)) }]); };
  } else if (S.fokus) { S.fokus = false; (c.Judul ? q('.kertas') : q('#judul-c')).focus(); }
}
function pilih(el, id) { P?.simpan(); S.pilih = id; $('[data-daftar]', el).querySelectorAll('.cat').forEach((x) => x.classList.toggle('dipilih', x.dataset.c === id)); pasangPanel($('[data-panel]', el)); }
/* Data berubah: daftar digambar ulang, panel yang sedang diketik tidak disentuh. */
function segar(el) {
  const k = $('[data-daftar]', el); if (!k || !lebar.matches || !P) return false; const x = saringan(), c = P.id && D.ambil('Catatan', P.id);
  if (P.id && (!c || c.DihapusPada || c.Diarsipkan)) return false;
  const g = [...k.querySelectorAll('[data-gulir]')].map((y) => [y.scrollTop, y.scrollLeft]); k.innerHTML = isiDaftar(x); k.querySelectorAll('[data-gulir]').forEach((y, i) => { if (g[i]) [y.scrollTop, y.scrollLeft] = g[i]; });
  if (c && !P.kotor && !$('[data-panel]', el).contains(document.activeElement) && c.DiubahPada !== P.dari) pasangPanel($('[data-panel]', el));
  return true;
}
function pasang(el, ulang) {
  const k = $('[data-daftar]', el);
  el.addEventListener('input', (e) => { if (e.target.id === 'q-catatan') { S.q = e.target.value; lebar.matches ? k.innerHTML = isiDaftar(saringan()) : ulang(); } });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-label]'), c = e.target.closest('[data-c]'); if (b) { S.label = b.dataset.label; k.innerHTML = isiDaftar(saringan()); } if (c) pilih(el, c.dataset.c); });
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-c]')) { e.preventDefault(); pilih(el, e.target.dataset.c); } });
  if (lebar.matches) pasangPanel($('[data-panel]', el)); else P = null;
}
const lepas = (sementara) => { P?.simpan(); if (!sementara) { P = null; if (S.pilih === 'baru') S.pilih = ''; } };

lebar.addEventListener('change', () => { P?.simpan(); P = null; if (document.querySelector('.hal-catatan')) dispatchEvent(new Event('hashchange')); });

/* ---------- laci (HP dan tablet, atau arsip) */
const bawaan = () => ({ Judul: '', Isi: '', Label: [], Disematkan: false, Diarsipkan: false, TautanJenis: '', TautanID: '' });
function bukaCatatan(id, awal = {}) {
  const c = id ? D.ambil('Catatan', id) : { ...bawaan(), ...awal }; if (!c) return;
  if (lebar.matches && !c.Diarsipkan) {
    P?.simpan(); S.pilih = id || 'baru'; S.awal = awal; S.fokus = !id; S.q = ''; if (id) S.label = ''; const el = document.querySelector('.hal-catatan');
    if (el) { const k = $('#q-catatan', el); k.value = ''; $('[data-daftar]', el).innerHTML = isiDaftar(saringan()); pilih(el, S.pilih); } else location.hash = 'catatan'; return;
  }
  let semat = c.Disematkan;
  laci({ judul: id ? 'Catatan' : 'Catatan baru', kelas: 'lebar', jaga: true, isi: html`${bidang('Judul', 'Judul', c.Judul, { kelas: 'penuh judul', contoh: 'Judul catatan' })}<div class="editor">${alatTeks}${kertas(c.Isi)}</div><div class="baris2">${bidang('Label', 'Label, pisahkan dengan koma', c.Label.join(', '), { contoh: 'inspeksi, docking' })}${pilihan('Tautan', 'Tautkan ke tugas', c.TautanID, opsiTugas(c))}</div>${id ? html`<div class="lampiran"></div>` : ''}`,
  kaki: html`<button type="button" class="bt ikon" data-semat aria-pressed="${semat}" aria-label="Sematkan">${ikon('sematkan')}</button>${id ? html`<button type="button" class="bt ikon" data-lagi aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="button" class="bt" data-tutup2>Batal</button><button type="submit" class="bt utama">Simpan</button>`,
  pasang: (d, tutup, f) => {
    const E = f.elements, baca = pasangKertas(d);
    $('[data-semat]', d).onclick = (e) => { semat = !semat; e.currentTarget.setAttribute('aria-pressed', semat); d.dispatchEvent(new CustomEvent('input', { detail: 'ubah' })); };
    $('[data-tutup2]', d).onclick = () => $('[data-tutup]', d).click(); if (id) panelLampiran($('.lampiran', d), 'Catatan', id);
    if (id) $('[data-lagi]', d).onclick = (e) => menu(e.currentTarget, [c.TautanID && { label: 'Buka tugas terkait', ikon: 'tautan', fn: () => { tutup(); bukaData(c.TautanJenis, c.TautanID); } }, { label: c.Diarsipkan ? 'Keluarkan dari arsip' : 'Arsipkan', ikon: 'arsip', fn: () => { tutup(); arsipkan(c); } }, { label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => bukaRiwayat('Catatan', id, tutup) }, { label: 'Hapus', ikon: 'hapus', bahaya: true, fn: () => { tutup(); hapus(id); } }]);
    f.addEventListener('submit', () => {
      const v = { Judul: E.Judul.value.trim(), Isi: baca(), Label: bacaLabel(E.Label.value), Disematkan: semat, TautanID: E.Tautan.value, TautanJenis: E.Tautan.value ? 'Tugas' : '' };
      if (!v.Judul && !v.Isi) return pesan('Catatan masih kosong.', { jenis: 'galat' }); if (v.Isi.length > 44000) return pesan('Catatan terlalu panjang. Bagi menjadi dua catatan.', { jenis: 'galat' });
      id ? D.ubah('Catatan', id, v) : D.tambah('Catatan', v); tutup(true); pesan(id ? 'Perubahan disimpan.' : 'Catatan disimpan.');
    }); if (!id) (c.Judul ? $('.kertas', d) : E.Judul).focus();
  } });
}
export default {
  skema: { Catatan: { awalan: 'CTT', bawaan } },
  halaman: [{ id: 'catatan', menu: 'My Notes', judul: 'My Notes', ikon: 'catatan', grup: 'utama', urut: 50, gambar, pasang, segar, lepas }],
  siap() {
    daftarBuka('Catatan', bukaCatatan);
    daftarTambah({ id: 'catatan', modul: 'catatan', urut: 4, label: 'Catatan', ikon: 'catatan', fn: () => bukaCatatan(null) });
    daftarCari((q) => D.semua('Catatan').filter((c) => `${c.Judul} ${isiTeks(c)} ${c.Label.join(' ')}`.toLowerCase().includes(q)).map((c) => ({ ent: 'Catatan', id: c.ID, judul: c.Judul || 'Tanpa judul', ket: isiTeks(c).slice(0, 80), ikon: 'catatan' })));
  }
};
