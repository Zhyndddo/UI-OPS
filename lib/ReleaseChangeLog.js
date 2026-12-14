"use client";

import { useState } from "react";
import { supabase } from "./supabaseClient";

// Round 809 — dev-only "who changed what" panel on the release page. One block per day, one short line per field.
export default function ReleaseChangeLog({ releaseId }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const [names, setNames] = useState({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next || rows || busy) return;
    setBusy(true); setErr("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/release-change-log", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ releaseId }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
      setRows(j.days); setNames(j.names || {});
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const who = (by) => (by ? names[by] || by.slice(0, 8) : "hệ thống / server");
  return (
    <div style={{ margin: "18px 0 0", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 12px", fontSize: 13 }}>
      <button type="button" onClick={toggle} style={{ background: "none", border: "none", color: "inherit", fontWeight: 700, cursor: "pointer", padding: 0 }}>
        {open ? "▾" : "▸"} Lịch sử thay đổi (dev)
      </button>
      {open && (
        <div style={{ marginTop: 8 }}>
          {busy && <div>Đang tải…</div>}
          {err && <div style={{ color: "#d33" }}>{err}</div>}
          {rows && rows.length === 0 && <div style={{ color: "var(--text-faint)" }}>Chưa có thay đổi nào được ghi (log chỉ ghi từ lúc chạy SQL Round 809).</div>}
          {(rows || []).map((r) => (
            <div key={r.day} style={{ marginBottom: 8 }}>
              <b>{r.day}</b>
              {Object.entries(r.changes || {}).sort((a, b) => String(a[1]?.at).localeCompare(String(b[1]?.at))).map(([k, v]) => (
                <div key={k} style={{ paddingLeft: 12 }}>
                  <span style={{ fontFamily: "monospace" }}>{k}</span> — {who(v.by)} · {v.at}{v.n > 1 ? ` · ${v.n} lần` : ""}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
