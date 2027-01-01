/* Layanan bersama antar modul. Modul mendaftarkan kemampuan di sini, lalu modul lain memakainya
   tanpa mengimpor berkas modul tersebut. Bila sebuah modul tidak aktif, layanannya kosong. */
const buka = {}, jadwal = [], cari = [], tambah = [], sumberPengingat = [];
export const daftarBuka = (ent, f) => { buka[ent] = f; };
export const bukaData = (ent, id, opsi) => buka[ent]?.(id, opsi);
export const bisaBuka = (ent) => !!buka[ent];
/* f(tgl) -> [{ent, id, judul, mulai:'HH:mm'|'', selesai, jenis, kategori, lokasi, zona, selesaiStatus}] */
export const daftarJadwal = (f) => jadwal.push(f);
const aman = (f, ...a) => { try { return f(...a); } catch (e) { console.error(e); return []; } };
export const jadwalHari = (tgl) => jadwal.flatMap((f) => aman(f, tgl)).sort((a, b) => (a.mulai || '') < (b.mulai || '') ? -1 : 1);
export const daftarCari = (f) => cari.push(f);
export const cariSemua = (q) => cari.flatMap((f) => aman(f, q));
export const daftarTambah = (o) => { tambah.push(o); tambah.sort((a, b) => a.urut - b.urut); };
export const pilihanTambah = () => tambah;
/* f() -> [{kunci, judul, ms, ket, ent, id}] yang perlu perhatian saat ini */
export const daftarPerhatian = (f) => sumberPengingat.push(f);
export const perhatian = () => sumberPengingat.flatMap((f) => aman(f)).sort((a, b) => b.ms - a.ms);
