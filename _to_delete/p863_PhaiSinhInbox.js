"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "./AppShell";
import { supabase } from "./supabaseClient";
import styles from "../app/shared.module.css";
import { rightsSummary, rightsUsed } from "./phaiSinhRights";
import { showVal } from "./phaiSinhChanges";
const aiText = (a) => !a || !a.level ? "\u2014" : a.level === "none" ? "Kh\xF4ng d\xF9ng AI" : a.level === "all" ? "100% AI (kh\xF4ng nh\u1EADn)" : "C\xF3 d\xF9ng AI: " + [a.parts?.song && "s\xE1ng t\xE1c", a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", ");
const rtLine = (r) => {
  const x = rightsSummary(r);
  return `S\u1EDF h\u1EEFu: ${x.owned || "\u2014"} \xB7 \u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p: ${x.licensed || "\u2014"}${x.platforms ? ` \xB7 N\u1EC1n t\u1EA3ng: ${x.platforms}` : ""} \xB7 Th\u1EDDi h\u1EA1n: ${x.term || "\u2014"}`;
};
const fmt = (iso) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
export default function PhaiSinhInbox({ embedded = false, onChanged }) {
  const [tab, setTab] = useState("new");
  const [rows, setRows] = useState([]);
  const [newCount, setNewCount] = useState(0);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [demo, setDemo] = useState(false);
  const [cs, setCs] = useState({});
  const [sel, setSel] = useState({});
  const call = useCallback(async (method, body2, qs) => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/phai-sinh-form/admin" + (qs || ""), { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` }, body: body2 ? JSON.stringify(body2) : void 0 });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(j.error || `L\u1ED7i ${r.status}`);
      e.duplicate = !!j.duplicate;
      throw e;
    }
    return j;
  }, []);
  const load = useCallback(async () => {
    try {
      setErr("");
      const j = await call("GET", null, `?list=${tab}${demo ? "&demo=1" : ""}`);
      setRows(j.rows || []);
      setNewCount(j.newCount || 0);
      if (onChanged) onChanged();
    } catch (e) {
      setErr(e.message);
    }
  }, [call, tab, demo]);
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("demo") === "1") setDemo(true);
    } catch (e) {
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    try {
      const u = new URLSearchParams(window.location.search), t = u.get("tab");
      if (u.get("code")) setTab("all");
      else if (t && ["new", "ticket", "rejected", "archived", "all"].includes(t)) setTab(t);
    } catch (e) {
    }
  }, []);
  useEffect(() => {
    if (open || !rows.length || typeof window === "undefined") return;
    const code = (new URLSearchParams(window.location.search).get("code") || "").toUpperCase();
    if (!code) return;
    const hit = rows.find((r) => "PS-" + String(r.id).replace(/-/g, "").slice(0, 8).toUpperCase() === code);
    if (hit) setOpen(hit.id);
  }, [rows]);
  async function act(body2, ok) {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const j = await call("POST", body2);
      setMsg(ok + (body2.action === "reject" ? j.emailed ? " \u0110\xE3 g\u1EEDi email cho ng\u01B0\u1EDDi g\u1EEDi." : " (Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email \u2014 h\xE3y li\xEAn h\u1EC7 h\u1ECD tr\u1EF1c ti\u1EBFp.)" : ""));
      await load();
    } catch (e) {
      if (e.duplicate && !body2.force && confirm(e.message + "\n\nV\u1EABn t\u1EA1o ticket?")) {
        try {
          await call("POST", { ...body2, force: true });
          setMsg(ok);
        } catch (e2) {
          setErr(e2.message);
        }
        await load();
      } else {
        setErr(e.message);
        await load();
      }
    }
    setBusy(false);
  }
  const chip = (on) => ({ padding: "6px 12px", borderRadius: 999, border: "1px solid " + (on ? "#ff7a1a" : "var(--border)"), background: on ? "rgba(255,122,26,.15)" : "transparent", color: "inherit", fontWeight: on ? 800 : 600, fontSize: 13, cursor: "pointer" });
  const small = { padding: "7px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "inherit", fontWeight: 700, cursor: "pointer" };
  const body = /* @__PURE__ */ React.createElement("div", { className: embedded ? void 0 : styles.page }, /* @__PURE__ */ React.createElement("div", { className: embedded ? void 0 : styles.container, style: { maxWidth: 900 } }, !embedded && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Link, { href: "/tickets/phai-sinh", className: styles.backLink }, "\u2190 Ph\xE1i sinh"), /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Form c\xF4ng khai"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "H\u1ED9p th\u01B0 form Ph\xE1i sinh")), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12.5, color: "var(--text-faint)" } }, "Link g\u1EEDi cho \u0111\u1ED1i t\xE1c: ", /* @__PURE__ */ React.createElement("code", null, "/newphaisinh"), ". M\u1ED7i b\u1EA3n ph\xE1i sinh s\u1EBD th\xE0nh m\u1ED9t ticket Ph\xE1i sinh."), err && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox }, err), msg && /* @__PURE__ */ React.createElement("div", { style: { color: "#4caf50", fontSize: 13.5, margin: "6px 0" } }, msg), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, margin: "10px 0" } }, [["new", `M\u1EDBi${newCount ? ` (${newCount})` : ""}`], ["ticket", "\u0110\xE3 t\u1EA1o ticket"], ["rejected", "\u0110\xE3 t\u1EEB ch\u1ED1i"], ["archived", "Archived"], ["all", "T\u1EA5t c\u1EA3"]].map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, type: "button", style: chip(tab === k), onClick: () => {
    setTab(k);
    setOpen(null);
  } }, l))), tab === "rejected" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 8 } }, "\u0110\xE3 t\u1EEB ch\u1ED1i trong 30 ng\xE0y qua, ch\u01B0a c\xF3 ph\u1EA3n h\u1ED3i \u2014 qu\xE1 30 ng\xE0y kh\xF4ng thao t\xE1c s\u1EBD chuy\u1EC3n sang Archived."), tab === "archived" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 8 } }, "Archived: \u0111\xE3 t\u1EEB ch\u1ED1i v\xE0 h\u01A1n 30 ng\xE0y kh\xF4ng c\xF3 thao t\xE1c n\xE0o. V\u1EABn c\xF2n nguy\xEAn \u2014 b\u1EA5m \u201CM\u1EDF l\u1EA1i\u201D n\u1EBFu c\u1EA7n."), rows.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: "var(--text-faint)" } }, "Ch\u01B0a c\xF3 form n\xE0o."), rows.map((r) => {
    const p = r.payload || {};
    const isOpen = open === r.id;
    return /* @__PURE__ */ React.createElement("div", { key: r.id, style: { border: "1px solid var(--border)", borderRadius: 12, padding: 12, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", cursor: "pointer" }, onClick: () => setOpen(isOpen ? null : r.id) }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, p.batch_type && p.batch_type !== "song" ? `L\xF4 ${p.batch_type === "chuyen_net" ? "CHUY\u1EC2N NET" : "KHO NH\u1EA0C"} \xB7 ${new Set((p.tracks || []).map((t) => `${t.orig_artist}|${t.orig_title}`)).size} b\xE0i g\u1ED1c` : `${r.original_artist} \u2013 ${r.original_title}`), r.dups?.length > 0 && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: 8, fontSize: 11.5, fontWeight: 800, color: "#e65100", border: "1px solid #e65100", borderRadius: 999, padding: "1px 8px" } }, "\u26A0\uFE0F Tr\xF9ng b\xE0i g\u1ED1c (", r.dups.length, ")"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "var(--text-faint)" } }, p._parent?.code ? `\u21B3 th\xEAm v\xE0o l\xF4 ${p._parent.code} \xB7 ` : "", (p.tracks || []).length, " b\u1EA3n ph\xE1i sinh \xB7 ", r.label, p._label_match ? " \u2713" : "", " \xB7 ", r.sender_name, " \xB7 ", fmt(r.created_at), (r.edit_count || 0) > 0 ? /* @__PURE__ */ React.createElement("b", { title: r.updated_at ? "Ng\u01B0\u1EDDi g\u1EEDi s\u1EEDa l\xFAc " + fmt(r.updated_at) : "", style: { marginLeft: 8, color: "#1d4f8f" } }, "\u270F\uFE0F \u0111\xE3 s\u1EEDa", r.edit_count > 1 ? ` \xD7${r.edit_count}` : "") : null)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12 } }, isOpen ? "\u25B2" : "\u25BC")), isOpen && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13.5, lineHeight: 1.55 } }, r.code && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "M\xE3:"), " ", r.code), r.dups?.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { background: "rgba(230,81,0,.10)", border: "1px solid #e65100", borderRadius: 8, padding: "6px 10px", margin: "6px 0" } }, "\u26A0\uFE0F B\xE0i g\u1ED1c n\xE0y \u0111\xE3 c\xF3 form tr\u01B0\u1EDBc: ", r.dups.map((x) => `${x.sender_name} \xB7 ${x.label} \xB7 ${fmt(x.created_at)} \xB7 ${x.status === "ticket" ? "\u0111\xE3 t\u1EA1o ticket" : "\u0111ang ch\u1EDD"}${x.same_tracks.length ? " \xB7 TR\xD9NG: " + x.same_tracks.join(", ") : ""}`).join(" | ")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Ng\u01B0\u1EDDi g\u1EEDi:"), " ", r.sender_name, r.sender_role ? ` (${r.sender_role})` : "", " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: `mailto:${r.contact_email}` }, r.contact_email)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "B\xE0i g\u1ED1c:"), " ", p.release_id && /* @__PURE__ */ React.createElement("span", { title: "Form m\u1EDF t\u1EEB link g\u1EAFn v\u1EDBi s\u1EA3n ph\u1EA9m trong app \u2014 b\xE0i g\u1ED1c l\u1EA5y t\u1EEB d\u1EEF li\u1EC7u c\u1EE7a VIEENT" }, "\u{1F512} "), r.original_artist, " \u2013 ", r.original_title, p.original_did ? ` \xB7 DID ${p.original_did}` : "", p.original_link ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: p.original_link, target: "_blank", rel: "noreferrer" }, "link")) : null), p._pull?.items?.length > 0 && (() => {
      const c = { done: 0, pending: 0, failed: 0, manual: 0 };
      p._pull.items.forEach((x) => {
        c[x.status] = (c[x.status] || 0) + 1;
      });
      const bad = p._pull.items.filter((x) => x.status === "failed" || x.status === "manual");
      return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "\u{1F4E5} File t\u1EEB link:"), " ", c.done, " \u0111\xE3 k\xE9o v\u1EC1 Drive \xB7 ", c.pending, " \u0111ang ch\u1EDD \xB7 ", /* @__PURE__ */ React.createElement("span", { style: { color: c.failed ? "#c62828" : void 0 } }, c.failed, " l\u1ED7i"), " \xB7 ", c.manual, " c\u1EA7n l\u1EA5y tay (kh\xF4ng ph\u1EA3i link Drive)", c.pending > 0 && /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...small, marginLeft: 8, padding: "3px 10px" }, disabled: busy, onClick: () => act({ action: "pull", id: r.id }, "\u0110\xE3 ch\u1EA1y k\xE9o file.") }, "K\xE9o ngay"), bad.length > 0 && /* @__PURE__ */ React.createElement("details", null, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer" } }, "Xem ", bad.length, " link c\u1EA7n x\u1EED l\xFD"), bad.map((x, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 12.5 } }, x.status === "failed" ? "\u274C" : "\u270B", " ", /* @__PURE__ */ React.createElement("a", { href: x.url, target: "_blank", rel: "noreferrer" }, x.url.slice(0, 80)), x.error ? ` \u2014 ${x.error}` : ""))));
    })(), p._drive && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Th\u01B0 m\u1EE5c Drive:"), " ", /* @__PURE__ */ React.createElement("a", { href: p._drive, target: "_blank", rel: "noreferrer" }, "m\u1EDF th\u01B0 m\u1EE5c file \u0111\xE3 t\u1EA3i l\xEAn")), rightsUsed(p.rights) && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "T\xE1c quy\u1EC1n (chung):"), " ", rtLine(p.rights), p.rights.proof ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 minh ch\u1EE9ng: ", p.rights.proof) : null, p.rights.proof_image ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: p.rights.proof_image, target: "_blank", rel: "noreferrer" }, "\u1EA3nh minh ch\u1EE9ng")) : null), (p.original_composer || p.original_lyricist || p.original_producer || p.original_mixer) && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Ng\u01B0\u1EDDi th\u1EF1c hi\u1EC7n b\xE0i g\u1ED1c:"), " Composer ", p.original_composer || "\u2014", " \xB7 Lyricist ", p.original_lyricist || "\u2014", " \xB7 Producer ", p.original_producer || "\u2014", " \xB7 Mixer ", p.original_mixer || "\u2014"), p.note && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Ghi ch\xFA:"), " ", p.note), (p.tracks || []).map((t, i) => {
      const rs = (p._rows || Object.fromEntries((r.ticket_ids || []).map((x, k) => [k, { st: "ticket" }])))[i];
      return /* @__PURE__ */ React.createElement("div", { key: i, style: { borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8, opacity: rs ? 0.65 : 1 } }, r.status === "new" && !rs && /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!sel[r.id]?.[i], onChange: (e) => setSel((o) => ({ ...o, [r.id]: { ...o[r.id] || {}, [i]: e.target.checked } })), style: { marginRight: 8, width: 16, height: 16 }, title: "Ch\u1ECDn b\u1EA3n n\xE0y" }), rs?.st === "ticket" && /* @__PURE__ */ React.createElement("span", { title: "\u0110\xE3 t\u1EA1o ticket", style: { marginRight: 6 } }, "\u2705"), rs?.st === "rejected" && /* @__PURE__ */ React.createElement("span", { style: { marginRight: 6, color: "#c62828" } }, "\u26D4 \u0110\xE3 t\u1EEB ch\u1ED1i", rs.reason ? ` (${rs.reason})` : "", " \xB7"), /* @__PURE__ */ React.createElement("b", null, i + 1, ". ", t.ten_bai), " \u2014 ", t.version, " \xB7 ", t.artist, t.album && (p.albums || []).find((x) => x.id === t.album) ? /* @__PURE__ */ React.createElement("span", { style: { marginLeft: 6, fontSize: 12, color: "#c2410c", fontWeight: 700 } }, "\u{1F4BF} ", (p.albums.find((x) => x.id === t.album) || {}).kind, ": ", (p.albums.find((x) => x.id === t.album) || {}).name) : null, t.featuring ? ` ft. ${t.featuring}` : "", t.release_time ? ` \xB7 ${t.release_time}` : "", t.own_original && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: 6, fontSize: 12, color: "#e65100" } }, "(b\xE0i g\u1ED1c kh\xE1c: ", t.orig_artist, " \u2013 ", t.orig_title, t.orig_did ? ` \xB7 DID ${t.orig_did}` : "", t.orig_upc ? ` \xB7 UPC ${t.orig_upc}` : "", t.orig_isrc ? ` \xB7 ISRC ${t.orig_isrc}` : "", t.orig_link ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: t.orig_link, target: "_blank", rel: "noreferrer" }, "link")) : null, ")"), t.release_date ? ` \xB7 ph\xE1t h\xE0nh ${t.release_date.split("-").reverse().join("/")}` : "", (t.songs || []).length >= 2 && /* @__PURE__ */ React.createElement("div", { style: { color: "#e65100" } }, "EP/Album \u2014 ", t.songs.length, " b\xE0i: ", t.songs.map((x, j) => /* @__PURE__ */ React.createElement("span", { key: j }, j ? " \xB7 " : "", x.title, x.link_audio ? /* @__PURE__ */ React.createElement(React.Fragment, null, " (", /* @__PURE__ */ React.createElement("a", { href: x.link_audio, target: "_blank", rel: "noreferrer" }, "audio"), ")") : null))), /* @__PURE__ */ React.createElement("div", null, "Composer: ", t.composer || "\u2014", " \xB7 Lyricist: ", t.lyricist || "\u2014", " \xB7 Producer: ", t.producer || "\u2014", " \xB7 Mixer: ", t.mixer || "\u2014", t.genre ? ` \xB7 ${t.genre}` : ""), /* @__PURE__ */ React.createElement("div", null, "AI: ", aiText(t.ai_tagging), " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: t.link_audio, target: "_blank", rel: "noreferrer" }, "audio"), t.link_artwork ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: t.link_artwork, target: "_blank", rel: "noreferrer" }, "artwork")) : null), t.lyrics && /* @__PURE__ */ React.createElement("div", { style: { whiteSpace: "pre-wrap", color: "var(--text-faint)" } }, "Lyrics: ", t.lyrics.length > 200 ? t.lyrics.slice(0, 200) + "\u2026" : t.lyrics), rightsUsed(t.rights) && /* @__PURE__ */ React.createElement("div", { style: { color: "#e65100" } }, "T\xE1c quy\u1EC1n: ", rtLine(t.rights), t.rights_note ? ` \xB7 ${t.rights_note}` : ""), t.note && /* @__PURE__ */ React.createElement("div", null, "Ghi ch\xFA: ", t.note));
    }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 8 } }, "\u0110\xE3 t\xEDch: b\u1EA3n g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh \u2713 \xB7 s\u1EDF h\u1EEFu / \u1EE7y quy\u1EC1n \u2713 \xB7 \u0111i\u1EC1u kho\u1EA3n + ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n + quy \u0111\u1ECBnh AI \u2713 \xB7 ng\xF4n ng\u1EEF form: ", p.lang || "vi"), (r.changes || []).map((ch) => /* @__PURE__ */ React.createElement("div", { key: ch.id, style: { marginTop: 10, padding: 10, border: "1px dashed #ff9a4a", borderRadius: 8, background: "rgba(255,154,74,.06)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700 } }, "\u{1F501} \u0110\u1EC1 xu\u1EA5t s\u1EEDa (", fmt(ch.created_at), ") \u2014 ", ch.status === "pending" ? "\u0111ang ch\u1EDD" : ch.status === "partial" ? "duy\u1EC7t m\u1ED9t ph\u1EA7n" : ch.status === "accepted" ? "\u0111\xE3 ch\u1EA5p nh\u1EADn" : "\u0111\xE3 t\u1EEB ch\u1ED1i"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, margin: "4px 0" } }, "L\xFD do: ", ch.reason), (ch.changes || []).map((c, i) => {
      const v = cs[ch.id]?.[i];
      return /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 13, display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", padding: "2px 0" } }, /* @__PURE__ */ React.createElement("span", { style: { minWidth: 150 } }, c.label, ":"), /* @__PURE__ */ React.createElement("s", { style: { color: "var(--text-faint)" } }, showVal(c.old)), " \u2192 ", /* @__PURE__ */ React.createElement("b", null, showVal(c.new)), c.status === "pending" ? /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", display: "flex", gap: 4 } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...small, padding: "2px 8px", background: v === "accept" ? "#2e7d32" : void 0, color: v === "accept" ? "#fff" : void 0 }, onClick: () => setCs((o) => ({ ...o, [ch.id]: { ...o[ch.id] || {}, [i]: "accept" } })) }, "Ch\u1EA5p nh\u1EADn"), /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...small, padding: "2px 8px", background: v === "reject" ? "#c62828" : void 0, color: v === "reject" ? "#fff" : void 0 }, onClick: () => setCs((o) => ({ ...o, [ch.id]: { ...o[ch.id] || {}, [i]: "reject" } })) }, "T\u1EEB ch\u1ED1i")) : /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto" } }, c.status === "accepted" ? "\u2705 \u0111\xE3 ch\u1EA5p nh\u1EADn" : "\u26D4 \u0111\xE3 t\u1EEB ch\u1ED1i"));
    }), (ch.changes || []).some((c) => c.status === "pending") && (() => {
      const mine = cs[ch.id] || {}, pend = (ch.changes || []).map((c, i) => c.status === "pending" ? i : -1).filter((i) => i >= 0);
      const accept = pend.filter((i) => mine[i] === "accept"), reject = pend.filter((i) => mine[i] === "reject");
      return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", style: small, onClick: () => setCs((o) => ({ ...o, [ch.id]: Object.fromEntries(pend.map((i) => [i, "accept"])) })) }, "Ch\u1EA5p nh\u1EADn t\u1EA5t c\u1EA3"), /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...small, background: "#ff7a1a", color: "#fff", border: "none" }, disabled: busy || !(accept.length + reject.length), onClick: () => act({ action: "change_decide", id: r.id, change_id: ch.id, accept, reject }, `\u0110\xE3 l\u01B0u quy\u1EBFt \u0111\u1ECBnh (${accept.length} ch\u1EA5p nh\u1EADn, ${reject.length} t\u1EEB ch\u1ED1i).`) }, "L\u01B0u quy\u1EBFt \u0111\u1ECBnh"));
    })(), r.status !== "new" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 6 } }, "L\u01B0u \xFD: ch\u1EA5p nh\u1EADn ch\u1EC9 c\u1EADp nh\u1EADt n\u1ED9i dung form \u0111\xE3 l\u01B0u \u2014 ticket, LabelMaster v\xE0 l\u1ECBch \u0111\xE3 t\u1EA1o KH\xD4NG t\u1EF1 \u0111\u1ED5i, AR s\u1EEDa tay n\u1EBFu c\u1EA7n."))), demo && (r.status === "new" || r.status === "ticket" || r.status === "rejected") && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 12 } }, "\u{1F9EA} Demo: ", /* @__PURE__ */ React.createElement("button", { type: "button", style: small, disabled: busy, onClick: () => act({ action: "demo_mark", id: r.id, to: "ticket" }, "\u0110\xE3 \u0111\xE1nh d\u1EA5u: AR \u0111\xE3 ti\u1EBFp nh\u1EADn (demo).") }, "\u0110\xE1nh d\u1EA5u AR \u0111\xE3 ti\u1EBFp nh\u1EADn")), r.status === "ticket" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, "\u2705 \u0110\xE3 t\u1EA1o ", r.ticket_ids?.length || 0, " ticket (", r.handled_by, "). ", /* @__PURE__ */ React.createElement(Link, { href: "/tickets/phai-sinh", style: { color: "#ff9a4a" } }, "M\u1EDF danh s\xE1ch Ph\xE1i sinh")), r.status === "rejected" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, "\u26D4 \u0110\xE3 t\u1EEB ch\u1ED1i", r.reject_reason ? `: ${r.reject_reason}` : ""), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" } }, r.status === "new" && (() => {
      const pick = Object.keys(sel[r.id] || {}).filter((k) => sel[r.id][k]).map(Number);
      const rsAll = p._rows || Object.fromEntries((r.ticket_ids || []).map((x, k) => [k, { st: "ticket" }]));
      const open2 = (p.tracks || []).map((_, i) => i).filter((i) => !rsAll[i]);
      const target = pick.length ? pick : open2;
      return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", style: { ...small, background: "#ff7a1a", color: "#fff", border: "none" }, disabled: busy || !target.length, onClick: () => {
        if (confirm(`T\u1EA1o ${target.length} ticket Ph\xE1i sinh${pick.length ? " cho c\xE1c b\u1EA3n \u0111\xE3 ch\u1ECDn" : ""}?`)) {
          act({ action: "convert", id: r.id, ...pick.length ? { rows: pick } : {} }, "\u0110\xE3 t\u1EA1o ticket.");
          setSel((o) => ({ ...o, [r.id]: {} }));
        }
      } }, "T\u1EA1o ticket (", target.length, pick.length ? " \u0111\xE3 ch\u1ECDn" : "", ")"), pick.length > 0 && /* @__PURE__ */ React.createElement("button", { type: "button", style: small, disabled: busy, onClick: () => {
        const why = prompt(`L\xFD do t\u1EEB ch\u1ED1i ${pick.length} b\u1EA3n \u0111\xE3 ch\u1ECDn (\xE1p d\u1EE5ng cho t\u1EEBng b\u1EA3n; kh\xF4ng b\u1EAFt bu\u1ED9c). Ng\u01B0\u1EDDi g\u1EEDi nh\u1EADn M\u1ED8T email li\u1EC7t k\xEA c\xE1c b\u1EA3n b\u1ECB t\u1EEB ch\u1ED1i k\xE8m l\xFD do; c\xE1c b\u1EA3n c\xF2n l\u1EA1i coi nh\u01B0 \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn:`);
        if (why !== null) {
          act({ action: "reject", id: r.id, rows: pick.map((i) => ({ i, reason: why })) }, `\u0110\xE3 t\u1EEB ch\u1ED1i ${pick.length} b\u1EA3n.`);
          setSel((o) => ({ ...o, [r.id]: {} }));
        }
      } }, "T\u1EEB ch\u1ED1i ", pick.length, " b\u1EA3n \u0111\xE3 ch\u1ECDn"), pick.length > 0 && /* @__PURE__ */ React.createElement("button", { type: "button", style: small, onClick: () => setSel((o) => ({ ...o, [r.id]: {} })) }, "B\u1ECF ch\u1ECDn"), !pick.length && /* @__PURE__ */ React.createElement("button", { type: "button", style: small, onClick: () => setSel((o) => ({ ...o, [r.id]: Object.fromEntries(open2.map((i) => [i, true])) })) }, "Ch\u1ECDn t\u1EA5t c\u1EA3"), !pick.length && /* @__PURE__ */ React.createElement("button", { type: "button", style: small, disabled: busy, onClick: () => {
        const why = prompt("T\u1EEB ch\u1ED1i C\u1EA2 FORM? L\xFD do (kh\xF4ng b\u1EAFt bu\u1ED9c). Ng\u01B0\u1EDDi g\u1EEDi s\u1EBD nh\u1EADn email k\xE8m l\xFD do n\xE0y:");
        if (why !== null) act({ action: "reject", id: r.id, reason: why }, "\u0110\xE3 t\u1EEB ch\u1ED1i.");
      } }, "T\u1EEB ch\u1ED1i c\u1EA3 form"));
    })(), r.status === "rejected" && /* @__PURE__ */ React.createElement("button", { type: "button", style: small, disabled: busy, onClick: () => act({ action: "reopen", id: r.id }, "\u0110\xE3 m\u1EDF l\u1EA1i.") }, "M\u1EDF l\u1EA1i"))));
  })));
  return embedded ? body : /* @__PURE__ */ React.createElement(AppShell, null, body);
}
