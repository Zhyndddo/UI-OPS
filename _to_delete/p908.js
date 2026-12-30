"use client";
import { useEffect, useMemo, useState } from "react";
import { chime } from "./tetSound";
import { WISHES } from "./tetWishes";
import S from "./TetLab.module.css";
const KEY = "tetBonsai1";
const W = 900, H = 760;
const PACKS = 100;
const rng = (seed) => () => {
  seed |= 0;
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const img = (n, mai) => `/tet/tet-flower-${n}${mai ? "-mai" : ""}.webp`;
const WOOD = [
  ["M452 664 C440 610 395 585 415 530 C432 485 505 470 488 410 C475 365 430 350 440 300", 46],
  ["M418 540 C360 520 290 530 230 478", 19],
  ["M492 468 C560 458 640 466 702 418", 19],
  ["M470 396 C400 380 330 358 272 292", 16],
  ["M488 400 C550 370 612 330 662 262", 15],
  ["M440 300 C410 250 360 215 322 168", 14],
  ["M440 300 C470 240 520 200 562 146", 14],
  ["M440 300 C445 240 450 190 450 124", 12]
];
const BLOBS = [[225, 465, 120, 78], [705, 405, 120, 78], [268, 280, 120, 78], [662, 250, 120, 78], [322, 156, 108, 70], [566, 138, 108, 70], [450, 104, 100, 58]];
function build() {
  const r = rng(903);
  const inBlob = (b) => {
    for (let k = 0; k < 40; k++) {
      const a = r() * 6.283, d = Math.sqrt(r());
      const x = b[0] + Math.cos(a) * b[2] * d, y = b[1] + Math.sin(a) * b[3] * d;
      if (y > 60 && y < 640) return [x, y];
    }
    return [b[0], b[1]];
  };
  const flowers = [];
  BLOBS.forEach((b, bi) => {
    for (let i = 0; i < 36; i++) {
      const [x, y] = inBlob(b);
      flowers.push({ x, y, n: (i + bi) % 3 + 1, s: 22 + r() * 14, rot: r() * 80 - 40 });
    }
  });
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
  const order = WISHES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { flowers, packs: pts.map((p, i) => ({ ...p, wish: WISHES[order[i % order.length]], id: i, tilt: (r() - 0.5) * 14 })) };
}
export default function TetBonsai({ onClose }) {
  const { flowers, packs } = useMemo(build, []);
  const [mai, setMai] = useState(true);
  const [opened, setOpened] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]") || [];
    } catch (e) {
      return [];
    }
  });
  const [cur, setCur] = useState(null);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(opened));
    } catch (e) {
    }
  }, [opened]);
  const open = (p) => {
    setCur(p);
    chime(0.35);
    setOpened((o) => o.includes(p.id) ? o : [...o, p.id]);
  };
  return /* @__PURE__ */ React.createElement("div", { className: S.bsBg, role: "dialog", "aria-label": "C\xE2y mai \u0111\xE0o bonsai" }, /* @__PURE__ */ React.createElement("div", { className: S.bsPanel }, /* @__PURE__ */ React.createElement("button", { type: "button", className: S.bsX, onClick: onClose, "aria-label": "\u0110\xF3ng c\xE2y bonsai", title: "\u0110\xF3ng" }, "\u2715"), /* @__PURE__ */ React.createElement("div", { className: S.bsTop }, /* @__PURE__ */ React.createElement("b", null, "\u{1F333} C\xE2y ", mai ? "mai" : "\u0111\xE0o", " \xB7 100 bao l\xEC x\xEC"), /* @__PURE__ */ React.createElement("span", null, "Gi\u1EEF m\u1ED9t c\xE2u h\u1ECFi trong \u0111\u1EA7u, r\u1ED3i ch\u1ECDn m\u1ED9t bao l\xEC x\xEC."), /* @__PURE__ */ React.createElement("button", { type: "button", className: S.bsSw, onClick: () => setMai((v) => !v) }, mai ? "\u0110\u1ED5i sang hoa \u0111\xE0o \u{1F338}" : "\u0110\u1ED5i sang hoa mai \u{1F33C}"), /* @__PURE__ */ React.createElement("small", null, "\u0110\xE3 m\u1EDF ", opened.length, "/", PACKS)), /* @__PURE__ */ React.createElement("svg", { className: S.bsSvg, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "C\xE2y bonsai" }, /* @__PURE__ */ React.createElement("ellipse", { cx: "450", cy: "716", rx: "170", ry: "14", fill: "rgba(0,0,0,0.25)" }), /* @__PURE__ */ React.createElement("path", { d: "M310 668 L590 668 L572 712 Q570 722 556 722 L344 722 Q330 722 328 712 Z", fill: "#2f6f73", stroke: "#1d4a4d", strokeWidth: "3" }), /* @__PURE__ */ React.createElement("rect", { x: "302", y: "656", width: "296", height: "16", rx: "6", fill: "#3b8a8e", stroke: "#1d4a4d", strokeWidth: "3" }), /* @__PURE__ */ React.createElement("rect", { x: "350", y: "722", width: "26", height: "12", rx: "3", fill: "#1d4a4d" }), /* @__PURE__ */ React.createElement("rect", { x: "524", y: "722", width: "26", height: "12", rx: "3", fill: "#1d4a4d" }), /* @__PURE__ */ React.createElement("ellipse", { cx: "450", cy: "660", rx: "140", ry: "8", fill: "#4a3220" }), WOOD.map(([d, w], i) => /* @__PURE__ */ React.createElement("path", { key: `w${i}`, d, fill: "none", stroke: "#4a2f1b", strokeWidth: w, strokeLinecap: "round" })), WOOD.map(([d, w], i) => /* @__PURE__ */ React.createElement("path", { key: `h${i}`, d, fill: "none", stroke: "#7a5233", strokeWidth: Math.max(2, w * 0.28), strokeLinecap: "round", opacity: "0.7", transform: "translate(-2 -2)" })), flowers.map((f, i) => /* @__PURE__ */ React.createElement("g", { key: `f${i}`, transform: `translate(${f.x} ${f.y})` }, i % 5 === 0 && /* @__PURE__ */ React.createElement("path", { d: "M0 0 C5 -7 14 -7 19 0 C14 7 5 7 0 0Z", fill: "#5d9b3c", stroke: "#3f7228", strokeWidth: "0.7", transform: `rotate(${i * 53 % 360})` }), /* @__PURE__ */ React.createElement("image", { href: img(f.n, mai), x: -f.s / 2, y: -f.s / 2, width: f.s, height: f.s, transform: `rotate(${f.rot})`, style: { transition: "opacity 0.6s" } }))), packs.map((p) => {
    const done = opened.includes(p.id);
    return /* @__PURE__ */ React.createElement("g", { key: p.id, transform: `translate(${p.x} ${p.y}) rotate(${p.tilt})` }, /* @__PURE__ */ React.createElement("g", { className: S.bsPack, "data-done": done ? "1" : "0", onClick: () => open(p), role: "button", "aria-label": `Bao l\xEC x\xEC ${p.id + 1}` }, /* @__PURE__ */ React.createElement("title", null, done ? "\u0110\xE3 m\u1EDF \u2014 b\u1EA5m \u0111\u1EC3 \u0111\u1ECDc l\u1EA1i" : "B\u1EA5m \u0111\u1EC3 m\u1EDF"), /* @__PURE__ */ React.createElement("line", { x1: "0", y1: "-14", x2: "0", y2: "-5", stroke: "#8a5a2b", strokeWidth: "1.2" }), /* @__PURE__ */ React.createElement("rect", { x: "-9", y: "-5", width: "18", height: "26", rx: "2.5", fill: done ? "#a9645b" : "#d62828", stroke: "#f0b323", strokeWidth: "1.2" }), /* @__PURE__ */ React.createElement("path", { d: "M-9 -5 L0 6 L9 -5", fill: "none", stroke: "#f0b323", strokeWidth: "1.1" }), /* @__PURE__ */ React.createElement("circle", { cx: "0", cy: "8", r: "2.6", fill: "#f0b323" }), /* @__PURE__ */ React.createElement("rect", { x: "-14", y: "-12", width: "28", height: "38", fill: "transparent" })));
  })), cur && /* @__PURE__ */ React.createElement("div", { className: S.bsCard, role: "status" }, /* @__PURE__ */ React.createElement("div", { className: S.bsEnv }, "\u{1F9E7}"), /* @__PURE__ */ React.createElement("p", null, cur.wish), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setCur(null) }, "C\u1EA5t bao l\xEC x\xEC"))));
}
