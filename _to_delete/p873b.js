"use client";
import DateInput from "./DateInput";
import { DatePick, TimePick } from "./DateTimePick";
import { InfoPasteImport } from "./ReleaseInfoPaste";
import { LinkChips } from "./Linkify";
import { composerRule } from "./personName";
import { useState, useRef, useEffect } from "react";
import { resumableUpload, sessionStatus, cancelSession } from "./driveResumable";
import { previewSeconds, FILE_FIELDS, PROMO_FIELDS, DIRECTION_FIELDS, DESIGN_FIELDS, PROJECT_KINDS, SUPPORT_PACKAGES, MV_TYPES, isMediaKind, hasPackageKind, PLATFORMS, REQUIRED_PLATFORMS, deadlineCheck, isDeliverOnly } from "./releaseInfoForm";
import { infoBlocks } from "./releaseInfoDocs";
import { buildInfoPdf } from "./releaseInfoPdf";
import { L, LE } from "./i18n";
import { matchGenre } from "./releaseGenres";
export const OR = "#f26a0f", OR_DK = "#c2410c", BORDER = "#f5d9c3";
export const card = { background: "#fff", border: "1px solid #ececec", borderRadius: 24, padding: "22px 22px 24px", marginBottom: 18 };
export const inp = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #ddd", borderRadius: 10, fontSize: 15, background: "#fff", color: "#111", fontFamily: "inherit" };
const lab = { display: "block", fontWeight: 700, fontSize: 14, margin: "14px 0 5px", color: "#222" };
export const hintS = { fontWeight: 400, color: "#777", fontSize: 12.5 };
const optBox = (on) => ({ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px", background: "#fff", border: `1px solid ${on ? OR : BORDER}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 15, marginBottom: 8 });
export function isPastLocal(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return false;
  const n = /* @__PURE__ */ new Date();
  const t = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  return String(iso) < t;
}
export function Num({ n, title, sub, id }) {
  return /* @__PURE__ */ React.createElement("div", { id, style: { marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 40, height: 40, borderRadius: 20, background: "#fdeadd", color: OR_DK, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" } }, n), /* @__PURE__ */ React.createElement("h2", { style: { margin: 0, fontSize: 21 } }, title)), sub && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, margin: "6px 0 0 52px" } }, sub));
}
export function Field({ label, hint, children }) {
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { style: lab }, label, " ", hint && /* @__PURE__ */ React.createElement("span", { style: hintS }, hint)), children);
}
export const dlBtn = { display: "block", padding: "12px 14px", borderRadius: 12, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, textDecoration: "none", fontSize: 15 };
const mb = (n) => (n / 1048576).toFixed(1) + " MB";
const post = async (path, body) => {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ? LE(j.error) : `HTTP ${r.status}`);
  return j;
};
const gate = { n: 0, q: [] };
const acquire = () => new Promise((res) => {
  const go = () => {
    gate.n++;
    res();
  };
  if (gate.n < 2) go();
  else gate.q.push(go);
});
const release = () => {
  gate.n--;
  const nx = gate.q.shift();
  if (nx) nx();
};
const SESS_DAYS = 6;
const sessKey = (who, field, f) => `ri-up:${who}:${field}:${f.name}:${f.size}:${f.lastModified}`;
const lsGet = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || "null");
    return v && Date.now() - v.at < SESS_DAYS * 864e5 ? v : null;
  } catch {
    return null;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
  }
};
const lsDel = (k) => {
  try {
    localStorage.removeItem(k);
  } catch {
  }
};
export function FileSlot({ demo = false, token, inboxKey, field, label, hint, value, onChange, inlineExtra = null, accept = "", noLink = false, domId = "" }) {
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [note, setNote] = useState("");
  const [info, setInfo] = useState("");
  const isArt = field === "files.artwork";
  const [thumb, setThumb] = useState("");
  const [thumbBad, setThumbBad] = useState(false);
  useEffect(() => () => {
    if (thumb) URL.revokeObjectURL(thumb);
  }, [thumb]);
  useEffect(() => {
    setThumbBad(false);
  }, [value]);
  const remoteThumb = isArt && !thumb && token && /^https?:\/\/(drive|docs)\.google\.com\//i.test(String(value || "")) && !thumbBad ? `/api/release-info/thumb?token=${encodeURIComponent(token)}&v=${encodeURIComponent(String(value).slice(-40))}` : "";
  const shown = thumb || remoteThumb;
  const ctl = useRef(null);
  useEffect(() => {
    if (!busy) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);
  useEffect(() => () => {
    ctl.current?.abort();
  }, []);
  function cancel() {
    ctl.current?.abort();
  }
  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    const ac = new AbortController();
    ctl.current = ac;
    setBusy(true);
    setPct(0);
    setNote("");
    setInfo(L("\u0110ang ch\u1EDD t\u1EDBi l\u01B0\u1EE3t\u2026"));
    const api = token ? "/api/release-info/upload" : "/api/release-info/inbox";
    const who = token ? { token } : { inboxKey, ...demo ? { demo: true } : {} };
    if (isArt && /^image\//.test(file.type || "") && file.size < 60 * 1048576) setThumb(URL.createObjectURL(file));
    else if (isArt) setThumb("");
    const key = sessKey(token ? token.slice(-24) : inboxKey, field, file);
    let held = false, sess = null;
    try {
      await acquire();
      held = true;
      if (ac.signal.aborted) throw Object.assign(new Error(L("\u0110\xE3 hu\u1EF7")), { name: "AbortError" });
      let startAt = 0, fileId = null, done = false;
      sess = lsGet(key);
      if (sess) {
        const st = await sessionStatus(sess.uploadUrl, file.size, ac.signal);
        if (st?.done) {
          fileId = st.id;
          done = true;
        } else if (st && !st.expired && st.next != null) startAt = st.next;
        else if (!st || st.expired) {
          if (st?.expired) {
            sess = null;
            lsDel(key);
          } else startAt = 0;
        }
      }
      if (!sess) {
        const init = await post(api, { ...who, action: "init", field, filename: file.name, mimeType: file.type || "application/octet-stream", size: file.size });
        sess = { uploadUrl: init.uploadUrl, name: init.name, at: Date.now() };
        lsSet(key, sess);
        startAt = 0;
      }
      const onProgress = (r) => {
        setPct(Math.round(r * 100));
        setInfo(`${mb(r * file.size)} / ${mb(file.size)}`);
      };
      if (startAt > 0) {
        setNote(L("Ti\u1EBFp t\u1EE5c t\u1EEB {0}\u2026", mb(startAt)));
        onProgress(startAt / file.size);
      }
      if (!done) {
        try {
          const r = await resumableUpload({ file, uploadUrl: sess.uploadUrl, startAt, signal: ac.signal, onProgress });
          fileId = r.id;
        } catch (err) {
          if (err.code === "expired") {
            lsDel(key);
            const init = await post(api, { ...who, action: "init", field, filename: file.name, mimeType: file.type || "application/octet-stream", size: file.size });
            sess = { uploadUrl: init.uploadUrl, name: init.name, at: Date.now() };
            lsSet(key, sess);
            const r = await resumableUpload({ file, uploadUrl: sess.uploadUrl, startAt: 0, signal: ac.signal, onProgress });
            fileId = r.id;
          } else if (err.maybeDone) {
            fileId = null;
          } else throw err;
        }
      }
      setInfo(L("\u0110ang x\xE1c nh\u1EADn\u2026"));
      const fin = await post(api, { ...who, action: "finalize", field, name: sess.name, size: file.size, fileId });
      lsDel(key);
      onChange(fin.file.url);
      setNote(L("\u2713 \u0110\xE3 t\u1EA3i l\xEAn: {0} ({1})", file.name, mb(file.size)));
    } catch (err) {
      if (err.name === "AbortError") {
        if (sess?.uploadUrl) cancelSession(sess.uploadUrl);
        lsDel(key);
        setNote(L("\u0110\xE3 hu\u1EF7 t\u1EA3i l\xEAn."));
      } else if (err.code === "cors") {
        setNote(L("\u26A0\uFE0F Tr\xECnh duy\u1EC7t/m\u1EA1ng n\xE0y kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive. H\xE3y th\u1EED m\u1EA1ng kh\xE1c ho\u1EB7c d\xE1n link (Drive/WeTransfer) v\xE0o \xF4 b\xEAn tr\xEAn."));
      } else {
        setNote("\u26A0\uFE0F " + (err.message || L("Kh\xF4ng t\u1EA3i l\xEAn \u0111\u01B0\u1EE3c")) + L(" \u2014 b\u1EA5m T\u1EA3i l\xEAn v\xE0 ch\u1ECDn l\u1EA1i \u0110\xDANG file n\xE0y \u0111\u1EC3 ti\u1EBFp t\u1EE5c t\u1EEB ch\u1ED7 \u0111\xE3 g\u1EEDi, ho\u1EB7c d\xE1n link thay th\u1EBF."));
      }
    }
    if (held) release();
    setBusy(false);
    setInfo("");
  }
  return /* @__PURE__ */ React.createElement(Field, { label, hint: hint ? `(${hint})` : "" }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, !noLink && /* @__PURE__ */ React.createElement("div", { className: "fs-wrap", style: { position: "relative", flex: "1 1 220px", display: "flex", flexDirection: "column", minWidth: 0 } }, inlineExtra && /* @__PURE__ */ React.createElement("style", null, `@media (max-width: 560px) { .fs-sw { position: static !important; transform: none !important; align-self: flex-start; margin: 0 0 6px !important; } .fs-wrap .fs-in { padding-right: 12px !important; } }`), inlineExtra && /* @__PURE__ */ React.createElement("div", { className: "fs-sw", style: { position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", zIndex: 1 } }, inlineExtra), /* @__PURE__ */ React.createElement("input", { id: domId || "fld-" + field, className: "fs-in", style: { ...inp, width: "100%", paddingRight: inlineExtra ? 142 : 12 }, placeholder: L("Th\xEAm link ho\u1EB7c b\u1EA5m T\u1EA3i l\xEAn / Add a link or press Upload"), value: value || "", onChange: (e) => onChange(e.target.value) })), (token || inboxKey) && (busy ? /* @__PURE__ */ React.createElement("button", { type: "button", onClick: cancel, style: { flex: "0 0 auto", padding: "11px 14px", borderRadius: 10, border: "1px solid #c33", color: "#a01818", fontWeight: 800, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", background: "#fff" } }, L("\u2715 Hu\u1EF7 ("), pct, "%)") : /* @__PURE__ */ React.createElement("label", { style: { flex: "0 0 auto", padding: "11px 14px", borderRadius: 10, border: `1px solid ${OR}`, color: OR_DK, fontWeight: 800, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", background: "#fff" } }, L("\u2B06 T\u1EA3i l\xEAn"), /* @__PURE__ */ React.createElement("input", { type: "file", accept: accept || void 0, style: { display: "none" }, onChange: pick })))), isArt && shown && /* @__PURE__ */ React.createElement("img", { src: shown, alt: "Artwork", onError: () => {
    if (!thumb) setThumbBad(true);
  }, style: { display: "block", width: 120, height: 120, objectFit: "cover", borderRadius: 14, border: "1px solid #ddd", marginTop: 8, background: "#f4f4f4" } }), busy && /* @__PURE__ */ React.createElement("div", { style: { height: 6, background: "#eee", borderRadius: 3, marginTop: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { width: pct + "%", height: 6, background: OR, borderRadius: 3 } })), busy && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 4 } }, info, " ", L("\xB7 \u0110\u1EEBng \u0111\xF3ng trang cho t\u1EDBi khi xong. M\u1EA5t m\u1EA1ng th\xEC t\u1EF1 th\u1EED l\u1EA1i.")), note && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 4, color: note.startsWith("\u26A0\uFE0F") ? "#a01818" : "#17652f" } }, note), /^(files|promo|design)\./.test(field) && /^https?:\/\/\S+$/i.test(String(value || "").trim()) && !note.startsWith("\u2713") && !busy && (/^https?:\/\/(drive|docs)\.google\.com\//i.test(String(value).trim()) ? /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 4 } }, L('\u2139\uFE0F Nh\u1EDB m\u1EDF quy\u1EC1n "Anyone with the link" \u0111\u1EC3 VIEENT sao ch\xE9p \u0111\u01B0\u1EE3c. N\u1EBFu ch\u01B0a m\u1EDF, VIEENT s\u1EBD li\xEAn h\u1EC7 l\u1EA1i \u2014 b\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.')) : /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 4 } }, L("\u2139\uFE0F Link ngo\xE0i Google Drive: VIEENT c\xF3 th\u1EC3 ph\u1EA3i t\u1EA3i tay. N\u1EBFu \u0111\u01B0\u1EE3c, h\xE3y d\xF9ng n\xFAt T\u1EA3i l\xEAn ho\u1EB7c link Google Drive (Anyone with the link). B\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng."))));
}
const PL_LOGO = { spotify: "/brand/platform-icons/pf-spotify.png", apple: "/brand/platform-icons/pf-apple.png", zing: "/brand/platform-icons/pf-zing.png", nct: "/brand/platform-icons/pf-nct.png", tiktok: "/brand/platform-icons/pf-tiktok.png", facebook: "/brand/platform-icons/pf-facebook.png", instagram: "/brand/platform-icons/pf-instagram.png", youtube: "/brand/platform-icons/pf-youtube.png" };
const PlatformBadge = ({ k, size = 34 }) => {
  const name = PLATFORMS.find((x) => x.key === k)?.label || k;
  return /* @__PURE__ */ React.createElement("img", { src: PL_LOGO[k] || "", alt: name, title: name, width: size, height: size, style: { flex: "none", width: size, height: size, objectFit: "contain", borderRadius: size * 0.22, display: "block" } });
};
function ProfilePicker({ f, set }) {
  const rows = Array.isArray(f.profiles) ? f.profiles : [];
  const upd = (i, url) => set("profiles", rows.map((r, x) => x === i ? { ...r, url } : r));
  const add = (p) => set("profiles", [...rows, { p, url: "" }].slice(0, 16));
  const del = (i) => set("profiles", rows.filter((_, x) => x !== i));
  const miss = (k) => !f.profile_returning && !rows.some((r) => r.p === k && String(r.url || "").trim());
  return /* @__PURE__ */ React.createElement(Field, { label: L("Link profile ngh\u1EC7 s\u0129 tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1"), hint: L("(n\u1EBFu l\u1EA7n \u0111\u1EA7u ph\xE1t h\xE0nh v\u1EDBi VIEENT \u2014 b\u1EAFt bu\u1ED9c Spotify v\xE0 Apple Music. Ch\u01B0a c\xF3 profile? G\xF5 NEW \u0111\u1EC3 VIEENT t\u1EA1o gi\xFAp)") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", margin: "2px 0 10px" } }, PLATFORMS.map((x) => /* @__PURE__ */ React.createElement("button", { key: x.key, type: "button", onClick: () => add(x.key), title: L("Th\xEAm {0}", x.label), "aria-label": L("Th\xEAm {0}", x.label), style: { border: "1px dashed #bbb", background: "#fff", borderRadius: 22, padding: 3, cursor: "pointer", minHeight: 0 } }, /* @__PURE__ */ React.createElement(PlatformBadge, { k: x.key })))), rows.map((r, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 } }, /* @__PURE__ */ React.createElement(PlatformBadge, { k: r.p }), /* @__PURE__ */ React.createElement("input", { id: `fld-profile-${r.p}-${rows.slice(0, i).filter((x) => x.p === r.p).length}`, style: { ...inp, flex: "1 1 auto", width: "auto", borderColor: REQUIRED_PLATFORMS.includes(r.p) && miss(r.p) ? "#e8a0a0" : "#ddd" }, placeholder: `Link ${PLATFORMS.find((x) => x.key === r.p)?.label || ""}${REQUIRED_PLATFORMS.includes(r.p) && !f.profile_returning ? " *" : ""}`, value: r.url || "", onChange: (e) => upd(i, e.target.value), inputMode: "url" }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => del(i), "aria-label": L("Xo\xE1 d\xF2ng"), style: { flex: "0 0 auto", width: 40, height: 40, borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", color: "#a01818", fontWeight: 800 } }, "\u2715"))), !f.profile_returning && REQUIRED_PLATFORMS.filter((k) => !rows.some((r) => r.p === k)).map((k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { ...hintS, marginTop: 6, color: "#a01818" } }, L("Thi\u1EBFu"), " ", PLATFORMS.find((x) => x.key === k).label, " ", L("\u2014 b\u1EA5m bi\u1EC3u t\u01B0\u1EE3ng \u1EDF tr\xEAn \u0111\u1EC3 th\xEAm."))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", marginTop: 10, cursor: "pointer", fontSize: 14, fontWeight: 600 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!f.profile_returning, onChange: (e) => set("profile_returning", e.target.checked), style: { width: 20, height: 20, accentColor: OR, flex: "none", marginTop: 1 } }), /* @__PURE__ */ React.createElement("span", null, L("Ngh\u1EC7 s\u0129 \u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y \u2014 kh\xF4ng b\u1EAFt bu\u1ED9c \u0111i\u1EC1n l\u1EA1i (v\u1EABn c\xF3 th\u1EC3 th\xEAm / \u0111\u1ED5i link)."))));
}
export const EMPTY = { ai_tagging: null, note: "", sender_name: "", sender_role: "", audio_kind: "final", artwork_kind: "final", song_title: "", performer: "", composer: "", producer: "", mixer: "", lyricist: "", genres: ["", ""], featuring: "", profiles: [{ p: "spotify", url: "" }, { p: "apple", url: "" }], profile_returning: false, project_kind: "", release_date: "", release_time: "", preview_time: "", preview_extra: [], tiktok_demo_date: "", demo_links: [], lyrics: "", profile_links: "", files: {}, promo: {}, design: {}, direction: {}, contact_email: "", label: "", release_type: "", tracks: [{ title: "" }, { title: "" }], deliver_only: false, late_ack: false, support_package: "" };
export const INFO_MOBILE_CSS = `
  html, body { overflow-x: hidden; }
  .rf-shell, .rf-shell * { box-sizing: border-box; min-width: 0; }
  .rf-shell { overflow-wrap: anywhere; -webkit-text-size-adjust: 100%; }
  .rf-shell input, .rf-shell textarea, .rf-shell select, .rf-shell button { max-width: 100%; font-size: 16px; }
  @media (max-width: 560px) {
    .rf-shell { padding: 12px 10px 40px !important; }
    .rf-shell h1 { font-size: 25px !important; line-height: 1.2 !important; }
    .rf-shell h2 { font-size: 18px !important; }
    .rf-shell div[style*="border-radius: 24px"] { padding: 16px 14px 18px !important; border-radius: 18px !important; }
    .rf-shell div[style*="flex: 1 1 200px"], .rf-shell div[style*="flex: 1 1 160px"], .rf-shell select { flex: 1 1 100% !important; }
    .rf-shell input[type="date"], .rf-shell input[data-date], .rf-shell input[type="time"] { min-height: 44px; }
    .rf-shell button, .rf-shell label[style*="cursor"] { min-height: 44px; }
    .rf-shell a[style*="border: 1px solid"] { padding: 14px !important; }
  }
`;
export async function makeInfoDocs(token, answers) {
  try {
    const pdf = await buildInfoPdf(infoBlocks(answers));
    const pdfUrl = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
    let bin = "";
    for (let i = 0; i < pdf.length; i += 32768) bin += String.fromCharCode.apply(null, pdf.subarray(i, i + 32768));
    let res = null;
    try {
      res = await post("/api/release-info/docs", { token, pdfBase64: btoa(bin) });
    } catch (e) {
      res = { ok: false, errors: { all: e.message } };
    }
    return { status: "ready", pdfUrl, docs: res.docs || null, msg: res.ok ? "" : L("Ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c \u0111\u1EE7 file v\xE0o Drive (") + Object.values(res.errors || {}).join("; ") + L("). B\u1EA1n v\u1EABn t\u1EA3i \u0111\u01B0\u1EE3c file b\xEAn d\u01B0\u1EDBi.") };
  } catch (e) {
    return { status: "ready", pdfUrl: "", docs: null, msg: LE("Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c PDF: ") + (e.message || e) };
  }
}
export function InfoDocsPanel({ token, out }) {
  return /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "18px 20px", textAlign: "left" } }, /* @__PURE__ */ React.createElement("b", null, L("T\xE0i li\u1EC7u ph\xE1t h\xE0nh")), out.status === "working" && /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0" } }, L("\u0110ang t\u1EA1o PDF v\xE0 file Word, v\xE0 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m\u2026")), out.status === "ready" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 10 } }, out.pdfUrl && /* @__PURE__ */ React.createElement("a", { href: out.pdfUrl, download: "thong-tin-phat-hanh.pdf", style: dlBtn }, L("\u2B07 T\u1EA3i PDF \u2014 Th\xF4ng tin ph\xE1t h\xE0nh")), /* @__PURE__ */ React.createElement("a", { href: `/api/release-info/docs?token=${encodeURIComponent(token)}&kind=info`, style: dlBtn }, L("\u2B07 T\u1EA3i file Word \u2014 Th\xF4ng tin ph\xE1t h\xE0nh (.docx)")), /* @__PURE__ */ React.createElement("a", { href: `/api/release-info/docs?token=${encodeURIComponent(token)}&kind=metadata`, style: dlBtn }, L("\u2B07 T\u1EA3i file Word \u2014 Metadata (Lyrics) (.docx)")), out.docs && !out.msg && /* @__PURE__ */ React.createElement("div", { style: hintS }, L("\u2713 \u0110\xE3 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (Data).")), out.msg && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, color: "#a01818" } }, out.msg)));
}
export function productPatch(product, cur, genreOpts) {
  if (!product || typeof product !== "object") return cur;
  const next = { ...cur };
  const blank = (v) => !String(v == null ? "" : v).trim();
  for (const k of ["label", "producer", "mixer", "lyricist", "featuring", "release_time"]) if (blank(next[k]) && !blank(product[k])) next[k] = String(product[k]);
  if (blank(next.release_type) && !blank(product.release_type)) next.release_type = product.release_type;
  if (!blank(product.genre) && (next.genres || []).every(blank)) {
    const fold = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const opts = (genreOpts && genreOpts.length ? genreOpts : []).map((o) => typeof o === "string" ? o : o.value);
    const hit = opts.find((o) => fold(o) === fold(product.genre));
    if (hit) next.genres = [hit, ...(next.genres || ["", ""]).slice(1)];
  }
  const isMulti = next.release_type === "EP" || next.release_type === "Album";
  if (isMulti && Array.isArray(product.tracks) && product.tracks.length && (next.tracks || []).every((t) => blank(t?.title))) next.tracks = product.tracks.map((title) => ({ title }));
  return next;
}
export function prefillInfo(j) {
  const a = j.saved?.answers || {};
  const g = Array.isArray(a.genres) ? [...a.genres, "", ""].slice(0, 2) : ["", ""];
  return {
    ...EMPTY,
    ...a,
    tracks: Array.isArray(a.tracks) && a.tracks.length ? a.tracks.map((t) => typeof t === "string" ? { title: t } : t) : [{ title: "" }, { title: "" }],
    genres: g,
    profiles: Array.isArray(a.profiles) && a.profiles.length ? a.profiles : EMPTY.profiles,
    files: a.files || {},
    promo: a.promo || {},
    design: a.design || {},
    direction: a.direction || {},
    song_title: a.song_title ?? j.release.title,
    performer: a.performer ?? j.release.performer,
    composer: a.composer ?? j.release.composer,
    release_date: a.release_date ?? j.release.release_date ?? ""
  };
}
export const infoSectionCount = (f) => 3 + (isMediaKind(f.project_kind) ? 2 : 0) + (f.project_kind === "pitching" ? 1 : 0) + (f.project_kind === "urgent" ? 1 : 0);
export function TracksDetail({ f, setF, n = 2 }) {
  const upT = (i, patch) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, ...patch } : x) }));
  if (!(f.release_type === "EP" || f.release_type === "Album")) return null;
  return /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-tracks", n, title: L("Chi ti\u1EBFt t\u1EEBng track ({0})", f.release_type), sub: L("Kh\xF4ng b\u1EAFt bu\u1ED9c. \u0110\u1EC3 tr\u1ED1ng = gi\u1ED1ng th\xF4ng tin chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF.") }), (f.tracks || []).map((t, i) => /* @__PURE__ */ React.createElement("details", { key: i, style: { border: "1px solid #ececec", borderRadius: 12, padding: "10px 12px", marginTop: 10, background: "#fff" } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", fontWeight: 700 } }, i + 1, ". ", t.title || `Track ${i + 1}`), /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t.performer ?? f.performer ?? "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, performer: e.target.value } : x) })) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist") }, /* @__PURE__ */ React.createElement("input", { style: inp, placeholder: f.featuring || "", value: t.featuring || "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, featuring: e.target.value } : x) })) })), /* @__PURE__ */ React.createElement(Field, { label: /* @__PURE__ */ React.createElement(React.Fragment, null, L("Preview Time (gi\xE2y)"), /* @__PURE__ */ React.createElement(InfoTip, { text: L("Nh\u1EADp s\u1ED1 gi\xE2y (vd 75) ho\u1EB7c d\u1EA1ng ph\xFAt:gi\xE2y (vd 1:15 ho\u1EB7c 01:15) \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED5i sang gi\xE2y khi b\u1EA1n b\u1EA5m ra ngo\xE0i \xF4.") })), hint: L("(\u0111o\u1EA1n nh\u1EA1c TikTok 60s b\u1EAFt \u0111\u1EA7u t\u1EEB gi\xE2y th\u1EE9\u2026)") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("input", { style: inp, inputMode: "text", placeholder: L("vd 65 ho\u1EB7c 1:05"), onBlur: (e) => {
    const v = previewSeconds(e.target.value);
    if (v !== e.target.value) upT(i, { preview_time: v });
  }, value: t.preview_time || "", onChange: (e) => upT(i, { preview_time: e.target.value }) }), (t.preview_extra || []).length < 4 && /* @__PURE__ */ React.createElement("button", { type: "button", title: L("Th\xEAm Preview Time"), "aria-label": L("Th\xEAm Preview Time"), onClick: () => upT(i, { preview_extra: [...t.preview_extra || [], ""] }), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontSize: 24, fontWeight: 700, lineHeight: 1, cursor: "pointer" } }, "+")), (t.preview_extra || []).length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8, marginTop: 8 } }, (t.preview_extra || []).map((v, xi) => /* @__PURE__ */ React.createElement("div", { key: xi, style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { style: inp, inputMode: "text", placeholder: `Preview Time ${xi + 2} (vd 1:05)`, value: v, onBlur: (e) => {
    const pv = previewSeconds(e.target.value);
    if (pv !== e.target.value) upT(i, { preview_extra: t.preview_extra.map((y, yi) => yi === xi ? pv : y) });
  }, onChange: (e) => upT(i, { preview_extra: t.preview_extra.map((y, yi) => yi === xi ? e.target.value : y) }) }), /* @__PURE__ */ React.createElement("button", { type: "button", title: "Xo\xE1", "aria-label": L("Xo\xE1 Preview Time"), onClick: () => upT(i, { preview_extra: t.preview_extra.filter((_, yi) => yi !== xi) }), style: { flex: "0 0 auto", width: 36, borderRadius: 10, border: "1px solid #ddd", background: "#fff", color: "#a01818", fontSize: 18, cursor: "pointer" } }, "\xD7"))))), [["composer", L("S\xE1ng t\xE1c / Composer")], ["lyricist", L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist")], ["producer", L("Nh\xE0 s\u1EA3n xu\u1EA5t / Producer")], ["mixer", L("Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer")]].map(([k, lb]) => /* @__PURE__ */ React.createElement(Field, { key: k, label: lb }, /* @__PURE__ */ React.createElement("input", { style: inp, value: t[k] || "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, [k]: e.target.value } : x) })) }))), /* @__PURE__ */ React.createElement(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 110, resize: "vertical" }, value: t.lyrics || "", onChange: (e) => setF((o) => ({ ...o, tracks: o.tracks.map((x, xi) => xi === i ? { ...x, lyrics: e.target.value } : x) })) }), /* @__PURE__ */ React.createElement(LinkChips, { text: t.lyrics })))));
}
export function InfoTip({ text }) {
  const [on, setOn] = useState(false);
  return /* @__PURE__ */ React.createElement("span", { style: { position: "relative", display: "inline-block", marginLeft: 6, verticalAlign: "text-bottom", lineHeight: 1 } }, /* @__PURE__ */ React.createElement("button", { type: "button", title: text, "aria-label": L("Gi\u1EA3i th\xEDch"), onClick: () => setOn((v) => !v), onBlur: () => setOn(false), style: { width: 17, height: 17, minHeight: 0, borderRadius: 9, border: `1px solid ${OR}`, background: on ? OR : "#fff", color: on ? "#fff" : OR_DK, fontWeight: 800, fontSize: 11, cursor: "pointer", padding: 0, lineHeight: "15px" } }, "i"), on && /* @__PURE__ */ React.createElement("span", { role: "tooltip", style: { position: "absolute", zIndex: 5, left: 0, top: 28, width: 260, maxWidth: "70vw", background: "#222", color: "#fff", fontSize: 13, lineHeight: 1.45, fontWeight: 500, borderRadius: 10, padding: "9px 12px", boxShadow: "0 4px 14px rgba(0,0,0,.25)" } }, text));
}
const isUrlOnly = (v) => /^https?:\/\/\S+$/i.test(String(v || "").trim());
export const LYRICS_ACCEPT = ".docx,.doc,.pdf,.txt,.rtf,.odt,.md";
export function LyricsField({ value, onChange, token = "", inboxKey = "" }) {
  const upload = token || inboxKey;
  return /* @__PURE__ */ React.createElement(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics"), hint: L("(d\xE1n link Drive / Docs ch\u1EE9a l\u1EDDi, ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t / paste a link or the full lyrics)") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: isUrlOnly(value) ? 64 : 180, resize: "vertical" }, value: value || "", onChange: (e) => onChange(e.target.value), placeholder: L("\u0110i\u1EC1n link lyric ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t \u1EDF \u0111\xE2y") }), isUrlOnly(value) && /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 4, color: "#17652f" } }, L("\u2713 \u0110ang d\xF9ng link l\u1EDDi b\xE0i h\xE1t.")), /* @__PURE__ */ React.createElement(LinkChips, { text: value }), upload && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement(
    FileSlot,
    {
      noLink: true,
      token,
      inboxKey,
      field: "files.lyrics",
      accept: LYRICS_ACCEPT,
      label: L("Ho\u1EB7c t\u1EA3i l\xEAn file l\u1EDDi b\xE0i h\xE1t"),
      hint: L("Word / PDF / v\u0103n b\u1EA3n \u2014 .docx, .pdf, .txt"),
      value: "",
      onChange: (url) => {
        const cur = String(value || "").trim();
        if (cur && !isUrlOnly(cur) && !window.confirm(L("\xD4 l\u1EDDi b\xE0i h\xE1t \u0111ang c\xF3 n\u1ED9i dung. Thay b\u1EB1ng link file v\u1EEBa t\u1EA3i l\xEAn?"))) return;
        onChange(url);
      }
    }
  )));
}
export function AiTaggingBlock({ f, setF, onReenter, onPolicy }) {
  const t = f.ai_tagging || { level: "", parts: { song: false, beat: false, vocal: false }, events: [] };
  const parts = t.parts || {};
  const isAll = t.level === "all" || t.level === "some" && parts.song && parts.beat && parts.vocal;
  const put = (patch, ev) => setF((o) => {
    const cur = o.ai_tagging || { level: "", parts: { song: false, beat: false, vocal: false }, events: [] };
    const evs = [...cur.events || [], ...ev ? [{ ev, at: (/* @__PURE__ */ new Date()).toISOString() }] : []].slice(-30);
    return { ...o, ai_tagging: { ...cur, ...patch, events: evs } };
  });
  const opt = (value, text) => /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 12px", border: `1px solid ${t.level === value ? OR : "#e5e5e5"}`, background: t.level === value ? "#fff7f0" : "#fff", borderRadius: 10, cursor: "pointer", marginTop: 8 } }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "ai-tag-level", checked: t.level === value, onChange: () => put({ level: value }, "choose_" + value), style: { width: 20, height: 20, marginTop: 1, accentColor: OR, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14.5, lineHeight: 1.4 } }, text));
  const sub = (key, text, who) => /* @__PURE__ */ React.createElement("label", { key, style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!parts[key], onChange: (e) => put({ parts: { ...parts, [key]: e.target.checked } }, e.target.checked ? "tick_" + key : null), style: { width: 20, height: 20, marginTop: 1, accentColor: OR, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, lineHeight: 1.4 } }, text, /* @__PURE__ */ React.createElement("span", { style: { display: "block", color: "#777", fontSize: 12.5 } }, who)));
  return /* @__PURE__ */ React.createElement("div", { id: "e-ai-tag", style: { marginTop: 14, borderRadius: 10 } }, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, "AI Tagging ", /* @__PURE__ */ React.createElement("span", { style: { color: "#d12a1c" } }, "*")), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", fontSize: 13, color: "#555", lineHeight: 1.45 } }, L("Cho bi\u1EBFt AI c\xF3 \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\xE1ng k\u1EC3 trong s\u1EA3n ph\u1EA9m n\xE0y hay kh\xF4ng. C\xE1c c\u1EDD n\xE0y \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi c\xE1c DSP g\u1EAFn nh\xE3n n\u1ED9i dung AI \u1EDF c\u1EA5p s\u1EA3n ph\u1EA9m.")), opt("none", L("Kh\xF4ng s\u1EED d\u1EE5ng AI \u0111\u1EC3 t\u1EA1o ra s\u1EA3n ph\u1EA9m n\xE0y")), opt("some", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ED9t s\u1ED1 ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y")), t.level === "some" && !isAll && /* @__PURE__ */ React.createElement("div", { style: { margin: "4px 0 0 30px", borderLeft: `3px solid ${BORDER}`, paddingLeft: 8 } }, sub("song", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 s\xE1ng t\xE1c b\xE0i h\xE1t (l\u1EDDi v\xE0 nh\u1EA1c)"), L("Li\xEAn quan: Nh\u1EA1c s\u0129 (Composer) + T\xE1c gi\u1EA3 l\u1EDDi (Lyricist)")), sub("beat", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o beat c\u1EE7a b\u1EA3n thu (audio)"), L("Li\xEAn quan: Producer + Mixer")), sub("vocal", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o vocal c\u1EE7a b\u1EA3n thu (audio)"), L("Li\xEAn quan: Ngh\u1EC7 s\u0129 ch\xEDnh + Featuring"))), opt("all", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ECDi ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y")), isAll && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { marginTop: 10, padding: "12px 14px", border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12 } }, /* @__PURE__ */ React.createElement("b", { style: { color: "#b3261e", fontSize: 14.5 } }, "\u26A0\uFE0F ", L("VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n (100%) b\u1EB1ng AI.")), /* @__PURE__ */ React.createElement("p", { style: { margin: "6px 0 10px", fontSize: 14, lineHeight: 1.45 } }, L("B\u1EA1n c\xF3 mu\u1ED1n t\u1EA1o s\u1EA3n ph\u1EA9m c\xF3 vocal ng\u01B0\u1EDDi th\u1EADt, ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng kh\xF4ng?")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    put({ level: "", parts: { song: false, beat: false, vocal: false } }, "reenter_human");
    if (onReenter) onReenter();
  }, style: { padding: "10px 14px", borderRadius: 10, border: "none", background: OR, color: "#fff", fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("C\xF3, t\xF4i s\u1EBD nh\u1EADp l\u1EA1i th\xF4ng tin")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    put({ level: "", parts: { song: false, beat: false, vocal: false } }, "decline_human");
    if (onPolicy) onPolicy();
  }, style: { padding: "10px 14px", borderRadius: 10, border: "1px solid #ccc", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, L("Kh\xF4ng")))));
}
function MvTypeRow({ value, onChange }) {
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "-4px 0 10px" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, fontWeight: 700 } }, L("Lo\u1EA1i MV"), ":"), /* @__PURE__ */ React.createElement("div", { role: "radiogroup", "aria-label": L("Lo\u1EA1i MV"), style: { display: "flex", border: `1px solid ${OR}`, borderRadius: 999, overflow: "hidden", background: "#fff" } }, MV_TYPES.map((k) => /* @__PURE__ */ React.createElement("button", { key: k, type: "button", role: "radio", "aria-checked": value === k, onClick: () => onChange(value === k ? "" : k), style: { border: "none", cursor: "pointer", padding: "5px 12px", minHeight: 0, fontWeight: 800, fontSize: 12.5, fontFamily: "inherit", background: value === k ? OR : "#fff", color: value === k ? "#fff" : OR_DK, whiteSpace: "nowrap" } }, k))), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, opacity: 0.7 } }, L("kh\xF4ng b\u1EAFt bu\u1ED9c")));
}
const KIND_KEYS = { audio: "audio_kind", artwork: "artwork_kind" };
function KindSwitch({ label, value, onChange }) {
  const cur = value === "demo" ? "demo" : "final";
  return /* @__PURE__ */ React.createElement("div", { role: "radiogroup", "aria-label": L("Lo\u1EA1i {0}", label), style: { display: "flex", border: `1px solid ${OR}`, borderRadius: 999, overflow: "hidden", background: "#fff" } }, [["demo", "Demo"], ["final", L("Ch\xEDnh th\u1EE9c")]].map(([k, lb]) => /* @__PURE__ */ React.createElement("button", { key: k, type: "button", role: "radio", "aria-checked": cur === k, onClick: () => onChange(k), style: { border: "none", cursor: "pointer", padding: "5px 10px", minHeight: 0, fontWeight: 800, fontSize: 12.5, fontFamily: "inherit", background: cur === k ? OR : "#fff", color: cur === k ? "#fff" : OR_DK, whiteSpace: "nowrap" } }, lb)));
}
export function ReleaseInfoSections({ token, inboxKey = "", f, setF, genreOpts = [], n0 = 1, core = true, modern = false }) {
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const setIn = (grp, k, v) => setF((o) => ({ ...o, [grp]: { ...o[grp] || {}, [k]: v } }));
  const setGenre = (i, v) => setF((o) => ({ ...o, genres: o.genres.map((g, x) => x === i ? v : g) }));
  const [genreNote, setGenreNote] = useState([]);
  useEffect(() => {
    if (!genreOpts.length) return;
    const ok = (g) => genreOpts.some((o) => o.value === g);
    const bad = (f.genres || []).filter((g) => g && !ok(g));
    if (!bad.length) return;
    const notes = bad.map((g) => {
      const m = matchGenre(g);
      return m ? `\u201C${g}\u201D \u2192 ${m}` : `\u201C${g}\u201D ${L("kh\xF4ng c\xF3 trong danh s\xE1ch n\xEAn \u0111\xE3 b\u1ECF \u2014 h\xE3y ch\u1ECDn l\u1EA1i")}`;
    });
    setGenreNote((n) => [...n, ...notes]);
    setF((o) => {
      const seen = [];
      return { ...o, genres: (o.genres || []).map((g) => {
        let v = !g || ok(g) ? g : matchGenre(g);
        if (v && seen.includes(v)) v = "";
        if (v) seen.push(v);
        return v;
      }) };
    });
  }, [genreOpts, f.genres]);
  const dl = deadlineCheck(f.project_kind, f.release_date);
  const dOnly = isDeliverOnly(f);
  const tr = core && (f.release_type === "EP" || f.release_type === "Album") ? 1 : 0;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-extra", n: n0 + 0, title: core ? L("D\u1EEF li\u1EC7u s\u1EA3n ph\u1EA9m (Metadata)") : L("Metadata b\u1ED5 sung / Extra metadata") }), core && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(InfoPasteImport, { f, setF }), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn s\u1EA3n ph\u1EA9m / Product title *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.song_title, onChange: (e) => set("song_title", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.performer, onChange: (e) => set("performer", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist"), hint: L("(n\u1EBFu c\xF3 / if any)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.featuring || "", onChange: (e) => set("featuring", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: /* @__PURE__ */ React.createElement(React.Fragment, null, L("S\xE1ng t\xE1c / Composer *"), /* @__PURE__ */ React.createElement(InfoTip, { text: composerRule() })), hint: L("(t\xEAn th\u1EADt c\u1EE7a ng\u01B0\u1EDDi s\xE1ng t\xE1c / the composer's real name)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.composer, onChange: (e) => set("composer", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist"), hint: L("(n\u1EBFu kh\xE1c ng\u01B0\u1EDDi s\xE1ng t\xE1c / if different from the composer)") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.lyricist, onChange: (e) => set("lyricist", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Nh\xE0 s\u1EA3n xu\u1EA5t / Producer") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.producer, onChange: (e) => set("producer", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: L("Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.mixer, onChange: (e) => set("mixer", e.target.value) })), /* @__PURE__ */ React.createElement(LyricsField, { token, inboxKey, value: f.lyrics, onChange: (v) => set("lyrics", v) })), /* @__PURE__ */ React.createElement(Field, { label: L("Th\u1EC3 lo\u1EA1i / Genre"), hint: L("(t\u1ED1i \u0111a 02 th\u1EC3 lo\u1EA1i m\xF4 t\u1EA3 \u0111\xFAng nh\u1EA5t v\u1EC1 b\xE0i h\xE1t / up to 2 genres that best describe the song)") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, f.genres.slice(0, 2).map((g, i) => genreOpts.length ? /* @__PURE__ */ React.createElement("select", { key: i, id: `genre-sel-${i}`, style: { ...inp, flex: "1 1 180px", width: "auto", ...g && !genreOpts.some((o) => o.value === g) ? { borderColor: "#d12a1c", background: "#fff4f2" } : {} }, value: g, onChange: (e) => setGenre(i, e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, L("\u2014 Th\u1EC3 lo\u1EA1i {0} \u2014", i + 1)), genreOpts.filter((o) => o.value === g || !f.genres.includes(o.value)).map((o) => /* @__PURE__ */ React.createElement("option", { key: o.value, value: o.value }, o.label)), g && !genreOpts.some((o) => o.value === g) && /* @__PURE__ */ React.createElement("option", { value: g }, `\u26A0 ${g} \u2014 ${L("kh\xF4ng c\xF3 trong danh s\xE1ch, h\xE3y ch\u1ECDn l\u1EA1i")}`)) : /* @__PURE__ */ React.createElement("input", { key: i, style: { ...inp, flex: "1 1 180px", width: "auto" }, placeholder: L("Th\u1EC3 lo\u1EA1i {0}", i + 1), value: g, onChange: (e) => setGenre(i, e.target.value) }))), genreNote.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 12.5, color: "#b45309", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8, padding: "6px 10px" } }, genreNote.map((n, i) => /* @__PURE__ */ React.createElement("div", { key: i }, "\u26A0 ", n)))), !(f.release_type === "EP" || f.release_type === "Album") && /* @__PURE__ */ React.createElement(Field, { label: /* @__PURE__ */ React.createElement(React.Fragment, null, L("Preview Time (gi\xE2y)"), /* @__PURE__ */ React.createElement(InfoTip, { text: L("Nh\u1EADp s\u1ED1 gi\xE2y (vd 75) ho\u1EB7c d\u1EA1ng ph\xFAt:gi\xE2y (vd 1:15 ho\u1EB7c 01:15) \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED5i sang gi\xE2y khi b\u1EA1n b\u1EA5m ra ngo\xE0i \xF4.") })), hint: L("(\u0111o\u1EA1n nh\u1EA1c TikTok 60s b\u1EAFt \u0111\u1EA7u t\u1EEB gi\xE2y th\u1EE9\u2026)") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("input", { style: inp, inputMode: "text", placeholder: L("vd 65 ho\u1EB7c 1:05"), onBlur: (e) => {
    const v = previewSeconds(e.target.value);
    if (v !== e.target.value) set("preview_time", v);
  }, value: f.preview_time, onChange: (e) => set("preview_time", e.target.value) }), (f.preview_extra || []).length < 4 && /* @__PURE__ */ React.createElement("button", { type: "button", title: L("Th\xEAm Preview Time"), "aria-label": L("Th\xEAm Preview Time"), onClick: () => set("preview_extra", [...f.preview_extra || [], ""]), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontSize: 24, fontWeight: 700, lineHeight: 1, cursor: "pointer" } }, "+")), (f.preview_extra || []).length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8, marginTop: 8 } }, (f.preview_extra || []).map((v, xi) => /* @__PURE__ */ React.createElement("div", { key: xi, style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { style: inp, inputMode: "text", placeholder: `Preview Time ${xi + 2} (vd 1:05)`, value: v, onBlur: (e) => {
    const pv = previewSeconds(e.target.value);
    if (pv !== e.target.value) set("preview_extra", f.preview_extra.map((y, yi) => yi === xi ? pv : y));
  }, onChange: (e) => set("preview_extra", f.preview_extra.map((y, yi) => yi === xi ? e.target.value : y)) }), /* @__PURE__ */ React.createElement("button", { type: "button", title: "Xo\xE1", "aria-label": L("Xo\xE1 Preview Time"), onClick: () => set("preview_extra", f.preview_extra.filter((_, yi) => yi !== xi)), style: { flex: "0 0 auto", width: 36, borderRadius: 10, border: "1px solid #ddd", background: "#fff", color: "#a01818", fontSize: 18, cursor: "pointer" } }, "\xD7"))))), /* @__PURE__ */ React.createElement(ProfilePicker, { f, set })), core && /* @__PURE__ */ React.createElement(TracksDetail, { f, setF, n: n0 + 1 }), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-time", n: n0 + 1 + tr, title: L("Th\u1EDDi gian ph\xE1t h\xE0nh"), sub: L("\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t.") }), /* @__PURE__ */ React.createElement("label", { style: lab }, L("Lo\u1EA1i d\u1EF1 \xE1n *")), PROJECT_KINDS.map((k) => /* @__PURE__ */ React.createElement("label", { key: k.key, style: optBox(f.project_kind === k.key) }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "kind", checked: f.project_kind === k.key, onChange: () => set("project_kind", k.key), style: { width: 20, height: 20, accentColor: OR, marginTop: 2 } }), /* @__PURE__ */ React.createElement("span", null, k.label, /* @__PURE__ */ React.createElement("span", { style: { display: "block", ...hintS } }, k.sub)))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh *") }, modern ? /* @__PURE__ */ React.createElement(DatePick, { style: inp, value: f.release_date, onChange: (e) => set("release_date", e.target.value) }) : /* @__PURE__ */ React.createElement(DateInput, { style: inp, value: f.release_date, onChange: (e) => set("release_date", e.target.value) }))), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 160px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh"), hint: modern ? L("(b\u01B0\u1EDBc 15 ph\xFAt, v\u1EABn g\xF5 tay \u0111\u01B0\u1EE3c)") : void 0 }, modern ? /* @__PURE__ */ React.createElement(TimePick, { style: inp, value: f.release_time, onChange: (e) => set("release_time", e.target.value) }) : /* @__PURE__ */ React.createElement("input", { type: "time", style: inp, value: f.release_time, onChange: (e) => set("release_time", e.target.value) })))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, padding: "10px 14px", borderRadius: 12, fontSize: 14, fontWeight: 700, background: dl.level === "warn" ? "#fdecec" : dl.level === "ok" ? "#e9f7ee" : "#f1f1f1", color: dl.level === "warn" ? "#a01818" : dl.level === "ok" ? "#17652f" : "#444" } }, dl.level === "warn" ? "\u26A0\uFE0F " : dl.level === "ok" ? "\u2705 " : "\u2139\uFE0F ", dl.text), dl.late && /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", marginTop: 8, padding: "10px 12px", background: "#fff", border: `1px solid ${f.late_ack ? OR : "#f3b4b4"}`, borderRadius: 12, cursor: "pointer", fontSize: 14, fontWeight: 600 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!f.late_ack, onChange: (e) => set("late_ack", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 1, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, L("T\xF4i hi\u1EC3u d\u1EF1 \xE1n g\u1EEDi ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n t\u1ED1i thi\u1EC3u \u2014 VIEENT c\xF3 th\u1EC3 kh\xF4ng k\u1ECBp h\u1ED7 tr\u1EE3 \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh. *"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px" } }, /* @__PURE__ */ React.createElement(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh demo TikTok"), hint: L("(n\u1EBFu c\xF3)") }, /* @__PURE__ */ React.createElement(DateInput, { style: inp, value: f.tiktok_demo_date, onChange: (e) => {
    const v = e.target.value;
    setF((o) => ({ ...o, tiktok_demo_date: v, ...isPastLocal(v) ? {} : { demo_links: [] } }));
  } })))), isPastLocal(f.tiktok_demo_date) && /* @__PURE__ */ React.createElement(Field, { label: "Link sound demo", hint: L("(m\u1ED7i link m\u1ED9t d\xF2ng \u2014 b\u1EA5m + \u0111\u1EC3 th\xEAm)") }, (f.demo_links && f.demo_links.length ? f.demo_links : [""]).map((v, xi, arr) => /* @__PURE__ */ React.createElement("div", { key: xi, style: { display: "flex", gap: 8, marginTop: xi ? 8 : 0 } }, /* @__PURE__ */ React.createElement("input", { id: `fld-demo-${xi}`, style: inp, type: "url", inputMode: "url", placeholder: "https://www.tiktok.com/music/\u2026", value: v, onChange: (e) => set("demo_links", arr.map((y, yi) => yi === xi ? e.target.value : y)) }), xi === arr.length - 1 && arr.length < 10 ? /* @__PURE__ */ React.createElement("button", { type: "button", title: L("Th\xEAm link"), "aria-label": L("Th\xEAm link sound demo"), onClick: () => set("demo_links", [...arr, ""]), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontSize: 24, fontWeight: 700, lineHeight: 1, cursor: "pointer" } }, "+") : arr.length > 1 ? /* @__PURE__ */ React.createElement("button", { type: "button", title: "Xo\xE1", "aria-label": L("Xo\xE1 link"), onClick: () => set("demo_links", arr.filter((_, yi) => yi !== xi)), style: { flex: "0 0 auto", width: 44, borderRadius: 10, border: "1px solid #ddd", background: "#fff", color: "#a01818", fontSize: 18, cursor: "pointer" } }, "\xD7") : null)))), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-files", n: n0 + 2 + tr, title: L("File s\u1EA3n ph\u1EA9m"), sub: L("B\u1EA5m T\u1EA3i l\xEAn \u0111\u1EC3 g\u1EEDi th\u1EB3ng v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (t\u1ED1i \u0111a 500MB/file), ho\u1EB7c d\xE1n link n\u1EBFu file l\u1EDBn h\u01A1n.") }), FILE_FIELDS.flatMap((x) => [
    /* @__PURE__ */ React.createElement(
      FileSlot,
      {
        key: x.key,
        token,
        inboxKey,
        field: `files.${x.key}`,
        label: x.label + (x.key === "audio" || x.key === "artwork" ? " *" : ""),
        hint: x.hint,
        value: f.files?.[x.key],
        onChange: (v) => setIn("files", x.key, v),
        inlineExtra: KIND_KEYS[x.key] ? /* @__PURE__ */ React.createElement(KindSwitch, { label: x.label, value: f[KIND_KEYS[x.key]], onChange: (v) => set(KIND_KEYS[x.key], v) }) : null
      }
    ),
    x.key === "mv" && String(f.files?.mv || "").trim() ? /* @__PURE__ */ React.createElement(MvTypeRow, { key: "mv_type", value: f.mv_type || "", onChange: (v) => set("mv_type", v) }) : null
  ])), /* @__PURE__ */ React.createElement("div", { style: { ...card, border: `2px solid ${dOnly ? OR : BORDER}`, padding: "16px 18px" } }, !f.project_kind ? /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, L('Ch\u1ECDn "Lo\u1EA1i d\u1EF1 \xE1n" \u1EDF tr\xEAn')), " ", L("\u0111\u1EC3 bi\u1EBFt c\u1EA7n \u0111i\u1EC1n th\xEAm ph\u1EA7n n\xE0o.")) : dOnly ? /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, L("Ch\u1EC9 ph\xE1t h\xE0nh / Only deliver")), /* @__PURE__ */ React.createElement("span", { style: { display: "block", ...hintS, marginTop: 2 } }, L("V\u1EDBi lo\u1EA1i d\u1EF1 \xE1n n\xE0y, b\u1EA1n kh\xF4ng c\u1EA7n \u0111i\u1EC1n c\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung v\xE0 Thi\u1EBFt k\u1EBF."))) : /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, (PROJECT_KINDS.find((k) => k.key === f.project_kind) || {}).label), /* @__PURE__ */ React.createElement("span", { style: { display: "block", ...hintS, marginTop: 2 } }, L("C\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 n\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi v\xE0 b\u1ED5 sung sau cho VIEENT. B\u1EA1n c\u1EA7n ch\u1ECDn \u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng \u1EDF cu\u1ED1i.")))), isMediaKind(f.project_kind) && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-promo", n: n0 + 3 + tr, title: L("T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng (Promo assets)"), sub: L("Kh\xF4ng b\u1EAFt bu\u1ED9c. N\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi sau v\xE0 c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT.") }), PROMO_FIELDS.map((x) => /* @__PURE__ */ React.createElement(FileSlot, { key: x.key, token, inboxKey, field: `promo.${x.key}`, label: x.label, hint: x.hint, value: f.promo?.[x.key], onChange: (v) => setIn("promo", x.key, v) })), /* @__PURE__ */ React.createElement("h3", { style: { margin: "22px 0 0", fontSize: 17 } }, L("\u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung")), DIRECTION_FIELDS.map((x) => /* @__PURE__ */ React.createElement(Field, { key: x.key, label: x.label, hint: x.hint }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 80, resize: "vertical" }, value: f.direction?.[x.key] || "", onChange: (e) => setIn("direction", x.key, e.target.value) }), /* @__PURE__ */ React.createElement(LinkChips, { text: f.direction?.[x.key] })))), f.project_kind === "pitching" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { n: n0 + 4 + tr, title: L("T\u01B0 li\u1EC7u thi\u1EBFt k\u1EBF (Design specs)"), sub: L("\xC1p d\u1EE5ng cho c\xE1c d\u1EF1 \xE1n \u0111\u0103ng k\xFD Pitching Editorial Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1.") }), DESIGN_FIELDS.map((x) => /* @__PURE__ */ React.createElement(FileSlot, { key: x.key, token, inboxKey, field: `design.${x.key}`, label: x.label, hint: x.hint, value: f.design?.[x.key], onChange: (v) => setIn("design", x.key, v) })))), hasPackageKind(f.project_kind) && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-package", n: n0 + 3 + tr + (isMediaKind(f.project_kind) ? 1 : 0) + (f.project_kind === "pitching" ? 1 : 0), title: L("\u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng"), sub: L('Ch\u1ECDn m\u1ED9t l\u1EF1a ch\u1ECDn. N\u1EBFu b\u1EA1n kh\xF4ng ch\u1ECDn, h\u1EC7 th\u1ED1ng m\u1EB7c \u0111\u1ECBnh l\xE0 "VIEENT \u0111\u1EC1 xu\u1EA5t".') }), SUPPORT_PACKAGES.map((p) => /* @__PURE__ */ React.createElement("label", { key: p.key, style: optBox((f.support_package || "vieent") === p.key) }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "support_package", checked: (f.support_package || "vieent") === p.key, onChange: () => set("support_package", p.key), style: { width: 20, height: 20, accentColor: OR, marginTop: 2 } }), /* @__PURE__ */ React.createElement("span", null, p.label)))), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: 0, fontSize: 21 } }, L("Ghi ch\xFA th\xEAm / Note")), /* @__PURE__ */ React.createElement("div", { style: { ...hintS, margin: "6px 0 8px" } }, L("B\u1EA5t c\u1EE9 \u0111i\u1EC1u g\xEC b\u1EA1n mu\u1ED1n VIEENT l\u01B0u \xFD v\u1EC1 s\u1EA3n ph\u1EA9m n\xE0y (kh\xF4ng b\u1EAFt bu\u1ED9c).")), /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 200, resize: "vertical" }, value: f.note || "", maxLength: 3e3, onChange: (e) => set("note", e.target.value), placeholder: L("Ghi ch\xFA / l\u01B0u \xFD th\xEAm\u2026") }), /* @__PURE__ */ React.createElement(LinkChips, { text: f.note })));
}
