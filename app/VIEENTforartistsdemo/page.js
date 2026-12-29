"use client";
// Round 824 — the true PAGE 0 (draft, at /VIEENTforartists): asks label + sender ONCE, then sends the partner to the right flow.
// Round 847/851 — (1) label + sender + "Tiếp tục"; (2) Tiếp tục opens a POPUP where the cards flow up, each card = its own page:
//   Sản phẩm mới /newproject · Bản phái sinh /newphaisinh · Bản chuyển net & kho nhạc /newphaisinh (batch) · Claim TikTok / Report conflict / Profile nghệ sĩ / Booking VSounder -> /newrequest?kind=…
// The label + sender are carried (EntryFork setCarry) so no flow asks for them again. Behind the page: a tilted, repeating pattern of the VIEENT badge + the card names at 20 %; every card has a "?" tooltip.
import "../../lib/DemoFetch";
import TrackingPanel from "../../lib/TrackingPanel";
import DemoBanner from "../../lib/DemoBanner";
import { useEffect, useRef, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { getLastSent } from "../../lib/AfterSendActions";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getRememberedCarry, rememberCarry, forgetCarry, carryValid, setCarry, EMAIL_RE, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { AiWarningDialog } from "../../lib/ReleaseIntroStep";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";

const OR_DK = "#B34508";
// [key, title, one-line sub, link, tooltip = when to pick this]
const CARDS = [
  ["music", "Gửi nhạc", "Sản phẩm mới, bản phái sinh, chuyển net và kho nhạc.", "/newuploaddemo?loai=moi",
    "Chọn khi bạn muốn gửi bài cho VIEENT: sản phẩm mới chưa phát hành, bản phái sinh (lofi, remix…) của bài đã phát hành, hoặc chuyển net / đưa nhiều bài vào kho nhạc. Bạn chọn đúng loại ở thanh phía trên của trang kế tiếp."],
  ["request", "Gửi yêu cầu", "Claim TikTok, report conflict, profile nghệ sĩ.", "/newrequestdemo?kinds=manual_claim,report_conflict,artist_profile",
    "Chọn khi bạn cần VIEENT xử lý giúp: claim tay video TikTok, báo bài bị đăng trái phép / xung đột bản quyền, hoặc tạo / verify / chuyển profile nghệ sĩ. Bạn chọn đúng loại ở thanh phía trên của trang kế tiếp."],
  ["vsounder", "Booking VSounder", "Gửi yêu cầu booking cho VSounder.", "/newrequestdemo?kind=booking_vsounder",
    "Chọn khi bạn muốn đặt lịch / gửi yêu cầu booking cho VSounder (sự kiện, chương trình, lịch diễn). Ghi rõ nghệ sĩ, ngày dự kiến và mô tả."],
];
// the faded background keeps every product name (the cards above group them)
const PATTERN_NAMES = ["Sản phẩm mới", "Bản phái sinh", "Chuyển net và kho nhạc", "Claim TikTok", "Report conflict", "Profile nghệ sĩ", "Booking VSounder"];

// "?" next to a card title: hover / focus / tap shows when to pick that card (never inside the card's own link)
function Tip({ text }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  // The tooltip is position:fixed (computed from the "?" button) so the pop-up's own scroll box can never crop it.
  const place = () => {
    const r = btnRef.current && btnRef.current.getBoundingClientRect();
    if (!r) return;
    const w = Math.min(280, window.innerWidth * 0.72);
    const left = Math.max(8, Math.min(r.right - w + 6, window.innerWidth - w - 8));
    const below = r.bottom + 8;
    const top = below + 170 > window.innerHeight ? Math.max(8, r.top - 8) : below;
    setPos({ left, top, w, up: below + 170 > window.innerHeight });
  };
  const show = () => { place(); setOpen(true); };
  const flip = (e) => { e.preventDefault(); e.stopPropagation(); if (open) setOpen(false); else show(); };
  return (
    <span style={{ position: "relative", display: "inline-block" }} onMouseEnter={show} onMouseLeave={() => setOpen(false)}>
      <span ref={btnRef} role="button" tabIndex={0} aria-label={L("Giải thích")} aria-expanded={open} onClick={flip}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") flip(e); else if (e.key === "Escape") setOpen(false); }} onBlur={() => setOpen(false)}
        style={{ display: "inline-flex", width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, cursor: "help", color: OR, border: `1.5px solid ${OR}`, background: "#fff", userSelect: "none" }}>?</span>
      {open && pos && <span role="tooltip" style={{ position: "fixed", zIndex: 80, left: pos.left, top: pos.top, transform: pos.up ? "translateY(-100%)" : "none", width: pos.w, background: "#222", color: "#fff", padding: "10px 12px", borderRadius: 10, fontSize: 13, lineHeight: 1.45, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.25)" }}>{L(text)}</span>}
    </span>
  );
}

function problemOf(c) {
  if (!String(c.label).trim()) return L("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng).");
  if (String(c.sender_name).trim().length < 2) return L("Vui lòng nhập tên người gửi.");
  if (!String(c.sender_role).trim()) return L("Vui lòng chọn vai trò của bạn (Label owner, Label team hoặc ghi rõ vai trò khác).");
  if (!EMAIL_RE.test(String(c.contact_email).trim())) return L("Vui lòng nhập email liên hệ hợp lệ.");
  return "";
}
// small links under a card = straight to one kind, no second picker
const CHIPS = {
  music: [["Sản phẩm mới", "/newuploaddemo?loai=moi"], ["Bản phái sinh", "/newuploaddemo?loai=phai_sinh"], ["Chuyển net / Kho nhạc", "/newuploaddemo?loai=batch"]],
  request: [["Claim TikTok", "/newrequestdemo?kind=manual_claim"], ["Report conflict", "/newrequestdemo?kind=report_conflict"], ["Profile nghệ sĩ", "/newrequestdemo?kind=artist_profile"]],
};

export default function ArtistsPageZeroDemo() {
  useLang(true);
  const [editing, setEditing] = useState(true);   // Round 902 — sender block open for editing (closed to a one-line summary once it is valid and remembered)
  const [aiOpen, setAiOpen] = useState(false);   // Round 902 — read-only view of the AI-music policy (no click is required to go on)
  const [lk, setLk] = useState("");   // e-mail look-up note: "" | "busy" | "found" | "none"
  const touched = useRef({}); const looked = useRef(""); const senderRef = useRef(null);
  const [trackRun, setTrackRun] = useState(0);   // Round 878 — "Xem tình trạng" inside the "Tôi có mã" box (embedded tracking, needs code + e-mail)
  const [showCode, setShowCode] = useState(false);   // Round 856 — the "Tôi có mã" section at the top of the page is open
  const [rcode, setRcode] = useState(""); const [remail, setRemail] = useState("");
  const [cerr, setCerr] = useState(""); const [cinfo, setCinfo] = useState(""); const [cbusy, setCbusy] = useState(false);
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { const saved = getRememberedCarry(); if (saved) { setC((o) => ({ ...o, ...saved })); looked.current = String(saved.contact_email || "").trim().toLowerCase(); setEditing(!carryValid(saved)); } }, []);   // Round 902 — remembered on this device
  // Round 874 — after a form was sent: "Sửa phiếu vừa gửi" opens this page with ?code=; otherwise the box offers the latest code sent from this browser (the sender can change it)
  const [lastCode, setLastCode] = useState("");
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("code"), last = getLastSent();
      if (last) setLastCode(last.code);
      const use = String(q || (last && last.code) || "").toUpperCase();
      if (use) setRcode(use);
      if (q) setShowCode(true);
    } catch (e) { /* ignore */ }
  }, []);
  const set = (k, v) => { if (k !== "contact_email") touched.current[k] = true; setC((o) => ({ ...o, [k]: v })); };
  // Round 902 — a NEW e-mail: quick look-up of the newest form it sent, fill the boxes the sender did not type by hand
  useEffect(() => {
    const em = String(c.contact_email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(em) || em === looked.current) return undefined;
    const t = setTimeout(async () => {
      looked.current = em; touched.current = {}; setLk("busy");
      try {
        const r = await fetch("/api/sender-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em }) });
        const j = await r.json().catch(() => ({}));
        if (j && j.found) { setC((o) => ({ ...o, label: j.label || o.label, sender_name: j.sender_name || o.sender_name, sender_role: j.sender_role || o.sender_role })); setLk("found"); setEditing(true); }
        else setLk("none");
      } catch { setLk(""); }
    }, 600);
    return () => clearTimeout(t);
  }, [c.contact_email]);
  useEffect(() => { if (!problemOf(c)) rememberCarry(c); }, [c]);   // remember on this device as soon as the block is complete
  const problem = () => problemOf(c);
  const forget = () => { forgetCarry(); looked.current = ""; touched.current = {}; setLk(""); setC({ label: "", sender_name: "", sender_role: "", contact_email: "" }); setMatched(false); setEditing(true); };
  // one code box for every kind of code: RQ- (request) and PS- (Phái sinh) open the form with the old answers; RD- is only a reference code
  async function openByCode() {
    setCerr(""); setCinfo(""); setCbusy(true);
    const code = rcode.trim().toUpperCase(), email = String(c.contact_email || "").trim();
    // Round 856 — what the sender already typed in the boxes below wins over what the old form had; empty boxes are filled from the old form
    const mix = (k, old) => (String(c[k] || "").trim() ? String(c[k]).trim() : String(old || ""));
    try {
      const post = async (url) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "load", code, email }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`); return j; };
      if (/^RD-/.test(code)) { setCinfo(L("RD-… là mã tham chiếu của bản khai báo bản quyền. Khai báo đã gửi không sửa trực tiếp được: mở trang khai báo, nhập lại tên bài, chọn xoá khai báo cũ (có xác nhận qua email) rồi gửi bản mới. Cần hỗ trợ thì trả lời email của VIEENT kèm mã này.")); return; }
      if (/^RQ-/.test(code)) {
        const j = await post("/api/request-form/edit");
        if (!j.found) throw new Error(L("Không tìm thấy yêu cầu khớp mã và email này. Hãy kiểm tra lại mã trong email xác nhận."));
        if (j.locked) { setCinfo(j.message); return; }
        sessionStorage.setItem("rq_edit_demo", JSON.stringify({ code, email, form: { ...j.form, label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role) } }));
        setCarry({ label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role), contact_email: j.form.contact_email || email });
        window.location.href = `/newrequestdemo?kind=${encodeURIComponent(j.kind)}&edit=1`; return;
      }
      if (/^PS-/.test(code)) {
        const j = await post("/api/phai-sinh-form/edit");
        if (!j.found) throw new Error(L("Không tìm thấy form khớp mã và email này. Hãy kiểm tra lại mã trong email xác nhận."));
        if (j.locked) { setCinfo(j.message); return; }
        const nf = { ...j.form, label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role) };
        sessionStorage.setItem("ps_edit_demo", JSON.stringify({ code, email, form: nf }));
        setCarry({ label: nf.label, sender_name: nf.sender_name, sender_role: nf.sender_role, contact_email: nf.contact_email || email });
        window.location.href = "/newuploaddemo?loai=phai_sinh&edit=1"; return;
      }
      throw new Error(L("Mã không đúng dạng. Mã bắt đầu bằng RQ-, PS- hoặc RD- (xem trong email xác nhận)."));
    } catch (e) { setCerr(e.message); } finally { setCbusy(false); }
  }
  function pick(e) {   // a card / chip = a normal link; the sender block must be complete first (it is carried to the next page)
    const p = problem();
    if (p) { e.preventDefault(); setErr(p); setEditing(true); try { senderRef.current && senderRef.current.scrollIntoView({ behavior: "smooth", block: "center" }); } catch { /* ignore */ } return; }
    rememberCarry(c);
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222", position: "relative", zIndex: 1 };
  return (
    <>
      <style>{LIGHT_PAGE_CSS}{`@keyframes vfUp{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion: reduce){.vf-card{animation:none !important}}`}</style>
      {/* faded pattern: a tilted, repeating VIEENT badge + card names, ~20 % */}
      <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.2, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: "-30%", top: "-30%", width: "160%", height: "160%", transform: "rotate(-16deg)", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gridAutoRows: 104, alignItems: "center", justifyItems: "center" }}>
          {Array.from({ length: 330 }, (_, n) => (n + Math.floor(n / 9)) % 2 === 0
            ? <img key={n} src="/brand/vieent-badge-black.png" alt="" style={{ width: 150, height: "auto" }} />
            : <span key={n} style={{ fontWeight: 800, fontSize: 17, color: OR_DK, whiteSpace: "normal", maxWidth: 150, textAlign: "center", lineHeight: 1.15 }}>{L(PATTERN_NAMES[Math.floor(n / 2) % PATTERN_NAMES.length])}</span>)}
        </div>
      </div>
      <div className="rf-shell" style={wrap}>
        <DemoBanner /><LangSwitch />
        <b style={{ letterSpacing: 1 }}>VIEENT</b>
        <h1 style={{ fontSize: 30, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{L("VIEENT for artists")}</h1>
        <p style={{ color: "#555", marginTop: 0 }}>{L("Cho chúng tôi biết bạn là ai, rồi chọn việc bạn cần làm. Bạn chỉ cần điền phần này một lần.")}</p>
        <div style={{ ...card, padding: "12px 16px", borderColor: showCode ? OR : undefined }}>
          <button type="button" onClick={() => { setShowCode((v) => !v); setCerr(""); setCinfo(""); }} aria-expanded={showCode}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontSize: 17, fontWeight: 800, color: "#222" }}>{L("Tôi có mã")}</span>
              <span style={{ display: "block", fontSize: 13, color: "#555", marginTop: 2 }}>{L("Đã gửi trước đó? Nhập mã trong email xác nhận để sửa hoặc bổ sung.")}</span>
            </span>
            <span aria-hidden="true" style={{ fontSize: 18, color: OR, fontWeight: 800 }}>{showCode ? "▲" : "▼"}</span>
          </button>
          {showCode && (
            <div style={{ marginTop: 12 }}>
              <Field label={L("Mã *")}><input style={inp} value={rcode} maxLength={14} placeholder="RQ-XXXXXXXX / PS-XXXXXXXX" onChange={(e) => setRcode(e.target.value.toUpperCase())} autoFocus /></Field>
              {lastCode && rcode === lastCode && <p style={{ ...hintS, color: "#9a3412" }}>{L("ⓘ Đang dùng mã phiếu bạn gửi gần nhất ({0}). Muốn sửa phiếu khác, đổi mã trong ô trên.", lastCode)}</p>}
              <p style={hintS}>{L("Mã được kiểm tra với Email liên hệ ở phần Người gửi bên dưới (điền email bạn đã dùng khi gửi). Label / Người gửi bạn điền sẽ được dùng thay cho thông tin cũ; ô nào để trống sẽ lấy từ yêu cầu đã gửi.")}</p>
              <button type="button" disabled={cbusy || !rcode || !c.contact_email} onClick={openByCode} style={{ marginTop: 6, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 800, cursor: cbusy || !rcode || !c.contact_email ? "not-allowed" : "pointer", opacity: cbusy || !rcode || !c.contact_email ? 0.6 : 1 }}>{cbusy ? L("Đang mở…") : L("Mở để sửa")}</button>
              <button type="button" disabled={!/^(RQ|PS|RD)-[0-9A-F]{8}$/.test(rcode.trim()) || !c.contact_email} onClick={() => { setCerr(""); setCinfo(""); setTrackRun((n) => n + 1); }} style={{ marginTop: 8, width: "100%", padding: "12px", background: "#fff", color: OR, border: `2px solid ${OR}`, borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", opacity: /^(RQ|PS|RD)-[0-9A-F]{8}$/.test(rcode.trim()) && c.contact_email ? 1 : 0.6 }}>{L("Chỉ xem tình trạng phiếu này")}</button>
              <TrackingPanel code={rcode.trim()} email={String(c.contact_email || "").trim()} runKey={trackRun} />
              {cerr && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0", fontWeight: 600 }}>{cerr}</div>}
              {cinfo && <div role="status" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0" }}>{cinfo}</div>}
              <p style={hintS}><a href="/tracuudemo" style={{ color: OR, fontWeight: 800 }}>{L("Mở trang tra cứu riêng (hoặc quét QR) →")}</a></p>
            </div>)}
        </div>
        <div ref={senderRef} style={{ ...card, padding: "14px 16px", borderColor: err ? "#e5484d" : undefined }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: editing ? 8 : 0 }}>
            <h2 style={{ margin: 0, fontSize: 19, flex: 1 }}>{L("Người gửi")}</h2>
            {!editing && <button type="button" onClick={() => setEditing(true)} style={{ border: `1.5px solid ${OR}`, background: "#fff", color: OR, borderRadius: 10, padding: "6px 12px", fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("Đổi")}</button>}
          </div>
          {!editing ? (
            <div style={{ fontSize: 15, lineHeight: 1.5 }}>
              <b>{c.sender_name}</b> · {c.label}<br /><span style={{ color: "#555" }}>{c.sender_role} · {c.contact_email}</span>
              <div style={hintS}>{L("Đã nhớ trên máy này, lần sau bạn không phải nhập lại.")} <button type="button" onClick={forget} style={{ border: "none", background: "none", padding: 0, color: OR, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit", fontSize: "inherit" }}>{L("Không phải bạn?")}</button></div>
            </div>
          ) : (
            <>
              <Field label={L("Email liên hệ *")}><input type="email" style={inp} value={c.contact_email} maxLength={120} onChange={(e) => set("contact_email", e.target.value)} autoComplete="email" /></Field>
              {lk === "busy" && <p style={hintS}>{L("Đang kiểm tra email…")}</p>}
              {lk === "found" && <p style={{ ...hintS, color: "#166534" }}>{L("✓ Đã điền sẵn từ lần gửi trước của email này. Bạn kiểm tra lại, sửa nếu cần.")}</p>}
              <div style={{ margin: "4px 0 10px" }}><h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{L("Label")}</h3><LabelField value={c.label} onChange={(v) => set("label", v)} matched={matched} onMatched={setMatched} /></div>
              <Field label={L("Tên người gửi *")}><input style={inp} value={c.sender_name} maxLength={120} onChange={(e) => set("sender_name", e.target.value)} autoComplete="name" /></Field>
              <RolePicker value={c.sender_role} onChange={(v) => set("sender_role", v)} />
              {!problem() && <button type="button" onClick={() => { setErr(""); setEditing(false); }} style={{ marginTop: 10, width: "100%", padding: "12px", background: "#fff", color: OR, border: `2px solid ${OR}`, borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("Xong")}</button>}
            </>
          )}
        </div>
        {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
        <h2 style={{ fontSize: 20, margin: "6px 0 10px" }}>{L("Bạn muốn gửi gì?")}</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          {CARDS.map(([k, title, sub, href, tip], i) => (
            <div key={k} className="vf-card" style={{ position: "relative", border: "2px solid #ddd", borderRadius: 16, background: "#fff", padding: "16px 44px 14px 18px", boxSizing: "border-box", animation: "vfUp .55s cubic-bezier(.2,.8,.2,1) both", animationDelay: `${i * 70}ms` }}>
              <a href={href} onClick={pick} title={L(tip)} style={{ display: "block", textDecoration: "none", color: "inherit" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: OR }}>{L(title)}</div>
                <div style={{ fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }}>{L(sub)}</div>
              </a>
              {CHIPS[k] && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>{CHIPS[k].map(([t, h]) => <a key={h} href={h} onClick={pick} style={{ fontSize: 13, fontWeight: 700, color: OR_DK, textDecoration: "none", border: `1.5px solid ${OR}`, borderRadius: 999, padding: "5px 11px", background: "#fff7f0" }}>{L(t)}</a>)}</div>}
              {k === "music" && <div role="note" style={{ marginTop: 10, background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 10, padding: "8px 10px", fontSize: 12.5, lineHeight: 1.45 }}>{L("⚠ VIEENT không nhận nhạc do AI tạo ra khi chưa đáp ứng quy định phát hành.")} <button type="button" onClick={() => setAiOpen(true)} style={{ border: "none", background: "none", padding: 0, color: OR_DK, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", fontWeight: 700 }}>{L("Xem quy định")}</button></div>}
              <div style={{ position: "absolute", top: 12, right: 12 }}><Tip text={tip} /></div>
            </div>))}
        </div>
        <div style={{ ...hintS, marginTop: 14, textAlign: "center" }}>{L("Cần gỡ bài, yêu cầu nền tảng (Spotify, YouTube, iTunes…) hoặc yêu cầu khác?")} <a href="/newrequestdemo" onClick={pick} style={{ color: OR, fontWeight: 800 }}>{L("Gửi yêu cầu khác →")}</a></div>
      </div>
      {aiOpen && <AiWarningDialog onBack={() => setAiOpen(false)} onContinue={() => setAiOpen(false)} />}
    </>
  );
}
