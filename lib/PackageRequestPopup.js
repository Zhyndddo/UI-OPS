"use client";
// Round 826 — "Gửi gói cho Marketing": before the package ticket goes out, AR sees what the artist asked for in the partner form (each line can be
// unticked), adds more items / a note, and confirms. The ticked lines + the note travel with the ticket and into the Marketing notice.
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { requestItems } from "./formRequestSummary";
import { labelContractWarning } from "./labelHelpers";

export default function PackageRequestPopup({ releaseId, again, label, projectType, onClose, onConfirm }) {
  const warn = labelContractWarning(label, projectType, null);
  const [items, setItems] = useState(null);
  const [off, setOff] = useState({});
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const r = await fetch(`/api/release-info/admin?release=${encodeURIComponent(releaseId)}`, { headers: { Authorization: `Bearer ${data?.session?.access_token || ""}` } });
        const j = await r.json().catch(() => ({}));
        if (!live) return;
        if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
        setItems(requestItems(j.row?.answers));
      } catch (e) { if (live) { setErr(e.message); setItems([]); } }
    })();
    return () => { live = false; };
  }, [releaseId]);
  async function go() {
    if (!window.confirm((warn ? "⚠️ " + warn + "\n\n" : "") + "Xác nhận thông tin và gửi gói cho Marketing?")) return;
    setBusy(true);
    try { await onConfirm({ items: (items || []).filter((i) => !off[i.key]).map((i) => i.text), note: note.trim() }); onClose(); } finally { setBusy(false); }
  }
  const box = { position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
  const card = { background: "var(--surface, #1b1b1b)", color: "var(--text, #eee)", border: "1px solid var(--border, #444)", borderRadius: 14, padding: 18, width: "min(640px, 100%)", maxHeight: "88vh", overflow: "auto" };
  return (
    <div style={box} onClick={onClose}>
      <div style={card} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 4px" }}>{again ? "Gửi lại gói cho Marketing" : "Gửi gói cho Marketing"}</h3>
        <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 10 }}>Yêu cầu nghệ sĩ đã điền trong form. Bỏ tick dòng nào không cần; thêm hạng mục hoặc ghi chú ở ô bên dưới.</div>
        {warn && <div style={{ fontSize: 12.5, color: "#c33", border: "1px solid #c33", borderRadius: 8, padding: "6px 10px", marginBottom: 8 }}>⚠️ {warn}</div>}
        {items === null && <div style={{ fontSize: 13 }}>Đang tải…</div>}
        {err && <div style={{ color: "#c33", fontSize: 13, marginBottom: 6 }}>{err}</div>}
        {items && !items.length && !err && <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 8 }}>Chưa có form của nghệ sĩ cho sản phẩm này — chỉ gửi phần ghi chú bên dưới.</div>}
        {(items || []).map((i) => (
          <label key={i.key} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13.5, padding: "4px 0", overflowWrap: "anywhere" }}>
            <input type="checkbox" checked={!off[i.key]} onChange={() => setOff((o) => ({ ...o, [i.key]: !o[i.key] }))} style={{ marginTop: 3 }} /> <span>{i.text}</span>
          </label>))}
        <div style={{ fontSize: 13, fontWeight: 700, margin: "12px 0 4px" }}>Ghi chú / hạng mục thêm cho Marketing</div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder={"Ví dụ: thêm 2 bài TikTok kênh tổng hợp, ưu tiên Spotify banner…"} style={{ width: "100%", boxSizing: "border-box", minHeight: 90, padding: 8, borderRadius: 8, border: "1px solid var(--border, #555)", background: "transparent", color: "inherit", fontFamily: "inherit" }} />
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
          <button type="button" onClick={onClose} disabled={busy} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid var(--border, #555)", background: "transparent", color: "inherit", cursor: "pointer" }}>Hủy</button>
          <button type="button" onClick={go} disabled={busy || items === null} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#f26a0f", color: "#fff", fontWeight: 700, cursor: "pointer" }}>{busy ? "Đang gửi…" : "Gửi cho Marketing"}</button>
        </div>
      </div>
    </div>
  );
}
