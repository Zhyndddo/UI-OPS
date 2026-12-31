"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import styles from "../app/shared.module.css";
import { fmtTime, parseLyrics, toEnhancedLrc, toSbv, spreadLine, shiftAll, checkLines, lineStart } from "./lyricTimer";

// Round 743 — "Làm lời": time lyrics word by word against the MV itself, inside /tools/lyric-video.
// Full-screen panel. The MV plays from the File the user already picked (object URL — nothing is uploaded);
// Space stamps a word (or a whole line in "Từng dòng" mode, words spread evenly). Because the timing is done on the
// MV file, the result needs NO offset. Drafts autosave to this browser's localStorage, keyed by the MV's name + size.
const DELAY_KEY = "dnqh-lyric-timer-delay";
const draftKey = (f) => `dnqh-lyric-draft:${f.name}:${f.size}`;
const store = {
  get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* private mode / full: drafts just don't persist */ } },
  del(k) { try { window.localStorage.removeItem(k); } catch (e) { /* same */ } },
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
  const [mode, setMode] = useState("word");                 // word | line
  const [delay, setDelay] = useState("0");
  const [rate, setRate] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [note, setNote] = useState("");
  const [ins, setIns] = useState(null);                    // { after, v } while a new line is being typed in
  const stampedAt = useRef(Date.now());                    // last time the person stamped; the "now playing" glow stays off while they are busy
  const [savedAt, setSavedAt] = useState(null);
  const [review, setReview] = useState(false);             // "Xem lại": always glow the word being sung
  const [edit, setEdit] = useState(null);                   // { l, w, v } while a word's text is being corrected
  const videoRef = useRef(null);
  const wordsRef = useRef(null);
  const live = useRef({});
  live.current = { lines, cur, mode, delay };

  // MV preview from the picked file; restore a draft for this MV if there is one and no lyric file was passed in.
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    setDelay(store.get(DELAY_KEY) || "0");
    if (!initialText) {
      const d = store.get(draftKey(file));
      if (d) { setText(d); setLines(parseLyrics(d)); setNote("Đã mở lại bản nháp đang làm dở của MV này."); }
    }
    return () => URL.revokeObjectURL(url);
  }, [file, initialText]);

  useEffect(() => { if (lines.length) { store.set(draftKey(file), toEnhancedLrc(lines)); setSavedAt(new Date()); } }, [lines, file]);
  useEffect(() => { if (videoRef.current) videoRef.current.playbackRate = rate; }, [rate, src]);
  useEffect(() => {
    const el = wordsRef.current?.querySelector('[data-cur="1"]');
    if (el?.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }, [cur]);

  const check = useMemo(() => checkLines(lines), [lines]);
  const badSet = useMemo(() => new Set(check.issues.map((i) => `${i.l}:${i.w}`)), [check]);
  const playingKey = useMemo(() => {
    let best = "";
    if (playing && (review || Date.now() - stampedAt.current > 210000)) lines.forEach((L, l) => L.words.forEach((w, i) => { if (w.ms !== null && w.ms <= now) best = `${l}:${i}`; }));
    return best;
  }, [lines, now, playing, review]);

  const clampCur = (ls, c) => {
    if (!ls.length) return { l: 0, w: 0 };
    const l = Math.min(Math.max(c.l, 0), ls.length - 1);
    return { l, w: Math.min(Math.max(c.w, 0), ls[l].words.length - 1) };
  };
  const step = (ls, c, d) => {
    let l = c.l, w = c.w + d;
    if (w >= ls[l].words.length) { l += 1; w = 0; }
    if (w < 0) { l -= 1; w = l < 0 ? 0 : ls[l].words.length - 1; }
    if (l >= ls.length) { l = ls.length - 1; w = ls[l].words.length - 1; }
    return clampCur(ls, { l, w });
  };

  function stamp() {
    const { lines: ls, cur: c, mode: md, delay: dl } = live.current;
    const v = videoRef.current;
    if (!ls.length || !v) return;
    stampedAt.current = Date.now();
    const t = Math.max(0, Math.round(v.currentTime * 1000) - (parseInt(dl, 10) || 0));
    if (md === "line") {
      const next = ls.map((L, l) => {
        if (l === c.l) return spreadLine({ ...L, auto: true, words: L.words.map((w, i) => ({ ...w, ms: i === 0 ? t : null })) }, null);
        // the line before was line-tapped too (not hand-fixed since): now its real end is known, spread it again
        if (l === c.l - 1 && L.auto && lineStart(L) !== null) return spreadLine({ ...L, words: L.words.map((w, i) => ({ ...w, ms: i === 0 ? w.ms : null })) }, t);
        return L;
      });
      setLines(next);
      setCur({ l: Math.min(c.l + 1, ls.length - 1), w: 0 });
    } else {
      setLines(ls.map((L, l) => (l !== c.l ? L : { ...L, auto: false, words: L.words.map((w, i) => (i === c.w ? { ...w, ms: t } : w)) })));
      setCur(step(ls, c, 1));
    }
  }

  function undo() {
    const { lines: ls, cur: c, mode: md } = live.current;
    if (!ls.length) return;
    if (md === "line") {
      const l = lineStart(ls[c.l]) !== null ? c.l : Math.max(c.l - 1, 0);
      setLines(ls.map((L, i) => (i !== l ? L : { ...L, words: L.words.map((w) => ({ ...w, ms: null })) })));
      setCur({ l, w: 0 });
    } else {
      const t = ls[c.l].words[c.w].ms !== null ? c : step(ls, c, -1);
      setLines(ls.map((L, l) => (l !== t.l ? L : { ...L, words: L.words.map((w, i) => (i === t.w ? { ...w, ms: null } : w)) })));
      setCur(t);
    }
  }

  function nudge(d) {
    const { lines: ls, cur: c } = live.current;
    setLines(ls.map((L, l) => (l !== c.l ? L : { ...L, auto: false, words: L.words.map((w, i) => (i === c.w && w.ms !== null ? { ...w, ms: Math.max(0, w.ms + d) } : w)) })));
  }
  const toggle = () => { const v = videoRef.current; if (v) { if (v.paused) v.play(); else v.pause(); } };
  const seekTo = (ms) => { const v = videoRef.current; if (v) v.currentTime = Math.max(0, ms / 1000); };

  useEffect(() => {
    function onKey(e) {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "textarea" || (tag === "input" && e.target.type !== "range")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;   // Cmd+P (print), Cmd+[ (browser back) etc. must not nudge or play
      const ls = live.current.lines;
      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;                            // holding the bar down must not stamp a whole line of words
        const ae = document.activeElement;
        if (ae && ae.tagName === "BUTTON") ae.blur();    // a focused chip/button would also "click" on key-up and move the cursor back
        stamp();
      }
      else if (e.key === "Backspace") { e.preventDefault(); undo(); }
      else if (e.key === "ArrowRight" && ls.length) { e.preventDefault(); setCur((c) => step(ls, c, 1)); }
      else if (e.key === "ArrowLeft" && ls.length) { e.preventDefault(); setCur((c) => step(ls, c, -1)); }
      else if (e.key === "[") nudge(-50);
      else if (e.key === "]") nudge(50);
      else if (e.key === "p" || e.key === "P") toggle();
      else if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadText() {
    const ls = parseLyrics(text);
    setLines(ls); setCur({ l: 0, w: 0 });
    setNote(ls.length ? `Đã nạp ${ls.length} dòng lời.` : "Chưa có lời. Dán ít nhất một dòng.");
  }
  // fix a mistyped word without losing any timing; typing several words splits it (the first keeps the time, the others wait to be stamped)
  function commitEdit(save, del) {
    const e = edit; setEdit(null);
    if (!save || !e) return;
    const parts = e.v.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      if (!del) return;                                   // an emptied box only deletes the word on Enter, never on a stray click-away
      const next = lines.map((L, l) => (l !== e.l ? L : { ...L, words: L.words.filter((_, i) => i !== e.w) })).filter((L) => L.words.length);
      setLines(next);
      setCur((c) => clampCur(next, c.l === e.l && c.w > e.w ? { l: c.l, w: c.w - 1 } : c));
      return;
    }
    setLines((ls) => ls.map((L, l) => (l !== e.l ? L : { ...L, words: L.words.flatMap((w, i) => (i !== e.w ? [w] : parts.map((t, k) => ({ t, ms: k === 0 ? w.ms : null })))) })));
  }
  function addLine(after, v) {
    setIns(null);
    const words = v.trim().split(/\s+/).filter(Boolean).map((t) => ({ t, ms: null }));
    if (!words.length) return;
    const at = Math.min(Math.max(after + 1, 0), lines.length);
    setLines((ls) => [...ls.slice(0, at), { words }, ...ls.slice(at)]);
    setCur((c) => (c.l >= at ? { l: c.l + 1, w: c.w } : c));
  }
  function deleteLine(l) {
    const L = lines[l];
    if (!L) return;
    if (lineStart(L) !== null && !window.confirm("Xoá dòng này? Thời gian đã chấm của dòng sẽ mất.")) return;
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
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function finish() {
    store.del(draftKey(file));
    onDone(toEnhancedLrc(lines));
  }
  const newLineRow = (after) => (
    <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0 8px 42px", flexWrap: "wrap" }}>
      <input autoFocus value={ins.v} placeholder="Gõ lời của dòng mới, Enter để thêm, Esc để huỷ" onChange={(e) => setIns({ after, v: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLine(after, ins.v); } else if (e.key === "Escape") { e.preventDefault(); setIns(null); } }}
        style={{ flex: "1 1 260px", padding: "7px 9px", fontSize: 14, border: "2px solid #e08a1e", borderRadius: 7, background: "var(--bg)", color: "inherit" }} />
      <button type="button" className={styles.btnSecondary} onClick={() => addLine(after, ins.v)}>Thêm dòng</button>
      <button type="button" style={btn} onClick={() => setIns(null)}>Huỷ</button>
    </div>
  );
  const saveDelay = (v) => { setDelay(v); store.set(DELAY_KEY, v); };
  const complete = check.total > 0 && check.untimed === 0;
  const orderProblems = check.issues.filter((i) => i.kind === "order").length;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "var(--bg)", color: "var(--text)", overflow: "auto" }} role="dialog" aria-label="Làm lời">
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "16px 20px 60px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
          <h2 style={{ fontSize: 19, margin: 0 }}>Làm lời — {file.name}</h2>
          <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--text-muted)" }}>{check.total - check.untimed} / {check.total} chữ đã có thời gian{savedAt ? ` · tự lưu nháp ${savedAt.toLocaleTimeString("vi-VN")}` : ""}</span>
          <button type="button" style={btn} onClick={() => download("lrc")} disabled={!lines.length}>Tải file .lrc</button>
          <button type="button" style={btn} onClick={() => download("sbv")} disabled={!lines.length} title="Phụ đề cho YouTube (từng dòng, không có giờ từng chữ)">Tải file .sbv</button>
          <button type="button" className={styles.btnPrimary} disabled={!complete || orderProblems > 0} onClick={finish} title={complete ? "" : "Còn chữ chưa có thời gian"}>Dùng lời này</button>
          <button type="button" style={btn} onClick={onClose}>Đóng</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(240px, 320px) 1fr", gap: 18, alignItems: "start" }}>
          <div style={{ position: "sticky", top: 12, display: "grid", gap: 10 }}>
            <video ref={videoRef} src={src || undefined} playsInline preload="auto" onClick={toggle}
              onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime * 1000)}
              style={{ width: "100%", maxHeight: 320, background: "#000", borderRadius: 8, cursor: "pointer" }} />
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" className={styles.btnPrimary} style={{ padding: "7px 16px" }} onClick={toggle}>{playing ? "Dừng" : "Phát"}</button>
              {[0.5, 0.75, 1].map((r) => <button key={r} type="button" style={rate === r ? btnOn : btn} onClick={() => setRate(r)}>{r}x</button>)}
              <span style={{ ...mono, fontSize: 13, marginLeft: "auto" }}>{fmtTime(now)}</span>
            </div>
            <button type="button" className={styles.btnPrimary} style={{ padding: "12px 16px", fontSize: 15, fontWeight: 700 }} disabled={!lines.length} onMouseDown={(e) => e.preventDefault()} onClick={stamp} title="Giống phím Space">Ghi thời gian (Space)</button>
            <input type="range" min="0" max="1000" aria-label="Tua"
              value={videoRef.current?.duration ? Math.round((now / 1000 / videoRef.current.duration) * 1000) : 0}
              onChange={(e) => { const v = videoRef.current; if (v?.duration) v.currentTime = (e.target.value / 1000) * v.duration; }} style={{ width: "100%", accentColor: "var(--accent)" }} />

            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 }}>
              <span style={{ color: "var(--text-muted)" }}>Cách bấm:</span>
              <button type="button" style={mode === "word" ? btnOn : btn} onClick={() => setMode("word")}>Từng chữ</button>
              <button type="button" style={mode === "line" ? btnOn : btn} onClick={() => { setMode("line"); setCur((c) => ({ l: c.l, w: 0 })); }} title="Bấm một lần ở đầu mỗi dòng, các chữ tự chia đều">Từng dòng</button>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 }}>
              <span style={{ color: "var(--text-muted)" }}>Sáng chữ đang hát:</span>
              <button type="button" style={review ? btnOn : btn} onClick={() => setReview((v) => !v)} title="Bật khi nghe lại để theo dõi chữ đang hát. Tắt thì chữ chỉ sáng sau khoảng 3,5 phút không bấm gì.">Xem lại {review ? "· bật" : "· tắt"}</button>
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12.5 }} title="Tay thường bấm trễ hơn tiếng hát một chút. Số này được trừ vào mỗi lần bấm.">
              <span style={{ color: "var(--text-muted)" }}>Bù trễ tay (ms)</span>
              <input value={delay} inputMode="numeric" onChange={(e) => saveDelay(e.target.value.replace(/[^\d]/g, ""))} style={{ width: 70, padding: "5px 7px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg)", color: "inherit", textAlign: "right" }} />
            </label>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12.5 }}>
              <span style={{ color: "var(--text-muted)" }}>Dời tất cả:</span>
              <button type="button" style={btn} onClick={() => setLines((o) => shiftAll(o, -100))}>sớm 0,1s</button>
              <button type="button" style={btn} onClick={() => setLines((o) => shiftAll(o, 100))}>trễ 0,1s</button>
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.9 }}>
              <span style={kbd}>Bấm chữ</span> nghe từ chữ đó · <span style={kbd}>Shift</span>+bấm chọn chữ để chấm lại · <span style={kbd}>Bấm đúp</span> sửa chữ (xoá trống + Enter = xoá chữ) · <span style={kbd}>Space</span> ghi thời gian · <span style={kbd}>⌫</span> bấm lại chữ trước · <span style={kbd}>←</span> <span style={kbd}>→</span> chọn chữ · <span style={kbd}>[</span> <span style={kbd}>]</span> chỉnh 0,05s · <span style={kbd}>P</span> phát / dừng
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <details open={!lines.length} style={{ marginBottom: 12 }}>
              <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Lời bài hát (dán vào đây)</summary>
              <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={"Bà con ai cũng khen\nHai tụi bây gái hiền trai tài"}
                style={{ width: "100%", boxSizing: "border-box", minHeight: 130, marginTop: 8, font: "13px/1.5 ui-monospace,Menlo,Consolas,monospace", background: "var(--bg)", color: "inherit", border: "1px solid var(--border)", borderRadius: 7, padding: 10, resize: "vertical" }} />
              <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center", flexWrap: "wrap" }}>
                <button type="button" className={styles.btnSecondary} onClick={loadText}>Nạp lời</button>
                <button type="button" style={btn} onClick={clearTimes} disabled={!lines.length}>Xoá hết thời gian</button>
                <span style={{ fontSize: 12, color: "var(--text-faint)" }}>Mỗi dòng chữ = một dòng trên video. Nhận lời thường, LRC, hoặc LRC từng chữ.</span>
              </div>
            </details>
            {note && <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 8 }}>{note}</div>}
            {check.issues.length > 0 && (
              <div className={styles.errorBox} style={{ fontSize: 12.5, marginBottom: 10 }}>
                {check.issues.slice(0, 6).map((i, k) => <div key={k}>{i.msg}</div>)}
                {check.issues.length > 6 && <div>... và {check.issues.length - 6} chỗ nữa.</div>}
                {orderProblems > 0 && <div style={{ marginTop: 4 }}>Sửa các chữ sai thứ tự trước khi dùng (chọn chữ rồi bấm Space lại, hoặc [ ]).</div>}
              </div>
            )}

            <div ref={wordsRef}>
              {lines.length > 0 && ins?.after !== -1 && <button type="button" style={{ ...btn, fontSize: 12, marginBottom: 6 }} onClick={() => setIns({ after: -1, v: "" })}>＋ Thêm dòng ở đầu</button>}
              {ins?.after === -1 && newLineRow(-1)}
              {lines.map((L, l) => (
                <Fragment key={l}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 0", borderTop: l ? "1px solid var(--border)" : "none" }}>
                  <button type="button" style={{ ...btn, padding: "2px 9px", minHeight: 30, flex: "none" }} title="Phát từ dòng này"
                    onClick={() => { const s = lineStart(L); if (s !== null) seekTo(s - 300); setCur({ l, w: 0 }); videoRef.current?.play(); }}>▶</button>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                    {L.words.map((w, i) => {
                      const k = `${l}:${i}`, isCur = cur.l === l && (mode === "line" || cur.w === i);
                      return (
                        edit && edit.l === l && edit.w === i ? (
                          <input key={i} autoFocus value={edit.v} onChange={(ev) => setEdit({ ...edit, v: ev.target.value })} onFocus={(ev) => ev.target.select()}
                            onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); commitEdit(true, true); } else if (ev.key === "Escape") { ev.preventDefault(); commitEdit(false); } }}
                            onBlur={() => commitEdit(true)} aria-label="Sửa chữ"
                            style={{ width: Math.max(70, edit.v.length * 11 + 28), padding: "6px 8px", fontSize: 14, border: "2px solid #e08a1e", borderRadius: 7, background: "var(--bg)", color: "inherit" }} />
                        ) : (
                        <button key={i} type="button" data-cur={cur.l === l && cur.w === i ? "1" : undefined} title="Bấm: nghe từ chữ này · Shift+bấm: chọn để chấm lại · Bấm đúp: sửa chữ"
                          onDoubleClick={() => setEdit({ l, w: i, v: w.t })}
                          onClick={(ev) => {
                            // plain click = listen from this word, the stamp target stays where it is; Shift+click (or a word that has no time yet) = make it the stamp target
                            if (ev.shiftKey || w.ms === null) { setCur({ l, w: mode === "line" ? 0 : i }); return; }
                            seekTo(w.ms - 300); videoRef.current?.play();
                          }}
                          style={{ ...btn, display: "flex", flexDirection: "column", alignItems: "flex-start", padding: "4px 9px", minHeight: 0, textAlign: "left",
                            background: playingKey === k ? "var(--accent)" : w.ms !== null ? "var(--bg-hover)" : "var(--bg)", color: playingKey === k ? "var(--accent-on)" : "inherit",
                            borderColor: badSet.has(k) ? "#b00020" : isCur ? "#e08a1e" : "var(--border)", boxShadow: isCur ? "0 0 0 2px #e08a1e" : "none" }}>
                          <span style={{ fontWeight: 500 }}>{w.t}</span>
                          <span style={{ ...mono, fontSize: 11, opacity: 0.7 }}>{w.ms === null ? "--:--.--" : fmtTime(w.ms)}</span>
                        </button>
                        )
                      );
                    })}
                  </div>
                  <div style={{ marginLeft: "auto", display: "flex", gap: 4, flex: "none" }}>
                    <button type="button" style={{ ...btn, padding: "2px 8px", minHeight: 30 }} title="Thêm một dòng mới ngay dưới dòng này" onClick={() => setIns({ after: l, v: "" })}>＋</button>
                    <button type="button" style={{ ...btn, padding: "2px 8px", minHeight: 30 }} title="Xoá dòng này" onClick={() => deleteLine(l)}>🗑</button>
                  </div>
                </div>
                {ins?.after === l && newLineRow(l)}
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
