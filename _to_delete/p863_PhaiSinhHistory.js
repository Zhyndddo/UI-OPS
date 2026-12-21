"use client";
import { useState } from "react";
import { hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { L } from "./i18n";
import { setCarry } from "./EntryFork";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ICON = { ticket: "\u2705", rejected: "\u26D4", waiting: "\u23F3" };
const btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
const STATUS = { new: ["\u23F3 Ch\u1EDD AR ti\u1EBFp nh\u1EADn", "#8a5a00"], ticket: ["\u2705 AR \u0111\xE3 ti\u1EBFp nh\u1EADn", "#1b6b2f"], rejected: ["\u26D4 AR kh\xF4ng ch\u1EA5p nh\u1EADn", "#a01818"] };
export function PhaiSinhHistory({ label, email, parent, onParent, demoEdit = false }) {
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState("");
  const [act, setAct] = useState("");
  const ok = !!label.trim() && EMAIL.test(email.trim());
  async function load() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/phai-sinh-form/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      setItems(j.items || []);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }
  async function openOld(it, mode) {
    setAct(it.code + mode);
    setErr("");
    try {
      const r = await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: mode === "edit" ? "load" : "clone", code: it.code, email: email.trim() }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      if (!j.found) throw new Error(L("Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c form n\xE0y."));
      if (j.locked) throw new Error(j.message || L("Form n\xE0y kh\xF4ng s\u1EEDa \u0111\u01B0\u1EE3c n\u1EEFa \u2014 b\u1EA1n c\xF3 th\u1EC3 nh\xE2n b\u1EA3n."));
      const f = j.form || {};
      setCarry({ label: f.label || label, sender_name: f.sender_name || "", sender_role: f.sender_role || "", contact_email: f.contact_email || email.trim() });
      const hub = window.location.pathname.startsWith("/newuploaddemo");
      const base = hub ? "/newuploaddemo?loai=phai_sinh" : "/newphaisinhdemo?fork=phai_sinh";
      if (mode === "edit") {
        sessionStorage.setItem("ps_edit_demo", JSON.stringify({ code: it.code, email: email.trim(), form: f }));
        window.location.href = base + "&edit=1";
      } else if (mode === "suggest") {
        sessionStorage.setItem("ps_suggest_demo", JSON.stringify({ code: it.code, email: email.trim(), form: f }));
        window.location.href = base + "&suggest=1";
      } else {
        sessionStorage.setItem("ps_clone_demo", JSON.stringify({ code: it.code, form: f }));
        window.location.href = base + "&clone=1";
      }
    } catch (e) {
      setErr(e.message);
      setAct("");
    }
  }
  if (!ok && !parent) return null;
  return /* @__PURE__ */ React.createElement("div", { style: { border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "12px 0 0", background: "#fafafa" } }, parent ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14 } }, "\u{1F4CE} ", L("Form n\xE0y s\u1EBD \u0111\u01B0\u1EE3c th\xEAm v\xE0o l\xF4"), " ", /* @__PURE__ */ React.createElement("b", null, parent), " ", /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn, marginLeft: 8, padding: "3px 10px" }, onClick: () => onParent("") }, L("B\u1ECF"))) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 13.5 } }, L("\u0110\xE3 g\u1EEDi form tr\u01B0\u1EDBc \u0111\xF3?")), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, disabled: busy, onClick: load }, busy ? L("\u0110ang t\xECm\u2026") : L("\u{1F4C2} Xem c\xE1c form \u0111\xE3 g\u1EEDi")), /* @__PURE__ */ React.createElement("span", { style: hintS }, L("(d\xF9ng \u0111\xFAng Label v\xE0 email \u0111\xE3 d\xF9ng tr\u01B0\u1EDBc \u0111\xF3)"))), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#a01818", fontSize: 13, marginTop: 6 } }, "\u26A0\uFE0F ", err), !parent && items && !items.length && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 6 } }, L("Kh\xF4ng t\xECm th\u1EA5y form n\xE0o v\u1EDBi Label v\xE0 email n\xE0y.")), !parent && items?.map((it) => {
    const c = { ticket: 0, rejected: 0, waiting: 0 };
    it.rows.forEach((x) => {
      c[x.state]++;
    });
    return /* @__PURE__ */ React.createElement("div", { key: it.code, style: { borderTop: "1px solid #eee", marginTop: 8, paddingTop: 6, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, it.code), " \xB7 ", new Date(it.created_at).toLocaleDateString("vi-VN"), " \xB7 ", it.count, " ", L("b\u1EA3n"), " \u2014 \u2705 ", c.ticket, " \xB7 \u23F3 ", c.waiting, " \xB7 \u26D4 ", c.rejected, demoEdit && STATUS[it.status] ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("b", { style: { color: STATUS[it.status][1] } }, L(STATUS[it.status][0]))) : null), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn, fontWeight: 600 }, onClick: () => setOpen(open === it.code ? "" : it.code) }, open === it.code ? L("\u1EA8n") : L("Xem t\u1EEBng b\u1EA3n")), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => onParent(it.code) }, L("\u2795 G\u1EEDi th\xEAm v\xE0o l\xF4 n\xE0y")), demoEdit && it.status === "new" && /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, disabled: !!act, onClick: () => openOld(it, "edit") }, act === it.code + "edit" ? L("\u0110ang m\u1EDF\u2026") : L("\u270F\uFE0F S\u1EEDa form n\xE0y")), demoEdit && it.status !== "new" && /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, disabled: !!act, onClick: () => openOld(it, "suggest") }, act === it.code + "suggest" ? L("\u0110ang m\u1EDF\u2026") : L("\u{1F501} \u0110\u1EC1 xu\u1EA5t s\u1EEDa")), demoEdit && (it.suggestions || []).length > 0 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: "#7a4a00" } }, (it.suggestions || []).map((x, k) => /* @__PURE__ */ React.createElement("span", { key: k, style: { marginRight: 8 } }, "\u{1F501} ", x.status === "pending" ? L("\u0111\u1EC1 xu\u1EA5t \u0111ang ch\u1EDD AR") : x.status === "accepted" ? L("\u0111\u1EC1 xu\u1EA5t \u0111\xE3 \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn") : x.status === "rejected" ? L("\u0111\u1EC1 xu\u1EA5t b\u1ECB t\u1EEB ch\u1ED1i") : `${L("\u0111\u1EC1 xu\u1EA5t duy\u1EC7t m\u1ED9t ph\u1EA7n")} (${x.accepted}/${x.n})`))), demoEdit && /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, disabled: !!act, onClick: () => openOld(it, "clone") }, act === it.code + "clone" ? L("\u0110ang m\u1EDF\u2026") : L("\u{1F4C4} Nh\xE2n b\u1EA3n l\xE0m form m\u1EDBi")))), open === it.code && /* @__PURE__ */ React.createElement("div", { style: { maxHeight: 220, overflowY: "auto", margin: "6px 0", background: "#fff", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px" } }, it.rows.map((x, i) => /* @__PURE__ */ React.createElement("div", { key: i }, ICON[x.state], " ", x.title, x.version ? ` (${x.version})` : "", x.reason ? /* @__PURE__ */ React.createElement("span", { style: { color: "#a01818" } }, " \u2014 ", x.reason) : null))));
  }));
}
