"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import { supabase } from "../../../lib/supabaseClient";
import { REQUEST_KINDS, requestTitle } from "../../../lib/requestForm";
import { TICKET_ROUTES } from "../../../lib/teamTypes";
import { requestTypeLabel } from "../../../lib/artistProfileRequestTypes";
import styles from "../../shared.module.css";
const fmt = (iso) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
const TABS = [["new", "Ch\u1EDD x\u1EED l\xFD"], ["ticket", "\u0110\xE3 t\u1EA1o ticket"], ["rejected", "\u0110\xE3 t\u1EEB ch\u1ED1i"], ["all", "T\u1EA5t c\u1EA3"]];
const routeOf = (kind) => TICKET_ROUTES[REQUEST_KINDS[kind]?.ticket] || "/tickets";
export default function Page() {
  const [tab, setTab] = useState("new");
  const [rows, setRows] = useState([]);
  const [newCount, setNewCount] = useState(0);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [reason, setReason] = useState("");
  const call = useCallback(async (method, body, qs) => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/request-form/admin" + (qs || ""), { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` }, body: body ? JSON.stringify(body) : void 0 });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
    return j;
  }, []);
  const load = useCallback(async () => {
    try {
      setErr("");
      const j = await call("GET", null, `?list=${tab}`);
      setRows(j.rows || []);
      setNewCount(j.newCount || 0);
    } catch (e) {
      setErr(e.message);
    }
  }, [call, tab]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (open || !rows.length || typeof window === "undefined") return;
    const code = (new URLSearchParams(window.location.search).get("code") || "").toUpperCase();
    const hit = code && rows.find((r) => r.code === code);
    if (hit) setOpen(hit.id);
  }, [rows]);
  async function act(body, ok) {
    if (body.action === "reject" && !confirm("X\xE1c nh\u1EADn t\u1EEB ch\u1ED1i v\xE0 g\u1EEDi email b\xE1o cho ng\u01B0\u1EDDi g\u1EEDi?")) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const j = await call("POST", body);
      setMsg(ok + (body.action === "reject" ? j.emailed ? " \u0110\xE3 g\u1EEDi email cho ng\u01B0\u1EDDi g\u1EEDi." : " (Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email \u2014 h\xE3y li\xEAn h\u1EC7 h\u1ECD tr\u1EF1c ti\u1EBFp.)" : ""));
      setReason("");
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  const line = { fontSize: 13, margin: "3px 0", overflowWrap: "anywhere" };
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement(TypeSwitcher, { kind: "ticket", current: "khac" }), /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Tickets \xB7 b\u1EA3n nh\xE1p"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "Y\xEAu c\u1EA7u t\u1EEB \u0111\u1ED1i t\xE1c ", newCount > 0 && /* @__PURE__ */ React.createElement("span", { style: { color: "#ff7a1a" } }, "(", newCount, ")")), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, margin: "0 0 10px" } }, "Link g\u1EEDi cho \u0111\u1ED1i t\xE1c: ", /* @__PURE__ */ React.createElement("b", null, "/newrequest"), " \xB7 claim, g\u1EE1 b\xE0i, conflict, artist profile, y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng, kh\xE1c. ", /* @__PURE__ */ React.createElement(Link, { href: "/tickets/khai-bao-ban-quyen" }, "\u2190 Khai b\xE1o b\u1EA3n quy\u1EC1n")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 12px" } }, TABS.map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, type: "button", className: tab === k ? styles.btnPrimary : styles.btnSecondary, onClick: () => setTab(k) }, l, k === "new" && newCount ? ` (${newCount})` : ""))), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#c33", marginBottom: 8 } }, err), msg && /* @__PURE__ */ React.createElement("div", { style: { color: "#2a8a4a", marginBottom: 8 } }, msg), !rows.length && !err && /* @__PURE__ */ React.createElement("div", { style: { opacity: 0.7, fontSize: 14 } }, "Ch\u01B0a c\xF3 y\xEAu c\u1EA7u n\xE0o."), rows.map((r) => {
    const p = r.payload || {}, isOpen = open === r.id;
    return /* @__PURE__ */ React.createElement("div", { key: r.id, style: { border: "1px solid var(--border, #444)", borderRadius: 10, padding: "10px 12px", margin: "0 0 8px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", cursor: "pointer", flexWrap: "wrap" }, onClick: () => setOpen(isOpen ? null : r.id) }, /* @__PURE__ */ React.createElement("b", null, r.code), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, opacity: 0.8 } }, REQUEST_KINDS[r.kind]?.vi), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 160 } }, requestTitle(p)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, opacity: 0.8 } }, r.sender_name, " \xB7 ", r.label, " \xB7 ", fmt(r.created_at)), (r.edit_count || 0) > 0 && /* @__PURE__ */ React.createElement("span", { title: r.updated_at ? "\u0110\u1ED1i t\xE1c s\u1EEDa l\xFAc " + fmt(r.updated_at) : "", style: { fontSize: 11.5, fontWeight: 800, color: "#1d4f8f", background: "#e3efff", borderRadius: 8, padding: "1px 7px" } }, "\u270F\uFE0F \u0111\xE3 s\u1EEDa", r.edit_count > 1 ? ` \xD7${r.edit_count}` : ""), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12 } }, r.status === "new" ? "\u{1F7E0} ch\u1EDD" : r.status === "ticket" ? "\u2705 ticket" : "\u26D4 t\u1EEB ch\u1ED1i")), isOpen && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: line }, /* @__PURE__ */ React.createElement("b", null, "Ng\u01B0\u1EDDi g\u1EEDi:"), " ", r.sender_name, " \xB7 ", r.sender_role, " \xB7 ", r.contact_email, " \xB7 Label ", r.label), r.kind === "artist_profile" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: line }, /* @__PURE__ */ React.createElement("b", null, "Lo\u1EA1i:"), " ", requestTypeLabel(p.request_type), " \xB7 ", /* @__PURE__ */ React.createElement("b", null, "N\u1EC1n t\u1EA3ng:"), " ", (p.platforms || []).join(", ") || "\u2014"), Object.entries(p.values || {}).map(([k, v]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { ...line, whiteSpace: "pre-wrap" } }, /* @__PURE__ */ React.createElement("b", null, k, ":"), " ", typeof v === "object" ? Object.entries(v).map(([pk, x]) => `${pk}: ${x}`).join(" | ") : v)), p.note && /* @__PURE__ */ React.createElement("div", { style: { ...line, whiteSpace: "pre-wrap" } }, /* @__PURE__ */ React.createElement("b", null, "Ghi ch\xFA:"), "\n", p.note)) : (REQUEST_KINDS[r.kind]?.fields || []).filter((fl) => p[fl.key]).map((fl) => /* @__PURE__ */ React.createElement("div", { key: fl.key, style: { ...line, whiteSpace: "pre-wrap" } }, /* @__PURE__ */ React.createElement("b", null, fl.label, ":"), fl.type === "textarea" ? "\n" : " ", p[fl.key])), p.proof && /* @__PURE__ */ React.createElement("div", { style: line }, /* @__PURE__ */ React.createElement("b", null, "Minh ch\u1EE9ng:"), " ", /* @__PURE__ */ React.createElement("a", { href: p.proof, target: "_blank", rel: "noreferrer" }, p.proof)), r.reject_reason && /* @__PURE__ */ React.createElement("div", { style: line }, /* @__PURE__ */ React.createElement("b", null, "L\xFD do t\u1EEB ch\u1ED1i:"), " ", r.reject_reason), r.handled_by && /* @__PURE__ */ React.createElement("div", { style: { ...line, opacity: 0.7 } }, "X\u1EED l\xFD b\u1EDFi ", r.handled_by, " \xB7 ", r.handled_at ? fmt(r.handled_at) : ""), r.status === "ticket" && /* @__PURE__ */ React.createElement("div", { style: line }, /* @__PURE__ */ React.createElement(Link, { href: routeOf(r.kind) }, "M\u1EDF danh s\xE1ch ticket \u2192")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 } }, r.status === "new" && /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, disabled: busy, onClick: () => act({ action: "convert", id: r.id }, "\u0110\xE3 t\u1EA1o ticket.") }, "T\u1EA1o ticket"), r.status === "new" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("input", { placeholder: "L\xFD do t\u1EEB ch\u1ED1i (g\u1EEDi cho ng\u01B0\u1EDDi g\u1EEDi)", value: reason, onChange: (e) => setReason(e.target.value), style: { minWidth: 220, padding: "6px 8px" } }), /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, disabled: busy, onClick: () => act({ action: "reject", id: r.id, reason }, "\u0110\xE3 t\u1EEB ch\u1ED1i.") }, "T\u1EEB ch\u1ED1i")), r.status === "rejected" && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, disabled: busy, onClick: () => act({ action: "reopen", id: r.id }, "\u0110\xE3 m\u1EDF l\u1EA1i.") }, "M\u1EDF l\u1EA1i"))));
  }))));
}
