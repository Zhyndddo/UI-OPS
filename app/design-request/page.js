"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";

// Round 898 — order a design / video from the app. The request is written into the team's tab of the Google Sheet "2026 REQUEST DESIGN & VIDEO - VIEENT"
// (same columns as the sheet's own input row) and logged in the sheet's OLD layout below, with the status read back from the sheet.
const card = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, marginBottom: 14 };
const inp = { width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid var(--border-strong, var(--border))", borderRadius: 8, background: "var(--bg-input, var(--bg))", color: "var(--text)", fontSize: 14 };
const lab = { display: "block", fontSize: 12, fontWeight: 700, margin: "10px 0 4px", color: "var(--text-faint)" };
const btn = { padding: "9px 18px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: "pointer" };
const btn2 = { ...btn, background: "transparent", color: "inherit", border: "1px solid var(--border)", fontWeight: 700 };
const th = { textAlign: "left", padding: "6px 8px", fontSize: 11, color: "var(--text-faint)", fontWeight: 700, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
const td = { padding: "6px 8px", fontSize: 12.5, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
const STATUS_COLOR = { REQUEST: "#8a8a8a", RECEIVE: "#3b82f6", PROCESS: "#f59e0b", COMPLETE: "#22a55b", REFUND: "#d9534f", ARCHIVED: "#6b7280" };
const today = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const fmtDate = (s) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ""; };
const fmtTs = (s) => { try { return new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false }); } catch { return ""; } };

async function api(path, opts = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(path, { ...opts, headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json", ...(opts.headers || {}) } });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, j };
}

export default function DesignRequestPage() {
  const [meta, setMeta] = useState(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ team: "", user: "", typeRequest: "Create new", platform: "", designType: "", ratio: "", project: "", artist: "", description: "", priority: "Normal", deadline: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [scope, setScope] = useState("mine");
  const [rows, setRows] = useState([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState("");

  const loadList = useCallback(async (sc) => {
    const r = await api(`/api/design-request?scope=${sc}`);
    if (r.ok) { setRows(r.j.rows || []); setTableMissing(!!r.j.tableMissing); }
  }, []);
  useEffect(() => {
    (async () => {
      const r = await api("/api/design-request?meta=1");
      if (!r.ok) { setErr(r.j.error || "Không tải được danh sách từ sheet."); return; }
      setMeta(r.j);
      // default team + user from the account's e-mail (BACKLOG user list)
      const mine = (r.j.people || []).filter((p) => p.email && p.email === r.j.me.email);
      const team = (mine.find((p) => p.team) || {}).team || "";
      setF((x) => ({ ...x, team, user: team ? (mine.find((p) => p.team === team) || {}).name || "" : "" }));
    })();
  }, []);
  useEffect(() => { loadList(scope); }, [scope, loadList]);

  const L = meta && f.team ? meta.teams[f.team] : null;
  const hint = useMemo(() => {
    if (!meta || !f.platform || !f.designType) return null;
    return (meta.catalog || []).find((c) => c.platform === f.platform && c.type === f.designType && (!f.ratio || !c.ratio || c.ratio === f.ratio)) || null;
  }, [meta, f.platform, f.designType, f.ratio]);
  useEffect(() => { if (hint && hint.ratio && !f.ratio && L && L.ratios.includes(hint.ratio)) setF((x) => ({ ...x, ratio: hint.ratio })); }, [hint]);   // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setTeam = (e) => { const team = e.target.value; const mine = (meta?.people || []).find((p) => p.email === meta?.me?.email && p.team === team); setF((x) => ({ ...x, team, user: mine ? mine.name : "", platform: "", designType: "", ratio: "" })); };
  const ready = f.team && f.user && f.platform && f.designType && f.project.trim() && f.deadline;
  const send = async () => {
    setBusy(true); setMsg(""); setDone(null);
    const r = await api("/api/design-request", { method: "POST", body: JSON.stringify(f) });
    setBusy(false);
    if (!r.ok) { setMsg(r.j.error || "Gửi không được."); return; }
    setDone(r.j);
    setF((x) => ({ ...x, project: "", artist: "", description: "", ratio: "" }));
    loadList(scope);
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
        <h2 style={{ margin: "0 0 4px" }}>Design request</h2>
        <div style={{ color: "var(--text-faint)", fontSize: 13, marginBottom: 14 }}>
          Đặt yêu cầu thiết kế / video ngay trong app. Yêu cầu được ghi vào Google Sheet &ldquo;2026 REQUEST DESIGN &amp; VIDEO - VIEENT&rdquo; (tab của team bạn) đúng như khi nhập tay, và lưu lại bên dưới theo layout cũ. Designer vẫn nhận / làm / hoàn tất trong sheet; bấm &ldquo;Cập nhật&rdquo; để xem trạng thái mới.
        </div>
        {err && <div style={{ ...card, borderColor: "#d9534f" }}>⚠️ {err}</div>}
        {!meta && !err && <div style={card}>Đang tải danh sách từ sheet…</div>}
        {meta && (
          <div style={card}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              <div><label style={lab}>Team (tab của sheet)</label>
                <select style={inp} value={f.team} onChange={setTeam}><option value="">— chọn —</option>{["Artist", "Social", "Other"].map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label style={lab}>Người gửi (User)</label>
                <select style={inp} value={f.user} onChange={set("user")} disabled={!L}><option value="">— chọn —</option>{(L?.users || []).map((u) => <option key={u}>{u}</option>)}</select></div>
              <div><label style={lab}>Loại yêu cầu</label>
                <select style={inp} value={f.typeRequest} onChange={set("typeRequest")}>{meta.typeRequests.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label style={lab}>Mức ưu tiên</label>
                <select style={inp} value={f.priority} onChange={set("priority")}>{meta.priorities.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label style={lab}>Platform</label>
                <select style={inp} value={f.platform} onChange={set("platform")} disabled={!L}><option value="">— chọn —</option>{(L?.platforms || []).map((u) => <option key={u}>{u}</option>)}</select></div>
              <div><label style={lab}>Design type</label>
                <select style={inp} value={f.designType} onChange={set("designType")} disabled={!L}><option value="">— chọn —</option>{(L?.types || []).map((u) => <option key={u}>{u}</option>)}</select></div>
              <div><label style={lab}>Tỉ lệ (Size)</label>
                <select style={inp} value={f.ratio} onChange={set("ratio")} disabled={!L}><option value="">— không chọn —</option>{(L?.ratios || []).map((u) => <option key={u}>{u}</option>)}</select>
                {hint && <div style={{ fontSize: 11, marginTop: 4, color: "var(--text-faint)" }}>Gợi ý từ danh mục: {[hint.ratio, hint.size].filter(Boolean).join(" · ") || "chưa có kích thước"}</div>}</div>
              <div><label style={lab}>Deadline mong muốn</label>
                <input type="date" style={inp} min={today()} value={f.deadline} onChange={set("deadline")} /></div>
            </div>
            <label style={lab}>Project (tên đầy đủ của dự án)</label>
            <input style={inp} value={f.project} maxLength={300} onChange={set("project")} placeholder="Ví dụ: Xuân Này Cưới Thôi Remix" />
            <label style={lab}>Artist</label>
            <input style={inp} value={f.artist} maxLength={300} onChange={set("artist")} placeholder="Ví dụ: Hoàng Oanh x Vũ Chí Thức" />
            <label style={lab}>Mô tả — thông tin hiển thị trên thiết kế (lyrics, link Drive, số liệu…)</label>
            <textarea style={{ ...inp, minHeight: 120, resize: "vertical" }} value={f.description} maxLength={6000} onChange={set("description")} />
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 12, flexWrap: "wrap" }}>
              <button type="button" style={{ ...btn, opacity: ready && !busy ? 1 : 0.5 }} disabled={!ready || busy} onClick={send}>{busy ? "Đang ghi vào sheet…" : "Gửi yêu cầu"}</button>
              {msg && <span style={{ fontSize: 13, color: "#d9534f" }}>{msg}</span>}
            </div>
            {done && <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: "rgba(34,165,91,0.12)", border: "1px solid #22a55b", fontSize: 13 }}>
              ✅ Đã ghi vào tab <b>{done.tab}</b> (dòng {done.row}). Mã: <code style={{ wordBreak: "break-all" }}>{done.code}</code>
              {!done.logged && <div style={{ color: "#d9534f", marginTop: 4 }}>Chưa lưu được bản ghi trong app ({done.logError || "bảng design_requests chưa tạo"}) nhưng dòng trong sheet đã có.</div>}
            </div>}
          </div>
        )}

        <div style={card}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
            <b>Yêu cầu đã gửi (layout cũ)</b>
            <button type="button" style={{ ...btn2, background: scope === "mine" ? "rgba(255,122,26,0.15)" : "transparent" }} onClick={() => setScope("mine")}>Của tôi</button>
            <button type="button" style={{ ...btn2, background: scope === "all" ? "rgba(255,122,26,0.15)" : "transparent" }} onClick={() => setScope("all")}>Tất cả</button>
            <button type="button" style={btn2} disabled={syncing} onClick={sync}>{syncing ? "Đang đọc sheet…" : "↻ Cập nhật trạng thái từ sheet"}</button>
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
