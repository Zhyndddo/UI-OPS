"use client";
import { useEffect, useRef, useState } from "react";
import qrcode from "../../../lib/vendor/qrcode-generator";
const GOLD = "#f3d58a", RED = "#8e1b12";
const qrUrl = (link) => {
  const q = qrcode(0, "M");
  q.addData(link);
  q.make();
  return q.createDataURL(7, 3);
};
export default function SantaBoardPage() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [flipped, setFlipped] = useState({});
  const [open, setOpen] = useState(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const key = useRef("");
  async function load() {
    try {
      const r = await fetch(`/api/santa-public?board=${encodeURIComponent(key.current)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setData(j);
      else setErr(j.error || "Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c b\xE0n th\u1EBB.");
    } catch {
      setErr("Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c b\xE0n th\u1EBB. Th\u1EED l\u1EA1i nh\xE9.");
    }
  }
  useEffect(() => {
    try {
      key.current = new URLSearchParams(window.location.search).get("k") || "";
    } catch {
      key.current = "";
    }
    if (!key.current) {
      setErr("Link b\xE0n th\u1EBB kh\xF4ng h\u1EE3p l\u1EC7.");
      return;
    }
    load();
  }, []);
  async function showPhoto(c) {
    setOpen({ n: c.n, code: c.code, loading: true });
    setName("");
    try {
      const r = await fetch(`/api/santa-public?code=${encodeURIComponent(c.code)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      setOpen((o) => o && o.code === c.code ? r.ok ? { ...o, loading: false, gift: j } : { ...o, loading: false, err: j.error || "Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c." } : o);
    } catch {
      setOpen((o) => o ? { ...o, loading: false, err: "Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c. Th\u1EED l\u1EA1i nh\xE9." } : o);
    }
  }
  async function found() {
    if (!open || busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/santa-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: open.code, name }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        setOpen((o) => ({ ...o, gift: j }));
        load();
      } else setOpen((o) => ({ ...o, err: j.error || "Ch\u01B0a ghi nh\u1EADn \u0111\u01B0\u1EE3c." }));
    } catch {
      setOpen((o) => ({ ...o, err: "Ch\u01B0a ghi nh\u1EADn \u0111\u01B0\u1EE3c." }));
    }
    setBusy(false);
  }
  const gifts = data?.gifts || [];
  const foundN = gifts.filter((g) => g.found).length;
  const allUp = gifts.length > 0 && gifts.every((g) => flipped[g.code]);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const face = { position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", borderRadius: 14, overflow: "hidden" };
  return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", background: `radial-gradient(circle at 50% -10%,#b3261e,${RED} 55%,#5e0f09)`, color: "#fff", fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,sans-serif", padding: "20px 14px 40px" } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 1e3, margin: "0 auto" } }, /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 700, color: GOLD, letterSpacing: 1 } }, "Secret Santa", data?.hunt ? ` \xB7 ${data.hunt}` : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, opacity: 0.9, marginTop: 4 } }, "Ch\u1ECDn m\u1ED9t l\xE1 th\u01B0, b\u1EA5m \u0111\u1EC3 l\u1EADt v\xE0 qu\xE9t m\xE3 QR. Kh\xF4ng qu\xE9t \u0111\u01B0\u1EE3c th\xEC b\u1EA5m \u201CXem \u1EA3nh\u201D."), gifts.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, marginTop: 6, color: GOLD } }, "\u0110\xE3 t\xECm ", foundN, "/", gifts.length, " m\xF3n qu\xE0"), gifts.length > 0 && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setFlipped(allUp ? {} : Object.fromEntries(gifts.map((g) => [g.code, true]))), style: { marginTop: 8, padding: "6px 14px", borderRadius: 999, border: `1px solid ${GOLD}`, background: "transparent", color: GOLD, fontWeight: 700, cursor: "pointer" } }, allUp ? "\xDAp t\u1EA5t c\u1EA3" : "L\u1EADt t\u1EA5t c\u1EA3")), err && /* @__PURE__ */ React.createElement("p", { style: { textAlign: "center", color: "#ffd2cd" } }, err), !data && !err && /* @__PURE__ */ React.createElement("p", { style: { textAlign: "center", opacity: 0.8 } }, "\u0110ang m\u1EDF b\xE0n th\u1EBB\u2026"), data && gifts.length === 0 && /* @__PURE__ */ React.createElement("p", { style: { textAlign: "center", opacity: 0.8 } }, "Ch\u01B0a c\xF3 m\xF3n qu\xE0 n\xE0o trong cu\u1ED9c ch\u01A1i n\xE0y."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 16 } }, gifts.map((g) => {
    const up = !!flipped[g.code];
    return /* @__PURE__ */ React.createElement("div", { key: g.code, style: { perspective: 900 } }, /* @__PURE__ */ React.createElement("div", { onClick: () => setFlipped((o) => ({ ...o, [g.code]: !o[g.code] })), style: { position: "relative", paddingTop: "150%", cursor: "pointer", transformStyle: "preserve-3d", transition: "transform .6s", transform: up ? "rotateY(180deg)" : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { ...face, backgroundImage: "url(/santa/hoho.jpg)", backgroundSize: "cover", backgroundPosition: "center", boxShadow: "0 6px 18px rgba(0,0,0,.45)", border: `2px solid ${GOLD}` } }, /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: 8, bottom: 8, background: "rgba(90,12,8,.82)", color: GOLD, borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 800 } }, "#", g.n, g.found ? " \u2714" : "")), /* @__PURE__ */ React.createElement("div", { style: { ...face, transform: "rotateY(180deg)", background: "#fff8e6", border: `3px solid ${g.found ? "#1f7a4d" : GOLD}`, color: "#3a1410", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 8, boxShadow: "0 6px 18px rgba(0,0,0,.45)" } }, /* @__PURE__ */ React.createElement("img", { src: qrUrl(`${origin}/santa/${g.code}`), alt: `QR qu\xE0 ${g.n}`, style: { width: "86%", imageRendering: "pixelated" } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 800, marginTop: 4 } }, "Qu\xE0 #", g.n, g.found ? " \u2714 \u0111\xE3 t\xECm" : ""), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: (e) => {
      e.stopPropagation();
      showPhoto(g);
    }, style: { marginTop: 6, padding: "6px 10px", borderRadius: 8, border: "none", background: RED, color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer" } }, "Kh\xF4ng qu\xE9t \u0111\u01B0\u1EE3c? Xem \u1EA3nh"))));
  }))), open && /* @__PURE__ */ React.createElement("div", { onClick: () => setOpen(null), style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, zIndex: 50 } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { width: "100%", maxWidth: 440, maxHeight: "92vh", overflowY: "auto", background: "#fff8e6", color: "#3a1410", borderRadius: 16, padding: 16, border: `3px solid ${GOLD}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, color: RED } }, "Qu\xE0 #", open.n), open.loading && /* @__PURE__ */ React.createElement("p", null, "\u0110ang m\u1EDF\u2026"), open.err && /* @__PURE__ */ React.createElement("p", { style: { color: "#b3261e" } }, open.err), open.gift && /* @__PURE__ */ React.createElement(React.Fragment, null, open.gift.photoUrl && /* @__PURE__ */ React.createElement("img", { src: open.gift.photoUrl, alt: "G\u1EE3i \xFD m\xF3n qu\xE0", style: { width: "100%", borderRadius: 10, marginTop: 8, maxHeight: 360, objectFit: "cover" } }), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 18, fontWeight: 600, lineHeight: 1.45, margin: "10px 0 0", whiteSpace: "pre-wrap" } }, open.gift.wish), open.gift.found ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, background: "#e8f6ee", border: "1px solid #1f7a4d", borderRadius: 10, padding: 10, color: "#1f7a4d", fontWeight: 700, textAlign: "center" } }, "\u{1F381} \u0110\xE3 \u0111\u01B0\u1EE3c t\xECm th\u1EA5y", open.gift.foundBy ? ` b\u1EDFi ${open.gift.foundBy}` : "", "!") : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("input", { value: name, onChange: (e) => setName(e.target.value), maxLength: 60, placeholder: "T\xEAn b\u1EA1n (kh\xF4ng b\u1EAFt bu\u1ED9c)", style: { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #d8c9a0", fontSize: 15 } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: found, disabled: busy, style: { marginTop: 8, width: "100%", padding: 12, borderRadius: 10, border: "none", background: RED, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", opacity: busy ? 0.7 : 1 } }, busy ? "\u0110ang ghi nh\u1EADn\u2026" : "\u{1F381} M\xECnh \u0111\xE3 t\xECm th\u1EA5y!"))), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setOpen(null), style: { marginTop: 12, width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d8c9a0", background: "transparent", cursor: "pointer", fontWeight: 700 } }, "\u0110\xF3ng"))));
}
