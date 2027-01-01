/* Login Google: alur kode otorisasi dengan PKCE. Client secret hanya ada di server. */
import { panggil, Galat } from './api.js';
import { ls } from './simpan.js';
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const acak = (n) => b64(crypto.getRandomValues(new Uint8Array(n)));
const alamat = () => location.origin + location.pathname.replace(/index\.html$/, '');

export function namaPerangkat() {
  const u = navigator.userAgent, os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'HP Android' : 'Tablet Android') : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Perangkat';
  const br = /Edg\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Browser';
  return `${os}, ${br}${matchMedia('(display-mode: standalone)').matches ? ' (aplikasi)' : ''}`;
}
/* Diminta sejak halaman masuk tampil, sehingga tombol langsung membuka Google. Berlaku 8 menit. */
let siap = null, siapT = 0;
export function siapkanMasuk() { if (!siap || Date.now() - siapT > 480000) { siapT = Date.now(); siap = panggil('auth.mulai', {}, { ulang: 1 }); siap.catch(() => { siap = null; }); } return siap; }
export async function mulaiMasuk() {
  const m = await siapkanMasuk(), bukti = acak(48), state = acak(24);
  ls.taruh('login', JSON.stringify({ bukti, state, nonce: m.nonce, kembali: alamat(), t: Date.now() }));
  const tantangan = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bukti)));
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: m.clientId, redirect_uri: alamat(), response_type: 'code', scope: 'openid email profile', state, nonce: m.nonce, code_challenge: tantangan, code_challenge_method: 'S256', prompt: 'select_account' }));
}
/* Mengembalikan null bila halaman ini bukan kembalian dari Google. */
export async function selesaikanMasuk() {
  const q = new URLSearchParams(location.search); if (!q.has('state')) return null;
  history.replaceState(null, '', location.pathname + location.hash);
  let s = {}; try { s = JSON.parse(ls.ambil('login') || '{}'); } catch { } ls.taruh('login', '');
  if (q.has('error')) throw new Galat('LOGIN_GAGAL', 'Login dibatalkan.');
  if (!s.state || q.get('state') !== s.state || !q.get('code')) throw new Galat('LOGIN_GAGAL', 'Login tidak berhasil. Silakan coba lagi.');
  const r = await panggil('auth.tukar', { kode: q.get('code'), bukti: s.bukti, nonce: s.nonce, kembali: s.kembali, perangkat: namaPerangkat() }, { segar: true });
  ls.taruh('token', r.token); return r.saya;
}
export const inisial = (u) => { const k = (u.Nama || u.Email || 'N').trim().split(/[\s.@]+/).filter(Boolean); return ((k[0]?.[0] || 'N') + (u.Nama && k.length > 1 ? k[k.length - 1][0] : '')).toUpperCase(); };
