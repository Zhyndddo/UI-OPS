"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { fmtDate, statusColor } from "../../../lib/helpers";
import { useAuth } from "../../../lib/AuthContext";
import { isOpsTeam, anyTeam } from "../../../lib/teamTypes";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import UrlField from "../../../lib/UrlField";
import PickSelect from "../../../lib/PickSelect";
import { usePagination } from "../../../lib/usePagination";
import Pagination from "../../../lib/Pagination";
import { statusNeedsNote, withStatusNote } from "../../../lib/statusNoteGate";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
// Round 282 — audit log / requester attribution
import { logTicketStatusChange, logPicReassign } from "../../../lib/auditLog";
import PicTagInput, { picIdsOfTicket, picNamesOf } from "../../../lib/PicTagInput";
import { rosterQuery } from "../../../lib/roster";

// Same Musixmatch vocabulary as the Pre-release Workstation
// (app/workstation/pre-release/page.js) — kept as a local copy rather than
// a shared import since that file doesn't export it; if it ever drifts,
// pull it into lib/pickerOptions.js like MV_TYPE_OPTIONS.
const MUSIXMATCH_STATUS_OPTS = ["", "Catalog", "Added", "Sync"];

// Bespoke (not the generic TicketListPage) per explicit request — columns
// laid out inline like the Pre-release Workstation's row, editing the SAME
// releases.musixmatch_status/musixmatch_link columns that workstation
// already shows, so a change here shows up there and vice versa
// automatically (same DB column, no sync needed). Link LBM is shown
// view-only (a plain hyperlink) — edited from the Pre-order Itunes ticket
// or the Upload Workstation, not from here.
export default function PrioritySyncLyricTicketList() {
  const { profile } = useAuth();
  const [tab, setTab] = useState(null);
  const [rows, setRows] = useState([]); // { ticket, release }
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);

  const isExecutorView = !profile?.segment || anyTeam(profile, isOpsTeam);

  useEffect(() => {
    if (!supabase) return;
    load();
    rosterQuery(supabase).order("name").then(({ data }) => setProfiles(filterProfilesByTeam(data || [], "OPS"))); // round 78
  }, []);

  async function load() {
    setLoading(true);
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", "priority_sync_lyric").single();
    if (!tabRow) { setLoading(false); return; }
    setTab(tabRow);
    if (!statusFilter) setStatusFilter(tabRow.status_options[0]);
    const { data: tickets } = await supabase
      .from("tickets")
      .select("*, profiles!tickets_pic_profile_id_fkey(name)")
      .eq("tab_id", tabRow.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    const dids = [...new Set((tickets || []).map((t) => t.data?.releaseId).filter(Boolean))];
    let releaseMap = {};
    if (dids.length > 0) {
      const { data: rels } = await supabase.from("releases").select("id, did, title, main_artist, release_date, release_time, link_lbm, musixmatch_status, musixmatch_link").in("did", dids);
      (rels || []).forEach((r) => (releaseMap[r.did] = r));
    }
    setRows((tickets || []).map((t) => ({ ticket: t, release: releaseMap[t.data?.releaseId] || null })));
    setLoading(false);
  }

  // Round 466 — multi-PIC: writes pic_profile_ids and mirrors pic_profile_id = ids[0].
  async function updatePics(t, ids) {
    const patch = { pic_profile_ids: ids.length > 0 ? ids : null, pic_profile_id: ids[0] || null };
    if (ids.length > 0 && t.status === tab.default_status) {
      const nextStatus = tab.status_options[1];
      if (nextStatus) { patch.status = nextStatus; patch.status_log = { ...t.status_log, [nextStatus]: new Date().toISOString() }; }
    }
    const pic = profiles.find((p) => p.id === ids[0]);
    setRows((prev) => prev.map((row) => (row.ticket.id === t.id ? { ...row, ticket: { ...row.ticket, ...patch, profiles: pic ? { name: pic.name } : null } } : row)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 282 — audit log / requester attribution
    logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: picIdsOfTicket(t), after: ids });
    if (patch.status) logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus: patch.status, statusOptions: tab?.status_options });
  }

  async function updateStatus(t, newStatus) {
    const newLog = { ...t.status_log, [newStatus]: new Date().toISOString() };
    const patch = { status: newStatus, status_log: newLog };
    // Round 80 — refund/cancel-like moves require a short reason, folded
    // into ticket.data.note (see lib/statusNoteGate.js).
    if (statusNeedsNote(newStatus)) {
      const newData = withStatusNote(t.data, newStatus);
      if (!newData) return; // cancelled / no reason given — abort the change
      patch.data = newData;
    }
    setRows((prev) => prev.map((row) => (row.ticket.id === t.id ? { ...row, ticket: { ...row.ticket, ...patch } } : row)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 282 — audit log / requester attribution
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });
  }

  async function updateReleaseField(release, key, value) {
    setRows((prev) => prev.map((row) => (row.release?.id === release.id ? { ...row, release: { ...row.release, [key]: value } } : row)));
    await supabase.from("releases").update({ [key]: value }).eq("id", release.id);
  }

  const visibleRows = isExecutorView ? rows.filter((row) => row.ticket.status === statusFilter) : rows;
  const { pageRows: pagedRows, page, setPage, pageSize, setPageSize, totalPages, totalRows } = usePagination(visibleRows);

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 1200 }}>
          <TypeSwitcher kind="ticket" current="priority_sync_lyric" />
          <div className={styles.topRow}>
            <div>
              <div className={styles.eyebrow}>// Ticket</div>
              <h1 className={styles.title} style={{ marginBottom: 0 }}>Priority Sync Lyric</h1>
            </div>
            <Link href="/tickets/priority-sync-lyric/new" className={styles.btnPrimary}>+ New Ticket</Link>
          </div>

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
          ) : visibleRows.length === 0 ? (
            <div className={styles.emptyState}>{isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet."}</div>
          ) : (
            <>
            <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table} style={{ minWidth: 1000 }}>
              <thead>
                <tr>
                  <th>Release info</th>
                  <th>Link LBM</th>
                  <th>Musixmatch Status</th>
                  <th>Musixmatch Link</th>
                  <th>PIC</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map(({ ticket, release }) => {
                  const color = statusColor(ticket.status);
                  return (
                    <tr key={ticket.id}>
                      <td style={{ minWidth: 220 }}>
                        {release ? (
                          <>
                            <Link href={`/releases/${release.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{release.title}</Link>
                            <div style={{ fontSize: 11, color: "var(--text-faint)", whiteSpace: "nowrap" }}>{release.main_artist} · {release.did} · {fmtDate(release.release_date)} {release.release_time}</div>
                          </>
                        ) : (
                          <span>Release {ticket.data?.releaseId} (not found)</span>
                        )}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {release?.link_lbm ? (
                          <a href={release.link_lbm.split("\n")[0]} target="_blank" rel="noopener noreferrer" className={styles.rowLink}>
                            {release.link_lbm.split("\n")[0]}
                          </a>
                        ) : (
                          <span style={{ color: "var(--text-faint)" }}>—</span>
                        )}
                      </td>
                      <td>
                        {release ? (
                          <PickSelect styles={styles} opts={MUSIXMATCH_STATUS_OPTS} value={release.musixmatch_status} onChange={(v) => updateReleaseField(release, "musixmatch_status", v)} />
                        ) : "—"}
                      </td>
                      <td style={{ minWidth: 180 }}>
                        {release ? (
                          <UrlField styles={styles} value={release.musixmatch_link} onChange={(v) => updateReleaseField(release, "musixmatch_link", v)} />
                        ) : "—"}
                      </td>
                      <td>
                        {isExecutorView ? (
                          <PicTagInput styles={styles} value={picIdsOfTicket(ticket)} onChange={(ids) => updatePics(ticket, ids)} profiles={profiles} />
                        ) : (
                          <span style={{ fontSize: 12 }}>{picNamesOf(ticket, profiles)}</span>
                        )}
                      </td>
                      <td title={ticket.data?.note || undefined}>
                        {isExecutorView ? (
                          <select value={ticket.status} onChange={(e) => updateStatus(ticket, e.target.value)} style={{ background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>
                            {tab?.status_options.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        ) : (
                          <span className={styles.statusBadge} style={{ background: color.bg, color: color.fg }}>{ticket.status}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            <Pagination page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} totalPages={totalPages} totalRows={totalRows} styles={styles} />
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
