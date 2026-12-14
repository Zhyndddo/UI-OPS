"use client";
// Round 816 — a number box that shows a thousands separator while you type (1234567 → 1,234,567). Only the SHOW changes: the value every
// handler receives (and everything saved) is the plain number "1234567" — no commas — so formulas, Number(), parseInt() and the DB keep working.
// Same props as a native input: value / defaultValue, onChange / onBlur (onChange gets { target: { value } }; onBlur gets the real event with
// target.value already the plain number, and anything the handler writes back to target.value — e.g. a "revert" — is re-grouped afterwards).
// decimal = allow one "." and digits after it; negative = allow a leading "-". Default is whole numbers only.
import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from "react";

export const THOUSANDS_SEP = ",";   // one place to change (use "." for the Vietnamese style)

function clean(s, decimal, negative) {
  let t = String(s ?? "").replace(/[\s,]/g, "");
  const neg = negative && t.startsWith("-");
  t = t.replace(decimal ? /[^\d.]/g : /[^\d]/g, "");
  if (decimal) { const i = t.indexOf("."); if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, ""); }
  return (neg ? "-" : "") + t;
}
const looksNumeric = (v) => /^[\s\d.,-]*$/.test(String(v ?? ""));   // anything else ("1.2M", "n/a") is shown exactly as it is until the user types
export function groupNumber(raw) {
  const m = /^(-?)(\d*)(\.\d*)?$/.exec(String(raw ?? ""));
  if (!m) return String(raw ?? "");
  return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEP) + (m[3] || "");
}

const useLayoutSafe = typeof window !== "undefined" ? useLayoutEffect : useEffect;   // no warning when the page is first rendered on the server

const NumberInput = forwardRef(function NumberInput({ value, defaultValue, onChange, onBlur, decimal, negative, ...rest }, ref) {
  const controlled = value !== undefined;
  const start = clean(controlled ? value : defaultValue, decimal, negative);
  const given = String(controlled ? value ?? "" : defaultValue ?? "");
  const [text, setText] = useState(() => (looksNumeric(given) ? groupNumber(start) : given));
  const raw = useRef(start);            // the plain number as last committed
  const original = useRef(String(controlled ? value ?? "" : defaultValue ?? ""));   // what the box was given, untouched
  const dirty = useRef(false);          // has the user typed? if not, blur hands back the original text, byte for byte
  const caret = useRef(null);           // digits before the cursor, to put it back after the commas move
  const el = useRef(null);
  const lateEnd = useRef(false);        // the browser still fires compositionend (empty) right after a mid-word blur: ignore that one
  const composing = useRef(false);      // Round 817 — an input method (Vietnamese Telex/VNI, etc.) is mid-word: the box must NOT be rewritten until it commits
  const setRef = (n) => { el.current = n; if (typeof ref === "function") ref(n); else if (ref) ref.current = n; };

  useEffect(() => {   // a controlled value changed from outside (reset / loaded record)
    if (!controlled) return;
    const c = clean(value, decimal, negative);
    if (c !== raw.current || !looksNumeric(value)) { raw.current = c; setText(looksNumeric(value) ? groupNumber(c) : String(value ?? "")); dirty.current = false; original.current = String(value ?? ""); }
  }, [value, controlled, decimal, negative]);

  useLayoutSafe(() => {
    const n = el.current, want = caret.current;
    if (n == null || want == null || document.activeElement !== n) return;
    caret.current = null;
    let seen = 0, pos = 0;
    while (pos < n.value.length && seen < want) { if (/[\d.]/.test(n.value[pos])) seen++; pos++; }
    try { n.setSelectionRange(pos, pos); } catch { /* not a text box that supports it */ }
  }, [text]);

  function commit(n) {
    const before = n.value.slice(0, n.selectionStart ?? n.value.length);
    const c = clean(n.value, decimal, negative);
    dirty.current = true;
    caret.current = clean(before, decimal, negative).replace("-", "").length;
    raw.current = c;
    setText(groupNumber(c));
    if (onChange) onChange({ type: "change", target: { value: c, name: rest.name }, currentTarget: { value: c, name: rest.name } });
  }
  function change(e) {
    const n = e.target;
    if (composing.current || e.nativeEvent?.isComposing) { dirty.current = true; setText(n.value); return; }   // let the input method finish its word first (rewriting now doubles the digits)
    commit(n);
  }
  function blur(e) {
    const n = e.target;
    if (composing.current) { composing.current = false; lateEnd.current = true; dirty.current = true; raw.current = clean(n.value, decimal, negative); }   // left the box mid-word: take what is there
    const plain = dirty.current ? raw.current : original.current;
    n.value = plain;                                   // handlers read (and may rewrite) the plain number
    if (onBlur) onBlur(e);
    if (n.value !== plain) { original.current = n.value; dirty.current = false; raw.current = clean(n.value, decimal, negative); }   // the handler wrote something back (a revert)
    const shown = dirty.current || looksNumeric(original.current) ? groupNumber(raw.current) : original.current;
    n.value = shown;
    setText(shown);
  }
  return <input {...rest} ref={setRef} type="text" inputMode={decimal ? "decimal" : "numeric"} autoComplete="off" value={text} onChange={change} onBlur={blur}
    onCompositionStart={() => { composing.current = true; }}
    onCompositionEnd={(e) => { composing.current = false; if (lateEnd.current) { lateEnd.current = false; return; } commit(e.target); }} />;
});

export default NumberInput;
