"use client";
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
const PAIR = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 };
const CREDITS = ["composer", "lyricist", "producer", "mixer"];
function regroup(tracks, batchType) {
  if (batchType && batchType !== "song") return { tracks, more: [], main: null };
  const groups = /* @__PURE__ */ new Map();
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
function applySong(t, s, prev) {
  const pf = (k) => !t[k] || t[k] === prev[k] ? s[k] : t[k];
  return {
    ...t,
    ...songTrackFields(s),
    artist: pf("artist"),
    featuring: pf("featuring"),
    composer: pf("composer"),
    lyricist: pf("lyricist"),
    producer: pf("producer"),
    mixer: pf("mixer"),
    genre: pf("genre"),
    release_date: pf("release_date"),
    release_time: pf("release_time"),
    ten_bai: !t.ten_bai || t.ten_bai === prev.title || t.ten_bai === autoName(prev.title, t.version) ? autoName(s.title, t.version) : t.ten_bai
  };
}
function TrackCard({ n, t, upd, del, canDel, dup, inboxKey, orig: mainOrig, labelMatched, label, baseTitle, hasPrev, onCopyPrev, onApplyAll, anyOther, batchType = "song", collapsed = false, onOpen, onCollapse, inAlbum = false, onGom, gomHint = "", onUngroup, songMode = false }) {
  const set = (k, v) => upd({ [k]: v });
  const batch = batchType !== "song";
  const ownOn = batch || t.own_original && !songMode;
  const base = ownOn ? t.orig_title : baseTitle;
  if (collapsed) {
    const miss = !t.version || !t.artist || !t.link_audio || !rightsUsed(t.rights) || !t.ai_tagging?.level;
    return /* @__PURE__ */ React.createElement("div", { id: "ps-track-" + (n - 1), style: { border: `1px solid ${miss ? "#e7d3c2" : "#cfe6d4"}`, borderRadius: 10, padding: "8px 12px", margin: "6px 0", background: "#fffdfb", display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, miss ? "\u26A0\uFE0F" : "\u2705", " ", /* @__PURE__ */ React.createElement("b", null, n, "."), " ", t.ten_bai || "\u2014", " ", /* @__PURE__ */ React.createElement("span", { style: hintS }, "\xB7 ", t.version || "?", " \xB7 ", t.artist || "?")), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6, flex: "none" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onOpen, style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700 } }, L("S\u1EEDa")), canDel && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: del, style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" } }, L("Xo\xE1"))));
  }
  const setVersion = (v) => upd({ version: v, ...!t.ten_bai || t.ten_bai === base || t.ten_bai === autoName(base, t.version) ? { ten_bai: autoName(base, v) } : {} });
  const orig = ownOn ? { composer: t.orig_composer, lyricist: t.orig_lyricist, producer: t.orig_producer, mixer: t.orig_mixer } : mainOrig;
  const hasOrig = CREDITS.some((k) => orig?.[k]);
  const copyDown = () => {
    const patch = {};
    CREDITS.forEach((k) => {
      if (orig?.[k]) patch[k] = orig[k];
    });
    upd(patch);
  };
  return /* @__PURE__ */ React.createElement("div", { id: "ps-track-" + (n - 1), style: { border: "1px solid #e7d3c2", borderRadius: 12, padding: 12, margin: "10px 0", background: "#fffdfb" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("b", null, L("B\u1EA3n ph\xE1i sinh"), " ", n), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6 } }, onCollapse && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCollapse, title: L("Thu g\u1ECDn"), style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: dup, title: L("T\u1EA1o th\xEAm m\u1ED9t b\u1EA3n gi\u1ED1ng b\u1EA3n n\xE0y (kh\xF4ng ch\xE9p file)"), style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" } }, L("\u29C9 Nh\xE2n b\u1EA3n")), canDel && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: del, style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" } }, L("Xo\xE1")))), /* @__PURE__ */ React.createElement(Field, { label: L("Phi\xEAn b\u1EA3n *") }, /* @__PURE__ */ React.createElement("select", { style: inp, value: t.version, onChange: (e) => setVersion(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, L("\u2014 Ch\u1ECDn \u2014")), VERSIONS.map((v) => /* @__PURE__ */ React.createElement("option", { key: v, value: v }, v)))), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn b\xE0i *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.ten_bai, maxLength: 200, onChange: (e) => set("ten_bai", e.target.value) })), !batch && !songMode && /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", margin: "10px 0 4px", cursor: "pointer", fontSize: 14, fontWeight: 600 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!t.own_original, onChange: (e) => upd(e.target.checked ? { own_original: true } : { own_original: false }), style: { width: 18, height: 18, accentColor: OR, flex: "none", marginTop: 1 } }), /* @__PURE__ */ React.createElement("span", null, L("B\u1EA3n n\xE0y thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c KH\xC1C v\u1EDBi b\xE0i \u1EDF ph\u1EA7n Th\xF4ng tin chung"))), ownOn && /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${OR}`, borderRadius: 10, padding: 10, margin: "6px 0 8px", background: "#fffaf5" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: OR_DK, marginBottom: 4 } }, L("B\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y")), labelMatched && label && /* @__PURE__ */ React.createElement(OriginalPicker, { label, onPick: (it) => upd({ orig_title: it.title, orig_artist: it.artist, orig_did: it.did || "", orig_composer: it.composer || "", orig_producer: it.producer || "", orig_mixer: it.mixer || "", ...!t.ten_bai || t.ten_bai === t.orig_title || t.ten_bai === autoName(t.orig_title, t.version) ? { ten_bai: autoName(it.title, t.version) } : {} }) }), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn b\xE0i g\u1ED1c *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.orig_title, maxLength: 200, onChange: (e) => upd({ orig_title: e.target.value, ...!t.ten_bai || t.ten_bai === t.orig_title || t.ten_bai === autoName(t.orig_title, t.version) ? { ten_bai: autoName(e.target.value, t.version) } : {} }) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.orig_artist, maxLength: 200, onChange: (e) => upd({ orig_artist: e.target.value }) })), batchType !== "kho_nhac" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 160px" } }, /* @__PURE__ */ React.createElement(Field, { label: "UPC", hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, inputMode: "numeric", value: t.orig_upc, maxLength: 14, onChange: (e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") }) }))), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 160px" } }, /* @__PURE__ */ React.createElement(Field, { label: "ISRC", hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.orig_isrc, maxLength: 14, onChange: (e) => upd({ orig_isrc: e.target.value.toUpperCase() }) })))), batchType === "chuyen_net" && /* @__PURE__ */ React.createElement("div", { style: hintS }, L("B\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh: c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.")), batchType !== "kho_nhac" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.orig_did, maxLength: 60, onChange: (e) => upd({ orig_did: e.target.value }) }))), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 260px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Link b\xE0i g\u1ED1c"), hint: L("(Spotify / YouTube\u2026)") }, /* @__PURE__ */ React.createElement("input", { id: `ps-fld-${n - 1}-orig_link`, style: inp, value: t.orig_link, maxLength: 500, onChange: (e) => upd({ orig_link: e.target.value }), placeholder: "https://" })))), /* @__PURE__ */ React.createElement("div", { style: PAIR }, [["orig_composer", "Composer"], ["orig_lyricist", "Lyricist"], ["orig_producer", "Producer"], ["orig_mixer", "Mixer"]].map(([k, lab]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: lab, hint: L("(b\xE0i g\u1ED1c)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t[k], maxLength: 200, onChange: (e) => upd({ [k]: e.target.value }) })))))), /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.artist, maxLength: 200, onChange: (e) => set("artist", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Feature Artist"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.featuring, maxLength: 200, onChange: (e) => set("featuring", e.target.value), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") }))), inboxKey ? /* @__PURE__ */ React.createElement(FileSlot, { domId: `ps-fld-${n - 1}-link_audio`, inboxKey, field: "files.audio", label: L("File audio *"), hint: L("t\u1EA3i file l\xEAn, ho\u1EB7c d\xE1n link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem"), value: t.link_audio, onChange: (v) => set("link_audio", String(v || "").slice(0, 500)) }) : /* @__PURE__ */ React.createElement(Field, { label: L("Link file audio *"), hint: L("(link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem)") }, /* @__PURE__ */ React.createElement("input", { id: `ps-fld-${n - 1}-link_audio`, style: inp, value: t.link_audio, maxLength: 500, onChange: (e) => set("link_audio", e.target.value), placeholder: "https://" })), !inAlbum && /* @__PURE__ */ React.createElement(React.Fragment, null, inboxKey ? /* @__PURE__ */ React.createElement(FileSlot, { domId: `ps-fld-${n - 1}-link_artwork`, inboxKey, field: "files.artwork", label: L("Artwork"), hint: L("t\u1EA3i \u1EA3nh l\xEAn, ho\u1EB7c d\xE1n link"), value: t.link_artwork, onChange: (v) => set("link_artwork", String(v || "").slice(0, 500)) }) : /* @__PURE__ */ React.createElement(Field, { label: L("Link artwork") }, /* @__PURE__ */ React.createElement("input", { id: `ps-fld-${n - 1}-link_artwork`, style: inp, value: t.link_artwork, maxLength: 500, onChange: (e) => set("link_artwork", e.target.value), placeholder: "https://" }))), /* @__PURE__ */ React.createElement(VersionRights, { t, upd, inboxKey, hasPrev, onCopyPrev, onApplyAll, anyOther }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: copyDown, disabled: !hasOrig, title: hasOrig ? "" : L("H\xE3y \u0111i\u1EC1n Composer / Lyricist / Producer / Mixer c\u1EE7a b\xE0i g\u1ED1c \u1EDF m\u1EE5c 2 tr\u01B0\u1EDBc."), style: { margin: "4px 0 0", padding: "6px 10px", borderRadius: 8, border: `1px solid ${hasOrig ? OR : "#ddd"}`, background: "#fff", color: hasOrig ? OR_DK : "#aaa", fontWeight: 700, fontSize: 13, cursor: hasOrig ? "pointer" : "not-allowed", fontFamily: "inherit" } }, L("\u2935 L\u1EA5y th\xF4ng tin s\xE1ng t\u1EA1o t\u1EEB b\xE0i g\u1ED1c")), /* @__PURE__ */ React.createElement("div", { style: PAIR }, [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: songMode && (k === "composer" || k === "lyricist") ? lab + " *" : lab }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t[k], maxLength: 200, onChange: (e) => set(k, e.target.value) }))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Th\u1EC3 lo\u1EA1i") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.genre, maxLength: 80, onChange: (e) => set("genre", e.target.value) }))), !inAlbum && /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 140px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn") }, /* @__PURE__ */ React.createElement(DatePick, { style: inp, value: t.release_date, onChange: (e) => set("release_date", e.target.value) }))), !inAlbum && /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 110px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh") }, /* @__PURE__ */ React.createElement(TimePick, { style: inp, value: t.release_time, onChange: (e) => set("release_time", e.target.value) })))), /* @__PURE__ */ React.createElement(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics"), hint: L("(d\xE1n link ho\u1EB7c to\xE0n b\u1ED9 l\u1EDDi)") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 80, resize: "vertical" }, value: t.lyrics, maxLength: 2e4, onChange: (e) => set("lyrics", e.target.value) })), inboxKey && /* @__PURE__ */ React.createElement(FileSlot, { noLink: true, inboxKey, field: "files.lyrics", accept: LYRICS_ACCEPT, label: L("Ho\u1EB7c t\u1EA3i l\xEAn file l\u1EDDi b\xE0i h\xE1t"), hint: L("Word / PDF / v\u0103n b\u1EA3n \u2014 .docx, .pdf, .txt"), value: "", onChange: (url) => {
    const cur = String(t.lyrics || "").trim();
    if (cur && !/^https?:\/\/\S+$/i.test(cur) && !window.confirm(L("\xD4 l\u1EDDi b\xE0i h\xE1t \u0111ang c\xF3 n\u1ED9i dung. Thay b\u1EB1ng link file v\u1EEBa t\u1EA3i l\xEAn?"))) return;
    set("lyrics", String(url || "").slice(0, 500));
  } }), /* @__PURE__ */ React.createElement(Field, { label: L("Ghi ch\xFA") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.note, maxLength: 1e3, onChange: (e) => set("note", e.target.value) })), /* @__PURE__ */ React.createElement(
    AiTaggingBlock,
    {
      f: { ai_tagging: t.ai_tagging },
      setF: (fn) => upd({ ai_tagging: fn({ ai_tagging: t.ai_tagging }).ai_tagging }),
      onReenter: () => {
        try {
          document.getElementById("ps-track-" + (n - 1))?.scrollIntoView({ behavior: "smooth" });
        } catch (e) {
        }
      },
      onPolicy: () => {
        try {
          const el = document.getElementById("terms-block");
          if (el) {
            el.open = true;
            el.scrollIntoView({ behavior: "smooth" });
          }
        } catch (e) {
        }
      }
    }
  ), (onGom || onUngroup) && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10, paddingTop: 10, borderTop: "1px dashed #e7d3c2" } }, onGom && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onGom, style: { padding: "9px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "\u{1F4BF} ", L("Gom th\xE0nh album")), onUngroup && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onUngroup, style: { padding: "9px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, L("G\u1EE1 kh\u1ECFi album (th\xE0nh Single)")), gomHint && /* @__PURE__ */ React.createElement("span", { style: { ...hintS, color: "#a01818" } }, gomHint)));
}
const BATCH_VERSION = "B\u1EA3n g\u1ED1c";
const BSYNC = { ten_bai: "orig_title", artist: "orig_artist", composer: "orig_composer", lyricist: "orig_lyricist", producer: "orig_producer", mixer: "orig_mixer" };
const bGet = (t, k) => t[k] || (BSYNC[k] ? t[BSYNC[k]] : "") || "";
const bNorm = (t) => {
  const o = { ...t, own_original: true, version: t.version || BATCH_VERSION };
  Object.keys(BSYNC).forEach((k) => {
    const v = bGet(t, k);
    o[k] = v;
    o[BSYNC[k]] = v;
  });
  return o;
};
const bMiss = (t, bt) => !bGet(t, "ten_bai") || !bGet(t, "artist") || !t.link_audio || !rightsUsed(t.rights) || !t.ai_tagging?.level || bt === "chuyen_net" && !t.orig_link && !t.orig_upc && !t.orig_isrc && !t.orig_did;
const BT_CSS = ".bt-row{display:grid;grid-template-columns:30px minmax(0,2fr) minmax(0,1.4fr) auto;gap:6px;align-items:center}.bt-head{font-size:12px;font-weight:800;color:#777;padding:0 4px}.bt-act{display:flex;gap:6px;align-items:center;justify-content:flex-end;flex-wrap:wrap}@media (max-width:640px){.bt-row{grid-template-columns:minmax(0,1fr)}.bt-head{display:none}.bt-act{justify-content:flex-start}}";
const miniBtn = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700 };
function SongFloatBar({ items, activeId, onPick, onAdd, addLabel }) {
  const anchor = useRef(null);
  const [fl, setFl] = useState(null);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      try {
        const a = anchor.current;
        if (!a) return;
        const r = a.getBoundingClientRect();
        const par = a.parentElement ? a.parentElement.getBoundingClientRect() : null;
        setFl(r.bottom < 0 && par && par.bottom > 140 ? { left: r.left, width: r.width } : null);
      } catch (e) {
      }
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(calc);
    };
    window.addEventListener("scroll", on, true);
    window.addEventListener("resize", on);
    on();
    return () => {
      window.removeEventListener("scroll", on, true);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items.length]);
  if (!items || items.length < 2) return null;
  const barCss = { background: "#fff", borderBottom: "1px solid #eee", padding: "8px 0", display: "flex", gap: 6, overflowX: "auto" };
  const chips = /* @__PURE__ */ React.createElement(React.Fragment, null, items.map((it) => {
    const on = it.id === activeId;
    return /* @__PURE__ */ React.createElement("button", { key: it.id, type: "button", role: "tab", "aria-selected": on, onClick: () => onPick(it.id), style: { flex: "none", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", padding: "8px 12px", borderRadius: 999, border: `1px solid ${on ? OR : "#ddd"}`, background: on ? OR : "#fff", color: on ? "#fff" : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" } }, it.label);
  }), onAdd && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onAdd, style: { flex: "none", padding: "8px 12px", borderRadius: 999, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" } }, "+ ", addLabel));
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { ref: anchor, role: "tablist", style: { ...barCss, margin: "0 0 10px" } }, chips), fl && /* @__PURE__ */ React.createElement("div", { role: "tablist", style: { ...barCss, position: "fixed", top: 0, left: fl.left, width: fl.width, zIndex: 60, boxShadow: "0 4px 14px rgba(0,0,0,.14)" } }, chips));
}
function BatchSongCard({ n, t, upd, del, canDel, dup, inboxKey, batchType, collapsed = false, onOpen, onCollapse, inAlbum = false, hasPrev, onCopyPrev, onApplyAll, anyOther, onUngroup, rowMode = false }) {
  const g = (k) => bGet(t, k);
  const set = (k, v) => upd({ own_original: true, version: t.version || BATCH_VERSION, [k]: v, ...BSYNC[k] ? { [BSYNC[k]]: v } : {} });
  const published = batchType === "chuyen_net";
  if (collapsed && !rowMode) {
    const miss = bMiss(t, batchType);
    return /* @__PURE__ */ React.createElement("div", { id: "ps-track-" + (n - 1), style: { border: `1px solid ${miss ? "#e7d3c2" : "#cfe6d4"}`, borderRadius: 10, padding: "8px 12px", margin: "6px 0", background: "#fffdfb", display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, miss ? "\u26A0\uFE0F" : "\u2705", " ", /* @__PURE__ */ React.createElement("b", null, n, "."), " ", g("ten_bai") || "\u2014", " ", /* @__PURE__ */ React.createElement("span", { style: hintS }, "\xB7 ", g("artist") || "?")), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6, flex: "none" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onOpen, style: miniBtn }, L("S\u1EEDa")), canDel && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: del, style: { ...miniBtn, fontWeight: 400 } }, L("Xo\xE1"))));
  }
  return /* @__PURE__ */ React.createElement("div", { id: rowMode ? void 0 : "ps-track-" + (n - 1), style: rowMode ? { padding: "4px 2px 2px" } : { border: "1px solid #e7d3c2", borderRadius: 12, padding: 12, margin: "10px 0", background: "#fffdfb" } }, !rowMode && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("b", null, L("B\xE0i"), " ", n), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6 } }, onCollapse && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCollapse, title: L("Thu g\u1ECDn"), style: { ...miniBtn, fontWeight: 400 } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: dup, title: L("T\u1EA1o th\xEAm m\u1ED9t b\xE0i gi\u1ED1ng b\xE0i n\xE0y (kh\xF4ng ch\xE9p file)"), style: { ...miniBtn, fontWeight: 400 } }, L("\u29C9 Nh\xE2n b\u1EA3n")), canDel && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: del, style: { ...miniBtn, fontWeight: 400 } }, L("Xo\xE1")))), !rowMode && /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn b\xE0i *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: g("ten_bai"), maxLength: 200, onChange: (e) => set("ten_bai", e.target.value) })), !rowMode && /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: g("artist"), maxLength: 200, onChange: (e) => set("artist", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Feature Artist"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.featuring, maxLength: 200, onChange: (e) => upd({ featuring: e.target.value }), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") }))), rowMode && /* @__PURE__ */ React.createElement(Field, { label: L("Feature Artist"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.featuring, maxLength: 200, onChange: (e) => upd({ featuring: e.target.value }), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") })), published && /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${OR}`, borderRadius: 10, padding: 10, margin: "6px 0 8px", background: "#fffaf5" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: OR_DK, marginBottom: 4 } }, L("Th\xF4ng tin b\xE0i \u0111\xE3 ph\xE1t h\xE0nh")), /* @__PURE__ */ React.createElement("div", { style: hintS }, L("C\u1EA7n ISRC / UPC ho\u1EB7c link b\xE0i h\xE1t tr\xEAn Spotify.")), /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: "UPC", hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, inputMode: "numeric", value: t.orig_upc, maxLength: 14, onChange: (e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") }) })), /* @__PURE__ */ React.createElement(Field, { label: "ISRC", hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.orig_isrc, maxLength: 14, onChange: (e) => upd({ orig_isrc: e.target.value.toUpperCase() }) }))), /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: L("Link b\xE0i h\xE1t"), hint: L("(Spotify / YouTube\u2026)") }, /* @__PURE__ */ React.createElement("input", { id: `ps-fld-${n - 1}-orig_link`, style: inp, value: t.orig_link, maxLength: 500, onChange: (e) => upd({ orig_link: e.target.value }), placeholder: "https://" })), /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 DID"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.orig_did, maxLength: 60, onChange: (e) => upd({ orig_did: e.target.value }) })))), inboxKey ? /* @__PURE__ */ React.createElement(FileSlot, { domId: `ps-fld-${n - 1}-link_audio`, inboxKey, field: "files.audio", label: L("File audio *"), hint: L("t\u1EA3i file l\xEAn, ho\u1EB7c d\xE1n link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem"), value: t.link_audio, onChange: (v) => upd({ link_audio: String(v || "").slice(0, 500) }) }) : /* @__PURE__ */ React.createElement(Field, { label: L("Link file audio *"), hint: L("(link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem)") }, /* @__PURE__ */ React.createElement("input", { id: `ps-fld-${n - 1}-link_audio`, style: inp, value: t.link_audio, maxLength: 500, onChange: (e) => upd({ link_audio: e.target.value }), placeholder: "https://" })), !inAlbum && /* @__PURE__ */ React.createElement(React.Fragment, null, inboxKey ? /* @__PURE__ */ React.createElement(FileSlot, { domId: `ps-fld-${n - 1}-link_artwork`, inboxKey, field: "files.artwork", label: L("Artwork"), hint: L("t\u1EA3i \u1EA3nh l\xEAn, ho\u1EB7c d\xE1n link"), value: t.link_artwork, onChange: (v) => upd({ link_artwork: String(v || "").slice(0, 500) }) }) : /* @__PURE__ */ React.createElement(Field, { label: L("Link artwork") }, /* @__PURE__ */ React.createElement("input", { id: `ps-fld-${n - 1}-link_artwork`, style: inp, value: t.link_artwork, maxLength: 500, onChange: (e) => upd({ link_artwork: e.target.value }), placeholder: "https://" }))), /* @__PURE__ */ React.createElement(VersionRights, { t, upd, inboxKey, hasPrev, onCopyPrev, onApplyAll, anyOther }), /* @__PURE__ */ React.createElement("div", { style: PAIR }, [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: lab }, /* @__PURE__ */ React.createElement("input", { style: inp, value: g(k), maxLength: 200, onChange: (e) => set(k, e.target.value) }))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Th\u1EC3 lo\u1EA1i") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.genre, maxLength: 80, onChange: (e) => upd({ genre: e.target.value }) }))), !inAlbum && /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 140px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn") }, /* @__PURE__ */ React.createElement(DatePick, { style: inp, value: t.release_date, onChange: (e) => upd({ release_date: e.target.value }) }))), !inAlbum && /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 110px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh") }, /* @__PURE__ */ React.createElement(TimePick, { style: inp, value: t.release_time, onChange: (e) => upd({ release_time: e.target.value }) })))), /* @__PURE__ */ React.createElement(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics"), hint: L("(d\xE1n link ho\u1EB7c to\xE0n b\u1ED9 l\u1EDDi)") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 80, resize: "vertical" }, value: t.lyrics, maxLength: 2e4, onChange: (e) => upd({ lyrics: e.target.value }) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ghi ch\xFA") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.note, maxLength: 1e3, onChange: (e) => upd({ note: e.target.value }) })), /* @__PURE__ */ React.createElement(
    AiTaggingBlock,
    {
      f: { ai_tagging: t.ai_tagging },
      setF: (fn) => upd({ ai_tagging: fn({ ai_tagging: t.ai_tagging }).ai_tagging }),
      onReenter: () => {
        try {
          document.getElementById("ps-track-" + (n - 1))?.scrollIntoView({ behavior: "smooth" });
        } catch (e) {
        }
      },
      onPolicy: () => {
        try {
          const el = document.getElementById("terms-block");
          if (el) {
            el.open = true;
            el.scrollIntoView({ behavior: "smooth" });
          }
        } catch (e) {
        }
      }
    }
  ), rowMode && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: dup, style: { ...miniBtn, fontWeight: 400 } }, L("\u29C9 Nh\xE2n b\u1EA3n"))), onUngroup && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, paddingTop: 10, borderTop: "1px dashed #e7d3c2" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onUngroup, style: { padding: "9px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, L("G\u1EE1 kh\u1ECFi album (th\xE0nh Single)"))));
}
function BatchRow({ n, t, upd, del, canDel, batchType, open, onToggle, first, children }) {
  const miss = bMiss(t, batchType);
  const set = (k, v) => upd({ own_original: true, version: t.version || BATCH_VERSION, [k]: v, ...BSYNC[k] ? { [BSYNC[k]]: v } : {} });
  return /* @__PURE__ */ React.createElement("div", { id: "ps-track-" + (n - 1), style: { borderTop: first ? "none" : "1px solid #eee", padding: "6px 0" } }, first && /* @__PURE__ */ React.createElement("div", { className: "bt-row bt-head" }, /* @__PURE__ */ React.createElement("span", null, "#"), /* @__PURE__ */ React.createElement("span", null, L("T\xEAn b\xE0i *")), /* @__PURE__ */ React.createElement("span", null, L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *")), /* @__PURE__ */ React.createElement("span", { style: { textAlign: "right" } }, L("Audio \xB7 \u0110\u1EE7 ch\u01B0a"))), /* @__PURE__ */ React.createElement("div", { className: "bt-row" }, /* @__PURE__ */ React.createElement("b", { style: { textAlign: "center", color: "#777" } }, n), /* @__PURE__ */ React.createElement("input", { style: { ...inp, margin: 0 }, placeholder: L("T\xEAn b\xE0i *"), value: bGet(t, "ten_bai"), maxLength: 200, onChange: (e) => set("ten_bai", e.target.value) }), /* @__PURE__ */ React.createElement("input", { style: { ...inp, margin: 0 }, placeholder: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *"), value: bGet(t, "artist"), maxLength: 200, onChange: (e) => set("artist", e.target.value) }), /* @__PURE__ */ React.createElement("span", { className: "bt-act" }, /* @__PURE__ */ React.createElement("span", { title: t.link_audio ? L("\u0110\xE3 c\xF3 audio") : L("Ch\u01B0a c\xF3 audio"), style: { fontSize: 13, fontWeight: 700, color: t.link_audio ? "#17652f" : "#a01818" } }, t.link_audio ? "\u{1F3B5} \u2713" : "\u{1F3B5} \u2715"), /* @__PURE__ */ React.createElement("span", { title: miss ? L("C\xF2n thi\u1EBFu th\xF4ng tin") : L("\u0110\xE3 \u0111\u1EE7 th\xF4ng tin") }, miss ? "\u26A0\uFE0F" : "\u2705"), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": open, onClick: onToggle, style: miniBtn }, open ? "\u25B2" : "\u25BC " + L("Chi ti\u1EBFt")), canDel && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: del, "aria-label": L("Xo\xE1"), style: { ...miniBtn, fontWeight: 400 } }, "\u2715"))), open && /* @__PURE__ */ React.createElement("div", { style: { margin: "8px 0 4px", padding: "8px 10px", border: "1px solid #e7d3c2", borderRadius: 10, background: "#fffdfb" } }, children));
}
export default function PhaiSinhFormPageDemo({ token = "", bridge = null, keySuffix = "" }) {
  useLang(true);
  const INBOX_SK = "ps_inbox_key_demo" + keySuffix;
  const [f, setF] = useState(() => bridge ? { ...EMPTY_FORM, label: bridge.label, sender_name: bridge.sender_name, sender_role: bridge.sender_role, contact_email: bridge.contact_email } : EMPTY_FORM);
  const N = (n) => n - (bridge ? 1 : 0);
  const [errs, setErrs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [inboxKey, setInboxKey] = useState("");
  useEffect(() => {
    try {
      let k = "";
      try {
        k = sessionStorage.getItem(INBOX_SK) || "";
      } catch (e) {
      }
      if (!/^[a-f0-9]{24}$/.test(k)) {
        const a = new Uint8Array(12);
        crypto.getRandomValues(a);
        k = Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
        try {
          sessionStorage.setItem(INBOX_SK, k);
        } catch (e) {
        }
      }
      setInboxKey(k);
    } catch (e) {
    }
  }, []);
  const [fixed, setFixed] = useState({ title: false, artist: false, did: false });
  const [linkErr, setLinkErr] = useState("");
  const [labelMatched, setLabelMatched] = useState(!!bridge?.matched);
  useEffect(() => {
    if (!bridge) return;
    setF((o) => o.label === bridge.label && o.sender_name === bridge.sender_name && o.sender_role === bridge.sender_role && o.contact_email === bridge.contact_email ? o : { ...o, label: bridge.label, sender_name: bridge.sender_name, sender_role: bridge.sender_role, contact_email: bridge.contact_email });
    setLabelMatched(!!bridge.matched);
  }, [bridge?.label, bridge?.sender_name, bridge?.sender_role, bridge?.contact_email, bridge?.matched]);
  const [dflt, setDflt] = useState({ artist: "", composer: "", lyricist: "", producer: "", mixer: "", genre: "", featuring: "", release_date: "", release_time: "" });
  const [closed, setClosed] = useState({});
  const [albClosed, setAlbClosed] = useState({});
  const [gomMsg, setGomMsg] = useState({ i: -1, text: "" });
  const [more, setMore] = useState([]);
  const [activeSong, setActiveSong] = useState("main");
  const [songClosed, setSongClosed] = useState({});
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    try {
      const mq = window.matchMedia("(max-width: 640px)");
      const on = () => setNarrow(mq.matches);
      on();
      mq.addEventListener("change", on);
      return () => mq.removeEventListener("change", on);
    } catch (e) {
      return void 0;
    }
  }, []);
  const [layout, setLayout] = useState("card");
  useEffect(() => {
    try {
      setLayout(window.innerWidth >= 700 ? "sheet" : "card");
    } catch {
    }
  }, []);
  const [verPick, setVerPick] = useState("");
  const [openIdx, setOpenIdx] = useState(0);
  const prevTitle = useRef("");
  useEffect(() => {
    const prev = prevTitle.current, now = f.original_title;
    if (prev === now) return;
    prevTitle.current = now;
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => !t.own_original && (!t.ten_bai || t.ten_bai === prev || t.ten_bai === autoName(prev, t.version)) ? { ...t, ten_bai: autoName(now, t.version) } : t) }));
  }, [f.original_title]);
  useEffect(() => {
    if (!token) return void 0;
    let dead = false;
    fetch("/api/phai-sinh-form/original?token=" + encodeURIComponent(token)).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (dead) return;
      if (!r.ok || !j.release) {
        setLinkErr(j.error || "Link kh\xF4ng h\u1EE3p l\u1EC7.");
        return;
      }
      const x = j.release;
      setF((o) => ({ ...o, original_title: x.title || o.original_title, original_artist: x.artist || o.original_artist, original_did: x.did || o.original_did, label: o.label || x.label || "" }));
      setFixed({ title: !!x.title, artist: !!x.artist, did: !!x.did });
    }).catch(() => {
      if (!dead) setLinkErr("Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c th\xF4ng tin b\xE0i g\u1ED1c. H\xE3y t\u1EA3i l\u1EA1i trang.");
    });
    return () => {
      dead = true;
    };
  }, [token]);
  const [sentInfo, setSentInfo] = useState({ code: "", emailed: false, k: "" });
  const [srvErr, setSrvErr] = useState("");
  const [dup, setDup] = useState(null);
  const [editing, setEditing] = useState(null);
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("edit") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_edit_demo") || "null");
      if (!e?.code || !e.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      const g = regroup((fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), fm.batch_type);
      setF({ ...EMPTY_FORM, ...fm, tracks: g.tracks, albums: fm.albums || [] });
      setMore(g.more);
      if (g.main) setDflt((d) => ({ ...d, ...g.main }));
      setEditing({ code: e.code, email: e.email });
    } catch (e2) {
    }
  }, []);
  const [suggesting, setSuggesting] = useState(null);
  const [sugReason, setSugReason] = useState("");
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("suggest") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_suggest_demo") || "null");
      if (!e?.code || !e.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      setF({ ...EMPTY_FORM, ...fm, tracks: (fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), albums: fm.albums || [] });
      setSuggesting({ code: e.code, email: e.email });
    } catch (e2) {
    }
  }, []);
  const [clonedFrom, setClonedFrom] = useState("");
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("clone") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_clone_demo") || "null");
      if (!e?.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      const g = regroup((fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), fm.batch_type);
      setF({ ...EMPTY_FORM, ...fm, parent: "", tracks: g.tracks, albums: fm.albums || [] });
      setMore(g.more);
      if (g.main) setDflt((d) => ({ ...d, ...g.main }));
      setClonedFrom(e.code || "");
      sessionStorage.removeItem("ps_clone_demo");
    } catch (e2) {
    }
  }, []);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const langNow = getLang();
  useEffect(() => {
    setErrs([]);
    setSrvErr("");
  }, [langNow]);
  const updTrack = (i, patch) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => k === i ? { ...t, ...patch } : t) }));
  const cloneRights = (r) => JSON.parse(JSON.stringify(r));
  const blankStarter = (t, o) => !t.version && !t.artist && !t.link_audio && !t.orig_title && (!t.ten_bai || t.ten_bai === o.original_title);
  const addVersion = (v, sid = "main") => setF((o) => {
    const keep = o.tracks.filter((t) => !blankStarter(t, o));
    if (keep.length >= MAX_TRACKS) return o;
    const mine = keep.filter((t) => (t.song || "main") === sid);
    const last = mine[mine.length - 1] || keep[keep.length - 1];
    const batchOn = o.batch_type !== "song";
    const sg = sid === "main" ? null : more.find((x) => x.id === sid);
    const nt = { ...emptyTrack(), ...sg ? { ...songTrackFields(sg), song: sid } : dflt, version: batchOn ? BATCH_VERSION : v, own_original: batchOn || !!sg, ten_bai: batchOn ? "" : autoName(sg ? sg.title : o.original_title, v), ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() };
    return { ...o, tracks: [...keep, nt] };
  });
  const setBatchType = (bt) => setF((o) => ({ ...o, batch_type: bt, tracks: bt === "song" ? o.tracks.map((t) => t.version === BATCH_VERSION ? { ...t, version: "" } : t) : o.tracks.map(bNorm) }));
  useEffect(() => {
    try {
      const b = new URLSearchParams(window.location.search).get("batch");
      if (b === "chuyen_net" || b === "kho_nhac") setBatchType(b);
    } catch {
    }
  }, []);
  useEffect(() => {
    const b = bridge?.batch;
    if (b === "chuyen_net" || b === "kho_nhac") setBatchType(b);
  }, [bridge?.batch]);
  const setDefault = (k, v) => {
    const prev = dflt[k];
    setDflt((d) => ({ ...d, [k]: v }));
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => !t.song && (!t[k] || t[k] === prev) ? { ...t, [k]: v } : t) }));
  };
  const dupTrack = (i) => setF((o) => o.tracks.length >= MAX_TRACKS ? o : { ...o, tracks: [...o.tracks.slice(0, i + 1), { ...JSON.parse(JSON.stringify(o.tracks[i])), _k: rid(), songs: [], link_audio: "", link_artwork: "", version: "", ten_bai: o.tracks[i].own_original ? o.tracks[i].orig_title : o.original_title }, ...o.tracks.slice(i + 1)] });
  const copyPrevRights = (i) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => k === i && i > 0 ? { ...t, rights: cloneRights(o.tracks[i - 1].rights), rights_note: o.tracks[i - 1].rights_note || "" } : t) }));
  const applyRightsAll = (i) => setF((o) => ({ ...o, tracks: o.tracks.map((t) => ({ ...t, rights: cloneRights(o.tracks[i].rights), rights_note: o.tracks[i].rights_note || "" })) }));
  const applyAiAll = () => setF((o) => ({ ...o, tracks: o.tracks.map((t) => ({ ...t, ai_tagging: o.tracks[0]?.ai_tagging ? JSON.parse(JSON.stringify(o.tracks[0].ai_tagging)) : null })) }));
  const songVal = (sid) => sid === "main" ? { title: f.original_title, artist: dflt.artist, origArtist: f.original_artist, did: f.original_did, link: f.original_link, composer: dflt.composer, lyricist: dflt.lyricist, producer: dflt.producer, mixer: dflt.mixer, featuring: dflt.featuring, genre: dflt.genre, release_date: dflt.release_date, release_time: dflt.release_time } : more.find((x) => x.id === sid) || {};
  const setSongMany = (sid, patch) => {
    if (sid === "main") {
      Object.entries(patch).forEach(([k, v]) => {
        if (k === "title") set("original_title", v);
        else if (k === "origArtist") set("original_artist", v);
        else if (k === "did") set("original_did", v);
        else if (k === "link") set("original_link", v);
        else if (k === "artist") {
          if (!f.original_artist || f.original_artist === dflt.artist) set("original_artist", v);
          setDefault("artist", v);
        } else if (CREDITS.includes(k)) {
          set("original_" + k, v);
          setDefault(k, v);
        } else setDefault(k, v);
      });
      return;
    }
    const prev = more.find((x) => x.id === sid);
    if (!prev) return;
    const next = { ...prev, ...patch };
    setMore((m) => m.map((x) => x.id === sid ? next : x));
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => t.song === sid ? applySong(t, next, prev) : t) }));
  };
  const setSong = (sid, k, v) => setSongMany(sid, { [k]: v });
  const addSong = () => {
    const id = rid(), m = songVal("main");
    setMore((x) => [...x, { id, title: "", artist: m.artist || "", origArtist: "", did: "", link: "", composer: "", lyricist: "", producer: "", mixer: "", featuring: "", genre: "", release_date: "", release_time: "" }]);
    setActiveSong(id);
    setSongClosed((c) => ({ ...c, [id]: false }));
    setTimeout(() => {
      try {
        document.getElementById("ps-song-" + id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
      }
    }, 80);
  };
  const delSong = (sid) => {
    if (!window.confirm(L("Xo\xE1 b\xE0i n\xE0y c\xF9ng c\xE1c b\u1EA3n ph\xE1i sinh c\u1EE7a n\xF3?"))) return;
    setMore((m) => m.filter((x) => x.id !== sid));
    setF((o) => tidy({ ...o, tracks: o.tracks.filter((t) => t.song !== sid) }));
    setActiveSong("main");
  };
  const songNo = (sid) => sid === "main" ? 1 : 2 + more.findIndex((x) => x.id === sid);
  const tidy = (o) => {
    const cnt = {};
    o.tracks.forEach((t) => {
      if (t.album) cnt[t.album] = (cnt[t.album] || 0) + 1;
    });
    return { ...o, albums: (o.albums || []).filter((a) => (cnt[a.id] || 0) >= 2), tracks: o.tracks.map((t) => t.album && (cnt[t.album] || 0) < 2 ? { ...t, album: "" } : t) };
  };
  const openTrack = (i) => {
    {
      const sid = f.tracks[i]?.song || "main";
      setActiveSong(sid);
      setSongClosed((c) => ({ ...c, [sid]: false }));
    }
    const k = f.tracks[i]?._k;
    if (k) setClosed((c) => ({ ...c, [k]: false }));
    setOpenIdx(i);
    const a = f.tracks[i]?.album;
    if (a) setAlbClosed((c) => ({ ...c, [a]: false }));
  };
  const gom = (i) => {
    const ids = f.tracks.map((t, k) => k <= i && !t.album && (t.song || "main") === (f.tracks[i].song || "main") ? k : -1).filter((k) => k >= 0);
    if (ids.length < 2) {
      setGomMsg({ i, text: L("C\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i \u1EDF ph\xEDa tr\xEAn (ch\u01B0a thu\u1ED9c album n\xE0o) \u0111\u1EC3 gom th\xE0nh album.") });
      return;
    }
    setGomMsg({ i: -1, text: "" });
    const al = emptyAlbum(ids.length <= 6 ? "EP" : "Album");
    const sel = new Set(ids);
    setF((o) => ({ ...o, albums: [...o.albums || [], al], tracks: o.tracks.map((t, k) => sel.has(k) ? { ...t, album: al.id } : t) }));
    setTimeout(() => {
      try {
        document.getElementById("ps-album-" + al.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
      }
    }, 60);
  };
  const ungroup = (i) => setF((o) => tidy({ ...o, tracks: o.tracks.map((t, k) => k === i ? { ...t, album: "" } : t) }));
  const splitAlbum = (aid) => setF((o) => tidy({ ...o, tracks: o.tracks.map((t) => t.album === aid ? { ...t, album: "" } : t) }));
  const updAlbum = (aid, patch) => setF((o) => ({ ...o, albums: (o.albums || []).map((a) => a.id === aid ? { ...a, ...patch } : a) }));
  const addToAlbum = (aid) => setF((o) => {
    if (o.tracks.length >= MAX_TRACKS) return o;
    const idx = o.tracks.map((t) => t.album).lastIndexOf(aid);
    const last = o.tracks[idx];
    const nt = { ...emptyTrack(), ...dflt, album: aid, version: "", ten_bai: autoName(o.original_title, ""), ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() };
    return { ...o, tracks: [...o.tracks.slice(0, idx + 1), nt, ...o.tracks.slice(idx + 1)] };
  });
  const addProduct = (kind) => {
    if (kind === "Single") {
      addVersion("");
      if (f.batch_type !== "song") setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length);
      setTimeout(() => {
        try {
          const els = document.querySelectorAll('[id^="ps-track-"]');
          els[els.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (e) {
        }
      }, 80);
      return;
    }
    setF((o) => {
      const keep = o.tracks.filter((t) => !blankStarter(t, o));
      if (keep.length + 2 > MAX_TRACKS) return o;
      const al = emptyAlbum(kind);
      const mk = () => ({ ...emptyTrack(), ...dflt, album: al.id, own_original: true, version: "", ten_bai: "", ai_tagging: null, rights: emptyRights() });
      const last = keep[keep.length - 1];
      const seed = last && rightsUsed(last.rights) ? last.rights : null;
      const two = [mk(), mk()].map((t) => seed ? { ...t, rights: cloneRights(seed), ai_tagging: last.ai_tagging } : t);
      setTimeout(() => {
        try {
          document.getElementById("ps-album-" + al.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (e) {
        }
      }, 80);
      return { ...o, albums: [...o.albums || [], al], tracks: [...keep, ...two] };
    });
  };
  const delTrack = (i) => setF((o) => tidy({ ...o, tracks: o.tracks.filter((_, k) => k !== i) }));
  const [sheetOpen, setSheetOpen] = useState(-1);
  const sheetNewRow = (last) => ({ ...emptyTrack(), ...dflt, version: BATCH_VERSION, own_original: true, ten_bai: "", ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() });
  const sheetCells = (cells) => setF((o) => {
    if (!cells.length) return o;
    const tracks = o.tracks.slice();
    const need = Math.min(MAX_TRACKS, Math.max(...cells.map((c) => c.i)) + 1);
    while (tracks.length < need) tracks.push(sheetNewRow(tracks[tracks.length - 1]));
    cells.forEach(({ i, k, v }) => {
      const t = tracks[i];
      if (!t) return;
      tracks[i] = { ...t, own_original: true, version: t.version || BATCH_VERSION, [k]: v, ...BSYNC[k] ? { [BSYNC[k]]: v } : {} };
    });
    return { ...o, tracks };
  });
  const sheetAddRows = (n) => setF((o) => {
    const tracks = o.tracks.slice();
    for (let k = 0; k < n && tracks.length < MAX_TRACKS; k++) tracks.push(sheetNewRow(tracks[tracks.length - 1]));
    return { ...o, tracks };
  });
  const sheetWhy = (t) => {
    const out = [];
    if (!bGet(t, "ten_bai")) out.push(L("t\xEAn b\xE0i"));
    if (!bGet(t, "artist")) out.push(L("ngh\u1EC7 s\u0129"));
    if (!t.link_audio) out.push(L("file audio"));
    if (f.batch_type === "chuyen_net" && !t.orig_link && !t.orig_upc && !t.orig_isrc && !t.orig_did) out.push(L("link / UPC / ISRC b\xE0i \u0111\xE3 ph\xE1t h\xE0nh"));
    if (!rightsUsed(t.rights)) out.push(L("quy\u1EC1n (Chi ti\u1EBFt)"));
    if (!t.ai_tagging?.level) out.push(L("AI tagging (Chi ti\u1EBFt)"));
    return out;
  };
  function goErr(e, open) {
    const m = /^track-(\d+)$/.exec(e.key);
    if (open && m) openTrack(Number(m[1]));
    const am = /^album-(.+)$/.exec(e.key);
    if (open && am) setAlbClosed((c) => ({ ...c, [am[1]]: false }));
    setTimeout(() => {
      const el = e.target && document.getElementById(e.target) || document.getElementById("ps-" + e.key);
      if (!el) return;
      el.style.scrollMarginTop = "90px";
      el.scrollIntoView({ behavior: "smooth", block: e.target ? "center" : "start" });
      if (e.target) {
        try {
          el.focus({ preventScroll: true });
        } catch (x) {
        }
      }
    }, open && m ? 80 : 0);
  }
  async function submit(force) {
    setSrvErr("");
    setDup(null);
    const v = cleanPhaiSinhForm({ ...f, tracks: f.batch_type !== "song" ? f.tracks.map(bNorm) : f.tracks, original_artist: f.original_artist || dflt.artist, lang: getLang() }, { v2: true });
    if (!v.ok) {
      setErrs(v.errors);
      {
        const m = /^track-(\d+)$/.exec(v.errors[0].key);
        if (m) openTrack(Number(m[1]));
        const am = /^album-(.+)$/.exec(v.errors[0].key);
        if (am) setAlbClosed((c) => ({ ...c, [am[1]]: false }));
      }
      setTimeout(() => goErr(v.errors[0]), 80);
      return;
    }
    if (suggesting && String(sugReason).trim().length < 5) {
      setSrvErr(L("H\xE3y ghi l\xFD do \u0111\u1EC1 xu\u1EA5t s\u1EEDa (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1)."));
      try {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e5) {
      }
      return;
    }
    if (v.data.contact_email && !window.confirm(L("X\xE1c nh\u1EADn th\xF4ng tin v\xE0 g\u1EEDi email") + "\n\n" + (editing ? L("B\u1EA3n c\u1EADp nh\u1EADt form s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi {0}. B\u1EA5m OK \u0111\u1EC3 g\u1EEDi.", v.data.contact_email) : L("B\u1EA3n ghi nh\u1EADn g\u1EEDi form s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi {0}. B\u1EA5m OK \u0111\u1EC3 g\u1EEDi.", v.data.contact_email)))) return;
    setErrs([]);
    setBusy(true);
    try {
      const r = suggesting ? await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "suggest", code: suggesting.code, email: suggesting.email, form: { ...v.data, inbox_key: inboxKey }, reason: sugReason.trim() }) }) : editing ? await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", code: editing.code, email: editing.email, form: { ...v.data, inbox_key: inboxKey } }) }) : await fetch("/api/phai-sinh-form", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ form: { ...v.data, inbox_key: inboxKey }, ...token && !linkErr ? { token } : {}, force: force === true }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.duplicate) {
        setDup(j);
        setBusy(false);
        try {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (e4) {
        }
        return;
      }
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      if (suggesting) {
        try {
          sessionStorage.removeItem("ps_suggest_demo");
        } catch (e3) {
        }
      }
      if (editing) {
        try {
          sessionStorage.removeItem("ps_edit_demo");
        } catch (e3) {
        }
      }
      try {
        sessionStorage.removeItem(INBOX_SK);
      } catch (e2) {
      }
      setSentInfo({ code: String(j.code || ""), emailed: !!j.emailed, k: String(j.k || "") });
      setDone(true);
      try {
        window.scrollTo({ top: 0 });
      } catch (e) {
      }
    } catch (e) {
      setSrvErr(e.message);
    }
    setBusy(false);
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) {
    return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), !keySuffix && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null)), /* @__PURE__ */ React.createElement("div", { style: { ...card, textAlign: "center", padding: "30px 18px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 44 } }, "\u2705"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 22, margin: "8px 0" } }, editing ? L("\u0110\xE3 c\u1EADp nh\u1EADt th\xE0nh c\xF4ng") : L("\u0110\xE3 g\u1EEDi th\xE0nh c\xF4ng")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", lineHeight: 1.5 } }, L("VIEENT \u0111\xE3 nh\u1EADn th\xF4ng tin c\xE1c b\u1EA3n ph\xE1i sinh c\u1EE7a b\u1EA1n v\xE0 s\u1EBD ki\u1EC3m tra, li\xEAn h\u1EC7 l\u1EA1i qua email n\u1EBFu c\u1EA7n b\u1ED5 sung.")), sentInfo.code && /* @__PURE__ */ React.createElement("p", { style: { lineHeight: 1.5 } }, L("M\xE3 tham chi\u1EBFu c\u1EE7a b\u1EA1n:"), " ", /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18, letterSpacing: 1 } }, sentInfo.code)), !keySuffix && /* @__PURE__ */ React.createElement(AfterSendActions, { code: sentInfo.code }), sentInfo.code && sentInfo.k && /* @__PURE__ */ React.createElement(TrackQR, { code: sentInfo.code, k: sentInfo.k }), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", fontSize: 13.5 } }, sentInfo.emailed ? L("M\u1ED9t email x\xE1c nh\u1EADn \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi \u0111\u1EBFn h\xF2m th\u01B0 b\u1EA1n \u0111\xE3 nh\u1EADp (ki\u1EC3m tra c\u1EA3 m\u1EE5c Spam).") : L("H\xE3y l\u01B0u l\u1EA1i m\xE3 tham chi\u1EBFu n\xE0y \u0111\u1EC3 h\u1ECFi v\u1EC1 form sau n\xE0y."))));
  }
  const trackBlocks = (sid) => {
    const sv = songVal(sid);
    const idxs = f.tracks.map((t, i) => i).filter((i) => (f.tracks[i].song || "main") === sid);
    const blocks = [];
    const seen = /* @__PURE__ */ new Set();
    idxs.forEach((i) => {
      const t = f.tracks[i];
      if (!t.album) blocks.push({ i });
      else if (!seen.has(t.album)) {
        seen.add(t.album);
        blocks.push({ album: t.album });
      }
    });
    const isCol = (t, i) => closed[t._k] !== void 0 ? closed[t._k] : f.tracks.length > 6 && openIdx !== i;
    const orig = { composer: sv.composer, lyricist: sv.lyricist, producer: sv.producer, mixer: sv.mixer };
    const card1 = (t, i, inAlbum) => /* @__PURE__ */ React.createElement(TrackCard, { key: t._k || i, songMode: true, batchType: "song", collapsed: isCol(t, i), onOpen: () => openTrack(i), onCollapse: () => setClosed((c) => ({ ...c, [t._k]: true })), inAlbum, onGom: !inAlbum ? () => gom(i) : void 0, gomHint: gomMsg.i === i ? gomMsg.text : "", onUngroup: inAlbum ? () => ungroup(i) : void 0, labelMatched, label: f.label, baseTitle: sv.title, orig, inboxKey, n: i + 1, t, upd: (patch) => updTrack(i, patch), canDel: f.tracks.length > 1, del: () => delTrack(i), dup: () => dupTrack(i), hasPrev: i > 0, onCopyPrev: () => copyPrevRights(i), onApplyAll: () => applyRightsAll(i), anyOther: f.tracks.length > 1 });
    let an = 0;
    return blocks.map((b) => {
      if (b.i !== void 0) return card1(f.tracks[b.i], b.i, false);
      const al = (f.albums || []).find((x) => x.id === b.album);
      if (!al) return f.tracks.map((t, i) => t.album === b.album ? card1(t, i, false) : null);
      an += 1;
      const members = f.tracks.map((t, i) => ({ t, i })).filter((m) => m.t.album === al.id);
      return /* @__PURE__ */ React.createElement(AlbumBlock, { key: al.id, n: an, album: al, count: members.length, original: { title: sv.title, artist: sv.origArtist || sv.artist }, batchType: "song", inboxKey, open: !albClosed[al.id], onToggle: () => setAlbClosed((c) => ({ ...c, [al.id]: !c[al.id] })), upd: (patch) => updAlbum(al.id, patch), onAddSong: () => addToAlbum(al.id), onSplit: () => splitAlbum(al.id) }, members.map((m) => card1(m.t, m.i, true)));
    });
  };
  const songSection = (sid) => {
    const sv = songVal(sid), isMain = sid === "main", no = songNo(sid);
    const nVers = f.tracks.filter((t) => (t.song || "main") === sid).length;
    const shut = !!songClosed[sid];
    const lockT = isMain && fixed.title, lockA = isMain && fixed.artist, lockD = isMain && fixed.did;
    const btn = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13.5 };
    const txt = (k, extra) => /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...extra || null }, value: sv[k] || "", maxLength: 200, onChange: (e) => setSong(sid, k, e.target.value) });
    return /* @__PURE__ */ React.createElement("div", { key: sid, id: isMain ? "ps-original" : "ps-song-" + sid, style: card }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("h2", { style: { ...sec, margin: 0, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, L("B\xE0i h\xE1t"), " ", no, sv.title ? ": " + sv.title : ""), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6, flex: "none" } }, !isMain && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => delSong(sid), style: btn }, L("Xo\xE1 b\xE0i")), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": !shut, onClick: () => setSongClosed((c) => ({ ...c, [sid]: !c[sid] })), style: btn }, shut ? "\u25BC " + L("M\u1EDF") : "\u25B2 " + L("Thu g\u1ECDn")))), shut ? /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 8 } }, sv.artist || "\u2014", " \xB7 ", nVers, " ", L("b\u1EA3n ph\xE1i sinh")) : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, isMain && token && !linkErr && (fixed.title || fixed.artist) && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0, color: "#17652f" } }, "\u{1F512} ", L("Th\xF4ng tin b\xE0i g\u1ED1c \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n t\u1EEB link c\u1EE7a VIEENT.")), isMain && linkErr && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0, color: "#a01818" } }, "\u26A0\uFE0F ", L(linkErr), " ", L("B\u1EA1n v\u1EABn c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.")), labelMatched && !lockT && /* @__PURE__ */ React.createElement(OriginalPicker, { label: f.label, onPick: (it) => setSongMany(sid, { title: it.title, ...it.artist ? { origArtist: it.artist } : {}, did: it.did || sv.did || "", composer: it.composer || sv.composer || "", producer: it.producer || sv.producer || "", mixer: it.mixer || sv.mixer || "" }) }), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn b\xE0i g\u1ED1c *") }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...lockT ? lockS : null }, readOnly: lockT, value: sv.title || "", maxLength: 200, onChange: (e) => setSong(sid, "title", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *") }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...lockA ? lockS : null }, readOnly: lockA, value: sv.artist || "", maxLength: 200, onChange: (e) => setSong(sid, "artist", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Feature Artist") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: sv.featuring || "", maxLength: 200, onChange: (e) => setSong(sid, "featuring", e.target.value), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") }))), /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: "Composer *" }, txt("composer")), /* @__PURE__ */ React.createElement(Field, { label: "Lyricist *" }, txt("lyricist")), /* @__PURE__ */ React.createElement(Field, { label: "Producer" }, txt("producer")), /* @__PURE__ */ React.createElement(Field, { label: "Mixer" }, txt("mixer"))), /* @__PURE__ */ React.createElement(Field, { label: L("Th\u1EC3 lo\u1EA1i") }, txt("genre")), /* @__PURE__ */ React.createElement("div", { style: PAIR }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c") }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...lockD ? lockS : null }, readOnly: lockD, value: sv.did || "", maxLength: 60, onChange: (e) => setSong(sid, "did", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Link b\xE0i g\u1ED1c") }, /* @__PURE__ */ React.createElement("input", { id: isMain ? "ps-fld-original_link" : void 0, style: inp, value: sv.link || "", maxLength: 500, onChange: (e) => setSong(sid, "link", e.target.value), placeholder: "https://" }))), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15, margin: "16px 0 6px" } }, L("C\xE1c b\u1EA3n ph\xE1i sinh")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 } }, VERSIONS.map((v) => {
      const c = f.tracks.filter((t) => (t.song || "main") === sid && t.version === v).length;
      return /* @__PURE__ */ React.createElement("button", { key: v, type: "button", onClick: () => addVersion(v, sid), style: { padding: "8px 12px", borderRadius: 999, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" } }, c ? `${v} \xD7${c}` : `+ ${v}`);
    })), trackBlocks(sid), f.tracks.length < MAX_TRACKS && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setVerPick(sid), style: { padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "+ ", L("Th\xEAm b\u1EA3n ph\xE1i sinh")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: 14, paddingTop: 10, borderTop: "1px dashed #e5e5e5" } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": "true", onClick: () => {
      setSongClosed((c) => ({ ...c, [sid]: true }));
      try {
        const el = document.getElementById(isMain ? "ps-original" : "ps-song-" + sid);
        if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
      } catch (e) {
      }
    }, style: btn }, "\u25B2 ", L("Thu g\u1ECDn b\xE0i n\xE0y")))));
  };
  const songIds = ["main", ...more.map((x) => x.id)];
  const songsArea = /* @__PURE__ */ React.createElement("div", { id: "ps-tracks" }, /* @__PURE__ */ React.createElement(
    SongFloatBar,
    {
      items: songIds.map((sid) => ({ id: sid, label: `${songNo(sid)}. ${songVal(sid).title || L("B\xE0i m\u1EDBi")}` })),
      activeId: songIds.includes(activeSong) ? activeSong : "main",
      onPick: (sid) => {
        setActiveSong(sid);
        setSongClosed((c) => ({ ...c, [sid]: false }));
        setTimeout(() => {
          try {
            document.getElementById(sid === "main" ? "ps-original" : "ps-song-" + sid)?.scrollIntoView({ behavior: "smooth", block: "start" });
          } catch (e) {
          }
        }, 60);
      },
      onAdd: narrow && f.tracks.length < MAX_TRACKS ? addSong : null,
      addLabel: L("B\xE0i kh\xE1c")
    }
  ), (narrow ? [songIds.includes(activeSong) ? activeSong : "main"] : songIds).map((sid) => songSection(sid)), !narrow && f.tracks.length < MAX_TRACKS && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: addSong, style: { width: "100%", padding: "12px 14px", margin: "0 0 12px", borderRadius: 12, border: `2px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" } }, "+ ", L("Th\xEAm b\xE0i h\xE1t kh\xE1c")), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Field, { label: L("Ghi ch\xFA chung") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 70, resize: "vertical" }, value: f.note, maxLength: 3e3, onChange: (e) => set("note", e.target.value) }))));
  return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), !keySuffix && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null)), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 26, margin: "26px 0 4px" } }, bridge?.batch ? L(bridge.batch === "chuyen_net" ? "Chuy\u1EC3n net" : "Kho nh\u1EA1c") : L("G\u1EEDi b\u1EA3n ph\xE1i sinh")), dup && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "14px 16px", margin: "0 0 12px" } }, /* @__PURE__ */ React.createElement("b", null, L("B\u1EA1n \u0111\xE3 g\u1EEDi form c\xF3 b\u1EA3n ph\xE1i sinh t\u01B0\u01A1ng t\u1EF1 v\xE0 ch\u01B0a x\u1EED l\xFD xong.")), " ", L("M\xE3"), ": ", /* @__PURE__ */ React.createElement("b", null, dup.code), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 } }, dup.editable && /* @__PURE__ */ React.createElement("a", { href: `/newphaisinhdemo/edit?code=${encodeURIComponent(dup.code)}`, style: { padding: "9px 14px", background: OR, color: "#fff", borderRadius: 10, fontWeight: 800, textDecoration: "none" } }, L("S\u1EEDa form \u0111\xF3")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => submit(true), style: { padding: "9px 14px", background: "#fff", border: "2px solid #bbb", color: "#444", borderRadius: 10, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("\u0110\xE2y l\xE0 b\u1EA3n kh\xE1c, v\u1EABn g\u1EEDi m\u1EDBi")))), suggesting && /* @__PURE__ */ React.createElement("div", { role: "status", style: { background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700 } }, "\u{1F501} ", L("\u0110\u1EC1 xu\u1EA5t s\u1EEDa form"), " ", suggesting.code), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, margin: "4px 0 8px" } }, L("AR \u0111\xE3 ti\u1EBFp nh\u1EADn form n\xE0y n\xEAn form g\u1ED1c kh\xF4ng \u0111\u1ED5i tr\u1EF1c ti\u1EBFp. M\u1ECDi thay \u0111\u1ED5i b\u1EA1n l\xE0m b\xEAn d\u01B0\u1EDBi s\u1EBD g\u1EEDi cho AR nh\u01B0 m\u1ED9t \u0111\u1EC1 xu\u1EA5t, AR ch\u1EA5p nh\u1EADn hay t\u1EEB ch\u1ED1i t\u1EEBng m\u1EE5c.")), /* @__PURE__ */ React.createElement("textarea", { value: sugReason, onChange: (e) => setSugReason(e.target.value), rows: 2, placeholder: L("L\xFD do \u0111\u1EC1 xu\u1EA5t s\u1EEDa (b\u1EAFt bu\u1ED9c)"), style: { width: "100%", boxSizing: "border-box", padding: 8, borderRadius: 8, border: "1px solid #e0c58a", font: "inherit" } })), clonedFrom && /* @__PURE__ */ React.createElement("div", { role: "status", style: { background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px", fontWeight: 600 } }, L("Form m\u1EDBi \u0111\u01B0\u1EE3c nh\xE2n b\u1EA3n t\u1EEB"), " ", clonedFrom, " \u2014 ", L("ki\u1EC3m tra l\u1EA1i c\xE1c m\u1EE5c r\u1ED3i g\u1EEDi nh\u01B0 m\u1ED9t form m\u1EDBi.")), editing && /* @__PURE__ */ React.createElement("div", { role: "status", style: { background: "#eef6ff", border: "1px solid #b9d4f5", color: "#1d4f8f", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px", fontWeight: 600 } }, L("\u0110ang s\u1EEDa form"), " ", editing.code, " \u2014 ", L("s\u1EEDa xong b\u1EA5m G\u1EEDi \u0111\u1EC3 c\u1EADp nh\u1EADt (kh\xF4ng t\u1EA1o form m\u1EDBi).")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, bridge?.batch === "chuyen_net" ? L("Chuy\u1EC3n c\u1EA3 danh s\xE1ch b\xE0i \u0111\xE3 ph\xE1t h\xE0nh tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1 sang VIEENT. C\u1EA7n ISRC / UPC ho\u1EB7c link b\xE0i h\xE1t tr\xEAn Spotify c\u1EE7a t\u1EEBng b\xE0i. Vui l\xF2ng \u0111i\u1EC1n \u0111\u1EE7 c\xE1c m\u1EE5c c\xF3 d\u1EA5u *.") : bridge?.batch === "kho_nhac" ? L("\u0110\u01B0a c\u1EA3 danh s\xE1ch b\xE0i ch\u01B0a ph\xE1t h\xE0nh v\xE0o kho nh\u1EA1c c\u1EE7a VIEENT. Vui l\xF2ng \u0111i\u1EC1n \u0111\u1EE7 c\xE1c m\u1EE5c c\xF3 d\u1EA5u *.") : L("D\xE0nh cho c\xE1c phi\xEAn b\u1EA3n ph\xE1i sinh (Lofi, Remix, Speed up\u2026) c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh. Vui l\xF2ng \u0111i\u1EC1n \u0111\u1EE7 c\xE1c m\u1EE5c c\xF3 d\u1EA5u *.")), !bridge && /* @__PURE__ */ React.createElement("div", { id: "ps-label", style: card }, /* @__PURE__ */ React.createElement("h2", { style: sec }, N(1), ". ", L("Label")), /* @__PURE__ */ React.createElement(LabelField, { value: f.label, onChange: (v) => set("label", v), matched: labelMatched, onMatched: setLabelMatched })), /* @__PURE__ */ React.createElement("div", { id: "ps-sender", style: { ...card, padding: "14px 16px" } }, /* @__PURE__ */ React.createElement("h2", { style: { ...sec, fontSize: 16 } }, N(2), ". ", L("Ng\u01B0\u1EDDi g\u1EEDi")), !bridge?.hideKind && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 14, margin: "4px 0 6px" } }, L("B\u1EA1n g\u1EEDi g\xEC? *")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, [["song", L("M\u1ED9t b\xE0i g\u1ED1c + c\xE1c b\u1EA3n ph\xE1i sinh"), ""], ["chuyen_net", L("Chuy\u1EC3n net \u2014 danh s\xE1ch b\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh"), ""], ["kho_nhac", L("Kho nh\u1EA1c \u2014 danh s\xE1ch b\xE0i g\u1ED1c ch\u01B0a ph\xE1t h\xE0nh"), ""]].map(([k, lab]) => /* @__PURE__ */ React.createElement("label", { key: k, style: { flex: "1 1 200px", display: "flex", gap: 8, alignItems: "center", padding: "8px 12px", background: "#fff", border: `1px solid ${f.batch_type === k ? OR : "#ddd"}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "batch_type", checked: f.batch_type === k, onChange: () => setBatchType(k), style: { width: 18, height: 18, accentColor: OR } }), lab)))), "   ", bridge ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, lineHeight: 1.6, margin: "6px 0 4px", padding: "8px 12px", background: "#fafafa", border: "1px solid #eee", borderRadius: 10 } }, /* @__PURE__ */ React.createElement("div", null, "Label: ", /* @__PURE__ */ React.createElement("b", null, f.label)), /* @__PURE__ */ React.createElement("div", null, f.sender_name, " \xB7 ", f.sender_role, " \xB7 ", f.contact_email), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: bridge.onBack, style: { marginTop: 4, border: "none", background: "none", color: OR_DK, fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: "inherit" } }, L("\u2190 S\u1EEDa th\xF4ng tin n\xE0y"))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" })), /* @__PURE__ */ React.createElement(RolePicker, { value: f.sender_role, onChange: (v) => set("sender_role", v) }), /* @__PURE__ */ React.createElement(Field, { label: L("Email li\xEAn h\u1EC7 *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: f.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" }))), /* @__PURE__ */ React.createElement(PhaiSinhHistory, { label: f.label, email: f.contact_email, parent: f.parent, onParent: (c) => set("parent", c), demoEdit: true })), /* @__PURE__ */ React.createElement("div", { id: "ps-import", style: card }, /* @__PURE__ */ React.createElement("h2", { style: sec }, N(3), ". ", L("Nh\u1EADp nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc"), " ", /* @__PURE__ */ React.createElement("span", { style: hintS }, L("(Excel ho\u1EB7c d\xE1n v\u0103n b\u1EA3n)"))), f.batch_type === "kho_nhac" && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0, color: "#c2410c", fontWeight: 700 } }, "\u2B50 ", L("Kho nh\u1EA1c th\u01B0\u1EDDng c\xF3 r\u1EA5t nhi\u1EC1u b\xE0i \u2014 h\xE3y d\xF9ng file Excel m\u1EABu ho\u1EB7c d\xE1n v\u0103n b\u1EA3n \u1EDF \u0111\xE2y thay v\xEC nh\u1EADp tay t\u1EEBng b\xE0i.")), f.batch_type === "chuyen_net" && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0 } }, L("M\u1ED7i b\u1EA3n ph\xE1i sinh ghi r\xF5 b\xE0i g\u1ED1c c\u1EE7a n\xF3 (\u0111\xE3 ph\xE1t h\xE0nh: link Spotify ho\u1EB7c UPC / ISRC). Nhanh nh\u1EA5t: t\u1EA3i file Excel m\u1EABu, m\u1ED7i d\xF2ng m\u1ED9t b\xE0i g\u1ED1c, tick (x) c\xE1c phi\xEAn b\u1EA3n.")), f.batch_type === "song" && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0 } }, L("Kh\xF4ng b\u1EAFt bu\u1ED9c. Nh\u1EADp t\u1EEB file Excel ho\u1EB7c v\u0103n b\u1EA3n s\u1EBD t\u1EF1 \u0111i\u1EC1n c\xE1c b\u1EA3n ph\xE1i sinh \u1EDF ph\u1EA7n b\xEAn d\u01B0\u1EDBi.")), /* @__PURE__ */ React.createElement(ExcelImport, { f, setF }), /* @__PURE__ */ React.createElement(TextImport, { f, setF })), f.batch_type === "song" ? songsArea : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { id: f.batch_type === "song" ? "ps-original" : "ps-shared", style: card }, /* @__PURE__ */ React.createElement("h2", { style: sec }, N(4), ". ", f.batch_type === "song" ? L("Th\xF4ng tin chung (b\xE0i g\u1ED1c & m\u1EB7c \u0111\u1ECBnh cho c\xE1c b\u1EA3n)") : L("Th\xF4ng tin chung cho m\u1ECDi b\u1EA3n")), f.batch_type === "song" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15, margin: "2px 0 4px" } }, L("B\xE0i h\xE1t g\u1ED1c")), /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0 } }, L("B\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt ph\u1EA3i \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh.")), token && !linkErr && (fixed.title || fixed.artist) && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0, color: "#17652f" } }, "\u{1F512} ", L("Th\xF4ng tin b\xE0i g\u1ED1c \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n t\u1EEB link c\u1EE7a VIEENT.")), linkErr && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, marginTop: 0, color: "#a01818" } }, "\u26A0\uFE0F ", L(linkErr), " ", L("B\u1EA1n v\u1EABn c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.")), labelMatched && !fixed.title && /* @__PURE__ */ React.createElement(OriginalPicker, { label: f.label, onPick: (it) => setF((o) => ({ ...o, original_title: it.title, original_artist: it.artist, original_did: it.did || o.original_did, original_composer: it.composer || "", original_producer: it.producer || "", original_mixer: it.mixer || "" })) }), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn b\xE0i g\u1ED1c *") }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...fixed.title ? lockS : null }, readOnly: fixed.title, value: f.original_title, maxLength: 200, onChange: (e) => set("original_title", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *") }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...fixed.artist ? lockS : null }, readOnly: fixed.artist, value: f.original_artist, maxLength: 200, onChange: (e) => set("original_artist", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, ...fixed.did ? lockS : null }, readOnly: fixed.did, value: f.original_did, maxLength: 60, onChange: (e) => set("original_did", e.target.value) }))), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 260px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Link b\xE0i g\u1ED1c"), hint: L("(Spotify / YouTube\u2026)") }, /* @__PURE__ */ React.createElement("input", { id: "ps-fld-original_link", style: inp, value: f.original_link, maxLength: 500, onChange: (e) => set("original_link", e.target.value), placeholder: "https://" })))), /* @__PURE__ */ React.createElement("div", { style: hintS }, L("C\u1EA7n \xEDt nh\u1EA5t m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c.")), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 14, margin: "14px 0 2px" } }, L("Ng\u01B0\u1EDDi th\u1EF1c hi\u1EC7n b\xE0i g\u1ED1c"), " ", /* @__PURE__ */ React.createElement("span", { style: hintS }, L("(kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 d\xF9ng \u0111\u1EC3 sao ch\xE9p xu\u1ED1ng c\xE1c b\u1EA3n ph\xE1i sinh)"))), /* @__PURE__ */ React.createElement("div", { style: PAIR }, [["original_composer", "Composer"], ["original_lyricist", "Lyricist"], ["original_producer", "Producer"], ["original_mixer", "Mixer"]].map(([k, lab]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: lab }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f[k], maxLength: 200, onChange: (e) => set(k, e.target.value) })))))), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15, margin: "16px 0 2px" } }, L("M\u1EB7c \u0111\u1ECBnh cho m\u1ECDi b\u1EA3n ph\xE1i sinh"), " ", /* @__PURE__ */ React.createElement("span", { style: hintS }, L("(\u0111i\u1EC1n m\u1ED9t l\u1EA7n, m\u1ED7i b\u1EA3n v\u1EABn s\u1EEDa ri\xEAng \u0111\u01B0\u1EE3c)"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { ...PAIR, marginTop: 6 } }, /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: dflt.artist, maxLength: 200, onChange: (e) => setDefault("artist", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Feature Artist"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: dflt.featuring, maxLength: 200, onChange: (e) => setDefault("featuring", e.target.value), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") })), /* @__PURE__ */ React.createElement(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn") }, /* @__PURE__ */ React.createElement(DateInput, { style: inp, value: dflt.release_date, onChange: (e) => setDefault("release_date", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement("input", { type: "time", style: inp, value: dflt.release_time, onChange: (e) => setDefault("release_time", e.target.value) }))), /* @__PURE__ */ React.createElement(Field, { label: L("Th\u1EC3 lo\u1EA1i") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: dflt.genre, maxLength: 80, onChange: (e) => setDefault("genre", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: PAIR }, [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: lab }, /* @__PURE__ */ React.createElement("input", { style: inp, value: dflt[k], maxLength: 200, onChange: (e) => setDefault(k, e.target.value) }))))), (f.original_composer || f.original_lyricist || f.original_producer || f.original_mixer) && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => CREDITS.forEach((k) => {
    if (f["original_" + k]) setDefault(k, f["original_" + k]);
  }), style: { margin: "0 0 6px", padding: "6px 10px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, L("\u2935 L\u1EA5y th\xF4ng tin s\xE1ng t\u1EA1o t\u1EEB b\xE0i g\u1ED1c")), f.tracks.length > 1 && f.tracks[0]?.ai_tagging && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: applyAiAll, style: { margin: "0 0 4px 6px", padding: "6px 10px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, L("\u29C9 D\xF9ng c\xE2u tr\u1EA3 l\u1EDDi AI c\u1EE7a b\u1EA3n 1 cho t\u1EA5t c\u1EA3")))), /* @__PURE__ */ React.createElement("div", { id: "ps-tracks", style: card }, /* @__PURE__ */ React.createElement("h2", { style: sec }, N(5), ". ", f.batch_type === "song" ? L("C\xE1c b\u1EA3n ph\xE1i sinh") : L("Danh s\xE1ch b\xE0i")), f.batch_type === "song" && /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14, margin: "4px 0 6px" } }, L("B\u1EA5m \u0111\u1EC3 th\xEAm c\xE1c phi\xEAn b\u1EA3n b\u1EA1n mu\u1ED1n ph\xE1t h\xE0nh:")), f.batch_type === "song" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 } }, VERSIONS.map((v) => {
    const c = f.tracks.filter((t) => t.version === v).length;
    return /* @__PURE__ */ React.createElement("button", { key: v, type: "button", onClick: () => addVersion(v), style: { padding: "8px 12px", borderRadius: 999, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" } }, c ? `\u2713 ${v} \xD7${c}` : `+ ${v}`);
  })), f.batch_type === "song" && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 0 } }, L("M\u1ED7i l\u1EA7n b\u1EA5m s\u1EBD th\xEAm m\u1ED9t b\u1EA3n b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 c\xE1c th\xF4ng tin chung. M\u1ED7i b\u1EA3n l\xE0 m\u1ED9t Single \u2014 b\u1EA5m \u201CGom th\xE0nh album\u201D \u1EDF cu\u1ED1i b\u1EA3n \u0111\u1EC3 gom c\xE1c b\xE0i ph\xEDa tr\xEAn th\xE0nh EP / Album.")), f.batch_type !== "song" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", margin: "4px 0 8px" } }, /* @__PURE__ */ React.createElement("style", null, BT_CSS), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 700 } }, L("B\u1ED1 c\u1EE5c:")), [["sheet", L("B\u1EA3ng t\xEDnh")], ["table", L("B\u1EA3ng")], ["card", L("Th\u1EBB")]].map(([k, lab]) => /* @__PURE__ */ React.createElement("button", { key: k, type: "button", role: "radio", "aria-checked": layout === k, onClick: () => setLayout(k), style: { padding: "6px 14px", borderRadius: 999, border: `1px solid ${layout === k ? OR : "#ddd"}`, background: layout === k ? "rgba(242,106,15,.10)" : "#fff", color: layout === k ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" } }, layout === k ? "\u25CF " : "\u25CB ", lab))), f.batch_type !== "song" && layout !== "sheet" && /* @__PURE__ */ React.createElement(
    SongFloatBar,
    {
      items: f.tracks.map((t, i) => ({ id: String(i), label: `${i + 1}. ${bGet(t, "ten_bai") || L("B\xE0i m\u1EDBi")}` })),
      activeId: String(openIdx),
      onPick: (id) => {
        const i = Number(id);
        openTrack(i);
        setOpenIdx(i);
        setTimeout(() => {
          try {
            document.getElementById("ps-track-" + i)?.scrollIntoView({ behavior: "smooth", block: "start" });
          } catch (e) {
          }
        }, 60);
      }
    }
  ), f.batch_type !== "song" && layout === "sheet" ? /* @__PURE__ */ React.createElement(
    BatchSheet,
    {
      tracks: f.tracks,
      batchType: f.batch_type,
      get: bGet,
      why: sheetWhy,
      max: MAX_TRACKS,
      onCells: sheetCells,
      onAddRows: sheetAddRows,
      onDelete: (i) => {
        setSheetOpen(-1);
        delTrack(i);
      },
      onDup: (i) => dupTrack(i),
      openRow: sheetOpen,
      onToggle: (i) => setSheetOpen((o) => o === i ? -1 : i),
      renderDetail: (i) => {
        const t = f.tracks[i];
        return t ? /* @__PURE__ */ React.createElement(BatchSongCard, { rowMode: true, n: i + 1, t, upd: (patch) => updTrack(i, patch), canDel: f.tracks.length > 1, del: () => delTrack(i), dup: () => dupTrack(i), inboxKey, batchType: f.batch_type, hasPrev: i > 0, onCopyPrev: () => copyPrevRights(i), onApplyAll: () => applyRightsAll(i), anyOther: f.tracks.length > 1 }) : null;
      }
    }
  ) : (() => {
    const blocks = [];
    const seen = /* @__PURE__ */ new Set();
    f.tracks.forEach((t, i) => {
      if (!t.album) blocks.push({ i });
      else if (!seen.has(t.album)) {
        seen.add(t.album);
        blocks.push({ album: t.album });
      }
    });
    const isCol = (t, i) => closed[t._k] !== void 0 ? closed[t._k] : f.tracks.length > 6 && openIdx !== i;
    const firstRow = f.tracks.findIndex((x) => !x.album);
    const card1 = (t, i, inAlbum) => f.batch_type !== "song" ? (() => {
      const bp = { n: i + 1, t, upd: (patch) => updTrack(i, patch), canDel: f.tracks.length > 1, del: () => delTrack(i), dup: () => dupTrack(i), inboxKey, batchType: f.batch_type, inAlbum, hasPrev: i > 0, onCopyPrev: () => copyPrevRights(i), onApplyAll: () => applyRightsAll(i), anyOther: f.tracks.length > 1, onUngroup: inAlbum ? () => ungroup(i) : void 0 };
      if (layout === "table" && !inAlbum) {
        const rowOpen = closed[t._k] === false || closed[t._k] === void 0 && openIdx === i;
        return /* @__PURE__ */ React.createElement(BatchRow, { key: t._k || i, ...bp, first: i === firstRow, open: rowOpen, onToggle: () => setClosed((c) => ({ ...c, [t._k]: rowOpen })) }, /* @__PURE__ */ React.createElement(BatchSongCard, { ...bp, rowMode: true }));
      }
      return /* @__PURE__ */ React.createElement(BatchSongCard, { key: t._k || i, ...bp, collapsed: isCol(t, i), onOpen: () => openTrack(i), onCollapse: () => setClosed((c) => ({ ...c, [t._k]: true })) });
    })() : /* @__PURE__ */ React.createElement(TrackCard, { key: t._k || i, batchType: f.batch_type, collapsed: isCol(t, i), onOpen: () => openTrack(i), onCollapse: () => setClosed((c) => ({ ...c, [t._k]: true })), inAlbum, onGom: f.batch_type === "song" && !inAlbum ? () => gom(i) : void 0, gomHint: gomMsg.i === i ? gomMsg.text : "", onUngroup: inAlbum ? () => ungroup(i) : void 0, labelMatched, label: f.label, baseTitle: f.original_title, orig: { composer: f.original_composer, lyricist: f.original_lyricist, producer: f.original_producer, mixer: f.original_mixer }, inboxKey, n: i + 1, t, upd: (patch) => updTrack(i, patch), canDel: f.tracks.length > 1, del: () => delTrack(i), dup: () => dupTrack(i), hasPrev: i > 0, onCopyPrev: () => copyPrevRights(i), onApplyAll: () => applyRightsAll(i), anyOther: f.tracks.length > 1 });
    let an = 0;
    return blocks.map((b) => {
      if (b.i !== void 0) return card1(f.tracks[b.i], b.i, false);
      const al = (f.albums || []).find((x) => x.id === b.album);
      if (!al) return f.tracks.map((t, i) => t.album === b.album ? card1(t, i, false) : null);
      an += 1;
      const members = f.tracks.map((t, i) => ({ t, i })).filter((m) => m.t.album === al.id);
      return /* @__PURE__ */ React.createElement(AlbumBlock, { key: al.id, n: an, album: al, count: members.length, original: { title: f.original_title, artist: f.original_artist }, batchType: f.batch_type, inboxKey, open: !albClosed[al.id], onToggle: () => setAlbClosed((c) => ({ ...c, [al.id]: !c[al.id] })), upd: (patch) => updAlbum(al.id, patch), onAddSong: () => addToAlbum(al.id), onSplit: () => splitAlbum(al.id) }, members.map((m) => card1(m.t, m.i, true)));
    });
  })(), f.batch_type !== "song" && layout !== "sheet" && f.tracks.length < MAX_TRACKS && /* @__PURE__ */ React.createElement("div", { style: { border: `1px dashed ${OR}`, borderRadius: 12, padding: "10px 12px", margin: "10px 0", background: "#fffaf5" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14, marginBottom: 6 } }, L("Th\xEAm s\u1EA3n ph\u1EA9m:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, [["Single", L("Single \u2014 1 b\xE0i")], ["EP", L("EP \u2014 nhi\u1EC1u b\xE0i")], ["Album", L("Album \u2014 nhi\u1EC1u b\xE0i")]].map(([k, lab]) => /* @__PURE__ */ React.createElement("button", { key: k, type: "button", onClick: () => addProduct(k), style: { padding: "9px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "+ ", lab))), /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 6 } }, L("Single: m\u1ED9t b\xE0i g\u1ED1c + b\u1EA3n ph\xE1i sinh c\u1EE7a n\xF3. EP / Album: m\u1ED9t kh\u1ED1i chung (t\xEAn, artwork, ng\xE0y gi\u1EDD) v\xE0 c\xE1c b\xE0i b\xEAn trong, m\u1ED7i b\xE0i c\xF3 b\xE0i g\u1ED1c ri\xEAng."))), f.batch_type === "song" && f.tracks.length < MAX_TRACKS && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    addVersion("");
    setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length);
  }, style: { padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("+ Th\xEAm b\u1EA3n ph\xE1i sinh")), /* @__PURE__ */ React.createElement(Field, { label: L("Ghi ch\xFA chung") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 70, resize: "vertical" }, value: f.note, maxLength: 3e3, onChange: (e) => set("note", e.target.value) })))), /* @__PURE__ */ React.createElement(TermsBlock, null), /* @__PURE__ */ React.createElement("div", { id: "ps-ticks" }, /* @__PURE__ */ React.createElement("label", { style: tick }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: f.original_released, onChange: (e) => set("original_released", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, f.batch_type === "kho_nhac" ? L("T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn s\u1EBD \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc c\xE1c b\u1EA3n ph\xE1i sinh.") : L("T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh."))), /* @__PURE__ */ React.createElement("label", { style: tick }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: f.own_rights, onChange: (e) => set("own_rights", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, L("T\xF4i cam k\u1EBFt l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh n\xE0y, v\xE0 ch\u1ECBu tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt v\u1EC1 th\xF4ng tin \u0111\xE3 khai."))), /* @__PURE__ */ React.createElement("label", { style: tick }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: f.agree_terms, onChange: (e) => set("agree_terms", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, L("T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi"), " ", /* @__PURE__ */ React.createElement("a", { href: "#terms-block", onClick: () => {
    const el = document.getElementById("terms-block");
    if (el) el.open = true;
  }, style: { color: OR_DK, textDecoration: "underline" } }, L("\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI")), " ", L("c\u1EE7a VIEENT.")))), errs.length > 0 && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14 } }, /* @__PURE__ */ React.createElement("b", { style: { color: "#b3261e" } }, L("Vui l\xF2ng ki\u1EC3m tra l\u1EA1i:")), /* @__PURE__ */ React.createElement("ul", { style: { margin: "6px 0 0", paddingLeft: 18 } }, errs.map((e, i) => /* @__PURE__ */ React.createElement("li", { key: i }, /* @__PURE__ */ React.createElement("a", { href: "#", onClick: (ev) => {
    ev.preventDefault();
    goErr(e, true);
  }, style: { color: "#b3261e", textDecoration: "underline" } }, e.error))))), srvErr && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14, color: "#b3261e" } }, srvErr), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy, onClick: submit, style: { width: "100%", padding: "14px", borderRadius: 12, border: "none", background: OR, color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 } }, busy ? L("\u0110ang g\u1EEDi\u2026") : L("G\u1EEDi cho VIEENT")), verPick && /* @__PURE__ */ React.createElement("div", { role: "dialog", "aria-modal": "true", "aria-label": L("Ch\u1ECDn lo\u1EA1i b\u1EA3n ph\xE1i sinh"), onClick: () => setVerPick(""), style: { position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { background: "#fff", borderRadius: 16, padding: "18px 16px", maxWidth: 420, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.35)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800 } }, L("Ch\u1ECDn lo\u1EA1i b\u1EA3n ph\xE1i sinh")), /* @__PURE__ */ React.createElement("div", { style: { ...hintS, margin: "4px 0 10px" } }, L("B\u1EA3n m\u1EDBi s\u1EBD \u0111\u01B0\u1EE3c th\xEAm b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 th\xF4ng tin chung.")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, VERSIONS.map((v) => {
    const c = f.tracks.filter((t) => (t.song || "main") === verPick && t.version === v).length;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: v,
        type: "button",
        onClick: () => {
          const sid = verPick;
          setVerPick("");
          addVersion(v, sid);
          setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length);
          setTimeout(() => {
            try {
              const els = document.querySelectorAll('[id^="ps-track-"]');
              els[els.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" });
            } catch (e) {
            }
          }, 120);
        },
        style: { padding: "12px 10px", borderRadius: 12, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#222", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }
      },
      v,
      c ? ` \xB7 ${c}` : ""
    );
  })), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setVerPick(""), style: { marginTop: 12, width: "100%", padding: 11, borderRadius: 10, border: "1px solid #ccc", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, L("Hu\u1EF7")))));
}
