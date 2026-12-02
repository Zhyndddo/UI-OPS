"use client";
// Round 695/698 — stand-alone "Thông tin phát hành" page (demo: /newproject/<token>/thong-tin, live: /khai-bao/<token>/thong-tin). The sections live in ReleaseInfoSections.js (also used by the combined rights + info page).
import { useEffect, useState } from "react";
import { ProductCard, TermsBlock } from "./ReleaseIntroStep";
import { OR, OR_DK, card, hintS, inp, Field, EMPTY, ReleaseInfoSections, InfoDocsPanel, makeInfoDocs, prefillInfo, INFO_MOBILE_CSS } from "./ReleaseInfoSections";

import { L } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
export default function ReleaseInfoFormPage(props) {
  useLang(!!props.demo);   // Round 737: language button only on the demo (/newproject) pages for now
  return (<>{props.demo && <LangSwitch />}<ReleaseInfoFormPageInner {...props} /></>);
}
function ReleaseInfoFormPageInner({ token, demo }) {
  const [state, setState] = useState("loading");   // loading | ready | bad | done
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState("");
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
    setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/release-info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, answers: f, demo: !!demo, intro: true }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) { setErr(j.error || L("Không gửi được. Vui lòng thử lại.")); window.scrollTo({ top: 0, behavior: "smooth" }); }
      else { setState("done"); setOut({ status: "working", pdfUrl: "", docs: null, msg: "" }); makeInfoDocs(token, j.answers || f).then(setOut); }
    } catch { setErr(L("Mất kết nối. Vui lòng thử lại.")); }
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
        {demo && <div style={{ background: "#fff4d6", border: "1px solid #f0d58a", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }}><b>{L("BẢN DEMO")}</b> {L("— chỉ để VIEENT xem thử giao diện. Dữ liệu gửi ở đây chỉ dùng để kiểm tra.")}</div>}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ letterSpacing: 1 }}>VIEENT</b><span style={{ color: "#666", fontSize: 14 }}>{L("Xem & sửa thông tin")}</span></div>
        <h1 style={{ fontSize: 32, margin: "14px 0 4px", lineHeight: 1.15 }}>{L("Thông tin phát hành đã gửi")}</h1>
        <p style={{ color: "#555", margin: "0 0 18px" }}>{L("Vui lòng cung cấp đầy đủ và chính xác để sản phẩm hiển thị chuẩn xác trên các nền tảng nhạc số. Ô có dấu * là bắt buộc.")}</p>
        {savedNote && <div style={{ background: "#eef6ff", border: "1px solid #bcd6f5", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }}>{savedNote}</div>}
        {err && <div role="alert" style={{ background: "#fdecec", border: "1px solid #f3b4b4", color: "#a01818", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontWeight: 700 }}>{err}</div>}

        <div style={{ ...card, padding: "14px 18px" }}>
          <b>{L("Link của bạn")}</b>
          <div style={{ ...hintS, margin: "4px 0 8px" }}>{L("Lưu link này để quay lại xem / sửa thông tin và tải thêm file bất cứ lúc nào.")}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input style={{ ...inp, flex: "1 1 220px", width: "auto" }} readOnly value={typeof window !== "undefined" ? window.location.href.split("#")[0] : ""} onFocus={(e) => e.target.select()} />
            <button type="button" onClick={() => { try { navigator.clipboard.writeText(window.location.href.split("#")[0]); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* user can select the box */ } }} style={{ padding: "11px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer" }}>{copied ? L("✓ Đã copy") : "Copy link"}</button>
          </div>
        </div>

        <ProductCard f={f} setF={setF} />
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
