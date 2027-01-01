/* Disalin dari backend/Waktu.gs oleh alat/bangun.js. Ubah berkas asalnya. */
/**
 * Waktu.gs: zona waktu dan aturan pengulangan.
 * Berkas ini juga dipakai tampilan (disalin oleh alat/bangun.js), sehingga server
 * dan layar selalu menghitung jadwal dengan cara yang sama.
 * Waktu ditulis sebagai jam setempat 'YYYY-MM-DDTHH:mm' ditambah zona datanya.
 */
var W_ZONA = {
  'Asia/Jakarta': { label: 'WIB', menit: 420 },
  'Asia/Makassar': { label: 'WITA', menit: 480 },
  'Asia/Jayapura': { label: 'WIT', menit: 540 },
  'Asia/Singapore': { label: 'SGT', menit: 480 },
  'UTC': { label: 'UTC', menit: 0 }
};
var W_FREK = ['harian', 'hari_kerja', 'mingguan', 'bulanan', 'tahunan'];

function wDua(n) { return (n < 10 ? '0' : '') + n; }
function wZona(z) { return W_ZONA[z] || W_ZONA['Asia/Jayapura']; }
function wTglValid(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  var d = new Date(s + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function wJamValid(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
function wWallValid(s) { return typeof s === 'string' && s.length === 16 && s[10] === 'T' && wTglValid(s.slice(0, 10)) && wJamValid(s.slice(11)); }

/* jam setempat + zona -> milidetik UTC */
function wInstan(wall, zona) { return Date.parse(wall + ':00Z') - wZona(zona).menit * 60000; }
/* milidetik UTC -> jam setempat di zona */
function wWall(ms, zona) { return new Date(ms + wZona(zona).menit * 60000).toISOString().slice(0, 16); }
function wTambahHari(tgl, n) { return new Date(Date.parse(tgl + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
function wTambahMenit(wall, n) { return new Date(Date.parse(wall + ':00Z') + n * 60000).toISOString().slice(0, 16); }
function wSelisihHari(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
function wHariKe(tgl) { return new Date(tgl + 'T00:00:00Z').getUTCDay(); }               // 0 = Minggu
function wSenin(tgl) { return wTambahHari(tgl, -((wHariKe(tgl) + 6) % 7)); }

/* Apakah tanggal tgl termasuk jadwal berulang yang dimulai pada tanggal mulai? */
function wCocok(tgl, mulai, a) {
  if (tgl < mulai) return false;
  if (!a || !a.frek) return tgl === mulai;
  if (a.sampai && tgl > a.sampai) return false;
  var n = Math.max(1, a.tiap || 1), h = wHariKe(tgl);
  if (a.frek === 'harian') return wSelisihHari(mulai, tgl) % n === 0;
  if (a.frek === 'hari_kerja') return h >= 1 && h <= 5;
  if (a.frek === 'mingguan') {
    var hari = a.hari && a.hari.length ? a.hari : [wHariKe(mulai)];
    return hari.indexOf(h) >= 0 && (wSelisihHari(wSenin(mulai), wSenin(tgl)) / 7) % n === 0;
  }
  if (tgl.slice(8) !== mulai.slice(8)) return false;                                       // tanggal 31 dilewati pada bulan pendek
  var bulan = (+tgl.slice(0, 4) - +mulai.slice(0, 4)) * 12 + (+tgl.slice(5, 7) - +mulai.slice(5, 7));
  if (a.frek === 'bulanan') return bulan % n === 0;
  if (a.frek === 'tahunan') return bulan % (12 * n) === 0;
  return false;
}
/* Semua kejadian (jam setempat) antara dua tanggal, kedua ujung termasuk. */
function wKejadian(mulaiWall, a, dari, sampai, maks) {
  var mulai = mulaiWall.slice(0, 10), jam = mulaiWall.slice(10), out = [];
  if (!a || !a.frek) return mulai >= dari && mulai <= sampai ? [mulaiWall] : [];
  var t = dari > mulai ? dari : mulai, akhir = a.sampai && a.sampai < sampai ? a.sampai : sampai;
  for (; t <= akhir && out.length < (maks || 400); t = wTambahHari(t, 1)) if (wCocok(t, mulai, a)) out.push(t + jam);
  return out;
}
/* Kejadian pertama setelah jam setempat tertentu, atau '' bila tidak ada lagi. */
function wBerikut(mulaiWall, a, setelahWall) {
  var dari = setelahWall && setelahWall > mulaiWall ? setelahWall.slice(0, 10) : mulaiWall.slice(0, 10);
  var n = Math.max(1, (a && a.tiap) || 1), f = a && a.frek;
  var batas = wTambahHari(dari, f === 'tahunan' ? 1462 * n : f === 'bulanan' ? 248 * n : 7 * n + 7);          // cukup untuk melewati bulan pendek dan 29 Februari
  var semua = wKejadian(mulaiWall, a, dari, batas, 3);
  for (var i = 0; i < semua.length; i++) if (!setelahWall || semua[i] > setelahWall) return semua[i];
  return '';
}
function wAturanValid(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return false;
  if (!Object.keys(a).length) return true;
  if (W_FREK.indexOf(a.frek) < 0) return false;
  if (a.tiap !== undefined && !(a.tiap === Math.floor(a.tiap) && a.tiap >= 1 && a.tiap <= 365)) return false;
  if (a.hari !== undefined && !(Array.isArray(a.hari) && a.hari.length <= 7 && a.hari.every(function (h) { return h === Math.floor(h) && h >= 0 && h <= 6; }))) return false;
  return !a.sampai || wTglValid(a.sampai);
}
/* Aturan NEXIQ -> RRULE Google Calendar */
function wRRule(a, mulaiWall, zona, sehari) {
  var KODE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], s, n = Math.max(1, a.tiap || 1);
  if (a.frek === 'harian') s = 'FREQ=DAILY;INTERVAL=' + n;
  else if (a.frek === 'hari_kerja') s = 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
  else if (a.frek === 'mingguan') s = 'FREQ=WEEKLY;WKST=MO;INTERVAL=' + n + ';BYDAY=' + (a.hari && a.hari.length ? a.hari : [wHariKe(mulaiWall.slice(0, 10))]).map(function (h) { return KODE[h]; }).join(',');
  else if (a.frek === 'bulanan') s = 'FREQ=MONTHLY;INTERVAL=' + n + ';BYMONTHDAY=' + (+mulaiWall.slice(8, 10));
  else s = 'FREQ=YEARLY;INTERVAL=' + n;
  if (a.sampai) s += ';UNTIL=' + (sehari ? a.sampai.replace(/-/g, '') : new Date(wInstan(a.sampai + 'T23:59', zona)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z');
  return 'RRULE:' + s;
}

export { W_ZONA, wZona, wInstan, wWall, wTambahHari, wTambahMenit, wSelisihHari, wHariKe, wSenin, wCocok, wKejadian, wBerikut };
