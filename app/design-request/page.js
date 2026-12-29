"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";

// Round 898 — order a design / video from the app. The request is written into the team's tab of the Google Sheet "2026 REQUEST DESIGN & VIDEO - VIEENT"
// (same columns as the sheet's own input row) and logged in the sheet's OLD layout below, with the status read back from the sheet.
const card = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, marginBottom: 14 };
const btn = { padding: "9px 18px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: "pointer" };
const btn2 = { ...btn, background: "transparent", color: "inherit", border: "1px solid var(--border)", fontWeight: 700 };
const th = { textAlign: "left", padding: "6px 8px", fontSize: 11, color: "var(--text-faint)", fontWeight: 700, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
const td = { padding: "6px 8px", fontSize: 12.5, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
const STATUS_COLOR = { REQUEST: "#8a8a8a", RECEIVE: "#3b82f6", PROCESS: "#f59e0b", COMPLETE: "#22a55b", REFUND: "#d9534f", ARCHIVED: "#6b7280" };
const fmtDate = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ""; };
const fmtTs = (s) => { try { return new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false }); } catch { return ""; } };

async function api(path, opts = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(path, { ...opts, headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json", ...(opts.headers || {}) } });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, j };
}

export default function DesignRequestPage() {
  const [scope, setScope] = useState("mine");
  const [rows, setRows] = useState([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState("");
  const [skips, setSkips] = useState([]);
  const [retrying, setRetrying] = useState("");

  const loadList = useCallback(async (sc) => {
    const r = await api(`/api/design-request?scope=${sc}`);
    if (r.ok) { setRows(r.j.rows || []); setTableMissing(!!r.j.tableMissing); }
  }, []);
  const loadSkips = useCallback(async () => { const r = await api("/api/design-request?scope=skips"); if (r.ok) setSkips(r.j.rows || []); }, []);
  useEffect(() => { loadList(scope); }, [scope, loadList]);
  useEffect(() => { loadSkips(); }, [loadSkips]);
  const retry = async (id) => {
    setRetrying(id);
    const r = await api("/api/design-request/mirror", { method: "POST", body: JSON.stringify({ ticketId: id }) });
    setRetrying("");
    setMsg(r.j?.ok ? "Đã chép sang sheet." : (r.j?.skipped || r.j?.error || "Chưa được."));
    loadSkips(); loadList(scope);
  };
  const sync = async () => {
    setSyncing(true); setMsg("");
    const r = await api("/api/design-request/sync", { method: "POST", body: "{}" });
    setSyncing(false);
    setMsg(r.ok ? `Đã kiểm tra ${r.j.checked} yêu cầu, ${r.j.changed} đổi trạng thái.` : (r.j.error || "Không cập nhật được."));
    loadList(scope);
  };

  return (
    <AppShell>
      <div style={{ maxWidth: 1180, margin: "0 auto", padding: "16px 16px 40px" }}>
        <h2 style={{ margin: "0 0 4px" }}>Sheet log — Design request</h2>
        <div style={{ color: "var(--text-faint)", fontSize: 13, marginBottom: 14 }}>
          Mỗi yêu cầu tạo ở <a href="/tickets/design/new" style={{ color: "inherit", fontWeight: 700 }}>Create Design Request</a> được chép sang Google Sheet &ldquo;2026 REQUEST DESIGN &amp; VIDEO - VIEENT&rdquo; (team và user lấy theo tài khoản đăng nhập) và lưu lại ở đây theo layout cũ. Designer vẫn nhận / làm / hoàn tất trong sheet; bấm &ldquo;Cập nhật&rdquo; để xem trạng thái mới.
        </div>
        {skips.length > 0 && (
          <div style={{ ...card, borderColor: "#f59e0b" }}>
            <b>Chưa chép sang sheet ({skips.length})</b>
            <div style={{ fontSize: 12, color: "var(--text-faint)", margin: "2px 0 8px" }}>Ticket đã tạo bình thường, nhưng dòng trong Google Sheet chưa có. Sửa nguyên nhân rồi bấm Thử lại.</div>
            {skips.map((r) => (
              <div key={r.ticket_id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "6px 0", borderTop: "1px solid var(--border)", fontSize: 13 }}>
                <span style={{ minWidth: 150, fontWeight: 700 }}>{r.summary || "(ticket)"}</span>
                <span style={{ flex: 1, minWidth: 220 }}>{r.reason}</span>
                <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{r.created_by_name} · {fmtTs(r.created_at)}</span>
                <button type="button" style={btn2} disabled={retrying === r.ticket_id} onClick={() => retry(r.ticket_id)}>{retrying === r.ticket_id ? "…" : "Thử lại"}</button>
              </div>
            ))}
          </div>
        )}
        <div style={card}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
            <button type="button" style={{ ...btn2, background: scope === "mine" ? "rgba(255,122,26,0.15)" : "transparent" }} onClick={() => setScope("mine")}>Của tôi</button>
            <button type="button" style={{ ...btn2, background: scope === "all" ? "rgba(255,122,26,0.15)" : "transparent" }} onClick={() => setScope("all")}>Tất cả</button>
            <button type="button" style={btn2} disabled={syncing} onClick={sync}>{syncing ? "Đang đọc sheet…" : "↻ Cập nhật trạng thái từ sheet"}</button>
            {msg && <span style={{ fontSize: 13 }}>{msg}</span>}
          </div>
          {tableMissing && <div style={{ fontSize: 13, color: "#d9534f", marginBottom: 8 }}>Bảng design_requests chưa được tạo (chạy sql/pending/add-round898-design-requests.sql).</div>}
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 980 }}>
              <thead><tr>{["Request date", "Priority", "TASK", "Platform", "Size", "Executor", "Description", "Start", "Deadline", "User", "Trạng thái", "code"].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td style={td}>{fmtTs(r.requested_at)}</td>
                    <td style={td}>{r.priority}</td>
                    <td style={{ ...td, whiteSpace: "pre-line", minWidth: 190 }}>{r.task}</td>
                    <td style={td}>{r.platform}</td>
                    <td style={td}>{r.ratio}</td>
                    <td style={td}>{r.executor}</td>
                    <td style={{ ...td, maxWidth: 260 }} title={r.description}><div style={{ maxHeight: 54, overflow: "hidden", whiteSpace: "pre-line" }}>{r.description}</div></td>
                    <td style={td}>{fmtDate(r.start_date)}</td>
                    <td style={td}>{fmtDate(r.deadline)}</td>
                    <td style={td}>{r.user_name}{scope === "all" && r.created_by_name && r.created_by_name !== r.user_name ? <div style={{ fontSize: 11, color: "var(--text-faint)" }}>gửi bởi {r.created_by_name}</div> : null}</td>
                    <td style={td}><span style={{ background: STATUS_COLOR[r.status] || "#888", color: "#fff", borderRadius: 999, padding: "2px 9px", fontSize: 11.5, fontWeight: 800 }}>{r.status}</span></td>
                    <td style={{ ...td, maxWidth: 150, wordBreak: "break-all", fontSize: 11, color: "var(--text-faint)" }}>{r.code}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td style={td} colSpan={12}>Chưa có yêu cầu nào.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
