/* Marine Tools: semua kalkulator maritim, Data Kapal, dan Riwayat Hitung. Rumusnya ada di marine-rumus.js, marine-rumus2.js, dan marine-rumus3.js. */
import { html, ikon, ikon3d } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, laci, pesan, menu, tanya, bidang, pilihan, area, salahIsi, kosong, kepalaHal } from '../inti/ui.js';
import { waktuIso, tgl, isoKeTgl, kecil } from '../inti/format.js';
import { ls } from '../inti/simpan.js';
import { daftarBuka, daftarCari } from '../inti/layanan.js';
import { bukaRiwayat } from '../inti/bersama.js';
import { unduhPdf } from '../inti/ekspor.js';
import { pasangKurva, pasangLangit } from '../inti/grafik.js';
import * as R from './marine-rumus.js';
import * as R2 from './marine-rumus2.js';
import * as R3 from './marine-rumus3.js';

const ALAT = { ukc: { nama: 'UKC Calculator', hash: 'ukc', ikon: 'jangkar', warna: 'emas', ket: 'Sisa air di bawah lunas, squat, dan batas kecepatan', hitung: (x) => R.hitungUkc(x) }, draft: { nama: 'Draft Survey Calculator', hash: 'draft-survey', ikon: 'mistar', warna: 'biru', ket: 'Displacement dan muatan dari pembacaan draf', hitung: (x, k) => R.hitungDraft(x, k) },
  pasut: { nama: 'Tidal Calculator', pendek: 'Tidal', hash: 'tidal', ikon: 'ombak', warna: 'biru', ket: 'Tinggi pasang surut dan waktu aman untuk lewat', hitung: (x) => R2.hitungPasut(x) }, stabil: { nama: 'Ship Stability', hash: 'stability', ikon: 'timbang', warna: 'merah', ket: 'GM, kurva GZ, dan kriteria IMO', hitung: (x, k) => R2.hitungStabil(x, k) },
  trim: { nama: 'Trim & List', hash: 'trim-list', ikon: 'trim', warna: 'hijau', ket: 'Draf dan kemiringan setelah berat berubah', hitung: (x, k) => R2.hitungTrim(x, k) }, voyage: { nama: 'Voyage Calculator', hash: 'voyage', ikon: 'rute', warna: 'emas', ket: 'Jarak, haluan, ETA, dan kecepatan yang dibutuhkan', hitung: (x) => R2.hitungVoyage(x) }, bbm: { nama: 'Fuel Consumption', hash: 'fuel', ikon: 'bbm', warna: 'merah', ket: 'Kebutuhan, cadangan, dan sisa bahan bakar', hitung: (x) => R2.hitungBbm(x) },
  surya: { nama: 'Sunrise & Sunset', hash: 'sunrise', ikon: 'matahari', warna: 'emas', ket: 'Jam matahari terbit, terbenam, fajar, dan senja', hitung: (x) => R3.hitungSurya(x) }, bintang: { nama: 'Star Finder', hash: 'star-finder', ikon: 'bintang', warna: 'biru', ket: 'Cari dan kenali bintang navigasi dari posisi kapal', hitung: (x) => R3.hitungBintang(x) } };
const STATUS = { cukup: ['Memenuhi batas', 'ok'], kurang: ['Di bawah batas', 'p-Sedang'], kandas: ['Tidak ada ruang di bawah lunas', 'p-Tinggi'], tanpa: ['Belum dinilai', ''], selalu: ['Aman sepanjang data', 'ok'], jendela: ['Aman pada waktu tertentu', 'p-Sedang'], lolos: ['Kriteria yang diperiksa terpenuhi', 'ok'], gagal: ['Ada kriteria yang tidak terpenuhi', 'p-Tinggi'], sebagian: ['GM di atas batas, GZ belum diperiksa', 'p-Sedang'], tepat: ['Tiba tepat waktu', 'ok'], telat: ['Tiba terlambat', 'p-Sedang'], bahan: ['Persediaan cukup', 'ok'], tipis: ['Cadangan kurang', 'p-Sedang'], habis: ['Persediaan tidak cukup', 'p-Tinggi'],
  siang: ['Matahari masih di atas horizon', 'p-Sedang'], remang: ['Langit masih terang', 'p-Sedang'], bidik: ['Waktu baik untuk bidikan bintang', 'ok'], malam: ['Langit gelap', ''], cocok: ['Cocok', 'ok'], ragu: ['Perlu diperiksa', 'p-Sedang'], asing: ['Tidak ada yang cocok', 'p-Tinggi'] };
const kapal = () => D.semua('Kapal').sort((a, b) => a.Nama.localeCompare(b.Nama, 'id')), riwayat = () => D.semua('RiwayatHitung').filter((r) => ALAT[r.Kode]).sort((a, b) => a.DibuatPada < b.DibuatPada ? 1 : -1);
const S = { q: '', j: '' };

/* ---------- isian yang sedang dikerjakan, tetap ada bila aplikasi tertutup */
const baruF = () => ({ isi: {}, satuan: { p: 'm', v: 'knot', t: 't', f: 'liter' }, kapal: '', judul: '' });
let F = null;
function isian(kode) {
  if (!F || F.uid !== D.saya().ID) { try { F = JSON.parse(ls.ambil('hitung') || 'null'); } catch { F = null; } if (!F || F.uid !== D.saya().ID) F = { uid: D.saya().ID }; }
  const f = F[kode] = F[kode] || baruF(); f.satuan = { ...baruF().satuan, ...f.satuan }; if (f.kapal && !D.semua('Kapal').some((k) => k.ID === f.kapal)) f.kapal = ''; if (!f.kapal && !f.dipilih && kapal().length === 1) pakaiKapal(kode, f, kapal()[0].ID); return f;
}
const catat = () => ls.taruh('hitung', JSON.stringify(F));
const keTeks = (n, d = 4) => String(+n.toFixed(d)).replace('.', ',');
function pakaiKapal(kode, f, id) {
  const d = D.ambil('Kapal', id)?.Data || {}; f.kapal = id; f.dipilih = true;
  R.ISIAN[kode].forEach((g) => g.isi.forEach((x) => { if (x.kapal) f.isi[x.k] = typeof d[x.kapal] === 'number' ? keTeks(d[x.kapal] / (R.SATUAN[x.j]?.[f.satuan[x.j]] || 1)) : ''; }));
}
const dataKapal = (f) => { const k = f.kapal && D.ambil('Kapal', f.kapal); return k ? { ...k.Data, tabel: k.Tabel, tabelKN: k.TabelKN, Nama: k.Nama } : null; };
function hitung(kode, f) {
  const { x, galat } = R.bacaIsian(kode, f.isi, f.satuan), salah = Object.keys(galat); if (kode === 'draft') { const b = R.kapalSiap(dataKapal(f)); if (b.length) return { galat, kapal: b }; }
  if (salah.length) return { galat, kurang: salah.length };
  try { return { galat, h: ALAT[kode].hitung(x, dataKapal(f)) }; } catch (e) { if (!(e instanceof R.Salah)) throw e; return { galat: e.k ? { [e.k]: e.message } : {}, salah: e.message }; }
}

/* ---------- tampilan angka */
const SAT = { rho: 't/m3', mm: 'mm', deg: 'derajat', '%': '%', x: '', tcm: 't/cm', m: 'm', tm: 't·m', tmcm: 't·m/cm', knm: 'kN·m', mrad: 'm·rad', nm: 'mil', h: 'jam', org: 'orang', rhof: 't/m3', ton: 'ton', benda: 'benda' }, DES = { t: 2, x: 3, deg: 1, nm: 1, f: 1 };
const satuan = (j, s) => s[j] || (SAT[j] ?? ''), perS = (j, s) => R.SATUAN[j]?.[s[j]] || 1;
const waktuM = (n) => { const w = new Date(Math.round(n) * 60000).toISOString(); return `${tgl(w.slice(0, 10), true)}, ${w.slice(11, 16).replace(':', '.')}`; }, lamaM = (n) => { n = Math.round(n); const j = Math.floor(n / 60), m = n % 60; return [j ? `${R.teksAngka(j, 0)} jam` : '', m || !j ? `${m} menit` : ''].filter(Boolean).join(' '); };
const pukul = (n) => n === null || n === undefined ? '-' : new Date(Math.round(n) * 60000).toISOString().slice(11, 16).replace(':', '.'), derajatM = (n) => { const m = Math.round(Math.abs(n) * 600), d = Math.floor(m / 600); return `${n < 0 && m ? '-' : ''}${d}°${R.teksAngka((m - d * 600) / 10, 1).padStart(4, '0')}'`; };
function nilai(b, s) { if (b.teks) return b.teks; if (b.j === 'pukul') return pukul(b.n); if (b.j === 'rentang') return `${pukul(b.n)} - ${pukul(b.n2)}`; if (b.j === 'dm') return derajatM(b.n); if (b.j === 'jam') return waktuM(b.n); if (b.j === 'menit') return lamaM(b.n); const d = b.j === 'f' && s.f === 'KL' ? 3 : b.d ?? DES[b.j] ?? 3; return `${b.awal || ''}${R.teksAngka(b.n / perS(b.j, s), d)}${b.j === 'deg' ? '°' : ' ' + satuan(b.j, s)}`.trim(); }
const tandaS = (u) => u.j !== 't' && STATUS[u.status] ? html`<span class="lencana ${STATUS[u.status][1]}">${STATUS[u.status][0]}</span>` : '';
const keduaT = (u, s) => u.ket ? u.ket.map(([a, n, j]) => a + nilai({ n, j, d: j === 'p' ? 2 : undefined }, s)).join(', ') : u.j === 't' ? `${R.teksAngka(u.n / R.SATUAN.t[s.t === 't' ? 'LT' : 't'], 2)} ${s.t === 't' ? 'long ton' : 'ton metrik'}` : '';
const namaB = (b) => b.w !== undefined ? waktuM(b.w) : b.tg !== undefined ? tgl(new Date(b.tg * 60000).toISOString().slice(0, 10), true) : b.l, ketB = (b, s) => typeof b.r !== 'object' ? b.r : b.r.w !== undefined ? waktuM(b.r.w) : `${nilai({ n: b.r.f, j: 'f' }, s)} per jam selama ${lamaM(b.r.menit)}`;
const lulus = (b) => b.s === undefined ? '' : html`<span class="mt-lulus ${b.s ? 'ya' : 'tidak'}">${ikon(b.s ? 'centang' : 'tutup')}${b.s ? 'Terpenuhi' : 'Tidak terpenuhi'}</span>`;
function gambarHasil(h, s) {
  const buka = (g, i) => h.bagian.some((v) => v.buka) ? g.buka || !i : h.grafik ? i === (h.grafik.jenis === 'gz' ? 1 : 0) || /penumpang/.test(g.judul) : i === h.bagian.length - 1;
  return html`<div class="mt-utama ${h.utama.status}"><span>${h.utama.l}</span><b class="${h.utama.j === 'jam' || h.utama.j === 'menit' ? 'panjang' : ''}">${nilai(h.utama, s)}</b>${tandaS(h.utama)}${keduaT(h.utama, s) ? html`<small>${keduaT(h.utama, s)}</small>` : ''}</div>
${h.grafik?.jenis === 'langit' ? html`<figure class="mt-grafik"><figcaption>Peta langit. Tengah lingkaran tepat di atas kepala, tepinya horizon. Arah seperti di kompas.</figcaption><div class="langit" data-kurva></div></figure>` : h.grafik ? html`<figure class="mt-grafik"><figcaption>${h.grafik.jenis === 'gz' ? 'Lengan penegak GZ terhadap sudut oleng' : 'Tinggi air terhadap waktu'}</figcaption><div class="plot" data-kurva></div></figure>` : ''}
${h.per.length ? html`<ul class="mt-per">${h.per.map((p) => html`<li>${ikon('peringatan')}<span>${p}</span></li>`)}</ul>` : ''}
${h.bagian.map((g, i) => html`<details class="mt-rinci" ${buka(g, i) ? html`open` : ''}><summary>${g.judul}</summary><dl>${g.b.map((b) => html`<div><dt>${namaB(b)}${b.r ? html`<small>${ketB(b, s)}</small>` : ''}</dt><dd>${nilai(b, s)}${lulus(b)}</dd></div>`)}</dl></details>`)}
${h.laju ? html`<details class="mt-rinci"><summary>UKC pada kecepatan lain</summary><table class="mt-laju"><thead><tr><th>Kecepatan</th><th>Squat</th><th>UKC</th></tr></thead><tbody>${h.laju.map((l) => html`<tr class="${l.ukc <= 0 || (h.angka?.min ?? h.min ?? -1e9) > l.ukc ? 'merah' : ''}"><td>${nilai({ n: l.v, j: 'v', d: 1 }, s)}</td><td>${nilai({ n: l.sq, j: 'p', d: 2 }, s)}</td><td>${nilai({ n: l.ukc, j: 'p', d: 2 }, s)}</td></tr>`)}</tbody></table></details>` : ''}`;
}
function pasangHasil(akar, h, s) {
  const el = h?.grafik && $('[data-kurva]', akar); if (!el) return; if (h.grafik.jenis === 'langit') return pasangLangit(el, h.grafik); const g = h.grafik, k = perS('p', s), y = (v) => R.teksAngka(v / k, 2), gz = g.jenis === 'gz', u = satuan('p', s);
  pasangKurva(el, { nama: gz ? 'GZ' : 'Tinggi air', titik: g.titik.map(([a, b]) => [a, b / k]), data: (g.data || []).map(([a, b]) => [a, b / k]), batas: g.batas === undefined ? null : { v: g.batas / k, l: 'Batas ' + y(g.batas) }, bidang: g.jendela, saat: g.saat, ketSaat: gz ? 'Kemasukan air' : '', jam: !gz, teksX: gz ? (v) => `${R.teksAngka(v, 0)}°` : (v) => waktuM(v).slice(-5), teksTip: gz ? (v) => `Oleng ${R.teksAngka(v, 0)}°` : waktuM, teksY: (v) => `${R.teksAngka(v, 2)} ${u}` });
}
const penjelasan = (kode) => { const p = R.PENJELASAN[kode]; return html`<details class="mt-rinci"><summary>Rumus, batas pemakaian, dan sumber</summary><div class="mt-jelas"><ul class="rumus">${p.inti.map((x) => html`<li>${x}</li>`)}</ul><dl>${p.simbol.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl><h4>Batas pemakaian</h4><ul class="butir-l">${p.batas.map((x) => html`<li>${x}</li>`)}</ul><h4>Pemeriksaan</h4><p>${p.uji}</p><h4>Sumber</h4><ul class="butir-l">${p.sumber.map(([a, b]) => html`<li><a href="${b}" target="_blank" rel="noopener noreferrer">${a}</a></li>`)}</ul></div></details>`; };
const penafian = () => html`<p class="mt-nafi">${ikon('info')}<span>${R.STATUS_RUMUS} ${R.PENAFIAN}</span></p>`;

/* ---------- halaman utama */
const barisR = (r) => html`<li><button type="button" data-buka="RiwayatHitung:${r.ID}">${ikon(ALAT[r.Kode].ikon)}<span><b>${r.Judul}</b><small>${ALAT[r.Kode].nama}, ${kecil(waktuIso(r.DibuatPada))}</small></span><em class="${{ kurang: 'awas', tipis: 'awas', telat: 'awas', ragu: 'awas', asing: 'merah', kandas: 'merah', gagal: 'merah', habis: 'merah' }[r.Hasil.utama.status] || ''}">${nilai(r.Hasil.utama, r.Satuan)}</em></button></li>`;
function gambarUtama() {
  const r = riwayat(), k = kapal();
  return html`${kepalaHal('Marine Tools', 'Kalkulator maritim dengan rumus, sumber, dan riwayat hitung', html`<a class="bt" href="#riwayat-hitung">${ikon('riwayat')}Riwayat Hitung</a>`)}
<div class="mt-alat">${Object.values(ALAT).map((a) => html`<a class="kartu" href="#${a.hash}">${ikon3d(a.ikon, a.warna)}<b>${a.nama}</b><p>${a.ket}</p></a>`)}<a class="kartu" href="#data-kapal">${ikon3d('kapal', 'hijau')}<b>Data Kapal</b><p>${k.length ? `${k.length} kapal tersimpan` : 'Ukuran kapal dan tabel hidrostatik'}</p></a></div>
<section class="kartu mt-baru"><header><h3>Riwayat Hitung Terbaru</h3>${r.length > 5 ? html`<a href="#riwayat-hitung">Lihat semua</a>` : ''}</header>${r.length ? html`<ul class="daftar mt-daftar">${r.slice(0, 5).map(barisR)}</ul>` : kosong('riwayat', 'Belum ada perhitungan', 'Hasil yang Anda simpan tampil di sini.')}</section>`;
}

/* ---------- kalkulator */
const bidangK = (f, s, v) => f.j === 'pilih' ? pilihan(f.k, f.label, v ?? f.a, f.opsi, f.sempit ? '' : 'penuh') : f.j === 'baris' ? barisK(f, s, v) : html`<label class="bd" data-f="${f.k}"><span>${f.label}</span>${f.j === 'waktu' || f.j === 'tgl' ? html`<input type="${f.j === 'tgl' ? 'date' : 'datetime-local'}" name="${f.k}" value="${v ?? ''}">` : f.j === 'lat' || f.j === 'lon' ? html`<input name="${f.k}" value="${v ?? ''}" autocomplete="off" maxlength="20" placeholder="${f.contoh || ''}">` : html`<span class="mt-in"><input name="${f.k}" value="${v ?? f.a ?? ''}" inputmode="${f.min < 0 ? 'text' : 'decimal'}" autocomplete="off" maxlength="16"><i>${satuan(f.j, s)}</i></span>`}<small>${f.ket || ''}</small></label>`;
/* Isian berbaris. Nama isian: kunci.baris.kolom. Tempelan dari Excel dipecah ke kolom yang sesuai. */
function barisK(f, s, v) {
  const l = R2.pecahBaris(v); while (l.length < Math.max(1, f.minB || 0)) l.push([]); const sat = (c) => { const u = c.j === 'teks' || c.j === 'waktu' || c.j === 'lat' || c.j === 'lon' ? '' : satuan(c.j, s); return u ? ` (${u})` : ''; };
  return html`<div class="mt-brs k${f.kolom.length} penuh" data-f="${f.k}"><ol>${l.map((b, i) => html`<li>${f.kolom.map((c, j) => html`<label class="${c.j}"><span>${c.label}${sat(c)}</span><input name="${f.k}.${i}.${j}" value="${b[j] || ''}" ${c.j === 'waktu' ? html`type="datetime-local"` : html`inputmode="${['teks', 'lat', 'lon'].includes(c.j) || c.min < 0 ? 'text' : 'decimal'}" autocomplete="off" maxlength="${c.j === 'teks' ? 80 : 20}" placeholder="${c.contoh || ''}"`}></label>`)}<button type="button" class="bt ikon" data-buang="${f.k}.${i}" aria-label="Hapus baris ${i + 1}">${ikon('tutup')}</button></li>`)}</ol><div class="mt-brs-k"><button type="button" class="bt kecil" data-baris="${f.k}">${ikon('tambah')}${f.tambah}</button><span>Bisa ditempel dari Excel</span></div><small></small></div>`;
}
const waktuTempel = (t) => { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})[ ,T]+(\d{1,2})[:.](\d\d)/.exec(t) || (/^(\d{4})-(\d\d?)-(\d\d?)[ T]+(\d{1,2})[:.](\d\d)/.exec(t) || []).map((v, i, a) => i === 1 ? a[3] : i === 3 ? a[1] : v); if (!m[1]) return t; const d = (n, p = 2) => String(n).padStart(p, '0'); return `${d(m[3], 4)}-${d(m[2])}-${d(m[1])}T${d(m[4])}:${m[5]}`; };
const SATJ = { ukc: [['p', 'Panjang'], ['v', 'Kecepatan']], draft: [['p', 'Draf'], ['t', 'Berat']], pasut: [['p', 'Satuan tinggi']], stabil: [['p', 'Panjang'], ['t', 'Berat']], trim: [['p', 'Panjang'], ['t', 'Berat']], voyage: [['v', 'Satuan kecepatan']], bbm: [['f', 'Bahan bakar'], ['v', 'Kecepatan']], surya: [['p', 'Satuan tinggi mata']], bintang: [] };
const TANPA = { pasut: 1, voyage: 1, surya: 1, bintang: 1 };
const bolehLokasi = () => 'geolocation' in navigator;
const grup = (kode, f) => { const m = { ...Object.fromEntries(R.ISIAN[kode].flatMap((g) => g.isi).map((x) => [x.k, x.a])), ...f.isi }; return R.ISIAN[kode].filter((g) => !g.bila || g.bila(m)).map((g) => html`<fieldset class="mt-grup"><legend>${kode === 'draft' && g.s === 'a' && m.mode === 'satu' ? 'Pembacaan' : g.judul}</legend>${g.ket ? html`<p class="redup">${g.ket}</p>` : ''}${g.lokasi && bolehLokasi() ? html`<button type="button" class="bt kecil mt-lok" data-lokasi>${ikon('lokasi')}Pakai lokasi saya sekarang</button>` : g.isi.some((x) => x.k === 'zona' && kode === 'bintang') ? html`<button type="button" class="bt kecil mt-lok" data-kini>${ikon('jam')}Pakai jam sekarang</button>` : ''}<div class="mt-bid">${g.isi.filter((x) => !x.bila || x.bila(m)).map((x) => bidangK(x, f.satuan, f.isi[x.k]))}</div></fieldset>`); };
const opsiKapal = (f) => pilihan('_kapal', 'Kapal', f.kapal, [['', 'Tanpa data kapal'], ...kapal().map((k) => [k.ID, k.Nama])]);
function gambarAlat(kode) {
  const f = isian(kode), a = ALAT[kode];
  return html`${kepalaHal(a.nama, a.ket, html`<a class="bt ikon-hp" href="#marine" aria-label="Kembali ke Marine Tools">${ikon('kiri')}<span>Marine Tools</span></a><button type="button" class="bt ikon" data-lagi-m aria-label="Tindakan lain">${ikon('lagi')}</button>`)}
<div class="mt-kerja"><form class="kartu mt-form" novalidate>${TANPA[kode] && !kapal().length ? '' : html`<div class="mt-kapal ${TANPA[kode] ? 'saja' : ''}"><div data-kapal>${opsiKapal(f)}</div>${TANPA[kode] ? '' : html`<button type="button" class="bt" data-ubah-kapal>${ikon('kapal')}${f.kapal ? 'Ubah data' : 'Tambah kapal'}</button>`}</div>`}${SATJ[kode].length ? html`<div class="baris2">${SATJ[kode].map(([j, n]) => pilihan('_s' + j, n, f.satuan[j], Object.keys(R.SATUAN[j])))}</div>` : ''}<div data-grup>${grup(kode, f)}</div>${bidang('_judul', 'Keterangan (lokasi atau pelayaran)', f.judul, { maks: 120, contoh: 'Misalnya: Alur masuk Galala' })}</form><section class="kartu mt-hasil" aria-live="polite" data-hasil></section></div><button type="button" class="mt-strip" data-ke-hasil hidden></button>`;
}
function pasangAlat(kode, el) {
  const f = isian(kode), form = $('form', el), k = $('[data-hasil]', el); let sentuh = {}, semua = false, akhir = null, t = 0;
  const lukis = () => {
    const r = hitung(kode, f); akhir = r.h || null; form.querySelectorAll('[data-f]').forEach((l) => { const n = l.dataset.f, g = r.galat[n], brs = l.classList.contains('mt-brs'), isi = String(f.isi[n] ?? '').trim() !== '', tampil = g && (semua || (isi && sentuh[n])), i = $('input', l), s = brs ? l.lastElementChild : $('small', l), d = R.ISIAN[kode].flatMap((x) => x.isi).find((x) => x.k === n); const no = brs && +(/^Baris (\d+)/.exec(g || '') || [])[1]; if (brs) l.querySelectorAll('li').forEach((b, q) => b.classList.toggle('salah', !!tampil && q + 1 === no)); else tampil ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); s.textContent = tampil ? g : d.ket || ''; s.className = tampil ? 'merah' : ''; });
    const buka = [...k.querySelectorAll('details')].map((d) => [d.querySelector('summary').textContent, d.open]);
    k.innerHTML = r.h ? html`${gambarHasil(r.h, f.satuan)}<div class="tombol"><button type="button" class="bt utama" data-simpan>${ikon('centang')}Simpan hasil</button><button type="button" class="bt" data-pdf>${ikon('pdf')}PDF</button>${LANJUT[kode] && LANJUT[kode].bisa(r.h) ? html`<button type="button" class="bt" data-lanjut>${ikon(ALAT[LANJUT[kode].ke].ikon)}${LANJUT[kode].label}</button>` : ''}</div>${penjelasan(kode)}${penafian()}` : html`${r.kapal ? kosong('kapal', f.kapal ? 'Data kapal belum lengkap' : 'Pilih atau tambah kapal', f.kapal ? `Lengkapi ${r.kapal.join(', ')}.` : 'Draft survey memerlukan LBP, letak tanda draf, dan tabel hidrostatik.', html`<button type="button" class="bt utama" data-ubah-kapal>${f.kapal ? 'Lengkapi data kapal' : 'Tambah kapal'}</button>`) : r.salah ? kosong('peringatan', 'Belum dapat dihitung', r.salah) : kosong(ALAT[kode].ikon, 'Hasil tampil di sini', `${r.kurang} isian perlu dilengkapi atau diperbaiki.`)}${penjelasan(kode)}${penafian()}`;
    pasangHasil(k, r.h, f.satuan); const g = $('.mt-strip', el); g.hidden = !r.h; if (r.h) g.innerHTML = html`<span>${r.h.utama.l}</span><b>${nilai(r.h.utama, f.satuan)}</b>${tandaS(r.h.utama)}${ikon('bawah')}`;
    buka.forEach(([s, o]) => { const d = [...k.querySelectorAll('details')].find((x) => x.querySelector('summary').textContent === s); if (d) d.open = o; });
  };
  const segera = () => { catat(); clearTimeout(t); t = setTimeout(lukis, 60); }, ulangGrup = () => { $('[data-grup]', el).innerHTML = html`${grup(kode, f)}`; catat(); lukis(); };
  const gantiKapal = (id) => { if (id) pakaiKapal(kode, f, id); else { f.kapal = ''; f.dipilih = true; } if ($('[data-kapal]', el)) $('[data-kapal]', el).innerHTML = opsiKapal(f); const u = $('.mt-kapal [data-ubah-kapal]', el); if (u) u.innerHTML = html`${ikon('kapal')}${f.kapal ? 'Ubah data' : 'Tambah kapal'}`; ulangGrup(); };
  const isianB = (k) => R.ISIAN[kode].flatMap((g) => g.isi).find((x) => x.k === k), ubahB = (k, fn) => { const x = isianB(k), l = R2.pecahBaris(f.isi[k]); while (l.length < Math.max(1, x.minB || 0)) l.push([]); fn(l, x); f.isi[k] = l.map((b) => x.kolom.map((_, j) => String(b[j] || '').replace(/[\t\r\n]/g, ' ')).join('\t')).join('\n'); };
  form.addEventListener('paste', (e) => {
    const [k, i, j] = (e.target.name || '').split('.'), t = e.clipboardData?.getData('text/plain') || ''; if (j === undefined) return; const kol = isianB(k).kolom, m = t.replace(/[\r\n]+$/, '').split(/\r?\n/).map((b) => b.split('\t')); if (m.length === 1 && m[0].length === 1 && kol[j].j !== 'waktu') return; e.preventDefault();
    ubahB(k, (l, x) => m.forEach((b, q) => { const n = +i + q; if (n >= x.maksB) return; l[n] = l[n] || []; b.forEach((v, w) => { if (+j + w < kol.length) l[n][+j + w] = kol[+j + w].j === 'waktu' ? waktuTempel(v.trim()) : v.trim(); }); })); sentuh[k] = 1; ulangGrup();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => { const n = e.target.name; if (!n || e.target.tagName === 'SELECT') return; if (n === '_judul') { f.judul = e.target.value; return catat(); } const [bk, bi, bj] = n.split('.'); if (bj !== undefined) ubahB(bk, (l) => { (l[bi] = l[bi] || [])[bj] = e.target.value; }); else f.isi[n] = e.target.value; segera(); });
  form.addEventListener('focusout', (e) => { const [n, , j] = (e.target.name || '').split('.'); if (!n || sentuh[n] || (j !== undefined && e.relatedTarget?.closest?.('.mt-brs'))) return; sentuh[n] = 1; segera(); });
  form.addEventListener('change', (e) => {
    const n = e.target.name, v = e.target.value; if (n === '_kapal') return gantiKapal(v); if (e.target.tagName !== 'SELECT') return;
    if (n.startsWith('_s')) { const j = n.slice(2), lama = R.SATUAN[j][f.satuan[j]], baru = R.SATUAN[j][v]; const ganti = (v) => { const a = R.angka(v); return a !== '' && !Number.isNaN(a) ? keTeks(a * lama / baru, j === 't' ? 2 : 4) : v; }; R.ISIAN[kode].flatMap((g) => g.isi).forEach((x) => { if (x.j === j) f.isi[x.k] = ganti(f.isi[x.k]); else if (x.j === 'baris' && f.isi[x.k]) ubahB(x.k, (l) => l.forEach((b) => x.kolom.forEach((c, q) => { if (c.j === j) b[q] = ganti(b[q]); }))); }); f.satuan[j] = v; } else f.isi[n] = v; ulangGrup();
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('ubahKapal' in b.dataset) { const id = await aturKapal(f.kapal); if (id) gantiKapal(id); }
    if (b.dataset.baris) { const k2 = b.dataset.baris; let n = 0; ubahB(k2, (l, x) => { if (l.length >= x.maksB) return pesan(`Paling banyak ${x.maksB} baris.`); const z = l[l.length - 1], w = x.kolom[0].j === 'waktu' && R.bacaWaktu(z[0]); l.push(w ? [new Date((w + (f.isi.cara === 'jam' ? 60 : 360)) * 60000).toISOString().slice(0, 16)] : []); n = l.length - 1; }); ulangGrup(); $(`[name="${k2}.${n}.${isianB(k2).kolom[0].j === 'waktu' && n ? 1 : 0}"]`, el)?.focus(); }
    if (b.dataset.buang) { const [k2, i] = b.dataset.buang.split('.'); ubahB(k2, (l) => l.splice(i, 1)); ulangGrup(); $(`[data-baris="${k2}"]`, el)?.focus(); }
    if ('kini' in b.dataset) { f.isi.jam = new Date(Date.now() + (+(f.isi.zona ?? 9)) * 3600000).toISOString().slice(0, 16); ulangGrup(); }
    if ('lokasi' in b.dataset) { b.disabled = true; navigator.geolocation.getCurrentPosition(({ coords: c }) => { b.disabled = false; f.isi.lat = R2.teksPosisi(c.latitude, 'lat'); f.isi.lon = R2.teksPosisi(c.longitude, 'lon'); if (el.isConnected) ulangGrup(); else catat(); }, (e) => { b.disabled = false; pesan(e.code === 1 ? 'Izin lokasi ditolak. Ketik lintang dan bujurnya, atau izinkan lokasi di browser.' : 'Lokasi belum didapat. Coba lagi, atau ketik lintang dan bujurnya.', { jenis: 'galat' }); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 }); }
    if ('lanjut' in b.dataset && akhir) { const j = LANJUT[kode], t = isian(j.ke), a = j.isi(akhir, f, t); Object.assign(t.isi, a); t.judul = t.judul || f.judul; catat(); location.hash = ALAT[j.ke].hash; }
    if ('simpan' in b.dataset && akhir) { simpan(kode, f, akhir); pesan('Hasil disimpan di Riwayat Hitung.', { aksi: { label: 'Lihat', fn: () => { location.hash = 'riwayat-hitung'; } } }); }
    if ('pdf' in b.dataset && akhir) cetak(b, susun(kode, f, akhir));
    if ('keHasil' in b.dataset) k.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if ('lagiM' in b.dataset) menu(b, [{ label: 'Kosongkan isian', ikon: 'putar', fn: () => { const x = baruF(); x.satuan = f.satuan; Object.assign(f, x, { dipilih: false }); sentuh = {}; semua = false; gantiKapal(kapal().length === 1 ? kapal()[0].ID : ''); $('[name=_judul]', el).value = ''; } }, { label: 'Tandai isian yang kurang', ikon: 'cek', fn: () => { semua = true; lukis(); form.querySelector('[aria-invalid]')?.focus(); } }, { label: 'Riwayat Hitung', ikon: 'riwayat', fn: () => { location.hash = 'riwayat-hitung'; } }]);
  });
  lukis();
}

/* ---------- meneruskan hasil ke kalkulator lain */
const dalamS = (n, j, t) => keTeks(n / perS(j, t.satuan)), LANJUT = {
  ukc: { ke: 'pasut', label: 'Cari waktu aman', bisa: () => true, isi: (h, f, t) => { const { x } = R.bacaIsian('ukc', f.isi, f.satuan), a = h.angka; return { mode: 'ukc', dalam: dalamS(x.dalam, 'p', t), T: dalamS(x.T, 'p', t), tambah: dalamS(Math.max(0, a.h - a.ukc - x.T), 'p', t), ...(a.min === null ? {} : { min: dalamS(a.min, 'p', t) }) }; } },
  surya: { ke: 'bintang', label: 'Lihat bintang sore ini', bisa: (h) => h.angka.D[0].nautika.turun !== null && h.angka.D[0].sipil.turun !== null, isi: (h, f) => { const d = h.angka.D[0]; return { mode: 'langit', lat: f.isi.lat, lon: f.isi.lon, zona: f.isi.zona ?? '9', jam: new Date(Math.round((d.sipil.turun + d.nautika.turun) / 2) * 60000).toISOString().slice(0, 16) }; } },
  voyage: { ke: 'bbm', label: 'Hitung bahan bakar', bisa: () => true, isi: (h, f, t) => { const { x } = R.bacaIsian('voyage', f.isi, f.satuan); return { tahap: [f.judul.trim().slice(0, 80) || 'Pelayaran', keTeks(h.angka.D, 1), dalamS(x.V, 'v', t)].join('\t') }; } }
};

/* ---------- simpan, buka, dan unduh */
function susun(kode, f, h) {
  const k = f.kapal && D.ambil('Kapal', f.kapal), { angka, ...hasil } = h, Input = {}; R.ISIAN[kode].forEach((g) => g.isi.forEach((x) => { const v = f.isi[x.k] ?? x.a; if (v !== undefined && v !== '') Input[x.k] = String(v); }));
  if (kode === 'ukc') hasil.min = angka.min;
  return { Kode: kode, VersiRumus: R.VERSI_RUMUS[kode], KapalID: k ? k.ID : '', NamaKapal: k ? k.Nama : '', Judul: [k?.Nama, f.judul.trim()].filter(Boolean).join(', ') || `${ALAT[kode].nama}, ${tgl(D.hariIni())}`, Input, Satuan: { ...f.satuan }, DataKapal: k ? { ...k.Data, Tabel: kode === 'draft' ? k.Tabel : [] } : {}, Hasil: bulat(hasil), Catatan: '' };
}
/* Enam angka di belakang koma cukup untuk mengulang tampilan, dan menjaga ukuran data. */
const bulat = (o) => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));
const simpan = (kode, f, h) => D.tambah('RiwayatHitung', susun(kode, f, h));
const teksIsi = (x, v, s) => x.j === 'pilih' ? x.opsi.find((o) => o[0] === v)?.[1] || v : x.j === 'tgl' ? tgl(v, true) : x.j === 'waktu' ? (Number.isNaN(R.bacaWaktu(v)) ? v : waktuM(R.bacaWaktu(v))) : ['teks', 'lat', 'lon'].includes(x.j) ? v : `${v} ${satuan(x.j, s)}`.trim();
function daftarInput(r) {
  const m = { ...r.Input }; return R.ISIAN[r.Kode].filter((g) => !g.bila || g.bila(m)).flatMap((g) => g.isi.filter((x) => (!x.bila || x.bila(m)) && m[x.k] !== undefined).flatMap((x) => x.j === 'baris' ? R2.pecahBaris(m[x.k]).filter((b) => b.some(Boolean)).map((b, i) => { const t = x.kolom.map((c, j) => [c, b[j]]).filter(([, v]) => v), n = ['teks', 'waktu'].includes(t[0]?.[0].j) && t.shift(); return [g.judul, n ? teksIsi(n[0], n[1], r.Satuan) : `Baris ${i + 1}`, t.map(([c, v]) => (x.kolom.length > 2 && !['lat', 'lon'].includes(c.j) ? c.label.split(/[ ,]/)[0] + ' ' : '') + teksIsi(c, v, r.Satuan)).join(', ')]; }) : [[g.judul, x.label, teksIsi(x, m[x.k], r.Satuan)]]));
}
async function cetak(b, r) {
  const h = r.Hasil, p = R.PENJELASAN[r.Kode], s = r.Satuan; b.disabled = true;
  const baris = [...daftarInput(r).map(([g, l, v]) => ['Isian: ' + g, l, v, '']), ...h.bagian.flatMap((g) => g.b.map((x) => [g.judul, namaB(x), nilai(x, s) + (x.s === undefined ? '' : x.s ? ', terpenuhi' : ', tidak terpenuhi'), ketB(x, s)])), ...(h.laju || []).map((l) => ['Kecepatan lain', nilai({ n: l.v, j: 'v', d: 1 }, s), 'UKC ' + nilai({ n: l.ukc, j: 'p', d: 2 }, s), 'squat ' + nilai({ n: l.sq, j: 'p', d: 2 }, s)]), ...h.per.map((x) => ['Peringatan', x, '', '']), ...p.batas.map((x) => ['Batas pemakaian', x, '', '']), ...p.sumber.map(([a]) => ['Sumber', a, '', '']), ['Status rumus', `${R.STATUS_RUMUS.replace('sumber di bawah', 'sumber di atas')} ${R.PENAFIAN}`, r.VersiRumus, '']];
  try { await unduhPdf({ judul: ALAT[r.Kode].nama, ket: `${r.Judul}, ${tgl(r.DibuatPada ? isoKeTgl(r.DibuatPada) : D.hariIni())}`, ringkasan: [[h.utama.l, nilai(h.utama, s)], h.utama.j !== 't' && STATUS[h.utama.status] ? ['Penilaian', STATUS[h.utama.status][0]] : [h.utama.ket ? 'Rincian' : 'Dalam satuan lain', keduaT(h.utama, s)], ['Kapal', r.NamaKapal || 'Tanpa data kapal']].filter((x) => x[1]), tabel: { kolom: ['Bagian', 'Besaran', 'Nilai', 'Rumus'], baris, lebar: { 0: { cellWidth: 45 }, 2: { cellWidth: 42 }, 3: { cellWidth: 80 } } } }, 'NEXIQ-' + r.Kode); pesan('PDF diunduh.'); } catch (e) { pesan(e.message, { jenis: 'galat' }); } b.disabled = false;
}
function bukaHitung(id) {
  const r = D.ambil('RiwayatHitung', id); if (!r || r.DihapusPada) return; const a = ALAT[r.Kode];
  laci({ judul: a.nama, kelas: 'lebar', jaga: true, isi: html`<div class="mt-lama"><div><b>${r.Judul}</b><small class="redup">Dihitung ${kecil(waktuIso(r.DibuatPada))}, rumus ${r.VersiRumus}</small></div>${gambarHasil(r.Hasil, r.Satuan)}<details class="mt-rinci"><summary>Isian yang dipakai</summary><dl>${daftarInput(r).map(([g, l, v]) => html`<div><dt>${l}<small>${g}</small></dt><dd>${v}</dd></div>`)}</dl></details>${penjelasan(r.Kode)}${area('Catatan', 'Catatan', r.Catatan, 3)}${penafian()}</div>`,
    kaki: html`<button type="button" class="bt ikon" data-x="hapus" aria-label="Hapus">${ikon('hapus')}</button><button type="button" class="bt" data-x="pdf">${ikon('pdf')}PDF</button><span class="jarak"></span><button type="button" class="bt" data-x="salin">${ikon('salin')}Hitung ulang</button><button type="submit" class="bt utama">Simpan</button>`, pasang: (d, tutup, f) => {
      pasangHasil(d, r.Hasil, r.Satuan); f.addEventListener('submit', () => { D.ubah('RiwayatHitung', id, { Catatan: f.elements.Catatan.value.trim() }); tutup(); pesan('Catatan disimpan.'); });
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x; if (x === 'pdf') cetak(b, r);
        if (x === 'hapus') { tutup(); D.hapus('RiwayatHitung', id); pesan('Perhitungan dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('RiwayatHitung', id) } }); }
        if (x === 'salin') { isian(r.Kode); F[r.Kode] = { isi: { ...r.Input }, satuan: { ...r.Satuan }, kapal: r.KapalID && D.semua('Kapal').some((k) => k.ID === r.KapalID) ? r.KapalID : '', dipilih: true, judul: r.NamaKapal ? r.Judul.slice(r.NamaKapal.length + 2) : r.Judul.startsWith(a.nama + ', ') ? '' : r.Judul }; catat(); tutup(); location.hash === '#' + a.hash ? dispatchEvent(new Event('hashchange')) : location.hash = a.hash; pesan('Isian lama disalin. Hasil sebelumnya tidak berubah.'); } });
    } });
}

/* ---------- riwayat */
function gambarRiwayat() {
  const q = S.q.trim().toLowerCase(), semua = riwayat(), d = semua.filter((r) => (!S.j || r.Kode === S.j) && (!q || `${r.Judul} ${r.NamaKapal} ${ALAT[r.Kode].nama} ${tgl(isoKeTgl(r.DibuatPada))} ${r.Catatan}`.toLowerCase().includes(q)));
  return html`${kepalaHal('Riwayat Hitung', 'Hasil tersimpan tidak berubah walaupun rumus atau data kapal diperbarui', html`<a class="bt ikon-hp" href="#marine" aria-label="Kembali ke Marine Tools">${ikon('kiri')}<span>Marine Tools</span></a>`)}<div class="alat"><label class="mt-saring"><span class="sr">Kalkulator</span><select data-j>${[['', 'Semua kalkulator'], ...Object.entries(ALAT).map(([k, a]) => [k, a.nama])].map(([k, n]) => html`<option value="${k}" ${S.j === k ? html`selected` : ''}>${n}</option>`)}</select></label><label class="kotak-cari">${ikon('cari')}<input type="search" id="q-hitung" value="${S.q}" placeholder="Cari kapal, lokasi, atau tanggal" aria-label="Cari perhitungan"></label></div>
<section class="kartu mt-baru">${d.length ? html`<ul class="daftar mt-daftar">${d.slice(0, 200).map(barisR)}</ul>` : kosong('riwayat', semua.length ? 'Tidak ada yang cocok' : 'Belum ada perhitungan', semua.length ? 'Coba kata kunci lain.' : 'Buka kalkulator, lalu simpan hasilnya.')}</section>`;
}
function pasangRiwayat(el, ulang) { el.addEventListener('input', (e) => { if (e.target.id === 'q-hitung') { S.q = e.target.value; ulang(); } }); el.addEventListener('change', (e) => { if ('j' in e.target.dataset) { S.j = e.target.value; ulang(); } }); }

/* ---------- data kapal */
function gambarKapal() {
  const k = kapal(); return html`${kepalaHal('Data Kapal', 'Ukuran, tabel hidrostatik, dan tabel KN dari dokumen kapal', html`<a class="bt ikon-hp" href="#marine" aria-label="Kembali ke Marine Tools">${ikon('kiri')}<span>Marine Tools</span></a><button type="button" class="bt utama" data-kapal-baru>${ikon('tambah')}Tambah kapal</button>`)}<section class="kartu mt-baru">${k.length ? html`<ul class="daftar mt-daftar">${k.map((x) => { const b = R.kapalSiap({ ...x.Data, tabel: x.Tabel }); return html`<li><button type="button" data-buka="Kapal:${x.ID}">${ikon('kapal')}<span><b>${x.Nama}</b><small>${x.Data.LBP ? `LBP ${R.teksAngka(x.Data.LBP, 2)} m, ` : ''}${x.Tabel.length ? `${x.Tabel.length} baris hidrostatik` : 'belum ada tabel hidrostatik'}${x.TabelKN?.baris ? ', tabel KN ada' : ''}</small></span><em class="lencana ${b.length ? '' : 'ok'}">${b.length ? 'Belum lengkap' : 'Siap draft survey'}</em></button></li>`; })}</ul>` : kosong('kapal', 'Belum ada kapal', 'Isi sekali, lalu dipakai berulang di semua kalkulator.')}</section>`;
}
const KF = [['LBP', 'LBP (m)', 1, 500], ['B', 'Lebar (m)', 1, 80], ['Cb', 'Koefisien blok (Cb)', 0.3, 1], ['y', 'Jarak garis tengah ke bilga (m)', 0, 40], ['FWA', 'FWA di sertifikat garis muat (mm)', 0, 1000], ['dF', 'Tanda haluan ke belakang FP (m)', -50, 50], ['dM', 'Tanda tengah ke belakang midship (m)', -50, 50], ['dA', 'Tanda buritan ke depan AP (m)', -50, 50], ['lightship', 'Lightship (ton)', 0, 600000], ['konstanta', 'Konstanta (ton)', -5000, 50000], ['rhoTabel', 'Densitas tabel hidrostatik (t/m3)', 0.98, 1.05],
  ['KGls', 'KG lightship (m)', 0, 60], ['thf', 'Sudut kemasukan air (derajat)', 1, 90], ['LWL', 'Panjang garis air, LWL (m)', 1, 500], ['V0', 'Kecepatan dinas (knot)', 0, 60], ['nP', 'Penumpang menurut sertifikat', 0, 20000], ['bbmC', 'Konsumsi mesin induk (liter per jam)', 0.01, 1000000], ['bbmV', 'Dicatat pada kecepatan (knot)', 0.5, 60], ['bbmT', 'Dicatat pada draf (m)', 0.1, 30], ['bbmA', 'Konsumsi mesin bantu (liter per jam)', 0, 1000000]];
function aturKapal(id) {
  const k = id ? D.ambil('Kapal', id) : null, d = k?.Data || { rhoTabel: 1.025, acuanLCF: 'belakang' }, b = (i) => bidang(KF[i][0], KF[i][1], typeof d[KF[i][0]] === 'number' ? String(d[KF[i][0]]).replace('.', ',') : '', { maks: 16 });
  return laci({ judul: k ? 'Data kapal' : 'Kapal baru', kelas: 'lebar', jaga: true, isi: html`<div class="baris2">${bidang('Nama', 'Nama kapal', k?.Nama || '', { maks: 120, contoh: 'Misalnya: KMP. Terubuk' })}${bidang('IMO', 'Nomor IMO (opsional)', k?.IMO || '', { maks: 20 })}</div><div class="baris2">${b(0)}${b(1)}${b(2)}${b(3)}${b(4)}</div>
<div class="blok"><h3>Untuk Draft Survey</h3><div class="baris2">${b(5)}${b(6)}${b(7)}${b(8)}${b(9)}${b(10)}</div><p class="redup">Beri tanda minus bila letaknya di arah sebaliknya, misalnya tanda haluan di depan FP.</p>${pilihan('acuanLCF', 'Cara penulisan LCF di tabel', d.acuanLCF || 'belakang', [['belakang', 'Dari tengah kapal, positif ke buritan'], ['depan', 'Dari tengah kapal, positif ke haluan'], ['AP', 'Jarak dari garis tegak buritan (AP)']])}
<label class="bd penuh"><span>Tabel hidrostatik: draf (m), displacement (ton), TPC, LCF (m), MTC, KM (m)</span><textarea name="Tabel" rows="8" class="mono" spellcheck="false" placeholder="Salin kolomnya dari Excel, lalu tempel di sini">${(k?.Tabel || []).map((r) => r.map((v) => v === null ? '' : String(v).replace('.', ',')).join('\t')).join('\n')}</textarea><small class="redup" data-info-t></small></label></div><div class="blok"><h3>Untuk Ship Stability</h3><div class="baris2">${b(11)}${b(12)}${b(13)}${b(14)}${b(15)}</div><label class="bd penuh"><span>Tabel KN: displacement (ton), lalu KN (m) pada setiap sudut</span><textarea name="TabelKN" rows="7" class="mono" spellcheck="false" placeholder="Baris pertama berisi sudut, misalnya: Displacement  10  20  30  40  50  60">${k?.TabelKN?.baris ? [['Displacement', ...k.TabelKN.sudut], ...k.TabelKN.baris].map((r) => r.map((v) => String(v).replace('.', ',')).join('\t')).join('\n') : ''}</textarea><small class="redup" data-info-kn></small></label></div><div class="blok"><h3>Untuk Fuel Consumption</h3><div class="baris2">${b(16)}${b(17)}${b(18)}${b(19)}</div></div>${area('Catatan', 'Catatan, misalnya sumber data', k?.Catatan || '', 2)}`,
  kaki: html`${k ? html`<button type="button" class="bt ikon" data-lagi-k aria-label="Tindakan lain">${ikon('lain')}</button>` : ''}<span class="jarak"></span><button type="submit" class="bt utama">Simpan</button>`, pasang: (l, tutup, f) => {
    const E = f.elements, info = $('[data-info-t]', l), periksa = () => { if (!E.Tabel.value.trim()) { info.textContent = 'MTC boleh kosong, tetapi diperlukan bila kapal memiliki trim.'; info.className = 'redup'; return []; } try { const t = R.bacaTabel(E.Tabel.value); info.textContent = `${t.length} baris terbaca, draf ${R.teksAngka(t[0][0], 2)} sampai ${R.teksAngka(t[t.length - 1][0], 2)} m, displacement ${R.teksAngka(t[0][1], 0)} sampai ${R.teksAngka(t[t.length - 1][1], 0)} ton.`; info.className = 'baik'; return t; } catch (e) { info.textContent = e.message; info.className = 'merah'; return null; } };
    const infoK = $('[data-info-kn]', l), periksaK = () => { if (!E.TabelKN.value.trim()) { infoK.textContent = 'Salin dari buku stabilitas, dengan KN diukur dari lunas.'; infoK.className = 'redup'; return {}; } try { const t = R2.bacaTabelKN(E.TabelKN.value), z = t.baris[t.baris.length - 1]; infoK.textContent = `${t.baris.length} baris terbaca, displacement ${R.teksAngka(t.baris[0][0], 0)} sampai ${R.teksAngka(z[0], 0)} ton, sudut ${t.sudut.map((v) => R.teksAngka(v, v % 1 ? 1 : 0)).join(', ')} derajat.`; infoK.className = 'baik'; return t; } catch (e) { infoK.textContent = e.message; infoK.className = 'merah'; return null; } };
    periksa(); periksaK(); E.Tabel.addEventListener('input', periksa); E.TabelKN.addEventListener('input', periksaK);
    if (k) $('[data-lagi-k]', l).onclick = (e) => menu(e.currentTarget, [{ label: 'Riwayat perubahan', ikon: 'riwayat', fn: () => { tutup(); bukaRiwayat('Kapal', id); } }, { label: 'Hapus kapal', ikon: 'hapus', bahaya: true, fn: async () => { if (!(await tanya({ judul: 'Hapus kapal?', isi: 'Perhitungan yang sudah disimpan tidak ikut terhapus.', ya: 'Hapus', bahaya: true }))) return; tutup(); D.hapus('Kapal', id); pesan('Data kapal dipindah ke Sampah.', { aksi: { label: 'Urungkan', fn: () => D.pulihkan('Kapal', id) } }); } }]);
    f.addEventListener('submit', () => {
      const Nama = E.Nama.value.trim(), Data = { acuanLCF: E.acuanLCF.value }; if (!Nama) return salahIsi(f, 'Nama', 'Isi nama kapal.');
      for (const [n, label, mn, mk] of KF) { const s = E[n].value; let v = R.angka(s); if (v === '') continue; if (Number.isNaN(v)) return salahIsi(f, n, `${label}: tulis angka, misalnya 5,25.`); if (['lightship', 'konstanta', 'bbmC', 'bbmA', 'nP'].includes(n) && R.ribuanRancu(s)) return salahIsi(f, n, `Tulis ${s.trim().replace(/[.,]/, '')} tanpa pemisah ribuan.`); if (n === 'rhoTabel' && v > 900) v /= 1000; if (v < mn || v > mk) return salahIsi(f, n, `${label}: nilai antara ${keTeks(mn)} dan ${keTeks(mk)}.`); Data[n] = v; }
      if (Data.B && Data.y > Data.B / 2) return salahIsi(f, 'y', 'Jarak ke bilga tidak boleh lebih dari setengah lebar kapal.'); const Tabel = periksa(); if (!Tabel) return salahIsi(f, 'Tabel', info.textContent); const TabelKN = periksaK(); if (!TabelKN) return salahIsi(f, 'TabelKN', infoK.textContent);
      const isi = { Nama, IMO: E.IMO.value.trim(), Data, Tabel, TabelKN, Catatan: E.Catatan.value.trim() }, baru = k ? D.ubah('Kapal', id, isi) : D.tambah('Kapal', isi); tutup(baru); pesan('Data kapal disimpan.');
    });
  } });
}

const hal = (id, judul, x) => ({ id, menu: judul, judul, ikon: 'kapal', grup: 'workspace', urut: 55, sub: 'marine', ...x });
const halAlat = (kode) => hal(ALAT[kode].hash, ALAT[kode].nama, { gambar: () => gambarAlat(kode), pasang: (el) => pasangAlat(kode, el), segar: () => true });
export default {
  skema: { Kapal: { awalan: 'KPL', bawaan: () => ({ Data: {}, Tabel: [], TabelKN: {}, IMO: '', Catatan: '' }) }, RiwayatHitung: { awalan: 'HTG', bawaan: () => ({ Input: {}, Satuan: {}, DataKapal: {}, Hasil: {}, Catatan: '', KapalID: '', NamaKapal: '' }) } },
  halaman: [hal('marine', 'Marine Tools', { sub: '', warna: 'biru', gambar: gambarUtama }), ...Object.keys(ALAT).map(halAlat), hal('riwayat-hitung', 'Riwayat Hitung', { gambar: gambarRiwayat, pasang: pasangRiwayat }), hal('data-kapal', 'Data Kapal', { gambar: gambarKapal, pasang: (el) => el.addEventListener('click', (e) => { if (e.target.closest('[data-kapal-baru]')) aturKapal(''); }) })],
  siap() {
    daftarBuka('Kapal', aturKapal); daftarBuka('RiwayatHitung', bukaHitung);
    daftarCari((q) => [...kapal().filter((k) => `${k.Nama} ${k.IMO}`.toLowerCase().includes(q)).map((k) => ({ ent: 'Kapal', id: k.ID, judul: k.Nama, ket: 'Data kapal', ikon: 'kapal' })), ...riwayat().filter((r) => `${r.Judul} ${ALAT[r.Kode].nama}`.toLowerCase().includes(q)).map((r) => ({ ent: 'RiwayatHitung', id: r.ID, judul: r.Judul, ket: `${ALAT[r.Kode].nama}, ${nilai(r.Hasil.utama, r.Satuan)}`, ikon: ALAT[r.Kode].ikon }))]);
  }
};
