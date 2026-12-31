"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import styles from "../app/shared.module.css";
import { fmtTime, parseLyrics, toEnhancedLrc, toSbv, spreadLine, shiftAll, checkLines, lineStart } from "./lyricTimer";
const DELAY_KEY = "dnqh-lyric-timer-delay";
const draftKey = (f) => `dnqh-lyric-draft:${f.name}:${f.size}`;
const store = {
  get(k) {
    try {
      return window.localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      window.localStorage.setItem(k, v);
    } catch (e) {
    }
  },
  del(k) {
    try {
      window.localStorage.removeItem(k);
    } catch (e) {
    }
  }
};
const btn = { font: "inherit", fontSize: 13, color: "inherit", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 7, padding: "5px 11px", cursor: "pointer", minHeight: 32 };
const btnOn = { ...btn, borderColor: "var(--accent)", boxShadow: "inset 0 0 0 1px var(--accent)" };
const kbd = { font: "600 11px ui-monospace,Menlo,Consolas,monospace", border: "1px solid var(--border)", borderBottomWidth: 2, borderRadius: 4, padding: "1px 5px", background: "var(--bg)" };
const mono = { fontFamily: "ui-monospace,Menlo,Consolas,monospace", fontVariantNumeric: "tabular-nums" };
export default function LyricTimerPanel({ file, initialText, onDone, onClose }) {
  const [src, setSrc] = useState("");
  const [text, setText] = useState(initialText || "");
  const [lines, setLines] = useState(() => parseLyrics(initialText || ""));
  const [cur, setCur] = useState({ l: 0, w: 0 });
  const [mode, setMode] = useState("word");
  const [delay, setDelay] = useState("0");
  const [rate, setRate] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [note, setNote] = useState("");
  const [ins, setIns] = useState(null);
  const stampedAt = useRef(Date.now());
  const [savedAt, setSavedAt] = useState(null);
  const [review, setReview] = useState(false);
  const [edit, setEdit] = useState(null);
  const videoRef = useRef(null);
  const wordsRef = useRef(null);
  const live = useRef({});
  live.current = { lines, cur, mode, delay };
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    setDelay(store.get(DELAY_KEY) || "0");
    if (!initialText) {
      const d = store.get(draftKey(file));
      if (d) {
        setText(d);
        setLines(parseLyrics(d));
        setNote("\u0110\xE3 m\u1EDF l\u1EA1i b\u1EA3n nh\xE1p \u0111ang l\xE0m d\u1EDF c\u1EE7a MV n\xE0y.");
      }
    }
    return () => URL.revokeObjectURL(url);
  }, [file, initialText]);
  useEffect(() => {
    if (lines.length) {
      store.set(draftKey(file), toEnhancedLrc(lines));
      setSavedAt(/* @__PURE__ */ new Date());
    }
  }, [lines, file]);
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, [rate, src]);
  useEffect(() => {
    const el = wordsRef.current?.querySelector('[data-cur="1"]');
    if (el?.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }, [cur]);
  const check = useMemo(() => checkLines(lines), [lines]);
  const badSet = useMemo(() => new Set(check.issues.map((i) => `${i.l}:${i.w}`)), [check]);
  const playingKey = useMemo(() => {
    let best = "";
    if (playing && (review || Date.now() - stampedAt.current > 21e4)) lines.forEach((L, l) => L.words.forEach((w, i) => {
      if (w.ms !== null && w.ms <= now) best = `${l}:${i}`;
    }));
    return best;
  }, [lines, now, playing, review]);
  const clampCur = (ls, c) => {
    if (!ls.length) return { l: 0, w: 0 };
    const l = Math.min(Math.max(c.l, 0), ls.length - 1);
    return { l, w: Math.min(Math.max(c.w, 0), ls[l].words.length - 1) };
  };
  const step = (ls, c, d) => {
    let l = c.l, w = c.w + d;
    if (w >= ls[l].words.length) {
      l += 1;
      w = 0;
    }
    if (w < 0) {
      l -= 1;
      w = l < 0 ? 0 : ls[l].words.length - 1;
    }
    if (l >= ls.length) {
      l = ls.length - 1;
      w = ls[l].words.length - 1;
    }
    return clampCur(ls, { l, w });
  };
  function stamp() {
    const { lines: ls, cur: c, mode: md, delay: dl } = live.current;
    const v = videoRef.current;
    if (!ls.length || !v) return;
    stampedAt.current = Date.now();
    const t = Math.max(0, Math.round(v.currentTime * 1e3) - (parseInt(dl, 10) || 0));
    if (md === "line") {
      const next = ls.map((L, l) => {
        if (l === c.l) return spreadLine({ ...L, auto: true, words: L.words.map((w, i) => ({ ...w, ms: i === 0 ? t : null })) }, null);
        if (l === c.l - 1 && L.auto && lineStart(L) !== null) return spreadLine({ ...L, words: L.words.map((w, i) => ({ ...w, ms: i === 0 ? w.ms : null })) }, t);
        return L;
      });
      setLines(next);
      setCur({ l: Math.min(c.l + 1, ls.length - 1), w: 0 });
    } else {
      setLines(ls.map((L, l) => l !== c.l ? L : { ...L, auto: false, words: L.words.map((w, i) => i === c.w ? { ...w, ms: t } : w) }));
      setCur(step(ls, c, 1));
    }
  }
  function undo() {
    const { lines: ls, cur: c, mode: md } = live.current;
    if (!ls.length) return;
    if (md === "line") {
      const l = lineStart(ls[c.l]) !== null ? c.l : Math.max(c.l - 1, 0);
      setLines(ls.map((L, i) => i !== l ? L : { ...L, words: L.words.map((w) => ({ ...w, ms: null })) }));
      setCur({ l, w: 0 });
    } else {
      const t = ls[c.l].words[c.w].ms !== null ? c : step(ls, c, -1);
      setLines(ls.map((L, l) => l !== t.l ? L : { ...L, words: L.words.map((w, i) => i === t.w ? { ...w, ms: null } : w) }));
      setCur(t);
    }
  }
  function nudge(d) {
    const { lines: ls, cur: c } = live.current;
    setLines(ls.map((L, l) => l !== c.l ? L : { ...L, auto: false, words: L.words.map((w, i) => i === c.w && w.ms !== null ? { ...w, ms: Math.max(0, w.ms + d) } : w) }));
  }
  const toggle = () => {
    const v = videoRef.current;
    if (v) {
      if (v.paused) v.play();
      else v.pause();
    }
  };
  const seekTo = (ms) => {
    const v = videoRef.current;
    if (v) v.currentTime = Math.max(0, ms / 1e3);
  };
  useEffect(() => {
    function onKey(e) {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "textarea" || tag === "input" && e.target.type !== "range") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const ls = live.current.lines;
      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;
        const ae = document.activeElement;
        if (ae && ae.tagName === "BUTTON") ae.blur();
        stamp();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        undo();
      } else if (e.key === "ArrowRight" && ls.length) {
        e.preventDefault();
        setCur((c) => step(ls, c, 1));
      } else if (e.key === "ArrowLeft" && ls.length) {
        e.preventDefault();
        setCur((c) => step(ls, c, -1));
      } else if (e.key === "[") nudge(-50);
      else if (e.key === "]") nudge(50);
      else if (e.key === "p" || e.key === "P") toggle();
      else if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  function loadText() {
    const ls = parseLyrics(text);
    setLines(ls);
    setCur({ l: 0, w: 0 });
    setNote(ls.length ? `\u0110\xE3 n\u1EA1p ${ls.length} d\xF2ng l\u1EDDi.` : "Ch\u01B0a c\xF3 l\u1EDDi. D\xE1n \xEDt nh\u1EA5t m\u1ED9t d\xF2ng.");
  }
  function commitEdit(save, del) {
    const e = edit;
    setEdit(null);
    if (!save || !e) return;
    const parts = e.v.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      if (!del) return;
      const next = lines.map((L, l) => l !== e.l ? L : { ...L, words: L.words.filter((_, i) => i !== e.w) }).filter((L) => L.words.length);
      setLines(next);
      setCur((c) => clampCur(next, c.l === e.l && c.w > e.w ? { l: c.l, w: c.w - 1 } : c));
      return;
    }
    setLines((ls) => ls.map((L, l) => l !== e.l ? L : { ...L, words: L.words.flatMap((w, i) => i !== e.w ? [w] : parts.map((t, k) => ({ t, ms: k === 0 ? w.ms : null }))) }));
  }
  function addLine(after, v) {
    setIns(null);
    const words = v.trim().split(/\s+/).filter(Boolean).map((t) => ({ t, ms: null }));
    if (!words.length) return;
    const at = Math.min(Math.max(after + 1, 0), lines.length);
    setLines((ls) => [...ls.slice(0, at), { words }, ...ls.slice(at)]);
    setCur((c) => c.l >= at ? { l: c.l + 1, w: c.w } : c);
  }
  function deleteLine(l) {
    const L = lines[l];
    if (!L) return;
    if (lineStart(L) !== null && !window.confirm("Xo\xE1 d\xF2ng n\xE0y? Th\u1EDDi gian \u0111\xE3 ch\u1EA5m c\u1EE7a d\xF2ng s\u1EBD m\u1EA5t.")) return;
    const next = lines.filter((_, i) => i !== l);
    setLines(next);
    setCur((c) => clampCur(next, { l: c.l > l ? c.l - 1 : c.l, w: c.l === l ? 0 : c.w }));
  }
  function clearTimes() {
    setLines((o) => o.map((L) => ({ ...L, words: L.words.map((w) => ({ ...w, ms: null })) })));
    setCur({ l: 0, w: 0 });
  }
  function download(kind = "lrc") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([kind === "sbv" ? toSbv(lines) : toEnhancedLrc(lines)], { type: "text/plain;charset=utf-8" }));
    a.download = file.name.replace(/\.[^.]+$/, "") + "." + kind;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3e3);
  }
  function finish() {
    store.del(draftKey(file));
    onDone(toEnhancedLrc(lines));
  }
  const newLineRow = (after) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", padding: "8px 0 8px 42px", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      autoFocus: true,
      value: ins.v,
      placeholder: "G\xF5 l\u1EDDi c\u1EE7a d\xF2ng m\u1EDBi, Enter \u0111\u1EC3 th\xEAm, Esc \u0111\u1EC3 hu\u1EF7",
      onChange: (e) => setIns({ after, v: e.target.value }),
      onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addLine(after, ins.v);
        } else if (e.key === "Escape") {
          e.preventDefault();
          setIns(null);
        }
      },
      style: { flex: "1 1 260px", padding: "7px 9px", fontSize: 14, border: "2px solid #e08a1e", borderRadius: 7, background: "var(--bg)", color: "inherit" }
    }
  ), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => addLine(after, ins.v) }, "Th\xEAm d\xF2ng"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => setIns(null) }, "Hu\u1EF7"));
  const saveDelay = (v) => {
    setDelay(v);
    store.set(DELAY_KEY, v);
  };
  const complete = check.total > 0 && check.untimed === 0;
  const orderProblems = check.issues.filter((i) => i.kind === "order").length;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 1e3, background: "var(--bg)", color: "var(--text)", overflow: "auto" }, role: "dialog", "aria-label": "L\xE0m l\u1EDDi" }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 1240, margin: "0 auto", padding: "16px 20px 60px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("h2", { style: { fontSize: 19, margin: 0 } }, "L\xE0m l\u1EDDi \u2014 ", file.name), /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", fontSize: 12.5, color: "var(--text-muted)" } }, check.total - check.untimed, " / ", check.total, " ch\u1EEF \u0111\xE3 c\xF3 th\u1EDDi gian", savedAt ? ` \xB7 t\u1EF1 l\u01B0u nh\xE1p ${savedAt.toLocaleTimeString("vi-VN")}` : ""), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => download("lrc"), disabled: !lines.length }, "T\u1EA3i file .lrc"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => download("sbv"), disabled: !lines.length, title: "Ph\u1EE5 \u0111\u1EC1 cho YouTube (t\u1EEBng d\xF2ng, kh\xF4ng c\xF3 gi\u1EDD t\u1EEBng ch\u1EEF)" }, "T\u1EA3i file .sbv"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnPrimary, disabled: !complete || orderProblems > 0, onClick: finish, title: complete ? "" : "C\xF2n ch\u1EEF ch\u01B0a c\xF3 th\u1EDDi gian" }, "D\xF9ng l\u1EDDi n\xE0y"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: onClose }, "\u0110\xF3ng")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(240px, 320px) 1fr", gap: 18, alignItems: "start" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "sticky", top: 12, display: "grid", gap: 10 } }, /* @__PURE__ */ React.createElement(
    "video",
    {
      ref: videoRef,
      src: src || void 0,
      playsInline: true,
      preload: "auto",
      onClick: toggle,
      onPlay: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onTimeUpdate: (e) => setNow(e.currentTarget.currentTime * 1e3),
      style: { width: "100%", maxHeight: 320, background: "#000", borderRadius: 8, cursor: "pointer" }
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnPrimary, style: { padding: "7px 16px" }, onClick: toggle }, playing ? "D\u1EEBng" : "Ph\xE1t"), [0.5, 0.75, 1].map((r) => /* @__PURE__ */ React.createElement("button", { key: r, type: "button", style: rate === r ? btnOn : btn, onClick: () => setRate(r) }, r, "x")), /* @__PURE__ */ React.createElement("span", { style: { ...mono, fontSize: 13, marginLeft: "auto" } }, fmtTime(now))), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnPrimary, style: { padding: "12px 16px", fontSize: 15, fontWeight: 700 }, disabled: !lines.length, onMouseDown: (e) => e.preventDefault(), onClick: stamp, title: "Gi\u1ED1ng ph\xEDm Space" }, "Ghi th\u1EDDi gian (Space)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "range",
      min: "0",
      max: "1000",
      "aria-label": "Tua",
      value: videoRef.current?.duration ? Math.round(now / 1e3 / videoRef.current.duration * 1e3) : 0,
      onChange: (e) => {
        const v = videoRef.current;
        if (v?.duration) v.currentTime = e.target.value / 1e3 * v.duration;
      },
      style: { width: "100%", accentColor: "var(--accent)" }
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-muted)" } }, "C\xE1ch b\u1EA5m:"), /* @__PURE__ */ React.createElement("button", { type: "button", style: mode === "word" ? btnOn : btn, onClick: () => setMode("word") }, "T\u1EEBng ch\u1EEF"), /* @__PURE__ */ React.createElement("button", { type: "button", style: mode === "line" ? btnOn : btn, onClick: () => {
    setMode("line");
    setCur((c) => ({ l: c.l, w: 0 }));
  }, title: "B\u1EA5m m\u1ED9t l\u1EA7n \u1EDF \u0111\u1EA7u m\u1ED7i d\xF2ng, c\xE1c ch\u1EEF t\u1EF1 chia \u0111\u1EC1u" }, "T\u1EEBng d\xF2ng")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-muted)" } }, "S\xE1ng ch\u1EEF \u0111ang h\xE1t:"), /* @__PURE__ */ React.createElement("button", { type: "button", style: review ? btnOn : btn, onClick: () => setReview((v) => !v), title: "B\u1EADt khi nghe l\u1EA1i \u0111\u1EC3 theo d\xF5i ch\u1EEF \u0111ang h\xE1t. T\u1EAFt th\xEC ch\u1EEF ch\u1EC9 s\xE1ng sau kho\u1EA3ng 3,5 ph\xFAt kh\xF4ng b\u1EA5m g\xEC." }, "Xem l\u1EA1i ", review ? "\xB7 b\u1EADt" : "\xB7 t\u1EAFt")), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "center", fontSize: 12.5 }, title: "Tay th\u01B0\u1EDDng b\u1EA5m tr\u1EC5 h\u01A1n ti\u1EBFng h\xE1t m\u1ED9t ch\xFAt. S\u1ED1 n\xE0y \u0111\u01B0\u1EE3c tr\u1EEB v\xE0o m\u1ED7i l\u1EA7n b\u1EA5m." }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-muted)" } }, "B\xF9 tr\u1EC5 tay (ms)"), /* @__PURE__ */ React.createElement("input", { value: delay, inputMode: "numeric", onChange: (e) => saveDelay(e.target.value.replace(/[^\d]/g, "")), style: { width: 70, padding: "5px 7px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg)", color: "inherit", textAlign: "right" } })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-muted)" } }, "D\u1EDDi t\u1EA5t c\u1EA3:"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => setLines((o) => shiftAll(o, -100)) }, "s\u1EDBm 0,1s"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => setLines((o) => shiftAll(o, 100)) }, "tr\u1EC5 0,1s")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-muted)", lineHeight: 1.9 } }, /* @__PURE__ */ React.createElement("span", { style: kbd }, "B\u1EA5m ch\u1EEF"), " nghe t\u1EEB ch\u1EEF \u0111\xF3 \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "Shift"), "+b\u1EA5m ch\u1ECDn ch\u1EEF \u0111\u1EC3 ch\u1EA5m l\u1EA1i \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "B\u1EA5m \u0111\xFAp"), " s\u1EEDa ch\u1EEF (xo\xE1 tr\u1ED1ng + Enter = xo\xE1 ch\u1EEF) \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "Space"), " ghi th\u1EDDi gian \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "\u232B"), " b\u1EA5m l\u1EA1i ch\u1EEF tr\u01B0\u1EDBc \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "\u2190"), " ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "\u2192"), " ch\u1ECDn ch\u1EEF \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "["), " ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "]"), " ch\u1EC9nh 0,05s \xB7 ", /* @__PURE__ */ React.createElement("span", { style: kbd }, "P"), " ph\xE1t / d\u1EEBng")), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("details", { open: !lines.length, style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", fontSize: 13, fontWeight: 600 } }, "L\u1EDDi b\xE0i h\xE1t (d\xE1n v\xE0o \u0111\xE2y)"), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      value: text,
      onChange: (e) => setText(e.target.value),
      spellCheck: false,
      placeholder: "B\xE0 con ai c\u0169ng khen\nHai t\u1EE5i b\xE2y g\xE1i hi\u1EC1n trai t\xE0i",
      style: { width: "100%", boxSizing: "border-box", minHeight: 130, marginTop: 8, font: "13px/1.5 ui-monospace,Menlo,Consolas,monospace", background: "var(--bg)", color: "inherit", border: "1px solid var(--border)", borderRadius: 7, padding: 10, resize: "vertical" }
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 6, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: loadText }, "N\u1EA1p l\u1EDDi"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: clearTimes, disabled: !lines.length }, "Xo\xE1 h\u1EBFt th\u1EDDi gian"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, "M\u1ED7i d\xF2ng ch\u1EEF = m\u1ED9t d\xF2ng tr\xEAn video. Nh\u1EADn l\u1EDDi th\u01B0\u1EDDng, LRC, ho\u1EB7c LRC t\u1EEBng ch\u1EEF."))), note && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "var(--text-muted)", marginBottom: 8 } }, note), check.issues.length > 0 && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox, style: { fontSize: 12.5, marginBottom: 10 } }, check.issues.slice(0, 6).map((i, k) => /* @__PURE__ */ React.createElement("div", { key: k }, i.msg)), check.issues.length > 6 && /* @__PURE__ */ React.createElement("div", null, "... v\xE0 ", check.issues.length - 6, " ch\u1ED7 n\u1EEFa."), orderProblems > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, "S\u1EEDa c\xE1c ch\u1EEF sai th\u1EE9 t\u1EF1 tr\u01B0\u1EDBc khi d\xF9ng (ch\u1ECDn ch\u1EEF r\u1ED3i b\u1EA5m Space l\u1EA1i, ho\u1EB7c [ ]).")), /* @__PURE__ */ React.createElement("div", { ref: wordsRef }, lines.length > 0 && ins?.after !== -1 && /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn, fontSize: 12, marginBottom: 6 }, onClick: () => setIns({ after: -1, v: "" }) }, "\uFF0B Th\xEAm d\xF2ng \u1EDF \u0111\u1EA7u"), ins?.after === -1 && newLineRow(-1), lines.map((L, l) => /* @__PURE__ */ React.createElement(Fragment, { key: l }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 0", borderTop: l ? "1px solid var(--border)" : "none" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      style: { ...btn, padding: "2px 9px", minHeight: 30, flex: "none" },
      title: "Ph\xE1t t\u1EEB d\xF2ng n\xE0y",
      onClick: () => {
        const s = lineStart(L);
        if (s !== null) seekTo(s - 300);
        setCur({ l, w: 0 });
        videoRef.current?.play();
      }
    },
    "\u25B6"
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, minWidth: 0 } }, L.words.map((w, i) => {
    const k = `${l}:${i}`, isCur = cur.l === l && (mode === "line" || cur.w === i);
    return edit && edit.l === l && edit.w === i ? /* @__PURE__ */ React.createElement(
      "input",
      {
        key: i,
        autoFocus: true,
        value: edit.v,
        onChange: (ev) => setEdit({ ...edit, v: ev.target.value }),
        onFocus: (ev) => ev.target.select(),
        onKeyDown: (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            commitEdit(true, true);
          } else if (ev.key === "Escape") {
            ev.preventDefault();
            commitEdit(false);
          }
        },
        onBlur: () => commitEdit(true),
        "aria-label": "S\u1EEDa ch\u1EEF",
        style: { width: Math.max(70, edit.v.length * 11 + 28), padding: "6px 8px", fontSize: 14, border: "2px solid #e08a1e", borderRadius: 7, background: "var(--bg)", color: "inherit" }
      }
    ) : /* @__PURE__ */ React.createElement(
      "button",
      {
        key: i,
        type: "button",
        "data-cur": cur.l === l && cur.w === i ? "1" : void 0,
        title: "B\u1EA5m: nghe t\u1EEB ch\u1EEF n\xE0y \xB7 Shift+b\u1EA5m: ch\u1ECDn \u0111\u1EC3 ch\u1EA5m l\u1EA1i \xB7 B\u1EA5m \u0111\xFAp: s\u1EEDa ch\u1EEF",
        onDoubleClick: () => setEdit({ l, w: i, v: w.t }),
        onClick: (ev) => {
          if (ev.shiftKey || w.ms === null) {
            setCur({ l, w: mode === "line" ? 0 : i });
            return;
          }
          seekTo(w.ms - 300);
          videoRef.current?.play();
        },
        style: {
          ...btn,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          padding: "4px 9px",
          minHeight: 0,
          textAlign: "left",
          background: playingKey === k ? "var(--accent)" : w.ms !== null ? "var(--bg-hover)" : "var(--bg)",
          color: playingKey === k ? "var(--accent-on)" : "inherit",
          borderColor: badSet.has(k) ? "#b00020" : isCur ? "#e08a1e" : "var(--border)",
          boxShadow: isCur ? "0 0 0 2px #e08a1e" : "none"
        }
      },
      /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 500 } }, w.t),
      /* @__PURE__ */ React.createElement("span", { style: { ...mono, fontSize: 11, opacity: 0.7 } }, w.ms === null ? "--:--.--" : fmtTime(w.ms))
    );
  })), /* @__PURE__ */ React.createElement("div", { style: { marginLeft: "auto", display: "flex", gap: 4, flex: "none" } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn, padding: "2px 8px", minHeight: 30 }, title: "Th\xEAm m\u1ED9t d\xF2ng m\u1EDBi ngay d\u01B0\u1EDBi d\xF2ng n\xE0y", onClick: () => setIns({ after: l, v: "" }) }, "\uFF0B"), /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn, padding: "2px 8px", minHeight: 30 }, title: "Xo\xE1 d\xF2ng n\xE0y", onClick: () => deleteLine(l) }, "\u{1F5D1}"))), ins?.after === l && newLineRow(l))))))));
}
