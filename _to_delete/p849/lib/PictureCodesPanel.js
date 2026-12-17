"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { PICTURE_TEMPLATES } from "./pictureRenderConfig";
const btn = { padding: "4px 10px", fontSize: 12, fontWeight: 700, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", cursor: "pointer" };
const inp = { padding: "6px 8px", fontSize: 13, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", font: "inherit" };
export default function PictureCodesPanel() {
  const [codes, setCodes] = useState(null);
  const [legacy, setLegacy] = useState(false);
  const [err, setErr] = useState("");
  const [tpl, setTpl] = useState(PICTURE_TEMPLATES[0].id);
  const [label, setLabel] = useState("");
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const call = useCallback(async (method, body) => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/picture-codes", { method, headers: { Authorization: `Bearer ${data?.session?.access_token || ""}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : void 0 });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }, []);
  const load = useCallback(async () => {
    try {
      const j = await call("GET");
      setCodes(j.codes);
      setLegacy(!!j.legacy);
      setErr("");
    } catch (e) {
      setErr(e.message);
      setCodes([]);
    }
  }, [call]);
  useEffect(() => {
    load();
  }, [load]);
  async function act(body, okMsg) {
    setBusy(true);
    setNote("");
    try {
      const j = await call("POST", body);
      setNote(okMsg ? okMsg(j) : "Done.");
      await load();
    } catch (e) {
      setNote(e.message);
    }
    setBusy(false);
  }
  const tname = (id) => PICTURE_TEMPLATES.find((t) => t.id === id)?.label || id;
  const copy = (txt) => {
    try {
      navigator.clipboard.writeText(txt);
      setNote(`Copied: ${txt}`);
    } catch (e) {
      setNote("Select the code and copy it.");
    }
  };
  return /* @__PURE__ */ React.createElement("div", { style: { margin: "0 0 18px", padding: 12, border: "1px solid var(--border)", borderRadius: 10, background: "var(--bg-card)", maxWidth: 760 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 800, marginBottom: 4 } }, "Access codes for the public page /picture"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", margin: "0 0 8px" } }, "One code opens ONE picture and saves to that picture's Drive folder. Give each team its own code; switch a code off to stop it without touching the others.", legacy ? " The old single code (Vercel PICTURE_PUBLIC_CODE) still works and opens the Invitation picture." : ""), err && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#ff6b6b", marginBottom: 8 } }, err), codes && codes.length > 0 && /* @__PURE__ */ React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 12.5, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", { style: { textAlign: "left", color: "var(--text-faint)" } }, /* @__PURE__ */ React.createElement("th", { style: { padding: "3px 6px" } }, "Code"), /* @__PURE__ */ React.createElement("th", { style: { padding: "3px 6px" } }, "Picture \u2192 Drive folder"), /* @__PURE__ */ React.createElement("th", { style: { padding: "3px 6px" } }, "Note"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, codes.map((c) => /* @__PURE__ */ React.createElement("tr", { key: c.code, style: { borderTop: "1px solid var(--border)", opacity: c.active ? 1 : 0.45 } }, /* @__PURE__ */ React.createElement("td", { style: { padding: "4px 6px", fontFamily: "monospace", fontWeight: 800 } }, c.code), /* @__PURE__ */ React.createElement("td", { style: { padding: "4px 6px" } }, tname(c.template_id), " \u2192 ", PICTURE_TEMPLATES.find((t) => t.id === c.template_id)?.driveFolder || "?"), /* @__PURE__ */ React.createElement("td", { style: { padding: "4px 6px" } }, c.label || "", c.active ? "" : " (off)"), /* @__PURE__ */ React.createElement("td", { style: { padding: "4px 6px", whiteSpace: "nowrap", textAlign: "right" } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, onClick: () => copy(c.code) }, "Copy"), " ", /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, disabled: busy, onClick: () => act({ action: "toggle", code: c.code, active: !c.active }, () => c.active ? "Switched off." : "Switched on.") }, c.active ? "Off" : "On"), " ", /* @__PURE__ */ React.createElement("button", { type: "button", style: btn, disabled: busy, onClick: () => {
    if (window.confirm(`Delete code ${c.code}? Anyone using it is locked out.`)) act({ action: "delete", code: c.code }, () => "Deleted.");
  } }, "Delete")))))), codes && codes.length === 0 && !err && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12.5, margin: "0 0 8px" } }, "No codes yet. Add one below."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("select", { value: tpl, onChange: (e) => setTpl(e.target.value), style: inp }, PICTURE_TEMPLATES.map((t) => /* @__PURE__ */ React.createElement("option", { key: t.id, value: t.id }, t.label))), /* @__PURE__ */ React.createElement("input", { value: label, onChange: (e) => setLabel(e.target.value), placeholder: "Note (who gets it)", maxLength: 120, style: { ...inp, width: 170 } }), /* @__PURE__ */ React.createElement("input", { value: custom, onChange: (e) => setCustom(e.target.value), placeholder: "Code (empty = random)", maxLength: 40, style: { ...inp, width: 160 } }), /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn, background: "#ff7a1a", color: "#fff", border: "none" }, disabled: busy, onClick: () => act({ action: "add", template_id: tpl, label, code: custom }, (j) => {
    setLabel("");
    setCustom("");
    return `Code created: ${j.code}`;
  }) }, "Add code")), note && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, marginTop: 8 } }, note));
}
