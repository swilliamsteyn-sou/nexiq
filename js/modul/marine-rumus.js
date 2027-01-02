/* Rumus Marine Tools. Berkas ini murni hitungan: tanpa tampilan, tanpa jaringan, dapat diuji sendiri.
   Satuan di dalam berkas ini selalu meter, knot, ton metrik, dan t/m3. Di luar data yang diberikan, fungsi menolak, bukan menebak.
   Bila rumus berubah, naikkan VERSI_RUMUS. Hasil lama di Riwayat Hitung tetap memakai versi saat dihitung. */
export const VERSI_RUMUS = { ukc: 'ukc-1.0', draft: 'draft-1.0' };
export const SATUAN = { p: { m: 1, ft: 0.3048 }, v: { knot: 1, 'km/jam': 1 / 1.852, 'm/dtk': 3600 / 1852 }, t: { t: 1, LT: 1.0160469088 }, f: { liter: 1, KL: 1000 } };
export class Salah extends Error { constructor(pesan, k) { super(pesan); this.k = k; } }

/* Membaca angka gaya Indonesia dan Inggris. NaN = bukan angka, '' = kosong. */
export function angka(s) {
  s = String(s ?? '').trim().replace(/[\u2212\u2013]/g, '-').replace(/\s/g, ''); if (!s || s === '-') return '';
  const t = s.lastIndexOf('.'), k = s.lastIndexOf(',');
  if (t >= 0 && k >= 0) { const des = t > k ? '.' : ',', rb = des === '.' ? ',' : '.'; if (s.split(des).length > 2) return NaN; s = s.split(rb).join('').replace(des, '.'); }
  else { const p = t >= 0 ? '.' : ',', n = s.split(p).length - 1; if (n > 1) { if (!/^-?\d{1,3}([.,]\d{3})+$/.test(s)) return NaN; s = s.split(p).join(''); } else s = s.replace(',', '.'); }
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
}
export const ribuanRancu = (s) => /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(String(s ?? '').trim());
export const teksAngka = (n, d = 3) => { const s = (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d).split('.'); return s[0].replace(/\B(?=(\d{3})+$)/g, '.') + (s[1] ? ',' + s[1] : ''); };

/* ---------- isian: k, label, j (jenis satuan), wajib, a (isi awal), min, maks, ket, kapal (diambil dari Data Kapal) */
const p = (k, label, o) => ({ k, label, j: 'p', min: 0, maks: 30, ...o }), t = (k, label, o) => ({ k, label, j: 't', min: 0, maks: 600000, ...o });
const rapat = (s) => { const n = angka(s); return n > 900 ? n / 1000 : n; };
export const ISIAN = {
  ukc: [
    { judul: 'Perairan', isi: [p('dalam', 'Kedalaman di peta (chart datum)', { wajib: true, maks: 300 }), p('pasut', 'Tinggi pasang surut', { min: -10, maks: 20, a: '0', ket: 'Di atas chart datum. Boleh minus.' }), { k: 'rho', label: 'Densitas air di lokasi', j: 'rho', a: '1,025' },
      { k: 'alur', label: 'Jenis perairan', j: 'pilih', a: 'terbuka', opsi: [['terbuka', 'Terbuka atau lebar'], ['alur', 'Alur, lebarnya diketahui'], ['sempit', 'Alur, lebarnya tidak diketahui']] }, p('W', 'Lebar alur', { maks: 5000, bila: (x) => x.alur === 'alur', wajib: true })] },
    { judul: 'Kapal', isi: [p('T', 'Draf statis terdalam', { wajib: true, min: 0.1 }), { k: 'rhoT', label: 'Densitas saat draf dibaca', j: 'rho', a: '1,025' }, { k: 'V', label: 'Kecepatan terhadap air', j: 'v', wajib: true, min: 0, maks: 40 }, { k: 'Cb', label: 'Koefisien blok (Cb)', j: 'x', wajib: true, min: 0.3, maks: 1, kapal: 'Cb' },
      p('B', 'Lebar kapal', { maks: 80, kapal: 'B', wajibBila: (x) => x.alur === 'alur' || angka(x.miring) > 0 }), { k: 'FWA', label: 'FWA di sertifikat garis muat', j: 'mm', min: 0, maks: 1000, kapal: 'FWA', wajibBila: (x) => rapat(x.rho) !== rapat(x.rhoT), ket: 'Dipakai bila kedua densitas berbeda.' }] },
    { judul: 'Kelonggaran', isi: [{ k: 'miring', label: 'Sudut kemiringan atau oleng', j: 'deg', min: 0, maks: 45, a: '0' }, p('y', 'Jarak garis tengah ke bilga', { maks: 40, kapal: 'y', ket: 'Kosong berarti setengah lebar kapal.' }), p('ombak', 'Gerak vertikal karena ombak', { a: '0', maks: 20 }), p('survei', 'Ketelitian kedalaman dan pasang surut', { a: '0', maks: 20 }), p('lain', 'Kelonggaran lain', { a: '0', maks: 20, ket: 'Misalnya endapan lumpur.' })] },
    { judul: 'Batas UKC minimum', ket: 'Isi sesuai kebijakan perusahaan atau pelabuhan. Bila keduanya diisi, nilai yang lebih besar dipakai.', isi: [{ k: 'minP', label: 'Persen dari draf', j: '%', min: 0, maks: 100 }, p('minM', 'Nilai tetap')] }
  ],
  draft: [
    { judul: 'Survei', isi: [{ k: 'mode', label: 'Jenis survei', j: 'pilih', a: 'dua', opsi: [['dua', 'Awal dan akhir, untuk menghitung muatan'], ['satu', 'Satu kali pembacaan']] }] },
    ...[['a', 'Pembacaan awal'], ['b', 'Pembacaan akhir']].map(([s, judul]) => ({ judul, s, bila: (x) => s === 'a' || x.mode !== 'satu', isi: [
      ...[['F', 'Haluan'], ['M', 'Tengah'], ['A', 'Buritan']].flatMap(([k, n]) => [p(s + k + 'P', n + ' kiri', { wajib: true, min: 0.01 }), p(s + k + 'S', n + ' kanan', { wajib: true, min: 0.01 })]),
      { k: s + 'rho', label: 'Densitas air', j: 'rho', wajib: true }, t(s + 'bal', 'Air balas', { a: '0' }), t(s + 'fw', 'Air tawar', { a: '0' }), t(s + 'fo', 'Bahan bakar (FO)', { a: '0' }), t(s + 'do', 'Solar (DO)', { a: '0' }), t(s + 'lo', 'Pelumas', { a: '0' }), t(s + 'ln', 'Lainnya', { a: '0' })] }))
  ]
};
const UKURAN = { deg: [0, 90], x: [0, 100], mm: [0, 1000], '%': [0, 100] };
/* Waktu disimpan sebagai menit dari jam dinding, tanpa pergeseran zona. */
export const bacaWaktu = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(String(s || '').trim()); if (!m) return NaN; const n = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); return new Date(n).toISOString().slice(0, 16) === m[0].replace(' ', 'T') ? n / 60000 : NaN; };
/* Lintang dan bujur: 3°41,5' S, 3 41 30 S, atau -3,6917. U dan T berarti utara dan timur, B berarti barat. */
export function bacaPosisi(s, j) {
  const t = String(s || '').trim().toUpperCase(), h = /[NSUEWTB]$/.exec(t)?.[0], min = /^[-\u2212]/.test(t), a = (t.replace(/[NSUEWTB]$/, '').match(/\d+(?:[.,]\d+)?/g) || []).map((v) => +v.replace(',', '.'));
  if (!a.length || a.length > 3 || (h && !(j === 'lat' ? /[NSU]/ : /[EWTB]/).test(h)) || (h && min) || /[^\d.,°º'’′"”″\s\u2212-]/.test(t.replace(/[NSUEWTB]$/, '')) || a.slice(1).some((v) => v >= 60) || a.slice(0, -1).some((v) => v % 1)) return NaN;
  const n = a[0] + (a[1] || 0) / 60 + (a[2] || 0) / 3600; return n > (j === 'lat' ? 90 : 180) ? NaN : min || /[SWB]/.test(h || '') ? -n : n;
}
/* Membaca satu isian. Mengembalikan { n } atau { g: pesan }. Isian kosong yang tidak wajib memberi {}. */
function bacaNilai(f, s, satuan, wajib) {
  if (String(s ?? '').trim() === '') return wajib ? { g: 'Wajib diisi.' } : {};
  if (f.j === 'teks') return { n: String(s).trim().slice(0, 80) };
  if (f.j === 'waktu') { const n = bacaWaktu(s); return Number.isNaN(n) ? { g: 'Isi tanggal dan jam.' } : { n }; }
  if (f.j === 'tgl') { const n = bacaWaktu(`${s}T00:00`); return Number.isNaN(n) ? { g: 'Isi tanggal.' } : { n }; }
  if (f.j === 'lat' || f.j === 'lon') { const n = bacaPosisi(s, f.j); return Number.isNaN(n) ? { g: f.j === 'lat' ? "Tulis seperti 3°41,5' S." : "Tulis seperti 128°10,2' E." } : { n }; }
  let n = angka(s); const sat = SATUAN[f.j]?.[satuan[f.j]] || 1;
  if (n === '') return wajib ? { g: 'Wajib diisi.' } : {};
  if (Number.isNaN(n)) return { g: f.bulat ? 'Tulis angka bulat, misalnya 120.' : 'Tulis angka, misalnya 5,25.' };
  if (f.bulat) { if (ribuanRancu(s)) n = +String(s).trim().replace(/[.,]/, ''); if (n % 1) return { g: 'Tulis angka bulat, misalnya 120.' }; }
  if (['t', 'tm', 'f'].includes(f.j) && ribuanRancu(s)) return { g: `Tulis ${String(s).trim().replace(/[.,]/, '')} untuk ribuan, atau tambah satu angka di belakang koma untuk desimal.` };
  if (f.j === 'rho') { if (n > 900) n /= 1000; return n < 0.98 || n > 1.05 ? { g: 'Densitas antara 0,980 dan 1,050 t/m3.' } : { n }; }
  n *= sat; const [mn, mk] = [f.min ?? UKURAN[f.j]?.[0] ?? 0, f.maks ?? UKURAN[f.j]?.[1] ?? 1e9];
  return n < mn - 1e-9 || n > mk + 1e-9 ? { g: `Nilai antara ${teksAngka(mn / sat, 2).replace(/,?0+$/, '') || 0} dan ${teksAngka(mk / sat, 2).replace(/,00$/, '')}.` } : { n };
}
/* Isian berbaris disimpan sebagai teks: kolom dipisah tab, baris dipisah ganti baris. */
export const pecahBaris = (s) => String(s || '').split('\n').map((b) => b.split('\t'));
/* Mengubah isian teks menjadi angka dasar. Mengembalikan { x, galat: { k: pesan } }. */
export function bacaIsian(kode, teks, satuan) {
  const x = {}, galat = {}, mentah = {}; ISIAN[kode].forEach((g) => g.isi.forEach((f) => { mentah[f.k] = teks[f.k] ?? f.a ?? ''; }));
  ISIAN[kode].filter((g) => !g.bila || g.bila(mentah)).forEach((g) => g.isi.forEach((f) => {
    if (f.bila && !f.bila(mentah)) return; const s = mentah[f.k]; if (f.j === 'pilih') { x[f.k] = s; return; }
    if (f.j === 'baris') {
      const l = []; pecahBaris(s).forEach((b, i) => { if (!b.some((v) => v.trim())) return; const o = { no: i + 1 }; f.kolom.forEach((c, j) => { const r = bacaNilai(c, b[j], satuan, c.wajib); if (r.g) galat[f.k] = galat[f.k] || `Baris ${i + 1}, ${c.label}: ${r.g}`; else if (r.n !== undefined) o[c.k] = r.n; }); l.push(o); });
      if (!galat[f.k] && l.length < (f.minB || 0)) galat[f.k] = `Isi minimal ${f.minB} baris.`; x[f.k] = l; return;
    }
    const r = bacaNilai(f, s, satuan, f.wajib || f.wajibBila?.(mentah)); if (r.g) galat[f.k] = r.g; else if (r.n !== undefined) x[f.k] = r.n;
  }));
  return { x, galat };
}

/* ---------- UKC */
const G = 9.80665, MPS = 1852 / 3600;
export const faktorK = (S) => Math.min(2, Math.max(1, 5.74 * S ** 0.76));
/* Squat maksimum (Barrass): K x Cb x V^2 / 100, V dalam knot, hasil meter. */
export const squat = (K, Cb, V) => K * Cb * V * V / 100;
export function hitungUkc(x) {
  const h = x.dalam + (x.pasut || 0); if (h <= 0) throw new Salah('Kedalaman ditambah pasang surut harus lebih dari nol.', 'pasut');
  const beda = Math.round(((x.rhoT ?? 1.025) - (x.rho ?? 1.025)) * 1e6) / 1e6, dRho = beda ? x.FWA / 1000 * beda / 0.025 : 0, T = x.T + dRho;
  if (x.alur === 'alur' && x.W <= x.B) throw new Salah('Lebar alur harus lebih besar dari lebar kapal.', 'W');
  const S = x.alur === 'alur' ? x.B * T / (x.W * h) : null, K = x.alur === 'alur' ? faktorK(S) : x.alur === 'sempit' ? 2 : 1;
  const y = x.y ?? (x.B ? x.B / 2 : 0), th = x.miring || 0; if (x.B && y > x.B / 2 + 1e-9) throw new Salah('Jarak ke bilga tidak boleh lebih dari setengah lebar kapal.', 'y');
  const dM = th ? y * Math.sin(th * Math.PI / 180) : 0, lg = (x.ombak || 0) + (x.survei || 0) + (x.lain || 0), sq = squat(K, x.Cb, x.V), dasar = h - T - dM - lg, ukc = dasar - sq;
  const min = x.minP === undefined && x.minM === undefined ? null : Math.max((x.minP || 0) / 100 * x.T, x.minM || 0), Fh = x.V * MPS / Math.sqrt(G * h);
  const status = ukc <= 0 ? 'kandas' : min === null ? 'tanpa' : ukc + 1e-9 >= min ? 'cukup' : 'kurang', per = [];
  if (x.Cb < 0.64 || x.Cb > 0.78) per.push(`Cb ${teksAngka(x.Cb, 2)} berada di luar kapal uji pada sumber pengukuran (0,64 sampai 0,78). Ketelitian squat belum terbukti untuk bentuk ini.`);
  if (Fh > 0.79) per.push('Kecepatan terlalu tinggi untuk kedalaman ini (bilangan Froude di atas 0,79). Rumus squat tidak dapat dipakai sebagai pegangan.');
  if (x.alur === 'terbuka' && x.V > 0 && h / T < 1.5) per.push('Air dangkal. Bila lintasan berada di alur atau dekat tepi, pilih jenis perairan alur, karena squat bisa dua kali lebih besar.');
  if (min === null) per.push('Batas UKC minimum belum diisi, sehingga hasil ini belum dinilai cukup atau tidak.');
  const vF = 0.79 * Math.sqrt(G * h) / MPS, vB = min === null || dasar - min < 0 ? null : Math.sqrt((dasar - min) * 100 / (K * x.Cb)), maksV = vB === null ? null : Math.min(vB, vF);
  const v0 = Math.max(0, Math.round(x.V) - 4), laju = Array.from({ length: 9 }, (_, i) => v0 + i).filter((v) => v <= vF).map((v) => ({ v, sq: squat(K, x.Cb, v), ukc: dasar - squat(K, x.Cb, v) }));
  const bar = (l, n, j, r, d) => ({ l, n, j, r, d });
  return { angka: { h, T, K, S, squat: sq, dRho, dMiring: dM, ukc, min, Fh, maksV, status }, per, laju, utama: { l: 'UKC', n: ukc, j: 'p', d: 2, status },
    bagian: [{ judul: 'Rincian', b: [bar('Kedalaman air', h, 'p', 'kedalaman peta + pasang surut'), bar('Draf statis terdalam', x.T, 'p', 'isian'), ...(dRho ? [bar('Perubahan draf karena densitas', dRho, 'p', 'FWA × (densitas baca - densitas lokasi) ÷ 0,025')] : []), ...(S !== null ? [bar('Faktor blokade (S)', S, 'x', 'lebar kapal × draf ÷ (lebar alur × kedalaman)')] : []),
      bar('Faktor perairan (K)', K, 'x', x.alur === 'alur' ? '5,74 × S pangkat 0,76, dibatasi 1 sampai 2' : x.alur === 'sempit' ? 'nilai tertinggi untuk alur' : 'perairan terbuka', 2), bar('Squat maksimum', sq, 'p', 'K × Cb × V² ÷ 100, V dalam knot'), ...(dM ? [bar('Tambahan draf karena kemiringan', dM, 'p', 'jarak ke bilga × sin(sudut)')] : []), ...(lg ? [bar('Kelonggaran', lg, 'p', 'ombak + ketelitian + lainnya')] : []),
      bar('UKC', ukc, 'p', 'kedalaman air - semua penambahan draf'), bar('UKC terhadap draf', ukc / x.T * 100, '%', 'UKC ÷ draf statis', 1), ...(min !== null ? [bar('Batas minimum', min, 'p', 'nilai terbesar dari kedua batas'), bar('Selisih terhadap batas', ukc - min, 'p', 'UKC - batas minimum')] : []), ...(maksV !== null ? [bar('Kecepatan tertinggi menurut hitungan', maksV, 'v', vB > vF ? 'dibatasi bilangan Froude 0,79, batas berlakunya rumus' : 'akar dari (sisa kedalaman × 100 ÷ (K × Cb))', 1)] : []),
      ...(status === 'kurang' || (status === 'kandas' && min !== null) ? [bar('Pasang surut yang dibutuhkan', (x.pasut || 0) + min - ukc, 'p', 'pasang surut sekarang + kekurangan')] : [])] }] };
}

/* ---------- tabel hidrostatik: [draf, displacement, TPC, LCF, MTC atau null, KM bila ada] */
export function bacaTabel(teks) {
  const mentah = String(teks || '').split(/\r?\n/).map((b) => b.trim()).filter(Boolean).map((b) => (b.includes('\t') ? b.split('\t') : b.includes(';') ? b.split(';') : b.split(/\s+/)).map((s) => s.trim())).filter((b) => b.some(Boolean));
  while (mentah.length && !/\d/.test(mentah[0][0])) mentah.shift(); if (!mentah.length) return [];
  const susun = (ribuan) => mentah.map((b, i) => {
    if (b.length < 4) throw new Salah(`Baris ${i + 1}: isi minimal draf, displacement, TPC, dan LCF.`);
    const n = b.slice(0, 6).map((s, c) => c === 1 && ribuan && ribuanRancu(s) ? +s.replace(/[.,]/, '') : angka(s)); while (n.length < 5) n.push('');
    if (n.slice(0, 4).some((v) => v === '' || Number.isNaN(v)) || n.slice(4).some(Number.isNaN)) throw new Salah(`Baris ${i + 1} memuat isi yang bukan angka.`); if (n[4] === '') n[4] = null; if (n[5] === '') n.length = 5; return n;
  }).sort((a, b) => a[0] - b[0]);
  const a = susun(true); try { return periksaTabel(a); } catch (e) { const b = susun(false); if (JSON.stringify(a) === JSON.stringify(b)) throw e; return periksaTabel(b); }
}
export function periksaTabel(b) {
  if (b.length < 2) throw new Salah('Tabel hidrostatik perlu minimal dua baris.'); if (b.length > 250) throw new Salah('Tabel hidrostatik paling banyak 250 baris.');
  b.forEach((r, i) => { if (r[0] < 0 || r[0] > 30 || r[1] <= 0 || r[2] <= 0 || (r[4] !== null && r[4] <= 0) || (r[5] !== undefined && !(r[5] > 0 && r[5] <= 60))) throw new Salah(`Draf ${teksAngka(r[0], 2)}: nilai di luar batas wajar.`); if (!i) return; const q = b[i - 1], d = r[0] - q[0]; if (d <= 0) throw new Salah(`Draf ${teksAngka(r[0], 2)} tertulis dua kali.`); if (r[1] <= q[1]) throw new Salah(`Displacement pada draf ${teksAngka(r[0], 2)} harus lebih besar dari baris sebelumnya.`);
    const s = (r[1] - q[1]) / (d * 100), m = (r[2] + q[2]) / 2; if (Math.abs(s / m - 1) > 0.15) throw new Salah(`Displacement dan TPC di sekitar draf ${teksAngka(r[0], 2)} tidak sejalan. Periksa pemisah ribuan, urutan kolom, dan satuan (ton dan ton per cm).`); });
  return b;
}
/* Interpolasi lurus di dalam tabel. Di luar tabel ditolak. */
export function interpolasi(tabel, kolom, d, nama) {
  const l = tabel.filter((r) => r[kolom] !== null && r[kolom] !== undefined), a = l[0], z = l[l.length - 1];
  if (!l.length) throw new Salah(`Kolom ${nama} di tabel hidrostatik masih kosong.`); if (d < a[0] - 1e-9 || d > z[0] + 1e-9) throw new Salah(`${nama} pada draf ${teksAngka(d, 3)} m berada di luar tabel hidrostatik (${teksAngka(a[0], 2)} sampai ${teksAngka(z[0], 2)} m).`);
  for (let i = 1; i < l.length; i++) if (d <= l[i][0] + 1e-9) { const p = l[i - 1], q = l[i]; return p[kolom] + (q[kolom] - p[kolom]) * (d - p[0]) / (q[0] - p[0]); } return z[kolom];
}

/* ---------- draft survey. kapal: { LBP, dF, dM, dA, rhoTabel, acuanLCF, lightship, konstanta, B, tabel } */
export function kapalSiap(k) { const r = []; if (!k) return ['Pilih kapal']; if (!(k.LBP > 0)) r.push('LBP'); ['dF', 'dM', 'dA'].forEach((n, i) => { if (typeof k[n] !== 'number') r.push(['jarak tanda draf haluan', 'jarak tanda draf tengah', 'jarak tanda draf buritan'][i]); }); if (!k.tabel?.length) r.push('tabel hidrostatik'); return r; }
export function survei(x, s, k) {
  const r2 = (m) => (x[s + m + 'P'] + x[s + m + 'S']) / 2, F = r2('F'), M = r2('M'), A = r2('A'), trimBaca = A - F, LBM = k.LBP - k.dF - k.dA; if (LBM <= 0) throw new Salah('Jarak tanda draf lebih besar dari LBP. Periksa Data Kapal.');
  const c = trimBaca / LBM, kF = -c * k.dF, kM = -c * k.dM, kA = c * k.dA, Fp = F + kF, Mp = M + kM, Ap = A + kA, trim = Ap - Fp, D = (Fp + 6 * Mp + Ap) / 8, lentur = Mp - (Fp + Ap) / 2;
  const disp = interpolasi(k.tabel, 1, D, 'Displacement'), TPC = interpolasi(k.tabel, 2, D, 'TPC'), L = interpolasi(k.tabel, 3, D, 'LCF'), LCF = k.acuanLCF === 'depan' ? -L : k.acuanLCF === 'AP' ? k.LBP / 2 - L : L;
  if (Math.abs(LCF) > k.LBP * 0.25) throw new Salah('Letak LCF terlalu jauh dari tengah kapal. Periksa acuan LCF di Data Kapal.');
  let MTCa = null, MTCb = null, STC = 0; if (Math.abs(trim) > 1e-9) { MTCa = interpolasi(k.tabel, 4, D + 0.5, 'MTC'); MTCb = interpolasi(k.tabel, 4, D - 0.5, 'MTC'); STC = trim * trim * 50 * (MTCa - MTCb) / k.LBP; }
  const FTC = trim * 100 * LCF * TPC / k.LBP, terkoreksi = disp + FTC + STC, rhoT = k.rhoTabel || 1.025, nyata = terkoreksi * x[s + 'rho'] / rhoT, kurang = ['bal', 'fw', 'fo', 'do', 'lo', 'ln'].reduce((n, q) => n + (x[s + q] || 0), 0), neto = nyata - kurang;
  if (neto <= 0) throw new Salah('Jumlah balas, air, dan bahan bakar melebihi displacement. Periksa isian beratnya.');
  return { F, M, A, LBM, trimBaca, kF, kM, kA, Fp, Mp, Ap, trim, D, lentur, disp, TPC, LCF, MTCa, MTCb, FTC, STC, terkoreksi, rho: x[s + 'rho'], nyata, kurang, neto, miring: x[s + 'MP'] - x[s + 'MS'] };
}
export function hitungDraft(x, k) {
  const belum = kapalSiap(k); if (belum.length) throw new Salah('Lengkapi Data Kapal: ' + belum.join(', ') + '.');
  const dua = x.mode !== 'satu', a = survei(x, 'a', k), b = dua ? survei(x, 'b', k) : null, per = [], bar = (l, n, j, r, d) => ({ l, n, j, r, d });
  const rinci = (o) => [bar('Draf rata-rata haluan', o.F, 'p', '(kiri + kanan) ÷ 2'), bar('Draf rata-rata tengah', o.M, 'p', '(kiri + kanan) ÷ 2'), bar('Draf rata-rata buritan', o.A, 'p', '(kiri + kanan) ÷ 2'), bar('Jarak antartanda draf', o.LBM, 'p', 'LBP - jarak tanda haluan - jarak tanda buritan', 2), bar('Draf di garis tegak haluan', o.Fp, 'p', 'draf haluan - trim baca × jarak tanda ÷ jarak antartanda', 4), bar('Draf di tengah kapal', o.Mp, 'p', 'draf tengah - trim baca × jarak tanda ÷ jarak antartanda', 4), bar('Draf di garis tegak buritan', o.Ap, 'p', 'draf buritan + trim baca × jarak tanda ÷ jarak antartanda', 4), bar('Trim', o.trim, 'p', 'draf buritan - draf haluan, positif = trim buritan', 4),
    bar(o.lentur >= 0 ? 'Lenturan (sagging)' : 'Lenturan (hogging)', Math.abs(o.lentur), 'p', 'draf tengah - rata-rata haluan dan buritan'), bar('Draf rata-rata akhir', o.D, 'p', '(haluan + 6 × tengah + buritan) ÷ 8', 4), bar('Displacement tabel', o.disp, 't', 'interpolasi tabel hidrostatik'), bar('TPC', o.TPC, 'tcm', 'interpolasi tabel hidrostatik'), bar('LCF', o.LCF, 'm', 'dari tengah kapal, positif = ke buritan'),
    bar('Koreksi trim pertama', o.FTC, 't', 'trim (cm) × LCF × TPC ÷ LBP'), bar('Koreksi trim kedua', o.STC, 't', o.MTCa === null ? 'tidak ada trim' : `trim² × 50 × (${teksAngka(o.MTCa, 2)} - ${teksAngka(o.MTCb, 2)}) ÷ LBP, MTC pada draf ± 0,5 m`), bar('Displacement terkoreksi', o.terkoreksi, 't', 'displacement tabel + kedua koreksi'), bar('Displacement pada densitas nyata', o.nyata, 't', 'terkoreksi × densitas air ÷ densitas tabel'), bar('Balas, air, dan bahan bakar', o.kurang, 't', 'jumlah isian berat'), bar('Displacement neto', o.neto, 't', 'displacement nyata - balas, air, dan bahan bakar')];
  [[a, dua ? 'Pembacaan awal' : 'Pembacaan'], [b, 'Pembacaan akhir']].forEach(([o, n]) => { if (o && Math.abs(o.miring) > 1e-9) per.push(`${n}: draf tengah kiri dan kanan berbeda ${teksAngka(Math.abs(o.miring), 3)} m. Koreksi kemiringan tidak dihitung di sini, sehingga sebaiknya kapal ditegakkan dahulu.`); });
  const d = k.tabel.map((r) => r[0]), renggang = Math.max(...d.slice(1).map((v, i) => v - d[i])); if (renggang > 0.25) per.push(`Jarak antarbaris tabel hidrostatik mencapai ${teksAngka(renggang, 2)} m. Tabel yang lebih rapat memberi hasil yang lebih teliti.`);
  const bagian = [{ judul: dua ? 'Pembacaan awal' : 'Pembacaan', b: rinci(a) }], ls = k.lightship > 0; let utama;
  if (dua) {
    bagian.push({ judul: 'Pembacaan akhir', b: rinci(b) }); const m = b.neto - a.neto, ringan = Math.min(a.neto, b.neto); utama = { l: m >= 0 ? 'Muatan dimuat' : 'Muatan dibongkar', n: Math.abs(m), j: 't', d: 2, status: 'cukup' };
    bagian.push({ judul: 'Muatan', b: [bar(utama.l, Math.abs(m), 't', 'selisih displacement neto awal dan akhir'), ...(ls ? [bar('Konstanta', ringan - k.lightship, 't', 'neto survei ringan - lightship, berlaku bila kapal saat itu tanpa muatan')] : [])] }); if (ls && ringan < k.lightship) per.push('Displacement neto lebih kecil dari lightship. Periksa draf, densitas, dan berat balas.');
  } else {
    utama = { l: 'Displacement neto', n: a.neto, j: 't', d: 2, status: 'cukup' }; if (ls) { const kst = typeof k.konstanta === 'number'; bagian.push({ judul: 'Terhadap lightship', b: [bar(kst ? 'Perkiraan muatan' : 'Muatan dan konstanta', a.neto - k.lightship - (kst ? k.konstanta : 0), 't', kst ? 'neto - lightship - konstanta' : 'neto - lightship')] }); if (a.neto < k.lightship) per.push('Displacement neto lebih kecil dari lightship. Periksa draf, densitas, dan berat balas.'); }
  }
  return { angka: { a, b, muatan: dua ? Math.abs(b.neto - a.neto) : null }, per, utama, bagian };
}

/* ---------- penjelasan dan sumber */
export const PENJELASAN = {
  ukc: { inti: ['UKC = (kedalaman peta + pasang surut) - (draf statis + squat + kemiringan + densitas + kelonggaran)', 'Squat maksimum = K × Cb × V² ÷ 100'],
    simbol: [['V', 'kecepatan kapal terhadap air, knot'], ['Cb', 'koefisien blok kapal'], ['K', 'faktor perairan: 1 di perairan terbuka, sampai 2 di alur sempit'], ['S', 'bagian penampang alur yang terisi kapal'], ['FWA', 'Fresh Water Allowance, mm']],
    batas: ['Squat dihitung untuk kapal tanpa trim statis yang berlebihan dan alur yang kedalamannya merata.', 'Pertemuan dengan kapal lain, belokan, dan arus silang tidak dihitung.', 'Pasang surut, cuaca, dan kedalaman berubah. Periksa ulang dengan data terbaru.', 'Batas minimum tidak diisi otomatis, karena mengikuti kebijakan perusahaan atau pelabuhan.'],
    sumber: [['Nautical Institute, Under Keel Clearance', 'https://nautinst.org/static/e10f1c9c-4f21-4f3a-a942be6914acd97e/26-UKC.pdf'], ['US Army Corps of Engineers, CHETN-IX-14: pengukuran squat kapal', 'https://coastalhydraulicslaboratoryfact.tpub.com/chetn-ix-14/chetn-ix-140008.htm'], ['Bentuk rumus Barrass untuk alur', 'https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-9762f0f6-7e01-4795-8e17-1e37e5f6f19b/c/PRESENTATION_OF_THE_SHIP.pdf'], ['Load Line Convention Article 12, UK MCA MSIS 41', 'https://assets.publishing.service.gov.uk/media/644633e96dda69000d11e2e6/MSIS41_International_Load_Line_R05.23.pdf']], uji: 'Rumus squat dibandingkan dengan 11 pengukuran kapal pada CHETN-IX-14. Untuk perairan terbuka, hasil rumus selalu sama atau lebih besar dari squat yang diukur.' },
  draft: { inti: ['Draf rata-rata = (haluan + 6 × tengah + buritan) ÷ 8', 'Koreksi trim pertama = trim (cm) × LCF × TPC ÷ LBP', 'Koreksi trim kedua = trim² × 50 × selisih MTC ÷ LBP', 'Muatan = selisih displacement neto awal dan akhir'],
    simbol: [['LBP', 'panjang antargaris tegak, m'], ['TPC', 'ton untuk mengubah draf 1 cm'], ['LCF', 'titik apung memanjang, m dari tengah kapal'], ['MTC', 'momen untuk mengubah trim 1 cm, ton meter'], ['Lightship', 'berat kapal kosong, ton']],
    batas: ['Tabel hidrostatik harus berasal dari buku stabilitas kapal yang disahkan.', 'Koreksi kemiringan dan koreksi tangki balas tidak dihitung. Masukkan berat balas yang sudah dikoreksi.', 'Hasil bergantung pada ketelitian membaca draf dan densitas di lokasi.', 'Nilai di luar tabel hidrostatik ditolak, tidak diperkirakan.'],
    sumber: [['UK P&I Club, Carefully to Carry: Draught Surveys', 'https://www.ukpandi.com/fileadmin/uploads/ukpandi/Documents/uk-p-i-club/carefully-to-carry/2023/UKPI_Carefully_to_Carry_2023_16.pdf'], ['UNECE, Code of Uniform Standards and Procedures for Draught Surveys, ECE/ENERGY/19', 'https://digitallibrary.un.org/record/168125'], ['TransNav, ketelitian koreksi trim kedua', 'https://transnav.eu/files/The_Second_Trim_Correction_in_Draught_Survey_Procedure_%E2%80%93_Accuracy_Analysis,1445.pdf']], uji: 'Contoh hitung UK P&I Club diulang dengan rumus ini: selisih displacement akhirnya 0,2 dari 19.669 ton karena pembulatan di dokumen sumber.' }
};
export const STATUS_RUMUS = 'Rumus sudah dicocokkan dengan sumber di bawah, tetapi belum dibandingkan dengan perhitungan kapal Anda.';
export const PENAFIAN = 'Alat bantu teknis. Keputusan tetap mengikuti dokumen kapal yang disahkan, aturan pelabuhan, dan pertimbangan nakhoda.';
