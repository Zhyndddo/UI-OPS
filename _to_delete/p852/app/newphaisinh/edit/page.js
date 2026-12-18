"use client";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../../lib/ReleaseInfoSections";
import { LIGHT_PAGE_CSS, setCarry } from "../../../lib/EntryFork";
import { L } from "../../../lib/i18n";
import { useLang, LangSwitch } from "../../../lib/useLang";
export default function EditPhaiSinhPage() {
  useLang(true);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      const c = new URLSearchParams(window.location.search).get("code");
      if (c) setCode(c.toUpperCase());
    } catch {
    }
  }, []);
  async function open() {
    setErr("");
    setInfo("");
    setBusy(true);
    try {
      const r = await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "load", code, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      if (!j.found) throw new Error(L("Kh\xF4ng t\xECm th\u1EA5y form kh\u1EDBp m\xE3 v\xE0 email n\xE0y. H\xE3y ki\u1EC3m tra l\u1EA1i m\xE3 trong email x\xE1c nh\u1EADn."));
      if (j.locked) {
        setInfo(j.message);
        return;
      }
      sessionStorage.setItem("ps_edit", JSON.stringify({ code: code.trim().toUpperCase(), email: email.trim(), form: j.form }));
      setCarry({ label: j.form.label || "", sender_name: j.form.sender_name || "", sender_role: j.form.sender_role || "", contact_email: j.form.contact_email || email.trim() });
      window.location.href = "/newphaisinh?fork=phai_sinh&edit=1";
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  const wrap = { maxWidth: 640, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 26, margin: "14px 0 4px", color: OR } }, L("S\u1EEDa form Ph\xE1i sinh \u0111\xE3 g\u1EEDi")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Nh\u1EADp m\xE3 trong email x\xE1c nh\u1EADn (d\u1EA1ng PS-XXXXXXXX) v\xE0 email b\u1EA1n \u0111\xE3 d\xF9ng khi g\u1EEDi. S\u1EEDa \u0111\u01B0\u1EE3c t\u1EDBi khi AR ti\u1EBFp nh\u1EADn.")), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 form *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: code, maxLength: 12, placeholder: "PS-XXXXXXXX", onChange: (e) => setCode(e.target.value.toUpperCase()) })), /* @__PURE__ */ React.createElement(Field, { label: L("Email \u0111\xE3 d\xF9ng khi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: email, maxLength: 120, onChange: (e) => setEmail(e.target.value), autoComplete: "email" })), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy || !code || !email, onClick: open, style: { marginTop: 12, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 800, cursor: busy || !code || !email ? "not-allowed" : "pointer", opacity: busy || !code || !email ? 0.6 : 1 } }, busy ? L("\u0110ang m\u1EDF\u2026") : L("M\u1EDF form \u0111\u1EC3 s\u1EEDa"))), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), info && /* @__PURE__ */ React.createElement("div", { role: "status", style: { ...card, color: "#7a4a00" } }, info), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("Qu\xEAn m\xE3? M\xE3 n\u1EB1m trong email x\xE1c nh\u1EADn VIEENT \u0111\xE3 g\u1EEDi khi b\u1EA1n g\u1EEDi form.")));
}
