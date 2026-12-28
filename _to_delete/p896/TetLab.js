"use client";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { chime, crackle } from "./tetSound";
import styles from "./TetDecor.module.css";
const SAMPLE = [
  "Ch\xFAc c\u1EA3 nh\xE0 n\u0103m m\u1EDBi an khang, ticket lu\xF4n xanh, deadline lu\xF4n l\xF9i \u{1F9E7}",
  "N\u0103m M\xF9i ch\xFAc team hit n\u1ED5 li\xEAn ho\xE0n, stream t\u0103ng nh\u01B0 \u0111\xEA v\u1EE1 \u{1F680}",
  "Mong n\u0103m m\u1EDBi kh\xF4ng c\xF2n file thi\u1EBFu credit n\xE0o c\u1EA3 \u{1F64F}",
  "Ch\xFAc m\u1ECDi ng\u01B0\u1EDDi \u0103n T\u1EBFt no n\xEA, s\u1EE9c kho\u1EBB d\u1ED3i d\xE0o \u2764\uFE0F",
  "L\xEC x\xEC n\u0103m nay xin ph\xE9p nh\u1EADn b\u1EB1ng stream nh\xE9 \u{1F604}",
  "Ch\xFAc c\xE1c ngh\u1EC7 s\u0129 c\u1EE7a VIEENT n\u0103m m\u1EDBi b\xECnh an, s\xE1ng t\xE1c th\u1EADt nhi\u1EC1u b\xE0i hay \u{1F3B6}",
  "An khang th\u1ECBnh v\u01B0\u1EE3ng, v\u1EA1n s\u1EF1 nh\u01B0 \xFD!",
  "Ch\xFAc b\u1ED9 ph\u1EADn AR m\xF9a T\u1EBFt \xEDt b\xE1o c\xE1o, nhi\u1EC1u gi\u1EA5c ng\u1EE7 \u{1F634}",
  "C\u1EA7u cho server ng\xE0y T\u1EBFt lu\xF4n xanh v\xE0 kh\xF4ng c\xF3 c\u1EA3nh b\xE1o n\xE0o \u{1F7E2}",
  "N\u0103m m\u1EDBi ti\u1EC1n v\xE0o nh\u01B0 n\u01B0\u1EDBc, ticket ra nh\u01B0 m\u01B0a \u{1F4B0}",
  "Ch\xFAc team Marketing: m\u1ED7i video m\u1ED9t tri\u1EC7u view \u{1F3AC}",
  "Xu\xE2n sang \u0111\xF3n l\u1ED9c, h\u1EA1nh ph\xFAc ng\u1EADp tr\xE0n \u{1F338}"
];
const POINTS = [[88, 70], [78, 86], [70, 76], [14, 52], [24, 70], [34, 60], [70, 38], [60, 56], [66, 46], [22, 20], [30, 36], [26, 28], [52, 12], [48, 28], [42, 20], [56, 22]];
const KEY = "tetLab";
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch (e) {
    return {};
  }
};
const write = (patch) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch }));
  } catch (e) {
  }
};
function Flower({ x, y, color, center, onClick, title, bud }) {
  return /* @__PURE__ */ React.createElement("g", { className: `${styles.bloom} ${bud ? styles.bud : ""}`, onClick, style: { animationDelay: `${(x * 7 + y * 3) % 30 / 10}s` } }, /* @__PURE__ */ React.createElement("title", null, title), [0, 72, 144, 216, 288].map((r) => /* @__PURE__ */ React.createElement("ellipse", { key: r, cx: x, cy: y - 3.6, rx: "2.6", ry: "3.4", fill: color, stroke: "rgba(0,0,0,0.12)", strokeWidth: "0.3", transform: `rotate(${r} ${x} ${y})` })), /* @__PURE__ */ React.createElement("circle", { cx: x, cy: y, r: "1.5", fill: center }), /* @__PURE__ */ React.createElement("circle", { cx: x, cy: y, r: "6", fill: "transparent" }));
}
export default function TetLab() {
  const { realProfile } = useAuth();
  const [ready, setReady] = useState(false);
  const [tree, setTree] = useState(true);
  const [theme, setTheme] = useState(false);
  const [sound, setSound] = useState(true);
  const [mine, setMine] = useState([]);
  const [card, setCard] = useState(null);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    const s = read();
    if (s.tree === false) setTree(false);
    if (s.theme === true) setTheme(true);
    if (s.sound === false) setSound(false);
    if (Array.isArray(s.mine)) setMine(s.mine.slice(0, 2));
    setReady(true);
  }, []);
  const isLab = !!realProfile && realProfile.role === "dev";
  useEffect(() => {
    if (!isLab || !theme) return void 0;
    document.documentElement.setAttribute("data-tettheme", "1");
    return () => document.documentElement.removeAttribute("data-tettheme");
  }, [isLab, theme]);
  if (!ready || !isLab) return null;
  const wishes = [...SAMPLE.map((w, i) => ({ who: `Th\xE0nh vi\xEAn ${i + 1}`, w })), ...mine.map((w) => ({ who: "T\xF4i", w }))];
  const ring = () => {
    if (sound) chime(0.5);
  };
  const open = (i) => {
    setCard(card === i ? null : i);
    ring();
  };
  const lixi = () => {
    setBurst((b) => b + 1);
    ring();
  };
  const save = () => {
    const w = draft.trim().slice(0, 200);
    if (!w) return;
    const next = [...mine, w].slice(-2);
    setMine(next);
    write({ mine: next });
    setDraft("");
    setWriting(false);
    ring();
  };
  const flip = (k, v, set) => {
    set(v);
    write({ [k]: v });
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.labBar }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": tree ? "0" : "1", title: "C\xE2y mai / \u0111\xE0o c\xF3 l\u1EDDi ch\xFAc (b\u1EA3n xem th\u1EED)", onClick: () => flip("tree", !tree, setTree) }, "\u{1F338}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: "Vi\u1EBFt l\u1EDDi ch\xFAc c\u1EE7a t\xF4i (ch\u1EC9 l\u01B0u trong tr\xECnh duy\u1EC7t n\xE0y)", onClick: () => setWriting(true) }, "\u270D\uFE0F"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": theme ? "0" : "1", title: "M\xE0u giao di\u1EC7n T\u1EBFt (\u0111\u1ECF v\xE0ng) cho c\u1EA3 app", onClick: () => flip("theme", !theme, setTheme) }, "\u{1F3A8}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": sound ? "0" : "1", title: sound ? "T\u1EAFt ti\u1EBFng chu\xF4ng" : "B\u1EADt ti\u1EBFng chu\xF4ng", onClick: () => {
    const v = !sound;
    flip("sound", v, setSound);
    if (v) chime(0.5);
  } }, sound ? "\u{1F514}" : "\u{1F515}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: "Ph\xE1o n\u1ED5!", onClick: () => crackle(0.5) }, "\u{1F9E8}"), /* @__PURE__ */ React.createElement("span", { className: styles.labTag }, "B\u1EA3n xem th\u1EED \xB7 ch\u1EC9 t\xE0i kho\u1EA3n dev")), tree && /* @__PURE__ */ React.createElement("div", { className: styles.treeWrap }, card != null && wishes[card] && /* @__PURE__ */ React.createElement("div", { className: styles.card, role: "dialog", "aria-label": "L\u1EDDi ch\xFAc" }, /* @__PURE__ */ React.createElement("b", null, wishes[card].who), wishes[card].w, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: lixi }, "\u{1F9E7} Nh\u1EADn l\xEC x\xEC"), " ", /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setCard(null), style: { background: "#fff", color: "#b3151c" } }, "\u0110\xF3ng"))), /* @__PURE__ */ React.createElement("svg", { className: styles.tree, viewBox: "0 0 100 130", role: "img", "aria-label": "C\xE2y mai \u0111\xE0o" }, /* @__PURE__ */ React.createElement("g", { fill: "none", stroke: "#6b3a1c", strokeLinecap: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M52 128 C50 108 56 92 48 74 C44 64 40 56 34 44", strokeWidth: "4" }), /* @__PURE__ */ React.createElement("path", { d: "M50 100 C62 96 72 92 78 86 C84 80 86 76 88 70", strokeWidth: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M48 80 C38 76 30 74 24 70 C18 64 15 58 14 52", strokeWidth: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M47 72 C54 66 58 60 60 56 C64 50 68 44 70 38", strokeWidth: "1.8" }), /* @__PURE__ */ React.createElement("path", { d: "M40 56 C34 48 30 42 30 36 C28 30 24 24 22 20", strokeWidth: "1.8" }), /* @__PURE__ */ React.createElement("path", { d: "M36 46 C44 40 48 34 48 28 C50 22 52 16 52 12", strokeWidth: "1.6" })), /* @__PURE__ */ React.createElement("rect", { x: "40", y: "124", width: "24", height: "5", rx: "2", fill: "#a0541f" }), POINTS.map(([x, y], i) => {
    const lit = i < wishes.length, mai = i % 2 === 0;
    return /* @__PURE__ */ React.createElement(Flower, { key: i, x, y, bud: !lit, color: mai ? "#ffd23f" : "#ff9db8", center: mai ? "#d9480f" : "#c2255c", title: lit ? `${wishes[i].who}: b\u1EA5m \u0111\u1EC3 xem l\u1EDDi ch\xFAc` : "Ch\u01B0a c\xF3 l\u1EDDi ch\xFAc", onClick: lit ? () => open(i) : void 0 });
  }))), burst > 0 && Array.from({ length: 9 }, (_, k) => /* @__PURE__ */ React.createElement("span", { key: `${burst}-${k}`, className: styles.coin, style: { left: `${300 + k * 22}px`, "--dx": `${(k - 4) * 14}px`, "--rot": `${(k % 2 ? 1 : -1) * (30 + k * 9)}deg`, animationDelay: `${k * 0.06}s` } }, "\u{1F9E7}")), writing && /* @__PURE__ */ React.createElement("div", { className: styles.modalBg, onClick: () => setWriting(false) }, /* @__PURE__ */ React.createElement("div", { className: styles.modal, onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": "L\u1EDDi ch\xFAc c\u1EE7a t\xF4i" }, /* @__PURE__ */ React.createElement("b", null, "\u{1F338} L\u1EDDi ch\xFAc T\u1EBFt c\u1EE7a t\xF4i"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, margin: "4px 0 8px" } }, "B\u1EA3n xem th\u1EED: l\u1EDDi ch\xFAc ch\u1EC9 l\u01B0u trong tr\xECnh duy\u1EC7t n\xE0y (t\u1ED1i \u0111a 2 l\u1EDDi), ch\u01B0a \u0111\u01B0a l\xEAn c\xE2y c\u1EE7a c\u1EA3 nh\xE0."), /* @__PURE__ */ React.createElement("textarea", { value: draft, maxLength: 200, onChange: (e) => setDraft(e.target.value), placeholder: "Ch\xFAc n\u0103m m\u1EDBi\u2026" }), mine.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, marginTop: 6 } }, "\u0110\xE3 c\xF3: ", mine.map((w, i) => /* @__PURE__ */ React.createElement("div", { key: i }, "\u2022 ", w))), /* @__PURE__ */ React.createElement("div", { className: styles.row }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setWriting(false) }, "\u0110\xF3ng"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.go, onClick: save }, "Treo l\xEAn c\xE2y")))));
}
