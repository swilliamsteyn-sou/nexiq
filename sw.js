/* Menyimpan berkas aplikasi saja. Data dan permintaan API tidak pernah masuk cache ini. */
const VERSI = 'nexiq-3ee8e64c81';
const BERKAS = ['./', 'config.js', 'css/app.css', 'fonts/inter.woff2', 'icons/apple-180.png', 'icons/ikon-192.png', 'icons/ikon-512.png', 'icons/kapal-dasbor.webp', 'icons/kapal-masuk.webp', 'icons/logo.svg', 'js/app.js', 'js/inti/api.js', 'js/inti/auth.js', 'js/inti/bersama.js', 'js/inti/data.js', 'js/inti/ekspor.js', 'js/inti/format.js', 'js/inti/grafik.js', 'js/inti/html.js', 'js/inti/ikon.js', 'js/inti/layanan.js', 'js/inti/simpan.js', 'js/inti/ui.js', 'js/inti/waktu.js', 'js/modul/arsip.js', 'js/modul/catatan.js', 'js/modul/daftar.js', 'js/modul/dasbor.js', 'js/modul/dokumen.js', 'js/modul/kontak.js', 'js/modul/laporan.js', 'js/modul/marine-rumus.js', 'js/modul/marine-rumus2.js', 'js/modul/marine-rumus3.js', 'js/modul/marine-rumus4.js', 'js/modul/marine.js', 'js/modul/pengingat.js', 'js/modul/planner.js', 'js/modul/setelan.js', 'js/modul/smart-rumus.js', 'js/modul/smart.js', 'js/modul/tugas-ringkas.js', 'js/modul/tugas.js', 'js/tema.js', 'manifest.webmanifest', 'vendor/jspdf-autotable.js', 'vendor/jspdf.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSI).then((c) => c.addAll(BERKAS.map((b) => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('nexiq-') && x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') return e.respondWith(caches.match('./').then((r) => r || fetch(e.request)));
  if (u.pathname.endsWith('/config.js')) return e.respondWith(fetch(e.request).then((r) => { const s = r.clone(); caches.open(VERSI).then((c) => c.put(e.request, s)); return r; }).catch(() => caches.match(e.request)));
  e.respondWith(caches.open(VERSI).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then((c) => c[0] ? c[0].focus() : clients.openWindow('./#pengingat'))); });
