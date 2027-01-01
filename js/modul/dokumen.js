/* Document Studio: template Google Docs, draf surat dengan pratinjau langsung, nomor otomatis, terbit, revisi, dan batal. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, laci, pesan, menu, tanya, bidang, pilihan, saklar, salahIsi, kosong, kepalaHal } from '../inti/ui.js';
import { tgl, waktuIso, isoKeTgl, kecil } from '../inti/format.js';
import { daftarBuka, daftarCari, daftarTambah } from '../inti/layanan.js';
import { bukaRiwayat } from '../inti/bersama.js';
import { unduh, unduhExcel, unduhPdf } from '../inti/ekspor.js';

const S = { t: '', q: '', jenis: '', pilih: '', mode: 'isian' }, lebar = matchMedia('(min-width: 1024px)'), CONTOH = () => !!window.NEXIQ.kirim;
const STATUS = { Draf: ['Draf', 'p-Sedang'], Proses: ['Belum selesai', 'p-Tinggi'], Terbit: ['Terbit', 'ok'], Revisi: ['Revisi', 'kerja'], Batal: ['Batal', 'batal'] };
const TAB = [['', 'Semua'], ['Draf', 'Draf'], ['Terbit', 'Terbit'], ['Revisi', 'Revisi'], ['Batal', 'Batal']];
const st = (d) => d.Status || 'Draf', tpl = (d) => D.ambil('Template', d.TemplateID), pengatur = () => ['Owner', 'Admin'].includes(D.saya().Peran);
const surat = () => D.semua('Dokumen').sort((a, b) => a.DiubahPada < b.DiubahPada ? 1 : -1), templat = () => D.semua('Template').filter((t) => t.DocsID).sort((a, b) => a.Nama.localeCompare(b.Nama, 'id'));
const jenisDok = (d) => d.JenisSurat || tpl(d)?.JenisSurat || tpl(d)?.Nama || 'Tanpa template', judulDok = (d) => d.Perihal || d.Isian?.nama_kapal || jenisDok(d), lencana = (d) => html`<span class="lencana ${STATUS[st(d)][1]}">${STATUS[st(d)][0]}</span>`;

/* ---------- nomor: aturannya sama dengan server, hanya untuk perkiraan di layar */
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const teksNomor = (pola, kode, t, no) => pola.replace(/\{(\w+)(?::(\d))?\}/g, (m, k, n) => ({ NO: String(no).padStart(+n || 1, '0'), KODE: kode, BULAN_ROMAWI: ROMAWI[+t.slice(5, 7) - 1], BULAN: t.slice(5, 7), TAHUN: n === '2' ? t.slice(2, 4) : t.slice(0, 4), TANGGAL: t.slice(8, 10) })[k] ?? m);
const periode = (r, t) => r === 'Bulanan' ? t.slice(0, 7) : r === 'Tahunan' ? t.slice(0, 4) : '-';
const terakhir = (kode, per) => +D.semua('PenomoranSurat').find((r) => r.Kode.toUpperCase() === kode.toUpperCase() && r.Periode === per)?.NomorTerakhir || 0;
function perkiraan(t, tanggal) { const pakai = new Set(D.semua('Dokumen').map((d) => (d.NomorSurat || '').toUpperCase())); let n = terakhir(t.Kode, periode(t.ResetNomor, tanggal)), x; do x = teksNomor(t.PolaNomor, t.Kode, tanggal, ++n); while (pakai.has(x.toUpperCase())); return x; }
function periksaPola(p, r) {
  if (!/\{NO(:[1-6])?\}/.test(p)) return 'Pola nomor harus memuat {NO} atau {NO:3}.'; if (/[{}]/.test(p.replace(/\{(NO(:[1-6])?|KODE|BULAN_ROMAWI|BULAN|TAHUN(:2)?|TANGGAL)\}/g, ''))) return 'Pola nomor memuat kode yang tidak dikenal.';
  if (r !== 'Tanpa' && !/\{TAHUN(:2)?\}/.test(p)) return 'Tambahkan {TAHUN}, agar nomor tahun depan tidak sama.'; if (r === 'Bulanan' && !/\{BULAN(_ROMAWI)?\}/.test(p)) return 'Tambahkan {BULAN} atau {BULAN_ROMAWI}, agar nomor bulan depan tidak sama.'; return '';
}

/* ---------- pratinjau kertas dari model template */
const bersihNama = (s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
function kertasSurat(d, t) {
  if (!t) return html`<div class="kertas-s kosong-s"><p>Template surat ini sudah dihapus. Isi surat resmi tetap ada pada berkas PDF dan Word.</p></div>`;
  const m = t.Model || {}, label = Object.fromEntries(t.DaftarIsian.map((f) => [f.k, f])), tg = d.TanggalSurat ? tgl(d.TanggalSurat) : '';
  if (m.besar) return html`<div class="kertas-s kosong-s"><p>Template ini terlalu panjang untuk pratinjau langsung. Hasil lengkap terlihat setelah surat terbit.</p></div>`;
  const auto = { nomor: [d.NomorSurat, 'Nomor otomatis saat terbit'], tanggal: [tg, 'Tanggal surat'], perihal: [d.Perihal, 'Perihal'], tujuan: [d.Tujuan, 'Tujuan'] }; auto.nomor_surat = auto.nomor; auto.tanggal_surat = auto.tanggal;
  const isi = (k) => { const f = label[k], v = f ? (d.Isian[k] || '') : '', a = f ? [f.jenis === 'tgl' && v ? tgl(v) : v, f.label] : auto[k]; return !a ? html`<mark>${k}</mark>` : a[0] ? html`${a[0]}` : f && !f.wajib ? '' : html`<mark>${a[1]}</mark>`; };
  const potong = ([s, g = '']) => { const x = s.split(/(\{\{[^{}]+\}\})/).filter(Boolean).map((y) => y.startsWith('{{') ? isi(bersihNama(y.slice(2, -2))) : html`${y}`); return g ? html`<span class="${[...g].map((c) => 's' + c).join(' ')}">${x}</span>` : html`${x}`; };
  let urut = 0;
  const blok = (b) => { if (b.t === 't') return html`<table class="${b.g ? 'bergaris' : ''}"><tbody>${b.x.map((r) => html`<tr>${r.map((c) => html`<td>${c.map(blok)}</td>`)}</tr>`)}</tbody></table>`;
    urut = b.t === 'l' && b.o ? urut + 1 : 0; return html`<p class="${b.a ? 'r' + b.a : ''} ${b.h ? 'h' + b.h : ''} ${b.t === 'l' ? 'butir' : ''}">${b.t === 'l' ? html`<i>${b.o ? urut + '.' : '•'}</i>` : ''}${b.g ? html`<em class="gbr">Gambar</em>` : ''}${b.r.length ? b.r.map(potong) : html`<br>`}</p>`; };
  const bagian = (k) => m[k]?.length ? html`<div class="s-${k}">${m[k].map(blok)}</div>` : '';
  return html`<div class="kertas-s ${st(d) === 'Batal' ? 'batal-s' : ''}">${bagian('h')}${bagian('b')}${bagian('f')}</div>`;
}

/* ---------- daftar */
const kartu = (d) => html`<li class="cat dok ${d.ID === S.pilih ? 'dipilih' : ''}" role="button" tabindex="0" ${lebar.matches ? html`data-c="${d.ID}"` : html`data-buka="Dokumen:${d.ID}"`}><div>${lencana(d)}<span class="no">${d.NomorSurat || 'Belum bernomor'}</span></div><b>${judulDok(d)}</b><p class="cuplik">${d.Tujuan ? `Tujuan: ${d.Tujuan}` : 'Tujuan belum diisi'}</p><small><span>${jenisDok(d)}</span><time>${d.DiterbitkanPada ? tgl(d.TanggalSurat, true) : waktuIso(d.DiubahPada)}</time></small></li>`;
function saringan() {
  const semua = surat(), jenis = [...new Set(semua.map(jenisDok))].sort(), q = S.q.toLowerCase(); if (S.jenis && !jenis.includes(S.jenis)) S.jenis = '';
  const di = semua.filter((d) => (!S.jenis || jenisDok(d) === S.jenis) && (!q || `${d.NomorSurat || ''} ${d.Perihal} ${d.Tujuan} ${jenisDok(d)} ${Object.values(d.Isian || {}).join(' ')}`.toLowerCase().includes(q))), pas = (k) => (d) => !k || (k === 'Draf' ? ['Draf', 'Proses'].includes(st(d)) : st(d) === k);
  return { semua, jenis, n: Object.fromEntries(TAB.map(([k]) => [k, di.filter(pas(k)).length])), d: di.filter(pas(S.t)) };
}
const isiDaftar = ({ d, n, semua }) => html`<div class="saring" data-gulir="tab-dok">${TAB.map(([k, l]) => html`<button type="button" class="cip" data-t="${k}" aria-pressed="${S.t === k}">${l} (${n[k]})</button>`)}</div><div class="cat-gulir" data-gulir="dok">${d.length ? html`<ul class="catatan">${d.slice(0, 200).map(kartu)}</ul>${d.length > 200 ? html`<p class="redup pad">Menampilkan 200 surat terbaru. Gunakan pencarian untuk surat lama.</p>` : ''}` : semua.length ? kosong('cari', 'Tidak ada surat yang cocok', 'Coba kata kunci, status, atau jenis lain.') : kosong('dokumen', 'Belum ada surat', 'Surat yang Anda buat tampil di sini.')}</div>`;
function gambar() {
  const ada = templat().length, x = saringan(); if (lebar.matches && !x.semua.some((d) => d.ID === S.pilih)) S.pilih = x.d[0]?.ID || '';
  const kepala = kepalaHal('Document Studio', 'Surat resmi dari template Google Docs, bernomor otomatis', ada ? html`<button class="bt ikon-hp" type="button" data-unduh-d aria-label="Unduh daftar surat">${ikon('unduh')}<span>Unduh daftar</span></button>${pengatur() ? html`<button class="bt ikon-hp" type="button" data-kelola aria-label="Kelola template">${ikon('template')}<span>Kelola Template</span></button>` : ''}<button class="bt utama lebar" type="button" data-tambah="surat">${ikon('tambah')}Buat Surat Baru</button>` : '');
  if (!ada && !x.semua.length) return html`${kepala}<section class="kartu mulai-d">${kosong('dokumen', 'Siapkan template pertama', pengatur() ? 'Pakai surat Word atau Google Docs milik Anda, atau mulai dari empat contoh yang dapat diubah.' : 'Template dibuat oleh pemilik aplikasi.')}${pengatur() ? tombolTemplate() : ''}<p class="redup">Tulis bagian yang berubah dengan kurung kurawal ganda, misalnya <code>{{nama_kapal}}</code>. NEXIQ membuat formulirnya otomatis.</p></section>`;
  return html`${kepala}<div class="dua"><section class="kartu panel-daftar"><div class="cari-d"><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-dok" value="${S.q}" placeholder="Cari nomor, perihal, atau kapal…" aria-label="Cari surat"></label>${x.jenis.length > 1 ? html`<select id="jenis-dok" aria-label="Jenis surat"><option value="">Semua jenis</option>${x.jenis.map((j) => html`<option ${S.jenis === j ? html`selected` : ''}>${j}</option>`)}</select>` : ''}</div><div data-daftar>${isiDaftar(x)}</div></section><section class="kartu panel-isi" data-panel></section></div>`;
}

/* ---------- satu surat: formulir dan pratinjau. Dipakai panel laptop dan laci HP. */
const isian = (f, v) => f.jenis === 'panjang' ? html`<label class="bd penuh"><span>${f.label}${f.wajib ? '' : ' (opsional)'}</span><textarea name="i.${f.k}" rows="4" maxlength="8000">${v}</textarea></label>` : bidang('i.' + f.k, f.label + (f.wajib ? '' : ' (opsional)'), v, { jenis: f.jenis === 'tgl' ? 'date' : 'text', maks: 2000 });
function isiSurat(d) {
  const t = tpl(d), s = st(d), draf = s === 'Draf', induk = d.IndukID && D.ambil('Dokumen', d.IndukID);
  const info = draf ? (induk ? `Revisi dari ${induk.NomorSurat}` : t ? `Nomor berikutnya: ${perkiraan(t, d.TanggalSurat || D.hariIni())}` : 'Template sudah dihapus') : s === 'Proses' ? `${d.NomorSurat}, berkas belum jadi` : d.NomorSurat;
  const tombol = draf ? html`<button type="button" class="bt utama" data-terbit ${t ? '' : html`disabled`}>${ikon('cap')}Terbitkan</button>` : s === 'Proses' ? html`<button type="button" class="bt utama" data-terbit ${t ? '' : html`disabled`}>${ikon('putar')}Coba lagi</button>` : html`<button type="button" class="bt" data-berkas="pdf">${ikon('pdf')}PDF</button><button type="button" class="bt" data-berkas="word">${ikon('word')}Word</button>`;
  const kepala = html`<header class="alat-isi kepala-d"><div>${lencana(d)}<b>${info}</b><small class="simpanan" role="status"></small></div>${tombol}<button type="button" class="bt ikon" data-lagi-d aria-label="Tindakan lain">${ikon('lagi')}</button></header>`;
  const ket = s === 'Batal' ? html`<p class="sapa polos">${ikon('tolak')}<span>Dibatalkan. Alasan: ${d.AlasanBatal}. Nomornya tidak dipakai lagi.</span></p>` : s === 'Proses' ? html`<p class="sapa polos">${ikon('info')}<span>Nomor sudah dikunci untuk surat ini, tetapi PDF dan Word belum selesai dibuat.</span></p>` : '';
  if (!draf) return html`${kepala}<div class="dok-kerja baca"><div class="dok-kertas" data-gulir="kertas">${ket}<p class="redup">Diterbitkan ${d.DiterbitkanPada ? kecil(waktuIso(d.DiterbitkanPada)) : 'belum selesai'}. Berkas resmi adalah PDF dan Word. Tampilan di bawah adalah ringkasannya.</p>${kertasSurat(d, t)}</div></div>`;
  const auto = t?.Model?.auto || [], f = t?.DaftarIsian || [];
  return html`${kepala}<div class="seg mode-d" role="group">${[['isian', 'Isian'], ['kertas', 'Pratinjau']].map(([k, n]) => html`<button type="button" data-mode="${k}" aria-pressed="${S.mode === k}">${n}</button>`)}</div><div class="dok-kerja" data-m="${S.mode}"><div class="dok-form" data-gulir="form">${bidang('Perihal', auto.includes('perihal') ? 'Perihal' : 'Perihal (untuk arsip)', d.Perihal)}${bidang('Tujuan', auto.includes('tujuan') ? 'Tujuan' : 'Tujuan (untuk arsip)', d.Tujuan, { maks: 300 })}${bidang('TanggalSurat', 'Tanggal surat', d.TanggalSurat, { jenis: 'date' })}${f.map((x) => isian(x, d.Isian[x.k] || ''))}</div><div class="dok-kertas" data-gulir="kertas">${kertasSurat(d, t)}</div></div>`;
}
let P = null;                                                     // surat yang sedang terbuka: { id, kotor, dari, simpan, el }
function pasangSurat(el, id, tutup) {
  P?.simpan(); P = null; const d = D.ambil('Dokumen', id);
  if (!d || d.DihapusPada) { el.innerHTML = kosong('dokumen', 'Pilih atau buat surat', 'Formulir dan pratinjau tampil di sini.'); return; }
  el.innerHTML = isiSurat(d); const q = (s) => $(s, el), stt = q('.simpanan'); let tunggu = 0, lukis = 0;
  const nilai = () => { const o = { Isian: { ...D.ambil('Dokumen', id).Isian } }; el.querySelectorAll('.dok-form [name]').forEach((e) => { if (e.name.startsWith('i.')) o.Isian[e.name.slice(2)] = e.value; else o[e.name] = e.value.trim(); }); if (!o.TanggalSurat) delete o.TanggalSurat; return o; };
  const me = P = { id, el, dari: d.DiubahPada, kotor: false, simpan: () => { clearTimeout(tunggu); if (!me.kotor) return; me.kotor = false; D.ubah('Dokumen', id, nilai()); me.dari = D.ambil('Dokumen', id)?.DiubahPada; stt.textContent = 'Tersimpan'; } };
  const ulang = () => pasangSurat(el, id, tutup);
  el.oninput = (e) => {
    if (!e.target.closest('.dok-form')) return; me.kotor = true; stt.textContent = 'Menyimpan…'; clearTimeout(tunggu); tunggu = setTimeout(me.simpan, 1500);
    if (!lukis) lukis = requestAnimationFrame(() => { lukis = 0; const x = { ...D.ambil('Dokumen', id), ...nilai() }, k = q('.dok-kertas'), t = tpl(x), g = k?.scrollTop; if (!k) return; k.innerHTML = kertasSurat(x, t); k.scrollTop = g; if (e.target.name === 'TanggalSurat' && t && !x.IndukID) q('.kepala-d b').textContent = `Nomor berikutnya: ${perkiraan(t, x.TanggalSurat || D.hariIni())}`; });
  };
  el.onfocusin = null; el.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset;
    if (k.mode) { S.mode = k.mode; q('.dok-kerja').dataset.m = k.mode; q('.mode-d').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if ('terbit' in k) terbitkan(b, id, me, ulang, el); if (k.berkas) ambilBerkas(b, id, k.berkas);
    if ('lagiD' in k) { me.simpan(); const c = D.ambil('Dokumen', id), s = st(c), jadi = s === 'Terbit' || s === 'Revisi';
      menu(b, [jadi && { label: 'Buat revisi', ikon: 'revisi', fn: () => revisi(b, id, tutup) }, s !== 'Draf' && c.DocsID && { label: 'Buka di Google Docs', ikon: 'luar', fn: () => bukaDocs(c.DocsID) }, { label: 'Salin menjadi surat baru', ikon: 'dokumen', fn: () => { const t = tpl(c); if (!t) return pesan('Template surat ini sudah dihapus.', { jenis: 'galat' }); tutup?.(); suratBaru(t, c); } }, { label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => bukaRiwayat('Dokumen', id, ulang) },
        jadi || s === 'Proses' ? { label: 'Batalkan surat', ikon: 'tolak', bahaya: true, fn: () => batalkan(id, ulang) } : s === 'Draf' && { label: 'Hapus draf', ikon: 'hapus', bahaya: true, fn: () => { me.kotor = false; P = null; tutup?.(); D.hapus('Dokumen', id); pesan('Draf dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Dokumen', id) } }); } }]); }
  };
}

/* ---------- tindakan pada surat */
const sibuk = async (b, teks, f) => { const isi = b.innerHTML; b.disabled = true; if (teks) b.innerHTML = html`${ikon('jalan', 'berputar')}${teks}`; try { return await f(); } catch (e) { pesan(e.message, { jenis: 'galat', lama: 9000 }); D.sinkron(); return false; } finally { b.disabled = false; b.innerHTML = isi; } };
function belumDiisi(d, t) { const auto = t.Model?.auto || []; return [...['Perihal', 'Tujuan'].filter((k) => auto.includes(k.toLowerCase()) && !d[k]), ...t.DaftarIsian.filter((f) => f.wajib && !(d.Isian[f.k] || '').trim()).map((f) => 'i.' + f.k)]; }
async function terbitkan(b, id, me, ulang, el) {
  me.simpan(); const d = D.ambil('Dokumen', id), t = tpl(d), k = st(d) === 'Draf' ? belumDiisi(d, t) : [];
  if (k.length) { if (S.mode !== 'isian') $('[data-mode=isian]', el)?.click(); k.forEach((n) => { const e = el.querySelector(`[name="${n}"]`); if (e) { e.setAttribute('aria-invalid', 'true'); e.addEventListener('input', () => e.removeAttribute('aria-invalid'), { once: true }); } }); el.querySelector(`[name="${k[0]}"]`)?.focus(); return pesan(`${k.length} isian wajib belum lengkap.`, { jenis: 'galat' }); }
  if (!navigator.onLine) return pesan('Terbitkan surat memerlukan internet. Draf Anda sudah tersimpan.', { jenis: 'galat' });
  if (st(d) === 'Draf' && !(await tanya({ judul: 'Terbitkan surat?', isi: 'Nomor diambil otomatis dan surat dikunci. Perbaikan sesudahnya dibuat sebagai revisi.', ya: 'Terbitkan' }))) return;
  const r = await sibuk(b, 'Membuat PDF dan Word', () => D.aksi('dokumen.terbit', { ID: id }, { batas: 240000 })); if (P?.id === id) ulang(); if (r) pesan(`Surat terbit dengan nomor ${r.NomorSurat}.`, { lama: 7000 });
}
function revisi(b, id, tutup) { sibuk(b, '', async () => { const r = await D.aksi('dokumen.revisi', { ID: id }); tutup?.(); bukaDokumen(r.ID); pesan('Draf revisi siap diubah. Surat lama tetap tersimpan.'); return true; }); }
function batalkan(id, ulang) {
  laci({ judul: 'Batalkan surat', kelas: 'kecil', isi: html`<p>Nomor surat tetap tercatat dan tidak dipakai lagi. Nama berkas di Drive diberi tanda BATAL.</p>${bidang('Alasan', 'Alasan', '', { maks: 300, contoh: 'Misalnya: salah tujuan' })}`, kaki: html`<button type="button" class="bt" data-n>Kembali</button><button type="submit" class="bt bahaya">Batalkan surat</button>`, pasang: (d, tutup, f) => {
    $('[data-n]', d).onclick = () => tutup(); f.addEventListener('submit', async () => { const v = f.elements.Alasan.value.trim(); if (!v) return salahIsi(f, 'Alasan', 'Isi alasan pembatalan.'); if (await sibuk($('[type=submit]', d), 'Membatalkan', () => D.aksi('dokumen.batal', { ID: id, Alasan: v }))) { tutup(); ulang(); pesan('Surat dibatalkan.'); } });
  } });
}
const BUKAN = 'Ini pratinjau dengan data contoh. Setelah NEXIQ dipasang, berkasnya dibuat di Google Drive Anda.';
const NANTI = 'Pratinjau ini tidak terhubung ke Google. Template Anda sendiri dapat ditambahkan setelah NEXIQ dipasang.';
const bukaDocs = (id) => CONTOH() ? pesan(BUKAN, { lama: 7000 }) : window.open(`https://docs.google.com/document/d/${id}/edit`, '_blank', 'noopener');
function ambilBerkas(b, id, jenis) { if (CONTOH()) return pesan(BUKAN, { lama: 7000 }); sibuk(b, 'Mengunduh', async () => { const r = await D.aksi('dokumen.unduh', { ID: id, Jenis: jenis }, { batas: 120000, ulang: 1 }); unduh(new Blob([Uint8Array.from(atob(r.Data), (c) => c.charCodeAt(0))], { type: r.Jenis }), r.Nama); return true; }); }
async function unduhDaftar(jenis) {
  const d = saringan().d, baris = d.map((x) => [x.NomorSurat || '', jenisDok(x), x.Perihal, x.Tujuan, x.TanggalSurat, STATUS[st(x)][0], x.DiterbitkanPada ? isoKeTgl(x.DiterbitkanPada) : '', x.AlasanBatal || '']);
  try { if (jenis === 'excel') unduhExcel([{ nama: 'Daftar surat', judul: 'Daftar surat NEXIQ', kolom: [['Nomor', 26], ['Jenis', 24], ['Perihal', 44], ['Tujuan', 34], ['Tanggal surat', 14], ['Status', 12], ['Diterbitkan', 14], ['Alasan batal', 28]], baris }], 'NEXIQ-daftar-surat');
  else await unduhPdf({ judul: 'Daftar Surat', ket: [S.t && STATUS[S.t][0], S.jenis, S.q && `"${S.q}"`].filter(Boolean).join(', ') || 'Semua surat', ringkasan: [['Jumlah surat', String(d.length)]], tabel: { kolom: ['Nomor', 'Jenis', 'Perihal', 'Tujuan', 'Tanggal', 'Status'], baris: baris.map((b) => [b[0], b[1], b[2], b[3], tgl(b[4]), b[5]]) } }, 'NEXIQ-daftar-surat'); pesan('Daftar surat diunduh.'); } catch (e) { pesan(e.message, { jenis: 'galat' }); }
}

/* ---------- surat baru: data tetap (perusahaan, kota, penanda tangan) diambil dari surat terakhir */
const TETAP = /perusahaan|kota_surat|penanda_tangan|pejabat/;
function suratBaru(t, salin) {
  const lama = D.semua('Dokumen').filter((d) => d.DiterbitkanPada || st(d) === 'Draf').sort((a, b) => a.DibuatPada < b.DibuatPada ? -1 : 1), Isian = {};
  t.DaftarIsian.forEach((f) => { let v = f.bawaan; if (!v && TETAP.test(f.k)) lama.forEach((d) => { if (d.Isian[f.k]) v = d.Isian[f.k]; }); Isian[f.k] = salin?.Isian[f.k] ?? v; });
  S.mode = 'isian'; bukaDokumen(D.tambah('Dokumen', { TemplateID: t.ID, TanggalSurat: D.hariIni(), Isian, Perihal: salin?.Perihal || '', Tujuan: salin?.Tujuan || '' }));
}
function pilihTemplate() {
  const l = templat().filter((t) => t.Aktif); if (!l.length) { if (!pengatur()) return pesan('Belum ada template aktif.', { jenis: 'galat' }); return templat().length ? kelola() : (location.hash = 'dokumen'); } if (l.length === 1) return suratBaru(l[0]);
  laci({ judul: 'Pilih template', isi: html`<ul class="daftar pilih-t">${l.map((t) => html`<li><button type="button" data-t="${t.ID}">${ikon('dokumen')}<span><b>${t.Nama}</b><small>${t.DaftarIsian.length} isian, nomor berikutnya ${perkiraan(t, D.hariIni())}</small></span></button></li>`)}</ul>`, pasang: (d, tutup) => { d.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { tutup(); suratBaru(D.ambil('Template', b.dataset.t)); } }; } });
}
function bukaDokumen(id) {
  const d = D.ambil('Dokumen', id); if (!d) return;
  if (lebar.matches) { S.pilih = id; S.q = ''; S.t = ''; S.jenis = ''; const el = document.querySelector('.hal-dokumen .dua')?.parentNode; if (el) { const q = $('#q-dok', el); q.value = ''; const j = $('#jenis-dok', el); if (j) j.value = ''; $('[data-daftar]', el).innerHTML = isiDaftar(saringan()); pasangSurat($('[data-panel]', el), id); } else if (document.querySelector('.hal-dokumen')) dispatchEvent(new Event('hashchange')); else location.hash = 'dokumen'; return; }
  const l = laci({ judul: jenisDok(d), kelas: 'lebar laci-dok', isi: html`<div data-surat></div>`, pasang: (x, tutup) => pasangSurat($('[data-surat]', x), id, tutup) }); l.then(() => { if (P?.id === id) { P.simpan(); P = null; } });
}

/* ---------- template */
const tombolTemplate = () => html`<div class="tombol sumber-t"><button type="button" class="bt" data-dari-docs>${ikon('tautan')}Dari Google Docs</button><label class="bt berkas">${ikon('word')}<span>Unggah Word</span><input type="file" accept=".docx" data-dari-word></label>${templat().length ? '' : html`<button type="button" class="bt utama" data-contoh>${ikon('tambah')}Buat 4 contoh</button>`}</div>`;
function pasangSumber(el, sesudah) {
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('dariDocs' in b.dataset) CONTOH() ? pesan(NANTI, { lama: 7000 }) : tempelTautan(sesudah); if ('contoh' in b.dataset) sibuk(b, 'Membuat template', async () => { await D.aksi('template.contoh', {}, { batas: 240000 }); pesan('Empat template siap dipakai. Teksnya dapat diubah di Google Docs.', { lama: 7000 }); sesudah(); return true; }); });
  el.addEventListener('change', (e) => { if (!('dariWord' in e.target.dataset)) return; const f = e.target.files[0], b = e.target.closest('label'); if (!f) return; if (CONTOH()) { e.target.value = ''; return pesan(NANTI, { lama: 7000 }); } e.target.value = ''; if (!/\.docx$/i.test(f.name)) return pesan('Pilih berkas Word berformat .docx.', { jenis: 'galat' }); if (f.size > 10485760) return pesan('Ukuran berkas maksimal 10 MB.', { jenis: 'galat' });
    const t = $('span', b), a = t.textContent; t.textContent = 'Mengunggah'; (async () => { try { const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.onerror = no; r.readAsDataURL(f); }), x = await D.aksi('template.unggah', { Nama: f.name, Data: data }, { batas: 240000 }); sesudah(); aturTemplate(x.ID, sesudah, true); } catch (x) { pesan(x.message || 'Berkas gagal diunggah.', { jenis: 'galat', lama: 9000 }); } t.textContent = a; })(); });
}
function tempelTautan(sesudah) {
  laci({ judul: 'Template dari Google Docs', kelas: 'kecil', isi: html`<p>Buka dokumennya di Google Docs, salin alamat di browser, lalu tempel di sini. Dokumen aslinya tidak diubah.</p>${bidang('Tautan', 'Tautan Google Docs', '', { maks: 400, contoh: 'https://docs.google.com/document/d/…' })}`, kaki: html`<button type="button" class="bt" data-n>Batal</button><button type="submit" class="bt utama">Tambahkan</button>`, pasang: (d, tutup, f) => {
    $('[data-n]', d).onclick = () => tutup(); f.addEventListener('submit', async () => { const v = f.elements.Tautan.value.trim(); if (!v) return salahIsi(f, 'Tautan', 'Tempel tautan Google Docs.'); const r = await sibuk($('[type=submit]', d), 'Membaca isian', () => D.aksi('template.tambah', { Tautan: v }, { batas: 120000 })); if (r) { tutup(); sesudah(); aturTemplate(r.ID, sesudah, true); } });
  } });
}
function kelola() {
  laci({ judul: 'Kelola template', kelas: 'lebar', isi: html`<div data-isi-t></div>`, pasang: (d) => {
    const k = $('[data-isi-t]', d), g = () => { const l = templat(); k.innerHTML = html`${tombolTemplate()}${l.length ? html`<ul class="daftar tmpl">${l.map((t) => html`<li><button type="button" data-atur="${t.ID}">${ikon('dokumen')}<span><b>${t.Nama}</b><small>${t.DaftarIsian.length} isian, nomor berikutnya ${perkiraan(t, D.hariIni())}</small></span>${t.Aktif ? '' : html`<em class="lencana">Nonaktif</em>`}${ikon('kanan')}</button></li>`)}</ul>` : html`<p class="redup">Belum ada template.</p>`}<p class="redup">Isian yang dikenali otomatis: <code>{{nomor_surat}}</code>, <code>{{tanggal_surat}}</code>, <code>{{perihal}}</code>, dan <code>{{tujuan}}</code>. Nama lain menjadi kolom formulir.</p>`; };
    g(); pasangSumber(k, g); k.addEventListener('click', (e) => { const b = e.target.closest('[data-atur]'); if (b) aturTemplate(b.dataset.atur, g); });
  } });
}
const POLA = ['{NO:3}/{KODE}/{BULAN_ROMAWI}/{TAHUN}', '{KODE}/{NO:3}/{BULAN_ROMAWI}/{TAHUN}', '{NO:3}/{KODE}/{BULAN}/{TAHUN}', '{NO:4}/{KODE}/{TAHUN}'];
function aturTemplate(id, sesudah, baru) {
  const t = D.ambil('Template', id); if (!t) return; const h = D.hariIni(), f = t.DaftarIsian;
  laci({ judul: baru ? 'Template baru' : 'Atur template', kelas: 'lebar', jaga: true, isi: html`${baru ? html`<p class="sapa polos">${ikon('info')}<span>${f.length ? `${f.length} isian ditemukan. Periksa kode dan pola nomornya.` : 'Belum ada isian {{…}} di dokumen ini. Tambahkan di Google Docs, lalu pilih Pindai ulang.'}</span></p>` : ''}
${bidang('Nama', 'Nama template', t.Nama, { maks: 120 })}<div class="baris2">${bidang('JenisSurat', 'Jenis surat', t.JenisSurat, { maks: 60, contoh: 'Misalnya: Surat Tugas' })}${bidang('Kode', 'Kode surat', t.Kode, { maks: 20, contoh: 'Misalnya: ST' })}</div><div class="baris2">${bidang('PolaNomor', 'Pola nomor', t.PolaNomor, { maks: 120, saran: POLA })}${pilihan('ResetNomor', 'Nomor mulai lagi dari 1', t.ResetNomor, [['Tahunan', 'Setiap tahun'], ['Bulanan', 'Setiap bulan'], ['Tanpa', 'Tidak pernah']])}</div>
<p class="contoh-n" role="status"></p><div class="baris2">${bidang('Akhir', 'Nomor terakhir yang sudah dipakai', '', { jenis: 'number', min: 0 })}</div><p class="redup">Kode pola: <code>{NO:3}</code> nomor tiga digit, <code>{KODE}</code>, <code>{BULAN_ROMAWI}</code>, <code>{BULAN}</code>, <code>{TAHUN}</code>, <code>{TAHUN:2}</code>.</p>${saklar('Aktif', 'Tampilkan saat membuat surat', t.Aktif)}
<div class="blok"><h3>Isian formulir</h3>${f.length ? html`<ul class="isian-t">${f.map((x, i) => html`<li data-i="${i}"><code>${x.k}</code><input name="l${i}" value="${x.label}" maxlength="80" aria-label="Label ${x.k}"><select name="j${i}" aria-label="Jenis ${x.k}">${[['teks', 'Teks'], ['panjang', 'Teks panjang'], ['tgl', 'Tanggal']].map(([v, n]) => html`<option value="${v}" ${v === x.jenis ? html`selected` : ''}>${n}</option>`)}</select><input name="b${i}" value="${x.bawaan}" maxlength="2000" placeholder="Isi awal (opsional)" aria-label="Isi awal ${x.k}"><label><input type="checkbox" name="w${i}" ${x.wajib ? html`checked` : ''}>Wajib</label></li>`)}</ul>` : html`<p class="redup">Tidak ada isian tambahan.</p>`}</div>`,
  kaki: html`<button type="button" class="bt ikon" data-lagi-t aria-label="Tindakan lain">${ikon('lain')}</button><button type="button" class="bt" data-pindai>${ikon('putar')}Pindai ulang</button><span class="jarak"></span><button type="submit" class="bt utama">Simpan</button>`, pasang: (d, tutup, x) => {
    const E = x.elements, per = () => periode(E.ResetNomor.value, h), awal = () => terakhir(E.Kode.value.trim(), per()); let sentuh = false;
    const contoh = () => { if (!sentuh) E.Akhir.value = awal(); const g = periksaPola(E.PolaNomor.value, E.ResetNomor.value); $('.contoh-n', d).className = 'contoh-n' + (g ? ' merah' : ''); $('.contoh-n', d).textContent = g || `Nomor berikutnya: ${teksNomor(E.PolaNomor.value, E.Kode.value.trim(), h, (+E.Akhir.value || 0) + 1)}`; }; contoh();
    E.Akhir.addEventListener('input', () => { sentuh = true; }); x.addEventListener('input', contoh); x.addEventListener('change', contoh);
    $('[data-pindai]', d).onclick = (e) => sibuk(e.currentTarget, 'Memindai', async () => { const r = await D.aksi('template.pindai', { ID: id }, { batas: 120000 }); tutup(); sesudah?.(); aturTemplate(id, sesudah); pesan(`${r.DaftarIsian.length} isian ditemukan.`); return true; });
    $('[data-lagi-t]', d).onclick = (e) => menu(e.currentTarget, [{ label: 'Ubah di Google Docs', ikon: 'luar', fn: () => bukaDocs(t.DocsID) }, { label: 'Hapus template', ikon: 'hapus', bahaya: true, fn: async () => { if (!(await tanya({ judul: 'Hapus template?', isi: 'Surat yang sudah terbit dan dokumen di Google Docs tidak ikut terhapus.', ya: 'Hapus', bahaya: true }))) return; tutup(); D.hapus('Template', id); sesudah?.(); pesan('Template dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => { D.pulihkan('Template', id); sesudah?.(); } } }); } }]);
    x.addEventListener('submit', async () => {
      const v = { Nama: E.Nama.value.trim(), JenisSurat: E.JenisSurat.value.trim(), Kode: E.Kode.value.trim(), PolaNomor: E.PolaNomor.value.trim(), ResetNomor: E.ResetNomor.value, Aktif: E.Aktif.checked, DaftarIsian: f.map((y, i) => ({ k: y.k, label: E['l' + i].value.trim() || y.k, jenis: E['j' + i].value, wajib: E['w' + i].checked, bawaan: E['b' + i].value })) }, g = periksaPola(v.PolaNomor, v.ResetNomor), no = Math.floor(+E.Akhir.value || 0);
      if (!v.Nama) return salahIsi(x, 'Nama', 'Isi nama template.'); if (!/^[A-Za-z0-9._ -]+$/.test(v.Kode)) return salahIsi(x, 'Kode', 'Kode hanya boleh berisi huruf, angka, titik, dan tanda hubung.'); if (g) return salahIsi(x, 'PolaNomor', g);
      if (sentuh && no !== awal() && !(await sibuk($('[type=submit]', d), 'Menyimpan', () => D.aksi('nomor.atur', { Kode: v.Kode, Periode: per(), NomorTerakhir: no })))) return;
      D.ubah('Template', id, v); tutup(true); sesudah?.(); pesan('Template disimpan.');
    });
  } });
}

/* ---------- halaman */
function pilih(el, id) { P?.simpan(); S.pilih = id; $('[data-daftar]', el).querySelectorAll('.cat').forEach((x) => x.classList.toggle('dipilih', x.dataset.c === id)); pasangSurat($('[data-panel]', el), id); }
/* Formulir yang sedang diketik tidak digambar ulang oleh sinkron. */
function segar(el) {
  const k = $('[data-daftar]', el); if (!k || !P) return false; const c = D.ambil('Dokumen', P.id), x = saringan(); if (lebar.matches && (!c || c.DihapusPada)) return false; if (x.jenis.length > 1 !== !!$('#jenis-dok', el) && !P.kotor && !el.contains(document.activeElement)) return false;
  const g = [...k.querySelectorAll('[data-gulir]')].map((y) => [y.scrollTop, y.scrollLeft]); k.innerHTML = isiDaftar(x); k.querySelectorAll('[data-gulir]').forEach((y, i) => { if (g[i]) [y.scrollTop, y.scrollLeft] = g[i]; });
  if (c && !P.kotor && !P.el.contains(document.activeElement) && c.DiubahPada !== P.dari) pasangSurat(P.el, P.id, P.tutup);
  return true;
}
function pasang(el, ulang) {
  const k = $('[data-daftar]', el); if ($('.mulai-d', el)) pasangSumber($('.mulai-d', el), ulang);
  el.addEventListener('input', (e) => { if (e.target.id === 'q-dok') { S.q = e.target.value; k.innerHTML = isiDaftar(saringan()); } });
  el.addEventListener('change', (e) => { if (e.target.id === 'jenis-dok') { S.jenis = e.target.value; k.innerHTML = isiDaftar(saringan()); } });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), u = e.target.closest('[data-unduh-d]'); if (b) { S.t = b.dataset.t; k.innerHTML = isiDaftar(saringan()); } if (c) pilih(el, c.dataset.c); if (e.target.closest('[data-kelola]')) kelola(); if (u) menu(u, [{ label: 'Excel', ikon: 'excel', fn: () => unduhDaftar('excel') }, { label: 'PDF', ikon: 'pdf', fn: () => unduhDaftar('pdf') }]); });
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-c]')) { e.preventDefault(); pilih(el, e.target.dataset.c); } });
  const p = $('[data-panel]', el); if (p && lebar.matches) pasangSurat(p, S.pilih);
}
const lepas = (sementara) => { P?.simpan(); if (!sementara && lebar.matches) P = null; };
lebar.addEventListener('change', () => { P?.simpan(); P = null; if (document.querySelector('.hal-dokumen')) dispatchEvent(new Event('hashchange')); });

export default {
  skema: { Template: { awalan: 'TPL', bawaan: () => ({ DaftarIsian: [], Model: {} }) }, Dokumen: { awalan: 'DOK', bawaan: () => ({ TemplateID: '', Perihal: '', Tujuan: '', TanggalSurat: '', Isian: {} }) }, PenomoranSurat: { awalan: 'NMR' } },
  halaman: [{ id: 'dokumen', menu: 'Document Studio', judul: 'Document Studio', ikon: 'dokumen', grup: 'workspace', urut: 52, warna: 'emas', gambar, pasang, segar, lepas }],
  siap() {
    daftarBuka('Dokumen', bukaDokumen); daftarBuka('Template', (id) => aturTemplate(id));
    daftarTambah({ id: 'surat', modul: 'dokumen', urut: 5, label: 'Surat', ikon: 'dokumen', fn: pilihTemplate });
    daftarCari((q) => D.semua('Dokumen').filter((d) => `${d.NomorSurat || ''} ${d.Perihal} ${d.Tujuan} ${Object.values(d.Isian).join(' ')}`.toLowerCase().includes(q)).map((d) => ({ ent: 'Dokumen', id: d.ID, judul: judulDok(d), ket: `${STATUS[st(d)][0]}${d.NomorSurat ? ', ' + d.NomorSurat : ''}`, ikon: 'dokumen' })));
  }
};
