"use client";
import { useEffect, useState } from "react";
import PictureRender from "../../lib/PictureRender";
const KEY = "picture_render_code";
export default function PublicPicturePage() {
  const [code, setCode] = useState("");
  const [tpl, setTpl] = useState("");
  const [input, setInput] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function check(c) {
    const r = await fetch("/api/picture-render-public", { method: "POST", headers: { "x-access-code": encodeURIComponent(c), "x-check": "1" } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j.template || "";
  }
  useEffect(() => {
    let saved = "";
    try {
      saved = sessionStorage.getItem(KEY) || "";
    } catch (e) {
    }
    if (saved) check(saved).then((tid) => {
      setTpl(tid);
      setCode(saved);
    }).catch(() => {
      try {
        sessionStorage.removeItem(KEY);
      } catch (e) {
      }
    });
  }, []);
  function changeCode() {
    try {
      sessionStorage.removeItem(KEY);
    } catch (e) {
    }
    setCode("");
    setTpl("");
    setInput("");
    setErr("");
  }
  async function submit(e) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      const tid = await check(input.trim());
      setTpl(tid);
      try {
        sessionStorage.setItem(KEY, input.trim());
      } catch (e2) {
      }
      setCode(input.trim());
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  }
  return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", background: "var(--bg)", color: "var(--text)", padding: "24px 16px" } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 900, margin: "0 auto" } }, /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 20, margin: "0 0 16px" } }, "Picture render"), code ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: changeCode,
      style: { margin: "0 0 12px", padding: "5px 12px", fontSize: 12.5, fontWeight: 700, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", cursor: "pointer" }
    },
    "\u2190 Use another code"
  ), /* @__PURE__ */ React.createElement(PictureRender, { key: tpl, publicCode: code, templateId: tpl })) : /* @__PURE__ */ React.createElement("form", { onSubmit: submit, style: { maxWidth: 360 } }, /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "var(--text-faint)", marginTop: 0 } }, "Enter the access code you were given."), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "password",
      value: input,
      onChange: (e) => setInput(e.target.value),
      autoFocus: true,
      placeholder: "Access code",
      style: { width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", font: "inherit" }
    }
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "submit",
      disabled: busy || !input.trim(),
      style: { marginTop: 10, padding: "9px 18px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", opacity: busy || !input.trim() ? 0.5 : 1 }
    },
    busy ? "Checking\u2026" : "Open"
  ), err && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: "#ff6b6b" } }, err))));
}
