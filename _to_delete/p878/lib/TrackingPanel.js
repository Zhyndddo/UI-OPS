"use client";
import { useEffect, useState } from "react";
import { card, hintS, OR } from "./ReleaseInfoSections";
import { L } from "./i18n";
const STEPS = ["\u0110\xE3 nh\u1EADn", "\u0110\xE3 ti\u1EBFp nh\u1EADn", "\u0110ang x\u1EED l\xFD", "Ho\xE0n t\u1EA5t"];
const ICON = { ticket: "\u2705", rejected: "\u26D4", waiting: "\u23F3" };
const fmt = (s) => s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
export default function TrackingPanel({ code, email, k = "", runKey = 0 }) {
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!runKey) return;
    let dead = false;
    (async () => {
      setErr("");
      setRes(null);
      setBusy(true);
      try {
        const r = await fetch("/api/tracking-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, email, k }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
        if (!dead) setRes(j);
      } catch (x) {
        if (!dead) setErr(x.message);
      } finally {
        if (!dead) setBusy(false);
      }
    })();
    return () => {
      dead = true;
    };
  }, [runKey]);
  const tone = (t) => t === "bad" ? "#a11" : t === "ok" ? "#1f7a3a" : OR;
  if (!runKey) return null;
  return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, busy && /* @__PURE__ */ React.createElement("p", { style: hintS }, L("\u0110ang tra\u2026")), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), res && !res.found && /* @__PURE__ */ React.createElement("div", { role: "status", style: { ...card, color: "#a11" } }, L("Kh\xF4ng t\xECm th\u1EA5y phi\u1EBFu kh\u1EDBp m\xE3 v\xE0 email n\xE0y. H\xE3y ki\u1EC3m tra l\u1EA1i m\xE3 trong email x\xE1c nh\u1EADn v\xE0 email \u0111\xE3 d\xF9ng khi g\u1EEDi.")), (res?.items || []).map((it) => {
    const v = it.view || {};
    return /* @__PURE__ */ React.createElement("div", { key: it.type + it.code, style: card, role: "status" }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#777" } }, it.code, " \xB7 ", L(it.kind), it.subtitle ? ` \xB7 ${it.subtitle}` : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800, margin: "3px 0 6px" } }, it.title || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, color: tone(v.tone) } }, L(v.label)), v.tone !== "bad" && /* @__PURE__ */ React.createElement("ol", { style: { listStyle: "none", display: "flex", gap: 6, padding: 0, margin: "10px 0 6px", flexWrap: "wrap" } }, STEPS.map((s, i) => /* @__PURE__ */ React.createElement("li", { key: s, style: { flex: "1 1 110px", textAlign: "center", padding: "8px 6px", borderRadius: 10, fontSize: 13, fontWeight: 700, background: i + 1 <= v.step ? OR : "#f1f1f1", color: i + 1 <= v.step ? "#fff" : "#777" } }, L(s)))), v.tone === "bad" && it.reason && /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0" } }, /* @__PURE__ */ React.createElement("b", null, L("L\xFD do"), ":"), " ", it.reason), (it.rows || []).length > 0 && /* @__PURE__ */ React.createElement("ul", { style: { margin: "10px 0 0", paddingLeft: 0, listStyle: "none", fontSize: 14 } }, it.rows.map((r, i) => /* @__PURE__ */ React.createElement("li", { key: i, style: { padding: "4px 0", borderTop: i ? "1px solid #f0f0f0" : "none" } }, ICON[r.state] || "\u23F3", " ", r.title, r.version ? ` (${r.version})` : "", r.reason ? /* @__PURE__ */ React.createElement("span", { style: { color: "#a11" } }, " \u2014 ", r.reason) : null))), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("G\u1EEDi l\xFAc"), " ", fmt(it.created_at), it.handled_at ? ` \xB7 ${L("AR x\u1EED l\xFD l\xFAc")} ${fmt(it.handled_at)}` : ""));
  }));
}
