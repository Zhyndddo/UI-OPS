"use client";

import { useEffect, useMemo, useState } from "react";
import { chime } from "./tetSound";
import { WISHES } from "./tetWishes";
import S from "./TetLab.module.css";

// Round 903 — big bonsai mai / đào with 100 red packages, each hiding one wish (lib/tetWishes.js). Opened from the 🌳 button of the Tết lab (dev accounts only).
// The popup is see-through and closes ONLY with the X button (so a stray click does not lose the tree). Which packages were opened is kept in this browser only.
// Default colour = yellow mai; one button switches to pink đào. Blossoms are the three sticker flowers in public/tet.
const KEY = "tetBonsai2";   // { hist: [package ids ever opened], today: { d: "YYYY-MM-DD", id } }
const W = 900, H = 760;
const PACKS = 100;
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const img = (n, mai) => `/tet/tet-flower-${n}${mai ? "-mai" : ""}.webp`;
const DAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayText = (d = new Date()) => `${DAYS[d.getDay()]}, ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
const readSt = () => { try { const j = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; return { hist: Array.isArray(j.hist) ? j.hist : [], today: j.today || null }; } catch (e) { return { hist: [], today: null }; } };

// the wish card as a picture (share / download) — drawn on a canvas so nothing is uploaded anywhere
function wrapLines(ctx, text, maxW) {
  const out = []; let line = "";
  text.split(" ").forEach((w) => { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
  if (line) out.push(line);
  return out;
}
async function cardBlob(wish, mai) {
  const W2 = 1080, H2 = 1350;
  const c = document.createElement("canvas"); c.width = W2; c.height = H2;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(W2 / 2, 380, 60, W2 / 2, 520, 980); g.addColorStop(0, "#6e1233"); g.addColorStop(0.55, "#3a0a1c"); g.addColorStop(1, "#1f0610");
  x.fillStyle = g; x.fillRect(0, 0, W2, H2);
  for (let i = 0; i < 26; i++) { const r = ((i * 7919) % 100) / 100, q = ((i * 104729) % 100) / 100; x.fillStyle = `rgba(255,${180 + Math.round(q * 60)},${90 + Math.round(r * 60)},${0.05 + r * 0.1})`; x.beginPath(); x.arc(r * W2, q * H2, 18 + q * 60, 0, 6.283); x.fill(); }
  x.strokeStyle = "rgba(240,190,90,0.7)"; x.lineWidth = 3; x.beginPath(); x.roundRect(60, 60, W2 - 120, H2 - 120, 40); x.stroke();
  try { const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = img(2, mai); }); x.drawImage(im, W2 / 2 - 90, 130, 180, 180); } catch (e) { /* the picture still works without the blossom */ }
  x.textAlign = "center"; x.fillStyle = "#f1d9a8"; x.font = "italic 40px Georgia, 'Times New Roman', serif"; x.fillText(dayText(), W2 / 2, 400);
  x.fillStyle = "#fff4dc"; x.font = "bold 60px Georgia, 'Times New Roman', serif";
  const lines = wrapLines(x, wish, W2 - 260); const lh = 84; let y = 640 - ((lines.length - 1) * lh) / 2;
  lines.forEach((l) => { x.fillText(l, W2 / 2, y); y += lh; });
  x.strokeStyle = "rgba(240,190,90,0.5)"; x.beginPath(); x.moveTo(W2 / 2 - 90, y + 20); x.lineTo(W2 / 2 + 90, y + 20); x.stroke();
  x.fillStyle = "#e9c882"; x.font = "italic 34px Georgia, serif"; x.fillText("VIEENT · Xuân Đinh Mùi 2027", W2 / 2, H2 - 130);
  return new Promise((res) => c.toBlob(res, "image/png"));
}

// bokeh circles + falling blossoms behind the tree (fixed seed, pure css animation)
const BOKEH = Array.from({ length: 16 }, (_, i) => { const r = rng(40 + i); return { l: r() * 100, t: r() * 100, s: 26 + r() * 70, o: 0.1 + r() * 0.22, d: 6 + r() * 8, c: r() > 0.5 ? "255,190,110" : "255,120,140" }; });
const PETALS = Array.from({ length: 16 }, (_, i) => { const r = rng(90 + i); return { l: r() * 100, d: 7 + r() * 7, dl: -r() * 12, s: 8 + r() * 8 }; });
export function Lantern({ side, className, uid = "lg" }) {
  return (
    <svg className={className || `${S.bsLan} ${side === "r" ? S.bsLanR : S.bsLanL}`} viewBox="0 0 80 150" width="64" aria-hidden="true">
      <line x1="40" y1="0" x2="40" y2="26" stroke="#c9962f" strokeWidth="2" />
      <rect x="28" y="24" width="24" height="8" rx="2" fill="#d9a63a" />
      <ellipse cx="40" cy="70" rx="34" ry="40" fill="#c4161c" stroke="#8c0f14" strokeWidth="2" />
      <ellipse cx="40" cy="70" rx="17" ry="40" fill="none" stroke="#e8463f" strokeWidth="2" opacity="0.75" />
      <ellipse cx="40" cy="70" rx="34" ry="40" fill={`url(#${uid})`} opacity="0.4" />
      <rect x="28" y="108" width="24" height="8" rx="2" fill="#d9a63a" />
      <line x1="40" y1="116" x2="40" y2="146" stroke="#d9a63a" strokeWidth="3" /><path d="M32 146 L48 146 L44 128 L36 128 Z" fill="#c4161c" />
      <defs><radialGradient id={uid} cx="40%" cy="35%"><stop offset="0" stopColor="#ffd88a" /><stop offset="1" stopColor="#c4161c" stopOpacity="0" /></radialGradient></defs>
    </svg>
  );
}

// trunk and branches: [path, stroke width]
const WOOD = [
  ["M452 664 C440 610 395 585 415 530 C432 485 505 470 488 410 C475 365 430 350 440 300", 46],
  ["M418 540 C360 520 290 530 230 478", 19],
  ["M492 468 C560 458 640 466 702 418", 19],
  ["M470 396 C400 380 330 358 272 292", 16],
  ["M488 400 C550 370 612 330 662 262", 15],
  ["M440 300 C410 250 360 215 322 168", 14],
  ["M440 300 C470 240 520 200 562 146", 14],
  ["M440 300 C445 240 450 190 450 124", 12],
];
// leafy clouds: [cx, cy, rx, ry]
const BLOBS = [[225, 465, 120, 78], [705, 405, 120, 78], [268, 280, 120, 78], [662, 250, 120, 78], [322, 156, 108, 70], [566, 138, 108, 70], [450, 104, 100, 58]];

function build() {
  const r = rng(903);
  const inBlob = (b) => { for (let k = 0; k < 40; k++) { const a = r() * 6.283, d = Math.sqrt(r()); const x = b[0] + Math.cos(a) * b[2] * d, y = b[1] + Math.sin(a) * b[3] * d; if (y > 60 && y < 640) return [x, y]; } return [b[0], b[1]]; };
  const flowers = [];
  BLOBS.forEach((b, bi) => { for (let i = 0; i < 36; i++) { const [x, y] = inBlob(b); flowers.push({ x, y, n: ((i + bi) % 3) + 1, s: 22 + r() * 14, rot: r() * 80 - 40 }); } });
  // 100 packages: spread over the clouds (a few more in the big ones), with a minimum distance that relaxes if a cloud is full
  const pts = [];
  let minD = 36;
  for (let i = 0; i < PACKS; i++) {
    const b = BLOBS[i % BLOBS.length];
    let ok = null;
    for (let tries = 0; tries < 400 && !ok; tries++) {
      if (tries > 0 && tries % 120 === 0) minD -= 3;
      const [x, y] = inBlob(b);
      if (pts.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > minD * minD)) ok = { x, y };
    }
    pts.push(ok || { x: b[0] + (r() - 0.5) * b[2], y: b[1] + (r() - 0.5) * b[3] });
  }
  // fixed shuffle so a package always hides the same wish
  const order = WISHES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { flowers, packs: pts.map((p, i) => ({ ...p, wish: WISHES[order[i % order.length]], id: i, tilt: (r() - 0.5) * 14 })) };
}

export default function TetBonsai({ onClose }) {
  const { flowers, packs } = useMemo(build, []);
  const [mai, setMai] = useState(true);   // default colour: yellow mai
  const [st, setSt] = useState(readSt);
  const [cur, setCur] = useState(null);
  const [note, setNote] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const opened = st.hist;
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } }, [st]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const todayId = st.today && st.today.d === dayKey() ? st.today.id : null;
  // one package a day: today's stays readable, the others wait for tomorrow
  const open = (p) => {
    if (todayId !== null && todayId !== p.id) { setCur(null); setNote("Hôm nay bạn đã mở một bao lì xì rồi. Mai quay lại mở bao khác nhé."); return; }
    setNote(""); setCur(p); chime(0.35);
    if (todayId === null) setSt((o) => ({ hist: o.hist.includes(p.id) ? o.hist : [...o.hist, p.id], today: { d: dayKey(), id: p.id } }));
  };
  const tet = new Date(2027, 1, 6).getTime();   // mùng 1 Tết Đinh Mùi: 06/02/2027
  const left = Math.max(0, tet - now);
  const dd = Math.floor(left / 864e5), hh = String(Math.floor(left / 36e5) % 24).padStart(2, "0"), mm = String(Math.floor(left / 6e4) % 60).padStart(2, "0"), ss = String(Math.floor(left / 1e3) % 60).padStart(2, "0");
  const shareCard = async (dl) => {
    try {
      const blob = await cardBlob(cur.wish, mai);
      const file = new File([blob], "loi-chuc-tet.png", { type: "image/png" });
      if (!dl && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Lời chúc Tết" }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "loi-chuc-tet.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { /* user cancelled the share sheet */ }
  };
  return (
    <div className={S.bsBg} role="dialog" aria-label="Cây mai đào bonsai">
      {BOKEH.map((b, i) => <i key={`b${i}`} className={S.bsBokeh} style={{ left: `${b.l}%`, top: `${b.t}%`, width: b.s, height: b.s, background: `rgba(${b.c},${b.o})`, animationDuration: `${b.d}s` }} />)}
      {PETALS.map((q, i) => <i key={`q${i}`} className={S.bsPetal} style={{ left: `${q.l}%`, width: q.s, height: q.s, animationDuration: `${q.d}s`, animationDelay: `${q.dl}s` }} />)}
      <Lantern side="l" uid="lgL" /><Lantern side="r" uid="lgR" />
      <div className={S.bsPanel}>
        <button type="button" className={S.bsX} onClick={onClose} aria-label="Đóng cây bonsai" title="Đóng">✕</button>
        <div className={S.bsTop}>
          <b>🌳 Cây {mai ? "mai" : "đào"} · 100 bao lì xì</b>
          <span>Giữ một câu hỏi trong đầu, rồi chọn một bao lì xì.</span>
          <button type="button" className={S.bsSw} onClick={() => setMai((v) => !v)}>{mai ? "Đổi sang hoa đào 🌸" : "Đổi sang hoa mai 🌼"}</button>
          <small>Đã mở {opened.length}/{PACKS} · mỗi ngày một bao</small>
        </div>
        <svg className={S.bsSvg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cây bonsai">
          {/* pot */}
          <ellipse cx="450" cy="716" rx="170" ry="14" fill="rgba(0,0,0,0.25)" />
          <path d="M310 668 L590 668 L572 712 Q570 722 556 722 L344 722 Q330 722 328 712 Z" fill="#2f6f73" stroke="#1d4a4d" strokeWidth="3" />
          <rect x="302" y="656" width="296" height="16" rx="6" fill="#3b8a8e" stroke="#1d4a4d" strokeWidth="3" />
          <rect x="350" y="722" width="26" height="12" rx="3" fill="#1d4a4d" /><rect x="524" y="722" width="26" height="12" rx="3" fill="#1d4a4d" />
          <ellipse cx="450" cy="660" rx="140" ry="8" fill="#4a3220" />
          {/* wood */}
          {WOOD.map(([d, w], i) => <path key={`w${i}`} d={d} fill="none" stroke="#4a2f1b" strokeWidth={w} strokeLinecap="round" />)}
          {WOOD.map(([d, w], i) => <path key={`h${i}`} d={d} fill="none" stroke="#7a5233" strokeWidth={Math.max(2, w * 0.28)} strokeLinecap="round" opacity="0.7" transform="translate(-2 -2)" />)}
          {/* blossoms and a few leaves */}
          {flowers.map((f, i) => (
            <g key={`f${i}`} transform={`translate(${f.x} ${f.y})`}>
              {i % 5 === 0 && <path d="M0 0 C5 -7 14 -7 19 0 C14 7 5 7 0 0Z" fill="#5d9b3c" stroke="#3f7228" strokeWidth="0.7" transform={`rotate(${(i * 53) % 360})`} />}
              <image href={img(f.n, mai)} x={-f.s / 2} y={-f.s / 2} width={f.s} height={f.s} transform={`rotate(${f.rot})`} style={{ transition: "opacity 0.6s" }} />
            </g>
          ))}
          {/* the 100 red packages */}
          {packs.map((p) => {
            const done = opened.includes(p.id);
            return (
              <g key={p.id} transform={`translate(${p.x} ${p.y}) rotate(${p.tilt})`}>
              <g className={S.bsPack} data-done={done ? "1" : "0"} onClick={() => open(p)} role="button" aria-label={`Bao lì xì ${p.id + 1}`}>
                <title>{done ? "Đã mở — bấm để đọc lại" : "Bấm để mở"}</title>
                <line x1="0" y1="-14" x2="0" y2="-5" stroke="#8a5a2b" strokeWidth="1.2" />
                <rect x="-9" y="-5" width="18" height="26" rx="2.5" fill={done ? "#a9645b" : "#d62828"} stroke="#f0b323" strokeWidth="1.2" />
                <path d="M-9 -5 L0 6 L9 -5" fill="none" stroke="#f0b323" strokeWidth="1.1" />
                <circle cx="0" cy="8" r="2.6" fill="#f0b323" />
                <rect x="-14" y="-12" width="28" height="38" fill="transparent" />
              </g>
              </g>
            );
          })}
        </svg>
        {note && !cur && <div className={S.bsNote} role="status">{note}</div>}
        {cur && (
          <div className={S.bsCard} role="status">
            <small className={S.bsDate}>{dayText()}</small>
            <p>{cur.wish}</p>
            <small className={S.bsCount}>Tết Đinh Mùi còn {dd} ngày {hh}:{mm}:{ss}</small>
            <div className={S.bsBtns}>
              <button type="button" onClick={() => shareCard(false)}>Chia sẻ ảnh</button>
              <button type="button" onClick={() => shareCard(true)}>Tải về</button>
              <button type="button" onClick={() => setCur(null)}>Cất bao lì xì</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
