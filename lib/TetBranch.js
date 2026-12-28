"use client";

import { useEffect, useRef, useState } from "react";
import { whoosh } from "./tetSound";
import S from "./TetLab.module.css";

// Round 897 — the Tết tree now stands on the RIGHT edge of the window; a woven (two strands) branch runs from it along the line under the top bar.
// Blossoms / buds of different shapes hang from it. Click the branch or any petal → the tree swaps between yellow (mai) and pink (đào).
// Desktop only: the wind (a petal + letter sweep after N clicks) — the letter sticks to the branch; once read it unlocks a "pin" bud that fixes the colour.
export const NOTES = {
  dao: "Miền Bắc thì có hoa đào, gặp nhau phải có lời chào đầu tiên",
  mai: "Miền Nam thì có hoa mai, gặp nhau phải có một hai lời chào",
};
const PAL = {
  mai: { petal: "#ffd23f", edge: "#e0a800", core: "#d9480f", bud: "#f2b705", name: "mai" },
  dao: { petal: "#ff9db8", edge: "#e0527d", core: "#c2255c", bud: "#f07fa0", name: "đào" },
};
const SHAPES = ["bloom", "bud", "half", "double", "bud", "bloom", "half", "bud", "double", "bud"];

export function useGeo(desktop) {
  const [g, setG] = useState(null);
  useEffect(() => {
    const calc = () => {
      const cs = getComputedStyle(document.documentElement);
      const tb = parseFloat(cs.getPropertyValue("--topbar-height")) || 52, bb = parseFloat(cs.getPropertyValue("--bottombar-height")) || 46;
      const w = window.innerWidth, h = window.innerHeight;
      setG({ w, h, tb, bb, x0: desktop ? 262 : 14, xt: w - (desktop ? 16 : 9), base: tb + 16 });
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [desktop]);
  return g;
}

function Flower({ type, x, y, pal, onClick, delay, title, big }) {
  const k = big ? 1.5 : 1.25;
  const petals = (rots, rx, ry, dy, fill) => rots.map((r) => <ellipse key={r} className={S.petal} cx="0" cy={dy} rx={rx} ry={ry} fill={fill} stroke={pal.edge} strokeWidth="0.5" transform={`rotate(${r})`} />);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} onClick={onClick} style={{ cursor: "pointer" }}>
      <title>{title}</title>
      <g className={S.flower} style={{ animationDelay: `${delay}s` }}>
      {type === "bud" ? (
        <>
          <path className={S.petal} d="M0 -1 C-4 -6 -3 -12 0 -15 C3 -12 4 -6 0 -1Z" fill={pal.bud} stroke={pal.edge} strokeWidth="0.5" />
          <path d="M-3 -1 C-3 3 3 3 3 -1 C1 0 -1 0 -3 -1Z" fill="#5b8a3c" />
        </>
      ) : (
        <>
          {type === "half" ? petals([-50, 0, 50], 3.1, 4.4, -4.2, pal.petal) : petals([0, 72, 144, 216, 288], 3.4, 4.6, -4.4, pal.petal)}
          {type === "double" && petals([36, 108, 180, 252, 324], 2.1, 3, -2.6, pal.petal)}
          <circle cx="0" cy="0" r="1.6" fill={pal.core} />
          {type !== "half" && [0, 72, 144, 216, 288].map((r) => <line key={r} x1="0" y1="0" x2="0" y2="-3" stroke={pal.core} strokeWidth="0.35" transform={`rotate(${r + 36})`} />)}
        </>
      )}
      </g>
      <circle r="9" fill="transparent" />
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
  if (!g) return null;
  const { w, h, tb, x0, xt, base } = g;
  const pal = PAL[color];
  const ay = (x, s) => base + s * 4.5 * Math.sin(x * 0.075);
  const strand = (s) => { let d = ""; for (let x = xt - 6; x >= x0; x -= 6) d += `${d ? "L" : "M"}${x} ${ay(x, s).toFixed(1)}`; return d; };
  const by = base + 2, trunkW = desktop ? 11 : 7;
  const hit = (e) => { e.stopPropagation(); onToggle(); };
  // flower anchors along the branch
  const slots = []; { let x = xt - 78, i = 0; while (x > x0 + 24) { slots.push({ x, i }); x -= 74 + ((i * 17) % 26); i += 1; } }
  const trunkSlots = [0.3, 0.42, 0.56, 0.7].map((f, i) => ({ x: xt - 8 - (i % 2) * 20, y: tb + (h - tb) * f, i: i + 20 }));
  // more branches: twigs hanging from the top branch, and side branches reaching left from the trunk (desktop gets all of them, mobile a few)
  const twigs = slots.filter((s) => s.i % 2 === 0 && (desktop || s.i % 4 === 0)).map((s) => { const y0 = ay(s.x, 1), ex = s.x - 16 - (s.i % 3) * 8, ey = y0 + 46 + (s.i % 3) * 12; return { s, y0, ex, ey }; });
  const limbs = (desktop ? [0.36, 0.5, 0.64, 0.78] : [0.45, 0.7]).map((f, i) => {
    const y = tb + (h - tb) * f, len = (desktop ? 130 : 56) + (i % 2) * 36, ex = xt - len, ey = y - 18 - (i % 2) * 12;
    return { i, y, ex, ey, mx: xt - len * 0.55, my: y - 4 - (i % 2) * 14 };
  });
  const anchor = { x: xt - 70 - letters.length * 38, y: base + 14 };
  return (
    <>
      <svg className={S.branchSvg} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-label="Cành mai đào">
        <g fill="none" strokeLinecap="round" style={{ pointerEvents: "stroke", cursor: "pointer" }} onClick={hit}>
          <path d={`M${xt + 4} ${h} C${xt - 7} ${h * 0.72} ${xt + 7} ${h * 0.4} ${xt - 3} ${by}`} stroke="#4a2a12" strokeWidth={trunkW} />
          <path d={`M${xt + 4} ${h} C${xt - 7} ${h * 0.72} ${xt + 7} ${h * 0.4} ${xt - 3} ${by}`} stroke="#7a4a24" strokeWidth={trunkW * 0.3} transform="translate(-1.5 0)" />
          <path d={`M${xt - 1} ${h * 0.58} C${xt - 28} ${h * 0.56} ${xt - 52} ${h * 0.5} ${xt - 84} ${h * 0.47}`} stroke="#5a3418" strokeWidth="4" />
          <path d={strand(1)} stroke="#5a3418" strokeWidth="4" />
          <path d={strand(-1)} stroke="#8a5226" strokeWidth="3.2" />
          <path d={strand(1)} stroke="transparent" strokeWidth="16" />
          {twigs.map(({ s, y0, ex, ey }) => <path key={`t${s.i}`} d={`M${s.x + 6} ${y0.toFixed(1)} Q${s.x - 8} ${(y0 + 26).toFixed(1)} ${ex} ${ey.toFixed(1)}`} stroke="#6a3c1c" strokeWidth="2.2" />)}
          {limbs.map(({ i, y, ex, ey, mx, my }) => <path key={`l${i}`} d={`M${xt - 2} ${y} Q${mx} ${my} ${ex} ${ey}`} stroke="#5a3418" strokeWidth={3.2 - (i % 2) * 0.6} />)}
        </g>
        {twigs.map(({ s, ex, ey }) => <Flower key={`tf${s.i}`} type={SHAPES[(s.i + 3) % SHAPES.length]} x={ex} y={ey} pal={pal} onClick={hit} delay={(s.i * 0.41) % 3} title={`Hoa ${pal.name} — bấm để đổi màu`} />)}
        {limbs.map(({ i, ex, ey, mx, my }) => (
          <g key={`lf${i}`}>
            <Flower type={SHAPES[(i * 3 + 1) % SHAPES.length]} x={ex} y={ey} pal={pal} onClick={hit} delay={(i * 0.5) % 3} title={`Hoa ${pal.name} — bấm để đổi màu`} big={i % 2 === 0} />
            <Flower type={SHAPES[(i * 3 + 4) % SHAPES.length]} x={mx} y={my + 6} pal={pal} onClick={hit} delay={(i * 0.7 + 1) % 3} title={`Hoa ${pal.name} — bấm để đổi màu`} />
          </g>
        ))}
        {slots.map(({ x, i }) => {
          const fy = ay(x, 1) + (i % 2 ? 22 : 14);
          return (
            <g key={i}>
              <path d={`M${x} ${ay(x, 1).toFixed(1)} Q${x + 4} ${(ay(x, 1) + fy) / 2} ${x} ${fy - 6}`} stroke="#5a3418" strokeWidth="1.3" fill="none" />
              <Flower type={SHAPES[i % SHAPES.length]} x={x} y={fy} pal={pal} onClick={hit} delay={(i * 0.37) % 3} title={`Hoa ${pal.name} — bấm để đổi màu`} big={i % 4 === 0} />
            </g>
          );
        })}
        {trunkSlots.map((s) => <Flower key={s.i} type={SHAPES[s.i % SHAPES.length]} x={s.x} y={s.y} pal={pal} onClick={hit} delay={(s.i * 0.3) % 3} title={`Hoa ${pal.name} — bấm để đổi màu`} />)}
        {/* special "pin" buds hang under a bloom once the matching letter has been read */}
        {["mai", "dao"].map((c, k) => {
          if (!unlocked[c]) return null;
          const s = slots[1 + k * 2] || slots[0]; if (!s) return null;
          const px = s.x + 4, py = ay(s.x, 1) + 52, on = pin === c;
          return (
            <g key={c} onClick={(e) => { e.stopPropagation(); onPin(c); }} style={{ cursor: "pointer" }}>
              <title>{on ? `Đang ghim màu ${PAL[c].name} — bấm để thả` : `Nụ đặc biệt: ghim cây luôn nở hoa ${PAL[c].name}`}</title>
              <line x1={s.x} y1={ay(s.x, 1) + 26} x2={px} y2={py - 14} stroke="#5a3418" strokeWidth="1.1" />
              <circle cx={px} cy={py - 6} r={on ? 13 : 11} fill="none" stroke="#ffc83d" strokeWidth={on ? 2.2 : 1.2} className={S.glow} />
              <path d={`M${px} ${py} C${px - 7} ${py - 8} ${px - 5} ${py - 18} ${px} ${py - 22} C${px + 5} ${py - 18} ${px + 7} ${py - 8} ${px} ${py}Z`} fill={PAL[c].bud} stroke={PAL[c].edge} strokeWidth="0.8" />
              {on && <text x={px} y={py + 12} textAnchor="middle" fontSize="10">🔒</text>}
            </g>
          );
        })}
        {letters.map((l, i) => <Envelope key={l.id} x={xt - 70 - i * 38} y={base + 14} unread={!l.read} sway onClick={() => onOpenLetter(l.id)} title={l.read ? "Thư đã đọc — bấm để đọc lại" : "Có thư mới! Bấm để đọc"} />)}
      </svg>
      {wind && desktop && <Wind key={wind.id} color={wind.color} w={w} h={h} anchor={anchor} onDone={() => onWindDone(wind.color)} />}
    </>
  );
}
