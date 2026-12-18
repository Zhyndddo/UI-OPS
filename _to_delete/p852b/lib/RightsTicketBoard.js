"use client";
import DateInput from "./DateInput";
import { Linkified } from "./Linkify";
import { InfoCard, InfoSummary } from "./ReleaseInfoBoard";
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
const TABS = [["pending", "Pending"], ["confirmed", "Confirmed"], ["rejected", "Rejected"], ["archived", "Archived"], ["superseded", "Replaced"], ["all", "All"]];
async function api(path, opts = {}) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}`, ...opts.headers || {} } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
  return j;
}
const fmt = (s) => s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
const ORANGE = "#ff8a00";
function Sec({ title, children, right }) {
  return /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 12, marginTop: 12, overflow: "hidden", background: "var(--bg-card)" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 14px", background: "rgba(255,138,0,0.10)", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 800, fontSize: 12, letterSpacing: 0.6, textTransform: "uppercase", color: ORANGE } }, title), right), /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 14px 10px" } }, children));
}
const KV = ({ k, v, chips }) => /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(110px, 30%) 1fr", gap: 10, padding: "6px 0", borderBottom: "1px dashed var(--border)", fontSize: 13, alignItems: "start" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 12 } }, k), /* @__PURE__ */ React.createElement("span", { style: { wordBreak: "break-word", fontWeight: 600 } }, chips || (v === "" || v == null || v === "\u2014" ? /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontWeight: 400 } }, "\u2014") : /* @__PURE__ */ React.createElement(Linkified, { text: String(v) }))));
const Chip = ({ children }) => /* @__PURE__ */ React.createElement("span", { style: { display: "inline-block", margin: "0 6px 4px 0", padding: "2px 10px", borderRadius: 999, background: ORANGE, color: "#fff", fontWeight: 800, fontSize: 12 } }, children);
function DetailPanel({ row, onClose }) {
  const [rel, setRel] = useState(null);
  const relId = row.release_id || "";
  useEffect(() => {
    if (relId) api(`/api/release-info/admin?release=${encodeURIComponent(relId)}`).then((j) => setRel(j.row || null)).catch(() => {
    });
  }, [relId]);
  const { _inbox, ...own } = row.info && typeof row.info === "object" ? row.info : {};
  const answers = Object.keys(own).length > 3 ? own : rel?.answers || own;
  const docs = rel?.docs || {};
  const folder = row.release?.drive_link || rel?.release?.drive_link || "";
  const blocks = Object.keys(answers).length > 3 ? infoBlocks(answers) : [];
  const groups = [];
  blocks.forEach((b) => {
    if (b.t === "title" || b.t === "sub" || b.t === "gap") return;
    if (b.t === "h1") groups.push({ h: b.text, items: [] });
    else (groups[groups.length - 1] || (groups.push({ h: "", items: [] }), groups[groups.length - 1])).items.push(b);
  });
  const rightsOf = (o) => RIGHTS.filter((r) => o?.[r.key]);
  const owned = rightsOf(row.owned), lic = rightsOf(row.licensed);
  const btn = { display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 13px", border: "1px solid var(--border-strong)", borderRadius: 9, fontSize: 12, fontWeight: 700, textDecoration: "none", color: "var(--text)", background: "var(--bg-card)" };
  const btnMain = { ...btn, background: ORANGE, borderColor: ORANGE, color: "#fff" };
  const dim = { ...btn, opacity: 0.45 };
  const st = { pending: "Pending", confirmed: "Confirmed", rejected: "Rejected", superseded: "Replaced" }[row.status] || row.status;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.62)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, onClick: onClose }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 16, width: "100%", maxWidth: 800, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 18px 60px rgba(0,0,0,0.5)" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { position: "sticky", top: 0, zIndex: 2, background: "var(--bg)", padding: "16px 20px 12px", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 20, lineHeight: 1.25 } }, row.song_title, row.id ? /* @__PURE__ */ React.createElement("span", { title: "M\xE3 tham chi\u1EBFu c\u1EE7a khai b\xE1o (in trong email g\u1EEDi \u0111\u1ED1i t\xE1c)", style: { marginLeft: 8, fontSize: 12, fontWeight: 700, color: "var(--text-faint)" } }, "RD-", String(row.id).replace(/-/g, "").slice(0, 8).toUpperCase()) : null), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "var(--text-faint)", marginTop: 3 } }, row.performer || "\u2014", row.release?.did ? ` \xB7 ${row.release.did}` : "", " ", /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { marginLeft: 6 } }, st))), /* @__PURE__ */ React.createElement("button", { onClick: onClose, "aria-label": "\u0110\xF3ng", style: { background: "none", border: "1px solid var(--border)", borderRadius: 8, width: 32, height: 32, color: "var(--text-faint)", fontSize: 16, cursor: "pointer" } }, "\u2715")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 } }, row.pdf_url ? /* @__PURE__ */ React.createElement("a", { style: btnMain, href: row.pdf_url, target: "_blank", rel: "noreferrer" }, "\u2B07 T\u1EA3i PDF khai b\xE1o") : /* @__PURE__ */ React.createElement("span", { style: dim }, "Ch\u01B0a c\xF3 PDF"), docs.info_docx && /* @__PURE__ */ React.createElement("a", { style: btn, href: docs.info_docx, target: "_blank", rel: "noreferrer" }, "\u{1F4DD} Th\xF4ng tin ph\xE1t h\xE0nh"), docs.metadata_docx && /* @__PURE__ */ React.createElement("a", { style: btn, href: docs.metadata_docx, target: "_blank", rel: "noreferrer" }, "\u{1F4DD} Metadata / Lyrics"), relId ? /* @__PURE__ */ React.createElement(Link, { href: `/releases/${relId}?tab=info`, style: btn }, "\u{1F517} M\u1EDF trang s\u1EA3n ph\u1EA9m") : /* @__PURE__ */ React.createElement("span", { style: dim, title: "Ch\u01B0a g\u1EAFn product" }, "\u{1F517} Ch\u01B0a g\u1EAFn product"), folder ? /* @__PURE__ */ React.createElement("a", { style: btn, href: folder, target: "_blank", rel: "noreferrer" }, "\u{1F4C1} M\u1EDF th\u01B0 m\u1EE5c Drive") : /* @__PURE__ */ React.createElement("span", { style: dim, title: "S\u1EA3n ph\u1EA9m ch\u01B0a \u0111\u01B0\u1EE3c li\xEAn k\u1EBFt ho\u1EB7c ch\u01B0a c\xF3 th\u01B0 m\u1EE5c Drive" }, "\u{1F4C1} Ch\u01B0a c\xF3 th\u01B0 m\u1EE5c"))), /* @__PURE__ */ React.createElement("div", { style: { padding: "4px 20px 20px" } }, /* @__PURE__ */ React.createElement(Sec, { title: "Khai b\xE1o b\u1EA3n quy\u1EC1n" }, /* @__PURE__ */ React.createElement(KV, { k: "S\xE1ng t\xE1c", v: row.composer }), /* @__PURE__ */ React.createElement(KV, { k: "Tr\xECnh b\xE0y", v: row.performer }), /* @__PURE__ */ React.createElement(KV, { k: "Producer", v: row.producer }), /* @__PURE__ */ React.createElement(KV, { k: "Mixer", v: row.mixer }), owned.length > 0 && /* @__PURE__ */ React.createElement(KV, { k: "S\u1EDF h\u1EEFu", chips: owned.map((r) => /* @__PURE__ */ React.createElement(Chip, { key: r.key }, r.vi)) }), lic.length > 0 && /* @__PURE__ */ React.createElement(KV, { k: "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p", chips: lic.map((r) => /* @__PURE__ */ React.createElement(Chip, { key: r.key }, r.vi, row.licensed_until?.[r.key] ? ` \xB7 \u0111\u1EBFn ${row.licensed_until[r.key].split("-").reverse().join("/")}` : "")) }), /* @__PURE__ */ React.createElement(KV, { k: "N\u1EC1n t\u1EA3ng", v: row.platforms === "all" ? "T\u1EA5t c\u1EA3" : row.platforms === "some" ? `M\u1ED9t s\u1ED1: ${row.platforms_note || "?"}` : "" }), /* @__PURE__ */ React.createElement(KV, { k: "Th\u1EDDi h\u1EA1n", v: row.term === "perpetual" ? "V\u0129nh vi\u1EC5n" : `C\xF3 th\u1EDDi h\u1EA1n ${row.term_note || ""}` }), /* @__PURE__ */ React.createElement(KV, { k: "Minh ch\u1EE9ng", v: row.proof }), /* @__PURE__ */ React.createElement(KV, { k: "Ng\u01B0\u1EDDi g\u1EEDi", v: row.signer_name }), /* @__PURE__ */ React.createElement(KV, { k: "Ch\u1EE9c v\u1EE5", v: row.signer_role || answers.sender_role }), /* @__PURE__ */ React.createElement(KV, { k: "Email", v: row.contact_email }), row.holder_name && /* @__PURE__ */ React.createElement(KV, { k: "Ch\u1EE7 s\u1EDF h\u1EEFu x\xE1c nh\u1EADn", v: `${row.holder_name} (${row.holder_email || ""})` }), /* @__PURE__ */ React.createElement(KV, { k: "Label kh\xE1ch ghi", v: answers.label }), /* @__PURE__ */ React.createElement(KV, { k: "Label \u0111\xE3 kh\u1EDBp", v: answers.label_match || "" })), groups.length === 0 ? /* @__PURE__ */ React.createElement(Sec, { title: "Th\xF4ng tin ph\xE1t h\xE0nh" }, /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 13, padding: "6px 0" } }, "Kh\xE1ch ch\u01B0a \u0111i\u1EC1n ph\u1EA7n th\xF4ng tin ph\xE1t h\xE0nh.")) : groups.map((g, gi) => {
    const legal = /^0?1\./.test(g.h);
    const body = g.items.map((b, i) => b.t === "h2" ? /* @__PURE__ */ React.createElement("div", { key: i, style: { margin: "12px 0 2px", padding: "4px 10px", borderRadius: 6, background: "rgba(255,138,0,0.08)", fontWeight: 800, fontSize: 12, color: ORANGE } }, b.text) : b.t === "kv" ? /* @__PURE__ */ React.createElement(KV, { key: i, k: b.k, v: b.v }) : b.text ? /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 12, color: "var(--text-faint)", padding: "4px 0" } }, /* @__PURE__ */ React.createElement(Linkified, { text: b.text })) : null);
    if (legal) return /* @__PURE__ */ React.createElement("details", { key: gi, style: { border: "1px solid var(--border)", borderRadius: 12, marginTop: 12, background: "var(--bg-card)" } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", padding: "10px 14px", fontWeight: 800, fontSize: 12, textTransform: "uppercase", color: "var(--text-faint)" } }, g.h || "Cam k\u1EBFt", " (b\u1EA5m \u0111\u1EC3 xem)"), /* @__PURE__ */ React.createElement("div", { style: { padding: "0 14px 10px" } }, body));
    return /* @__PURE__ */ React.createElement(Sec, { key: gi, title: g.h || "Th\xF4ng tin ph\xE1t h\xE0nh" }, body);
  }))));
}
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
    api(`/api/rights-declaration/admin?similar=${encodeURIComponent(row.id)}`).then((j) => {
      if (!live) return;
      setSim(j.releases || []);
      if (!(j.releases || []).length) setMode("new");
    }).catch((e) => live && setErr(e.message)).finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [row.id]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  async function create() {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "create_release", id: row.id, ...f, tracks }) });
      setMade({ tracks: j.tracks || 0, rel: j.release, note: j.folderNote, url: j.folderUrl, noDate: j.noDate });
      setBusy(false);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }
  const inp = { width: "100%", padding: "6px 8px", fontSize: 13, boxSizing: "border-box" };
  const lab = { fontSize: 11, color: "var(--text-faint)", marginTop: 8, display: "block" };
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 1e3, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, onClick: onClose }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(560px, 100%)", maxHeight: "88vh", overflowY: "auto" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "Ch\u1ECDn product cho \u201C", row.song_title, "\u201D"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 10 } }, /* @__PURE__ */ React.createElement("button", { className: mode === "pick" ? styles.btnPrimary || styles.btnSecondary : styles.btnSecondary, onClick: () => setMode("pick") }, "Product t\u01B0\u01A1ng t\u1EF1 (", sim.length, ")"), /* @__PURE__ */ React.createElement("button", { className: mode === "new" ? styles.btnPrimary || styles.btnSecondary : styles.btnSecondary, onClick: () => setMode("new") }, "\uFF0B T\u1EA1o product m\u1EDBi")), made && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, border: "1px solid var(--border)", borderRadius: 8, padding: 12, fontSize: 13 } }, "\u2705 \u0110\xE3 t\u1EA1o product ", /* @__PURE__ */ React.createElement("b", null, made.rel.title), " \u2014 DID ", /* @__PURE__ */ React.createElement("b", null, made.rel.did || "?"), made.tracks ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", made.tracks, " track") : null, ".", /* @__PURE__ */ React.createElement("br", null), made.note === "" ? /* @__PURE__ */ React.createElement(React.Fragment, null, "\u{1F4C1} Folder Drive: \u0111\xE3 t\u1EA1o", made.url ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \u2014 ", /* @__PURE__ */ React.createElement("a", { href: made.url, target: "_blank", rel: "noreferrer" }, "m\u1EDF")) : null, ".") : made.note === "skipped" ? /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c" } }, "\u{1F4C1} Ch\u01B0a t\u1EA1o folder v\xEC ch\u01B0a c\xF3 ng\xE0y ph\xE1t h\xE0nh \u2014 th\xEAm ng\xE0y trong trang release r\u1ED3i b\u1EA5m \u201CT\u1EA1o folder Drive\u201D.") : /* @__PURE__ */ React.createElement("span", { style: { color: "#ff5c5c" } }, "\u{1F4C1} Ch\u01B0a t\u1EA1o \u0111\u01B0\u1EE3c folder Drive (", made.note, ") \u2014 d\xF9ng n\xFAt \u201CT\u1EA1o folder Drive\u201D tr\xEAn trang release."), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: () => onPick(made.rel, true) }, "\u2713 X\xE1c nh\u1EADn khai b\xE1o v\xE0o product n\xE0y"))), !made && mode === "pick" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, loading && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, "\u0110ang t\xECm\u2026"), !loading && !sim.length && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, "Kh\xF4ng c\xF3 product n\xE0o gi\u1ED1ng \u2014 t\u1EA1o m\u1EDBi nh\xE9."), sim.map((h) => /* @__PURE__ */ React.createElement("div", { key: h.id, style: { border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", marginBottom: 6, display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12 } }, /* @__PURE__ */ React.createElement("b", null, h.title), " \u2014 ", h.main_artist || "", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, h.did || "no DID", " \xB7 ", h.release_date || "\u2014", " \xB7 ", h.single_album_ep || "", h.label ? ` \xB7 ${h.label}` : "")), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => onPick(h, false) }, "Ch\u1ECDn & x\xE1c nh\u1EADn")))), !made && mode === "new" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "T\xEAn b\xE0i / title"), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: inp, value: f.title, onChange: (e) => set("title", e.target.value) }), /* @__PURE__ */ React.createElement("label", { style: lab }, "Ngh\u1EC7 s\u0129 ch\xEDnh"), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: inp, value: f.main_artist, onChange: (e) => set("main_artist", e.target.value) }), /* @__PURE__ */ React.createElement("label", { style: lab }, "Label"), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: inp, value: f.label, onChange: (e) => set("label", e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "Ng\xE0y ph\xE1t h\xE0nh (b\u1ECF tr\u1ED1ng = ch\u01B0a c\xF3 ng\xE0y)"), /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, style: inp, value: f.release_date, onChange: (e) => set("release_date", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "Gi\u1EDD ph\xE1t h\xE0nh"), /* @__PURE__ */ React.createElement("input", { type: "time", className: styles.input, style: inp, value: f.release_time, onChange: (e) => set("release_time", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "Lo\u1EA1i"), /* @__PURE__ */ React.createElement("select", { className: styles.input, style: inp, value: f.single_album_ep, onChange: (e) => set("single_album_ep", e.target.value) }, /* @__PURE__ */ React.createElement("option", null, "Single"), /* @__PURE__ */ React.createElement("option", null, "EP"), /* @__PURE__ */ React.createElement("option", null, "Album")))), tracks.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, marginTop: 8 } }, /* @__PURE__ */ React.createElement("b", null, "Tracklist t\u1EEB form (", tracks.length, "):"), " ", tracks.map((t, i) => `${i + 1}. ${t.track_name}`).join(" \xB7 ")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 8 } }, "DID s\u1EBD \u0111\u01B0\u1EE3c t\u1EA1o t\u1EF1 \u0111\u1ED9ng v\xE0 \u0111i\u1EC1n v\xE0o ticket khi x\xE1c nh\u1EADn."), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: create, disabled: busy }, busy ? "\u0110ang t\u1EA1o\u2026" : "\u2713 T\u1EA1o product m\u1EDBi & x\xE1c nh\u1EADn"))), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#ff5c5c", fontSize: 12, marginTop: 8 } }, err), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, textAlign: "right" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: onClose }, "\u0110\xF3ng"))));
}
const b64Of = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(s);
};
async function resendConfirmOne(r, test, toEmail) {
  const prevLang = getLang();
  const fam = getComputedStyle(document.body).fontFamily;
  try {
    let answers = {};
    const own = r.info && typeof r.info === "object" ? { ...r.info } : {};
    delete own._inbox;
    if (Object.keys(own).length > 3) answers = own;
    else if (r.release_id) {
      const j2 = await api(`/api/release-info/admin?release=${encodeURIComponent(r.release_id)}`).catch(() => null);
      answers = j2?.row?.answers || own;
    }
    const lang = r.verify_audit?.agreements?.form_lang || "vi";
    setLang(lang, false);
    const sentAt = r.created_at || "";
    const sentDate = sentAt ? new Date(sentAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
    const rb = await buildRightsPdf({ ...r, release_date: answers.release_date || "", sent_at: sentAt }, null, fam, null);
    let ib64 = "";
    if (Object.keys(answers).length > 3) {
      const ib = await buildInfoPdf(infoBlocks({ ...answers, song_title: r.song_title, performer: r.performer, composer: r.composer, producer: r.producer, mixer: r.mixer, contact_email: r.contact_email, sender_name: answers.sender_name || r.signer_name, sender_role: answers.sender_role || r.signer_role, sent_date: sentDate }), fam);
      ib64 = b64Of(ib);
    }
    setLang(prevLang, false);
    const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "resend_confirm", id: r.id, pdfBase64: b64Of(rb), ...ib64 ? { infoPdfBase64: ib64 } : {}, ...test ? { test } : {}, ...toEmail ? { to_email: toEmail } : {} }) });
    return j;
  } finally {
    setLang(prevLang, false);
  }
}
function ResendDialog({ onClose }) {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState({});
  const [testOn, setTestOn] = useState(true);
  const [testTo, setTestTo] = useState("suong.tuyet@vieent.com");
  const [run, setRun] = useState(null);
  useEffect(() => {
    api("/api/rights-declaration/admin?list=all").then((j) => setRows((j.rows || []).filter((r) => r.status === "pending" || r.status === "confirmed"))).catch(() => setRows([]));
  }, []);
  const shown = (rows || []).filter((r) => {
    const t = q.trim().toLowerCase();
    return !t || `${r.song_title} ${r.performer} ${r.contact_email} ${r.signer_name} RD-${String(r.id || "").replace(/-/g, "").slice(0, 8)}`.toLowerCase().includes(t);
  });
  const picked = (rows || []).filter((r) => sel[r.id]);
  const toggle = (id) => setSel((o) => ({ ...o, [id]: !o[id] }));
  async function sendAll() {
    if (!picked.length || run) return;
    const where = testOn ? `CH\u1EC8 g\u1EEDi th\u1EED t\u1EDBi ${testTo} (kh\xF4ng g\u1EEDi cho kh\xE1ch)` : `g\u1EEDi th\u1EADt cho ${picked.length} ng\u01B0\u1EDDi g\u1EEDi (Cc leader + AR)`;
    if (!window.confirm(`G\u1EEDi l\u1EA1i email x\xE1c nh\u1EADn m\u1EDBi nh\u1EA5t + file PDF m\u1EDBi nh\u1EA5t cho ${picked.length} ticket?

${where}.

B\u1EA5m OK \u0111\u1EC3 g\u1EEDi.`)) return;
    const log = [];
    setRun({ i: 0, n: picked.length, log });
    const prevLang = getLang();
    const fam = getComputedStyle(document.body).fontFamily;
    for (let k = 0; k < picked.length; k++) {
      const r = picked[k];
      setRun({ i: k + 1, n: picked.length, log: [...log] });
      try {
        const j = await resendConfirmOne(r, testOn ? testTo : "");
        log.push({ id: r.id, ok: true, text: `\u2713 ${r.song_title} \u2192 ${j.to}` });
      } catch (e) {
        setLang(prevLang, false);
        log.push({ id: r.id, ok: false, text: `\u2717 ${r.song_title}: ${e.message}` });
      }
    }
    setRun({ i: picked.length, n: picked.length, log: [...log], done: true });
  }
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 1e3, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, onClick: () => {
    if (!run || run.done) onClose();
  } }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(680px, 100%)", maxHeight: "90vh", overflowY: "auto" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "\u2709 G\u1EEDi l\u1EA1i email x\xE1c nh\u1EADn"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 4 } }, "Ch\u1ECDn c\xE1c ticket (s\u1EA3n ph\u1EA9m). Email d\xF9ng n\u1ED9i dung m\u1EDBi nh\u1EA5t, k\xE8m file PDF \u0111\u01B0\u1EE3c t\u1EA1o l\u1EA1i theo m\u1EABu m\u1EDBi nh\u1EA5t. File \u0111\xE3 l\u01B0u tr\xEAn Drive kh\xF4ng b\u1ECB \u0111\u1ED5i."), !run && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { width: "100%", boxSizing: "border-box", marginTop: 10, padding: "6px 8px", fontSize: 13 }, placeholder: "L\u1ECDc theo b\xE0i / ngh\u1EC7 s\u0129 / email\u2026", value: q, onChange: (e) => setQ(e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center", margin: "8px 0", fontSize: 12 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setSel((o) => {
    const n = { ...o };
    shown.forEach((r) => {
      n[r.id] = true;
    });
    return n;
  }) }, "Ch\u1ECDn t\u1EA5t c\u1EA3 \u0111ang hi\u1EC7n (", shown.length, ")"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setSel({}) }, "B\u1ECF ch\u1ECDn"), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "\u0110\xE3 ch\u1ECDn: ", picked.length)), /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 8, maxHeight: "38vh", overflowY: "auto" } }, rows === null && /* @__PURE__ */ React.createElement("div", { style: { padding: 10, fontSize: 12 } }, "\u0110ang t\u1EA3i\u2026"), rows && !shown.length && /* @__PURE__ */ React.createElement("div", { style: { padding: 10, fontSize: 12 } }, "Kh\xF4ng c\xF3 ticket n\xE0o."), shown.map((r) => /* @__PURE__ */ React.createElement("label", { key: r.id, style: { display: "flex", gap: 8, alignItems: "flex-start", padding: "7px 10px", borderBottom: "1px solid var(--border)", fontSize: 12, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!sel[r.id], onChange: () => toggle(r.id), style: { marginTop: 2 } }), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, r.song_title), " \u2014 ", r.performer || "\u2014", " ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "\xB7 ", r.status === "confirmed" ? "Confirmed" : "Pending", " \xB7 ", r.contact_email || "kh\xF4ng c\xF3 email", r.release?.did ? ` \xB7 ${r.release.did}` : ""))))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "center", marginTop: 10, fontSize: 12 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: testOn, onChange: (e) => setTestOn(e.target.checked) }), " G\u1EEDi th\u1EED (kh\xF4ng g\u1EEDi cho kh\xE1ch) t\u1EDBi:", /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { flex: 1, padding: "4px 8px", fontSize: 12 }, value: testTo, onChange: (e) => setTestTo(e.target.value), disabled: !testOn })), !testOn && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#ff9d5c", marginTop: 4 } }, "\u26A0 \u0110ang b\u1ECF g\u1EEDi th\u1EED: email s\u1EBD g\u1EEDi th\u1EADt cho ng\u01B0\u1EDDi g\u1EEDi c\u1EE7a t\u1EEBng ticket (Cc leader + AR)."), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, display: "flex", gap: 8, justifyContent: "flex-end" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: onClose }, "\u0110\xF3ng"), /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: sendAll, disabled: !picked.length }, "G\u1EEDi (", picked.length, ")"))), run && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700 } }, run.done ? `Xong ${run.n}/${run.n}` : `\u0110ang g\u1EEDi ${run.i}/${run.n}\u2026 (\u0111\u1EEBng \u0111\xF3ng c\u1EEDa s\u1ED5)`), run.log.map((l, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { color: l.ok ? "inherit" : "#ff5c5c", marginTop: 3 } }, l.text)), run.done && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, textAlign: "right" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: onClose }, "\u0110\xF3ng")))));
}
function RepairDialog({ onClose }) {
  const [rows, setRows] = useState(null);
  const [run, setRun] = useState(null);
  useEffect(() => {
    api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "list_unsynced" }) }).then((j) => setRows(j.rows || [])).catch((e) => setRows({ error: e.message }));
  }, []);
  async function go() {
    const list2 = rows || [];
    const log = [];
    setRun({ i: 0, n: list2.length, log });
    for (let k = 0; k < list2.length; k++) {
      const r = list2[k];
      setRun({ i: k + 1, n: list2.length, log: [...log] });
      try {
        await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "repair_confirm", id: r.id }) });
        log.push({ ok: true, text: `\u2713 ${r.song_title} \u2014 ${r.performer || "\u2014"}` });
      } catch (e) {
        log.push({ ok: false, text: `\u2717 ${r.song_title}: ${e.message}` });
      }
    }
    setRun({ i: list2.length, n: list2.length, log: [...log], done: true });
  }
  const list = Array.isArray(rows) ? rows : [];
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 1e3, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, onClick: () => {
    if (!run || run.done) onClose();
  } }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(640px, 100%)", maxHeight: "90vh", overflowY: "auto" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "\u{1F6E0} S\u1EEDa c\xE1c ticket Confirmed b\u1ECB \u0111\u1EE9t gi\u1EEFa ch\u1EEBng"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 4 } }, '\u2460 Khai b\xE1o \u0111\xE3 Confirmed nh\u01B0ng kh\xF4ng c\xF3 d\xF2ng "confirmed" trong nh\u1EADt k\xFD: \u0111\xE1nh d\u1EA5u ticket COMPLETE, ghi d\xF2ng nh\u1EADt k\xFD b\xF9 (confirmed_backfill), r\u1ED3i l\u01B0u 2 PDF + 2 file Word v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a product. \u2461 Khai b\xE1o m\xE0 l\u1EA7n l\u01B0u file g\u1EA7n nh\u1EA5t b\xE1o l\u1ED7i (Drive kh\xF4ng tr\u1EA3 l\u1EDDi k\u1ECBp): ch\u1EC9 l\u01B0u l\u1EA1i c\xE1c file.'), rows === null && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 12 } }, "\u0110ang t\xECm\u2026"), rows && rows.error && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 12, color: "#ff5c5c" } }, rows.error), Array.isArray(rows) && !run && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 12, marginTop: 10 } }, list.length ? `T\xECm th\u1EA5y ${list.length} ticket` : "Kh\xF4ng c\xF3 ticket n\xE0o b\u1ECB \u0111\u1EE9t."), /* @__PURE__ */ React.createElement("div", { style: { border: list.length ? "1px solid var(--border)" : "none", borderRadius: 8, maxHeight: "40vh", overflowY: "auto", marginTop: 6 } }, list.map((r) => /* @__PURE__ */ React.createElement("div", { key: r.id, style: { padding: "6px 10px", borderBottom: "1px solid var(--border)", fontSize: 12 } }, /* @__PURE__ */ React.createElement("b", null, r.song_title), " \u2014 ", r.performer || "\u2014", " ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "\xB7 Confirmed ", fmt(r.confirmed_at), " \xB7 ", r.mode === "files" ? "ch\u1EC9 l\u01B0u l\u1EA1i file" : "thi\u1EBFu nh\u1EADt k\xFD + file")))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, display: "flex", gap: 8, justifyContent: "flex-end" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: onClose }, "\u0110\xF3ng"), list.length > 0 && /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: go }, "Ch\u1EA1y l\u1EA1i ", list.length, " ticket"))), run && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700 } }, run.done ? `Xong ${run.n}/${run.n}` : `\u0110ang x\u1EED l\xFD ${run.i}/${run.n}\u2026 (\u0111\u1EEBng \u0111\xF3ng c\u1EEDa s\u1ED5, m\u1ED7i ticket c\xF3 th\u1EC3 m\u1EA5t t\u1EDBi 1 ph\xFAt)`), run.log.map((l, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { color: l.ok ? "inherit" : "#ff5c5c", marginTop: 3 } }, l.text)), run.done && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, textAlign: "right" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: onClose }, "\u0110\xF3ng")))));
}
function AltEmailBlock({ row, onChanged }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = row.alt_emails || [];
  async function call(body) {
    setBusy(true);
    setErr("");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ id: row.id, ...body }) });
      setEmail("");
      setReason("");
      onChanged && onChanged();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }
  return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 12 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, style: { padding: "2px 8px", fontSize: 12 }, onClick: () => setOpen(!open) }, open ? "\u25BE" : "\u25B8", " Email \u0111\u01B0\u1EE3c ph\xE9p s\u1EEDa/x\xF3a khai b\xE1o ", list.length ? `(${list.length})` : ""), open && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", marginBottom: 6 } }, "M\u1EB7c \u0111\u1ECBnh ch\u1EC9 email \u0111\xE3 g\u1EEDi khai b\xE1o (", row.contact_email || "\u2014", ") \u0111\u01B0\u1EE3c g\u1EE1 b\u1EA3n c\u0169. Th\xEAm email kh\xE1c (v\xED d\u1EE5 email \u0111\u0103ng k\xFD th\xE0nh vi\xEAn) \u0111\u1EC3 ng\u01B0\u1EDDi \u0111\xF3 c\u0169ng nh\u1EADn m\xE3 x\xE1c nh\u1EADn v\xE0 s\u1EEDa. L\xFD do b\u1EAFt bu\u1ED9c v\xE0 \u0111\u01B0\u1EE3c ghi l\u1EA1i."), list.map((a) => /* @__PURE__ */ React.createElement("div", { key: a.email, style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 4 } }, /* @__PURE__ */ React.createElement("b", null, a.email), " ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "\u2014 ", a.reason, " \xB7 ", fmt(a.at)), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, style: { padding: "1px 6px", fontSize: 11 }, disabled: busy, onClick: () => call({ action: "alt_email_remove", email: a.email, reason: "G\u1EE1 email \u0111\u01B0\u1EE3c ph\xE9p" }) }, "G\u1EE1"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 } }, /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { width: 220, padding: "4px 8px", fontSize: 12 }, placeholder: "Email \u0111\u01B0\u1EE3c ph\xE9p", value: email, onChange: (e) => setEmail(e.target.value) }), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { width: 260, padding: "4px 8px", fontSize: 12 }, placeholder: "L\xFD do (b\u1EAFt bu\u1ED9c)", value: reason, onChange: (e) => setReason(e.target.value) }), /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, disabled: busy || !email.trim() || reason.trim().length < 3, onClick: () => call({ action: "alt_email_add", email: email.trim(), reason: reason.trim() }) }, "Th\xEAm")), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#ff9d5c", marginTop: 4 } }, err)));
}
function Row({ row, info, onChanged }) {
  const [panel, setPanel] = useState(false);
  const [dlg, setDlg] = useState(false);
  const [what, setWhat] = useState("");
  const [relId, setRelId] = useState(row.release_id || "");
  const [relLabel, setRelLabel] = useState(row.release ? `${row.release.title} \u2014 ${row.release.main_artist || ""} (${row.release.did || "no DID"})` : "");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [hist, setHist] = useState(null);
  const [lq, setLq] = useState("");
  const [lhits, setLhits] = useState([]);
  const [lmatch, setLmatch] = useState(row.info?.label_match || "");
  const songKey = row.title_key != null ? `${row.title_key}|${row.artist_key || ""}` : null;
  async function syncFiles() {
    if (!window.confirm("L\u01B0u l\u1EA1i v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a product: 2 file PDF (Khai b\xE1o b\u1EA3n quy\u1EC1n + Th\xF4ng tin ph\xE1t h\xE0nh) v\xE0 2 file Word (Th\xF4ng tin ph\xE1t h\xE0nh + Metadata/Lyrics)?\n\nFile c\xF9ng t\xEAn trong th\u01B0 m\u1EE5c s\u1EBD \u0111\u01B0\u1EE3c thay b\u1EB1ng b\u1EA3n m\u1EDBi (b\u1EA3n c\u0169 v\xE0o th\xF9ng r\xE1c Drive).")) return;
    setBusy(true);
    setMsg("");
    setWhat("\u0110ang l\u01B0u file v\xE0o Drive\u2026");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "sync_files", id: row.id }) });
      window.alert("\u0110\xE3 l\u01B0u file v\xE0o th\u01B0 m\u1EE5c product tr\xEAn Drive.");
    } catch (e) {
      setMsg(e.message);
    }
    setWhat("");
    setBusy(false);
  }
  async function resendToOther() {
    const to = (window.prompt("G\u1EEDi email x\xE1c nh\u1EADn (n\u1ED9i dung gi\u1ED1ng email g\u1ED1c + PDF m\u1EDBi nh\u1EA5t) t\u1EDBi email n\xE0o?\n(Email ng\u01B0\u1EDDi n\u1ED9p \u0111\xE3 l\u01B0u trong khai b\xE1o s\u1EBD KH\xD4NG b\u1ECB \u0111\u1ED5i.)", "") || "").trim().toLowerCase();
    if (!to) return;
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(to)) {
      window.alert("Email kh\xF4ng h\u1EE3p l\u1EC7.");
      return;
    }
    if (!window.confirm(`X\xE1c nh\u1EADn th\xF4ng tin v\xE0 g\u1EEDi email

G\u1EEDi email x\xE1c nh\u1EADn + file PDF t\u1EDBi ${to}, Cc leader + AR.
Email ng\u01B0\u1EDDi n\u1ED9p \u0111\xE3 l\u01B0u (${row.contact_email || "\u2014"}) gi\u1EEF nguy\xEAn.

B\u1EA5m OK \u0111\u1EC3 g\u1EEDi.`)) return;
    setBusy(true);
    setMsg("");
    setWhat("\u0110ang t\u1EA1o PDF v\xE0 g\u1EEDi email\u2026");
    try {
      const j = await resendConfirmOne(row, "", to);
      window.alert(`\u0110\xE3 g\u1EEDi email x\xE1c nh\u1EADn t\u1EDBi ${j.to}.`);
    } catch (e) {
      setMsg(e.message);
    }
    setWhat("");
    setBusy(false);
  }
  async function resendOne() {
    if (!row.contact_email) {
      window.alert("Khai b\xE1o n\xE0y ch\u01B0a c\xF3 email ng\u01B0\u1EDDi g\u1EEDi.");
      return;
    }
    if (!window.confirm(`X\xE1c nh\u1EADn th\xF4ng tin v\xE0 g\u1EEDi email

G\u1EEDi l\u1EA1i email x\xE1c nh\u1EADn (n\u1ED9i dung m\u1EDBi nh\u1EA5t + file PDF m\u1EDBi nh\u1EA5t) t\u1EDBi ${row.contact_email}, Cc leader + AR \u2014 nh\u01B0 th\u1EC3 h\u1ECD v\u1EEBa n\u1ED9p l\u1EA1i.

B\u1EA5m OK \u0111\u1EC3 g\u1EEDi.`)) return;
    setBusy(true);
    setMsg("");
    setWhat("\u0110ang t\u1EA1o PDF v\xE0 g\u1EEDi email\u2026");
    try {
      const j = await resendConfirmOne(row, "");
      window.alert(`\u0110\xE3 g\u1EEDi l\u1EA1i email x\xE1c nh\u1EADn t\u1EDBi ${j.to}.`);
    } catch (e) {
      setMsg(e.message);
    }
    setWhat("");
    setBusy(false);
  }
  async function toggleHist() {
    if (hist) {
      setHist(null);
      return;
    }
    try {
      setHist(await api(`/api/rights-declaration/admin?history=${encodeURIComponent(songKey)}`));
    } catch (e) {
      setMsg(e.message);
    }
  }
  async function fixHolderEmail() {
    const to = window.prompt("Email \u0110\xDANG c\u1EE7a ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n (link x\xE1c nh\u1EADn s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi \u0111\xE2y):", "");
    if (!to) return;
    setBusy(true);
    setMsg("");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "fix_holder_email", id: row.id, to }) });
      onChanged();
      window.alert("\u0110\xE3 \u0111\u1ED5i email v\xE0 g\u1EEDi l\u1EA1i link x\xE1c nh\u1EADn.");
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  async function undoConfirm() {
    if (!window.confirm(`Ho\xE0n t\xE1c x\xE1c nh\u1EADn \u201C${row.song_title}\u201D?

\u2022 G\u1EE1 khai b\xE1o kh\u1ECFi product ${row.release?.did || ""}
\u2022 Tr\u1EA3 l\u1EA1i c\xE1c \xF4 Copyrights \u0111\xE3 \u0111i\u1EC1n
\u2022 Xo\xE1 h\u1ED3 s\u01A1 ph\xE1t h\xE0nh \u0111\xE3 copy sang product (n\u1EBFu do l\u1EA7n x\xE1c nh\u1EADn n\xE0y t\u1EA1o)
\u2022 Ticket v\u1EC1 Pending

Product (n\u1EBFu m\u1EDBi t\u1EA1o) v\xE0 file \u0111\xE3 chuy\u1EC3n tr\xEAn Drive KH\xD4NG b\u1ECB xo\xE1.`)) return;
    setBusy(true);
    setMsg("");
    setWhat("\u0110ang ho\xE0n t\xE1c x\xE1c nh\u1EADn\u2026");
    try {
      const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "undo_confirm", id: row.id }) });
      onChanged();
      if (j.notes?.length) window.alert(j.notes.join("\n\n"));
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  async function moveTo(h) {
    if (h.id === row.release_id) {
      setQ("");
      setHits([]);
      return;
    }
    const from = row.release?.did || "";
    if (!window.confirm(`Chuy\u1EC3n \u201C${row.song_title}\u201D sang product ${h.title} (${h.did || "no DID"})?

\u2022 G\u1EE1 khai b\xE1o kh\u1ECFi product ${from || "hi\u1EC7n t\u1EA1i"} (ho\xE0n t\xE1c x\xE1c nh\u1EADn)
\u2022 X\xE1c nh\u1EADn l\u1EA1i v\xE0o product ${h.did || h.title}
\u2022 Product ${from || "c\u0169"} KH\xD4NG b\u1ECB xo\xE1 \u2014 b\u1EA1n ki\u1EC3m tra r\u1ED3i xo\xE1/\u1EA9n th\u1EE7 c\xF4ng

B\u1EA5m OK \u0111\u1EC3 chuy\u1EC3n.`)) return;
    setQ("");
    setHits([]);
    setBusy(true);
    setMsg("");
    setWhat("\u0110ang chuy\u1EC3n sang product kia (c\xF3 th\u1EC3 m\u1EA5t 10\u201330 gi\xE2y)\u2026");
    try {
      const u = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "undo_confirm", id: row.id }) });
      try {
        await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "confirm", id: row.id, release_id: h.id }) });
      } catch (e2) {
        onChanged();
        window.alert("\u0110\xE3 g\u1EE1 kh\u1ECFi product c\u0169 nh\u01B0ng ch\u01B0a x\xE1c nh\u1EADn \u0111\u01B0\u1EE3c v\xE0o product m\u1EDBi: " + e2.message + "\n\nKhai b\xE1o \u0111ang \u1EDF Pending \u2014 ch\u1ECDn product r\u1ED3i Confirm l\u1EA1i.");
        setBusy(false);
        return;
      }
      onChanged();
      window.alert(`\u0110\xE3 chuy\u1EC3n sang ${h.did || h.title}.

Product c\u0169 ${from || ""} v\u1EABn c\xF2n \u2014 h\xE3y ki\u1EC3m tra r\u1ED3i xo\xE1 ho\u1EB7c \u1EA9n n\xF3.` + (u.notes?.length ? "\n\n" + u.notes.join("\n\n") : ""));
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  async function sendDraft(variant) {
    const to = window.prompt(`G\u1EEDi email NH\xC1P (${variant === "updated" ? "b\u1EA3n c\u1EADp nh\u1EADt" : "khai b\xE1o m\u1EDBi"}) t\u1EDBi email n\xE0o? Ch\u1EC9 g\u1EEDi th\u1EED, kh\xF4ng g\u1EEDi cho kh\xE1ch.`, "suong.tuyet@vieent.com");
    if (!to) return;
    setBusy(true);
    setMsg("");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "draft_email", id: row.id, to, variant }) });
      window.alert("\u0110\xE3 g\u1EEDi email nh\xE1p t\u1EDBi " + to);
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  async function resendLink() {
    const to = window.prompt("G\u1EEDi link khai b\xE1o t\u1EDBi email n\xE0o?", row.contact_email || "");
    if (!to) return;
    setBusy(true);
    setMsg("");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "resend_link", id: row.id, to }) });
      window.alert("\u0110\xE3 g\u1EEDi l\u1EA1i link khai b\xE1o.");
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => api(`/api/rights-declaration/admin?search=${encodeURIComponent(q)}`).then((j) => setHits(j.releases || [])).catch(() => {
    }), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (lq.trim().length < 2) {
      setLhits([]);
      return;
    }
    const t = setTimeout(() => api(`/api/rights-declaration/admin?labelsearch=${encodeURIComponent(labelSearchText(lq))}`).then((j) => setLhits(j.labels || [])).catch(() => {
    }), 300);
    return () => clearTimeout(t);
  }, [lq]);
  useEffect(() => {
    const typed = row.info?.label;
    if (lmatch || relId || !typed || row.status === "confirmed" || row.status === "superseded") return;
    const key = labelKey(typed);
    if (key.length < 2) return;
    let live = true;
    api(`/api/rights-declaration/admin?labelsearch=${encodeURIComponent(labelSearchText(typed))}`).then((j) => {
      const exact = (j.labels || []).filter((n) => labelKey(n) === key);
      if (live && exact.length === 1) pickLabel(exact[0]);
    }).catch(() => {
    });
    return () => {
      live = false;
    };
  }, [row.id]);
  async function pickLabel(name) {
    setBusy(true);
    setMsg("");
    try {
      const j = await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action: "map_label", id: row.id, label: name }) });
      setLmatch(j.label);
      setLq("");
      setLhits([]);
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  async function pairInfo(action, rid) {
    try {
      let ir = info || null;
      if (action === "confirm" && rid) {
        const j = await api(`/api/release-info/admin?release=${rid}`);
        ir = j.row || ir;
      }
      if (!ir) return "";
      const want = action === "confirm" || action === "reject" ? "submitted" : action === "reopen" ? "rejected" : "";
      if (!want || ir.status !== want) return "";
      await api("/api/release-info/admin", { method: "POST", body: JSON.stringify({ action, id: ir.id }) });
    } catch (e) {
      return "B\u1EA3n quy\u1EC1n \u0111\xE3 x\u1EED l\xFD xong, nh\u01B0ng ph\u1EA7n Th\xF4ng tin ph\xE1t h\xE0nh ch\u01B0a c\u1EADp nh\u1EADt \u0111\u01B0\u1EE3c: " + e.message + " \u2014 b\xE1o dev n\u1EBFu c\xF2n th\u1EA5y n\xF3 \u1EDF tr\u1EA1ng th\xE1i c\u0169.";
    }
    return "";
  }
  async function act(action, pickedId) {
    if (busy) return;
    const rid = pickedId || relId;
    if (action === "confirm" && !rid) {
      setDlg(true);
      return;
    }
    setBusy(true);
    setMsg("");
    setWhat(action === "confirm" ? "\u0110ang x\xE1c nh\u1EADn & ghi v\xE0o product (copy file l\xEAn Drive \u2014 c\xF3 th\u1EC3 m\u1EA5t 10\u201330 gi\xE2y, vui l\xF2ng \u0111\u1EE3i)\u2026" : action === "reject" ? "\u0110ang t\u1EEB ch\u1ED1i\u2026" : action === "reopen" ? "\u0110ang m\u1EDF l\u1EA1i\u2026" : "\u0110ang x\u1EED l\xFD\u2026");
    try {
      await api("/api/rights-declaration/admin", { method: "POST", body: JSON.stringify({ action, id: row.id, release_id: rid || null }) });
      const pairErr = await pairInfo(action, rid);
      onChanged();
      if (pairErr) window.alert(pairErr);
      if (action === "resend_holder") window.alert("\u0110\xE3 g\u1EEDi l\u1EA1i link x\xE1c nh\u1EADn t\u1EDBi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n.");
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  const pill = (on, text) => /* @__PURE__ */ React.createElement("span", { key: text, className: styles.statusBadge, style: on ? { marginRight: 4, background: "#ff8a00", color: "#fff", fontWeight: 800 } : { marginRight: 4, opacity: 0.3 } }, text);
  const anyOwned = RIGHTS.some((r) => row.owned?.[r.key]), anyLicensed = RIGHTS.some((r) => row.licensed?.[r.key]);
  return /* @__PURE__ */ React.createElement("div", { "aria-busy": busy, style: { border: "1px solid var(--border)", borderRadius: 10, padding: 14, marginBottom: 12, opacity: busy ? 0.6 : 1, pointerEvents: busy ? "none" : "auto", transition: "opacity .15s" } }, busy && /* @__PURE__ */ React.createElement("div", { role: "status", style: { position: "sticky", top: 8, zIndex: 5, margin: "-4px 0 10px", padding: "8px 12px", borderRadius: 8, background: "rgba(255,138,0,0.14)", border: "1px solid #ff8a00", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { className: "spin-dot", style: { display: "inline-block", width: 12, height: 12, border: "2px solid #ff8a00", borderTopColor: "transparent", borderRadius: "50%", animation: "ops-spin 0.8s linear infinite" } }), what || "\u0110ang x\u1EED l\xFD\u2026"), /* @__PURE__ */ React.createElement("style", null, "@keyframes ops-spin { to { transform: rotate(360deg); } }"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15, cursor: "pointer" }, onClick: () => setPanel(true), title: "B\u1EA5m \u0111\u1EC3 xem t\u1EA5t c\u1EA3 th\xF4ng tin kh\xE1ch \u0111\xE3 \u0111i\u1EC1n" }, row.song_title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, "S\xE1ng t\xE1c: ", row.composer || "\u2014", " \xB7 Tr\xECnh b\xE0y: ", row.performer || "\u2014", " \xB7 Producer: ", row.producer || "\u2014", " \xB7 Mixer: ", row.mixer || "\u2014")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", textAlign: "right" } }, fmt(row.created_at), /* @__PURE__ */ React.createElement("br", null), "Ng\u01B0\u1EDDi k\xFD: ", row.signer_name, row.contact_email ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("br", null), row.contact_email) : null)), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 12 } }, anyOwned && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "S\u1EDF h\u1EEFu:"), " ", RIGHTS.map((r) => pill(!!row.owned?.[r.key], r.vi))), anyLicensed && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p:"), " ", RIGHTS.map((r) => pill(!!row.licensed?.[r.key], row.licensed?.[r.key] && row.licensed_until?.[r.key] ? `${r.vi} \xB7 \u0111\u1EBFn ${row.licensed_until[r.key].split("-").reverse().join("/")}` : r.vi))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, "N\u1EC1n t\u1EA3ng:"), " ", row.platforms === "all" ? "T\u1EA5t c\u1EA3" : row.platforms === "some" ? `M\u1ED9t s\u1ED1: ${row.platforms_note || "?"}` : "\u2014", " \xB7 ", /* @__PURE__ */ React.createElement("b", null, "Th\u1EDDi h\u1EA1n:"), " ", row.term === "perpetual" ? "V\u0129nh vi\u1EC5n" : `C\xF3 th\u1EDDi h\u1EA1n ${row.term_note || ""}`), row.proof && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, "Minh ch\u1EE9ng:"), " ", /* @__PURE__ */ React.createElement(Linkified, { text: row.proof })), row.verify_audit && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 12 } }, /* @__PURE__ */ React.createElement("b", null, row.verify_audit.unverified ? "Email:" : "X\xE1c minh email:"), " ", row.verify_audit.unverified ? "\u25CF" : "\u2713", " ", row.verify_audit.email, " \xB7 ", fmt(row.verify_audit.verified_at), " \xB7 IP ", row.verify_audit.ip, " \xB7 ", [row.verify_audit.city, row.verify_audit.country].filter(Boolean).join(", ") || "?", " \xB7 ", row.verify_audit.device, " / ", row.verify_audit.os, " / ", row.verify_audit.browser, row.verify_audit.agreements && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 2 } }, /* @__PURE__ */ React.createElement("b", null, "\u0110\xE3 t\xEDch \u0111\u1ED3ng \xFD:"), " ", [["consent", "ghi nh\u1EADn thi\u1EBFt b\u1ECB"], ["truth", "cam k\u1EBFt th\xF4ng tin / quy\u1EC1n s\u1EDF h\u1EEFu"], ["terms", "\u0111i\u1EC1u kho\u1EA3n & ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n"], ["ai_policy", "quy \u0111\u1ECBnh nh\u1EA1c AI"]].map(([k, l]) => `${row.verify_audit.agreements[k] ? "\u2713" : "\u2717"} ${l}`).join(" \xB7 "), " \xB7 ", fmt(row.verify_audit.agreements.at), row.verify_audit.agreements.form_lang ? ` \xB7 ${row.verify_audit.agreements.form_lang}` : ""), row.pdf_sha256 && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 SHA-256 PDF: ", /* @__PURE__ */ React.createElement("code", { title: row.pdf_sha256 }, row.pdf_sha256.slice(0, 12), "\u2026"))), row.holder_name && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, "Ch\u1EE7 s\u1EDF h\u1EEFu x\xE1c nh\u1EADn:"), " ", row.holder_name, " (", row.holder_email, ")", " ", /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { background: row.sign_status === "signed" ? "rgba(46,125,50,0.15)" : row.sign_status === "declined" ? "rgba(209,59,59,0.15)" : "rgba(255,167,38,0.15)" } }, { signed: "\u2713 \u0110\xE3 x\xE1c nh\u1EADn", sent: "\u23F3 Ch\u1EDD ch\u1EE7 s\u1EDF h\u1EEFu x\xE1c nh\u1EADn", declined: "\u2715 T\u1EEB ch\u1ED1i", not_configured: "Ch\u01B0a b\u1EADt e-sign", none: "\u2014" }[row.sign_status] || row.sign_status, row.sign_test ? " \xB7 TEST" : ""), row.signed_pdf_url && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: row.signed_pdf_url, target: "_blank", rel: "noreferrer" }, "\u{1F4C4} B\u1EA3n \u0111\xE3 k\xFD (Drive)")), row.sign_status !== "signed" && row.sign_provider !== "dropbox" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, style: { marginLeft: 8, padding: "2px 8px", fontSize: 12 }, onClick: fixHolderEmail, disabled: busy }, "\u270E S\u1EEDa email & g\u1EEDi l\u1EA1i"), row.sign_status === "sent" && row.sign_provider !== "dropbox" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, style: { marginLeft: 8, padding: "2px 8px", fontSize: 12 }, onClick: () => act("resend_holder"), disabled: busy }, "\u2709 G\u1EEDi l\u1EA1i link"), row.holder_audit && !row.holder_audit.declined && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, marginTop: 2 } }, "G\xF5 t\xEAn: ", /* @__PURE__ */ React.createElement("b", null, row.holder_audit.typed_name), " \xB7 ", fmt(row.signed_at), " \xB7 IP ", row.holder_audit.ip, " \xB7 ", [row.holder_audit.city, row.holder_audit.country].filter(Boolean).join(", ") || "?", " \xB7 ", row.holder_audit.device, " / ", row.holder_audit.os, " / ", row.holder_audit.browser, row.holder_audit.confirm_hash && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 hash ", /* @__PURE__ */ React.createElement("code", { title: row.holder_audit.confirm_hash }, row.holder_audit.confirm_hash.slice(0, 12), "\u2026")))), row.change_reason && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, "L\xFD do thay \u0111\u1ED5i:"), " ", /* @__PURE__ */ React.createElement(Linkified, { text: row.change_reason })), row.replace_reason && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, "L\xFD do xo\xE1 b\u1EA3n c\u0169:"), " ", /* @__PURE__ */ React.createElement(Linkified, { text: row.replace_reason })), row.status === "superseded" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, color: "#ff9d5c" } }, "B\u1EA3n n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c thay b\u1EB1ng khai b\xE1o m\u1EDBi (v\u1EABn \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu)."), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, row.pdf_url ? /* @__PURE__ */ React.createElement("a", { href: row.pdf_url, target: "_blank", rel: "noreferrer" }, "\u{1F4C4} Open signed PDF (Drive)") : /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c" } }, "No PDF stored \u2014 ask the sender for their downloaded copy"))), (() => {
    const inline = row.info && Object.keys(row.info).length ? { answers: row.info, docs: {}, release: row.release || null } : null;
    const shown = info || inline;
    const st = info ? { submitted: "Pending", confirmed: "Confirmed", rejected: "Rejected" }[info.status] || info.status : inline ? "G\u1EEDi c\xF9ng khai b\xE1o" : "";
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 12, marginBottom: 4 } }, "Th\xF4ng tin ph\xE1t h\xE0nh ", st && /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { marginLeft: 6 } }, st)), shown ? /* @__PURE__ */ React.createElement(InfoSummary, { row: shown }) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#ff9d5c" } }, "Ch\u01B0a c\xF3 th\xF4ng tin ph\xE1t h\xE0nh cho s\u1EA3n ph\u1EA9m n\xE0y (kh\xE1ch ch\u01B0a \u0111i\u1EC1n ph\u1EA7n 2 c\u1EE7a form)."));
  })(), !relId && row.status !== "confirmed" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, padding: "8px 10px", border: `1px solid ${lmatch ? "var(--border)" : "#ff9d5c"}`, borderRadius: 8, fontSize: 12 } }, /* @__PURE__ */ React.createElement("b", null, "Ch\u01B0a kh\u1EDBp b\xE0i \u2192 ph\u1EA3i kh\u1EDBp label:"), " kh\xE1ch ghi \u201C", row.info?.label || "\u2014", "\u201D", " ", lmatch ? /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { background: "rgba(46,125,50,0.15)" } }, "\u2713 \u0111\xE3 kh\u1EDBp: ", lmatch) : /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c" } }, "ch\u01B0a kh\u1EDBp"), /* @__PURE__ */ React.createElement("div", { style: { position: "relative", marginTop: 6 } }, /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { width: 260, padding: "4px 8px", fontSize: 12 }, placeholder: "G\xF5 t\xEAn label trong danh s\xE1ch Labels", value: lq, onChange: (e) => setLq(e.target.value) }), lhits.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", zIndex: 10, top: "100%", left: 0, width: 300, background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 8, maxHeight: 220, overflowY: "auto" } }, lhits.map((n) => /* @__PURE__ */ React.createElement("div", { key: n, style: { padding: "6px 10px", cursor: "pointer", fontSize: 12 }, onClick: () => pickLabel(n) }, n))))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 12 } }, "Product:"), relId ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Link, { href: `/releases/${relId}`, className: styles.rowLink, style: { fontSize: 12 } }, relLabel || relId), /* @__PURE__ */ React.createElement(Link, { href: `/releases/${relId}?tab=info`, className: styles.btnSmall, style: { textDecoration: "none", fontSize: 12 }, title: "M\u1EDF trang chi ti\u1EBFt s\u1EA3n ph\u1EA9m (tab H\u1ED3 s\u01A1 ph\xE1t h\xE0nh)" }, "\u{1F4C2} M\u1EDF trang s\u1EA3n ph\u1EA9m")) : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, "not linked"), row.status !== "superseded" && /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { width: 240, padding: "4px 8px", fontSize: 12 }, placeholder: row.status === "confirmed" ? "Chuy\u1EC3n sang product kh\xE1c \u2014 g\xF5 title / DID / artist" : "Change product \u2014 type title / DID / artist", value: q, onChange: (e) => setQ(e.target.value) }), hits.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", zIndex: 10, top: "100%", left: 0, width: 360, background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 8, maxHeight: 220, overflowY: "auto" } }, hits.map((h) => /* @__PURE__ */ React.createElement("div", { key: h.id, style: { padding: "6px 10px", cursor: "pointer", fontSize: 12 }, onClick: () => {
    if (row.status === "confirmed") {
      moveTo(h);
      return;
    }
    setRelId(h.id);
    setRelLabel(`${h.title} \u2014 ${h.main_artist || ""} (${h.did || "no DID"})`);
    setQ("");
    setHits([]);
  } }, h.title, " \u2014 ", h.main_artist || "", " ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, h.did)))))), (row.status === "pending" || row.status === "confirmed") && /* @__PURE__ */ React.createElement(AltEmailBlock, { row, onChanged }), dlg && /* @__PURE__ */ React.createElement(ConfirmDialog, { row, label: lmatch, onClose: () => setDlg(false), onPick: (h) => {
    setDlg(false);
    setRelId(h.id);
    setRelLabel(`${h.title} \u2014 ${h.main_artist || ""} (${h.did || "no DID"})`);
    act("confirm", h.id);
  } }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, row.status === "pending" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: () => act("confirm"), disabled: busy }, busy && what.startsWith("\u0110ang x\xE1c nh\u1EADn") ? "\u23F3 \u0110ang x\xE1c nh\u1EADn\u2026" : "\u2713 Confirm B\u1EA3n quy\u1EC1n + Th\xF4ng tin ph\xE1t h\xE0nh"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => act("reject"), disabled: busy }, "Reject")), row.status === "confirmed" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: undoConfirm, disabled: busy, title: "G\u1EE1 kh\u1ECFi product \u0111\xE3 g\u1EAFn nh\u1EA7m v\xE0 \u0111\u01B0a ticket v\u1EC1 Pending" }, "\u21A9 Ho\xE0n t\xE1c x\xE1c nh\u1EADn"), row.status !== "pending" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge }, row.status === "confirmed" ? `Confirmed ${fmt(row.confirmed_at)}${row.confirmed_by_name ? ` \xB7 ${row.confirmed_by_name}` : ""}` : row.status === "superseded" ? "Replaced" : `Rejected ${fmt(row.confirmed_at)}`), row.status === "rejected" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => act("reopen"), disabled: busy }, "Reopen")), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setPanel(true) }, "\u{1F50E} Xem t\u1EA5t c\u1EA3"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: resendLink, disabled: busy }, "\u2709 G\u1EEDi l\u1EA1i link khai b\xE1o"), row.status !== "superseded" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: resendOne, disabled: busy, title: "G\u1EEDi l\u1EA1i email x\xE1c nh\u1EADn v\u1EDBi d\u1EEF li\u1EC7u v\xE0 PDF m\u1EDBi nh\u1EA5t t\u1EDBi email ng\u01B0\u1EDDi g\u1EEDi \u0111\u1EA7u ti\xEAn (Cc leader + AR)" }, "\u2709 G\u1EEDi l\u1EA1i email x\xE1c nh\u1EADn"), row.release_id && row.status !== "superseded" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: syncFiles, disabled: busy, title: "L\u01B0u l\u1EA1i 2 PDF + 2 file Word v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a product (d\xF9ng khi x\xE1c nh\u1EADn b\u1ECB \u0111\u1EE9t gi\u1EEFa ch\u1EEBng ho\u1EB7c Drive l\u1ED7i)" }, "\u{1F4C1} \u0110\u1ED3ng b\u1ED9 file v\xE0o th\u01B0 m\u1EE5c product"), row.status !== "superseded" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: resendToOther, disabled: busy, title: "Ng\u01B0\u1EDDi n\u1ED9p nh\u1EADp sai email? G\u1EEDi email x\xE1c nh\u1EADn (b\u1EA3n g\u1ED1c) + PDF t\u1EDBi m\u1ED9t email kh\xE1c, Cc leader + AR. Email \u0111\xE3 l\u01B0u kh\xF4ng \u0111\u1ED5i." }, "\u2709 G\u1EEDi email x\xE1c nh\u1EADn t\u1EDBi email kh\xE1c"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => sendDraft("new"), disabled: busy, title: "Email nh\xE1p \u0111\u1EC3 ki\u1EC3m tra n\u1ED9i dung m\u1EDBi \u2014 ch\u01B0a d\xF9ng cho kh\xE1ch" }, "\u{1F4DD} Email nh\xE1p (m\u1EDBi)"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => sendDraft("updated"), disabled: busy, title: "Email nh\xE1p b\u1EA3n c\u1EADp nh\u1EADt \u2014 ch\u01B0a d\xF9ng cho kh\xE1ch" }, "\u{1F4DD} Email nh\xE1p (c\u1EADp nh\u1EADt)"), songKey && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: toggleHist }, hist ? "\u1EA8n l\u1ECBch s\u1EED" : "L\u1ECBch s\u1EED thay \u0111\u1ED5i"), msg && /* @__PURE__ */ React.createElement("span", { style: { color: "#d13b3b", fontSize: 12 } }, msg)), panel && /* @__PURE__ */ React.createElement(DetailPanel, { row, onClose: () => setPanel(false) }), hist && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 12, borderTop: "1px solid var(--border)", paddingTop: 8 } }, /* @__PURE__ */ React.createElement("b", null, "C\xE1c phi\xEAn b\u1EA3n khai b\xE1o (", hist.versions.length, ")"), hist.versions.map((v) => /* @__PURE__ */ React.createElement("div", { key: v.id }, fmt(v.created_at), " \xB7 ", v.status, " \xB7 ", v.signer_name, " \xB7 ", v.contact_email || "\u2014", v.change_reason ? ` \xB7 l\xFD do: ${v.change_reason}` : "", v.pdf_url && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: v.pdf_url, target: "_blank", rel: "noreferrer" }, "PDF")))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("b", null, "Nh\u1EADt k\xFD")), hist.log.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)" } }, "Ch\u01B0a c\xF3.") : hist.log.map((l) => /* @__PURE__ */ React.createElement("div", { key: l.id }, fmt(l.created_at), " \xB7 ", /* @__PURE__ */ React.createElement("b", { style: /_failed$/.test(l.action) ? { color: "#d12a1c" } : void 0 }, /_failed$/.test(l.action) ? "\u26A0 " : "", l.action), l.actor ? ` \xB7 ${l.actor}` : "", l.reason ? ` \xB7 "${l.reason}"` : "", l.ip ? ` \xB7 IP ${l.ip}` : ""))));
}
export default function RightsTicketBoard() {
  const [view, setView] = useState("rights");
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const [sq, setSq] = useState("");
  const [resendOpen, setResendOpen] = useState(false);
  const [repairOpen, setRepairOpen] = useState(false);
  const [focusId, setFocusId] = useState("");
  useEffect(() => {
    try {
      const u = new URLSearchParams(window.location.search);
      const i = u.get("id");
      if (i && /^[0-9a-f-]{36}$/i.test(i)) setFocusId(i);
      if (u.get("view") === "phaisinh") setView("phaisinh");
      const t0 = u.get("tab");
      const t = t0 === "submitted" ? "pending" : t0;
      if (t && ["pending", "confirmed", "rejected", "archived", "superseded", "all"].includes(t)) setTab(t);
    } catch (e) {
    }
  }, []);
  const [counts, reloadCounts] = useRightsCounts();
  useEffect(() => {
    const t = setTimeout(() => setSq(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [infoRows, setInfoRows] = useState([]);
  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const infoList = { pending: "submitted", confirmed: "confirmed", rejected: "rejected", archived: "archived", all: "all" }[tab];
      const [rj, ij] = await Promise.all([
        api(`/api/rights-declaration/admin?list=${tab}${focusId ? `&id=${focusId}` : ""}${sq ? `&q=${encodeURIComponent(sq)}` : ""}`),
        infoList && !focusId ? api(`/api/release-info/admin?list=${infoList}${sq ? `&q=${encodeURIComponent(sq)}` : ""}`).catch(() => ({ rows: [] })) : Promise.resolve({ rows: [] })
      ]);
      setRows(rj.rows || []);
      setInfoRows(ij.rows || []);
    } catch (e) {
      setErr(e.message);
      setRows([]);
      setInfoRows([]);
    }
    setLoading(false);
  }, [tab, sq, focusId]);
  useEffect(() => {
    load();
  }, [load]);
  const reloadAll = useCallback(async () => {
    await load();
    reloadCounts();
  }, [load, reloadCounts]);
  const tabNum = { pending: counts?.merged?.pending ?? counts?.rights?.pending, rejected: counts?.merged?.rejected ?? counts?.rights?.rejected, archived: counts?.merged?.archived ?? counts?.rights?.archived };
  const infoByRel = /* @__PURE__ */ new Map();
  infoRows.forEach((r) => {
    if (r.release_id) infoByRel.set(r.release_id, r);
  });
  const rightsRel = new Set(rows.map((r) => r.release_id).filter(Boolean));
  const soloInfo = infoRows.filter((r) => !r.release_id || !rightsRel.has(r.release_id));
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement(TypeSwitcher, { kind: "ticket", current: "rights_declaration" }), /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Tickets"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "X\xE1c nh\u1EADn s\u1EA3n ph\u1EA9m m\u1EDBi: b\u1EA3n quy\u1EC1n + th\xF4ng tin ph\xE1t h\xE0nh"), /* @__PURE__ */ React.createElement("style", null, "@keyframes rcPulse2{0%,100%{box-shadow:0 0 0 0 rgba(255,122,26,0)}50%{box-shadow:0 0 0 6px rgba(255,122,26,.28)}}@media (prefers-reduced-motion:reduce){.rc-pulse2{animation:none!important}}"), counts && (() => {
    const newProd = counts.merged?.pending ?? (counts.rights?.pending || 0) + (counts.info?.pending || 0), ps = counts.phaiSinh?.pending || 0;
    const tile = (label, n, sub, go) => /* @__PURE__ */ React.createElement("button", { type: "button", onClick: go, className: n > 0 ? "rc-pulse2" : void 0, style: { textAlign: "left", cursor: "pointer", padding: "12px 20px", borderRadius: 14, border: n > 0 ? "2px solid #ff7a1a" : "1px solid var(--border)", background: n > 0 ? "rgba(255,122,26,.10)" : "transparent", color: "inherit", animation: n > 0 ? "rcPulse2 1.4s ease-in-out infinite" : void 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, opacity: 0.7 } }, label), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 28, fontWeight: 800, lineHeight: 1.1, color: n > 0 ? "#ff7a1a" : "inherit" } }, n), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.65 } }, sub));
    return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 } }, tile("S\u1EA3n ph\u1EA9m m\u1EDBi ch\u1EDD x\u1EED l\xFD", newProd, `Reject ${counts.merged?.rejected ?? counts.rights?.rejected ?? 0} \xB7 Archived ${counts.merged?.archived ?? counts.rights?.archived ?? 0}`, () => {
      setView("rights");
      setTab("pending");
    }), tile("Ph\xE1i sinh ch\u1EDD x\u1EED l\xFD", ps, `Reject ${counts.phaiSinh?.rejected || 0} \xB7 Archived ${counts.phaiSinh?.archived || 0}`, () => setView("phaisinh")));
  })(), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" } }, [["rights", "S\u1EA3n ph\u1EA9m m\u1EDBi", counts?.merged?.pending ?? counts?.rights?.pending], ["phaisinh", "Ph\xE1i sinh", counts?.phaiSinh?.pending]].map(([k, l, n]) => /* @__PURE__ */ React.createElement("button", { key: k, className: view === k ? styles.btnPrimary || styles.btnSecondary : styles.btnSecondary, onClick: () => setView(k) }, l, n ? ` (${n})` : "")), /* @__PURE__ */ React.createElement(Link, { href: "/tickets/yeu-cau-doi-tac", style: { alignSelf: "center", fontSize: 12, marginLeft: 6 } }, "Y\xEAu c\u1EA7u kh\xE1c t\u1EEB \u0111\u1ED1i t\xE1c", counts?.requests?.pending ? ` (${counts.requests.pending})` : "", " \u2192")), resendOpen && /* @__PURE__ */ React.createElement(ResendDialog, { onClose: () => setResendOpen(false) }), repairOpen && /* @__PURE__ */ React.createElement(RepairDialog, { onClose: () => {
    setRepairOpen(false);
    reloadCounts && reloadCounts();
  } }), view === "phaisinh" ? /* @__PURE__ */ React.createElement(PhaiSinhInbox, { embedded: true, onChanged: reloadCounts }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginBottom: 14 } }, "Sent by artists through the public form (/newproject). Per-release links (Copyrights tab) pre-fill the product. Check the answers and the signed PDF, make sure the product is right, then Confirm \u2014 it is written onto the release (Rights declaration block, plus empty Copyright-checklist fields)."), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setResendOpen(true) }, "\u2709 Resend confirm email"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setRepairOpen(true), title: "T\xECm c\xE1c khai b\xE1o Confirmed b\u1ECB \u0111\u1EE9t gi\u1EEFa ch\u1EEBng (kh\xF4ng c\xF3 d\xF2ng nh\u1EADt k\xFD) v\xE0 ho\xE0n t\u1EA5t: ticket COMPLETE + PDF + Word v\xE0o Drive" }, "\u{1F6E0} S\u1EEDa Confirmed b\u1ECB \u0111\u1EE9t"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => {
    const u = `${window.location.origin}/newproject`;
    navigator.clipboard?.writeText(u).then(() => alert(`Public form link copied:
${u}`)).catch(() => window.prompt("Copy this link", u));
  } }, "\u{1F517} Copy public form link"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "var(--text-faint)", marginLeft: 8 } }, "One link for everyone \u2014 blank form each time. Pick the product when you confirm.")), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { maxWidth: 360, marginBottom: 10 }, placeholder: "T\xECm b\xE0i h\xE1t / ngh\u1EC7 s\u0129 / DID (b\u1ECF qua d\u1EA5u, hoa th\u01B0\u1EDDng)", value: search, onChange: (e) => setSearch(e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" } }, TABS.map(([k, label]) => /* @__PURE__ */ React.createElement("button", { key: k, className: styles.tabBtn, onClick: () => setTab(k), style: { fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "2px solid var(--accent)" : "2px solid transparent" } }, label, tabNum[k] != null ? ` (${tabNum[k]})` : ""))), tab === "archived" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 10 } }, "Archived: \u0111\xE3 reject v\xE0 h\u01A1n 30 ng\xE0y kh\xF4ng c\xF3 thao t\xE1c n\xE0o (m\u1EDF l\u1EA1i, g\u1EEDi l\u1EA1i link, email\u2026). V\u1EABn c\xF2n nguy\xEAn \u2014 b\u1EA5m Reopen n\u1EBFu c\u1EA7n m\u1EDF l\u1EA1i."), tab === "rejected" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 10 } }, "Rejected: \u0111\xE3 reject, ch\u01B0a c\xF3 ph\u1EA3n h\u1ED3i \u2014 sau 30 ng\xE0y kh\xF4ng thao t\xE1c s\u1EBD chuy\u1EC3n sang Archived."), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#d13b3b", marginBottom: 10 } }, err), focusId && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, marginBottom: 8 } }, "\u0110ang xem 1 ticket \u0111\u01B0\u1EE3c g\u1EEDi qua link. ", /* @__PURE__ */ React.createElement("a", { href: "#", onClick: (e) => {
    e.preventDefault();
    setFocusId("");
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch (x) {
    }
  } }, "Xem t\u1EA5t c\u1EA3")), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : rows.length === 0 && soloInfo.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Kh\xF4ng c\xF3 khai b\xE1o n\xE0o", sq ? " kh\u1EDBp t\xECm ki\u1EBFm" : "", ".") : /* @__PURE__ */ React.createElement(React.Fragment, null, rows.map((r) => /* @__PURE__ */ React.createElement(Row, { key: r.id, row: r, info: r.release_id ? infoByRel.get(r.release_id) || null : null, onChanged: reloadAll })), soloInfo.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 800, margin: "14px 0 6px" } }, "Ch\u1EC9 c\xF3 Th\xF4ng tin ph\xE1t h\xE0nh (", soloInfo.length, ") \u2014 ch\u01B0a c\xF3 khai b\xE1o b\u1EA3n quy\u1EC1n \u0111i k\xE8m"), soloInfo.map((r) => /* @__PURE__ */ React.createElement(InfoCard, { key: r.id, row: r, onChanged: reloadAll })))))));
}
