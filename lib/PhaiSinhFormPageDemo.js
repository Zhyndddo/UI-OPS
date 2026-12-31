"use client";
// Round 753 — PUBLIC Phái sinh form (/newphaisinh). Base version: sender + original song + a list of derivative versions (with AI Tagging) + ticks.
// Submissions go to /api/phai-sinh-form (table phai_sinh_submissions); AR turns them into tickets from /tickets/phai-sinh/inbox.
import "./DemoFetch";
import DemoBanner from "./DemoBanner";
import DateInput from "./DateInput";
import { DatePick, TimePick } from "./DateTimePick";
import { useEffect, useRef, useState } from "react";
import { card, inp, Field, hintS, OR, OR_DK, AiTaggingBlock, FileSlot, LYRICS_ACCEPT } from "./ReleaseInfoSections";
import { TermsBlock } from "./ReleaseIntroStep";
import { cleanPhaiSinhForm, emptyTrack, emptyAlbum, rid, EMPTY_FORM, VERSIONS, MAX_TRACKS, autoName, BATCH_TYPES } from "./phaiSinhForm";
import { rightsUsed, emptyRights } from "./phaiSinhRights";
import { LIGHT_PAGE_CSS } from "./EntryFork";
import { L, LE, getLang } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
import { RolePicker, LabelField, OriginalPicker } from "./PhaiSinhPickers";
import { ExcelImport } from "./PhaiSinhExcel";
import { BatchSheet } from "./PhaiSinhSheet";
import { TextImport } from "./PhaiSinhText";
import { PhaiSinhHistory } from "./PhaiSinhHistory";
import { VersionRights } from "./PhaiSinhRightsEditor";
import { AlbumBlock } from "./PhaiSinhAlbum";
import AfterSendActions, { TrackQR } from "./AfterSendActions";

const lockS = { background: "#f3f3f3", color: "#444" };
const sec = { fontWeight: 800, fontSize: 17, margin: "0 0 10px" };
const tick = { display: "flex", gap: 10, alignItems: "flex-start", margin: "10px 0", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" };

const PAIR = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 };   // Round 791 — fields come in pairs
const CREDITS = ["composer", "lyricist", "producer", "mixer"];
// Round 875 — a form loaded from a code: versions of a DIFFERENT original (own_original) are grouped back into song sections; the main song's defaults come from its first version
function regroup(tracks, batchType) {
  if (batchType && batchType !== "song") return { tracks, more: [], main: null };
  const groups = new Map();
  const out = tracks.map((t) => {
    if (!t.own_original) return t;
    const k = [t.orig_title, t.orig_artist, t.orig_did, t.orig_link].join("|");
    if (!groups.has(k)) groups.set(k, { id: rid(), title: t.orig_title, artist: t.artist, origArtist: t.orig_artist, did: t.orig_did, link: t.orig_link, composer: t.orig_composer || t.composer, lyricist: t.orig_lyricist || t.lyricist, producer: t.orig_producer || t.producer, mixer: t.orig_mixer || t.mixer, featuring: t.featuring, genre: t.genre, release_date: t.release_date, release_time: t.release_time });
    return { ...t, song: groups.get(k).id };
  });
  const m0 = tracks.find((t) => !t.own_original);
  return { tracks: out, more: [...groups.values()], main: m0 ? { artist: m0.artist, featuring: m0.featuring, composer: m0.composer, lyricist: m0.lyricist, producer: m0.producer, mixer: m0.mixer, genre: m0.genre, release_date: m0.release_date, release_time: m0.release_time } : null };
}
const songTrackFields = (s) => ({ artist: s.artist, featuring: s.featuring, composer: s.composer, lyricist: s.lyricist, producer: s.producer, mixer: s.mixer, genre: s.genre, release_date: s.release_date, release_time: s.release_time, own_original: true, orig_title: s.title, orig_artist: s.origArtist || s.artist, orig_did: s.did, orig_link: s.link, orig_composer: s.composer, orig_lyricist: s.lyricist, orig_producer: s.producer, orig_mixer: s.mixer });
// the values of one song's section go onto its versions when the version still has the old value (or nothing)
function applySong(t, s, prev) {
  const pf = (k) => (!t[k] || t[k] === prev[k] ? s[k] : t[k]);
  return { ...t, ...songTrackFields(s), artist: pf("artist"), featuring: pf("featuring"), composer: pf("composer"), lyricist: pf("lyricist"), producer: pf("producer"), mixer: pf("mixer"), genre: pf("genre"), release_date: pf("release_date"), release_time: pf("release_time"),
    ten_bai: !t.ten_bai || t.ten_bai === prev.title || t.ten_bai === autoName(prev.title, t.version) ? autoName(s.title, t.version) : t.ten_bai };
}
function TrackCard({ n, t, upd, del, canDel, dup, inboxKey, orig: mainOrig, labelMatched, label, baseTitle, hasPrev, onCopyPrev, onApplyAll, anyOther, batchType = "song", collapsed = false, onOpen, onCollapse, inAlbum = false, onGom, gomHint = "", onUngroup, songMode = false }) {
  const set = (k, v) => upd({ [k]: v });
  const batch = batchType !== "song";
  const ownOn = batch || (t.own_original && !songMode);   // Round 875 — songMode: the original song is edited in its own section above, not on each version
  const base = ownOn ? t.orig_title : baseTitle;
  if (collapsed) {
    const miss = !t.version || !t.artist || !t.link_audio || !rightsUsed(t.rights) || !t.ai_tagging?.level;
    return (
      <div id={"ps-track-" + (n - 1)} style={{ border: `1px solid ${miss ? "#e7d3c2" : "#cfe6d4"}`, borderRadius: 10, padding: "8px 12px", margin: "6px 0", background: "#fffdfb", display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{miss ? "⚠️" : "✅"} <b>{n}.</b> {t.ten_bai || "—"} <span style={hintS}>· {t.version || "?"} · {t.artist || "?"}</span></span>
        <span style={{ display: "flex", gap: 6, flex: "none" }}>
          <button type="button" onClick={onOpen} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700 }}>{L("Sửa")}</button>
          {canDel && <button type="button" onClick={del} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>{L("Xoá")}</button>}
        </span>
      </div>
    );
  }
  const setVersion = (v) => upd({ version: v, ...(!t.ten_bai || t.ten_bai === base || t.ten_bai === autoName(base, t.version) ? { ten_bai: autoName(base, v) } : {}) });
  const orig = ownOn ? { composer: t.orig_composer, lyricist: t.orig_lyricist, producer: t.orig_producer, mixer: t.orig_mixer } : mainOrig;   // this version's own original wins
  const hasOrig = CREDITS.some((k) => orig?.[k]);
  const copyDown = () => { const patch = {}; CREDITS.forEach((k) => { if (orig?.[k]) patch[k] = orig[k]; }); upd(patch); };
  return (
    <div id={"ps-track-" + (n - 1)} style={{ border: "1px solid #e7d3c2", borderRadius: 12, padding: 12, margin: "10px 0", background: "#fffdfb" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <b>{L("Bản phái sinh")} {n}</b>
        <span style={{ display: "flex", gap: 6 }}>
          {onCollapse && <button type="button" onClick={onCollapse} title={L("Thu gọn")} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>▲</button>}
          <button type="button" onClick={dup} title={L("Tạo thêm một bản giống bản này (không chép file)")} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>{L("⧉ Nhân bản")}</button>
          {canDel && <button type="button" onClick={del} style={{ border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>{L("Xoá")}</button>}
        </span>
      </div>
      <Field label={L("Phiên bản *")}>
        <select style={inp} value={t.version} onChange={(e) => setVersion(e.target.value)}>
          <option value="">{L("— Chọn —")}</option>
          {VERSIONS.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </Field>
      <Field label={L("Tên bài *")}><input style={inp} value={t.ten_bai} maxLength={200} onChange={(e) => set("ten_bai", e.target.value)} /></Field>
      {!batch && !songMode && (
      <label style={{ display: "flex", gap: 8, alignItems: "flex-start", margin: "10px 0 4px", cursor: "pointer", fontSize: 14, fontWeight: 600 }}>
        <input type="checkbox" checked={!!t.own_original} onChange={(e) => upd(e.target.checked ? { own_original: true } : { own_original: false })} style={{ width: 18, height: 18, accentColor: OR, flex: "none", marginTop: 1 }} />
        <span>{L("Bản này thuộc một bài gốc KHÁC với bài ở phần Thông tin chung")}</span>
      </label>
      )}
      {ownOn && (
        <div style={{ border: `1px solid ${OR}`, borderRadius: 10, padding: 10, margin: "6px 0 8px", background: "#fffaf5" }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: OR_DK, marginBottom: 4 }}>{L("Bài gốc của bản này")}</div>
          {labelMatched && label && <OriginalPicker label={label} onPick={(it) => upd({ orig_title: it.title, orig_artist: it.artist, orig_did: it.did || "", orig_composer: it.composer || "", orig_producer: it.producer || "", orig_mixer: it.mixer || "", ...(!t.ten_bai || t.ten_bai === t.orig_title || t.ten_bai === autoName(t.orig_title, t.version) ? { ten_bai: autoName(it.title, t.version) } : {}) })} />}
          <Field label={L("Tên bài gốc *")}><input style={inp} value={t.orig_title} maxLength={200} onChange={(e) => upd({ orig_title: e.target.value, ...(!t.ten_bai || t.ten_bai === t.orig_title || t.ten_bai === autoName(t.orig_title, t.version) ? { ten_bai: autoName(e.target.value, t.version) } : {}) })} /></Field>
          <Field label={L("Nghệ sĩ bài gốc *")}><input style={inp} value={t.orig_artist} maxLength={200} onChange={(e) => upd({ orig_artist: e.target.value })} /></Field>
          {batchType !== "kho_nhac" && (<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 160px" }}><Field label="UPC" hint={L("(nếu có)")}><input style={inp} inputMode="numeric" value={t.orig_upc} maxLength={14} onChange={(e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") })} /></Field></div>
            <div style={{ flex: "1 1 160px" }}><Field label="ISRC" hint={L("(nếu có)")}><input style={inp} value={t.orig_isrc} maxLength={14} onChange={(e) => upd({ orig_isrc: e.target.value.toUpperCase() })} /></Field></div>
          </div>)}
          {batchType === "chuyen_net" && <div style={hintS}>{L("Bài gốc đã phát hành: cần link Spotify, hoặc mã UPC / ISRC.")}</div>}
          {batchType !== "kho_nhac" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 200px" }}><Field label={L("Mã DID của bài gốc")} hint={L("(nếu có)")}><input style={inp} value={t.orig_did} maxLength={60} onChange={(e) => upd({ orig_did: e.target.value })} /></Field></div>
            <div style={{ flex: "1 1 260px" }}><Field label={L("Link bài gốc")} hint={L("(Spotify / YouTube…)")}><input id={`ps-fld-${n - 1}-orig_link`} style={inp} value={t.orig_link} maxLength={500} onChange={(e) => upd({ orig_link: e.target.value })} placeholder="https://" /></Field></div>
          </div>}
          <div style={PAIR}>
            {[["orig_composer", "Composer"], ["orig_lyricist", "Lyricist"], ["orig_producer", "Producer"], ["orig_mixer", "Mixer"]].map(([k, lab]) => (
              <div key={k} style={{ flex: "1 1 200px" }}><Field label={lab} hint={L("(bài gốc)")}><input style={inp} value={t[k]} maxLength={200} onChange={(e) => upd({ [k]: e.target.value })} /></Field></div>
            ))}
          </div>
        </div>
      )}
      <div style={PAIR}>
        <Field label={L("Nghệ sĩ trình bày *")}><input style={inp} value={t.artist} maxLength={200} onChange={(e) => set("artist", e.target.value)} /></Field>
        <Field label={L("Feature Artist")} hint={L("(nếu có)")}><input style={inp} value={t.featuring} maxLength={200} onChange={(e) => set("featuring", e.target.value)} placeholder={L("Feat. nghệ sĩ…")} /></Field>
      </div>
      {inboxKey
        ? <FileSlot domId={`ps-fld-${n - 1}-link_audio`} inboxKey={inboxKey} field="files.audio" label={L("File audio *")} hint={L("tải file lên, hoặc dán link Drive / Dropbox… đã mở quyền xem")} value={t.link_audio} onChange={(v) => set("link_audio", String(v || "").slice(0, 500))} />
        : <Field label={L("Link file audio *")} hint={L("(link Drive / Dropbox… đã mở quyền xem)")}><input id={`ps-fld-${n - 1}-link_audio`} style={inp} value={t.link_audio} maxLength={500} onChange={(e) => set("link_audio", e.target.value)} placeholder="https://" /></Field>}
      {!inAlbum && (<>
      {inboxKey
        ? <FileSlot domId={`ps-fld-${n - 1}-link_artwork`} inboxKey={inboxKey} field="files.artwork" label={L("Artwork")} hint={L("tải ảnh lên, hoặc dán link")} value={t.link_artwork} onChange={(v) => set("link_artwork", String(v || "").slice(0, 500))} />
        : <Field label={L("Link artwork")}><input id={`ps-fld-${n - 1}-link_artwork`} style={inp} value={t.link_artwork} maxLength={500} onChange={(e) => set("link_artwork", e.target.value)} placeholder="https://" /></Field>}
      </>)}
      <VersionRights t={t} upd={upd} inboxKey={inboxKey} hasPrev={hasPrev} onCopyPrev={onCopyPrev} onApplyAll={onApplyAll} anyOther={anyOther} />
      <button type="button" onClick={copyDown} disabled={!hasOrig} title={hasOrig ? "" : L("Hãy điền Composer / Lyricist / Producer / Mixer của bài gốc ở mục 2 trước.")} style={{ margin: "4px 0 0", padding: "6px 10px", borderRadius: 8, border: `1px solid ${hasOrig ? OR : "#ddd"}`, background: "#fff", color: hasOrig ? OR_DK : "#aaa", fontWeight: 700, fontSize: 13, cursor: hasOrig ? "pointer" : "not-allowed", fontFamily: "inherit" }}>{L("⤵ Lấy thông tin sáng tạo từ bài gốc")}</button>
      <div style={PAIR}>
        {[["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => (
          <div key={k} style={{ flex: "1 1 200px" }}><Field label={songMode && (k === "composer" || k === "lyricist") ? lab + " *" : lab}><input style={inp} value={t[k]} maxLength={200} onChange={(e) => set(k, e.target.value)} /></Field></div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 200px" }}><Field label={L("Thể loại")}><input style={inp} value={t.genre} maxLength={80} onChange={(e) => set("genre", e.target.value)} /></Field></div>
        {!inAlbum && <div style={{ flex: "1 1 140px" }}><Field label={L("Ngày phát hành dự kiến")}><DatePick style={inp} value={t.release_date} onChange={(e) => set("release_date", e.target.value)} /></Field></div>}
        {!inAlbum && <div style={{ flex: "1 1 110px" }}><Field label={L("Giờ phát hành")}><TimePick style={inp} value={t.release_time} onChange={(e) => set("release_time", e.target.value)} /></Field></div>}
      </div>
      <Field label={L("Lời bài hát / Lyrics")} hint={L("(dán link hoặc toàn bộ lời)")}><textarea style={{ ...inp, minHeight: 80, resize: "vertical" }} value={t.lyrics} maxLength={20000} onChange={(e) => set("lyrics", e.target.value)} /></Field>
      {inboxKey && <FileSlot noLink inboxKey={inboxKey} field="files.lyrics" accept={LYRICS_ACCEPT} label={L("Hoặc tải lên file lời bài hát")} hint={L("Word / PDF / văn bản — .docx, .pdf, .txt")} value="" onChange={(url) => { const cur = String(t.lyrics || "").trim(); if (cur && !/^https?:\/\/\S+$/i.test(cur) && !window.confirm(L("Ô lời bài hát đang có nội dung. Thay bằng link file vừa tải lên?"))) return; set("lyrics", String(url || "").slice(0, 500)); }} />}
      <Field label={L("Ghi chú")}><input style={inp} value={t.note} maxLength={1000} onChange={(e) => set("note", e.target.value)} /></Field>
      <AiTaggingBlock f={{ ai_tagging: t.ai_tagging }} setF={(fn) => upd({ ai_tagging: fn({ ai_tagging: t.ai_tagging }).ai_tagging })}
        onReenter={() => { try { document.getElementById("ps-track-" + (n - 1))?.scrollIntoView({ behavior: "smooth" }); } catch (e) { /* ignore */ } }}
        onPolicy={() => { try { const el = document.getElementById("terms-block"); if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth" }); } } catch (e) { /* ignore */ } }} />
      {(onGom || onUngroup) && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10, paddingTop: 10, borderTop: "1px dashed #e7d3c2" }}>
          {onGom && <button type="button" onClick={onGom} style={{ padding: "9px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>💿 {L("Gom thành album")}</button>}
          {onUngroup && <button type="button" onClick={onUngroup} style={{ padding: "9px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L("Gỡ khỏi album (thành Single)")}</button>}
          {gomHint && <span style={{ ...hintS, color: "#a01818" }}>{gomHint}</span>}
        </div>
      )}
    </div>
  );
}

// Round 888 — Kho nhạc / Chuyển net: EVERY row is one ORIGINAL song (no "Phiên bản", no "Bài gốc của bản này").
// title / artist / credits live once on the track and are mirrored into orig_* (what the server reads for an own-original row); rows imported from Excel (orig_* only) are read through the same fallback.
const BATCH_VERSION = "Bản gốc";
const BSYNC = { ten_bai: "orig_title", artist: "orig_artist", composer: "orig_composer", lyricist: "orig_lyricist", producer: "orig_producer", mixer: "orig_mixer" };
const bGet = (t, k) => t[k] || (BSYNC[k] ? t[BSYNC[k]] : "") || "";
const bNorm = (t) => { const o = { ...t, own_original: true, version: t.version || BATCH_VERSION }; Object.keys(BSYNC).forEach((k) => { const v = bGet(t, k); o[k] = v; o[BSYNC[k]] = v; }); return o; };
const bMiss = (t, bt) => !bGet(t, "ten_bai") || !bGet(t, "artist") || !t.link_audio || !rightsUsed(t.rights) || !t.ai_tagging?.level || (bt === "chuyen_net" && !t.orig_link && !t.orig_upc && !t.orig_isrc && !t.orig_did);
const BT_CSS = ".bt-row{display:grid;grid-template-columns:30px minmax(0,2fr) minmax(0,1.4fr) auto;gap:6px;align-items:center}.bt-head{font-size:12px;font-weight:800;color:#777;padding:0 4px}.bt-act{display:flex;gap:6px;align-items:center;justify-content:flex-end;flex-wrap:wrap}@media (max-width:640px){.bt-row{grid-template-columns:minmax(0,1fr)}.bt-head{display:none}.bt-act{justify-content:flex-start}}";
const miniBtn = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700 };

// Round 890 — song / row tab bar. In-flow copy sits above the list; when it scrolls out of sight a fixed copy floats at the top of the screen
// (position: fixed on purpose — a sticky bar dies as soon as any ancestor has overflow set).
function SongFloatBar({ items, activeId, onPick, onAdd, addLabel }) {
  const anchor = useRef(null);
  const [fl, setFl] = useState(null);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      try {
        const a = anchor.current; if (!a) return;
        const r = a.getBoundingClientRect(); const par = a.parentElement ? a.parentElement.getBoundingClientRect() : null;
        setFl(r.bottom < 0 && par && par.bottom > 140 ? { left: r.left, width: r.width } : null);
      } catch (e) { /* ignore */ }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    window.addEventListener("scroll", on, true); window.addEventListener("resize", on); on();
    return () => { window.removeEventListener("scroll", on, true); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, [items.length]);
  if (!items || items.length < 2) return null;
  const barCss = { background: "#fff", borderBottom: "1px solid #eee", padding: "8px 0", display: "flex", gap: 6, overflowX: "auto" };
  const chips = (
    <>
      {items.map((it) => { const on = it.id === activeId; return (
        <button key={it.id} type="button" role="tab" aria-selected={on} onClick={() => onPick(it.id)} style={{ flex: "none", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", padding: "8px 12px", borderRadius: 999, border: `1px solid ${on ? OR : "#ddd"}`, background: on ? OR : "#fff", color: on ? "#fff" : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>{it.label}</button>
      ); })}
      {onAdd && <button type="button" onClick={onAdd} style={{ flex: "none", padding: "8px 12px", borderRadius: 999, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>+ {addLabel}</button>}
    </>
  );
  return (
    <>
      <div ref={anchor} role="tablist" style={{ ...barCss, margin: "0 0 10px" }}>{chips}</div>
      {fl && <div role="tablist" style={{ ...barCss, position: "fixed", top: 0, left: fl.left, width: fl.width, zIndex: 60, boxShadow: "0 4px 14px rgba(0,0,0,.14)" }}>{chips}</div>}
    </>
  );
}

function BatchSongCard({ n, t, upd, del, canDel, dup, inboxKey, batchType, collapsed = false, onOpen, onCollapse, inAlbum = false, hasPrev, onCopyPrev, onApplyAll, anyOther, onUngroup, rowMode = false }) {
  const g = (k) => bGet(t, k);
  const set = (k, v) => upd({ own_original: true, version: t.version || BATCH_VERSION, [k]: v, ...(BSYNC[k] ? { [BSYNC[k]]: v } : {}) });
  const published = batchType === "chuyen_net";
  if (collapsed && !rowMode) {
    const miss = bMiss(t, batchType);
    return (
      <div id={"ps-track-" + (n - 1)} style={{ border: `1px solid ${miss ? "#e7d3c2" : "#cfe6d4"}`, borderRadius: 10, padding: "8px 12px", margin: "6px 0", background: "#fffdfb", display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{miss ? "⚠️" : "✅"} <b>{n}.</b> {g("ten_bai") || "—"} <span style={hintS}>· {g("artist") || "?"}</span></span>
        <span style={{ display: "flex", gap: 6, flex: "none" }}>
          <button type="button" onClick={onOpen} style={miniBtn}>{L("Sửa")}</button>
          {canDel && <button type="button" onClick={del} style={{ ...miniBtn, fontWeight: 400 }}>{L("Xoá")}</button>}
        </span>
      </div>
    );
  }
  return (
    <div id={rowMode ? undefined : "ps-track-" + (n - 1)} style={rowMode ? { padding: "4px 2px 2px" } : { border: "1px solid #e7d3c2", borderRadius: 12, padding: 12, margin: "10px 0", background: "#fffdfb" }}>
      {!rowMode && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <b>{L("Bài")} {n}</b>
          <span style={{ display: "flex", gap: 6 }}>
            {onCollapse && <button type="button" onClick={onCollapse} title={L("Thu gọn")} style={{ ...miniBtn, fontWeight: 400 }}>▲</button>}
            <button type="button" onClick={dup} title={L("Tạo thêm một bài giống bài này (không chép file)")} style={{ ...miniBtn, fontWeight: 400 }}>{L("⧉ Nhân bản")}</button>
            {canDel && <button type="button" onClick={del} style={{ ...miniBtn, fontWeight: 400 }}>{L("Xoá")}</button>}
          </span>
        </div>
      )}
      {!rowMode && <Field label={L("Tên bài *")}><input style={inp} value={g("ten_bai")} maxLength={200} onChange={(e) => set("ten_bai", e.target.value)} /></Field>}
      {!rowMode && (
        <div style={PAIR}>
          <Field label={L("Nghệ sĩ trình bày *")}><input style={inp} value={g("artist")} maxLength={200} onChange={(e) => set("artist", e.target.value)} /></Field>
          <Field label={L("Feature Artist")} hint={L("(nếu có)")}><input style={inp} value={t.featuring} maxLength={200} onChange={(e) => upd({ featuring: e.target.value })} placeholder={L("Feat. nghệ sĩ…")} /></Field>
        </div>
      )}
      {rowMode && <Field label={L("Feature Artist")} hint={L("(nếu có)")}><input style={inp} value={t.featuring} maxLength={200} onChange={(e) => upd({ featuring: e.target.value })} placeholder={L("Feat. nghệ sĩ…")} /></Field>}
      {published && (
        <div style={{ border: `1px solid ${OR}`, borderRadius: 10, padding: 10, margin: "6px 0 8px", background: "#fffaf5" }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: OR_DK, marginBottom: 4 }}>{L("Thông tin bài đã phát hành")}</div>
          <div style={hintS}>{L("Cần ISRC / UPC hoặc link bài hát trên Spotify.")}</div>
          <div style={PAIR}>
            <Field label="UPC" hint={L("(nếu có)")}><input style={inp} inputMode="numeric" value={t.orig_upc} maxLength={14} onChange={(e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") })} /></Field>
            <Field label="ISRC" hint={L("(nếu có)")}><input style={inp} value={t.orig_isrc} maxLength={14} onChange={(e) => upd({ orig_isrc: e.target.value.toUpperCase() })} /></Field>
          </div>
          <div style={PAIR}>
            <Field label={L("Link bài hát")} hint={L("(Spotify / YouTube…)")}><input id={`ps-fld-${n - 1}-orig_link`} style={inp} value={t.orig_link} maxLength={500} onChange={(e) => upd({ orig_link: e.target.value })} placeholder="https://" /></Field>
            <Field label={L("Mã DID")} hint={L("(nếu có)")}><input style={inp} value={t.orig_did} maxLength={60} onChange={(e) => upd({ orig_did: e.target.value })} /></Field>
          </div>
        </div>
      )}
      {inboxKey
        ? <FileSlot domId={`ps-fld-${n - 1}-link_audio`} inboxKey={inboxKey} field="files.audio" label={L("File audio *")} hint={L("tải file lên, hoặc dán link Drive / Dropbox… đã mở quyền xem")} value={t.link_audio} onChange={(v) => upd({ link_audio: String(v || "").slice(0, 500) })} />
        : <Field label={L("Link file audio *")} hint={L("(link Drive / Dropbox… đã mở quyền xem)")}><input id={`ps-fld-${n - 1}-link_audio`} style={inp} value={t.link_audio} maxLength={500} onChange={(e) => upd({ link_audio: e.target.value })} placeholder="https://" /></Field>}
      {!inAlbum && (<>
      {inboxKey
        ? <FileSlot domId={`ps-fld-${n - 1}-link_artwork`} inboxKey={inboxKey} field="files.artwork" label={L("Artwork")} hint={L("tải ảnh lên, hoặc dán link")} value={t.link_artwork} onChange={(v) => upd({ link_artwork: String(v || "").slice(0, 500) })} />
        : <Field label={L("Link artwork")}><input id={`ps-fld-${n - 1}-link_artwork`} style={inp} value={t.link_artwork} maxLength={500} onChange={(e) => upd({ link_artwork: e.target.value })} placeholder="https://" /></Field>}
      </>)}
      <VersionRights t={t} upd={upd} inboxKey={inboxKey} hasPrev={hasPrev} onCopyPrev={onCopyPrev} onApplyAll={onApplyAll} anyOther={anyOther} />
      <div style={PAIR}>
        {[["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => (
          <div key={k} style={{ flex: "1 1 200px" }}><Field label={lab}><input style={inp} value={g(k)} maxLength={200} onChange={(e) => set(k, e.target.value)} /></Field></div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 200px" }}><Field label={L("Thể loại")}><input style={inp} value={t.genre} maxLength={80} onChange={(e) => upd({ genre: e.target.value })} /></Field></div>
        {!inAlbum && <div style={{ flex: "1 1 140px" }}><Field label={L("Ngày phát hành dự kiến")}><DatePick style={inp} value={t.release_date} onChange={(e) => upd({ release_date: e.target.value })} /></Field></div>}
        {!inAlbum && <div style={{ flex: "1 1 110px" }}><Field label={L("Giờ phát hành")}><TimePick style={inp} value={t.release_time} onChange={(e) => upd({ release_time: e.target.value })} /></Field></div>}
      </div>
      <Field label={L("Lời bài hát / Lyrics")} hint={L("(dán link hoặc toàn bộ lời)")}><textarea style={{ ...inp, minHeight: 80, resize: "vertical" }} value={t.lyrics} maxLength={20000} onChange={(e) => upd({ lyrics: e.target.value })} /></Field>
      <Field label={L("Ghi chú")}><input style={inp} value={t.note} maxLength={1000} onChange={(e) => upd({ note: e.target.value })} /></Field>
      <AiTaggingBlock f={{ ai_tagging: t.ai_tagging }} setF={(fn) => upd({ ai_tagging: fn({ ai_tagging: t.ai_tagging }).ai_tagging })}
        onReenter={() => { try { document.getElementById("ps-track-" + (n - 1))?.scrollIntoView({ behavior: "smooth" }); } catch (e) { /* ignore */ } }}
        onPolicy={() => { try { const el = document.getElementById("terms-block"); if (el) { el.open = true; el.scrollIntoView({ behavior: "smooth" }); } } catch (e) { /* ignore */ } }} />
      {rowMode && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <button type="button" onClick={dup} style={{ ...miniBtn, fontWeight: 400 }}>{L("⧉ Nhân bản")}</button>
        </div>
      )}
      {onUngroup && <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #e7d3c2" }}><button type="button" onClick={onUngroup} style={{ padding: "9px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L("Gỡ khỏi album (thành Single)")}</button></div>}
    </div>
  );
}

// table layout: one line per song (title, artist, audio ✓, done ✓, open / delete); the rest opens under the line
function BatchRow({ n, t, upd, del, canDel, batchType, open, onToggle, first, children }) {
  const miss = bMiss(t, batchType);
  const set = (k, v) => upd({ own_original: true, version: t.version || BATCH_VERSION, [k]: v, ...(BSYNC[k] ? { [BSYNC[k]]: v } : {}) });
  return (
    <div id={"ps-track-" + (n - 1)} style={{ borderTop: first ? "none" : "1px solid #eee", padding: "6px 0" }}>
      {first && <div className="bt-row bt-head"><span>#</span><span>{L("Tên bài *")}</span><span>{L("Nghệ sĩ trình bày *")}</span><span style={{ textAlign: "right" }}>{L("Audio · Đủ chưa")}</span></div>}
      <div className="bt-row">
        <b style={{ textAlign: "center", color: "#777" }}>{n}</b>
        <input style={{ ...inp, margin: 0 }} placeholder={L("Tên bài *")} value={bGet(t, "ten_bai")} maxLength={200} onChange={(e) => set("ten_bai", e.target.value)} />
        <input style={{ ...inp, margin: 0 }} placeholder={L("Nghệ sĩ trình bày *")} value={bGet(t, "artist")} maxLength={200} onChange={(e) => set("artist", e.target.value)} />
        <span className="bt-act">
          <span title={t.link_audio ? L("Đã có audio") : L("Chưa có audio")} style={{ fontSize: 13, fontWeight: 700, color: t.link_audio ? "#17652f" : "#a01818" }}>{t.link_audio ? "🎵 ✓" : "🎵 ✕"}</span>
          <span title={miss ? L("Còn thiếu thông tin") : L("Đã đủ thông tin")}>{miss ? "⚠️" : "✅"}</span>
          <button type="button" aria-expanded={open} onClick={onToggle} style={miniBtn}>{open ? "▲" : "▼ " + L("Chi tiết")}</button>
          {canDel && <button type="button" onClick={del} aria-label={L("Xoá")} style={{ ...miniBtn, fontWeight: 400 }}>✕</button>}
        </span>
      </div>
      {open && <div style={{ margin: "8px 0 4px", padding: "8px 10px", border: "1px solid #e7d3c2", borderRadius: 10, background: "#fffdfb" }}>{children}</div>}
    </div>
  );
}

export default function PhaiSinhFormPageDemo({ token = "", bridge = null, keySuffix = "" }) {   // Round 793 — bridge = { label, sender_name, sender_role, contact_email, matched, onBack } from the shared first page
  useLang(true);
  const INBOX_SK = "ps_inbox_key_demo" + keySuffix;   // Round 856 — the merged upload page keeps several tabs mounted: each has its own Drive upload session key
  const [f, setF] = useState(() => (bridge ? { ...EMPTY_FORM, label: bridge.label, sender_name: bridge.sender_name, sender_role: bridge.sender_role, contact_email: bridge.contact_email } : EMPTY_FORM));
  const N = (n) => n - (bridge ? 1 : 0);   // section numbers shift by one when the label card is on the first page
  const [errs, setErrs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [inboxKey, setInboxKey] = useState("");   // Round 756: random Drive folder key for this form's uploads (kept across a refresh so a half-sent file can resume)
  useEffect(() => {
    try {
      let k = ""; try { k = sessionStorage.getItem(INBOX_SK) || ""; } catch (e) { /* ignore */ }
      if (!/^[a-f0-9]{24}$/.test(k)) { const a = new Uint8Array(12); crypto.getRandomValues(a); k = Array.from(a, (x) => x.toString(16).padStart(2, "0")).join(""); try { sessionStorage.setItem(INBOX_SK, k); } catch (e) { /* ignore */ } }
      setInboxKey(k);
    } catch (e) { /* no crypto: the link boxes still work */ }
  }, []);
  const [fixed, setFixed] = useState({ title: false, artist: false, did: false });   // Round 757 — original song locked by a signed link
  const [linkErr, setLinkErr] = useState("");
  const [labelMatched, setLabelMatched] = useState(!!bridge?.matched);
  // Round 829 — the label / sender can be corrected on the entry page while this form stays mounted: copy the new values in (tracks typed so far are untouched)
  useEffect(() => {
    if (!bridge) return;
    setF((o) => (o.label === bridge.label && o.sender_name === bridge.sender_name && o.sender_role === bridge.sender_role && o.contact_email === bridge.contact_email ? o : { ...o, label: bridge.label, sender_name: bridge.sender_name, sender_role: bridge.sender_role, contact_email: bridge.contact_email }));
    setLabelMatched(!!bridge.matched);
  }, [bridge?.label, bridge?.sender_name, bridge?.sender_role, bridge?.contact_email, bridge?.matched]); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 759 — every derivative's song name starts as the original title (until the sender edits that name)
  const [dflt, setDflt] = useState({ artist: "", composer: "", lyricist: "", producer: "", mixer: "", genre: "", featuring: "", release_date: "", release_time: "" });   // Round 762 — defaults for all versions
  const [closed, setClosed] = useState({});   // Round 789 — per-card collapse (key = track._k); unset = auto (long lists show one open card)
  const [albClosed, setAlbClosed] = useState({});
  const [gomMsg, setGomMsg] = useState({ i: -1, text: "" });
  // Round 875 — several songs in one form: the main song is f.original_* + dflt; every extra song lives in `more` and its versions carry track.song = its id (own_original + orig_* are kept in sync)
  const [more, setMore] = useState([]);
  const [activeSong, setActiveSong] = useState("main");
  const [songClosed, setSongClosed] = useState({});
  const [narrow, setNarrow] = useState(false);
  useEffect(() => { try { const mq = window.matchMedia("(max-width: 640px)"); const on = () => setNarrow(mq.matches); on(); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); } catch (e) { return undefined; } }, []);
  const [layout, setLayout] = useState("card");   // Round 888/904 — Kho nhạc / Chuyển net rows: "sheet" (spreadsheet grid) | "table" | "card" (desktop starts on the sheet, phones on cards)
  useEffect(() => { try { setLayout(window.innerWidth >= 700 ? "sheet" : "card"); } catch { /* ignore */ } }, []);
  const [verPick, setVerPick] = useState("");   // Round 888 — song id whose "+ Thêm bản phái sinh" popup is open
  const [openIdx, setOpenIdx] = useState(0);   // Round 763 — long lists show one expanded row, the rest as one-line summaries
  const prevTitle = useRef("");
  useEffect(() => {
    const prev = prevTitle.current, now = f.original_title;
    if (prev === now) return;
    prevTitle.current = now;
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => (!t.own_original && (!t.ten_bai || t.ten_bai === prev || t.ten_bai === autoName(prev, t.version)) ? { ...t, ten_bai: autoName(now, t.version) } : t)) }));
  }, [f.original_title]);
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
  const [sentInfo, setSentInfo] = useState({ code: "", emailed: false, k: "" });
  const [srvErr, setSrvErr] = useState("");
  const [dup, setDup] = useState(null);   // Round 853 — { code, status, editable } when the server found the same derivative still open
  const [editing, setEditing] = useState(null);   // Round 852 — { code, email } while the sender edits a form already sent (from /newphaisinh/edit)
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("edit") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_edit_demo") || "null");
      if (!e?.code || !e.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      const g = regroup((fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), fm.batch_type);
      setF({ ...EMPTY_FORM, ...fm, tracks: g.tracks, albums: fm.albums || [] }); setMore(g.more); if (g.main) setDflt((d) => ({ ...d, ...g.main }));
      setEditing({ code: e.code, email: e.email });
    } catch (e2) { /* ignore */ }
  }, []);
  const [suggesting, setSuggesting] = useState(null);   // Round 863 — { code, email } while the sender proposes changes to a form AR already took
  const [sugReason, setSugReason] = useState("");
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("suggest") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_suggest_demo") || "null");
      if (!e?.code || !e.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      setF({ ...EMPTY_FORM, ...fm, tracks: (fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), albums: fm.albums || [] });
      setSuggesting({ code: e.code, email: e.email });
    } catch (e2) { /* ignore */ }
  }, []);
  const [clonedFrom, setClonedFrom] = useState("");   // Round 861 — a NEW form started from an earlier one (history -> "Nhân bản")
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("clone") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_clone_demo") || "null");
      if (!e?.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      const g = regroup((fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), fm.batch_type);
      setF({ ...EMPTY_FORM, ...fm, parent: "", tracks: g.tracks, albums: fm.albums || [] }); setMore(g.more); if (g.main) setDflt((d) => ({ ...d, ...g.main }));
      setClonedFrom(e.code || "");
      sessionStorage.removeItem("ps_clone_demo");
    } catch (e2) { /* ignore */ }
  }, []);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const langNow = getLang();
  useEffect(() => { setErrs([]); setSrvErr(""); }, [langNow]);   // error texts are stored as text: drop them when the language changes
  const updTrack = (i, patch) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => (k === i ? { ...t, ...patch } : t)) }));

  const cloneRights = (r) => JSON.parse(JSON.stringify(r));
  const blankStarter = (t, o) => !t.version && !t.artist && !t.link_audio && !t.orig_title && (!t.ten_bai || t.ten_bai === o.original_title);
  const addVersion = (v, sid = "main") => setF((o) => {
    const keep = o.tracks.filter((t) => !blankStarter(t, o));
    if (keep.length >= MAX_TRACKS) return o;
    const mine = keep.filter((t) => (t.song || "main") === sid);
    const last = mine[mine.length - 1] || keep[keep.length - 1];
    const batchOn = o.batch_type !== "song";
    const sg = sid === "main" ? null : more.find((x) => x.id === sid);
    const nt = { ...emptyTrack(), ...(sg ? { ...songTrackFields(sg), song: sid } : dflt), version: batchOn ? BATCH_VERSION : v, own_original: batchOn || !!sg, ten_bai: batchOn ? "" : autoName(sg ? sg.title : o.original_title, v), ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() };
    return { ...o, tracks: [...keep, nt] };
  });
  const setBatchType = (bt) => setF((o) => ({ ...o, batch_type: bt, tracks: bt === "song" ? o.tracks.map((t) => (t.version === BATCH_VERSION ? { ...t, version: "" } : t)) : o.tracks.map(bNorm) }));
  // Round 847 — /VIEENTforartists card "Bản chuyển net và kho nhạc" opens this form with ?batch=chuyen_net (or kho_nhac): preselect that batch type once
  useEffect(() => { try { const b = new URLSearchParams(window.location.search).get("batch"); if (b === "chuyen_net" || b === "kho_nhac") setBatchType(b); } catch { /* ignore */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 871 — the merged upload page (UploadHubDemo) has ONE "Chuyển net / Kho nhạc" tab with a small checker (already released on Spotify?); it sets the batch type here through the bridge
  useEffect(() => { const b = bridge?.batch; if (b === "chuyen_net" || b === "kho_nhac") setBatchType(b); }, [bridge?.batch]); // eslint-disable-line react-hooks/exhaustive-deps
  const setDefault = (k, v) => { const prev = dflt[k]; setDflt((d) => ({ ...d, [k]: v })); setF((o) => ({ ...o, tracks: o.tracks.map((t) => (!t.song && (!t[k] || t[k] === prev) ? { ...t, [k]: v } : t)) })); };   // Round 875: only the main song's versions (an extra song has its own defaults)
  const dupTrack = (i) => setF((o) => (o.tracks.length >= MAX_TRACKS ? o : { ...o, tracks: [...o.tracks.slice(0, i + 1), { ...JSON.parse(JSON.stringify(o.tracks[i])), _k: rid(), songs: [], link_audio: "", link_artwork: "", version: "", ten_bai: o.tracks[i].own_original ? o.tracks[i].orig_title : o.original_title }, ...o.tracks.slice(i + 1)] }));
  const copyPrevRights = (i) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => (k === i && i > 0 ? { ...t, rights: cloneRights(o.tracks[i - 1].rights), rights_note: o.tracks[i - 1].rights_note || "" } : t)) }));
  const applyRightsAll = (i) => setF((o) => ({ ...o, tracks: o.tracks.map((t) => ({ ...t, rights: cloneRights(o.tracks[i].rights), rights_note: o.tracks[i].rights_note || "" })) }));
  const applyAiAll = () => setF((o) => ({ ...o, tracks: o.tracks.map((t) => ({ ...t, ai_tagging: o.tracks[0]?.ai_tagging ? JSON.parse(JSON.stringify(o.tracks[0].ai_tagging)) : null })) }));

  // Round 875 — song sections ---------------------------------------------------------------------------------------------------------
  const songVal = (sid) => (sid === "main"
    ? { title: f.original_title, artist: dflt.artist, origArtist: f.original_artist, did: f.original_did, link: f.original_link, composer: dflt.composer, lyricist: dflt.lyricist, producer: dflt.producer, mixer: dflt.mixer, featuring: dflt.featuring, genre: dflt.genre, release_date: dflt.release_date, release_time: dflt.release_time }
    : (more.find((x) => x.id === sid) || {}));
  const setSongMany = (sid, patch) => {
    if (sid === "main") {
      Object.entries(patch).forEach(([k, v]) => {
        if (k === "title") set("original_title", v);
        else if (k === "origArtist") set("original_artist", v);
        else if (k === "did") set("original_did", v);
        else if (k === "link") set("original_link", v);
        else if (k === "artist") { if (!f.original_artist || f.original_artist === dflt.artist) set("original_artist", v); setDefault("artist", v); }
        else if (CREDITS.includes(k)) { set("original_" + k, v); setDefault(k, v); }
        else setDefault(k, v);
      });
      return;
    }
    const prev = more.find((x) => x.id === sid); if (!prev) return;
    const next = { ...prev, ...patch };
    setMore((m) => m.map((x) => (x.id === sid ? next : x)));
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => (t.song === sid ? applySong(t, next, prev) : t)) }));
  };
  const setSong = (sid, k, v) => setSongMany(sid, { [k]: v });
  const addSong = () => {
    const id = rid(), m = songVal("main");
    setMore((x) => [...x, { id, title: "", artist: m.artist || "", origArtist: "", did: "", link: "", composer: "", lyricist: "", producer: "", mixer: "", featuring: "", genre: "", release_date: "", release_time: "" }]);
    setActiveSong(id); setSongClosed((c) => ({ ...c, [id]: false }));
    setTimeout(() => { try { document.getElementById("ps-song-" + id)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* ignore */ } }, 80);
  };
  const delSong = (sid) => {
    if (!window.confirm(L("Xoá bài này cùng các bản phái sinh của nó?"))) return;
    setMore((m) => m.filter((x) => x.id !== sid));
    setF((o) => tidy({ ...o, tracks: o.tracks.filter((t) => t.song !== sid) }));
    setActiveSong("main");
  };
  const songNo = (sid) => (sid === "main" ? 1 : 2 + more.findIndex((x) => x.id === sid));

  // Round 789 — "Gom thành album": every Single above the button (and the card itself) becomes ONE album; songs already in another album do not count
  const tidy = (o) => {
    const cnt = {}; o.tracks.forEach((t) => { if (t.album) cnt[t.album] = (cnt[t.album] || 0) + 1; });
    return { ...o, albums: (o.albums || []).filter((a) => (cnt[a.id] || 0) >= 2), tracks: o.tracks.map((t) => (t.album && (cnt[t.album] || 0) < 2 ? { ...t, album: "" } : t)) };
  };
  const openTrack = (i) => { { const sid = f.tracks[i]?.song || "main"; setActiveSong(sid); setSongClosed((c) => ({ ...c, [sid]: false })); } const k = f.tracks[i]?._k; if (k) setClosed((c) => ({ ...c, [k]: false })); setOpenIdx(i); const a = f.tracks[i]?.album; if (a) setAlbClosed((c) => ({ ...c, [a]: false })); };
  const gom = (i) => {
    const ids = f.tracks.map((t, k) => (k <= i && !t.album && (t.song || "main") === (f.tracks[i].song || "main") ? k : -1)).filter((k) => k >= 0);
    if (ids.length < 2) { setGomMsg({ i, text: L("Cần ít nhất 2 bài ở phía trên (chưa thuộc album nào) để gom thành album.") }); return; }
    setGomMsg({ i: -1, text: "" });
    const al = emptyAlbum(ids.length <= 6 ? "EP" : "Album"); const sel = new Set(ids);
    setF((o) => ({ ...o, albums: [...(o.albums || []), al], tracks: o.tracks.map((t, k) => (sel.has(k) ? { ...t, album: al.id } : t)) }));
    setTimeout(() => { try { document.getElementById("ps-album-" + al.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* ignore */ } }, 60);
  };
  const ungroup = (i) => setF((o) => tidy({ ...o, tracks: o.tracks.map((t, k) => (k === i ? { ...t, album: "" } : t)) }));
  const splitAlbum = (aid) => setF((o) => tidy({ ...o, tracks: o.tracks.map((t) => (t.album === aid ? { ...t, album: "" } : t)) }));
  const updAlbum = (aid, patch) => setF((o) => ({ ...o, albums: (o.albums || []).map((a) => (a.id === aid ? { ...a, ...patch } : a)) }));
  const addToAlbum = (aid) => setF((o) => {
    if (o.tracks.length >= MAX_TRACKS) return o;
    const idx = o.tracks.map((t) => t.album).lastIndexOf(aid); const last = o.tracks[idx];
    const nt = { ...emptyTrack(), ...dflt, album: aid, version: "", ten_bai: autoName(o.original_title, ""), ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() };
    return { ...o, tracks: [...o.tracks.slice(0, idx + 1), nt, ...o.tracks.slice(idx + 1)] };
  });
  // Round 790 — Chuyển net / Kho nhạc: pick Single / EP / Album, then fill the new product
  const addProduct = (kind) => {
    if (kind === "Single") { addVersion(""); if (f.batch_type !== "song") setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length); setTimeout(() => { try { const els = document.querySelectorAll('[id^="ps-track-"]'); els[els.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ } }, 80); return; }
    setF((o) => {
      const keep = o.tracks.filter((t) => !blankStarter(t, o));
      if (keep.length + 2 > MAX_TRACKS) return o;
      const al = emptyAlbum(kind);
      const mk = () => ({ ...emptyTrack(), ...dflt, album: al.id, own_original: true, version: "", ten_bai: "", ai_tagging: null, rights: emptyRights() });
      const last = keep[keep.length - 1];
      const seed = last && rightsUsed(last.rights) ? last.rights : null;
      const two = [mk(), mk()].map((t) => (seed ? { ...t, rights: cloneRights(seed), ai_tagging: last.ai_tagging } : t));
      setTimeout(() => { try { document.getElementById("ps-album-" + al.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* ignore */ } }, 80);
      return { ...o, albums: [...(o.albums || []), al], tracks: [...keep, ...two] };
    });
  };
  const delTrack = (i) => setF((o) => tidy({ ...o, tracks: o.tracks.filter((_, k) => k !== i) }));
  // Round 904 — spreadsheet layout: every cell edit / paste lands here (rows are added as needed, a new row starts from the shared defaults and the previous row's rights + AI answers)
  const [sheetOpen, setSheetOpen] = useState(-1);
  const sheetNewRow = (last) => ({ ...emptyTrack(), ...dflt, version: BATCH_VERSION, own_original: true, ten_bai: "", ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() });
  const sheetCells = (cells) => setF((o) => {
    if (!cells.length) return o;
    const tracks = o.tracks.slice();
    const need = Math.min(MAX_TRACKS, Math.max(...cells.map((c) => c.i)) + 1);
    while (tracks.length < need) tracks.push(sheetNewRow(tracks[tracks.length - 1]));
    cells.forEach(({ i, k, v }) => { const t = tracks[i]; if (!t) return; tracks[i] = { ...t, own_original: true, version: t.version || BATCH_VERSION, [k]: v, ...(BSYNC[k] ? { [BSYNC[k]]: v } : {}) }; });
    return { ...o, tracks };
  });
  const sheetAddRows = (n) => setF((o) => {
    const tracks = o.tracks.slice();
    for (let k = 0; k < n && tracks.length < MAX_TRACKS; k++) tracks.push(sheetNewRow(tracks[tracks.length - 1]));
    return { ...o, tracks };
  });
  const sheetWhy = (t) => {
    const out = [];
    if (!bGet(t, "ten_bai")) out.push(L("tên bài"));
    if (!bGet(t, "artist")) out.push(L("nghệ sĩ"));
    if (!t.link_audio) out.push(L("file audio"));
    if (f.batch_type === "chuyen_net" && !t.orig_link && !t.orig_upc && !t.orig_isrc && !t.orig_did) out.push(L("link / UPC / ISRC bài đã phát hành"));
    if (!rightsUsed(t.rights)) out.push(L("quyền (Chi tiết)"));
    if (!t.ai_tagging?.level) out.push(L("AI tagging (Chi tiết)"));
    return out;
  };

  // Round 772: jump to the exact wrong box (link boxes carry a target id), else to the block of the form
  function goErr(e, open) {
    const m = /^track-(\d+)$/.exec(e.key);
    if (open && m) openTrack(Number(m[1]));
    const am = /^album-(.+)$/.exec(e.key);
    if (open && am) setAlbClosed((c) => ({ ...c, [am[1]]: false }));
    setTimeout(() => {
      const el = (e.target && document.getElementById(e.target)) || document.getElementById("ps-" + e.key);
      if (!el) return;
      el.style.scrollMarginTop = "90px"; el.scrollIntoView({ behavior: "smooth", block: e.target ? "center" : "start" });
      if (e.target) { try { el.focus({ preventScroll: true }); } catch (x) { /* ignore */ } }
    }, open && m ? 80 : 0);
  }

  async function submit(force) {
    setSrvErr(""); setDup(null);
    const v = cleanPhaiSinhForm({ ...f, tracks: f.batch_type !== "song" ? f.tracks.map(bNorm) : f.tracks, original_artist: f.original_artist || dflt.artist, lang: getLang() }, { v2: true });
    if (!v.ok) {
      setErrs(v.errors);
      { const m = /^track-(\d+)$/.exec(v.errors[0].key); if (m) openTrack(Number(m[1])); const am = /^album-(.+)$/.exec(v.errors[0].key); if (am) setAlbClosed((c) => ({ ...c, [am[1]]: false })); }
      setTimeout(() => goErr(v.errors[0]), 80);
      return;
    }
    if (suggesting && String(sugReason).trim().length < 5) { setSrvErr(L("Hãy ghi lý do đề xuất sửa (ít nhất 5 ký tự).")); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e5) { /* ignore */ } return; }
    // Round 829 — submitting sends the confirmation e-mail: say to whom and ask first (same rule as the /newproject form)
    if (v.data.contact_email && !window.confirm(L("Xác nhận thông tin và gửi email") + "\n\n" + (editing ? L("Bản cập nhật form sẽ được gửi tới {0}. Bấm OK để gửi.", v.data.contact_email) : L("Bản ghi nhận gửi form sẽ được gửi tới {0}. Bấm OK để gửi.", v.data.contact_email)))) return;
    setErrs([]); setBusy(true);
    try {
      const r = suggesting
        ? await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "suggest", code: suggesting.code, email: suggesting.email, form: { ...v.data, inbox_key: inboxKey }, reason: sugReason.trim() }) })
        : editing
        ? await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", code: editing.code, email: editing.email, form: { ...v.data, inbox_key: inboxKey } }) })
        : await fetch("/api/phai-sinh-form", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ form: { ...v.data, inbox_key: inboxKey }, ...(token && !linkErr ? { token } : {}), force: force === true }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.duplicate) { setDup(j); setBusy(false); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e4) { /* ignore */ } return; }
      if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
      if (suggesting) { try { sessionStorage.removeItem("ps_suggest_demo"); } catch (e3) { /* ignore */ } }
      if (editing) { try { sessionStorage.removeItem("ps_edit_demo"); } catch (e3) { /* ignore */ } }
      try { sessionStorage.removeItem(INBOX_SK); } catch (e2) { /* ignore */ } setSentInfo({ code: String(j.code || ""), emailed: !!j.emailed, k: String(j.k || "") }); setDone(true); try { window.scrollTo({ top: 0 }); } catch (e) { /* ignore */ }
    } catch (e) { setSrvErr(e.message); }
    setBusy(false);
  }

  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) {
    return (
      <div className="rf-shell" style={wrap}>
        <style>{LIGHT_PAGE_CSS}</style>
        {!keySuffix && <><DemoBanner /><LangSwitch /></>}
        <div style={{ ...card, textAlign: "center", padding: "30px 18px" }}>
          <div style={{ fontSize: 44 }}>✅</div>
          <h1 style={{ fontSize: 22, margin: "8px 0" }}>{editing ? L("Đã cập nhật thành công") : L("Đã gửi thành công")}</h1>
          <p style={{ color: "#555", lineHeight: 1.5 }}>{L("VIEENT đã nhận thông tin các bản phái sinh của bạn và sẽ kiểm tra, liên hệ lại qua email nếu cần bổ sung.")}</p>
          {sentInfo.code && <p style={{ lineHeight: 1.5 }}>{L("Mã tham chiếu của bạn:")} <b style={{ fontSize: 18, letterSpacing: 1 }}>{sentInfo.code}</b></p>}
          {!keySuffix && <AfterSendActions code={sentInfo.code} />}
          {sentInfo.code && sentInfo.k && <TrackQR code={sentInfo.code} k={sentInfo.k} />}
          <p style={{ color: "#555", fontSize: 13.5 }}>{sentInfo.emailed ? L("Một email xác nhận đã được gửi đến hòm thư bạn đã nhập (kiểm tra cả mục Spam).") : L("Hãy lưu lại mã tham chiếu này để hỏi về form sau này.")}</p>
        </div>
      </div>
    );
  }
  // Round 875 — the song sections (song type only): the original + its defaults + its versions in ONE collapsible block per song; on a phone each song is a tab
  const trackBlocks = (sid) => {
    const sv = songVal(sid);
    const idxs = f.tracks.map((t, i) => i).filter((i) => (f.tracks[i].song || "main") === sid);
    const blocks = []; const seen = new Set();
    idxs.forEach((i) => { const t = f.tracks[i]; if (!t.album) blocks.push({ i }); else if (!seen.has(t.album)) { seen.add(t.album); blocks.push({ album: t.album }); } });
    const isCol = (t, i) => (closed[t._k] !== undefined ? closed[t._k] : f.tracks.length > 6 && openIdx !== i);
    const orig = { composer: sv.composer, lyricist: sv.lyricist, producer: sv.producer, mixer: sv.mixer };
    const card1 = (t, i, inAlbum) => (
      <TrackCard key={t._k || i} songMode batchType="song" collapsed={isCol(t, i)} onOpen={() => openTrack(i)} onCollapse={() => setClosed((c) => ({ ...c, [t._k]: true }))} inAlbum={inAlbum} onGom={!inAlbum ? () => gom(i) : undefined} gomHint={gomMsg.i === i ? gomMsg.text : ""} onUngroup={inAlbum ? () => ungroup(i) : undefined} labelMatched={labelMatched} label={f.label} baseTitle={sv.title} orig={orig} inboxKey={inboxKey} n={i + 1} t={t} upd={(patch) => updTrack(i, patch)} canDel={f.tracks.length > 1} del={() => delTrack(i)} dup={() => dupTrack(i)} hasPrev={i > 0} onCopyPrev={() => copyPrevRights(i)} onApplyAll={() => applyRightsAll(i)} anyOther={f.tracks.length > 1} />
    );
    let an = 0;
    return blocks.map((b) => {
      if (b.i !== undefined) return card1(f.tracks[b.i], b.i, false);
      const al = (f.albums || []).find((x) => x.id === b.album);
      if (!al) return f.tracks.map((t, i) => (t.album === b.album ? card1(t, i, false) : null));
      an += 1;
      const members = f.tracks.map((t, i) => ({ t, i })).filter((m) => m.t.album === al.id);
      return (
        <AlbumBlock key={al.id} n={an} album={al} count={members.length} original={{ title: sv.title, artist: sv.origArtist || sv.artist }} batchType="song" inboxKey={inboxKey} open={!albClosed[al.id]} onToggle={() => setAlbClosed((c) => ({ ...c, [al.id]: !c[al.id] }))} upd={(patch) => updAlbum(al.id, patch)} onAddSong={() => addToAlbum(al.id)} onSplit={() => splitAlbum(al.id)}>
          {members.map((m) => card1(m.t, m.i, true))}
        </AlbumBlock>
      );
    });
  };
  const songSection = (sid) => {
    const sv = songVal(sid), isMain = sid === "main", no = songNo(sid);
    const nVers = f.tracks.filter((t) => (t.song || "main") === sid).length;
    const shut = !!songClosed[sid];
    const lockT = isMain && fixed.title, lockA = isMain && fixed.artist, lockD = isMain && fixed.did;
    const btn = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13.5 };
    const txt = (k, extra) => <input style={{ ...inp, ...(extra || null) }} value={sv[k] || ""} maxLength={200} onChange={(e) => setSong(sid, k, e.target.value)} />;
    return (
      <div key={sid} id={isMain ? "ps-original" : "ps-song-" + sid} style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <h2 style={{ ...sec, margin: 0, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{L("Bài hát")} {no}{sv.title ? ": " + sv.title : ""}</h2>
          <span style={{ display: "flex", gap: 6, flex: "none" }}>
            {!isMain && <button type="button" onClick={() => delSong(sid)} style={btn}>{L("Xoá bài")}</button>}
            <button type="button" aria-expanded={!shut} onClick={() => setSongClosed((c) => ({ ...c, [sid]: !c[sid] }))} style={btn}>{shut ? "▼ " + L("Mở") : "▲ " + L("Thu gọn")}</button>
          </span>
        </div>
        {shut ? <div style={{ ...hintS, marginTop: 8 }}>{sv.artist || "—"} · {nVers} {L("bản phái sinh")}</div> : (
          <div style={{ marginTop: 10 }}>
            {isMain && token && !linkErr && (fixed.title || fixed.artist) && <p style={{ ...hintS, marginTop: 0, color: "#17652f" }}>🔒 {L("Thông tin bài gốc được điền sẵn từ link của VIEENT.")}</p>}
            {isMain && linkErr && <p style={{ ...hintS, marginTop: 0, color: "#a01818" }}>⚠️ {L(linkErr)} {L("Bạn vẫn có thể điền tay bên dưới.")}</p>}
            {labelMatched && !lockT && <OriginalPicker label={f.label} onPick={(it) => setSongMany(sid, { title: it.title, ...(it.artist ? { origArtist: it.artist } : {}), did: it.did || sv.did || "", composer: it.composer || sv.composer || "", producer: it.producer || sv.producer || "", mixer: it.mixer || sv.mixer || "" })} />}
            <Field label={L("Tên bài gốc *")}><input style={{ ...inp, ...(lockT ? lockS : null) }} readOnly={lockT} value={sv.title || ""} maxLength={200} onChange={(e) => setSong(sid, "title", e.target.value)} /></Field>
            <div style={PAIR}>
              <Field label={L("Nghệ sĩ trình bày *")}><input style={{ ...inp, ...(lockA ? lockS : null) }} readOnly={lockA} value={sv.artist || ""} maxLength={200} onChange={(e) => setSong(sid, "artist", e.target.value)} /></Field>
              <Field label={L("Feature Artist")}><input style={inp} value={sv.featuring || ""} maxLength={200} onChange={(e) => setSong(sid, "featuring", e.target.value)} placeholder={L("Feat. nghệ sĩ…")} /></Field>
            </div>
            <div style={PAIR}>
              <Field label="Composer *">{txt("composer")}</Field>
              <Field label="Lyricist *">{txt("lyricist")}</Field>
              <Field label="Producer">{txt("producer")}</Field>
              <Field label="Mixer">{txt("mixer")}</Field>
            </div>
            <Field label={L("Thể loại")}>{txt("genre")}</Field>
            <div style={PAIR}>
              <Field label={L("Mã DID của bài gốc")}><input style={{ ...inp, ...(lockD ? lockS : null) }} readOnly={lockD} value={sv.did || ""} maxLength={60} onChange={(e) => setSong(sid, "did", e.target.value)} /></Field>
              <Field label={L("Link bài gốc")}><input id={isMain ? "ps-fld-original_link" : undefined} style={inp} value={sv.link || ""} maxLength={500} onChange={(e) => setSong(sid, "link", e.target.value)} placeholder="https://" /></Field>
            </div>
            <div style={{ fontWeight: 800, fontSize: 15, margin: "16px 0 6px" }}>{L("Các bản phái sinh")}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              {VERSIONS.map((v) => { const c = f.tracks.filter((t) => (t.song || "main") === sid && t.version === v).length; return (
                <button key={v} type="button" onClick={() => addVersion(v, sid)} style={{ padding: "8px 12px", borderRadius: 999, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>{c ? `${v} ×${c}` : `+ ${v}`}</button>
              ); })}
            </div>
            {trackBlocks(sid)}
            {f.tracks.length < MAX_TRACKS && <button type="button" onClick={() => setVerPick(sid)} style={{ padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>+ {L("Thêm bản phái sinh")}</button>}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14, paddingTop: 10, borderTop: "1px dashed #e5e5e5" }}>
              <button type="button" aria-expanded="true" onClick={() => { setSongClosed((c) => ({ ...c, [sid]: true })); try { const el = document.getElementById(isMain ? "ps-original" : "ps-song-" + sid); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) { /* no-op */ } }} style={btn}>▲ {L("Thu gọn bài này")}</button>
            </div>
          </div>
        )}
      </div>
    );
  };
  const songIds = ["main", ...more.map((x) => x.id)];
  const songsArea = (
    <div id="ps-tracks">
      <SongFloatBar
        items={songIds.map((sid) => ({ id: sid, label: `${songNo(sid)}. ${songVal(sid).title || L("Bài mới")}` }))}
        activeId={songIds.includes(activeSong) ? activeSong : "main"}
        onPick={(sid) => { setActiveSong(sid); setSongClosed((c) => ({ ...c, [sid]: false })); setTimeout(() => { try { document.getElementById(sid === "main" ? "ps-original" : "ps-song-" + sid)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* ignore */ } }, 60); }}
        onAdd={narrow && f.tracks.length < MAX_TRACKS ? addSong : null}
        addLabel={L("Bài khác")} />
      {(narrow ? [songIds.includes(activeSong) ? activeSong : "main"] : songIds).map((sid) => songSection(sid))}
      {!narrow && f.tracks.length < MAX_TRACKS && <button type="button" onClick={addSong} style={{ width: "100%", padding: "12px 14px", margin: "0 0 12px", borderRadius: 12, border: `2px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>+ {L("Thêm bài hát khác")}</button>}
      <div style={card}>
        <Field label={L("Ghi chú chung")}><textarea style={{ ...inp, minHeight: 70, resize: "vertical" }} value={f.note} maxLength={3000} onChange={(e) => set("note", e.target.value)} /></Field>
      </div>
    </div>
  );
  return (
    <div className="rf-shell" style={wrap}>
      <style>{LIGHT_PAGE_CSS}</style>
      {!keySuffix && <><DemoBanner /><LangSwitch /></>}
      <h1 style={{ fontSize: 26, margin: "26px 0 4px" }}>{bridge?.batch ? L(bridge.batch === "chuyen_net" ? "Chuyển net" : "Kho nhạc") : L("Gửi bản phái sinh")}</h1>
      {dup && (
        <div role="alert" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "14px 16px", margin: "0 0 12px" }}>
          <b>{L("Bạn đã gửi form có bản phái sinh tương tự và chưa xử lý xong.")}</b> {L("Mã")}: <b>{dup.code}</b>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            {dup.editable && <a href={`/newphaisinhdemo/edit?code=${encodeURIComponent(dup.code)}`} style={{ padding: "9px 14px", background: OR, color: "#fff", borderRadius: 10, fontWeight: 800, textDecoration: "none" }}>{L("Sửa form đó")}</a>}
            <button type="button" onClick={() => submit(true)} style={{ padding: "9px 14px", background: "#fff", border: "2px solid #bbb", color: "#444", borderRadius: 10, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("Đây là bản khác, vẫn gửi mới")}</button>
          </div>
        </div>)}
      {suggesting && (
        <div role="status" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px" }}>
          <div style={{ fontWeight: 700 }}>🔁 {L("Đề xuất sửa form")} {suggesting.code}</div>
          <div style={{ fontSize: 13.5, margin: "4px 0 8px" }}>{L("AR đã tiếp nhận form này nên form gốc không đổi trực tiếp. Mọi thay đổi bạn làm bên dưới sẽ gửi cho AR như một đề xuất, AR chấp nhận hay từ chối từng mục.")}</div>
          <textarea value={sugReason} onChange={(e) => setSugReason(e.target.value)} rows={2} placeholder={L("Lý do đề xuất sửa (bắt buộc)")} style={{ width: "100%", boxSizing: "border-box", padding: 8, borderRadius: 8, border: "1px solid #e0c58a", font: "inherit" }} />
        </div>
      )}
      {clonedFrom && <div role="status" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px", fontWeight: 600 }}>{L("Form mới được nhân bản từ")} {clonedFrom} — {L("kiểm tra lại các mục rồi gửi như một form mới.")}</div>}
      {editing && <div role="status" style={{ background: "#eef6ff", border: "1px solid #b9d4f5", color: "#1d4f8f", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px", fontWeight: 600 }}>{L("Đang sửa form")} {editing.code} — {L("sửa xong bấm Gửi để cập nhật (không tạo form mới).")}</div>}
      <p style={{ color: "#555", marginTop: 0 }}>{bridge?.batch === "chuyen_net" ? L("Chuyển cả danh sách bài đã phát hành trên các nền tảng nhạc số sang VIEENT. Cần ISRC / UPC hoặc link bài hát trên Spotify của từng bài. Vui lòng điền đủ các mục có dấu *.") : bridge?.batch === "kho_nhac" ? L("Đưa cả danh sách bài chưa phát hành vào kho nhạc của VIEENT. Vui lòng điền đủ các mục có dấu *.") : L("Dành cho các phiên bản phái sinh (Lofi, Remix, Speed up…) của một bài hát đã phát hành. Vui lòng điền đủ các mục có dấu *.")}</p>

      {!bridge && (      <div id="ps-label" style={card}>
        <h2 style={sec}>{N(1)}. {L("Label")}</h2>
        <LabelField value={f.label} onChange={(v) => set("label", v)} matched={labelMatched} onMatched={setLabelMatched} />
      </div>)}

      <div id="ps-sender" style={{ ...card, padding: "14px 16px" }}>
        <h2 style={{ ...sec, fontSize: 16 }}>{N(2)}. {L("Người gửi")}</h2>
        {!bridge?.hideKind && (<>
        <div style={{ fontWeight: 700, fontSize: 14, margin: "4px 0 6px" }}>{L("Bạn gửi gì? *")}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[["song", L("Một bài gốc + các bản phái sinh"), ""], ["chuyen_net", L("Chuyển net — danh sách bài gốc đã phát hành"), ""], ["kho_nhac", L("Kho nhạc — danh sách bài gốc chưa phát hành"), ""]].map(([k, lab]) => (
            <label key={k} style={{ flex: "1 1 200px", display: "flex", gap: 8, alignItems: "center", padding: "8px 12px", background: "#fff", border: `1px solid ${f.batch_type === k ? OR : "#ddd"}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 13.5 }}>
              <input type="radio" name="batch_type" checked={f.batch_type === k} onChange={() => setBatchType(k)} style={{ width: 18, height: 18, accentColor: OR }} />{lab}
            </label>
          ))}
        </div>
        </>)}   {/* Round 861 — hideKind: the merged upload page already has this picker on top */}
        {bridge ? (
          <div style={{ fontSize: 14, lineHeight: 1.6, margin: "6px 0 4px", padding: "8px 12px", background: "#fafafa", border: "1px solid #eee", borderRadius: 10 }}>
            <div>Label: <b>{f.label}</b></div>
            <div>{f.sender_name} · {f.sender_role} · {f.contact_email}</div>
            <button type="button" onClick={bridge.onBack} style={{ marginTop: 4, border: "none", background: "none", color: OR_DK, fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: "inherit" }}>{L("← Sửa thông tin này")}</button>
          </div>
        ) : (<>
        <Field label={L("Tên người gửi *")}><input style={inp} value={f.sender_name} maxLength={120} onChange={(e) => set("sender_name", e.target.value)} autoComplete="name" /></Field>
        <RolePicker value={f.sender_role} onChange={(v) => set("sender_role", v)} />
        <Field label={L("Email liên hệ *")}><input type="email" style={inp} value={f.contact_email} maxLength={120} onChange={(e) => set("contact_email", e.target.value)} autoComplete="email" /></Field>
        </>)}
        <PhaiSinhHistory label={f.label} email={f.contact_email} parent={f.parent} onParent={(c) => set("parent", c)} demoEdit />
      </div>

      <div id="ps-import" style={card}>
        <h2 style={sec}>{N(3)}. {L("Nhập nhiều bản cùng lúc")} <span style={hintS}>{L("(Excel hoặc dán văn bản)")}</span></h2>
        {f.batch_type === "kho_nhac" && <p style={{ ...hintS, marginTop: 0, color: "#c2410c", fontWeight: 700 }}>⭐ {L("Kho nhạc thường có rất nhiều bài — hãy dùng file Excel mẫu hoặc dán văn bản ở đây thay vì nhập tay từng bài.")}</p>}
        {f.batch_type === "chuyen_net" && <p style={{ ...hintS, marginTop: 0 }}>{L("Mỗi bản phái sinh ghi rõ bài gốc của nó (đã phát hành: link Spotify hoặc UPC / ISRC). Nhanh nhất: tải file Excel mẫu, mỗi dòng một bài gốc, tick (x) các phiên bản.")}</p>}
        {f.batch_type === "song" && <p style={{ ...hintS, marginTop: 0 }}>{L("Không bắt buộc. Nhập từ file Excel hoặc văn bản sẽ tự điền các bản phái sinh ở phần bên dưới.")}</p>}
        <ExcelImport f={f} setF={setF} />
        <TextImport f={f} setF={setF} />
      </div>

      {f.batch_type === "song" ? songsArea : (<>
      <div id={f.batch_type === "song" ? "ps-original" : "ps-shared"} style={card}>
        <h2 style={sec}>{N(4)}. {f.batch_type === "song" ? L("Thông tin chung (bài gốc & mặc định cho các bản)") : L("Thông tin chung cho mọi bản")}</h2>
        {f.batch_type === "song" && (<>
        <div style={{ fontWeight: 800, fontSize: 15, margin: "2px 0 4px" }}>{L("Bài hát gốc")}</div>
        <p style={{ ...hintS, marginTop: 0 }}>{L("Bản gốc vocal người thật phải được phát hành trước, sau đó mới phát hành các bản phái sinh.")}</p>
        {token && !linkErr && (fixed.title || fixed.artist) && <p style={{ ...hintS, marginTop: 0, color: "#17652f" }}>🔒 {L("Thông tin bài gốc được điền sẵn từ link của VIEENT.")}</p>}
        {linkErr && <p style={{ ...hintS, marginTop: 0, color: "#a01818" }}>⚠️ {L(linkErr)} {L("Bạn vẫn có thể điền tay bên dưới.")}</p>}
        {labelMatched && !fixed.title && <OriginalPicker label={f.label} onPick={(it) => setF((o) => ({ ...o, original_title: it.title, original_artist: it.artist, original_did: it.did || o.original_did, original_composer: it.composer || "", original_producer: it.producer || "", original_mixer: it.mixer || "" }))} />}
        <Field label={L("Tên bài gốc *")}><input style={{ ...inp, ...(fixed.title ? lockS : null) }} readOnly={fixed.title} value={f.original_title} maxLength={200} onChange={(e) => set("original_title", e.target.value)} /></Field>
        <Field label={L("Nghệ sĩ bài gốc *")}><input style={{ ...inp, ...(fixed.artist ? lockS : null) }} readOnly={fixed.artist} value={f.original_artist} maxLength={200} onChange={(e) => set("original_artist", e.target.value)} /></Field>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 200px" }}><Field label={L("Mã DID của bài gốc")} hint={L("(nếu có)")}><input style={{ ...inp, ...(fixed.did ? lockS : null) }} readOnly={fixed.did} value={f.original_did} maxLength={60} onChange={(e) => set("original_did", e.target.value)} /></Field></div>
          <div style={{ flex: "1 1 260px" }}><Field label={L("Link bài gốc")} hint={L("(Spotify / YouTube…)")}><input id="ps-fld-original_link" style={inp} value={f.original_link} maxLength={500} onChange={(e) => set("original_link", e.target.value)} placeholder="https://" /></Field></div>
        </div>
        <div style={hintS}>{L("Cần ít nhất mã DID hoặc link của bài gốc.")}</div>
        <div style={{ fontWeight: 700, fontSize: 14, margin: "14px 0 2px" }}>{L("Người thực hiện bài gốc")} <span style={hintS}>{L("(không bắt buộc — dùng để sao chép xuống các bản phái sinh)")}</span></div>
        <div style={PAIR}>
          {[["original_composer", "Composer"], ["original_lyricist", "Lyricist"], ["original_producer", "Producer"], ["original_mixer", "Mixer"]].map(([k, lab]) => (
            <div key={k} style={{ flex: "1 1 200px" }}><Field label={lab}><input style={inp} value={f[k]} maxLength={200} onChange={(e) => set(k, e.target.value)} /></Field></div>
          ))}
        </div>
        </>)}
        <div style={{ fontWeight: 800, fontSize: 15, margin: "16px 0 2px" }}>{L("Mặc định cho mọi bản phái sinh")} <span style={hintS}>{L("(điền một lần, mỗi bản vẫn sửa riêng được)")}</span></div>
        <div>
          <div style={{ ...PAIR, marginTop: 6 }}>
            <Field label={L("Nghệ sĩ trình bày")}><input style={inp} value={dflt.artist} maxLength={200} onChange={(e) => setDefault("artist", e.target.value)} /></Field>
            <Field label={L("Feature Artist")} hint={L("(nếu có)")}><input style={inp} value={dflt.featuring} maxLength={200} onChange={(e) => setDefault("featuring", e.target.value)} placeholder={L("Feat. nghệ sĩ…")} /></Field>
            <Field label={L("Ngày phát hành dự kiến")}><DateInput style={inp} value={dflt.release_date} onChange={(e) => setDefault("release_date", e.target.value)} /></Field>
            <Field label={L("Giờ phát hành")} hint={L("(nếu có)")}><input type="time" style={inp} value={dflt.release_time} onChange={(e) => setDefault("release_time", e.target.value)} /></Field>
          </div>
          <Field label={L("Thể loại")}><input style={inp} value={dflt.genre} maxLength={80} onChange={(e) => setDefault("genre", e.target.value)} /></Field>
          <div style={PAIR}>
            {[["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => (
              <div key={k} style={{ flex: "1 1 200px" }}><Field label={lab}><input style={inp} value={dflt[k]} maxLength={200} onChange={(e) => setDefault(k, e.target.value)} /></Field></div>
            ))}
          </div>
          {(f.original_composer || f.original_lyricist || f.original_producer || f.original_mixer) && (
            <button type="button" onClick={() => CREDITS.forEach((k) => { if (f["original_" + k]) setDefault(k, f["original_" + k]); })} style={{ margin: "0 0 6px", padding: "6px 10px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>{L("⤵ Lấy thông tin sáng tạo từ bài gốc")}</button>
          )}
          {f.tracks.length > 1 && f.tracks[0]?.ai_tagging && (
            <button type="button" onClick={applyAiAll} style={{ margin: "0 0 4px 6px", padding: "6px 10px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>{L("⧉ Dùng câu trả lời AI của bản 1 cho tất cả")}</button>
          )}
        </div>
      </div>

      <div id="ps-tracks" style={card}>
        <h2 style={sec}>{N(5)}. {f.batch_type === "song" ? L("Các bản phái sinh") : L("Danh sách bài")}</h2>
        {f.batch_type === "song" && <div style={{ fontWeight: 800, fontSize: 14, margin: "4px 0 6px" }}>{L("Bấm để thêm các phiên bản bạn muốn phát hành:")}</div>}
        {f.batch_type === "song" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
          {VERSIONS.map((v) => { const c = f.tracks.filter((t) => t.version === v).length; return (
            <button key={v} type="button" onClick={() => addVersion(v)} style={{ padding: "8px 12px", borderRadius: 999, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>{c ? `✓ ${v} ×${c}` : `+ ${v}`}</button>
          ); })}
        </div>}
        {f.batch_type === "song" && <div style={{ ...hintS, marginTop: 0 }}>{L("Mỗi lần bấm sẽ thêm một bản bên dưới, đã điền sẵn tên bài và các thông tin chung. Mỗi bản là một Single — bấm “Gom thành album” ở cuối bản để gom các bài phía trên thành EP / Album.")}</div>}
        {f.batch_type !== "song" && (
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", margin: "4px 0 8px" }}>
            <style>{BT_CSS}</style>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{L("Bố cục:")}</span>
            {[["sheet", L("Bảng tính")], ["table", L("Bảng")], ["card", L("Thẻ")]].map(([k, lab]) => (
              <button key={k} type="button" role="radio" aria-checked={layout === k} onClick={() => setLayout(k)} style={{ padding: "6px 14px", borderRadius: 999, border: `1px solid ${layout === k ? OR : "#ddd"}`, background: layout === k ? "rgba(242,106,15,.10)" : "#fff", color: layout === k ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>{layout === k ? "● " : "○ "}{lab}</button>
            ))}
          </div>
        )}
        {f.batch_type !== "song" && layout !== "sheet" && (
          <SongFloatBar
            items={f.tracks.map((t, i) => ({ id: String(i), label: `${i + 1}. ${bGet(t, "ten_bai") || L("Bài mới")}` }))}
            activeId={String(openIdx)}
            onPick={(id) => { const i = Number(id); openTrack(i); setOpenIdx(i); setTimeout(() => { try { document.getElementById("ps-track-" + i)?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* ignore */ } }, 60); }} />
        )}
        {f.batch_type !== "song" && layout === "sheet" ? (
          <BatchSheet tracks={f.tracks} batchType={f.batch_type} get={bGet} why={sheetWhy} max={MAX_TRACKS}
            onCells={sheetCells} onAddRows={sheetAddRows} onDelete={(i) => { setSheetOpen(-1); delTrack(i); }} onDup={(i) => dupTrack(i)}
            openRow={sheetOpen} onToggle={(i) => setSheetOpen((o) => (o === i ? -1 : i))}
            renderDetail={(i) => { const t = f.tracks[i]; return t ? <BatchSongCard rowMode n={i + 1} t={t} upd={(patch) => updTrack(i, patch)} canDel={f.tracks.length > 1} del={() => delTrack(i)} dup={() => dupTrack(i)} inboxKey={inboxKey} batchType={f.batch_type} hasPrev={i > 0} onCopyPrev={() => copyPrevRights(i)} onApplyAll={() => applyRightsAll(i)} anyOther={f.tracks.length > 1} /> : null; }} />
        ) : (() => {
          const blocks = []; const seen = new Set();
          f.tracks.forEach((t, i) => { if (!t.album) blocks.push({ i }); else if (!seen.has(t.album)) { seen.add(t.album); blocks.push({ album: t.album }); } });
          const isCol = (t, i) => (closed[t._k] !== undefined ? closed[t._k] : f.tracks.length > 6 && openIdx !== i);
          const firstRow = f.tracks.findIndex((x) => !x.album);
          const card1 = (t, i, inAlbum) => (f.batch_type !== "song" ? (() => {
            const bp = { n: i + 1, t, upd: (patch) => updTrack(i, patch), canDel: f.tracks.length > 1, del: () => delTrack(i), dup: () => dupTrack(i), inboxKey, batchType: f.batch_type, inAlbum, hasPrev: i > 0, onCopyPrev: () => copyPrevRights(i), onApplyAll: () => applyRightsAll(i), anyOther: f.tracks.length > 1, onUngroup: inAlbum ? () => ungroup(i) : undefined };
            if (layout === "table" && !inAlbum) {
              const rowOpen = closed[t._k] === false || (closed[t._k] === undefined && openIdx === i);
              return <BatchRow key={t._k || i} {...bp} first={i === firstRow} open={rowOpen} onToggle={() => setClosed((c) => ({ ...c, [t._k]: rowOpen }))}><BatchSongCard {...bp} rowMode /></BatchRow>;
            }
            return <BatchSongCard key={t._k || i} {...bp} collapsed={isCol(t, i)} onOpen={() => openTrack(i)} onCollapse={() => setClosed((c) => ({ ...c, [t._k]: true }))} />;
          })() : (
            <TrackCard key={t._k || i} batchType={f.batch_type} collapsed={isCol(t, i)} onOpen={() => openTrack(i)} onCollapse={() => setClosed((c) => ({ ...c, [t._k]: true }))} inAlbum={inAlbum} onGom={f.batch_type === "song" && !inAlbum ? () => gom(i) : undefined} gomHint={gomMsg.i === i ? gomMsg.text : ""} onUngroup={inAlbum ? () => ungroup(i) : undefined} labelMatched={labelMatched} label={f.label} baseTitle={f.original_title} orig={{ composer: f.original_composer, lyricist: f.original_lyricist, producer: f.original_producer, mixer: f.original_mixer }} inboxKey={inboxKey} n={i + 1} t={t} upd={(patch) => updTrack(i, patch)} canDel={f.tracks.length > 1} del={() => delTrack(i)} dup={() => dupTrack(i)} hasPrev={i > 0} onCopyPrev={() => copyPrevRights(i)} onApplyAll={() => applyRightsAll(i)} anyOther={f.tracks.length > 1} />
          ));
          let an = 0;
          return blocks.map((b) => {
            if (b.i !== undefined) return card1(f.tracks[b.i], b.i, false);
            const al = (f.albums || []).find((x) => x.id === b.album);
            if (!al) return f.tracks.map((t, i) => (t.album === b.album ? card1(t, i, false) : null));
            an += 1;
            const members = f.tracks.map((t, i) => ({ t, i })).filter((m) => m.t.album === al.id);
            return (
              <AlbumBlock key={al.id} n={an} album={al} count={members.length} original={{ title: f.original_title, artist: f.original_artist }} batchType={f.batch_type} inboxKey={inboxKey} open={!albClosed[al.id]} onToggle={() => setAlbClosed((c) => ({ ...c, [al.id]: !c[al.id] }))} upd={(patch) => updAlbum(al.id, patch)} onAddSong={() => addToAlbum(al.id)} onSplit={() => splitAlbum(al.id)}>
                {members.map((m) => card1(m.t, m.i, true))}
              </AlbumBlock>
            );
          });
        })()}
        {f.batch_type !== "song" && layout !== "sheet" && f.tracks.length < MAX_TRACKS && (
          <div style={{ border: `1px dashed ${OR}`, borderRadius: 12, padding: "10px 12px", margin: "10px 0", background: "#fffaf5" }}>
            <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 6 }}>{L("Thêm sản phẩm:")}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[["Single", L("Single — 1 bài")], ["EP", L("EP — nhiều bài")], ["Album", L("Album — nhiều bài")]].map(([k, lab]) => (
                <button key={k} type="button" onClick={() => addProduct(k)} style={{ padding: "9px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>+ {lab}</button>
              ))}
            </div>
            <div style={{ ...hintS, marginTop: 6 }}>{L("Single: một bài gốc + bản phái sinh của nó. EP / Album: một khối chung (tên, artwork, ngày giờ) và các bài bên trong, mỗi bài có bài gốc riêng.")}</div>
          </div>
        )}
        {f.batch_type === "song" && f.tracks.length < MAX_TRACKS && (
          <button type="button" onClick={() => { addVersion(""); setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length); }} style={{ padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L("+ Thêm bản phái sinh")}</button>
        )}
        <Field label={L("Ghi chú chung")}><textarea style={{ ...inp, minHeight: 70, resize: "vertical" }} value={f.note} maxLength={3000} onChange={(e) => set("note", e.target.value)} /></Field>
      </div>

      </>)}

      <TermsBlock />

      <div id="ps-ticks">
        <label style={tick}><input type="checkbox" checked={f.original_released} onChange={(e) => set("original_released", e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} /><span>{f.batch_type === "kho_nhac" ? L("Tôi xác nhận bản gốc (vocal người thật) của các bài trên sẽ được phát hành trước các bản phái sinh.") : L("Tôi xác nhận bản gốc (vocal người thật) của các bài trên đã được phát hành.")}</span></label>
        <label style={tick}><input type="checkbox" checked={f.own_rights} onChange={(e) => set("own_rights", e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} /><span>{L("Tôi cam kết là chủ sở hữu hoặc được ủy quyền hợp pháp đối với các bản phái sinh này, và chịu trách nhiệm trước pháp luật về thông tin đã khai.")}</span></label>
        <label style={tick}><input type="checkbox" checked={f.agree_terms} onChange={(e) => set("agree_terms", e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" }} /><span>{L("Tôi đã đọc và đồng ý với")} <a href="#terms-block" onClick={() => { const el = document.getElementById("terms-block"); if (el) el.open = true; }} style={{ color: OR_DK, textDecoration: "underline" }}>{L("Điều khoản sử dụng, Chính sách bản quyền và Quy định phát hành nhạc có sử dụng AI")}</a> {L("của VIEENT.")}</span></label>
      </div>

      {errs.length > 0 && (
        <div role="alert" style={{ border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14 }}>
          <b style={{ color: "#b3261e" }}>{L("Vui lòng kiểm tra lại:")}</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{errs.map((e, i) => <li key={i}><a href="#" onClick={(ev) => { ev.preventDefault(); goErr(e, true); }} style={{ color: "#b3261e", textDecoration: "underline" }}>{e.error}</a></li>)}</ul>
        </div>
      )}
      {srvErr && <div role="alert" style={{ border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14, color: "#b3261e" }}>{srvErr}</div>}
      <button type="button" disabled={busy} onClick={submit} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: OR, color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }}>{busy ? L("Đang gửi…") : L("Gửi cho VIEENT")}</button>
      {verPick && (
        <div role="dialog" aria-modal="true" aria-label={L("Chọn loại bản phái sinh")} onClick={() => setVerPick("")} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: "18px 16px", maxWidth: 420, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.35)" }}>
            <div style={{ fontSize: 17, fontWeight: 800 }}>{L("Chọn loại bản phái sinh")}</div>
            <div style={{ ...hintS, margin: "4px 0 10px" }}>{L("Bản mới sẽ được thêm bên dưới, đã điền sẵn tên bài và thông tin chung.")}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
              {VERSIONS.map((v) => { const c = f.tracks.filter((t) => (t.song || "main") === verPick && t.version === v).length; return (
                <button key={v} type="button" onClick={() => { const sid = verPick; setVerPick(""); addVersion(v, sid); setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length); setTimeout(() => { try { const els = document.querySelectorAll('[id^="ps-track-"]'); els[els.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { /* ignore */ } }, 120); }}
                  style={{ padding: "12px 10px", borderRadius: 12, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#222", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>{v}{c ? ` · ${c}` : ""}</button>
              ); })}
            </div>
            <button type="button" onClick={() => setVerPick("")} style={{ marginTop: 12, width: "100%", padding: 11, borderRadius: 10, border: "1px solid #ccc", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L("Huỷ")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
