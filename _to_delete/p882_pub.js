"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
const RED = "#c0392b", GREEN = "#1f7a4d";
export default function SantaGiftPage() {
  const { code } = useParams();
  const [g, setG] = useState(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`/api/santa-public?code=${encodeURIComponent(code || "")}`, { cache: "no-store" }).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!alive) return;
      if (r.ok) setG(j);
      else setErr(j.error || "Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c.");
    }).catch(() => alive && setErr("Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c. Th\u1EED l\u1EA1i nh\xE9."));
    return () => {
      alive = false;
    };
  }, [code]);
  async function found() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/santa-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, name }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setG(j);
      else setErr(j.error || "Ch\u01B0a ghi nh\u1EADn \u0111\u01B0\u1EE3c.");
    } catch {
      setErr("Ch\u01B0a ghi nh\u1EADn \u0111\u01B0\u1EE3c. Th\u1EED l\u1EA1i nh\xE9.");
    }
    setBusy(false);
  }
  const wrap = { minHeight: "100vh", background: "linear-gradient(180deg,#fff7f0,#f3fbf5)", display: "flex", justifyContent: "center", padding: "22px 14px", fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,sans-serif", color: "#2a2a2a" };
  const card = { width: "100%", maxWidth: 460, background: "#fff", borderRadius: 18, boxShadow: "0 8px 28px rgba(0,0,0,.10)", padding: 18, alignSelf: "flex-start" };
  return /* @__PURE__ */ React.createElement("div", { style: wrap }, /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center", fontWeight: 800, fontSize: 13, letterSpacing: 1.5, color: RED } }, "\u{1F385} SECRET SANTA \xB7 VIEENT"), err && !g && /* @__PURE__ */ React.createElement("p", { style: { textAlign: "center", color: "#b3261e", margin: "28px 0" } }, err), !g && !err && /* @__PURE__ */ React.createElement("p", { style: { textAlign: "center", color: "#888", margin: "28px 0" } }, "\u0110ang m\u1EDF m\xF3n qu\xE0\u2026"), g && /* @__PURE__ */ React.createElement(React.Fragment, null, g.photoUrl && /* @__PURE__ */ React.createElement("img", { src: g.photoUrl, alt: "G\u1EE3i \xFD m\xF3n qu\xE0", style: { width: "100%", borderRadius: 12, marginTop: 14, display: "block", maxHeight: 420, objectFit: "cover", background: "#eee" } }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, fontSize: 12, fontWeight: 800, color: GREEN, textTransform: "uppercase", letterSpacing: 1 } }, "L\u1EDDi \u01B0\u1EDBc"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 19, lineHeight: 1.45, margin: "4px 0 0", fontWeight: 600, whiteSpace: "pre-wrap" } }, g.wish), /* @__PURE__ */ React.createElement("p", { style: { color: "#777", fontSize: 13, margin: "14px 0 0" } }, "H\xE3y \u0111i t\xECm m\xF3n qu\xE0 kh\u1EDBp v\u1EDBi \u1EA3nh v\xE0 l\u1EDDi \u01B0\u1EDBc n\xE0y. T\xECm \u0111\u01B0\u1EE3c r\u1ED3i th\xEC b\u1EA5m n\xFAt b\xEAn d\u01B0\u1EDBi nh\xE9."), g.found ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, background: "#e8f6ee", border: `1px solid ${GREEN}`, borderRadius: 12, padding: "12px 14px", color: GREEN, fontWeight: 700, textAlign: "center" } }, "\u{1F381} M\xF3n qu\xE0 n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c t\xECm th\u1EA5y", g.foundBy ? ` b\u1EDFi ${g.foundBy}` : "", "!") : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement("input", { value: name, onChange: (e) => setName(e.target.value), maxLength: 60, placeholder: "T\xEAn b\u1EA1n (kh\xF4ng b\u1EAFt bu\u1ED9c)", style: { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1px solid #d8d8d8", fontSize: 15 } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: found, disabled: busy, style: { marginTop: 10, width: "100%", padding: "13px 14px", borderRadius: 12, border: "none", background: RED, color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer", opacity: busy ? 0.7 : 1 } }, busy ? "\u0110ang ghi nh\u1EADn\u2026" : "\u{1F381} M\xECnh \u0111\xE3 t\xECm th\u1EA5y!")), err && /* @__PURE__ */ React.createElement("p", { style: { color: "#b3261e", fontSize: 13, margin: "10px 0 0" } }, err), g.progress && g.progress.total > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#666", marginBottom: 4 } }, g.progress.hunt ? `${g.progress.hunt} \xB7 ` : "", "\u0110\xE3 t\xECm ", g.progress.found, "/", g.progress.total, " m\xF3n qu\xE0"), /* @__PURE__ */ React.createElement("div", { style: { height: 8, borderRadius: 8, background: "#eee", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: `${Math.round(g.progress.found / g.progress.total * 100)}%`, height: "100%", background: GREEN } }))))));
}
