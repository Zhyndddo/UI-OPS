"use client";
// Round 696 — draws blocks (lib/releaseInfoDocs.js) onto A4-ratio canvas pages and turns them into one multi-page PDF (JPEG pages, same approach as the rights PDF).
import { jpegsToPdf } from "./pdfImage";

const OR = "#c2410c";
const W = 1240, H = 1754, M = 90;
// Round 766 — the look of the app's detail panel: cream panel with a soft border, orange section headings, tinted sub-headings, dotted rows with bold values
const PANEL = "#fdf3ea", PANEL_LINE = "#f1d9c6", BAR = "#f9e3d0", DOT = "#d9c3b0", ORG = "#e8620c";
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

function wrap(c, text, maxW) {
  const out = [];
  String(text).split("\n").forEach((para) => {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(""); return; }
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
    }
    if (cur) out.push(cur);
  });
  return out;
}

// Round 731 — wrapping that knows links: returns lines as token lists [{ t, url }]. A word wider than the line (a long URL) is broken into
// pieces that fit (it used to run off the right edge and get clipped); every piece of an http(s) word keeps the full URL so it can be clicked.
export function wrapRich(c, text, maxW) {
  const lines = [];
  const sp = c.measureText(" ").width;
  String(text).split("\n").forEach((para) => {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { lines.push([]); return; }
    let cur = [], curW = 0;
    const flush = () => { if (cur.length) lines.push(cur); cur = []; curW = 0; };
    for (const w of words) {
      const url = /^https?:\/\//i.test(w) ? w.replace(/[.,;:!?)\]]+$/, "") : "";
      const ww = c.measureText(w).width;
      if (ww > maxW) {
        flush();
        let piece = "";
        for (const ch of w) {
          if (piece && c.measureText(piece + ch).width > maxW) { lines.push([{ t: piece, url }]); piece = ch; } else piece += ch;
        }
        cur = [{ t: piece, url }]; curW = c.measureText(piece).width;
        continue;
      }
      const add = cur.length ? sp + ww : ww;
      if (cur.length && curW + add > maxW) { flush(); cur = [{ t: w, url }]; curW = ww; } else { cur.push({ t: w, url }); curW += add; }
    }
    flush();
  });
  return lines;
}

// Round 768: default = the page's own font (Be Vietnam Pro via next/font) so Vietnamese diacritics render the same as in the rights PDF; Arial only as a last resort
export async function buildInfoPdf(blocks, family = (typeof document !== "undefined" && getComputedStyle(document.body).fontFamily) || "Arial, sans-serif") {
  try { await Promise.all(["400", "600", "700", "800"].map((w) => document.fonts.load(`${w} 24px ${family}`, "Thông tin phát hành"))); } catch (e) { /* fall back */ }
  const pages = [];
  const linksByPage = [];
  let canvas, c, y;
  const newPage = () => {
    canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    c = canvas.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; c.textAlign = "left";
    c.fillStyle = ORG; c.font = `800 22px ${family}`; c.fillText("VIEENT", M, 56);
    rr(c, M - 34, 84, W - 2 * (M - 34), H - 84 - 54, 26); c.fillStyle = PANEL; c.fill(); c.lineWidth = 2; c.strokeStyle = PANEL_LINE; c.stroke();
    pages.push(canvas); linksByPage.push([]); y = M + 34;
  };
  const ensure = (h) => { if (y + h > H - M - 20) newPage(); };
  const F = (w, s) => `${w} ${s}px ${family}`;
  // draws one rich line at (x, baseY); link words are blue + underlined and recorded as clickable rectangles for this page
  const drawLine = (tokens, x, baseY, font, color) => {
    c.font = font; const sp = c.measureText(" ").width; let cx = x;
    tokens.forEach((tk, i) => {
      if (i) cx += sp;
      const w = c.measureText(tk.t).width;
      c.fillStyle = tk.url ? "#1d4ed8" : color; c.fillText(tk.t, cx, baseY);
      if (tk.url) { c.fillRect(cx, baseY + 4, w, 2); linksByPage[linksByPage.length - 1].push({ x: cx, y: baseY - 24, w, h: 34, url: tk.url }); }
      cx += w;
    });
    c.fillStyle = color;
  };
  newPage();
  for (const b of blocks) {
    if (b.t === "gap") { y += 14; continue; }
    if (b.t === "pagebreak") { newPage(); continue; }   // Round 874
    if (b.t === "title") { ensure(80); c.fillStyle = "#111"; c.font = F(800, 46); wrap(c, b.text, W - 2 * M).forEach((l) => { c.fillText(l, M, y + 40); y += 58; }); y += 6; continue; }
    if (b.t === "sub") { ensure(60); c.fillStyle = "#555"; c.font = F(600, 28); wrap(c, b.text, W - 2 * M).forEach((l) => { c.fillText(l, M, y + 28); y += 40; }); y += 12; continue; }
    if (b.t === "h1") { c.font = F(800, 27); const ls = wrap(c, String(b.text).toUpperCase(), W - 2 * M); ensure(60 + ls.length * 38); y += 22; c.fillStyle = ORG; ls.forEach((l) => { c.fillText(l, M, y + 28); y += 38; }); c.fillStyle = PANEL_LINE; c.fillRect(M, y + 4, W - 2 * M, 3); y += 20; continue; }
    if (b.t === "h2") { c.font = F(800, 25); const ls = wrap(c, String(b.text).toUpperCase(), W - 2 * M - 40); ensure(60 + ls.length * 34); y += 12; const bh = ls.length * 34 + 18; rr(c, M, y, W - 2 * M, bh, 12); c.fillStyle = BAR; c.fill(); c.fillStyle = ORG; ls.forEach((l, i) => c.fillText(l, M + 20, y + 34 + i * 34)); y += bh + 14; continue; }
    if (b.t === "kv") {
      c.font = F(700, 23); const kl = wrap(c, b.k, 300);
      c.font = F(700, 23); const vl = wrapRich(c, b.v, W - 2 * M - 330);
      const lines = Math.max(kl.length, vl.length);
      ensure(lines * 32 + 12);
      c.fillStyle = "#555"; c.font = F(400, 23); kl.forEach((l, i) => c.fillText(l, M, y + 24 + i * 32));
      c.fillStyle = "#111"; vl.forEach((l, i) => drawLine(l, M + 330, y + 24 + i * 32, F(700, 23), "#111"));
      c.save(); c.setLineDash([3, 6]); c.lineWidth = 2; c.strokeStyle = DOT; c.beginPath(); c.moveTo(M, y + lines * 32 + 8); c.lineTo(W - M, y + lines * 32 + 8); c.stroke(); c.restore();
      y += lines * 32 + 16; continue;
    }
    const bullet = b.t === "bullet";
    c.font = F(400, 23); const ls = wrapRich(c, b.text || "", W - 2 * M - (bullet ? 34 : 0));
    ls.forEach((l, i) => {
      ensure(34); c.fillStyle = "#111"; c.font = F(400, 23);
      if (bullet && i === 0) c.fillText("•", M + 8, y + 24);
      drawLine(l, M + (bullet ? 34 : 0), y + 24, F(400, 23), "#111"); y += l.length ? 32 : 18;
    });
    y += bullet ? 4 : 6;
  }
  const out = [];
  for (let pi = 0; pi < pages.length; pi++) {
    const cv = pages[pi];
    const blob = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.85));
    out.push({ bytes: new Uint8Array(await blob.arrayBuffer()), w: cv.width, h: cv.height, links: linksByPage[pi] });
  }
  return jpegsToPdf(out);
}
