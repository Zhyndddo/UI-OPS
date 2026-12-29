"use client";
// Round 823/824 — PUBLIC request form (no login), driven by lib/requestForm.js: every kind shows the fields of the ticket it becomes.
// Label + sender are carried from /VIEENTforartists (or typed here). AR sees it in /tickets/yeu-cau-doi-tac.
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR, FileSlot } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getRememberedCarry, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { REQUEST_KINDS, REQUEST_GROUPS } from "../../lib/requestForm";
import { REQUEST_TYPES, fieldsForType, platformOptionsForType, YOUTUBE_PLATFORM_NOTE } from "../../lib/artistProfileRequestTypes";
import { L } from "../../lib/i18n";
import AfterSendActions, { TrackQR } from "../../lib/AfterSendActions";
import { useLang, LangSwitch } from "../../lib/useLang";

export default function NewRequestPage() {
  useLang(true);
  const [f, setF] = useState({ kind: "", label: "", sender_name: "", sender_role: "", contact_email: "", request_type: "", platforms: [], values: {} });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [locked, setLocked] = useState(false);   // Round 847 — opened from /VIEENTforartists with ?kind=…: one request type, own page (no type picker)
  const [pickSet, setPickSet] = useState(null);   // Round 859 — ?kinds=a,b,c : a picker on top limited to these request types, the form below follows the pick
  const [editing, setEditing] = useState(null);   // Round 851 — { code, email } while the partner edits a request already sent (from /newrequest/edit)
  const [dup, setDup] = useState(null);           // Round 851 — { code, status, editable } when the server found the same request still open
  const [extra, setExtra] = useState([]);       // Round 877 — "+ Thêm bài khác": more songs of the SAME request type; each one becomes its own request (own RQ- code)
  const [inboxKey, setInboxKey] = useState("");   // Round 832 — upload session for the optional proof file (Drive _INBOX/<key>)
  useEffect(() => { try { const a = new Uint8Array(12); crypto.getRandomValues(a); setInboxKey([...a].map((x) => x.toString(16).padStart(2, "0")).join("")); } catch { /* upload box stays hidden */ } }, []);
  useEffect(() => {
    const c = getRememberedCarry(); if (c) setF((o) => ({ ...o, label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" }));
    try { const k = new URLSearchParams(window.location.search).get("kind"); if (k && REQUEST_KINDS[k]) { setF((o) => ({ ...o, kind: k })); setLocked(true); } } catch { /* ignore */ }
    try { const sp = new URLSearchParams(window.location.search); const arr = String(sp.get("kinds") || "").split(",").filter((x) => REQUEST_KINDS[x]); if (arr.length && !sp.get("kind")) { setPickSet(arr); setF((o) => ({ ...o, kind: o.kind || arr[0] })); } } catch { /* ignore */ }
    try {
      if (new URLSearchParams(window.location.search).get("edit") === "1") {
        const e = JSON.parse(sessionStorage.getItem("rq_edit_demo") || "null");
        if (e?.code && e.form) { setF((o) => ({ ...o, ...e.form, platforms: e.form.platforms || [], values: e.form.values || {} })); setEditing({ code: e.code, email: e.email }); }
      }
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { setExtra([]); }, [f.kind]);   // another request type = other fields: start the extra songs again
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const setX = (i, k, v) => setExtra((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const addSong = () => setExtra((a) => { const kf = (REQUEST_KINDS[f.kind]?.fields || []).filter((fl) => fl.type === "select" && f[fl.key]); const o = {}; kf.forEach((fl) => { o[fl.key] = f[fl.key]; }); return a.length >= 9 ? a : [...a, o]; });
  const setVal = (k, v) => setF((o) => ({ ...o, values: { ...o.values, [k]: v } }));
  const setPer = (k, p, v) => setF((o) => ({ ...o, values: { ...o.values, [k]: { ...(o.values[k] || {}), [p]: v } } }));
  const togglePlat = (p) => setF((o) => ({ ...o, platforms: o.platforms.includes(p) ? o.platforms.filter((x) => x !== p) : [...o.platforms, p] }));
  async function submit(force) {
    setErr(""); setBusy(true); setDup(null);
    try {
      const r = editing
        ? await fetch("/api/request-form/edit", { method: "POST", headers: { "Content-Type": "application/json", "x-vieent-demo": "1" }, body: JSON.stringify({ action: "save", code: editing.code, email: editing.email, form: { ...f, inbox_key: inboxKey } }) })
        : await fetch("/api/request-form", { method: "POST", headers: { "Content-Type": "application/json", "x-vieent-demo": "1" }, body: JSON.stringify({ form: { ...f, inbox_key: inboxKey, ...(extra.length && multi ? { extra } : {}) }, force: force === true }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.duplicate) { setDup(j); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ } return; }
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      if (editing) { try { sessionStorage.removeItem("rq_edit_demo"); } catch { /* ignore */ } j.updated = true; }
      setDone(j); try { window.scrollTo({ top: 0 }); } catch { /* ignore */ }
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) return (
    <div className="rf-shell" style={wrap}><style>{LIGHT_PAGE_CSS}</style>
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 26, color: OR }}>{done.updated ? L("Đã cập nhật yêu cầu của bạn") : L("Đã nhận yêu cầu của bạn")}</h1>
      <div style={card}>{done.items && done.items.length > 1 ? (
          <div><p style={{ margin: "0 0 6px" }}>{L("Đã tạo")} <b>{done.items.length}</b> {L("phiếu riêng — mỗi bài một mã:")}</p>
            <ul style={{ margin: 0, paddingLeft: 18 }}>{done.items.map((x) => <li key={x.code} style={{ margin: "3px 0" }}><b style={{ fontSize: 16 }}>{x.code}</b> — {x.title} · <a href={`/tracuudemo?code=${encodeURIComponent(x.code)}${x.k ? "&k=" + encodeURIComponent(x.k) : ""}`} style={{ color: OR, fontWeight: 700 }}>{L("theo dõi")}</a></li>)}</ul></div>
        ) : <p style={{ margin: 0 }}>{L("Mã tham chiếu")}: <b style={{ fontSize: 18 }}>{done.code}</b></p>}
        <p style={hintS}>{done.emailed ? L("Chúng tôi đã gửi email xác nhận tới địa chỉ bạn nhập.") : L("Chưa gửi được email xác nhận — hãy lưu lại mã trên.")}</p>
        <AfterSendActions code={done.code} />
        {done.k && !(done.items && done.items.length > 1) && <TrackQR code={done.code} k={done.k} />}
        <p style={{ margin: "10px 0 0" }}><a href="/tracuudemo" style={{ color: OR, fontWeight: 800 }}>{L("Xem tình trạng các phiếu đã gửi →")}</a></p>
        <button type="button" onClick={() => { setDone(null); setF((o) => ({ label: o.label, sender_name: o.sender_name, sender_role: o.sender_role, contact_email: o.contact_email, kind: "", request_type: "", platforms: [], values: {}, proof: "" })); try { const a = new Uint8Array(12); crypto.getRandomValues(a); setInboxKey([...a].map((x) => x.toString(16).padStart(2, "0")).join("")); } catch { /* keep the old key */ } }} style={{ marginTop: 8, padding: "10px 16px", borderRadius: 10, border: "1px solid #ccc", background: "#fff", cursor: "pointer" }}>{L("Gửi yêu cầu khác")}</button></div>
    </div>);
  const k = f.kind, K = REQUEST_KINDS[k];
  const multi = !!K && !K.special && !editing && !["other", "booking_vsounder"].includes(k);   // Round 877 — kinds that are "one song per request"
  const input = (fl, val, on) => fl.type === "textarea" ? <textarea style={{ ...inp, minHeight: fl.max > 1000 ? 100 : 76 }} value={val || ""} maxLength={fl.max || 4000} onChange={(e) => on(e.target.value)} />
    : fl.type === "select" ? <select style={inp} value={val || ""} onChange={(e) => on(e.target.value)}>{["", ...(fl.options || [])].map((o) => <option key={o} value={o}>{o || "—"}</option>)}</select>
    : <input style={inp} value={val || ""} maxLength={fl.max || 300} onChange={(e) => on(e.target.value)} />;
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      <div style={{ background: "#FFF3CD", border: "1px solid #E0B000", color: "#6B5200", padding: "8px 12px", borderRadius: 10, margin: "0 0 10px", fontSize: 13 }}>🧪 <b>DEMO</b> — trang thử nghiệm: email chỉ gửi về hộp thư thử, không tới VIEENT hay đối tác thật.</div>
      <LangSwitch />
      <b style={{ letterSpacing: 1 }}>VIEENT</b>
      <h1 style={{ fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR }}>{locked && K ? L(K.vi) : L("Gửi yêu cầu cho VIEENT")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{locked && K ? L(K.sub) : L("Chọn loại yêu cầu. Bộ phận AR sẽ kiểm tra và phản hồi qua email.")}</p>
      {locked && <p style={{ margin: "0 0 12px", fontSize: 13.5 }}><a href="/VIEENTforartistsdemo" style={{ color: OR, fontWeight: 800 }}>{L("← Chọn việc khác")}</a> · <a href="/newrequestdemo" style={{ color: "#555" }}>{L("Xem tất cả loại yêu cầu")}</a></p>}
      {pickSet && !locked && (
        <>
          <p style={{ margin: "0 0 10px", fontSize: 13.5 }}><a href="/VIEENTforartistsdemo" style={{ color: OR, fontWeight: 800 }}>{L("← Chọn việc khác")}</a></p>
          <div role="tablist" aria-label={L("Loại yêu cầu")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, margin: "0 0 14px" }}>
            {pickSet.map((key) => { const v = REQUEST_KINDS[key], on = k === key; return (
              <button key={key} type="button" role="tab" aria-selected={on} onClick={() => { set("kind", key); setErr(""); }} style={{ textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "12px 14px", borderRadius: 14, border: `2px solid ${on ? OR : "#ddd"}`, background: on ? "#fff4ea" : "#fff" }}>
                <div style={{ fontSize: 15.5, fontWeight: 800, color: on ? OR : "#222" }}>{L(v.vi)}</div>
                <div style={{ fontSize: 12.5, color: "#555", marginTop: 3 }}>{L(v.sub)}</div>
              </button>); })}
          </div>
        </>)}
      {!locked && !pickSet && REQUEST_GROUPS.map((g) => (
        <div key={g} style={{ margin: "0 0 10px" }}>
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.6, color: "#777", margin: "0 0 6px" }}>{L(g).toUpperCase()}</div>
          <div role="radiogroup" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(REQUEST_KINDS).filter(([, v]) => v.group === g).map(([key, v]) => (
              <button key={key} type="button" role="radio" aria-checked={k === key} onClick={() => { set("kind", key); setErr(""); }} style={{ flex: "1 1 200px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "12px 14px", borderRadius: 14, border: `2px solid ${k === key ? OR : "#ddd"}`, background: k === key ? "#fff4ea" : "#fff" }}>
                <div style={{ fontSize: 15.5, fontWeight: 800, color: k === key ? OR : "#222" }}>{k === key ? "● " : "○ "}{L(v.vi)}</div>
                <div style={{ fontSize: 12.5, color: "#555", marginTop: 3 }}>{L(v.sub)}</div>
              </button>))}
          </div>
        </div>))}
      <div style={card}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Label")}</h2>
        <LabelField value={f.label} onChange={(v) => set("label", v)} matched={matched} onMatched={setMatched} />
      </div>
      <div style={{ ...card, padding: "14px 16px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L("Người gửi")}</h2>
        <Field label={L("Tên người gửi *")}><input style={inp} value={f.sender_name} maxLength={120} onChange={(e) => set("sender_name", e.target.value)} autoComplete="name" /></Field>
        <RolePicker value={f.sender_role} onChange={(v) => set("sender_role", v)} />
        <Field label={L("Email liên hệ *")}><input type="email" style={inp} value={f.contact_email} maxLength={120} onChange={(e) => set("contact_email", e.target.value)} autoComplete="email" /></Field>
      </div>
      {K && K.special === "artist_profile" && (
        <div style={card}>
          <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L(K.vi)}</h2>
          <Field label={L("Bạn cần gì? *")}><select style={inp} value={f.request_type} onChange={(e) => setF((o) => ({ ...o, request_type: e.target.value, platforms: [], values: {} }))}><option value="">—</option>{REQUEST_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></Field>
          {f.request_type && (<>
            <Field label={L("Nền tảng *")}>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{platformOptionsForType(f.request_type).map(([pk, pl]) => <label key={pk} style={{ fontSize: 14 }}><input type="checkbox" checked={f.platforms.includes(pk)} onChange={() => togglePlat(pk)} /> {pl}</label>)}</div>
              {f.platforms.includes("youtube") && <div style={hintS}>{YOUTUBE_PLATFORM_NOTE}</div>}
            </Field>
            {fieldsForType(f.request_type).map((fl) => fl.perPlatform
              ? f.platforms.filter((pk) => !fl.gatedBy || (f.values[fl.gatedBy] || {})[pk] === "Yes").map((pk) => <Field key={fl.key + pk} label={`${fl.label} — ${platformOptionsForType(f.request_type).find(([x]) => x === pk)?.[1] || pk}${fl.required ? " *" : ""}`} hint={fl.tooltip}>{input({ ...fl, type: fl.type === "select" ? "select" : fl.multiline ? "textarea" : "text" }, (f.values[fl.key] || {})[pk], (v) => setPer(fl.key, pk, v))}</Field>)
              : <Field key={fl.key} label={`${fl.label}${fl.required ? " *" : ""}`}>{input(fl, f.values[fl.key], (v) => setVal(fl.key, v))}</Field>)}
            <Field label={L("Ghi chú")}><textarea style={{ ...inp, minHeight: 70 }} value={f.note || ""} maxLength={4000} onChange={(e) => set("note", e.target.value)} /></Field>
          </>)}
        </div>)}
      {K && !K.special && (
        <div style={card}>
          <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L(K.vi)}{multi && extra.length ? ` — ${L("Bài")} 1` : ""}</h2>
          {K.fields.filter((fl) => !fl.showIf || f[fl.showIf.key] === fl.showIf.equals).map((fl) => <Field key={fl.key} label={`${L(fl.label)}${fl.required ? " *" : ""}`}>{input(fl, f[fl.key], (v) => set(fl.key, v))}</Field>)}
        </div>)}
      {multi && extra.map((x, i) => (
        <div key={i} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>{L(K.vi)} — {L("Bài")} {i + 2}</h2>
            <button type="button" onClick={() => setExtra((a) => a.filter((_, j) => j !== i))} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13.5 }}>{L("Xoá bài")}</button>
          </div>
          {K.fields.filter((fl) => !fl.showIf || x[fl.showIf.key] === fl.showIf.equals || f[fl.showIf.key] === fl.showIf.equals).map((fl) => <Field key={fl.key} label={`${L(fl.label)}${fl.required ? " *" : ""}`}>{input(fl, x[fl.key] || "", (v) => setX(i, fl.key, v))}</Field>)}
        </div>))}
      {multi && extra.length < 9 && (
        <div style={{ margin: "0 0 12px" }}>
          <button type="button" onClick={addSong} style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: `2px dashed ${OR}`, background: "#fff", color: OR, fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>+ {L("Thêm bài khác")}</button>
          <p style={{ ...hintS, margin: "6px 0 0" }}>{L("Mỗi bài là một phiếu riêng, có mã riêng. Người gửi, label và minh chứng dùng chung.")}</p>
        </div>)}
      {K && inboxKey && (
        <div style={card}>
          <FileSlot demo inboxKey={inboxKey} field="proof.image" label={L("Minh chứng (không bắt buộc)")} hint={L("ảnh chụp màn hình, hợp đồng, giấy ủy quyền… hoặc dán link Google Drive")} value={f.proof || ""} onChange={(v) => set("proof", v)} accept="image/*,.pdf,.doc,.docx" />
        </div>)}
      {dup && (
        <div role="alert" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "14px 16px", margin: "0 0 12px" }}>
          <b>{L("Bạn đã gửi yêu cầu tương tự và chưa xử lý xong.")}</b>{dup.songNo > 1 ? ` (${L("Bài")} ${dup.songNo}${dup.songTitle ? ": " + dup.songTitle : ""})` : ""} {L("Mã")}: <b>{dup.code}</b>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            {dup.editable && <a href={`/newrequestdemo/edit?code=${encodeURIComponent(dup.code)}`} style={{ padding: "9px 14px", background: OR, color: "#fff", borderRadius: 10, fontWeight: 800, textDecoration: "none" }}>{L("Sửa yêu cầu đó")}</a>}
            <a href={`/newrequestdemo/status?code=${encodeURIComponent(dup.code)}`} style={{ padding: "9px 14px", border: `2px solid ${OR}`, color: OR, borderRadius: 10, fontWeight: 800, textDecoration: "none" }}>{L("Xem tình trạng")}</a>
            <button type="button" onClick={() => submit(true)} style={{ padding: "9px 14px", background: "#fff", border: "2px solid #bbb", color: "#444", borderRadius: 10, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("Đây là việc khác, vẫn gửi mới")}</button>
          </div>
        </div>)}
      {editing && <div role="status" style={{ background: "#eef6ff", border: "1px solid #b9d4f5", color: "#1d4f8f", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px", fontWeight: 600 }}>{L("Đang sửa yêu cầu")} {editing.code} — {L("sửa xong bấm Gửi để cập nhật (không tạo yêu cầu mới).")}</div>}
      {err && <div role="alert" style={{ background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }}>{err}</div>}
      <button type="button" disabled={busy || !k} onClick={() => submit()} style={{ width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: busy || !k ? "not-allowed" : "pointer", opacity: busy || !k ? 0.6 : 1 }}>{busy ? L("Đang gửi…") : L("Gửi yêu cầu")}</button>
    </div>
  );
}
