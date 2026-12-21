"use client";
// Round 793 — ONE entry for both flows (served at /newphaisinh for now; /newproject becomes the only entry later).
// Page 1 = fork (Sản phẩm mới / Bản phái sinh) + the shared label + sender block, asked once.
//   Sản phẩm mới  -> /newproject (label + sender carried over)      Bản phái sinh -> the Phái sinh form below (label + sender carried over)
import "./DemoFetch";
import DemoBanner from "./DemoBanner";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "./ReleaseInfoSections";
import { LabelField, RolePicker } from "./PhaiSinhPickers";
import PhaiSinhFormPage from "./PhaiSinhFormPageDemo";
import { ForkCards, getCarry, setCarry, carryValid, EMAIL_RE, LIGHT_PAGE_CSS } from "./EntryFork";
import { L } from "./i18n";
import { useLang, LangSwitch } from "./useLang";

export default function EntryBridgeDemo() {
  useLang(true);
  const [stage, setStage] = useState("fork");   // fork | phai_sinh
  const [branch, setBranch] = useState("");
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  const [psOpened, setPsOpened] = useState(false);   // Round 829 — once the Phái sinh form was opened it stays mounted (hidden) when the sender goes back, so nothing typed is lost
  useEffect(() => {
    const saved = getCarry();
    if (saved) setC((o) => ({ ...o, ...saved }));
    let q = ""; try { q = new URLSearchParams(window.location.search).get("fork") || ""; } catch { /* ignore */ }
    let bq = ""; try { bq = new URLSearchParams(window.location.search).get("batch") || ""; } catch { /* ignore */ }
    if (q === "phai_sinh" || q === "new") setBranch(q === "phai_sinh" && (bq === "chuyen_net" || bq === "kho_nhac") ? "batch" : q);   // Round 868 — the third card (chuyển net / kho nhạc)
    if (q === "phai_sinh" && carryValid(saved)) setStage("phai_sinh");   // coming back from the /newproject fork with everything already typed
  }, []);
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  function next() {
    if (!branch) return setErr(L("Vui lòng chọn bạn gửi sản phẩm mới hay bản phái sinh."));
    if (!String(c.label).trim()) return setErr(L("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng)."));
    if (String(c.sender_name).trim().length < 2) return setErr(L("Vui lòng nhập tên người gửi."));
    if (!String(c.sender_role).trim()) return setErr(L("Vui lòng chọn vai trò của bạn (Label owner, Label team hoặc ghi rõ vai trò khác)."));
    if (!EMAIL_RE.test(String(c.contact_email).trim())) return setErr(L("Vui lòng nhập email liên hệ hợp lệ."));
    setErr(""); setCarry(c);
    if (branch === "new") { window.location.href = "/newprojectdemo"; return; }
    setStage("phai_sinh"); setPsOpened(true); try { window.scrollTo({ top: 0 }); } catch { /* ignore */ }
  }
  useEffect(() => { if (stage === "phai_sinh") setPsOpened(true); }, [stage]);
  const psForm = psOpened || stage === "phai_sinh"
    ? <div style={{ display: stage === "phai_sinh" ? "block" : "none" }}><PhaiSinhFormPage bridge={{ ...c, matched, batch: branch === "batch" ? "chuyen_net" : "song", onBack: () => { setStage("fork"); try { window.scrollTo({ top: 0 }); } catch { /* ignore */ } } }} /></div>
    : null;
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  return (<>
    {psForm}
    <div className="rf-shell" style={{ ...wrap, display: stage === "phai_sinh" ? "none" : undefined }}>
      <style>{LIGHT_PAGE_CSS}</style>
      <DemoBanner /><LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{L("Gửi sản phẩm cho VIEENT")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Chọn loại sản phẩm bạn muốn gửi, rồi cho chúng tôi biết bạn là ai. Bạn chỉ cần điền phần này một lần.")}</p>
      <ForkCards value={branch} onPick={(k) => { setBranch(k); setErr(""); }} />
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
      <button type="button" onClick={next} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }}>{L("Tiếp tục →")}</button>
      <div style={{ ...hintS, marginTop: 8, textAlign: "center" }}>{L("Chưa chắc? Bản phái sinh là phiên bản khác của một bài đã phát hành; còn lại chọn Sản phẩm mới.")}</div>
    </div>
  </>);
}
