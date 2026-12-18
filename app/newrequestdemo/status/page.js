"use client";
// Round 832 — PUBLIC page: a partner follows a request sent through /newrequest with its code (RQ-XXXXXXXX) + the e-mail they used.
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../../lib/ReleaseInfoSections";
import { LIGHT_PAGE_CSS } from "../../../lib/EntryFork";
import { L } from "../../../lib/i18n";
import { useLang, LangSwitch } from "../../../lib/useLang";

const STEPS = ["Đã nhận", "Đã tiếp nhận", "Đang xử lý", "Hoàn tất"];
const fmt = (s) => (s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

export default function RequestStatusPage() {
  useLang(true);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { try { const c = new URLSearchParams(window.location.search).get("code"); if (c) setCode(c.toUpperCase()); } catch { /* ignore */ } }, []);
  async function look() {
    setErr(""); setRes(null); setBusy(true);
    try {
      const r = await fetch("/api/request-form/status", { method: "POST", headers: { "Content-Type": "application/json", "x-vieent-demo": "1" }, body: JSON.stringify({ code, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      setRes(j);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const wrap = { maxWidth: 640, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  const v = res?.found ? res.view : null;
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      <LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 26, margin: "14px 0 4px", color: OR }}>{L("Theo dõi yêu cầu")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Nhập mã yêu cầu trong email xác nhận và email bạn đã dùng khi gửi.")}</p>
      <div style={card}>
        <Field label={L("Mã yêu cầu *")}><input style={inp} value={code} maxLength={12} placeholder="RQ-XXXXXXXX" onChange={(e) => setCode(e.target.value.toUpperCase())} /></Field>
        <Field label={L("Email đã dùng khi gửi *")}><input type="email" style={inp} value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <button type="button" disabled={busy || !code || !email} onClick={look} style={{ marginTop: 12, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: busy ? "default" : "pointer", opacity: busy || !code || !email ? 0.6 : 1 }}>{busy ? L("Đang tra cứu…") : L("Xem tình trạng")}</button>
      </div>
      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
      {res && !res.found && <div role="status" style={{ ...card, color: "#a11" }}>{L("Không tìm thấy yêu cầu khớp mã và email này. Hãy kiểm tra lại mã trong email xác nhận.")}</div>}
      {v && (
        <div style={card} role="status">
          <div style={{ fontSize: 13, color: "#777" }}>{res.code} · {L(res.kind)}</div>
          <div style={{ fontSize: 18, fontWeight: 800, margin: "4px 0 10px" }}>{res.title}</div>
          <div style={{ fontSize: 17, fontWeight: 800, color: v.tone === "bad" ? "#a11" : v.tone === "ok" ? "#1f7a3a" : OR }}>{L(v.label)}</div>
          {v.tone !== "bad" && (
            <ol style={{ listStyle: "none", display: "flex", gap: 6, padding: 0, margin: "14px 0 6px", flexWrap: "wrap" }}>
              {STEPS.map((s, i) => <li key={s} style={{ flex: "1 1 120px", textAlign: "center", padding: "8px 6px", borderRadius: 10, fontSize: 13, fontWeight: 700, background: i + 1 <= v.step ? OR : "#f1f1f1", color: i + 1 <= v.step ? "#fff" : "#777" }}>{L(s)}</li>)}
            </ol>
          )}
          {v.tone === "bad" && res.reject_reason && <p style={{ margin: "10px 0 0" }}><b>{L("Lý do")}:</b> {res.reject_reason}</p>}
          <p style={hintS}>{L("Gửi lúc")} {fmt(res.created_at)}{res.handled_at ? ` · ${L("AR xử lý lúc")} ${fmt(res.handled_at)}` : ""}</p>
        </div>
      )}
    </div>
  );
}
