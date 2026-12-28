"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { whoosh } from "./tetSound";
import S from "./TetLab.module.css";
export const NOTES = {
  dao: "Mi\u1EC1n B\u1EAFc th\xEC c\xF3 hoa \u0111\xE0o, g\u1EB7p nhau ph\u1EA3i c\xF3 l\u1EDDi ch\xE0o \u0111\u1EA7u ti\xEAn",
  mai: "Mi\u1EC1n Nam th\xEC c\xF3 hoa mai, g\u1EB7p nhau ph\u1EA3i c\xF3 m\u1ED9t hai l\u1EDDi ch\xE0o"
};
const PAL = {
  mai: { petal: "#ffd23f", edge: "#e0a800", core: "#d9480f", bud: "#f2b705", name: "mai" },
  dao: { petal: "#ff9db8", edge: "#e0527d", core: "#c2255c", bud: "#f07fa0", name: "\u0111\xE0o" }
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
  const petals = (rots, rx, ry, dy, fill) => rots.map((r) => /* @__PURE__ */ React.createElement("ellipse", { key: r, className: S.petal, cx: "0", cy: dy, rx, ry, fill, stroke: pal.edge, strokeWidth: "0.5", transform: `rotate(${r})` }));
  return /* @__PURE__ */ React.createElement("g", { transform: `translate(${x} ${y}) scale(${k})`, onClick, style: { cursor: "pointer" } }, /* @__PURE__ */ React.createElement("title", null, title), /* @__PURE__ */ React.createElement("g", { className: S.flower, style: { animationDelay: `${delay}s` } }, type === "bud" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", { className: S.petal, d: "M0 -1 C-4 -6 -3 -12 0 -15 C3 -12 4 -6 0 -1Z", fill: pal.bud, stroke: pal.edge, strokeWidth: "0.5" }), /* @__PURE__ */ React.createElement("path", { d: "M-3 -1 C-3 3 3 3 3 -1 C1 0 -1 0 -3 -1Z", fill: "#5b8a3c" })) : /* @__PURE__ */ React.createElement(React.Fragment, null, type === "half" ? petals([-50, 0, 50], 3.1, 4.4, -4.2, pal.petal) : petals([0, 72, 144, 216, 288], 3.4, 4.6, -4.4, pal.petal), type === "double" && petals([36, 108, 180, 252, 324], 2.1, 3, -2.6, pal.petal), /* @__PURE__ */ React.createElement("circle", { cx: "0", cy: "0", r: "1.6", fill: pal.core }), type !== "half" && [0, 72, 144, 216, 288].map((r) => /* @__PURE__ */ React.createElement("line", { key: r, x1: "0", y1: "0", x2: "0", y2: "-3", stroke: pal.core, strokeWidth: "0.35", transform: `rotate(${r + 36})` })))), /* @__PURE__ */ React.createElement("circle", { r: "9", fill: "transparent" }));
}
function Envelope({ x, y, unread, onClick, sway, title }) {
  return /* @__PURE__ */ React.createElement("g", { transform: `translate(${x} ${y})`, onClick, style: { cursor: "pointer" }, className: unread ? S.unread : void 0 }, /* @__PURE__ */ React.createElement("title", null, title), /* @__PURE__ */ React.createElement("line", { x1: "0", y1: "-14", x2: "0", y2: "0", stroke: "#8a5a2b", strokeWidth: "1" }), /* @__PURE__ */ React.createElement("g", { className: sway ? S.sway : void 0 }, /* @__PURE__ */ React.createElement("rect", { x: "-13", y: "0", width: "26", height: "17", rx: "2", fill: "#fff4d6", stroke: "#d9a300", strokeWidth: "1" }), /* @__PURE__ */ React.createElement("path", { d: "M-13 0 L0 10 L13 0", fill: "none", stroke: "#d9a300", strokeWidth: "1" }), /* @__PURE__ */ React.createElement("circle", { cx: "0", cy: "10", r: "3.4", fill: "#d62828" })), /* @__PURE__ */ React.createElement("rect", { x: "-14", y: "-2", width: "28", height: "22", fill: "transparent" }));
}
function Wind({ color, w, h, anchor, onDone }) {
  const [ph, setPh] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    whoosh(0.28);
    const t1 = setTimeout(() => setPh(1), 60), t2 = setTimeout(() => setPh(2), 3e3), t3 = setTimeout(() => done.current(), 4900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);
  const pos = ph === 0 ? { left: w * 0.34, top: -70, transform: "rotate(-12deg) scale(1)", transition: "none" } : ph === 1 ? { left: w * 0.6, top: h * 0.46, transform: "rotate(24deg) scale(1.1)", transition: "left 2.9s ease-in-out, top 2.9s cubic-bezier(.3,.1,.5,1), transform 2.9s ease-in-out" } : { left: anchor.x - 13, top: anchor.y, transform: "rotate(0deg) scale(0.9)", transition: "left 1.8s ease-in-out, top 1.8s ease-in-out, transform 1.8s ease-in-out" };
  return /* @__PURE__ */ React.createElement("div", { className: S.windLayer, "aria-hidden": "true" }, Array.from({ length: 8 }, (_, i) => /* @__PURE__ */ React.createElement("span", { key: `l${i}`, className: S.windLine, style: { top: `${8 + i * 11 % 82}vh`, width: `${34 + i * 9 % 30}vw`, animationDelay: `${i * 0.22}s` } })), Array.from({ length: 38 }, (_, i) => /* @__PURE__ */ React.createElement("span", { key: `p${i}`, className: `${S.windPetal} ${color === "dao" ? S.pinkP : S.yellowP}`, style: { top: `${4 + i * 17 % 88}vh`, width: 14 + i * 5 % 14, height: 14 + i * 5 % 14, animationDelay: `${0.1 + i % 12 * 0.25}s`, animationDuration: `${3.2 + i * 3 % 14 / 10}s`, "--dy": `${(i % 7 - 3) * 9}vh`, "--rot": `${(i % 2 ? 1 : -1) * (360 + i * 11)}deg` } })), /* @__PURE__ */ React.createElement("svg", { className: S.letter, style: pos, width: "28", height: "20", viewBox: "-14 0 28 20" }, /* @__PURE__ */ React.createElement("rect", { x: "-13", y: "1", width: "26", height: "17", rx: "2", fill: "#fff4d6", stroke: "#d9a300" }), /* @__PURE__ */ React.createElement("path", { d: "M-13 1 L0 11 L13 1", fill: "none", stroke: "#d9a300" }), /* @__PURE__ */ React.createElement("circle", { cx: "0", cy: "11", r: "3.4", fill: "#d62828" })));
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function buildTree(w, h, tb, xt, desktop) {
  const r = rng(20270206), paths = [], dots = [], flowers = [];
  const top = tb + 24, span = h - top - 40, nLimb = desktop ? 9 : 4, dotCap = desktop ? 46 : 20, flowerCap = desktop ? 5 : 2;
  const seg = (x, y, ang, len, wd, depth, ctx) => {
    const bend = (r() - 0.5) * 0.4, ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    const cx = x + Math.cos(ang + bend) * len * 0.55, cy = y + Math.sin(ang + bend) * len * 0.55;
    paths.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`, w: Math.max(1.1, wd) });
    if (depth >= 1) for (let k = 0, n = Math.floor(len / 7); k < n && ctx.d < dotCap; k++, ctx.d++) {
      const t = 0.2 + k / Math.max(1, n) * 0.8, px = (1 - t) * (1 - t) * x + 2 * t * (1 - t) * cx + t * t * ex, py = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * cy + t * t * ey;
      dots.push({ x: px + (r() - 0.5) * 10, y: py + (r() - 0.5) * 10, r: 2 + r() * 3.4 });
    }
    if (depth >= 2 && ctx.f < flowerCap && r() < 0.7) {
      flowers.push({ x: ex, y: ey, i: flowers.length, big: r() < 0.3 });
      ctx.f++;
    }
    if (depth < 4 && len > 18) {
      for (let k = 0; k < 2; k++) {
        if (k && depth >= 3 && r() < 0.4) continue;
        seg(x + (ex - x) * (k ? 1 : 0.6), y + (ey - y) * (k ? 1 : 0.6), ang + (k ? 1 : -1) * (0.38 + r() * 0.3) + 0.07, len * (0.6 + r() * 0.12), wd * 0.62, depth + 1, ctx);
      }
    }
  };
  for (let i = 0; i < nLimb; i++) {
    const y = top + span * (i + 0.35 + r() * 0.3) / nLimb, len = (desktop ? 120 + r() * 110 : 46 + r() * 34) * (0.85 + 0.3 * Math.sin(i / nLimb * Math.PI));
    seg(xt - 4, y, Math.PI + (r() - 0.35) * 0.55, len, desktop ? 7.5 : 4.5, 0, { d: 0, f: 0 });
  }
  return { paths, dots, flowers };
}
function Tree({ w, h, tb, xt, desktop, pal, hit }) {
  const t = useMemo(() => buildTree(w, h, tb, xt, desktop), [w, h, tb, xt, desktop]);
  const tw = desktop ? 22 : 12, x1 = xt + 8;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("g", { fill: "none", strokeLinecap: "round", strokeLinejoin: "round", style: { pointerEvents: "stroke", cursor: "pointer" }, onClick: hit }, /* @__PURE__ */ React.createElement("path", { d: `M${x1} ${h + 4} C${xt - 10} ${h * 0.78} ${xt + 8} ${h * 0.4} ${xt - 2} ${tb + 6}`, stroke: "#3c2210", strokeWidth: tw }), /* @__PURE__ */ React.createElement("path", { d: `M${x1} ${h + 4} C${xt - 10} ${h * 0.78} ${xt + 8} ${h * 0.4} ${xt - 2} ${tb + 6}`, stroke: "#6b4a2b", strokeWidth: tw * 0.35, strokeDasharray: "14 9", transform: "translate(-2 0)" }), t.paths.map((q, i) => /* @__PURE__ */ React.createElement("path", { key: i, d: q.d, stroke: "#7a5233", strokeWidth: q.w })), t.paths.map((q, i) => q.w > 3 ? /* @__PURE__ */ React.createElement("path", { key: `h${i}`, d: q.d, stroke: "#a87b4f", strokeWidth: q.w * 0.22, strokeDasharray: "7 6" }) : null)), t.dots.map((d, i) => /* @__PURE__ */ React.createElement("circle", { key: i, cx: d.x, cy: d.y, r: d.r, fill: pal.petal, stroke: pal.edge, strokeWidth: "0.4", onClick: hit, style: { cursor: "pointer", transition: "fill 0.5s" } })), t.flowers.map((f) => /* @__PURE__ */ React.createElement(Flower, { key: `f${f.i}`, type: SHAPES[(f.i * 3 + 1) % SHAPES.length], x: f.x, y: f.y, pal, onClick: hit, delay: f.i * 0.37 % 3, title: `Hoa ${pal.name} \u2014 b\u1EA5m \u0111\u1EC3 \u0111\u1ED5i m\xE0u`, big: f.big })));
}
export default function TetBranch({ desktop, color, pin, unlocked, letters, onToggle, onPin, onOpenLetter, wind, onWindDone }) {
  const g = useGeo(desktop);
  useEffect(() => {
    document.documentElement.style.setProperty("--tet-bar", PAL[color].petal);
    return () => document.documentElement.style.removeProperty("--tet-bar");
  }, [color]);
  useEffect(() => {
    document.documentElement.setAttribute("data-tetbranch", "1");
    return () => document.documentElement.removeAttribute("data-tetbranch");
  }, []);
  if (!g) return null;
  const { w, h, tb, x0, xt, base } = g;
  const pal = PAL[color];
  const ay = (x, s) => base + s * 4.5 * Math.sin(x * 0.075);
  const strand = (s) => {
    let d = "";
    for (let x = xt - 6; x >= x0; x -= 6) d += `${d ? "L" : "M"}${x} ${ay(x, s).toFixed(1)}`;
    return d;
  };
  const hit = (e) => {
    e.stopPropagation();
    onToggle();
  };
  const slots = [];
  {
    let x = xt - 78, i = 0;
    while (x > x0 + 24) {
      slots.push({ x, i });
      x -= 74 + i * 17 % 26;
      i += 1;
    }
  }
  const anchor = { x: xt - 70 - letters.length * 38, y: base + 14 };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("svg", { className: S.branchSvg, width: w, height: h, viewBox: `0 0 ${w} ${h}`, "aria-label": "C\xE0nh mai \u0111\xE0o" }, /* @__PURE__ */ React.createElement(Tree, { w, h, tb, xt, desktop, pal, hit }), /* @__PURE__ */ React.createElement("g", { fill: "none", strokeLinecap: "round", style: { pointerEvents: "stroke", cursor: "pointer" }, onClick: hit }, /* @__PURE__ */ React.createElement("path", { d: strand(1), stroke: "#5a3418", strokeWidth: "4" }), /* @__PURE__ */ React.createElement("path", { d: strand(-1), stroke: "#8a5226", strokeWidth: "3.2" }), /* @__PURE__ */ React.createElement("path", { d: strand(1), stroke: "transparent", strokeWidth: "16" })), slots.map(({ x, i }) => {
    const fy = ay(x, 1) + (i % 2 ? 22 : 14);
    return /* @__PURE__ */ React.createElement("g", { key: i }, /* @__PURE__ */ React.createElement("path", { d: `M${x} ${ay(x, 1).toFixed(1)} Q${x + 4} ${(ay(x, 1) + fy) / 2} ${x} ${fy - 6}`, stroke: "#5a3418", strokeWidth: "1.3", fill: "none" }), /* @__PURE__ */ React.createElement(Flower, { type: SHAPES[i % SHAPES.length], x, y: fy, pal, onClick: hit, delay: i * 0.37 % 3, title: `Hoa ${pal.name} \u2014 b\u1EA5m \u0111\u1EC3 \u0111\u1ED5i m\xE0u`, big: i % 4 === 0 }));
  }), ["mai", "dao"].map((c, k) => {
    if (!unlocked[c]) return null;
    const s = slots[1 + k * 2] || slots[0];
    if (!s) return null;
    const px = s.x + 4, py = ay(s.x, 1) + 52, on = pin === c;
    return /* @__PURE__ */ React.createElement("g", { key: c, onClick: (e) => {
      e.stopPropagation();
      onPin(c);
    }, style: { cursor: "pointer" } }, /* @__PURE__ */ React.createElement("title", null, on ? `\u0110ang ghim m\xE0u ${PAL[c].name} \u2014 b\u1EA5m \u0111\u1EC3 th\u1EA3` : `N\u1EE5 \u0111\u1EB7c bi\u1EC7t: ghim c\xE2y lu\xF4n n\u1EDF hoa ${PAL[c].name}`), /* @__PURE__ */ React.createElement("line", { x1: s.x, y1: ay(s.x, 1) + 26, x2: px, y2: py - 14, stroke: "#5a3418", strokeWidth: "1.1" }), /* @__PURE__ */ React.createElement("circle", { cx: px, cy: py - 6, r: on ? 13 : 11, fill: "none", stroke: "#ffc83d", strokeWidth: on ? 2.2 : 1.2, className: S.glow }), /* @__PURE__ */ React.createElement("path", { d: `M${px} ${py} C${px - 7} ${py - 8} ${px - 5} ${py - 18} ${px} ${py - 22} C${px + 5} ${py - 18} ${px + 7} ${py - 8} ${px} ${py}Z`, fill: PAL[c].bud, stroke: PAL[c].edge, strokeWidth: "0.8" }), on && /* @__PURE__ */ React.createElement("text", { x: px, y: py + 12, textAnchor: "middle", fontSize: "10" }, "\u{1F512}"));
  }), letters.map((l, i) => /* @__PURE__ */ React.createElement(Envelope, { key: l.id, x: xt - 70 - i * 38, y: base + 14, unread: !l.read, sway: true, onClick: () => onOpenLetter(l.id), title: l.read ? "Th\u01B0 \u0111\xE3 \u0111\u1ECDc \u2014 b\u1EA5m \u0111\u1EC3 \u0111\u1ECDc l\u1EA1i" : "C\xF3 th\u01B0 m\u1EDBi! B\u1EA5m \u0111\u1EC3 \u0111\u1ECDc" }))), wind && desktop && /* @__PURE__ */ React.createElement(Wind, { key: wind.id, color: wind.color, w, h, anchor, onDone: () => onWindDone(wind.color) }));
}
