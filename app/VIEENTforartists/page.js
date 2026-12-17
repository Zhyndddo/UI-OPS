"use client";
// Round 824 — the true PAGE 0 (draft, at /VIEENTforartists): asks label + sender ONCE, then sends the partner to the right flow.
// Round 847 — two steps: (1) label + sender + "Tiếp tục"; (2) after Tiếp tục a stack of cards flows up, each card = its own page:
//   Sản phẩm mới /newproject · Bản phái sinh /newphaisinh · Bản chuyển net & kho nhạc /newphaisinh (batch) · Claim TikTok / Report conflict / Profile nghệ sĩ / Booking VSounder -> /newrequest?kind=…
// The label + sender are carried (EntryFork setCarry) so no flow asks for them again. A faded (20 %) VIEENT badge + the card names sit behind the page; every card has a "?" tooltip.
import { useEffect, useRef, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getCarry, setCarry, EMAIL_RE, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";

const OR_DK = "#B34508";
// [key, title, one-line sub, link, tooltip = when to pick this]
const CARDS = [
  ["new", "Sản phẩm mới", "Single / EP / Album phát hành lần đầu.", "/newproject",
    "Chọn khi bạn có bài hoặc album CHƯA phát hành và muốn khai báo bản quyền + thông tin phát hành để VIEENT phát hành."],
  ["phai_sinh", "Bản phái sinh", "Lofi, Remix, Speed up… của một bài đã phát hành.", "/newphaisinh?fork=phai_sinh",
    "Chọn khi bạn muốn phát hành thêm một phiên bản khác (lofi, remix, speed up, instrumental…) của một bài ĐÃ phát hành. Có thể gửi nhiều bản cùng lúc."],
  ["net_kho", "Bản chuyển net và kho nhạc", "Gửi hàng loạt bài bằng file Excel hoặc dán văn bản.", "/newphaisinh?fork=phai_sinh&batch=chuyen_net",
    "Chọn khi bạn chuyển CẢ DANH SÁCH bài đã có trên Spotify sang VIEENT (chuyển net), hoặc đưa nhiều bài chưa phát hành vào kho nhạc. Trong form có nút đổi giữa hai loại và file Excel mẫu."],
  ["claim", "Claim TikTok", "Claim tay các video / link dùng nhạc của bạn.", "/newrequest?kind=manual_claim",
    "Chọn khi có video TikTok (hoặc link khác) dùng bài của bạn mà chưa được claim, và bạn muốn VIEENT claim tay giúp. Chuẩn bị link video hoặc file Google Sheet."],
  ["conflict", "Report conflict", "Báo bài bị đăng trái phép / xung đột bản quyền.", "/newrequest?kind=report_conflict",
    "Chọn khi có người khác đăng hoặc claim bài của bạn trên TikTok, YouTube, Facebook hay Spotify và bạn cần VIEENT báo xung đột. Cần link bài bị xung đột và link bản chính thức."],
  ["profile", "Profile nghệ sĩ", "Tạo, verify, cập nhật, gộp hoặc chuyển profile.", "/newrequest?kind=artist_profile",
    "Chọn khi cần làm việc với trang nghệ sĩ trên Spotify, Apple Music, YouTube…: tạo mới, xác minh (verify), đổi tên / ảnh, gộp hai profile hoặc chuyển bài sang profile khác."],
  ["vsounder", "Booking VSounder", "Gửi yêu cầu booking cho VSounder.", "/newrequest?kind=booking_vsounder",
    "Chọn khi bạn muốn đặt lịch / gửi yêu cầu booking cho VSounder (sự kiện, chương trình, lịch diễn). Ghi rõ nghệ sĩ, ngày dự kiến và mô tả."],
];

// "?" next to a card title: hover / focus / tap shows when to pick that card (never inside the card's own link)
function Tip({ text }) {
  const [open, setOpen] = useState(false);
  const flip = (e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); };
  return (
    <span style={{ position: "relative", display: "inline-block" }} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <span role="button" tabIndex={0} aria-label={L("Giải thích")} aria-expanded={open} onClick={flip}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") flip(e); else if (e.key === "Escape") setOpen(false); }} onBlur={() => setOpen(false)}
        style={{ display: "inline-flex", width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, cursor: "help", color: OR, border: `1.5px solid ${OR}`, background: "#fff", userSelect: "none" }}>?</span>
      {open && <span role="tooltip" style={{ position: "absolute", zIndex: 20, top: 32, right: -6, width: "min(280px, 72vw)", background: "#222", color: "#fff", padding: "10px 12px", borderRadius: 10, fontSize: 13, lineHeight: 1.45, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.25)" }}>{L(text)}</span>}
    </span>
  );
}

export default function ArtistsPageZero() {
  useLang(true);
  const [step, setStep] = useState(1);
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  const cardsRef = useRef(null);
  useEffect(() => { const saved = getCarry(); if (saved) setC((o) => ({ ...o, ...saved })); }, []);
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  function problem() {
    if (!String(c.label).trim()) return L("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng).");
    if (String(c.sender_name).trim().length < 2) return L("Vui lòng nhập tên người gửi.");
    if (!String(c.sender_role).trim()) return L("Vui lòng chọn vai trò của bạn (Label owner, Label team hoặc ghi rõ vai trò khác).");
    if (!EMAIL_RE.test(String(c.contact_email).trim())) return L("Vui lòng nhập email liên hệ hợp lệ.");
    return "";
  }
  function next() {
    const p = problem();
    if (p) { setErr(p); return; }
    setErr(""); setCarry(c); setStep(2);
    setTimeout(() => { try { cardsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* ignore */ } }, 80);
  }
  function pick(e) {   // a card = a normal link; check the sender block first and carry it
    const p = problem();
    if (p) { e.preventDefault(); setErr(p); setStep(1); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ } return; }
    setCarry(c);
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222", position: "relative", zIndex: 1 };
  return (
    <>
      <style>{LIGHT_PAGE_CSS}{`@keyframes vfUp{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion: reduce){.vf-card{animation:none !important}}`}</style>
      {/* faded watermark: the VIEENT badge + every card name, ~20 % */}
      <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.2, overflow: "hidden" }}>
        <img src="/brand/vieent-badge-orange.png" alt="" style={{ position: "absolute", top: "46%", left: "50%", width: "min(74vw, 440px)", transform: "translate(-50%, -60%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: "5%", textAlign: "center", fontWeight: 800, fontSize: "clamp(16px, 3.8vw, 26px)", lineHeight: 1.85, color: OR_DK }}>
          {CARDS.map(([k, title]) => <div key={k}>{L(title)}</div>)}
        </div>
      </div>
      <div className="rf-shell" style={wrap}>
        <LangSwitch />
        <b style={{ letterSpacing: 1 }}>VIEENT</b>
        <h1 style={{ fontSize: 30, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{L("VIEENT for artists")}</h1>
        <p style={{ color: "#555", marginTop: 0 }}>{L("Cho chúng tôi biết bạn là ai, rồi chọn việc bạn cần làm. Bạn chỉ cần điền phần này một lần.")}</p>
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
        {step === 1 && <button type="button" onClick={next} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }}>{L("Tiếp tục")}</button>}
        {step === 2 && (
          <div ref={cardsRef} style={{ scrollMarginTop: 12 }}>
            <h2 style={{ fontSize: 22, margin: "18px 0 4px", color: "#222" }}>{L("Bạn muốn gửi gì?")}</h2>
            <p style={{ ...hintS, marginTop: 0 }}>{L("Bấm vào một thẻ để mở đúng trang. Bấm dấu ? nếu chưa chắc nên chọn thẻ nào.")}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
              {CARDS.map(([k, title, sub, href, tip], i) => (
                <div key={k} className="vf-card" style={{ position: "relative", animation: "vfUp .55s cubic-bezier(.2,.8,.2,1) both", animationDelay: `${i * 70}ms` }}>
                  <a href={href} onClick={pick} title={L(tip)} style={{ display: "block", textDecoration: "none", color: "inherit", padding: "16px 44px 16px 18px", borderRadius: 16, border: "2px solid #ddd", background: "#fff", height: "100%", boxSizing: "border-box" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: OR }}>{L(title)}</div>
                    <div style={{ fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }}>{L(sub)}</div>
                  </a>
                  <div style={{ position: "absolute", top: 12, right: 12 }}><Tip text={tip} /></div>
                </div>))}
            </div>
            <div style={{ ...hintS, marginTop: 14, textAlign: "center" }}>{L("Cần gỡ bài, yêu cầu nền tảng (Spotify, YouTube, iTunes…) hoặc yêu cầu khác?")} <a href="/newrequest" onClick={pick} style={{ color: OR, fontWeight: 800 }}>{L("Gửi yêu cầu khác →")}</a></div>
          </div>
        )}
      </div>
    </>
  );
}
