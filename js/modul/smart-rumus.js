/* Hitungan Smart Tools: pembaca rumus (tanpa eval) dan konversi satuan. Dapat diuji sendiri. */
import { angka, teksAngka } from './marine-rumus.js';
export class SalahTulis extends Error { }
const FN = { akar: Math.sqrt, sqrt: Math.sqrt, sin: (v) => Math.sin(v * Math.PI / 180), cos: (v) => Math.cos(v * Math.PI / 180), tan: (v) => Math.abs(v % 180) === 90 ? NaN : Math.tan(v * Math.PI / 180), asin: (v) => Math.asin(v) * 180 / Math.PI, acos: (v) => Math.acos(v) * 180 / Math.PI, atan: (v) => Math.atan(v) * 180 / Math.PI, log: Math.log10, ln: Math.log, abs: Math.abs };
export function pecah(s) {
  const t = []; let r = String(s).toLowerCase().replace(/[×]/g, '*').replace(/[÷:]/g, '/').replace(/[\u2212\u2013]/g, '-').replace(/√/g, 'akar').replace(/π/g, 'pi');
  while ((r = r.trimStart())) {
    const m = /^(?:[\d.,]+|[a-z]+|[-+*/^()%])/.exec(r); if (!m) throw new SalahTulis(`Tanda "${r[0]}" tidak dikenal.`); let v = m[0]; r = r.slice(v.length);
    if (/^[\d.,]/.test(v)) { if (/^[1-9]\d{0,2}\.\d{3}$/.test(v)) throw new SalahTulis(`Tulis ${v.replace('.', '')} untuk ribuan, atau ${v.replace('.', ',')} untuk desimal.`); const n = angka(v.replace(/[.,]$/, '')); if (n === '' || Number.isNaN(n)) throw new SalahTulis(`Angka "${v}" tidak dikenal.`); t.push(n); } else if (/^[a-z]/.test(v)) { if (v === 'pi') t.push(Math.PI); else if (v === 'x') t.push('*'); else if (Object.hasOwn(FN, v)) t.push({ f: v }); else throw new SalahTulis(`"${v}" tidak dikenal.`); } else t.push(v);
  } return t;
}
/* Mengembalikan angka. Persen setelah tambah atau kurang dihitung dari nilai di kirinya: 200 + 10% = 220. */
export function hitungRumus(s) {
  const t = pecah(s); let i = 0; if (!t.length) throw new SalahTulis('');
  const jumlah = () => { let a = kali().n; while (t[i] === '+' || t[i] === '-') { const o = t[i++], b = kali(), v = b.persen ? a * b.n : b.n; a = o === '+' ? a + v : a - v; } return a; };
  const kali = () => { let a = tanda(); while (t[i] === '*' || t[i] === '/' || (i < t.length && (t[i] === '(' || typeof t[i] === 'object' || typeof t[i] === 'number'))) { const o = t[i] === '*' || t[i] === '/' ? t[i++] : '*', b = tanda(); if (o === '/' && b.n === 0) throw new SalahTulis('Tidak dapat dibagi nol.'); a = { n: o === '*' ? a.n * b.n : a.n / b.n }; } return a; };
  const tanda = () => t[i] === '-' ? (i++, { ...pangkat(-1) }) : t[i] === '+' ? (i++, tanda()) : pangkat(1);
  const pangkat = (k) => { const a = dasar(); if (t[i] === '^') { i++; return { n: k * a.n ** tanda().n }; } return { ...a, n: k * a.n }; };
  const dasar = () => { const x = t[i++]; let n; if (typeof x === 'number') n = x; else if (x === '(') { n = jumlah(); if (t[i] === ')') i++; else if (i < t.length) throw new SalahTulis('Kurung belum ditutup.'); } else if (typeof x === 'object' && x) n = FN[x.f](dasar().n); else throw new SalahTulis(x === undefined ? 'Rumus belum selesai.' : `Tanda ${x === '*' ? '×' : x === '/' ? '÷' : x} tidak pada tempatnya.`); let persen = false; while (t[i] === '%') { i++; n /= 100; persen = true; } return { n, persen }; };
  const n = jumlah(); if (i < t.length) throw new SalahTulis('Tanda kurung tidak berpasangan.'); if (!Number.isFinite(n)) throw new SalahTulis('Hasilnya di luar jangkauan atau tidak terdefinisi.'); return n;
}
/* Paling banyak 10 angka penting, tanpa nol di belakang koma. */
export const tampilAngka = (n, penting = 10) => { if (!n) return '0'; const a = Math.abs(n); if (a >= 1e15 || a < 1e-9) return n.toExponential(6).replace('.', ',').replace(/0+e/, 'e').replace(',e', 'e'); return teksAngka(n, Math.max(0, Math.min(12, penting - 1 - Math.floor(Math.log10(a))))).replace(/(,\d*?)0+$/, '$1').replace(/,$/, ''); };

/* Faktor ke satuan pertama. Suhu dihitung tersendiri. */
export const KONVERSI = {
  jarak: ['Panjang dan jarak', { 'meter': 1, 'kilometer': 1000, 'mil laut': 1852, 'kabel (1/10 mil laut)': 185.2, 'kaki': 0.3048, 'inci': 0.0254, 'fathom': 1.8288, 'sentimeter': 0.01, 'milimeter': 0.001, 'mil darat': 1609.344 }, ['mil laut', 'kilometer']],
  laju: ['Kecepatan', { 'knot': 1852 / 3600, 'km/jam': 1 / 3.6, 'meter/detik': 1, 'mil darat/jam': 0.44704, 'kaki/detik': 0.3048 }, ['knot', 'km/jam']],
  berat: ['Berat', { 'kilogram': 1, 'ton': 1000, 'long ton': 1016.0469088, 'short ton': 907.18474, 'pound': 0.45359237, 'gram': 0.001 }, ['ton', 'long ton']],
  isi: ['Volume', { 'liter': 1, 'kiloliter': 1000, 'meter kubik': 1000, 'galon AS': 3.785411784, 'galon Inggris': 4.54609, 'barel': 158.987294928, 'kaki kubik': 28.316846592, 'mililiter': 0.001 }, ['liter', 'meter kubik']],
  luas: ['Luas', { 'meter persegi': 1, 'hektare': 1e4, 'kilometer persegi': 1e6, 'kaki persegi': 0.09290304, 'mil laut persegi': 3429904 }, ['meter persegi', 'kaki persegi']],
  tekanan: ['Tekanan', { 'bar': 1e5, 'kilopascal': 1000, 'hektopascal (milibar)': 100, 'psi': 6894.757293168, 'kgf/cm2': 98066.5, 'atmosfer': 101325, 'mmHg': 133.322387415 }, ['bar', 'psi']],
  daya: ['Daya', { 'kilowatt': 1000, 'horsepower (HP)': 745.6998715823, 'daya kuda metrik (PS)': 735.49875, 'watt': 1 }, ['kilowatt', 'horsepower (HP)']],
  gaya: ['Gaya', { 'kilonewton': 1000, 'ton gaya': 9806.65, 'kilogram gaya': 9.80665, 'newton': 1 }, ['kilonewton', 'ton gaya']],
  sudut: ['Sudut', { 'derajat': 1, 'radian': 180 / Math.PI, 'menit busur': 1 / 60, 'detik busur': 1 / 3600 }, ['derajat', 'radian']],
  waktu: ['Waktu', { 'jam': 3600, 'menit': 60, 'detik': 1, 'hari': 86400 }, ['jam', 'menit']],
  suhu: ['Suhu', { 'Celsius': 1, 'Fahrenheit': 1, 'Kelvin': 1 }, ['Celsius', 'Fahrenheit']],
  bbm: ['Bahan bakar: volume dan berat', { 'liter': 1, 'kiloliter': 1000, 'kilogram': 0, 'ton': 0 }, ['liter', 'ton']]
};
const C = { Celsius: [(v) => v, (v) => v], Fahrenheit: [(v) => (v - 32) * 5 / 9, (v) => v * 9 / 5 + 32], Kelvin: [(v) => v - 273.15, (v) => v + 273.15] };
/* rho: densitas dalam ton per m3, hanya untuk bahan bakar. */
export function konversi(jenis, n, dari, ke, rho) {
  if (jenis === 'suhu') { const c = C[dari][0](n); if (c < -273.15 - 1e-9) throw new SalahTulis('Suhu berada di bawah nol mutlak.'); return C[ke][1](c); }
  if (jenis === 'bbm') { const f = (u) => ({ liter: 1, kiloliter: 1000, kilogram: 1 / rho, ton: 1000 / rho })[u]; if (!(rho >= 0.6 && rho <= 1.1) && /gram|ton/.test(dari + ke)) throw new SalahTulis('Isi densitas antara 0,6 dan 1,1 t/m3.'); return n * f(dari) / f(ke); }
  const f = KONVERSI[jenis][1]; return n * f[dari] / f[ke];
}
