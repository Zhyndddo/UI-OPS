"use client";
// Round 877/878 — DEMO: ONE tracking page for every form a partner sent (request RQ-, Phái sinh / Chuyển net / Kho nhạc PS-, Sản phẩm mới RD-).
// Needs the form code AND the e-mail used when sending — or a QR code / link from the confirmation (?code=…&k=…, signed, no e-mail needed).
import "../../lib/DemoFetch";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import DemoBanner from "../../lib/DemoBanner";
import TrackingPanel from "../../lib/TrackingPanel";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_RE = /^(RQ|PS|RD)-[0-9A-F]{8}$/;

export default function TrackingPage() {
  useLang(true);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [k, setK] = useState("");
  const [run, setRun] = useState(0);
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const c = (sp.get("code") || "").toUpperCase(), key = sp.get("k") || "";
      if (c) setCode(c);
      if (key && CODE_RE.test(c)) { setK(key); setRun(1); }   // QR / link from the confirmation: opens straight away
    } catch { /* ignore */ }
  }, []);
  const ok = CODE_RE.test(code.trim()) && (EMAIL_RE.test(email.trim()) || !!k);
  const wrap = { maxWidth: 680, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  const go = () => { if (ok) setRun((n) => n + 1); };
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      <DemoBanner /><LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 26, margin: "14px 0 4px", color: OR }}>{L("Tra cứu phiếu đã gửi")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Nhập mã phiếu (RQ-…, PS-… hoặc RD-…) và email bạn đã dùng khi gửi — hoặc quét mã QR trong màn hình / email xác nhận.")}</p>
      <p style={{ margin: "0 0 12px", fontSize: 13.5 }}><a href="/VIEENTforartistsdemo" style={{ color: OR, fontWeight: 800 }}>{L("← Về trang đầu")}</a></p>
      <div style={card}>
        <Field label={L("Mã phiếu *")}><input style={inp} value={code} maxLength={12} placeholder="RQ-XXXXXXXX · PS-XXXXXXXX · RD-XXXXXXXX" onChange={(e) => { setCode(e.target.value.toUpperCase()); setK(""); }} onKeyDown={(e) => { if (e.key === "Enter") go(); }} /></Field>
        {!k && <Field label={L("Email đã dùng khi gửi *")}><input type="email" style={inp} value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} autoComplete="email" onKeyDown={(e) => { if (e.key === "Enter") go(); }} /></Field>}
        {k && <p style={{ ...hintS, color: "#1f7a3a" }}>✓ {L("Đã xác nhận bằng mã QR — không cần nhập email.")}</p>}
        <button type="button" disabled={!ok} onClick={go} style={{ marginTop: 12, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: ok ? "pointer" : "default", opacity: ok ? 1 : 0.6, fontFamily: "inherit" }}>{L("Tra cứu")}</button>
        <p style={{ ...hintS, margin: "8px 0 0" }}>{L("Chỉ hiện tên bài và tình trạng — không hiện thông tin liên hệ hay file.")}</p>
      </div>
      <TrackingPanel code={code.trim()} email={email.trim()} k={k} runKey={run} />
    </div>
  );
}
