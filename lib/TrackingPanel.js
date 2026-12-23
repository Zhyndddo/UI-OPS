"use client";
// Round 878 — DEMO: the tracking result cards, shared by /tracuudemo and the "Tôi có mã" box on page 0 (embedded).
// Needs the form code AND the e-mail used when sending (or a signed key `k` from the QR code of the confirmation). Re-runs whenever `runKey` changes.
import { useEffect, useState } from "react";
import { card, hintS, OR } from "./ReleaseInfoSections";
import { L } from "./i18n";

const STEPS = ["Đã nhận", "Đã tiếp nhận", "Đang xử lý", "Hoàn tất"];
const ICON = { ticket: "✅", rejected: "⛔", waiting: "⏳" };
const fmt = (s) => (s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

export default function TrackingPanel({ code, email, k = "", runKey = 0 }) {
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!runKey) return;
    let dead = false;
    (async () => {
      setErr(""); setRes(null); setBusy(true);
      try {
        const r = await fetch("/api/tracking-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, email, k }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
        if (!dead) setRes(j);
      } catch (x) { if (!dead) setErr(x.message); } finally { if (!dead) setBusy(false); }
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);
  const tone = (t) => (t === "bad" ? "#a11" : t === "ok" ? "#1f7a3a" : OR);
  if (!runKey) return null;
  return (
    <div style={{ marginTop: 12 }}>
      {busy && <p style={hintS}>{L("Đang tra…")}</p>}
      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
      {res && !res.found && <div role="status" style={{ ...card, color: "#a11" }}>{L("Không tìm thấy phiếu khớp mã và email này. Hãy kiểm tra lại mã trong email xác nhận và email đã dùng khi gửi.")}</div>}
      {(res?.items || []).map((it) => {
        const v = it.view || {};
        return (
          <div key={it.type + it.code} style={card} role="status">
            <div style={{ fontSize: 13, color: "#777" }}>{it.code} · {L(it.kind)}{it.subtitle ? ` · ${it.subtitle}` : ""}</div>
            <div style={{ fontSize: 17, fontWeight: 800, margin: "3px 0 6px" }}>{it.title || "—"}</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: tone(v.tone) }}>{L(v.label)}</div>
            {v.tone !== "bad" && (
              <ol style={{ listStyle: "none", display: "flex", gap: 6, padding: 0, margin: "10px 0 6px", flexWrap: "wrap" }}>
                {STEPS.map((s, i) => <li key={s} style={{ flex: "1 1 110px", textAlign: "center", padding: "8px 6px", borderRadius: 10, fontSize: 13, fontWeight: 700, background: i + 1 <= v.step ? OR : "#f1f1f1", color: i + 1 <= v.step ? "#fff" : "#777" }}>{L(s)}</li>)}
              </ol>)}
            {v.tone === "bad" && it.reason && <p style={{ margin: "10px 0 0" }}><b>{L("Lý do")}:</b> {it.reason}</p>}
            {(it.rows || []).length > 0 && (
              <ul style={{ margin: "10px 0 0", paddingLeft: 0, listStyle: "none", fontSize: 14 }}>
                {it.rows.map((r, i) => <li key={i} style={{ padding: "4px 0", borderTop: i ? "1px solid #f0f0f0" : "none" }}>{ICON[r.state] || "⏳"} {r.title}{r.version ? ` (${r.version})` : ""}{r.reason ? <span style={{ color: "#a11" }}> — {r.reason}</span> : null}</li>)}
              </ul>)}
            <p style={hintS}>{L("Gửi lúc")} {fmt(it.created_at)}{it.handled_at ? ` · ${L("AR xử lý lúc")} ${fmt(it.handled_at)}` : ""}</p>
          </div>);
      })}
    </div>
  );
}
