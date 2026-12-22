"use client";
import { useEffect } from "react";
import { L } from "./i18n";
const KEY = "vfa_last_sent_demo";
export function saveLastSent(code) {
  try {
    if (code) localStorage.setItem(KEY, JSON.stringify({ code: String(code), at: Date.now() }));
  } catch (e) {
  }
}
export function getLastSent() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "null");
    return j && /^(RQ|PS)-/i.test(j.code || "") ? j : null;
  } catch (e) {
    return null;
  }
}
const OR = "#e8590c";
export default function AfterSendActions({ code, hub = "/VIEENTforartistsdemo" }) {
  useEffect(() => {
    saveLastSent(code);
  }, [code]);
  const btn = (primary) => ({ flex: "1 1 220px", display: "block", textAlign: "center", boxSizing: "border-box", padding: "13px 14px", borderRadius: 12, fontWeight: 800, fontSize: 16, textDecoration: "none", fontFamily: "inherit", border: `2px solid ${OR}`, background: primary ? OR : "#fff", color: primary ? "#fff" : OR });
  return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, textAlign: "left" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, code && /* @__PURE__ */ React.createElement("a", { href: `${hub}?code=${encodeURIComponent(code)}`, style: btn(true), title: L("M\u1EDF l\u1EA1i phi\u1EBFu v\u1EEBa g\u1EEDi \u0111\u1EC3 s\u1EEDa. \u0110ang d\xF9ng phi\u1EBFu b\u1EA1n g\u1EEDi g\u1EA7n nh\u1EA5t; mu\u1ED1n s\u1EEDa phi\u1EBFu kh\xE1c, \u0111\u1ED5i m\xE3 trong \xF4 \u201CT\xF4i c\xF3 m\xE3\u201D.") }, L("\u270E S\u1EEDa phi\u1EBFu v\u1EEBa g\u1EEDi")), /* @__PURE__ */ React.createElement("a", { href: hub, style: btn(false) }, L("+ G\u1EEDi y\xEAu c\u1EA7u m\u1EDBi"))), code && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12.5, color: "#777", margin: "8px 0 0" } }, L("\u24D8 N\xFAt \u201CS\u1EEDa\u201D d\xF9ng m\xE3 {0} \u2014 phi\u1EBFu b\u1EA1n v\u1EEBa g\u1EEDi (g\u1EA7n nh\u1EA5t). Mu\u1ED1n s\u1EEDa phi\u1EBFu kh\xE1c, m\u1EDF \u201CT\xF4i c\xF3 m\xE3\u201D \u1EDF trang \u0111\u1EA7u v\xE0 \u0111\u1ED5i m\xE3.", code)));
}
