"use client";
// Round 823 — PUBLIC request form (no login): Manual claim / Gỡ bài / Khác. Same sender block as the other public forms; AR sees it in /tickets/yeu-cau-doi-tac.
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getCarry, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { REQUEST_KINDS } from "../../lib/requestForm";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";

export default function NewRequestPage() {
  useLang(true);
  const [f, setF] = useState({ kind: "", label: "", sender_name: "", sender_role: "", contact_email: "", ten_bai: "", artist: "", url: "", claim_timestamp: "", reason: "", title: "", note: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  useEffect(() => { const c = getCarry(); if (c) setF((o) => ({ ...o, label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" })); }, []);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  async function submit() {
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/request-form", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ form: f }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      setDone(j); try { window.scrollTo({ top: 0 }); } catch { /* ignore */ }
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) return (
    <div className="rf-shell" style={wrap}><style>{LIGHT_PAGE_CSS}</style>
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 26, color: OR }}>{L("Đã nhận yêu cầu của bạn")}</h1>
      <div style={card}><p style={{ margin: 0 }}>{L("Mã tham chiếu")}: <b style={{ fontSize: 18 }}>{done.code}</b></p>
        <p style={hintS}>{done.emailed ? L("Chúng tôi đã gửi email xác nhận tới địa chỉ bạn nhập.") : L("Chưa gửi được email xác nhận — hãy lưu lại mã trên.")}</p>
        <button type="button" onClick={() => { setDone(null); setF((o) => ({ ...o, kind: "", ten_bai: "", artist: "", url: "", claim_timestamp: "", reason: "", title: "", note: "" })); }} style={{ marginTop: 8, padding: "10px 16px", borderRadius: 10, border: "1px solid #ccc", background: "#fff", cursor: "pointer" }}>{L("Gửi yêu cầu khác")}</button></div>
    </div>);
  const k = f.kind;
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      <LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{L("Gửi yêu cầu cho VIEENT")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Manual claim, gỡ bài hoặc yêu cầu khác. Bộ phận AR sẽ kiểm tra và phản hồi qua email.")}</p>
      <div role="radiogroup" style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }}>
        {Object.entries(REQUEST_KINDS).map(([key, v]) => (
          <button key={key} type="button" role="radio" aria-checked={k === key} onClick={() => { set("kind", key); setErr(""); }} style={{ flex: "1 1 200px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "14px 16px", borderRadius: 14, border: `2px solid ${k === key ? OR : "#ddd"}`, background: k === key ? "#fff4ea" : "#fff" }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: k === key ? OR : "#222" }}>{k === key ? "● " : "○ "}{L(v.vi)}</div>
            <div style={{ fontSize: 13, color: "#555", marginTop: 4 }}>{L(v.sub)}</div>
          </button>))}
      </div>
      <div style={card}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Label")}</h2>
        <LabelField value={f.label} onChange={(v) => set("label", v)} matched={matched} onMatched={setMatched} />
      </div>
      <div style={{ ...card, padding: "14px 16px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Người gửi")}</h2>
        <Field label={L("Tên người gửi *")}><input style={inp} value={f.sender_name} maxLength={120} onChange={(e) => set("sender_name", e.target.value)} autoComplete="name" /></Field>
        <RolePicker value={f.sender_role} onChange={(v) => set("sender_role", v)} />
        <Field label={L("Email liên hệ *")}><input type="email" style={inp} value={f.contact_email} maxLength={120} onChange={(e) => set("contact_email", e.target.value)} autoComplete="email" /></Field>
      </div>
      {k && (
        <div style={card}>
          <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L(REQUEST_KINDS[k].vi)}</h2>
          {k === "other" ? (<>
            <Field label={L("Tiêu đề *")}><input style={inp} value={f.title} maxLength={200} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label={L("Mô tả chi tiết *")}><textarea style={{ ...inp, minHeight: 120 }} value={f.note} maxLength={4000} onChange={(e) => set("note", e.target.value)} /></Field>
            <Field label={L("Link liên quan (nếu có)")}><textarea style={{ ...inp, minHeight: 60 }} value={f.url} maxLength={4000} onChange={(e) => set("url", e.target.value)} /></Field>
          </>) : (<>
            <Field label={L("Tên bài *")}><input style={inp} value={f.ten_bai} maxLength={200} onChange={(e) => set("ten_bai", e.target.value)} /></Field>
            <Field label={L("Nghệ sĩ *")}><input style={inp} value={f.artist} maxLength={200} onChange={(e) => set("artist", e.target.value)} /></Field>
            <Field label={k === "takedown" ? L("Link cần gỡ * (mỗi dòng một link)") : L("Link cần claim * (mỗi dòng một link, hoặc link Google Sheet)")}><textarea style={{ ...inp, minHeight: 110 }} placeholder={"https://…\nhttps://…"} value={f.url} maxLength={4000} onChange={(e) => set("url", e.target.value)} /></Field>
            {k === "takedown" && <Field label={L("Lý do gỡ bài *")}><input style={inp} value={f.reason} maxLength={300} onChange={(e) => set("reason", e.target.value)} /></Field>}
            {k === "manual_claim" && <Field label={L("Thời điểm claim (nếu có)")}><input style={inp} value={f.claim_timestamp} maxLength={200} onChange={(e) => set("claim_timestamp", e.target.value)} /></Field>}
            <Field label={L("Ghi chú")}><textarea style={{ ...inp, minHeight: 80 }} value={f.note} maxLength={4000} onChange={(e) => set("note", e.target.value)} /></Field>
          </>)}
        </div>)}
      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
      <button type="button" disabled={busy || !k} onClick={submit} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: busy || !k ? "not-allowed" : "pointer", opacity: busy || !k ? 0.6 : 1 }}>{busy ? L("Đang gửi…") : L("Gửi yêu cầu")}</button>
    </div>
  );
}
