/* Reports & Analytics: tren, tingkat penyelesaian, distribusi, dan unduhan. */
import { html, ikon } from '../inti/html.js';
import * as D from '../inti/data.js';
import { $, pesan, kepalaHal } from '../inti/ui.js';
import { KATEGORI, STATUS, terbuka, terlambat, tenggatMs, isoKeTgl, tgl, zona, urutTugas } from '../inti/format.js';
import { wTambahHari, wSelisihHari, wSenin } from '../inti/waktu.js';
import { batang, pasangGaris, legendaSeri } from '../inti/grafik.js';
import { unduhExcel, unduhPdf } from '../inti/ekspor.js';
const S = { p: '30' }, SERI = [{ nama: 'Selesai', warna: '--baik' }, { nama: 'Dibuat', warna: '--g1' }], PER = [['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['bulan', 'Bulan ini'], ['90', '90 hari terakhir'], ['tahun', 'Tahun ini']];
function hitung() {
  const h = D.hariIni(), dari = S.p === 'bulan' ? h.slice(0, 8) + '01' : S.p === 'tahun' ? h.slice(0, 4) + '-01-01' : wTambahHari(h, 1 - +S.p), semua = D.semua('Tugas').filter((t) => t.Status !== 'Dibatalkan'), di = (x) => x >= dari && x <= h;
  const buat = semua.filter((t) => di(isoKeTgl(t.DibuatPada))), jadi = semua.filter((t) => t.Status === 'Selesai' && t.SelesaiPada && di(isoKeTgl(t.SelesaiPada))), semuaP = [...new Set([...buat, ...jadi, ...semua.filter((t) => terbuka(t) && t.Tenggat && di(t.Tenggat))])].sort(urutTugas), tg = jadi.filter((t) => t.Tenggat), tepat = tg.filter((t) => Date.parse(t.SelesaiPada) <= tenggatMs(t));
  const mg = wSelisihHari(dari, h) > 45, titik = []; for (let t = mg ? wSenin(dari) : dari; t <= h; t = wTambahHari(t, mg ? 7 : 1)) { const u = mg ? wTambahHari(t, 6) : t, n = (d, f) => d.filter((x) => { const y = isoKeTgl(x[f]); return y >= t && y <= u; }).length; titik.push({ label: tgl(t, true).replace(/ \d{4}$/, ''), judul: mg ? `Minggu ${tgl(t, true)}` : tgl(t), a: n(jadi, 'SelesaiPada'), b: n(buat, 'DibuatPada') }); }
  const persen = (a, b) => b ? Math.round(a / b * 100) + '%' : 'Belum ada';
  return { h, dari, semuaP, titik, mg, kpi: [['Tugas pada periode ini', String(semuaP.length)], ['Selesai', String(jadi.length)], ['Tingkat penyelesaian', persen(semuaP.filter((t) => t.Status === 'Selesai').length, semuaP.length)], ['Selesai tepat waktu', persen(tepat.length, tg.length)]] };
}
function gambar() {
  const r = hitung(), p = r.semuaP;
  return html`${kepalaHal('Reports & Analytics', 'Tren dan tingkat penyelesaian pekerjaan Anda', html`<label class="bd sebaris"><span class="sr">Periode</span><select id="periode">${PER.map(([k, n]) => html`<option value="${k}" ${k === S.p ? html`selected` : ''}>${n}</option>`)}</select></label><button class="bt" type="button" data-x="excel">${ikon('excel')}Excel</button><button class="bt" type="button" data-x="pdf">${ikon('pdf')}PDF</button>`)}
<div class="kpis polos">${r.kpi.map(([l, v]) => html`<div class="kartu kpi"><span>${l}<b>${v}</b></span></div>`)}</div>
<div class="dasbor lap"><section class="kartu l-tren"><header><h3>Tren Penyelesaian Tugas</h3>${legendaSeri(SERI)}</header><div class="plot tinggi" id="g-tren"></div></section>
<section class="kartu"><header><h3>Per Kategori</h3></header>${batang(KATEGORI.map((k) => ({ nama: k, n: p.filter((t) => t.Kategori === k).length })))}</section>
<section class="kartu"><header><h3>Per Status</h3></header>${batang([...STATUS.slice(0, 4).map((s) => ({ nama: s, n: p.filter((t) => t.Status === s && !terlambat(t)).length, warna: { 'Belum Mulai': '--g1', Dikerjakan: '--g2', Menunggu: '--g4', Selesai: '--baik' }[s] })), { nama: 'Terlambat', n: p.filter(terlambat).length, warna: '--buruk' }])}</section>
<section class="kartu l-tabel"><header><h3>Rincian</h3><span class="redup">${p.length} tugas</span></header><div class="gulir" data-gulir="tabel" tabindex="0"><table><thead><tr><th>Judul</th><th>Status</th><th>Kategori</th><th>Tenggat</th><th>Selesai pada</th></tr></thead><tbody>${p.slice(0, 100).map((t) => html`<tr><td><button type="button" class="tt" data-buka="Tugas:${t.ID}">${t.Judul}</button></td><td>${terlambat(t) ? html`<span class="merah">Terlambat</span>` : t.Status}</td><td>${t.Kategori}</td><td>${tgl(t.Tenggat, true)}</td><td>${t.SelesaiPada ? tgl(isoKeTgl(t.SelesaiPada), true) : ''}</td></tr>`)}</tbody></table></div></section></div>`;
}
function pasang(el, ulang) {
  const r = hitung(); pasangGaris($('#g-tren', el), r.titik, SERI, 'garis');
  $('#periode', el).onchange = (e) => { S.p = e.target.value; ulang(); };
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-x]'); if (!b) return; const ket = `${tgl(r.dari)} sampai ${tgl(r.h)}`; b.disabled = true;
    try {
      if (b.dataset.x === 'excel') unduhExcel([{ nama: 'Ringkasan', judul: `Laporan NEXIQ: ${ket}`, kolom: [['Ukuran', 32], ['Nilai', 16]], baris: [...r.kpi.map(([l, v]) => [l, /^\d+$/.test(v) ? +v : v]), ...KATEGORI.map((k) => ['Kategori ' + k, r.semuaP.filter((t) => t.Kategori === k).length])] },
        { nama: 'Tugas', judul: 'Rincian tugas', kolom: [['Judul', 42], ['Status', 14], ['Prioritas', 11], ['Kategori', 14], ['Proyek', 20], ['Tenggat', 13], ['Jam', 8], ['Selesai pada', 13], ['Dibuat', 13]], baris: r.semuaP.map((t) => [t.Judul, t.Status, t.Prioritas, t.Kategori, t.Proyek, t.Tenggat, t.JamTenggat, t.SelesaiPada ? isoKeTgl(t.SelesaiPada) : '', isoKeTgl(t.DibuatPada)]) },
        { nama: 'Tren', judul: r.mg ? 'Tren per minggu' : 'Tren per hari', kolom: [['Periode', 22], ['Selesai', 10], ['Dibuat', 10]], baris: r.titik.map((t) => [t.judul, t.a, t.b]) }], 'NEXIQ-laporan');
      else await unduhPdf({ judul: 'Laporan Produktivitas', ket, ringkasan: r.kpi, tabel: { kolom: ['Judul', 'Status', 'Prioritas', 'Kategori', 'Tenggat', 'Selesai pada'], baris: r.semuaP.map((t) => [t.Judul, terlambat(t) ? 'Terlambat' : t.Status, t.Prioritas, t.Kategori, t.Tenggat ? `${tgl(t.Tenggat)} ${t.JamTenggat ? t.JamTenggat.replace(':', '.') + ' ' + zona(t.Zona) : ''}` : '', t.SelesaiPada ? tgl(isoKeTgl(t.SelesaiPada)) : '']), lebar: { 0: { cellWidth: 100 } } } }, 'NEXIQ-laporan');
      pesan('Laporan diunduh.');
    } catch (x) { pesan(x.message, { jenis: 'galat' }); } b.disabled = false;
  });
}
export default { halaman: [{ id: 'laporan', menu: 'Reports & Analytics', judul: 'Reports & Analytics', ikon: 'laporan', grup: 'workspace', urut: 60, warna: 'hijau', gambar, pasang }] };
