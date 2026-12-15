"use client";
// Round 695/698 — stand-alone "Thông tin phát hành" page (demo: /newproject/<token>/thong-tin, live: /khai-bao/<token>/thong-tin). The sections live in ReleaseInfoSections.js (also used by the combined rights + info page).
import { useEffect, useRef, useState } from "react";
import { cleanReleaseInfo, isMediaKind, restFilled, softMissing } from "./releaseInfoForm";
import { markErrBoxes, clearErrBoxes, jumpToErr } from "./formErrJump";
import { ProductCard, TermsBlock } from "./ReleaseIntroStep";
import { OR, OR_DK, card, hintS, inp, Field, EMPTY, ReleaseInfoSections, InfoDocsPanel, makeInfoDocs, prefillInfo, INFO_MOBILE_CSS } from "./ReleaseInfoSections";

import { L, LE } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
export default function ReleaseInfoFormPage(props) {
  useLang(!!props.demo);   // Round 737: language button only on the demo (/newproject) pages for now
  return (<>{props.demo && <LangSwitch />}<ReleaseInfoFormPageInner {...props} /></>);
}
function ReleaseInfoFormPageInner({ token, demo }) {
  const [state, setState] = useState("loading");   // loading | ready | bad | done
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState("");
  const [errList, setErrList] = useState([]);   // Round 772: every wrong box, clickable
  const marks = useRef([]);
  const [busy, setBusy] = useState(false);
  const [savedNote, setSavedNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [genreOpts, setGenreOpts] = useState([]);   // [{ value, label }] from Config (lookup_options "genre")
  const [out, setOut] = useState({ status: "idle", pdfUrl: "", docs: null, msg: "" });   // generated documents after submit

  useEffect(() => {
    let alive = true;
    fetch(`/api/release-info?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!alive) return;
        if (!j?.release) { setState("bad"); return; }
        setF(prefillInfo(j));
        setGenreOpts(Array.isArray(j.genres) ? j.genres : []);
        if (j.saved) setSavedNote(j.saved.status === "confirmed" ? L("VIEENT đã xác nhận thông tin này. Nếu bạn sửa và gửi lại, VIEENT sẽ kiểm tra lại.") : L("Đây là thông tin bạn đã gửi. Bạn có thể xem, sửa, tải lại file rồi bấm Lưu thay đổi."));
        setState("ready");
      })
      .catch(() => alive && setState("bad"));
    return () => { alive = false; };
  }, [token]);


  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setErr(""); setErrList([]); clearErrBoxes(marks.current); marks.current = [];
    { const c = cleanReleaseInfo(f, { intro: true });
      if (!c.ok && (c.errors || []).length) {
        const list = c.errors.filter((x, i, a) => a.findIndex((y) => y.error === x.error) === i).map((x) => ({ key: x.key, msg: x.error, target: x.target }));
        setErrList(list); marks.current = markErrBoxes(list);
        setTimeout(() => jumpToErr(list[0]), 30);
        return;
      } }
    // Round 781 — promo assets are optional now: warn once when nothing was filled (they can update later)
    if (isMediaKind(f.project_kind) && restFilled(f) === 0 && !window.confirm(L("Bạn chưa điền mục nào ở phần Tư liệu truyền thông / Định hướng nội dung. Nếu gửi bây giờ, bạn sẽ cần gửi cập nhật bổ sung cho VIEENT sau. Vẫn gửi?"))) { const t = document.getElementById("sec-promo"); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    { const softMiss = softMissing(f); if (softMiss.length && !window.confirm(L("Bạn chưa điền: {0}. Các mục này không bắt buộc, nhưng điền đủ giúp VIEENT phát hành nhanh hơn và tránh phải hỏi lại. Vẫn gửi?", softMiss.join(", ")))) return;   // Round 830 — soft warning, never blocks
 }
    setBusy(true);
    try {
      const r = await fetch("/api/release-info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, answers: f, demo: !!demo, intro: true }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) { setErr(j.error ? LE(j.error) : LE("Không gửi được. Vui lòng thử lại.")); window.scrollTo({ top: 0, behavior: "smooth" }); }
      else { setState("done"); setOut({ status: "working", pdfUrl: "", docs: null, msg: "" }); makeInfoDocs(token, j.answers || f).then(setOut); }
    } catch { setErr(LE("Mất kết nối. Vui lòng thử lại.")); }
    setBusy(false);
  }

  const wrap = { minHeight: "100vh", background: "#fafafa", color: "#111", fontFamily: "Arial, Helvetica, sans-serif", padding: "24px 14px 60px" };
  const inner = { maxWidth: 760, margin: "0 auto" };
  if (state === "loading") return <div style={wrap}><div style={inner}>{L("Đang tải…")}</div></div>;
  if (state === "bad") return <div style={wrap}><div style={inner}><h1>{L("Link không hợp lệ")}</h1><p>{L("Link này không đúng hoặc đã bị thay đổi. Vui lòng xin lại link từ VIEENT.")}</p></div></div>;
  if (state === "done") return (
    <div style={wrap}><div style={inner}>
      <h1 style={{ fontSize: 26 }}>{L("Đã lưu thông tin phát hành")}{demo ? " (demo)" : ""}</h1>
      <p>{L("Cảm ơn bạn.")} {demo ? L("Đây là bản demo: dữ liệu được lưu để kiểm tra.") : L("VIEENT sẽ kiểm tra và liên hệ nếu cần bổ sung.")}</p>
      <InfoDocsPanel token={token} out={out} />
      <button type="button" onClick={() => setState("ready")} style={{ padding: "12px 18px", borderRadius: 12, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer" }}>{L("← Quay lại chỉnh sửa")}</button>
    </div></div>
  );

  return (
    <div style={wrap} className="rf-shell">
      <style>{INFO_MOBILE_CSS}</style>
      <form style={inner} onSubmit={submit}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ letterSpacing: 1 }}>VIEENT</b><span style={{ color: "#666", fontSize: 14 }}>{L("Xem & sửa thông tin")}</span></div>
        <h1 style={{ fontSize: 32, margin: "14px 0 4px", lineHeight: 1.15 }}>{L("Thông tin phát hành đã gửi")}</h1>
        <p style={{ color: "#555", margin: "0 0 18px" }}>{L("Vui lòng cung cấp đầy đủ và chính xác để sản phẩm hiển thị chuẩn xác trên các nền tảng nhạc số. Ô có dấu * là bắt buộc.")}</p>
        {savedNote && <div style={{ background: "#eef6ff", border: "1px solid #bcd6f5", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }}>{savedNote}</div>}
        {errList.length > 0 && (
          <div role="alert" style={{ position: "fixed", left: 12, right: 12, bottom: 12, maxWidth: 680, margin: "0 auto", zIndex: 50, maxHeight: "40vh", overflowY: "auto", background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 14, padding: "12px 38px 12px 14px", fontWeight: 600, fontSize: 14, boxShadow: "0 6px 24px rgba(0,0,0,.18)" }}>
            <button type="button" aria-label={L("Đóng")} onClick={() => { setErrList([]); clearErrBoxes(marks.current); marks.current = []; }} style={{ position: "absolute", top: 6, right: 8, border: "none", background: "none", color: "#a11", fontSize: 20, cursor: "pointer", lineHeight: 1 }}>×</button>
            {errList.length > 1 && <div style={{ marginBottom: 6 }}>{L("Còn")} {errList.length} {L("mục cần sửa (bấm vào từng mục để đến chỗ cần sửa):")}</div>}
            <ol style={{ margin: 0, paddingLeft: errList.length > 1 ? 20 : 0, listStyle: errList.length > 1 ? "decimal" : "none" }}>
              {errList.map((x, i) => <li key={i} style={{ margin: "4px 0" }}><a href="#" onClick={(ev) => { ev.preventDefault(); jumpToErr(x); }} style={{ color: "#a11", textDecoration: "underline" }}>{x.msg}</a></li>)}
            </ol>
          </div>
        )}
        {err && <div role="alert" style={{ background: "#fdecec", border: "1px solid #f3b4b4", color: "#a01818", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontWeight: 700 }}>{err}</div>}

        <div style={{ ...card, padding: "14px 18px" }}>
          <b>{L("Link của bạn")}</b>
          <div style={{ ...hintS, margin: "4px 0 8px" }}>{L("Lưu link này để quay lại xem / sửa thông tin và tải thêm file bất cứ lúc nào.")}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input style={{ ...inp, flex: "1 1 220px", width: "auto" }} readOnly value={typeof window !== "undefined" ? window.location.href.split("#")[0] : ""} onFocus={(e) => e.target.select()} />
            <button type="button" onClick={() => { try { navigator.clipboard.writeText(window.location.href.split("#")[0]); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* user can select the box */ } }} style={{ padding: "11px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer" }}>{copied ? L("✓ Đã copy") : "Copy link"}</button>
          </div>
        </div>

        <div id="e-intro" style={{ borderRadius: 14 }}><ProductCard f={f} setF={setF} /></div>
        <ReleaseInfoSections token={token} f={f} setF={setF} genreOpts={genreOpts} />
        <TermsBlock />

        <div style={card}>
          <Field label={L("Email liên hệ")} hint={L("(không bắt buộc)")}><input style={inp} type="email" value={f.contact_email} onChange={(e) => set("contact_email", e.target.value)} /></Field>
          <button type="submit" disabled={busy} style={{ marginTop: 18, width: "100%", padding: "15px 18px", borderRadius: 14, border: "none", background: OR, color: "#fff", fontSize: 17, fontWeight: 800, cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 }}>{busy ? L("Đang lưu…") : L("Lưu thay đổi")}</button>
        </div>
      </form>
    </div>
  );
}
