"use client";

import NumberInput from "../../../lib/NumberInput";
import { Suspense, useEffect, useRef, useState } from "react";
import { fillMissingCellsAfterClone } from "../../../lib/cloneFillCells";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { resolvePackageForRelease } from "../../../lib/resolvePackage";
import { fmtDate, statusColor } from "../../../lib/helpers";
import { useAuth } from "../../../lib/AuthContext";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import Pagination from "../../../lib/Pagination";
import SearchBox from "../../../lib/SearchBox";
import PicTagInput from "../../../lib/PicTagInput";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import { statusNeedsNote, withStatusNote } from "../../../lib/statusNoteGate";
import YoutubeAdsFields from "../../../lib/YoutubeAdsFields";
import { useIsMobile } from "../../../lib/useIsMobile";
// Round 281 — audit log / requester attribution
import { logTicketStatusChange, logPicReassign, logPackageLineConvergence, logPackageLineChange, logPackageEvent } from "../../../lib/auditLog";
// Round 292 — INT MEDIA auto-lock on ticket COMPLETE, see updateStatus below
import { runOne } from "../../../lib/packageSimulator";
// Round 125 — item 2: same Linkfire door the Booking Board already has
// (see app/booking/page.js), now also reachable from inside the booking
// ticket itself rather than only from the board. Same admin-editable
// app_settings key, same fallback default.
import { ARTIST_PROFILE_LINKS_SETTING_KEY, DEFAULT_LINKFIRE_URL } from "../../../lib/externalTools";
import UrlField from "../../../lib/UrlField";
import { canEditMediaBookingTicket } from "../../../lib/permissions";
import { hasTeam } from "../../../lib/teamTypes";
import { rosterQuery } from "../../../lib/roster";

function fmtVnd(n) {
  if (n === null || n === undefined || n === "") return "—";
  return new Intl.NumberFormat("vi-VN").format(n) + " đ";
}

// Display-only thousand-separator (no currency suffix) — for showing
// inside an editable Đơn Giá input between edits. The value that's
// actually typed/parsed/saved stays a clean plain number (no dots or
// commas); this only formats what's shown once the field isn't focused.
function fmtThousands(n) {
  if (n === null || n === undefined || n === "") return "";
  const num = typeof n === "number" ? n : parseFloat(n);
  if (Number.isNaN(num)) return "";
  return new Intl.NumberFormat("vi-VN").format(num);
}

// Round 64 — item 1: a numeric input that shows a thousand-separated
// value while not focused, and the raw plain-digit value (no separators)
// while the user is actively typing, so editing stays "clean" per the
// request. Uncontrolled-feeling (mirrors the existing defaultValue/onBlur
// pattern used elsewhere in this file) but needs local state to swap the
// displayed text between the two modes.
function ThousandInput({ value, onCommit, style, className }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(() => fmtThousands(value));

  useEffect(() => {
    if (!editing) setText(fmtThousands(value));
  }, [value, editing]);

  return (
    <input
      type={editing ? "number" : "text"}
      className={className}
      style={style}
      value={text}
      onFocus={() => {
        setEditing(true);
        setText(value === null || value === undefined ? "" : String(value));
      }}
      onChange={(e) => setText(e.target.value)}
      onBlur={(e) => {
        setEditing(false);
        const raw = e.target.value.trim();
        const parsed = raw === "" ? null : parseFloat(raw);
        onCommit(Number.isNaN(parsed) ? null : parsed);
        setText(fmtThousands(Number.isNaN(parsed) ? null : parsed));
      }}
    />
  );
}

// This IS the package-building tool (the "workstation" it was briefly
// pulled out into moved back in here) — clicking a row opens the builder:
// pick a template, edit the itemized numbers live, generate the magic
// link as a final check. The executor flipping status PROCESS -> DONE is
// what actually sends that link forward to the release's detail page.
// Round 400 — real server-side pagination via the media_booking_ticket_page()
// Postgres function (see sql/pending/add-round400-media-booking-ticket-
// pagination.sql for why this needed a real SQL function rather than a
// plain .range() swap — this list's sort and search both key off the
// release joined through ticket.data->>'releaseId', which PostgREST can't
// order/filter by directly). The function returns only a page of ticket
// ids + a total count; the full ticket rows (with the two profiles joins)
// and the matching releases are fetched separately, scoped to just that
// page — same two-pass shape as the Round 303 Booking Board conversion.
const TICKET_COLUMNS = "*, profiles!tickets_pic_profile_id_fkey(name), requesterProfile:profiles!tickets_requester_profile_id_fkey(name)";
const RELEASE_COLUMNS_FOR_TICKETS = "id, did, title, main_artist, label, release_date, release_time, drive_link, link_media_report";

// Round 442 — shareable deep link to a specific ticket's Package Builder
// popup. Reading the URL requires useSearchParams(), which Next.js
// requires to sit inside a <Suspense> boundary on a page component (same
// fix as app/report/page.js's Round 61 note) — split into a thin wrapper
// + the real component so the default export can provide that boundary.
export default function MediaBookingList() {
  return (
    <Suspense fallback={<AppShell><div className={styles.page}><div className={styles.container}>Loading…</div></div></AppShell>}>
      <MediaBookingListInner />
    </Suspense>
  );
}

function MediaBookingListInner() {
  const { profile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(null);
  const [tickets, setTickets] = useState([]); // current PAGE only, full rows
  const [totalRows, setTotalRows] = useState(0);
  const [profiles, setProfiles] = useState([]);
  const [releasesByDid, setReleasesByDid] = useState({}); // scoped to current page's dids
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  const [openTicket, setOpenTicket] = useState(null);
  const [query, setQuery] = useState(""); // round 76 — quick index search box
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const isExecutorView = !profile?.segment || hasTeam(profile, "Marketing");
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));

  // Round 442 — shareable "Package Offer" link, teammate-facing version.
  // Opening a ticket's Package Builder popup now pushes ?ticket=<id> (plus
  // &package=/&build=1 once a package's been built/selected — see
  // PackageBuilderPopup below) into the URL, so copying the address bar
  // and sending it to another logged-in teammate reopens this exact
  // ticket/package/popup state instead of just landing on the bare list.
  // openTicketById re-fetches a full ticket row by id (same columns
  // TICKET_COLUMNS gives the list) so a deep-linked load — which only has
  // an id from the URL, not the row the list query already has in memory
  // — can reconstruct the same `ticket` shape PackageBuilderPopup expects.
  async function openTicketById(id) {
    const { data } = await supabase.from("tickets").select(TICKET_COLUMNS).eq("id", id).maybeSingle();
    if (data) setOpenTicket(data);
  }

  function openTicketAndSync(t) {
    setOpenTicket(t);
    router.push(`${pathname}?ticket=${t.id}`);
  }

  function closeTicketAndSync() {
    setOpenTicket(null);
    router.push(pathname);
  }

  // Deep-link entry point — runs once on load if the URL already names a
  // ticket (someone opened a shared link). Intentionally NOT re-run on
  // every searchParams change: this page's own openTicketAndSync/
  // closeTicketAndSync already keep state and URL in sync going forward,
  // so re-reading the param on every change would just re-fetch a ticket
  // we already have open.
  useEffect(() => {
    const ticketId = searchParams.get("ticket");
    if (ticketId) openTicketById(ticketId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(t);
  }, [query]);

  // Search/status-filter change snaps back to page 1 — same guard every
  // other pagination-rollout conversion added.
  const firstFilterRunRef = useRef(true);
  useEffect(() => {
    if (firstFilterRunRef.current) { firstFilterRunRef.current = false; return; }
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, statusFilter]);

  useEffect(() => {
    if (!supabase) return;
    loadTab();
    rosterQuery(supabase).order("name").then(({ data }) => setProfiles(filterProfilesByTeam(data || [], "Marketing"))); // round 78
  }, []);

  async function loadTab() {
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", "media_booking").single();
    setTab(tabRow);
    if (tabRow && !statusFilter) setStatusFilter(tabRow.status_options[0]);
  }

  // Fires once `tab` (and, for the executor view, `statusFilter`) is
  // known, and again on every page/pageSize/search/status change.
  useEffect(() => {
    if (!supabase || !tab) return;
    if (isExecutorView && !statusFilter) return; // still waiting on loadTab's default
    loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, statusFilter, isExecutorView, debouncedQuery, page, pageSize]);

  async function loadPage() {
    setLoading(true);
    const { data: rpcResult, error: rpcError } = await supabase.rpc("media_booking_ticket_page", {
      p_tab_id: tab.id,
      p_status: isExecutorView ? statusFilter : null,
      p_is_executor: isExecutorView,
      p_search: debouncedQuery || null,
      p_page: page,
      p_page_size: pageSize,
    });
    if (rpcError) {
      // Round 400's migration hasn't been run yet (or failed) — fall back
      // to an empty page rather than a hard crash, same "fail open, don't
      // throw" spirit as everywhere else in this codebase that has to
      // assume a pending migration might not be live yet.
      setTickets([]);
      setTotalRows(0);
      setLoading(false);
      return;
    }
    const ids = rpcResult?.ticket_ids || [];
    setTotalRows(rpcResult?.total || 0);
    if (ids.length === 0) {
      setTickets([]);
      setReleasesByDid({});
      setLoading(false);
      return;
    }
    const { data } = await supabase.from("tickets").select(TICKET_COLUMNS).in("id", ids);
    const byId = {};
    (data || []).forEach((t) => { byId[t.id] = t; });
    const pageTickets = ids.map((id) => byId[id]).filter(Boolean);
    setTickets(pageTickets);

    const dids = [...new Set(pageTickets.map((t) => t.data?.releaseId).filter(Boolean))];
    if (dids.length > 0) {
      // Round 68 — item 7: link_lbm added so the ticket list can show a URL
      // column next to Release, same field/pattern every other ticket
      // type's list already shows it with (Sony Publish, Spotify MV, etc.).
      // Round 75 — item 1: swapped for drive_link ("URL Drive" instead of
      // "URL LBM") per explicit request. Round 75 — item 2: link_media_report
      // added too, for the new "Package Url" column (the magic link itself,
      // shown once one's been generated for fast access).
      // Round 148's "Linkfire url" column (and its release write-through)
      // was removed per explicit request — see the removal note further
      // down, where that column used to render.
      const { data: rels } = await supabase.from("releases").select(RELEASE_COLUMNS_FOR_TICKETS).in("did", dids);
      const map = {};
      (rels || []).forEach((r) => { map[r.did] = r; });
      setReleasesByDid(map);
    } else {
      setReleasesByDid({});
    }
    setLoading(false);
  }

  // Round 455 — multi-PIC conversion. Writes both the array and the
  // mirrored singular column (for the FK join/other pages still reading it).
  async function updatePics(t, ids) {
    const patch = { pic_profile_ids: ids.length > 0 ? ids : null, pic_profile_id: ids[0] || null };
    if (ids.length > 0 && t.status === tab.default_status) {
      const nextStatus = tab.status_options[1];
      if (nextStatus) { patch.status = nextStatus; patch.status_log = { ...t.status_log, [nextStatus]: new Date().toISOString() }; }
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 281 — audit log / requester attribution
    logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: t.pic_profile_id, after: ids[0] || null });
    // Round 400 — a status change here (auto-advance off default_status)
    // can move this ticket out of the currently active status tab; reload
    // this page from the server so it actually leaves the visible list
    // instead of lingering until the next unrelated reload.
    loadPage();
  }

  async function updateStatus(t, newStatus) {
    const newLog = { ...t.status_log, [newStatus]: new Date().toISOString() };
    const patch = { status: newStatus, status_log: newLog };
    if (newStatus === "REFUND") { patch.pic_profile_id = null; patch.pic_profile_ids = null; }
    // Round 80 — refund/cancel-like moves require a short reason, folded
    // into ticket.data.note (see lib/statusNoteGate.js).
    if (statusNeedsNote(newStatus)) {
      const newData = withStatusNote(t.data, newStatus);
      if (!newData) return; // cancelled / no reason given — abort the change
      patch.data = newData;
    }
    setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, ...patch } : x)));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    // Round 281 — audit log / requester attribution
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });

    // Round 80 — marking this ticket COMPLETE is what ends the release's
    // SENT TO MARKETING interlude (see app/releases/[id]/page.js's
    // PIPELINE_STAGES) and moves it into DEALING, waiting on the artist to
    // actually pick a package via the magic link. Only fires from that
    // exact stage — a release already past it (DEALING or a real resolved
    // package) is untouched, and re-completing an already-COMPLETE ticket
    // is a no-op since the release won't still be SENT TO MARKETING.
    if (newStatus === "COMPLETE") {
      const did = t.data?.releaseId;
      if (did) {
        const { data: rel } = await supabase.from("releases").select("id, project_type").eq("did", did).maybeSingle();
        if (rel?.project_type === "SENT TO MARKETING") {
          await supabase.from("releases").update({ project_type: "DEALING" }).eq("id", rel.id);
          setReleasesByDid((prev) => (prev[did] ? { ...prev, [did]: { ...prev[did], project_type: "DEALING" } } : prev));
        }

        // Round 292 — INT MEDIA auto-lock, per explicit request ("when
        // building this package, it bypass the choosing in the magic
        // link and went straight to the booking board"). Used to require
        // a dev/AR-team member to manually click "SEND INT SUPPORT
        // PACKAGE" on the release detail page (State C in that page's
        // sendIntPackage()) — now fires automatically, for ANY release
        // whose built package here is named "INT MEDIA", the moment this
        // ticket completes. Reuses the exact same commit a real artist
        // magic-link confirm makes (lib/packageSimulator.js's runOne —
        // same project_type/package_locked/package_total_value writes,
        // same "seed a Phụ Lục ticket if this was still mid-pipeline"
        // side effect). allowOverwrite stays false, so a release that
        // already resolved to a different, already-locked package (e.g.
        // Chỉ Phát Hành) is left alone — same as the old manual button,
        // which also refused once package_locked was already true.
        if (rel && rel.id) {
          const { data: intPkg } = await supabase
            .from("media_booking_packages")
            .select("id, name")
            .eq("release_id", rel.id)
            .in("name", ["INT MEDIA", "Internal Package"])
            .limit(1)
            .maybeSingle();
          // Round 501 — merged tier: a package built under the new single
          // "Internal Package" name only auto-locks when this ticket was
          // opened for the INT follow-up (proposedPackage "INT MEDIA"), so
          // an Internal Package picked in a normal ticket doesn't suddenly
          // lock the release. Legacy "INT MEDIA"-named rows behave as before.
          if (intPkg && (intPkg.name === "INT MEDIA" || t.data?.proposedPackage === "INT MEDIA")) {
            const r = await runOne({ did, legacyDid: "", contractType: "INT MEDIA" }, { allowOverwrite: false });
            if (r.ok) {
              setReleasesByDid((prev) => (prev[did] ? { ...prev, [did]: { ...prev[did], project_type: "INT MEDIA", package_locked: true } } : prev));
            }
          }
        }
      }
    }
    // Round 400 — the executor view's status tabs are now a server-side
    // filter (see media_booking_ticket_page()), so a status change needs a
    // real reload to actually leave the currently-active tab; run this
    // last so it doesn't race the COMPLETE-handling releasesByDid updates
    // just above.
    if (isExecutorView) loadPage();
  }

  // Round 400 — sort (release date, farthest-out first; REFUND pulled to
  // top for the requester view) and filter (status tab, search) both now
  // happen server-side in media_booking_ticket_page() — `tickets` is
  // already exactly the current page, in the right order. See that
  // function (sql/pending/add-round400-media-booking-ticket-pagination.sql)
  // for the exact logic this replaces.

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 1100 }}>
          <TypeSwitcher kind="ticket" current="media_booking" />
          <div className={styles.topRow}>
            <div>
              <div className={styles.eyebrow}>// Ticket</div>
              <h1 className={styles.title} style={{ marginBottom: 0 }}>Media Booking</h1>
            </div>
            <Link href="/tickets/media-booking/new" className={styles.btnPrimary}>+ New Ticket</Link>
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
          ) : tickets.length === 0 ? (
            <div className={styles.emptyState}>{isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet."}</div>
          ) : (
            <>
            <table className={styles.table}>
              <thead>
                <tr><th>Release (DID)</th><th>Release</th><th>URL Drive</th><th>Package Url</th><th>Propose Package</th><th>PIC</th><th>Requester</th><th>Status</th></tr>
              </thead>
              <tbody>
                {tickets.map((t) => {
                  const color = statusColor(t.status);
                  const rel = releasesByDid[t.data?.releaseId];
                  return (
                    <tr key={t.id} onClick={() => openTicketAndSync(t)} style={{ cursor: "pointer" }}>
                      <td><span className={styles.rowLink}>{t.data?.releaseId}</span></td>
                      <td style={{ fontSize: 11, lineHeight: 1.5 }}>
                        {rel ? (
                          <>
                            <div style={{ color: "var(--text-muted)", fontWeight: 700 }}>{rel.title} - {rel.main_artist}</div>
                            <div style={{ color: "var(--text-faint)" }}>Label: {rel.label || "—"}</div>
                            <div style={{ color: "var(--text-faint)" }}>{fmtDate(rel.release_date)} {rel.release_time || ""}</div>
                          </>
                        ) : (
                          <span style={{ color: "var(--text-dim)" }}>—</span>
                        )}
                      </td>
                      <td onClick={(e) => e.stopPropagation()} style={{ maxWidth: 160, fontSize: 11 }}>
                        {rel?.drive_link ? (
                          <a href={rel.drive_link.split("\n")[0]} target="_blank" rel="noopener noreferrer" style={{ color: "#ff6b1a", wordBreak: "break-all" }}>
                            {rel.drive_link.split("\n")[0]}
                          </a>
                        ) : (
                          <span style={{ color: "var(--text-dim)" }}>—</span>
                        )}
                      </td>
                      {/* Round 75 — item 2: "Package Url" — the magic link
                          itself (releases.link_media_report), shown as
                          soon as one exists for this release so it can be
                          grabbed straight from the ticket list without
                          opening the release detail page ("fast track"). */}
                      <td onClick={(e) => e.stopPropagation()} style={{ maxWidth: 160, fontSize: 11 }}>
                        {rel?.link_media_report ? (
                          <a href={rel.link_media_report} target="_blank" rel="noopener noreferrer" style={{ color: "#ff6b1a", wordBreak: "break-all" }}>
                            {rel.link_media_report}
                          </a>
                        ) : (
                          <span style={{ color: "var(--text-dim)" }}>—</span>
                        )}
                      </td>
                      <td>{t.data?.proposedPackage || "—"}</td>
                      <td onClick={(e) => e.stopPropagation()} style={{ minWidth: 160 }}>
                        {isExecutorView ? (
                          <PicTagInput styles={styles} value={t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : [])} onChange={(ids) => updatePics(t, ids)} profiles={profiles} />
                        ) : (
                          (t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : []))
                            .map((id) => profiles.find((p) => p.id === id)?.name || (id === t.pic_profile_id ? t.profiles?.name : null))
                            .filter(Boolean)
                            .join(", ") || "—"
                        )}
                      </td>
                      {/* Round 148's "Linkfire url" column removed per
                          explicit request ("mấy cái ô để điền link CUSTOM
                          với linkfire url anh bỏ giúp em để em báo team các
                          bạn khỏi bị nhầm ạ" — the CUSTOM/Linkfire boxes
                          were causing team confusion; the real magic-link
                          "Package Url" column above is the one link they
                          actually want people using). This column, the
                          release detail page's "Custom Domain — Package
                          Offer/Media Report" field, and the Package
                          Builder popup's "Custom package url" field all
                          edited the exact same releases.
                          link_media_report_custom — all 3 removed together
                          so there's nowhere left to accidentally fill it
                          in. The column itself stays in the DB, just
                          unedited from anywhere now. */}
                      {/* Round 288 — requester_profile_id has been written
                          on every ticket created here since Round 281 (the
                          creator of the ticket — see new/page.js — there's
                          no separate "who created the product" concept for
                          Media Booking, one ticket per release, made by
                          whoever clicks Save on the New Ticket form), just
                          never shown on this list until now. */}
                      <td style={{ fontSize: 11 }}>{t.requesterProfile?.name || "—"}</td>
                      {/* Round 80 — no Note column in this list, so the
                          reason folded into data.note by statusNoteGate is
                          only reachable via this hover. */}
                      <td onClick={(e) => e.stopPropagation()} title={t.data?.note || undefined}>
                        {isExecutorView ? (
                          <select value={t.status} onChange={(e) => updateStatus(t, e.target.value)} style={{ background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>
                            {tab.status_options.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        ) : (
                          <span className={styles.statusBadge} style={{ background: color.bg, color: color.fg }}>{t.status}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} totalPages={totalPages} totalRows={totalRows} styles={styles} />
            </>
          )}
        </div>
      </div>

      {openTicket && (
        <PackageBuilderPopup
          ticket={openTicket}
          onClose={closeTicketAndSync}
          onStatusChange={(newStatus) => { updateStatus(openTicket, newStatus); setOpenTicket((t) => ({ ...t, status: newStatus })); }}
          // Round 442 — initial package/build-popup state from a deep
          // link (ignored if absent — PackageBuilderPopup just opens
          // normally), plus a callback it calls whenever the user opens/
          // changes the Package panel or active package, so the URL stays
          // a live, shareable snapshot of exactly what's on screen.
          initialPackageId={searchParams.get("package")}
          initialShowBuild={searchParams.get("build") === "1"}
          onDeepLinkChange={({ packageId, showBuild }) => {
            const params = new URLSearchParams(searchParams.toString());
            if (showBuild) params.set("build", "1"); else params.delete("build");
            if (packageId) params.set("package", packageId); else params.delete("package");
            router.replace(`${pathname}?${params.toString()}`);
          }}
        />
      )}
    </AppShell>
  );
}

const CATEGORY_ORDER = ["Social", "Community", "Ads"];
const PLATFORMS = ["Facebook", "Instagram", "TikTok", "YouTube", "Thread"];
const PHASES = [
  ["count_tung_hint", "Tung Hint"],
  ["count_out_now", "Out Now"],
  ["count_listen_now", "Listen Now"],
  ["count_addin_post", "Add-in Post"],
];
const PHASE_GROUPS = [["Pre-release", 1], ["Release", 2], ["Post-release", 1]];
// Which phase key starts each group — used to draw a real separator line
// through the sub-header AND every body row, not just the top label row
// (a label-only border doesn't actually look like a separator once there's
// data underneath it).
const PHASE_GROUP_START_KEYS = new Set((() => {
  const starts = [];
  let idx = 0;
  for (const [, span] of PHASE_GROUPS) {
    starts.push(PHASES[idx][0]);
    idx += span;
  }
  return starts;
})());
const BRANDS = ["VIEENT", "ENVI"];
// Community's own brand bracket — flat list (no In-house/Partner grouping
// like TikTok Channel), same pattern as Social's VIEENT/ENVI toggle.
const COMMUNITY_BRANDS = ["PAGE BOLERO / MT", "PAGE VPOP", "PAGE INDIE"];

// TikTok Channel's structure — 2 fixed groups, each with 4 fixed brands,
// each brand always has the same 5 fixed sub-channel rows. Not
// user-configurable (unlike package_categories/booking_channels), these
// are specific to this one Hạng Mục.
const TIKTOK_GROUPS = {
  "In-house": ["TIKTOK BOLERO / MT", "TIKTOK VPOP", "TIKTOK INDIE", "CAPCUT"],
  "Partner": ["EXT TIKTOK - BK MUSIC", "EXT TIKTOK - DUCTH", "EXT TIKTOK - BK GROUP", "EXT TIKTOK - CTV MẪU"],
};
const TIKTOK_ALL_BRANDS = Object.values(TIKTOK_GROUPS).flat();
// Round 124 — reordered per explicit team request ("re-order the column
// so the one they care more actually go first") — was TIKTOK NEWS, TIKTOK
// CAPCUT, MẪU CAPCUT, TIKTOK REUP MV, TIKTOK LYRICS. MUST stay in sync
// with the equivalent copy in app/booking/page.js.
const TIKTOK_SUBCHANNELS = ["TIKTOK CAPCUT", "TIKTOK LYRICS", "MẪU CAPCUT", "TIKTOK NEWS", "TIKTOK REUP MV"];

// Ads' 4 ad-platform groups — always shown together (no single "selected
// brand" toggle like Social/Community/TikTok), each with its own fixed
// metric list and its own color. Metric names double as the row label
// (entry.platform) AND the pickable "+ button" tag; entry.brand holds the
// group name. Unlike every other Hạng Mục, pricing (Đơn Giá) happens right
// here at the entry level, not later in the package-line stage — see
// handleSummarize's Ads branch and BuildPackagePopup's Ads-line special
// case for why.
const ADS_BRANDS = ["Facebook Ads", "YouTube Ads", "TikTok Ads", "Spotify Ads"];
const ADS_BRAND_COLORS = {
  "Facebook Ads": "#1a7a4c",
  "YouTube Ads": "#c9b91a",
  "TikTok Ads": "#e0672c",
  "Spotify Ads": "#3f7de0",
};
const ADS_METRICS = {
  "Facebook Ads": ["Lượt tiếp cận", "Lượt tương tác", "Lượt truy cập (Link click)"],
  "YouTube Ads": ["Thruplay (Views)"],
  "TikTok Ads": ["Lượt tiếp cận", "Lượt xem video", "Lượt theo dõi", "Lượt truy cập (Link click)"],
  "Spotify Ads": ["HPTO", "In-Stream Audio", "In-Stream Video", "In-Feed Display", "In-Feed Video"],
};

// Round 78 — item 3: default Chi Tiết text for a freshly-created YouTube
// Ads package line, per explicit request. Replaces the computed "SL X
// Thruplay (Views)" text every other Ads brand still gets on first
// insert — still just a starting value, freely editable afterward (see
// syncPackageLine's Ads branch and PackagesPanel's Chi Tiết column).
const YOUTUBE_ADS_DEFAULT_DETAIL = "Áp dụng kênh youtube nghệ sĩ thuộc MCN, MV thời lượng dưới 5 phút";

// Reference layout (team-supplied picture): EXTERNAL group first (= the
// "Partner" group internally), then INTERNAL (= "In-house"), each brand
// cell colored distinctly. Display order/labels differ from TIKTOK_GROUPS'
// own keys, so mapped here rather than renamed at the source.
const TIKTOK_COUNTS_GROUP_ORDER = ["Partner", "In-house"];
const TIKTOK_COUNTS_GROUP_LABELS = { "Partner": "EXTERNAL", "In-house": "INTERNAL" };
const TIKTOK_COUNTS_BRAND_COLORS = {
  "EXT TIKTOK - BK MUSIC": "#5b7fdb",
  "EXT TIKTOK - DUCTH": "#5b7fdb",
  "EXT TIKTOK - BK GROUP": "#5b7fdb",
  "EXT TIKTOK - CTV MẪU": "#5b7fdb",
  "TIKTOK BOLERO / MT": "#2f6b4f",
  "TIKTOK VPOP": "#d9c22e",
  "TIKTOK INDIE": "#3fa7a0",
  "CAPCUT": "#e07b39",
};

// The small "how many things has been added per Hạng Mục" popup that sits
// right below the DSP grid once a category has been summarized at least
// once. Shape differs per category: TikTok Channel groups by
// External/Internal → brand (matches the reference picture exactly);
// Social (VIEENT/ENVI) and Community (PAGE BOLERO/MT, PAGE VPOP, PAGE
// INDIE) are both flat brand rows via brandList/currentBrand; Ads has no
// brand bracket at all, so it's a single total.
function CategoryCountsPopup({ isTikTokChannel, isAds, brandList, currentBrand, categoryTotals, tiktokBrandTotals, tiktokBrand }) {
  if (isTikTokChannel) {
    const orderedBrands = TIKTOK_COUNTS_GROUP_ORDER.flatMap((g) => TIKTOK_GROUPS[g]);
    return (
      <div style={{ marginTop: 14, border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
        <div style={{ display: "flex" }}>
          {TIKTOK_COUNTS_GROUP_ORDER.map((g) => (
            <div key={g} style={{ flex: TIKTOK_GROUPS[g].length, background: "#141414", color: "#fff", textAlign: "center", fontSize: 11, fontWeight: 700, padding: "6px 0", letterSpacing: 0.5 }}>
              {TIKTOK_COUNTS_GROUP_LABELS[g]}
            </div>
          ))}
        </div>
        <div style={{ display: "flex" }}>
          {orderedBrands.map((b) => (
            <div key={b} style={{ flex: 1, background: TIKTOK_COUNTS_BRAND_COLORS[b], color: "#fff", textAlign: "center", fontSize: 10, fontWeight: 700, padding: "6px 4px" }}>
              {b}
            </div>
          ))}
        </div>
        <div style={{ display: "flex" }}>
          {orderedBrands.map((b) => (
            <div key={b} style={{ flex: 1, textAlign: "center", fontSize: 13, fontWeight: 700, padding: "8px 4px", background: b === tiktokBrand ? "rgba(255,107,26,0.1)" : "var(--bg-card)", borderTop: "1px solid var(--border)" }}>
              {tiktokBrandTotals[b] || 0}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (brandList && brandList.length > 0) {
    return (
      <div style={{ marginTop: 14, border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
        <div style={{ display: "flex" }}>
          {brandList.map((b) => (
            <div key={b} style={{ flex: 1, background: "#141414", color: "#fff", textAlign: "center", fontSize: 11, fontWeight: 700, padding: "6px 4px" }}>{b}</div>
          ))}
        </div>
        <div style={{ display: "flex" }}>
          {brandList.map((b) => (
            <div key={b} style={{ flex: 1, textAlign: "center", fontSize: 13, fontWeight: 700, padding: "8px 0", background: b === currentBrand ? "rgba(255,107,26,0.1)" : "var(--bg-card)", borderTop: "1px solid var(--border)" }}>{categoryTotals[b] || 0}</div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 14, border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{isAds ? "Tổng Số Lượng (mọi metric)" : "Số Lượng Bài Đăng"}</span>
      <strong style={{ fontSize: 15 }}>{categoryTotals[""] || 0}</strong>
    </div>
  );
}

// This is the corrected, from-scratch rebuild, now living inside the
// Media Booking ticket (replacing the old Template/Content-Plan modes
// entirely) — gated the same way the ticket itself always was, not by
// Send Upload.
function PackageBuilderPopup({ ticket, onClose, onStatusChange, initialPackageId, initialShowBuild, onDeepLinkChange }) {
  const { profile } = useAuth();
  const canEdit = canEditMediaBookingTicket(profile);
  const [release, setRelease] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [brand, setBrand] = useState("VIEENT");
  const [communityBrand, setCommunityBrand] = useState(COMMUNITY_BRANDS[0]);
  const [adsBrand, setAdsBrand] = useState(ADS_BRANDS[0]); // which of the 4 colored ad-platform groups is shown — display only, doesn't filter what's fetched/summarized (Ads still mushes all 4 into one rollup)
  const [tiktokGroup, setTiktokGroup] = useState("In-house");
  const [tiktokBrand, setTiktokBrand] = useState(TIKTOK_GROUPS["In-house"][0]);
  const [tiktokBrandTotals, setTiktokBrandTotals] = useState({}); // brand name -> total_posts, for the live comparison popup
  const [categoryTotals, setCategoryTotals] = useState({}); // brand ("" for non-branded categories) -> total_posts, for the currently selected non-TikTok category
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [summarizedCategoryIds, setSummarizedCategoryIds] = useState(new Set()); // which categories have EVER been summarized (persisted)
  const [skippedCategoryIds, setSkippedCategoryIds] = useState(new Set()); // subset of the above that were Skip'd rather than really summarized
  const [dot2Targets, setDot2Targets] = useState(null); // { creation_target, links_paid_target } for TikTok Channel on this release, or null if never set
  const [showDot2Popup, setShowDot2Popup] = useState(false);
  const [magicLinkUrl, setMagicLinkUrl] = useState(null);
  // Round 125 — item 2: mirrors app/booking/page.js's linkfireUrl state —
  // this popup never loaded app_settings before, so it starts at the
  // known-good default and gets overwritten by loadAll() below the moment
  // the setting row is read.
  const [linkfireUrl, setLinkfireUrl] = useState(DEFAULT_LINKFIRE_URL);
  const [loading, setLoading] = useState(true);
  // Round 442 — initial value seeded from the deep-link URL (if someone
  // opened this ticket via a shared "Package Offer" link with &build=1),
  // otherwise the same false default as before.
  const [showBuildPopup, setShowBuildPopup] = useState(!!initialShowBuild);
  // Round 87 — mobile plan phase 3/4: this popup used to always show the
  // Hạng Mục picker + DSP grid ("left panel") side by side with the
  // Packages panel ("right panel") once Build Package was open — fine at
  // 900-1600px wide, unusable squeezed into a phone's ~360-430px. Below
  // the breakpoint this becomes two tabs (Data Entry / Package) instead of
  // trying to show both at once — per your explicit call, tabs over
  // stacking, since these two panels are meant to be compared against
  // each other (see the "Already in package" readout below), not just
  // read top-to-bottom. Desktop (isMobile false) is completely unaffected
  // — mobileTab is simply never consulted.
  const isMobile = useIsMobile();
  const [mobileTab, setMobileTab] = useState("data"); // "data" | "package"

  // Package-building state — lives here now (not in a separate BuildPackagePopup
  // overlay) so the DSP grid (the real live data tool) and the Packages panel
  // sit side by side in ONE screen, and an "Add to Package" button next to
  // Summarize/Skip can act on whichever Hạng Mục/brand is currently selected.
  const [summarizedRows, setSummarizedRows] = useState([]); // full media_booking_package_categories rows (with category name) for package building
  const [packages, setPackages] = useState([]);
  const [activePackageId, setActivePackageId] = useState(null);
  // Round 442 hotfix — activePackage moved up here (was declared much
  // further down, around the old line 1194) because Round 442 started
  // referencing it inside an earlier useEffect's dependency array (the
  // DSP-grid-refetch effect). A `const` referenced above its declaration
  // in the same component scope is a temporal-dead-zone ReferenceError at
  // runtime ("Cannot access '<minified-name>' before initialization") —
  // React's dependency-array evaluation runs at the effect's call site,
  // top-to-bottom, same as any other expression, so the old declaration
  // position crashed this page on every render, for every release, the
  // instant activePackage was added to that deps array. Declaring it here
  // (right after the two state values it derives from) puts it before
  // every usage in the file.
  const activePackage = packages.find((p) => p.id === activePackageId);
  // Round 442 — apply a deep-linked initialPackageId exactly once, the
  // first time `packages` actually has something in it (right after
  // loadAll's initial fetch). Guarded by a ref rather than re-checking
  // initialPackageId on every packages change, since packages legitimately
  // changes on every edit afterward and re-forcing activePackageId back to
  // the URL's original value on each of those would fight the user's own
  // later clicks between package tabs.
  const appliedInitialPackageRef = useRef(false);
  useEffect(() => {
    if (appliedInitialPackageRef.current) return;
    if (loading) return; // loadAll still running — packages isn't final yet
    appliedInitialPackageRef.current = true;
    if (initialPackageId && packages.some((p) => p.id === initialPackageId)) {
      setActivePackageId(initialPackageId);
    }
  }, [loading, packages]); // eslint-disable-line react-hooks/exhaustive-deps

  // Round 442 — keep the URL in sync as a live, shareable snapshot of
  // this popup's state. Skipped until the initial deep-link package has
  // had its chance to apply (see ref above) so this doesn't overwrite
  // &package=... in the URL with "undefined" for the one render before
  // that effect runs.
  useEffect(() => {
    if (!onDeepLinkChange) return;
    if (!appliedInitialPackageRef.current) return;
    onDeepLinkChange({ packageId: activePackageId || null, showBuild: showBuildPopup });
  }, [activePackageId, showBuildPopup]); // eslint-disable-line react-hooks/exhaustive-deps
  const [referenceTiers, setReferenceTiers] = useState([]);
  const [namePopup, setNamePopup] = useState(null); // null | "create" | "clone"
  const [generatingLink, setGeneratingLink] = useState(false);
  const [showClonePopup, setShowClonePopup] = useState(false); // round 79 — "Clone from another product"
  const [priceDefaults, setPriceDefaults] = useState(DEFAULT_UNIT_PRICES); // overridden by Config → Media Booking Pricing once saved there
  // Round 117 — mirrors priceDefaults, but updates SYNCHRONOUSLY (a ref
  // write takes effect immediately, not on the next render like setState
  // does). Fixes a real "recheck" bug: this ticket page only ever fetched
  // Config's Đơn Giá defaults once, on mount (see loadAll below) — if an
  // admin saved a new/changed default in Config → Media Booking Pricing
  // AFTER this tab was already open, every Summarize in that already-open
  // tab kept computing a NEW line's default Đơn Giá from the STALE value
  // captured at mount (null, if no default existed yet back then), even
  // though Config genuinely had a real number "set" by the time the line
  // was created. handleSummarize below now re-fetches fresh defaults into
  // this ref right before every Summarize, so a new line's default always
  // reflects whatever's in Config right now, not whatever it was when the
  // page first loaded. Every price-lookup that seeds a NEW value (as
  // opposed to just displaying the already-loaded `priceDefaults` state)
  // reads this ref instead of the state variable.
  const priceDefaultsRef = useRef(DEFAULT_UNIT_PRICES);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const isSocial = selectedCategory?.name === "Social";
  const isCommunity = selectedCategory?.name === "Community";
  const isTikTokChannel = selectedCategory?.name === "TikTok Channel";
  const isAds = selectedCategory?.name === "Ads";
  const rowOptions = isTikTokChannel ? TIKTOK_SUBCHANNELS : PLATFORMS;
  const currentBrand = isSocial ? brand : isCommunity ? communityBrand : isAds ? adsBrand : null;
  // Ads now rolls up per ad-platform brand (Facebook/YouTube/TikTok/Spotify
  // Ads), not one mushed '' total — see handleSummarize's Ads branch — so
  // it needs a real brandList too, same as Social/Community, for the
  // counts popup below Summarize to show real per-brand numbers.
  const brandList = isSocial ? BRANDS : isCommunity ? COMMUNITY_BRANDS : isAds ? ADS_BRANDS : null;

  // Round 79 — pulled out of the mount-only useEffect below so "Clone from
  // another product" can re-run the exact same load after copying another
  // release's data in, instead of duplicating this logic or forcing a full
  // page reload.
  async function loadAll() {
    setLoading(true);
    const { data: rel } = await supabase.from("releases").select("*").eq("did", ticket.data?.releaseId).maybeSingle();
    setRelease(rel);
    const { data: cats } = await supabase.from("package_categories").select("*").order("sort_order");
    setCategories(cats || []);
    if (cats && cats.length > 0) setSelectedCategoryId((prev) => prev ?? cats[0].id);

    // Round 54 — Config-editable default Đơn Giá (falls back to
    // DEFAULT_UNIT_PRICES above if never saved, or if global_settings
    // itself doesn't have this key yet).
    await refreshPriceDefaults();

    // Round 125 — item 2: same app_settings row the Booking Board reads
    // for its Linkfire button, same access pattern (value is jsonb, not a
    // string to parse — see app/booking/page.js's load()).
    const { data: extLinks } = await supabase.from("app_settings").select("value").eq("key", ARTIST_PROFILE_LINKS_SETTING_KEY).maybeSingle();
    if (extLinks?.value?.linkfire) setLinkfireUrl(extLinks.value.linkfire);

    if (rel) {
      // Round 442 — media_booking_package_categories is now package-scoped,
      // so this fetch (still release-wide, every package's rows) is filtered
      // down to just the chosen/active package's own rows below, right
      // after `pkgs` tells us which package that is. Fetching release-wide
      // here (rather than adding .eq("package_id", ...) up front) avoids a
      // second round trip, since we don't know the active package id until
      // pkgs comes back in this same Promise.all.
      const [{ data: rollups }, { data: pkgs }, { data: tiers }, { data: link }] = await Promise.all([
        supabase.from("media_booking_package_categories").select("*, package_categories(name)").eq("release_id", rel.id),
        // Round 287 — media_booking_package_entry_snapshots joined in
        // alongside the lines every package already carried, so
        // snapshotEntriesFor (below) can read a package's grid history
        // straight off `packages` without a separate fetch.
        supabase.from("media_booking_packages").select("*, media_booking_package_lines(*), media_booking_package_entry_snapshots(*)").eq("release_id", rel.id).order("sort_order"),
        // Round 453 followup — terms_text added alongside items (already
        // fetched for referenceDetailFor) so the new "Edit Commitment
        // Terms" popup can show the current global default as a starting
        // point when a package has no override yet.
        supabase.from("contract_type_packages").select("contract_type, items, terms_text"),
        supabase.from("magic_links").select("token").eq("release_id", rel.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      setPackages(pkgs || []);
      // Round 266 — default to whichever package's name matches
      // release.project_type (the one Booking Board's packageByRelease
      // actually reads — see app/booking/page.js), not just the first one
      // by sort_order. Before this fix, a release with more than one
      // package row (a draft built before the final name was settled, one
      // built via "Clone from another product," etc.) would silently
      // auto-select whichever came first, so Summarize could keep syncing
      // real numbers into a package the Booking Board never looks at —
      // the numbers looked fine in the ticket but were "missing" on the
      // board until someone happened to land on the right tab and
      // re-Summarized. Falls back to pkgs[0] when nothing matches (e.g.
      // project_type not decided yet), same as before.
      let chosenPackageId = null;
      if (pkgs && pkgs.length > 0) {
        const chosen = resolvePackageForRelease(rel.project_type, pkgs);
        chosenPackageId = (chosen || pkgs[0]).id;
        setActivePackageId(chosenPackageId);
      }
      // Round 442 — summarizedRows / summarizedCategoryIds / skippedCategoryIds
      // now reflect only the CHOSEN/active package's own rollup rows, not
      // every package's on this release — each package has its own
      // independent set of rows now, so the sidebar's "already summarized"/
      // "skipped" indicators (and everything downstream that builds/syncs
      // package lines from summarizedRows: groupSummarizedRows,
      // currentGroup, createPackage's non-clone seed) should describe THIS
      // package's grid state, not some other package's.
      const scopedRollups = chosenPackageId ? (rollups || []).filter((r) => r.package_id === chosenPackageId) : [];
      setSummarizedRows(scopedRollups);
      setSummarizedCategoryIds(new Set(scopedRollups.map((r) => r.category_id)));
      // A category can have both a real (non-skipped) row and a skipped
      // row across different brands — only treat it as "skipped" in the
      // sidebar if every row for it is a skip, not a real Summarize.
      const byCategory = {};
      scopedRollups.forEach((r) => { byCategory[r.category_id] = byCategory[r.category_id] ?? true; byCategory[r.category_id] = byCategory[r.category_id] && r.skipped; });
      setSkippedCategoryIds(new Set(Object.keys(byCategory).filter((id) => byCategory[id])));
      setReferenceTiers(tiers || []);
      setMagicLinkUrl(link ? `${window.location.origin}/pick-package/${link.token}` : null);
    }
    setLoading(false);
  }

  // Round 117 — pulled out of loadAll so handleSummarize (and addRow) can
  // call it again right before seeding a NEW price, instead of only ever
  // reading whatever was fetched once at page-load time. Updates
  // priceDefaultsRef synchronously (see its declaration above) so the
  // SAME call that triggered this refresh sees the fresh value
  // immediately, not just future ones.
  async function refreshPriceDefaults() {
    const { data: priceSetting } = await supabase.from("global_settings").select("value").eq("key", UNIT_PRICE_DEFAULTS_SETTING_KEY).maybeSingle();
    if (priceSetting?.value) {
      try {
        const parsed = JSON.parse(priceSetting.value);
        const merged = {
          categories: { ...DEFAULT_UNIT_PRICES.categories, ...(parsed.categories || {}) },
          ads: { ...DEFAULT_UNIT_PRICES.ads, ...(parsed.ads || {}) },
          addons: { ...DEFAULT_UNIT_PRICES.addons, ...(parsed.addons || {}) },
        };
        priceDefaultsRef.current = merged;
        setPriceDefaults(merged);
      } catch {
        // malformed value — keep the hardcoded fallback rather than crash
      }
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  // Round 79 — "Clone from another product": wholesale-copies another
  // release's manual-input numbers (media_booking_content_entries), its
  // summarize rollups (media_booking_package_categories), and its built
  // packages + lines (media_booking_packages/media_booking_package_lines)
  // into THIS release, so OPS can start from a real product instead of
  // typing every row from scratch and just retune what's different.
  // Wipes this release's own existing rows first (confirmed before
  // calling, see ClonePickerPopup's onPick) — this is a full replace, not
  // a merge.
  async function cloneFromRelease(sourceReleaseId) {
    if (!release) return;
    const [{ data: srcEntries }, { data: srcRollups }, { data: srcPkgs }] = await Promise.all([
      supabase.from("media_booking_content_entries").select("*").eq("release_id", sourceReleaseId),
      supabase.from("media_booking_package_categories").select("*").eq("release_id", sourceReleaseId),
      supabase.from("media_booking_packages").select("*, media_booking_package_lines(*)").eq("release_id", sourceReleaseId).order("sort_order"),
    ]);

    // Round 464 — one audit row for the whole clone (what was replaced and
    // where it came from), not one per copied row.
    logPackageEvent({
      actor: profile?.id, releaseId: release.id, packageId: release.id, packageName: null, source: "clone",
      detail: { source_release_id: sourceReleaseId, source_packages: (srcPkgs || []).map((p) => ({ name: p.name, sort_order: p.sort_order, total: (p.media_booking_package_lines || []).reduce((a, l) => a + (l.amount || 0), 0) })), replaced_packages: packages.map((p) => ({ name: p.name, id: p.id })) },
    });

    // Wipe this release's existing package-building data — package_lines
    // cascade-delete with their parent package.
    await Promise.all([
      supabase.from("media_booking_content_entries").delete().eq("release_id", release.id),
      supabase.from("media_booking_package_categories").delete().eq("release_id", release.id),
      supabase.from("media_booking_packages").delete().eq("release_id", release.id),
    ]);

    // Round 442 — media_booking_content_entries/media_booking_package_categories
    // are now package-scoped (package_id NOT NULL), so packages must be
    // created FIRST here (used to happen last) to get an old-package-id ->
    // new-package-id map, then entries/rollups are copied PER SOURCE
    // PACKAGE into their mapped new package — instead of the old
    // release-wide "copy everything, no package_id" bulk insert, which
    // would now violate the NOT NULL constraint and would re-collapse every
    // package back onto shared numbers anyway (the exact bug this round
    // fixes). Each new package starts with its own independent copy of the
    // source package's entries/rollups, same as the migration's backfill.
    const pkgIdMap = new Map(); // srcPkg.id -> newPkg.id
    if (srcPkgs && srcPkgs.length > 0) {
      for (const pkg of srcPkgs) {
        const { id, release_id, created_at, media_booking_package_lines, ...pkgRest } = pkg;
        const { data: newPkg } = await supabase.from("media_booking_packages").insert({ ...pkgRest, release_id: release.id }).select().single();
        if (!newPkg) continue;
        pkgIdMap.set(id, newPkg.id);
        if (media_booking_package_lines && media_booking_package_lines.length > 0) {
          const lineRows = media_booking_package_lines.map(({ id: lineId, package_id, ...lineRest }) => ({ ...lineRest, package_id: newPkg.id }));
          await supabase.from("media_booking_package_lines").insert(lineRows);
        }
      }
    }
    if (srcEntries && srcEntries.length > 0) {
      const rows = srcEntries
        .filter((e) => pkgIdMap.has(e.package_id)) // drop any orphaned row with no matching new package
        .map(({ id, release_id, created_at, package_id, ...rest }) => ({ ...rest, release_id: release.id, package_id: pkgIdMap.get(package_id) }));
      if (rows.length > 0) await supabase.from("media_booking_content_entries").insert(rows);
    }
    if (srcRollups && srcRollups.length > 0) {
      const rows = srcRollups
        .filter((r) => pkgIdMap.has(r.package_id))
        .map(({ id, release_id, updated_at, package_id, ...rest }) => ({ ...rest, release_id: release.id, package_id: pkgIdMap.get(package_id) }));
      if (rows.length > 0) await supabase.from("media_booking_package_categories").insert(rows);
    }

    // Round 418 — per explicit request ("no resync needed, cloning already
    // do it"): a clone carries the SOURCE release's package lines over
    // as-is, brand_column_quantities/metric_quantities included, which is
    // exactly what goes stale when the source predates this per-platform
    // breakdown or was itself never re-Summarized after its own grid last
    // changed (see lib/mediaBookingResync.js's file header for the full
    // HIRAKI II story). Recomputing here — from the entries that were JUST
    // copied in above — means a fresh clone never needs a manual Summarize
    // pass just to make the Booking Board's per-platform numbers real.
    // Round 433 — skipLockedPackage: false. Right after a clone, EVERY
    // package on this release (including one that happens to share a name
    // with this release's own project_type) is carrying the SOURCE
    // release's numbers and needs the fresh recompute — nothing here has
    // actually been human-confirmed yet, so there's no locked package to
    // protect. See lib/mediaBookingResync.js for the full Round 433 story.
    // Round 512 — the post-clone resync was removed (it recomputed lines from grid copies and merged tiers).
    // A clone keeps the source's lines exactly as they are, with ONE narrow exception: a copied line that has
    // a total but no per-column Cells gets its Cells filled from its own tier's grid — only when the grid's
    // total equals the line's total, and never changing any total/price/Chi Tiết (lib/cloneFillCells.js).
    try {
      await fillMissingCellsAfterClone(supabase, Array.from(pkgIdMap.values()), categories);
    } catch (e) {
      // best effort — the clone itself is already complete
    }
    await loadAll();
  }

  // Re-fetches just the rollup rows — called after handleSummarize/handleSkip
  // write new totals, so the "Add to Package" button and the grouped
  // package-building data always reflect the latest Summarize, without a
  // full-page reload.
  async function refreshSummarizedRows() {
    // Round 442 — package-scoped: no active package means nothing to
    // summarize into, same guard syncPackageLine/saveEntrySnapshot use.
    if (!release || !activePackage) return [];
    const { data: rollups } = await supabase.from("media_booking_package_categories").select("*, package_categories(name)").eq("release_id", release.id).eq("package_id", activePackage.id);
    setSummarizedRows(rollups || []);
    return rollups || [];
  }

  useEffect(() => {
    // Round 442 — the DSP grid (media_booking_content_entries) is now
    // package-scoped, so there's nothing to fetch/edit until a package
    // exists and is active. See the "No active package" empty state added
    // to the grid render below.
    if (!selectedCategoryId || !release || !activePackage) return;
    (async () => {
      if (isTikTokChannel) {
        // Rows are user-added now (picker of the 5 sub-channel names, same
        // pattern as every other Hạng Mục's +Platform buttons) — no more
        // auto-inserting a fixed 5 per brand.
        const { data } = await supabase
          .from("media_booking_content_entries")
          .select("*")
          .eq("release_id", release.id)
          .eq("package_id", activePackage.id)
          .eq("category_id", selectedCategoryId)
          .eq("brand", tiktokBrand)
          .order("sort_order");
        setEntries(data || []);
        setSummary(null);

        // Live totals for every brand, for the comparison popup below Summarize.
        const { data: rollups } = await supabase.from("media_booking_package_categories").select("brand, total_posts").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId);
        const totals = {};
        TIKTOK_ALL_BRANDS.forEach((b) => (totals[b] = 0));
        (rollups || []).forEach((r) => { if (r.brand) totals[r.brand] = r.total_posts; });
        setTiktokBrandTotals(totals);

        // Đợt 2 targets — scoped to (release, category), not brand.
        const { data: targets } = await supabase.from("media_booking_dot2_targets").select("creation_target, links_paid_target").eq("release_id", release.id).eq("category_id", selectedCategoryId).maybeSingle();
        setDot2Targets(targets || null);
        return;
      }

      // Round 442 — package-scoped.
      let query = supabase.from("media_booking_content_entries").select("*").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId);
      if (isSocial) query = query.eq("brand", brand);
      if (isCommunity) query = query.eq("brand", communityBrand);
      const { data } = await query.order("sort_order");
      setEntries(data || []);
      setSummary(null);

      // Live per-brand totals for this category, for the small counts popup
      // below Summarize. Social/Community have real brand brackets; Ads
      // always rolls up under the empty-string brand — see lesson in §7
      // about NULL vs '' inside the composite unique constraint.
      const { data: rollups } = await supabase.from("media_booking_package_categories").select("brand, total_posts").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId);
      const totals = {};
      if (brandList) brandList.forEach((b) => (totals[b] = 0));
      else totals[""] = 0;
      (rollups || []).forEach((r) => { totals[r.brand ?? ""] = r.total_posts; });
      setCategoryTotals(totals);
    })();
    // Round 442 — activePackage added to deps: the grid now needs to
    // re-fetch when the user switches package tabs, since content_entries
    // is package-scoped (used to be release-wide, so a package switch never
    // needed to touch this effect).
  }, [selectedCategoryId, brand, communityBrand, tiktokBrand, release, activePackage]);

  // brandOverride is only used by Ads — its "brand" is picked per-click
  // (which of the 4 colored ad-group mini-tables the + button lives in),
  // not from a single selected-brand state like every other category.
  async function addRow(platform, brandOverride) {
    // Round 442 — no active package, nowhere to put a new grid row.
    if (!activePackage) return;
    const rowBrand = brandOverride ?? (isSocial ? brand : isCommunity ? communityBrand : isTikTokChannel ? tiktokBrand : "");
    // Round 54 — Ads rows seed their Đơn Giá from the configured default
    // for this (ad brand, metric) pair instead of starting at 0, so
    // whoever's filling this in doesn't have to look the price up and
    // type it in by hand every time. Still freely editable afterward —
    // this is only what a brand-new row starts at.
    const defaultUnitPrice = isAds ? priceDefaultsRef.current.ads[rowBrand]?.[platform] ?? null : null;
    const { data } = await supabase
      .from("media_booking_content_entries")
      .insert({ release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, platform, brand: rowBrand, unit_price: defaultUnitPrice, sort_order: entries.length })
      .select()
      .single();
    if (data) setEntries((prev) => [...prev, data]);
    setSummary(null);
  }

  // Fixed the real bug — every phase count lives on the same row now, so
  // editing one never touches the others.
  async function updateEntryCount(entry, field, value) {
    setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, [field]: value } : e)));
    await supabase.from("media_booking_content_entries").update({ [field]: value }).eq("id", entry.id);
    setSummary(null);
  }

  async function removeEntry(entry) {
    await supabase.from("media_booking_content_entries").delete().eq("id", entry.id);
    const remaining = entries.filter((e) => e.id !== entry.id);
    setEntries(remaining);
    setSummary(null);
    // Round 903 — deleting the LAST row of a brand that was already summarized: Summarize is disabled with no rows, so re-run it here with the empty list
    // (rollup row -> 0, package line recomputed from the other brands, grid snapshot emptied) instead of leaving the old numbers in the Packages panel.
    const scopeBrand = isAds ? (entry.brand || "") : isSocial ? brand : isCommunity ? communityBrand : isTikTokChannel ? tiktokBrand : "";
    const left = isAds ? remaining.filter((e) => (e.brand || "") === scopeBrand) : remaining;
    const hadRollup = (summarizedRows || []).some((r) => r.category_id === selectedCategoryId && (r.brand || "") === scopeBrand && (r.total_posts || r.total_money));
    if (left.length === 0 && hadRollup && activePackage) await handleSummarize(remaining);
  }

  // Summarize both computes the on-screen rollup AND persists a
  // lightweight marker (total posts) — that persisted marker is what the
  // "all 4 categories" gate below checks, so it survives closing and
  // reopening the ticket. TikTok Channel uses a different formula (per-row
  // (sum of phases) × channel count, not just an additive row count) and
  // rolls up per-brand instead of per-platform.
  // Round 903 — `override` = the grid rows to summarize instead of the live `entries` state; removeEntry passes the (now empty) list when the LAST row of a brand
  // is deleted — the Summarize button is disabled with no rows, so the package line / rollup / snapshot kept the old numbers.
  async function handleSummarize(override) {
    const ents = Array.isArray(override) ? override : entries;   // the button passes its click event as the 1st argument — only a real array counts as an override
    // Round 442 — no active package, nothing to Summarize into (grid and
    // rollup are both package-scoped now).
    if (!activePackage) return;
    // Round 117 — "recheck" per explicit request: re-fetch Config's Đơn
    // Giá defaults fresh, right before this Summarize, instead of trusting
    // whatever was loaded when this tab first opened. See priceDefaultsRef's
    // declaration for the full "why" — a default saved in Config after
    // this tab was already open used to never reach a NEW line created in
    // that tab, even though Config genuinely had a real number by then.
    await refreshPriceDefaults();
    if (isTikTokChannel) {
      // Round 599 — Đợt 1 + Đợt 2: (Số Kênh × Số Bài) of each wave, added
      // together per row, so Đợt 2 counts INTO the same package line.
      // (The Creation / Link-paid targets in saveDot2Targets are separate.)
      const rows = ents.map((e) => ({
        ...e,
        totalPosts: (e.channel_count || 0) * (e.count_posts || 0) + (e.channel_count_dot2 || 0) * (e.count_posts_dot2 || 0),
      }));
      setSummary(rows);
      const brandTotal = rows.reduce((sum, r) => sum + r.totalPosts, 0);
      // Round 120 — per-subchannel breakdown for THIS brand (e.platform
      // holds the subchannel name for TikTok Channel rows — see
      // media_booking_content_entries.platform's comment in schema.sql).
      // Stored alongside the plain brand total so a package built/synced
      // from this rollup row can carry the real per-subchannel numbers
      // through too — see groupSummarizedRows and syncPackageLine below,
      // and app/booking/page.js's bookedFor().
      const subchannelTotals = {};
      rows.forEach((r) => {
        if (!r.platform) return;
        subchannelTotals[r.platform] = (subchannelTotals[r.platform] || 0) + r.totalPosts;
      });

      // Round 442 — package_id added to payload + onConflict target, per
      // the new UNIQUE(release_id, package_id, category_id, brand)
      // constraint — this rollup row is now this PACKAGE's own, not shared
      // release-wide across every package.
      await supabase.from("media_booking_package_categories").upsert(
        { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: tiktokBrand, total_posts: brandTotal, platform_quantities: Object.keys(subchannelTotals).length > 0 ? subchannelTotals : null, skipped: false, updated_at: new Date().toISOString() },
        { onConflict: "release_id,package_id,category_id,brand" }
      );
      setTiktokBrandTotals((prev) => ({ ...prev, [tiktokBrand]: brandTotal }));
      setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
      setSkippedCategoryIds((prev) => { const next = new Set(prev); next.delete(selectedCategoryId); return next; });
      // Sync into the active package with the CUMULATIVE total across every
      // sub-brand summarized so far (not just this one), same total the
      // old manual "Add to Package" button used — mushed across all 8
      // TikTok Channel sub-brands into one package line.
      const freshRows = await refreshSummarizedRows();
      const freshGroup = groupSummarizedRows(freshRows).find((g) => g.categoryId === selectedCategoryId);
      await syncPackageLine(freshGroup);
      // Round 287 — this sub-brand's own grid rows, as they stood at this
      // Summarize, into whichever package is active. Keyed by the real
      // sub-brand (tiktokBrand), not the mushed "" the line above uses —
      // see snapshotEntriesFor's comment.
      await saveEntrySnapshot(selectedCategoryId, tiktokBrand, ents);
      return;
    }

    if (isAds) {
      // Pricing lives at the entry level here (Số Lượng × Đơn Giá per
      // metric row). Rolls up PER ad-platform brand now (Facebook/
      // YouTube/TikTok/Spotify Ads each get their own row) rather than one
      // mushed '' total — matches the package builder now keeping Ads as
      // separate brand lines while every other Hạng Mục combines into one
      // (see BuildPackagePopup). Only brands with at least one filled-in
      // metric get a row — an ad-platform group nobody touched doesn't
      // leave a stray 0 row behind.
      const rows = ents.map((e) => ({ ...e, amount: (e.count_posts || 0) * (e.unit_price || 0) }));
      setSummary(rows);

      const totalsByBrand = {};
      const removedBrands = [];
      for (const adsBrandKey of ADS_BRANDS) {
        const brandRows = rows.filter((r) => r.brand === adsBrandKey);
        const totalMoney = brandRows.reduce((sum, r) => sum + r.amount, 0);
        const totalQty = brandRows.reduce((sum, r) => sum + (r.count_posts || 0), 0);
        // Round 54 — item A.5: include the actual số lượng in each piece,
        // not just the metric name, so the right-panel Chi Tiết reads
        // "SL 30 Lượt tiếp cận; SL 300 Lượt tương tác" instead of just
        // naming which metrics were filled in.
        const detailText = brandRows.filter((r) => (r.count_posts || 0) > 0).map((r) => `SL ${r.count_posts} ${r.platform}`).join("; ");
        // Round 444 — this used to be a bare `continue` here: if every
        // entry for this Ads brand got deleted (down to zero rows) and the
        // user hit Summarize expecting the brand's line to go away, nothing
        // actually removed it — this loop only ever upserts/syncs a brand
        // IN, it never had a path that took one back OUT. The brand's old
        // media_booking_package_categories rollup row and its
        // media_booking_package_lines row both just sat there forever,
        // stale, with whatever numbers they last had. Every other Hạng Mục
        // (Social/Community/TikTok Channel) doesn't have this gap because
        // they mush every brand into ONE line recomputed from ALL entries,
        // so it naturally recomputes to 0 — only Ads keeps one line per
        // brand and only ever touched a brand's line while it still had
        // entries. Reported directly: deleting a brand's DSP rows and
        // re-Summarizing left its old package line (and rollup row)
        // untouched — had to be removed by hand via the line's own Delete
        // button in the Packages panel. Now Summarize does that cleanup
        // itself: delete the stale rollup row and the stale line(s) for
        // this brand, then move on to the next brand.
        if (brandRows.length === 0 || (totalQty === 0 && !detailText)) {
          await supabase.from("media_booking_package_categories").delete().eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId).eq("brand", adsBrandKey);
          const staleLines = (activePackage.media_booking_package_lines || []).filter((l) => l.category_id === selectedCategoryId && (l.brand || "") === adsBrandKey);
          if (staleLines.length > 0) {
            const staleIds = staleLines.map((l) => l.id);
            await supabase.from("media_booking_package_lines").delete().in("id", staleIds);
            setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.filter((l) => !staleIds.includes(l.id)) })));
          }
          removedBrands.push(adsBrandKey);
          continue;
        }
        totalsByBrand[adsBrandKey] = totalQty;
        // Round 114 — a real per-metric quantity (count_posts) already
        // exists on every row right here; it was being summed into totalQty
        // and stringified into detailText but never kept in its structured
        // { metric: count } shape past this point, so the Booking Board had
        // no way to show a real target for any brand but YouTube Ads (its
        // one metric IS totalQty). Carrying this map through to
        // syncPackageLine fixes that — see media_booking_package_lines.
        // metric_quantities and app/booking/page.js's bookedFor().
        const metricQuantities = {};
        brandRows.forEach((r) => { if ((r.count_posts || 0) > 0) metricQuantities[r.platform] = r.count_posts; });
        // Round 114 — also stored on the rollup row itself (not just
        // synced onto the live package line below), so a package built
        // fresh from already-summarized rows (createPackage's non-clone
        // path) — a Hạng Mục summarized in an earlier session, package
        // never built yet — carries the real per-metric numbers too,
        // instead of only the brand that happened to be re-Summarized
        // interactively.
        // Round 442 — package-scoped, see the TikTok Channel branch above.
        await supabase.from("media_booking_package_categories").upsert(
          { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: adsBrandKey, total_posts: totalQty, total_money: totalMoney, detail_text: detailText || null, metric_quantities: Object.keys(metricQuantities).length > 0 ? metricQuantities : null, skipped: false, updated_at: new Date().toISOString() },
          { onConflict: "release_id,package_id,category_id,brand" }
        );
        // Ads never mushes brands together — sync this brand's own line
        // straight in, using the numbers just computed (no refetch needed).
        // Round 77 — totalPosts (totalQty) is now passed through; see the
        // fix note on syncPackageLine's Ads branch below for why this was
        // missing and what it broke.
        await syncPackageLine({ key: `${selectedCategoryId}::${adsBrandKey}`, categoryId: selectedCategoryId, categoryName: "Ads", isAds: true, brand: adsBrandKey, totalMoney, totalPosts: totalQty, detailText, metricQuantities });
        // Round 287 — this ad brand's own grid rows, as they stood at this
        // Summarize, into whichever package is active.
        await saveEntrySnapshot(selectedCategoryId, adsBrandKey, ents.filter((e) => e.brand === adsBrandKey));
      }
      setCategoryTotals((prev) => {
        const next = { ...prev, ...totalsByBrand };
        // Round 444 — a brand just cleaned up above (zero entries left)
        // shouldn't leave its last-known total lingering in this map.
        removedBrands.forEach((b) => { delete next[b]; });
        return next;
      });
      setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
      setSkippedCategoryIds((prev) => { const next = new Set(prev); next.delete(selectedCategoryId); return next; });
      await refreshSummarizedRows();
      return;
    }

    const byPlatform = {};
    PLATFORMS.forEach((p) => (byPlatform[p] = { platform: p, channelCount: 0, totalPosts: 0 }));
    ents.forEach((e) => {
      if (!e.platform) return;
      // channel_count defaults to 1 and stays that way for Social (no
      // Số Kênh column there) — so summing it is equivalent to counting
      // rows for every category except Community, where it's now editable.
      const rowChannels = e.channel_count || 1;
      const rowPosts = PHASES.reduce((sum, [key]) => sum + (e[key] || 0), 0);
      byPlatform[e.platform].channelCount += rowChannels;
      // Round 80 — unified formula per explicit request: multiply Số
      // Lượng Kênh × Số Lượng Bài PER ROW, then sum those products —
      // sum(byrow(số lượng kênh, số lượng bài)) — instead of the previous
      // sum(channel counts) and sum(post counts) kept independent of each
      // other. Matches what TikTok Channel's own formula already did.
      byPlatform[e.platform].totalPosts += rowChannels * rowPosts;
    });
    const rows = PLATFORMS.map((p) => byPlatform[p]).filter((r) => r.channelCount > 0);
    setSummary(rows);

    const totalPosts = rows.reduce((sum, r) => sum + r.totalPosts, 0);
    const rollupBrand = isSocial ? brand : isCommunity ? communityBrand : "";
    // Round 120 — per-platform breakdown for THIS brand, same idea as
    // TikTok Channel's subchannelTotals above — `rows` already has one
    // entry per platform with its own totalPosts.
    const platformTotals = {};
    rows.forEach((r) => { platformTotals[r.platform] = r.totalPosts; });
    // Round 442 — package-scoped, see the TikTok Channel branch above.
    await supabase.from("media_booking_package_categories").upsert(
      { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: rollupBrand, total_posts: totalPosts, platform_quantities: Object.keys(platformTotals).length > 0 ? platformTotals : null, skipped: false, updated_at: new Date().toISOString() },
      { onConflict: "release_id,package_id,category_id,brand" }
    );
    setCategoryTotals((prev) => ({ ...prev, [rollupBrand]: totalPosts }));
    setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
    setSkippedCategoryIds((prev) => { const next = new Set(prev); next.delete(selectedCategoryId); return next; });
    // Social/Community mush every brand bracket together into ONE package
    // line, same as TikTok Channel above — sync with the cumulative total
    // across every brand summarized so far for this Hạng Mục, not just the
    // one just saved.
    const freshRows = await refreshSummarizedRows();
    const freshGroup = groupSummarizedRows(freshRows).find((g) => g.categoryId === selectedCategoryId);
    await syncPackageLine(freshGroup);
    // Round 287 — this brand bracket's own grid rows, as they stood at
    // this Summarize, into whichever package is active. Keyed by the real
    // brand (rollupBrand), not the mushed "" the line above uses.
    await saveEntrySnapshot(selectedCategoryId, rollupBrand, ents);
  }

  // "Skip" — marks a Hạng Mục as intentionally not applicable, satisfying
  // the same all-4-Hạng-Mục gate as a real Summarize without needing any
  // entries. Disabled once real rows exist (see the button below) so it
  // can't accidentally stomp real data with a 0.
  async function handleSkip() {
    // Round 442 — package-scoped: a Skip is only ever "for this package".
    if (!activePackage) return;
    const rollupBrand = isTikTokChannel ? "" : isSocial ? brand : isCommunity ? communityBrand : "";
    await supabase.from("media_booking_package_categories").upsert(
      { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: rollupBrand, total_posts: 0, skipped: true, updated_at: new Date().toISOString() },
      { onConflict: "release_id,package_id,category_id,brand" }
    );
    setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
    setSkippedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
    await refreshSummarizedRows();
  }

  // Đợt 2 targets save immediately on blur, same convention as everywhere
  // else here — no separate Save step.
  async function saveDot2Targets(patch) {
    const merged = { ...dot2Targets, ...patch };
    setDot2Targets(merged);
    await supabase.from("media_booking_dot2_targets").upsert(
      { release_id: release.id, category_id: selectedCategoryId, ...merged, updated_at: new Date().toISOString() },
      { onConflict: "release_id,category_id" }
    );
  }

  const allCategoriesSummarized = categories.length > 0 && categories.every((c) => summarizedCategoryIds.has(c.id));

  // --- Package building — was BuildPackagePopup's own state/logic, moved
  // up here so the DSP grid (this component's real data-entry tool) and the
  // Packages panel can sit side by side and share the same "Add to Package"
  // action, instead of two separate overlays with their own duplicate
  // "Summarized Hạng Mục" picker in between. ---

  // Round 442 hotfix — activePackage declaration moved up near the
  // packages/activePackageId state (see there for why); this duplicate
  // removed.
  // Round 86 follow-up item 2 — INT MEDIA used to have its own `isIntMedia`
  // flag here, driving a "mushed" read-only list in PackagesPanel (Hạng
  // Mục names only, no quantities/pricing/detail at all). Per explicit
  // request ("change that to much like of a vĩnh viễn template"), INT
  // MEDIA's right panel is now the same full editable table every other
  // tier (Vĩnh Viễn/Custom Years/Internal Package) already gets —
  // drag-to-reorder, Chi Tiết, Đơn Giá, Thành Tiền, all editable exactly
  // the same way — so that flag and its one call site are gone. Unrelated
  // to PackageNamePopup's own allowIntMedia/intMediaTaken logic ("INT
  // MEDIA must always be a deliberate click, never auto-defaulted") — that
  // stays exactly as-is, this only changes how an already-built INT MEDIA
  // package's lines are displayed/edited afterward.

  async function createPackage(name, cloneFromId) {
    const { data: pkg } = await supabase.from("media_booking_packages").insert({ release_id: release.id, name, sort_order: packages.length }).select().single();
    if (!pkg) return;
    logPackageEvent({ actor: profile?.id, releaseId: release.id, packageId: pkg.id, packageName: name, source: "create_package", detail: cloneFromId ? { cloned_from_package_id: cloneFromId } : null });
    let lines = [];
    if (cloneFromId) {
      const source = packages.find((p) => p.id === cloneFromId);
      // Round 86 follow-up 5 — this used to drop unit_price entirely (only
      // unit/quantity/detail/amount were copied), so a cloned package's
      // Đơn Giá column always came back blank even though the source
      // line's Đơn Giá — and the amount computed from it — was right
      // there. Đơn Giá now clones along with everything else.
      const cloneRows = (source?.media_booking_package_lines || []).map((l, i) => ({
        package_id: pkg.id, category_id: l.category_id, brand: l.brand, unit: l.unit, quantity: l.quantity, detail: l.detail, unit_price: l.unit_price, amount: l.amount,
        metric_quantities: l.metric_quantities || null, // Round 114
        sort_order: i,
      }));
      if (cloneRows.length > 0) {
        const { data: inserted } = await supabase.from("media_booking_package_lines").insert(cloneRows).select();
        lines = inserted || [];
      }
      // Round 442 — content_entries/package_categories are now
      // package-scoped, so "Clone Package" (this same-release clone, not
      // cloneFromRelease's cross-release one above) must ALSO duplicate the
      // source package's own DSP grid rows + rollup rows into the new
      // package, not just its built lines — otherwise the new package
      // would start with a real Package tab (copied lines) but a
      // completely empty Data Entry grid, which is inconsistent and means
      // re-Summarizing the new package can't reproduce the numbers it was
      // just cloned with. This is the right call: it mirrors the
      // migration's own backfill strategy below (each package gets an
      // independent COPY of the numbers, not a shared reference), so the
      // clone starts as a real independent snapshot the user can diverge
      // from immediately, same as before this fix except now genuinely
      // independent instead of secretly shared.
      const [{ data: srcPkgEntries }, { data: srcPkgRollups }] = await Promise.all([
        supabase.from("media_booking_content_entries").select("*").eq("package_id", cloneFromId),
        supabase.from("media_booking_package_categories").select("*").eq("package_id", cloneFromId),
      ]);
      if (srcPkgEntries && srcPkgEntries.length > 0) {
        const entryRows = srcPkgEntries.map(({ id, package_id, created_at, ...rest }) => ({ ...rest, package_id: pkg.id }));
        await supabase.from("media_booking_content_entries").insert(entryRows);
      }
      if (srcPkgRollups && srcPkgRollups.length > 0) {
        const rollupRows = srcPkgRollups.map(({ id, package_id, updated_at, ...rest }) => ({ ...rest, package_id: pkg.id }));
        await supabase.from("media_booking_package_categories").insert(rollupRows);
      }
    } else {
      // Round 61 — a brand-new (non-cloned) package used to start
      // completely empty even if every Hạng Mục had already been
      // summarized before anyone clicked "Create Package" — syncPackageLine
      // only fires from inside handleSummarize, so with no active package
      // to sync INTO yet, all that prior summarizing went nowhere, and
      // building the package for the first time meant re-clicking
      // Summarize on every Hạng Mục all over again just to trigger the
      // sync. Now the first build pulls in whatever's already been
      // summarized immediately — same insert shape syncPackageLine uses
      // for a brand-new line, just computed for every group at once
      // instead of one at a time. Skipped Hạng Mục are excluded, same as
      // Summarize itself never syncs a Skip.
      //
      // Round 442 — this branch (cloneFromId falsy) only ever runs to
      // create a release's VERY FIRST package (see the render below:
      // "+ Create Package" only shows when packages.length === 0; once one
      // exists, the button becomes "Clone Package" and always passes
      // cloneFromId). Since content_entries/media_booking_package_categories
      // are now package-scoped and nothing can be Summarized before a
      // package exists (see the grid's "Create a package first" guard),
      // `summarizedRows` is always empty the first time this runs — this
      // seed effectively becomes a no-op now, left in place (harmless) for
      // whatever edge case might still reach it rather than deleting a
      // working code path.
      const groups = groupSummarizedRows(summarizedRows.filter((r) => !r.skipped));
      const insertRows = groups.map((g, i) => {
        if (g.isAds) {
          const isYoutubeAds = g.brand === "YouTube Ads";
          return {
            package_id: pkg.id, category_id: g.categoryId, brand: g.brand,
            // Round 125 follow-up — this "seed a brand-new package from
            // already-summarized rows" path was missed by Round 103's fix:
            // syncPackageLine (the normal Summarize-time path) and the
            // clone-from-another-product path both already force YouTube
            // Ads's Chi Tiết to the fixed MCN text, but this one still
            // wrote g.detailText raw — the old "SL 20000 Thruplay (Views)"
            // auto-generated string (see handleSummarize's Ads branch),
            // never the fixed text, for any release where "Create Package"
            // was the very first action after summarizing (no prior
            // syncPackageLine call to have already overwritten it).
            unit: null, quantity: isYoutubeAds ? g.totalPosts ?? null : null, detail: isYoutubeAds ? YOUTUBE_ADS_DEFAULT_DETAIL : (g.detailText || null), amount: g.totalMoney ?? null,
            metric_quantities: g.metricQuantities || null, // Round 114
            sort_order: i,
          };
        }
        const unitPrice = priceDefaultsRef.current.categories[g.categoryName] ?? null;
        return {
          package_id: pkg.id, category_id: g.categoryId, brand: "",
          unit: referenceDetailFor(referenceTiers, g.categoryName)?.unit || "Bài Đăng",
          quantity: g.totalPosts, detail: referenceDetailFor(referenceTiers, g.categoryName)?.detail || null,
          unit_price: unitPrice, amount: unitPrice != null ? unitPrice * (g.totalPosts || 0) : null,
          brand_column_quantities: g.brandColumnQuantities ?? null, // Round 120
          sort_order: i,
        };
      });
      if (insertRows.length > 0) {
        const { data: inserted } = await supabase.from("media_booking_package_lines").insert(insertRows).select();
        lines = inserted || [];
      }
    }
    setPackages((prev) => [...prev, { ...pkg, media_booking_package_lines: lines }]);
    setActivePackageId(pkg.id);
    setNamePopup(null);
  }

  async function deletePackage(pkg) {
    if (!window.confirm(`Delete package "${pkg.name}"? This can't be undone.`)) return;
    // Round 463 — report the delete result instead of ignoring it (a
    // "Chỉ Phát Hành" release kept showing a package that looked deleted in
    // the UI but came back on reload — the old code removed it from local
    // state even when the database refused or silently matched no row).
    // .select() returns the rows actually deleted, so zero rows is caught too.
    const { data: deleted, error } = await supabase.from("media_booking_packages").delete().eq("id", pkg.id).select("id");
    if (error || !deleted || deleted.length === 0) {
      window.alert(`Couldn't delete package "${pkg.name}" — ${error ? error.message : "the database removed nothing (no permission, or it was already gone). Reload and try again."}`);
      return;
    }
    logPackageEvent({ actor: profile?.id, releaseId: release.id, packageId: pkg.id, packageName: pkg.name, source: "delete_package", detail: { lines_removed: (pkg.media_booking_package_lines || []).length } });
    setPackages((prev) => {
      const next = prev.filter((p) => p.id !== pkg.id);
      if (activePackageId === pkg.id) setActivePackageId(next[0]?.id || null);
      return next;
    });
  }

  // Round 513 — the TikTok Channel Brand Comparison / EXTERNAL-INTERNAL table
  // used to read only the tier's grid rollup, which for many tiers was a stale
  // copy of the shared grid (e.g. showed 50 while the tier's own line said 35).
  // The tier's line Cells (brand_column_quantities) are the tier's own numbers,
  // so when the line has them they win; otherwise fall back to the rollup.
  function tiktokDisplayTotals() {
    const cells = selectedCategoryId ? lineFor(selectedCategoryId, "")?.brand_column_quantities : null;
    if (!cells || typeof cells !== "object" || Object.keys(cells).length === 0) return tiktokBrandTotals;
    const totals = {};
    TIKTOK_ALL_BRANDS.forEach((b) => (totals[b] = 0));
    Object.entries(cells).forEach(([k, v]) => {
      const b = k.split("::")[0];
      if (b in totals) totals[b] += Number(v) || 0;
    });
    return totals;
  }

  function lineFor(categoryId, brand) {
    return (activePackage?.media_booking_package_lines || []).find((l) => l.category_id === categoryId && (l.brand || "") === (brand || ""));
  }

  // Round 429 — "add a number then delete it, Summarize twice, Booking
  // Board still shows the old target instead of the usual dash": traced
  // the render path (app/booking/page.js's bookedFor -> a line's
  // brand_column_quantities) and syncPackageLine's write path below both
  // look correct in isolation — a real re-Summarize DOES recompute and
  // overwrite brand_column_quantities with the fresh (now-empty) numbers.
  // But media_booking_package_lines (unlike media_booking_package_
  // categories, which has a real UNIQUE(release_id, category_id, brand)
  // constraint — see sql/reference/prod_schema_clean.sql) has NO unique
  // constraint on (package_id, category_id, brand) — only a bare `id`
  // primary key. lineFor above is a plain client-side `.find()` against
  // local state, so if a DUPLICATE line for the same category/brand ever
  // exists (e.g. from a timing edge case around package creation), a
  // fresh re-Summarize can update the WRONG one while the OTHER, stale
  // duplicate keeps sitting there — and which one bookedFor()/lineFor()
  // happen to pick up first is whatever order Supabase happened to
  // return them in, not "the one that was just updated." This couldn't
  // be confirmed against production data (no live DB access from here),
  // but it's a real structural gap that matches the reported symptom
  // exactly, so this closes it at the one place a duplicate can actually
  // cause visible harm: every write from now on collapses any duplicates
  // for this (category, brand) down to one row FIRST, then writes into
  // that single survivor — self-healing the next time anyone Summarizes
  // an affected bracket again, no manual SQL required. See
  // sql/pending/add-round429-media-booking-package-lines-dedup-check.sql
  // for a READ-ONLY diagnostic query to confirm whether this ever
  // actually happened in production, and for the missing UNIQUE
  // constraint (left commented out — only safe to add after confirming
  // zero duplicates remain).
  async function dedupeLinesFor(categoryId, brand) {
    const matches = (activePackage?.media_booking_package_lines || []).filter((l) => l.category_id === categoryId && (l.brand || "") === (brand || ""));
    if (matches.length <= 1) return matches[0] || null;
    const [keep, ...extras] = matches;
    const extraIds = extras.map((l) => l.id);
    await supabase.from("media_booking_package_lines").delete().in("id", extraIds);
    setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.filter((l) => !extraIds.includes(l.id)) })));
    return keep;
  }

  // Round 287 — read-only per-package history of the grid, keyed by the
  // same REAL brand Summarize itself groups by (a TikTok Channel
  // sub-brand, a Social/Community bracket, an Ads platform brand, or ''
  // for anything without a brand concept) — finer-grained than lineFor's
  // key, which mushes TikTok Channel/Social/Community down to one line
  // per category. That's fine: this only ever gets looked up against
  // whichever single real brand is currently selected in the grid above
  // it, never against the mushed line.
  function snapshotEntriesFor(categoryId, brand) {
    return (activePackage?.media_booking_package_entry_snapshots || []).find((s) => s.category_id === categoryId && (s.brand || "") === (brand || ""));
  }

  // Upserts this (package, category, brand)'s grid snapshot — called
  // right alongside the existing media_booking_package_categories upsert
  // in handleSummarize, one call per real brand rolled up. No-op with no
  // active package yet, same guard syncPackageLine already uses — nothing
  // to snapshot INTO until a package exists.
  async function saveEntrySnapshot(categoryId, brand, rows) {
    if (!activePackage) return;
    const payload = { package_id: activePackage.id, category_id: categoryId, brand: brand || "", entries: rows, updated_at: new Date().toISOString() };
    const { data } = await supabase
      .from("media_booking_package_entry_snapshots")
      .upsert(payload, { onConflict: "package_id,category_id,brand" })
      .select()
      .single();
    if (!data) return;
    setPackages((prev) => prev.map((p) => {
      if (p.id !== activePackage.id) return p;
      const existing = p.media_booking_package_entry_snapshots || [];
      const idx = existing.findIndex((s) => s.category_id === categoryId && (s.brand || "") === (brand || ""));
      const next = idx >= 0 ? existing.map((s, i) => (i === idx ? data : s)) : [...existing, data];
      return { ...p, media_booking_package_entry_snapshots: next };
    }));
  }

  // Human-readable one-line summary of a single snapshotted grid row,
  // using the exact same per-category total formula handleSummarize
  // itself computes (channel_count × count_posts for TikTok Channel;
  // channel_count × sum(phases) for Social/Community/anything generic;
  // count_posts × unit_price for Ads) — so the number shown here always
  // matches what that row actually contributed the moment it was
  // Summarized, not a re-derivation that could drift from it.
  function formatSnapshotLine(e, isAdsCategory, isTikTok) {
    if (isAdsCategory) {
      const amt = (e.count_posts || 0) * (e.unit_price || 0);
      return `${e.platform}: ${e.count_posts || 0} × ${fmtVnd(e.unit_price || 0)} = ${fmtVnd(amt)}`;
    }
    if (isTikTok) {
      const d2 = (e.channel_count_dot2 || 0) * (e.count_posts_dot2 || 0);
      const total = (e.channel_count || 0) * (e.count_posts || 0) + d2;
      return `${e.platform}: ${e.channel_count || 0} kênh × ${e.count_posts || 0} bài${d2 ? ` + Đợt 2 ${e.channel_count_dot2 || 0} × ${e.count_posts_dot2 || 0}` : ""} = ${total}`;
    }
    const phaseSum = PHASES.reduce((s, [key]) => s + (e[key] || 0), 0);
    const channels = e.channel_count || 1;
    return `${e.platform}: ${channels} kênh × ${phaseSum} bài = ${channels * phaseSum}`;
  }

  // Every OTHER Hạng Mục mushes its brand rows into ONE combined package
  // line (brand '') when building — Social's VIEENT+ENVI, Community's 3
  // page brands, TikTok Channel's 8 sub-brands all become a single row
  // with a summed quantity, since the built package/magic link never
  // needs the brand breakdown. Ads is the one exception — since
  // handleSummarize now rolls it up per ad-platform brand (Facebook/
  // YouTube/TikTok/Spotify Ads), it keeps one group per summarized row,
  // i.e. one line per brand, on purpose.
  function groupSummarizedRows(rows) {
    const groups = {};
    rows.forEach((r) => {
      const categoryName = r.package_categories?.name || "";
      if (categoryName === "Ads") {
        const key = `${r.category_id}::${r.brand || ""}`;
        groups[key] = { key, categoryId: r.category_id, categoryName, isAds: true, brand: r.brand, totalPosts: r.total_posts, detailText: r.detail_text, totalMoney: r.total_money, metricQuantities: r.metric_quantities || null, rows: [r] };
      } else {
        const key = r.category_id;
        if (!groups[key]) groups[key] = { key, categoryId: r.category_id, categoryName, isAds: false, brand: "", totalPosts: 0, rows: [], brandColumnQuantities: {} };
        groups[key].totalPosts += r.total_posts || 0;
        groups[key].rows.push(r);
        // Round 120 — merge this rollup row's own per-brand
        // platform_quantities into the group's cumulative map, keyed
        // "brand::column" (r.brand is the REAL brand this one rollup row
        // belongs to, unlike the group's own `brand: ""`) — so a package
        // line built/synced from this group carries every brand's real
        // per-platform/per-subchannel numbers, not just the mushed total.
        // See syncPackageLine below and app/booking/page.js's bookedFor().
        if (r.platform_quantities) {
          Object.entries(r.platform_quantities).forEach(([col, qty]) => {
            groups[key].brandColumnQuantities[`${r.brand || ""}::${col}`] = qty;
          });
        }
      }
    });
    Object.values(groups).forEach((g) => {
      if (g.brandColumnQuantities && Object.keys(g.brandColumnQuantities).length === 0) g.brandColumnQuantities = null;
    });
    return Object.values(groups);
  }

  // The group matching whatever Hạng Mục/brand is currently selected in the
  // DSP grid. null until that Hạng Mục has been summarized at least once
  // (nothing to sync into a package yet).
  function currentGroup() {
    const groups = groupSummarizedRows(summarizedRows);
    if (isAds) return groups.find((g) => g.categoryId === selectedCategoryId && g.brand === adsBrand) || null;
    return groups.find((g) => g.categoryId === selectedCategoryId) || null;
  }

  // Round 453 — safety-net log for the Round 442 convergence bug (see
  // claude/round452-root-cause-442-sql-never-applied.md and
  // lib/auditLog.js's logPackageLineConvergence for the full reasoning).
  // Called right before syncPackageLine actually writes a new
  // quantity/unit_price for the active package's line on this
  // category/brand — checks every OTHER package already loaded on this
  // release (the `packages` state, fresh as of the last load) for a line
  // on the SAME category/brand that already has that exact
  // quantity+unit_price. If one matches, logs what THIS package's own
  // number was right before the write (not after — the whole point is
  // capturing the last distinct value), plus which sibling package it now
  // numerically matches. Fire-and-forget, never blocks the real write.
  function checkPackageLineConvergence({ categoryId, brand, existing, newQuantity, newUnitPrice }) {
    if (newQuantity == null || !release) return;
    const key = (b) => b || "";
    const sibling = packages.find((p) => {
      if (p.id === activePackage.id) return false;
      const line = (p.media_booking_package_lines || []).find(
        (l) => l.category_id === categoryId && key(l.brand) === key(brand)
      );
      return !!line && line.quantity === newQuantity && (line.unit_price ?? null) === (newUnitPrice ?? null);
    });
    if (!sibling) return;
    logPackageLineConvergence({
      actor: profile?.id,
      releaseId: release.id,
      packageId: activePackage.id,
      packageName: activePackage.name,
      categoryId,
      brand,
      lineId: existing?.id ?? null,
      beforeQuantity: existing?.quantity ?? null,
      beforeUnitPrice: existing?.unit_price ?? null,
      afterQuantity: newQuantity,
      afterUnitPrice: newUnitPrice,
      matchedPackageId: sibling.id,
      matchedPackageName: sibling.name,
    });
  }

  // Round 464 — audit trail for package line writes (see
  // lib/auditLog.js's logPackageLineChange). Fire-and-forget; `source` names
  // the code path. before = the line as it stood, afterPatch = what was written.
  function auditLineWrite(source, line, afterPatch, pkg = activePackage) {
    if (!release || !pkg) return;
    const pick = (o) => ({ quantity: o?.quantity ?? null, amount: o?.amount ?? null, unit_price: o?.unit_price ?? null });
    logPackageLineChange({
      actor: profile?.id, releaseId: release.id, packageId: pkg.id, packageName: pkg.name,
      lineId: line?.id ?? null, source,
      before: line ? pick(line) : null,
      after: pick({ ...(line || {}), ...afterPatch }),
    });
  }

  // Round 54 — item A.3: Summarize now syncs straight into whichever
  // package tab is active, instead of requiring a separate "Add to
  // Package" click. If there's no active package yet (nobody's clicked
  // "Create Package" for this release), this is a no-op — Summarize just
  // records the rollup in media_booking_package_categories as before, and
  // nothing gets added anywhere until a package actually exists.
  //
  // Upserts rather than always inserting: re-Summarizing the same Hạng
  // Mục/brand after editing numbers updates the existing line's
  // quantity/detail/amount in place rather than creating a duplicate.
  // Đơn Giá is only ever SET on first insert (from the configured
  // default) — an update never touches unit_price, so re-Summarizing
  // can't clobber an edit someone already made in the building panel.
  async function syncPackageLine(group) {
    if (!activePackage || !group) return;
    // Round 429 — dedupeLinesFor instead of the plain lineFor lookup;
    // see that function's comment above for why. Collapses any
    // duplicate line for this (category, brand) down to one survivor
    // BEFORE the patch below is computed/applied, so the fresh numbers
    // always land on a single, now-correct row.
    const existing = await dedupeLinesFor(group.categoryId, group.brand);
    if (group.isAds) {
      // Ads mushes into one line PER BRAND with a pre-computed Chi Tiết +
      // Thành Tiền straight from Summarize's per-brand pricing — no unit,
      // and (for most brands) no single meaningful quantity, since e.g.
      // Facebook Ads sums 3 different metrics (Lượt tiếp cận + Lượt
      // tương tác + Lượt truy cập) into one lump amount that doesn't map
      // to any single number.
      //
      // Round 77 fix — YouTube Ads is the one Ads brand with exactly one
      // possible metric (ADS_METRICS["YouTube Ads"] = ["Thruplay
      // (Views)"] — same fact syncYoutubeAdsLine's comment already notes),
      // so group.totalPosts IS a real, single, unambiguous quantity for
      // it — unlike every other Ads brand. This branch used to always
      // write quantity: null regardless of brand (and handleSummarize
      // didn't even pass totalPosts through to get here), so the booking
      // board's bookedFor() — which reads l.quantity — always summed to 0
      // for a freshly-Summarized YouTube Ads line, even though the
      // package popup's Chi Tiết text ("SL 5000 Thruplay (Views)")
      // showed the real number right there. The number was only ever
      // written to the DB's quantity column later, if someone happened to
      // also edit the dedicated quantity field in the right panel
      // (syncYoutubeAdsLine) — otherwise it silently stayed null/0
      // forever. Writing it here too closes that gap at the source.
      const isYoutubeAds = group.brand === "YouTube Ads";
      const qty = isYoutubeAds ? group.totalPosts ?? null : null;
      // Round 114 — the real per-metric quantities (e.g. { "HPTO": 10,
      // "In-Stream Audio": 5 }), computed in handleSummarize just above
      // from each row's own count_posts. Persisted for every Ads brand
      // (including YouTube Ads, for consistency, even though its single
      // metric is already covered by `quantity`) — this is what lets the
      // Booking Board show a real target per subchannel column instead of
      // always reading "—" for Facebook/TikTok/Spotify Ads. See
      // app/booking/page.js's bookedFor().
      const metricQuantities = Object.keys(group.metricQuantities || {}).length > 0 ? group.metricQuantities : null;
      if (existing) {
        // Round 78 — item 2: Chi Tiết is a freely-editable field for every
        // OTHER Ads brand, so re-Summarize only recomputes the objective
        // numbers (quantity/amount) and leaves whatever's already typed
        // there alone — same "never clobber a manual edit" rule Đơn Giá
        // already gets on every other Hạng Mục.
        //
        // Round 103 — reverted for YouTube Ads specifically, per explicit
        // request: Số Lượng and Chi Tiết go back to being computed/fixed,
        // not freely editable (see PackagesPanel's row rendering below,
        // which now shows both read-only for this one brand). So unlike
        // every other Ads brand, YouTube Ads's Chi Tiết IS recomputed here
        // on every re-Summarize too — always the fixed MCN text, never a
        // stale manual edit left over from before this revert.
        // Round 116 — same null-unit_price-stuck-forever bug as the
        // non-Ads branch below (see its comment), applied here too since
        // YouTube Ads is the one Ads brand that actually keeps a real,
        // editable per-line Đơn Giá (every other Ads brand's Đơn Giá cell
        // is read-only, computed straight from Thành Tiền — see
        // PackagesPanel's row rendering). Only backfills when currently
        // null; a real (including manually-edited) price is never touched.
        const backfillYoutubeUnitPrice = existing.unit_price == null
          ? (qty ? Math.round((group.totalMoney ?? 0) / qty) : (release?.package_locked ? null : priceDefaultsRef.current.ads["YouTube Ads"]?.["Thruplay (Views)"] ?? null))
          : null;
        const patch = isYoutubeAds
          ? { quantity: qty, amount: group.totalMoney ?? null, detail: YOUTUBE_ADS_DEFAULT_DETAIL, metric_quantities: metricQuantities, ...(backfillYoutubeUnitPrice != null ? { unit_price: backfillYoutubeUnitPrice } : {}) }
          : { quantity: qty, amount: group.totalMoney ?? null, metric_quantities: metricQuantities };
        // Round 453 — YouTube Ads is the one Ads brand with a real single
        // quantity (see the comment above), so it's the only Ads branch
        // worth checking for convergence against a sibling package.
        if (isYoutubeAds) {
          checkPackageLineConvergence({
            categoryId: group.categoryId, brand: group.brand, existing,
            newQuantity: qty, newUnitPrice: patch.unit_price !== undefined ? patch.unit_price : existing.unit_price,
          });
        }
        auditLineWrite("summarize", existing, patch);
        await supabase.from("media_booking_package_lines").update(patch).eq("id", existing.id);
        setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => (l.id === existing.id ? { ...l, ...patch } : l)) })));
      } else {
        // Round 78 — item 1: YouTube Ads lines also seed a default Đơn Giá
        // on first insert instead of staying blank — computed as this
        // Summarize's actual price-per-unit (totalMoney / totalPosts, i.e.
        // exactly what was entered on the left grid for its one metric),
        // falling back to the configured default only if that can't be
        // computed. Every other Ads brand keeps unit_price null — they
        // mush multiple metrics into one lump amount with no single
        // per-unit price to show. Đơn Giá stays freely editable afterward
        // (see PackagesPanel). Item 3 / Round 103 — YouTube Ads's Chi Tiết
        // is always this same fixed MCN text, both on first insert and on
        // every re-Summarize (see the `existing` branch above) — no longer
        // freely editable for this one brand, unlike every other Ads
        // brand's Chi Tiết.
        const unitPrice = isYoutubeAds
          ? (qty ? Math.round((group.totalMoney ?? 0) / qty) : priceDefaultsRef.current.ads["YouTube Ads"]?.["Thruplay (Views)"] ?? null)
          : null;
        const detail = isYoutubeAds ? YOUTUBE_ADS_DEFAULT_DETAIL : (group.detailText || null);
        const insertPayload = {
          package_id: activePackage.id, category_id: group.categoryId, brand: group.brand,
          unit: null, quantity: qty, detail, unit_price: unitPrice, amount: group.totalMoney ?? null,
          metric_quantities: metricQuantities,
          sort_order: (activePackage.media_booking_package_lines || []).length,
        };
        if (isYoutubeAds) {
          checkPackageLineConvergence({
            categoryId: group.categoryId, brand: group.brand, existing: null,
            newQuantity: qty, newUnitPrice: unitPrice,
          });
        }
        const { data: line } = await supabase.from("media_booking_package_lines").insert(insertPayload).select().single();
        if (line) setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: [...(p.media_booking_package_lines || []), line] })));
      }
      return;
    }
    const categoryName = group.categoryName;
    if (existing) {
      // Round 116 — Đơn Giá used to be set ONLY on a line's first insert
      // (see the `else` branch below) and never touched again on
      // re-Summarize, on purpose — so a manual edit to Đơn Giá survives
      // re-Summarizing (see the comment on the Ads branch above, same
      // rule). But that also meant a line whose Đơn Giá came back null at
      // FIRST-insert time (Config → Media Booking Pricing had no default
      // configured yet for this category, or the key didn't match) stayed
      // null forever afterward — every later re-Summarize left it alone,
      // even once a real default got configured in Config. That's exactly
      // the reported symptom: "the default number was set, not Null" (in
      // Config, now) "but Đơn Giá usually went blank" (on an OLDER line,
      // synced before that default existed). Backfilling ONLY when it's
      // currently null (never overwriting a real, possibly manually-typed
      // price) keeps the "never clobber a manual edit" guarantee while
      // letting a genuinely-never-set price pick up a default once one
      // becomes available.
      // Round 524 — a locked release keeps blank prices blank: its package is
      // frozen, so a re-Summarize must not pull today's Config default in.
      const backfillUnitPrice = existing.unit_price == null ? (release?.package_locked ? null : (priceDefaultsRef.current.categories[categoryName] ?? null)) : existing.unit_price;
      // Round 120 — persist the cumulative per-brand column breakdown on
      // every re-Summarize too, same "recompute in full from the latest
      // rollup rows" treatment quantity/amount already get — see
      // groupSummarizedRows' brandColumnQuantities.
      // Round 464 — hand-edit guard. Quantity here is rebuilt from the DSP
      // grid, so a number typed straight into the line is thrown away by the
      // next Summarize (this is how a corrected "2 năm" package kept
      // reverting). `summarizedRows` is the state from BEFORE this Summarize
      // upserted its new rollup, so its total is what the grid last said. If
      // the line no longer matches that, someone changed the line by hand —
      // ask before replacing it.
      const prevGroup = groupSummarizedRows(summarizedRows).find((g) => g.categoryId === group.categoryId);
      const prevGridTotal = prevGroup ? prevGroup.totalPosts : null;
      // Round 510 — a line that is hand-set or restored from a backup
      // (manual_lock) is only replaced after an explicit OK, and the check
      // covers the per-column Cells too, not just the total.
      const cellsJson = (o) => JSON.stringify(Object.keys(o || {}).sort().map((k) => [k, o[k]]));
      let unlockAfterOverwrite = false;
      if (existing.manual_lock) {
        const totalDiffers = group.totalPosts !== existing.quantity;
        const cellsDiffer = cellsJson(existing.brand_column_quantities) !== cellsJson(group.brandColumnQuantities);
        if (totalDiffers || cellsDiffer) {
          const proceedLocked = window.confirm(
            `"${categoryName}" is LOCKED on this tier (typed by hand or restored from a backup).\n\n` +
            `On the line now: total ${existing.quantity}.\nFrom this tier's DSP grid: total ${group.totalPosts}${cellsDiffer ? " (the per-column numbers differ too)" : ""}.\n\n` +
            `OK = replace the line with the grid numbers and unlock it.\nCancel = keep the line as it is.`
          );
          if (!proceedLocked) return;
          unlockAfterOverwrite = true;
        } else {
          unlockAfterOverwrite = true; // grid already agrees with the line — lock no longer needed
        }
      }
      if (!existing.manual_lock && existing.quantity != null && prevGridTotal != null && existing.quantity !== prevGridTotal && group.totalPosts !== existing.quantity) {
        const proceed = window.confirm(
          `"${categoryName}" is ${existing.quantity} on this line, but the DSP grid says ${group.totalPosts}.\n\n` +
          `The line was changed by hand. Summarize will replace it with ${group.totalPosts}, and the next Summarize will do the same again.\n\n` +
          `OK = replace the line with ${group.totalPosts}.\nCancel = keep ${existing.quantity} (then fix the DSP grid so it matches, and Summarize again).`
        );
        if (!proceed) return;
      }
      const patch = { quantity: group.totalPosts, brand_column_quantities: group.brandColumnQuantities ?? null, ...(existing.unit_price == null && backfillUnitPrice != null ? { unit_price: backfillUnitPrice } : {}), ...(unlockAfterOverwrite ? { manual_lock: false } : {}) };
      const amount = computeLineAmount({ ...existing, ...patch });
      const fullPatch = { ...patch, amount };
      // Round 453 — match on the line's own STORED brand (often "" for
      // these mushed-per-category lines — see insertPayload below), not
      // group.brand, so this actually finds sibling packages' real rows
      // instead of silently never matching.
      checkPackageLineConvergence({
        categoryId: group.categoryId, brand: existing.brand, existing,
        newQuantity: fullPatch.quantity, newUnitPrice: fullPatch.unit_price !== undefined ? fullPatch.unit_price : existing.unit_price,
      });
      auditLineWrite("summarize", existing, fullPatch);
      await supabase.from("media_booking_package_lines").update(fullPatch).eq("id", existing.id);
      setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => (l.id === existing.id ? { ...l, ...fullPatch } : l)) })));
    } else {
      const unitPrice = priceDefaultsRef.current.categories[categoryName] ?? null;
      const insertPayload = {
        package_id: activePackage.id, category_id: group.categoryId, brand: "",
        unit: referenceDetailFor(referenceTiers, categoryName)?.unit || "Bài Đăng",
        quantity: group.totalPosts, detail: referenceDetailFor(referenceTiers, categoryName)?.detail || null,
        unit_price: unitPrice, amount: unitPrice != null ? unitPrice * (group.totalPosts || 0) : null,
        brand_column_quantities: group.brandColumnQuantities ?? null,
        sort_order: (activePackage.media_booking_package_lines || []).length,
      };
      checkPackageLineConvergence({
        categoryId: group.categoryId, brand: insertPayload.brand, existing: null,
        newQuantity: insertPayload.quantity, newUnitPrice: insertPayload.unit_price,
      });
      const { data: line } = await supabase.from("media_booking_package_lines").insert(insertPayload).select().single();
      if (line) setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: [...(p.media_booking_package_lines || []), line] })));
    }
  }

  // Generic field-level line editor — writes to DB the moment a value
  // changes. Recomputes and persists Thành Tiền alongside every write since
  // it's always derived, never typed directly.
  async function updateLine(line, patch) {
    const merged = { ...line, ...patch };
    const cat = categories.find((c) => c.id === line.category_id);
    // Ads lines are mushed and pre-priced at Summarize time (amount comes
    // from media_booking_package_categories.total_money) — they never carry
    // a unit_price here, so the generic computeLineAmount() would always
    // null the amount out the moment someone edits Chi Tiết. Skip recompute
    // for Ads and just keep whatever amount the line already has.
    const isAdsLine = cat?.name === "Ads";
    const amount = isAdsLine ? line.amount : computeLineAmount(merged);
    // Round 510 — typing a total straight into the line marks it LOCKED
    // (manual_lock), so Resync never rebuilds it from the tier's grid copy and
    // Summarize asks before replacing it. Falls back to a plain write if the
    // manual_lock column doesn't exist yet (add-round510 SQL not run).
    const fullPatch = { ...patch, amount, ...(patch.quantity !== undefined ? { manual_lock: true } : {}) };
    // Round 453 — this is the OTHER way a line's quantity/unit_price can
    // change (manual edit in the "Already in X — edit directly" box, not
    // just Summarize) — check it here too, same reasoning as
    // syncPackageLine's checkPackageLineConvergence calls.
    if (patch.quantity !== undefined || patch.unit_price !== undefined) {
      checkPackageLineConvergence({
        categoryId: line.category_id, brand: line.brand, existing: line,
        newQuantity: merged.quantity, newUnitPrice: merged.unit_price,
      });
    }
    auditLineWrite("edit", line, fullPatch);
    let writePatch = fullPatch;
    const { error: writeErr } = await supabase.from("media_booking_package_lines").update(fullPatch).eq("id", line.id);
    if (writeErr && "manual_lock" in fullPatch) {
      const { manual_lock: _ignored, ...withoutLock } = fullPatch;
      writePatch = withoutLock;
      await supabase.from("media_booking_package_lines").update(withoutLock).eq("id", line.id);
    }
    setPackages((prev) => prev.map((p) => (p.id !== activePackageId ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => (l.id === line.id ? { ...l, ...writePatch } : l)) })));
  }

  // Round 65 — item 2: YouTube Ads is the one Ads brand with exactly one
  // possible metric ("Thruplay (Views)" — see ADS_METRICS), so unlike
  // every other Ads brand (which can have several metric rows mushed into
  // one lump amount, never individually editable from the right panel),
  // its package line can safely be treated as a direct 1:1 mirror of its
  // single underlying media_booking_content_entries row. This edits BOTH
  // sides — the entry (so the left DSP grid stays correct too) and the
  // package line/rollup — instead of only patching the line like
  // updateLine() does for every other Hạng Mục. Re-queries the entry fresh
  // rather than relying on `entries` state, since the right panel can be
  // open while the left grid is showing an entirely different Hạng Mục.
  // Round 103 — PackagesPanel only ever calls this with field="unit_price"
  // now (Số Lượng went back to view-only, summed on the left grid — see
  // that panel's row rendering); left generic since nothing else about the
  // sync itself changed.
  async function syncYoutubeAdsLine(line, field, value) {
    const adsCategoryId = line.category_id;
    // Round 442 — package-scoped: `line` is one specific package's own
    // media_booking_package_lines row (line.package_id), so its mirrored
    // content_entries row must be looked up/created under that SAME
    // package, not release-wide — otherwise this could read or create an
    // entry belonging to a different package's YouTube Ads bracket.
    const { data: existingEntry } = await supabase
      .from("media_booking_content_entries")
      .select("*")
      .eq("release_id", release.id)
      .eq("package_id", line.package_id)
      .eq("category_id", adsCategoryId)
      .eq("brand", "YouTube Ads")
      .order("sort_order")
      .limit(1)
      .maybeSingle();

    let entryAfter;
    if (existingEntry) {
      await supabase.from("media_booking_content_entries").update({ [field]: value }).eq("id", existingEntry.id);
      entryAfter = { ...existingEntry, [field]: value };
    } else {
      const insertPayload = {
        release_id: release.id, package_id: line.package_id, category_id: adsCategoryId, brand: "YouTube Ads", platform: "Thruplay (Views)",
        count_posts: field === "count_posts" ? value : 0,
        unit_price: field === "unit_price" ? value : priceDefaultsRef.current.ads["YouTube Ads"]?.["Thruplay (Views)"] ?? null,
        sort_order: 0,
      };
      const { data: inserted } = await supabase.from("media_booking_content_entries").insert(insertPayload).select().single();
      entryAfter = inserted;
    }
    if (!entryAfter) return;

    // Keep the left DSP grid's own `entries` state in sync too, if it
    // happens to already have this row loaded (i.e. Ads is the currently
    // selected Hạng Mục).
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === entryAfter.id);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = entryAfter;
      return next;
    });

    const totalMoney = (entryAfter.count_posts || 0) * (entryAfter.unit_price || 0);
    // Round 442 — package-scoped rollup, same reasoning as the entry lookup above.
    await supabase.from("media_booking_package_categories").upsert(
      { release_id: release.id, package_id: line.package_id, category_id: adsCategoryId, brand: "YouTube Ads", total_posts: entryAfter.count_posts || 0, total_money: totalMoney, skipped: false, updated_at: new Date().toISOString() },
      { onConflict: "release_id,package_id,category_id,brand" }
    );

    // Round 103 — Chi Tiết isn't touched here on purpose: it's always the
    // fixed MCN text now (YOUTUBE_ADS_DEFAULT_DETAIL), written by
    // syncPackageLine on Summarize — editing Đơn Giá here has nothing to do
    // with it, so it's left out of this patch entirely (same as before).
    const linePatch = { quantity: entryAfter.count_posts || 0, unit_price: entryAfter.unit_price ?? null, amount: totalMoney };
    // Round 453 — third write path for a YouTube Ads line's
    // quantity/unit_price (besides Summarize and the generic "edit
    // directly" box) — same convergence check as the other two.
    checkPackageLineConvergence({
      categoryId: adsCategoryId, brand: "YouTube Ads", existing: line,
      newQuantity: linePatch.quantity, newUnitPrice: linePatch.unit_price,
    });
    auditLineWrite("youtube_ads_edit", line, linePatch);
    await supabase.from("media_booking_package_lines").update(linePatch).eq("id", line.id);
    setPackages((prev) => prev.map((p) => (p.id !== activePackageId ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => (l.id === line.id ? { ...l, ...linePatch } : l)) })));
  }

  // "Convert to Package" — 2-way toggle, flips the Thành Tiền formula
  // between Đơn Giá × Tổng Số Bài Đăng and Đơn Giá × Số Gói. Free to flip
  // back anytime, writes immediately either way.
  function toggleLinePricing(line) {
    updateLine(line, { is_package_priced: !line.is_package_priced });
  }

  // Round 68 — item 2b: Recording Studio used to be a PREBUILT_ADDONS line
  // added to one specific package (see the now-removed "Recording Studio"
  // entry above). Per explicit correction, it's picked per PRODUCT (this
  // release), not per package — an artist offered "Độc Quyền 5 năm" or
  // "Chỉ Phát Hành" should see it on the magic link the same either way if
  // it was included, which a package-specific line can't do. Lives on
  // releases.recording_studio_included (round 68 migration) instead —
  // this just flips it, no package/line involved at all.
  async function toggleRecordingStudio() {
    if (!release) return;
    const next = !release.recording_studio_included;
    setRelease((r) => ({ ...r, recording_studio_included: next }));
    await supabase.from("releases").update({ recording_studio_included: next }).eq("id", release.id);
  }

  // Round 453 followup — per-package exception for the ĐIỀU KIỆN CAM KẾT
  // text, stopgap until the feedback-route rework. `text` null/empty clears
  // the override (falls back to the global contract_type_packages.terms_text
  // again on the pick-package page); a real string pins this one package to
  // exactly that text regardless of what Config → Package Terms says for its
  // tier. Same idiom as toggleRecordingStudio/saveYoutubeAdsField above —
  // immediate local update + immediate save, no separate dirty-state.
  async function saveTermsOverride(pkg, text) {
    if (!pkg) return;
    const value = text && text.trim() ? text : null;
    setPackages((prev) => prev.map((p) => (p.id === pkg.id ? { ...p, terms_text_override: value } : p)));
    await supabase.from("media_booking_packages").update({ terms_text_override: value }).eq("id", pkg.id);
  }

  // Round 93 — the AR team's YouTube URL + Booking request fields, same
  // pair of columns as the release detail page's Có Trong Net YouTube
  // panel and the Booking Board's YouTube Ads column popup. Immediate save
  // straight to the release, same idiom as toggleRecordingStudio above.
  async function saveYoutubeAdsField(field, value) {
    if (!release) return;
    setRelease((r) => ({ ...r, [field]: value }));
    await supabase.from("releases").update({ [field]: value }).eq("id", release.id);
  }

  async function addPrebuiltLine(addon) {
    if (!activePackage) return;
    // Round 152 — seed with the configured default price (Config → Media
    // Booking Pricing) instead of always leaving Đơn Giá blank. Same
    // priceDefaultsRef pattern already used for category/Ads rows
    // elsewhere in this file — `?? null` so an addon with no configured
    // default (the other 3 PREBUILT_ADDONS, for now) keeps the old
    // blank-and-type-it-in behavior.
    const defaultAmount = priceDefaultsRef.current.addons?.[addon.name] ?? null;
    const { data: line } = await supabase
      .from("media_booking_package_lines")
      .insert({
        package_id: activePackage.id, category_id: null, platform: addon.name, brand: "",
        unit: addon.unit, quantity: 1, detail: addon.detail, amount: defaultAmount,
        sort_order: (activePackage.media_booking_package_lines || []).length,
      })
      .select()
      .single();
    if (line) setPackages((prev) => prev.map((p) => (p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: [...(p.media_booking_package_lines || []), line] })));
  }

  async function deleteLine(line) {
    auditLineWrite("delete_line", line, { quantity: null, amount: null, unit_price: null });
    await supabase.from("media_booking_package_lines").delete().eq("id", line.id);
    setPackages((prev) => prev.map((p) => (p.id !== activePackageId ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.filter((l) => l.id !== line.id) })));
  }

  // Round 54 — item A.4: drag-to-reorder Hạng Mục rows in the Packages
  // panel. Takes the FULL line array already in its new order (the caller —
  // PackagesPanel's drag handlers — does the array move) and just persists
  // fresh 0..n-1 sort_order values against that order.
  async function reorderLines(orderedLines) {
    setPackages((prev) => prev.map((p) => (p.id !== activePackageId ? p : { ...p, media_booking_package_lines: orderedLines.map((l, i) => ({ ...l, sort_order: i })) })));
    await Promise.all(orderedLines.map((l, i) => supabase.from("media_booking_package_lines").update({ sort_order: i }).eq("id", l.id)));
  }

  async function handleGenerateLink() {
    if (!release) return;
    setGeneratingLink(true);
    const { data, error } = await supabase.from("magic_links").insert({ release_id: release.id }).select("token").single();
    setGeneratingLink(false);
    if (!error && data) {
      const url = `${window.location.origin}/pick-package/${data.token}`;
      // "Link Media Report" on the URL tab is no longer hand-typed — it's
      // just wherever the release's magic link points, so keep it in sync
      // the moment a link is generated.
      await supabase.from("releases").update({ link_media_report: url }).eq("id", release.id);
      setMagicLinkUrl(url);
    }
  }

  const hasSavedPackage = packages.length > 0;

  // Round 141 — "for now", per explicit request: only Marketing admin+
  // (plus dev) can open the actual package builder. Everyone else still
  // sees the ticket list/status/counts (unaffected by this) — just not
  // this popup's contents. See canEditMediaBookingTicket in
  // lib/permissions.js for the exact rule.
  if (!canEdit) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 0 : 20 }} onClick={onClose}>
        <div
          style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, maxWidth: 420, width: "100%", padding: 24 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={styles.emptyState}>Not available for your role.</div>
          <button className={styles.btnSecondary} style={{ marginTop: 16 }} onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  const shownTiktokTotals = isTikTokChannel ? tiktokDisplayTotals() : tiktokBrandTotals;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 0 : 20 }} onClick={onClose}>
      <div
        style={{
          background: "var(--bg)",
          border: isMobile ? "none" : "1px solid var(--border-strong)",
          borderRadius: isMobile ? 0 : 10,
          maxWidth: isMobile ? "100vw" : showBuildPopup ? 1600 : 900,
          width: "100%",
          height: isMobile ? "100vh" : undefined,
          maxHeight: isMobile ? "100vh" : "88vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {loading ? (
          <div className={styles.emptyState} style={{ padding: 24 }}>Loading…</div>
        ) : (
          <>
            {/* Round 87 — mobile tab switcher, only rendered once there's
                actually a Package panel to switch to (showBuildPopup) and
                only on mobile — desktop never sees this, both panels just
                show side by side as before. */}
            {isMobile && showBuildPopup && (
              <div style={{ display: "flex", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
                {[["data", "Data Entry"], ["package", "Package"]].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setMobileTab(key)}
                    style={{
                      flex: 1, padding: "12px 0", fontSize: 13, fontWeight: 700, cursor: "pointer",
                      border: "none", borderBottom: mobileTab === key ? "2px solid var(--accent)" : "2px solid transparent",
                      background: "transparent", color: mobileTab === key ? "var(--accent-soft)" : "var(--text-faint)",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: "flex", flex: 1, overflow: "hidden", flexDirection: isMobile ? "column" : "row" }}>
              {(!isMobile || !showBuildPopup || mobileTab === "data") && (
              <>
              {/* LEFT — Hạng Mục picker. Narrowed a bit (was 190) when the
                  Packages panel is open, to give that panel more room. */}
              <div style={{ width: isMobile ? "100%" : showBuildPopup ? 160 : 190, borderRight: isMobile ? "none" : "1px solid var(--border)", borderBottom: isMobile ? "1px solid var(--border)" : "none", flexShrink: 0, padding: 16, overflowY: "auto" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 10 }}>Hạng Mục</div>
                {categories.map((c) => {
                  const done = summarizedCategoryIds.has(c.id);
                  const skipped = skippedCategoryIds.has(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCategoryId(c.id)}
                      style={{
                        display: "block", width: "100%", textAlign: "left", padding: "8px 10px", fontSize: 13, fontWeight: 700, borderRadius: 6, marginBottom: 4, cursor: "pointer",
                        border: selectedCategoryId === c.id ? "1px solid var(--accent)" : "1px solid transparent",
                        background: selectedCategoryId === c.id ? "rgba(255,107,26,0.1)" : "transparent",
                        color: selectedCategoryId === c.id ? "var(--accent-soft)" : "var(--text)",
                      }}
                    >
                      {c.name} {done && <span style={{ color: skipped ? "var(--text-faint)" : "var(--success-fg)" }}>●</span>}{skipped && <span style={{ fontSize: 9, color: "var(--text-faint)", marginLeft: 4 }}>SKIPPED</span>}
                    </button>
                  );
                })}
                {isSocial && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 }}>Brand</div>
                    <div style={{ display: "flex", gap: 4 }}>
                      {BRANDS.map((b) => (
                        <button key={b} onClick={() => setBrand(b)} style={{ flex: 1, padding: "6px 0", fontSize: 12, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: brand === b ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: brand === b ? "rgba(255,107,26,0.1)" : "transparent", color: brand === b ? "var(--accent-soft)" : "var(--text)" }}>
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {isCommunity && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 }}>Brand</div>
                    <div style={{ display: "grid", gap: 4 }}>
                      {COMMUNITY_BRANDS.map((b) => (
                        <button
                          key={b}
                          onClick={() => setCommunityBrand(b)}
                          style={{ textAlign: "left", padding: "6px 8px", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: communityBrand === b ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: communityBrand === b ? "rgba(255,107,26,0.1)" : "transparent", color: communityBrand === b ? "var(--accent-soft)" : "var(--text)" }}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {isAds && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 }}>Ad Platform</div>
                    <div style={{ display: "grid", gap: 4 }}>
                      {ADS_BRANDS.map((b) => {
                        const brandEntryCount = entries.filter((e) => e.brand === b).length;
                        return (
                          <button
                            key={b}
                            onClick={() => setAdsBrand(b)}
                            style={{
                              textAlign: "left", padding: "6px 8px", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer",
                              border: adsBrand === b ? `1px solid ${ADS_BRAND_COLORS[b]}` : "1px solid var(--border-strong)",
                              background: adsBrand === b ? ADS_BRAND_COLORS[b] : "transparent",
                              color: adsBrand === b ? "#fff" : "var(--text)",
                            }}
                          >
                            {b} {brandEntryCount > 0 && <span style={{ opacity: 0.8 }}>({brandEntryCount})</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {isTikTokChannel && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 }}>Group</div>
                    <div style={{ display: "flex", gap: 4, marginBottom: 14 }}>
                      {Object.keys(TIKTOK_GROUPS).map((g) => (
                        <button
                          key={g}
                          onClick={() => { setTiktokGroup(g); setTiktokBrand(TIKTOK_GROUPS[g][0]); }}
                          style={{ flex: 1, padding: "6px 0", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: tiktokGroup === g ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: tiktokGroup === g ? "rgba(255,107,26,0.1)" : "transparent", color: tiktokGroup === g ? "var(--accent-soft)" : "var(--text)" }}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 }}>Brand</div>
                    <div style={{ display: "grid", gap: 4 }}>
                      {TIKTOK_GROUPS[tiktokGroup].map((b) => (
                        <button
                          key={b}
                          onClick={() => setTiktokBrand(b)}
                          style={{ textAlign: "left", padding: "6px 8px", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: tiktokBrand === b ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: tiktokBrand === b ? "rgba(255,107,26,0.1)" : "transparent", color: tiktokBrand === b ? "var(--accent-soft)" : "var(--text)" }}
                        >
                          {b} {shownTiktokTotals[b] > 0 && <span style={{ color: "var(--success-fg)" }}>●</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT — DSP grid */}
              <div style={{ flex: 1, padding: 20, overflowY: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                  <div>
                    <div className={styles.eyebrow}>// Package Builder</div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{release?.title || ticket.data?.releaseId}</h2>
                    <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{release?.main_artist} · {selectedCategory?.name}{isSocial ? ` — ${brand}` : ""}{isCommunity ? ` — ${communityBrand}` : ""}{isTikTokChannel ? ` — ${tiktokBrand}` : ""}{isAds ? ` — ${adsBrand}` : ""}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {/* Round 79 — "Clone from another product": copy another
                        release's manual-input numbers + built package(s) in
                        wholesale, then refine from there instead of typing
                        every row from scratch. */}
                    <button className={styles.btnSecondary} onClick={() => setShowClonePopup(true)}>
                      Clone from another product
                    </button>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-faint)", fontSize: 20, cursor: "pointer" }}>✕</button>
                  </div>
                </div>

                {/* Round 442 — the DSP grid is now package-scoped
                    (media_booking_content_entries.package_id), so there's
                    nowhere to save a row until a package exists and is
                    active. Guards addRow/handleSummarize/handleSkip too. */}
                {!activePackage ? (
                  <div className={styles.emptyState}>
                    Create a package first — the grid saves into whichever package is active.
                    {/* Round 464 — this used to point at the Package panel, but
                        that panel's only way in ("Build Package") stayed
                        disabled until every Hạng Mục was Summarized, and
                        Summarize needs a package: a release with zero
                        packages was stuck with no way forward. */}
                    <div style={{ marginTop: 12 }}>
                      <button className={styles.btnPrimary} onClick={() => { setShowBuildPopup(true); setNamePopup("create"); }}>
                        Create package
                      </button>
                    </div>
                  </div>
                ) : (
                <>
                {!isAds && (
                  <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
                    {rowOptions.map((p) => <button key={p} className={styles.btnSmall} onClick={() => addRow(p)}>+ {p}</button>)}
                  </div>
                )}

                {isAds ? (
                  // Ads keeps its own metric list + Đơn Giá-at-entry-level
                  // shape, but now shows only the ad-platform group picked
                  // in the left "Ad Platform" bracket (same single-active-
                  // brand pattern as Social/Community/TikTok Channel)
                  // instead of stacking all 4 colored tables at once.
                  // Summarize still mushes ALL 4 groups' entries into one
                  // rollup regardless of which is on screen — this is
                  // purely a display change.
                  (() => {
                    const brandEntries = entries.filter((e) => e.brand === adsBrand);
                    return (
                      <div style={{ border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden", marginBottom: 14 }}>
                        <div style={{ background: ADS_BRAND_COLORS[adsBrand], color: "#fff", padding: "8px 12px", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
                          {adsBrand}
                        </div>
                        <div style={{ padding: 10, display: "flex", gap: 6, flexWrap: "wrap", borderBottom: brandEntries.length > 0 ? "1px solid var(--border)" : undefined }}>
                          {ADS_METRICS[adsBrand].map((metric) => (
                            <button key={metric} className={styles.btnSmall} onClick={() => addRow(metric, adsBrand)}>+ {metric}</button>
                          ))}
                        </div>
                        {brandEntries.length > 0 ? (
                          <table className={styles.table}>
                            <thead>
                              <tr><th></th><th>Số Lượng</th><th>Đơn Giá</th><th>Thành Tiền</th><th></th></tr>
                            </thead>
                            <tbody>
                              {brandEntries.map((entry) => (
                                <tr key={entry.id}>
                                  <td style={{ fontSize: 12, fontWeight: 700 }}>{entry.platform}</td>
                                  <td>
                                    <input
                                      type="number"
                                      className={styles.input}
                                      style={{ width: 80, padding: "4px 6px", fontSize: 12 }}
                                      defaultValue={entry.count_posts || 0}
                                      onBlur={(e) => updateEntryCount(entry, "count_posts", parseInt(e.target.value, 10) || 0)}
                                    />
                                  </td>
                                  <td>
                                    <ThousandInput
                                      className={styles.input}
                                      style={{ width: 90, padding: "4px 6px", fontSize: 12 }}
                                      value={entry.unit_price || 0}
                                      onCommit={(n) => updateEntryCount(entry, "unit_price", n ?? 0)}
                                    />
                                  </td>
                                  <td style={{ fontSize: 12, fontWeight: 700 }}>{fmtVnd((entry.count_posts || 0) * (entry.unit_price || 0))}</td>
                                  <td><button onClick={() => removeEntry(entry)} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" }}>✕</button></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div style={{ padding: 14, fontSize: 12, color: "var(--text-faint)" }}>No metrics added yet for {adsBrand}.</div>
                        )}
                      </div>
                    );
                  })()
                ) : entries.length === 0 ? (
                  <div className={styles.emptyState}>Pick a DSP above to add a row.</div>
                ) : isTikTokChannel ? (
                  <table className={styles.table} style={{ marginBottom: 14 }}>
                    <thead>
                      <tr>
                        <th rowSpan={2}>Kênh</th>
                        <th colSpan={2} style={{ textAlign: "center" }}>ĐỢT 1</th>
                        <th colSpan={2} style={{ textAlign: "center", borderLeft: "1px solid var(--border)" }}>
                          <button
                            onClick={() => setShowDot2Popup(true)}
                            style={{ background: "none", border: "none", color: "var(--accent-soft)", fontWeight: 700, fontSize: 11, cursor: "pointer", padding: 0, textTransform: "uppercase", letterSpacing: 0.5 }}
                            title="Set Creation cần đạt / Số Link Đã Trả Cần Đạt for Đợt 2"
                          >
                            ĐỢT 2 ⚙
                          </button>
                        </th>
                        {summary && <th rowSpan={2} style={{ borderLeft: "1px solid var(--border)" }}>Số Lượng Bài Đăng</th>}
                        <th rowSpan={2}></th>
                      </tr>
                      <tr>
                        <th style={{ fontSize: 10, fontWeight: 400 }}>Số Kênh</th>
                        <th style={{ fontSize: 10, fontWeight: 400 }}>Số Bài</th>
                        <th style={{ fontSize: 10, fontWeight: 400, borderLeft: "1px solid var(--border)" }}>Số Kênh</th>
                        <th style={{ fontSize: 10, fontWeight: 400 }}>Số Bài</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => {
                        const summaryRow = summary?.find((r) => r.id === entry.id);
                        return (
                          <tr key={entry.id}>
                            <td style={{ fontSize: 12, fontWeight: 700 }}>{entry.platform}</td>
                            <td>
                              <input
                                type="number"
                                className={styles.input}
                                style={{ width: 55, padding: "4px 6px", fontSize: 12 }}
                                defaultValue={entry.channel_count || 0}
                                onBlur={(e) => updateEntryCount(entry, "channel_count", parseInt(e.target.value, 10) || 0)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                className={styles.input}
                                style={{ width: 55, padding: "4px 6px", fontSize: 12 }}
                                defaultValue={entry.count_posts || 0}
                                onBlur={(e) => updateEntryCount(entry, "count_posts", parseInt(e.target.value, 10) || 0)}
                              />
                            </td>
                            <td style={{ borderLeft: "1px solid var(--border)" }}>
                              <input
                                type="number"
                                className={styles.input}
                                style={{ width: 55, padding: "4px 6px", fontSize: 12 }}
                                defaultValue={entry.channel_count_dot2 || 0}
                                onBlur={(e) => updateEntryCount(entry, "channel_count_dot2", parseInt(e.target.value, 10) || 0)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                className={styles.input}
                                style={{ width: 55, padding: "4px 6px", fontSize: 12 }}
                                defaultValue={entry.count_posts_dot2 || 0}
                                onBlur={(e) => updateEntryCount(entry, "count_posts_dot2", parseInt(e.target.value, 10) || 0)}
                              />
                            </td>
                            {summary && (
                              <td style={{ borderLeft: "1px solid var(--border)", fontWeight: 700 }}>{summaryRow?.totalPosts ?? 0}</td>
                            )}
                            <td><button onClick={() => removeEntry(entry)} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" }}>✕</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className={styles.table} style={{ marginBottom: 14 }}>
                    <thead>
                      <tr>
                        <th rowSpan={2}>DSP</th>
                        {isCommunity && <th rowSpan={2}>Số Kênh</th>}
                        {PHASE_GROUPS.map(([label, span], i) => <th key={label} colSpan={span} style={{ textAlign: "center", borderLeft: i > 0 ? "1px solid var(--border)" : undefined }}>{label}</th>)}
                        <th rowSpan={2}></th>
                      </tr>
                      <tr>{PHASES.map(([key, label]) => <th key={label} style={{ fontSize: 10, fontWeight: 400, borderLeft: PHASE_GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : undefined }}>{label}</th>)}</tr>
                    </thead>
                    <tbody>
                      {entries.map((entry) => (
                        <tr key={entry.id}>
                          <td style={{ fontSize: 12, fontWeight: 700 }}>{entry.platform}</td>
                          {isCommunity && (
                            <td>
                              <input
                                type="number"
                                className={styles.input}
                                style={{ width: 55, padding: "4px 6px", fontSize: 12 }}
                                defaultValue={entry.channel_count ?? 1}
                                onBlur={(e) => updateEntryCount(entry, "channel_count", parseInt(e.target.value, 10) || 0)}
                              />
                            </td>
                          )}
                          {PHASES.map(([key]) => (
                            <td key={key} style={{ borderLeft: PHASE_GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : undefined }}>
                              <input
                                type="number"
                                className={styles.input}
                                style={{ width: 55, padding: "4px 6px", fontSize: 12 }}
                                defaultValue={entry[key] || 0}
                                onBlur={(e) => updateEntryCount(entry, key, parseInt(e.target.value, 10) || 0)}
                              />
                            </td>
                          ))}
                          <td><button onClick={() => removeEntry(entry)} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" }}>✕</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {/* Round 140 — orange, per explicit request, same
                      styles.btnPrimary token (var(--accent) bg + already
                      theme-correct var(--accent-on) text — white on light
                      theme, dark on dark theme) the Build Package button
                      below already uses, so no new hardcoded colors. */}
                  <button className={styles.btnPrimary} onClick={() => handleSummarize()} disabled={entries.length === 0}>Summarize</button>
                  <button
                    className={styles.btnSecondary}
                    onClick={handleSkip}
                    disabled={entries.length > 0}
                    title={entries.length > 0 ? "Can't skip — this Hạng Mục already has rows" : "Mark as intentionally not applicable"}
                  >
                    Skip
                  </button>
                </div>
                </>
                )}

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {/* Round 54 — no separate "Add to Package"/"Remove" button
                      anymore: Summarize itself syncs straight into whichever
                      package tab is active (see syncPackageLine). This just
                      shows a quiet confirmation once that's happened, so
                      it's still obvious the numbers landed in the package. */}
                  {activePackage && (() => {
                    const group = currentGroup();
                    if (!group) return null;
                    const line = lineFor(group.categoryId, group.brand);
                    if (!line) return null;
                    return (
                      <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--success-fg)" }}>
                        ✓ In "{activePackage.name}"
                      </span>
                    );
                  })()}
                </div>

                {/* Round 141 — per explicit request: once the artist has
                    picked AND locked/confirmed a package on the magic
                    link (release.package_locked, with release.project_type
                    holding the name of the package they picked — see
                    app/pick-package/[token]/page.js's handleConfirm), warn
                    whoever is editing a package here whether THIS is the
                    one the artist actually locked in.
                    //
                    Round 266 — this used to only show once package_locked
                    was true, so before the artist ever confirmed anything
                    there was zero indication of whether the active tab was
                    even the package Booking Board reads from (it matches
                    on name === release.project_type regardless of
                    package_locked — see app/booking/page.js's
                    packageByRelease). That silent gap is exactly how
                    numbers could get Summarized into the wrong package tab
                    and never show up on the board. Now shown any time
                    release.project_type is set (i.e. some package has been
                    picked at all, locked-in or not), with wording that
                    says whether it's locked. */}
                {activePackage && release?.project_type && (() => {
                  const isChosenPackage = resolvePackageForRelease(release.project_type, packages)?.id === activePackage.id;
                  const label = isChosenPackage
                    ? release.package_locked
                      ? "This package has been chosen by artist, please be advised that changing the number will affect the promotion package url as well as the booking board."
                      : "This package matches the release's current package type — numbers here will show on the booking board."
                    : release.package_locked
                      ? "This package is not chosen by artist, editing will not affect booking board."
                      : "This package does not match the release's current package type — numbers here will NOT show on the booking board.";
                  return (
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        padding: "8px 12px",
                        borderRadius: 6,
                        background: isChosenPackage ? "var(--warn-bg)" : "var(--bg-hover)",
                        color: isChosenPackage ? "var(--warn-fg)" : "var(--text-faint)",
                        border: `1px solid ${isChosenPackage ? "var(--warn-fg)" : "var(--border)"}`,
                      }}
                    >
                      {label}
                    </div>
                  );
                })()}

                {/* Round 87 (booking ticket item 4) — the left grid used to
                    show nothing about what's already sitting in the active
                    package for this Hạng Mục, so fixing an OLD package
                    meant first figuring out (or reconstructing) what its
                    numbers were before touching anything here. This reads
                    the active package's own line for the current category/
                    brand directly — updates immediately when the package
                    tab (right panel) is switched.
                    Round 87 follow-up 5 — the underlying entries are still
                    the one shared release-wide pool (not stored per
                    package, and Summarize's totals can't be un-mixed back
                    into the individual per-platform rows that made them
                    up), so pre-loading the grid's own rows from an old
                    package is still not possible without a real schema
                    change (a per-package entry history table) — flagged
                    again below for your call. What CAN be done without
                    that: this banner is no longer read-only. Số Lượng/Đơn
                    Giá/Chi Tiết now write straight to the package line
                    (same updateLine() the Packages panel's own line editor
                    uses) the moment you blur out of the field — so fixing
                    an old package's numbers no longer requires first
                    rebuilding the grid's entries to match and re-
                    Summarizing; you can just correct the number right
                    here, next to the grid you're comparing it against,
                    without leaving this tab. Summarize (above) still
                    overwrites these fields wholesale if clicked, same as
                    before — this is an alternate, narrower way to fix just
                    this one line without touching the grid at all. */}
                {activePackage && (() => {
                  const group = currentGroup();
                  if (!group) return null;
                  const line = lineFor(group.categoryId, group.brand);
                  if (!line) return null;
                  const isAdsLine = group.isAds;
                  // Round 103 — YouTube Ads is the only Ads brand whose
                  // combined line's Số Lượng is a real, single, per-metric
                  // number (see bookedFor's comment in app/booking/page.js
                  // for the full "why" — every other Ads brand mushes
                  // several metrics into one lump with no per-metric
                  // number). This banner used to let Số Lượng be typed onto
                  // ANY Ads line with no guard at all, which is exactly how
                  // a Facebook/TikTok/Spotify Ads line could end up with a
                  // real-looking quantity that then got shown, wrongly,
                  // under every one of that brand's metric columns on the
                  // Booking Board. Locked here the same way PackagesPanel's
                  // main table already treats those brands (view-only,
                  // "not a real per-metric field") — and while at it, both
                  // Số Lượng and Chi Tiết are locked for YouTube Ads too,
                  // matching that same table's Round 103 revert (auto-
                  // summed / fixed text, not freely typed).
                  const isYoutubeAdsLine = isAdsLine && group.brand === "YouTube Ads";
                  const isOtherAdsLine = isAdsLine && !isYoutubeAdsLine;
                  return (
                    <div style={{ marginTop: 10, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 6 }}>
                        Already in "{activePackage.name}" — edit directly, or Summarize above to overwrite from the grid
                      </div>
                      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
                        <label style={{ fontSize: 11, color: "var(--text-faint)" }}>
                          Số Lượng
                          {isYoutubeAdsLine ? (
                            <div style={{ padding: "4px 8px", fontSize: 12, marginTop: 2 }}>{line.quantity ?? 0} thruplay</div>
                          ) : isOtherAdsLine ? (
                            // Round 114 — this used to be a flat "— (per-
                            // entry on the grid)" because there was no
                            // single Số Lượng for a multi-metric Ads brand.
                            // There's still no single number (that's still
                            // true — edit the metric rows on the left grid,
                            // not here), but the real per-metric quantities
                            // ARE now persisted on the line (metric_quantities,
                            // written by handleSummarize) — so show that
                            // breakdown instead of a bare dash.
                            <div style={{ padding: "4px 8px", fontSize: 12, marginTop: 2, color: "var(--text-faint)" }} title="Not a single number for this brand — edit the metric rows on the left grid instead.">
                              {Object.keys(line.metric_quantities || {}).length > 0
                                ? Object.entries(line.metric_quantities).map(([m, q]) => `${q} ${m}`).join(", ")
                                : "— (per-entry on the grid)"}
                            </div>
                          ) : (
                            <input
                              key={`${line.id}-qty`}
                              type="number"
                              className={styles.input}
                              style={{ display: "block", padding: "4px 8px", fontSize: 12, width: 100, marginTop: 2 }}
                              defaultValue={line.quantity ?? ""}
                              onBlur={(e) => updateLine(line, { quantity: e.target.value === "" ? null : Number(e.target.value) })}
                            />
                          )}
                        </label>
                        <label style={{ fontSize: 11, color: "var(--text-faint)" }}>
                          Đơn Giá
                          {isOtherAdsLine ? (
                            // Same reasoning as Số Lượng above — a per-unit
                            // price doesn't exist at the line level for a
                            // brand priced per-entry on the left grid.
                            <div style={{ padding: "4px 8px", fontSize: 12, marginTop: 2, color: "var(--text-faint)" }}>{fmtVnd(line.amount)}</div>
                          ) : (
                            <NumberInput decimal
                              key={`${line.id}-price`}
                              className={styles.input}
                              style={{ display: "block", padding: "4px 8px", fontSize: 12, width: 130, marginTop: 2 }}
                              defaultValue={line.unit_price ?? ""}
                              onBlur={(e) => updateLine(line, { unit_price: e.target.value === "" ? null : Number(e.target.value) })}
                            />
                          )}
                        </label>
                        <label style={{ fontSize: 11, color: "var(--text-faint)", flex: "1 1 200px" }}>
                          Chi Tiết
                          {isYoutubeAdsLine ? (
                            <div style={{ padding: "4px 8px", fontSize: 12, marginTop: 2 }}>{line.detail || YOUTUBE_ADS_DEFAULT_DETAIL}</div>
                          ) : (
                            <input
                              key={`${line.id}-detail`}
                              className={styles.input}
                              style={{ display: "block", padding: "4px 8px", fontSize: 12, width: "100%", marginTop: 2, boxSizing: "border-box" }}
                              defaultValue={line.detail || ""}
                              onBlur={(e) => updateLine(line, { detail: e.target.value || null })}
                            />
                          )}
                        </label>
                        <span style={{ fontSize: 11, color: "var(--text-faint)" }}>
                          Thành Tiền: <strong style={{ color: "var(--text)" }}>{fmtVnd(line.amount)}</strong>
                          {isAdsLine && <span> (not recomputed from Số Lượng × Đơn Giá for Ads — edit Thành Tiền in the Packages panel if it needs to change)</span>}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* Round 287 (booking ticket item 4) — the DSP grid above
                    is one shared live pool per release, not per package
                    (Summarize just snapshots whatever's in it into
                    whichever package tab is active — see this file's own
                    Round 87 comment further up), so it can never itself
                    show "what built package 1" once you've since typed
                    numbers for package 2. This is the fix that doesn't
                    require forking the live grid: a read-only record of
                    what the grid actually looked like the last time THIS
                    package was Summarized for whichever real brand is
                    currently selected above — switches immediately with
                    the package tab, same as the banner above it. */}
                {activePackage && (() => {
                  const currentRealBrand = isAds ? adsBrand : isSocial ? brand : isCommunity ? communityBrand : isTikTokChannel ? tiktokBrand : "";
                  const snap = snapshotEntriesFor(selectedCategoryId, currentRealBrand);
                  if (!snap || !Array.isArray(snap.entries) || snap.entries.length === 0) return null;
                  return (
                    <div style={{ marginTop: 10, background: "var(--bg-hover)", border: "1px dashed var(--border-strong)", borderRadius: 8, padding: "10px 14px" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 6 }}>
                        Grid snapshot from "{activePackage.name}" — as of its last Summarize for this brand
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                        {snap.entries.map((e) => (
                          <div key={e.id} style={{ fontSize: 12, color: "var(--text-muted)" }}>{formatSnapshotLine(e, isAds, isTikTokChannel)}</div>
                        ))}
                      </div>
                      <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 6 }}>
                        Read-only — the grid above is always live/shared across every package; edit it and Summarize again to update this package's numbers.
                      </div>
                    </div>
                  );
                })()}

                {/* Round 63 — swapped these two blocks' order per explicit
                    request ("not align on the same side as in picture 1") —
                    Brand Comparison now renders above the EXTERNAL/INTERNAL
                    summarize totals table instead of below it. */}
                {isTikTokChannel && Object.values(shownTiktokTotals).some((v) => v > 0) && (
                  <div style={{ marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 10 }}>
                      Brand Comparison — {selectedCategory?.name}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                      {Object.entries(TIKTOK_GROUPS).map(([group, brands]) => (
                        <div key={group}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 6 }}>{group}</div>
                          <div style={{ display: "grid", gap: 4 }}>
                            {brands.map((b) => (
                              <div
                                key={b}
                                style={{
                                  display: "flex", justifyContent: "space-between", fontSize: 12, padding: "5px 8px", borderRadius: 5,
                                  background: b === tiktokBrand ? "rgba(255,107,26,0.1)" : "transparent",
                                  color: b === tiktokBrand ? "var(--accent-soft)" : "var(--text)",
                                }}
                              >
                                <span>{b}</span>
                                <strong>{shownTiktokTotals[b] || 0}</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {summarizedCategoryIds.has(selectedCategoryId) && (
                  <CategoryCountsPopup
                    isTikTokChannel={isTikTokChannel}
                    isAds={isAds}
                    brandList={brandList}
                    currentBrand={currentBrand}
                    categoryTotals={categoryTotals}
                    tiktokBrandTotals={shownTiktokTotals}
                    tiktokBrand={tiktokBrand}
                  />
                )}

                {summary && !isTikTokChannel && !isAds && (
                  <table className={styles.table} style={{ marginTop: 14 }}>
                    <thead><tr><th>DSP</th><th>Số Lượng Bài Đăng</th><th>Số Lượng Kênh</th></tr></thead>
                    <tbody>
                      {summary.map((row) => (
                        <tr key={row.platform}>
                          <td style={{ fontSize: 12 }}>{row.platform}</td>
                          <td>{row.totalPosts}</td>
                          <td>{row.channelCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {/* Artist/label Feed Back, submitted via the magic-link page
                    (tickets.data.feedback = {text, submittedAt}). Shown as
                    its own panel below the main DSP-grid content so whoever
                    is building the package can see it without leaving this
                    popup — previously this was invisible anywhere in the
                    internal ticket UI. */}
                {ticket.data?.feedback?.text && (
                  <div style={{ marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase" }}>
                        Feed Back Từ Đối Tác
                      </div>
                      {ticket.data.feedback.submittedAt && (
                        <div style={{ fontSize: 11, color: "var(--text-faint)" }}>
                          {new Date(ticket.data.feedback.submittedAt).toLocaleString("vi-VN")}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 13, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{ticket.data.feedback.text}</div>
                  </div>
                )}

                {/* AR Request — YouTube Ads Setup. Round 93, per explicit
                    request: "in booking ticket -> show them in the area we
                    use to show the artist feedback, add a small title to
                    show who is asking that line or so for clarity". This
                    is the AR team's own request (URL + Booking note),
                    distinct from the artist/label feedback panel just
                    above it — the small title exists specifically so
                    Marketing doesn't confuse the two. Only shown once Có
                    Trong Net YouTube is ticked on the release (same gate
                    as the panel this mirrors on the detail page). */}
                {release?.gate_co_trong_net_youtube === "true" && (
                  <div style={{ marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 }}>
                      AR Request — YouTube Ads Setup
                    </div>
                    <YoutubeAdsFields
                      styles={styles}
                      url={release.youtube_ads_url}
                      bookingNote={release.youtube_ads_booking_note}
                      onChangeUrl={(v) => saveYoutubeAdsField("youtube_ads_url", v)}
                      onChangeBookingNote={(v) => saveYoutubeAdsField("youtube_ads_booking_note", v)}
                    />
                  </div>
                )}
              </div>
              </>
              )}

              {/* THIRD — Packages panel. Sits right next to the DSP grid
                  (same screen, same scroll area) instead of a separate
                  overlay on top of this one — editing an entry above and
                  seeing its package line update are now the same view.
                  Round 87 — on mobile this only renders while the
                  "Package" tab is active (see the tab switcher above), one
                  panel visible at a time instead of squeezed side by side. */}
              {showBuildPopup && (!isMobile || mobileTab === "package") && (
                <PackagesPanel
                  release={release}
                  categories={categories}
                  packages={packages}
                  activePackageId={activePackageId}
                  setActivePackageId={setActivePackageId}
                  activePackage={activePackage}
                  namePopup={namePopup}
                  setNamePopup={setNamePopup}
                  createPackage={createPackage}
                  deletePackage={deletePackage}
                  addPrebuiltLine={addPrebuiltLine}
                  deleteLine={deleteLine}
                  reorderLines={reorderLines}
                  updateLine={updateLine}
                  syncYoutubeAdsLine={syncYoutubeAdsLine}
                  onToggleRecordingStudio={toggleRecordingStudio}
                  onSaveField={saveYoutubeAdsField}
                  referenceTiers={referenceTiers}
                  onSaveTermsOverride={saveTermsOverride}
                  linkfireUrl={linkfireUrl}
                  magicLinkUrl={magicLinkUrl}
                  generatingLink={generatingLink}
                  onGenerateLink={handleGenerateLink}
                  proposedPackage={ticket.data?.proposedPackage}
                  onHide={() => setShowBuildPopup(false)}
                  mobile={isMobile}
                />
              )}
            </div>

            <div style={{ borderTop: "1px solid var(--border)", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 11, color: "var(--text-faint)" }}>
                {packages.length === 0 ? "No package yet — create one, then Summarize each Hạng Mục into it." : allCategoriesSummarized ? "All Hạng Mục summarized." : `Summarize all ${categories.length} Hạng Mục before building a package.`}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className={styles.btnPrimary}
                  onClick={() => { setShowBuildPopup((v) => !v); if (packages.length === 0) setNamePopup("create"); }}
                  disabled={packages.length > 0 && !allCategoriesSummarized}
                >
                  {showBuildPopup ? "Hide Packages" : packages.length === 0 ? "Create Package" : "Build Package"}
                </button>
                {/* Everything here already writes to the DB the moment it
                    changes — nothing is staged. This button doesn't do any
                    extra saving; it exists so the person building a package
                    has an explicit, reassuring "I'm done" action instead of
                    just clicking the ✕ and wondering if their last edit
                    actually stuck. */}
                {packages.length > 0 && (
                  <button className={styles.btnSecondary} onClick={onClose} title="Everything is already saved — this just closes the ticket.">
                    Save &amp; Close
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {showDot2Popup && (
        <Dot2TargetsPopup
          targets={dot2Targets}
          onSave={saveDot2Targets}
          onClose={() => setShowDot2Popup(false)}
        />
      )}

      {showClonePopup && (
        <ClonePickerPopup
          excludeReleaseId={release?.id}
          onPick={async (sourceReleaseId) => {
            setShowClonePopup(false);
            setLoading(true);
            await cloneFromRelease(sourceReleaseId);
          }}
          onClose={() => setShowClonePopup(false)}
        />
      )}
    </div>
  );
}

// Round 79 — search/pick panel for "Clone from another product". Only
// releases with package_locked = true (a real, confirmed/complete
// package decision — see lib/packageSimulator.js) AND at least one row
// in media_booking_packages (an actual built package, not just a locked
// contract type with nothing built) are pickable, per "only complete
// package get in that pickable pool".
function ClonePickerPopup({ excludeReleaseId, onPick, onClose }) {
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [loadErr, setLoadErr] = useState("");
  // Round 866 — the old version asked for ALL package rows (capped at 1000 by the API) and then sent every release id in ONE long URL
  // (.in("id", [hundreds of ids])), which fails once enough releases have packages; the error was ignored, so the list just looked empty.
  // Now: locked releases first (paged), then check which have a built package in small batches, and show any error.
  useEffect(() => {
    (async () => {
      try {
        const locked = [];
        for (let from = 0; from < 5000; from += 1000) {
          const { data, error } = await supabase
            .from("releases")
            .select("id, did, title, main_artist, label, package_locked, project_type")
            .eq("package_locked", true)
            .is("cancelled_at", null)   // Round 669
            .order("created_at", { ascending: false })
            .range(from, from + 999);
          if (error) throw error;
          locked.push(...(data || []));
          if (!data || data.length < 1000) break;
        }
        const pool = locked.filter((r) => r.id !== excludeReleaseId);
        const withPkg = new Set();
        for (let i = 0; i < pool.length; i += 60) {
          const ids = pool.slice(i, i + 60).map((r) => r.id);
          const { data, error } = await supabase.from("media_booking_packages").select("release_id").in("release_id", ids).limit(2000);
          if (error) throw error;
          (data || []).forEach((p) => withPkg.add(p.release_id));
        }
        setCandidates(pool.filter((r) => withPkg.has(r.id)));
      } catch (e) {
        setLoadErr(e?.message || "Could not load products");
      }
      setLoading(false);
    })();
  }, [excludeReleaseId]);

  const matches = query.trim()
    ? candidates.filter((r) => `${r.title} ${r.main_artist} ${r.did} ${r.label || ""}`.toLowerCase().includes(query.trim().toLowerCase()))
    : candidates;

  function handlePick(r) {
    if (!window.confirm(`Clone "${r.title}" (${r.did})'s whole package into this ticket? This replaces any manual numbers/packages already entered here — it can't be undone.`)) return;
    onPick(r.id);
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 700, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 480, width: "100%", maxHeight: "80vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
        <div className={styles.eyebrow}>// Clone from another product</div>
        <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 4px" }}>Pick a product with a complete package</h3>
        <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 12 }}>Only releases with a locked package that's actually been built show up here.</div>
        <input
          className={styles.input}
          style={{ width: "100%", padding: "8px 10px", fontSize: 13, marginBottom: 12 }}
          placeholder="Search by product name, artist, or DID…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <div style={{ overflowY: "auto", flex: 1 }}>
          {loading ? (
            <div className={styles.emptyState} style={{ padding: 16 }}>Loading…</div>
          ) : loadErr ? (
            <div className={styles.emptyState} style={{ padding: 16, color: "#ff6b6b" }}>Could not load the list: {loadErr}</div>
          ) : matches.length === 0 ? (
            <div className={styles.emptyState} style={{ padding: 16 }}>No matching products with a complete package.</div>
          ) : (
            matches.map((r) => (
              <div
                key={r.id}
                onClick={() => handlePick(r)}
                style={{ padding: "10px 8px", fontSize: 12, cursor: "pointer", borderBottom: "1px solid var(--border)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ fontWeight: 700, color: "var(--text)" }}>{r.title}</div>
                <div style={{ color: "var(--text-faint)" }}>{r.main_artist} · {r.label || "—"} · {r.did} · {r.project_type || "—"}</div>
              </div>
            ))
          )}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className={styles.btnSmall} onClick={onClose} style={{ flex: 1 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// Round 453 followup — per-package override for the ĐIỀU KIỆN CAM KẾT
// block. Seeds the textarea from the package's own override if it already
// has one, else from the global contract_type_packages.terms_text for its
// tier (globalDefault) — so editing starts from what's actually showing on
// the magic link right now, not a blank box. "Reset to Default" clears the
// override (saves null) rather than just resetting the textarea, so it
// actually un-pins the package back onto the shared config.
function TermsOverridePopup({ packageName, currentOverride, globalDefault, onSave, onClose }) {
  const [text, setText] = useState(currentOverride || globalDefault || "");

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 650, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 560, width: "100%", maxHeight: "85vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
        <div className={styles.eyebrow}>// Commitment terms exception</div>
        <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 4px" }}>Edit ĐIỀU KIỆN CAM KẾT — "{packageName}"</h3>
        <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 12 }}>
          Only changes this package on this release. The shared default in Config → Package Terms, and every other
          release using this tier, stays untouched. A real per-release terms system is planned as part of the
          feedback-route rework — this is a stopgap for one-off exceptions like a different "XX năm" number.
        </div>
        <textarea
          className={styles.input}
          style={{ width: "100%", flex: 1, minHeight: 240, padding: 10, fontSize: 12, fontFamily: "monospace", resize: "vertical" }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className={styles.btnSmall} onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          {currentOverride && (
            <button
              className={styles.btnSmall}
              onClick={() => onSave(null)}
              title="Clear the override — this package goes back to showing the shared Config → Package Terms default"
              style={{ flex: 1 }}
            >
              Reset to Default
            </button>
          )}
          <button className={styles.btnPrimary} onClick={() => onSave(text)} style={{ flex: 1 }}>Save for This Package</button>
        </div>
      </div>
    </div>
  );
}

// Đợt 2 targets — scoped to (release, TikTok Channel category) as a
// whole, not per brand or per row (that's the whole reason this is its
// own small popup rather than another column on every row).
function Dot2TargetsPopup({ targets, onSave, onClose }) {
  const [creationTarget, setCreationTarget] = useState(targets?.creation_target ?? "");
  const [linksPaidTarget, setLinksPaidTarget] = useState(targets?.links_paid_target ?? "");

  function save() {
    onSave({
      creation_target: creationTarget === "" ? null : parseFloat(creationTarget),
      links_paid_target: linksPaidTarget === "" ? null : parseFloat(linksPaidTarget),
    });
    onClose();
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 600, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 320, width: "100%" }} onClick={(e) => e.stopPropagation()}>
        <div className={styles.eyebrow}>// Đợt 2</div>
        <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 14px" }}>Targets for this release</h3>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 11, color: "var(--text-faint)", display: "block", marginBottom: 4 }}>Creation cần đạt</label>
          <NumberInput
            className={styles.input}
            style={{ width: "100%", padding: "8px 10px", fontSize: 13 }}
            value={creationTarget}
            onChange={(e) => setCreationTarget(e.target.value)}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 11, color: "var(--text-faint)", display: "block", marginBottom: 4 }}>Số Link Đã Trả Cần Đạt</label>
          <NumberInput
            className={styles.input}
            style={{ width: "100%", padding: "8px 10px", fontSize: 13 }}
            value={linksPaidTarget}
            onChange={(e) => setLinksPaidTarget(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className={styles.btnSmall} onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          <button className={styles.btnPrimary} onClick={save} style={{ flex: 1 }}>Save</button>
        </div>
      </div>
    </div>
  );
}

// Best-effort match against contract_type_packages' item categories —
// "ads" alone would collide with both ADS FACEBOOK and ADS YOUTUBE, so
// this needs real aliases per category, not a loose substring check.
const CATEGORY_REFERENCE_ALIASES = {
  "social": ["social vieent"],
  "community": ["page cộng đồng"],
  "ads": ["ads facebook", "ads youtube"],
};

function referenceDetailFor(referenceTiers, categoryName) {
  const aliases = CATEGORY_REFERENCE_ALIASES[categoryName?.toLowerCase()] || [];
  for (const t of referenceTiers) {
    const item = (t.items || []).find((it) => aliases.some((a) => (it.category || "").toLowerCase() === a));
    if (item) return item;
  }
  return null;
}

// Prebuilt add-on lines — seeded with the real default wording from the
// template, then freely editable same as any other line. category_id is
// left null (the existing signal for "not tied to a real Hạng Mục"); the
// add-on's own name rides in `platform`, which no other package-line
// write path uses. No live-sync to contract_type_packages needed.
const PREBUILT_ADDONS = [
  { name: "Design", unit: "Gói", detail: "Hỗ trợ thiết kế ảnh social, resize từ Key visual" },
  { name: "Discovery Mode on Spotify", unit: "Gói", detail: "Đề xuất & triển khai Discovery Mode theo chu kỳ hàng tháng" },
  { name: "Priority Pitching Spotify Homepage Banner", unit: "Gói", detail: "Banner Trang Chủ Spotify tháng 6 hoặc tháng 7" },
  // Round 54 — 3 more, straight off the "Quyền Lợi Dành Riêng Cho Đối Tác
  // Phát Hành VIEENT" reference sheet (same source PartnerBenefits() on the
  // magic-link page renders from). Recording Studio was here too — round 68
  // pulled it out into its own release-level toggle (see the Recording
  // Studio button below, near the package tabs) since it's picked per
  // product, not per package, and needs to show on the magic link
  // regardless of which package the artist ends up choosing — a real
  // package line couldn't do that.
  { name: "19 Creative Space", unit: "Gói", detail: "Không gian miễn phí để thực hiện quay phỏng vấn, live session, MV ..." },
  { name: "Pitching Playlist/Banner", unit: "Gói", detail: "Nền Tảng: Zingmp3, NCT, Spotify, Apple Music\nKết quả Pitching sẽ được cập nhật sau khi nền tảng trả kết quả về" },
];

// Round 54 — item A.1: default Đơn Giá per Hạng Mục (Social/Community/
// TikTok Channel each mush their brand rows into one line, so they each
// get ONE default price) and per (Ads brand, metric) — Ads keeps its own
// per-row Đơn Giá column, seeded per metric. These are just the fallback
// used until Config → Media Booking Pricing has real values saved (see
// loadPriceDefaults below) — editing Config only changes what NEW rows/
// lines default to going forward, never rewrites anything already saved.
const DEFAULT_UNIT_PRICES = {
  categories: {
    "TikTok Channel": 700000,
    "Social": 200000,
    "Community": 200000,
  },
  // Round 152 — prebuilt add-on lines (see PREBUILT_ADDONS below) used to
  // always insert with amount: null, leaving Đơn Giá blank until someone
  // typed it in by hand every single time a package added one. Per
  // explicit request, "Design" and "Priority Pitching Spotify Homepage
  // Banner" now seed with real defaults, same Config → Media Booking
  // Pricing mechanism as categories/ads above — see MEDIA_BOOKING_PRICE_
  // ADDONS in app/config/page.js, kept in sync with this object the same
  // way categories/ads already are (see the comment above DEFAULT_UNIT_
  // PRICES). Only these 2 addons have a configured default per the
  // request; the other 3 PREBUILT_ADDONS keep their old "blank, type it
  // in" behavior until asked for.
  addons: {
    "Design": 10000000,
    "Priority Pitching Spotify Homepage Banner": 20000000,
  },
  ads: {
    "Facebook Ads": { "Lượt tiếp cận": 30, "Lượt tương tác": 300, "Lượt truy cập (Link click)": 2000 },
    "YouTube Ads": { "Thruplay (Views)": 55 },
    "TikTok Ads": { "Lượt tiếp cận": 15, "Lượt xem video": 15, "Lượt theo dõi": 1500, "Lượt truy cập (Link click)": 2500 },
    "Spotify Ads": { "HPTO": 26000, "In-Stream Audio": 26000, "In-Stream Video": 26000, "In-Feed Display": 26000, "In-Feed Video": 26000 },
  },
};
const UNIT_PRICE_DEFAULTS_SETTING_KEY = "media_booking_unit_price_defaults";

// Thành Tiền is always derived, never typed directly — Đơn Giá × Tổng Số
// Bài Đăng normally, or Đơn Giá × Số Gói once "Convert to Package" is on.
function computeLineAmount(line) {
  if (line.unit_price == null) return null;
  const qty = line.is_package_priced ? line.package_count : line.quantity;
  if (qty == null) return null;
  return line.unit_price * qty;
}

// Small popup for naming a package — replaces the browser prompt, and
// hides Vĩnh Viễn once one already exists for this release (a fixed,
// one-per-release name, not custom-typed like the years tiers).
//
// Round 501 — INT MEDIA and Internal Package are merged into the single
// "Internal Package" tier (always pickable, one per release).
function PackageNamePopup({ existingNames, onConfirm, onCancel }) {
  const vinhVienTaken = existingNames.includes("Độc Quyền Vĩnh Viễn");
  // Round 501 — "INT MEDIA" and "Internal Package" are ONE tier now, per
  // explicit request, labelled "Internal Package". New packages are always
  // stored under that name; an older package still named "INT MEDIA"
  // counts as already taken (one per release), and every lookup elsewhere
  // accepts both names until the legacy rows are renamed by SQL.
  const internalTaken = existingNames.includes("Internal Package") || existingNames.includes("INT MEDIA");
  const [tierMode, setTierMode] = useState(vinhVienTaken ? "years" : "vinhVien");
  const [years, setYears] = useState("2");
  const name = tierMode === "vinhVien" ? "Độc Quyền Vĩnh Viễn" : tierMode === "internal" ? "Internal Package" : `Độc Quyền ${years} năm`;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 600, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onCancel}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 320, width: "100%" }} onClick={(e) => e.stopPropagation()}>
        <div className={styles.eyebrow}>// Name Package</div>
        <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 14px" }}>Which tier is this?</h3>
        <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
          <button
            className={styles.btnSmall}
            onClick={() => !vinhVienTaken && setTierMode("vinhVien")}
            disabled={vinhVienTaken}
            style={tierMode === "vinhVien" ? { border: "1px solid var(--accent)", color: "var(--accent-soft)" } : undefined}
            title={vinhVienTaken ? "Already created for this release" : undefined}
          >
            Vĩnh Viễn
          </button>
          <button className={styles.btnSmall} onClick={() => setTierMode("years")} style={tierMode === "years" ? { border: "1px solid var(--accent)", color: "var(--accent-soft)" } : undefined}>
            Custom Years
          </button>
          <button
            className={styles.btnSmall}
            onClick={() => !internalTaken && setTierMode("internal")}
            disabled={internalTaken}
            style={tierMode === "internal" ? { border: "1px solid var(--accent)", color: "var(--accent-soft)" } : undefined}
            title={internalTaken ? "Already created for this release" : "Internal-only tracking package — never shown to the artist"}
          >
            Internal Package
          </button>
          {tierMode === "years" && (
            <input type="number" className={styles.input} style={{ width: 60, padding: "4px 8px", fontSize: 12 }} value={years} onChange={(e) => setYears(e.target.value)} />
          )}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 16 }}>Will be named: <strong style={{ color: "var(--text)" }}>{name}</strong></div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className={styles.btnSmall} onClick={onCancel} style={{ flex: 1 }}>Cancel</button>
          <button className={styles.btnPrimary} onClick={() => onConfirm(name)} style={{ flex: 1 }}>Confirm</button>
        </div>
      </div>
    </div>
  );
}

// Second popup — assembling named packages (custom tiers, not a fixed
// pick-list anymore) out of the summarized Hạng Mục totals. First popup
// shifts left, this one takes the right, purely decorative arrow between
// them (no wiring — just showing "this becomes that").
//
// The left panel always reflects and edits whichever package tab is
// active — checking a line adds it immediately, unchecking removes it
// immediately, same for edit/delete on the right. Nothing here is staged
// then saved — that staging model was the actual source of both the
// "second package doesn't save" bug and the checkbox cross-talk bug.
// Mostly presentational now — quantity/Số Gói is synced from the DSP grid
// above the moment Summarize is clicked (see syncPackageLine — round 54
// removed the separate "Add to Package"/"Remove" step), and this panel
// mirrors it read-only. Chi Tiết and Đơn Giá are editable in BOTH places —
// Chi Tiết is package-specific text with no natural home in the DSP grid,
// and Đơn Giá isn't reachable from the left tool for every line (Ads never
// has one), so it's kept editable here too rather than being inconsistent.
// Renders as a plain in-flow column (not its own fixed-overlay popup) so it
// sits beside the DSP grid instead of covering it.
function PackagesPanel({
  release, categories, packages, activePackageId, setActivePackageId, activePackage,
  namePopup, setNamePopup, createPackage, deletePackage, addPrebuiltLine, deleteLine, reorderLines, updateLine,
  syncYoutubeAdsLine, onToggleRecordingStudio, onSaveField, linkfireUrl, magicLinkUrl, generatingLink, onGenerateLink, proposedPackage, onHide,
  mobile, referenceTiers, onSaveTermsOverride,
}) {
  const hasSavedPackage = packages.length > 0;
  // Round 453 followup — "Edit Commitment Terms" popup open/closed, per
  // active package (not its own useState in the popup component, since the
  // popup needs activePackage's CURRENT override/name to seed its textarea
  // fresh every time it's opened, including after switching package tabs).
  const [termsPopupOpen, setTermsPopupOpen] = useState(false);
  const globalTermsDefault = activePackage
    ? (referenceTiers.find((t) => (t.contract_type || "").trim().toLowerCase() === (activePackage.name || "").trim().toLowerCase())?.terms_text || "")
    : "";
  // Round 54 — item A.4: drag-to-reorder. dragIndex tracks which row (by
  // its position in the sorted array below) the drag started on; dropping
  // on another row moves it there and persists via reorderLines.
  const [dragIndex, setDragIndex] = useState(null);
  const sortedLines = [...(activePackage?.media_booking_package_lines || [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  function handleDrop(targetIndex) {
    if (dragIndex === null || dragIndex === targetIndex) { setDragIndex(null); return; }
    const next = [...sortedLines];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDragIndex(null);
    reorderLines(next);
  }

  return (
    <>
      <div style={{ width: mobile ? "100%" : 620, flexShrink: 0, borderLeft: mobile ? "none" : "1px solid var(--border)", padding: 20, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div>
              <div className={styles.eyebrow}>// Packages</div>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>{release?.title}</h3>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {/* Round 125 — item 2: same door to Linkfire the Booking
                  Board already has (see app/booking/page.js), now also
                  reachable from inside the ticket itself instead of only
                  from the board. */}
              {/* Round 413 — relabeled from "🔗 Linkfire", same URL source
                  (see app/booking/page.js's matching button). */}
              <a
                href={linkfireUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnSecondary}
                style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                🔗 Short Links
              </a>
              <button onClick={onHide} title="Hide this panel — the package stays as-is" style={{ background: "none", border: "none", color: "var(--text-faint)", fontSize: 18, cursor: "pointer" }}>✕</button>
            </div>
          </div>

          {/* Round 68 — Recording Studio: per-product (this release), not
              per-package — deliberately sits outside the package tabs
              below, since it isn't tied to any one of them. Shows on the
              magic link's Quyền Lợi table regardless of which package the
              artist ends up picking. */}
          <button
            className={styles.btnSmall}
            onClick={onToggleRecordingStudio}
            title="Whether this product includes Recording Studio — shown on the magic link no matter which package is picked"
            style={{
              marginBottom: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              border: release?.recording_studio_included ? "1px solid var(--accent)" : "1px solid var(--border-strong)",
              background: release?.recording_studio_included ? "rgba(255,107,26,0.15)" : "transparent",
              color: release?.recording_studio_included ? "var(--accent)" : "var(--text-muted)",
            }}
          >
            {release?.recording_studio_included ? "✓ Recording Studio included" : "+ Recording Studio"}
          </button>

          {/* Round 453 followup — per-package exception for the ĐIỀU KIỆN
              CAM KẾT commitment-duration text ("XX năm" lines), without
              touching the global Config → Package Terms default that every
              other release on this tier also uses. Stopgap until the
              feedback-route rework; only shows once a package is active
              since the override is per-package, unlike Recording Studio
              above which is per-release. */}
          {activePackage && (
            <button
              className={styles.btnSmall}
              onClick={() => setTermsPopupOpen(true)}
              title={`Override the ĐIỀU KIỆN CAM KẾT text for "${activePackage.name}" only — doesn't touch Config → Package Terms`}
              style={{
                marginBottom: 14,
                marginLeft: 8,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                border: activePackage.terms_text_override ? "1px solid var(--accent)" : "1px solid var(--border-strong)",
                background: activePackage.terms_text_override ? "rgba(255,107,26,0.15)" : "transparent",
                color: activePackage.terms_text_override ? "var(--accent)" : "var(--text-muted)",
              }}
            >
              {activePackage.terms_text_override ? "✓ Commitment terms overridden" : "+ Edit Commitment Terms"}
            </button>
          )}

          {termsPopupOpen && activePackage && (
            <TermsOverridePopup
              packageName={activePackage.name}
              currentOverride={activePackage.terms_text_override}
              globalDefault={activePackage.frozen_terms?.terms_text ?? globalTermsDefault}
              onSave={(text) => { onSaveTermsOverride(activePackage, text); setTermsPopupOpen(false); }}
              onClose={() => setTermsPopupOpen(false)}
            />
          )}

          {/* Round 125 item 2's "Custom package url" field removed per
              explicit request — see the removal note above the ticket
              list's old "Linkfire url" column for the full reasoning; this
              was the same releases.link_media_report_custom field, just a
              third editing surface for it. */}

          <div style={{ display: "flex", gap: 4, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
            {packages.map((p) => (
              <div
                key={p.id}
                onClick={() => setActivePackageId(p.id)}
                className={`${styles.tabBtn} ${activePackageId === p.id ? styles.tabBtnActive : ""}`}
                style={{ border: activePackageId === p.id ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: activePackageId === p.id ? "rgba(255,107,26,0.1)" : "transparent", display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer"  }}
              >
                {p.name}
                <span onClick={(e) => { e.stopPropagation(); deletePackage(p); }} style={{ color: "var(--text-faint)", fontSize: 11 }}>✕</span>
              </div>
            ))}
            <button className={styles.btnSmall} onClick={() => setNamePopup(packages.length === 0 ? "create" : "clone")}>
              {packages.length === 0 ? "+ Create Package" : "Clone Package"}
            </button>
          </div>

          {activePackage && (
            <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
              {PREBUILT_ADDONS.map((addon) => (
                <button key={addon.name} className={styles.btnSmall} onClick={() => addPrebuiltLine(addon)}>+ {addon.name}</button>
              ))}
            </div>
          )}

          {/* className={styles.scrollBox} — without it, the table's sticky
              <th> offsets by --topbar-height (the rule meant for tables
              that scroll with the real page), but this panel has its own
              small internal scrollport with no topbar above it, so the
              header floated too low and hovered over the first data
              row(s) instead of sitting flush above them. */}
          <div className={styles.scrollBox} style={{ flex: 1, overflowY: "auto", marginBottom: 14 }}>
            {!activePackage ? (
              <div className={styles.emptyState}>No package yet — click "Create Package" above.</div>
            ) : (activePackage.media_booking_package_lines || []).length === 0 ? (
              <div className={styles.emptyState}>Pick a Hạng Mục on the left and click Summarize — it lands here automatically.</div>
            ) : (
              // Round 86 follow-up item 2 — every tier, INT MEDIA included,
              // now renders through this same full editable table (was a
              // separate "mushed" names-only branch for INT MEDIA — see the
              // comment on the removed isIntMedia flag above).
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th></th>
                    <th>Hạng Mục</th>
                    <th>Tổng số lượng</th>
                    <th>Chi Tiết</th>
                    <th>Đơn Giá</th>
                    <th>Thành Tiền</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedLines.map((line, index) => {
                    const cat = categories.find((c) => c.id === line.category_id);
                    const isAdsLine = cat?.name === "Ads";
                    // Round 65 — item 2: YouTube Ads is the one Ads brand
                    // with just a single possible metric (Thruplay
                    // (Views) — ADS_METRICS only lists one for it), so
                    // unlike every other Ads brand it gets its own real
                    // total instead of the "1 Gói" placeholder the other
                    // Ads brands show.
                    // Round 103 — reverted Round 65/78's "editable input"
                    // treatment back to view-only, per explicit request:
                    // Số Lượng is the auto-summed total of this brand's own
                    // rows on the left grid (written by syncPackageLine
                    // whenever you Summarize), not something typed here.
                    const isYoutubeAdsLine = isAdsLine && line.brand === "YouTube Ads";
                    return (
                      <tr
                        key={line.id}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(index)}
                        style={{ background: dragIndex === index ? "rgba(255,107,26,0.06)" : undefined }}
                      >
                        {/* Round 54 — item A.4: drag handle to reorder Hạng
                            Mục rows. Draggable only on this cell (not the
                            whole row) so it doesn't fight with selecting
                            text in Chi Tiết/Đơn Giá. */}
                        <td
                          draggable
                          onDragStart={() => setDragIndex(index)}
                          onDragEnd={() => setDragIndex(null)}
                          style={{ cursor: "grab", color: "var(--text-faint)", fontSize: 13, width: 20, userSelect: "none" }}
                          title="Drag to reorder"
                        >
                          ⋮⋮
                        </td>
                        <td style={{ fontSize: 12 }}>{cat?.name || line.platform || "—"}{line.brand ? ` — ${line.brand}` : ""}</td>
                        {/* Read-only now — quantity/Số Gói is edited from the
                            left data tool, this just mirrors it live. */}
                        <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {isYoutubeAdsLine ? (
                            // Round 103 — view-only, summed from this
                            // brand's own rows on the left grid (Summarize
                            // writes line.quantity), shown with its unit —
                            // no longer a typed-in number here.
                            <span>{line.quantity ?? 0} thruplay</span>
                          ) : isAdsLine ? (
                            // Round 64 — item 2: Ads never carries a real
                            // quantity at the package-line level (it's
                            // priced per-entry, then summed into one lump
                            // amount per brand), so there's nothing real to
                            // show here — display a fixed "1 Gói" so the
                            // column isn't just a blank dash.
                            <span>1 Gói</span>
                          ) : line.is_package_priced ? (
                            <span>{line.package_count ?? "—"} Gói</span>
                          ) : (
                            <span>{line.quantity ?? "—"} {line.unit}</span>
                          )}
                          {line.manual_lock && (
                            <button
                              type="button"
                              title="Locked: typed by hand or restored from a backup. Resync won't touch it and Summarize asks first. Click to unlock."
                              onClick={() => updateLine(line, { manual_lock: false })}
                              style={{ marginLeft: 6, fontSize: 11, border: "1px solid var(--border)", borderRadius: 4, background: "transparent", color: "var(--text-muted)", cursor: "pointer", padding: "0 4px" }}
                            >
                              🔒
                            </button>
                          )}
                        </td>
                        <td style={{ minWidth: 260 }}>
                          {isYoutubeAdsLine ? (
                            // Round 103 — reverted back to a fixed, view-only
                            // text for YouTube Ads specifically (Round 78 had
                            // made this freely editable, same as every other
                            // Ads brand) — always the same MCN copy,
                            // rewritten by syncPackageLine on every
                            // Summarize, so this just mirrors it rather than
                            // taking manual edits.
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{line.detail || YOUTUBE_ADS_DEFAULT_DETAIL}</span>
                          ) : (
                            <textarea
                              className={styles.textarea}
                              style={{ width: "100%", padding: "4px 6px", fontSize: 11, minHeight: 44, boxSizing: "border-box" }}
                              defaultValue={line.detail || ""}
                              onBlur={(e) => updateLine(line, { detail: e.target.value || null })}
                            />
                          )}
                        </td>
                        {/* Editable here too now — Đơn Giá wasn't
                            consistently reachable everywhere (Ads lines
                            never have one), so this mirrors the left data
                            tool's field for the categories that do, instead
                            of being read-only-only on this side. */}
                        <td>
                          {isYoutubeAdsLine ? (
                            <ThousandInput
                              className={styles.input}
                              style={{ width: 90, padding: "4px 6px", fontSize: 12 }}
                              value={line.unit_price ?? ""}
                              onCommit={(n) => syncYoutubeAdsLine(line, "unit_price", n ?? 0)}
                            />
                          ) : isAdsLine ? (
                            // Round 64 — item 2: pairs with the "1 Gói"
                            // shown in the quantity column — since Số
                            // Lượng is being displayed as 1, the "default"
                            // Đơn Giá for that one package is just the
                            // line's own total amount. Read-only (not a
                            // real editable per-unit price — Ads pricing
                            // stays per-entry on the left grid).
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{fmtVnd(line.amount)}</span>
                          ) : (
                            <ThousandInput
                              className={styles.input}
                              style={{ width: 90, padding: "4px 6px", fontSize: 12 }}
                              value={line.unit_price ?? ""}
                              onCommit={(n) => updateLine(line, { unit_price: n })}
                            />
                          )}
                        </td>
                        <td style={{ fontSize: 12, fontWeight: 700 }}>{fmtVnd(line.amount)}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <button onClick={() => deleteLine(line)} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", fontSize: 11 }}>Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {hasSavedPackage && (
            <>
              {!magicLinkUrl ? (
                <button className={styles.btnPrimary} onClick={onGenerateLink} disabled={generatingLink} style={{ width: "100%" }}>
                  {generatingLink ? "Generating…" : "Create magic link and send package to product"}
                </button>
              ) : (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                  {/* Round 54 — same link, 2 names: "Package Offer" until
                      the Booking Board's "Convert Media Report" is clicked
                      for this release, then "Media Report" from then on. */}
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 4 }}>
                    {release?.media_report_status ? "Media Report" : "Package Offer"}
                  </div>
                  <a href={magicLinkUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", fontSize: 12, wordBreak: "break-all" }}>{magicLinkUrl}</a>
                </div>
              )}
              <p style={{ color: "var(--text-faint)", fontSize: 10, marginTop: 8, marginBottom: 0 }}>
                Double check the package before you send — the artist sees this once it's sent.
              </p>
            </>
          )}
        </div>

      {namePopup && (
        <PackageNamePopup
          existingNames={packages.map((p) => p.name)}
          onCancel={() => setNamePopup(null)}
          onConfirm={(name) => createPackage(name, namePopup === "clone" ? activePackageId : null)}
        />
      )}
    </>
  );
}
