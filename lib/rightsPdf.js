"use client";
// Round 633 — draws the filled "Khai báo bản quyền ca khúc mới" form on a canvas (same layout as the hand-out mock-up)
// and turns it into a one-page PDF. sigCanvas: the signature pad canvas (or null).
import { jpegToPdf, jpegsToPdf } from "./pdfImage";
import { renderTrackPages } from "./rightsTrackPages";
import { wrapRich } from "./releaseInfoPdf";
import { RIGHTS, rsub, PDF_MW, PDF_MH, PDF_MH_HOLDER, AUDIT_H } from "./rightsForm";

import { L, setPdfShort } from "./i18n";
const OR = "#f26a0f", OR_DK = "#c2410c";
const OUT_W = 1240;   // drawn in mock-up coordinates, scaled to 1240 px wide

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(c, text, maxW) { let t = String(text || ""); if (c.measureText(t).width <= maxW) return t; while (t.length > 1 && c.measureText(t + "…").width > maxW) t = t.slice(0, -1); return t + "…"; }
function wrap(c, text, maxW) { const words = String(text).split(/\s+/); const lines = []; let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }

export async function renderRightsCanvas(d, sigCanvas, family, audit) {
  const fam = family || "Arial, sans-serif";
  try { await Promise.all(["400", "600", "700", "800"].map((w) => document.fonts.load(`${w} 24px ${fam}`, "Khai báo bản quyền"))); } catch (e) { /* fall back to whatever is loaded */ }
  // Round 649 — long answers (platform list, term) wrap onto their OWN row under the tick boxes instead of running past the edge; the page grows by what it needs
  const tmp = document.createElement("canvas").getContext("2d"); tmp.font = `600 24px ${fam}`;
  const platLines = d.platforms === "some" && d.platforms_note ? wrap(tmp, d.platforms_note, 1300).slice(0, 3) : [];
  const termLines = d.term === "limited" && d.term_note ? wrap(tmp, L("Thời hạn: ") + d.term_note, 1300).slice(0, 3) : [];
  const shiftP = platLines.length ? platLines.length * 34 + 10 : 0, shiftT = termLines.length ? termLines.length * 34 + 10 : 0, S = shiftP + shiftT;
  // Round 731 — the proof link line: long URLs are broken to fit (never clipped), each URL piece becomes a clickable link; extra rows grow the page
  tmp.font = `600 24px ${fam}`;
  const proofLines = d.proof ? wrapRich(tmp, L("Minh chứng quyền được cấp phép: ") + d.proof, 1475).slice(0, 6) : [];
  const P = Math.max(0, proofLines.length - 2) * 32;
  const MW = PDF_MW, BASE_H = (d.holder_name ? PDF_MH_HOLDER : PDF_MH) + S + P, MH = BASE_H + (audit ? AUDIT_H : 0);
  const canvas = document.createElement("canvas");
  canvas.width = OUT_W; canvas.height = Math.round((OUT_W * MH) / MW);
  const c = canvas.getContext("2d");
  c.scale(OUT_W / MW, OUT_W / MW);
  const pdfLinks = [];   // clickable rectangles in CANVAS pixels (the PDF is one picture; links sit on top of it)
  const F = (w, s) => `${w} ${s}px ${fam}`;
  c.fillStyle = "#fafafa"; c.fillRect(0, 0, MW, MH);
  c.textBaseline = "alphabetic";
  c.fillStyle = "#111"; c.font = F(800, 28); c.textAlign = "left"; c.fillText("VIEENT", 92, 100);
  c.fillStyle = "#555"; c.font = F(600, 24); c.textAlign = "right"; c.fillText(L("Hướng dẫn khai báo bản quyền · Ca khúc mới"), 1567, 100);
  c.textAlign = "left";
  c.fillStyle = OR; rr(c, 92, 131, 275, 56, 28); c.fill();
  c.fillStyle = "#fff"; c.font = F(800, 26); c.fillText(L("FORM KHAI BÁO"), 115, 168);
  c.fillStyle = "#111"; c.font = F(800, 70); c.fillText(L("Khai báo bản quyền ca khúc mới"), 92, 265);
  c.fillStyle = "#555"; c.font = F(400, 32); c.fillText(fit(c, L("Sản phẩm: {0} — {1}{2}", d.song_title || "—", d.performer || "—", d.release_date ? L("  ·  Ngày phát hành: ") + String(d.release_date).split("-").reverse().join("/") : ""), 1475), 92, 325);

  const card = (y, h, n, title) => {
    c.fillStyle = "#fff"; c.strokeStyle = "#ececec"; c.lineWidth = 2; rr(c, 92, y, 1475, h, 28); c.fill(); c.stroke();
    c.fillStyle = "#fdeadd"; c.beginPath(); c.arc(155, y + 54, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = OR_DK; c.font = F(800, 24); c.textAlign = "center"; c.fillText(String(n), 155, y + 63); c.textAlign = "left";
    c.fillStyle = "#111"; c.font = F(700, 36); c.fillText(title, 200, y + 68);
  };
  const box = (x, y, w, h, label, sub, on) => {
    c.fillStyle = "#fff"; c.strokeStyle = "#f5d9c3"; c.lineWidth = 2; rr(c, x, y, w, h, 12); c.fill(); c.stroke();
    const cy = sub ? y + h / 2 : y + h / 2;
    c.strokeStyle = on ? OR : "#666"; c.lineWidth = 2.5; c.fillStyle = on ? OR : "#fff"; rr(c, x + 22, cy - 12, 24, 24, 5); c.fill(); c.stroke();
    if (on) { c.strokeStyle = "#fff"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + 27, cy); c.lineTo(x + 32.5, cy + 6); c.lineTo(x + 42, cy - 6); c.stroke(); }
    c.fillStyle = "#222"; c.font = F(700, 28);
    if (sub) { c.fillText(label, x + 64, y + 38); c.fillStyle = "#666"; c.font = F(400, 24); c.fillText(sub, x + 64, y + 70); }
    else c.fillText(label, x + 64, cy + 10);
  };

  // 1. metadata
  card(367, 412, 1, L("Thông tin metadata"));
  const rows = [[L("Tên bài hát:"), d.song_title], [L("Sáng tác:"), d.composer], [L("Trình bày:"), d.performer], ["Producer:", d.producer], ["Mixer:", d.mixer]];
  rows.forEach(([k, v], i) => {
    const y = 497 + i * 60;
    c.fillStyle = "#222"; c.font = F(700, 28); c.fillText(k, 131, y);
    c.fillStyle = OR_DK; c.font = F(700, 30); c.fillText(fit(c, v, 1130), 379, y - 6);
    c.strokeStyle = "#999"; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(379, y + 8); c.lineTo(1528, y + 8); c.stroke(); c.setLineDash([]);
  });

  // 2. rights
  card(805, 947 + S, 2, L("Xác nhận quyền"));
  c.fillStyle = "#fdf1e8"; c.strokeStyle = "#f5d9c3"; c.lineWidth = 2; rr(c, 130, 907, 1399, 814 + S, 22); c.fill(); c.stroke();
  c.fillStyle = "#222"; c.font = F(400, 30); c.fillText(L("Tôi cam kết có "), 157, 960);
  let x = 157 + c.measureText(L("Tôi cam kết có ")).width; c.font = F(800, 30); c.fillText(L("đầy đủ 3 quyền"), x, 960);
  x += c.measureText(L("đầy đủ 3 quyền")).width; c.font = F(400, 30); c.fillText(L(" để phát hành ca khúc này, gồm:"), x, 960);
  c.font = F(700, 30); c.fillText(L("Các quyền tôi sở hữu:"), 157, 1018);
  RIGHTS.forEach((r, i) => box(157 + i * 453, 1039, 439, 88, r.vi, rsub(r), !!d.owned?.[r.key]));
  c.fillStyle = "#222"; c.font = F(700, 30); c.fillText(L("Các quyền được cấp phép sử dụng bởi chủ sở hữu quyền:"), 157, 1172);
  RIGHTS.forEach((r, i) => box(157 + i * 453, 1193, 439, 88, r.vi, rsub(r), !!d.licensed?.[r.key]));
  // Thời hạn (valid until) under each licensed right, then everything below shifts down 44px
  const fd = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
  RIGHTS.forEach((r, i) => {
    if (!d.licensed?.[r.key] || !d.licensed_until?.[r.key]) return;   // per-right expiry is hidden on the form now; printed only if a value exists
    c.fillStyle = OR_DK; c.font = F(700, 26); c.fillText(L("Thời hạn: {0}", fd(d.licensed_until[r.key])), 157 + i * 453 + 22, 1313);
  });
  c.save(); c.translate(0, 44);
  c.fillStyle = "#fde3d3"; c.strokeStyle = "#f2b58e"; rr(c, 157, 1300, 1345, 108, 12); c.fill(); c.stroke();
  c.fillStyle = "#b0390b"; c.font = F(700, 27);
  wrap(c, L("Đối với các quyền được cấp phép, vui lòng gửi kèm xác nhận từ chủ sở hữu: ảnh chụp màn hình tin nhắn / email hoặc hợp đồng."), 1300).slice(0, 2).forEach((l, i) => c.fillText(l, 180, 1343 + i * 36));
  c.fillStyle = "#222"; c.font = F(700, 30); c.fillText(L("Nền tảng được cấp phép:"), 157, 1455);
  const bw = (label) => { c.font = F(700, 28); return Math.ceil(64 + c.measureText(label).width + 30); };   // Round 731: box = tick + the text's own width (was fixed, text ran out of it)
  const wAll = bw(L("Tất cả các nền tảng")), wSome = bw(L("Một số nền tảng theo thỏa thuận"));
  box(157, 1475, wAll, 52, L("Tất cả các nền tảng"), null, d.platforms === "all");
  box(157 + wAll + 14, 1475, wSome, 52, L("Một số nền tảng theo thỏa thuận"), null, d.platforms === "some");
  if (platLines.length) { c.fillStyle = OR_DK; c.font = F(600, 24); platLines.forEach((l, i) => c.fillText(l, 157, 1527 + 36 + i * 34)); }
  c.translate(0, shiftP);
  c.fillStyle = "#222"; c.font = F(700, 30); c.fillText(L("Thời hạn đăng tải bản ghi:"), 157, 1575);
  const wPerp = bw(L("Vĩnh viễn")), wLim = bw(L("Có thời hạn"));
  box(157, 1596, wPerp, 52, L("Vĩnh viễn"), null, d.term === "perpetual");
  box(157 + wPerp + 14, 1596, wLim, 52, L("Có thời hạn"), null, d.term === "limited");
  if (termLines.length) { c.fillStyle = OR_DK; c.font = F(600, 24); termLines.forEach((l, i) => c.fillText(l, 157, 1648 + 36 + i * 34)); }
  c.translate(0, shiftT);

  // 3. signature
  card(1736, 360, 3, L("Thông tin người gửi"));   // Round 725: no signature pad any more — name / email / role / date only (the audit record stays in the system)
  const when = (d.sent_at ? new Date(d.sent_at) : new Date()).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  [[L("Người gửi:"), d.signer_name], [L("Chức vụ:"), d.signer_role], ["Email:", d.contact_email], [L("Ngày gửi:"), when]].forEach(([k, v], i) => {
    const y = 1850 + i * 58;
    c.fillStyle = "#222"; c.font = F(700, 28); c.fillText(k, 131, y);
    c.fillStyle = OR_DK; c.font = F(700, 30); c.fillText(fit(c, v || "—", 1130), 379, y - 6);
    c.strokeStyle = "#999"; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(379, y + 8); c.lineTo(1528, y + 8); c.stroke(); c.setLineDash([]);
  });

  c.fillStyle = "#222"; c.fillRect(92, 2121, 1475, 2);
  c.fillStyle = OR_DK; c.font = F(800, 30); c.fillText(L("Lưu ý:"), 92, 2178);
  x = 92 + c.measureText(L("Lưu ý: ")).width; c.fillStyle = "#111"; c.font = F(700, 30); c.fillText(L("Thiếu xác nhận nào, bài hát sẽ chưa được phát hành."), x, 2178);
  if (proofLines.length) {
    const k = OUT_W / MW, dy = 44 + S;   // canvas is scaled by k; this block sits under translate(0, 44 + shiftP + shiftT)
    c.font = F(600, 24); const sp = c.measureText(" ").width;
    proofLines.forEach((tokens, i) => {
      let cx = 92; const by = 2230 + i * 32;
      tokens.forEach((tk, ti) => {
        if (ti) cx += sp;
        c.font = F(600, 24); const tw = c.measureText(tk.t).width;
        c.fillStyle = tk.url ? "#1d4ed8" : "#444"; c.fillText(tk.t, cx, by);
        if (tk.url) { c.fillRect(cx, by + 4, tw, 2); pdfLinks.push({ x: cx * k, y: (by - 24 + dy) * k, w: tw * k, h: 34 * k, url: tk.url }); }
        cx += tw;
      });
    });
  }
  c.restore();
  c.save(); c.translate(0, S + P);
  if (d.holder_name) {   // right holder confirms here: the Dropbox Sign signature field is placed on the dashed box
    c.fillStyle = "#fff"; c.strokeStyle = "#ececec"; c.lineWidth = 2; rr(c, 92, 2352, 1475, 190, 22); c.fill(); c.stroke();
    c.fillStyle = "#111"; c.font = F(800, 30); c.fillText(L("Chủ sở hữu quyền xác nhận điện tử"), 130, 2402);
    c.fillStyle = OR_DK; c.font = F(700, 28); c.fillText(fit(c, d.holder_name + (d.holder_email ? "  ·  " + d.holder_email : ""), 540), 130, 2450);
    c.fillStyle = "#666"; c.font = F(600, 22); c.fillText(L("Bằng chứng xác nhận lưu trên hệ thống VIEENT."), 130, 2492);
  }
  c.restore();
  if (audit) {   // Round 649: Dropbox-Sign-style audit trail (Title / Document ID / Status + Document history with date, UTC time, who, IP)
    const y0 = BASE_H + 10, bh = AUDIT_H - 40;
    c.fillStyle = "#fff"; c.strokeStyle = "#cfd8e6"; c.lineWidth = 2; rr(c, 92, y0, 1475, bh, 22); c.fill(); c.stroke();
    c.fillStyle = "#111"; c.font = F(800, 34); c.textAlign = "left"; c.fillText("VIEENT", 130, y0 + 62);
    c.fillStyle = "#1f3a68"; c.font = F(600, 34); c.textAlign = "right"; c.fillText("Audit trail", 1530, y0 + 62); c.textAlign = "left";
    c.fillStyle = "#ccc"; c.fillRect(130, y0 + 84, 1400, 2);
    const slug = String(d.song_title || "ca-khuc").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40);
    const meta = [[L("Tiêu đề"), L("[VIEENT] Khai báo bản quyền - {0}", d.song_title)], [L("Tên file"), `Khai-bao-ban-quyen-${slug}.pdf`], [L("Mã văn bản"), audit.form_hash], [L("Định dạng ngày"), "DD / MM / YYYY"], [L("Trạng thái"), audit.unverified ? L("Đã ký") : L("Đã ký & xác minh")]];
    meta.forEach(([k, v], i) => {
      const y = y0 + 132 + i * 46;
      c.fillStyle = "#111"; c.font = F(700, 25); c.fillText(k, 130, y);
      if (k === L("Trạng thái")) { c.fillStyle = "#8bb32d"; c.beginPath(); c.arc(497, y - 8, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = "#222"; c.font = F(500, 27); c.fillText(v, 515, y); }
      else { c.fillStyle = "#222"; c.font = F(500, 27); c.fillText(fit(c, v, 1030), 480, y); }
    });
    const yh = y0 + 132 + meta.length * 46 + 8;
    c.fillStyle = "#ccc"; c.fillRect(130, yh, 1400, 2);
    c.fillStyle = "#444"; c.font = F(500, 36); c.fillText(L("Lịch sử văn bản (Document history)"), 130, yh + 64);
    const utc = (iso) => { const t = new Date(iso); const p = (n) => String(n).padStart(2, "0"); return [`${p(t.getUTCDate())} / ${p(t.getUTCMonth() + 1)} / ${t.getUTCFullYear()}`, `${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())} UTC`]; };
    const place = [audit.city, audit.region, audit.country].filter(Boolean).join(", ") || L("không xác định");
    const events = [];
    if (audit.viewed_at) events.push({ k: "view", label: L("ĐÃ MỞ"), at: audit.viewed_at, lines: [L("Mở form khai báo bản quyền"), `IP: ${audit.viewed_ip || "?"}`] });
    if (audit.sent_at) events.push({ k: "sent", label: L("ĐÃ GỬI MÃ"), at: audit.sent_at, lines: [L("Gửi mã xác nhận 6 số tới {0}", audit.email), `IP: ${audit.sent_ip || "?"}`] });
    events.push({ k: "sign", label: L("ĐÃ KÝ"), at: audit.verified_at, lines: [audit.unverified ? L("Ký bởi {0} ({1} — email do người ký tự nhập, chưa xác minh bằng mã)", d.signer_name, audit.email) : L("Xác nhận mã & ký bởi {0} ({1})", d.signer_name, audit.email), L("IP: {0}  ·  Vị trí gần đúng (theo IP): {1}", audit.ip, place), L("Thiết bị: {0} · {1} · {2}", audit.device, audit.os, audit.browser), L("Múi giờ máy: {0}  ·  Màn hình: {1}", audit.client?.tz || "?", audit.client?.screen || "?"), L("Đã đồng ý cho VIEENT ghi nhận các thông tin trên, chỉ nhằm xác định người khai báo.")] });
    let y = yh + 120;
    events.forEach((ev) => {
      const cx = 190, cy = y + 16;
      c.strokeStyle = "#555"; c.fillStyle = "#555"; c.lineWidth = 3; c.lineCap = "round";
      if (ev.k === "view") { c.beginPath(); c.ellipse(cx, cy, 26, 15, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(cx, cy, 7, 0, Math.PI * 2); c.stroke(); }
      else if (ev.k === "sent") { c.beginPath(); c.arc(cx, cy, 24, Math.PI * 0.15, Math.PI * 1.65); c.stroke(); c.beginPath(); c.moveTo(cx + 10, cy - 30); c.lineTo(cx + 22, cy - 18); c.lineTo(cx + 6, cy - 14); c.stroke(); }
      else { c.beginPath(); c.moveTo(cx - 28, cy + 10); c.bezierCurveTo(cx - 14, cy - 28, cx - 4, cy + 22, cx + 6, cy - 2); c.lineTo(cx + 26, cy - 16); c.stroke(); c.beginPath(); c.moveTo(cx - 30, cy + 22); c.lineTo(cx + 14, cy + 22); c.stroke(); }
      c.fillStyle = "#555"; c.font = F(600, 19); c.textAlign = "center"; c.fillText(ev.label, cx, cy + 56); c.textAlign = "left";
      const [dt, tm] = utc(ev.at);
      c.fillStyle = "#111"; c.font = F(800, 29); c.fillText(dt, 330, y + 22);
      c.fillStyle = "#333"; c.font = F(500, 27); c.fillText(tm, 330, y + 62);
      c.fillStyle = "#222"; c.font = F(500, 26);
      ev.lines.forEach((t, i) => c.fillText(fit(c, t, 900), 630, y + 22 + i * 38));
      y += Math.max(130, ev.lines.length * 38 + 50);
    });
  }
  canvas.pdfLinks = pdfLinks;
  return canvas;
}

export async function buildRightsPdf(d, sigCanvas, family, audit, trackPages) {   // trackPages (demo): { product, tracks } -> extra pages, one frame per product with a card per track
  setPdfShort(true);   // Round 737: fixed layout - in bilingual mode only short labels get both languages
  let canvas;
  try { canvas = await renderRightsCanvas(d, sigCanvas, family, audit); } finally { setPdfShort(false); }
  const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.9));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (trackPages && (trackPages.tracks || []).length) {
    const extra = await renderTrackPages(d, trackPages.product, trackPages.tracks, family);
    const out = [{ bytes, w: canvas.width, h: canvas.height, links: canvas.pdfLinks || [] }];
    for (const cv of extra) { const bl = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.85)); out.push({ bytes: new Uint8Array(await bl.arrayBuffer()), w: cv.width, h: cv.height, links: [] }); }
    return jpegsToPdf(out);
  }
  return jpegToPdf(bytes, canvas.width, canvas.height, canvas.pdfLinks || []);
}
