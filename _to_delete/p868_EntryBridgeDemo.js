"use client";
import "./DemoFetch";
import DemoBanner from "./DemoBanner";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "./ReleaseInfoSections";
import { LabelField, RolePicker } from "./PhaiSinhPickers";
import PhaiSinhFormPage from "./PhaiSinhFormPageDemo";
import { ForkCards, getCarry, setCarry, carryValid, EMAIL_RE, LIGHT_PAGE_CSS } from "./EntryFork";
import { L } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
export default function EntryBridgeDemo() {
  useLang(true);
  const [stage, setStage] = useState("fork");
  const [branch, setBranch] = useState("");
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  const [psOpened, setPsOpened] = useState(false);
  useEffect(() => {
    const saved = getCarry();
    if (saved) setC((o) => ({ ...o, ...saved }));
    let q = "";
    try {
      q = new URLSearchParams(window.location.search).get("fork") || "";
    } catch {
    }
    let bq = "";
    try {
      bq = new URLSearchParams(window.location.search).get("batch") || "";
    } catch {
    }
    if (q === "phai_sinh" || q === "new") setBranch(q === "phai_sinh" && (bq === "chuyen_net" || bq === "kho_nhac") ? "batch" : q);
    if (q === "phai_sinh" && carryValid(saved)) setStage("phai_sinh");
  }, []);
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  function next() {
    if (!branch) return setErr(L("Vui l\xF2ng ch\u1ECDn b\u1EA1n g\u1EEDi s\u1EA3n ph\u1EA9m m\u1EDBi hay b\u1EA3n ph\xE1i sinh."));
    if (!String(c.label).trim()) return setErr(L("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)."));
    if (String(c.sender_name).trim().length < 2) return setErr(L("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi."));
    if (!String(c.sender_role).trim()) return setErr(L("Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c)."));
    if (!EMAIL_RE.test(String(c.contact_email).trim())) return setErr(L("Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7."));
    setErr("");
    setCarry(c);
    if (branch === "new") {
      window.location.href = "/newprojectdemo";
      return;
    }
    setStage("phai_sinh");
    setPsOpened(true);
    try {
      window.scrollTo({ top: 0 });
    } catch {
    }
  }
  useEffect(() => {
    if (stage === "phai_sinh") setPsOpened(true);
  }, [stage]);
  const psForm = psOpened || stage === "phai_sinh" ? /* @__PURE__ */ React.createElement("div", { style: { display: stage === "phai_sinh" ? "block" : "none" } }, /* @__PURE__ */ React.createElement(PhaiSinhFormPage, { bridge: { ...c, matched, batch: branch === "batch" ? "chuyen_net" : "song", onBack: () => {
    setStage("fork");
    try {
      window.scrollTo({ top: 0 });
    } catch {
    }
  } } })) : null;
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, psForm, /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: { ...wrap, display: stage === "phai_sinh" ? "none" : void 0 } }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR } }, L("G\u1EEDi s\u1EA3n ph\u1EA9m cho VIEENT")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Ch\u1ECDn lo\u1EA1i s\u1EA3n ph\u1EA9m b\u1EA1n mu\u1ED1n g\u1EEDi, r\u1ED3i cho ch\xFAng t\xF4i bi\u1EBFt b\u1EA1n l\xE0 ai. B\u1EA1n ch\u1EC9 c\u1EA7n \u0111i\u1EC1n ph\u1EA7n n\xE0y m\u1ED9t l\u1EA7n.")), /* @__PURE__ */ React.createElement(ForkCards, { value: branch, onPick: (k) => {
    setBranch(k);
    setErr("");
  } }), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Label")), /* @__PURE__ */ React.createElement(LabelField, { value: c.label, onChange: (v) => set("label", v), matched, onMatched: setMatched })), /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "14px 16px" } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Ng\u01B0\u1EDDi g\u1EEDi")), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: c.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" })), /* @__PURE__ */ React.createElement(RolePicker, { value: c.sender_role, onChange: (v) => set("sender_role", v) }), /* @__PURE__ */ React.createElement(Field, { label: L("Email li\xEAn h\u1EC7 *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: c.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" }))), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: next, style: { width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" } }, L("Ti\u1EBFp t\u1EE5c \u2192")), /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 8, textAlign: "center" } }, L("Ch\u01B0a ch\u1EAFc? B\u1EA3n ph\xE1i sinh l\xE0 phi\xEAn b\u1EA3n kh\xE1c c\u1EE7a m\u1ED9t b\xE0i \u0111\xE3 ph\xE1t h\xE0nh; c\xF2n l\u1EA1i ch\u1ECDn S\u1EA3n ph\u1EA9m m\u1EDBi."))));
}
