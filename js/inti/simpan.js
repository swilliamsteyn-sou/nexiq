/* Penyimpanan di perangkat (IndexedDB), dengan cadangan memori bila tidak tersedia. */
const NAMA = 'nexiq'; let db = null; const mem = {};
function buka() {
  if (db) return db;
  return (db = new Promise((ok) => { try { const r = indexedDB.open(NAMA, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } }));
}
const minta = async (mode, fn) => { const d = await buka(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const baca = async (k) => (await buka()) ? minta('readonly', (s) => s.get(k)) : mem[k];
export const tulis = async (k, v) => (await buka()) ? minta('readwrite', (s) => s.put(v, k)) : void (mem[k] = v);
export const kosongkan = async () => { Object.keys(mem).forEach((k) => delete mem[k]); if (await buka()) await minta('readwrite', (s) => s.clear()); };
export const ls = {
  ambil(k) { try { return localStorage.getItem('nexiq.' + k) || ''; } catch { return mem['ls' + k] || ''; } },
  taruh(k, v) { try { v ? localStorage.setItem('nexiq.' + k, v) : localStorage.removeItem('nexiq.' + k); } catch { try { localStorage.removeItem('nexiq.' + k); } catch { } mem['ls' + k] = v; } }
};
