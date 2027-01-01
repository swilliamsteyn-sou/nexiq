/* Template HTML yang selalu membersihkan isi. Nilai biasa di-escape, hanya hasil html`` yang dianggap aman. */
import { IKON } from './ikon.js';
class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isi = (v) => v === null || v === undefined || v === false || v === true ? '' : v instanceof Aman ? v.s : Array.isArray(v) ? v.map(isi).join('') : esc(v);
export function html(t, ...v) { let s = t[0]; for (let i = 0; i < v.length; i++) s += (typeof v[i] === 'boolean' && s.endsWith('="') ? String(v[i]) : isi(v[i])) + t[i + 1]; return new Aman(s); }
export const mentah = (s) => new Aman(s);                        // hanya untuk isi yang sudah disaring
export const ikon = (n, k = '') => new Aman(`<svg class="ik ${k}" viewBox="0 0 24 24" aria-hidden="true">${IKON[n] || ''}</svg>`);
export const ikon3d = (n, w) => html`<span class="i3 ${w}">${ikon(n)}</span>`;

/* Penyaring catatan berformat: hanya tag dasar, tanpa atribut. */
const BOLEH = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', H1: 'h3', H2: 'h3', H3: 'h3', P: 'p', DIV: 'p', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br' };
const BUANG = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, TEMPLATE: 1, SVG: 1, MATH: 1, NOSCRIPT: 1, HEAD: 1, TITLE: 1 };
export function saring(kotor) {
  const d = new DOMParser().parseFromString(String(kotor || ''), 'text/html');
  const jalan = (n) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) return esc(c.nodeValue);
    if (c.nodeType !== 1 || BUANG[c.nodeName.toUpperCase()]) return '';
    const t = BOLEH[c.nodeName]; if (t === 'br') return '<br>';
    return t ? `<${t}>${jalan(c)}</${t}>` : jalan(c);
  }).join('');
  return jalan(d.body);
}
export function keTeks(h) { const d = new DOMParser().parseFromString(String(h || '').replace(/<\/(p|li|h3)>|<br>/g, '$& '), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim(); }
