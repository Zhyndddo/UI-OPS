"use client";
import DateInput from "./DateInput";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabaseClient";
import { fmtDate, statusColor } from "./helpers";
import { useAuth } from "./AuthContext";
import { TICKET_CONFIGS } from "./ticketConfigs";
import { HOP_TAC_TICKET_TYPE } from "./labelHopTacStatus";
const HOP_TAC_TYPES = Object.values(HOP_TAC_TICKET_TYPE);
import { isExecutorSegment, anyTeam } from "./teamTypes";
import { filterProfilesByTeam } from "./workstationHelpers";
import TypeSwitcher from "./TypeSwitcher";
import { usePagination } from "./usePagination";
import Pagination from "./Pagination";
import SearchBox, { matchesQuery } from "./SearchBox";
import NoteCell from "./NoteCell";
import ProfileSearchField from "./ProfileSearchField";
import PicTagInput from "./PicTagInput";
import { statusNeedsNote, withStatusNote } from "./statusNoteGate";
import { useIsMobile } from "./useIsMobile";
import { logTicketStatusChange, logPicReassign } from "./auditLog";
import { TIKTOK_CHANNEL_GROUPS, ADS_METRICS } from "../app/booking/page";
import styles from "../app/shared.module.css";
import LoadingSkeleton from "./LoadingSkeleton";
import { rosterQuery } from "./roster";
import { ticketCode } from "./ticketCode";
const TIKTOK_BRAND_OPTIONS = [...TIKTOK_CHANNEL_GROUPS["Partner"], ...TIKTOK_CHANNEL_GROUPS["In-house"]];
const ADS_BRAND_OPTIONS = Object.keys(ADS_METRICS);
const REFUND_LIKE = ["REFUND", "T\u1EEB ch\u1ED1i"];
const COMPUTED_LIST_COLUMNS = {
  phai_sinh: [
    { key: "artistGroup", label: "Artist", compute: (d) => [d.artist, d.composer ? `Composer: ${d.composer}` : null].filter(Boolean).join("\n") },
    { key: "contributorGroup", label: "Contributor", compute: (d) => [d.producer ? `Producer: ${d.producer}` : null, d.mixer ? `Mixer: ${d.mixer}` : null].filter(Boolean).join("\n") },
    { key: "releaseGroup", label: "Release", compute: (d) => [d.releaseDate ? fmtDate(d.releaseDate) : null, d.releaseTime].filter(Boolean).join(" ") || "\u2014" }
  ]
};
const COMPUTED_REPLACES = {
  phai_sinh: ["artist", "composer", "producer", "mixer", "releaseDate", "releaseTime"],
  // Round 325 — Khác's new "selfTask" checkbox (lib/ticketConfigs.js) is a
  // visibility flag, not a displayable data field — reusing this
  // "excluded from the list view" mechanism keeps it out of previewFields
  // (and off the generic plain-text-input renderer, which would otherwise
  // show/edit a raw true/false) without a new field-hiding concept. It's
  // shown instead as a small badge — see the "🔒 Personal" marker below.
  khac: ["selfTask"]
};
const RELEASE_COLUMN_OVERRIDES = {
  hop_dong_nhac_so: { fieldKey: "releaseId", label: "Label", selectField: "label", compute: (release, rawValue, data) => release?.label || data?.labelName || rawValue || "\u2014" },
  // Round 592 — Hợp Đồng Publishing / Youtube tickets are mostly created from the Label list
  // (data.labelId / labelName, NO DID), so the DID column was blank. Show an info cell instead:
  // a label ticket -> "Label: <name>"; a DID ticket -> DID, title, artist, label of that release.
  hop_dong_publishing: { fieldKey: "releaseId", label: "Info", selectField: "label, title, main_artist", compute: hopDongInfo },
  hop_dong_youtube: { fieldKey: "releaseId", label: "Info", selectField: "label, title, main_artist", compute: hopDongInfo }
};
function hopDongInfo(release, rawValue, data) {
  const lines = [];
  if (data?.labelName) lines.push(`Label: ${data.labelName}`);
  if (release) {
    lines.push([release.did, release.title].filter(Boolean).join(" \xB7 "));
    if (release.main_artist) lines.push(release.main_artist);
    if (!data?.labelName && release.label) lines.push(`Label: ${release.label}`);
  } else if (rawValue) lines.push(rawValue);
  return lines.filter(Boolean).join("\n") || "\u2014";
}
const SMALL_RESULT_THRESHOLD = 200;
const BUFFER_PAGE_MULTIPLIER = 5;
function selfTaskVisibilityFilter(profileId) {
  const mine = profileId ? `,requester_profile_id.eq.${profileId}` : "";
  return `data->>selfTask.is.null,data->>selfTask.eq.false${mine}`;
}
function computeAnchorPage(targetPage) {
  const half = Math.floor(BUFFER_PAGE_MULTIPLIER / 2);
  return Math.max(1, targetPage - half);
}
export default function TicketListPage({ typeKey, basePath, externalLink }) {
  const config = TICKET_CONFIGS[typeKey];
  const { profile } = useAuth();
  const isMobile = useIsMobile();
  const [tab, setTab] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [releaseMap, setReleaseMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [focusTicketId, setFocusTicketId] = useState(null);
  const releaseOverride = RELEASE_COLUMN_OVERRIDES[typeKey] || null;
  const [bufferMode, setBufferMode] = useState(false);
  const [bufferAnchorPage, setBufferAnchorPage] = useState(1);
  const [bufferTotalRows, setBufferTotalRows] = useState(0);
  const [bufferLoading, setBufferLoading] = useState(false);
  const [bufPage, setBufPage] = useState(1);
  const [bufPageSize, setBufPageSize] = useState(50);
  useEffect(() => {
    if (!supabase) return;
    const fid = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ticket") : null;
    if (fid) setFocusTicketId(fid);
    loadTab();
    rosterQuery(supabase).order("name").then(({ data }) => setProfiles(filterProfilesByTeam(data || [], config?.executorTeam)));
  }, []);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);
  async function loadTab() {
    setLoading(true);
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", typeKey).single();
    if (!tabRow) {
      setLoading(false);
      return;
    }
    setTab(tabRow);
    if (!statusFilter) {
      let initialStatus = tabRow.status_options[0];
      const fid = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ticket") : null;
      if (fid) {
        const { data: focusRow } = await supabase.from("tickets").select("status").eq("id", fid).eq("tab_id", tabRow.id).maybeSingle();
        if (focusRow?.status && tabRow.status_options.includes(focusRow.status)) initialStatus = focusRow.status;
      }
      setStatusFilter(initialStatus);
    } else await loadRows(tabRow, statusFilter, debouncedQuery.length > 0);
  }
  const isExecutorView = !config?.executorTeam || !profile?.segment || anyTeam(profile, (s) => isExecutorSegment(s, config.executorTeam));
  const hasActiveSearch = debouncedQuery.length > 0;
  useEffect(() => {
    if (!tab || !statusFilter) return;
    loadRows(tab, statusFilter, hasActiveSearch || !!focusTicketId);
  }, [tab, statusFilter, isExecutorView, hasActiveSearch, focusTicketId]);
  async function fetchBuffer(tabRow, status, anchorPage, size) {
    const bufferSize = size * BUFFER_PAGE_MULTIPLIER;
    const from = (anchorPage - 1) * size;
    const to = from + bufferSize - 1;
    const { data } = await supabase.from("tickets").select("*, profiles!tickets_pic_profile_id_fkey(name)").eq("tab_id", tabRow.id).is("deleted_at", null).eq("status", status).or(selfTaskVisibilityFilter(profile?.id)).order("created_at", { ascending: false }).range(from, to);
    return data || [];
  }
  async function loadRows(tabRow, status, hasSearch) {
    setLoading(true);
    setBufferMode(false);
    if (!isExecutorView) {
      const { data } = await supabase.from("tickets").select("*, profiles!tickets_pic_profile_id_fkey(name)").eq("tab_id", tabRow.id).is("deleted_at", null).or(selfTaskVisibilityFilter(profile?.id)).order("created_at", { ascending: false });
      setTickets(data || []);
      setLoading(false);
      return;
    }
    const { count } = await supabase.from("tickets").select("id", { count: "exact", head: true }).eq("tab_id", tabRow.id).is("deleted_at", null).eq("status", status).or(selfTaskVisibilityFilter(profile?.id));
    const total = count ?? 0;
    if (total <= SMALL_RESULT_THRESHOLD || hasSearch) {
      const { data } = await supabase.from("tickets").select("*, profiles!tickets_pic_profile_id_fkey(name)").eq("tab_id", tabRow.id).is("deleted_at", null).eq("status", status).or(selfTaskVisibilityFilter(profile?.id)).order("created_at", { ascending: false });
      setTickets(data || []);
      setBufPage(1);
      setLoading(false);
      return;
    }
    const anchor = computeAnchorPage(1);
    const rows = await fetchBuffer(tabRow, status, anchor, bufPageSize);
    setTickets(rows);
    setBufferMode(true);
    setBufferAnchorPage(anchor);
    setBufferTotalRows(total);
    setBufPage(1);
    setLoading(false);
  }
  async function gotoBufferPage(nextPageOrUpdater) {
    const target = typeof nextPageOrUpdater === "function" ? nextPageOrUpdater(bufPage) : nextPageOrUpdater;
    const bufferPages = Math.max(1, Math.ceil((tickets.length || 1) / bufPageSize));
    const withinBuffer = target >= bufferAnchorPage && target < bufferAnchorPage + bufferPages;
    if (withinBuffer) {
      setBufPage(target);
      return;
    }
    setBufferLoading(true);
    const anchor = computeAnchorPage(target);
    const rows = await fetchBuffer(tab, statusFilter, anchor, bufPageSize);
    setTickets(rows);
    setBufferAnchorPage(anchor);
    setBufPage(target);
    setBufferLoading(false);
  }
  async function changeBufferPageSize(nextSizeOrUpdater) {
    const target = typeof nextSizeOrUpdater === "function" ? nextSizeOrUpdater(bufPageSize) : nextSizeOrUpdater;
    setBufferLoading(true);
    setBufPageSize(target);
    const anchor = computeAnchorPage(1);
    const rows = await fetchBuffer(tab, statusFilter, anchor, target);
    setTickets(rows);
    setBufferAnchorPage(anchor);
    setBufPage(1);
    setBufferLoading(false);
  }
  useEffect(() => {
    if (!releaseOverride || tickets.length === 0) return;
    const dids = [...new Set(tickets.map((t) => t.data?.[releaseOverride.fieldKey]).filter(Boolean))];
    if (dids.length === 0) return;
    supabase.from("releases").select(`id, did, ${releaseOverride.selectField}`).in("did", dids).then(({ data: rels }) => {
      if (!rels || rels.length === 0) return;
      setReleaseMap((prev) => {
        const map = { ...prev };
        rels.forEach((r) => map[r.did] = r);
        return map;
      });
    });
  }, [tickets, releaseOverride]);
  async function syncHopTac(ticketId) {
    if (!HOP_TAC_TYPES.includes(typeKey)) return;
    try {
      const { data: sess } = await supabase.auth.getSession();
      await fetch("/api/hop-tac-sync", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess?.session?.access_token || ""}` }, body: JSON.stringify({ ticketId }) });
    } catch (e) {
    }
  }
  async function updateField(t, key, value, editedByRequester) {
    const newData = { ...t.data, [key]: value };
    if (HOP_TAC_TYPES.includes(typeKey) && key === "contractUrl" && String(value || "").trim() && !String(newData.sentDate || "").trim()) {
      newData.sentDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(/* @__PURE__ */ new Date());
    }
    if (editedByRequester) {
      newData.__requesterEdited = true;
      newData.__requesterEditedAt = (/* @__PURE__ */ new Date()).toISOString();
      newData.__requesterEditedField = key;
      newData.__requesterEditedBy = profile?.name || null;
    }
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, data: newData } : x));
    await supabase.from("tickets").update({ data: newData }).eq("id", t.id);
    if (["contractUrl", "sentDate", "signedDate"].includes(key)) syncHopTac(t.id);
    if (editedByRequester && config.executorTeam) {
      const fieldLabel = config.fields.find((f) => f.key === key)?.label || key;
      await supabase.rpc("fanout_notification", {
        p_team: config.executorTeam,
        p_type: "ticket_edited",
        p_title: `${config.label} ticket edited by requester`,
        p_body: `${profile?.name || "The requester"} changed "${fieldLabel}".`,
        p_link: basePath,
        p_ticket_id: t.id
      });
    }
  }
  async function acknowledgeEdit(t) {
    const newData = { ...t.data, __requesterEdited: false };
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, data: newData } : x));
    await supabase.from("tickets").update({ data: newData }).eq("id", t.id);
  }
  async function updatePics(t, ids) {
    const prevIds = t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : []);
    const patch = { pic_profile_ids: ids.length > 0 ? ids : null, pic_profile_id: ids[0] || null };
    if (prevIds.length === 0 && ids.length > 0 && t.status === tab.default_status) {
      const nextStatus = tab.status_options[1];
      if (nextStatus) {
        patch.status = nextStatus;
        patch.status_log = { ...t.status_log, [nextStatus]: (/* @__PURE__ */ new Date()).toISOString() };
      }
    }
    const firstPic = profiles.find((p) => p.id === ids[0]);
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, ...patch, profiles: firstPic ? { name: firstPic.name } : null } : x));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: prevIds, after: patch.pic_profile_ids });
  }
  async function updateStatus(t, newStatus) {
    const newLog = { ...t.status_log, [newStatus]: (/* @__PURE__ */ new Date()).toISOString() };
    const patch = { status: newStatus, status_log: newLog };
    if (config.warnEmptyBrandOnComplete && newStatus === "COMPLETE" && !String(t.data?.brand || "").trim()) {
      if (typeof window !== "undefined" && !window.confirm("Brand is empty on this ticket.\n\nWithout a Brand it will NOT show up in Marketing Cost. Pick a Brand in the list first, or press OK to complete it anyway.")) return;
    }
    if (REFUND_LIKE.includes(newStatus)) patch.pic_profile_id = null;
    if (statusNeedsNote(newStatus)) {
      const newData = withStatusNote(t.data, newStatus);
      if (!newData) return;
      patch.data = newData;
    }
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, ...patch, profiles: patch.pic_profile_id === null ? null : x.profiles } : x));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    syncHopTac(t.id);
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });
  }
  const visibleTickets = useMemo(() => {
    const base = isExecutorView ? tickets.filter((t) => t.status === statusFilter) : [...tickets].sort((a, b) => (REFUND_LIKE.includes(a.status) ? 0 : 1) - (REFUND_LIKE.includes(b.status) ? 0 : 1));
    const focused = focusTicketId ? base.filter((t) => t.id === focusTicketId) : [];
    const scoped = focused.length > 0 ? focused : base;
    const qq = query.trim().toLowerCase();
    return scoped.filter((t) => matchesQuery(t, query) || qq && ticketCode(t.id).toLowerCase().includes(qq));
  }, [tickets, isExecutorView, statusFilter, query, focusTicketId]);
  const focusActive = !!focusTicketId && visibleTickets.length > 0 && visibleTickets.every((t) => t.id === focusTicketId) && !query;
  function clearFocus() {
    setFocusTicketId(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("ticket");
      window.history.replaceState(null, "", url.toString());
    }
  }
  const clientPagination = usePagination(visibleTickets, { defaultPageSize: bufPageSize });
  const page = bufferMode ? bufPage : clientPagination.page;
  const pageSize = bufferMode ? bufPageSize : clientPagination.pageSize;
  const setPage = bufferMode ? gotoBufferPage : clientPagination.setPage;
  const setPageSize = bufferMode ? changeBufferPageSize : clientPagination.setPageSize;
  const totalPages = bufferMode ? Math.max(1, Math.ceil(bufferTotalRows / bufPageSize)) : clientPagination.totalPages;
  const totalRows = bufferMode ? bufferTotalRows : clientPagination.totalRows;
  const pagedTickets = bufferMode ? visibleTickets.slice((bufPage - bufferAnchorPage) * bufPageSize, (bufPage - bufferAnchorPage + 1) * bufPageSize) : clientPagination.pageRows;
  if (!config) return /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, "Unknown ticket type: ", typeKey));
  const computedCols = COMPUTED_LIST_COLUMNS[typeKey] || [];
  const replaced = COMPUTED_REPLACES[typeKey] || [];
  const listFields = config.fields.filter((f) => !replaced.includes(f.key));
  const pinnedFields = config.listFieldKeys ? config.listFieldKeys.map((k) => listFields.find((f) => f.key === k)).filter(Boolean) : null;
  const previewFields = pinnedFields || [...computedCols, ...listFields].slice(0, 4);
  return /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement(TypeSwitcher, { kind: "ticket", current: typeKey }), /* @__PURE__ */ React.createElement("div", { className: styles.topRow }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Ticket"), /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 0 } }, config.label)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, externalLink && /* @__PURE__ */ React.createElement(
    "a",
    {
      href: externalLink.url,
      target: "_blank",
      rel: "noopener noreferrer",
      className: styles.btnSecondary,
      style: { textDecoration: "none", display: "inline-flex", alignItems: "center" }
    },
    externalLink.label
  ), /* @__PURE__ */ React.createElement(Link, { href: `${basePath}/new`, className: styles.btnPrimary }, "+ New Ticket"))), /* @__PURE__ */ React.createElement(SearchBox, { value: query, onChange: setQuery, placeholder: "Search this list\u2026" }), isExecutorView && tab && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" } }, tab.status_options.map((s) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: s,
      onClick: () => setStatusFilter(s),
      className: `${styles.tabBtn} ${statusFilter === s ? styles.tabBtnActive : ""}`,
      style: { border: statusFilter === s ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: statusFilter === s ? "rgba(255,107,26,0.1)" : "transparent" }
    },
    s
  ))), focusActive && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, margin: "0 0 12px", padding: "8px 12px", border: "1px solid var(--accent)", borderRadius: 6, background: "rgba(255,107,26,0.08)", fontSize: 12 } }, /* @__PURE__ */ React.createElement("span", null, "Showing the ticket you opened from a notification."), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: clearFocus, style: { background: "none", border: "1px solid var(--accent)", color: "var(--accent)", borderRadius: 4, padding: "3px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer" } }, "Show all ", statusFilter ? `${statusFilter} ` : "", "tickets")), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : visibleTickets.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet.") : isMobile ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 12 } }, pagedTickets.map((t, i) => /* @__PURE__ */ React.createElement(
    TicketRow,
    {
      key: t.id,
      mobile: true,
      ticket: t,
      index: (page - 1) * pageSize + i,
      previewFields,
      computedCols,
      config,
      tab,
      profiles,
      isExecutorView,
      onUpdateField: updateField,
      onUpdateStatus: updateStatus,
      onUpdatePic: updatePics,
      onAcknowledgeEdit: acknowledgeEdit,
      releaseOverride,
      release: releaseOverride ? releaseMap[t.data?.[releaseOverride.fieldKey]] : null
    }
  ))), /* @__PURE__ */ React.createElement(Pagination, { page, setPage, pageSize, setPageSize, totalPages, totalRows, styles })) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "#"), /* @__PURE__ */ React.createElement("th", null, "Ng\xE0y Order"), previewFields.map((f) => /* @__PURE__ */ React.createElement("th", { key: f.key }, releaseOverride?.fieldKey === f.key ? releaseOverride.label : f.label)), /* @__PURE__ */ React.createElement("th", null, "PIC"), /* @__PURE__ */ React.createElement("th", null, "Deadline"), /* @__PURE__ */ React.createElement("th", null, "Status"))), /* @__PURE__ */ React.createElement("tbody", null, pagedTickets.map((t, i) => /* @__PURE__ */ React.createElement(
    TicketRow,
    {
      key: t.id,
      ticket: t,
      index: (page - 1) * pageSize + i,
      previewFields,
      computedCols,
      config,
      tab,
      profiles,
      isExecutorView,
      onUpdateField: updateField,
      onUpdateStatus: updateStatus,
      onUpdatePic: updatePics,
      onAcknowledgeEdit: acknowledgeEdit,
      releaseOverride,
      release: releaseOverride ? releaseMap[t.data?.[releaseOverride.fieldKey]] : null
    }
  ))))), /* @__PURE__ */ React.createElement(Pagination, { page, setPage, pageSize, setPageSize, totalPages, totalRows, styles }))));
}
const fieldLabelStyle = { fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 4 };
function TicketRow({ ticket, index, previewFields, computedCols, config, tab, profiles, isExecutorView, onUpdateField, onUpdateStatus, onUpdatePic, onAcknowledgeEdit, mobile = false, releaseOverride = null, release = null }) {
  const [rowDrafts, setRowDrafts] = useState({});
  const setRowDraft = (key, v) => setRowDrafts((d) => ({ ...d, [key]: v }));
  const status = ticket.status;
  const color = statusColor(status);
  const isRefundLike = REFUND_LIKE.includes(status);
  const statusEditable = isExecutorView || isRefundLike;
  const statusOptions = isExecutorView ? tab?.status_options || [] : [status, tab?.default_status, tab?.status_options?.[tab.status_options.length - 1]].filter((v, i, a) => v && a.indexOf(v) === i);
  const showEditedHighlight = isExecutorView && !!ticket.data?.__requesterEdited;
  function fieldBody(f) {
    const isComputed = computedCols.some((c) => c.key === f.key);
    const value = isComputed ? f.compute(ticket.data) : ticket.data?.[f.key];
    if (releaseOverride && releaseOverride.fieldKey === f.key) {
      return /* @__PURE__ */ React.createElement("div", { style: { maxWidth: mobile ? "none" : 200, whiteSpace: "pre-line", fontSize: 12 } }, releaseOverride.compute(release, value, ticket.data));
    }
    const canEdit = !isComputed;
    if (!canEdit) {
      return /* @__PURE__ */ React.createElement("div", { style: { maxWidth: mobile ? "none" : 200, whiteSpace: "pre-line", fontSize: 12 } }, value || "\u2014");
    }
    if (f.key === "note") {
      return /* @__PURE__ */ React.createElement(NoteCell, { value, onSave: (v) => onUpdateField(ticket, f.key, v, !isExecutorView) });
    }
    if (f.type === "profileSearch") {
      return /* @__PURE__ */ React.createElement(
        ProfileSearchField,
        {
          styles,
          value: rowDrafts[f.key] ?? value ?? "",
          onChange: (v) => setRowDraft(f.key, v),
          onCommit: (v) => {
            setRowDraft(f.key, void 0);
            onUpdateField(ticket, f.key, v, !isExecutorView);
          },
          placeholder: f.label
        }
      );
    }
    if (config.brandSelectByCategory && f.key === "brand") {
      const opts = ticket.data?.category === "Ads" ? ADS_BRAND_OPTIONS : ticket.data?.category === "TikTok Channel" ? TIKTOK_BRAND_OPTIONS : [...TIKTOK_BRAND_OPTIONS, ...ADS_BRAND_OPTIONS];
      return /* @__PURE__ */ React.createElement(
        "select",
        {
          className: styles.input,
          style: { padding: "4px 8px", fontSize: 12, minWidth: mobile ? 0 : 140, width: mobile ? "100%" : void 0, boxSizing: "border-box", borderColor: value ? void 0 : "var(--error-fg)" },
          value: value || "",
          onChange: (e) => onUpdateField(ticket, f.key, e.target.value, !isExecutorView)
        },
        /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 pick Brand \u2014"),
        opts.map((b) => /* @__PURE__ */ React.createElement("option", { key: b, value: b }, b))
      );
    }
    if (f.type === "date") {
      return /* @__PURE__ */ React.createElement(
        DateInput,
        {
          key: String(value || ""),
          className: styles.input,
          style: { padding: "4px 8px", fontSize: 12, minWidth: mobile ? 0 : 130, width: mobile ? "100%" : void 0, boxSizing: "border-box" },
          defaultValue: value || "",
          onBlur: (e) => {
            if (e.target.value !== (value || "")) onUpdateField(ticket, f.key, e.target.value, !isExecutorView);
          }
        }
      );
    }
    if (f.type === "url") {
      const href = /^https?:\/\//i.test(String(value || "")) ? value : "";
      return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement(
        "input",
        {
          key: String(value || ""),
          className: styles.input,
          placeholder: "https://\u2026",
          style: { padding: "4px 8px", fontSize: 12, minWidth: mobile ? 0 : 150, width: mobile ? "100%" : void 0, boxSizing: "border-box" },
          defaultValue: value || "",
          onBlur: (e) => {
            const v = e.target.value.trim();
            if (v !== (value || "")) onUpdateField(ticket, f.key, v, !isExecutorView);
          }
        }
      ), href && /* @__PURE__ */ React.createElement("a", { href, target: "_blank", rel: "noopener noreferrer", title: "M\u1EDF h\u1EE3p \u0111\u1ED3ng", style: { fontSize: 14, textDecoration: "none" } }, "\u2197"));
    }
    return /* @__PURE__ */ React.createElement(
      "input",
      {
        className: styles.input,
        style: { padding: "4px 8px", fontSize: 12, minWidth: mobile ? 0 : 180, width: mobile ? "100%" : void 0, boxSizing: "border-box" },
        defaultValue: value || "",
        onBlur: (e) => onUpdateField(ticket, f.key, e.target.value, !isExecutorView)
      }
    );
  }
  const picIds = ticket.pic_profile_ids || (ticket.pic_profile_id ? [ticket.pic_profile_id] : []);
  const picNames = picIds.map((id) => profiles.find((p) => p.id === id)?.name).filter(Boolean);
  const picBody = isExecutorView ? /* @__PURE__ */ React.createElement("div", { style: { minWidth: mobile ? 0 : "16ch", maxWidth: mobile ? "100%" : 220 } }, /* @__PURE__ */ React.createElement(PicTagInput, { styles, value: picIds, onChange: (ids) => onUpdatePic(ticket, ids), profiles })) : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12 } }, picNames.length > 0 ? picNames.join(", ") : "\u2014");
  const statusBody = statusEditable ? /* @__PURE__ */ React.createElement(
    "select",
    {
      value: status,
      onChange: (e) => onUpdateStatus(ticket, e.target.value),
      style: { background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 }
    },
    statusOptions.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s))
  ) : /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { background: color.bg, color: color.fg } }, status);
  const selfTaskBadge = ticket.data?.selfTask ? /* @__PURE__ */ React.createElement("span", { title: "Only visible to you", style: { fontSize: 10, fontWeight: 700, color: "var(--text-faint)", border: "1px solid var(--border)", borderRadius: 4, padding: "2px 6px", whiteSpace: "nowrap" } }, "\u{1F512} Personal") : null;
  if (mobile) {
    return /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 10, padding: 14, background: showEditedHighlight ? "rgba(255,107,26,0.06)" : "var(--bg-card)", boxShadow: showEditedHighlight ? "inset 3px 0 0 var(--accent)" : void 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700 } }, "#", index + 1), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: "var(--text-faint)", fontFamily: "monospace" } }, ticketCode(ticket.id), ticket.data?.formCode ? ` \xB7 ${ticket.data.formCode}` : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)" } }, fmtDate(ticket.created_at)), showEditedHighlight && /* @__PURE__ */ React.createElement(
      "div",
      {
        title: `Edited by ${ticket.data?.__requesterEditedBy || "requester"} \u2014 tap to clear`,
        onClick: () => onAcknowledgeEdit(ticket),
        style: { cursor: "pointer", fontSize: 10, fontWeight: 700, color: "var(--accent)", marginTop: 2 }
      },
      "\u270E edited"
    )), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 }, title: ticket.data?.note || void 0 }, selfTaskBadge, statusBody)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } }, previewFields.map((f) => /* @__PURE__ */ React.createElement("div", { key: f.key }, /* @__PURE__ */ React.createElement("div", { style: fieldLabelStyle }, releaseOverride?.fieldKey === f.key ? releaseOverride.label : f.label), fieldBody(f))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: fieldLabelStyle }, "PIC"), picBody), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: fieldLabelStyle }, "Deadline"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12 } }, fmtDate(ticket.deadline))))));
  }
  return /* @__PURE__ */ React.createElement("tr", { style: showEditedHighlight ? { boxShadow: "inset 3px 0 0 var(--accent)", background: "rgba(255,107,26,0.06)" } : void 0 }, /* @__PURE__ */ React.createElement("td", null, index + 1, /* @__PURE__ */ React.createElement("div", { title: "M\xE3 ticket (v\xE0 m\xE3 form g\u1ED1c n\u1EBFu ticket \u0111\u1EBFn t\u1EEB form c\xF4ng khai)", style: { fontSize: 10.5, color: "var(--text-faint)", fontFamily: "monospace", whiteSpace: "nowrap" } }, ticketCode(ticket.id), ticket.data?.formCode ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("br", null), ticket.data.formCode) : null), showEditedHighlight && /* @__PURE__ */ React.createElement(
    "div",
    {
      title: `Edited by ${ticket.data?.__requesterEditedBy || "requester"} \u2014 click to clear`,
      onClick: () => onAcknowledgeEdit(ticket),
      style: { cursor: "pointer", fontSize: 9, fontWeight: 700, color: "var(--accent)", marginTop: 2, whiteSpace: "nowrap" }
    },
    "\u270E edited"
  )), /* @__PURE__ */ React.createElement("td", null, fmtDate(ticket.created_at)), previewFields.map((f) => /* @__PURE__ */ React.createElement("td", { key: f.key }, fieldBody(f))), /* @__PURE__ */ React.createElement("td", null, picBody), /* @__PURE__ */ React.createElement("td", null, fmtDate(ticket.deadline)), /* @__PURE__ */ React.createElement("td", { title: ticket.data?.note || void 0 }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } }, selfTaskBadge, statusBody)));
}
