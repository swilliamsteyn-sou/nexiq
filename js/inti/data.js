/*
 * Data lokal dan sinkronisasi.
 * Layar selalu membaca data di perangkat. Setiap perubahan langsung tampil, masuk antrean,
 * lalu dikirim ke server. Bila offline, antrean menunggu sampai koneksi kembali.
 */
import { panggil, pasangSinkron } from './api.js';
import { baca, tulis, kosongkan, ls } from './simpan.js';
import { wWall } from './waktu.js';

const S = { baris: {}, kursor: {}, epok: '', antre: [], saya: null, modul: null };
export const status = { kerja: false, putus: false, galat: '', terakhir: 0 };
const skema = {}; const dengar = new Set(); let konflik = [], saatKonflik = () => {}, saatGalat = () => {}, tunggu = null, lagi = false, memo = {};

export const daftarkanSkema = (ent, def) => { skema[ent] = def; };
export const pantau = (f) => { dengar.add(f); return () => dengar.delete(f); };
export const pasangPenangan = (k, g) => { saatKonflik = k; saatGalat = g; };
let jadwal = 0;
function kabari() { memo = {}; if (!jadwal) jadwal = requestAnimationFrame(() => { jadwal = 0; dengar.forEach((f) => f()); }); }
const kirimStatus = () => dengar.forEach((f) => f('status'));

/* ---------- baca */
const lengkap = (ent, r) => ({ ...skema[ent]?.bawaan?.(), ...r });
export function semua(ent) { return memo[ent] || (memo[ent] = Object.values(S.baris[ent] || {}).filter((r) => !r.DihapusPada).map((r) => lengkap(ent, r))); }
export const terhapus = (ent) => Object.values(S.baris[ent] || {}).filter((r) => r.DihapusPada).map((r) => lengkap(ent, r));
export const ambil = (ent, id) => { const r = (S.baris[ent] || {})[id]; return r ? lengkap(ent, r) : null; };
export const saya = () => S.saya || { Nama: '', Email: '', Peran: '' };
export const modulServer = () => S.modul;
export const jumlahAntre = () => S.antre.length;

export const VERSI = '1.5.0';
const SET = { Zona: 'Asia/Jayapura', RingkasanAktif: true, JamRingkasan: '06:00', JamTenggatBawaan: '17:00', PengingatBawaan: [1440, 60], TerlambatAktif: true, JamTerlambat: '08:00', TampilGoogle: true, NOTIF_WA_AKTIF: false, NOTIF_EMAIL_AKTIF: false, NOTIF_NOMOR: '', NOTIF_MATRIKS: {} };
export function setelan() { if (memo.__set) return memo.__set; const s = { ...SET }; semua('Pengaturan').forEach((r) => { s[r.Kunci] = r.Nilai.v; }); return (memo.__set = s); }
export function ubahSetelan(k, v) { const id = `SET-${saya().ID.slice(-12)}-${k}`; ubah('Pengaturan', id, { Kunci: k, Nilai: { v }, Modul: 'inti' }); }
export const kini = () => wWall(Date.now(), setelan().Zona);
export const hariIni = () => kini().slice(0, 10);

/* ---------- tulis */
export const idBaru = (ent) => skema[ent].awalan + '-' + [...crypto.getRandomValues(new Uint8Array(12))].map((b) => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('') + Date.now().toString(36);
const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const opBaru = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random();

export function ubah(ent, id, isi) {
  const lama = ambil(ent, id), beda = {}, seb = {};
  for (const k in isi) if (!lama || !sama(lama[k], isi[k])) { beda[k] = isi[k]; if (lama) seb[k] = lama[k]; }
  if (lama && !Object.keys(beda).length) return id;
  const ekor = S.antre.filter((o) => o.ent === ent && o.id === id).pop();
  if (ekor && ekor.jenis === 'ubah' && !ekor.dikirim) { Object.assign(ekor.isi, beda); ekor.sebelum = { ...seb, ...ekor.sebelum }; }
  else S.antre.push({ op: opBaru(), ent, id, jenis: 'ubah', isi: lama ? beda : { ...skema[ent].bawaan?.(), ...beda }, sebelum: seb, baru: !lama });
  terap(S.antre[S.antre.length - 1].id === id ? S.antre[S.antre.length - 1] : ekor); selesaiUbah(); return id;
}
export const tambah = (ent, isi) => ubah(ent, idBaru(ent), isi);
export function hapus(ent, id) { const o = { op: opBaru(), ent, id, jenis: 'hapus' }; S.antre.push(o); terap(o); selesaiUbah(); }
export function pulihkan(ent, id) { const o = { op: opBaru(), ent, id, jenis: 'pulihkan' }; S.antre.push(o); terap(o); selesaiUbah(); }
export function terimaBaris(ent, r) { (S.baris[ent] = S.baris[ent] || {})[r.ID] = r; catat(); kabari(); }

function terap(o) {
  const t = (S.baris[o.ent] = S.baris[o.ent] || {}), r = t[o.id], kini = new Date().toISOString();
  if (o.jenis === 'ubah') { if (r || o.baru) t[o.id] = { ID: o.id, DibuatPada: kini, DihapusPada: '', ...r, ...o.isi, DiubahPada: kini }; }
  else if (r) t[o.id] = { ...r, DihapusPada: o.jenis === 'hapus' ? kini : '' };
}
/* Antrean dicatat dulu secara sinkron, agar perubahan tidak hilang bila aplikasi ditutup saat itu juga. */
const jurnal = () => ls.taruh('antre', S.antre.length ? JSON.stringify(S.antre) : '');
function selesaiUbah() { jurnal(); simpanSekarang(); kabari(); clearTimeout(tunggu); tunggu = setTimeout(sinkron, 350); }
let simpanT = 0;
function catat() { clearTimeout(simpanT); simpanT = setTimeout(simpanSekarang, 60); }
let simpanUrut = 0;
export function simpanSekarang() { clearTimeout(simpanT); const urut = ++simpanUrut; return tulis('keadaan', { baris: S.baris, kursor: S.kursor, epok: S.epok, antre: S.antre, saya: S.saya, modul: S.modul }).then(() => { if (urut === simpanUrut) ls.taruh('antre', ''); }).catch(() => {}); }

/* ---------- sinkron */
function pasangHasil(r) {
  if (r.penuh) S.baris = {};
  for (const e in r.ubah) { const t = (S.baris[e] = S.baris[e] || {}); r.ubah[e].forEach((b) => { t[b.ID] = b; }); }
  S.kursor = r.kursor; S.epok = r.epok; S.saya = r.saya; S.modul = r.modul;
}
/* Saat login, data milik sesi sebelumnya dibuang dahulu. */
pasangSinkron({ kirim: () => ({ epok: S.epok, kursor: S.kursor }), terima: async (r, aksi) => {
  if (aksi === 'auth.tukar') await kosongkanBaris();
  pasangHasil(r); S.antre.forEach(terap); await simpanSekarang(); status.terakhir = Date.now(); status.putus = false; kabari();
} });
/* Menjalankan aksi server dengan antrean terkirim lebih dulu dan data terbaru ikut kembali. */
export async function aksi(nama, isi, o) { if (S.antre.length) await sinkron(); return panggil(nama, isi, { ...o, segar: true }); }
/* Panggilan saat sinkron berjalan menunggu putaran berikutnya, sehingga antrean terbaru pasti sudah terkirim. */
let berjalan = null;
export function sinkron() {
  if (status.kerja) { lagi = true; return berjalan; }
  return berjalan = jalankanSinkron();
}
async function jalankanSinkron() {
  if (!ls.ambil('token')) return;
  status.kerja = true; kirimStatus();
  let perluKalender = false;
  try {
    do {
      lagi = false;
      const kirim = S.antre.slice(0, 40); kirim.forEach((o) => { o.dikirim = true; }); if (kirim.length) await simpanSekarang();
      const r = await panggil('sinkron', { epok: S.epok, kursor: S.kursor, ops: kirim.map(({ dikirim, coba, ...o }) => o) });
      if (!ls.ambil('token')) return;
      const hasil = Object.fromEntries((r.hasil || []).map((h) => [h.op, h]));
      pasangHasil(r);
      S.antre = S.antre.filter((o) => {
        const h = hasil[o.op]; if (!h) return true;
        if (h.ok) { if (skema[o.ent]?.kalender) perluKalender = true; return false; }
        if (h.kode === 'BENTROK') { konflik.push({ o, server: h.baris }); return false; }
        if (h.kode === 'SERVER' && (o.coba = (o.coba || 0) + 1) < 3) return true;
        if (o.baru && S.baris[o.ent]) delete S.baris[o.ent][o.id];
        saatGalat(h.pesan); return false;
      });
      // baris dari server dipakai sebagai dasar untuk operasi yang ditolak
      (r.hasil || []).forEach((h) => { if (h.baris) { const o = kirim.find((x) => x.op === h.op); if (o) (S.baris[o.ent] = S.baris[o.ent] || {})[h.baris.ID] = h.baris; } });
      S.antre.forEach(terap);
      await simpanSekarang(); kabari();
      if (kirim.length && S.antre.length) lagi = true;
    } while (lagi);
    status.putus = false; status.galat = ''; status.terakhir = Date.now();
  } catch (e) { status.putus = e.kode === 'JARINGAN'; status.galat = e.kode === 'JARINGAN' ? '' : e.message; S.antre.forEach((o) => { if (e.kode === 'TIDAK_VALID') o.dikirim = false; }); }
  finally { status.kerja = false; kirimStatus(); }
  if (konflik.length) { const k = konflik; konflik = []; saatKonflik(k); }
  if (perluKalender) { clearTimeout(sinkron.k); sinkron.k = setTimeout(() => panggil('kalender.proses').catch(() => {}), 1200); }
}
export function pakaiVersiSaya(k) { S.antre.push({ ...k.o, op: opBaru(), paksa: true, dikirim: false }); terap(k.o); selesaiUbah(); }

export async function muatLokal() { const d = await baca('keadaan').catch(() => null); if (d && d.baris) { Object.assign(S, d); try { const j = JSON.parse(ls.ambil('antre') || 'null'); if (j) { S.antre = j; j.forEach(terap); simpanSekarang(); } } catch { } memo = {}; } return !!(d && d.saya); }
/* Login baru: buang data pengguna sebelumnya, token tetap. */
export async function kosongkanBaris() { Object.assign(S, { baris: {}, kursor: {}, epok: '', antre: [], saya: null, modul: null }); memo = {}; ls.taruh('antre', ''); ls.taruh('hitung', ''); ls.taruh('smart', ''); await kosongkan(); }
export const aturSaya = (u) => { S.saya = u; };
export async function hapusLokal() { clearTimeout(simpanT); clearTimeout(tunggu); ls.taruh('token', ''); Object.assign(S, { baris: {}, kursor: {}, epok: '', antre: [], saya: null, modul: null }); memo = {}; ls.taruh('antre', ''); ls.taruh('hitung', ''); ls.taruh('smart', ''); await kosongkan(); }
