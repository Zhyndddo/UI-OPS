// _to_delete/t816/t.mjs
import React from "react";
import { renderToString } from "react-dom/server";

// _to_delete/t816/n.js
import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jsx } from "react/jsx-runtime";
var THOUSANDS_SEP = ",";
function clean(s, decimal, negative) {
  let t = String(s ?? "").replace(/[\s,]/g, "");
  const neg = negative && t.startsWith("-");
  t = t.replace(decimal ? /[^\d.]/g : /[^\d]/g, "");
  if (decimal) {
    const i = t.indexOf(".");
    if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, "");
  }
  return (neg ? "-" : "") + t;
}
var looksNumeric = (v) => /^[\s\d.,-]*$/.test(String(v ?? ""));
function groupNumber(raw) {
  const m = /^(-?)(\d*)(\.\d*)?$/.exec(String(raw ?? ""));
  if (!m) return String(raw ?? "");
  return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEP) + (m[3] || "");
}
var useLayoutSafe = typeof window !== "undefined" ? useLayoutEffect : useEffect;
var NumberInput = forwardRef(function NumberInput2({ value, defaultValue, onChange, onBlur, decimal, negative, ...rest }, ref) {
  const controlled = value !== void 0;
  const start = clean(controlled ? value : defaultValue, decimal, negative);
  const given = String(controlled ? value ?? "" : defaultValue ?? "");
  const [text, setText] = useState(() => looksNumeric(given) ? groupNumber(start) : given);
  const raw = useRef(start);
  const original = useRef(String(controlled ? value ?? "" : defaultValue ?? ""));
  const dirty = useRef(false);
  const caret = useRef(null);
  const el = useRef(null);
  const setRef = (n) => {
    el.current = n;
    if (typeof ref === "function") ref(n);
    else if (ref) ref.current = n;
  };
  useEffect(() => {
    if (!controlled) return;
    const c = clean(value, decimal, negative);
    if (c !== raw.current || !looksNumeric(value)) {
      raw.current = c;
      setText(looksNumeric(value) ? groupNumber(c) : String(value ?? ""));
      dirty.current = false;
      original.current = String(value ?? "");
    }
  }, [value, controlled, decimal, negative]);
  useLayoutSafe(() => {
    const n = el.current, want = caret.current;
    if (n == null || want == null || document.activeElement !== n) return;
    caret.current = null;
    let seen = 0, pos = 0;
    while (pos < n.value.length && seen < want) {
      if (/[\d.]/.test(n.value[pos])) seen++;
      pos++;
    }
    try {
      n.setSelectionRange(pos, pos);
    } catch {
    }
  }, [text]);
  function change(e) {
    const n = e.target;
    const before = n.value.slice(0, n.selectionStart ?? n.value.length);
    const c = clean(n.value, decimal, negative);
    dirty.current = true;
    caret.current = clean(before, decimal, negative).replace("-", "").length;
    raw.current = c;
    setText(groupNumber(c));
    if (onChange) onChange({ type: "change", target: { value: c, name: rest.name }, currentTarget: { value: c, name: rest.name } });
  }
  function blur(e) {
    const n = e.target;
    const plain = dirty.current ? raw.current : original.current;
    n.value = plain;
    if (onBlur) onBlur(e);
    if (n.value !== plain) {
      original.current = n.value;
      dirty.current = false;
      raw.current = clean(n.value, decimal, negative);
    }
    const shown = dirty.current || looksNumeric(original.current) ? groupNumber(raw.current) : original.current;
    n.value = shown;
    setText(shown);
  }
  return /* @__PURE__ */ jsx("input", { ...rest, ref: setRef, type: "text", inputMode: decimal ? "decimal" : "numeric", autoComplete: "off", value: text, onChange: change, onBlur: blur });
});
var n_default = NumberInput;

// _to_delete/t816/t.mjs
var ok = 0;
var bad = 0;
var T = (n, c) => {
  c ? ok++ : (bad++, console.log("FAIL", n));
};
T("group", groupNumber("1234567") === "1,234,567" && groupNumber("999") === "999" && groupNumber("1000") === "1,000" && groupNumber("") === "" && groupNumber("0") === "0");
T("group dec", groupNumber("1234567.891") === "1,234,567.891" && groupNumber("1234.") === "1,234." && groupNumber("-1234") === "-1,234");
T("clean whole", clean("1,234,567 ", false, false) === "1234567" && clean("12a3", false, false) === "123" && clean("1.5", false, false) === "15");
T("clean dec", clean("1,234.50", true, false) === "1234.50" && clean("1.2.3", true, false) === "1.23" && clean("-5", true, true) === "-5" && clean("-5", true, false) === "5");
var r = (p) => renderToString(React.createElement(n_default, p));
T("ssr default", r({ defaultValue: "1234567" }).includes('value="1,234,567"') && r({ defaultValue: "1234567" }).includes('inputMode="numeric"') && r({ defaultValue: "1234567" }).includes('type="text"'));
T("ssr number type", r({ value: 15e5 }).includes('value="1,500,000"'));
T("ssr empty/null", r({ value: "" }).includes('value=""') && r({ value: null }).includes('value=""') && r({ defaultValue: 0 }).includes('value="0"'));
T("ssr garbage kept", r({ defaultValue: "1.2M" }).includes('value="1.2M"') && r({ defaultValue: "n/a" }).includes('value="n/a"'));
T("ssr old commas", r({ defaultValue: "1,234,567" }).includes('value="1,234,567"'));
T("ssr decimal", r({ value: "1234.5", decimal: true }).includes('value="1,234.5"') && r({ value: "1234.5", decimal: true }).includes('inputMode="decimal"'));
T("ssr passthrough", /class="x"/.test(r({ value: "5", className: "x", placeholder: "0", disabled: true })) && r({ value: "5", placeholder: "0", disabled: true }).includes("disabled"));
console.log(ok, "pass", bad, "fail");
