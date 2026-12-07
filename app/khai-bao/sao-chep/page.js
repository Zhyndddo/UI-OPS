"use client";
// Round 767 — public one-tap copy page for the "Reply all" confirmation sentence (linked from the declaration e-mail; e-mail clients cannot run scripts).
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const SENT = { vi: "Tôi xác nhận thông tin khai báo đầy đủ và chính xác", en: "Tôi xác nhận thông tin khai báo đầy đủ và chính xác" };
const SENT2 = { vi: "Tôi xác nhận thông tin trên đã đầy đủ và chính xác.", en: "I confirm that the information above is complete and accurate." };   // v=2 = the draft wording (Round 773)   // the sentence is the same in every language (AR searches for it)
const TXT = {
  vi: { h: "Câu xác nhận", d: "Hãy bấm Trả lời tất cả trong email, rồi dán câu này vào nội dung.", b: "Sao chép", ok: "Đã sao chép ✓", manual: "Không sao chép tự động được — hãy bôi đen câu trên và nhấn Ctrl/Cmd + C." },
  en: { h: "Confirmation sentence", d: "Press Reply all in the email, then paste this sentence as your message.", b: "Copy", ok: "Copied ✓", manual: "Automatic copy is unavailable — select the sentence above and press Ctrl/Cmd + C." },
};

function Inner() {
  const sp = useSearchParams();
  const lg = sp.get("l") === "en" ? "en" : "vi";
  const t = TXT[lg];
  const sentence = sp.get("v") === "2" ? SENT2[lg] : SENT[lg];
  const [state, setState] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText(sentence); setState("ok"); }
    catch (e) {
      try { const r = document.createRange(); r.selectNodeContents(document.getElementById("sent")); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); setState(document.execCommand("copy") ? "ok" : "manual"); }
      catch (e2) { setState("manual"); }
    }
  }
  return (
    <div style={{ minHeight: "100vh", background: "#fff8f1", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: "Arial, sans-serif", color: "#222" }}>
      <div style={{ background: "#fff", border: "1px solid #f1d9c6", borderRadius: 16, padding: 22, maxWidth: 520, width: "100%" }}>
        <div style={{ color: "#e8620c", fontWeight: 800, fontSize: 13, letterSpacing: 1, textTransform: "uppercase" }}>VIEENT · {t.h}</div>
        <p style={{ fontSize: 14, color: "#555" }}>{t.d}</p>
        <div id="sent" style={{ userSelect: "all", background: "#fff4e8", border: "1px dashed #e8620c", borderRadius: 10, padding: "12px 14px", fontWeight: 700, fontSize: 16 }}>{sentence}</div>
        <button onClick={copy} style={{ marginTop: 14, background: "#e8620c", color: "#fff", border: 0, borderRadius: 10, padding: "11px 18px", fontWeight: 800, fontSize: 15, cursor: "pointer" }}>{state === "ok" ? t.ok : t.b}</button>
        {state === "manual" && <p style={{ fontSize: 12, color: "#b00" }}>{t.manual}</p>}
      </div>
    </div>
  );
}
export default function CopyPage() { return <Suspense fallback={null}><Inner /></Suspense>; }
