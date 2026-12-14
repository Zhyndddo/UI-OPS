// _to_delete/t815/t.mjs
import React from "react";
import { renderToString } from "react-dom/server";

// _to_delete/t815/d.js
import { forwardRef, useEffect, useRef, useState } from "react";
import { jsx } from "react/jsx-runtime";
var pad = (n) => String(n).padStart(2, "0");
var norm = (v, time) => {
  const s = String(v ?? "");
  if (time) return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s) ? s.slice(0, 10) + "T" + s.slice(11, 16) : /^\d{4}-\d{2}-\d{2}$/.test(s.slice(0, 10)) && s.length === 10 ? s + "T00:00" : "";
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};
var show = (iso) => {
  if (!iso) return "";
  const [d, t = ""] = iso.split("T");
  return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}${t ? " " + t.slice(0, 5) : ""}`;
};
var mask = (raw, time) => {
  const dig = String(raw).replace(/\D/g, "").slice(0, time ? 12 : 8);
  let out = dig.slice(0, 2);
  if (dig.length > 2) out += "/" + dig.slice(2, 4);
  if (dig.length > 4) out += "/" + dig.slice(4, 8);
  if (time && dig.length > 8) out += " " + dig.slice(8, 10);
  if (time && dig.length > 10) out += ":" + dig.slice(10, 12);
  return out;
};
var parse = (text, time) => {
  const dig = String(text).replace(/\D/g, "");
  if (dig.length !== (time ? 12 : 8)) return null;
  const d = +dig.slice(0, 2), m = +dig.slice(2, 4), y = +dig.slice(4, 8);
  if (y < 1900 || y > 2999 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  let t = "";
  if (time) {
    const hh = +dig.slice(8, 10), mm = +dig.slice(10, 12);
    if (hh > 23 || mm > 59) return null;
    t = `T${pad(hh)}:${pad(mm)}`;
  }
  return `${y}-${pad(m)}-${pad(d)}${t}`;
};
var ICON = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%238a8a8a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='5' width='18' height='16' rx='2'/><path d='M16 3v4M8 3v4M3 10h18'/></svg>")`;
var DateInput = forwardRef(function DateInput2({ value, defaultValue, onChange, onBlur, withTime, min, max, disabled, readOnly, placeholder, className, style, ...rest }, ref) {
  const controlled = value !== void 0;
  const [committed, setCommitted] = useState(() => norm(controlled ? value : defaultValue, withTime));
  const [text, setText] = useState(() => show(norm(controlled ? value : defaultValue, withTime)));
  const [bad2, setBad] = useState(false);
  const inner = useRef(null);
  const setRef = (el) => {
    inner.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  useEffect(() => {
    if (!controlled) return;
    const n = norm(value, withTime);
    setCommitted((c) => {
      if (c !== n) {
        setText(show(n));
        setBad(false);
      }
      return n;
    });
  }, [value, controlled, withTime]);
  const ev = (type, v) => ({ type, target: { value: v, name: rest.name }, currentTarget: { value: v, name: rest.name } });
  const inRange = (iso) => (!min || iso.slice(0, 10) >= String(min).slice(0, 10)) && (!max || iso.slice(0, 10) <= String(max).slice(0, 10));
  function commit(iso) {
    setCommitted(iso);
    setText(show(iso));
    setBad(false);
    if (onChange) onChange(ev("change", iso));
  }
  function change(e) {
    const t = mask(e.target.value, withTime);
    setText(t);
    if (!t) {
      setBad(false);
      if (committed !== "") {
        setCommitted("");
        if (onChange) onChange(ev("change", ""));
      }
      return;
    }
    const iso = parse(t, withTime);
    if (iso && inRange(iso)) {
      setBad(false);
      setCommitted(iso);
      if (onChange) onChange(ev("change", iso));
    } else setBad(t.replace(/\D/g, "").length === (withTime ? 12 : 8));
  }
  function blur() {
    if (bad2 || text !== show(committed)) {
      setText(show(committed));
      setBad(false);
    }
    if (onBlur) onBlur(ev("blur", committed));
  }
  function click(e) {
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
    el.addEventListener("change", () => {
      const iso = norm(el.value, withTime);
      if (iso) commit(iso);
      done();
    });
    el.addEventListener("blur", done);
    setTimeout(() => el.remove(), 12e4);
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  }
  return /* @__PURE__ */ jsx(
    "input",
    {
      size: withTime ? 17 : 11,
      ...rest,
      ref: setRef,
      type: "text",
      inputMode: "numeric",
      autoComplete: "off",
      "data-date": "1",
      placeholder: placeholder || (withTime ? "dd/mm/yyyy hh:mm" : "dd/mm/yyyy"),
      value: text,
      onChange: change,
      onBlur: blur,
      onClick: click,
      disabled,
      readOnly,
      className,
      style: { backgroundImage: ICON, backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center", backgroundSize: "14px", ...bad2 ? { borderColor: "#d13b3b" } : {}, ...style }
    }
  );
});
var d_default = DateInput;

// _to_delete/t815/t.mjs
var ok = 0;
var bad = 0;
var T = (n, c) => {
  c ? ok++ : (bad++, console.log("FAIL", n));
};
T("show", show("2026-12-26") === "26/12/2026");
T("show time", show("2026-12-26T19:30") === "26/12/2026 19:30");
T("norm iso", norm("2026-12-26T00:00:00Z") === "2026-12-26");
T("norm bad", norm("26/12/2026") === "" && norm(null) === "" && norm(void 0) === "");
T("norm time", norm("2026-12-26T19:30:00", true) === "2026-12-26T19:30" && norm("2026-12-26", true) === "2026-12-26T00:00");
T("mask typing", mask("2612") === "26/12" && mask("26122026") === "26/12/2026" && mask("26/12/20269") === "26/12/2026" && mask("2") === "2");
T("mask paste iso-ish digits", mask("2026-12-26") === "20/26/1226");
T("parse ok", parse("26/12/2026") === "2026-12-26");
T("parse leap", parse("29/02/2028") === "2028-02-29" && parse("29/02/2027") === null);
T("parse bad month/day", parse("31/04/2026") === null && parse("01/13/2026") === null && parse("00/01/2026") === null);
T("parse partial", parse("26/12/20") === null && parse("") === null);
T("parse year range", parse("01/01/1800") === null && parse("01/01/1900") === "1900-01-01");
T("parse time", parse("26/12/2026 19:30", true) === "2026-12-26T19:30" && parse("26/12/2026 24:00", true) === null && parse("26/12/2026 19:60", true) === null);
T("mask time", mask("261220261930", true) === "26/12/2026 19:30");
T("iso paste rejected or exact", parse(mask("2026-12-26")) === "2026-12-26" ? false : true);
var h1 = renderToString(React.createElement(d_default, { value: "2026-12-26", className: "x" }));
T("ssr value", h1.includes('value="26/12/2026"') && h1.includes('data-date="1"') && h1.includes('placeholder="dd/mm/yyyy"') && h1.includes('type="text"'));
var h2 = renderToString(React.createElement(d_default, { defaultValue: "2026-01-05" }));
T("ssr default", h2.includes('value="05/01/2026"'));
var h3 = renderToString(React.createElement(d_default, { value: "" }));
T("ssr empty", h3.includes('value=""'));
var h4 = renderToString(React.createElement(d_default, { value: "2026-12-26T19:30", withTime: true, disabled: true }));
T("ssr time+disabled", h4.includes('value="26/12/2026 19:30"') && h4.includes("disabled") && h4.includes("dd/mm/yyyy hh:mm"));
console.log(ok, "pass", bad, "fail");
