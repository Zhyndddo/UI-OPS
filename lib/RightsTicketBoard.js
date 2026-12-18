"use client";

import DateInput from "./DateInput";
import { Linkified } from "./Linkify";
import { InfoCard, InfoSummary } from "./ReleaseInfoBoard";   // Round 830 — the info form is shown inside the rights card (one merged "Sản phẩm mới" ticket)
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "./AppShell";
import { supabase } from "./supabaseClient";
import TypeSwitcher from "./TypeSwitcher";
import LoadingSkeleton from "./LoadingSkeleton";
import PhaiSinhInbox from "./PhaiSinhInbox";
import { RIGHTS } from "./rightsForm";
import { labelKey, labelSearchText } from "./labelName";
import { infoBlocks } from "./releaseInfoDocs";
import { buildRightsPdf } from "./rightsPdf";
import { buildInfoPdf } from "./releaseInfoPdf";
import { getLang, setLang } from "./i18n";
import { useRightsCounts } from "./RightsCounters";
import styles from "../app/shared.module.css";

// Round 645 — AR ticket board "Khai báo bản quyền" (was the Rights workstation, Round 633): rights declarations sent through the public /khai-bao/<token> form.
// AR checks the answers + the Drive PDF, picks (or corrects) the product, and Confirm writes it onto the release
// (detail page "Rights declaration" block + empty Copyright-checklist fields). Reject keeps it on file.
const TABS = [["pending", "Pending"], ["confirmed", "Confirmed"], ["rejected", "Rejected"], ["archived", "Archived"], ["superseded", "Replaced"], ["all", "All"]];   // Round 810 — Archived = rejected, no action for 30 days

async function api(path, opts = {}) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}`, ...(opts.headers || {}) } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
  return j;
}
const fmt = (s) => (s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "");

// Round 725 — everything the artist typed (rights + release info) in one panel, with the downloads and the Drive folder
const ORANGE = "#ff8a00";
function Sec({ title, children, right }) {
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 12, marginTop: 12, overflow: "hidden", background: "var(--bg-card)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 14px", background: "rgba(255,138,0,0.10)", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontWeight: 800, fontSize: 12, letterSpacing: 0.6, textTransform: "uppercase", color: ORANGE }}>{title}</span>{right}
      </div>
      <div style={{ padding: "6px 14px 10px" }}>{children}</div>
    </div>
  );
}
const KV = ({ k, v, chips }) => (
  <div style={{ display: "grid", gridTemplateColumns: "minmax(110px, 30%) 1fr", gap: 10, padding: "6px 0", borderBottom: "1px dashed var(--border)", fontSize: 13, alignItems: "start" }}>
    <span style={{ color: "var(--text-faint)", fontSize: 12 }}>{k}</span>
    <span style={{ wordBreak: "break-word", fontWeight: 600 }}>{chips || ((v === "" || v == null || v === "—") ? <span style={{ color: "var(--text-faint)", fontWeight: 400 }}>—</span> : <Linkified text={String(v)} />)}</span>
  </div>
);
const Chip = ({ children }) => <span style={{ display: "inline-block", margin: "0 6px 4px 0", padding: "2px 10px", borderRadius: 999, background: ORANGE, color: "#fff", fontWeight: 800, fontSize: 12 }}>{children}</span>;

function DetailPanel({ row, onClose }) {
  const [rel, setRel] = useState(null);
  const relId = row.release_id || "";
  useEffect(() => { if (relId) api(`/api/release-info/admin?release=${encodeURIComponent(relId)}`).then((j) => setRel(j.row || null)).catch(() => {}); }, [relId]);
  const { _inbox, ...own } = (row.info && typeof row.info === "object" ? row.info : {});   // eslint-disable-line no-unused-vars
  const answers = Object.keys(own).length > 3 ? own : (rel?.answers || own);
  const docs = rel?.docs || {};
  const folder = row.release?.drive_link || rel?.release?.drive_link || "";
  const blocks = Object.keys(answers).length > 3 ? infoBlocks(answers) : [];
  // group the info blocks by their "0x." heading
  const groups = [];
  blocks.forEach((b) => { if (b.t === "title" || b.t === "sub" || b.t === "gap") return; if (b.t === "h1") groups.push({ h: b.text, items: [] }); else (groups[groups.length - 1] || (groups.push({ h: "", items: [] }), groups[groups.length - 1])).items.push(b); });
  const rightsOf = (o) => RIGHTS.filter((r) => o?.[r.key]);
  const owned = rightsOf(row.owned), lic = rightsOf(row.licensed);
  const btn = { display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 13px", border: "1px solid var(--border-strong)", borderRadius: 9, fontSize: 12, fontWeight: 700, textDecoration: "none", color: "var(--text)", background: "var(--bg-card)" };
  const btnMain = { ...btn, background: ORANGE, borderColor: ORANGE, color: "#fff" };
  const dim = { ...btn, opacity: 0.45 };
  const st = { pending: "Pending", confirmed: "Confirmed", rejected: "Rejected", superseded: "Replaced" }[row.status] || row.status;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.62)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 16, width: "100%", maxWidth: 800, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 18px 60px rgba(0,0,0,0.5)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ position: "sticky", top: 0, zIndex: 2, background: "var(--bg)", padding: "16px 20px 12px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 20, lineHeight: 1.25 }}>{row.song_title}{row.id ? <span title="Mã tham chiếu của khai báo (in trong email gửi đối tác)" style={{ marginLeft: 8, fontSize: 12, fontWeight: 700, color: "var(--text-faint)" }}>RD-{String(row.id).replace(/-/g, "").slice(0, 8).toUpperCase()}</span> : null}</div>
              <div style={{ fontSize: 13, color: "var(--text-faint)", marginTop: 3 }}>{row.performer || "—"}{row.release?.did ? ` · ${row.release.did}` : ""} <span className={styles.statusBadge} style={{ marginLeft: 6 }}>{st}</span></div>
            </div>
            <button onClick={onClose} aria-label="Đóng" style={{ background: "none", border: "1px solid var(--border)", borderRadius: 8, width: 32, height: 32, color: "var(--text-faint)", fontSize: 16, cursor: "pointer" }}>✕</button>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            {row.pdf_url ? <a style={btnMain} href={row.pdf_url} target="_blank" rel="noreferrer">⬇ Tải PDF khai báo</a> : <span style={dim}>Chưa có PDF</span>}
            {docs.info_docx && <a style={btn} href={docs.info_docx} target="_blank" rel="noreferrer">📝 Thông tin phát hành</a>}
            {docs.metadata_docx && <a style={btn} href={docs.metadata_docx} target="_blank" rel="noreferrer">📝 Metadata / Lyrics</a>}
            {relId ? <Link href={`/releases/${relId}?tab=info`} style={btn}>🔗 Mở trang sản phẩm</Link> : <span style={dim} title="Chưa gắn product">🔗 Chưa gắn product</span>}
            {folder ? <a style={btn} href={folder} target="_blank" rel="noreferrer">📁 Mở thư mục Drive</a> : <span style={dim} title="Sản phẩm chưa được liên kết hoặc chưa có thư mục Drive">📁 Chưa có thư mục</span>}
          </div>
        </div>
        <div style={{ padding: "4px 20px 20px" }}>
          <Sec title="Khai báo bản quyền">
            <KV k="Sáng tác" v={row.composer} /><KV k="Trình bày" v={row.performer} /><KV k="Producer" v={row.producer} /><KV k="Mixer" v={row.mixer} />
            {owned.length > 0 && <KV k="Sở hữu" chips={owned.map((r) => <Chip key={r.key}>{r.vi}</Chip>)} />}
            {lic.length > 0 && <KV k="Được cấp phép" chips={lic.map((r) => <Chip key={r.key}>{r.vi}{row.licensed_until?.[r.key] ? ` · đến ${row.licensed_until[r.key].split("-").reverse().join("/")}` : ""}</Chip>)} />}
            <KV k="Nền tảng" v={row.platforms === "all" ? "Tất cả" : row.platforms === "some" ? `Một số: ${row.platforms_note || "?"}` : ""} />
            <KV k="Thời hạn" v={row.term === "perpetual" ? "Vĩnh viễn" : `Có thời hạn ${row.term_note || ""}`} />
            <KV k="Minh chứng" v={row.proof} />
            <KV k="Người gửi" v={row.signer_name} /><KV k="Chức vụ" v={row.signer_role || answers.sender_role} /><KV k="Email" v={row.contact_email} />
            {row.holder_name && <KV k="Chủ sở hữu xác nhận" v={`${row.holder_name} (${row.holder_email || ""})`} />}
            <KV k="Label khách ghi" v={answers.label} /><KV k="Label đã khớp" v={answers.label_match || ""} />
          </Sec>
          {groups.length === 0 ? <Sec title="Thông tin phát hành"><div style={{ color: "var(--text-faint)", fontSize: 13, padding: "6px 0" }}>Khách chưa điền phần thông tin phát hành.</div></Sec> : groups.map((g, gi) => {
            const legal = /^0?1\./.test(g.h);   // 01 = the long commitment text, not the artist's input: folded
            const body = g.items.map((b, i) => b.t === "h2" ? <div key={i} style={{ margin: "12px 0 2px", padding: "4px 10px", borderRadius: 6, background: "rgba(255,138,0,0.08)", fontWeight: 800, fontSize: 12, color: ORANGE }}>{b.text}</div>
              : b.t === "kv" ? <KV key={i} k={b.k} v={b.v} />
              : b.text ? <div key={i} style={{ fontSize: 12, color: "var(--text-faint)", padding: "4px 0" }}><Linkified text={b.text} /></div> : null);
            if (legal) return <details key={gi} style={{ border: "1px solid var(--border)", borderRadius: 12, marginTop: 12, background: "var(--bg-card)" }}><summary style={{ cursor: "pointer", padding: "10px 14px", fontWeight: 800, fontSize: 12, textTransform: "uppercase", color: "var(--text-faint)" }}>{g.h || "Cam kết"} (bấm để xem)</summary><div style={{ padding: "0 14px 10px" }}>{body}</div></details>;
            return <Sec key={gi} title={g.h || "Thông tin phát hành"}>{body}</Sec>;
          })}
        </div>
      </div>
    </div>
  );
}

// Round 767 — "Confirm & add to product" with no product picked: show similar products, or create a new one (the DID goes onto the ticket)
function ConfirmDialog({ row, label, onPick, onClose }) {
  const [loading, setLoading] = useState(true);
  const [sim, setSim] = useState([]);
  const [mode, setMode] = useState("pick");
  const [f, setF] = useState({ title: row.song_title || "", main_artist: row.performer || "", label: label || row.info?.label || "", release_date: /^\d{4}-\d{2}-\d{2}$/.test(row.info?.release_date || "") ? row.info.release_date : "", release_time: /^\d{2}:\d{2}$/.test(row.info?.release_time || "") ? row.info.release_time : "19:00", single_album_ep: ["EP", "Album"].includes(row.info?.release_type) ? row.info.release_type : "Single" });
  const tracks = (f.single_album_ep !== "Single" && Array.isArray(row.info?.tracks) ? row.info.tracks : []).filter((t) => t && t.title).map((t) => ({ track_name: t.title, main_artist: t.performer || "", feature_artist: t.featuring || "", composer: t.composer || "", lyricist: t.lyricist || "", producer: t.producer || "", mixer: t.mixer || "" }));
  const [made, setMade] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    api(`/api/rights-declaration/admin?similar=${encodeURIComponent(row.id)}`).then((j) => { if (!live) return; setSim(j.releases || []); if (!(j.releases || []).length) setMode("new"); }).catch((e) => live && setErr(e.message)).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [row.id]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  async function create() {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "create_release", id: row.id, ...f, tracks }) });
      setMade({ tracks: j.tracks || 0, rel: j.release, note: j.folderNote, url: j.folderUrl, noDate: j.noDate }); setBusy(false);
    } catch (e) { setErr(e.message); setBusy(false); }
  }
  const inp = { width: "100%", padding: "6px 8px", fontSize: 13, boxSizing: "border-box" };
  const lab = { fontSize: 11, color: "var(--text-faint)", marginTop: 8, display: "block" };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(560px, 100%)", maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>Chọn product cho “{row.song_title}”</div>
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          <button className={mode === "pick" ? styles.btnPrimary || styles.btnSecondary : styles.btnSecondary} onClick={() => setMode("pick")}>Product tương tự ({sim.length})</button>
          <button className={mode === "new" ? styles.btnPrimary || styles.btnSecondary : styles.btnSecondary} onClick={() => setMode("new")}>＋ Tạo product mới</button>
        </div>
        {made && (
          <div style={{ marginTop: 10, border: "1px solid var(--border)", borderRadius: 8, padding: 12, fontSize: 13 }}>
            ✅ Đã tạo product <b>{made.rel.title}</b> — DID <b>{made.rel.did || "?"}</b>{made.tracks ? <> · {made.tracks} track</> : null}.<br />
            {made.note === "" ? <>📁 Folder Drive: đã tạo{made.url ? <> — <a href={made.url} target="_blank" rel="noreferrer">mở</a></> : null}.</> : made.note === "skipped" ? <span style={{ color: "#ff9d5c" }}>📁 Chưa tạo folder vì chưa có ngày phát hành — thêm ngày trong trang release rồi bấm “Tạo folder Drive”.</span> : <span style={{ color: "#ff5c5c" }}>📁 Chưa tạo được folder Drive ({made.note}) — dùng nút “Tạo folder Drive” trên trang release.</span>}
            <div style={{ marginTop: 10 }}><button className={styles.btnPrimary || styles.btnSecondary} onClick={() => onPick(made.rel, true)}>✓ Xác nhận khai báo vào product này</button></div>
          </div>
        )}
        {!made && mode === "pick" && (
          <div style={{ marginTop: 10 }}>
            {loading && <div style={{ fontSize: 12, color: "var(--text-faint)" }}>Đang tìm…</div>}
            {!loading && !sim.length && <div style={{ fontSize: 12, color: "var(--text-faint)" }}>Không có product nào giống — tạo mới nhé.</div>}
            {sim.map((h) => (
              <div key={h.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", marginBottom: 6, display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <div style={{ fontSize: 12 }}>
                  <b>{h.title}</b> — {h.main_artist || ""}<br />
                  <span style={{ color: "var(--text-faint)" }}>{h.did || "no DID"} · {h.release_date || "—"} · {h.single_album_ep || ""}{h.label ? ` · ${h.label}` : ""}</span>
                </div>
                <button className={styles.btnSecondary} onClick={() => onPick(h, false)}>Chọn & xác nhận</button>
              </div>
            ))}
          </div>
        )}
        {!made && mode === "new" && (
          <div style={{ marginTop: 6 }}>
            <label style={lab}>Tên bài / title</label><input className={styles.input} style={inp} value={f.title} onChange={(e) => set("title", e.target.value)} />
            <label style={lab}>Nghệ sĩ chính</label><input className={styles.input} style={inp} value={f.main_artist} onChange={(e) => set("main_artist", e.target.value)} />
            <label style={lab}>Label</label><input className={styles.input} style={inp} value={f.label} onChange={(e) => set("label", e.target.value)} />
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ flex: 1 }}><label style={lab}>Ngày phát hành (bỏ trống = chưa có ngày)</label><DateInput className={styles.input} style={inp} value={f.release_date} onChange={(e) => set("release_date", e.target.value)} /></div>
              <div style={{ flex: 1 }}><label style={lab}>Giờ phát hành</label><input type="time" className={styles.input} style={inp} value={f.release_time} onChange={(e) => set("release_time", e.target.value)} /></div>
              <div style={{ flex: 1 }}><label style={lab}>Loại</label><select className={styles.input} style={inp} value={f.single_album_ep} onChange={(e) => set("single_album_ep", e.target.value)}><option>Single</option><option>EP</option><option>Album</option></select></div>
            </div>
            {tracks.length > 0 && <div style={{ fontSize: 12, marginTop: 8 }}><b>Tracklist từ form ({tracks.length}):</b> {tracks.map((t, i) => `${i + 1}. ${t.track_name}`).join(" · ")}</div>}
            <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 8 }}>DID sẽ được tạo tự động và điền vào ticket khi xác nhận.</div>
            <div style={{ marginTop: 10 }}><button className={styles.btnPrimary || styles.btnSecondary} onClick={create} disabled={busy}>{busy ? "Đang tạo…" : "✓ Tạo product mới & xác nhận"}</button></div>
          </div>
        )}
        {err && <div style={{ color: "#ff5c5c", fontSize: 12, marginTop: 8 }}>{err}</div>}
        <div style={{ marginTop: 12, textAlign: "right" }}><button className={styles.btnSecondary} onClick={onClose}>Đóng</button></div>
      </div>
    </div>
  );
}

// Round 776 — "Resend confirm email": pick tickets -> confirm -> for each one the latest rights + info PDF is drawn here in the browser and the server e-mails it with the current email wording (To artist, Cc leader + AR).
const b64Of = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
// Round 815 — re-send the confirmation e-mail of ONE ticket with the latest data and freshly drawn PDFs, as if the sender had just submitted again
// (to the first sender's e-mail, Cc leader + AR). test = send only to that address. Used by the bulk popup and by the per-ticket button.
async function resendConfirmOne(r, test, toEmail) {
  const prevLang = getLang();
  const fam = getComputedStyle(document.body).fontFamily;
  try {
    let answers = {};
    const own = (r.info && typeof r.info === "object") ? { ...r.info } : {}; delete own._inbox;
    if (Object.keys(own).length > 3) answers = own;
    else if (r.release_id) { const j = await api(`/api/release-info/admin?release=${encodeURIComponent(r.release_id)}`).catch(() => null); answers = j?.row?.answers || own; }
    const lang = r.verify_audit?.agreements?.form_lang || "vi";
    setLang(lang, false);
    const sentAt = r.created_at || "";
    const sentDate = sentAt ? new Date(sentAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
    const rb = await buildRightsPdf({ ...r, release_date: answers.release_date || "", sent_at: sentAt }, null, fam, null);
    let ib64 = "";
    if (Object.keys(answers).length > 3) { const ib = await buildInfoPdf(infoBlocks({ ...answers, song_title: r.song_title, performer: r.performer, composer: r.composer, producer: r.producer, mixer: r.mixer, contact_email: r.contact_email, sender_name: answers.sender_name || r.signer_name, sender_role: answers.sender_role || r.signer_role, sent_date: sentDate }), fam); ib64 = b64Of(ib); }
    setLang(prevLang, false);
    const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "resend_confirm", id: r.id, pdfBase64: b64Of(rb), ...(ib64 ? { infoPdfBase64: ib64 } : {}), ...(test ? { test } : {}), ...(toEmail ? { to_email: toEmail } : {}) }) });
    return j;
  } finally { setLang(prevLang, false); }
}

function ResendDialog({ onClose }) {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState({});
  const [testOn, setTestOn] = useState(true);
  const [testTo, setTestTo] = useState("suong.tuyet@vieent.com");
  const [run, setRun] = useState(null);   // { i, n, log: [] }
  useEffect(() => { api("/api/rights-declaration/admin?list=all").then((j) => setRows((j.rows || []).filter((r) => r.status === "pending" || r.status === "confirmed"))).catch(() => setRows([])); }, []);
  const shown = (rows || []).filter((r) => { const t = q.trim().toLowerCase(); return !t || `${r.song_title} ${r.performer} ${r.contact_email} ${r.signer_name} RD-${String(r.id || "").replace(/-/g, "").slice(0, 8)}`.toLowerCase().includes(t); });
  const picked = (rows || []).filter((r) => sel[r.id]);
  const toggle = (id) => setSel((o) => ({ ...o, [id]: !o[id] }));
  async function sendAll() {
    if (!picked.length || run) return;
    const where = testOn ? `CHỈ gửi thử tới ${testTo} (không gửi cho khách)` : `gửi thật cho ${picked.length} người gửi (Cc leader + AR)`;
    if (!window.confirm(`Gửi lại email xác nhận mới nhất + file PDF mới nhất cho ${picked.length} ticket?\n\n${where}.\n\nBấm OK để gửi.`)) return;
    const log = [];
    setRun({ i: 0, n: picked.length, log });
    const prevLang = getLang();
    const fam = getComputedStyle(document.body).fontFamily;
    for (let k = 0; k < picked.length; k++) {
      const r = picked[k];
      setRun({ i: k + 1, n: picked.length, log: [...log] });
      try {
        const j = await resendConfirmOne(r, testOn ? testTo : "");
        log.push({ id: r.id, ok: true, text: `✓ ${r.song_title} → ${j.to}` });
      } catch (e) { setLang(prevLang, false); log.push({ id: r.id, ok: false, text: `✗ ${r.song_title}: ${e.message}` }); }
    }
    setRun({ i: picked.length, n: picked.length, log: [...log], done: true });
  }
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => { if (!run || run.done) onClose(); }}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(680px, 100%)", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>✉ Gửi lại email xác nhận</div>
        <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 4 }}>Chọn các ticket (sản phẩm). Email dùng nội dung mới nhất, kèm file PDF được tạo lại theo mẫu mới nhất. File đã lưu trên Drive không bị đổi.</div>
        {!run && <>
          <input className={styles.input} style={{ width: "100%", boxSizing: "border-box", marginTop: 10, padding: "6px 8px", fontSize: 13 }} placeholder="Lọc theo bài / nghệ sĩ / email…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "8px 0", fontSize: 12 }}>
            <button className={styles.btnSecondary} onClick={() => setSel((o) => { const n = { ...o }; shown.forEach((r) => { n[r.id] = true; }); return n; })}>Chọn tất cả đang hiện ({shown.length})</button>
            <button className={styles.btnSecondary} onClick={() => setSel({})}>Bỏ chọn</button>
            <span style={{ color: "var(--text-faint)" }}>Đã chọn: {picked.length}</span>
          </div>
          <div style={{ border: "1px solid var(--border)", borderRadius: 8, maxHeight: "38vh", overflowY: "auto" }}>
            {rows === null && <div style={{ padding: 10, fontSize: 12 }}>Đang tải…</div>}
            {rows && !shown.length && <div style={{ padding: 10, fontSize: 12 }}>Không có ticket nào.</div>}
            {shown.map((r) => (
              <label key={r.id} style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "7px 10px", borderBottom: "1px solid var(--border)", fontSize: 12, cursor: "pointer" }}>
                <input type="checkbox" checked={!!sel[r.id]} onChange={() => toggle(r.id)} style={{ marginTop: 2 }} />
                <span><b>{r.song_title}</b> — {r.performer || "—"} <span style={{ color: "var(--text-faint)" }}>· {r.status === "confirmed" ? "Confirmed" : "Pending"} · {r.contact_email || "không có email"}{r.release?.did ? ` · ${r.release.did}` : ""}</span></span>
              </label>
            ))}
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10, fontSize: 12 }}>
            <input type="checkbox" checked={testOn} onChange={(e) => setTestOn(e.target.checked)} /> Gửi thử (không gửi cho khách) tới:
            <input className={styles.input} style={{ flex: 1, padding: "4px 8px", fontSize: 12 }} value={testTo} onChange={(e) => setTestTo(e.target.value)} disabled={!testOn} />
          </label>
          {!testOn && <div style={{ fontSize: 12, color: "#ff9d5c", marginTop: 4 }}>⚠ Đang bỏ gửi thử: email sẽ gửi thật cho người gửi của từng ticket (Cc leader + AR).</div>}
          <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className={styles.btnSecondary} onClick={onClose}>Đóng</button>
            <button className={styles.btnPrimary || styles.btnSecondary} onClick={sendAll} disabled={!picked.length}>Gửi ({picked.length})</button>
          </div>
        </>}
        {run && (
          <div style={{ marginTop: 12, fontSize: 12 }}>
            <div style={{ fontWeight: 700 }}>{run.done ? `Xong ${run.n}/${run.n}` : `Đang gửi ${run.i}/${run.n}… (đừng đóng cửa sổ)`}</div>
            {run.log.map((l, i) => <div key={i} style={{ color: l.ok ? "inherit" : "#ff5c5c", marginTop: 3 }}>{l.text}</div>)}
            {run.done && <div style={{ marginTop: 10, textAlign: "right" }}><button className={styles.btnSecondary} onClick={onClose}>Đóng</button></div>}
          </div>
        )}
      </div>
    </div>
  );
}

// Round 845 — one button: finish every Confirm that died halfway (ticket COMPLETE + log line + PDFs + Word files in the product's Drive folder), one declaration at a time.
function RepairDialog({ onClose }) {
  const [rows, setRows] = useState(null);
  const [run, setRun] = useState(null);   // { i, n, log: [], done }
  useEffect(() => { api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "list_unsynced" }) }).then((j) => setRows(j.rows || [])).catch((e) => setRows({ error: e.message })); }, []);
  async function go() {
    const list = rows || []; const log = [];
    setRun({ i: 0, n: list.length, log });
    for (let k = 0; k < list.length; k++) {
      const r = list[k];
      setRun({ i: k + 1, n: list.length, log: [...log] });
      try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "repair_confirm", id: r.id }) }); log.push({ ok: true, text: `✓ ${r.song_title} — ${r.performer || "—"}` }); }
      catch (e) { log.push({ ok: false, text: `✗ ${r.song_title}: ${e.message}` }); }
    }
    setRun({ i: list.length, n: list.length, log: [...log], done: true });
  }
  const list = Array.isArray(rows) ? rows : [];
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => { if (!run || run.done) onClose(); }}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(640px, 100%)", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>🛠 Sửa các ticket Confirmed bị đứt giữa chừng</div>
        <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 4 }}>① Khai báo đã Confirmed nhưng không có dòng "confirmed" trong nhật ký: đánh dấu ticket COMPLETE, ghi dòng nhật ký bù (confirmed_backfill), rồi lưu 2 PDF + 2 file Word vào thư mục Drive của product. ② Khai báo mà lần lưu file gần nhất báo lỗi (Drive không trả lời kịp): chỉ lưu lại các file.</div>
        {rows === null && <div style={{ marginTop: 10, fontSize: 12 }}>Đang tìm…</div>}
        {rows && rows.error && <div style={{ marginTop: 10, fontSize: 12, color: "#ff5c5c" }}>{rows.error}</div>}
        {Array.isArray(rows) && !run && (<>
          <div style={{ fontWeight: 700, fontSize: 12, marginTop: 10 }}>{list.length ? `Tìm thấy ${list.length} ticket` : "Không có ticket nào bị đứt."}</div>
          <div style={{ border: list.length ? "1px solid var(--border)" : "none", borderRadius: 8, maxHeight: "40vh", overflowY: "auto", marginTop: 6 }}>
            {list.map((r) => <div key={r.id} style={{ padding: "6px 10px", borderBottom: "1px solid var(--border)", fontSize: 12 }}><b>{r.song_title}</b> — {r.performer || "—"} <span style={{ color: "var(--text-faint)" }}>· Confirmed {fmt(r.confirmed_at)} · {r.mode === "files" ? "chỉ lưu lại file" : "thiếu nhật ký + file"}</span></div>)}
          </div>
          <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className={styles.btnSecondary} onClick={onClose}>Đóng</button>
            {list.length > 0 && <button className={styles.btnPrimary || styles.btnSecondary} onClick={go}>Chạy lại {list.length} ticket</button>}
          </div>
        </>)}
        {run && (
          <div style={{ marginTop: 12, fontSize: 12 }}>
            <div style={{ fontWeight: 700 }}>{run.done ? `Xong ${run.n}/${run.n}` : `Đang xử lý ${run.i}/${run.n}… (đừng đóng cửa sổ, mỗi ticket có thể mất tới 1 phút)`}</div>
            {run.log.map((l, i) => <div key={i} style={{ color: l.ok ? "inherit" : "#ff5c5c", marginTop: 3 }}>{l.text}</div>)}
            {run.done && <div style={{ marginTop: 10, textAlign: "right" }}><button className={styles.btnSecondary} onClick={onClose}>Đóng</button></div>}
          </div>
        )}
      </div>
    </div>
  );
}

// Round 811: extra emails allowed to unlock "xoá bản cũ / sửa" for this declaration (e.g. the email the artist
// registered their membership with). A reason is required and recorded in the rights log.
function AltEmailBlock({ row, onChanged }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = row.alt_emails || [];
  async function call(body) {
    setBusy(true); setErr("");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ id: row.id, ...body }) });
      setEmail(""); setReason("");
      onChanged && onChanged();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <div style={{ marginTop: 10, fontSize: 12 }}>
      <button className={styles.btnSecondary} style={{ padding: "2px 8px", fontSize: 12 }} onClick={() => setOpen(!open)}>
        {open ? "▾" : "▸"} Email được phép sửa/xóa khai báo {list.length ? `(${list.length})` : ""}
      </button>
      {open && (
        <div style={{ marginTop: 6, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8 }}>
          <div style={{ color: "var(--text-faint)", marginBottom: 6 }}>
            Mặc định chỉ email đã gửi khai báo ({row.contact_email || "—"}) được gỡ bản cũ. Thêm email khác (ví dụ email đăng ký thành viên) để người đó cũng nhận mã xác nhận và sửa. Lý do bắt buộc và được ghi lại.
          </div>
          {list.map((a) => (
            <div key={a.email} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
              <b>{a.email}</b> <span style={{ color: "var(--text-faint)" }}>— {a.reason} · {fmt(a.at)}</span>
              <button className={styles.btnSecondary} style={{ padding: "1px 6px", fontSize: 11 }} disabled={busy} onClick={() => call({ action: "alt_email_remove", email: a.email, reason: "Gỡ email được phép" })}>Gỡ</button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
            <input className={styles.input} style={{ width: 220, padding: "4px 8px", fontSize: 12 }} placeholder="Email được phép" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className={styles.input} style={{ width: 260, padding: "4px 8px", fontSize: 12 }} placeholder="Lý do (bắt buộc)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button className={styles.btnSmall} disabled={busy || !email.trim() || reason.trim().length < 3} onClick={() => call({ action: "alt_email_add", email: email.trim(), reason: reason.trim() })}>Thêm</button>
          </div>
          {err && <div style={{ color: "#ff9d5c", marginTop: 4 }}>{err}</div>}
        </div>
      )}
    </div>
  );
}

function Row({ row, info, onChanged }) {
  const [panel, setPanel] = useState(false);
  const [dlg, setDlg] = useState(false);
  const [what, setWhat] = useState("");   // Round 779: what is running (shown while the card is dimmed)
  const [relId, setRelId] = useState(row.release_id || "");
  const [relLabel, setRelLabel] = useState(row.release ? `${row.release.title} — ${row.release.main_artist || ""} (${row.release.did || "no DID"})` : "");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [hist, setHist] = useState(null);
  const [lq, setLq] = useState("");
  const [lhits, setLhits] = useState([]);
  const [lmatch, setLmatch] = useState(row.info?.label_match || "");
  const songKey = row.title_key != null ? `${row.title_key}|${row.artist_key || ""}` : null;

  async function syncFiles() {   // Round 844
    if (!window.confirm("Lưu lại vào thư mục Drive của product: 2 file PDF (Khai báo bản quyền + Thông tin phát hành) và 2 file Word (Thông tin phát hành + Metadata/Lyrics)?\n\nFile cùng tên trong thư mục sẽ được thay bằng bản mới (bản cũ vào thùng rác Drive).")) return;
    setBusy(true); setMsg(""); setWhat("Đang lưu file vào Drive…");
    try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "sync_files", id: row.id }) }); window.alert("Đã lưu file vào thư mục product trên Drive."); } catch (e) { setMsg(e.message); }
    setWhat(""); setBusy(false);
  }
  async function resendToOther() {   // Round 840 — the sender typed a wrong e-mail: send the same confirmation e-mail (+ PDFs) to the corrected address, Cc leader + AR. The stored sender e-mail is NOT changed.
    const to = (window.prompt("Gửi email xác nhận (nội dung giống email gốc + PDF mới nhất) tới email nào?\n(Email người nộp đã lưu trong khai báo sẽ KHÔNG bị đổi.)", "") || "").trim().toLowerCase();
    if (!to) return;
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(to)) { window.alert("Email không hợp lệ."); return; }
    if (!window.confirm(`Xác nhận thông tin và gửi email\n\nGửi email xác nhận + file PDF tới ${to}, Cc leader + AR.\nEmail người nộp đã lưu (${row.contact_email || "—"}) giữ nguyên.\n\nBấm OK để gửi.`)) return;
    setBusy(true); setMsg(""); setWhat("Đang tạo PDF và gửi email…");
    try { const j = await resendConfirmOne(row, "", to); window.alert(`Đã gửi email xác nhận tới ${j.to}.`); } catch (e) { setMsg(e.message); }
    setWhat(""); setBusy(false);
  }
  async function resendOne() {   // Round 815
    if (!row.contact_email) { window.alert("Khai báo này chưa có email người gửi."); return; }
    if (!window.confirm(`Xác nhận thông tin và gửi email\n\nGửi lại email xác nhận (nội dung mới nhất + file PDF mới nhất) tới ${row.contact_email}, Cc leader + AR — như thể họ vừa nộp lại.\n\nBấm OK để gửi.`)) return;
    setBusy(true); setMsg(""); setWhat("Đang tạo PDF và gửi email…");
    try { const j = await resendConfirmOne(row, ""); window.alert(`Đã gửi lại email xác nhận tới ${j.to}.`); } catch (e) { setMsg(e.message); }
    setWhat(""); setBusy(false);
  }
  async function toggleHist() {
    if (hist) { setHist(null); return; }
    try { setHist(await api(`/api/rights-declaration/admin?history=${encodeURIComponent(songKey)}`)); } catch (e) { setMsg(e.message); }
  }
  async function fixHolderEmail() {
    const to = window.prompt("Email ĐÚNG của chủ sở hữu quyền (link xác nhận sẽ được gửi tới đây):", "");
    if (!to) return;
    setBusy(true); setMsg("");
    try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "fix_holder_email", id: row.id, to }) }); onChanged(); window.alert("Đã đổi email và gửi lại link xác nhận."); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function undoConfirm() {   // Round 778 — confirmed into the wrong product
    if (!window.confirm(`Hoàn tác xác nhận “${row.song_title}”?\n\n• Gỡ khai báo khỏi product ${row.release?.did || ""}\n• Trả lại các ô Copyrights đã điền\n• Xoá hồ sơ phát hành đã copy sang product (nếu do lần xác nhận này tạo)\n• Ticket về Pending\n\nProduct (nếu mới tạo) và file đã chuyển trên Drive KHÔNG bị xoá.`)) return;
    setBusy(true); setMsg(""); setWhat("Đang hoàn tác xác nhận…");
    try { const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "undo_confirm", id: row.id }) }); onChanged(); if (j.notes?.length) window.alert(j.notes.join("\n\n")); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function moveTo(h) {   // Round 800 — confirmed into a duplicate product: move the declaration into the existing one (undo, then confirm there). The duplicate product is left for AR to delete.
    if (h.id === row.release_id) { setQ(""); setHits([]); return; }
    const from = row.release?.did || "";
    if (!window.confirm(`Chuyển “${row.song_title}” sang product ${h.title} (${h.did || "no DID"})?\n\n• Gỡ khai báo khỏi product ${from || "hiện tại"} (hoàn tác xác nhận)\n• Xác nhận lại vào product ${h.did || h.title}\n• Product ${from || "cũ"} KHÔNG bị xoá — bạn kiểm tra rồi xoá/ẩn thủ công\n\nBấm OK để chuyển.`)) return;
    setQ(""); setHits([]);
    setBusy(true); setMsg(""); setWhat("Đang chuyển sang product kia (có thể mất 10–30 giây)…");
    try {
      const u = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "undo_confirm", id: row.id }) });
      try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "confirm", id: row.id, release_id: h.id }) }); }
      catch (e2) { onChanged(); window.alert("Đã gỡ khỏi product cũ nhưng chưa xác nhận được vào product mới: " + e2.message + "\n\nKhai báo đang ở Pending — chọn product rồi Confirm lại."); setBusy(false); return; }
      onChanged();
      window.alert(`Đã chuyển sang ${h.did || h.title}.\n\nProduct cũ ${from || ""} vẫn còn — hãy kiểm tra rồi xoá hoặc ẩn nó.` + (u.notes?.length ? "\n\n" + u.notes.join("\n\n") : ""));
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function sendDraft(variant) {   // Round 773 — test the draft wording (to a test address only)
    const to = window.prompt(`Gửi email NHÁP (${variant === "updated" ? "bản cập nhật" : "khai báo mới"}) tới email nào? Chỉ gửi thử, không gửi cho khách.`, "suong.tuyet@vieent.com");
    if (!to) return;
    setBusy(true); setMsg("");
    try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "draft_email", id: row.id, to, variant }) }); window.alert("Đã gửi email nháp tới " + to); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function resendLink() {
    const to = window.prompt("Gửi link khai báo tới email nào?", row.contact_email || "");
    if (!to) return;
    setBusy(true); setMsg("");
    try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "resend_link", id: row.id, to }) }); window.alert("Đã gửi lại link khai báo."); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }

  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => api(`/api/rights-declaration/admin?search=${encodeURIComponent(q)}`).then((j) => setHits(j.releases || [])).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (lq.trim().length < 2) { setLhits([]); return; }
    const t = setTimeout(() => api(`/api/rights-declaration/admin?labelsearch=${encodeURIComponent(labelSearchText(lq))}`).then((j) => setLhits(j.labels || [])).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [lq]);
  useEffect(() => {   // Round 725: the typed label is compared without the "HĐ -" prefix; one exact hit = matched automatically
    const typed = row.info?.label;
    if (lmatch || relId || !typed || row.status === "confirmed" || row.status === "superseded") return;
    const key = labelKey(typed);
    if (key.length < 2) return;
    let live = true;
    api(`/api/rights-declaration/admin?labelsearch=${encodeURIComponent(labelSearchText(typed))}`).then((j) => {
      const exact = (j.labels || []).filter((n) => labelKey(n) === key);
      if (live && exact.length === 1) pickLabel(exact[0]);
    }).catch(() => {});
    return () => { live = false; };
  }, [row.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  async function pickLabel(name) {
    setBusy(true); setMsg("");
    try { const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "map_label", id: row.id, label: name }) }); setLmatch(j.label); setLq(""); setLhits([]); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }

  // Round 830 — one ticket, one button: Confirm / Reject / Reopen on the rights declaration is applied to its release-info form too
  // (Confirm fills only EMPTY product fields; a form that is not in the matching status is left alone). An error here never undoes the rights step.
  async function pairInfo(action, rid) {
    try {
      let ir = info || null;
      if (action === "confirm" && rid) { const j = await api(`/api/release-info/admin?release=${rid}`); ir = j.row || ir; }
      if (!ir) return "";
      const want = action === "confirm" || action === "reject" ? "submitted" : action === "reopen" ? "rejected" : "";
      if (!want || ir.status !== want) return "";
      await api("/api/release-info/admin", { method: "POST", body: JSON.stringify({ action, id: ir.id }) });
    } catch (e) { return "Bản quyền đã xử lý xong, nhưng phần Thông tin phát hành chưa cập nhật được: " + e.message + " — báo dev nếu còn thấy nó ở trạng thái cũ."; }
    return "";
  }
  async function act(action, pickedId) {
    if (busy) return;
    const rid = pickedId || relId;
    if (action === "confirm" && !rid) { setDlg(true); return; }   // Round 767: popup with similar products / create new
    setBusy(true); setMsg(""); setWhat(action === "confirm" ? "Đang xác nhận & ghi vào product (copy file lên Drive — có thể mất 10–30 giây, vui lòng đợi)…" : action === "reject" ? "Đang từ chối…" : action === "reopen" ? "Đang mở lại…" : "Đang xử lý…");
    try { await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action, id: row.id, release_id: rid || null }) }); const pairErr = await pairInfo(action, rid); onChanged(); if (pairErr) window.alert(pairErr); if (action === "resend_holder") window.alert("Đã gửi lại link xác nhận tới chủ sở hữu quyền."); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }

  const pill = (on, text) => <span key={text} className={styles.statusBadge} style={on ? { marginRight: 4, background: "#ff8a00", color: "#fff", fontWeight: 800 } : { marginRight: 4, opacity: 0.3 }}>{text}</span>;   // Round 725: declared = bright orange
  const anyOwned = RIGHTS.some((r) => row.owned?.[r.key]), anyLicensed = RIGHTS.some((r) => row.licensed?.[r.key]);
  return (
    <div aria-busy={busy} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, marginBottom: 12, opacity: busy ? 0.6 : 1, pointerEvents: busy ? "none" : "auto", transition: "opacity .15s" }}>
      {busy && <div role="status" style={{ position: "sticky", top: 8, zIndex: 5, margin: "-4px 0 10px", padding: "8px 12px", borderRadius: 8, background: "rgba(255,138,0,0.14)", border: "1px solid #ff8a00", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}><span className="spin-dot" style={{ display: "inline-block", width: 12, height: 12, border: "2px solid #ff8a00", borderTopColor: "transparent", borderRadius: "50%", animation: "ops-spin 0.8s linear infinite" }} />{what || "Đang xử lý…"}</div>}
      <style>{"@keyframes ops-spin { to { transform: rotate(360deg); } }"}</style>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, cursor: "pointer" }} onClick={() => setPanel(true)} title="Bấm để xem tất cả thông tin khách đã điền">{row.song_title}</div>
          <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
            Sáng tác: {row.composer || "—"} · Trình bày: {row.performer || "—"} · Producer: {row.producer || "—"} · Mixer: {row.mixer || "—"}
          </div>
        </div>
        <div style={{ fontSize: 11, color: "var(--text-faint)", textAlign: "right" }}>
          {fmt(row.created_at)}<br />Người ký: {row.signer_name}{row.contact_email ? <><br />{row.contact_email}</> : null}
        </div>
      </div>
      <div style={{ marginTop: 8, fontSize: 12 }}>
        {anyOwned && <div><b>Sở hữu:</b> {RIGHTS.map((r) => pill(!!row.owned?.[r.key], r.vi))}</div>}
        {anyLicensed && <div style={{ marginTop: 4 }}><b>Được cấp phép:</b> {RIGHTS.map((r) => pill(!!row.licensed?.[r.key], row.licensed?.[r.key] && row.licensed_until?.[r.key] ? `${r.vi} · đến ${row.licensed_until[r.key].split("-").reverse().join("/")}` : r.vi))}</div>}
        <div style={{ marginTop: 4 }}>
          <b>Nền tảng:</b> {row.platforms === "all" ? "Tất cả" : row.platforms === "some" ? `Một số: ${row.platforms_note || "?"}` : "—"} · <b>Thời hạn:</b> {row.term === "perpetual" ? "Vĩnh viễn" : `Có thời hạn ${row.term_note || ""}`}
        </div>
        {row.proof && <div style={{ marginTop: 4 }}><b>Minh chứng:</b> <Linkified text={row.proof} /></div>}
        {row.verify_audit && (
          <div style={{ marginTop: 4, fontSize: 12 }}>
            <b>{row.verify_audit.unverified ? "Email:" : "Xác minh email:"}</b> {row.verify_audit.unverified ? "●" : "✓"} {row.verify_audit.email} · {fmt(row.verify_audit.verified_at)} · IP {row.verify_audit.ip} · {[row.verify_audit.city, row.verify_audit.country].filter(Boolean).join(", ") || "?"} · {row.verify_audit.device} / {row.verify_audit.os} / {row.verify_audit.browser}
            {row.verify_audit.agreements && <div style={{ marginTop: 2 }}><b>Đã tích đồng ý:</b> {[["consent", "ghi nhận thiết bị"], ["truth", "cam kết thông tin / quyền sở hữu"], ["terms", "điều khoản & chính sách bản quyền"], ["ai_policy", "quy định nhạc AI"]].map(([k, l]) => `${row.verify_audit.agreements[k] ? "✓" : "✗"} ${l}`).join(" · ")} · {fmt(row.verify_audit.agreements.at)}{row.verify_audit.agreements.form_lang ? ` · ${row.verify_audit.agreements.form_lang}` : ""}</div>}
            {row.pdf_sha256 && <> · SHA-256 PDF: <code title={row.pdf_sha256}>{row.pdf_sha256.slice(0, 12)}…</code></>}
          </div>
        )}
        {row.holder_name && (
          <div style={{ marginTop: 4 }}>
            <b>Chủ sở hữu xác nhận:</b> {row.holder_name} ({row.holder_email}){" "}
            <span className={styles.statusBadge} style={{ background: row.sign_status === "signed" ? "rgba(46,125,50,0.15)" : row.sign_status === "declined" ? "rgba(209,59,59,0.15)" : "rgba(255,167,38,0.15)" }}>
              {{ signed: "✓ Đã xác nhận", sent: "⏳ Chờ chủ sở hữu xác nhận", declined: "✕ Từ chối", not_configured: "Chưa bật e-sign", none: "—" }[row.sign_status] || row.sign_status}{row.sign_test ? " · TEST" : ""}
            </span>
            {row.signed_pdf_url && <> · <a href={row.signed_pdf_url} target="_blank" rel="noreferrer">📄 Bản đã ký (Drive)</a></>}
            {row.sign_status !== "signed" && row.sign_provider !== "dropbox" && <button className={styles.btnSecondary} style={{ marginLeft: 8, padding: "2px 8px", fontSize: 12 }} onClick={fixHolderEmail} disabled={busy}>✎ Sửa email & gửi lại</button>}
            {row.sign_status === "sent" && row.sign_provider !== "dropbox" && <button className={styles.btnSecondary} style={{ marginLeft: 8, padding: "2px 8px", fontSize: 12 }} onClick={() => act("resend_holder")} disabled={busy}>✉ Gửi lại link</button>}
            {row.holder_audit && !row.holder_audit.declined && <div style={{ fontSize: 12, marginTop: 2 }}>Gõ tên: <b>{row.holder_audit.typed_name}</b> · {fmt(row.signed_at)} · IP {row.holder_audit.ip} · {[row.holder_audit.city, row.holder_audit.country].filter(Boolean).join(", ") || "?"} · {row.holder_audit.device} / {row.holder_audit.os} / {row.holder_audit.browser}{row.holder_audit.confirm_hash && <> · hash <code title={row.holder_audit.confirm_hash}>{row.holder_audit.confirm_hash.slice(0, 12)}…</code></>}</div>}
          </div>
        )}
        {row.change_reason && <div style={{ marginTop: 4 }}><b>Lý do thay đổi:</b> <Linkified text={row.change_reason} /></div>}
        {row.replace_reason && <div style={{ marginTop: 4 }}><b>Lý do xoá bản cũ:</b> <Linkified text={row.replace_reason} /></div>}
        {row.status === "superseded" && <div style={{ marginTop: 4, color: "#ff9d5c" }}>Bản này đã được thay bằng khai báo mới (vẫn được lưu để đối chiếu).</div>}
        <div style={{ marginTop: 4 }}>{row.pdf_url ? <a href={row.pdf_url} target="_blank" rel="noreferrer">📄 Open signed PDF (Drive)</a> : <span style={{ color: "#ff9d5c" }}>No PDF stored — ask the sender for their downloaded copy</span>}</div>
      </div>
      {(() => {
        const inline = row.info && Object.keys(row.info).length ? { answers: row.info, docs: {}, release: row.release || null } : null;
        const shown = info || inline;
        const st = info ? { submitted: "Pending", confirmed: "Confirmed", rejected: "Rejected" }[info.status] || info.status : inline ? "Gửi cùng khai báo" : "";
        return (
          <div style={{ marginTop: 10, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8 }}>
            <div style={{ fontWeight: 800, fontSize: 12, marginBottom: 4 }}>Thông tin phát hành {st && <span className={styles.statusBadge} style={{ marginLeft: 6 }}>{st}</span>}</div>
            {shown ? <InfoSummary row={shown} /> : <div style={{ fontSize: 12, color: "#ff9d5c" }}>Chưa có thông tin phát hành cho sản phẩm này (khách chưa điền phần 2 của form).</div>}
          </div>
        );
      })()}
      {!relId && row.status !== "confirmed" && (
        <div style={{ marginTop: 10, padding: "8px 10px", border: `1px solid ${lmatch ? "var(--border)" : "#ff9d5c"}`, borderRadius: 8, fontSize: 12 }}>
          <b>Chưa khớp bài → phải khớp label:</b> khách ghi “{row.info?.label || "—"}”{" "}
          {lmatch ? <span className={styles.statusBadge} style={{ background: "rgba(46,125,50,0.15)" }}>✓ đã khớp: {lmatch}</span> : <span style={{ color: "#ff9d5c" }}>chưa khớp</span>}
          <div style={{ position: "relative", marginTop: 6 }}>
            <input className={styles.input} style={{ width: 260, padding: "4px 8px", fontSize: 12 }} placeholder="Gõ tên label trong danh sách Labels" value={lq} onChange={(e) => setLq(e.target.value)} />
            {lhits.length > 0 && (
              <div style={{ position: "absolute", zIndex: 10, top: "100%", left: 0, width: 300, background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 8, maxHeight: 220, overflowY: "auto" }}>
                {lhits.map((n) => <div key={n} style={{ padding: "6px 10px", cursor: "pointer", fontSize: 12 }} onClick={() => pickLabel(n)}>{n}</div>)}
              </div>
            )}
          </div>
        </div>
      )}
      <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <b style={{ fontSize: 12 }}>Product:</b>
        {relId ? <><Link href={`/releases/${relId}`} className={styles.rowLink} style={{ fontSize: 12 }}>{relLabel || relId}</Link><Link href={`/releases/${relId}?tab=info`} className={styles.btnSmall} style={{ textDecoration: "none", fontSize: 12 }} title="Mở trang chi tiết sản phẩm (tab Hồ sơ phát hành)">📂 Mở trang sản phẩm</Link></> : <span style={{ fontSize: 12, color: "var(--text-faint)" }}>not linked</span>}
        {row.status !== "superseded" && (
          <div style={{ position: "relative" }}>
            <input className={styles.input} style={{ width: 240, padding: "4px 8px", fontSize: 12 }} placeholder={row.status === "confirmed" ? "Chuyển sang product khác — gõ title / DID / artist" : "Change product — type title / DID / artist"} value={q} onChange={(e) => setQ(e.target.value)} />
            {hits.length > 0 && (
              <div style={{ position: "absolute", zIndex: 10, top: "100%", left: 0, width: 360, background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 8, maxHeight: 220, overflowY: "auto" }}>
                {hits.map((h) => (
                  <div key={h.id} style={{ padding: "6px 10px", cursor: "pointer", fontSize: 12 }} onClick={() => { if (row.status === "confirmed") { moveTo(h); return; } setRelId(h.id); setRelLabel(`${h.title} — ${h.main_artist || ""} (${h.did || "no DID"})`); setQ(""); setHits([]); }}>
                    {h.title} — {h.main_artist || ""} <span style={{ color: "var(--text-faint)" }}>{h.did}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {(row.status === "pending" || row.status === "confirmed") && <AltEmailBlock row={row} onChanged={onChanged} />}
      {dlg && <ConfirmDialog row={row} label={lmatch} onClose={() => setDlg(false)} onPick={(h) => { setDlg(false); setRelId(h.id); setRelLabel(`${h.title} — ${h.main_artist || ""} (${h.did || "no DID"})`); act("confirm", h.id); }} />}
      <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        {row.status === "pending" && <>
          <button className={styles.btnPrimary || styles.btnSecondary} onClick={() => act("confirm")} disabled={busy}>{busy && what.startsWith("Đang xác nhận") ? "⏳ Đang xác nhận…" : "✓ Confirm Bản quyền + Thông tin phát hành"}</button>
          <button className={styles.btnSecondary} onClick={() => act("reject")} disabled={busy}>Reject</button>
        </>}
        {row.status === "confirmed" && <button className={styles.btnSecondary} onClick={undoConfirm} disabled={busy} title="Gỡ khỏi product đã gắn nhầm và đưa ticket về Pending">↩ Hoàn tác xác nhận</button>}
        {row.status !== "pending" && <>
          <span className={styles.statusBadge}>{row.status === "confirmed" ? `Confirmed ${fmt(row.confirmed_at)}${row.confirmed_by_name ? ` · ${row.confirmed_by_name}` : ""}` : row.status === "superseded" ? "Replaced" : `Rejected ${fmt(row.confirmed_at)}`}</span>
          {row.status === "rejected" && <button className={styles.btnSecondary} onClick={() => act("reopen")} disabled={busy}>Reopen</button>}
        </>}
        <button className={styles.btnSecondary} onClick={() => setPanel(true)}>🔎 Xem tất cả</button>
        <button className={styles.btnSecondary} onClick={resendLink} disabled={busy}>✉ Gửi lại link khai báo</button>
        {row.status !== "superseded" && <button className={styles.btnSecondary} onClick={resendOne} disabled={busy} title="Gửi lại email xác nhận với dữ liệu và PDF mới nhất tới email người gửi đầu tiên (Cc leader + AR)">✉ Gửi lại email xác nhận</button>}
        {row.release_id && row.status !== "superseded" && <button className={styles.btnSecondary} onClick={syncFiles} disabled={busy} title="Lưu lại 2 PDF + 2 file Word vào thư mục Drive của product (dùng khi xác nhận bị đứt giữa chừng hoặc Drive lỗi)">📁 Đồng bộ file vào thư mục product</button>}
        {row.status !== "superseded" && <button className={styles.btnSecondary} onClick={resendToOther} disabled={busy} title="Người nộp nhập sai email? Gửi email xác nhận (bản gốc) + PDF tới một email khác, Cc leader + AR. Email đã lưu không đổi.">✉ Gửi email xác nhận tới email khác</button>}
        <button className={styles.btnSecondary} onClick={() => sendDraft("new")} disabled={busy} title="Email nháp để kiểm tra nội dung mới — chưa dùng cho khách">📝 Email nháp (mới)</button>
        <button className={styles.btnSecondary} onClick={() => sendDraft("updated")} disabled={busy} title="Email nháp bản cập nhật — chưa dùng cho khách">📝 Email nháp (cập nhật)</button>
        {songKey && <button className={styles.btnSecondary} onClick={toggleHist}>{hist ? "Ẩn lịch sử" : "Lịch sử thay đổi"}</button>}
        {msg && <span style={{ color: "#d13b3b", fontSize: 12 }}>{msg}</span>}
      </div>
      {panel && <DetailPanel row={row} onClose={() => setPanel(false)} />}
      {hist && (
        <div style={{ marginTop: 10, fontSize: 12, borderTop: "1px solid var(--border)", paddingTop: 8 }}>
          <b>Các phiên bản khai báo ({hist.versions.length})</b>
          {hist.versions.map((v) => <div key={v.id}>{fmt(v.created_at)} · {v.status} · {v.signer_name} · {v.contact_email || "—"}{v.change_reason ? ` · lý do: ${v.change_reason}` : ""}{v.pdf_url && <> · <a href={v.pdf_url} target="_blank" rel="noreferrer">PDF</a></>}</div>)}
          <div style={{ marginTop: 6 }}><b>Nhật ký</b></div>
          {hist.log.length === 0 ? <div style={{ color: "var(--text-faint)" }}>Chưa có.</div> : hist.log.map((l) => <div key={l.id}>{fmt(l.created_at)} · <b style={/_failed$/.test(l.action) ? { color: "#d12a1c" } : undefined}>{/_failed$/.test(l.action) ? "⚠ " : ""}{l.action}</b>{l.actor ? ` · ${l.actor}` : ""}{l.reason ? ` · "${l.reason}"` : ""}{l.ip ? ` · IP ${l.ip}` : ""}</div>)}
        </div>
      )}
    </div>
  );
}

export default function RightsTicketBoard() {
  const [view, setView] = useState("rights");   // Round 697 — "rights" | "info" (Thông tin phát hành, step 2)
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [sq, setSq] = useState("");
  const [resendOpen, setResendOpen] = useState(false);
  const [repairOpen, setRepairOpen] = useState(false);
  const [focusId, setFocusId] = useState("");   // Round 773: /tickets/khai-bao-ban-quyen?id=<declaration> (link in the Friday notice) shows just that ticket
  // Round 810 — ?view=info / ?tab=rejected (links from the dashboard counters)
  useEffect(() => { try { const u = new URLSearchParams(window.location.search); const i = u.get("id"); if (i && /^[0-9a-f-]{36}$/i.test(i)) setFocusId(i); /* Round 830: view=info is the merged "rights" view now */ if (u.get("view") === "phaisinh") setView("phaisinh"); const t0 = u.get("tab"); const t = t0 === "submitted" ? "pending" : t0; if (t && ["pending", "confirmed", "rejected", "archived", "superseded", "all"].includes(t)) setTab(t); } catch (e) { /* ignore */ } }, []);
  const [counts, reloadCounts] = useRightsCounts();
  useEffect(() => { const t = setTimeout(() => setSq(search.trim()), 350); return () => clearTimeout(t); }, [search]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [infoRows, setInfoRows] = useState([]);   // Round 830 — release-info forms for the same tab, shown inside / next to the rights cards
  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try {
      const infoList = { pending: "submitted", confirmed: "confirmed", rejected: "rejected", archived: "archived", all: "all" }[tab];
      const [rj, ij] = await Promise.all([
        api(`/api/rights-declaration/admin?list=${tab}${focusId ? `&id=${focusId}` : ""}${sq ? `&q=${encodeURIComponent(sq)}` : ""}`),
        infoList && !focusId ? api(`/api/release-info/admin?list=${infoList}${sq ? `&q=${encodeURIComponent(sq)}` : ""}`).catch(() => ({ rows: [] })) : Promise.resolve({ rows: [] }),
      ]);
      setRows(rj.rows || []); setInfoRows(ij.rows || []);
    }
    catch (e) { setErr(e.message); setRows([]); setInfoRows([]); }
    setLoading(false);
  }, [tab, sq, focusId]);
  useEffect(() => { load(); }, [load]);
  const reloadAll = useCallback(async () => { await load(); reloadCounts(); }, [load, reloadCounts]);
  const tabNum = { pending: counts?.merged?.pending ?? counts?.rights?.pending, rejected: counts?.merged?.rejected ?? counts?.rights?.rejected, archived: counts?.merged?.archived ?? counts?.rights?.archived };
  // info forms that have no rights card in this list (the artist sent only the info part, or the rights part is already confirmed) get their own card; the rest ride inside the rights card
  const infoByRel = new Map(); infoRows.forEach((r) => { if (r.release_id) infoByRel.set(r.release_id, r); });
  const rightsRel = new Set(rows.map((r) => r.release_id).filter(Boolean));
  const soloInfo = infoRows.filter((r) => !r.release_id || !rightsRel.has(r.release_id));

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container}>
          <TypeSwitcher kind="ticket" current="rights_declaration" />
          <div className={styles.eyebrow}>// Tickets</div>
          <h1 className={styles.title}>Xác nhận sản phẩm mới: bản quyền + thông tin phát hành</h1>
          <style>{"@keyframes rcPulse2{0%,100%{box-shadow:0 0 0 0 rgba(255,122,26,0)}50%{box-shadow:0 0 0 6px rgba(255,122,26,.28)}}@media (prefers-reduced-motion:reduce){.rc-pulse2{animation:none!important}}"}</style>
          {counts && (() => {
            // Round 820 — one counter strip: new products (rights + release-info forms from /newproject) and Phái sinh forms waiting for AR
            const newProd = counts.merged?.pending ?? ((counts.rights?.pending || 0) + (counts.info?.pending || 0)), ps = counts.phaiSinh?.pending || 0;
            const tile = (label, n, sub, go) => (
              <button type="button" onClick={go} className={n > 0 ? "rc-pulse2" : undefined} style={{ textAlign: "left", cursor: "pointer", padding: "12px 20px", borderRadius: 14, border: n > 0 ? "2px solid #ff7a1a" : "1px solid var(--border)", background: n > 0 ? "rgba(255,122,26,.10)" : "transparent", color: "inherit", animation: n > 0 ? "rcPulse2 1.4s ease-in-out infinite" : undefined }}>
                <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.7 }}>{label}</div>
                <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1, color: n > 0 ? "#ff7a1a" : "inherit" }}>{n}</div>
                <div style={{ fontSize: 11, opacity: 0.65 }}>{sub}</div>
              </button>
            );
            return (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                {tile("Sản phẩm mới chờ xử lý", newProd, `Reject ${counts.merged?.rejected ?? counts.rights?.rejected ?? 0} · Archived ${counts.merged?.archived ?? counts.rights?.archived ?? 0}`, () => { setView("rights"); setTab("pending"); })}
                {tile("Phái sinh chờ xử lý", ps, `Reject ${counts.phaiSinh?.rejected || 0} · Archived ${counts.phaiSinh?.archived || 0}`, () => setView("phaisinh"))}
              </div>
            );
          })()}
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            {[["rights", "Sản phẩm mới", counts?.merged?.pending ?? counts?.rights?.pending], ["phaisinh", "Phái sinh", counts?.phaiSinh?.pending]].map(([k, l, n]) => <button key={k} className={view === k ? styles.btnPrimary || styles.btnSecondary : styles.btnSecondary} onClick={() => setView(k)}>{l}{n ? ` (${n})` : ""}</button>)}
            <Link href="/tickets/yeu-cau-doi-tac" style={{ alignSelf: "center", fontSize: 12, marginLeft: 6 }}>Yêu cầu khác từ đối tác{counts?.requests?.pending ? ` (${counts.requests.pending})` : ""} →</Link>
          </div>
          {resendOpen && <ResendDialog onClose={() => setResendOpen(false)} />}
          {repairOpen && <RepairDialog onClose={() => { setRepairOpen(false); reloadCounts && reloadCounts(); }} />}
          {view === "phaisinh" ? <PhaiSinhInbox embedded onChanged={reloadCounts} /> : <>
          <p style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 14 }}>
            Sent by artists through the public form (/newproject). Per-release links (Copyrights tab) pre-fill the product. Check the answers and the signed PDF, make sure the product is right, then Confirm — it is written onto the release (Rights declaration block, plus empty Copyright-checklist fields).
          </p>
          <div style={{ marginBottom: 12 }}>
            <button className={styles.btnSecondary} onClick={() => setResendOpen(true)}>✉ Resend confirm email</button>
            <button className={styles.btnSecondary} onClick={() => setRepairOpen(true)} title="Tìm các khai báo Confirmed bị đứt giữa chừng (không có dòng nhật ký) và hoàn tất: ticket COMPLETE + PDF + Word vào Drive">🛠 Sửa Confirmed bị đứt</button>
            <button className={styles.btnSecondary} onClick={() => { const u = `${window.location.origin}/newproject`; navigator.clipboard?.writeText(u).then(() => alert(`Public form link copied:\n${u}`)).catch(() => window.prompt("Copy this link", u)); }}>🔗 Copy public form link</button>
            <span style={{ fontSize: 11, color: "var(--text-faint)", marginLeft: 8 }}>One link for everyone — blank form each time. Pick the product when you confirm.</span>
          </div>
          <input className={styles.input} style={{ maxWidth: 360, marginBottom: 10 }} placeholder="Tìm bài hát / nghệ sĩ / DID (bỏ qua dấu, hoa thường)" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
            {TABS.map(([k, label]) => <button key={k} className={styles.tabBtn} onClick={() => setTab(k)} style={{ fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "2px solid var(--accent)" : "2px solid transparent" }}>{label}{tabNum[k] != null ? ` (${tabNum[k]})` : ""}</button>)}
          </div>
          {tab === "archived" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 10 }}>Archived: đã reject và hơn 30 ngày không có thao tác nào (mở lại, gửi lại link, email…). Vẫn còn nguyên — bấm Reopen nếu cần mở lại.</div>}
          {tab === "rejected" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 10 }}>Rejected: đã reject, chưa có phản hồi — sau 30 ngày không thao tác sẽ chuyển sang Archived.</div>}
          {err && <div style={{ color: "#d13b3b", marginBottom: 10 }}>{err}</div>}
          {focusId && <div style={{ fontSize: 12, marginBottom: 8 }}>Đang xem 1 ticket được gửi qua link. <a href="#" onClick={(e) => { e.preventDefault(); setFocusId(""); try { window.history.replaceState(null, "", window.location.pathname); } catch (x) { /* ignore */ } }}>Xem tất cả</a></div>}
          {loading ? <LoadingSkeleton /> : rows.length === 0 && soloInfo.length === 0 ? <div className={styles.emptyState}>Không có khai báo nào{sq ? " khớp tìm kiếm" : ""}.</div> : <>
            {rows.map((r) => <Row key={r.id} row={r} info={r.release_id ? infoByRel.get(r.release_id) || null : null} onChanged={reloadAll} />)}
            {soloInfo.length > 0 && <div style={{ fontSize: 12, fontWeight: 800, margin: "14px 0 6px" }}>Chỉ có Thông tin phát hành ({soloInfo.length}) — chưa có khai báo bản quyền đi kèm</div>}
            {soloInfo.map((r) => <InfoCard key={r.id} row={r} onChanged={reloadAll} />)}
          </>}
          </>}
        </div>
      </div>
    </AppShell>
  );
}
