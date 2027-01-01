/* Panel yang dipakai beberapa modul: lampiran, riwayat perubahan, dan pilihan waktu tunda. */
import { html, ikon } from './html.js';
import * as D from './data.js';
import { panggil } from './api.js';
import { $, laci, pesan, bidang } from './ui.js';
import { ukuran, waktuIso } from './format.js';
import { wTambahHari, wTambahMenit } from './waktu.js';

D.daftarkanSkema('Lampiran', { awalan: 'LMP' });
D.daftarkanSkema('Pengaturan', { awalan: 'SET' });

export function panelLampiran(el, jenis, id) {
  const g = () => { const l = D.semua('Lampiran').filter((x) => x.TautanID === id);
    el.innerHTML = html`<div class="blok"><h3>Lampiran</h3>${l.length ? html`<ul class="daftar">${l.map((x) => html`<li class="lam"><a href="https://drive.google.com/file/d/${x.BerkasID}/view" target="_blank" rel="noopener">${ikon('lampiran')}<span><b>${x.Nama}</b><small>${ukuran(x.Ukuran)}</small></span></a><button type="button" class="bt ikon" data-hl="${x.ID}" aria-label="Hapus lampiran ${x.Nama}">${ikon('tutup')}</button></li>`)}</ul>` : ''}<label class="bt kecil berkas">${ikon('lampiran')}<span>Tambah berkas</span><input type="file"></label><small class="redup"> Maksimal 10 MB, tersimpan di Google Drive Anda.</small></div>`;
    $('input', el).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; if (f.size > 10485760) return pesan('Ukuran berkas maksimal 10 MB.', { jenis: 'galat' });
      const t = $('.berkas span', el); t.textContent = 'Mengunggah'; e.target.disabled = true;
      try { await D.sinkron(); const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.onerror = no; r.readAsDataURL(f); }); D.terimaBaris('Lampiran', await panggil('lampiran.unggah', { TautanJenis: jenis, TautanID: id, Nama: f.name, Jenis: f.type, Data: data }, { batas: 180000 })); pesan('Lampiran disimpan.'); } catch (x) { pesan(x.message || 'Berkas gagal diunggah.', { jenis: 'galat' }); } g();
    };
    el.onclick = (e) => { const b = e.target.closest('[data-hl]'); if (b) { D.hapus('Lampiran', b.dataset.hl); g(); } };
  }; g();
}

const LABEL = { JamTenggat: 'Jam tenggat', SelesaiPada: 'Selesai pada', IngatTerlambat: 'Ingatkan bila terlambat', TanggalRencana: 'Tanggal rencana', JamRencana: 'Jam rencana', DurasiRencana: 'Durasi rencana', SehariPenuh: 'Sehari penuh', AturanUlang: 'Pengulangan', DihapusPada: 'Dihapus' };
const nilai = (v) => v === true ? 'Ya' : v === false ? 'Tidak' : v && typeof v === 'object' ? (Object.keys(v).length ? JSON.stringify(v) : '(kosong)') : String(v ?? '').replace(/<[^>]+>/g, ' ').trim().slice(0, 160) || '(kosong)';
export function bukaRiwayat(ent, id, saatKembali) {
  laci({ judul: 'Riwayat perubahan', isi: html`<div class="memuat">${ikon('jalan')}Memuat riwayat</div>`, pasang: async (d, tutup) => {
    const k = $('.isi', d);
    try {
      await D.sinkron(); const r = await panggil('riwayat.daftar', { ID: id }, { ulang: 1 });
      k.innerHTML = html`<ol class="riwayat">${r.map((x, i) => html`<li><b>${x.Aksi}</b><small>${waktuIso(x.Waktu)}, versi ${x.Versi}</small>${x.Aksi === 'Ubah' ? html`<ul>${Object.keys(x.Sesudah).map((n) => html`<li><span>${LABEL[n] || n}</span> ${nilai(x.Sebelum[n])} → ${nilai(x.Sesudah[n])}</li>`)}</ul><button type="button" class="bt kecil" data-k="${i}">${ikon('pulih')}Kembalikan nilai sebelumnya</button>` : ''}</li>`)}</ol>`;
      k.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const s = r[b.dataset.k].Sebelum; if (s.terpotong) return pesan('Versi ini terlalu panjang untuk dikembalikan dari sini.', { jenis: 'galat' }); D.ubah(ent, id, s); tutup(); saatKembali?.(); pesan('Nilai sebelumnya dikembalikan.'); };
    } catch (e) { k.innerHTML = html`<div class="kosong">${ikon('awanputus')}<b>Riwayat belum dapat dimuat</b><p>${e.message}</p></div>`; }
  } });
}
/* -> 'YYYY-MM-DDTHH:mm' atau undefined */
export function pilihWaktu(judul) {
  const k = D.kini(), besok = wTambahHari(k.slice(0, 10), 1);
  return laci({ judul, kelas: 'kecil', isi: html`<div class="tumpuk"><button type="button" class="bt" data-w="${wTambahMenit(k, 60)}">1 jam lagi</button><button type="button" class="bt" data-w="${besok}T08:00">Besok pagi, 08.00</button></div><div class="baris2">${bidang('tg', 'Tanggal lain', besok, { jenis: 'date' })}${bidang('jm', 'Jam', '09:00', { jenis: 'time' })}</div>`, kaki: html`<button type="submit" class="bt utama">Pakai waktu ini</button>`, pasang: (d, tutup, f) => { d.onclick = (e) => { const w = e.target.closest('[data-w]'); if (w) tutup(w.dataset.w); }; f.addEventListener('submit', () => { const w = `${f.elements.tg.value}T${f.elements.jm.value}`; if (w.length !== 16) return; if (w <= D.kini()) return pesan('Pilih waktu yang akan datang.', { jenis: 'galat' }); tutup(w); }); } });
}
