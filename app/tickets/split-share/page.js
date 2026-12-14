"use client";

import DateInput from "../../../lib/DateInput";
import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { fmtDate, statusColor } from "../../../lib/helpers";
import { useAuth } from "../../../lib/AuthContext";
import { isExecutorSegment, anyTeam } from "../../../lib/teamTypes";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import { usePagination } from "../../../lib/usePagination";
import Pagination from "../../../lib/Pagination";
import { statusNeedsNote, withStatusNote } from "../../../lib/statusNoteGate";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
// Round 282 — audit log / requester attribution
import { logTicketStatusChange, logPicReassign } from "../../../lib/auditLog";
import PicTagInput, { picIdsOfTicket, picNamesOf } from "../../../lib/PicTagInput";
import { rosterQuery } from "../../../lib/roster";
import { splitShareParts } from "../../../lib/splitShareText";

// Bespoke (not the generic TicketListPage) per explicit request — "reuse
// the current phụ lục template" (dual view + 4 status tabs, same visual
// language as PhuLucStyleTicketList) but with its own, much shorter,
// field set: Release / PIC / Status / Ngày Set / Ngày Hoàn Thành. Ngày
// Hoàn Thành is NOT hand-edited — updateStatus() below stamps it the
// moment status becomes COMPLETE and clears it back to null the moment
// status moves away from COMPLETE, per explicit request. Distinct from
// releases.split_share_entries (the inline % / Shared Label / Scope
// editor already on the Legal Request group) — that editor is untouched,
// this is the Legal team's own tracking surface for the request itself.
export default function SplitShareTicketList() {
  const { profile } = useAuth();
  const [tab, setTab] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [releases, setReleases] = useState({}); // did -> release
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  // Round 397 — "clicking on each row of request now pop up the detailed
  // data of which label and percentage (same one noted in the dashboard
  // detail page)": which ticket's read-only split-share detail popup is
  // open, if any. Same onOpenDetail/handleRowClick pattern as Round 388's
  // Report Conflict row-click popup.
  const [openTicket, setOpenTicket] = useState(null);

  const isExecutorView = !profile?.segment || anyTeam(profile, (s) => isExecutorSegment(s, "Legal"));

  useEffect(() => {
    if (!supabase) return;
    load();
    rosterQuery(supabase).order("name").then(({ data }) => setProfiles(filterProfilesByTeam(data || [], "Legal"))); // round 78
  }, []);

  async function load() {
    setLoading(true);
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", "split_share").single();
    if (!tabRow) { setLoading(false); return; }
    setTab(tabRow);
    if (!statusFilter) setStatusFilter(tabRow.status_options[0]);
    const { data: tix } = await supabase
      .from("tickets")
      .select("*")
      .eq("tab_id", tabRow.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    setTickets(tix || []);

    const dids = [...new Set((tix || []).map((t) => t.data?.releaseId).filter(Boolean))];
    if (dids.length > 0) {
      // Round 397 — split_share_entries pulled alongside so the row-click
      // popup can show the same label/percentage/scope data the release
      // detail page's Split Share popup shows.
      const { data: rels } = await supabase.from("releases").select("id, did, title, main_artist, isrc, split_share_entries").in("did", dids);
      const map = {};
      (rels || []).forEach((r) => (map[r.did] = r));
      setReleases(map);
    }
    setLoading(false);
  }

  async function updateTicketData(t, patch) {
    const newData = { ...t.data, ...patch };
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, data: newData } : x)));
    await supabase.from("tickets").update({ data: newData }).eq("id", t.id);
  }

  // Round 466 — multi-PIC: writes pic_profile_ids and mirrors pic_profile_id = ids[0].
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
    if (patch.status) logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus: patch.status, statusOptions: tab?.status_options });
  }

  // Ngày Hoàn Thành tracks COMPLETE specifically, independent of the
  // generic status_log timestamps — stamped the moment status becomes
  // COMPLETE, cleared back to null the moment it's taken back out of
  // COMPLETE (reopened to any other status), per explicit request.
  async function updateStatus(t, newStatus) {
    const newLog = { ...t.status_log, [newStatus]: new Date().toISOString() };
    const newData = { ...t.data };
    if (newStatus === "COMPLETE") newData.ngayHoanThanh = new Date().toISOString().slice(0, 10);
    else if (t.status === "COMPLETE") newData.ngayHoanThanh = null;
    const patch = { status: newStatus, status_log: newLog, data: newData };
    // Round 80 — refund/cancel-like moves require a short reason, folded
    // into ticket.data.note (see lib/statusNoteGate.js).
    if (statusNeedsNote(newStatus)) {
      const notedData = withStatusNote(newData, newStatus);
      if (!notedData) return; // cancelled / no reason given — abort the change
      patch.data = notedData;
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 282 — audit log / requester attribution
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });
  }

  const visibleTickets = isExecutorView ? tickets.filter((t) => t.status === statusFilter) : tickets;
  const { pageRows: pagedTickets, page, setPage, pageSize, setPageSize, totalPages, totalRows } = usePagination(visibleTickets);

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 900 }}>
          <TypeSwitcher kind="ticket" current="split_share" />
          <div className={styles.topRow}>
            <div>
              <div className={styles.eyebrow}>// Ticket</div>
              <h1 className={styles.title} style={{ marginBottom: 0 }}>Splitshare</h1>
            </div>
            <Link href="/tickets/split-share/new" className={styles.btnPrimary}>+ New Ticket</Link>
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
          ) : visibleTickets.length === 0 ? (
            <div className={styles.emptyState}>{isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet."}</div>
          ) : (
            <>
            <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Release</th>
                  <th>Split % theo label</th>
                  <th>PIC</th>
                  <th>Status</th>
                  <th>Ngày Set</th>
                  <th>Ngày Hoàn Thành</th>
                </tr>
              </thead>
              <tbody>
                {pagedTickets.map((t) => {
                  const color = statusColor(t.status);
                  const rel = releases[t.data?.releaseId];
                  // Round 397 — row click opens the split-share detail
                  // popup, unless the click landed on an interactive
                  // control (PIC select, status select, date input, or the
                  // release link) — same guard idiom as Round 388's Report
                  // Conflict row click.
                  function handleRowClick(e) {
                    if (e.target.closest("input, select, textarea, button, a, label")) return;
                    setOpenTicket(t);
                  }
                  return (
                    <tr key={t.id} onClick={handleRowClick} style={{ cursor: "pointer" }}>
                      <td>
                        {rel ? (
                          <Link href={`/releases/${rel.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>
                            {rel.title} <span style={{ color: "var(--text-faint)" }}>({rel.did})</span>
                          </Link>
                        ) : (
                          <span>Release {t.data?.releaseId} (not found)</span>
                        )}
                        {rel && <button type="button" title="Open the split-share note (copy button inside)" onClick={(ev) => { ev.stopPropagation(); setOpenTicket(t); }} style={{ marginLeft: 8, background: "none", border: "1px solid var(--border)", borderRadius: 6, cursor: "pointer", fontSize: 12, padding: "1px 6px" }}>📝</button>}
                      </td>
                      <td style={{ fontSize: 12, lineHeight: 1.5 }}>
                        {/* Round 808 — each label and the % it gets, straight from the product's split share entries */}
                        {splitShareParts(rel?.split_share_entries).length === 0 ? <span style={{ color: "var(--text-faint)" }}>—</span> : splitShareParts(rel.split_share_entries).map((p, i) => (
                          <div key={i}><b>{p.label}</b> <span style={{ color: "var(--text-muted)" }}>{p.pct ? `${p.pct}%` : "?"}</span></div>
                        ))}
                      </td>
                      <td>
                        {isExecutorView && t.status === tab?.status_options?.[0] ? (
                          <PicTagInput styles={styles} value={picIdsOfTicket(t)} onChange={(ids) => updatePics(t, ids)} profiles={profiles} />
                        ) : (
                          <span style={{ fontSize: 12 }}>{picNamesOf(t, profiles)}</span>
                        )}
                      </td>
                      <td title={t.data?.note || undefined}>
                        {isExecutorView ? (
                          <select value={t.status} onChange={(e) => updateStatus(t, e.target.value)} style={{ background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>
                            {tab?.status_options.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        ) : (
                          <span className={styles.statusBadge} style={{ background: color.bg, color: color.fg }}>{t.status}</span>
                        )}
                      </td>
                      <td>
                        <DateInput className={styles.input} style={{ padding: "4px 8px", fontSize: 12, minWidth: 180 }} defaultValue={t.data?.ngaySet || ""} onBlur={(e) => updateTicketData(t, { ngaySet: e.target.value })} />
                      </td>
                      <td>
                        <span style={{ fontSize: 12, color: t.data?.ngayHoanThanh ? "var(--success-fg)" : "var(--text-faint)" }}>
                          {t.data?.ngayHoanThanh ? fmtDate(t.data.ngayHoanThanh) : "—"}
                        </span>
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
      {/* Round 397 — read-only detail popup: same label/percentage/scope
          data GateFields.js's Split Share popup shows on the release
          detail page, keyed off releases.split_share_entries. Read-only
          because this ticket type doesn't own that data — the inline %/
          Shared Label/Scope editor on the release detail page (Legal
          Request group) is the only place it's actually edited. */}
      {openTicket && (
        <SplitShareDetailModal
          ticket={openTicket}
          release={releases[openTicket.data?.releaseId]}
          onClose={() => setOpenTicket(null)}
        />
      )}
    </AppShell>
  );
}

// Round 646 — the copy-ready block:  "Title - Artist" / "Label A/ Label B: 85/15" / "ISRC audio: XXX"
function splitShareBlock(rel) {
  if (!rel) return "";
  const es = (rel.split_share_entries || []).filter((e) => e.shared_label || e.percentage);
  const lines = [`${rel.title} - ${rel.main_artist || ""}`.trim()];
  if (es.length) lines.push(`${es.map((e) => e.shared_label || "?").join("/ ")}: ${es.map((e) => String(e.percentage || "?").replace(/%/g, "").trim()).join("/")}`);
  lines.push(`ISRC audio: ${rel.isrc || "—"}`);
  return lines.join("\n");
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) { window.prompt("Copy (Ctrl/Cmd+C):", text); return false; }
}

const SCOPE_LABELS = {
  only_new_release: "Only New Release",
  include_derivative: "Include Derivative",
};

function SplitShareDetailModal({ ticket, release, onClose }) {
  const entries = release?.split_share_entries || [];
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "var(--bg-body)", border: "1px solid var(--border)", borderRadius: 12, maxWidth: 560, width: "100%", maxHeight: "90vh", overflowY: "auto", padding: 24 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
          <div>
            <div className={styles.eyebrow}>// Ticket Detail</div>
            <h1 className={styles.title} style={{ marginBottom: 0 }}>Split Share</h1>
          </div>
          <button type="button" onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-faint)", fontSize: 20, cursor: "pointer", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 16 }}>
          {release ? (
            <>{release.title} <span style={{ color: "var(--text-faint)" }}>({release.did}) — {release.main_artist}</span></>
          ) : (
            `Release ${ticket.data?.releaseId} (not found)`
          )}
        </div>

        <div className={styles.subheading}>Copy block</div>
        <pre style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, fontSize: 13, whiteSpace: "pre-wrap", margin: "0 0 8px", fontFamily: "inherit", userSelect: "all" }}>{splitShareBlock(release)}</pre>
        <button type="button" onClick={async (ev) => { const b = ev.currentTarget; if (await copyText(splitShareBlock(release))) { b.textContent = "Copied ✓"; setTimeout(() => { b.textContent = "Copy"; }, 1500); } }} style={{ background: "none", border: "1px solid var(--border-strong)", color: "var(--text-muted)", borderRadius: 6, padding: "6px 12px", fontSize: 12, cursor: "pointer", marginBottom: 16 }}>Copy</button>

        <div className={styles.subheading}>Split Share Entries</div>
        {entries.length === 0 ? (
          <div style={{ fontSize: 12, color: "var(--text-faint)" }}>No entries recorded on this release.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {entries.map((e, i) => (
              <div key={i} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div style={{ fontSize: 13 }}>
                  <span style={{ fontWeight: 700 }}>{e.shared_label || "—"}</span>
                  <span style={{ color: "var(--text-faint)" }}> ({e.percentage || "?"}%)</span>
                </div>
                <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{SCOPE_LABELS[e.scope] || e.scope || "—"}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button type="button" onClick={onClose} style={{ background: "none", border: "1px solid var(--border-strong)", color: "var(--text-muted)", borderRadius: 6, padding: "8px 14px", fontSize: 13, cursor: "pointer" }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
