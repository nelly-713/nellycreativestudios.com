// Gift credit certificate as a one-page PDF (7 x 5 in), built without any libraries.
// Uses the standard PDF fonts (Times and Helvetica), so nothing needs to be embedded.
const W = {"Times-Roman": [250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444, 921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500, 333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541, 761, 500, 500, 333, 500, 444, 1000, 500, 500, 333, 1000, 556, 333, 889, 500, 611, 500, 500, 333, 333, 444, 444, 350, 500, 1000, 333, 980, 389, 333, 722, 500, 444, 722, 250, 333, 500, 500, 500, 500, 200, 500, 333, 760, 276, 500, 564, 333, 760, 333, 400, 564, 300, 300, 333, 500, 453, 250, 333, 300, 310, 500, 750, 750, 750, 444, 722, 722, 722, 722, 722, 722, 889, 667, 611, 611, 611, 611, 333, 333, 333, 333, 722, 722, 722, 722, 722, 722, 722, 564, 722, 722, 722, 722, 722, 722, 556, 500, 444, 444, 444, 444, 444, 444, 667, 444, 444, 444, 444, 444, 278, 278, 278, 278, 500, 500, 500, 500, 500, 500, 500, 564, 500, 500, 500, 500, 500, 500, 500, 500], "Times-Italic": [250, 333, 420, 500, 500, 833, 778, 214, 333, 333, 500, 675, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 675, 675, 675, 500, 920, 611, 611, 667, 722, 611, 611, 722, 722, 333, 444, 667, 556, 833, 667, 722, 611, 722, 611, 500, 556, 722, 611, 833, 611, 556, 556, 389, 278, 389, 422, 500, 333, 500, 500, 444, 500, 444, 278, 500, 500, 278, 278, 444, 278, 722, 500, 500, 500, 500, 389, 389, 278, 500, 444, 667, 444, 444, 389, 400, 275, 400, 541, 761, 500, 500, 333, 500, 556, 889, 500, 500, 333, 1000, 500, 333, 944, 500, 556, 500, 500, 333, 333, 556, 556, 350, 500, 889, 333, 980, 389, 333, 667, 500, 389, 556, 250, 389, 500, 500, 500, 500, 275, 500, 333, 760, 276, 500, 675, 333, 760, 333, 400, 675, 300, 300, 333, 500, 523, 250, 333, 300, 310, 500, 750, 750, 750, 500, 611, 611, 611, 611, 611, 611, 889, 667, 611, 611, 611, 611, 333, 333, 333, 333, 722, 667, 722, 722, 722, 722, 722, 675, 722, 722, 722, 722, 722, 556, 611, 500, 500, 500, 500, 500, 500, 500, 667, 444, 444, 444, 444, 444, 278, 278, 278, 278, 500, 500, 500, 500, 500, 500, 500, 675, 500, 500, 500, 500, 500, 444, 500, 444], "Helvetica": [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761, 556, 500, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 500, 611, 500, 500, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 500, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500]};
const FONTS = { 'Times-Roman': 'F1', 'Times-Italic': 'F2', 'Helvetica': 'F3' };
const CP1252 = { 0x20AC:0x80,0x201A:0x82,0x0192:0x83,0x201E:0x84,0x2026:0x85,0x2020:0x86,0x2021:0x87,0x02C6:0x88,0x2030:0x89,0x0160:0x8A,0x2039:0x8B,0x0152:0x8C,0x017D:0x8E,0x2018:0x91,0x2019:0x92,0x201C:0x93,0x201D:0x94,0x2022:0x95,0x2013:0x96,0x2014:0x97,0x02DC:0x98,0x2122:0x99,0x0161:0x9A,0x203A:0x9B,0x0153:0x9C,0x017E:0x9E,0x0178:0x9F };

function enc(s) {           // unicode -> one byte per character (Windows-1252), unknowns become '?'
  let out = '';
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (c >= 32 && c < 127) out += ch;
    else if (c >= 0xA0 && c <= 0xFF) out += String.fromCharCode(c);
    else if (CP1252[c]) out += String.fromCharCode(CP1252[c]);
    else if (c === 10 || c === 13 || c === 9) out += ' ';
    else out += '?';
  }
  return out;
}
function width(s, font, size, track) {
  const e = enc(s); let w = 0;
  for (let i = 0; i < e.length; i++) { const c = e.charCodeAt(i); w += (W[font][c - 32] || 500); }
  return w / 1000 * size + (track || 0) * e.length;
}
function esc(s) { return enc(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
function wrap(text, font, size, maxW, maxLines) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (width(t, font, size) <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '\u2026'; }
  return lines;
}

export function giftCertificatePdf(g) {
  const PW = 504, PH = 360;                               // 7 x 5 in
  const NAVY = '0.106 0.165 0.290', GOLD = '0.722 0.588 0.180', GREY = '0.42 0.42 0.42';
  let c = '';
  const text = (s, font, size, y, color, track) => {
    const x = (PW - width(s, font, size, track)) / 2;
    c += `BT /${FONTS[font]} ${size} Tf ${track || 0} Tc ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${esc(s)}) Tj ET\n`;
  };
  // borders
  c += `${GOLD} RG 0.8 w 18 18 ${PW - 36} ${PH - 36} re S\n0.3 w 23 23 ${PW - 46} ${PH - 46} re S\n`;
  let y = PH - 54;
  text('NELLY CREATIVE STUDIOS', 'Helvetica', 7.5, y, GOLD, 2.2); y -= 34;
  text('Gift Credit', 'Times-Italic', 30, y, NAVY); y -= 42;
  text(g.amount, 'Times-Roman', 34, y, NAVY); y -= 30;
  if (g.to) { text('For ' + g.to, 'Times-Italic', 13, y, NAVY); y -= 17; }
  if (g.from) { text('From ' + g.from, 'Times-Italic', 11, y, NAVY); y -= 16; }
  if (g.message) {
    y -= 4;
    for (const line of wrap('\u201C' + g.message + '\u201D', 'Times-Italic', 10.5, 330, 4)) { text(line, 'Times-Italic', 10.5, y, GREY); y -= 13.5; }
  }
  // gold rule
  c += `${GOLD} RG 0.5 w ${PW / 2 - 30} 104 m ${PW / 2 + 30} 104 l S\n`;
  text('CODE   ' + g.code, 'Helvetica', 8.5, 88, NAVY, 1.6);
  text('Issued ' + g.issued, 'Helvetica', 6.5, 76, GREY, 0.4);
  text('Redeem toward any piece, ready to ship or bespoke: enter the code at checkout on', 'Helvetica', 6.3, 62, NAVY);
  text('nellycreativestudios.com, or bring it to an appointment in our Manhattan studio.', 'Helvetica', 6.3, 53, NAVY);
  const terms = 'Terms and conditions: no expiration date and no fees. Not redeemable for cash, except balances under $5 on request. ' +
                'Unused credits can be refunded within 7 days of purchase. Transferable. A lost certificate can be replaced: contact us with the code or the purchaser\u2019s name. Any unused balance stays on the code.';
  let ty = 41;
  for (const line of wrap(terms, 'Helvetica', 5, 420, 3)) { text(line, 'Helvetica', 5, ty, GREY); ty -= 6.5; }

  const objs = [];
  objs.push('<< /Type /Catalog /Pages 2 0 R >>');
  objs.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>`);
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>');
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objs.push(`<< /Length ${c.length} >>\nstream\n${c}endstream`);
  objs.push(`<< /Title (${esc('Gift Credit ' + g.code)}) /Author (Nelly Creative Studios) >>`);
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offs = [];
  objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;                                           // a "binary string": one character per byte
}

export function toBase64(binary) {
  if (typeof btoa === 'function') return btoa(binary);
  return Buffer.from(binary, 'latin1').toString('base64');
}

// NCS-XXXX-XXXX, derived from the Stripe payment, so the same payment always gives the same code
export async function giftCode(paymentId, index) {
  const data = new TextEncoder().encode('ncs-gift:' + paymentId + ':' + index);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = ''; for (let i = 0; i < 8; i++) s += A[h[i] % 32];
  return 'NCS-' + s.slice(0, 4) + '-' + s.slice(4);
}
