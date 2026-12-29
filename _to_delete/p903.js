"use client";
import { useEffect, useRef, useState } from "react";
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
export function useGeo(desktop) {
  const [g, setG] = useState(null);
  useEffect(() => {
    const calc = () => {
      const cs = getComputedStyle(document.documentElement);
      const tb = parseFloat(cs.getPropertyValue("--topbar-height")) || 52, bb = parseFloat(cs.getPropertyValue("--bottombar-height")) || 46;
      const w = window.innerWidth, h = window.innerHeight;
      const x0 = desktop ? 262 : 14;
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
const HANG_A = [338, 93], HANG_B = [361, 162], HANG_D = [440, 103];
const SLOTS = [HANG_A, HANG_B];
const img = (name, mai) => `/tet/tet-${name}${mai ? "-mai" : ""}.webp`;
const hangPos = (g, color, [x, y]) => color === "dao" ? { x: g.nl + x * g.nw / 600, y: g.nt + y * g.nw / 600 } : { x: g.sl + (600 - x) * g.sw / 600, y: g.st + y * g.sw / 600 };
function Bloom({ n, x, y, size, mai, onClick, delay, title }) {
  return /* @__PURE__ */ React.createElement("g", { transform: `translate(${x} ${y})`, onClick, style: { cursor: "pointer" } }, /* @__PURE__ */ React.createElement("title", null, title), /* @__PURE__ */ React.createElement("g", { className: S.flower, style: { animationDelay: `${delay}s` } }, /* @__PURE__ */ React.createElement("image", { href: img(`flower-${n}`, mai), x: -size / 2, y: -size / 2, width: size, height: size, preserveAspectRatio: "xMidYMid meet", transform: `rotate(${n * 47 % 70 - 20})` })), /* @__PURE__ */ React.createElement("circle", { r: size * 0.5, fill: "transparent" }));
}
function Leaf({ x, y, rot, s = 1 }) {
  return /* @__PURE__ */ React.createElement("g", { transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})`, style: { pointerEvents: "none" } }, /* @__PURE__ */ React.createElement("path", { d: "M0 0 C5 -7 14 -7 19 0 C14 7 5 7 0 0Z", fill: "#5d9b3c", stroke: "#3f7228", strokeWidth: "0.7" }), /* @__PURE__ */ React.createElement("path", { d: "M1 0 L17 0", stroke: "#3f7228", strokeWidth: "0.6" }));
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
  const pk = g ? hangPos(g, "mai", HANG_D) : null;
  const pkx = pk ? pk.x : null, pky = pk ? pk.y : null, gw = g ? g.w : 0;
  useEffect(() => {
    if (pkx == null) return void 0;
    const r = document.documentElement.style;
    r.setProperty("--tet-pk-right", `${Math.max(4, gw - pkx - 20)}px`);
    r.setProperty("--tet-pk-top", `${pky + 12}px`);
    return () => {
      r.removeProperty("--tet-pk-right");
      r.removeProperty("--tet-pk-top");
    };
  }, [pkx, pky, gw]);
  if (!g) return null;
  const { w, h, x0, xt, base } = g;
  const mai = color === "mai";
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
    const xmin = desktop ? x0 + g.nw * 0.8 : x0 + 24;
    while (x > xmin) {
      slots.push({ x, i });
      x -= 74 + i * 17 % 26;
      i += 1;
    }
  }
  const size = desktop ? 30 : 24;
  const byColor = (c) => letters.filter((l) => l.color === c).slice(-2);
  const northBox = { left: g.nl, top: g.nt, width: g.nw, height: g.nw * 0.6 }, southBox = { left: g.sl, top: g.st, width: g.sw, height: g.sw * 0.6 };
  const pct = (x, y, m) => ({ left: `${(m ? 600 - x : x) / 600 * 100}%`, top: `${y / 360 * 100}%` });
  const hang = (c, ls) => ls.map((l, i) => {
    const [x, y] = SLOTS[i] || SLOTS[0];
    return /* @__PURE__ */ React.createElement(
      "svg",
      {
        key: l.id,
        className: S.hangLetter,
        style: { ...pct(x, y, c === "mai") },
        width: "30",
        height: "38",
        viewBox: "-15 -14 30 38",
        role: "button",
        "aria-label": "Th\u01B0",
        onClick: (e) => {
          e.stopPropagation();
          onOpenLetter(l.id);
        }
      },
      /* @__PURE__ */ React.createElement(Envelope, { x: 0, y: 0, unread: !l.read, sway: true, onClick: () => {
      }, title: l.read ? "Th\u01B0 \u0111\xE3 \u0111\u1ECDc \u2014 b\u1EA5m \u0111\u1EC3 \u0111\u1ECDc l\u1EA1i" : "C\xF3 th\u01B0 m\u1EDBi! B\u1EA5m \u0111\u1EC3 m\u1EDF" })
    );
  });
  const poke = (c, pts, m) => pts.map(([x, y], i) => /* @__PURE__ */ React.createElement("img", { key: i, src: img(`flower-${i % 3 + 1}`, c === "mai"), alt: "", draggable: false, className: S.pokeFlower, style: { ...pct(x, y, m), animationDelay: `${i * 0.6}s` }, onClick: hit, title: "B\u1EA5m \u0111\u1EC3 \u0111\u1ED5i m\xE0u hoa" }));
  const anchorFor = (c) => {
    const p = hangPos(g, c, SLOTS[Math.min(byColor(c).length, SLOTS.length - 1)]);
    return { x: p.x, y: p.y + 14 };
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: S.brBack, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("div", { className: S.brBox, style: northBox }, /* @__PURE__ */ React.createElement("img", { src: img("branch-back", false), alt: "", draggable: false })), /* @__PURE__ */ React.createElement("div", { className: `${S.brBox} ${S.mirror}`, style: southBox }, /* @__PURE__ */ React.createElement("img", { src: img("branch-back", true), alt: "", draggable: false }))), /* @__PURE__ */ React.createElement("div", { className: S.brFront }, /* @__PURE__ */ React.createElement("div", { className: S.brBox, style: northBox, "aria-label": "C\xE0nh \u0111\xE0o ph\xEDa B\u1EAFc" }, /* @__PURE__ */ React.createElement("img", { src: img("branch-front", false), alt: "", draggable: false }), poke("dao", [[92, 188], [405, 212]], false), desktop && hang("dao", byColor("dao"))), /* @__PURE__ */ React.createElement("div", { className: `${S.brBox} ${S.mirror}`, style: southBox, "aria-label": "C\xE0nh mai ph\xEDa Nam" }, /* @__PURE__ */ React.createElement("img", { src: img("branch-front", true), alt: "", draggable: false }), poke("mai", [[92, 188], [405, 212]], true), desktop && hang("mai", byColor("mai")))), /* @__PURE__ */ React.createElement("svg", { className: S.branchSvg, width: w, height: h, viewBox: `0 0 ${w} ${h}`, "aria-label": "C\xE0nh mai \u0111\xE0o" }, /* @__PURE__ */ React.createElement("g", { fill: "none", strokeLinecap: "round", style: { pointerEvents: "stroke", cursor: "pointer" }, onClick: hit }, /* @__PURE__ */ React.createElement("path", { d: strand(1), stroke: "#5a3418", strokeWidth: "4" }), /* @__PURE__ */ React.createElement("path", { d: strand(-1), stroke: "#8a5226", strokeWidth: "3.2" }), /* @__PURE__ */ React.createElement("path", { d: strand(1), stroke: "transparent", strokeWidth: "16" })), slots.map(({ x, i }) => {
    const fy = ay(x, 1) + (i % 2 ? 24 : 16);
    return /* @__PURE__ */ React.createElement("g", { key: i }, /* @__PURE__ */ React.createElement("path", { d: `M${x} ${ay(x, 1).toFixed(1)} Q${x + 4} ${(ay(x, 1) + fy) / 2} ${x} ${fy - 6}`, stroke: "#5a3418", strokeWidth: "1.3", fill: "none" }), /* @__PURE__ */ React.createElement(Leaf, { x: x - 3, y: ay(x, 1) + 3, rot: i % 2 ? 150 : 205, s: 0.9 }), /* @__PURE__ */ React.createElement(Leaf, { x: x + 4, y: ay(x, 1) + 4, rot: i % 2 ? -20 : 25, s: 0.8 }), /* @__PURE__ */ React.createElement(Bloom, { n: i % 3 + 1, x, y: fy, size: i % 4 === 0 ? size * 1.25 : size, mai, onClick: hit, delay: i * 0.37 % 3, title: `Hoa ${PAL[color].name} \u2014 b\u1EA5m \u0111\u1EC3 \u0111\u1ED5i m\xE0u` }));
  }), ["mai", "dao"].map((c, k) => {
    if (!unlocked[c]) return null;
    const s = slots[1 + k * 2] || slots[0];
    if (!s) return null;
    const px = s.x + 4, py = ay(s.x, 1) + 62, on = pin === c;
    return /* @__PURE__ */ React.createElement("g", { key: c, onClick: (e) => {
      e.stopPropagation();
      onPin(c);
    }, style: { cursor: "pointer" } }, /* @__PURE__ */ React.createElement("title", null, on ? `\u0110ang ghim m\xE0u ${PAL[c].name} \u2014 b\u1EA5m \u0111\u1EC3 th\u1EA3` : `Hoa \u0111\u1EB7c bi\u1EC7t: ghim c\xE2y lu\xF4n n\u1EDF hoa ${PAL[c].name}`), /* @__PURE__ */ React.createElement("line", { x1: s.x, y1: ay(s.x, 1) + 30, x2: px, y2: py - 14, stroke: "#5a3418", strokeWidth: "1.1" }), /* @__PURE__ */ React.createElement("circle", { cx: px, cy: py, r: on ? 20 : 18, fill: "none", stroke: "#ffc83d", strokeWidth: on ? 2.4 : 1.4, className: S.glow }), /* @__PURE__ */ React.createElement("image", { href: img("flower-2", c === "mai"), x: px - 14, y: py - 14, width: "28", height: "28" }), on && /* @__PURE__ */ React.createElement("text", { x: px, y: py + 30, textAnchor: "middle", fontSize: "10" }, "\u{1F512}"));
  })), wind && desktop && /* @__PURE__ */ React.createElement(Wind, { key: wind.id, color: wind.color, w, h, anchor: anchorFor(wind.color), onDone: () => onWindDone(wind.color) }));
}
