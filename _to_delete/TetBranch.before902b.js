"use client";

import { useEffect, useRef, useState } from "react";
import { whoosh } from "./tetSound";
import S from "./TetLab.module.css";

// Round 897 — a woven (two strands) branch runs along the line under the top bar (Round 902: the big tree is gone, two photo branches sit in the corners).
// Sticker blossoms hang from it. Click the branch or any petal → the tree swaps between yellow (mai) and pink (đào).
// Desktop only: the wind (a petal + letter sweep after N clicks) — the letter sticks to the branch; once read it unlocks a "pin" bud that fixes the colour.
export const NOTES = {
  dao: "Miền Bắc thì có hoa đào, gặp nhau phải có lời chào đầu tiên",
  mai: "Miền Nam thì có hoa mai, gặp nhau phải có một hai lời chào",
};
const PAL = {
  mai: { petal: "#ffd23f", edge: "#e0a800", core: "#d9480f", bud: "#f2b705", name: "mai" },
  dao: { petal: "#ff9db8", edge: "#e0527d", core: "#c2255c", bud: "#f07fa0", name: "đào" },
};
export function useGeo(desktop) {
  const [g, setG] = useState(null);
  useEffect(() => {
    const calc = () => {
      const cs = getComputedStyle(document.documentElement);
      const tb = parseFloat(cs.getPropertyValue("--topbar-height")) || 52, bb = parseFloat(cs.getPropertyValue("--bottombar-height")) || 46;
      const w = window.innerWidth, h = window.innerHeight;
      const x0 = desktop ? 262 : 14;
      // Round 902 — two photo branches: NORTH (đào, top-left, growing out from behind the sidebar) and SOUTH (mai, bottom-right, mirrored)
      const nw = desktop ? Math.max(260, Math.min(w * 0.3, 470)) : Math.max(150, Math.min(w * 0.5, 230));
      const sw = desktop ? Math.max(240, Math.min(w * 0.27, 430)) : Math.max(140, Math.min(w * 0.46, 210));
      const sh = sw * 0.6;
      setG({ w, h, tb, bb, x0, xt: w - (desktop ? 16 : 9), base: tb + 16, nw, nl: (desktop ? x0 : 0) - nw * 0.06, nt: tb - 2, sw, sl: w - sw, st: h - bb - 2 - sh });
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [desktop]);
  return g;
}

// ---- Round 902 — the photo branches (public/tet/tet-branch-*.webp, cut in two: wood = back layer UNDER the page text, hanging blossoms = front layer ABOVE the text;
// buttons and fields float above the front layer, see the data-tetbranch rule in globals.css). Hang points are in the picture's own 600 x 360 pixel space.
const HANG_A = [338, 93], HANG_B = [361, 162], HANG_D = [440, 103];
const SLOTS = [HANG_A, HANG_B];
const img = (name, mai) => `/tet/tet-${name}${mai ? "-mai" : ""}.webp`;
const hangPos = (g, color, [x, y]) => (color === "dao"
  ? { x: g.nl + (x * g.nw) / 600, y: g.nt + (y * g.nw) / 600 }
  : { x: g.sl + ((600 - x) * g.sw) / 600, y: g.st + (y * g.sw) / 600 });

// a sticker blossom (the three hand-drawn flowers) — pink or, for mai, the yellow copy
function Bloom({ n, x, y, size, mai, onClick, delay, title }) {
  return (
    <g transform={`translate(${x} ${y})`} onClick={onClick} style={{ cursor: "pointer" }}>
      <title>{title}</title>
      <g className={S.flower} style={{ animationDelay: `${delay}s` }}>
        <image href={img(`flower-${n}`, mai)} x={-size / 2} y={-size / 2} width={size} height={size} preserveAspectRatio="xMidYMid meet" transform={`rotate(${(n * 47) % 70 - 20})`} />
      </g>
      <circle r={size * 0.5} fill="transparent" />
    </g>
  );
}
function Leaf({ x, y, rot, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} style={{ pointerEvents: "none" }}>
      <path d="M0 0 C5 -7 14 -7 19 0 C14 7 5 7 0 0Z" fill="#5d9b3c" stroke="#3f7228" strokeWidth="0.7" />
      <path d="M1 0 L17 0" stroke="#3f7228" strokeWidth="0.6" />
    </g>
  );
}

function Envelope({ x, y, unread, onClick, sway, title }) {
  return (
    <g transform={`translate(${x} ${y})`} onClick={onClick} style={{ cursor: "pointer" }} className={unread ? S.unread : undefined}>
      <title>{title}</title>
      <line x1="0" y1="-14" x2="0" y2="0" stroke="#8a5a2b" strokeWidth="1" />
      <g className={sway ? S.sway : undefined}>
        <rect x="-13" y="0" width="26" height="17" rx="2" fill="#fff4d6" stroke="#d9a300" strokeWidth="1" />
        <path d="M-13 0 L0 10 L13 0" fill="none" stroke="#d9a300" strokeWidth="1" />
        <circle cx="0" cy="10" r="3.4" fill="#d62828" />
      </g>
      <rect x="-14" y="-2" width="28" height="22" fill="transparent" />
    </g>
  );
}

// ---- the wind: sweeping streaks + petals of the tree's colour + a letter that drops, rides the wind and sticks to the branch ----
function Wind({ color, w, h, anchor, onDone }) {
  const [ph, setPh] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    whoosh(0.28);
    const t1 = setTimeout(() => setPh(1), 60), t2 = setTimeout(() => setPh(2), 3000), t3 = setTimeout(() => done.current(), 4900);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);
  const pos = ph === 0 ? { left: w * 0.34, top: -70, transform: "rotate(-12deg) scale(1)", transition: "none" }
    : ph === 1 ? { left: w * 0.6, top: h * 0.46, transform: "rotate(24deg) scale(1.1)", transition: "left 2.9s ease-in-out, top 2.9s cubic-bezier(.3,.1,.5,1), transform 2.9s ease-in-out" }
    : { left: anchor.x - 13, top: anchor.y, transform: "rotate(0deg) scale(0.9)", transition: "left 1.8s ease-in-out, top 1.8s ease-in-out, transform 1.8s ease-in-out" };
  return (
    <div className={S.windLayer} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <span key={`l${i}`} className={S.windLine} style={{ top: `${8 + ((i * 11) % 82)}vh`, width: `${34 + ((i * 9) % 30)}vw`, animationDelay: `${i * 0.22}s` }} />)}
      {Array.from({ length: 38 }, (_, i) => <span key={`p${i}`} className={`${S.windPetal} ${color === "dao" ? S.pinkP : S.yellowP}`} style={{ top: `${4 + ((i * 17) % 88)}vh`, width: 14 + ((i * 5) % 14), height: 14 + ((i * 5) % 14), animationDelay: `${0.1 + (i % 12) * 0.25}s`, animationDuration: `${3.2 + ((i * 3) % 14) / 10}s`, "--dy": `${((i % 7) - 3) * 9}vh`, "--rot": `${(i % 2 ? 1 : -1) * (360 + i * 11)}deg` }} />)}
      <svg className={S.letter} style={pos} width="28" height="20" viewBox="-14 0 28 20"><rect x="-13" y="1" width="26" height="17" rx="2" fill="#fff4d6" stroke="#d9a300" /><path d="M-13 1 L0 11 L13 1" fill="none" stroke="#d9a300" /><circle cx="0" cy="11" r="3.4" fill="#d62828" /></svg>
    </div>
  );
}

export default function TetBranch({ desktop, color, pin, unlocked, letters, onToggle, onPin, onOpenLetter, wind, onWindDone }) {
  const g = useGeo(desktop);
  // the top bar takes the colour of the petals (TopBar.js reads --tet-bar)
  useEffect(() => { document.documentElement.style.setProperty("--tet-bar", PAL[color].petal); return () => document.documentElement.style.removeProperty("--tet-bar"); }, [color]);
  useEffect(() => { document.documentElement.setAttribute("data-tetbranch", "1"); return () => document.documentElement.removeAttribute("data-tetbranch"); }, []);
  // the red package of the merchant hangs from the SOUTH branch (TetBooth's .treePack reads these two)
  const pk = g ? hangPos(g, "mai", HANG_D) : null;
  const pkx = pk ? pk.x : null, pky = pk ? pk.y : null, gw = g ? g.w : 0;
  useEffect(() => {
    if (pkx == null) return undefined;
    const r = document.documentElement.style;
    r.setProperty("--tet-pk-right", `${Math.max(4, gw - pkx - 20)}px`); r.setProperty("--tet-pk-top", `${pky + 12}px`);
    return () => { r.removeProperty("--tet-pk-right"); r.removeProperty("--tet-pk-top"); };
  }, [pkx, pky, gw]);
  if (!g) return null;
  const { w, h, x0, xt, base } = g;
  const mai = color === "mai";
  const ay = (x, s) => base + s * 4.5 * Math.sin(x * 0.075);
  const strand = (s) => { let d = ""; for (let x = xt - 6; x >= x0; x -= 6) d += `${d ? "L" : "M"}${x} ${ay(x, s).toFixed(1)}`; return d; };
  const hit = (e) => { e.stopPropagation(); onToggle(); };
  // blossoms along the woven branch (the left part is left to the north branch)
  const slots = []; { let x = xt - 78, i = 0; const xmin = desktop ? x0 + g.nw * 0.8 : x0 + 24; while (x > xmin) { slots.push({ x, i }); x -= 74 + ((i * 17) % 26); i += 1; } }
  const size = desktop ? 30 : 24;
  const byColor = (c) => letters.filter((l) => l.color === c).slice(-2);
  const northBox = { left: g.nl, top: g.nt, width: g.nw, height: g.nw * 0.6 }, southBox = { left: g.sl, top: g.st, width: g.sw, height: g.sw * 0.6 };
  const pct = (x, y, m) => ({ left: `${((m ? 600 - x : x) / 600) * 100}%`, top: `${(y / 360) * 100}%` });
  const hang = (c, ls) => ls.map((l, i) => {
    const [x, y] = SLOTS[i] || SLOTS[0];
    return (
      <svg key={l.id} className={S.hangLetter} style={{ ...pct(x, y, c === "mai") }} width="30" height="38" viewBox="-15 -14 30 38" role="button" aria-label="Thư"
        onClick={(e) => { e.stopPropagation(); onOpenLetter(l.id); }}>
        <Envelope x={0} y={0} unread={!l.read} sway onClick={() => {}} title={l.read ? "Thư đã đọc — bấm để đọc lại" : "Có thư mới! Bấm để mở"} />
      </svg>
    );
  });
  // two extra clickable blossoms on each photo branch (a click anywhere on the photo would block the page under it)
  const poke = (c, pts, m) => pts.map(([x, y], i) => (
    <img key={i} src={img(`flower-${(i % 3) + 1}`, c === "mai")} alt="" draggable={false} className={S.pokeFlower} style={{ ...pct(x, y, m), animationDelay: `${i * 0.6}s` }} onClick={hit} title="Bấm để đổi màu hoa" />
  ));
  const anchorFor = (c) => { const p = hangPos(g, c, SLOTS[Math.min(byColor(c).length, SLOTS.length - 1)]); return { x: p.x, y: p.y + 14 }; };
  return (
    <>
      {/* wood and upper blossoms: UNDER the page text */}
      <div className={S.brBack} aria-hidden="true">
        <div className={S.brBox} style={northBox}><img src={img("branch-back", false)} alt="" draggable={false} /></div>
        <div className={`${S.brBox} ${S.mirror}`} style={southBox}><img src={img("branch-back", true)} alt="" draggable={false} /></div>
      </div>
      {/* hanging blossoms, letters, the woven branch under the top bar: ABOVE the text, below buttons */}
      <div className={S.brFront}>
        <div className={S.brBox} style={northBox} aria-label="Cành đào phía Bắc">
          <img src={img("branch-front", false)} alt="" draggable={false} />
          {poke("dao", [[92, 188], [405, 212]], false)}
          {desktop && hang("dao", byColor("dao"))}
        </div>
        <div className={`${S.brBox} ${S.mirror}`} style={southBox} aria-label="Cành mai phía Nam">
          <img src={img("branch-front", true)} alt="" draggable={false} />
          {poke("mai", [[92, 188], [405, 212]], true)}
          {desktop && hang("mai", byColor("mai"))}
        </div>
      </div>
      <svg className={S.branchSvg} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-label="Cành mai đào">
        <g fill="none" strokeLinecap="round" style={{ pointerEvents: "stroke", cursor: "pointer" }} onClick={hit}>
          <path d={strand(1)} stroke="#5a3418" strokeWidth="4" />
          <path d={strand(-1)} stroke="#8a5226" strokeWidth="3.2" />
          <path d={strand(1)} stroke="transparent" strokeWidth="16" />
        </g>
        {slots.map(({ x, i }) => {
          const fy = ay(x, 1) + (i % 2 ? 24 : 16);
          return (
            <g key={i}>
              <path d={`M${x} ${ay(x, 1).toFixed(1)} Q${x + 4} ${(ay(x, 1) + fy) / 2} ${x} ${fy - 6}`} stroke="#5a3418" strokeWidth="1.3" fill="none" />
              <Leaf x={x - 3} y={ay(x, 1) + 3} rot={i % 2 ? 150 : 205} s={0.9} />
              <Leaf x={x + 4} y={ay(x, 1) + 4} rot={i % 2 ? -20 : 25} s={0.8} />
              <Bloom n={(i % 3) + 1} x={x} y={fy} size={i % 4 === 0 ? size * 1.25 : size} mai={mai} onClick={hit} delay={(i * 0.37) % 3} title={`Hoa ${PAL[color].name} — bấm để đổi màu`} />
            </g>
          );
        })}
        {/* special "pin" blossoms (they replace the old buds) appear under a bloom once the matching letter has been read */}
        {["mai", "dao"].map((c, k) => {
          if (!unlocked[c]) return null;
          const s = slots[1 + k * 2] || slots[0]; if (!s) return null;
          const px = s.x + 4, py = ay(s.x, 1) + 62, on = pin === c;
          return (
            <g key={c} onClick={(e) => { e.stopPropagation(); onPin(c); }} style={{ cursor: "pointer" }}>
              <title>{on ? `Đang ghim màu ${PAL[c].name} — bấm để thả` : `Hoa đặc biệt: ghim cây luôn nở hoa ${PAL[c].name}`}</title>
              <line x1={s.x} y1={ay(s.x, 1) + 30} x2={px} y2={py - 14} stroke="#5a3418" strokeWidth="1.1" />
              <circle cx={px} cy={py} r={on ? 20 : 18} fill="none" stroke="#ffc83d" strokeWidth={on ? 2.4 : 1.4} className={S.glow} />
              <image href={img("flower-2", c === "mai")} x={px - 14} y={py - 14} width="28" height="28" />
              {on && <text x={px} y={py + 30} textAnchor="middle" fontSize="10">🔒</text>}
            </g>
          );
        })}
      </svg>
      {wind && desktop && <Wind key={wind.id} color={wind.color} w={w} h={h} anchor={anchorFor(wind.color)} onDone={() => onWindDone(wind.color)} />}
    </>
  );
}
