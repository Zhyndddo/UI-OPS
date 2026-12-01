// Round 633 — smallest possible PDF writer: ONE page that is ONE JPEG (the filled form drawn on a canvas).
// jpegBytes: Uint8Array of a JPEG, w/h its pixel size. Page is 595pt wide, height follows the image ratio.
export function jpegToPdf(jpegBytes, w, h, links = []) {   // Round 731: links = [{ x, y, w, h, url }] in image pixels -> clickable URI annotations
  const pw = 595, ph = Math.round((595 * h) / w), sc = pw / w;
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let len = 0;
  const push = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); body(); push("\nendobj\n"); };
  const annots = links.length ? ` /Annots [${links.map((_, i) => `${6 + i} 0 R`).join(" ")}]` : "";
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R${annots} >>`));
  obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`); push(jpegBytes); push("\nendstream"); });
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(5, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  links.forEach((L, i) => {
    const uri = encodeURI(String(L.url)).replace(/([\\()])/g, "\\$1");
    const r = [L.x * sc, ph - (L.y + L.h) * sc, (L.x + L.w) * sc, ph - L.y * sc].map((v) => v.toFixed(2)).join(" ");
    obj(6 + i, () => push(`<< /Type /Annot /Subtype /Link /Rect [${r}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`));
  });
  const total = 6 + links.length;
  const xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({ length: total - 1 }, (_, k) => String(offsets[k + 1]).padStart(10, "0") + " 00000 n \n").join(""));
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len);
  let p = 0;
  for (const b of parts) { out.set(b, p); p += b.length; }
  return out;
}

// Round 696 — several pages, each ONE JPEG. pages: [{ bytes: Uint8Array, w, h, links?: [{ x, y, w, h, url }] }]. Every page is 595pt wide (A4 ratio pages -> 842pt tall).
// Round 731 — `links` (rectangles in the page image's own pixels) become clickable URI link annotations on top of the picture.
export function jpegsToPdf(pages) {
  const enc = new TextEncoder();
  const parts = []; const offsets = []; let len = 0;
  const push = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const n = pages.length;
  // objects: 1 catalog, 2 pages, then per page i: page = 3+3i, image = 4+3i, content = 5+3i; link annotations numbered after all pages
  let nextId = 3 + 3 * n;
  const annotIds = pages.map((pg) => (pg.links || []).map(() => nextId++));
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const obj = (k, body) => { offsets[k] = len; push(`${k} 0 obj\n`); body(); push("\nendobj\n"); };
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push(`<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}] /Count ${n} >>`));
  pages.forEach((pg, i) => {
    const pw = 595, ph = Math.round((595 * pg.h) / pg.w);
    const annots = annotIds[i].length ? ` /Annots [${annotIds[i].map((k) => `${k} 0 R`).join(" ")}]` : "";
    obj(3 + 3 * i, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${4 + 3 * i} 0 R >> >> /Contents ${5 + 3 * i} 0 R${annots} >>`));
    obj(4 + 3 * i, () => { push(`<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`); push(pg.bytes); push("\nendstream"); });
    const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(5 + 3 * i, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  });
  pages.forEach((pg, i) => {
    const pw = 595, ph = Math.round((595 * pg.h) / pg.w), sc = pw / pg.w;
    (pg.links || []).forEach((L, j) => {
      const uri = encodeURI(String(L.url)).replace(/([\\()])/g, "\\$1");
      const r = [L.x * sc, ph - (L.y + L.h) * sc, (L.x + L.w) * sc, ph - L.y * sc].map((v) => v.toFixed(2)).join(" ");
      obj(annotIds[i][j], () => push(`<< /Type /Annot /Subtype /Link /Rect [${r}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`));
    });
  });
  const total = nextId;
  const xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({ length: total - 1 }, (_, k) => String(offsets[k + 1]).padStart(10, "0") + " 00000 n \n").join(""));
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let q = 0;
  for (const b of parts) { out.set(b, q); q += b.length; }
  return out;
}
