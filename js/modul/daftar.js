/* Menambah modul: buat satu berkas di folder ini, lalu tambahkan satu baris di bawah. */
export const MODUL = {
  dasbor: () => import('./dasbor.js'),
  tugas: () => import('./tugas.js'),
  planner: () => import('./planner.js'),
  pengingat: () => import('./pengingat.js'),
  catatan: () => import('./catatan.js'),
  kontak: () => import('./kontak.js'),
  dokumen: () => import('./dokumen.js'),
  marine: () => import('./marine.js'),
  smart: () => import('./smart.js'),
  laporan: () => import('./laporan.js'),
  arsip: () => import('./arsip.js'),
  pengaturan: () => import('./setelan.js')
};
