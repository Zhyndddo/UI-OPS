"use client";
// Round 824 — the true PAGE 0 (draft, at /VIEENTforartists): asks label + sender ONCE, then sends the partner to the right flow.
// Round 847/851 — (1) label + sender + "Tiếp tục"; (2) Tiếp tục opens a POPUP where the cards flow up, each card = its own page:
//   Sản phẩm mới /newproject · Bản phái sinh /newphaisinh · Bản chuyển net & kho nhạc /newphaisinh (batch) · Claim TikTok / Report conflict / Profile nghệ sĩ / Booking VSounder -> /newrequest?kind=…
// The label + sender are carried (EntryFork setCarry) so no flow asks for them again. Behind the page: a tilted, repeating pattern of the VIEENT badge + the card names at 20 %; every card has a "?" tooltip.
import "../../lib/DemoFetch";
import DemoBanner from "../../lib/DemoBanner";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getCarry, setCarry, EMAIL_RE, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";

const OR_DK = "#B34508";
// [key, title, one-line sub, link, tooltip = when to pick this]
const CARDS = [
  ["new", "Sản phẩm mới", "Single / EP / Album phát hành lần đầu.", "/newuploaddemo?loai=moi",
    "Chọn khi bạn có bài hoặc album CHƯA phát hành và muốn khai báo bản quyền + thông tin phát hành để VIEENT phát hành."],
  ["phai_sinh", "Bản phái sinh", "Lofi, Remix, Speed up… của một bài đã phát hành.", "/newuploaddemo?loai=phai_sinh",
    "Chọn khi bạn muốn phát hành thêm một phiên bản khác (lofi, remix, speed up, instrumental…) của một bài ĐÃ phát hành. Có thể gửi nhiều bản cùng lúc."],
  ["net_kho", "Chuyển net và kho nhạc", "Gửi hàng loạt bài bằng file Excel hoặc dán văn bản.", "/newuploaddemo?loai=chuyen_net&batch=chuyen_net",
    "Chọn khi bạn chuyển CẢ DANH SÁCH bài đã có trên Spotify sang VIEENT (chuyển net), hoặc đưa nhiều bài chưa phát hành vào kho nhạc. Trong form có nút đổi giữa hai loại và file Excel mẫu."],
  ["claim", "Claim TikTok", "Claim tay các video / link dùng nhạc của bạn.", "/newrequestdemo?kind=manual_claim",
    "Chọn khi có video TikTok (hoặc link khác) dùng bài của bạn mà chưa được claim, và bạn muốn VIEENT claim tay giúp. Chuẩn bị link video hoặc file Google Sheet."],
  ["conflict", "Report conflict", "Báo bài bị đăng trái phép / xung đột bản quyền.", "/newrequestdemo?kind=report_conflict",
    "Chọn khi có người khác đăng hoặc claim bài của bạn trên TikTok, YouTube, Facebook hay Spotify và bạn cần VIEENT báo xung đột. Cần link bài bị xung đột và link bản chính thức."],
  ["profile", "Profile nghệ sĩ", "Tạo, verify, cập nhật, gộp hoặc chuyển profile.", "/newrequestdemo?kind=artist_profile",
    "Chọn khi cần làm việc với trang nghệ sĩ trên Spotify, Apple Music, YouTube…: tạo mới, xác minh (verify), đổi tên / ảnh, gộp hai profile hoặc chuyển bài sang profile khác."],
  ["vsounder", "Booking VSounder", "Gửi yêu cầu booking cho VSounder.", "/newrequestdemo?kind=booking_vsounder",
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

export default function ArtistsPageZeroDemo() {
  useLang(true);
  const [open, setOpen] = useState(false);   // the card picker popup
  const [showCode, setShowCode] = useState(false);   // Round 856 — the "Tôi có mã" section at the top of the page is open
  const [rcode, setRcode] = useState(""); const [remail, setRemail] = useState("");
  const [cerr, setCerr] = useState(""); const [cinfo, setCinfo] = useState(""); const [cbusy, setCbusy] = useState(false);
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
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
    setErr(""); setCarry(c); setOpen(true);
  }
  useEffect(() => {   // popup: Esc closes, page behind does not scroll
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);
  // one code box for every kind of code: RQ- (request) and PS- (Phái sinh) open the form with the old answers; RD- is only a reference code
  async function openByCode() {
    setCerr(""); setCinfo(""); setCbusy(true);
    const code = rcode.trim().toUpperCase(), email = (remail.trim() || String(c.contact_email || "").trim());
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
  function pick(e) {   // a card = a normal link; check the sender block first and carry it
    const p = problem();
    if (p) { e.preventDefault(); setErr(p); setOpen(false); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ } return; }
    setCarry(c);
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
            : <span key={n} style={{ fontWeight: 800, fontSize: 17, color: OR_DK, whiteSpace: "nowrap" }}>{L(CARDS[Math.floor(n / 2) % CARDS.length][1])}</span>)}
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
              <Field label={L("Email đã dùng khi gửi")}><input type="email" style={inp} value={remail} maxLength={120} placeholder={c.contact_email || ""} onChange={(e) => setRemail(e.target.value)} autoComplete="email" /></Field>
              <p style={hintS}>{L("Để trống thì dùng email ở phần Người gửi bên dưới. Phần Label / Người gửi bạn đã điền bên dưới sẽ được dùng thay cho thông tin cũ; ô nào để trống sẽ lấy từ yêu cầu đã gửi.")}</p>
              <button type="button" disabled={cbusy || !rcode || !(remail || c.contact_email)} onClick={openByCode} style={{ marginTop: 6, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 800, cursor: cbusy || !rcode || !(remail || c.contact_email) ? "not-allowed" : "pointer", opacity: cbusy || !rcode || !(remail || c.contact_email) ? 0.6 : 1 }}>{cbusy ? L("Đang mở…") : L("Mở để sửa")}</button>
              {cerr && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0", fontWeight: 600 }}>{cerr}</div>}
              {cinfo && <div role="status" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0" }}>{cinfo}</div>}
              <p style={hintS}><a href="/newrequestdemo/status" style={{ color: OR, fontWeight: 800 }}>{L("Chỉ muốn xem tình trạng yêu cầu? →")}</a></p>
            </div>)}
        </div>
        <>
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
        <button type="button" onClick={next} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }}>{L("Tiếp tục")}</button>
        <div style={{ ...hintS, marginTop: 14, textAlign: "center" }}>{L("Cần gỡ bài, yêu cầu nền tảng (Spotify, YouTube, iTunes…) hoặc yêu cầu khác?")} <a href="/newrequestdemo" onClick={pick} style={{ color: OR, fontWeight: 800 }}>{L("Gửi yêu cầu khác →")}</a></div>
        {open && (
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
            <div role="dialog" aria-modal="true" aria-label={L("Bạn muốn gửi gì?")} onClick={(e) => e.stopPropagation()}
              style={{ background: "#fff", borderRadius: 18, width: "min(860px, 100%)", maxHeight: "92vh", overflowY: "auto", padding: "18px 18px 22px", boxShadow: "0 20px 60px rgba(0,0,0,.35)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 22, margin: "0 0 4px", color: "#222" }}>{L("Bạn muốn gửi gì?")}</h2>
                  <p style={{ ...hintS, margin: "0 0 12px" }}>{L("Bấm vào một thẻ để mở đúng trang. Bấm dấu ? nếu chưa chắc nên chọn thẻ nào.")}</p>
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label={L("Đóng")} style={{ border: "none", background: "#eee", borderRadius: 18, width: 36, height: 36, fontSize: 20, lineHeight: 1, cursor: "pointer", color: "#444" }}>×</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                {CARDS.map(([k, title, sub, href, tip], i) => (
                  <div key={k} className="vf-card" style={{ position: "relative", animation: "vfUp .55s cubic-bezier(.2,.8,.2,1) both", animationDelay: `${i * 70}ms` }}>
                    <a href={href} onClick={pick} title={L(tip)} style={{ display: "block", textDecoration: "none", color: "inherit", padding: "16px 44px 16px 18px", borderRadius: 16, border: "2px solid #ddd", background: "#fff", height: "100%", boxSizing: "border-box" }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: OR }}>{L(title)}</div>
                      <div style={{ fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }}>{L(sub)}</div>
                    </a>
                    <div style={{ position: "absolute", top: 12, right: 12 }}><Tip text={tip} /></div>
                  </div>))}
              </div>
            </div>
          </div>
        )}
        </>
      </div>
    </>
  );
}
