"use client";

import { useEffect, useMemo, useState } from "react";
import { chime } from "./tetSound";
import { WISHES } from "./tetWishes";
import S from "./TetLab.module.css";

// Round 903 — big bonsai mai / đào with 100 red packages, each hiding one wish (lib/tetWishes.js). Opened from the 🌳 button of the Tết lab (dev accounts only).
// The popup is see-through and closes ONLY with the X button (so a stray click does not lose the tree). Which packages were opened is kept in this browser only.
// Default colour = yellow mai; one button switches to pink đào. Blossoms are the three sticker flowers in public/tet.
const KEY = "tetBonsai1";
const W = 900, H = 760;
const PACKS = 100;
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const img = (n, mai) => `/tet/tet-flower-${n}${mai ? "-mai" : ""}.webp`;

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
  const [opened, setOpened] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } });
  const [cur, setCur] = useState(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(opened)); } catch (e) { /* ignore */ } }, [opened]);
  const open = (p) => { setCur(p); chime(0.35); setOpened((o) => (o.includes(p.id) ? o : [...o, p.id])); };
  return (
    <div className={S.bsBg} role="dialog" aria-label="Cây mai đào bonsai">
      <div className={S.bsPanel}>
        <button type="button" className={S.bsX} onClick={onClose} aria-label="Đóng cây bonsai" title="Đóng">✕</button>
        <div className={S.bsTop}>
          <b>🌳 Cây {mai ? "mai" : "đào"} · 100 bao lì xì</b>
          <span>Giữ một câu hỏi trong đầu, rồi chọn một bao lì xì.</span>
          <button type="button" className={S.bsSw} onClick={() => setMai((v) => !v)}>{mai ? "Đổi sang hoa đào 🌸" : "Đổi sang hoa mai 🌼"}</button>
          <small>Đã mở {opened.length}/{PACKS}</small>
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
        {cur && (
          <div className={S.bsCard} role="status">
            <div className={S.bsEnv}>🧧</div>
            <p>{cur.wish}</p>
            <button type="button" onClick={() => setCur(null)}>Cất bao lì xì</button>
          </div>
        )}
      </div>
    </div>
  );
}
