"use client";
// Round 874 (demo) — extra pages of the rights declaration PDF for EP / Album: ONE frame for the product, and inside it one small card per track with the three rights ticked
// (a right the track did not tick itself uses the product's) plus who made it (artist, composer + lyricist, mixer, producer; blank = same as the product).
import { RIGHTS } from "./rightsForm";
import { L } from "./i18n";

const OR = "#f26a0f", OR_DK = "#c2410c";
const W = 1240, H = 1754, M = 70;
const PER_PAGE = 5;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(c, text, maxW) { let t = String(text || ""); if (c.measureText(t).width <= maxW) return t; while (t.length > 1 && c.measureText(t + "…").width > maxW) t = t.slice(0, -1); return t + "…"; }

// the right's state for one track: "owned" | "licensed" | "" (the track's own tick wins, else the product's)
export function trackRightState(d, t, key) {
  const r = (t && t.rights) || {};
  if (r.owned?.[key]) return "owned";
  if (r.licensed?.[key]) return "licensed";
  if (d.owned?.[key]) return "owned";
  if (d.licensed?.[key]) return "licensed";
  return "";
}
const ownTick = (t, key) => !!((t.rights || {}).owned?.[key] || (t.rights || {}).licensed?.[key]);

export async function renderTrackPages(d, product, rawTracks, family) {
  const fam = family || "Arial, sans-serif";
  try { await Promise.all(["400", "700", "800"].map((w) => document.fonts.load(`${w} 24px ${fam}`, "Khai báo"))); } catch (e) { /* use what is loaded */ }
  const tracks = (rawTracks || []).map((t) => (typeof t === "string" ? { title: t } : (t || {}))).filter((t) => String(t.title || "").trim());
  const pages = [];
  const p = product || {};
  const F = (w, s) => `${w} ${s}px ${fam}`;
  for (let from = 0; from < tracks.length; from += PER_PAGE) {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    c.fillStyle = "#fafafa"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; c.textAlign = "left";
    c.fillStyle = "#111"; c.font = F(800, 26); c.fillText("VIEENT", M, 80);
    c.fillStyle = "#555"; c.font = F(600, 21); c.textAlign = "right"; c.fillText(L("Quyền theo từng track"), W - M, 80); c.textAlign = "left";
    // the product frame
    const fx = M, fy = 110, fw = W - 2 * M, fh = H - fy - 90;
    c.fillStyle = "#fff"; c.strokeStyle = OR; c.lineWidth = 3; rr(c, fx, fy, fw, fh, 26); c.fill(); c.stroke();
    c.fillStyle = "#111"; c.font = F(800, 34); c.fillText(fit(c, d.song_title || "—", fw - 60), fx + 30, fy + 56);
    c.fillStyle = "#555"; c.font = F(600, 22); c.fillText(fit(c, `${d.performer || "—"}${p.release_type ? "  ·  " + p.release_type : ""}${tracks.length ? "  ·  " + L("{0} track", tracks.length) : ""}`, fw - 60), fx + 30, fy + 92);
    c.fillStyle = "#777"; c.font = F(500, 19); c.fillText(fit(c, L("Track nào không tick riêng thì dùng quyền của sản phẩm."), fw - 60), fx + 30, fy + 122);
    let y = fy + 146;
    const cardH = 262;
    tracks.slice(from, from + PER_PAGE).forEach((t, k) => {
      const n = from + k + 1, x = fx + 24, w = fw - 48;
      c.fillStyle = "#fdf7f2"; c.strokeStyle = "#f5d9c3"; c.lineWidth = 2; rr(c, x, y, w, cardH - 14, 18); c.fill(); c.stroke();
      c.fillStyle = "#fdeadd"; c.beginPath(); c.arc(x + 38, y + 40, 22, 0, Math.PI * 2); c.fill();
      c.fillStyle = OR_DK; c.font = F(800, 20); c.textAlign = "center"; c.fillText(String(n), x + 38, y + 47); c.textAlign = "left";
      c.fillStyle = "#111"; c.font = F(800, 28); c.fillText(fit(c, t.title, w - 110), x + 76, y + 48);
      // three rights
      const bw = (w - 40 - 2 * 14) / 3;
      RIGHTS.forEach((r, i) => {
        const st = trackRightState(d, t, r.key), bx = x + 20 + i * (bw + 14), by = y + 66;
        c.fillStyle = "#fff"; c.strokeStyle = st ? "#f5d9c3" : "#e3e3e3"; c.lineWidth = 2; rr(c, bx, by, bw, 62, 10); c.fill(); c.stroke();
        c.strokeStyle = st ? OR : "#999"; c.lineWidth = 2.5; c.fillStyle = st ? OR : "#fff"; rr(c, bx + 14, by + 19, 24, 24, 5); c.fill(); c.stroke();
        if (st) { c.strokeStyle = "#fff"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(bx + 19, by + 31); c.lineTo(bx + 24.5, by + 37); c.lineTo(bx + 34, by + 25); c.stroke(); }
        c.fillStyle = "#222"; c.font = F(700, 20); c.fillText(fit(c, r.vi, bw - 60), bx + 48, by + 27);
        c.fillStyle = st ? OR_DK : "#999"; c.font = F(600, 18);
        c.fillText(st === "owned" ? L("Quyền sở hữu") + (ownTick(t, r.key) ? "" : "  ·  " + L("như sản phẩm")) : st === "licensed" ? L("Quyền được cấp phép") + (ownTick(t, r.key) ? "" : "  ·  " + L("như sản phẩm")) : L("Chưa tick"), bx + 48, by + 52);
      });
      // people (blank = same as the product)
      const pick = (a, b, e) => String(a || "").trim() || String(b || "").trim() || e || "—";
      const lines = [
        `${L("Nghệ sĩ")}: ${pick(t.performer, d.performer)}${t.featuring ? "  ·  feat. " + t.featuring : ""}`,
        `${L("Sáng tác")}: ${pick(t.composer, d.composer)}   ${L("Lời")}: ${pick(t.lyricist, t.composer ? "" : p.lyricist, pick(t.composer, d.composer))}`,
        `Mixer: ${pick(t.mixer, d.mixer)}   Producer: ${pick(t.producer, d.producer)}`,
      ];
      c.fillStyle = "#333"; c.font = F(600, 21);
      lines.forEach((l, i) => c.fillText(fit(c, l, w - 60), x + 22, y + 156 + i * 32));
      y += cardH;
    });
    c.fillStyle = "#999"; c.font = F(500, 18); c.textAlign = "center"; c.fillText(L("Trang {0}/{1} — quyền theo track", pages.length + 1, Math.ceil(tracks.length / PER_PAGE)), W / 2, H - 40); c.textAlign = "left";
    pages.push(cv);
  }
  return pages;
}
