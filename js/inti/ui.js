/* Komponen layar: pesan, laci, konfirmasi, menu, dan bidang formulir. */
import { html, ikon } from './html.js';
import { W_ZONA } from './waktu.js';
import { HARI, offsetTeks } from './format.js';
import { setelan } from './data.js';
const $ = (s, r = document) => r.querySelector(s);

export function pesan(teks, { jenis = '', aksi, lama = 4200 } = {}) {
  const k = $('#pesan'), d = document.createElement('div'); while (k.children.length > 1) k.firstChild.remove(); d.className = 'pesan ' + jenis; d.innerHTML = html`<span>${teks}</span>${aksi ? html`<button type="button">${aksi.label}</button>` : ''}`;
  const buang = () => d.remove(); if (aksi) $('button', d).onclick = () => { buang(); aksi.fn(); };
  // dialog modal menutupi halaman, jadi pesan ditaruh di dialog teratas
  const atas = [...document.querySelectorAll('dialog[open]')].pop(); (atas || document.body).append(k); k.append(d); while (k.children.length > 3) k.firstChild.remove(); setTimeout(buang, lama);
}
export function laci({ judul, isi, kaki, pasang, kelas = '', jaga = false }) {
  const d = document.createElement('dialog'); d.className = 'laci ' + kelas; d.setAttribute('aria-label', judul);
  d.innerHTML = html`<form method="dialog" novalidate><header><h2>${judul}</h2><button type="button" class="bt ikon" data-tutup aria-label="Tutup">${ikon('tutup')}</button></header><div class="isi">${isi}</div>${kaki ? html`<footer>${kaki}</footer>` : ''}</form>`;
  let kotor = false; const f = $('form', d);
  const tutup = (v) => { kotor = false; if (!d.open) return; const p = $('#pesan'); if (d.contains(p)) document.body.append(p); d.close(); d.remove(); selesai(v); };
  const coba = async () => { if (jaga && kotor && !(await tanya({ judul: 'Buang perubahan?', isi: 'Perubahan yang belum disimpan akan hilang.', ya: 'Buang', bahaya: true }))) return; tutup(); };
  let selesai; const janji = new Promise((r) => { selesai = r; });
  d.addEventListener('input', (e) => { if (e.isTrusted || e.detail === 'ubah') kotor = true; }); d.addEventListener('cancel', (e) => { e.preventDefault(); coba(); });
  d.addEventListener('mousedown', (e) => { if (e.target === d) coba(); }); $('[data-tutup]', d).onclick = coba; f.addEventListener('submit', (e) => e.preventDefault());
  document.body.append(d); d.showModal(); pasang?.(d, tutup, f); return Object.assign(janji, { el: d, tutup });
}
export const tanya = ({ judul, isi, ya = 'Ya', tidak = 'Batal', bahaya }) => laci({ judul, kelas: 'kecil', isi: html`<p>${isi}</p>`, kaki: html`<button type="button" class="bt" data-n>${tidak}</button><button type="button" class="bt ${bahaya ? 'bahaya' : 'utama'}" data-y>${ya}</button>`, pasang: (d, t) => { $('[data-n]', d).onclick = () => t(false); $('[data-y]', d).onclick = () => t(true); } });

export function menu(asal, butir) {
  document.querySelector('.menu')?.remove();
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = html`${butir.filter(Boolean).map((b, i) => html`<button type="button" role="menuitem" data-i="${i}" class="${b.bahaya ? 'merah' : ''}">${b.ikon ? ikon(b.ikon) : ''}<span>${b.label}</span></button>`)}`;
  (asal.closest('dialog') || document.body).append(m);
  const r = asal.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px'; m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  const tutup = (kembali) => { m.remove(); removeEventListener('pointerdown', luar, true); removeEventListener('keydown', tombol, true); if (kembali) asal.focus?.(); };
  const luar = (e) => { if (!m.contains(e.target)) tutup(); }, tombol = (e) => {
    const b = [...m.children], i = b.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tutup(true); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); b[(i + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length].focus(); }
  };
  m.onclick = (e) => { const b = e.target.closest('button'); if (b) { tutup(); butir.filter(Boolean)[b.dataset.i].fn(); } };
  setTimeout(() => { addEventListener('pointerdown', luar, true); addEventListener('keydown', tombol, true); m.firstChild.focus({ preventScroll: true }); });
}

/* ---------- bidang formulir */
export const bidang = (nama, label, v = '', o = {}) => html`<label class="bd ${o.kelas || ''}"><span>${label}</span><input name="${nama}" type="${o.jenis || 'text'}" value="${v}" ${o.wajib ? html`required` : ''} maxlength="${o.maks || 200}" ${o.min ? html`min="${o.min}"` : ''} placeholder="${o.contoh || ''}" ${o.saran ? html`list="dl-${nama}"` : ''} autocomplete="off">${o.saran ? html`<datalist id="dl-${nama}">${o.saran.map((s) => html`<option value="${s}">`)}</datalist>` : ''}</label>`;
export const pilihan = (nama, label, v, opsi, kelas = '') => html`<label class="bd ${kelas}"><span>${label}</span><select name="${nama}">${opsi.map((o) => { const [n, t] = Array.isArray(o) ? o : [o, o]; return html`<option value="${n}" ${n === v ? html`selected` : ''}>${t}</option>`; })}</select></label>`;
export const area = (nama, label, v = '', baris = 3) => html`<label class="bd penuh"><span>${label}</span><textarea name="${nama}" rows="${baris}" maxlength="5000">${v}</textarea></label>`;
export const saklar = (nama, label, v, ket = '') => html`<label class="sk"><input type="checkbox" name="${nama}" ${v ? html`checked` : ''}><i></i><span>${label}${ket ? html`<small>${ket}</small>` : ''}</span></label>`;
export const pilihZona = (v) => pilihan('Zona', 'Zona waktu', v, Object.keys(W_ZONA).map((z) => [z, W_ZONA[z].label]));

const PRA = [0, 10, 30, 60, 180, 1440, 2880, 4320, 10080];
export const bidangOffset = (v, maks = 5) => html`<div class="offset" data-maks="${maks}" data-v="${JSON.stringify(v)}"></div>`;
export function pasangOffset(akar) {
  akar.querySelectorAll('.offset').forEach((k) => {
    const gambar = (sendiri) => {
      const v = JSON.parse(k.dataset.v);
      k.innerHTML = html`<div class="cip-baris">${v.map((m) => html`<span class="cip nilai">${ikon('pengingat')}${offsetTeks(m)}<button type="button" data-x="${m}" aria-label="Hapus pengingat ${offsetTeks(m)}">${ikon('tutup')}</button></span>`)}${v.length < +k.dataset.maks && !sendiri ? html`<select aria-label="Tambah pengingat"><option value="">+ Pengingat</option>${PRA.filter((m) => !v.includes(m) && (+k.dataset.maks === 5 || m)).map((m) => html`<option value="${m}">${offsetTeks(m)}</option>`)}<option value="x">Atur sendiri</option></select>` : ''}</div>${sendiri ? html`<div class="sendiri"><input type="number" min="1" max="99" value="2" aria-label="Jumlah"><select aria-label="Satuan"><option value="1">menit</option><option value="60">jam</option><option value="1440" selected>hari</option></select><span>sebelumnya</span><button type="button" class="bt kecil">Tambah</button></div>` : ''}`;
      const atur = (n) => { k.dataset.v = JSON.stringify([...new Set(n)].sort((a, b) => b - a)); gambar(); k.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: 'ubah' })); };
      k.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => atur(v.filter((m) => m !== +b.dataset.x)); });
      const s = $('.cip-baris select', k); if (s) s.onchange = () => s.value === 'x' ? gambar(true) : atur([...v, +s.value]);
      const t = $('.sendiri button', k); if (t) t.onclick = () => { const m = Math.round(+$('.sendiri input', k).value) * +$('.sendiri select', k).value; if (m >= 1 && m <= 40320) atur([...v, m]); else pesan('Pengingat paling lama 28 hari sebelumnya.', { jenis: 'galat' }); };
    }; gambar();
  });
}
export const bidangUlang = (a = {}) => {
  const f = a.frek === 'harian' && a.tiap > 1 ? 'n_hari' : a.frek || '';
  return html`<fieldset class="ulang"><div class="baris2">${pilihan('ulFrek', 'Pengulangan', f, [['', 'Tidak berulang'], ['harian', 'Setiap hari'], ['hari_kerja', 'Hari kerja (Senin sampai Jumat)'], ['n_hari', 'Setiap beberapa hari'], ['mingguan', 'Mingguan'], ['bulanan', 'Bulanan'], ['tahunan', 'Tahunan']])}${bidang('ulTiap', 'Setiap', a.tiap || (f === 'n_hari' ? 2 : 1), { jenis: 'number', min: 1, kelas: 'ul-tiap' })}${bidang('ulSampai', 'Berakhir pada (opsional)', a.sampai || '', { jenis: 'date', kelas: 'ul-sampai' })}</div><div class="hari-pilih">${[1, 2, 3, 4, 5, 6, 0].map((h) => html`<label><input type="checkbox" name="ulHari" value="${h}" ${a.hari?.includes(h) ? html`checked` : ''}><span>${HARI[h].slice(0, 3)}</span></label>`)}</div></fieldset>`;
};
export function pasangUlang(akar) { const s = akar.querySelector('[name=ulFrek]'); if (!s) return; const u = () => { const f = s.value, k = s.closest('.ulang'); k.dataset.f = f; $('.ul-tiap span', k).textContent = { n_hari: 'Setiap berapa hari', mingguan: 'Setiap berapa minggu', bulanan: 'Setiap berapa bulan', tahunan: 'Setiap berapa tahun' }[f] || 'Setiap'; }; s.addEventListener('change', u); u(); }
export function bacaUlang(f) {
  const k = f.elements.ulFrek.value; if (!k) return {};
  const a = { frek: k === 'n_hari' ? 'harian' : k }, n = Math.min(365, Math.max(1, Math.round(+f.elements.ulTiap.value) || 1)), h = [...f.querySelectorAll('[name=ulHari]:checked')].map((x) => +x.value);
  if (n > 1 && k !== 'harian' && k !== 'hari_kerja') a.tiap = n; if (k === 'mingguan' && h.length) a.hari = h; if (f.elements.ulSampai.value) a.sampai = f.elements.ulSampai.value; return a;
}
export const bacaOffset = (f) => JSON.parse(f.querySelector('.offset').dataset.v);
export function salahIsi(f, nama, teks) { const e = f.elements[nama]; e.setAttribute('aria-invalid', 'true'); e.focus(); e.addEventListener('input', () => e.removeAttribute('aria-invalid'), { once: true }); pesan(teks, { jenis: 'galat' }); return false; }
export const kosong = (i, judul, teks, tombol) => html`<div class="kosong">${ikon(i)}<b>${judul}</b><p>${teks}</p>${tombol || ''}</div>`;
/* Kepala halaman: judul besar, keterangan singkat, dan tindakan di kanan. */
export const kepalaHal = (judul, sub, aksi = '') => html`<div class="alat kh-hal"><div class="kh-teks"><h2>${judul}</h2><p>${sub}</p></div>${aksi}</div>`;
export const zonaBawaan = () => setelan().Zona;
export { $ };
