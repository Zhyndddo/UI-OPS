"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { chime, crackle } from "./tetSound";
import TetBranch, { NOTES } from "./TetBranch";
import TetRadio from "./TetRadio";
import TetBonsai, { Lantern } from "./TetBonsai";
import { Booth, HiddenPackage, Reveal, TreePackage } from "./TetBooth";
import useTetChips from "./useTetChips";
import styles from "./TetDecor.module.css";
import S from "./TetLab.module.css";
const SHOW_BRANCH = false;
const WIND_RANGE = [4, 4];
const KEY = "tetLab2";
const SAMPLE = [
  "Ch\xFAc c\u1EA3 nh\xE0 n\u0103m m\u1EDBi an khang, ticket lu\xF4n xanh, deadline lu\xF4n l\xF9i \u{1F9E7}",
  "N\u0103m M\xF9i ch\xFAc team hit n\u1ED5 li\xEAn ho\xE0n, stream t\u0103ng nh\u01B0 \u0111\xEA v\u1EE1 \u{1F680}",
  "Mong n\u0103m m\u1EDBi kh\xF4ng c\xF2n file thi\u1EBFu credit n\xE0o c\u1EA3 \u{1F64F}",
  "Ch\xFAc m\u1ECDi ng\u01B0\u1EDDi \u0103n T\u1EBFt no n\xEA, s\u1EE9c kho\u1EBB d\u1ED3i d\xE0o \u2764\uFE0F",
  "L\xEC x\xEC n\u0103m nay xin ph\xE9p nh\u1EADn b\u1EB1ng stream nh\xE9 \u{1F604}",
  "Ch\xFAc c\xE1c ngh\u1EC7 s\u0129 c\u1EE7a VIEENT n\u0103m m\u1EDBi b\xECnh an, s\xE1ng t\xE1c th\u1EADt nhi\u1EC1u b\xE0i hay \u{1F3B6}"
];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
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
export default function TetLab() {
  const { realProfile } = useAuth();
  const chips = useTetChips();
  const [ready, setReady] = useState(false);
  const [desktop, setDesktop] = useState(true);
  const [color, setColor] = useState("mai");
  const [pin, setPin] = useState(null);
  const [unlocked, setUnlocked] = useState({ mai: false, dao: false });
  const [letters, setLetters] = useState([]);
  const [theme, setTheme] = useState(false);
  const [sound, setSound] = useState(true);
  const [radio, setRadio] = useState(false);
  const [mine, setMine] = useState([]);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [wind, setWind] = useState(null);
  const [clicks, setClicks] = useState(0);
  const [target, setTarget] = useState(() => rnd(WIND_RANGE[0], WIND_RANGE[1]));
  const [note, setNote] = useState(null);
  const [pack, setPack] = useState(null);
  const [found, setFound] = useState(null);
  const [booth, setBooth] = useState(false);
  const [bonsai, setBonsai] = useState(false);
  const [showPack, setShowPack] = useState(true);
  const timer = useRef(null);
  useEffect(() => {
    const s = read();
    if (s.color === "mai" || s.color === "dao") setColor(s.color);
    if (s.pin === "mai" || s.pin === "dao") {
      setPin(s.pin);
      setColor(s.pin);
    }
    if (s.unlocked) setUnlocked({ mai: !!s.unlocked.mai, dao: !!s.unlocked.dao });
    if (Array.isArray(s.letters)) setLetters(s.letters.slice(-6));
    if (s.theme === true) setTheme(true);
    if (s.sound === false) setSound(false);
    if (s.radio === true) setRadio(true);
    if (s.showPack === false) setShowPack(false);
    if (Array.isArray(s.mine)) setMine(s.mine.slice(0, 2));
    setReady(true);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 769px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const isLab = !!realProfile && realProfile.role === "dev";
  useEffect(() => {
    if (!isLab || !theme) return void 0;
    const el = document.documentElement;
    el.setAttribute("data-tettheme", "1");
    try {
      const t = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).split("-").map(Number);
      const days = Math.round((Date.UTC(2027, 1, 6) - Date.UTC(t[0], t[1] - 1, t[2])) / 864e5);
      el.style.setProperty("--tet-heat", String(Math.min(1, Math.max(0, 1 - days / 40)).toFixed(2)));
    } catch (e) {
    }
    return () => {
      el.removeAttribute("data-tettheme");
      el.style.removeProperty("--tet-heat");
    };
  }, [isLab, theme]);
  useEffect(() => {
    if (!isLab || !desktop || pack || found || booth) return void 0;
    timer.current = setTimeout(() => setPack({ left: rnd(8, 82) + "%" }), rnd(40, 110) * 1e3);
    return () => clearTimeout(timer.current);
  }, [isLab, desktop, pack, found, booth]);
  const ring = useCallback(() => {
    if (sound) chime(0.5);
  }, [sound]);
  const startWind = useCallback((c) => {
    setWind((w) => w || { id: Date.now(), color: c });
  }, []);
  const toggle = () => {
    const next = pin ? pin : color === "mai" ? "dao" : "mai";
    if (!pin) {
      setColor(next);
      write({ color: next });
    }
    ring();
    if (!desktop || wind) return;
    const n = clicks + 1;
    if (n >= target) {
      setClicks(0);
      setTarget(rnd(WIND_RANGE[0], WIND_RANGE[1]));
      startWind(next);
    } else setClicks(n);
  };
  const windDone = (c) => {
    setWind(null);
    setLetters((ls) => {
      const same = ls.filter((x) => x.color === c).slice(-1);
      const next = [...ls.filter((x) => x.color !== c), ...same, { id: `L${Date.now()}`, color: c, read: false }];
      write({ letters: next });
      return next;
    });
  };
  const openLetter = (id) => {
    const l = letters.find((x) => x.id === id);
    if (!l) return;
    setNote(l);
    ring();
    const next = letters.map((x) => x.id === id ? { ...x, read: true } : x);
    setLetters(next);
    const u = { ...unlocked, [l.color]: true };
    setUnlocked(u);
    write({ letters: next, unlocked: u });
  };
  const doPin = (c) => {
    const next = pin === c ? null : c;
    setPin(next);
    if (next) setColor(next);
    write({ pin: next, color: next || color });
    ring();
  };
  const flip = (k, v, set) => {
    set(v);
    write({ [k]: v });
  };
  const save = () => {
    const w = draft.trim().slice(0, 200);
    if (!w) return;
    const next = [...mine, w].slice(-2);
    setMine(next);
    write({ mine: next });
    setDraft("");
    ring();
  };
  const grab = async () => {
    setPack(null);
    const r = await chips.claim();
    setFound(r);
  };
  if (!ready || !isLab) return null;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, SHOW_BRANCH && /* @__PURE__ */ React.createElement(TetBranch, { desktop, color, pin, unlocked, letters, onToggle: toggle, onPin: doPin, onOpenLetter: openLetter, wind: desktop ? wind : null, onWindDone: windDone }), desktop && radio && /* @__PURE__ */ React.createElement(TetRadio, null), desktop && pack && !found && /* @__PURE__ */ React.createElement(HiddenPackage, { left: pack.left, onFind: grab }), chips.st.unlocked && showPack && /* @__PURE__ */ React.createElement(TreePackage, { onOpen: () => setBooth(true) }), booth && /* @__PURE__ */ React.createElement(Booth, { chips, onClose: () => setBooth(false) }), found && /* @__PURE__ */ React.createElement(Reveal, { found, onClose: () => setFound(null) }), bonsai && /* @__PURE__ */ React.createElement(TetBonsai, { onClose: () => setBonsai(false) }), desktop && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Lantern, { className: `${S.topLan} ${S.topLanL}`, uid: "tlL" }), /* @__PURE__ */ React.createElement(Lantern, { className: `${S.topLan} ${S.topLanR}`, uid: "tlR" })), !bonsai && /* @__PURE__ */ React.createElement("button", { type: "button", className: S.spark, title: "M\u1EDF c\xE2y mai \u0111\xE0o \xB7 100 bao l\xEC x\xEC (m\u1ED7i ng\xE0y m\u1ED9t bao)", "aria-label": "M\u1EDF c\xE2y mai \u0111\xE0o, 100 bao l\xEC x\xEC", onClick: () => setBonsai(true) }, /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "\u{1F9E7}")), /* @__PURE__ */ React.createElement("div", { className: styles.labBar }, desktop && /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": radio ? "0" : "1", title: "Tivi T\u1EBFt (YouTube)", onClick: () => flip("radio", !radio, setRadio) }, "\u{1F4FA}"), desktop && SHOW_BRANCH && /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: `Th\u1EED gi\xF3 ngay (\u0111\u1EBFm ${clicks}/${target} l\u1EA7n b\u1EA5m c\xE0nh)`, onClick: () => {
    if (!wind) startWind(color);
  } }, "\u{1F32C}\uFE0F"), desktop && /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: "Th\u1EED: th\u1EA3 m\u1ED9t g\xF3i l\xEC x\xEC b\xED \u1EA9n", onClick: () => setPack({ left: rnd(10, 80) + "%" }) }, "\u{1F4E6}"), chips.st.unlocked && /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": showPack ? "0" : "1", title: showPack ? "\u1EA8n g\xF3i l\xEC x\xEC th\u01B0\u01A1ng nh\xE2n" : "Hi\u1EC7n g\xF3i l\xEC x\xEC th\u01B0\u01A1ng nh\xE2n (d\xEDnh thanh tr\xEAn c\xF9ng)", onClick: () => flip("showPack", !showPack, setShowPack) }, "\u{1F9E7}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: "L\u1EDDi ch\xFAc T\u1EBFt", onClick: () => setWriting(true) }, "\u270D\uFE0F"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: "C\xE2y mai / \u0111\xE0o bonsai \xB7 100 bao l\xEC x\xEC", onClick: () => setBonsai(true) }, "\u{1F333}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": theme ? "0" : "1", title: "M\xE0u giao di\u1EC7n T\u1EBFt (\u0111\u1ECF v\xE0ng) cho c\u1EA3 app", onClick: () => flip("theme", !theme, setTheme) }, "\u{1F3A8}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, "data-off": sound ? "0" : "1", title: sound ? "T\u1EAFt ti\u1EBFng chu\xF4ng" : "B\u1EADt ti\u1EBFng chu\xF4ng", onClick: () => {
    const v = !sound;
    flip("sound", v, setSound);
    if (v) chime(0.5);
  } }, "\u{1F514}"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.labBtn, title: "Ph\xE1o n\u1ED5!", onClick: () => crackle(0.5) }, "\u{1F9E8}"), /* @__PURE__ */ React.createElement("span", { className: styles.labTag }, "B\u1EA3n xem th\u1EED \xB7 ch\u1EC9 t\xE0i kho\u1EA3n dev", desktop ? ` \xB7 \u{1F32C}\uFE0F ${clicks}/${target}` : "")), note && /* @__PURE__ */ React.createElement("div", { className: S.noteBg, onClick: () => setNote(null) }, /* @__PURE__ */ React.createElement("div", { className: S.note, onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": "Th\u01B0 c\u1EE7a gi\xF3" }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 28 } }, "\u{1F48C}"), /* @__PURE__ */ React.createElement("p", null, NOTES[note.color]), /* @__PURE__ */ React.createElement("small", null, unlocked[note.color] ? `M\u1ED9t n\u1EE5 \u0111\u1EB7c bi\u1EC7t \u0111\xE3 n\u1EDF tr\xEAn c\xE0nh: b\u1EA5m v\xE0o \u0111\u1EC3 ghim c\xE2y lu\xF4n n\u1EDF hoa ${note.color === "dao" ? "\u0111\xE0o" : "mai"}.` : ""), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setNote(null) }, "C\u1EA5t th\u01B0")))), writing && /* @__PURE__ */ React.createElement("div", { className: styles.modalBg, onClick: () => setWriting(false) }, /* @__PURE__ */ React.createElement("div", { className: styles.modal, onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": "L\u1EDDi ch\xFAc T\u1EBFt" }, /* @__PURE__ */ React.createElement("b", null, "\u{1F338} L\u1EDDi ch\xFAc T\u1EBFt"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, margin: "6px 0", maxHeight: 130, overflow: "auto" } }, SAMPLE.map((w, i) => /* @__PURE__ */ React.createElement("div", { key: i }, "\u2022 ", /* @__PURE__ */ React.createElement("b", null, "Th\xE0nh vi\xEAn ", i + 1, ":"), " ", w)), mine.map((w, i) => /* @__PURE__ */ React.createElement("div", { key: `m${i}` }, "\u2022 ", /* @__PURE__ */ React.createElement("b", null, "T\xF4i:"), " ", w))), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, margin: "4px 0 8px" } }, "B\u1EA3n xem th\u1EED: l\u1EDDi ch\xFAc c\u1EE7a b\u1EA1n (t\u1ED1i \u0111a 2) ch\u1EC9 l\u01B0u trong tr\xECnh duy\u1EC7t n\xE0y."), /* @__PURE__ */ React.createElement("textarea", { value: draft, maxLength: 200, onChange: (e) => setDraft(e.target.value), placeholder: "Ch\xFAc n\u0103m m\u1EDBi\u2026" }), /* @__PURE__ */ React.createElement("div", { className: styles.row }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setWriting(false) }, "\u0110\xF3ng"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.go, onClick: save }, "L\u01B0u")))));
}
