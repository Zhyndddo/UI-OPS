"use client";
// Round 815 — one date box for the whole app, always written dd/mm/yyyy (a native <input type="date"> follows the visitor's browser / OS
// language, so on an English browser it shows mm/dd/yyyy). Same props as the native box it replaces: value / defaultValue are ISO
// "yyyy-mm-dd", onChange / onBlur get an event-like object whose target.value is ISO ("" when empty), so callers keep working unchanged.
// withTime = date + hour (replaces type="datetime-local"; ISO "yyyy-mm-ddThh:mm"). The calendar icon at the right end opens the browser's picker.
import { forwardRef, useEffect, useRef, useState } from "react";

const pad = (n) => String(n).padStart(2, "0");
const norm = (v, time) => {
  const s = String(v ?? "");
  if (time) return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s) ? s.slice(0, 10) + "T" + s.slice(11, 16) : (/^\d{4}-\d{2}-\d{2}$/.test(s.slice(0, 10)) && s.length === 10 ? s + "T00:00" : "");
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};
const show = (iso) => {
  if (!iso) return "";
  const [d, t = ""] = iso.split("T");
  return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}${t ? " " + t.slice(0, 5) : ""}`;
};
const mask = (raw, time) => {
  const dig = String(raw).replace(/\D/g, "").slice(0, time ? 12 : 8);
  let out = dig.slice(0, 2);
  if (dig.length > 2) out += "/" + dig.slice(2, 4);
  if (dig.length > 4) out += "/" + dig.slice(4, 8);
  if (time && dig.length > 8) out += " " + dig.slice(8, 10);
  if (time && dig.length > 10) out += ":" + dig.slice(10, 12);
  return out;
};
const parse = (text, time) => {
  const dig = String(text).replace(/\D/g, "");
  if (dig.length !== (time ? 12 : 8)) return null;
  const d = +dig.slice(0, 2), m = +dig.slice(2, 4), y = +dig.slice(4, 8);
  if (y < 1900 || y > 2999 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  let t = "";
  if (time) { const hh = +dig.slice(8, 10), mm = +dig.slice(10, 12); if (hh > 23 || mm > 59) return null; t = `T${pad(hh)}:${pad(mm)}`; }
  return `${y}-${pad(m)}-${pad(d)}${t}`;
};
const ICON = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%238a8a8a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='5' width='18' height='16' rx='2'/><path d='M16 3v4M8 3v4M3 10h18'/></svg>\")";

const DateInput = forwardRef(function DateInput({ value, defaultValue, onChange, onBlur, withTime, min, max, disabled, readOnly, placeholder, className, style, ...rest }, ref) {
  const controlled = value !== undefined;
  const [committed, setCommitted] = useState(() => norm(controlled ? value : defaultValue, withTime));
  const [text, setText] = useState(() => show(norm(controlled ? value : defaultValue, withTime)));
  const [bad, setBad] = useState(false);
  const committedRef = useRef(committed);   // always the latest committed ISO (state can lag inside one browser event)
  const inner = useRef(null);
  const lateEnd = useRef(false);     // the browser still fires compositionend (empty) right after a mid-word blur: ignore that one
  const composing = useRef(false);   // Round 817 — an input method (Vietnamese Telex/VNI…) is mid-word: don't rewrite the box until it commits
  const setRef = (el) => { inner.current = el; if (typeof ref === "function") ref(el); else if (ref) ref.current = el; };
  // follow a controlled value that changed from outside (a reset, a loaded record)
  useEffect(() => {
    if (!controlled) return;
    const n = norm(value, withTime);
    committedRef.current = n;
    setCommitted((c) => { if (c !== n) { setText(show(n)); setBad(false); } return n; });
  }, [value, controlled, withTime]);
  const ev = (type, v) => ({ type, target: { value: v, name: rest.name }, currentTarget: { value: v, name: rest.name } });
  const inRange = (iso) => (!min || iso.slice(0, 10) >= String(min).slice(0, 10)) && (!max || iso.slice(0, 10) <= String(max).slice(0, 10));
  function commit(iso) { committedRef.current = iso; setCommitted(iso); setText(show(iso)); setBad(false); if (onChange) onChange(ev("change", iso)); }
  function change(e) {
    if (composing.current || e.nativeEvent?.isComposing) { setText(e.target.value); return; }
    apply(e.target.value);
  }
  function apply(rawText) {
    const t = mask(rawText, withTime);
    setText(t);
    if (!t) { setBad(false); if (committedRef.current !== "") { committedRef.current = ""; setCommitted(""); if (onChange) onChange(ev("change", "")); } return; }
    const iso = parse(t, withTime);
    if (iso && inRange(iso)) { setBad(false); committedRef.current = iso; setCommitted(iso); if (onChange) onChange(ev("change", iso)); }
    else setBad(t.replace(/\D/g, "").length === (withTime ? 12 : 8));
  }
  function blur() {
    if (composing.current) {   // left the box mid-word: take what is there, then report it
      composing.current = false; lateEnd.current = true;
      const iso = parse(mask(inner.current ? inner.current.value : text, withTime), withTime);
      const good = iso && inRange(iso) ? iso : committedRef.current;
      if (good !== committedRef.current) { apply(inner.current.value); } else { setText(show(committedRef.current)); setBad(false); }
      if (onBlur) onBlur(ev("blur", good));
      return;
    }
    const cur = committedRef.current;
    if (bad || (inner.current ? inner.current.value : text) !== show(cur)) { setText(show(cur)); setBad(false); }   // an unfinished / impossible date goes back to the last good one
    if (onBlur) onBlur(ev("blur", cur));
  }
  function click(e) {   // the calendar icon sits in the right 30 px of the box
    if (disabled || readOnly) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX < r.right - 30) return;
    const el = document.createElement("input");
    el.type = withTime ? "datetime-local" : "date";
    el.value = committed || "";
    if (min) el.min = String(min);
    if (max) el.max = String(max);
    Object.assign(el.style, { position: "fixed", left: `${r.left}px`, top: `${r.bottom}px`, width: "1px", height: "1px", opacity: "0", pointerEvents: "none", border: "0", padding: "0" });
    document.body.appendChild(el);
    const done = () => setTimeout(() => el.remove(), 200);
    el.addEventListener("change", () => { const iso = norm(el.value, withTime); if (iso) commit(iso); done(); });
    el.addEventListener("blur", done);
    setTimeout(() => el.remove(), 120000);
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  }
  return (
    <input
      size={withTime ? 17 : 11}
      {...rest}
      ref={setRef}
      type="text" inputMode="numeric" autoComplete="off" data-date="1"
      placeholder={placeholder || (withTime ? "dd/mm/yyyy hh:mm" : "dd/mm/yyyy")}
      value={text} onChange={change} onBlur={blur} onClick={click}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={(e) => { composing.current = false; if (lateEnd.current) { lateEnd.current = false; return; } apply(e.target.value); }}
      disabled={disabled} readOnly={readOnly} className={className}
      style={{ backgroundImage: ICON, backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center", backgroundSize: "14px", ...(bad ? { borderColor: "#d13b3b" } : {}), ...style }}
    />
  );
});

export default DateInput;
