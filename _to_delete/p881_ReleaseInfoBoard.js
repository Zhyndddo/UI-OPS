"use client";
import { Linkified } from "./Linkify";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabaseClient";
import LoadingSkeleton from "./LoadingSkeleton";
import { infoBlocks } from "./releaseInfoDocs";
import { useRightsCounts } from "./RightsCounters";
import styles from "../app/shared.module.css";
const TABS = [["submitted", "Pending"], ["confirmed", "Confirmed"], ["rejected", "Rejected"], ["archived", "Archived"], ["all", "All"]];
const fmt = (s) => s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
async function api(path, opts = {}) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}`, ...opts.headers || {} } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
  return j;
}
const isUrl = (v) => /^https?:\/\//i.test(String(v || ""));
function Card({ row, onChanged, showRelease = true }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState(null);
  const a = row.answers || {};
  async function askConfirm() {
    setPlan({ loading: true });
    setMsg("");
    try {
      const j = await api("/api/release-info/admin", { method: "POST", body: JSON.stringify({ action: "preview", id: row.id }) });
      setPlan({ items: j.items || [], note: j.note || [] });
    } catch (e) {
      setPlan({ err: e.message });
    }
  }
  const rel = row.release;
  async function act(action) {
    setBusy(true);
    setMsg("");
    try {
      const j = await api("/api/release-info/admin", { method: "POST", body: JSON.stringify({ action, id: row.id }) });
      if (action === "confirm") setMsg((j.filled?.length ? `\u0110\xE3 x\xE1c nh\u1EADn. \u0110\xE3 \u0111i\u1EC1n v\xE0o s\u1EA3n ph\u1EA9m: ${j.filled.join(", ")}.` : "\u0110\xE3 x\xE1c nh\u1EADn (c\xE1c \xF4 c\u1EE7a s\u1EA3n ph\u1EA9m \u0111\xE3 c\xF3 d\u1EEF li\u1EC7u n\xEAn kh\xF4ng ghi \u0111\xE8).") + (j.note?.length ? ` \u26A0\uFE0F ${j.note.join("; ")}.` : ""));
      onChanged();
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  }
  const all = infoBlocks(a);
  const start = all.findIndex((b) => b.t === "h1" && b.text.startsWith("03."));
  const detail = start >= 0 ? all.slice(start + 1) : all;
  const docs = row.docs || {};
  return /* @__PURE__ */ React.createElement("div", { "aria-busy": busy, style: { border: "1px solid var(--border)", borderRadius: 10, padding: 14, marginBottom: 12, opacity: busy ? 0.6 : 1, pointerEvents: busy ? "none" : "auto", transition: "opacity .15s" } }, busy && /* @__PURE__ */ React.createElement("div", { role: "status", style: { position: "sticky", top: 8, zIndex: 5, margin: "-4px 0 10px", padding: "8px 12px", borderRadius: 8, background: "rgba(255,138,0,0.14)", border: "1px solid #ff8a00", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { className: "spin-dot", style: { display: "inline-block", width: 12, height: 12, border: "2px solid #ff8a00", borderTopColor: "transparent", borderRadius: "50%", animation: "ops-spin 0.8s linear infinite" } }), "\u0110ang x\u1EED l\xFD\u2026 vui l\xF2ng \u0111\u1EE3i (kh\xF4ng \u0111\xF3ng trang)"), /* @__PURE__ */ React.createElement("style", null, "@keyframes ops-spin { to { transform: rotate(360deg); } }"), plan && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 1e3, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, onClick: () => setPlan(null) }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 12, padding: 18, width: "min(620px, 100%)", maxHeight: "88vh", overflowY: "auto" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "D\u1EEF li\u1EC7u s\u1EBD \u0111\u01B0\u1EE3c \u0111i\u1EC1n v\xE0o s\u1EA3n ph\u1EA9m"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 4 } }, "Ch\u1EC9 \u0111i\u1EC1n c\xE1c \xF4 c\xF2n TR\u1ED0NG c\u1EE7a s\u1EA3n ph\u1EA9m; \xF4 \u0111\xE3 c\xF3 d\u1EEF li\u1EC7u \u0111\u01B0\u1EE3c gi\u1EEF nguy\xEAn."), plan.loading && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 13 } }, "\u0110ang ki\u1EC3m tra\u2026"), plan.err && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, color: "#ff5c5c", fontSize: 13 } }, plan.err), plan.items && /* @__PURE__ */ React.createElement(React.Fragment, null, plan.items.filter((x) => x.fill).length === 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 13 } }, "Kh\xF4ng c\xF3 \xF4 n\xE0o c\u1EA7n \u0111i\u1EC1n (s\u1EA3n ph\u1EA9m \u0111\xE3 c\xF3 d\u1EEF li\u1EC7u ho\u1EB7c form kh\xF4ng c\xF3 th\xF4ng tin)."), plan.items.filter((x) => x.fill).map((x) => /* @__PURE__ */ React.createElement("div", { key: x.key, style: { marginTop: 8, padding: "7px 10px", border: "1px solid #2e7d32", borderRadius: 8, fontSize: 13 } }, "\u2705 ", /* @__PURE__ */ React.createElement("b", null, x.label), ": ", x.form)), plan.items.filter((x) => !x.fill).length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 12, fontWeight: 700 } }, "Gi\u1EEF nguy\xEAn (s\u1EA3n ph\u1EA9m \u0111\xE3 c\xF3 d\u1EEF li\u1EC7u):"), plan.items.filter((x) => !x.fill).map((x) => /* @__PURE__ */ React.createElement("div", { key: x.key, style: { marginTop: 6, padding: "6px 10px", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, opacity: 0.85 } }, /* @__PURE__ */ React.createElement("b", null, x.label), ": s\u1EA3n ph\u1EA9m \u201C", x.current, "\u201D \xB7 form \u201C", x.form, "\u201D")), plan.note.map((n, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { marginTop: 8, fontSize: 12, color: "#ff9d5c" } }, "\u26A0 ", n))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, display: "flex", gap: 8, justifyContent: "flex-end" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setPlan(null) }, "H\u1EE7y"), plan.items && /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: () => {
    setPlan(null);
    act("confirm");
  }, disabled: busy }, "\u2713 X\xE1c nh\u1EADn & \u0111i\u1EC1n")))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 15 } }, a.song_title || rel?.title || "\u2014"), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 12 } }, a.performer || rel?.main_artist || "", rel?.did ? ` \xB7 ${rel.did}` : ""), a.sender_name && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12 } }, "\u{1F464} Ng\u01B0\u1EDDi g\u1EEDi: ", /* @__PURE__ */ React.createElement("b", null, a.sender_name), a.contact_email ? ` \xB7 ${a.contact_email}` : ""), row.source === "demo" && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, padding: "1px 6px", borderRadius: 6, background: "#fff4d6", color: "#7a5b00" } }, "DEMO"), /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge }, row.status === "submitted" ? "Pending" : row.status), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 12 } }, "G\u1EEDi ", fmt(row.submitted_at || row.updated_at), row.confirmed_at ? ` \xB7 x\u1EED l\xFD ${fmt(row.confirmed_at)}${row.confirmed_by_name ? " b\u1EDFi " + row.confirmed_by_name : ""}` : "")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, marginTop: 6, color: "var(--text-faint)" } }, "Ph\xE1t h\xE0nh: ", [a.release_date && a.release_date.split("-").reverse().join("/"), a.release_time].filter(Boolean).join(" ") || "\u2014", " \xB7 Th\u1EC3 lo\u1EA1i: ", (a.genres || []).filter(Boolean).join(", ") || "\u2014", " \xB7 Lo\u1EA1i d\u1EF1 \xE1n: ", a.project_kind || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8, fontSize: 12 } }, docs.pdf && /* @__PURE__ */ React.createElement("a", { href: docs.pdf, target: "_blank", rel: "noreferrer" }, "\u{1F4C4} PDF (Drive)"), docs.info_docx && /* @__PURE__ */ React.createElement("a", { href: docs.info_docx, target: "_blank", rel: "noreferrer" }, "\u{1F4DD} Th\xF4ng tin ph\xE1t h\xE0nh (Drive)"), docs.metadata_docx && /* @__PURE__ */ React.createElement("a", { href: docs.metadata_docx, target: "_blank", rel: "noreferrer" }, "\u{1F4DD} Metadata / Lyrics (Drive)"), rel?.drive_link && /* @__PURE__ */ React.createElement("a", { href: rel.drive_link, target: "_blank", rel: "noreferrer" }, "\u{1F4C1} Th\u01B0 m\u1EE5c s\u1EA3n ph\u1EA9m"), showRelease && row.release_id && /* @__PURE__ */ React.createElement(Link, { href: `/releases/${row.release_id}` }, "\u2197 M\u1EDF s\u1EA3n ph\u1EA9m"), !docs.pdf && !docs.info_docx && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "Ch\u01B0a c\xF3 file t\xE0i li\u1EC7u tr\xEAn Drive.")), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: () => setOpen((o) => !o) }, open ? "\u1EA8n chi ti\u1EBFt" : "Xem chi ti\u1EBFt \u0111\xE3 \u0111i\u1EC1n")), open && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 12, lineHeight: 1.6, borderTop: "1px solid var(--border)", paddingTop: 8 } }, detail.map((b, i) => b.t === "h2" ? /* @__PURE__ */ React.createElement("div", { key: i, style: { fontWeight: 800, marginTop: 8 } }, b.text) : b.t === "kv" ? /* @__PURE__ */ React.createElement("div", { key: i }, /* @__PURE__ */ React.createElement("b", null, b.k, ":"), " ", /* @__PURE__ */ React.createElement(Linkified, { text: b.v })) : b.t === "gap" ? null : /* @__PURE__ */ React.createElement("div", { key: i, style: { color: "var(--text-faint)" } }, /* @__PURE__ */ React.createElement(Linkified, { text: b.text })))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, row.status === "submitted" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary || styles.btnSecondary, onClick: askConfirm, disabled: busy }, busy ? "\u23F3 \u0110ang x\xE1c nh\u1EADn\u2026" : "\u2713 Confirm & fill empty product fields"), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => act("reject"), disabled: busy }, "Reject")), row.status !== "submitted" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => act("reopen"), disabled: busy }, "Reopen"), msg && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: msg.startsWith("\u0110\xE3") ? "var(--text-faint)" : "#d13b3b" } }, msg)));
}
export { Card as InfoCard };
export function InfoSummary({ row }) {
  const [open, setOpen] = useState(false);
  const a = row.answers || {}, docs = row.docs || {}, rel = row.release;
  const all = infoBlocks(a);
  const start = all.findIndex((b) => b.t === "h1" && b.text.startsWith("03."));
  const detail = start >= 0 ? all.slice(start + 1) : all;
  return /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, lineHeight: 1.6 } }, /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)" } }, "Ph\xE1t h\xE0nh: ", [a.release_date && a.release_date.split("-").reverse().join("/"), a.release_time].filter(Boolean).join(" ") || "\u2014", " \xB7 Th\u1EC3 lo\u1EA1i: ", (a.genres || []).filter(Boolean).join(", ") || "\u2014", " \xB7 Lo\u1EA1i d\u1EF1 \xE1n: ", a.project_kind || "\u2014", a.sender_name ? ` \xB7 Ng\u01B0\u1EDDi g\u1EEDi: ${a.sender_name}` : ""), (a.tiktok_demo_date || (a.demo_links || []).length > 0 || (a.preview_extra || []).length > 0 || (a.profiles || []).length > 0) && /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)" } }, [a.tiktok_demo_date && `Demo TikTok: ${a.tiktok_demo_date.split("-").reverse().join("/")}`, (a.demo_links || []).length > 0 && `Link sound demo: ${a.demo_links.length}`, (a.preview_extra || []).length > 0 && `Preview th\xEAm: ${a.preview_extra.join(", ")}`, (a.profiles || []).length > 0 && `Profile: ${a.profiles.length}`].filter(Boolean).join(" \xB7 ")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 } }, docs.pdf && /* @__PURE__ */ React.createElement("a", { href: docs.pdf, target: "_blank", rel: "noreferrer" }, "\u{1F4C4} PDF (Drive)"), docs.info_docx && /* @__PURE__ */ React.createElement("a", { href: docs.info_docx, target: "_blank", rel: "noreferrer" }, "\u{1F4DD} Th\xF4ng tin ph\xE1t h\xE0nh (Drive)"), docs.metadata_docx && /* @__PURE__ */ React.createElement("a", { href: docs.metadata_docx, target: "_blank", rel: "noreferrer" }, "\u{1F4DD} Metadata / Lyrics (Drive)"), rel?.drive_link && /* @__PURE__ */ React.createElement("a", { href: rel.drive_link, target: "_blank", rel: "noreferrer" }, "\u{1F4C1} Th\u01B0 m\u1EE5c s\u1EA3n ph\u1EA9m")), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, style: { marginTop: 6 }, onClick: () => setOpen((o) => !o) }, open ? "\u1EA8n chi ti\u1EBFt" : "Xem chi ti\u1EBFt \u0111\xE3 \u0111i\u1EC1n"), open && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, borderTop: "1px solid var(--border)", paddingTop: 6 } }, detail.map((b, i) => b.t === "h2" ? /* @__PURE__ */ React.createElement("div", { key: i, style: { fontWeight: 800, marginTop: 8 } }, b.text) : b.t === "kv" ? /* @__PURE__ */ React.createElement("div", { key: i }, /* @__PURE__ */ React.createElement("b", null, b.k, ":"), " ", /* @__PURE__ */ React.createElement(Linkified, { text: b.v })) : b.t === "gap" ? null : /* @__PURE__ */ React.createElement("div", { key: i, style: { color: "var(--text-faint)" } }, /* @__PURE__ */ React.createElement(Linkified, { text: b.text })))));
}
export default function ReleaseInfoBoard() {
  const [tab, setTab] = useState("submitted");
  useEffect(() => {
    try {
      const t = new URLSearchParams(window.location.search).get("tab");
      if (t && ["submitted", "confirmed", "rejected", "archived", "all"].includes(t)) setTab(t);
    } catch (e) {
    }
  }, []);
  const [counts, reloadCounts] = useRightsCounts();
  const tabNum = { submitted: counts?.info?.pending, rejected: counts?.info?.rejected, archived: counts?.info?.archived };
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      setRows((await api(`/api/release-info/admin?list=${tab}${search.trim() ? `&q=${encodeURIComponent(search.trim())}` : ""}`)).rows || []);
    } catch (e) {
      setErr(e.message);
      setRows([]);
    }
    setLoading(false);
  }, [tab, search]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);
  const reloadAll = useCallback(async () => {
    await load();
    reloadCounts();
  }, [load, reloadCounts]);
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginBottom: 14 } }, "Step 2 of the artist form (Th\xF4ng tin ph\xE1t h\xE0nh): metadata, lyrics, release time, files uploaded to the product's Drive folder, PDF + Word files. Check it, then Confirm \u2014 empty product fields (genre, release date / time, composer) are filled from it; nothing already filled is overwritten."), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { maxWidth: 360, marginBottom: 10 }, placeholder: "T\xECm b\xE0i h\xE1t / ngh\u1EC7 s\u0129 / DID", value: search, onChange: (e) => setSearch(e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" } }, TABS.map(([k, label]) => /* @__PURE__ */ React.createElement("button", { key: k, className: styles.tabBtn, onClick: () => setTab(k), style: { fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "2px solid var(--accent)" : "2px solid transparent" } }, label, tabNum[k] != null ? ` (${tabNum[k]})` : ""))), tab === "archived" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 10 } }, "Archived: \u0111\xE3 reject v\xE0 h\u01A1n 30 ng\xE0y kh\xF4ng c\xF3 thao t\xE1c n\xE0o. V\u1EABn c\xF2n nguy\xEAn \u2014 b\u1EA5m Reopen n\u1EBFu c\u1EA7n m\u1EDF l\u1EA1i."), tab === "rejected" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 10 } }, "Rejected: \u0111\xE3 reject, ch\u01B0a c\xF3 ph\u1EA3n h\u1ED3i \u2014 sau 30 ng\xE0y kh\xF4ng thao t\xE1c s\u1EBD chuy\u1EC3n sang Archived."), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#d13b3b", marginBottom: 10 } }, err), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : rows.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Ch\u01B0a c\xF3 b\u1EA3n n\xE0o.") : rows.map((r) => /* @__PURE__ */ React.createElement(Card, { key: r.id, row: r, onChanged: reloadAll })));
}
export function ReleaseInfoPanel({ releaseId }) {
  const [row, setRow] = useState(void 0);
  const [err, setErr] = useState("");
  const [linkMsg, setLinkMsg] = useState("");
  const load = useCallback(async () => {
    try {
      setRow((await api(`/api/release-info/admin?release=${encodeURIComponent(releaseId)}`)).row);
      setErr("");
    } catch (e) {
      setErr(e.message);
      setRow(null);
    }
  }, [releaseId]);
  useEffect(() => {
    load();
  }, [load]);
  const [declId, setDeclId] = useState(void 0);
  useEffect(() => {
    api(`/api/rights-declaration/admin?forRelease=${encodeURIComponent(releaseId)}`).then((j) => setDeclId(j.id || null)).catch(() => setDeclId(null));
  }, [releaseId]);
  async function copyRedeclare() {
    setLinkMsg("");
    try {
      const j = await api(`/api/rights-declaration/admin?link=${encodeURIComponent(releaseId)}`);
      const url = String(j.url).replace("/khai-bao/", "/newproject/");
      try {
        await navigator.clipboard.writeText(url);
        setLinkMsg("\u0110\xE3 copy link form khai b\xE1o l\u1EA1i cho d\u1EF1 \xE1n n\xE0y \u2014 g\u1EEDi cho ngh\u1EC7 s\u0129.");
      } catch (e) {
        window.prompt("Copy link n\xE0y", url);
      }
    } catch (e) {
      setLinkMsg(e.message);
    }
  }
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, onClick: copyRedeclare }, "\u{1F4DD} Form khai b\xE1o l\u1EA1i cho d\u1EF1 \xE1n n\xE0y"), declId ? /* @__PURE__ */ React.createElement(Link, { href: `/tickets/khai-bao-ban-quyen?id=${declId}`, className: styles.btnSmall, style: { textDecoration: "none" } }, "\u{1F3AB} V\u1EC1 ticket khai b\xE1o") : /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, disabled: true, title: declId === void 0 ? "\u0110ang ki\u1EC3m tra\u2026" : "S\u1EA3n ph\u1EA9m n\xE0y ch\u01B0a c\xF3 ticket khai b\xE1o b\u1EA3n quy\u1EC1n", style: { opacity: 0.5 } }, "\u{1F3AB} V\u1EC1 ticket khai b\xE1o"), linkMsg && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, linkMsg)), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#d13b3b", fontSize: 12, marginBottom: 8 } }, err), row === void 0 ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : row === null ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, "Ch\u01B0a c\xF3 th\xF4ng tin ph\xE1t h\xE0nh n\xE0o \u0111\u01B0\u1EE3c g\u1EEDi cho s\u1EA3n ph\u1EA9m n\xE0y. Th\xF4ng tin ngh\u1EC7 s\u0129 g\u1EEDi l\xEAn n\u1EB1m \u1EDF Workstation \u2192 X\xE1c nh\u1EADn b\u1EA3n quy\u1EC1n v\xE0 th\xF4ng tin ph\xE1t h\xE0nh \u0111\u1EC3 AR x\xE1c nh\u1EADn.") : /* @__PURE__ */ React.createElement(Card, { row, onChanged: load, showRelease: false }));
}
