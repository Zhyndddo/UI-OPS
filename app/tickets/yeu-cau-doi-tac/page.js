"use client";
// Round 823 (draft) — AR inbox for the public request form (/newrequest): Manual claim / Gỡ bài / Khác -> read, create the ticket, or reject.
// Later this folds into /newproject; for now it is its own page.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import { supabase } from "../../../lib/supabaseClient";
import { REQUEST_KINDS, requestTitle } from "../../../lib/requestForm";
import { TICKET_ROUTES } from "../../../lib/teamTypes";
import { requestTypeLabel } from "../../../lib/artistProfileRequestTypes";
import styles from "../../shared.module.css";

const fmt = (iso) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
const TABS = [["new", "Chờ xử lý"], ["ticket", "Đã tạo ticket"], ["rejected", "Đã từ chối"], ["all", "Tất cả"]];
const routeOf = (kind) => TICKET_ROUTES[REQUEST_KINDS[kind]?.ticket] || "/tickets";

export default function Page() {
  const [tab, setTab] = useState("new");
  const [rows, setRows] = useState([]);
  const [newCount, setNewCount] = useState(0);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [reason, setReason] = useState("");
  const call = useCallback(async (method, body, qs) => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/request-form/admin" + (qs || ""), { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
    return j;
  }, []);
  const load = useCallback(async () => { try { setErr(""); const j = await call("GET", null, `?list=${tab}`); setRows(j.rows || []); setNewCount(j.newCount || 0); } catch (e) { setErr(e.message); } }, [call, tab]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (open || !rows.length || typeof window === "undefined") return;
    const code = (new URLSearchParams(window.location.search).get("code") || "").toUpperCase();
    const hit = code && rows.find((r) => r.code === code);
    if (hit) setOpen(hit.id);
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  async function act(body, ok) {
    if (body.action === "reject" && !confirm("Xác nhận từ chối và gửi email báo cho người gửi?")) return;
    setBusy(true); setErr(""); setMsg("");
    try { const j = await call("POST", body); setMsg(ok + (body.action === "reject" ? (j.emailed ? " Đã gửi email cho người gửi." : " (Chưa gửi được email — hãy liên hệ họ trực tiếp.)") : "")); setReason(""); await load(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const line = { fontSize: 13, margin: "3px 0", overflowWrap: "anywhere" };
  return (
    <AppShell>
      <div className={styles.page}><div className={styles.container}>
        <TypeSwitcher kind="ticket" current="khac" />
        <div className={styles.eyebrow}>// Tickets · bản nháp</div>
        <h1 className={styles.title}>Yêu cầu từ đối tác {newCount > 0 && <span style={{ color: "#ff7a1a" }}>({newCount})</span>}</h1>
        <p style={{ fontSize: 13, margin: "0 0 10px" }}>Link gửi cho đối tác: <b>/newrequest</b> · claim, gỡ bài, conflict, artist profile, yêu cầu nền tảng, khác. <Link href="/tickets/khai-bao-ban-quyen">← Khai báo bản quyền</Link></p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 12px" }}>
          {TABS.map(([k, l]) => <button key={k} type="button" className={tab === k ? styles.btnPrimary : styles.btnSecondary} onClick={() => setTab(k)}>{l}{k === "new" && newCount ? ` (${newCount})` : ""}</button>)}
        </div>
        {err && <div style={{ color: "#c33", marginBottom: 8 }}>{err}</div>}
        {msg && <div style={{ color: "#2a8a4a", marginBottom: 8 }}>{msg}</div>}
        {!rows.length && !err && <div style={{ opacity: 0.7, fontSize: 14 }}>Chưa có yêu cầu nào.</div>}
        {rows.map((r) => { const p = r.payload || {}, isOpen = open === r.id; return (
          <div key={r.id} style={{ border: "1px solid var(--border, #444)", borderRadius: 10, padding: "10px 12px", margin: "0 0 8px" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", flexWrap: "wrap" }} onClick={() => setOpen(isOpen ? null : r.id)}>
              <b>{r.code}</b><span style={{ fontSize: 12, opacity: 0.8 }}>{REQUEST_KINDS[r.kind]?.vi}</span>
              <span style={{ flex: 1, minWidth: 160 }}>{requestTitle(p)}</span>
              <span style={{ fontSize: 12, opacity: 0.8 }}>{r.sender_name} · {r.label} · {fmt(r.created_at)}</span>
              {(r.edit_count || 0) > 0 && <span title={r.updated_at ? "Đối tác sửa lúc " + fmt(r.updated_at) : ""} style={{ fontSize: 11.5, fontWeight: 800, color: "#1d4f8f", background: "#e3efff", borderRadius: 8, padding: "1px 7px" }}>✏️ đã sửa{r.edit_count > 1 ? ` ×${r.edit_count}` : ""}</span>}
              <span style={{ fontSize: 12 }}>{r.status === "new" ? "🟠 chờ" : r.status === "ticket" ? "✅ ticket" : "⛔ từ chối"}</span>
            </div>
            {isOpen && (<div style={{ marginTop: 8 }}>
              <div style={line}><b>Người gửi:</b> {r.sender_name} · {r.sender_role} · {r.contact_email} · Label {r.label}</div>
              {r.kind === "artist_profile" ? (<>
                <div style={line}><b>Loại:</b> {requestTypeLabel(p.request_type)} · <b>Nền tảng:</b> {(p.platforms || []).join(", ") || "—"}</div>
                {Object.entries(p.values || {}).map(([k, v]) => <div key={k} style={{ ...line, whiteSpace: "pre-wrap" }}><b>{k}:</b> {typeof v === "object" ? Object.entries(v).map(([pk, x]) => `${pk}: ${x}`).join(" | ") : v}</div>)}
                {p.note && <div style={{ ...line, whiteSpace: "pre-wrap" }}><b>Ghi chú:</b>{"\n"}{p.note}</div>}
              </>) : (REQUEST_KINDS[r.kind]?.fields || []).filter((fl) => p[fl.key]).map((fl) => <div key={fl.key} style={{ ...line, whiteSpace: "pre-wrap" }}><b>{fl.label}:</b>{fl.type === "textarea" ? "\n" : " "}{p[fl.key]}</div>)}
              {p.proof && <div style={line}><b>Minh chứng:</b> <a href={p.proof} target="_blank" rel="noreferrer">{p.proof}</a></div>}
              {r.reject_reason && <div style={line}><b>Lý do từ chối:</b> {r.reject_reason}</div>}
              {r.handled_by && <div style={{ ...line, opacity: 0.7 }}>Xử lý bởi {r.handled_by} · {r.handled_at ? fmt(r.handled_at) : ""}</div>}
              {r.status === "ticket" && <div style={line}><Link href={routeOf(r.kind)}>Mở danh sách ticket →</Link></div>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                {r.status === "new" && <button className={styles.btnPrimary} disabled={busy} onClick={() => act({ action: "convert", id: r.id }, "Đã tạo ticket.")}>Tạo ticket</button>}
                {r.status === "new" && <><input placeholder="Lý do từ chối (gửi cho người gửi)" value={reason} onChange={(e) => setReason(e.target.value)} style={{ minWidth: 220, padding: "6px 8px" }} /><button className={styles.btnSecondary} disabled={busy} onClick={() => act({ action: "reject", id: r.id, reason }, "Đã từ chối.")}>Từ chối</button></>}
                {r.status === "rejected" && <button className={styles.btnSecondary} disabled={busy} onClick={() => act({ action: "reopen", id: r.id }, "Đã mở lại.")}>Mở lại</button>}
              </div>
            </div>)}
          </div>); })}
      </div></div>
    </AppShell>
  );
}
