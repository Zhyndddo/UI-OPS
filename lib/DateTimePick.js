"use client";
// Round 873 (demo) — release date / time pickers.
//  DatePick: a typed dd/mm/yyyy box + a small calendar pop-up (Monday first). Same contract as DateInput: value ISO "yyyy-mm-dd", onChange({target:{value}}).
//  TimePick: a typed hh:mm box + a list of 15-minute steps. Typing is still allowed; a time that is not on a 15-minute step is rounded to the nearest one (and says so).
// Both pop-ups are position:fixed (computed from the box) so a scrolling card / pop-up can never crop them.
import { useEffect, useRef, useState } from "react";
import { L } from "./i18n";

const pad = (n) => String(n).padStart(2, "0");
const OR = "#e8590c";
const box = { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" };
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const showDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : "");
function parseDate(text) {
  const dig = String(text).replace(/\D/g, "");
  if (dig.length !== 8) return null;
  const d = +dig.slice(0, 2), m = +dig.slice(2, 4), y = +dig.slice(4, 8);
  if (y < 1900 || y > 2999 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  return iso(y, m, d);
}
const maskDate = (raw) => { const dig = String(raw).replace(/\D/g, "").slice(0, 8); let o = dig.slice(0, 2); if (dig.length > 2) o += "/" + dig.slice(2, 4); if (dig.length > 4) o += "/" + dig.slice(4, 8); return o; };

// where to put a pop-up of height h under / above an element
function place(el, w, h) {
  const r = el.getBoundingClientRect();
  const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
  const below = r.bottom + 6;
  const up = below + h > window.innerHeight && r.top - 6 - h > 8;
  return { left, top: up ? r.top - 6 - h : Math.max(8, below), w };
}
function useOutside(open, close, refs) {
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (!refs.some((r) => r.current && r.current.contains(e.target))) close(); };
    const key = (e) => { if (e.key === "Escape") close(); };
    const move = () => close();
    document.addEventListener("mousedown", down); document.addEventListener("touchstart", down); document.addEventListener("keydown", key); window.addEventListener("resize", move);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("touchstart", down); document.removeEventListener("keydown", key); window.removeEventListener("resize", move); };
  }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps
}

export function DatePick({ value, onChange, style, min, placeholder = "dd/mm/yyyy" }) {
  const [text, setText] = useState(showDate(value));
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const [bad, setBad] = useState("");
  const wrap = useRef(null), pop = useRef(null);
  const today = new Date();
  const base = /^\d{4}-\d{2}-\d{2}$/.test(value || "") ? value : iso(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const [view, setView] = useState({ y: +base.slice(0, 4), m: +base.slice(5, 7) });
  useEffect(() => { setText(showDate(value)); }, [value]);
  useOutside(open, () => setOpen(false), [wrap, pop]);
  const emit = (v) => onChange && onChange({ target: { value: v } });
  const openPop = () => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value || "")) setView({ y: +value.slice(0, 4), m: +value.slice(5, 7) });
    if (wrap.current) setPos(place(wrap.current, 296, 330));
    setOpen(true);
  };
  const type = (e) => {
    const t = maskDate(e.target.value); setText(t); setBad("");
    if (t.length === 10) { const v = parseDate(t); if (v) emit(v); else setBad(L("Ngày không hợp lệ")); }
    else if (!t) emit("");
  };
  const blur = () => { if (text && !parseDate(text)) setBad(L("Ngày không hợp lệ — dạng dd/mm/yyyy")); };
  const first = (new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay() + 6) % 7;   // Monday = 0
  const days = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const go = (dm) => setView((o) => { let m = o.m + dm, y = o.y; if (m < 1) { m = 12; y -= 1; } if (m > 12) { m = 1; y += 1; } return { y, m }; });
  const todayIso = iso(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const nav = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, width: 34, height: 34, cursor: "pointer", fontSize: 16, fontFamily: "inherit" };
  return (
    <div ref={wrap} style={{ position: "relative" }}>
      <input style={{ ...(style || box), paddingRight: 40, ...(bad ? { borderColor: "#d12a1c" } : {}) }} inputMode="numeric" value={text} placeholder={placeholder} onChange={type} onBlur={blur} autoComplete="off" />
      <button type="button" aria-label={L("Chọn ngày")} onClick={() => (open ? setOpen(false) : openPop())} style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", width: 32, height: 32, border: "none", background: "transparent", cursor: "pointer", fontSize: 18 }}>📅</button>
      {bad && <div style={{ color: "#d12a1c", fontSize: 12.5, marginTop: 4 }}>{bad}</div>}
      {open && pos && (
        <div ref={pop} role="dialog" aria-label={L("Chọn ngày")} style={{ position: "fixed", zIndex: 90, left: pos.left, top: pos.top, width: pos.w, background: "#fff", border: "1px solid #ddd", borderRadius: 14, boxShadow: "0 12px 36px rgba(0,0,0,.22)", padding: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <button type="button" style={nav} onClick={() => go(-1)} aria-label="prev">‹</button>
            <b>{L("Tháng {0} / {1}", view.m, view.y)}</b>
            <button type="button" style={nav} onClick={() => go(1)} aria-label="next">›</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, textAlign: "center", fontSize: 12, color: "#777", marginBottom: 4 }}>
            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => <span key={x}>{x}</span>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const v = iso(view.y, view.m, d), sel = v === value, dis = !!min && v < min;
              return (
                <button key={v} type="button" disabled={dis} onClick={() => { emit(v); setBad(""); setOpen(false); }}
                  style={{ height: 36, borderRadius: 8, border: v === todayIso && !sel ? `1px solid ${OR}` : "1px solid transparent", background: sel ? OR : "#fff", color: sel ? "#fff" : dis ? "#bbb" : "#222", fontWeight: sel ? 800 : 500, cursor: dis ? "default" : "pointer", fontFamily: "inherit", fontSize: 14 }}>{d}</button>
              );
            })}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
            <button type="button" onClick={() => { emit(todayIso); setOpen(false); }} style={{ border: "none", background: "transparent", color: OR, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L("Hôm nay")}</button>
            <button type="button" onClick={() => { emit(""); setText(""); setOpen(false); }} style={{ border: "none", background: "transparent", color: "#777", cursor: "pointer", fontFamily: "inherit" }}>{L("Xoá")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

const SLOTS = Array.from({ length: 96 }, (_, i) => `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}`);
export const snap15 = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ""); if (!m) return ""; let t = Math.round((+m[1] * 60 + +m[2]) / 15) * 15; if (t >= 1440) t = 1425; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`; };

export function TimePick({ value, onChange, style, placeholder = "hh:mm" }) {
  const [text, setText] = useState(value || "");
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const [note, setNote] = useState("");
  const [bad, setBad] = useState("");
  const wrap = useRef(null), pop = useRef(null), selRef = useRef(null);
  useEffect(() => { setText(value || ""); }, [value]);
  useOutside(open, () => setOpen(false), [wrap, pop]);
  useEffect(() => { if (open && selRef.current) selRef.current.scrollIntoView({ block: "center" }); }, [open]);
  const emit = (v) => onChange && onChange({ target: { value: v } });
  const openPop = () => { if (wrap.current) setPos(place(wrap.current, Math.max(wrap.current.getBoundingClientRect().width, 150), 240)); setOpen(true); };
  const maskT = (raw) => { const dig = String(raw).replace(/\D/g, "").slice(0, 4); return dig.length > 2 ? dig.slice(0, 2) + ":" + dig.slice(2) : dig; };
  const type = (e) => { const t = maskT(e.target.value); setText(t); setNote(""); setBad(""); if (!t) emit(""); };
  const commit = () => {
    if (!text) return;
    const m = /^(\d{1,2}):?(\d{2})$/.exec(text.length === 4 && !text.includes(":") ? text.slice(0, 2) + ":" + text.slice(2) : text);
    if (!m || +m[1] > 23 || +m[2] > 59) { setBad(L("Giờ không hợp lệ — dạng hh:mm (00:00 đến 23:59)")); return; }
    const exact = `${pad(+m[1])}:${m[2]}`, s = snap15(exact);
    if (s !== exact) setNote(L("Đã làm tròn {0} → {1} (giờ phát hành theo bước 15 phút).", exact, s));
    setText(s); emit(s);
  };
  return (
    <div ref={wrap} style={{ position: "relative" }}>
      <input style={{ ...(style || box), paddingRight: 40, ...(bad ? { borderColor: "#d12a1c" } : {}) }} inputMode="numeric" value={text} placeholder={placeholder} onChange={type} onBlur={commit} onFocus={() => { if (!open) openPop(); }} autoComplete="off" />
      <button type="button" aria-label={L("Chọn giờ")} onClick={() => (open ? setOpen(false) : openPop())} style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", width: 32, height: 32, border: "none", background: "transparent", cursor: "pointer", fontSize: 18 }}>🕒</button>
      {bad && <div style={{ color: "#d12a1c", fontSize: 12.5, marginTop: 4 }}>{bad}</div>}
      {note && !bad && <div style={{ color: "#9a3412", fontSize: 12.5, marginTop: 4 }}>{note}</div>}
      {open && pos && (
        <div ref={pop} role="listbox" aria-label={L("Chọn giờ")} style={{ position: "fixed", zIndex: 90, left: pos.left, top: pos.top, width: pos.w, maxHeight: 240, overflowY: "auto", background: "#fff", border: "1px solid #ddd", borderRadius: 12, boxShadow: "0 12px 36px rgba(0,0,0,.22)", padding: 4 }}>
          {SLOTS.map((s) => {
            const sel = s === value;
            return <button key={s} ref={sel ? selRef : null} type="button" role="option" aria-selected={sel} onMouseDown={(e) => e.preventDefault()} onClick={() => { setText(s); setNote(""); setBad(""); emit(s); setOpen(false); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 12px", border: "none", borderRadius: 8, background: sel ? "#fff1e6" : "#fff", color: sel ? OR : "#222", fontWeight: sel ? 800 : 500, cursor: "pointer", fontFamily: "inherit", fontSize: 15 }}>{s}</button>;
          })}
        </div>
      )}
    </div>
  );
}
