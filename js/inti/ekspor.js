/* Unduhan Excel dan PDF. Semuanya dibuat di perangkat, data tidak dikirim ke layanan lain. */
import { panggil } from './api.js';
import { tgl } from './format.js';
import { hariIni, saya } from './data.js';

export function unduh(blob, nama) { if (window.NEXIQ?.unduh) return window.NEXIQ.unduh(blob, nama); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
const lapor = (jenis) => panggil('aktivitas.ekspor', { jenis }).catch(() => {});

const x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const v of b) c = TAB[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(berkas) {
  const E = new TextEncoder(), bagian = [], pusat = []; let pos = 0;
  for (const [nama, isi] of berkas) {
    const n = E.encode(nama), d = E.encode(isi), k = crc(d), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 33, true); h.setUint32(14, k, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(14, 33, true); c.setUint32(16, k, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    bagian.push(h.buffer, n, d); pusat.push(c.buffer, n); pos += 30 + n.length + d.length;
  }
  const up = pusat.reduce((a, b) => a + (b.byteLength ?? b.length), 0), t = new DataView(new ArrayBuffer(22)); t.setUint32(0, 0x06054b50, true); t.setUint16(8, berkas.length, true); t.setUint16(10, berkas.length, true); t.setUint32(12, up, true); t.setUint32(16, pos, true);
  return new Blob([...bagian, ...pusat, t.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const kolom = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
/* lembar: [{nama, judul, kolom: [[judul, lebar]], baris: [[...]]}]. Tanggal 'YYYY-MM-DD' menjadi tanggal Excel. */
export function buatExcel(lembar) {
  const sel = (v, r, c) => { const a = `${kolom(c)}${r}`; if (typeof v === 'number') return `<c r="${a}"><v>${v}</v></c>`; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `<c r="${a}" s="3"><v>${Date.parse(v) / 86400000 + 25569}</v></c>`; return `<c r="${a}" s="4" t="inlineStr"><is><t xml:space="preserve">${x(v ?? '')}</t></is></c>`; };
  const ws = lembar.map((l) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${l.kolom.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="22" customHeight="1"><c r="A1" s="1" t="inlineStr"><is><t>${x(l.judul)}</t></is></c></row><row r="3">${l.kolom.map((k, i) => `<c r="${kolom(i)}3" s="2" t="inlineStr"><is><t>${x(k[0])}</t></is></c>`).join('')}</row>${l.baris.map((b, i) => `<row r="${i + 4}">${b.map((v, c) => sel(v, i + 4, c)).join('')}</row>`).join('')}</sheetData>${l.baris.length ? `<autoFilter ref="A3:${kolom(l.kolom.length - 1)}${l.baris.length + 3}"/>` : ''}</worksheet>`);
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ws.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${lembar.map((l, i) => `<sheet name="${x(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF101C32"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF101C32"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="164" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>'],
    ...ws.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s])
  ]);
}
export function unduhExcel(lembar, nama) { unduh(buatExcel(lembar), `${nama}-${hariIni()}.xlsx`); lapor('excel'); }

let jspdf = null;
const skrip = (u) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('Komponen PDF gagal dimuat. Periksa koneksi lalu coba lagi.')); document.head.append(s); });
const latin = (s) => String(s ?? '').normalize('NFKC').replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[^\x09\x0a\x20-\x7e\xa0-\xff]/g, '?');
export async function buatPdf({ judul, ket, ringkasan = [], tabel }) {
  if (!window.jspdf) { jspdf = jspdf || skrip('vendor/jspdf.js').then(() => skrip('vendor/jspdf-autotable.js')); try { await jspdf; } catch (e) { jspdf = null; throw e; } }
  const d = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight();
  d.setProperties({ title: judul, creator: 'NEXIQ' });
  d.setFillColor(16, 28, 50).rect(0, 0, W, 24, 'F').setFillColor(216, 182, 106).rect(0, 24, W, .8, 'F');
  d.setTextColor(255).setFont('helvetica', 'bold').setFontSize(17).text('NEXIQ', 14, 12).setFont('helvetica', 'normal').setFontSize(8).setTextColor(200, 210, 228).text('Think. Plan. Calculate. Accomplish.', 14, 18);
  d.setTextColor(255).setFontSize(13).text(latin(judul), W - 14, 12, { align: 'right' }).setFontSize(8).setTextColor(200, 210, 228).text(latin(ket), W - 14, 18, { align: 'right' });
  let y = 33;
  if (ringkasan.length) { const w = (W - 28 - 4 * (ringkasan.length - 1)) / ringkasan.length; ringkasan.forEach(([l, v], i) => { const px = 14 + i * (w + 4); d.setFillColor(240, 244, 249).roundedRect(px, y, w, 16, 2, 2, 'F').setTextColor(90, 102, 124).setFontSize(8).text(latin(l), px + 4, y + 5.5).setTextColor(16, 28, 50).setFont('helvetica', 'bold').setFontSize(13).text(latin(v), px + 4, y + 12.5).setFont('helvetica', 'normal'); }); y += 22; }
  d.autoTable({ startY: y, margin: { left: 14, right: 14, bottom: 14 }, head: [tabel.kolom.map(latin)], body: tabel.baris.length ? tabel.baris.map((b) => b.map(latin)) : [[{ content: 'Tidak ada data pada periode ini.', colSpan: tabel.kolom.length }]], styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.2, textColor: [16, 28, 50], lineColor: [222, 228, 238], lineWidth: .1 }, headStyles: { fillColor: [37, 99, 176], textColor: 255 }, alternateRowStyles: { fillColor: [247, 249, 252] }, columnStyles: tabel.lebar || {} });
  const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i).setFontSize(7.5).setTextColor(110, 120, 140).text(latin(`Dibuat ${tgl(hariIni())} oleh ${saya().Nama || 'NEXIQ'}`), 14, H - 6).text(`Halaman ${i} dari ${n}`, W - 14, H - 6, { align: 'right' }); }
  return d.output('blob');
}
export async function unduhPdf(o, nama) { unduh(await buatPdf(o), `${nama}-${hariIni()}.pdf`); lapor('pdf'); }
