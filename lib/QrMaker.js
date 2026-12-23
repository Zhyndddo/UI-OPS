"use client";
// Round 879 — public QR maker (shown on /picture when the access code is of the "QR code" type): paste a link, pick a size, get the PNG; the server also files it in Drive + the QR code log.
import { useState } from "react";
import { QR_SIZES } from "./pictureRenderConfig";

const box = { border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", borderRadius: 8, font: "inherit" };
export default function QrMaker({ publicCode }) {
  const [link, setLink] = useState("");
  const [size, setSize] = useState("m");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [list, setList] = useState([]);   // QR codes made in this visit (newest first)
  async function make(e) {
    e.preventDefault();
    if (busy || !link.trim()) return;
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/qr-public", { method: "POST", headers: { "Content-Type": "application/json", "x-access-code": encodeURIComponent(publicCode) }, body: JSON.stringify({ link: link.trim(), size }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      setList((a) => [{ ...j, link: link.trim(), at: Date.now() }, ...a].slice(0, 12));
      setLink("");
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 6 }}>QR code maker</div>
      <p style={{ fontSize: 12.5, color: "var(--text-faint)", margin: "0 0 10px" }}>Paste a link, choose a size, press Make. The QR code opens exactly that link. A copy is filed for the team (file named after the link + “QR code”).</p>
      <form onSubmit={make}>
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" autoFocus inputMode="url" style={{ ...box, width: "100%", boxSizing: "border-box", padding: 10 }} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
          {QR_SIZES.map((s) => (
            <button key={s.id} type="button" onClick={() => setSize(s.id)} aria-pressed={size === s.id}
              style={{ ...box, padding: "7px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer", borderColor: size === s.id ? "#ff7a1a" : "var(--border)", background: size === s.id ? "rgba(255,122,26,.12)" : "var(--bg-card)" }}>{s.label}</button>))}
        </div>
        <button type="submit" disabled={busy || !link.trim()} style={{ padding: "9px 18px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", opacity: busy || !link.trim() ? 0.5 : 1, cursor: "pointer" }}>{busy ? "Making…" : "Make QR code"}</button>
        {err && <div style={{ marginTop: 10, fontSize: 13, color: "#ff6b6b" }}>{err}</div>}
      </form>
      {list.map((it) => (
        <div key={it.at} style={{ ...box, marginTop: 14, padding: 12, display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <img src={`data:image/png;base64,${it.png}`} alt="QR code" width={150} height={150} style={{ background: "#fff", imageRendering: "pixelated", flex: "none" }} />
          <div style={{ flex: "1 1 220px", minWidth: 0, fontSize: 13 }}>
            <div style={{ fontWeight: 800, wordBreak: "break-all" }}>{it.name}</div>
            <div style={{ color: "var(--text-faint)", wordBreak: "break-all", margin: "3px 0" }}>{it.link}</div>
            <div style={{ color: "var(--text-faint)" }}>{it.px} × {it.px} px · {it.saved ? "filed ✓" : "not filed"}</div>
            {it.warn && <div style={{ color: "#e8a13a", margin: "4px 0" }}>{it.warn}</div>}
            <a href={`data:image/png;base64,${it.png}`} download={it.name} style={{ display: "inline-block", marginTop: 8, padding: "7px 14px", borderRadius: 8, background: "#ff7a1a", color: "#fff", fontWeight: 800, textDecoration: "none" }}>Download PNG</a>
          </div>
        </div>))}
    </div>
  );
}
