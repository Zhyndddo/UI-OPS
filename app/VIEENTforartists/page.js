"use client";
// Round 824 — the true PAGE 0 (draft, at /VIEENTforartists): ONE place that asks label + sender once, then sends the partner to the right flow.
//   Sản phẩm mới -> /newproject   Bản phái sinh -> /newphaisinh (derivative form)   Gửi yêu cầu -> /newrequest (claim, takedown, conflict, profile, platform asks, other)
// The label + sender are carried (EntryFork setCarry) so no flow asks for them again. When we are happy, /newproject's first page is replaced by this one.
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getCarry, setCarry, EMAIL_RE, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";

const FLOWS = [
  ["new", "Sản phẩm mới", "Single / EP / Album phát hành lần đầu — khai báo bản quyền & thông tin phát hành.", "/newproject"],
  ["phai_sinh", "Bản phái sinh", "Lofi, Remix, Speed up… của một bài đã phát hành (có thể gửi nhiều bản cùng lúc).", "/newphaisinh?fork=phai_sinh"],
  ["request", "Gửi yêu cầu", "Manual claim, gỡ bài, report conflict, artist profile, yêu cầu nền tảng (Spotify, YouTube, iTunes…) hoặc yêu cầu khác.", "/newrequest"],
];

export default function ArtistsPageZero() {
  useLang(true);
  const [branch, setBranch] = useState("");
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { const saved = getCarry(); if (saved) setC((o) => ({ ...o, ...saved })); }, []);
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  function go() {
    if (!branch) return setErr(L("Vui lòng chọn bạn muốn gửi gì."));
    if (!String(c.label).trim()) return setErr(L("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng)."));
    if (String(c.sender_name).trim().length < 2) return setErr(L("Vui lòng nhập tên người gửi."));
    if (!String(c.sender_role).trim()) return setErr(L("Vui lòng chọn vai trò của bạn (Label owner, Label team hoặc ghi rõ vai trò khác)."));
    if (!EMAIL_RE.test(String(c.contact_email).trim())) return setErr(L("Vui lòng nhập email liên hệ hợp lệ."));
    setErr(""); setCarry(c);
    window.location.href = FLOWS.find((x) => x[0] === branch)[3];
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      <LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 30, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{L("VIEENT for artists")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Chọn việc bạn cần làm, rồi cho chúng tôi biết bạn là ai. Bạn chỉ cần điền phần này một lần.")}</p>
      <div role="radiogroup" aria-label={L("Bạn gửi gì?")} style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }}>
        {FLOWS.map(([k, title, sub]) => { const on = branch === k; return (
          <button key={k} type="button" role="radio" aria-checked={on} onClick={() => { setBranch(k); setErr(""); }} style={{ flex: "1 1 220px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "16px 18px", borderRadius: 16, border: `2px solid ${on ? OR : "#ddd"}`, background: on ? "#fff4ea" : "#fff" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: on ? OR : "#222" }}>{on ? "● " : "○ "}{L(title)}</div>
            <div style={{ fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }}>{L(sub)}</div>
          </button>); })}
      </div>
      <div style={card}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Label")}</h2>
        <LabelField value={c.label} onChange={(v) => set("label", v)} matched={matched} onMatched={setMatched} />
      </div>
      <div style={{ ...card, padding: "14px 16px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Người gửi")}</h2>
        <Field label={L("Tên người gửi *")}><input style={inp} value={c.sender_name} maxLength={120} onChange={(e) => set("sender_name", e.target.value)} autoComplete="name" /></Field>
        <RolePicker value={c.sender_role} onChange={(v) => set("sender_role", v)} />
        <Field label={L("Email liên hệ *")}><input type="email" style={inp} value={c.contact_email} maxLength={120} onChange={(e) => set("contact_email", e.target.value)} autoComplete="email" /></Field>
      </div>
      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
      <button type="button" onClick={go} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }}>{L("Tiếp tục")}</button>
      <div style={{ ...hintS, marginTop: 8, textAlign: "center" }}>{L("Chưa chắc? Bản phái sinh là phiên bản khác của một bài đã phát hành; còn lại chọn Sản phẩm mới hoặc Gửi yêu cầu.")}</div>
    </div>
  );
}
