"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "../../../lib/AppShell";
import styles from "../../shared.module.css";
import LyricTimerPanel from "../../../lib/LyricTimerPanel";
const HELPER = "http://127.0.0.1:7421";
const VIDEO_RE = /\.(mp4|mov|m4v|mkv|webm)$/i;
const AUDIO_RE = /\.(mp3|m4a|wav|aac|flac|ogg|opus)$/i;
const isAudio = (f) => !!f && ((f.type || "").startsWith("audio/") || AUDIO_RE.test(f.name));
const MV_ACCEPT = "video/*,audio/*,.mkv,.mp3,.m4a,.wav,.aac,.flac,.ogg,.opus";
const STEPS = ["Ch\u1EDD", "T\u1EA1o d\u1EF1 \xE1n", "\u0110\u1EB7t l\u1EDDi", "D\u1EF1ng video", "Xong"];
let uid = 0;
const baseName = (n) => n.replace(/\.[^.]+$/, "");
const guessTitle = (n) => baseName(n).replace(/[-_]+/g, " ").trim().toUpperCase();
const newRow = (mv = null, lrc = null) => ({ id: ++uid, mv, lrc, title: mv ? guessTitle(mv.name) : "", artist: "", offset: "0", state: "", step: 0, video: "", error: "", jobId: "" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cell = { padding: "6px 8px", borderBottom: "1px solid var(--border)", verticalAlign: "middle", fontSize: 13 };
const th = { ...cell, fontWeight: 700, background: "var(--bg-hover)", textAlign: "left", whiteSpace: "nowrap" };
const inp = { width: "100%", boxSizing: "border-box", padding: "6px 8px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg)", color: "inherit", fontFamily: "inherit" };
const fileBtn = { ...inp, cursor: "pointer", textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 190 };
export default function LyricVideoPage() {
  const [helper, setHelper] = useState("checking");
  const [rows, setRows] = useState([newRow()]);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState("");
  const [timer, setTimer] = useState(null);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const stopRef = useRef(false);
  const checkHelper = useCallback(async () => {
    try {
      const r = await fetch(`${HELPER}/status`, { cache: "no-store" });
      if (r.ok) {
        setHelper("ok");
        return "ok";
      }
    } catch (e) {
    }
    try {
      await fetch(`${HELPER}/status`, { mode: "no-cors", cache: "no-store" });
      setHelper("blocked");
      return "blocked";
    } catch (e) {
      setHelper("off");
      return "off";
    }
  }, []);
  useEffect(() => {
    checkHelper();
    const t = setInterval(() => {
      if (!stopRef.current) checkHelper();
    }, 8e3);
    return () => clearInterval(t);
  }, [checkHelper]);
  const upd = (id, patch) => setRows((o) => o.map((r) => r.id === id ? { ...r, ...patch } : r));
  const pickFile = (id, key, accept) => {
    const el = document.createElement("input");
    el.type = "file";
    el.accept = accept;
    el.onchange = () => {
      const f = el.files?.[0];
      if (!f) return;
      const cur = rowsRef.current.find((r) => r.id === id);
      upd(id, key === "mv" && cur && !cur.title ? { mv: f, title: guessTitle(f.name) } : { [key]: f });
    };
    el.click();
  };
  function addMany(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    const lrcs = new Map(files.filter((f) => /\.lrc$/i.test(f.name)).map((f) => [baseName(f.name).toLowerCase(), f]));
    const vids = files.filter((f) => VIDEO_RE.test(f.name) || isAudio(f));
    if (!vids.length) {
      setMsg("Kh\xF4ng th\u1EA5y file video ho\u1EB7c \xE2m thanh n\xE0o trong c\xE1c file v\u1EEBa ch\u1ECDn.");
      return;
    }
    const add = vids.map((v) => newRow(v, lrcs.get(baseName(v.name).toLowerCase()) || null));
    setRows((o) => [...o.filter((r) => r.mv || r.lrc || r.title || r.artist), ...add]);
    const noLrc = add.filter((r) => !r.lrc).length;
    setMsg(`\u0110\xE3 th\xEAm ${add.length} b\xE0i.` + (noLrc ? ` ${noLrc} b\xE0i ch\u01B0a c\xF3 file l\u1EDDi tr\xF9ng t\xEAn \u2014 ch\u1ECDn tay.` : ""));
  }
  async function openTimer(r) {
    if (!r.mv) {
      setMsg("Ch\u1ECDn MV ho\u1EB7c file \xE2m thanh tr\u01B0\u1EDBc r\u1ED3i m\u1EDBi l\xE0m l\u1EDDi.");
      return;
    }
    let text = "";
    if (r.lrc) {
      try {
        text = await r.lrc.text();
      } catch (e) {
        text = "";
      }
    }
    setTimer({ id: r.id, file: r.mv, text });
  }
  function timerDone(lrcText) {
    const name = baseName(timer.file.name) + ".lrc";
    upd(timer.id, { lrc: new File([lrcText], name, { type: "text/plain" }), offset: "0" });
    setMsg(`\u0110\xE3 g\u1EAFn l\u1EDDi v\u1EEBa l\xE0m (${name}) v\xE0o b\xE0i, offset = 0.`);
    setTimer(null);
  }
  const problem = (r) => !r.mv ? "thi\u1EBFu MV" : isAudio(r.mv) ? "file \xE2m thanh: d\xF9ng \u0111\u1EC3 l\xE0m file l\u1EDDi, ch\u01B0a d\u1EF1ng \u0111\u01B0\u1EE3c video (c\u1EA7n file MV)" : !r.lrc ? "thi\u1EBFu file l\u1EDDi" : !r.title.trim() ? "thi\u1EBFu t\xEAn b\xE0i" : !r.artist.trim() ? "thi\u1EBFu ca s\u0129" : !/^-?\d+$/.test(String(r.offset).trim() || "0") ? "offset ph\u1EA3i l\xE0 s\u1ED1 (mili gi\xE2y)" : "";
  const todo = rows.filter((r) => r.state !== "done");
  const ready = todo.filter((r) => !problem(r));
  async function upload(file) {
    const r = await fetch(`${HELPER}/upload?name=${encodeURIComponent(file.name)}`, { method: "PUT", body: file });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "kh\xF4ng ch\xE9p \u0111\u01B0\u1EE3c file");
    return j.path;
  }
  async function renderOne(row) {
    upd(row.id, { state: "uploading", step: 0, error: "", video: "" });
    const mv = await upload(row.mv), lrc = await upload(row.lrc);
    const r = await fetch(`${HELPER}/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mv, lrc, title: row.title.trim(), artist: row.artist.trim(), offset_ms: parseInt(String(row.offset).trim() || "0", 10) })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "helper t\u1EEB ch\u1ED1i");
    upd(row.id, { state: "running", jobId: j.id });
    for (; ; ) {
      await sleep(2e3);
      const s = await (await fetch(`${HELPER}/jobs/${j.id}`, { cache: "no-store" })).json();
      upd(row.id, { step: s.step || 0 });
      if (s.state === "done") {
        upd(row.id, { state: "done", step: 4, video: s.video });
        return;
      }
      if (s.state === "failed") throw new Error((s.log || []).slice(-1)[0] || "d\u1EF1ng video l\u1ED7i");
    }
  }
  async function renderAll() {
    if (await checkHelper() !== "ok") {
      setMsg("Ch\u01B0a k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c ch\u01B0\u01A1ng tr\xECnh tr\xEAn m\xE1y (xem h\u01B0\u1EDBng d\u1EABn b\xEAn d\u01B0\u1EDBi).");
      return;
    }
    const list = rowsRef.current.filter((r) => r.state !== "done" && !problem(r));
    if (!list.length) {
      setMsg("Ch\u01B0a c\xF3 b\xE0i n\xE0o \u0111\u1EE7 th\xF4ng tin.");
      return;
    }
    setRunning(true);
    stopRef.current = true;
    setMsg("");
    let ok = 0, bad = 0;
    for (const row of list) {
      try {
        await renderOne(row);
        ok += 1;
      } catch (e) {
        bad += 1;
        upd(row.id, { state: "failed", error: e?.message || String(e) });
      }
    }
    stopRef.current = false;
    setRunning(false);
    setMsg(`Xong: ${ok} video` + (bad ? `, ${bad} l\u1ED7i (s\u1EEDa r\u1ED3i b\u1EA5m d\u1EF1ng l\u1EA1i \u2014 b\xE0i \u0111\xE3 xong kh\xF4ng d\u1EF1ng l\u1EA1i).` : "."));
  }
  async function openInConcat(row) {
    try {
      const o = await (await fetch(`${HELPER}/jobs/${row.jobId}/open`, { cache: "no-store" })).json();
      setMsg(o.auto ? `\u0110\xE3 m\u1EDF d\u1EF1 \xE1n ${o.project} trong Concat.` : `\u0110\xE3 m\u1EDF Concat \u2014 b\u1EA5m d\u1EF1 \xE1n ${o.project} trong m\u1EE5c G\u1EA7n \u0111\xE2y.`);
    } catch (e) {
      setMsg("Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c Concat (ch\u01B0\u01A1ng tr\xECnh tr\xEAn m\xE1y \u0111\xE3 t\u1EAFt ho\u1EB7c v\u1EEBa kh\u1EDFi \u0111\u1ED9ng l\u1EA1i?).");
    }
  }
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pill = helper === "ok" ? ["\u0110\xE3 k\u1EBFt n\u1ED1i ch\u01B0\u01A1ng tr\xECnh tr\xEAn m\xE1y", "#0a7a2f"] : helper === "checking" ? ["\u0110ang ki\u1EC3m tra...", "var(--text-muted)"] : helper === "blocked" ? ["Ch\u01B0\u01A1ng tr\xECnh \u0111ang ch\u1EA1y nh\u01B0ng ch\u01B0a cho ph\xE9p trang n\xE0y", "#b26a00"] : ["Ch\u01B0a th\u1EA5y ch\u01B0\u01A1ng tr\xECnh tr\xEAn m\xE1y", "#b00020"];
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("main", { style: { maxWidth: 1180, margin: "0 auto", padding: "28px 20px 80px" } }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "Tools \xB7 th\u1EED nghi\u1EC7m"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "Lyric video \u2014 \u0110\u0129a Nh\u1EA1c Qu\xEA H\u01B0\u01A1ng"), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-muted)", fontSize: 13.5, margin: "6px 0 14px", maxWidth: 760 } }, "MV + file l\u1EDDi t\u1EEBng ch\u1EEF (LRC) + t\xEAn b\xE0i + ca s\u0129 \u2192 video. Video \u0111\u01B0\u1EE3c d\u1EF1ng ngay tr\xEAn m\xE1y c\u1EE7a b\u1EA1n b\u1EB1ng Concat; file kh\xF4ng t\u1EA3i l\xEAn website."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: pill[1] } }, /* @__PURE__ */ React.createElement("span", { style: { width: 9, height: 9, borderRadius: 9, background: pill[1], display: "inline-block" } }), pill[0]), helper !== "ok" && /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, onClick: checkHelper }, "Ki\u1EC3m tra l\u1EA1i")), (helper === "off" || helper === "blocked") && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox, style: { marginBottom: 16, fontSize: 13.5, lineHeight: 1.6 } }, helper === "off" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("b", null, "Ch\u01B0a th\u1EA5y ch\u01B0\u01A1ng tr\xECnh DNQH tr\xEAn m\xE1y n\xE0y."), /* @__PURE__ */ React.createElement("div", null, "1. M\u1EDF th\u01B0 m\u1EE5c ", /* @__PURE__ */ React.createElement("code", null, "concat-dia-nhac-que-huong"), " v\xE0 b\u1EA5m \u0111\xFAp ", /* @__PURE__ */ React.createElement("code", null, "start-helper.command"), " (\u0111\u1EC3 c\u1EEDa s\u1ED5 \u0111\xF3 m\u1EDF)."), /* @__PURE__ */ React.createElement("div", null, "2. D\xF9ng Chrome ho\u1EB7c Edge. N\u1EBFu tr\xECnh duy\u1EC7t h\u1ECFi quy\u1EC1n truy c\u1EADp thi\u1EBFt b\u1ECB trong m\u1EA1ng n\u1ED9i b\u1ED9, ch\u1ECDn Cho ph\xE9p."), /* @__PURE__ */ React.createElement("div", null, "3. B\u1EA5m ", /* @__PURE__ */ React.createElement("b", null, "Ki\u1EC3m tra l\u1EA1i"), ".")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("b", null, "Ch\u01B0\u01A1ng tr\xECnh \u0111ang ch\u1EA1y nh\u01B0ng ch\u01B0a cho ph\xE9p trang n\xE0y."), /* @__PURE__ */ React.createElement("div", null, "Th\xEAm d\xF2ng sau v\xE0o file ", /* @__PURE__ */ React.createElement("code", null, "dnqh_origins.txt"), " (c\xF9ng th\u01B0 m\u1EE5c v\u1EDBi ", /* @__PURE__ */ React.createElement("code", null, "start-helper.command"), "), r\u1ED3i t\u1EAFt v\xE0 m\u1EDF l\u1EA1i ch\u01B0\u01A1ng tr\xECnh:"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("code", { style: { userSelect: "all" } }, origin)))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("label", { className: styles.btnSecondary, style: { cursor: running ? "not-allowed" : "pointer", opacity: running ? 0.5 : 1 } }, "+ Th\xEAm nhi\u1EC1u file (MV + LRC)", /* @__PURE__ */ React.createElement("input", { type: "file", multiple: true, accept: `${MV_ACCEPT},.lrc`, onChange: addMany, disabled: running, style: { display: "none" } })), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, disabled: running, onClick: () => setRows((o) => [...o, newRow()]) }, "+ Th\xEAm 1 d\xF2ng"), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 12.5 } }, "File MV v\xE0 file l\u1EDDi tr\xF9ng t\xEAn (bai-hat.mp4 + bai-hat.lrc) s\u1EBD t\u1EF1 gh\xE9p.")), /* @__PURE__ */ React.createElement("div", { style: { overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 } }, /* @__PURE__ */ React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", minWidth: 1040 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { style: { ...th, width: 30 } }, "#"), /* @__PURE__ */ React.createElement("th", { style: th }, "MV"), /* @__PURE__ */ React.createElement("th", { style: th }, "File l\u1EDDi (LRC)"), /* @__PURE__ */ React.createElement("th", { style: th }, "T\xEAn b\xE0i"), /* @__PURE__ */ React.createElement("th", { style: th }, "Ca s\u0129"), /* @__PURE__ */ React.createElement("th", { style: { ...th, width: 110 }, title: "N\u1EBFu MV b\u1EAFt \u0111\u1EA7u gi\u1EEFa b\xE0i: s\u1ED1 mili gi\xE2y c\u1EE7a b\xE0i h\xE1t \u1EE9ng v\u1EDBi gi\xE2y 0 c\u1EE7a MV" }, "Offset (ms)"), /* @__PURE__ */ React.createElement("th", { style: { ...th, width: 250 } }, "Tr\u1EA1ng th\xE1i"), /* @__PURE__ */ React.createElement("th", { style: { ...th, width: 34 } }))), /* @__PURE__ */ React.createElement("tbody", null, rows.map((r, i) => {
    const lock = running || r.state === "done";
    const p = problem(r);
    return /* @__PURE__ */ React.createElement("tr", { key: r.id }, /* @__PURE__ */ React.createElement("td", { style: { ...cell, color: "var(--text-faint)" } }, i + 1), /* @__PURE__ */ React.createElement("td", { style: cell }, /* @__PURE__ */ React.createElement("button", { type: "button", style: fileBtn, disabled: lock, title: r.mv?.name || "", onClick: () => pickFile(r.id, "mv", MV_ACCEPT) }, r.mv ? r.mv.name : "Ch\u1ECDn MV / \xE2m thanh...")), /* @__PURE__ */ React.createElement("td", { style: { ...cell, whiteSpace: "nowrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...fileBtn, maxWidth: 150, width: "auto", display: "inline-block", verticalAlign: "middle" }, disabled: lock, title: r.lrc?.name || "", onClick: () => pickFile(r.id, "lrc", ".lrc,.txt") }, r.lrc ? r.lrc.name : "Ch\u1ECDn file l\u1EDDi..."), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, style: { marginLeft: 6 }, disabled: lock || !r.mv, title: r.mv ? "B\u1EA5m th\u1EDDi gian t\u1EEBng ch\u1EEF ngay tr\xEAn file n\xE0y" : "Ch\u1ECDn MV ho\u1EB7c file \xE2m thanh tr\u01B0\u1EDBc", onClick: () => openTimer(r) }, r.lrc ? "S\u1EEDa l\u1EDDi" : "L\xE0m l\u1EDDi")), /* @__PURE__ */ React.createElement("td", { style: cell }, /* @__PURE__ */ React.createElement("input", { style: inp, value: r.title, disabled: lock, onChange: (e) => upd(r.id, { title: e.target.value }), placeholder: "N\xCAN \u0110\xD4I" })), /* @__PURE__ */ React.createElement("td", { style: cell }, /* @__PURE__ */ React.createElement("input", { style: inp, value: r.artist, disabled: lock, onChange: (e) => upd(r.id, { artist: e.target.value }), placeholder: "NH\u01AF NG\u1ECCC" })), /* @__PURE__ */ React.createElement("td", { style: cell }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, textAlign: "right" }, value: r.offset, disabled: lock, inputMode: "numeric", onChange: (e) => upd(r.id, { offset: e.target.value }) })), /* @__PURE__ */ React.createElement("td", { style: { ...cell, fontSize: 12.5 } }, r.state === "done" ? /* @__PURE__ */ React.createElement("span", { style: { color: "#0a7a2f", fontWeight: 600 } }, "Xong ", /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, style: { marginLeft: 6 }, onClick: () => openInConcat(r) }, "M\u1EDF trong Concat"), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontWeight: 400, wordBreak: "break-all" } }, r.video)) : r.state === "failed" ? /* @__PURE__ */ React.createElement("span", { style: { color: "#b00020" } }, "L\u1ED7i: ", r.error) : r.state === "uploading" ? "\u0110ang ch\xE9p file v\xE0o m\xE1y..." : r.state === "running" ? `B\u01B0\u1EDBc ${Math.max(r.step, 1)}/4: ${STEPS[Math.max(r.step, 1)]}...` : p ? /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, p) : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-muted)" } }, "S\u1EB5n s\xE0ng")), /* @__PURE__ */ React.createElement("td", { style: cell }, !running && /* @__PURE__ */ React.createElement("button", { type: "button", title: "B\u1ECF d\xF2ng n\xE0y", onClick: () => setRows((o) => o.length > 1 ? o.filter((x) => x.id !== r.id) : [newRow()]), style: { border: "none", background: "none", cursor: "pointer", color: "var(--text-faint)", fontSize: 16 } }, "\xD7")));
  })))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, marginTop: 16, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnPrimary, disabled: running || helper !== "ok" || !ready.length, onClick: renderAll }, running ? "\u0110ang d\u1EF1ng..." : `D\u1EF1ng ${ready.length} video`), todo.length > ready.length && !running && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 12.5 } }, todo.length - ready.length, " d\xF2ng ch\u01B0a \u0111\u1EE7 th\xF4ng tin s\u1EBD b\u1ECB b\u1ECF qua."), msg && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, msg)), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12.5, marginTop: 18, maxWidth: 760, lineHeight: 1.6 } }, 'Video d\u1EF1ng l\u1EA7n l\u01B0\u1EE3t t\u1EEBng b\xE0i, gi\u1EEF trang n\xE0y m\u1EDF cho t\u1EDBi khi xong. \u0110\xF3ng c\u1EEDa s\u1ED5 Concat tr\u01B0\u1EDBc khi d\u1EF1ng. File l\u1EDDi ph\u1EA3i l\xE0 LRC c\xF3 th\u1EDDi gian t\u1EEBng ch\u1EEF: b\u1EA5m "L\xE0m l\u1EDDi" tr\xEAn t\u1EEBng d\xF2ng \u0111\u1EC3 t\u1EF1 l\xE0m ngay tr\xEAn MV (khi \u0111\xF3 offset = 0).')), timer && /* @__PURE__ */ React.createElement(LyricTimerPanel, { file: timer.file, initialText: timer.text, onDone: timerDone, onClose: () => setTimer(null) }));
}
