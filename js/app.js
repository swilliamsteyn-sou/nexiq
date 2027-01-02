/* Kerangka aplikasi: memuat modul, navigasi, login, dan status sinkronisasi. */
import { html, ikon, ikon3d } from './inti/html.js';
import { $, pesan, laci, menu, tanya } from './inti/ui.js';
import { pasangHabis, panggil } from './inti/api.js';
import { ls } from './inti/simpan.js';
import * as D from './inti/data.js';
import { mulaiMasuk, selesaikanMasuk, siapkanMasuk, inisial } from './inti/auth.js';
import { cariSemua, pilihanTambah, perhatian, bukaData } from './inti/layanan.js';
import { tgl, namaHari, jam, zona } from './inti/format.js';
import { MODUL } from './modul/daftar.js';

const app = $('#app'), halaman = {}; let aktif = null, pasangPwa = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pasangPwa = e; });
addEventListener('pagehide', () => aktif?.lepas?.(true));
window.NEXIQ = window.NEXIQ || {};

/* ---------- modul: satu yang gagal tidak menghentikan yang lain */
async function muatModul() {
  await Promise.all(Object.entries(MODUL).map(async ([k, f]) => {
    try { const m = (await f()).default; (m.skema ? Object.entries(m.skema) : []).forEach(([e, s]) => D.daftarkanSkema(e, s)); m.siap?.(); (m.halaman || []).forEach((h) => { halaman[h.id] = { ...h, modul: k }; }); }
    catch (e) { console.error('Modul ' + k + ' gagal dimuat', e); }
  }));
}
const INTI = ['dasbor', 'laporan', 'arsip', 'pengaturan', 'smart'];
const tampil = (h) => { const m = D.modulServer(); return h && (!m || INTI.includes(h.modul) || m.includes(h.modul)); };
const nav = () => Object.values(halaman).filter((h) => tampil(h) && !h.sub).sort((a, b) => a.urut - b.urut);

/* ---------- kerangka */
function gambarKerangka() {
  const n = nav(), g = (k) => n.filter((h) => h.grup === k), tautan = (h) => html`<a href="#${h.id}" data-nav="${h.id}">${ikon(h.ikon)}<span>${h.menu}</span></a>`;
  const bawah = ['dasbor', 'tugas', 'planner', 'catatan'].map((i) => halaman[i]).filter(tampil);
  app.className = 'kerangka';
  app.innerHTML = html`
<a class="lewati" href="#isi">Langsung ke isi</a>
<aside class="sisi"><a class="merek" href="#dasbor"><i class="ubin-logo"><img src="icons/logo.svg" alt="" width="34" height="26"></i><span>NEXIQ<small>Personal Intelligence Workspace</small></span></a>
<nav aria-label="Menu utama">${g('utama').map(tautan)}<hr><p>Workspace</p>${g('workspace').map(tautan)}</nav>
<div class="sisi-bawah"><nav aria-label="Pengaturan">${g('sistem').map(tautan)}</nav><button class="sinkron" type="button" data-sinkron></button></div></aside>
<div class="badan"><header class="atas"><a class="merek kecil" href="#dasbor"><i class="ubin-logo"><img src="icons/logo.svg" alt="" width="30" height="23"></i><span>NEXIQ</span></a><h1 id="judul"></h1><div class="kanan">
<button class="cari" type="button" data-cari aria-label="Cari">${ikon('cari')}<span>Cari…</span><kbd>Ctrl K</kbd></button><div class="tanggal" id="tanggal"></div><button class="sinkron mini" type="button" data-sinkron></button><button class="bt ikon lonceng" type="button" data-lonceng aria-label="Notifikasi">${ikon('pengingat')}<b hidden></b></button><button class="avatar" type="button" data-akun aria-label="Akun">${inisial(D.saya())}</button></div></header>
<main id="isi" tabindex="-1"></main></div>
<button class="fab" type="button" data-tambah aria-label="Tambah baru">${ikon('tambah')}</button>
<nav class="bilah" aria-label="Menu bawah">${bawah.map((h) => html`<a href="#${h.id}" data-nav="${h.id}">${ikon({ dasbor: 'rumah' }[h.id] || h.ikon)}<span>${{ dasbor: 'Home', tugas: 'Tasks', planner: 'Planner', catatan: 'Notes' }[h.id]}</span></a>`)}<button type="button" data-lain>${ikon('kisi')}<span>More</span></button></nav>`;
  gambarStatus();
}
function gambarStatus() {
  const s = D.status, n = D.jumlahAntre(), putus = s.putus || !navigator.onLine;
  const [i, t, k] = s.kerja ? ['putar', 'Menyinkronkan', 'kerja'] : putus ? ['awanputus', n ? `Offline, ${n} menunggu` : 'Offline', 'putus'] : s.galat ? ['peringatan', s.galat, 'putus'] : n ? ['putar', `${n} menunggu`, ''] : ['awan', 'Tersinkron', ''];
  document.querySelectorAll('[data-sinkron]').forEach((b) => { b.className = b.className.replace(/ (kerja|putus)/g, '') + (k ? ' ' + k : ''); b.innerHTML = html`${ikon(i)}<i class="lampu"></i><span>${t}</span><small>v${D.VERSI}</small>`; b.title = t; b.setAttribute('aria-label', 'Status: ' + t); });
}
function gambarAtas() {
  const h = D.hariIni(), e = $('#tanggal'); if (!e) return;
  e.innerHTML = html`${ikon('planner')}<b>${namaHari(h)}, ${tgl(h, true)}</b><span>${jam(D.kini())} ${zona(D.setelan().Zona)}</span>`;
  $('[data-akun]').textContent = inisial(D.saya());
  const n = perhatian().length, b = $('[data-lonceng] b'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
  if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

/* ---------- navigasi */
function arahkan() {
  if (!$('#isi')) return;
  const id = location.hash.slice(1), h = tampil(halaman[id]) ? halaman[id] : halaman.dasbor, baru = aktif !== h;
  if (id === 'isi') return $('#isi').focus();
  if (baru) { aktif?.lepas?.(); aktif = h; scrollTo(0, 0); }
  $('#judul').textContent = h.judul; document.title = `${h.menu} · NEXIQ`; app.dataset.hal = h.id;
  document.querySelectorAll('[data-nav]').forEach((a) => a.dataset.nav === (h.sub || h.id) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('.bilah [data-lain]').classList.toggle('kini', !document.querySelector('.bilah [aria-current]'));
  gambar(baru);
}
// selama kartu diseret, halaman tidak digambar ulang agar seretan tidak terputus oleh sinkron
let seret = 0;
addEventListener('pointerdown', (e) => { if (e.target.closest?.('[draggable=true]')) seret = 1; }, true);
['pointerup', 'dragend'].forEach((n) => addEventListener(n, () => { const perlu = seret === 2; seret = 0; if (perlu) setTimeout(() => seret || gambar(false)); }));
function gambar(baru) {
  const el = $('#isi'); if (!el || !aktif) return;
  if (seret && !baru) { seret = 2; return; }
  // halaman yang sedang dipakai mengetik memperbarui bagiannya sendiri
  if (!baru && el.firstChild && aktif.segar?.(el.firstChild)) return gambarAtas();
  const f = document.activeElement, fid = el.contains(f) && f.id, pilih = fid && 'selectionStart' in f ? [f.selectionStart, f.selectionEnd] : null;
  const gulir = [...el.querySelectorAll('[data-gulir]')].map((x) => [x.dataset.gulir, x.scrollTop, x.scrollLeft]);
  try {
    el.innerHTML = html`<div class="hal hal-${aktif.id} ${baru ? 'masuk' : ''}">${aktif.gambar()}</div>`;
    aktif.pasang?.(el.firstChild, () => gambar(false), baru);
  } catch (e) { console.error(e); el.innerHTML = html`<div class="hal"><div class="kartu kosong">${ikon('peringatan')}<b>Halaman ini gagal ditampilkan</b><p>Menu lain tetap dapat dipakai.</p><button class="bt" type="button" data-ulang>Coba lagi</button></div></div>`; $('[data-ulang]', el).onclick = () => gambar(true); }
  if (!baru) { gulir.forEach(([k, t, l]) => { const x = el.querySelector(`[data-gulir="${k}"]`); if (x) { x.scrollTop = t; x.scrollLeft = l; } }); if (fid) { const x = document.getElementById(fid); if (x) { x.focus({ preventScroll: true }); if (pilih && pilih[0] !== null) try { x.setSelectionRange(...pilih); } catch { } } } }
  gambarAtas();
}
addEventListener('hashchange', arahkan);

/* ---------- aksi global */
document.addEventListener('click', (e) => {
  const t = e.target.closest?.('[data-tambah],[data-lain],[data-cari],[data-lonceng],[data-akun],[data-sinkron],[data-buka]'); if (!t || !app.classList.contains('kerangka')) return;
  const d = t.dataset;
  if ('tambah' in d) return d.tambah ? pilihanTambah().find((x) => x.id === d.tambah)?.fn() : menu(t, pilihanTambah().filter((x) => tampil({ modul: x.modul })));
  if ('lain' in d) return lainnya();
  if ('cari' in d) return bukaCari();
  if ('lonceng' in d) return bukaLonceng();
  if ('akun' in d) return menu(t, [{ label: 'Settings', ikon: 'setelan', fn: () => { location.hash = 'setelan'; } }, { label: 'Keluar', ikon: 'keluar', bahaya: true, fn: keluar }]);
  if ('sinkron' in d) { D.sinkron(); return; }
  if (d.buka) { const [ent, id] = d.buka.split(':'); bukaData(ent, id); }
});
addEventListener('keydown', (e) => {
  if (!app.classList.contains('kerangka')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('dialog[open]')) bukaCari(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-buka]')) { e.preventDefault(); e.target.click(); }
});
function lainnya() {
  laci({ judul: 'Menu lainnya', kelas: 'kecil', isi: html`<div class="ubin">${nav().filter((h) => !['dasbor', 'tugas', 'planner', 'catatan'].includes(h.id)).map((h) => html`<a href="#${h.id}">${ikon3d(h.ikon, h.warna || 'biru')}<span>${h.menu}</span></a>`)}</div>`, pasang: (d, tutup) => d.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => tutup())) });
}
function bukaCari() {
  laci({ judul: 'Cari', kelas: 'cari-laci', isi: html`<label class="kotak-cari">${ikon('cari')}<input type="search" id="q-semua" placeholder="Tugas, surat, nomor surat, atau catatan" autocomplete="off" aria-label="Cari"></label><div class="hasil"></div>`, pasang: (d, tutup) => {
    const q = $('input', d), h = $('.hasil', d), u = () => { const k = q.value.trim().toLowerCase(), r = k.length < 2 ? [] : cariSemua(k).slice(0, 30); h.innerHTML = k.length < 2 ? html`<p class="redup">Ketik minimal dua huruf.</p>` : r.length ? html`<ul class="daftar">${r.map((x) => html`<li><button type="button" data-h="${x.ent}:${x.id}">${ikon(x.ikon)}<span><b>${x.judul}</b><small>${x.ket}</small></span></button></li>`)}</ul>` : html`<p class="redup">Tidak ada yang cocok dengan “${q.value}”.</p>`; };
    q.oninput = u; u(); q.focus(); q.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); tutup(); } }; h.onclick = (e) => { const b = e.target.closest('[data-h]'); if (b) { tutup(); const [a, i] = b.dataset.h.split(':'); bukaData(a, i); } };
  } });
}
function bukaLonceng() {
  const p = perhatian();
  laci({ judul: 'Perlu perhatian', isi: p.length ? html`<ul class="daftar">${p.map((x) => html`<li><button type="button" data-h="${x.ent}:${x.id}">${ikon(x.ikon, 'merah')}<span><b>${x.judul}</b><small>${x.ket}</small></span></button></li>`)}</ul>` : html`<div class="kosong">${ikon('centang')}<b>Semua terkendali</b><p>Tidak ada tugas terlambat atau pengingat yang terlewat.</p></div>`, pasang: (d, tutup) => { d.onclick = (e) => { const b = e.target.closest('[data-h]'); if (b) { tutup(); const [a, i] = b.dataset.h.split(':'); bukaData(a, i); } }; } });
}

/* ---------- login dan logout */
function gambarMasuk(galat) {
  aktif = null; app.className = 'pintu'; document.title = 'Masuk · NEXIQ';
  const siap = window.NEXIQ.API || window.NEXIQ.kirim;
  app.innerHTML = html`<div class="foto"></div><section><img src="icons/logo.svg" alt="" width="132" height="100"><h1>NEXIQ</h1><p class="sub">Personal Intelligence Workspace</p><p class="tagline">Think. Plan. Calculate. Accomplish.</p>${galat ? html`<p class="galat" role="alert">${galat}</p>` : ''}${siap ? html`<button class="bt utama besar" type="button" id="masuk"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M24 20v8.5h11.9C34.7 33.9 30.200 37 24 37a13 13 0 1 1 8.500-22.800l6-6A21.500 21.500 0 1 0 45.500 24c0-1.400-.1-2.700-.4-4z"/></svg>Masuk dengan Google</button><p class="redup">Hanya akun yang diotorisasi yang dapat masuk. Anda tetap masuk di perangkat ini sampai keluar.</p>` : html`<p class="galat">Alamat API belum diisi. Buka berkas config.js, lalu ikuti panduan instalasi.</p>`}</section>`;
  if (siap && !window.NEXIQ.masuk) siapkanMasuk().catch(() => {});
  const b = $('#masuk'); if (b) b.onclick = async () => { b.disabled = true; b.lastChild.textContent = 'Membuka Google'; try { await (window.NEXIQ.masuk || mulaiMasuk)(); } catch (e) { gambarMasuk(e.message); } };
}
async function keluar() {
  const n = D.jumlahAntre(); if (n) await D.sinkron(); const sisa = D.jumlahAntre();
  if (!(await tanya({ judul: 'Keluar dari NEXIQ?', isi: sisa ? `${sisa} perubahan belum terkirim ke server dan akan hilang. Sambungkan internet dahulu bila ingin menyimpannya.` : 'Data NEXIQ di perangkat ini akan dihapus. Data di Google Drive tetap aman.', ya: 'Keluar', bahaya: true }))) return;
  try { await panggil('sesi.cabut', { ID: D.saya().SesiID }); } catch { }
  await D.hapusLokal(); document.querySelectorAll('dialog').forEach((d) => d.remove()); gambarMasuk();
}
window.NEXIQ.keluar = keluar;
window.NEXIQ.pasang = async () => { if (pasangPwa) { pasangPwa.prompt(); await pasangPwa.userChoice; pasangPwa = null; return true; } return false; };
pasangHabis(async (p) => { if (!ls.ambil('token')) return; await D.hapusLokal(); document.querySelectorAll('dialog').forEach((d) => d.remove()); gambarMasuk(p); });

/* ---------- konflik dua perangkat */
D.pasangPenangan((daftar) => { (async () => {
  for (const k of daftar) {
    const beda = Object.keys(k.o.isi).filter((x) => JSON.stringify(k.o.isi[x]) !== JSON.stringify(k.server[x])), t = (v) => typeof v === 'object' ? JSON.stringify(v) : v === true ? 'Ya' : v === false ? 'Tidak' : String(v ?? '').replace(/<[^>]+>/g, ' ').slice(0, 300) || '(kosong)';
    const punyaku = await laci({ judul: 'Pilih versi yang disimpan', isi: html`<p>“${k.server.Judul || 'Data ini'}” juga diubah di perangkat lain.</p>${beda.map((x) => html`<div class="banding"><b>${x}</b><div><small>Di perangkat ini</small>${t(k.o.isi[x])}</div><div><small>Di server</small>${t(k.server[x])}</div></div>`)}`, kaki: html`<button type="button" class="bt" data-s>Pakai versi server</button><button type="button" class="bt utama" data-p>Pakai versi saya</button>`, pasang: (d, tutup) => { $('[data-s]', d).onclick = () => tutup(false); $('[data-p]', d).onclick = () => tutup(true); } });
    if (punyaku) D.pakaiVersiSaya(k);
  }
})(); }, (p) => pesan(p, { jenis: 'galat', lama: 7000 }));

/* ---------- pengingat saat aplikasi terbuka */
let cekTerakhir = Date.now();
function cekPengingat() {
  const kini = Date.now(); perhatian().filter((p) => p.ms > cekTerakhir && p.ms <= kini).forEach((p) => {
    pesan(p.judul, { jenis: 'ingat', lama: 15000, aksi: { label: 'Buka', fn: () => bukaData(p.ent, p.id) } });
    if (window.Notification?.permission === 'granted' && document.hidden) navigator.serviceWorker?.ready.then((r) => r.showNotification('NEXIQ', { body: p.judul, icon: 'icons/ikon-192.png', tag: p.kunci })).catch(() => {});
  }); cekTerakhir = kini;
}

/* ---------- mulai */
function bukaAplikasi() { gambarKerangka(); aktif = null; arahkan(); if (Date.now() - D.status.terakhir > 5000) D.sinkron(); }
let modulLama = '';
D.pantau((a) => { if (!app.classList.contains('kerangka')) return; if (a === 'status') return gambarStatus(); const m = JSON.stringify(D.modulServer()); if (modulLama && m !== modulLama) { gambarKerangka(); arahkan(); } else gambar(false); modulLama = m; gambarStatus(); });
addEventListener('online', () => D.sinkron()); addEventListener('offline', gambarStatus);
document.addEventListener('visibilitychange', () => { if (!app.classList.contains('kerangka')) return; if (document.hidden) { aktif?.lepas?.(true); D.simpanSekarang(); } else { D.sinkron(); gambar(false); } });
setInterval(() => { if (!app.classList.contains('kerangka') || document.hidden) return; gambarAtas(); cekPengingat(); if (Date.now() - D.status.terakhir > 60000) D.sinkron(); }, 20000);

(async () => {
  await muatModul();
  try { const s = await selesaikanMasuk(); if (s && !D.modulServer()) D.aturSaya(s); } catch (e) { return gambarMasuk(e.message); }
  const ada = await D.muatLokal();
  if (!ls.ambil('token')) return gambarMasuk();
  if (!ada && !D.saya().Nama && !D.saya().Email) app.querySelector('p').textContent = 'Menyiapkan data';
  bukaAplikasi();
  if ('serviceWorker' in navigator && isSecureContext && !window.NEXIQ.kirim) navigator.serviceWorker.register('sw.js').then((r) => {
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) pesan('Versi baru NEXIQ tersedia.', { lama: 20000, aksi: { label: 'Muat ulang', fn: () => location.reload() } }); }); });
  }).catch(() => {});
})();
