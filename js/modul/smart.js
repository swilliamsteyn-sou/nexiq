/* Smart Tools: kalkulator umum dan konversi satuan. Riwayatnya hanya disimpan di perangkat ini. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, pesan, kosong, kepalaHal } from '../inti/ui.js';
import { ls } from '../inti/simpan.js';
import { angka } from './marine-rumus.js';
import { hitungRumus, tampilAngka, KONVERSI, konversi, SalahTulis } from './smart-rumus.js';

const TOMBOL = ['C', '(', ')', 'hapus', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', ',', '%', '+'], LAGI = ['√(', '^', 'sin(', 'cos(', 'tan(', 'π'];
let S = null, paksa = false;
function isi() { if (S && S.uid === D.saya().ID) return S; try { S = JSON.parse(ls.ambil('smart') || 'null'); } catch { S = null; } if (!S || S.uid !== D.saya().ID) S = { uid: D.saya().ID, t: 'hitung', r: '', h: [], j: 'jarak', n: '1', rho: '' }; return S; }
const catat = () => ls.taruh('smart', JSON.stringify(S));
const coba = (f) => { try { return { n: f() }; } catch (e) { if (!(e instanceof SalahTulis)) throw e; return { g: e.message }; } };

const gambarRiwayat = () => S.h.length ? html`<ul class="daftar sm-riw">${S.h.map((h, i) => html`<li><button type="button" data-ambil="${i}"><span><small>${h.r}</small><b>${h.t}</b></span></button></li>`)}</ul>` : kosong('riwayat', 'Belum ada hitungan', 'Tekan sama dengan untuk menyimpannya di sini.');
function gambar() {
  isi(); const k = KONVERSI[S.j], [a, b] = S.dr && k[1][S.dr] !== undefined && k[1][S.ke] !== undefined ? [S.dr, S.ke] : k[2], op = (v) => Object.keys(k[1]).map((u) => html`<option ${u === v ? html`selected` : ''}>${u}</option>`);
  return html`${kepalaHal('Smart Tools', 'Kalkulator umum dan konversi satuan', html`<div class="seg" role="group">${[['hitung', 'Kalkulator', 'kalkulator'], ['konversi', 'Konversi', 'tukar']].map(([i, n, g]) => html`<button type="button" data-t="${i}" aria-pressed="${S.t === i}">${ikon(g)}${n}</button>`)}</div>`)}
${S.t === 'hitung' ? html`<div class="sm-dua"><section class="kartu sm-kal"><div class="sm-layar"><input name="rumus" value="${S.r}" aria-label="Rumus" placeholder="Misalnya: (12,5 + 3) × 4" autocomplete="off" inputmode="none" maxlength="200" spellcheck="false"><output data-hasil aria-live="polite"></output></div><div class="sm-lagi">${LAGI.map((t) => html`<button type="button" data-k="${t}">${t.replace('(', '')}</button>`)}</div><div class="sm-tombol">${TOMBOL.map((t) => html`<button type="button" data-k="${t}" class="${/[÷×+-]/.test(t) ? 'op' : /[\d,]/.test(t) ? '' : 'abu'}" ${t === 'hapus' ? html`aria-label="Hapus satu"` : ''}>${t === 'hapus' ? ikon('hapuskiri') : t}</button>`)}<button type="button" class="sama" data-k="=">=</button></div></section><section class="kartu sm-sisi"><header><h3>Hitungan terakhir</h3>${S.h.length ? html`<button type="button" class="bt kecil" data-bersih>Kosongkan</button>` : ''}</header><div data-riw>${gambarRiwayat()}</div></section></div>`
  : html`<section class="kartu sm-kon"><label class="bd"><span>Jenis</span><select name="j">${Object.entries(KONVERSI).map(([i, v]) => html`<option value="${i}" ${i === S.j ? html`selected` : ''}>${v[0]}</option>`)}</select></label><div class="sm-tukar"><label class="bd"><span>Nilai</span><input name="n" value="${S.n}" inputmode="${S.j === 'suhu' ? 'text' : 'decimal'}" autocomplete="off" maxlength="24"></label><label class="bd"><span>Dari</span><select name="dr">${op(a)}</select></label><button type="button" class="bt ikon" data-tukar aria-label="Tukar satuan">${ikon('tukar')}</button><label class="bd"><span>Ke</span><select name="ke">${op(b)}</select></label></div>${S.j === 'bbm' ? html`<label class="bd"><span>Densitas bahan bakar (t/m3)</span><input name="rho" value="${S.rho}" inputmode="decimal" autocomplete="off" maxlength="8" placeholder="Dari nota pengisian (BDN)"></label>` : ''}<div class="sm-hasil" aria-live="polite" data-hasil></div><h3>Dalam satuan lain</h3><dl data-semua></dl></section>`}`;
}
function pasang(el, segarkan) {
  const ulang = () => { paksa = true; segarkan(); };
  const r = $('[name=rumus]', el), out = $('[data-hasil]', el);
  const lukis = () => {
    if (S.t === 'hitung') { const h = S.r.trim() ? coba(() => hitungRumus(S.r)) : {}; out.textContent = h.n !== undefined ? '= ' + tampilAngka(h.n) : h.g || ''; out.className = h.g ? 'redup' : ''; return h; }
    const a = $('[name=dr]', el).value, b = $('[name=ke]', el).value, n = angka(S.n), rho = angka(S.rho); S.dr = a; S.ke = b; catat(); const semua = $('[data-semua]', el);
    const h = n === '' ? { g: 'Isi nilainya.' } : Number.isNaN(n) ? { g: 'Tulis angka, misalnya 5,25.' } : coba(() => konversi(S.j, n, a, b, rho > 10 ? rho / 1000 : rho));
    out.innerHTML = h.g ? html`<p class="redup">${h.g}</p>` : html`<b>${tampilAngka(h.n, 8)}</b><span>${b}</span><button type="button" class="bt kecil" data-salin="${tampilAngka(h.n, 8)}">${ikon('salin')}Salin</button>`;
    semua.innerHTML = h.g ? '' : html`${Object.keys(KONVERSI[S.j][1]).filter((u) => u !== a && u !== b).map((u) => { const q = coba(() => konversi(S.j, n, a, u, rho > 10 ? rho / 1000 : rho)); return q.g ? '' : html`<div><dt>${u}</dt><dd>${tampilAngka(q.n, 8)}</dd></div>`; })}`;
  };
  const sama = () => { const h = lukis(); if (h.n === undefined) { if (h.g) pesan(h.g); return; } const t = tampilAngka(h.n); if (S.h[0]?.r !== S.r) S.h = [{ r: S.r, t, n: h.n }, ...S.h].slice(0, 30); S.r = String(+h.n.toPrecision(12)).includes('e') ? S.r : String(+h.n.toPrecision(12)).replace('.', ','); r.value = S.r; out.textContent = ''; catat(); $('[data-riw]', el).innerHTML = html`${gambarRiwayat()}`; };
  if (r) { r.addEventListener('input', () => { S.r = r.value; catat(); lukis(); }); r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); sama(); } }); r.addEventListener('pointerdown', (e) => { r.inputMode = e.pointerType === 'mouse' ? 'text' : 'none'; }); if (matchMedia('(hover: hover)').matches) r.focus({ preventScroll: true }); }
  el.addEventListener('input', (e) => { const n = e.target.name; if (['n', 'rho'].includes(n)) { S[n] = e.target.value; lukis(); } });
  el.addEventListener('change', (e) => { const n = e.target.name; if (n === 'j') { S.j = e.target.value; S.dr = S.ke = ''; catat(); ulang(); } else if (n === 'dr' || n === 'ke') lukis(); });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, k = d.k;
    if (k === '=') return sama();
    if (k) { const a = r.selectionStart ?? r.value.length, z = r.selectionEnd ?? a, v = r.value, t = k === 'C' || k === 'hapus' ? '' : /[÷×+-]/.test(k) ? ` ${k} ` : k; let s = a; if (k === 'C') { r.value = ''; s = 0; } else if (k === 'hapus') { const p = a !== z ? a : Math.max(0, a - (/ [÷×+-] $/.test(v.slice(0, a)) ? 3 : /(?:sin|cos|tan)\($/.test(v.slice(0, a)) ? 4 : /√\($/.test(v.slice(0, a)) ? 2 : 1)); r.value = v.slice(0, p) + v.slice(z); s = p; } else { r.value = (v.slice(0, a) + t + v.slice(z)).slice(0, 200); s = a + t.length; } r.setSelectionRange(s, s); r.scrollLeft = r.scrollWidth; S.r = r.value; catat(); lukis(); return; }
    if (d.t && d.t !== S.t) { S.t = d.t; catat(); ulang(); } if ('bersih' in d) { S.h = []; catat(); ulang(); }
    if (d.ambil) { r.value = S.r = S.h[d.ambil].r; catat(); lukis(); } if ('tukar' in d) { const a = $('[name=dr]', el), c = $('[name=ke]', el); [a.value, c.value] = [c.value, a.value]; lukis(); }
    if (d.salin) { try { await navigator.clipboard.writeText(d.salin); pesan('Hasil disalin.'); } catch { pesan('Peramban menolak menyalin. Pilih angkanya lalu salin.', { jenis: 'galat' }); } }
  });
  lukis();
}
export default { halaman: [{ id: 'smart', menu: 'Smart Tools', judul: 'Smart Tools', ikon: 'kalkulator', grup: 'workspace', urut: 57, warna: 'hijau', gambar, pasang, segar: () => { const t = !paksa; paksa = false; return t; } }] };
