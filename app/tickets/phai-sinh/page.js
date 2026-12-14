"use client";

import DateInput from "../../../lib/DateInput";
import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { fmtDate, statusColor } from "../../../lib/helpers";
import { useAuth } from "../../../lib/AuthContext";
import { isOpsTeam, anyTeam } from "../../../lib/teamTypes";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import LinkOrEditCell from "../../../lib/LinkOrEditCell";
import PhaiSinhSmartlinkPopup from "../../../lib/PhaiSinhSmartlinkPopup";
import { usePagination } from "../../../lib/usePagination";
import Pagination from "../../../lib/Pagination";
import SearchBox, { matchesQuery } from "../../../lib/SearchBox";
import NoteCell from "../../../lib/NoteCell";
import { PHAI_SINH_TYPE_OPTIONS, isKhoNhacType, isMetadataConfirmed, CHILD_STATUS_COUNTERS } from "../../../lib/phaiSinhTypes";
import { canEditLockedDeadline, canViewProjectRightsType, canEditProjectRightsType } from "../../../lib/permissions";
import ProjectRightsTypeTag from "../../../lib/ProjectRightsTypeTag";
import { projectRightsTypeInfo, projectRightsTypePillClass } from "../../../lib/projectRightsType";
import { statusNeedsNote, withStatusNote } from "../../../lib/statusNoteGate";
import { useIsMobile } from "../../../lib/useIsMobile";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
// Round 282 — audit log / requester attribution
import { logTicketStatusChange, logPicReassign, logDeadlineChange } from "../../../lib/auditLog";
import PicTagInput, { picIdsOfTicket, picNamesOf } from "../../../lib/PicTagInput";
import { rosterQuery } from "../../../lib/roster";

// Rebuilt bespoke to match v1's real Phái Sinh table exactly — it shows
// every real column continuously (not capped at a short preview), with
// v1's computed group columns (Artist+Composer, Producer+Mixer,
// Release Date+Time combined) and the link-or-edit URL pattern. PIC and
// Deadline are v2 additions layered on top, not in v1.
//
// Round 41 — merged with Phái Sinh (Batch): Type now decides the row's
// behavior (isKhoNhacType). Kho Nhạc-family rows (Kho nhạc / Chuyển net /
// Takedown) grey out the single-song-only fields, repurpose the URL cell
// into an "Open Batch" link into the same children table Batch Phái Sinh
// already used (app/tickets/batch-phai-sinh/[id]/page.js, unchanged —
// tab-agnostic), and get a mini counter dashboard computed from their
// phai_sinh_batch_items children.
const REFUND_LIKE = ["REFUND"];

// Round 276 — buffered server-side pagination, same pattern as Round 275's
// pilot in lib/TicketListPage.js (see
// claude/server-side-pagination-pitch.md for the full writeup). Executor
// view only — the requester view has no status dimension to scope a query
// by and stays exactly as it was, fetching everything on every load.
const SMALL_RESULT_THRESHOLD = 200;
const BUFFER_PAGE_MULTIPLIER = 5;
function computeAnchorPage(targetPage) {
  const half = Math.floor(BUFFER_PAGE_MULTIPLIER / 2);
  return Math.max(1, targetPage - half);
}

export default function PhaiSinhList() {
  const { profile } = useAuth();
  const isMobile = useIsMobile();
  // Round 294 — project rights-type tag, AR/OPS only.
  const showProjectRightsTypeColumn = canViewProjectRightsType(profile);
  const canEditProjectRightsTypeHere = canEditProjectRightsType(profile);
  const [tab, setTab] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  const [query, setQuery] = useState(""); // round 76 — quick index search box
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [relatedReleases, setRelatedReleases] = useState({}); // did -> release (gate_split_share/gate_phu_luc_publishing only)
  const [itemsByBatch, setItemsByBatch] = useState({}); // ticket id -> phai_sinh_batch_items rows, Kho Nhạc-family only
  // Round 226 — ticket id -> phai_sinh_smartlinks rows already tracked
  // for it (see lib/PhaiSinhSmartlinkPopup.js). Was never fetched here at
  // all, so "Track Smartlink" gave zero indication whether a save had
  // actually gone through — the popup's onSaved was a plain no-op. Now
  // used to show a real "already tracked" badge instead of always just
  // offering the button, per explicit request.
  const [smartlinksByTicket, setSmartlinksByTicket] = useState({});

  // Round 276 — buffer-mode bookkeeping, same shape as lib/TicketListPage.js.
  const [bufferMode, setBufferMode] = useState(false);
  const [bufferAnchorPage, setBufferAnchorPage] = useState(1);
  const [bufferTotalRows, setBufferTotalRows] = useState(0);
  const [bufferLoading, setBufferLoading] = useState(false);
  const [bufPage, setBufPage] = useState(1);
  const [bufPageSize, setBufPageSize] = useState(50);

  const canEditDeadline = canEditLockedDeadline(profile); // round 57 — teamlead+

  const isExecutorView = !profile?.segment || anyTeam(profile, isOpsTeam);
  const hasActiveSearch = debouncedQuery.length > 0;

  useEffect(() => {
    if (!supabase) return;
    loadTab();
    rosterQuery(supabase).order("name").then(({ data }) => setProfiles(filterProfilesByTeam(data || [], "OPS"))); // round 78
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  async function loadTab() {
    setLoading(true);
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", "phai_sinh").single();
    if (!tabRow) { setLoading(false); return; }
    setTab(tabRow);
    if (!statusFilter) setStatusFilter(tabRow.status_options[0]);
    else await loadRows(tabRow, statusFilter, hasActiveSearch);
  }

  useEffect(() => {
    if (!tab || !statusFilter) return;
    loadRows(tab, statusFilter, hasActiveSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, statusFilter, isExecutorView, hasActiveSearch]);

  // Round 41/226's secondary lookups (smartlinks, related-DID gate fields,
  // batch children) — scoped to whatever `data` set loadRows just fetched,
  // whether that's every ticket in the tab (requester view / small tab /
  // active search) or just the current buffer chunk. Merges into the
  // existing maps rather than replacing, so entries resolved by an earlier
  // buffer aren't forgotten when paging moves the window.
  async function loadSecondaryData(data) {
    const ticketIds = (data || []).map((t) => t.id);
    if (ticketIds.length > 0) {
      const { data: links } = await supabase.from("phai_sinh_smartlinks").select("id, source_ticket_id, smartlink").in("source_ticket_id", ticketIds);
      const byTicket = {};
      (links || []).forEach((l) => { (byTicket[l.source_ticket_id] = byTicket[l.source_ticket_id] || []).push(l); });
      setSmartlinksByTicket((prev) => ({ ...prev, ...byTicket }));
    }

    const relatedDids = [...new Set((data || []).map((t) => t.data?.relatedDid).filter(Boolean))];
    if (relatedDids.length > 0) {
      const { data: rels } = await supabase.from("releases").select("did, gate_split_share, gate_phu_luc_publishing").in("did", relatedDids);
      if (rels && rels.length > 0) {
        setRelatedReleases((prev) => {
          const map = { ...prev };
          rels.forEach((r) => (map[r.did] = r));
          return map;
        });
      }
    }

    const batchTicketIds = (data || []).filter((t) => isKhoNhacType(t.data?.typeRequest)).map((t) => t.id);
    if (batchTicketIds.length > 0) {
      const { data: items } = await supabase.from("phai_sinh_batch_items").select("*").in("batch_ticket_id", batchTicketIds).is("deleted_at", null);
      const grouped = {};
      (items || []).forEach((i) => { (grouped[i.batch_ticket_id] = grouped[i.batch_ticket_id] || []).push(i); });
      setItemsByBatch((prev) => ({ ...prev, ...grouped }));
    }
  }

  async function fetchBuffer(tabRow, status, anchorPage, size) {
    const bufferSize = size * BUFFER_PAGE_MULTIPLIER;
    const from = (anchorPage - 1) * size;
    const to = from + bufferSize - 1;
    const { data } = await supabase
      .from("tickets")
      .select("*, profiles!tickets_pic_profile_id_fkey(name), requesterProfile:profiles!tickets_requester_profile_id_fkey(name)")
      .eq("tab_id", tabRow.id)
      .is("deleted_at", null)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .range(from, to);
    return data || [];
  }

  async function loadRows(tabRow, status, hasSearch) {
    setLoading(true);
    setBufferMode(false);

    if (!isExecutorView) {
      // Requester view — unchanged: fetch everything for this tab, no
      // status scoping.
      const { data } = await supabase.from("tickets").select("*, profiles!tickets_pic_profile_id_fkey(name), requesterProfile:profiles!tickets_requester_profile_id_fkey(name)").eq("tab_id", tabRow.id).is("deleted_at", null).order("created_at", { ascending: false });
      setTickets(data || []);
      await loadSecondaryData(data);
      setLoading(false);
      return;
    }

    const { count } = await supabase
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("tab_id", tabRow.id)
      .is("deleted_at", null)
      .eq("status", status);
    const total = count ?? 0;

    if (total <= SMALL_RESULT_THRESHOLD || hasSearch) {
      const { data } = await supabase
        .from("tickets")
        .select("*, profiles!tickets_pic_profile_id_fkey(name), requesterProfile:profiles!tickets_requester_profile_id_fkey(name)")
        .eq("tab_id", tabRow.id)
        .is("deleted_at", null)
        .eq("status", status)
        .order("created_at", { ascending: false });
      setTickets(data || []);
      await loadSecondaryData(data);
      setBufPage(1);
      setLoading(false);
      return;
    }

    const anchor = computeAnchorPage(1);
    const rows = await fetchBuffer(tabRow, status, anchor, bufPageSize);
    setTickets(rows);
    await loadSecondaryData(rows);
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
    await loadSecondaryData(rows);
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
    await loadSecondaryData(rows);
    setBufferAnchorPage(anchor);
    setBufPage(1);
    setBufferLoading(false);
  }

  // Round 226 — replaces the popup's old no-op onSaved. Drops the newly
  // saved row straight into local state (same optimistic-update pattern
  // every other mutation on this page already uses) so the "tracked"
  // badge appears immediately, without needing a full reload.
  function addSmartlink(row) {
    if (!row.source_ticket_id) return;
    setSmartlinksByTicket((prev) => ({ ...prev, [row.source_ticket_id]: [row, ...(prev[row.source_ticket_id] || [])] }));
  }

  async function updateDeadline(t, value) {
    const patch = { deadline: value || null };
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 282 — audit log / requester attribution
    logDeadlineChange({ actor: profile?.id, entity: "ticket", entityId: t.id, before: t.deadline || null, after: patch.deadline });
  }

  // typeRequest/label/tenBai/relatedDid used to be locked read-only text
  // on the requester side — now editable there too, flagged + pinged to
  // OPS instead of blocked outright.
  async function updateField(t, key, value, editedByRequester) {
    const newData = { ...t.data, [key]: value };
    if (editedByRequester) {
      newData.__requesterEdited = true;
      newData.__requesterEditedAt = new Date().toISOString();
      newData.__requesterEditedField = key;
      newData.__requesterEditedBy = profile?.name || null;
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, data: newData } : x)));
    await supabase.from("tickets").update({ data: newData }).eq("id", t.id);
    if (editedByRequester) {
      const labels = { typeRequest: "Type", label: "Label", tenBai: "Tên Bài", relatedDid: "Related DID", description: "Description", tacQuyen: "Tác Quyền", url: "URL", note: "Note", refLink: "LBM url" };
      await supabase.rpc("fanout_notification", {
        p_team: "OPS",
        p_type: "ticket_edited",
        p_title: "Phái Sinh ticket edited by requester",
        p_body: `${profile?.name || "The requester"} changed "${labels[key] || key}".`,
        p_link: "/tickets/phai-sinh",
        p_ticket_id: t.id,
      });
    }
  }

  async function acknowledgeEdit(t) {
    const newData = { ...t.data, __requesterEdited: false };
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, data: newData } : x)));
    await supabase.from("tickets").update({ data: newData }).eq("id", t.id);
  }

  // Round 466 — multi-PIC (pic_profile_ids + mirrored pic_profile_id = ids[0]).
  async function updatePics(t, ids) {
    const patch = { pic_profile_ids: ids.length > 0 ? ids : null, pic_profile_id: ids[0] || null };
    if (ids.length > 0 && t.status === tab.default_status) {
      const nextStatus = tab.status_options[1];
      if (nextStatus) { patch.status = nextStatus; patch.status_log = { ...t.status_log, [nextStatus]: new Date().toISOString() }; }
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 282 — audit log / requester attribution
    logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: picIdsOfTicket(t), after: ids });
    if (patch.status) {
      logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus: patch.status, statusOptions: tab?.status_options });
    }
  }

  async function updateStatus(t, newStatus) {
    const newLog = { ...t.status_log, [newStatus]: new Date().toISOString() };
    const patch = { status: newStatus, status_log: newLog };
    if (REFUND_LIKE.includes(newStatus)) { patch.pic_profile_id = null; patch.pic_profile_ids = null; }
    // Round 80 — refund/cancel-like moves require a short reason, folded
    // into ticket.data.note (see lib/statusNoteGate.js).
    if (statusNeedsNote(newStatus)) {
      const newData = withStatusNote(t.data, newStatus);
      if (!newData) return; // cancelled / no reason given — abort the change
      patch.data = newData;
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 282 — audit log / requester attribution
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });
    if (REFUND_LIKE.includes(newStatus) && picIdsOfTicket(t).length > 0) {
      logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: picIdsOfTicket(t), after: [] });
    }
  }

  const visibleTickets = (isExecutorView
    ? tickets.filter((t) => t.status === statusFilter)
    : [...tickets].sort((a, b) => (REFUND_LIKE.includes(a.status) ? 0 : 1) - (REFUND_LIKE.includes(b.status) ? 0 : 1))
  ).filter((t) => matchesQuery(t, query));

  // Round 276 — same dual-path pagination as lib/TicketListPage.js: the
  // plain client-side usePagination stays in charge for requester view, a
  // small tab, or an active search (all of which hand it the complete
  // relevant row set); buffer mode has its own page/pageSize state instead.
  const clientPagination = usePagination(visibleTickets, { defaultPageSize: bufPageSize });
  const page = bufferMode ? bufPage : clientPagination.page;
  const pageSize = bufferMode ? bufPageSize : clientPagination.pageSize;
  const setPage = bufferMode ? gotoBufferPage : clientPagination.setPage;
  const setPageSize = bufferMode ? changeBufferPageSize : clientPagination.setPageSize;
  const totalPages = bufferMode ? Math.max(1, Math.ceil(bufferTotalRows / bufPageSize)) : clientPagination.totalPages;
  const totalRows = bufferMode ? bufferTotalRows : clientPagination.totalRows;
  const pagedTickets = bufferMode
    ? visibleTickets.slice((bufPage - bufferAnchorPage) * bufPageSize, (bufPage - bufferAnchorPage + 1) * bufPageSize)
    : clientPagination.pageRows;

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 1500 }}>
          <TypeSwitcher kind="ticket" current="phai_sinh" />
          <div className={styles.topRow}>
            <div>
              <div className={styles.eyebrow}>// Ticket</div>
              <h1 className={styles.title} style={{ marginBottom: 0 }}>Phái Sinh</h1>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Link href="/tickets/phai-sinh/inbox" className={styles.btnSmall}>📥 Hộp thư form</Link>
              <Link href="/tickets/phai-sinh/new" className={styles.btnPrimary}>+ New Ticket</Link>
            </div>
          </div>

          <SearchBox value={query} onChange={setQuery} placeholder="Search this list…" />

          {isExecutorView && tab && (
            <div style={{ display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" }}>
              {tab.status_options.map((s) => (
                <button key={s} onClick={() => setStatusFilter(s)} className={`${styles.tabBtn} ${statusFilter === s ? styles.tabBtnActive : ""}`} style={{ border: statusFilter === s ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: statusFilter === s ? "rgba(255,107,26,0.1)" : "transparent" }}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <LoadingSkeleton />
          ) : visibleTickets.length === 0 ? (
            <div className={styles.emptyState}>{isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet."}</div>
          ) : (
            <>
            {isMobile ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {pagedTickets.map((t) => (
                  <PhaiSinhRow
                    key={t.id}
                    mobile
                    ticket={t}
                    tab={tab}
                    profiles={profiles}
                    isExecutorView={isExecutorView}
                    relatedRelease={relatedReleases[t.data?.relatedDid]}
                    batchItems={itemsByBatch[t.id] || []}
                    smartlinks={smartlinksByTicket[t.id] || []}
                    canEditDeadline={canEditDeadline}
                    showProjectRightsTypeColumn={showProjectRightsTypeColumn}
                    canEditProjectRightsTypeHere={canEditProjectRightsTypeHere}
                    onUpdateField={updateField}
                    onUpdateStatus={updateStatus}
                    onUpdatePic={updatePics}
                    onAcknowledgeEdit={acknowledgeEdit}
                    onUpdateDeadline={updateDeadline}
                    onSmartlinkSaved={addSmartlink}
                  />
                ))}
              </div>
            ) : (
            <div className={styles.scrollBox} style={{ overflowX: "auto", overflowY: "auto", maxHeight: "70vh" }}>
            <table className={styles.table} style={{ minWidth: 2000 }}>
              <thead>
                <tr>
                  {/* Round 294 — project rights-type tag, AR/OPS only,
                      left-most. */}
                  {showProjectRightsTypeColumn && <th style={{ minWidth: 150 }}>Loại Dự Án</th>}
                  {/* Related DID no longer has its own column — moved into
                      the Tên Bài cell (see PhaiSinhRow) since each row is
                      already several lines tall, freeing up a column for
                      width instead. Widths tuned per explicit request:
                      Type/Label/Tên Bài/Artist/Contributor/Release/PIC
                      greatly widened, Tác Quyền a little, URL greatly
                      narrowed. */}
                  <th style={{ minWidth: 180 }}>Type</th>
                  <th style={{ minWidth: 180 }}>Label</th>
                  <th style={{ minWidth: 240 }}>Tên Bài</th>
                  <th style={{ minWidth: 240 }}>Artist</th>
                  {/* Contributor used to be an unbounded minWidth, which let
                      a long unbroken URL in the Mixer line (e.g. a raw
                      Drive folder link) blow the column way past its
                      neighbors — pinned to Artist's fixed width instead,
                      with word-break on the cell so long links wrap onto
                      their own line rather than stretching the column. */}
                  <th style={{ width: 240, minWidth: 240, maxWidth: 240 }}>Contributor</th>
                  <th style={{ minWidth: 180 }}>Release</th>
                  <th>Description</th>
                  <th style={{ minWidth: 200 }}>Tác Quyền</th>
                  <th style={{ minWidth: 70 }}>URL</th>
                  <th>Note</th>
                  {/* LBM url had no width cap at all, so the ellipsis
                      truncation LinkOrEditCell already applies never had a
                      bounded container to truncate against — capped to
                      double the URL column's width, matching that request. */}
                  <th style={{ minWidth: 140, maxWidth: 180 }}>LBM url</th>
                  <th style={{ minWidth: 130 }}>Hạn Cuối</th>
                  {/* Round 283 — "phái sinh request view show requester,
                      counting toward requester personal task table." Shown
                      in both views (not just the requester/AR side) so OPS
                      can see at a glance who to follow up with too. */}
                  <th style={{ minWidth: 140 }}>Requester</th>
                  <th style={{ minWidth: 180 }}>PIC</th>
                  <th>Status</th>
                  <th style={{ minWidth: 220 }}>Kho Nhạc Progress</th>
                </tr>
              </thead>
              <tbody>
                {pagedTickets.map((t) => (
                  <PhaiSinhRow
                    key={t.id}
                    ticket={t}
                    tab={tab}
                    profiles={profiles}
                    isExecutorView={isExecutorView}
                    relatedRelease={relatedReleases[t.data?.relatedDid]}
                    batchItems={itemsByBatch[t.id] || []}
                    smartlinks={smartlinksByTicket[t.id] || []}
                    canEditDeadline={canEditDeadline}
                    showProjectRightsTypeColumn={showProjectRightsTypeColumn}
                    canEditProjectRightsTypeHere={canEditProjectRightsTypeHere}
                    onUpdateField={updateField}
                    onUpdateStatus={updateStatus}
                    onUpdatePic={updatePics}
                    onAcknowledgeEdit={acknowledgeEdit}
                    onUpdateDeadline={updateDeadline}
                    onSmartlinkSaved={addSmartlink}
                  />
                ))}
              </tbody>
            </table>
            </div>
            )}
            <Pagination page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} totalPages={totalPages} totalRows={totalRows} styles={styles} />
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

// Round 87 follow-up 5 — mobile prop, same "identical cell content, different
// wrapper" pattern used everywhere else this session (Booking Board, the
// generic ticket list). Every editable body below is exactly the markup the
// desktop <td> already rendered — just built once and reused so mobile can't
// drift from desktop's behavior.
const phaiSinhFieldLabelStyle = { fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 4 };

function PhaiSinhRow({ ticket, tab, profiles, isExecutorView, relatedRelease, batchItems, smartlinks = [], canEditDeadline, showProjectRightsTypeColumn, canEditProjectRightsTypeHere, onUpdateField, onUpdateStatus, onUpdatePic, onAcknowledgeEdit, onUpdateDeadline, onSmartlinkSaved, mobile = false }) {
  const d = ticket.data || {};
  // Round 213 — item 2: "Track Smartlink" opens the same popup the
  // Re-Check workstation's "+ Add Smartlink" button does
  // (lib/PhaiSinhSmartlinkPopup.js), preset to this ticket so the fields
  // start pre-filled. Kho Nhạc-family (batch) tickets have no single
  // tenBai/artist/did to autofill from — button left off those rows,
  // matching every other single-song-only field's grey-out treatment.
  const [showSmartlinkPopup, setShowSmartlinkPopup] = useState(false);
  const color = statusColor(ticket.status);
  const isRefundLike = REFUND_LIKE.includes(ticket.status);
  const statusEditable = isExecutorView || isRefundLike;
  const statusOptions = isExecutorView
    ? tab?.status_options || []
    : [ticket.status, tab?.default_status, "REFUND", "CANCELED"].filter((v, i, a) => v && a.indexOf(v) === i);
  const showEditedHighlight = isExecutorView && !!d.__requesterEdited;
  // Round 41 — Type now decides single-song vs Kho Nhạc/batch behavior.
  const isBatch = isKhoNhacType(d.typeRequest);
  const greyedStyle = isBatch ? { opacity: 0.4, pointerEvents: mobile ? undefined : "none" } : undefined;

  // Every field here is now editable from both sides — a requester's edit
  // just gets flagged (see showEditedHighlight) instead of the field
  // being locked read-only text.
  function textBody(key, value) {
    return (
      <input className={styles.input} style={{ padding: "4px 8px", fontSize: 12, width: mobile ? "100%" : undefined, boxSizing: "border-box" }} defaultValue={value || ""} onBlur={(e) => onUpdateField(ticket, key, e.target.value, !isExecutorView)} />
    );
  }
  function textareaBody(key, value) {
    return (
      <textarea className={styles.textarea} style={{ fontSize: 12, minHeight: 40, width: mobile ? "100%" : undefined, boxSizing: "border-box" }} defaultValue={value || ""} onBlur={(e) => onUpdateField(ticket, key, e.target.value, !isExecutorView)} />
    );
  }

  const releaseGroup = [d.releaseDate ? fmtDate(d.releaseDate) : "", d.releaseTime].filter(Boolean).join(" ") || "—";
  // Lyricist and Mixer both default to Composer's name when left blank at
  // creation (see app/tickets/phai-sinh/new/page.js) — these lines always
  // show that fallback, whichever of the pair actually has a value.
  const composerLyricist = d.lyricist || d.composer;
  const mixerDisplay = d.mixer || d.composer;
  const artistGroup = (d.artist || "")
    + (d.featureArtist ? `\nFeat: ${d.featureArtist}` : "")
    + (composerLyricist ? `\nComposer/Lyricist: ${composerLyricist}` : "");
  const contributorGroup = [d.producer ? `Producer: ${d.producer}` : "", mixerDisplay ? `Mixer: ${mixerDisplay}` : ""].filter(Boolean).join("\n");

  // Publishing/Splitshare pill tags — shown under Type when the related
  // DID's own release has that gate field ticked "Yes". Assumption:
  // "Publishing" maps to gate_phu_luc_publishing (the Legal Request field
  // literally labeled "Phụ Lục Publishing" on the release detail page) and
  // "Splitshare" maps to gate_split_share — flag if a different field was
  // meant.
  const relatedTags = [
    relatedRelease?.gate_phu_luc_publishing === "true" ? "Publishing" : null,
    relatedRelease?.gate_split_share === "true" ? "Splitshare" : null,
  ].filter(Boolean);

  const typeBody = (
    <>
      {/* Round 41 — free-text Type replaced with the real 4-option
          select (Phái sinh / Kho nhạc / Chuyển net / Takedown) — the one
          switch that decides which flow the whole row uses. */}
      <select className={styles.select} style={{ padding: "4px 8px", fontSize: 12, minWidth: mobile ? 0 : 180, width: mobile ? "100%" : undefined }} value={d.typeRequest || PHAI_SINH_TYPE_OPTIONS[0]} onChange={(e) => onUpdateField(ticket, "typeRequest", e.target.value, !isExecutorView)}>
        {PHAI_SINH_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {relatedTags.length > 0 && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
          {relatedTags.map((tag) => (
            <span key={tag} className={styles.pill}>{tag}</span>
          ))}
        </div>
      )}
      {/* Round 226 — per explicit request: show whether this ticket
          already has a smartlink tracked (a real phai_sinh_smartlinks
          row, the same one the Confirm/Re-Check workstation's "Phái Sinh
          Smartlinks" section reads from — there's only ever the one
          place a row can live) instead of always just offering "Track
          Smartlink" with no way to tell whether a prior save actually
          went through. Empty → the plain button, unchanged. Has one or
          more → a green "tracked" badge (hover for the link itself),
          plus a smaller "+ Add Another" for the real edge case of a
          second smartlink (e.g. audio + video versions). */}
      {!isBatch && (
        smartlinks.length > 0 ? (
          <div style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span
              title={smartlinks.map((s) => s.smartlink).join("\n")}
              style={{ fontSize: 9, fontWeight: 700, color: "var(--success-fg)", border: "1px solid var(--success-fg)", borderRadius: 4, padding: "2px 6px" }}
            >
              ✓ Smartlink Tracked{smartlinks.length > 1 ? ` (${smartlinks.length})` : ""}
            </span>
            <button
              type="button"
              onClick={() => setShowSmartlinkPopup(true)}
              className={styles.btnSmall}
              style={{ fontSize: 9, padding: "3px 8px" }}
            >
              + Add Another
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowSmartlinkPopup(true)}
            className={styles.btnSmall}
            style={{ marginTop: 4, fontSize: 9, padding: "3px 8px" }}
          >
            Track Smartlink
          </button>
        )
      )}
    </>
  );

  const smartlinkPopup = showSmartlinkPopup && (
    <PhaiSinhSmartlinkPopup
      presetTicket={ticket}
      profiles={profiles}
      onClose={() => setShowSmartlinkPopup(false)}
      onSaved={(row) => onSmartlinkSaved?.(row)}
    />
  );

  const tenBaiBody = (
    <>
      <input className={styles.input} style={{ padding: "4px 8px", fontSize: 12, marginBottom: 4, width: mobile ? "100%" : undefined, boxSizing: "border-box" }} defaultValue={d.tenBai || ""} onBlur={(e) => onUpdateField(ticket, "tenBai", e.target.value, !isExecutorView)} disabled={isBatch} />
      {/* Related DID moved here from its own column, per explicit
          request — the row is already several lines tall (Artist/
          Contributor groups below), so this uses that height instead of
          costing a whole extra column. */}
      <input
        className={styles.input}
        style={{ padding: "4px 8px", fontSize: 11, opacity: 0.85, width: mobile ? "100%" : undefined, boxSizing: "border-box" }}
        placeholder="Related DID…"
        defaultValue={d.relatedDid || ""}
        onBlur={(e) => onUpdateField(ticket, "relatedDid", e.target.value, !isExecutorView)}
        disabled={isBatch}
      />
    </>
  );

  const urlBody = isBatch ? (
    // Round 57 fix — the column is narrow enough that "Open Batch ↗"
    // was wrapping mid-word wherever the browser happened to break
    // it (e.g. "Open Bat-ch"), which looked broken. Force a clean
    // 2-line break instead: "Open" / "Batch ↗".
    <Link
      href={`/tickets/batch-phai-sinh/${ticket.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.btnSmall}
      style={{ display: "inline-block", textAlign: "center", lineHeight: 1.3 }}
    >
      Open<br />Batch ↗
    </Link>
  ) : (
    <LinkOrEditCell styles={styles} value={d.url} onSave={(v) => onUpdateField(ticket, "url", v, !isExecutorView)} />
  );

  const deadlineBody = (
    <DateInput
      className={styles.input}
      style={{ padding: "4px 6px", fontSize: 11, width: mobile ? "100%" : undefined, boxSizing: "border-box" }}
      defaultValue={ticket.deadline ? ticket.deadline.slice(0, 10) : ""}
      disabled={!canEditDeadline}
      title={!canEditDeadline ? "Only dev/admin can change the deadline." : undefined}
      onBlur={(e) => onUpdateDeadline(ticket, e.target.value || null)}
    />
  );

  const picBody = isExecutorView ? (
    <PicTagInput styles={styles} value={picIdsOfTicket(ticket)} onChange={(ids) => onUpdatePic(ticket, ids)} profiles={profiles} />
  ) : (
    <span style={{ fontSize: 12 }}>{picNamesOf(ticket, profiles)}</span>
  );

  // Round 283 — "requester view show requester, counting toward requester
  // personal task table." Display-only (no picker — requester is set at
  // creation, see phai-sinh/new/page.js's requester_profile_id, and Task
  // Table's requester counting already reads that column directly, no UI
  // wiring needed there). requesterProfile comes from the explicit
  // profiles!tickets_requester_profile_id_fkey embed added this round;
  // falls back to the legacy free-text requester_name/requester_segment for
  // any ticket created before requester_profile_id existed.
  const requesterBody = (
    <span style={{ fontSize: 12 }}>
      {ticket.requesterProfile?.name || ticket.requester_name || ticket.requester_segment || "—"}
    </span>
  );

  const statusBody = statusEditable ? (
    <select value={ticket.status} onChange={(e) => onUpdateStatus(ticket, e.target.value)} style={{ background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>
      {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  ) : (
    <span className={styles.statusBadge} style={{ background: color.bg, color: color.fg }}>{ticket.status}</span>
  );

  // Round 41 item 2d — mini counter dashboard, computed live from this
  // ticket's phai_sinh_batch_items children. Left blank for plain Phái
  // Sinh rows — they have no children.
  const progressBody = isBatch ? (
    batchItems.length === 0 ? (
      <span style={{ color: "var(--text-faint)" }}>No songs added</span>
    ) : (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        <span className={styles.pill}>Metadata {batchItems.filter(isMetadataConfirmed).length}/{batchItems.length}</span>
        {CHILD_STATUS_COUNTERS.map((s) => (
          <span key={s} className={styles.pill}>{s.charAt(0) + s.slice(1).toLowerCase()} {batchItems.filter((i) => i.status === s).length}</span>
        ))}
        <span className={styles.pill}>Takedown Bên Cũ {batchItems.filter((i) => i.takedown_ban_cu).length}</span>
      </div>
    )
  ) : (
    <span style={{ color: "var(--text-faint)" }}>—</span>
  );

  // Round 294 — project rights-type tag, AR/OPS only. A plain "Phái sinh"
  // row has one value of its own (ticket.data.projectRightsType, editable
  // right here via the small popup). A Kho Nhạc-family row has NO single
  // value of its own — each child item in phai_sinh_batch_items carries
  // its own tag (see the batch grid's own column) — so this shows a
  // read-only rollup instead: every distinct code present across the
  // batch's items, as plain pills, no click. Editing a batch's items
  // happens in the batch grid, not here.
  const projectRightsTypeBody = !showProjectRightsTypeColumn ? null : isBatch ? (
    (() => {
      const codes = [...new Set(batchItems.map((i) => i.project_rights_type).filter(Boolean))];
      if (codes.length === 0) return <span style={{ color: "var(--text-faint)", fontSize: 11 }}>—</span>;
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {codes.map((code) => {
            const info = projectRightsTypeInfo(code);
            const count = batchItems.filter((i) => i.project_rights_type === code).length;
            return (
              <span key={code} className={`${styles.pill} ${projectRightsTypePillClass(styles, code)}`} title={info?.requirement}>
                {info?.short || code}{count > 1 ? ` ×${count}` : ""}
              </span>
            );
          })}
        </div>
      );
    })()
  ) : (
    <ProjectRightsTypeTag
      styles={styles}
      value={d.projectRightsType}
      canEdit={canEditProjectRightsTypeHere}
      onChange={(code) => onUpdateField(ticket, "projectRightsType", code, !isExecutorView)}
    />
  );

  const editedBadge = showEditedHighlight && (
    <div
      title={`Edited by ${d.__requesterEditedBy || "requester"} — tap to clear`}
      onClick={() => onAcknowledgeEdit(ticket)}
      style={{ cursor: "pointer", fontSize: 9, fontWeight: 700, color: "var(--accent)", marginTop: 2, whiteSpace: "nowrap" }}
    >
      ✎ edited
    </div>
  );

  if (mobile) {
    return (
      <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, background: showEditedHighlight ? "rgba(255,107,26,0.06)" : "var(--bg-card)", boxShadow: showEditedHighlight ? "inset 3px 0 0 var(--accent)" : undefined }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, gap: 8 }}>
          <div style={{ flex: 1 }}>
            <div style={phaiSinhFieldLabelStyle}>Type</div>
            {typeBody}
            {editedBadge}
          </div>
          <div title={ticket.data?.note || undefined}>{statusBody}</div>
        </div>

        {showProjectRightsTypeColumn && (
          <div style={{ marginBottom: 10 }}>
            <div style={phaiSinhFieldLabelStyle}>Loại Dự Án</div>
            {projectRightsTypeBody}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <div style={phaiSinhFieldLabelStyle}>Label</div>
            {textBody("label", d.label)}
          </div>
          <div style={greyedStyle}>
            <div style={phaiSinhFieldLabelStyle}>Tên Bài</div>
            {tenBaiBody}
          </div>
          <div style={greyedStyle}>
            <div style={phaiSinhFieldLabelStyle}>Artist</div>
            <div style={{ fontSize: 12, whiteSpace: "pre-line" }}>{artistGroup || "—"}</div>
          </div>
          <div style={greyedStyle}>
            <div style={phaiSinhFieldLabelStyle}>Contributor</div>
            <div style={{ fontSize: 12, whiteSpace: "pre-line", wordBreak: "break-word", overflowWrap: "break-word" }}>{contributorGroup || "—"}</div>
          </div>
          <div style={greyedStyle}>
            <div style={phaiSinhFieldLabelStyle}>Release</div>
            <div style={{ fontSize: 12 }}>{releaseGroup}</div>
          </div>
          <div>
            <div style={phaiSinhFieldLabelStyle}>Description</div>
            {textareaBody("description", d.description)}
          </div>
          <div>
            <div style={phaiSinhFieldLabelStyle}>Tác Quyền</div>
            {textareaBody("tacQuyen", d.tacQuyen)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div style={phaiSinhFieldLabelStyle}>URL</div>
              {urlBody}
            </div>
            <div style={greyedStyle}>
              <div style={phaiSinhFieldLabelStyle}>LBM url</div>
              <LinkOrEditCell styles={styles} value={d.refLink} onSave={(v) => onUpdateField(ticket, "refLink", v, !isExecutorView)} />
            </div>
          </div>
          <div>
            <div style={phaiSinhFieldLabelStyle}>Note</div>
            <NoteCell value={d.note} onSave={(v) => onUpdateField(ticket, "note", v, !isExecutorView)} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div style={phaiSinhFieldLabelStyle}>Hạn Cuối</div>
              {deadlineBody}
            </div>
            <div>
              <div style={phaiSinhFieldLabelStyle}>PIC</div>
              {picBody}
            </div>
          </div>
          <div>
            <div style={phaiSinhFieldLabelStyle}>Requester</div>
            {requesterBody}
          </div>
          {isBatch && (
            <div>
              <div style={phaiSinhFieldLabelStyle}>Kho Nhạc Progress</div>
              <div style={{ fontSize: 10 }}>{progressBody}</div>
            </div>
          )}
        </div>
        {smartlinkPopup}
      </div>
    );
  }

  // Round 76 — item 3: every cell in this row aligns to the TOP
  // (verticalAlign: "top") instead of the browser default (middle), and
  // fills the cell's full height (height: "100%") instead of sitting at
  // its own natural size. Before this, a short single-line cell like
  // Label would vertical-center against whatever the tallest cell in the
  // row happened to be (Tên Bài's 2 stacked inputs, Artist/Contributor's
  // multi-line groups, …), so it visually floated away from the Type
  // select above it even though they're the same row. Now every cell
  // starts at the same top edge and stretches down to match, so the row
  // reads as one row regardless of which cell happens to have extra
  // hidden content.
  return (
    <tr style={showEditedHighlight ? { boxShadow: "inset 3px 0 0 var(--accent)", background: "rgba(255,107,26,0.06)" } : undefined}>
      {showProjectRightsTypeColumn && <td style={{ verticalAlign: "top" }}>{projectRightsTypeBody}</td>}
      <td style={{ verticalAlign: "top" }}>
        {typeBody}
        {editedBadge}
      </td>
      <td style={{ verticalAlign: "top" }}>{textBody("label", d.label)}</td>
      {/* Round 41 — Tên Bài/Related DID, Artist, Contributor, Release grey
          out (per explicit request "grey out if the row is not phái sinh
          type") for Kho Nhạc-family rows; that data lives per-song in the
          children table instead. */}
      <td style={{ verticalAlign: "top", ...greyedStyle }}>{tenBaiBody}</td>
      <td style={{ fontSize: 12, whiteSpace: "pre-line", verticalAlign: "top", ...greyedStyle }}>{artistGroup || "—"}</td>
      <td style={{ fontSize: 12, whiteSpace: "pre-line", width: 240, minWidth: 240, maxWidth: 240, wordBreak: "break-word", overflowWrap: "break-word", verticalAlign: "top", ...greyedStyle }}>{contributorGroup || "—"}</td>
      <td style={{ fontSize: 12, verticalAlign: "top", ...greyedStyle }}>{releaseGroup}</td>
      <td style={{ minWidth: 160, verticalAlign: "top" }}>{textareaBody("description", d.description)}</td>
      <td style={{ minWidth: 160, verticalAlign: "top" }}>{textareaBody("tacQuyen", d.tacQuyen)}</td>
      {/* URL repurposed into "Open Batch" for Kho Nhạc-family rows, per
          explicit request ("when choosing kho nhạc, change to the open
          the children table") — routes into the same expanded table Batch
          Phái Sinh already used (tab-agnostic, reused unchanged). */}
      <td style={{ minWidth: 70, maxWidth: isBatch ? 130 : 90, verticalAlign: "top" }}>{urlBody}</td>
      {/* Round 76 — item 1: Note now shows a compact hoverable preview
          (title= tooltip has the full text) + Edit button opening a
          bigger textarea in a modal, instead of an always-open small
          textarea. */}
      <td style={{ minWidth: 140, verticalAlign: "top" }}>
        <NoteCell value={d.note} onSave={(v) => onUpdateField(ticket, "note", v, !isExecutorView)} />
      </td>
      <td style={{ minWidth: 140, maxWidth: 180, verticalAlign: "top", ...greyedStyle }}><LinkOrEditCell styles={styles} value={d.refLink} onSave={(v) => onUpdateField(ticket, "refLink", v, !isExecutorView)} /></td>
      {/* Round 41 — Hạn Cuối: real deadline date picker, locked for `exc`
          role per explicit request ("lock for exc role") — only dev/admin
          can edit, same lock pattern as Batch Phái Sinh's item deadline. */}
      <td style={{ verticalAlign: "top" }}>{deadlineBody}</td>
      <td style={{ verticalAlign: "top" }}>{requesterBody}</td>
      <td style={{ verticalAlign: "top" }}>{picBody}</td>
      {/* Round 80 — hover reveals the reason folded into data.note by
          statusNoteGate for refund/cancel-like status moves. */}
      <td style={{ verticalAlign: "top" }} title={ticket.data?.note || undefined}>{statusBody}</td>
      <td style={{ fontSize: 10, verticalAlign: "top" }}>{progressBody}{smartlinkPopup}</td>
    </tr>
  );
}
