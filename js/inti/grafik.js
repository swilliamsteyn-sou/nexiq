/* Grafik SVG ringan dengan keterangan saat disentuh. Warna selalu ditemani teks. */
import { html } from './html.js';
export function donat(bagian, pusat, ket) {
  const total = bagian.reduce((a, b) => a + b.n, 0), R = 52, K = 2 * Math.PI * R; let g = 0; const isi = bagian.filter((b) => b.n), celah = isi.length > 1 ? 17 : 0;
  return html`<div class="donat"><svg viewBox="0 0 136 136" role="img" aria-label="${bagian.map((b) => `${b.nama} ${b.n}`).join(', ')}"><circle cx="68" cy="68" r="${R}" class="dasar"/>${isi.map((b) => { const p = b.n / total * K, s = html`<circle cx="68" cy="68" r="${R}" style="stroke:var(${b.warna})" stroke-linecap="${isi.length > 1 ? 'round' : 'butt'}" stroke-dasharray="${Math.max(.1, p - celah)} ${K}" stroke-dashoffset="${-g - celah / 2}"><title>${b.nama}: ${b.n} tugas</title></circle>`; g += p; return s; })}</svg><div class="tengah"><b>${pusat}</b><span>${ket}</span></div></div>`;
}
export const legenda = (b) => html`<ul class="legenda">${b.map((x) => html`<li><i style="background:var(${x.warna})"></i><span>${x.nama}</span><b>${x.n}</b></li>`)}</ul>`;
export const batang = (baris) => { const m = Math.max(1, ...baris.map((b) => b.n)); return html`<ul class="batang">${baris.map((b) => html`<li><span>${b.nama}</span><div><i style="width:${b.n / m * 100}%;background:var(${b.warna || '--g1'})"></i></div><b>${b.n}</b></li>`)}</ul>`; };

/* data: [{label, judul, a, b}], seri: [{nama, warna}] */
const AMAT = new ResizeObserver((e) => e.forEach((x) => x.target.__gambar?.()));
export function pasangGaris(el, data, seri, jenis = 'garis') {
  el.__gambar = () => {
    const W = el.clientWidth, H = el.clientHeight || 220; if (!W) return;
    const kiri = 30, kanan = 12, atas = 10, bawah = 24, kunci = ['a', 'b'].slice(0, seri.length), maks0 = Math.max(4, ...data.flatMap((d) => kunci.map((k) => d[k])));
    const langkah = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((s) => maks0 / s <= 4) || Math.ceil(maks0 / 4), maks = Math.ceil(maks0 / langkah) * langkah;
    const y = (v) => atas + (H - atas - bawah) * (1 - v / maks), lebar = (W - kiri - kanan) / (jenis === 'batang' ? data.length : Math.max(1, data.length - 1)), x = (i) => kiri + lebar * (i + (jenis === 'batang' ? .5 : 0));
    const grid = []; for (let v = 0; v <= maks; v += langkah) grid.push(html`<line x1="${kiri}" x2="${W - kanan}" y1="${y(v)}" y2="${y(v)}"/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`);
    const lompat = Math.ceil(data.length / Math.max(2, Math.floor((W - 40) / 58)));
    const teks = data.map((d, i) => (data.length - 1 - i) % lompat === 0 ? html`<text x="${x(i)}" y="${H - 6}" text-anchor="${jenis === 'garis' && i === data.length - 1 && i ? 'end' : jenis === 'garis' && i === 0 ? 'start' : 'middle'}">${d.label}</text>` : '');
    const bw = Math.min(14, lebar / 2 - 4);
    const isi = jenis === 'batang'
      ? data.map((d, i) => kunci.map((k, j) => { const h = y(0) - y(d[k]), px = x(i) + (j ? 1 : -bw - 1), r = Math.min(4, h, bw / 2); return h ? html`<path style="fill:var(${seri[j].warna})" d="M${px} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ''; }))
      : kunci.map((k, j) => { const p = data.map((d, i) => `${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join('L'); return html`${j === 0 ? html`<path d="M${kiri} ${y(0)}L${p}L${x(data.length - 1)} ${y(0)}Z" style="fill:var(${seri[j].warna});opacity:.12"/>` : ''}<path d="M${p}" fill="none" stroke-width="2" stroke-linejoin="round" style="stroke:var(${seri[j].warna})"/>`; });
    el.innerHTML = html`<svg width="${W}" height="${H}" role="img" aria-label="${seri.map((s, j) => `${s.nama}: ${data.reduce((t, d) => t + d[kunci[j]], 0)}`).join(', ')}"><g class="grid">${grid}${teks}</g>${isi}<line class="silang" y1="${atas}" y2="${y(0)}" visibility="hidden"/></svg><div class="tip" hidden></div>`;
    const svg = el.firstChild, tip = el.lastChild, sl = svg.querySelector('.silang');
    const gerak = (e) => { const r = svg.getBoundingClientRect(), px = e.clientX - r.left; let i = Math.round((px - x(0)) / lebar); i = Math.max(0, Math.min(data.length - 1, i)); const d = data[i]; sl.setAttribute('x1', x(i)); sl.setAttribute('x2', x(i)); sl.setAttribute('visibility', 'visible'); tip.hidden = false; tip.innerHTML = html`<b>${d.judul}</b>${seri.map((s, j) => html`<span><i style="background:var(${s.warna})"></i>${s.nama} <b>${d[kunci[j]]}</b></span>`)}`; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(i) - tip.offsetWidth / 2)) + 'px'; };
    svg.onpointermove = gerak; svg.onpointerdown = gerak; svg.onpointerleave = () => { tip.hidden = true; sl.setAttribute('visibility', 'hidden'); };
  };
  el.__gambar(); AMAT.observe(el);
}
export const legendaSeri = (s) => html`<div class="seri">${s.map((x) => html`<span><i style="background:var(${x.warna})"></i>${x.nama}</span>`)}</div>`;

/* Kurva dengan sumbu datar berupa angka atau waktu (menit). Satu seri, jadi tanpa legenda. */
export function pasangKurva(el, o) {
  el.__gambar = () => {
    const W = el.clientWidth, H = el.clientHeight || 220; if (!W) return; const ys = [...o.titik.map((t) => t[1]), 0, ...(o.batas ? [o.batas.v] : [])], a0 = Math.min(...ys), b0 = Math.max(...ys), kasar = (b0 - a0 || 1) / 4, p10 = 10 ** Math.floor(Math.log10(kasar)), lk = [1, 2, 2.5, 5, 10].map((v) => v * p10).find((v) => v >= kasar), ya = Math.floor(a0 / lk + 1e-9) * lk, yb = Math.ceil(b0 / lk - 1e-9) * lk, des = Math.max(0, lk >= 1 && lk % 1 === 0 ? 0 : String(+lk.toPrecision(3)).split('.')[1]?.length || 0);
    const kiri = 14 + 7.2 * Math.max(...[ya, yb].map((v) => v.toFixed(des).length)), kanan = 14, atas = 12, bawah = 24, X = o.titik.map((t) => t[0]), xa = X[0], xb = X[X.length - 1], x = (v) => kiri + (W - kiri - kanan) * (v - xa) / (xb - xa), y = (v) => atas + (H - atas - bawah) * (1 - (v - ya) / (yb - ya)), grid = [], n = Math.max(2, Math.floor((W - kiri) / (o.jam ? 62 : 46))), lx = (o.jam ? [60, 120, 180, 240, 360, 720, 1440, 2880, 10080] : [5, 10, 15, 20, 30]).find((v) => (xb - xa) / v <= n) || (xb - xa);
    for (let i = 0, v = ya; v <= yb + lk / 9; v = ya + lk * ++i) grid.push(html`<line x1="${kiri}" x2="${W - kanan}" y1="${y(v)}" y2="${y(v)}"/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end">${v.toFixed(des).replace('.', ',')}</text>`);
    for (let v = Math.ceil(xa / lx) * lx; v <= xb + 1e-9; v += lx) { const q = x(v); grid.push(html`<text x="${q}" y="${H - 6}" text-anchor="${q < kiri + 14 ? 'start' : q > W - kanan - 16 ? 'end' : 'middle'}">${o.teksX(v)}</text>`); }
    const garis = o.titik.map((t) => `${x(t[0]).toFixed(1)} ${y(t[1]).toFixed(1)}`).join('L'), di = (v) => { let i = 1; while (i < o.titik.length - 1 && v > X[i]) i++; const [a, b] = [o.titik[i - 1], o.titik[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); }, xs = o.saat !== undefined && o.saat >= xa && o.saat <= xb ? x(o.saat) : null;
    el.innerHTML = html`<svg width="${W}" height="${H}" role="img" aria-label="${o.nama}, dari ${o.teksTip(xa)} sampai ${o.teksTip(xb)}"><g class="grid">${(o.bidang || []).map(([a, b]) => html`<rect class="aman" x="${x(a)}" y="${atas}" width="${Math.max(1, x(b) - x(a))}" height="${H - atas - bawah}"/>`)}${grid}${ya < 0 ? html`<line class="nol" x1="${kiri}" x2="${W - kanan}" y1="${y(0)}" y2="${y(0)}"/>` : ''}</g><path d="M${garis}" fill="none" stroke-width="2" stroke-linejoin="round" style="stroke:var(--g1)"/>${o.batas ? html`<line class="batas" x1="${kiri}" x2="${W - kanan}" y1="${y(o.batas.v)}" y2="${y(o.batas.v)}"/><text class="lbl" x="${W - kanan}" y="${y(o.batas.v) - 6}" text-anchor="end">${o.batas.l}</text>` : ''}${(o.data || []).map((t) => html`<circle class="ttk" cx="${x(t[0])}" cy="${y(t[1])}" r="4"/>`)}${xs === null ? '' : html`<line class="batas" x1="${xs}" x2="${xs}" y1="${atas}" y2="${H - bawah}"/>${o.ketSaat ? html`<text class="lbl" x="${xs - 6}" y="${H - bawah - 8}" text-anchor="end">${o.ketSaat}</text>` : html`<circle class="ttk" cx="${xs}" cy="${y(di(o.saat))}" r="5"/>`}`}<line class="silang" y1="${atas}" y2="${H - bawah}" visibility="hidden"/><circle class="ttk" r="5" visibility="hidden" data-t/></svg><div class="tip" hidden></div>`;
    const svg = el.firstChild, tip = el.lastChild, sl = svg.querySelector('.silang'), tt = svg.querySelector('[data-t]'), gerak = (e) => { const r = svg.getBoundingClientRect(), v = Math.max(xa, Math.min(xb, Math.round(xa + (e.clientX - r.left - kiri) / (W - kiri - kanan) * (xb - xa)))), q = x(v), h = di(v); [sl, tt].forEach((b) => b.setAttribute('visibility', 'visible')); sl.setAttribute('x1', q); sl.setAttribute('x2', q); tt.setAttribute('cx', q); tt.setAttribute('cy', y(h)); tip.hidden = false; tip.innerHTML = html`<b>${o.teksTip(v)}</b><span><i style="background:var(--g1)"></i>${o.nama} <b>${o.teksY(h)}</b></span>`; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, q - tip.offsetWidth / 2)) + 'px'; };
    svg.onpointermove = gerak; svg.onpointerdown = gerak; svg.onpointerleave = () => { tip.hidden = true; [sl, tt].forEach((b) => b.setAttribute('visibility', 'hidden')); };
  };
  el.__gambar(); AMAT.observe(el);
}
