"use client";
import DateInput from "../../../lib/DateInput";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { fmtDate, statusColor } from "../../../lib/helpers";
import { useAuth } from "../../../lib/AuthContext";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import { usePagination } from "../../../lib/usePagination";
import Pagination from "../../../lib/Pagination";
import SearchBox, { matchesQuery } from "../../../lib/SearchBox";
import NoteCell from "../../../lib/NoteCell";
import PicTagInput from "../../../lib/PicTagInput";
import {
  DESIGN_STATUSES,
  statusOptionsFor,
  NOTE_REQUIRED_STATUSES,
  designTeamStatusComment,
  DEFAULT_DESIGN_NOTIFICATION_TEMPLATES
} from "../../../lib/designFlow";
import { resolveProfilesByEmail } from "../../../lib/pingNotification";
import { canEditLockedDeadline } from "../../../lib/permissions";
import { logAudit, logTicketStatusChange, logPicReassign, logDeadlineChange } from "../../../lib/auditLog";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import { hasTeam } from "../../../lib/teamTypes";
import { rosterQuery } from "../../../lib/roster";
const OVERLOAD_EMAIL = "anh.duong@vieent.vn";
const OVERLOAD_THRESHOLD = 11;
function todayStr() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}
function StatBox({ title, value, sub, style }) {
  return /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", minWidth: 140, ...style } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", fontWeight: 700, marginBottom: 4 } }, title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, value), sub && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 2 } }, sub));
}
export default function DesignList() {
  const { profile } = useAuth();
  const [tab, setTab] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [types, setTypes] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  const [query, setQuery] = useState("");
  const [overload, setOverload] = useState(null);
  const [notifTemplates, setNotifTemplates] = useState(DEFAULT_DESIGN_NOTIFICATION_TEMPLATES);
  const [processModal, setProcessModal] = useState(null);
  const isDev = profile?.role === "dev";
  const isExecutorView = !profile?.segment || hasTeam(profile, "Design");
  useEffect(() => {
    if (!supabase) return;
    load();
    supabase.from("app_settings").select("value").eq("key", "design_notification_templates").maybeSingle().then(({ data }) => setNotifTemplates({ ...DEFAULT_DESIGN_NOTIFICATION_TEMPLATES, ...data?.value || {} }));
  }, []);
  useEffect(() => {
    if (!supabase || !isExecutorView) return;
    (async () => {
      const { data } = await supabase.from("app_settings").select("value").eq("key", "design_overload").maybeSingle();
      let val = data?.value || { active: false, date: null };
      if (val.date !== todayStr()) {
        val = { active: false, date: todayStr() };
        await supabase.from("app_settings").update({ value: val }).eq("key", "design_overload");
      }
      setOverload(val);
    })();
  }, [isExecutorView]);
  async function toggleOverload() {
    const next = { active: !overload.active, date: todayStr() };
    setOverload(next);
    await supabase.from("app_settings").update({ value: next }).eq("key", "design_overload");
  }
  async function load() {
    setLoading(true);
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", "design").single();
    setTab(tabRow);
    if (tabRow && !statusFilter) setStatusFilter(tabRow.status_options[0]);
    const { data: tix } = tabRow ? await supabase.from("tickets").select("*").eq("tab_id", tabRow.id).is("deleted_at", null).order("created_at", { ascending: false }) : { data: [] };
    setTickets(tix || []);
    const { data: p } = await supabase.from("design_platforms").select("*").order("sort_order");
    const { data: t } = await supabase.from("design_types").select("*").order("sort_order");
    const { data: s } = await supabase.from("design_sizes").select("*").order("sort_order");
    setPlatforms(p || []);
    setTypes(t || []);
    setSizes(s || []);
    const { data: profs } = await rosterQuery(supabase).order("name");
    setProfiles(filterProfilesByTeam(profs || [], "Design"));
    setLoading(false);
  }
  async function patchTicket(t, patch) {
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, ...patch } : x));
    await supabase.from("tickets").update(patch).eq("id", t.id);
  }
  async function updateData(t, dataPatch) {
    await patchTicket(t, { data: { ...t.data, ...dataPatch } });
  }
  async function updatePics(t, ids) {
    const patch = { pic_profile_ids: ids.length > 0 ? ids : null, pic_profile_id: ids[0] || null };
    await patchTicket(t, patch);
    logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: t.pic_profile_id || null, after: ids[0] || null });
  }
  async function updateDeadline(t, deadline) {
    await patchTicket(t, { deadline });
    logDeadlineChange({ actor: profile?.id, entity: "ticket", entityId: t.id, before: t.deadline || null, after: deadline || null });
  }
  async function maybeNotifyOverload(nextTickets) {
    const count = nextTickets.filter((x) => x.status === "PROCESS" || x.status === "REVISE").length;
    if (count < OVERLOAD_THRESHOLD) return;
    const { data } = await supabase.from("app_settings").select("value").eq("key", "design_overload_alert_state").maybeSingle();
    const state = data?.value || { active: false, date: null };
    if (state.date === todayStr() && state.active) return;
    const targets = await resolveProfilesByEmail(OVERLOAD_EMAIL);
    if (targets.length > 0) {
      const body = (notifTemplates.overload || DEFAULT_DESIGN_NOTIFICATION_TEMPLATES.overload).replace("{count}", String(count));
      await supabase.from("notifications").insert(
        targets.map((profileId) => ({ profile_id: profileId, title: "Design team overloaded", body, link: "/tickets/design", created_at: (/* @__PURE__ */ new Date()).toISOString() }))
      );
    }
    await supabase.from("app_settings").upsert({ key: "design_overload_alert_state", value: { active: true, date: todayStr() } });
  }
  async function updateStatus(t, newStatus, extra = {}) {
    const newLog = { ...t.status_log, [newStatus]: (/* @__PURE__ */ new Date()).toISOString() };
    const patch = { status: newStatus, status_log: newLog, ...extra };
    setTickets((prev) => {
      const next = prev.map((x) => x.id === t.id ? { ...x, ...patch } : x);
      maybeNotifyOverload(next);
      return next;
    });
    await supabase.from("tickets").update(patch).eq("id", t.id);
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });
  }
  async function handleStatusChange(t, newStatus) {
    if (newStatus === t.status) return;
    if (t.status === "REQUEST" && newStatus === "PROCESS") {
      setProcessModal({ ticket: t, deadline: t.deadline ? t.deadline.slice(0, 10) : "", picIds: t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : []) });
      return;
    }
    if (NOTE_REQUIRED_STATUSES.includes(newStatus) && !(t.data?.note || "").trim()) {
      window.alert(`A Note is required before moving to ${newStatus} \u2014 fill in the Note field for this ticket first.`);
      return;
    }
    const extra = {};
    if (newStatus === "PENDING") {
      extra.data = { ...t.data, returnStatus: t.status };
    }
    if (t.status === "PENDING" && newStatus === t.data?.returnStatus) {
      extra.data = { ...t.data, returnStatus: null };
    }
    await updateStatus(t, newStatus, extra);
  }
  async function confirmProcessModal() {
    const { ticket, deadline, picIds } = processModal;
    if (!deadline || !picIds || picIds.length === 0) {
      window.alert("Both Expected Deadline and at least one PIC are required to move this into Process.");
      return;
    }
    const newLog = { ...ticket.status_log, PROCESS: (/* @__PURE__ */ new Date()).toISOString() };
    const patch = { status: "PROCESS", status_log: newLog, deadline, pic_profile_ids: picIds, pic_profile_id: picIds[0] || null };
    setTickets((prev) => {
      const next = prev.map((x) => x.id === ticket.id ? { ...x, ...patch } : x);
      maybeNotifyOverload(next);
      return next;
    });
    await supabase.from("tickets").update(patch).eq("id", ticket.id);
    setProcessModal(null);
    logTicketStatusChange({ actor: profile?.id, ticketId: ticket.id, prevStatus: ticket.status, newStatus: "PROCESS", statusOptions: tab?.status_options });
    if ((picIds[0] || null) !== (ticket.pic_profile_id || null)) {
      logPicReassign({ actor: profile?.id, entity: "ticket", entityId: ticket.id, before: ticket.pic_profile_id || null, after: picIds[0] || null });
    }
    if (deadline !== (ticket.deadline ? ticket.deadline.slice(0, 10) : "")) {
      logDeadlineChange({ actor: profile?.id, entity: "ticket", entityId: ticket.id, before: ticket.deadline || null, after: deadline || null });
    }
  }
  async function confirmUrgent(t) {
    await updateData(t, { urgentConfirmed: true });
    logAudit({ actor: profile?.id, action: "confirm_urgent", entity: "ticket", entityId: t.id, field: "urgent_confirmed", before: false, after: true });
  }
  const visibleTickets = useMemo(() => {
    const base = isExecutorView ? tickets.filter((t) => t.status === statusFilter) : tickets;
    return base.filter((t) => matchesQuery(t, query));
  }, [tickets, isExecutorView, statusFilter, query]);
  const { pageRows: pagedTickets, page, setPage, pageSize, setPageSize, totalPages, totalRows } = usePagination(visibleTickets);
  const designTeamCount = tickets.filter((t) => t.status === "PROCESS" || t.status === "REVISE").length;
  const waitingCount = tickets.filter((t) => t.status === "REQUEST" && !(t.data?.urgent && !t.data?.urgentConfirmed)).length;
  const inProgressByPic = useMemo(() => {
    const map = {};
    tickets.filter((t) => t.status === "PROCESS" || t.status === "REVISE").forEach((t) => {
      const ids = t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : []);
      const names = ids.map((id) => profiles.find((p) => p.id === id)?.name).filter(Boolean);
      if (names.length === 0) names.push("Unassigned");
      names.forEach((name) => {
        map[name] = (map[name] || 0) + 1;
      });
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [tickets, profiles]);
  const urgentConfirmed = tickets.filter((t) => t.data?.urgent && t.data?.urgentConfirmed && t.status !== "COMPLETE").length;
  const urgentNotConfirmed = tickets.filter((t) => t.data?.urgent && !t.data?.urgentConfirmed && t.status !== "COMPLETE").length;
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container, style: { maxWidth: 1400 } }, /* @__PURE__ */ React.createElement(TypeSwitcher, { kind: "ticket", current: "design" }), /* @__PURE__ */ React.createElement("div", { className: styles.topRow }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Ticket"), /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 0 } }, "Design")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center" } }, isExecutorView && overload && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: toggleOverload,
      title: "When active, new Design tickets can't pick today as their deadline",
      style: {
        background: overload.active ? "#2a1a0a" : "transparent",
        color: overload.active ? "#ffca4d" : "var(--text)",
        border: "1px solid var(--border-strong)",
        borderRadius: 6,
        padding: "9px 16px",
        fontSize: 12,
        fontWeight: 700,
        cursor: "pointer"
      }
    },
    overload.active ? "\u{1F512} Overloaded" : "Overload"
  ), /* @__PURE__ */ React.createElement(Link, { href: "/design-request", className: styles.btnSecondary || styles.btnPrimary, style: { opacity: 0.9 } }, "\u0110\u1EB7t qua Sheet"), /* @__PURE__ */ React.createElement(Link, { href: "/tickets/design/new", className: styles.btnPrimary }, "+ Request"))), isExecutorView && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", minWidth: 140 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", fontWeight: 700, marginBottom: 4 } }, "Design Team Status"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 15, fontWeight: 700 } }, designTeamStatusComment(designTeamCount)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 18, fontWeight: 800 } }, designTeamCount))), /* @__PURE__ */ React.createElement(StatBox, { title: "\u0110ang ch\u1EDD nh\u1EADn", value: waitingCount }), /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", fontWeight: 700, marginBottom: 6 } }, "\u0110ang th\u1EF1c hi\u1EC7n"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, inProgressByPic.length === 0 ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, "\u2014") : inProgressByPic.map(([name, count]) => /* @__PURE__ */ React.createElement("div", { key: name, style: { background: "var(--bg-hover)", borderRadius: 6, padding: "4px 8px", fontSize: 11 } }, name, ": ", /* @__PURE__ */ React.createElement("strong", null, count))))), /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", fontWeight: 700, marginBottom: 6 } }, "Urgent Task"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "rgba(76,175,80,0.15)", color: "#7ee6a8", borderRadius: 6, padding: "4px 8px", fontSize: 11, fontWeight: 700 } }, "Confirmed: ", urgentConfirmed), /* @__PURE__ */ React.createElement("div", { style: { background: "rgba(244,67,54,0.15)", color: "#ff8a80", borderRadius: 6, padding: "4px 8px", fontSize: 11, fontWeight: 700 } }, "Not confirmed: ", urgentNotConfirmed)))), /* @__PURE__ */ React.createElement(SearchBox, { value: query, onChange: setQuery, placeholder: "Search this list\u2026" }), isExecutorView && tab && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" } }, DESIGN_STATUSES.map((s) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: s,
      onClick: () => setStatusFilter(s),
      className: `${styles.tabBtn} ${statusFilter === s ? styles.tabBtnActive : ""}`,
      style: { border: statusFilter === s ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: statusFilter === s ? "rgba(255,107,26,0.1)" : "transparent" }
    },
    s
  ))), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : visibleTickets.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { minWidth: 1500 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { style: { minWidth: 220 } }, "Task"), /* @__PURE__ */ React.createElement("th", null, "Description"), /* @__PURE__ */ React.createElement("th", null, "Platform"), /* @__PURE__ */ React.createElement("th", null, "Design Type"), /* @__PURE__ */ React.createElement("th", null, "Size"), /* @__PURE__ */ React.createElement("th", { style: { minWidth: 140 } }, "Note"), /* @__PURE__ */ React.createElement("th", null, "PIC"), /* @__PURE__ */ React.createElement("th", null, "Proposed PIC"), /* @__PURE__ */ React.createElement("th", { style: { minWidth: 120 } }, "Expected Deadline"), /* @__PURE__ */ React.createElement("th", null, "Status"))), /* @__PURE__ */ React.createElement("tbody", null, pagedTickets.map((t) => /* @__PURE__ */ React.createElement(
    DesignRow,
    {
      key: t.id,
      ticket: t,
      platforms,
      types,
      sizes,
      profiles,
      isExecutorView,
      isDev,
      isAdmin: canEditLockedDeadline(profile),
      onUpdateData: updateData,
      onStatusChange: handleStatusChange,
      onUpdatePics: updatePics,
      onUpdateDeadline: updateDeadline,
      onConfirmUrgent: confirmUrgent
    }
  ))))), /* @__PURE__ */ React.createElement(Pagination, { page, setPage, pageSize, setPageSize, totalPages, totalRows, styles })), processModal && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }, onClick: () => setProcessModal(null) }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 420, width: "100%" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 15, fontWeight: 800, margin: "0 0 10px" } }, "Confirm before moving to Process"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 0 } }, "Expected Deadline and PIC are both required."), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Expected Deadline"), /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, value: processModal.deadline, onChange: (e) => setProcessModal((m) => ({ ...m, deadline: e.target.value })) })), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "PIC"), /* @__PURE__ */ React.createElement(PicTagInput, { styles, value: processModal.picIds, onChange: (ids) => setProcessModal((m) => ({ ...m, picIds: ids })), profiles })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 14 } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnPrimary, onClick: confirmProcessModal }, "Confirm & Move to Process"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, onClick: () => setProcessModal(null) }, "Cancel")))))));
}
function DesignRow({ ticket, platforms, types, sizes, profiles, isExecutorView, isDev, isAdmin, onUpdateData, onStatusChange, onUpdatePics, onConfirmUrgent, onUpdateDeadline }) {
  const status = ticket.status;
  const color = statusColor(status);
  const isUrgentUnconfirmed = !!ticket.data?.urgent && !ticket.data?.urgentConfirmed;
  const statusLocked = isUrgentUnconfirmed;
  const statusEditable = (isExecutorView || status === "REQUEST") && !statusLocked;
  const statusOptions = statusOptionsFor(ticket, isExecutorView);
  const deadlineLocked = status === "PROCESS" && !isDev && !isAdmin;
  const currentPlatform = platforms.find((p) => p.name === ticket.data?.platform);
  const typesForPlatform = currentPlatform ? types.filter((t) => t.platform_id === currentPlatform.id) : [];
  const currentType = types.find((t) => t.name === ticket.data?.designType);
  const sizesForType = currentType ? sizes.filter((s) => s.design_type_id === currentType.id) : [];
  function onPlatformChange(name) {
    onUpdateData(ticket, { platform: name, designType: "", size: "" });
  }
  function onTypeChange(name) {
    onUpdateData(ticket, { designType: name, size: "" });
  }
  const proposedPicName = profiles.find((p) => p.id === ticket.data?.proposedPicProfileId)?.name;
  return /* @__PURE__ */ React.createElement("tr", { style: isUrgentUnconfirmed ? { boxShadow: "inset 3px 0 0 #ff4d4d", background: "rgba(255,77,77,0.06)" } : void 0 }, /* @__PURE__ */ React.createElement("td", { style: { minWidth: 220 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "flex-start" } }, ticket.data?.urgent && /* @__PURE__ */ React.createElement("div", { style: { flexShrink: 0, textAlign: "center", paddingTop: 4 } }, /* @__PURE__ */ React.createElement("div", { style: { color: "#ff4d4d", fontWeight: 800, fontSize: 10, lineHeight: 1.1 } }, "URGENT"), isUrgentUnconfirmed && isDev && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      style: { display: "block", marginTop: 3, padding: "2px 5px", fontSize: 9, fontWeight: 700, color: "#ff4d4d", background: "none", border: "1px solid #ff4d4d", borderRadius: 3, cursor: "pointer" },
      onClick: () => onConfirmUrgent(ticket)
    },
    "confirm"
  ), ticket.data?.urgentConfirmed && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 8, color: "var(--text-faint)", marginTop: 2 } }, "\u2713")), /* @__PURE__ */ React.createElement("textarea", { className: styles.textarea, style: { minHeight: 44, fontSize: 12, padding: "4px 8px", flex: 1 }, defaultValue: ticket.data?.task || "", onBlur: (e) => onUpdateData(ticket, { task: e.target.value }) }))), /* @__PURE__ */ React.createElement("td", { style: { minWidth: 160 } }, /* @__PURE__ */ React.createElement("textarea", { className: styles.textarea, style: { minHeight: 44, fontSize: 12, padding: "4px 8px" }, defaultValue: ticket.data?.description || "", onBlur: (e) => onUpdateData(ticket, { description: e.target.value }) })), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("select", { className: styles.select, style: { padding: "4px 8px", fontSize: 12, minWidth: 180 }, value: ticket.data?.platform || "", onChange: (e) => onPlatformChange(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), platforms.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.id, value: p.name }, p.name)))), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("select", { className: styles.select, style: { padding: "4px 8px", fontSize: 12, minWidth: 180 }, value: ticket.data?.designType || "", onChange: (e) => onTypeChange(e.target.value), disabled: !currentPlatform }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), typesForPlatform.map((t) => /* @__PURE__ */ React.createElement("option", { key: t.id, value: t.name }, t.name)))), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("select", { className: styles.select, style: { padding: "4px 8px", fontSize: 12, minWidth: 180 }, value: ticket.data?.size || "", onChange: (e) => onUpdateData(ticket, { size: e.target.value }), disabled: !currentType }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), sizesForType.map((s) => /* @__PURE__ */ React.createElement("option", { key: s.id, value: s.label }, s.label)))), /* @__PURE__ */ React.createElement("td", { style: { minWidth: 140 } }, /* @__PURE__ */ React.createElement(NoteCell, { value: ticket.data?.note, editable: isExecutorView, onSave: (v) => onUpdateData(ticket, { note: v }), placeholder: "Note missing stuff\u2026" })), /* @__PURE__ */ React.createElement("td", { style: { minWidth: 160 } }, isExecutorView ? /* @__PURE__ */ React.createElement(PicTagInput, { styles, value: ticket.pic_profile_ids || (ticket.pic_profile_id ? [ticket.pic_profile_id] : []), onChange: (ids) => onUpdatePics(ticket, ids), profiles }) : (ticket.pic_profile_ids || (ticket.pic_profile_id ? [ticket.pic_profile_id] : [])).map((id) => profiles.find((p) => p.id === id)?.name).filter(Boolean).join(", ") || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12 } }, status === "REQUEST" ? proposedPicName || "\u2014" : ""), /* @__PURE__ */ React.createElement("td", null, isExecutorView || isDev || isAdmin ? /* @__PURE__ */ React.createElement(
    DateInput,
    {
      className: styles.input,
      style: { padding: "4px 6px", fontSize: 11 },
      defaultValue: ticket.deadline ? ticket.deadline.slice(0, 10) : "",
      disabled: deadlineLocked,
      title: deadlineLocked ? "Locked while in Process \u2014 only dev/admin can change it now." : void 0,
      onBlur: (e) => onUpdateDeadline(ticket, e.target.value || null)
    }
  ) : fmtDate(ticket.deadline)), /* @__PURE__ */ React.createElement("td", null, statusEditable ? /* @__PURE__ */ React.createElement(
    "select",
    {
      value: status,
      onChange: (e) => onStatusChange(ticket, e.target.value),
      style: { background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 }
    },
    statusOptions.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s))
  ) : /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { background: color.bg, color: color.fg }, title: statusLocked ? "Locked \u2014 waiting on dev to confirm this is genuinely urgent" : void 0 }, status, statusLocked ? " \u{1F512}" : "")));
}
