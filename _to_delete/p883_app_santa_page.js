"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import AppShell from "../../lib/AppShell";
import qrcode from "../../lib/vendor/qrcode-generator";
import { noelFetch } from "../../lib/NoelExtras";
const RED = "#c0392b", GREEN = "#1f7a4d";
const MAX_SIDE = [[800, 0.7], [700, 0.6], [560, 0.55], [420, 0.5]];
async function toSmallJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    for (const [side, q] of MAX_SIDE) {
      const k = Math.min(1, side / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL("image/jpeg", q);
      if (out.length <= 15e4) return out;
    }
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
const qrUrl = (link, scale = 8) => {
  const q = qrcode(0, "M");
  q.addData(link);
  q.make();
  return q.createDataURL(scale, 3);
};
export default function SantaHostPage() {
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [hunt, setHunt] = useState("Secret Santa");
  const [wish, setWish] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("list");
  const [flipped, setFlipped] = useState({});
  const [boards, setBoards] = useState([]);
  const base = typeof window !== "undefined" ? window.location.origin : "";
  const linkOf = useCallback((g) => `${base}/santa/${g.code}`, [base]);
  const load = useCallback(async () => {
    setErr("");
    try {
      const r = await noelFetch("/api/santa");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      setGifts(j.gifts || []);
      setBoards(j.boards || []);
    } catch (e) {
      setErr(e.message);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  async function post(body) {
    const r = await noelFetch("/api/santa", { method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
    return j;
  }
  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const out = await toSmallJpeg(f);
      if (!out) {
        setErr("\u1EA2nh qu\xE1 n\u1EB7ng, ch\u1ECDn \u1EA3nh kh\xE1c.");
        return;
      }
      setPhoto(out);
      setErr("");
    } catch {
      setErr("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c \u1EA3nh.");
    }
  }
  async function add(e) {
    e.preventDefault();
    if (busy) return;
    if (!wish.trim()) {
      setErr("H\xE3y nh\u1EADp l\u1EDDi \u01B0\u1EDBc.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await post({ action: "create", wish, photo: photo || null, hunt });
      setWish("");
      setPhoto("");
      await load();
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  }
  async function act(body, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await post(body);
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }
  function download(g, i) {
    const a = document.createElement("a");
    a.href = qrUrl(linkOf(g), 14);
    a.download = `santa-${String(i + 1).padStart(2, "0")}-qr.png`;
    a.click();
  }
  const found = gifts.filter((g) => g.foundAt).length;
  const allFlipped = gifts.length > 0 && gifts.every((g) => flipped[g.id]);
  const inp = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 8, border: "1px solid var(--border, #ccc)", background: "var(--surface, #fff)", color: "inherit", fontSize: 14 };
  const btn = (on) => ({ padding: "7px 12px", borderRadius: 8, border: "1px solid var(--border, #ccc)", background: on ? RED : "transparent", color: on ? "#fff" : "inherit", fontWeight: 700, cursor: "pointer", fontSize: 13 });
  const qrs = useMemo(() => Object.fromEntries(gifts.map((g) => [g.id, qrUrl(linkOf(g))])), [gifts, linkOf]);
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 980, margin: "0 auto", padding: "8px 4px 40px" } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "4px 0 2px" } }, "\u{1F385} Secret Santa \u2014 s\u0103n qu\xE0"), /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 14px", color: "var(--text-faint, #777)", fontSize: 13 } }, "M\u1ED7i m\xF3n qu\xE0 g\u1ED3m \u1EA3nh g\u1EE3i \xFD v\xE0 l\u1EDDi \u01B0\u1EDBc. H\u1EC7 th\u1ED1ng t\u1EA1o m\u1ED9t m\xE3 QR; ai qu\xE9t s\u1EBD th\u1EA5y \u1EA3nh v\xE0 l\u1EDDi \u01B0\u1EDBc, r\u1ED3i \u0111i t\xECm m\xF3n qu\xE0. B\u1EA5m \u201CM\xECnh \u0111\xE3 t\xECm th\u1EA5y\u201D tr\xEAn trang qu\xE9t \u0111\u1EC3 \u0111\xE1nh d\u1EA5u."), /* @__PURE__ */ React.createElement("form", { onSubmit: add, style: { border: "1px solid var(--border, #ccc)", borderRadius: 12, padding: 14, marginBottom: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { style: { fontSize: 12, fontWeight: 700 } }, "T\xEAn cu\u1ED9c ch\u01A1i (\u0111\u1EC3 \u0111\u1EBFm ti\u1EBFn \u0111\u1ED9)"), /* @__PURE__ */ React.createElement("input", { style: inp, value: hunt, maxLength: 80, onChange: (e) => setHunt(e.target.value) })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { style: { fontSize: 12, fontWeight: 700 } }, "L\u1EDDi \u01B0\u1EDBc c\u1EE7a m\xF3n qu\xE0"), /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 70 }, value: wish, maxLength: 600, onChange: (e) => setWish(e.target.value), placeholder: "vd: M\xECnh \u01B0\u1EDBc c\xF3 th\u1EE9 gi\xFAp bu\u1ED5i s\xE1ng b\u1EDBt u\u1EC3 o\u1EA3i\u2026" })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("label", { style: { ...btn(false), display: "inline-block" } }, photo ? "\u0110\u1ED5i \u1EA3nh" : "Ch\u1ECDn \u1EA3nh m\xF3n qu\xE0", /* @__PURE__ */ React.createElement("input", { type: "file", accept: "image/*", onChange: pick, style: { display: "none" } })), photo && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("img", { src: photo, alt: "Xem tr\u01B0\u1EDBc", style: { height: 64, borderRadius: 8 } }), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => setPhoto("") }, "B\u1ECF \u1EA3nh")), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: busy, style: { ...btn(true), marginLeft: "auto", opacity: busy ? 0.7 : 1 } }, busy ? "\u0110ang l\u01B0u\u2026" : "+ Th\xEAm m\xF3n qu\xE0"))), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#d13b3b", fontSize: 13, marginTop: 8 } }, err)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(view === "list"), onClick: () => setView("list") }, "Danh s\xE1ch"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(view === "board"), onClick: () => setView("board") }, "B\xE0n th\u1EBB"), view === "board" && gifts.length > 0 && /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => setFlipped(allFlipped ? {} : Object.fromEntries(gifts.map((g) => [g.id, true]))) }, allFlipped ? "\xDAp t\u1EA5t c\u1EA3" : "L\u1EADt t\u1EA5t c\u1EA3"), boards.map((b) => /* @__PURE__ */ React.createElement("span", { key: b.k, style: { display: "inline-flex", gap: 4 } }, /* @__PURE__ */ React.createElement("a", { href: `/santa/board?k=${encodeURIComponent(b.k)}`, target: "_blank", rel: "noreferrer", style: { ...btn(false), textDecoration: "none" } }, "M\u1EDF b\xE0n th\u1EBB", b.hunt ? ` \u201C${b.hunt}\u201D` : "", " \u2197"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => navigator.clipboard?.writeText(`${base}/santa/board?k=${encodeURIComponent(b.k)}`) }, "Ch\xE9p link b\xE0n th\u1EBB"))), /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", fontSize: 13, color: "var(--text-faint, #777)" } }, gifts.length, " m\xF3n \xB7 \u0111\xE3 t\xECm ", found)), loading && /* @__PURE__ */ React.createElement("p", { style: { color: "#888" } }, "\u0110ang t\u1EA3i\u2026"), !loading && gifts.length === 0 && !err && /* @__PURE__ */ React.createElement("p", { style: { color: "#888" } }, "Ch\u01B0a c\xF3 m\xF3n qu\xE0 n\xE0o. Th\xEAm m\xF3n \u0111\u1EA7u ti\xEAn \u1EDF tr\xEAn."), view === "list" && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 10 } }, gifts.map((g, i) => /* @__PURE__ */ React.createElement("div", { key: g.id, style: { display: "flex", gap: 12, border: "1px solid var(--border, #ccc)", borderRadius: 12, padding: 10, alignItems: "flex-start", flexWrap: "wrap" } }, g.photoUrl ? /* @__PURE__ */ React.createElement("img", { src: g.photoUrl, alt: `Qu\xE0 ${i + 1}`, style: { width: 96, height: 96, objectFit: "cover", borderRadius: 8 } }) : /* @__PURE__ */ React.createElement("div", { style: { width: 96, height: 96, borderRadius: 8, background: "#eee", display: "grid", placeItems: "center", color: "#999", fontSize: 12 } }, "Kh\xF4ng \u1EA3nh"), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 220px", minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800 } }, "#", i + 1, g.hunt ? ` \xB7 ${g.hunt}` : "", " ", g.foundAt && /* @__PURE__ */ React.createElement("span", { style: { color: GREEN, fontSize: 12 } }, "\u2714 \u0111\xE3 t\xECm", g.foundBy ? ` (${g.foundBy})` : "")), /* @__PURE__ */ React.createElement("div", { style: { whiteSpace: "pre-wrap", fontSize: 14, margin: "2px 0 6px" } }, g.wish), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => download(g, i) }, "T\u1EA3i QR"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => navigator.clipboard?.writeText(linkOf(g)) }, "Ch\xE9p link"), /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => {
    const w = window.prompt("S\u1EEDa l\u1EDDi \u01B0\u1EDBc", g.wish);
    if (w && w.trim()) act({ action: "update", id: g.id, wish: w });
  } }, "S\u1EEDa l\u1EDDi \u01B0\u1EDBc"), g.foundAt && /* @__PURE__ */ React.createElement("button", { type: "button", style: btn(false), onClick: () => act({ action: "reset", id: g.id }) }, "B\u1ECF \u0111\xE1nh d\u1EA5u \u0111\xE3 t\xECm"), /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...btn(false), color: "#d13b3b" }, onClick: () => act({ action: "delete", id: g.id }, "Xo\xE1 m\xF3n qu\xE0 n\xE0y? M\xE3 QR \u0111\xE3 in s\u1EBD kh\xF4ng c\xF2n d\xF9ng \u0111\u01B0\u1EE3c v\xE0 kh\xF4ng kh\xF4i ph\u1EE5c \u0111\u01B0\u1EE3c.") }, "Xo\xE1"))), /* @__PURE__ */ React.createElement("img", { src: qrs[g.id], alt: `QR ${i + 1}`, style: { width: 96, height: 96, imageRendering: "pixelated" } })))), view === "board" && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 14 } }, gifts.map((g, i) => {
    const up = !!flipped[g.id];
    return /* @__PURE__ */ React.createElement("div", { key: g.id, onClick: () => setFlipped((o) => ({ ...o, [g.id]: !o[g.id] })), style: { perspective: 800, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "relative", paddingTop: "136%", transformStyle: "preserve-3d", transition: "transform .55s", transform: up ? "rotateY(180deg)" : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", inset: 0, backfaceVisibility: "hidden", borderRadius: 14, background: `repeating-linear-gradient(45deg,${RED},${RED} 10px,#a93226 10px,#a93226 20px)`, border: "3px solid #fff", boxShadow: "0 4px 14px rgba(0,0,0,.25)", display: "grid", placeItems: "center", color: "#fff", fontSize: 34 } }, /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center" } }, "\u{1F381}", /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 800, marginTop: 4 } }, "#", i + 1))), /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)", borderRadius: 14, background: "#fff", border: "3px solid " + (g.foundAt ? GREEN : "#fff"), boxShadow: "0 4px 14px rgba(0,0,0,.25)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 8, color: "#222" } }, /* @__PURE__ */ React.createElement("img", { src: qrs[g.id], alt: `QR ${i + 1}`, style: { width: "88%", imageRendering: "pixelated" } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 800, marginTop: 4 } }, "#", i + 1, " ", g.foundAt ? "\u2714" : ""))));
  }))));
}
