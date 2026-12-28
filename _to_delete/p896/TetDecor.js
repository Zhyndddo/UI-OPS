"use client";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import styles from "./TetDecor.module.css";
import TetLab from "./TetLab";
export const TET_ENABLED = true;
const FROM = "2026-12-28", TO = "2027-02-20", TET = "2027-02-06";
const PETALS = Array.from({ length: 22 }, (_, i) => [i * 41 % 100, 9 + i * 7 % 9, 13 + i * 5 % 11, -(i * 3.1 % 20), (i % 2 ? 1 : -1) * (14 + i % 4 * 6), i * 53 % 360, (i % 3 === 0 ? -1 : 1) * (180 + i % 5 * 70), i % 3 === 0 ? "dao" : "mai"]);
const HANGS = Array.from({ length: 10 }, (_, i) => ({ left: (i + 0.5) * 10, kind: i % 3 === 1 ? "env" : "lan", w: [22, 26, 20, 24, 28][i % 5], delay: -(i * 0.7 % 4) }));
function Lantern() {
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 42", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("line", { x1: "12", y1: "0", x2: "12", y2: "7", stroke: "#e0a800", strokeWidth: "1" }), /* @__PURE__ */ React.createElement("rect", { x: "7", y: "7", width: "10", height: "3", rx: "1", fill: "#ffc83d" }), /* @__PURE__ */ React.createElement("ellipse", { cx: "12", cy: "21", rx: "10", ry: "11", fill: "#d62828" }), /* @__PURE__ */ React.createElement("path", { d: "M12 10 C5 15 5 27 12 32 C19 27 19 15 12 10Z", fill: "none", stroke: "#ff6b5b", strokeWidth: "0.8", opacity: "0.8" }), /* @__PURE__ */ React.createElement("path", { d: "M12 10 V32", stroke: "#ff6b5b", strokeWidth: "0.8", opacity: "0.7" }), /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "21", r: "3.2", fill: "#ffc83d" }), /* @__PURE__ */ React.createElement("rect", { x: "7", y: "31", width: "10", height: "3", rx: "1", fill: "#ffc83d" }), /* @__PURE__ */ React.createElement("line", { x1: "12", y1: "34", x2: "12", y2: "40", stroke: "#ffc83d", strokeWidth: "1.2" }), /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "40.5", r: "1.4", fill: "#ffc83d" }));
}
function Envelope() {
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 20 36", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("line", { x1: "10", y1: "0", x2: "10", y2: "8", stroke: "#e0a800", strokeWidth: "1" }), /* @__PURE__ */ React.createElement("rect", { x: "2", y: "8", width: "16", height: "26", rx: "2", fill: "#d62828", stroke: "#ffc83d", strokeWidth: "0.8" }), /* @__PURE__ */ React.createElement("path", { d: "M2 8 L10 18 L18 8", fill: "none", stroke: "#ffc83d", strokeWidth: "0.9" }), /* @__PURE__ */ React.createElement("circle", { cx: "10", cy: "23", r: "4", fill: "#ffc83d" }), /* @__PURE__ */ React.createElement("text", { x: "10", y: "26", textAnchor: "middle", fontSize: "7", fontWeight: "700", fill: "#b3151c" }, "\u798F"));
}
export default function TetDecor() {
  const { profile } = useAuth();
  const [today, setToday] = useState("");
  const [preview, setPreview] = useState(false);
  const [off, setOff] = useState(false);
  const [greet, setGreet] = useState("");
  useEffect(() => {
    const t = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    setToday(t);
    try {
      const q = new URLSearchParams(window.location.search).get("tet");
      if (q === "off") setOff(true);
      setPreview(q === "preview");
      if (window.localStorage.getItem("tetDecorOff") === "1") setOff(true);
      const days = Math.round((Date.UTC(...TET.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) - Date.UTC(...t.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) / 864e5);
      let msg = "";
      if (days > 1) msg = `\u{1F3EE} C\xF2n ${days} ng\xE0y n\u1EEFa l\xE0 T\u1EBFt \u0110inh M\xF9i 2027`;
      else if (days === 1) msg = "\u{1F3EE} H\xF4m nay l\xE0 ng\xE0y cu\u1ED1i n\u0103m \u2014 t\u1ED1i nay l\xE0 Giao th\u1EEBa";
      else if (days <= 0 && days >= -4) msg = "\u{1F9E7} Ch\xFAc m\u1EEBng n\u0103m m\u1EDBi \u0110inh M\xF9i 2027 \u2014 v\u1EA1n s\u1EF1 nh\u01B0 \xFD, an khang th\u1ECBnh v\u01B0\u1EE3ng!";
      if (msg && window.localStorage.getItem("tetGreetDay") !== t) {
        window.localStorage.setItem("tetGreetDay", t);
        setGreet(msg);
      }
    } catch {
    }
  }, []);
  const active = TET_ENABLED && !!profile && !!today && (today >= FROM && today <= TO || preview);
  if (!active) return null;
  const toggle = () => {
    const next = !off;
    setOff(next);
    try {
      window.localStorage.setItem("tetDecorOff", next ? "1" : "0");
    } catch {
    }
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, !off && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.strip, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("div", { className: styles.wire }), HANGS.map((h, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: styles.hang, style: { left: `${h.left}%`, width: h.w, marginLeft: -h.w / 2, animationDelay: `${h.delay}s` } }, h.kind === "lan" ? /* @__PURE__ */ React.createElement(Lantern, null) : /* @__PURE__ */ React.createElement(Envelope, null)))), /* @__PURE__ */ React.createElement("div", { className: styles.petals, "aria-hidden": "true" }, PETALS.map(([x, size, dur, delay, sway, r0, spin, kind], i) => /* @__PURE__ */ React.createElement("span", { key: i, className: `${styles.petal} ${styles[kind]}`, style: { left: `${x}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s`, "--sway": `${sway}px`, "--r0": `${r0}deg`, "--spin": `${spin}deg` } }))), greet && /* @__PURE__ */ React.createElement("div", { className: styles.greet, role: "status" }, greet)), /* @__PURE__ */ React.createElement(TetLab, null), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.sw, "data-off": off ? "1" : "0", onClick: toggle, title: off ? "B\u1EADt trang tr\xED T\u1EBFt" : "T\u1EAFt trang tr\xED T\u1EBFt", "aria-label": off ? "B\u1EADt trang tr\xED T\u1EBFt" : "T\u1EAFt trang tr\xED T\u1EBFt", "aria-pressed": !off }, "\u{1F3EE}"));
}
