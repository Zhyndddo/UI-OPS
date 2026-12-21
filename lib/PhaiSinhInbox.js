"use client";
// Round 753 — AR inbox for the public Phái sinh form (/newphaisinh): read each submission, turn it into tickets, or reject it.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "./AppShell";
import { supabase } from "./supabaseClient";
import styles from "../app/shared.module.css";
import { rightsSummary, rightsUsed } from "./phaiSinhRights";
import { showVal } from "./phaiSinhChanges";

const aiText = (a) => (!a || !a.level ? "—" : a.level === "none" ? "Không dùng AI" : a.level === "all" ? "100% AI (không nhận)" : "Có dùng AI: " + [a.parts?.song && "sáng tác", a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", "));
const rtLine = (r) => { const x = rightsSummary(r); return `Sở hữu: ${x.owned || "—"} · Được cấp phép: ${x.licensed || "—"}${x.platforms ? ` · Nền tảng: ${x.platforms}` : ""} · Thời hạn: ${x.term || "—"}`; };
const fmt = (iso) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

// Round 820 — also shown inside the ticket page "Xác nhận bản quyền và Thông tin phát hành" (embedded = no page shell / title); onChanged refreshes the counters there.
export default function PhaiSinhInbox({ embedded = false, onChanged }) {
  const [tab, setTab] = useState("new");
  const [rows, setRows] = useState([]);
  const [newCount, setNewCount] = useState(0);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [demo, setDemo] = useState(false);   // Round 863 — ?demo=1 shows only the test forms
  const [cs, setCs] = useState({});   // Round 863 — AR choices on sender suggestions: { [changeId]: { [index]: "accept"|"reject" } }
  const [sel, setSel] = useState({});   // Round 765 — ticked versions per form: { [formId]: { [index]: true } }

  const call = useCallback(async (method, body, qs) => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/phai-sinh-form/admin" + (qs || ""), { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || `Lỗi ${r.status}`); e.duplicate = !!j.duplicate; throw e; }
    return j;
  }, []);
  const load = useCallback(async () => {
    try { setErr(""); const j = await call("GET", null, `?list=${tab}${demo ? "&demo=1" : ""}`); setRows(j.rows || []); setNewCount(j.newCount || 0); if (onChanged) onChanged(); } catch (e) { setErr(e.message); }
  }, [call, tab, demo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { if (new URLSearchParams(window.location.search).get("demo") === "1") setDemo(true); } catch (e) { /* ignore */ } }, []);
  useEffect(() => { load(); }, [load]);
  // Round 829 — links from the dashboard / counters: ?tab=new|ticket|rejected|archived|all (the "reject N" and "Archived N" numbers used to land on "Mới"); ?code=PS-… searches every status
  useEffect(() => {
    try {
      const u = new URLSearchParams(window.location.search), t = u.get("tab");
      if (u.get("code")) setTab("all");
      else if (t && ["new", "ticket", "rejected", "archived", "all"].includes(t)) setTab(t);
    } catch (e) { /* ignore */ }
  }, []);
  // Round 804 — the Telegram notice links here with ?code=PS-XXXXXXXX: open that form as soon as it is in the list
  useEffect(() => {
    if (open || !rows.length || typeof window === "undefined") return;
    const code = (new URLSearchParams(window.location.search).get("code") || "").toUpperCase();
    if (!code) return;
    const hit = rows.find((r) => ("PS-" + String(r.id).replace(/-/g, "").slice(0, 8).toUpperCase()) === code);
    if (hit) setOpen(hit.id);
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(body, ok) {
    setBusy(true); setErr(""); setMsg("");
    try { const j = await call("POST", body); setMsg(ok + (body.action === "reject" ? (j.emailed ? " Đã gửi email cho người gửi." : " (Chưa gửi được email — hãy liên hệ họ trực tiếp.)") : "")); await load(); }
    catch (e) {
      // Round 754 — the same original song already has tickets: AR can still go on after reading the warning
      if (e.duplicate && !body.force && confirm(e.message + "\n\nVẫn tạo ticket?")) { try { await call("POST", { ...body, force: true }); setMsg(ok); } catch (e2) { setErr(e2.message); } await load(); }
      else { setErr(e.message); await load(); }
    }
    setBusy(false);
  }
  const chip = (on) => ({ padding: "6px 12px", borderRadius: 999, border: "1px solid " + (on ? "#ff7a1a" : "var(--border)"), background: on ? "rgba(255,122,26,.15)" : "transparent", color: "inherit", fontWeight: on ? 800 : 600, fontSize: 13, cursor: "pointer" });
  const small = { padding: "7px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "inherit", fontWeight: 700, cursor: "pointer" };

  const body = (
      <div className={embedded ? undefined : styles.page}>
        <div className={embedded ? undefined : styles.container} style={{ maxWidth: 900 }}>
          {!embedded && <><Link href="/tickets/phai-sinh" className={styles.backLink}>← Phái sinh</Link>
          <div className={styles.eyebrow}>// Form công khai</div>
          <h1 className={styles.title}>Hộp thư form Phái sinh</h1></>}
          <p style={{ fontSize: 12.5, color: "var(--text-faint)" }}>Link gửi cho đối tác: <code>/newphaisinh</code>. Mỗi bản phái sinh sẽ thành một ticket Phái sinh.</p>
          {err && <div className={styles.errorBox}>{err}</div>}
          {msg && <div style={{ color: "#4caf50", fontSize: 13.5, margin: "6px 0" }}>{msg}</div>}
          <div style={{ display: "flex", gap: 8, margin: "10px 0" }}>
            {[["new", `Mới${newCount ? ` (${newCount})` : ""}`], ["ticket", "Đã tạo ticket"], ["rejected", "Đã từ chối"], ["archived", "Archived"], ["all", "Tất cả"]].map(([k, l]) => <button key={k} type="button" style={chip(tab === k)} onClick={() => { setTab(k); setOpen(null); }}>{l}</button>)}
          </div>
          {tab === "rejected" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8 }}>Đã từ chối trong 30 ngày qua, chưa có phản hồi — quá 30 ngày không thao tác sẽ chuyển sang Archived.</div>}
          {tab === "archived" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8 }}>Archived: đã từ chối và hơn 30 ngày không có thao tác nào. Vẫn còn nguyên — bấm “Mở lại” nếu cần.</div>}
          {rows.length === 0 && <div style={{ fontSize: 14, color: "var(--text-faint)" }}>Chưa có form nào.</div>}
          {rows.map((r) => {
            const p = r.payload || {};
            const isOpen = open === r.id;
            return (
              <div key={r.id} style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 12, marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", cursor: "pointer" }} onClick={() => setOpen(isOpen ? null : r.id)}>
                  <div>
                    <b>{p.batch_type && p.batch_type !== "song" ? `Lô ${p.batch_type === "chuyen_net" ? "CHUYỂN NET" : "KHO NHẠC"} · ${new Set((p.tracks || []).map((t) => `${t.orig_artist}|${t.orig_title}`)).size} bài gốc` : `${r.original_artist} – ${r.original_title}`}</b>{r.dups?.length > 0 && <span style={{ marginLeft: 8, fontSize: 11.5, fontWeight: 800, color: "#e65100", border: "1px solid #e65100", borderRadius: 999, padding: "1px 8px" }}>⚠️ Trùng bài gốc ({r.dups.length})</span>}
                    <div style={{ fontSize: 12.5, color: "var(--text-faint)" }}>{p._parent?.code ? `↳ thêm vào lô ${p._parent.code} · ` : ""}{(p.tracks || []).length} bản phái sinh · {r.label}{p._label_match ? " ✓" : ""} · {r.sender_name} · {fmt(r.created_at)}{(r.edit_count || 0) > 0 ? <b title={r.updated_at ? "Người gửi sửa lúc " + fmt(r.updated_at) : ""} style={{ marginLeft: 8, color: "#1d4f8f" }}>✏️ đã sửa{r.edit_count > 1 ? ` ×${r.edit_count}` : ""}</b> : null}</div>
                  </div>
                  <span style={{ fontSize: 12 }}>{isOpen ? "▲" : "▼"}</span>
                </div>
                {isOpen && (
                  <div style={{ marginTop: 10, fontSize: 13.5, lineHeight: 1.55 }}>
                    {r.code && <div><b>Mã:</b> {r.code}</div>}
                    {r.dups?.length > 0 && (
                      <div style={{ background: "rgba(230,81,0,.10)", border: "1px solid #e65100", borderRadius: 8, padding: "6px 10px", margin: "6px 0" }}>
                        ⚠️ Bài gốc này đã có form trước: {r.dups.map((x) => `${x.sender_name} · ${x.label} · ${fmt(x.created_at)} · ${x.status === "ticket" ? "đã tạo ticket" : "đang chờ"}${x.same_tracks.length ? " · TRÙNG: " + x.same_tracks.join(", ") : ""}`).join(" | ")}
                      </div>
                    )}
                    <div><b>Người gửi:</b> {r.sender_name}{r.sender_role ? ` (${r.sender_role})` : ""} · <a href={`mailto:${r.contact_email}`}>{r.contact_email}</a></div>
                    <div><b>Bài gốc:</b> {p.release_id && <span title="Form mở từ link gắn với sản phẩm trong app — bài gốc lấy từ dữ liệu của VIEENT">🔒 </span>}{r.original_artist} – {r.original_title}{p.original_did ? ` · DID ${p.original_did}` : ""}{p.original_link ? <> · <a href={p.original_link} target="_blank" rel="noreferrer">link</a></> : null}</div>
                    {p._pull?.items?.length > 0 && (() => {
                      const c = { done: 0, pending: 0, failed: 0, manual: 0 }; p._pull.items.forEach((x) => { c[x.status] = (c[x.status] || 0) + 1; });
                      const bad = p._pull.items.filter((x) => x.status === "failed" || x.status === "manual");
                      return (
                        <div><b>📥 File từ link:</b> {c.done} đã kéo về Drive · {c.pending} đang chờ · <span style={{ color: c.failed ? "#c62828" : undefined }}>{c.failed} lỗi</span> · {c.manual} cần lấy tay (không phải link Drive)
                          {c.pending > 0 && <button type="button" style={{ ...small, marginLeft: 8, padding: "3px 10px" }} disabled={busy} onClick={() => act({ action: "pull", id: r.id }, "Đã chạy kéo file.")}>Kéo ngay</button>}
                          {bad.length > 0 && <details><summary style={{ cursor: "pointer" }}>Xem {bad.length} link cần xử lý</summary>{bad.map((x, i) => <div key={i} style={{ fontSize: 12.5 }}>{x.status === "failed" ? "❌" : "✋"} <a href={x.url} target="_blank" rel="noreferrer">{x.url.slice(0, 80)}</a>{x.error ? ` — ${x.error}` : ""}</div>)}</details>}
                        </div>
                      );
                    })()}
                    {p._drive && <div><b>Thư mục Drive:</b> <a href={p._drive} target="_blank" rel="noreferrer">mở thư mục file đã tải lên</a></div>}
                    {rightsUsed(p.rights) && <div><b>Tác quyền (chung):</b> {rtLine(p.rights)}{p.rights.proof ? <> · minh chứng: {p.rights.proof}</> : null}{p.rights.proof_image ? <> · <a href={p.rights.proof_image} target="_blank" rel="noreferrer">ảnh minh chứng</a></> : null}</div>}
                    {(p.original_composer || p.original_lyricist || p.original_producer || p.original_mixer) && <div><b>Người thực hiện bài gốc:</b> Composer {p.original_composer || "—"} · Lyricist {p.original_lyricist || "—"} · Producer {p.original_producer || "—"} · Mixer {p.original_mixer || "—"}</div>}
                    {p.note && <div><b>Ghi chú:</b> {p.note}</div>}
                    {(p.tracks || []).map((t, i) => { const rs = (p._rows || Object.fromEntries((r.ticket_ids || []).map((x, k) => [k, { st: "ticket" }])))[i]; return (
                      <div key={i} style={{ borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8, opacity: rs ? 0.65 : 1 }}>
                        {r.status === "new" && !rs && <input type="checkbox" checked={!!sel[r.id]?.[i]} onChange={(e) => setSel((o) => ({ ...o, [r.id]: { ...(o[r.id] || {}), [i]: e.target.checked } }))} style={{ marginRight: 8, width: 16, height: 16 }} title="Chọn bản này" />}
                        {rs?.st === "ticket" && <span title="Đã tạo ticket" style={{ marginRight: 6 }}>✅</span>}{rs?.st === "rejected" && <span style={{ marginRight: 6, color: "#c62828" }}>⛔ Đã từ chối{rs.reason ? ` (${rs.reason})` : ""} ·</span>}
                        <b>{i + 1}. {t.ten_bai}</b> — {t.version} · {t.artist}{t.album && (p.albums || []).find((x) => x.id === t.album) ? <span style={{ marginLeft: 6, fontSize: 12, color: "#c2410c", fontWeight: 700 }}>💿 {(p.albums.find((x) => x.id === t.album) || {}).kind}: {(p.albums.find((x) => x.id === t.album) || {}).name}</span> : null}{t.featuring ? ` ft. ${t.featuring}` : ""}{t.release_time ? ` · ${t.release_time}` : ""}{t.own_original && <span style={{ marginLeft: 6, fontSize: 12, color: "#e65100" }}>(bài gốc khác: {t.orig_artist} – {t.orig_title}{t.orig_did ? ` · DID ${t.orig_did}` : ""}{t.orig_upc ? ` · UPC ${t.orig_upc}` : ""}{t.orig_isrc ? ` · ISRC ${t.orig_isrc}` : ""}{t.orig_link ? <> · <a href={t.orig_link} target="_blank" rel="noreferrer">link</a></> : null})</span>}{t.release_date ? ` · phát hành ${t.release_date.split("-").reverse().join("/")}` : ""}
                        {(t.songs || []).length >= 2 && <div style={{ color: "#e65100" }}>EP/Album — {t.songs.length} bài: {t.songs.map((x, j) => <span key={j}>{j ? " · " : ""}{x.title}{x.link_audio ? <> (<a href={x.link_audio} target="_blank" rel="noreferrer">audio</a>)</> : null}</span>)}</div>}
                        <div>Composer: {t.composer || "—"} · Lyricist: {t.lyricist || "—"} · Producer: {t.producer || "—"} · Mixer: {t.mixer || "—"}{t.genre ? ` · ${t.genre}` : ""}</div>
                        <div>AI: {aiText(t.ai_tagging)} · <a href={t.link_audio} target="_blank" rel="noreferrer">audio</a>{t.link_artwork ? <> · <a href={t.link_artwork} target="_blank" rel="noreferrer">artwork</a></> : null}</div>
                        {t.lyrics && <div style={{ whiteSpace: "pre-wrap", color: "var(--text-faint)" }}>Lyrics: {t.lyrics.length > 200 ? t.lyrics.slice(0, 200) + "…" : t.lyrics}</div>}
                        {rightsUsed(t.rights) && <div style={{ color: "#e65100" }}>Tác quyền: {rtLine(t.rights)}{t.rights_note ? ` · ${t.rights_note}` : ""}</div>}
                        {t.note && <div>Ghi chú: {t.note}</div>}
                      </div>
                    ); })}
                    <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 8 }}>Đã tích: bản gốc đã phát hành ✓ · sở hữu / ủy quyền ✓ · điều khoản + chính sách bản quyền + quy định AI ✓ · ngôn ngữ form: {p.lang || "vi"}</div>
                    {(r.changes || []).map((ch) => (
                      <div key={ch.id} style={{ marginTop: 10, padding: 10, border: "1px dashed #ff9a4a", borderRadius: 8, background: "rgba(255,154,74,.06)" }}>
                        <div style={{ fontWeight: 700 }}>🔁 Đề xuất sửa ({fmt(ch.created_at)}) — {ch.status === "pending" ? "đang chờ" : ch.status === "partial" ? "duyệt một phần" : ch.status === "accepted" ? "đã chấp nhận" : "đã từ chối"}</div>
                        <div style={{ fontSize: 13, margin: "4px 0" }}>Lý do: {ch.reason}</div>
                        {(ch.changes || []).map((c, i) => { const v = cs[ch.id]?.[i]; return (
                          <div key={i} style={{ fontSize: 13, display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", padding: "2px 0" }}>
                            <span style={{ minWidth: 150 }}>{c.label}:</span>
                            <s style={{ color: "var(--text-faint)" }}>{showVal(c.old)}</s> → <b>{showVal(c.new)}</b>
                            {c.status === "pending" ? (
                              <span style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
                                <button type="button" style={{ ...small, padding: "2px 8px", background: v === "accept" ? "#2e7d32" : undefined, color: v === "accept" ? "#fff" : undefined }} onClick={() => setCs((o) => ({ ...o, [ch.id]: { ...(o[ch.id] || {}), [i]: "accept" } }))}>Chấp nhận</button>
                                <button type="button" style={{ ...small, padding: "2px 8px", background: v === "reject" ? "#c62828" : undefined, color: v === "reject" ? "#fff" : undefined }} onClick={() => setCs((o) => ({ ...o, [ch.id]: { ...(o[ch.id] || {}), [i]: "reject" } }))}>Từ chối</button>
                              </span>
                            ) : <span style={{ marginLeft: "auto" }}>{c.status === "accepted" ? "✅ đã chấp nhận" : "⛔ đã từ chối"}</span>}
                          </div>
                        ); })}
                        {(ch.changes || []).some((c) => c.status === "pending") && (() => {
                          const mine = cs[ch.id] || {}, pend = (ch.changes || []).map((c, i) => (c.status === "pending" ? i : -1)).filter((i) => i >= 0);
                          const accept = pend.filter((i) => mine[i] === "accept"), reject = pend.filter((i) => mine[i] === "reject");
                          return (
                            <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                              <button type="button" style={small} onClick={() => setCs((o) => ({ ...o, [ch.id]: Object.fromEntries(pend.map((i) => [i, "accept"])) }))}>Chấp nhận tất cả</button>
                              <button type="button" style={{ ...small, background: "#ff7a1a", color: "#fff", border: "none" }} disabled={busy || !(accept.length + reject.length)} onClick={() => act({ action: "change_decide", id: r.id, change_id: ch.id, accept, reject }, `Đã lưu quyết định (${accept.length} chấp nhận, ${reject.length} từ chối).`)}>Lưu quyết định</button>
                            </div>
                          );
                        })()}
                        {r.status !== "new" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 6 }}>Lưu ý: chấp nhận chỉ cập nhật nội dung form đã lưu — ticket, LabelMaster và lịch đã tạo KHÔNG tự đổi, AR sửa tay nếu cần.</div>}
                      </div>
                    ))}
                    {demo && (r.status === "new" || r.status === "ticket" || r.status === "rejected") && (
                      <div style={{ marginTop: 8, fontSize: 12 }}>🧪 Demo: <button type="button" style={small} disabled={busy} onClick={() => act({ action: "demo_mark", id: r.id, to: "ticket" }, "Đã đánh dấu: AR đã tiếp nhận (demo).")}>Đánh dấu AR đã tiếp nhận</button></div>
                    )}
                    {r.status === "ticket" && <div style={{ marginTop: 8 }}>✅ Đã tạo {r.ticket_ids?.length || 0} ticket ({r.handled_by}). <Link href="/tickets/phai-sinh" style={{ color: "#ff9a4a" }}>Mở danh sách Phái sinh</Link></div>}
                    {r.status === "rejected" && <div style={{ marginTop: 8 }}>⛔ Đã từ chối{r.reject_reason ? `: ${r.reject_reason}` : ""}</div>}
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      {r.status === "new" && (() => {
                        const pick = Object.keys(sel[r.id] || {}).filter((k) => sel[r.id][k]).map(Number);
                        const rsAll = p._rows || Object.fromEntries((r.ticket_ids || []).map((x, k) => [k, { st: "ticket" }]));
                        const open = (p.tracks || []).map((_, i) => i).filter((i) => !rsAll[i]);
                        const target = pick.length ? pick : open;
                        return (<>
                          <button type="button" style={{ ...small, background: "#ff7a1a", color: "#fff", border: "none" }} disabled={busy || !target.length} onClick={() => { if (confirm(`Tạo ${target.length} ticket Phái sinh${pick.length ? " cho các bản đã chọn" : ""}?`)) { act({ action: "convert", id: r.id, ...(pick.length ? { rows: pick } : {}) }, "Đã tạo ticket."); setSel((o) => ({ ...o, [r.id]: {} })); } }}>Tạo ticket ({target.length}{pick.length ? " đã chọn" : ""})</button>
                          {pick.length > 0 && <button type="button" style={small} disabled={busy} onClick={() => { const why = prompt(`Lý do từ chối ${pick.length} bản đã chọn (áp dụng cho từng bản; không bắt buộc). Người gửi nhận MỘT email liệt kê các bản bị từ chối kèm lý do; các bản còn lại coi như được chấp nhận:`); if (why !== null) { act({ action: "reject", id: r.id, rows: pick.map((i) => ({ i, reason: why })) }, `Đã từ chối ${pick.length} bản.`); setSel((o) => ({ ...o, [r.id]: {} })); } }}>Từ chối {pick.length} bản đã chọn</button>}
                          {pick.length > 0 && <button type="button" style={small} onClick={() => setSel((o) => ({ ...o, [r.id]: {} }))}>Bỏ chọn</button>}
                          {!pick.length && <button type="button" style={small} onClick={() => setSel((o) => ({ ...o, [r.id]: Object.fromEntries(open.map((i) => [i, true])) }))}>Chọn tất cả</button>}
                          {!pick.length && <button type="button" style={small} disabled={busy} onClick={() => { const why = prompt("Từ chối CẢ FORM? Lý do (không bắt buộc). Người gửi sẽ nhận email kèm lý do này:"); if (why !== null) act({ action: "reject", id: r.id, reason: why }, "Đã từ chối."); }}>Từ chối cả form</button>}
                        </>);
                      })()}
                      {r.status === "rejected" && <button type="button" style={small} disabled={busy} onClick={() => act({ action: "reopen", id: r.id }, "Đã mở lại.")}>Mở lại</button>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
  );
  return embedded ? body : <AppShell>{body}</AppShell>;
}
