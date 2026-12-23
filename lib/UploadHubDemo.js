"use client";
// Round 856 — DEMO: ONE upload page with a picker on top (Sản phẩm mới · Bản phái sinh · Chuyển net / Kho nhạc); the content below follows the pick.
//  - the sender block (label, name, role, e-mail) comes from page 0 (EntryFork carry), asked once
//  - Bản phái sinh / Kho nhạc / Chuyển net = the Phái sinh form (batch type preselected). A tab is mounted the first time it is opened and then only HIDDEN,
//    so what was typed in it survives switching tabs; each tab has its own Drive upload session key
//  - Sản phẩm mới = the /newproject demo copy (lib/RightsFormPageDemo.js, OTP + signed PDFs, test targets only)
//  - Round 871: Kho nhạc + Chuyển net are ONE tab ("batch") with a small checker "đã phát hành trên Spotify?" (yes = chuyển net: needs Spotify link or UPC / ISRC; no = kho nhạc)
//  - URL: ?loai=moi|phai_sinh|batch[&batch=chuyen_net|kho_nhac] (old ?loai=kho_nhac / chuyen_net still open the batch tab) — kept in the address bar when switching, so it can be shared / reloaded
import "./DemoFetch";
import { useEffect, useState } from "react";
import { card, hintS, OR } from "./ReleaseInfoSections";
import { getCarry, carryValid, LIGHT_PAGE_CSS } from "./EntryFork";
import PhaiSinhFormPageDemo from "./PhaiSinhFormPageDemo";
import RightsFormPageDemo from "./RightsFormPageDemo";
import DemoBanner from "./DemoBanner";
import { L } from "./i18n";
import { useLang, LangSwitch } from "./useLang";

const KINDS = [
  ["moi", "Sản phẩm mới", "Single / EP / Album chưa phát hành.", "Chọn khi bạn có bài hoặc album CHƯA phát hành và muốn khai báo bản quyền + thông tin phát hành."],
  ["phai_sinh", "Bản phái sinh", "Lofi, Remix, Speed up… của bài đã phát hành.", "Chọn khi muốn phát hành thêm một phiên bản (lofi, remix, speed up, instrumental…) của một bài ĐÃ phát hành. Gửi được nhiều bản cùng lúc."],
  ["batch", "Chuyển net / Kho nhạc", "Cả danh sách bài: đã phát hành (chuyển net) hoặc chưa (kho nhạc).", "Chọn khi bạn gửi CẢ DANH SÁCH bài gốc. Đã phát hành trên Spotify = chuyển net (cần link Spotify hoặc mã UPC / ISRC); chưa phát hành = đưa vào kho nhạc. Có file Excel mẫu và dán văn bản."],
];
const IDS = KINDS.map((k) => k[0]);

// keep the address bar in step with the pick (the Phái sinh form reads ?batch= once when it opens)
function setUrl(kind, bt) {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("loai", kind);
    if (kind === "batch") u.searchParams.set("batch", bt || "kho_nhac"); else u.searchParams.delete("batch");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch { /* ignore */ }
}

export default function UploadHubDemo() {
  useLang(true);
  const [ready, setReady] = useState(false);
  const [kind, setKind] = useState("");
  const [bt, setBt] = useState("kho_nhac");   // batch type of the "Chuyển net / Kho nhạc" tab
  const [seen, setSeen] = useState({});   // tabs opened at least once (they stay mounted, hidden)
  const [carry, setCarryState] = useState(null);
  useEffect(() => {
    let q = "", b = ""; try { const sp = new URLSearchParams(window.location.search); q = sp.get("loai") || ""; b = sp.get("batch") || ""; } catch { /* ignore */ }
    let btype = b === "chuyen_net" ? "chuyen_net" : "kho_nhac";
    if (q === "chuyen_net" || q === "kho_nhac") { btype = q; q = "batch"; }   // old links
    const k = IDS.includes(q) ? q : "phai_sinh";
    setBt(btype); setUrl(k, btype);   // before the form of that tab mounts
    setCarryState(getCarry()); setKind(k); setSeen({ [k]: true }); setReady(true);
  }, []);
  function pickBt(v) { setBt(v); setUrl("batch", v); }
  function pick(k) {
    if (k === kind) return;
    setUrl(k, bt); setKind(k); setSeen((o) => ({ ...o, [k]: true }));
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ }
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 0", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  const ok = carryValid(carry);
  const goBack = () => { try { if (window.history.length > 1) { window.history.back(); return; } } catch { /* ignore */ } window.location.href = "/VIEENTforartistsdemo"; };
  return (
    <>
      <div className="rf-shell" style={wrap}>
        <style>{LIGHT_PAGE_CSS}</style>
        <DemoBanner /><LangSwitch />
        <b style={{ letterSpacing: 1 }}>VIEENT</b>
        <p style={{ margin: "10px 0 0", fontSize: 13.5 }}><a href="/VIEENTforartistsdemo" style={{ color: OR, fontWeight: 800 }}>{L("← Chọn việc khác")}</a> · <a href="/tracuudemo" style={{ color: OR, fontWeight: 700 }}>{L("Tra cứu phiếu đã gửi")}</a></p>
        <h1 style={{ fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{L("Gửi nhạc cho VIEENT")}</h1>
        <p style={{ color: "#555", marginTop: 0 }}>{L("Chọn loại bạn muốn gửi. Phần bên dưới đổi theo lựa chọn; dữ liệu đã nhập ở mỗi loại được giữ khi bạn chuyển qua lại.")}</p>
        <div role="tablist" aria-label={L("Loại gửi")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, margin: "8px 0 16px" }}>
          {KINDS.map(([k, title, sub, tip]) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} title={L(tip)} onClick={() => pick(k)}
              style={{ textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "12px 14px", borderRadius: 14, border: `2px solid ${kind === k ? OR : "#ddd"}`, background: kind === k ? "#FFF3E9" : "#fff", boxShadow: kind === k ? "0 2px 10px rgba(240,106,10,.18)" : "none" }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: kind === k ? OR : "#222" }}>{L(title)}</div>
              <div style={{ fontSize: 12.5, color: "#555", marginTop: 3, lineHeight: 1.4 }}>{L(sub)}</div>
            </button>))}
        </div>
        {kind === "batch" && (
          <div style={{ ...card, padding: "12px 14px", margin: "0 0 14px" }}>
            <b style={{ fontSize: 15 }}>{L("Các bài trong danh sách đã phát hành trên Spotify chưa?")}</b>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              {[["chuyen_net", "Rồi — chuyển net"], ["kho_nhac", "Chưa — đưa vào kho nhạc"]].map(([v, t]) => (
                <button key={v} type="button" role="radio" aria-checked={bt === v} onClick={() => pickBt(v)}
                  style={{ flex: "1 1 200px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "10px 12px", borderRadius: 12, fontWeight: 700, fontSize: 14, border: `2px solid ${bt === v ? OR : "#ddd"}`, background: bt === v ? "#FFF3E9" : "#fff", color: bt === v ? OR : "#222" }}>
                  {bt === v ? "● " : "○ "}{L(t)}
                </button>))}
            </div>
            <p style={{ ...hintS, margin: "8px 0 0" }}>{bt === "chuyen_net" ? L("Chuyển net: mỗi bài gốc cần link Spotify, hoặc mã UPC / ISRC.") : L("Kho nhạc: bài chưa phát hành, không cần link Spotify hay mã UPC / ISRC.")}</p>
          </div>)}
        {ready && !ok && (
          <div style={card}>
            <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>{L("Cần thông tin người gửi trước")}</h2>
            <p style={hintS}>{L("Hãy điền Label và người gửi ở trang đầu (một lần), rồi quay lại đây.")}</p>
            <a href="/VIEENTforartistsdemo" style={{ display: "inline-block", marginTop: 8, padding: "12px 18px", background: OR, color: "#fff", borderRadius: 12, fontWeight: 800, textDecoration: "none" }}>{L("Về trang đầu")}</a>
          </div>)}
      </div>
      {ready && ok && seen.moi && (
        <div style={{ display: kind === "moi" ? "block" : "none" }}>
          <RightsFormPageDemo withInfo demo hideFork embedded />
        </div>)}
      {ready && ok && IDS.filter((k) => k !== "moi" && seen[k]).map((k) => (
        <div key={k} style={{ display: kind === k ? "block" : "none" }}>
          <PhaiSinhFormPageDemo keySuffix={"_" + k} bridge={{ ...carry, matched: false, onBack: goBack, hideKind: true, ...(k === "batch" ? { batch: bt } : {}) }} />
        </div>))}
    </>
  );
}
