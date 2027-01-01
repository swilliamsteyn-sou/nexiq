/* Contacts & Messages: kontak kerja, pesan massal, riwayat pesan, dan pengaturan notifikasi WhatsApp serta email. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { panggil } from '../inti/api.js';
import { $, laci, pesan, menu, tanya, bidang, pilihan, area, saklar, salahIsi, kosong, kepalaHal } from '../inti/ui.js';
import { waktuIso } from '../inti/format.js';
import { daftarBuka, daftarCari, daftarTambah } from '../inti/layanan.js';

const S = { t: 'kontak', q: '', segmen: '', draf: { Judul: '', Pesan: '', segmen: '', tag: '', ukuran: '10' } };
const TAB = [['kontak', 'Kontak', 'orang'], ['massal', 'Pesan massal', 'siar'], ['riwayat', 'Riwayat', 'riwayat'], ['notifikasi', 'Notifikasi', 'pengingat']];
const KEJADIAN = [['TENGGAT', 'Tenggat tugas', 'Sesuai pengingat pada setiap tugas'], ['TERLAMBAT', 'Tugas terlambat', 'Satu kali sehari'], ['PENGINGAT', 'Pengingat', 'Pada waktunya'], ['AGENDA', 'Agenda', 'Sesuai pengingat pada setiap agenda'], ['RINGKASAN', 'Ringkasan harian', 'Ringkasan email diatur di Settings']];
let info = null, infoT = 0;                                       // status token dan perangkat dari server

/* ---------- nomor, aturannya sama dengan server */
const hp08 = (v) => { const s = String(v || '').trim(), asing = /^(\+|00)/.test(s), d = s.replace(/\D/g, '').replace(/^00/, ''); return !d ? '' : /^62/.test(d) ? '0' + d.slice(2).replace(/^0+/, '') : asing ? '+' + d : /^8/.test(d) ? '0' + d : d; };
const hpValid = (v) => { const s = hp08(v); return s[0] === '+' ? /^\+[1-9]\d{7,14}$/.test(s) : /^08\d{7,12}$/.test(s); };
const hp62 = (v) => { const s = hp08(v); return s[0] === '+' ? s.slice(1) : '62' + s.slice(1); };
const hpTampil = (v) => hp08(v).replace(/^(\+?\d{4})(\d{4})(\d+)$/, '$1 $2 $3');

const kontak = () => D.semua('CRM_Kontak').sort((a, b) => a.Nama.localeCompare(b.Nama, 'id'));
const segmen = () => [...new Set(kontak().map((k) => k.Segmen).filter(Boolean))].sort(), tag = () => [...new Set(kontak().flatMap((k) => k.Tag))].sort();
const saringTeks = (q) => (k) => !q || `${k.Nama} ${k.NoWA} ${k.Email} ${k.Segmen} ${k.Info} ${k.Tag.join(' ')}`.toLowerCase().includes(q);
function ganda() { const g = {}; kontak().forEach((k) => { if (hpValid(k.NoWA)) (g[hp62(k.NoWA)] = g[hp62(k.NoWA)] || []).push(k); }); return Object.values(g).filter((x) => x.length > 1); }
/* Sama dengan aturan server: berhenti menerima, tidak terdaftar, dan nomor ganda tidak ikut. */
function sasaran() { const ada = new Set(); return D.semua('CRM_Kontak').filter((k) => !k.OptOut && k.StatusWA !== 'Tidak Terdaftar' && hpValid(k.NoWA) && (!S.draf.segmen || k.Segmen === S.draf.segmen) && (!S.draf.tag || k.Tag.includes(S.draf.tag)) && !ada.has(hp62(k.NoWA)) && ada.add(hp62(k.NoWA))); }
const punyaToken = () => !!info?.rahasia?.FONNTE_TOKEN?.ada;

/* ---------- tampilan */
const inisial = (n) => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
const statusWa = (k) => k.OptOut ? html`<span class="lencana">Berhenti menerima</span>` : !k.NoWA ? '' : k.StatusWA === 'Terdaftar' ? html`<span class="lencana ok">WhatsApp aktif</span>` : k.StatusWA === 'Tidak Terdaftar' ? html`<span class="lencana p-Tinggi">Tidak terdaftar</span>` : '';
function tabKontak() {
  const semua = kontak(), q = S.q.toLowerCase(), d = semua.filter((k) => saringTeks(q)(k) && (!S.segmen || k.Segmen === S.segmen)), g = ganda();
  return html`<div class="alat"><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-kontak" value="${S.q}" placeholder="Cari nama, nomor, atau label…" aria-label="Cari kontak"></label><button class="bt" type="button" data-impor-k>${ikon('impor')}<span>Impor</span></button><button class="bt" type="button" data-cek-wa aria-label="Periksa nomor" title="Periksa nomor">${ikon('pesan')}<span>Periksa nomor</span></button></div>
${segmen().length ? html`<div class="saring" data-gulir="segmen">${[['', 'Semua'], ...segmen().map((x) => [x, x])].map(([v, n]) => html`<button type="button" class="cip" data-segmen="${v}" aria-pressed="${S.segmen === v}">${n}<small>${v ? semua.filter((k) => k.Segmen === v).length : semua.length}</small></button>`)}</div>` : ''}
${g.length ? html`<div class="kartu sapa">${ikon('info')}<p>${g.length} nomor dipakai lebih dari satu kontak.</p><button type="button" class="bt kecil" data-gabung>Gabungkan</button></div>` : ''}
${d.length ? html`<ul class="kartu rapat kontak">${d.slice(0, 300).map((k) => html`<li><span class="bulat">${inisial(k.Nama)}</span><div class="inti" role="button" tabindex="0" data-buka="CRM_Kontak:${k.ID}"><b>${k.Nama}</b><small>${k.NoWA ? html`<span>${ikon('telepon')}${hpTampil(k.NoWA)}</span>` : ''}${k.Email && !k.NoWA ? html`<span>${ikon('surat')}${k.Email}</span>` : ''}${k.Info ? html`<span>${k.Info}</span>` : ''}</small></div>${statusWa(k)}${k.Segmen ? html`<span class="label">${k.Segmen}</span>` : ''}${(hpValid(k.NoWA) || k.Email) && !k.OptOut ? html`<button type="button" class="bt ikon" data-kirim="${k.ID}" aria-label="Kirim pesan ke ${k.Nama}">${ikon('pesan')}</button>` : ''}</li>`)}</ul>` : html`<div class="kartu">${S.q || S.segmen ? kosong('cari', 'Tidak ada kontak yang cocok', 'Ubah kata kunci atau segmen.') : kosong('orang', 'Belum ada kontak', 'Simpan nakhoda, agen, galangan, dan petugas pelabuhan di satu tempat.', html`<button class="bt utama" type="button" data-tambah="kontak">${ikon('tambah')}Tambah Kontak</button>`)}</div>`}`;
}
const WARNA = { Selesai: 'ok', Terkirim: 'ok', Gagal: 'p-Tinggi', Dihentikan: 'p-Sedang', Batal: '' };
function tabMassal() {
  const s = sasaran(), f = S.draf, b = D.semua('BlastWA').sort((x, y) => x.Tanggal < y.Tanggal ? 1 : -1);
  return html`<div class="dua-rata"><section class="kartu lembar-k"><h3>Pesan baru</h3>${info && !punyaToken() ? html`<p class="sapa polos">${ikon('info')}Isi token Fonnte di tab Notifikasi untuk mengirim pesan massal.</p>` : ''}<form id="f-massal" novalidate>${bidang('Judul', 'Judul untuk arsip Anda', f.Judul, { maks: 120, contoh: 'Misalnya: Undangan TOP Drill' })}<div class="baris3">${pilihan('segmen', 'Segmen', f.segmen, [['', 'Semua segmen'], ...segmen()])}${pilihan('tag', 'Label', f.tag, [['', 'Semua label'], ...tag()])}${pilihan('ukuran', 'Per kelompok', f.ukuran, [['10', '10 pesan'], ['20', '20 pesan'], ['50', '50 pesan']])}</div>${area('Pesan', 'Isi pesan', f.Pesan, 6)}<p class="redup">Gunakan {nama} dan {segmen} agar setiap pesan terasa pribadi. Pesan dikirim berkelompok dengan jeda acak 3 sampai 8 detik.</p><div class="tombol"><b class="jml">${s.length} penerima</b><span class="jarak"></span><button type="button" class="bt" data-lihat>Lihat penerima</button><button type="submit" class="bt utama" ${s.length && punyaToken() ? '' : html`disabled`}>${ikon('kirim')}Kirim</button></div></form></section>
<section class="kartu lembar-k"><h3>Pesan massal sebelumnya</h3>${b.length ? html`<ul class="daftar">${b.slice(0, 30).map((x) => html`<li class="blast"><div><b>${x.Judul}</b><span class="lencana ${WARNA[x.Status] || ''}">${x.Status}</span></div><small>${waktuIso(x.Tanggal)}, ${x.Sasaran}</small><progress max="${x.Total}" value="${x.Terkirim + x.Gagal}" aria-label="Kemajuan"></progress><small>${x.Terkirim} terkirim${x.Gagal ? `, ${x.Gagal} gagal` : ''} dari ${x.Total}</small>${x.Status === 'Berjalan' ? html`<button type="button" class="bt kecil" data-henti="${x.ID}">Hentikan</button>` : ''}</li>`)}</ul>` : html`<p class="redup">Belum ada pesan massal.</p>`}</section></div>`;
}
function tabRiwayat() {
  const a = D.semua('AntrianNotif').sort((x, y) => x.DibuatPada < y.DibuatPada ? 1 : -1).slice(0, 200), n = Object.fromEntries(KEJADIAN.map((k) => [k[0], k[1]]));
  return a.length ? html`<p class="redup pad">Pesan 30 hari terakhir.</p><ul class="kartu rapat kirim">${a.map((x) => html`<li>${ikon(x.Kanal === 'WA' ? 'pesan' : 'surat')}<div class="inti"><b>${x.Subjek || x.Pesan.replace(/[*_]/g, '').split('\n').slice(0, 2).join(' ').slice(0, 110)}</b><small><span>${x.NamaPenerima || hpTampil(x.Tujuan)}</span><span>${n[x.Event] || { BLAST: 'Pesan massal', MANUAL: 'Pesan langsung' }[x.Event] || ''}</span><span>${waktuIso(x.DikirimPada || x.DibuatPada)}</span>${x.Status === 'Gagal' ? html`<span class="merah">${x.Respon}</span>` : ''}</small></div><span class="lencana ${WARNA[x.Status] ?? ''}">${x.Status}</span>${x.Status === 'Gagal' ? html`<button type="button" class="bt kecil" data-ulang-p="${x.ID}">Kirim ulang</button>` : x.Status === 'Antri' ? html`<button type="button" class="bt kecil" data-batal="${x.ID}">Batalkan</button>` : ''}</li>`)}</ul>` : html`<div class="kartu">${kosong('riwayat', 'Belum ada pesan', 'Pesan yang dikirim NEXIQ tercatat di sini selama 30 hari.')}</div>`;
}
const matriks = () => { const m = D.setelan().NOTIF_MATRIKS || {}; return Object.fromEntries(KEJADIAN.map(([k]) => [k, { wa: true, email: false, ...m[k] }])); };
function tabNotif() {
  const s = D.setelan(), m = matriks(), t = info?.rahasia?.FONNTE_TOKEN, p = info?.perangkat;
  return html`<div class="dua-rata"><section class="kartu lembar-k"><h3>${ikon('pesan')}WhatsApp lewat Fonnte</h3><p class="redup">Notifikasi HP lewat Google Calendar tetap berjalan tanpa WhatsApp. Bagian ini bersifat tambahan.</p>
${!info ? html`<p class="redup">Memuat</p>` : info.galat ? html`<p class="merah">${info.galat}</p>` : html`<form id="f-token" novalidate>${bidang('token', 'Token perangkat', '', { jenis: 'password', contoh: t?.ada ? t.samar : 'Tempel token dari md.fonnte.com', maks: 200 })}<div class="tombol"><button type="submit" class="bt">${ikon('kunci')}Simpan token</button>${t?.ada ? html`<button type="button" class="bt" data-periksa>Periksa koneksi</button><button type="button" class="bt merah" data-hapus-token>Hapus</button>` : ''}</div><p class="redup">Token disimpan di Script Properties akun Google Anda, tidak di perangkat ini maupun di Sheets.</p></form>${p ? p.galat ? html`<p class="merah">${p.galat}</p>` : html`<p class="sapa polos ${p.tersambung ? 'baik' : ''}">${ikon(p.tersambung ? 'centang' : 'peringatan')}${p.tersambung ? 'Tersambung' : 'Belum tersambung, pindai ulang QR di Fonnte'}${p.nama ? `, ${p.nama}` : ''}${p.kuota ? `. Sisa kuota ${p.kuota}` : ''}</p>` : ''}`}
${bidang('NOTIF_NOMOR', 'Nomor WhatsApp Anda', s.NOTIF_NOMOR, { jenis: 'tel', contoh: '0812…', maks: 20 })}<div class="tombol"><button type="button" class="bt" data-uji-n="WA" ${punyaToken() && hpValid(s.NOTIF_NOMOR) ? '' : html`disabled`}>${ikon('kirim')}Kirim WhatsApp uji</button><button type="button" class="bt" data-uji-n="EMAIL">${ikon('surat')}Kirim email uji</button></div></section>
<section class="kartu lembar-k"><h3>${ikon('pengingat')}Kirim notifikasi ke saya</h3>${saklar('NOTIF_WA_AKTIF', 'Aktifkan WhatsApp', s.NOTIF_WA_AKTIF)}${saklar('NOTIF_EMAIL_AKTIF', 'Aktifkan email', s.NOTIF_EMAIL_AKTIF)}<table class="matriks"><thead><tr><th>Kejadian</th><th>WhatsApp</th><th>Email</th></tr></thead><tbody>${KEJADIAN.map(([k, n, ket]) => html`<tr><td>${n}<small>${ket}</small></td>${['wa', 'email'].map((c) => html`<td>${k === 'RINGKASAN' && c === 'email' ? '' : html`<input type="checkbox" data-m="${k}:${c}" aria-label="${n} lewat ${c === 'wa' ? 'WhatsApp' : 'email'}" ${m[k][c] ? html`checked` : ''} ${s[c === 'wa' ? 'NOTIF_WA_AKTIF' : 'NOTIF_EMAIL_AKTIF'] ? '' : html`disabled`}>`}</td>`)}</tr>`)}</tbody></table></section></div>`;
}
function gambar() {
  return html`${kepalaHal('Contacts & Messages', 'Kontak kerja, pesan WhatsApp, dan notifikasi', S.t === 'kontak' ? html`<button class="bt utama lebar" type="button" data-tambah="kontak">${ikon('tambah')}Tambah Kontak</button>` : '')}<div class="seg tab-k" role="group" aria-label="Bagian">${TAB.map(([k, n, i]) => html`<button type="button" data-tab="${k}" aria-pressed="${S.t === k}">${ikon(i)}<span>${n}</span></button>`)}</div>${{ kontak: tabKontak, massal: tabMassal, riwayat: tabRiwayat, notifikasi: tabNotif }[S.t]()}`;
}

/* ---------- aksi */
let kuras = 0; const prosesNanti = () => { clearTimeout(kuras); kuras = setTimeout(() => D.aksi('notif.proses').catch(() => {}), 600); };
async function muatInfo(periksa) { try { info = await panggil('notif.status', periksa ? { periksa: true } : {}); infoT = Date.now(); } catch (e) { info = { galat: e.message }; } gambarUlang?.(); }
let gambarUlang = null;
function pasang(el, ulang, baru) {
  gambarUlang = ulang; if (baru && D.saya().Peran === 'Owner' && Date.now() - infoT > 300000) muatInfo();
  const kerja = async (b, f) => { b.disabled = true; try { await f(); } catch (x) { pesan(x.message, { jenis: 'galat', lama: 8000 }); } b.disabled = false; };
  el.addEventListener('input', (e) => {
    const t = e.target; if (t.id === 'q-kontak') { S.q = t.value; ulang(); }
    if (t.closest('#f-massal')) { S.draf[t.name] = t.value; const n = sasaran().length; $('.jml', el).textContent = `${n} penerima`; $('#f-massal [type=submit]', el).disabled = !n || !punyaToken(); }
  });
  el.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.m) { const [k, c] = t.dataset.m.split(':'), m = matriks(); m[k][c] = t.checked; D.ubahSetelan('NOTIF_MATRIKS', m); }
    if (t.name === 'NOTIF_WA_AKTIF' || t.name === 'NOTIF_EMAIL_AKTIF') { if (t.checked && t.name === 'NOTIF_WA_AKTIF' && (!punyaToken() || !hpValid(D.setelan().NOTIF_NOMOR))) { t.checked = false; return pesan('Simpan token dan nomor WhatsApp Anda terlebih dahulu.', { jenis: 'galat' }); } D.ubahSetelan(t.name, t.checked); pesan(t.checked ? 'Notifikasi aktif.' : 'Notifikasi dimatikan.'); }
    if (t.name === 'NOTIF_NOMOR') { if (t.value.trim() && !hpValid(t.value)) return pesan('Nomor belum benar. Contoh: 081234567890.', { jenis: 'galat' }); D.ubahSetelan('NOTIF_NOMOR', hp08(t.value)); pesan('Nomor disimpan.'); }
  });
  el.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, b = $('[type=submit]', f);
    if (f.id === 'f-token') { const v = f.elements.token.value.trim(); if (!v) return pesan('Tempel token terlebih dahulu.', { jenis: 'galat' }); kerja(b, async () => { await panggil('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: v }); f.reset(); pesan('Token disimpan.'); await muatInfo(true); }); }
    if (f.id === 'f-massal') kirimMassal(f, kerja, b, ulang);
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) { S.t = d.tab; ulang(); } if ('segmen' in d) { S.segmen = d.segmen; ulang(); } if (d.kirim) tulisPesan({ KontakID: d.kirim });
    if ('periksa' in d) kerja(b, () => muatInfo(true)); if ('imporK' in d) imporKontak(); if ('gabung' in d) gabungkan(kerja, b); if ('lihat' in d) { const s = sasaran(); laci({ judul: `${s.length} penerima`, isi: s.length ? html`<ul class="daftar">${s.map((k) => html`<li class="bl-i"><span><b>${k.Nama}</b><small>${hpTampil(k.NoWA)}</small></span></li>`)}</ul>` : kosong('orang', 'Tidak ada penerima', 'Pilih segmen atau label lain.') }); }
    if ('hapusToken' in d) tanya({ judul: 'Hapus token Fonnte?', isi: 'Pesan WhatsApp berhenti dikirim sampai token diisi lagi.', ya: 'Hapus', bahaya: true }).then((y) => y && kerja(b, async () => { await panggil('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: '__HAPUS__' }); D.ubahSetelan('NOTIF_WA_AKTIF', false); await muatInfo(); }));
    if (d.ujiN) kerja(b, async () => { await D.aksi('notif.uji', { kanal: d.ujiN }); pesan(d.ujiN === 'WA' ? 'Pesan uji dikirim ke WhatsApp Anda.' : 'Email uji dikirim.'); });
    if (d.ulangP) kerja(b, async () => { await D.aksi('notif.ulang', { ID: d.ulangP }); prosesNanti(); }); if (d.batal) kerja(b, () => D.aksi('notif.batal', { ID: d.batal }));
    if (d.henti) tanya({ judul: 'Hentikan pesan massal?', isi: 'Pesan yang belum terkirim dibatalkan.', ya: 'Hentikan', bahaya: true }).then((y) => y && kerja(b, async () => { const r = await D.aksi('blast.henti', { ID: d.henti }); pesan(`${r.dibatalkan} pesan dibatalkan.`); }));
    if ('cekWa' in d) kerja(b, async () => {
      if (!punyaToken()) throw new Error('Isi token Fonnte di tab Notifikasi terlebih dahulu.'); const k = kontak().filter((x) => hpValid(x.NoWA)).sort((x, y) => (x.CekWAAt || '') < (y.CekWAAt || '') ? -1 : 1).slice(0, 50).map((x) => x.ID); if (!k.length) throw new Error('Belum ada nomor yang dapat diperiksa.');
      const r = await D.aksi('crm.cekWA', { ID: k }, { batas: 90000 }); pesan(`${r.terdaftar} nomor terdaftar, ${r.tidak} tidak terdaftar.`, { lama: 7000 });
    });
  });
}
async function kirimMassal(f, kerja, b) {
  const s = sasaran(), v = S.draf; if (!v.Judul.trim()) return salahIsi(f, 'Judul', 'Judul wajib diisi.'); if (!v.Pesan.trim()) return salahIsi(f, 'Pesan', 'Isi pesan wajib diisi.');
  const contoh = v.Pesan.replace(/\{nama\}/g, s[0].Nama).replace(/\{segmen\}/g, s[0].Segmen), ya = await laci({ judul: `Kirim ke ${s.length} penerima?`, kelas: 'kecil', isi: html`<p class="redup">Contoh pesan untuk ${s[0].Nama}:</p><p class="contoh-p">${contoh}</p>`, kaki: html`<button type="button" class="bt" data-n>Batal</button><button type="button" class="bt utama" data-y>Kirim ${s.length} pesan</button>`, pasang: (d, t) => { $('[data-n]', d).onclick = () => t(false); $('[data-y]', d).onclick = () => t(true); } });
  if (ya) kerja(b, async () => { const r = await D.aksi('blast.buat', { Judul: v.Judul.trim(), Pesan: v.Pesan.trim(), Sasaran: { segmen: v.segmen, tag: v.tag }, UkuranBatch: +v.ukuran, Jumlah: s.length }); S.draf = { ...S.draf, Judul: '', Pesan: '' }; gambarUlang(); pesan(`${r.Total} pesan masuk antrean.`); prosesNanti(); });
}
async function gabungkan(kerja, b) {
  const g = ganda()[0]; if (!g) return; const u = await laci({ judul: 'Gabungkan kontak', kelas: 'kecil', isi: html`<p>Nomor ${hpTampil(g[0].NoWA)} dipakai ${g.length} kontak. Pilih nama yang dipertahankan. Label, catatan, dan riwayat digabung.</p><div class="tumpuk">${g.map((k) => html`<button type="button" class="bt" data-u="${k.ID}">${k.Nama}</button>`)}</div>`, pasang: (d, t) => { d.addEventListener('click', (e) => { const x = e.target.closest('[data-u]'); if (x) t(x.dataset.u); }); } });
  if (u) kerja(b, async () => { await D.aksi('crm.gabung', { Utama: u, Lain: g.map((k) => k.ID).filter((x) => x !== u) }); pesan('Kontak digabung.'); });
}

/* ---------- tulis pesan: lewat Fonnte atau email, atau buka aplikasi WhatsApp tanpa token */
function tulisPesan({ KontakID = '', Pesan = '', RefID = '' } = {}) {
  const semua = kontak().filter((k) => !k.OptOut && (hpValid(k.NoWA) || k.Email)); if (!semua.length) return pesan('Tambahkan kontak beserta nomornya terlebih dahulu.', { jenis: 'galat', aksi: { label: 'Tambah', fn: () => bukaKontak(null) } });
  if (!info) muatInfo();
  laci({ judul: 'Kirim pesan', jaga: true, isi: html`${pilihan('KontakID', 'Kepada', KontakID || semua[0].ID, semua.map((k) => [k.ID, `${k.Nama}${k.Segmen ? ', ' + k.Segmen : ''}`]))}${pilihan('Kanal', 'Lewat', 'APP', [['APP', 'Aplikasi WhatsApp di perangkat ini'], ...(punyaToken() ? [['WA', 'WhatsApp otomatis (Fonnte)']] : []), ['EMAIL', 'Email']])}${bidang('Subjek', 'Subjek', '', { maks: 200, kelas: 'penuh subjek' })}${area('Pesan', 'Pesan', Pesan, 8)}`, kaki: html`<span class="jarak"></span><button type="submit" class="bt utama">${ikon('kirim')}Kirim</button>`, pasang: (d, tutup, f) => {
    const E = f.elements, u = () => { const k = D.ambil('CRM_Kontak', E.KontakID.value); $('.subjek', d).hidden = E.Kanal.value !== 'EMAIL'; [...E.Kanal.options].forEach((o) => { o.disabled = o.value === 'EMAIL' ? !k.Email : !hpValid(k.NoWA); }); if (E.Kanal.selectedOptions[0].disabled) { E.Kanal.value = [...E.Kanal.options].find((o) => !o.disabled).value; $('.subjek', d).hidden = E.Kanal.value !== 'EMAIL'; } }; E.KontakID.onchange = E.Kanal.onchange = u; u(); E.Pesan.focus();
    f.addEventListener('submit', async () => {
      const k = D.ambil('CRM_Kontak', E.KontakID.value), t = E.Pesan.value.trim(), c = E.Kanal.value, b = $('[type=submit]', f); if (!t) return salahIsi(f, 'Pesan', 'Isi pesan wajib diisi.');
      if (c === 'APP') { window.open(`https://wa.me/${hp62(k.NoWA)}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); D.tambah('CRM_Interaksi', { KontakID: k.ID, Kanal: 'WhatsApp', Arah: 'Keluar', Ringkasan: t.slice(0, 300), RefID, Tanggal: new Date().toISOString() }); return tutup(true); }
      if (c === 'EMAIL' && !E.Subjek.value.trim()) return salahIsi(f, 'Subjek', 'Subjek email wajib diisi.'); b.disabled = true;
      try { await D.aksi('notif.kirim', { KontakID: k.ID, Kanal: c, Pesan: t, Subjek: E.Subjek.value.trim(), RefID }); tutup(true); pesan('Pesan masuk antrean.'); prosesNanti(); } catch (x) { b.disabled = false; pesan(x.message, { jenis: 'galat', lama: 7000 }); }
    });
  } });
}

/* ---------- formulir kontak */
const bawaan = () => ({ Nama: '', Email: '', NoWA: '', Segmen: '', Info: '', Tag: [], OptOut: false, Catatan: '' });
function bukaKontak(id, awal = {}) {
  const k = id ? D.ambil('CRM_Kontak', id) : { ...bawaan(), ...awal }; if (!k) return;
  const riw = id ? D.semua('CRM_Interaksi').filter((x) => x.KontakID === id).sort((a, b) => a.Tanggal < b.Tanggal ? 1 : -1) : [];
  laci({ judul: id ? 'Detail kontak' : 'Kontak baru', jaga: true, isi: html`${bidang('Nama', 'Nama', k.Nama, { wajib: true, kelas: 'penuh judul', maks: 120 })}<div class="baris2">${bidang('NoWA', 'Nomor WhatsApp', k.NoWA, { jenis: 'tel', maks: 20, contoh: '0812…' })}${bidang('Email', 'Email', k.Email, { jenis: 'email', maks: 120 })}${bidang('Segmen', 'Segmen', k.Segmen, { saran: [...new Set([...segmen(), 'Nakhoda', 'KKM', 'Agen', 'Galangan', 'Regulator'])], maks: 40 })}${bidang('Tag', 'Label, pisahkan dengan koma', k.Tag.join(', '))}</div>${bidang('Info', 'Jabatan, kapal, atau instansi', k.Info, { kelas: 'penuh' })}${area('Catatan', 'Catatan', k.Catatan)}${saklar('OptOut', 'Jangan kirimi pesan', k.OptOut, 'Kontak ini tidak ikut pesan massal')}
${id ? html`<div class="blok"><h3>Riwayat interaksi</h3><div class="sub-baru"><select aria-label="Jenis interaksi">${['Telepon', 'Pertemuan', 'WhatsApp', 'Email', 'Lainnya'].map((x) => html`<option>${x}</option>`)}</select><input maxlength="300" placeholder="Ringkasan pembicaraan" aria-label="Ringkasan interaksi"><button type="button" class="bt kecil" data-catat>Catat</button></div><ul class="daftar batas riw"></ul></div>` : ''}`,
  kaki: html`${id ? html`<button type="button" class="bt ikon" data-lagi aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="button" class="bt" data-tutup2>Batal</button><button type="submit" class="bt utama">Simpan</button>`,
  pasang: (d, tutup, f) => {
    const E = f.elements; $('[data-tutup2]', d).onclick = () => $('[data-tutup]', d).click();
    if (id) {
      const g = () => { $('.riw', d).innerHTML = riw.length ? html`${riw.slice(0, 50).map((x) => html`<li class="bl-i">${ikon({ WhatsApp: 'pesan', Email: 'surat', Telepon: 'telepon' }[x.Kanal] || 'orang')}<span><b>${x.Ringkasan}</b><small>${x.Kanal}, ${waktuIso(x.Tanggal)}</small></span></li>`)}` : html`<li class="redup">Belum ada interaksi.</li>`; }; g();
      const i = $('.sub-baru input', d), catat = () => { if (!i.value.trim()) return i.focus(); const x = { KontakID: id, Kanal: $('.sub-baru select', d).value, Arah: 'Keluar', Ringkasan: i.value.trim(), RefID: '', Tanggal: new Date().toISOString() }; D.tambah('CRM_Interaksi', x); riw.unshift(x); i.value = ''; g(); }; $('[data-catat]', d).onclick = catat; i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); catat(); } };
      $('[data-lagi]', d).onclick = (e) => menu(e.currentTarget, [!k.OptOut && (hpValid(k.NoWA) || k.Email) && { label: 'Kirim pesan', ikon: 'pesan', fn: () => { tutup(); tulisPesan({ KontakID: id }); } }, hpValid(k.NoWA) && { label: 'Telepon', ikon: 'telepon', fn: () => { location.href = 'tel:+' + hp62(k.NoWA); } }, { label: 'Hapus', ikon: 'hapus', bahaya: true, fn: () => { tutup(); D.hapus('CRM_Kontak', id); pesan('Kontak dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('CRM_Kontak', id) } }); } }]);
    } else E.Nama.focus();
    f.addEventListener('submit', () => {
      const v = { Nama: E.Nama.value.trim(), NoWA: hp08(E.NoWA.value), Email: E.Email.value.trim().toLowerCase(), Segmen: E.Segmen.value.trim(), Info: E.Info.value.trim(), Tag: [...new Set(E.Tag.value.split(',').map((x) => x.trim().slice(0, 30)).filter(Boolean))].slice(0, 10), Catatan: E.Catatan.value, OptOut: E.OptOut.checked };
      if (!v.Nama) return salahIsi(f, 'Nama', 'Nama wajib diisi.'); if (v.NoWA && !hpValid(v.NoWA)) return salahIsi(f, 'NoWA', 'Nomor belum benar. Contoh: 081234567890 atau +6591234567.'); if (v.Email && !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(v.Email)) return salahIsi(f, 'Email', 'Alamat email belum benar.');
      id ? D.ubah('CRM_Kontak', id, v) : D.tambah('CRM_Kontak', v); tutup(true); pesan(id ? 'Perubahan disimpan.' : 'Kontak ditambahkan.');
    });
  } });
}

/* ---------- impor: tempel dari Excel atau Sheets, kolom dikenali dari judulnya */
const KOLOM = { Nama: /^(nama|name|nama lengkap|nama kontak)$/i, NoWA: /(wa|hp|whatsapp|telp|telepon|phone|nomor|ponsel)/i, Email: /(e-?mail|surel)/i, Segmen: /(segmen|kategori|grup|group|jabatan|posisi)/i, Info: /(info|kapal|instansi|perusahaan|keterangan|unit)/i, Catatan: /(catatan|note)/i, Tag: /(tag|label)/i };
function uraikan(t) {
  const b = t.split(/\r?\n/).filter((x) => x.trim()), s = (b[0] || '').includes('\t') ? '\t' : (b[0] || '').includes(';') ? ';' : ',', r = b.map((x) => x.split(s).map((c) => c.trim().replace(/^"|"$/g, ''))); if (!r.length) return { kolom: [], baris: [] };
  const pakai = new Set(), k = r[0].map((j) => { const n = Object.keys(KOLOM).find((x) => !pakai.has(x) && KOLOM[x].test(j)); if (n) pakai.add(n); return n; }), ada = pakai.has('Nama'), kolom = ada ? k : ['Nama', 'NoWA', 'Email', 'Segmen', 'Info'];
  return { kolom: kolom.filter(Boolean), baris: r.slice(ada ? 1 : 0).map((x) => { const o = {}; kolom.forEach((n, i) => { if (n && x[i]) o[n] = n === 'Tag' ? x[i].split(/[|/]/).map((y) => y.trim()).filter(Boolean) : x[i]; }); return o; }) };
}
function imporKontak() {
  laci({ judul: 'Impor kontak', isi: html`<p class="redup">Salin baris dari Excel atau Google Sheets beserta judul kolomnya, lalu tempel di sini. Tanpa judul, urutannya: nama, nomor, email, segmen, info.</p><label class="bd penuh"><span>Data kontak</span><textarea name="t" rows="9" placeholder="Nama	No HP	Segmen"></textarea></label><div class="hasil-impor" aria-live="polite"></div>`, kaki: html`<span class="jarak"></span><button type="button" class="bt" data-pindai>Periksa</button><button type="submit" class="bt utama" disabled>Impor</button>`, pasang: (d, tutup, f) => {
    const h = $('.hasil-impor', d), ya = $('[type=submit]', d), pd = $('[data-pindai]', d); let u = null; f.elements.t.oninput = () => { ya.disabled = true; };
    pd.onclick = async () => { u = uraikan(f.elements.t.value); ya.disabled = true; if (!u.baris.length) return pesan('Tempel data kontak terlebih dahulu.', { jenis: 'galat' }); if (u.baris.length > 500) return pesan('Paling banyak 500 baris sekali impor.', { jenis: 'galat' }); pd.disabled = true;
      try { const r = await D.aksi('crm.impor', { Baris: u.baris, Uji: true }); h.innerHTML = html`<p>Kolom dikenali: ${u.kolom.join(', ')}.</p><p><b>${r.baru} baru</b>, ${r.diperbarui} dilengkapi, ${r.sama} sudah ada, ${r.dilewati.length} dilewati.</p>${r.dilewati.slice(0, 8).map((x) => html`<p class="merah kecil">Baris ${x.baris}: ${x.alasan}</p>`)}`; ya.disabled = !(r.baru + r.diperbarui); } catch (x) { pesan(x.message, { jenis: 'galat' }); } pd.disabled = false; };
    f.addEventListener('submit', async () => { ya.disabled = true; try { const r = await D.aksi('crm.impor', { Baris: u.baris, Uji: false }, { batas: 120000 }); tutup(true); pesan(`${r.baru} kontak ditambahkan, ${r.diperbarui} dilengkapi.`); } catch (x) { ya.disabled = false; pesan(x.message, { jenis: 'galat' }); } });
  } });
}
export default {
  skema: { CRM_Kontak: { awalan: 'KTK', bawaan }, CRM_Interaksi: { awalan: 'INT', bawaan: () => ({ KontakID: '', Kanal: 'Lainnya', Arah: 'Keluar', Ringkasan: '', RefID: '', Tanggal: '' }) } },
  halaman: [{ id: 'kontak', menu: 'Contacts & Messages', judul: 'Contacts & Messages', ikon: 'orang', grup: 'workspace', urut: 55, gambar, pasang }],
  siap() {
    daftarBuka('CRM_Kontak', bukaKontak); daftarBuka('Pesan', (id, o) => tulisPesan(o)); daftarBuka('Notifikasi', () => { S.t = 'notifikasi'; location.hash = 'kontak'; });
    daftarTambah({ id: 'kontak', modul: 'kontak', urut: 5, label: 'Kontak', ikon: 'orang', fn: () => bukaKontak(null) });
    daftarCari((q) => kontak().filter(saringTeks(q)).map((k) => ({ ent: 'CRM_Kontak', id: k.ID, judul: k.Nama, ket: [k.Segmen, hpTampil(k.NoWA)].filter(Boolean).join(', '), ikon: 'orang' })));
  }
};
