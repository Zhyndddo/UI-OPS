"use client";
// Round 697 — AR side of the release-info forms ("Thông tin phát hành", step 2 of /khai-bao).
//   <ReleaseInfoBoard />            list with Pending / Confirmed / Rejected tabs (shown inside the "Khai báo bản quyền" ticket page)
//   <ReleaseInfoPanel releaseId />  the same card for ONE release (release detail page tab "Hồ sơ phát hành")
import { Linkified } from "./Linkify";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabaseClient";
import LoadingSkeleton from "./LoadingSkeleton";
import { infoBlocks } from "./releaseInfoDocs";
import { useRightsCounts } from "./RightsCounters";
import styles from "../app/shared.module.css";

const TABS = [["submitted", "Pending"], ["confirmed", "Confirmed"], ["rejected", "Rejected"], ["archived", "Archived"], ["all", "All"]];   // Round 810 — Archived = rejected, no action for 30 days
const fmt = (s) => (s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "");

async function api(path, opts = {}) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}`, ...(opts.headers || {}) } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
  return j;
}
const isUrl = (v) => /^https?:\/\//i.test(String(v || ""));

function Card({ row, onChanged, showRelease = true }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState(null);   // Round 778: { loading, items, note, err } — what "Confirm" will fill, shown before it is written
  const a = row.answers || {};
  async function askConfirm() {
    setPlan({ loading: true }); setMsg("");
    try { const j = await api("/api/release-info/admin", { method: "POST", body: JSON.stringify({ action: "preview", id: row.id }) }); setPlan({ items: j.items || [], note: j.note || [] }); }
    catch (e) { setPlan({ err: e.message }); }
  }
  const rel = row.release;
  async function act(action) {
    setBusy(true); setMsg("");
    try {
      const j = await api("/api/release-info/admin", { method: "POST", body: JSON.stringify({ action, id: row.id }) });
      if (action === "confirm") setMsg((j.filled?.length ? `Đã xác nhận. Đã điền vào sản phẩm: ${j.filled.join(", ")}.` : "Đã xác nhận (các ô của sản phẩm đã có dữ liệu nên không ghi đè).") + (j.note?.length ? ` ⚠️ ${j.note.join("; ")}.` : ""));
      onChanged();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  // after the "03." heading: the filled-in metadata / promo / design rows
  const all = infoBlocks(a); const start = all.findIndex((b) => b.t === "h1" && b.text.startsWith("03."));
  const detail = start >= 0 ? all.slice(start + 1) : all;
  const docs = row.docs || {};
  return (
    <div aria-busy={busy} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, marginBottom: 12, opacity: busy ? 0.6 : 1, pointerEvents: busy ? "none" : "auto", transition: "opacity .15s" }}>
      {busy && <div role="status" style={{ position: "sticky", top: 8, zIndex: 5, margin: "-4px 0 10px", padding: "8px 12px", borderRadius: 8, background: "rgba(255,138,0,0.14)", border: "1px solid #ff8a00", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}><span className="spin-dot" style={{ display: "inline-block", width: 12, height: 12, border: "2px solid #ff8a00", borderTopColor: "transparent", borderRadius: "50%", animation: "ops-spin 0.8s linear infinite" }} />Đang xử lý… vui lòng đợi (không đóng trang)</div>}
      <style>{"@keyframes ops-spin { to { transform: rotate(360deg); } }"}</style>
      {plan && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setPlan(null)}>
          <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(620px, 100%)", maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Dữ liệu sẽ được điền vào sản phẩm</div>
            <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 4 }}>Chỉ điền các ô còn TRỐNG của sản phẩm; ô đã có dữ liệu được giữ nguyên.</div>
            {plan.loading && <div style={{ marginTop: 12, fontSize: 13 }}>Đang kiểm tra…</div>}
            {plan.err && <div style={{ marginTop: 12, color: "#ff5c5c", fontSize: 13 }}>{plan.err}</div>}
            {plan.items && (<>
              {plan.items.filter((x) => x.fill).length === 0 && <div style={{ marginTop: 12, fontSize: 13 }}>Không có ô nào cần điền (sản phẩm đã có dữ liệu hoặc form không có thông tin).</div>}
              {plan.items.filter((x) => x.fill).map((x) => <div key={x.key} style={{ marginTop: 8, padding: "7px 10px", border: "1px solid #2e7d32", borderRadius: 8, fontSize: 13 }}>✅ <b>{x.label}</b>: {x.form}</div>)}
              {plan.items.filter((x) => !x.fill).length > 0 && <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700 }}>Giữ nguyên (sản phẩm đã có dữ liệu):</div>}
              {plan.items.filter((x) => !x.fill).map((x) => <div key={x.key} style={{ marginTop: 6, padding: "6px 10px", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, opacity: 0.85 }}><b>{x.label}</b>: sản phẩm “{x.current}” · form “{x.form}”</div>)}
              {plan.note.map((n, i) => <div key={i} style={{ marginTop: 8, fontSize: 12, color: "#ff9d5c" }}>⚠ {n}</div>)}
            </>)}
            <div style={{ marginTop: 14, display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button className={styles.btnSecondary} onClick={() => setPlan(null)}>Hủy</button>
              {plan.items && <button className={styles.btnPrimary || styles.btnSecondary} onClick={() => { setPlan(null); act("confirm"); }} disabled={busy}>✓ Xác nhận & điền</button>}
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
        <b style={{ fontSize: 15 }}>{a.song_title || rel?.title || "—"}</b>
        <span style={{ color: "var(--text-faint)", fontSize: 12 }}>{a.performer || rel?.main_artist || ""}{rel?.did ? ` · ${rel.did}` : ""}</span>
        {a.sender_name && <span style={{ fontSize: 12 }}>👤 Người gửi: <b>{a.sender_name}</b>{a.contact_email ? ` · ${a.contact_email}` : ""}</span>}
        {row.source === "demo" && <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 6, background: "#fff4d6", color: "#7a5b00" }}>DEMO</span>}
        <span className={styles.statusBadge}>{row.status === "submitted" ? "Pending" : row.status}</span>
        <span style={{ color: "var(--text-faint)", fontSize: 12 }}>Gửi {fmt(row.submitted_at || row.updated_at)}{row.confirmed_at ? ` · xử lý ${fmt(row.confirmed_at)}${row.confirmed_by_name ? " bởi " + row.confirmed_by_name : ""}` : ""}</span>
      </div>
      <div style={{ fontSize: 12, marginTop: 6, color: "var(--text-faint)" }}>
        Phát hành: {[a.release_date && a.release_date.split("-").reverse().join("/"), a.release_time].filter(Boolean).join(" ") || "—"} · Thể loại: {(a.genres || []).filter(Boolean).join(", ") || "—"} · Loại dự án: {a.project_kind || "—"}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8, fontSize: 12 }}>
        {docs.pdf && <a href={docs.pdf} target="_blank" rel="noreferrer">📄 PDF (Drive)</a>}
        {docs.info_docx && <a href={docs.info_docx} target="_blank" rel="noreferrer">📝 Thông tin phát hành (Drive)</a>}
        {docs.metadata_docx && <a href={docs.metadata_docx} target="_blank" rel="noreferrer">📝 Metadata / Lyrics (Drive)</a>}
        {rel?.drive_link && <a href={rel.drive_link} target="_blank" rel="noreferrer">📁 Thư mục sản phẩm</a>}
        {showRelease && row.release_id && <Link href={`/releases/${row.release_id}`}>↗ Mở sản phẩm</Link>}
        {!docs.pdf && !docs.info_docx && <span style={{ color: "var(--text-faint)" }}>Chưa có file tài liệu trên Drive.</span>}
      </div>
      <div style={{ marginTop: 8 }}><button className={styles.btnSmall} onClick={() => setOpen((o) => !o)}>{open ? "Ẩn chi tiết" : "Xem chi tiết đã điền"}</button></div>
      {open && (
        <div style={{ marginTop: 8, fontSize: 12, lineHeight: 1.6, borderTop: "1px solid var(--border)", paddingTop: 8 }}>
          {detail.map((b, i) => b.t === "h2" ? <div key={i} style={{ fontWeight: 800, marginTop: 8 }}>{b.text}</div>
            : b.t === "kv" ? <div key={i}><b>{b.k}:</b> <Linkified text={b.v} /></div>
            : b.t === "gap" ? null : <div key={i} style={{ color: "var(--text-faint)" }}><Linkified text={b.text} /></div>)}
        </div>
      )}
      <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        {row.status === "submitted" && <>
          <button className={styles.btnPrimary || styles.btnSecondary} onClick={askConfirm} disabled={busy}>{busy ? "⏳ Đang xác nhận…" : "✓ Confirm & fill empty product fields"}</button>
          <button className={styles.btnSecondary} onClick={() => act("reject")} disabled={busy}>Reject</button>
        </>}
        {row.status !== "submitted" && <button className={styles.btnSecondary} onClick={() => act("reopen")} disabled={busy}>Reopen</button>}
        {msg && <span style={{ fontSize: 12, color: msg.startsWith("Đã") ? "var(--text-faint)" : "#d13b3b" }}>{msg}</span>}
      </div>
    </div>
  );
}

export { Card as InfoCard };

// Round 830 — compact read-only view of an info form (meta line, Drive documents, the filled-in rows on demand); used INSIDE the merged "Sản phẩm mới" ticket
export function InfoSummary({ row }) {
  const [open, setOpen] = useState(false);
  const a = row.answers || {}, docs = row.docs || {}, rel = row.release;
  const all = infoBlocks(a); const start = all.findIndex((b) => b.t === "h1" && b.text.startsWith("03."));
  const detail = start >= 0 ? all.slice(start + 1) : all;
  return (
    <div style={{ fontSize: 12, lineHeight: 1.6 }}>
      <div style={{ color: "var(--text-faint)" }}>
        Phát hành: {[a.release_date && a.release_date.split("-").reverse().join("/"), a.release_time].filter(Boolean).join(" ") || "—"} · Thể loại: {(a.genres || []).filter(Boolean).join(", ") || "—"} · Loại dự án: {a.project_kind || "—"}
        {a.sender_name ? ` · Người gửi: ${a.sender_name}` : ""}
      </div>
      {(a.tiktok_demo_date || (a.demo_links || []).length > 0 || (a.preview_extra || []).length > 0 || (a.profiles || []).length > 0) && (
        <div style={{ color: "var(--text-faint)" }}>
          {[a.tiktok_demo_date && `Demo TikTok: ${a.tiktok_demo_date.split("-").reverse().join("/")}`, (a.demo_links || []).length > 0 && `Link sound demo: ${a.demo_links.length}`, (a.preview_extra || []).length > 0 && `Preview thêm: ${a.preview_extra.join(", ")}`, (a.profiles || []).length > 0 && `Profile: ${a.profiles.length}`].filter(Boolean).join(" · ")}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
        {docs.pdf && <a href={docs.pdf} target="_blank" rel="noreferrer">📄 PDF (Drive)</a>}
        {docs.info_docx && <a href={docs.info_docx} target="_blank" rel="noreferrer">📝 Thông tin phát hành (Drive)</a>}
        {docs.metadata_docx && <a href={docs.metadata_docx} target="_blank" rel="noreferrer">📝 Metadata / Lyrics (Drive)</a>}
        {rel?.drive_link && <a href={rel.drive_link} target="_blank" rel="noreferrer">📁 Thư mục sản phẩm</a>}
      </div>
      <button type="button" className={styles.btnSmall} style={{ marginTop: 6 }} onClick={() => setOpen((o) => !o)}>{open ? "Ẩn chi tiết" : "Xem chi tiết đã điền"}</button>
      {open && (
        <div style={{ marginTop: 6, borderTop: "1px solid var(--border)", paddingTop: 6 }}>
          {detail.map((b, i) => b.t === "h2" ? <div key={i} style={{ fontWeight: 800, marginTop: 8 }}>{b.text}</div>
            : b.t === "kv" ? <div key={i}><b>{b.k}:</b> <Linkified text={b.v} /></div>
            : b.t === "gap" ? null : <div key={i} style={{ color: "var(--text-faint)" }}><Linkified text={b.text} /></div>)}
        </div>
      )}
    </div>
  );
}

export default function ReleaseInfoBoard() {
  const [tab, setTab] = useState("submitted");
  useEffect(() => { try { const t = new URLSearchParams(window.location.search).get("tab"); if (t && ["submitted", "confirmed", "rejected", "archived", "all"].includes(t)) setTab(t); } catch (e) { /* ignore */ } }, []);   // Round 810 — link from the dashboard counters
  const [counts, reloadCounts] = useRightsCounts();
  const tabNum = { submitted: counts?.info?.pending, rejected: counts?.info?.rejected, archived: counts?.info?.archived };
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try { setRows((await api(`/api/release-info/admin?list=${tab}${search.trim() ? `&q=${encodeURIComponent(search.trim())}` : ""}`)).rows || []); }
    catch (e) { setErr(e.message); setRows([]); }
    setLoading(false);
  }, [tab, search]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const reloadAll = useCallback(async () => { await load(); reloadCounts(); }, [load, reloadCounts]);
  return (
    <div>
      <p style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 14 }}>
        Step 2 of the artist form (Thông tin phát hành): metadata, lyrics, release time, files uploaded to the product's Drive folder, PDF + Word files. Check it, then Confirm — empty product fields (genre, release date / time, composer) are filled from it; nothing already filled is overwritten.
      </p>
      <input className={styles.input} style={{ maxWidth: 360, marginBottom: 10 }} placeholder="Tìm bài hát / nghệ sĩ / DID" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
        {TABS.map(([k, label]) => <button key={k} className={styles.tabBtn} onClick={() => setTab(k)} style={{ fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "2px solid var(--accent)" : "2px solid transparent" }}>{label}{tabNum[k] != null ? ` (${tabNum[k]})` : ""}</button>)}
      </div>
      {tab === "archived" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 10 }}>Archived: đã reject và hơn 30 ngày không có thao tác nào. Vẫn còn nguyên — bấm Reopen nếu cần mở lại.</div>}
      {tab === "rejected" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 10 }}>Rejected: đã reject, chưa có phản hồi — sau 30 ngày không thao tác sẽ chuyển sang Archived.</div>}
      {err && <div style={{ color: "#d13b3b", marginBottom: 10 }}>{err}</div>}
      {loading ? <LoadingSkeleton /> : rows.length === 0 ? <div className={styles.emptyState}>Chưa có bản nào.</div> : rows.map((r) => <Card key={r.id} row={r} onChanged={reloadAll} />)}
    </div>
  );
}

export function ReleaseInfoPanel({ releaseId }) {
  const [row, setRow] = useState(undefined);
  const [err, setErr] = useState("");
  const [linkMsg, setLinkMsg] = useState("");
  const load = useCallback(async () => {
    try { setRow((await api(`/api/release-info/admin?release=${encodeURIComponent(releaseId)}`)).row); setErr(""); }
    catch (e) { setErr(e.message); setRow(null); }
  }, [releaseId]);
  useEffect(() => { load(); }, [load]);
  const [declId, setDeclId] = useState(undefined);   // Round 778: the rights ticket of this product (for the "back to ticket" button)
  useEffect(() => { api(`/api/rights-declaration/admin?forRelease=${encodeURIComponent(releaseId)}`).then((j) => setDeclId(j.id || null)).catch(() => setDeclId(null)); }, [releaseId]);
  async function copyRedeclare() {   // the public form pre-filled for THIS project (link is signed for the product)
    setLinkMsg("");
    try {
      const j = await api(`/api/rights-declaration/admin?link=${encodeURIComponent(releaseId)}`);
      const url = String(j.url).replace("/khai-bao/", "/newproject/");
      try { await navigator.clipboard.writeText(url); setLinkMsg("Đã copy link form khai báo lại cho dự án này — gửi cho nghệ sĩ."); } catch (e) { window.prompt("Copy link này", url); }
    } catch (e) { setLinkMsg(e.message); }
  }
  return (
    <div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
        <button type="button" className={styles.btnSmall} onClick={copyRedeclare}>📝 Form khai báo lại cho dự án này</button>
        {declId ? <Link href={`/tickets/khai-bao-ban-quyen?id=${declId}`} className={styles.btnSmall} style={{ textDecoration: "none" }}>🎫 Về ticket khai báo</Link> : <button type="button" className={styles.btnSmall} disabled title={declId === undefined ? "Đang kiểm tra…" : "Sản phẩm này chưa có ticket khai báo bản quyền"} style={{ opacity: 0.5 }}>🎫 Về ticket khai báo</button>}
        {linkMsg && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{linkMsg}</span>}
      </div>
      {err && <div style={{ color: "#d13b3b", fontSize: 12, marginBottom: 8 }}>{err}</div>}
      {row === undefined ? <LoadingSkeleton /> : row === null ? <div style={{ fontSize: 12, color: "var(--text-faint)" }}>Chưa có thông tin phát hành nào được gửi cho sản phẩm này. Thông tin nghệ sĩ gửi lên nằm ở Workstation → Xác nhận bản quyền và thông tin phát hành để AR xác nhận.</div> : <Card row={row} onChanged={load} showRelease={false} />}
    </div>
  );
}
