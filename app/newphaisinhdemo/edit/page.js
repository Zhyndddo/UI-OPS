"use client";
// Round 852 — PUBLIC: "Sửa form Phái sinh đã gửi". Code (PS-XXXXXXXX from the confirmation e-mail) + the same e-mail -> opens the Phái sinh form filled with the old answers.
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../../lib/ReleaseInfoSections";
import { LIGHT_PAGE_CSS, setCarry } from "../../../lib/EntryFork";
import { L } from "../../../lib/i18n";
import { useLang, LangSwitch } from "../../../lib/useLang";
import "../../../lib/DemoFetch";
import DemoBanner from "../../../lib/DemoBanner";

export default function EditPhaiSinhPage() {
  useLang(true);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { try { const c = new URLSearchParams(window.location.search).get("code"); if (c) setCode(c.toUpperCase()); } catch { /* ignore */ } }, []);
  async function open() {
    setErr(""); setInfo(""); setBusy(true);
    try {
      const r = await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "load", code, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      if (!j.found) throw new Error(L("Không tìm thấy form khớp mã và email này. Hãy kiểm tra lại mã trong email xác nhận."));
      if (j.locked) { setInfo(j.message); return; }
      sessionStorage.setItem("ps_edit_demo", JSON.stringify({ code: code.trim().toUpperCase(), email: email.trim(), form: j.form }));
      setCarry({ label: j.form.label || "", sender_name: j.form.sender_name || "", sender_role: j.form.sender_role || "", contact_email: j.form.contact_email || email.trim() });
      window.location.href = "/newphaisinhdemo?fork=phai_sinh&edit=1";
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const wrap = { maxWidth: 640, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      <DemoBanner /><LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 26, margin: "14px 0 4px", color: OR }}>{L("Sửa form Phái sinh đã gửi")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Nhập mã trong email xác nhận (dạng PS-XXXXXXXX) và email bạn đã dùng khi gửi. Sửa được tới khi AR tiếp nhận.")}</p>
      <div style={card}>
        <Field label={L("Mã form *")}><input style={inp} value={code} maxLength={12} placeholder="PS-XXXXXXXX" onChange={(e) => setCode(e.target.value.toUpperCase())} /></Field>
        <Field label={L("Email đã dùng khi gửi *")}><input type="email" style={inp} value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <button type="button" disabled={busy || !code || !email} onClick={open} style={{ marginTop: 12, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 800, cursor: busy || !code || !email ? "not-allowed" : "pointer", opacity: busy || !code || !email ? 0.6 : 1 }}>{busy ? L("Đang mở…") : L("Mở form để sửa")}</button>
      </div>
      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
      {info && <div role="status" style={{ ...card, color: "#7a4a00" }}>{info}</div>}
      <p style={hintS}>{L("Quên mã? Mã nằm trong email xác nhận VIEENT đã gửi khi bạn gửi form.")}</p>
    </div>
  );
}
