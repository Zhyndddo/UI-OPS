"use client";
// Round 765 — "my earlier batches": after the sender typed the label + the e-mail used before, show those forms with a status for every version,
// and let them add a new form to one of them. Only titles + progress come back, and only for the SAME e-mail (checked on the server).
import { useState } from "react";
import { hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { L } from "./i18n";
import { setCarry } from "./EntryFork";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ICON = { ticket: "✅", rejected: "⛔", waiting: "⏳" };
const btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };

const STATUS = { new: ["⏳ Chờ AR tiếp nhận", "#8a5a00"], ticket: ["✅ AR đã tiếp nhận", "#1b6b2f"], rejected: ["⛔ AR không chấp nhận", "#a01818"] };
// Round 861 — demo only (demoEdit): open an earlier form to FIX it (while AR has not taken it) or DUPLICATE it as a new form (any status).
export function PhaiSinhHistory({ label, email, parent, onParent, demoEdit = false }) {
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState("");
  const [act, setAct] = useState("");   // code being opened
  const ok = !!label.trim() && EMAIL.test(email.trim());
  async function load() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/phai-sinh-form/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      setItems(j.items || []);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function openOld(it, mode) {   // mode: "edit" | "clone" | "suggest" (Round 863: after AR took it, changes become suggestions)
    setAct(it.code + mode); setErr("");
    try {
      const r = await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: mode === "edit" ? "load" : "clone", code: it.code, email: email.trim() }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      if (!j.found) throw new Error(L("Không mở được form này."));
      if (j.locked) throw new Error(j.message || L("Form này không sửa được nữa — bạn có thể nhân bản."));
      const f = j.form || {};
      setCarry({ label: f.label || label, sender_name: f.sender_name || "", sender_role: f.sender_role || "", contact_email: f.contact_email || email.trim() });
      const hub = window.location.pathname.startsWith("/newuploaddemo");
      const base = hub ? "/newuploaddemo?loai=phai_sinh" : "/newphaisinhdemo?fork=phai_sinh";
      if (mode === "edit") { sessionStorage.setItem("ps_edit_demo", JSON.stringify({ code: it.code, email: email.trim(), form: f })); window.location.href = base + "&edit=1"; }
      else if (mode === "suggest") { sessionStorage.setItem("ps_suggest_demo", JSON.stringify({ code: it.code, email: email.trim(), form: f })); window.location.href = base + "&suggest=1"; }
      else { sessionStorage.setItem("ps_clone_demo", JSON.stringify({ code: it.code, form: f })); window.location.href = base + "&clone=1"; }
    } catch (e) { setErr(e.message); setAct(""); }
  }
  if (!ok && !parent) return null;
  return (
    <div style={{ border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "12px 0 0", background: "#fafafa" }}>
      {parent ? (
        <div style={{ fontSize: 14 }}>📎 {L("Form này sẽ được thêm vào lô")} <b>{parent}</b> <button type="button" style={{ ...btn, marginLeft: 8, padding: "3px 10px" }} onClick={() => onParent("")}>{L("Bỏ")}</button></div>
      ) : (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <b style={{ fontSize: 13.5 }}>{L("Đã gửi form trước đó?")}</b>
          <button type="button" style={btn} disabled={busy} onClick={load}>{busy ? L("Đang tìm…") : L("📂 Xem các form đã gửi")}</button>
          <span style={hintS}>{L("(dùng đúng Label và email đã dùng trước đó)")}</span>
        </div>
      )}
      {err && <div style={{ color: "#a01818", fontSize: 13, marginTop: 6 }}>⚠️ {err}</div>}
      {!parent && items && !items.length && <div style={{ ...hintS, marginTop: 6 }}>{L("Không tìm thấy form nào với Label và email này.")}</div>}
      {!parent && items?.map((it) => {
        const c = { ticket: 0, rejected: 0, waiting: 0 }; it.rows.forEach((x) => { c[x.state]++; });
        return (
          <div key={it.code} style={{ borderTop: "1px solid #eee", marginTop: 8, paddingTop: 6, fontSize: 13.5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span><b>{it.code}</b> · {new Date(it.created_at).toLocaleDateString("vi-VN")} · {it.count} {L("bản")} — ✅ {c.ticket} · ⏳ {c.waiting} · ⛔ {c.rejected}{demoEdit && STATUS[it.status] ? <> · <b style={{ color: STATUS[it.status][1] }}>{L(STATUS[it.status][0])}</b></> : null}</span>
              <span style={{ display: "flex", gap: 6 }}>
                <button type="button" style={{ ...btn, fontWeight: 600 }} onClick={() => setOpen(open === it.code ? "" : it.code)}>{open === it.code ? L("Ẩn") : L("Xem từng bản")}</button>
                <button type="button" style={btn} onClick={() => onParent(it.code)}>{L("➕ Gửi thêm vào lô này")}</button>
                {demoEdit && it.status === "new" && <button type="button" style={btn} disabled={!!act} onClick={() => openOld(it, "edit")}>{act === it.code + "edit" ? L("Đang mở…") : L("✏️ Sửa form này")}</button>}
                {demoEdit && it.status !== "new" && <button type="button" style={btn} disabled={!!act} onClick={() => openOld(it, "suggest")}>{act === it.code + "suggest" ? L("Đang mở…") : L("🔁 Đề xuất sửa")}</button>}
                {demoEdit && (it.suggestions || []).length > 0 && <span style={{ fontSize: 12.5, color: "#7a4a00" }}>{(it.suggestions || []).map((x, k) => <span key={k} style={{ marginRight: 8 }}>🔁 {x.status === "pending" ? L("đề xuất đang chờ AR") : x.status === "accepted" ? L("đề xuất đã được chấp nhận") : x.status === "rejected" ? L("đề xuất bị từ chối") : `${L("đề xuất duyệt một phần")} (${x.accepted}/${x.n})`}</span>)}</span>}
                {demoEdit && <button type="button" style={btn} disabled={!!act} onClick={() => openOld(it, "clone")}>{act === it.code + "clone" ? L("Đang mở…") : L("📄 Nhân bản làm form mới")}</button>}
              </span>
            </div>
            {open === it.code && <div style={{ maxHeight: 220, overflowY: "auto", margin: "6px 0", background: "#fff", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px" }}>
              {it.rows.map((x, i) => <div key={i}>{ICON[x.state]} {x.title}{x.version ? ` (${x.version})` : ""}{x.reason ? <span style={{ color: "#a01818" }}> — {x.reason}</span> : null}</div>)}
            </div>}
          </div>
        );
      })}
    </div>
  );
}
