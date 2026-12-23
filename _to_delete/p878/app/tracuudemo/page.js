"use client";
import "../../lib/DemoFetch";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import DemoBanner from "../../lib/DemoBanner";
import TrackingPanel from "../../lib/TrackingPanel";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_RE = /^(RQ|PS|RD)-[0-9A-F]{8}$/;
export default function TrackingPage() {
  useLang(true);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [k, setK] = useState("");
  const [run, setRun] = useState(0);
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const c = (sp.get("code") || "").toUpperCase(), key = sp.get("k") || "";
      if (c) setCode(c);
      if (key && CODE_RE.test(c)) {
        setK(key);
        setRun(1);
      }
    } catch {
    }
  }, []);
  const ok = CODE_RE.test(code.trim()) && (EMAIL_RE.test(email.trim()) || !!k);
  const wrap = { maxWidth: 680, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  const go = () => {
    if (ok) setRun((n) => n + 1);
  };
  return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 26, margin: "14px 0 4px", color: OR } }, L("Tra c\u1EE9u phi\u1EBFu \u0111\xE3 g\u1EEDi")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Nh\u1EADp m\xE3 phi\u1EBFu (RQ-\u2026, PS-\u2026 ho\u1EB7c RD-\u2026) v\xE0 email b\u1EA1n \u0111\xE3 d\xF9ng khi g\u1EEDi \u2014 ho\u1EB7c qu\xE9t m\xE3 QR trong m\xE0n h\xECnh / email x\xE1c nh\u1EADn.")), /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 12px", fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { color: OR, fontWeight: 800 } }, L("\u2190 V\u1EC1 trang \u0111\u1EA7u"))), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 phi\u1EBFu *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: code, maxLength: 12, placeholder: "RQ-XXXXXXXX \xB7 PS-XXXXXXXX \xB7 RD-XXXXXXXX", onChange: (e) => {
    setCode(e.target.value.toUpperCase());
    setK("");
  }, onKeyDown: (e) => {
    if (e.key === "Enter") go();
  } })), !k && /* @__PURE__ */ React.createElement(Field, { label: L("Email \u0111\xE3 d\xF9ng khi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: email, maxLength: 120, onChange: (e) => setEmail(e.target.value), autoComplete: "email", onKeyDown: (e) => {
    if (e.key === "Enter") go();
  } })), k && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, color: "#1f7a3a" } }, "\u2713 ", L("\u0110\xE3 x\xE1c nh\u1EADn b\u1EB1ng m\xE3 QR \u2014 kh\xF4ng c\u1EA7n nh\u1EADp email.")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: !ok, onClick: go, style: { marginTop: 12, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: ok ? "pointer" : "default", opacity: ok ? 1 : 0.6, fontFamily: "inherit" } }, L("Tra c\u1EE9u")), /* @__PURE__ */ React.createElement("p", { style: { ...hintS, margin: "8px 0 0" } }, L("Ch\u1EC9 hi\u1EC7n t\xEAn b\xE0i v\xE0 t\xECnh tr\u1EA1ng \u2014 kh\xF4ng hi\u1EC7n th\xF4ng tin li\xEAn h\u1EC7 hay file."))), /* @__PURE__ */ React.createElement(TrackingPanel, { code: code.trim(), email: email.trim(), k, runKey: run }));
}
