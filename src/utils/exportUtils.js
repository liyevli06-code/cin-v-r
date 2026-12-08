// Hesabat ixracı: JSON, CSV və PDF (kitabxanasız).
// PDF: hesabat canvas üzərində çəkilir (Azərbaycan hərfləri düzgün göstərilir), JPEG kimi PDF səhifələrinə yerləşdirilir.

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const safeName = (mac) => String(mac).replace(/[^0-9A-Za-z]/g, '-');

// ───────────── JSON ─────────────
export function reportToJson(report) {
  return JSON.stringify(
    {
      generatedAt: report.createdAt,
      tool: 'MAC Address Toolkit – MAC Intelligence',
      input: report.input,
      identity: report.identity,
      hardware: {
        binary: report.hardware.binary,
        bytes: report.hardware.bytes,
        oui: report.hardware.oui,
        nic: report.hardware.nic,
        igBit: report.hardware.igBit,
        ulBit: report.hardware.ulBit,
        cast: report.hardware.cast,
        administration: report.hardware.administration,
        special: report.hardware.special,
        ipv6LinkLocal: report.hardware.ipv6.linkLocal,
      },
      manufacturer: {
        found: report.manufacturer.found,
        name: report.manufacturer.name,
        registry: report.manufacturer.registry,
        prefix: report.manufacturer.prefix,
        address: report.manufacturer.address,
        country: report.manufacturer.country,
        databaseSnapshot: report.manufacturer.snapshotDate,
        relatedOuiCount: report.manufacturer.relatedCount,
      },
      security: report.security.map(({ id, title, severity, result, explanation, reason }) => ({ id, title, severity, result, explanation, reason })),
      network: {
        dataSource: report.network.source.label,
        dataKind: report.network.source.kind,
        ips: report.network.ips,
        ports: report.network.ports,
        anomalies: report.network.relatedAnomalies,
      },
      summary: report.summary,
      sources: report.sources,
    },
    null,
    2,
  );
}

export function exportJson(report) {
  downloadBlob(new Blob([reportToJson(report)], { type: 'application/json' }), `mac-report-${safeName(report.identity.mac)}.json`);
}

// ───────────── CSV ─────────────
const csvCell = (v) => {
  let s = v === null || v === undefined ? '' : String(v);
  // CSV injection qoruması
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (rows) => `﻿${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}`;

export function reportToCsvRows(report) {
  const rows = [['Bölmə', 'Sahə', 'Dəyər']];
  const add = (section, field, value) => rows.push([section, field, value]);
  const { identity, hardware, manufacturer, network } = report;
  add('Identity', 'MAC', identity.mac);
  add('Identity', 'OUI', identity.oui);
  add('Identity', 'İstehsalçı', identity.vendor || 'Naməlum');
  add('Identity', 'Qeydiyyat növü', identity.registryLabel || 'Naməlum');
  add('Identity', 'EUI-48 uyğunluğu', 'Bəli');
  add('Hardware', 'Binary', hardware.binaryBytes.join(' '));
  add('Hardware', 'Cihaz identifikatoru (NIC)', hardware.nic);
  add('Hardware', 'I/G bit', hardware.igBit);
  add('Hardware', 'U/L bit', hardware.ulBit);
  add('Hardware', 'Təsnifat', hardware.castLabel);
  add('Hardware', 'Təyinat', hardware.administrationLabel);
  add('Manufacturer', 'Ünvan', manufacturer.address || '');
  add('Manufacturer', 'Ölkə', manufacturer.country || '');
  add('Manufacturer', 'Digər OUI sayı', manufacturer.relatedCount);
  add('Manufacturer', 'Baza tarixi', manufacturer.snapshotDate || '');
  report.security.forEach((c) => add('Security', c.title, `${c.label}: ${c.result}`));
  add('Network', 'Məlumat mənbəyi', network.source.label);
  add('Network', 'IP ünvanları', network.ips.join('; '));
  add('Network', 'Switch portları', network.ports.join('; '));
  add('Nəticə', 'Xülasə', report.summary.headline);
  return rows;
}

export function exportCsv(report) {
  downloadBlob(new Blob([toCsv(reportToCsvRows(report))], { type: 'text/csv;charset=utf-8' }), `mac-report-${safeName(report.identity.mac)}.csv`);
}

export function exportHistoryCsv(entries) {
  const rows = [['Tarix', 'MAC', 'İstehsalçı', 'Təsnifat', 'Təyinat', 'Xülasə']];
  entries.forEach((e) =>
    rows.push([e.createdAt, e.report.identity.mac, e.report.identity.vendor || 'Naməlum', e.report.hardware.castLabel, e.report.hardware.administrationLabel, e.report.summary.headline]),
  );
  downloadBlob(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }), 'mac-analysis-history.csv');
}

// ───────────── PDF ─────────────
const PAGE_W = 595; // A4, pt
const PAGE_H = 842;
const SCALE = 2;
const MARGIN = 40;

const PDF_COLORS = {
  ink: '#16202e',
  muted: '#5b6778',
  accent: '#4f46e5',
  line: '#d7dce5',
  ok: '#15803d',
  info: '#1d4ed8',
  warn: '#b45309',
  band: '#eef2ff',
};

/** Mətn bloklarını səhifələrə bölür və canvas-da çəkir. Qaytarır: canvas massivi. */
export function renderReportPages(report) {
  const pages = [];
  let canvas;
  let ctx;
  let y;

  const newPage = () => {
    canvas = document.createElement('canvas');
    canvas.width = PAGE_W * SCALE;
    canvas.height = PAGE_H * SCALE;
    ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    pages.push(canvas);
    y = MARGIN;
  };

  const ensure = (h) => {
    if (y + h > PAGE_H - MARGIN) newPage();
  };

  const font = (size, weight = 'normal', family = 'Arial, Helvetica, sans-serif') => {
    ctx.font = `${weight} ${size}px ${family}`;
  };

  const wrap = (text, maxWidth) => {
    const lines = [];
    String(text).split('\n').forEach((para) => {
      const words = para.split(/\s+/);
      let line = '';
      words.forEach((w) => {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = w;
        } else line = test;
      });
      lines.push(line);
    });
    return lines;
  };

  const text = (str, { size = 10, weight = 'normal', color = PDF_COLORS.ink, indent = 0, gap = 4, mono = false } = {}) => {
    font(size, weight, mono ? 'Consolas, "Courier New", monospace' : undefined);
    const lines = wrap(str, PAGE_W - MARGIN * 2 - indent);
    lines.forEach((ln) => {
      ensure(size * 1.4);
      ctx.fillStyle = color;
      ctx.textBaseline = 'top';
      ctx.fillText(ln, MARGIN + indent, y);
      y += size * 1.4;
    });
    y += gap;
  };

  const heading = (str) => {
    ensure(34);
    y += 6;
    ctx.fillStyle = PDF_COLORS.band;
    ctx.fillRect(MARGIN, y, PAGE_W - MARGIN * 2, 22);
    ctx.fillStyle = PDF_COLORS.accent;
    ctx.fillRect(MARGIN, y, 3, 22);
    font(12, 'bold');
    ctx.fillStyle = PDF_COLORS.accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, MARGIN + 10, y + 11);
    ctx.textBaseline = 'top';
    y += 30;
  };

  const kv = (key, value) => {
    font(9.5, 'bold');
    const keyW = 140;
    font(9.5);
    const lines = wrap(value === null || value === undefined || value === '' ? '—' : value, PAGE_W - MARGIN * 2 - keyW);
    ensure(lines.length * 13.5);
    font(9.5, 'bold');
    ctx.fillStyle = PDF_COLORS.muted;
    ctx.textBaseline = 'top';
    ctx.fillText(key, MARGIN, y);
    font(9.5);
    ctx.fillStyle = PDF_COLORS.ink;
    lines.forEach((ln, i) => ctx.fillText(ln, MARGIN + keyW, y + i * 13.5));
    y += lines.length * 13.5 + 2;
  };

  newPage();
  // Başlıq
  ctx.fillStyle = PDF_COLORS.accent;
  ctx.fillRect(0, 0, PAGE_W, 70);
  font(18, 'bold');
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'top';
  ctx.fillText('MAC ADDRESS TOOLKIT', MARGIN, 18);
  font(11);
  ctx.fillText('MAC Intelligence – Analiz Hesabatı', MARGIN, 42);
  y = 90;

  const { identity, hardware, manufacturer, network } = report;
  font(20, 'bold', 'Consolas, "Courier New", monospace');
  ctx.fillStyle = PDF_COLORS.ink;
  ctx.fillText(identity.mac, MARGIN, y);
  y += 30;
  text(`Hesabat tarixi: ${new Date(report.createdAt).toLocaleString('az-AZ')}`, { size: 9, color: PDF_COLORS.muted });
  text(`Xülasə: ${report.summary.headline}`, { size: 10.5, weight: 'bold' });

  heading('1. MAC Identity');
  kv('Tam MAC ünvanı', identity.mac);
  kv('Digər formatlar', `${identity.formats.hyphen} · ${identity.formats.dot} · ${identity.formats.plain}`);
  kv('OUI prefiksi', identity.oui);
  kv('İstehsalçı', identity.vendor || 'Naməlum (IEEE bazasında tapılmadı və ya tətbiq olunmur)');
  kv('Qeydiyyat növü', identity.registryLabel || 'Müəyyən edilmədi');
  kv('EUI-48 uyğunluğu', 'Bəli (48 bit)');
  kv('İlk / son bayt', `${identity.firstByte} / ${identity.lastByte}`);
  kv('IEEE ünvanı', identity.ieeeAddress ? `${identity.ieeeAddress}${identity.ieeeCountry ? `, ${identity.ieeeCountry}` : ''}` : '—');

  heading('2. Hardware Analysis');
  kv('Binary (48 bit)', hardware.binaryBytes.join(' '));
  kv('Hexadecimal', hardware.formats.plain);
  kv('OUI hissəsi (24 bit)', `${hardware.oui}  (${hardware.ouiBinary})`);
  kv('NIC hissəsi (24 bit)', `${hardware.nic}  (${hardware.nicBinary})`);
  kv('I/G bit', `${hardware.igBit} → ${hardware.castLabel}`);
  kv('U/L bit', `${hardware.ulBit} → ${hardware.administrationLabel}`);
  kv('IPv6 link-local (EUI-64)', hardware.ipv6.linkLocal);
  kv('Xüsusi ünvan', hardware.special.length ? hardware.special.map((s) => s.name).join('; ') : 'Yoxdur');

  heading('3. Manufacturer Intelligence');
  kv('İstehsalçı', manufacturer.name || 'Naməlum');
  kv('Qeydiyyat', manufacturer.registry ? `${manufacturer.registry} (${manufacturer.prefixBits} bit), prefiks ${manufacturer.prefix}` : '—');
  kv('Ünvan', manufacturer.address || '—');
  kv('Ölkə', manufacturer.country || '—');
  kv('İstehsalçının OUI sayı', manufacturer.found ? String(manufacturer.relatedCount) : '—');
  kv('Baza tarixi', manufacturer.snapshotDate || '—');
  if (manufacturer.note) kv('Qeyd', manufacturer.note);

  heading('4. Security Analysis');
  report.security.forEach((c) => {
    ensure(46);
    font(10, 'bold');
    ctx.fillStyle = PDF_COLORS[c.severity] || PDF_COLORS.ink;
    ctx.textBaseline = 'top';
    ctx.fillText(`[${c.label}] ${c.title}`, MARGIN, y);
    y += 14;
    text(`Nəticə: ${c.result}`, { size: 9.5, indent: 10, gap: 1 });
    text(`İzah: ${c.explanation}`, { size: 9, indent: 10, gap: 1, color: PDF_COLORS.muted });
    text(`Səbəb: ${c.reason}`, { size: 9, indent: 10, gap: 6, color: PDF_COLORS.muted });
  });
  text('Qeyd: bu yoxlamalar yalnız ünvanın və təqdim olunmuş məlumatların xüsusiyyətlərini göstərir; sübut olunmamış risklər real təhlükə kimi təqdim edilmir.', { size: 8.5, color: PDF_COLORS.muted });

  heading('5. Network Information');
  kv('Məlumat mənbəyi', network.source.label);
  kv('Bu MAC-ın IP ünvanları', network.ips.length ? network.ips.join(', ') : 'Daxil edilmiş məlumatlarda tapılmadı');
  kv('Switch portları', network.ports.length ? network.ports.join(', ') : 'Daxil edilmiş məlumatlarda tapılmadı');
  network.relatedAnomalies.forEach((a) => kv(a.title, a.detail));

  heading('6. Məlumat mənbələri');
  report.sources.forEach((s) => kv(s.name, s.detail));

  // Səhifə nömrələri
  pages.forEach((p, i) => {
    const c = p.getContext('2d');
    c.font = '8px Arial, sans-serif';
    c.fillStyle = PDF_COLORS.muted;
    c.textBaseline = 'top';
    c.fillText(`MAC Address Toolkit · ${identity.mac}`, MARGIN, PAGE_H - 28);
    c.fillText(`${i + 1} / ${pages.length}`, PAGE_W - MARGIN - 24, PAGE_H - 28);
  });
  return pages;
}

const enc = new TextEncoder();

/** JPEG şəkilləri olan səhifələrdən PDF yığır. pages: [{ jpeg: Uint8Array, width, height }] */
export function assemblePdf(pages, { title = 'MAC Report' } = {}) {
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (data) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const obj = (id, writer) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    writer();
    push('\nendobj\n');
  };

  const n = pages.length;
  // Obyekt nömrələri: 1 Catalog, 2 Pages, 3 Info, sonra hər səhifə üçün 3 obyekt (Page, Content, Image)
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  const asciiTitle = title.replace(/[^\x20-\x7E]/g, '?').replace(/[()\\]/g, '');
  obj(3, () => push(`<< /Title (${asciiTitle}) /Producer (MAC Address Toolkit) >>`));

  pages.forEach((p, i) => {
    const pageId = 4 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    obj(pageId, () =>
      push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`),
    );
    const content = `q ${PAGE_W} 0 0 ${PAGE_H} 0 0 cm /Im0 Do Q`;
    obj(contentId, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    obj(imageId, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
      push(p.jpeg);
      push('\nendstream');
    });
  });

  const total = 4 + n * 3;
  const xrefStart = length;
  let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  const out = new Uint8Array(length);
  let pos = 0;
  chunks.forEach((c) => {
    out.set(c, pos);
    pos += c.length;
  });
  return out;
}

const canvasToJpeg = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) return reject(new Error('PDF səhifəsi yaradıla bilmədi.'));
        resolve({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
      },
      'image/jpeg',
      0.92,
    );
  });

export async function exportPdf(report) {
  const canvases = renderReportPages(report);
  const pages = await Promise.all(canvases.map(canvasToJpeg));
  const bytes = assemblePdf(pages, { title: `MAC Report ${report.identity.mac}` });
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `mac-report-${safeName(report.identity.mac)}.pdf`);
}
