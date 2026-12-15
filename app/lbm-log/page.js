"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "../../lib/AppShell";
import LoadingSkeleton from "../../lib/LoadingSkeleton";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../lib/AuthContext";
import styles from "../shared.module.css";

// Round 831 — who used LabelMaster (dev / admin). One row per person, release and day; the actions inside with counts.
const th = { textAlign: "left", padding: "6px 10px", fontSize: 11, color: "var(--text-faint)", fontWeight: 600, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
const td = { padding: "6px 10px", fontSize: 13, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
const LABEL = { create: "Tạo bản nháp", link: "Liên kết", unlink: "Gỡ liên kết", search: "Tìm trên LBM" };

export default function LbmLogPage() {
  const { profile } = useAuth();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [sq, setSq] = useState("");
  useEffect(() => { const t = setTimeout(() => setSq(q.trim()), 350); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    setErr("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/lbm-log${sq ? `?q=${encodeURIComponent(sq)}` : ""}`, { headers: { Authorization: `Bearer ${session?.access_token || ""}` } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setRows(j.rows || []);
    } catch (e) { setErr(e.message); setRows([]); }
  }, [sq]);
  useEffect(() => { load(); }, [load]);

  const allowed = ["dev", "admin", "superadmin"].includes(profile?.role);
  return (
    <AppShell>
      <div className={styles.page}><div className={styles.container}>
        <div className={styles.eyebrow}>// LabelMaster</div>
        <h1 className={styles.title}>Ai đã dùng LabelMaster</h1>
        <p style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 12 }}>
          Mỗi dòng là một người, một sản phẩm, một ngày; bên trong là các thao tác (số lần, thành công / lỗi, giờ cuối). Không lưu giá trị đã sửa. Việc chạy nền của hệ thống ghi là “hệ thống”.
        </p>
        {!allowed && profile ? <div className={styles.emptyState}>Chỉ dev / admin xem được trang này.</div> : <>
          <input className={styles.input} style={{ maxWidth: 360, marginBottom: 12 }} placeholder="Tìm người / DID / bài / mã LBM / thao tác" value={q} onChange={(e) => setQ(e.target.value)} />
          {err && <div style={{ color: "#d13b3b", marginBottom: 10 }}>{err}</div>}
          {rows === null ? <LoadingSkeleton /> : rows.length === 0 ? <div className={styles.emptyState}>Chưa có dòng nào{sq ? " khớp tìm kiếm" : ""}.</div> : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><th style={th}>Ngày</th><th style={th}>Ai</th><th style={th}>Sản phẩm</th><th style={th}>LBM</th><th style={th}>Thao tác</th></tr></thead>
                <tbody>{rows.map((r, i) => (
                  <tr key={i}>
                    <td style={td}>{r.day.split("-").reverse().join("/")}</td>
                    <td style={td}>{r.who}<div style={{ fontSize: 11, color: "var(--text-faint)" }}>{r.via === "api_key" ? "khóa server" : r.via === "system" ? "chạy nền" : "đăng nhập LBM của họ"}</div></td>
                    <td style={td}>{r.release ? <Link href={`/releases/${r.release_id}`} className={styles.rowLink}>{r.release.title}</Link> : "—"}<div style={{ fontSize: 11, color: "var(--text-faint)" }}>{r.release?.did || ""}</div></td>
                    <td style={td}>{r.lbm_product_id ? <a href={`https://vieent.labelmaster.app/products/${r.lbm_product_id}`} target="_blank" rel="noreferrer">#{r.lbm_product_id}</a> : "—"}</td>
                    <td style={td}>{Object.entries(r.entries || {}).map(([k, v]) => <div key={k}>{LABEL[k] || k} ×{v.n}{v.fail ? <span style={{ color: "#d13b3b" }}> ({v.fail} lỗi)</span> : ""} <span style={{ color: "var(--text-faint)" }}>· {v.at}</span></div>)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </>}
      </div></div>
    </AppShell>
  );
}
