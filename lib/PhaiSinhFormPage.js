"use client";
// Round 753 — PUBLIC Phái sinh form (/newphaisinh). Base version: sender + original song + a list of derivative versions (with AI Tagging) + ticks.
// Submissions go to /api/phai-sinh-form (table phai_sinh_submissions); AR turns them into tickets from /tickets/phai-sinh/inbox.
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR, OR_DK, AiTaggingBlock, FileSlot } from "./ReleaseInfoSections";
import { TermsBlock } from "./ReleaseIntroStep";
import { cleanPhaiSinhForm, emptyTrack, EMPTY_FORM, VERSIONS, MAX_TRACKS } from "./phaiSinhForm";
import { L, LE, getLang } from "./i18n";
import { useLang, LangSwitch } from "./useLang";

const lockS = { background: "#f3f3f3", color: "#444" };
const sec = { fontWeight: 800, fontSize: 17, margin: "0 0 10px" };
const tick = { display: "flex", gap: 10, alignItems: "flex-start", margin: "10px 0", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" };

function TrackCard({ n, t, upd, del, canDel, inboxKey }) {
  const set = (k, v) => upd({ [k]: v });
  return (
    <div id={"ps-track-" + (n - 1)} style={{ border: "1px solid #e7d3c2", borderRadius: 12, padding: 12, margin: "10px 0", background: "#fffdfb" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <b>{L("Bản phái sinh")} {n}</b>
        {canDel && <button type="button" onClick={del} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>{L("Xoá")}</button>}
      </div>
      <Field label={L("Tên bài *")}><input style={inp} value={t.ten_bai} maxLength={200} onChange={(e) => set("ten_bai", e.target.value)} /></Field>
      <Field label={L("Phiên bản *")}>
        <select style={inp} value={t.version} onChange={(e) => set("version", e.target.value)}>
          <option value="">{L("— Chọn —")}</option>
          {VERSIONS.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </Field>
      <Field label={L("Nghệ sĩ trình bày *")}><input style={inp} value={t.artist} maxLength={200} onChange={(e) => set("artist", e.target.value)} /></Field>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => (
          <div key={k} style={{ flex: "1 1 200px" }}><Field label={lab}><input style={inp} value={t[k]} maxLength={200} onChange={(e) => set(k, e.target.value)} /></Field></div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 200px" }}><Field label={L("Thể loại")}><input style={inp} value={t.genre} maxLength={80} onChange={(e) => set("genre", e.target.value)} /></Field></div>
        <div style={{ flex: "1 1 200px" }}><Field label={L("Ngày phát hành dự kiến")}><input type="date" style={inp} value={t.release_date} onChange={(e) => set("release_date", e.target.value)} /></Field></div>
      </div>
      {inboxKey
        ? <FileSlot inboxKey={inboxKey} field="files.audio" label={L("File audio *")} hint={L("tải file lên, hoặc dán link Drive / Dropbox… đã mở quyền xem")} value={t.link_audio} onChange={(v) => set("link_audio", String(v || "").slice(0, 500))} />
        : <Field label={L("Link file audio *")} hint={L("(link Drive / Dropbox… đã mở quyền xem)")}><input style={inp} value={t.link_audio} maxLength={500} onChange={(e) => set("link_audio", e.target.value)} placeholder="https://" /></Field>}
      {inboxKey
        ? <FileSlot inboxKey={inboxKey} field="files.artwork" label={L("Artwork")} hint={L("tải ảnh lên, hoặc dán link")} value={t.link_artwork} onChange={(v) => set("link_artwork", String(v || "").slice(0, 500))} />
        : <Field label={L("Link artwork")}><input style={inp} value={t.link_artwork} maxLength={500} onChange={(e) => set("link_artwork", e.target.value)} placeholder="https://" /></Field>}
      <Field label={L("Lời bài hát / Lyrics")} hint={L("(dán link hoặc toàn bộ lời)")}><textarea style={{ ...inp, minHeight: 80, resize: "vertical" }} value={t.lyrics} maxLength={20000} onChange={(e) => set("lyrics", e.target.value)} /></Field>
      <Field label={L("Ghi chú")}><input style={inp} value={t.note} maxLength={1000} onChange={(e) => set("note", e.target.value)} /></Field>
      <AiTaggingBlock f={{ ai_tagging: t.ai_tagging }} setF={(fn) => upd({ ai_tagging: fn({ ai_tagging: t.ai_tagging }).ai_tagging })}
        onReenter={() => { try { document.getElementById("ps-track-" + (n - 1))?.scrollIntoView({ behavior: "smooth" }); } catch (e) { /* ignore */ } }}
        onPolicy={() => { try { const el = document.getElementById("terms-block"); if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth" }); } } catch (e) { /* ignore */ } }} />
    </div>
  );
}

export default function PhaiSinhFormPage({ token = "" }) {
  useLang(true);
  const [f, setF] = useState(EMPTY_FORM);
  const [errs, setErrs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [inboxKey, setInboxKey] = useState("");   // Round 756: random Drive folder key for this form's uploads (kept across a refresh so a half-sent file can resume)
  useEffect(() => {
    try {
      let k = ""; try { k = sessionStorage.getItem("ps_inbox_key") || ""; } catch (e) { /* ignore */ }
      if (!/^[a-f0-9]{24}$/.test(k)) { const a = new Uint8Array(12); crypto.getRandomValues(a); k = Array.from(a, (x) => x.toString(16).padStart(2, "0")).join(""); try { sessionStorage.setItem("ps_inbox_key", k); } catch (e) { /* ignore */ } }
      setInboxKey(k);
    } catch (e) { /* no crypto: the link boxes still work */ }
  }, []);
  const [fixed, setFixed] = useState({ title: false, artist: false, did: false });   // Round 757 — original song locked by a signed link
  const [linkErr, setLinkErr] = useState("");
  useEffect(() => {
    if (!token) return undefined;
    let dead = false;
    fetch("/api/phai-sinh-form/original?token=" + encodeURIComponent(token)).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (dead) return;
      if (!r.ok || !j.release) { setLinkErr(j.error || "Link không hợp lệ."); return; }
      const x = j.release;
      setF((o) => ({ ...o, original_title: x.title || o.original_title, original_artist: x.artist || o.original_artist, original_did: x.did || o.original_did, label: o.label || x.label || "" }));
      setFixed({ title: !!x.title, artist: !!x.artist, did: !!x.did });
    }).catch(() => { if (!dead) setLinkErr("Không tải được thông tin bài gốc. Hãy tải lại trang."); });
    return () => { dead = true; };
  }, [token]);
  const [sentInfo, setSentInfo] = useState({ code: "", emailed: false });
  const [srvErr, setSrvErr] = useState("");
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const langNow = getLang();
  useEffect(() => { setErrs([]); setSrvErr(""); }, [langNow]);   // error texts are stored as text: drop them when the language changes
  const updTrack = (i, patch) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => (k === i ? { ...t, ...patch } : t)) }));

  async function submit() {
    setSrvErr("");
    const v = cleanPhaiSinhForm({ ...f, lang: getLang() });
    if (!v.ok) {
      setErrs(v.errors);
      setTimeout(() => { const k = v.errors[0].key; const el = document.getElementById("ps-" + k); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30);
      return;
    }
    setErrs([]); setBusy(true);
    try {
      const r = await fetch("/api/phai-sinh-form", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ form: { ...v.data, inbox_key: inboxKey }, ...(token && !linkErr ? { token } : {}) }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      try { sessionStorage.removeItem("ps_inbox_key"); } catch (e2) { /* ignore */ } setSentInfo({ code: String(j.code || ""), emailed: !!j.emailed }); setDone(true); try { window.scrollTo({ top: 0 }); } catch (e) { /* ignore */ }
    } catch (e) { setSrvErr(e.message); }
    setBusy(false);
  }

  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) {
    return (
      <div className="rf-shell" style={wrap}>
        <LangSwitch />
        <div style={{ ...card, textAlign: "center", padding: "30px 18px" }}>
          <div style={{ fontSize: 44 }}>✅</div>
          <h1 style={{ fontSize: 22, margin: "8px 0" }}>{L("Đã gửi thành công")}</h1>
          <p style={{ color: "#555", lineHeight: 1.5 }}>{L("VIEENT đã nhận thông tin các bản phái sinh của bạn và sẽ kiểm tra, liên hệ lại qua email nếu cần bổ sung.")}</p>
          {sentInfo.code && <p style={{ lineHeight: 1.5 }}>{L("Mã tham chiếu của bạn:")} <b style={{ fontSize: 18, letterSpacing: 1 }}>{sentInfo.code}</b></p>}
          <p style={{ color: "#555", fontSize: 13.5 }}>{sentInfo.emailed ? L("Một email xác nhận đã được gửi đến hòm thư bạn đã nhập (kiểm tra cả mục Spam).") : L("Hãy lưu lại mã tham chiếu này để hỏi về form sau này.")}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="rf-shell" style={wrap}>
      <LangSwitch />
      <h1 style={{ fontSize: 26, margin: "26px 0 4px" }}>{L("Gửi bản phái sinh")}</h1>
      <p style={{ color: "#555", marginTop: 0 }}>{L("Dành cho các phiên bản phái sinh (Lofi, Remix, Speed up…) của một bài hát đã phát hành. Vui lòng điền đủ các mục có dấu *.")}</p>

      <div id="ps-sender" style={card}>
        <h2 style={sec}>1. {L("Thông tin người gửi")}</h2>
        <Field label={L("Tên người gửi *")}><input style={inp} value={f.sender_name} maxLength={120} onChange={(e) => set("sender_name", e.target.value)} autoComplete="name" /></Field>
        <Field label={L("Vai trò / chức vụ")}><input style={inp} value={f.sender_role} maxLength={120} onChange={(e) => set("sender_role", e.target.value)} /></Field>
        <Field label={L("Email liên hệ *")}><input type="email" style={inp} value={f.contact_email} maxLength={120} onChange={(e) => set("contact_email", e.target.value)} autoComplete="email" /></Field>
        <Field label={L("Label / Hãng đĩa *")} hint={L("(ghi tên hãng đĩa, hoặc tên nghệ sĩ nếu không có hãng)")}><input style={inp} value={f.label} maxLength={120} onChange={(e) => set("label", e.target.value)} /></Field>
      </div>

      <div id="ps-original" style={card}>
        <h2 style={sec}>2. {L("Bài hát gốc")}</h2>
        <p style={{ ...hintS, marginTop: 0 }}>{L("Bản gốc vocal người thật phải được phát hành trước, sau đó mới phát hành các bản phái sinh.")}</p>
        {token && !linkErr && (fixed.title || fixed.artist) && <p style={{ ...hintS, marginTop: 0, color: "#17652f" }}>🔒 {L("Thông tin bài gốc được điền sẵn từ link của VIEENT.")}</p>}
        {linkErr && <p style={{ ...hintS, marginTop: 0, color: "#a01818" }}>⚠️ {L(linkErr)} {L("Bạn vẫn có thể điền tay bên dưới.")}</p>}
        <Field label={L("Tên bài gốc *")}><input style={{ ...inp, ...(fixed.title ? lockS : null) }} readOnly={fixed.title} value={f.original_title} maxLength={200} onChange={(e) => set("original_title", e.target.value)} /></Field>
        <Field label={L("Nghệ sĩ bài gốc *")}><input style={{ ...inp, ...(fixed.artist ? lockS : null) }} readOnly={fixed.artist} value={f.original_artist} maxLength={200} onChange={(e) => set("original_artist", e.target.value)} /></Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 200px" }}><Field label={L("Mã DID của bài gốc")} hint={L("(nếu có)")}><input style={{ ...inp, ...(fixed.did ? lockS : null) }} readOnly={fixed.did} value={f.original_did} maxLength={60} onChange={(e) => set("original_did", e.target.value)} /></Field></div>
          <div style={{ flex: "1 1 260px" }}><Field label={L("Link bài gốc")} hint={L("(Spotify / YouTube…)")}><input style={inp} value={f.original_link} maxLength={500} onChange={(e) => set("original_link", e.target.value)} placeholder="https://" /></Field></div>
        </div>
        <div style={hintS}>{L("Cần ít nhất mã DID hoặc link của bài gốc.")}</div>
      </div>

      <div id="ps-tracks" style={card}>
        <h2 style={sec}>3. {L("Các bản phái sinh")}</h2>
        {f.tracks.map((t, i) => (
          <TrackCard key={i} inboxKey={inboxKey} n={i + 1} t={t} upd={(patch) => updTrack(i, patch)} canDel={f.tracks.length > 1} del={() => setF((o) => ({ ...o, tracks: o.tracks.filter((_, k) => k !== i) }))} />
        ))}
        {f.tracks.length < MAX_TRACKS && (
          <button type="button" onClick={() => setF((o) => ({ ...o, tracks: [...o.tracks, emptyTrack()] }))} style={{ padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("+ Thêm bản phái sinh")}</button>
        )}
        <Field label={L("Ghi chú chung")}><textarea style={{ ...inp, minHeight: 70, resize: "vertical" }} value={f.note} maxLength={3000} onChange={(e) => set("note", e.target.value)} /></Field>
      </div>

      <TermsBlock />

      <div id="ps-ticks">
        <label style={tick}><input type="checkbox" checked={f.original_released} onChange={(e) => set("original_released", e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} /><span>{L("Tôi xác nhận bản gốc (vocal người thật) của các bài trên đã được phát hành.")}</span></label>
        <label style={tick}><input type="checkbox" checked={f.own_rights} onChange={(e) => set("own_rights", e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} /><span>{L("Tôi cam kết là chủ sở hữu hoặc được ủy quyền hợp pháp đối với các bản phái sinh này, và chịu trách nhiệm trước pháp luật về thông tin đã khai.")}</span></label>
        <label style={tick}><input type="checkbox" checked={f.agree_terms} onChange={(e) => set("agree_terms", e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} /><span>{L("Tôi đã đọc và đồng ý với")} <a href="#terms-block" onClick={() => { const el = document.getElementById("terms-block"); if (el) el.open = true; }} style={{ color: OR_DK, textDecoration: "underline" }}>{L("Điều khoản sử dụng, Chính sách bản quyền và Quy định phát hành nhạc có sử dụng AI")}</a> {L("của VIEENT.")}</span></label>
      </div>

      {errs.length > 0 && (
        <div role="alert" style={{ border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14 }}>
          <b style={{ color: "#b3261e" }}>{L("Vui lòng kiểm tra lại:")}</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{errs.map((e, i) => <li key={i}>{e.error}</li>)}</ul>
        </div>
      )}
      {srvErr && <div role="alert" style={{ border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14, color: "#b3261e" }}>{srvErr}</div>}
      <button type="button" disabled={busy} onClick={submit} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: OR, color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }}>{busy ? L("Đang gửi…") : L("Gửi cho VIEENT")}</button>
    </div>
  );
}
