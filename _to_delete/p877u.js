"use client";
import "../../lib/DemoFetch";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import DemoBanner from "../../lib/DemoBanner";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";
const STEPS = ["\u0110\xE3 nh\u1EADn", "\u0110\xE3 ti\u1EBFp nh\u1EADn", "\u0110ang x\u1EED l\xFD", "Ho\xE0n t\u1EA5t"];
const ICON = { ticket: "\u2705", rejected: "\u26D4", waiting: "\u23F3" };
const fmt = (s) => s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export default function TrackingPage() {
  useLang(true);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState("");
  async function look(c = code, e = email) {
    setErr("");
    setRes(null);
    setBusy(true);
    setOpen("");
    try {
      const r = await fetch("/api/tracking-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c, email: e }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      setRes(j);
      if ((j.items || []).length === 1) setOpen(j.items[0].code);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const c = (sp.get("code") || "").toUpperCase(), e = sp.get("email") || "";
      if (c) setCode(c);
      if (e) setEmail(e);
      if (c && EMAIL_RE.test(e)) look(c, e);
    } catch {
    }
  }, []);
  const ok = EMAIL_RE.test(email.trim());
  const wrap = { maxWidth: 680, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  const tone = (t) => t === "bad" ? "#a11" : t === "ok" ? "#1f7a3a" : OR;
  return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 26, margin: "14px 0 4px", color: OR } }, L("Tra c\u1EE9u phi\u1EBFu \u0111\xE3 g\u1EEDi")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Nh\u1EADp email b\u1EA1n \u0111\xE3 d\xF9ng khi g\u1EEDi. Th\xEAm m\xE3 (RQ-\u2026, PS-\u2026 ho\u1EB7c RD-\u2026) \u0111\u1EC3 xem m\u1ED9t phi\u1EBFu; \u0111\u1EC3 tr\u1ED1ng m\xE3 \u0111\u1EC3 xem t\u1EA5t c\u1EA3 phi\u1EBFu \u0111\xE3 g\u1EEDi b\u1EB1ng email \u0111\xF3.")), /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 12px", fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { color: OR, fontWeight: 800 } }, L("\u2190 V\u1EC1 trang \u0111\u1EA7u"))), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Field, { label: L("Email \u0111\xE3 d\xF9ng khi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: email, maxLength: 120, onChange: (e) => setEmail(e.target.value), autoComplete: "email", onKeyDown: (e) => {
    if (e.key === "Enter" && ok && !busy) look();
  } })), /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 phi\u1EBFu (kh\xF4ng b\u1EAFt bu\u1ED9c)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: code, maxLength: 12, placeholder: "RQ-XXXXXXXX \xB7 PS-XXXXXXXX \xB7 RD-XXXXXXXX", onChange: (e) => setCode(e.target.value.toUpperCase()), onKeyDown: (e) => {
    if (e.key === "Enter" && ok && !busy) look();
  } })), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy || !ok, onClick: () => look(), style: { marginTop: 12, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: busy || !ok ? "default" : "pointer", opacity: busy || !ok ? 0.6 : 1, fontFamily: "inherit" } }, busy ? L("\u0110ang tra\u2026") : code ? L("Tra c\u1EE9u phi\u1EBFu n\xE0y") : L("Xem t\u1EA5t c\u1EA3 phi\u1EBFu \u0111\xE3 g\u1EEDi")), /* @__PURE__ */ React.createElement("p", { style: { ...hintS, margin: "8px 0 0" } }, L("Ch\u1EC9 hi\u1EC7n t\xEAn b\xE0i v\xE0 t\xECnh tr\u1EA1ng \u2014 kh\xF4ng hi\u1EC7n th\xF4ng tin li\xEAn h\u1EC7 hay file."))), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), res && !res.found && /* @__PURE__ */ React.createElement("div", { role: "status", style: { ...card, color: "#a11" } }, code ? L("Kh\xF4ng t\xECm th\u1EA5y phi\u1EBFu kh\u1EDBp m\xE3 v\xE0 email n\xE0y. H\xE3y ki\u1EC3m tra l\u1EA1i m\xE3 trong email x\xE1c nh\u1EADn v\xE0 email \u0111\xE3 d\xF9ng khi g\u1EEDi.") : L("Kh\xF4ng c\xF3 phi\u1EBFu n\xE0o \u0111\u01B0\u1EE3c g\u1EEDi b\u1EB1ng email n\xE0y.")), res?.found && !code && /* @__PURE__ */ React.createElement("p", { style: { color: "#555", margin: "4px 0 8px" } }, res.items.length, " ", L("phi\u1EBFu, m\u1EDBi nh\u1EA5t \u1EDF tr\xEAn")), (res?.items || []).map((it) => {
    const v = it.view || {}, isOpen = open === it.code;
    return /* @__PURE__ */ React.createElement("div", { key: it.type + it.code, style: card, role: "status" }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": isOpen, onClick: () => setOpen(isOpen ? "" : it.code), style: { display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: "inherit" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#777" } }, it.code, " \xB7 ", L(it.kind), it.subtitle ? ` \xB7 ${it.subtitle}` : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800, margin: "3px 0 6px" } }, it.title || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, color: tone(v.tone) } }, L(v.label), " ", /* @__PURE__ */ React.createElement("span", { style: { color: "#999", fontWeight: 600, fontSize: 13 } }, isOpen ? "\u25B2" : "\u25BC"))), isOpen && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, v.tone !== "bad" && /* @__PURE__ */ React.createElement("ol", { style: { listStyle: "none", display: "flex", gap: 6, padding: 0, margin: "10px 0 6px", flexWrap: "wrap" } }, STEPS.map((s, i) => /* @__PURE__ */ React.createElement("li", { key: s, style: { flex: "1 1 110px", textAlign: "center", padding: "8px 6px", borderRadius: 10, fontSize: 13, fontWeight: 700, background: i + 1 <= v.step ? OR : "#f1f1f1", color: i + 1 <= v.step ? "#fff" : "#777" } }, L(s)))), v.tone === "bad" && it.reason && /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0" } }, /* @__PURE__ */ React.createElement("b", null, L("L\xFD do"), ":"), " ", it.reason), (it.rows || []).length > 0 && /* @__PURE__ */ React.createElement("ul", { style: { margin: "10px 0 0", paddingLeft: 0, listStyle: "none", fontSize: 14 } }, it.rows.map((r, i) => /* @__PURE__ */ React.createElement("li", { key: i, style: { padding: "4px 0", borderTop: i ? "1px solid #f0f0f0" : "none" } }, ICON[r.state] || "\u23F3", " ", r.title, r.version ? ` (${r.version})` : "", r.reason ? /* @__PURE__ */ React.createElement("span", { style: { color: "#a11" } }, " \u2014 ", r.reason) : null))), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("G\u1EEDi l\xFAc"), " ", fmt(it.created_at), it.handled_at ? ` \xB7 ${L("AR x\u1EED l\xFD l\xFAc")} ${fmt(it.handled_at)}` : "")));
  }));
}
