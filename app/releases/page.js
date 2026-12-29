"use client";

import { releaseStatus, STATUS_STYLE } from "../../lib/releaseStatusChips";
import AppShell from "../../lib/AppShell";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabaseClient";
import { fmtDate, metadataPercent, uploadPercent, isBookingDone } from "../../lib/helpers";
import { buildProductNote } from "../../lib/releaseNotes";
import SortableTh, { ResetSortButton } from "../../lib/SortableTh";
import ColumnVisibilityButton, { useColumnVisibility } from "../../lib/ColumnVisibility";
import Pagination, { PAGE_SIZE_OPTIONS } from "../../lib/Pagination";
import { fetchProductTagSets, ProductTagPills } from "../../lib/productTags";
import { copyrightChecklistSummary, copyrightChecklistIsComplete } from "../../lib/copyrightChecklist";
import DateRangeFilter, { matchesDateRange } from "../../lib/DateRangeFilter";
import { useAuth } from "../../lib/AuthContext";
import { visibleSubteamsFor, canViewSubteamSummaryColumn, SUBTEAM_TAG_TEAM, canViewReleaseTags, canViewReleaseArPic, canEditReleaseArPic, isAdminOrAbove } from "../../lib/permissions";
import { subteamTagPillClass, MARKETING_SUBTEAM_TAGS } from "../../lib/projectTags";
import { effectiveReleaseTags, releaseTagInfo, releaseTagPillClass, displayTagsWithLblFallback, getDisplayTags, getFreeTags, allCategoryTagOptions, effectiveSubteamTags, toggledSubteamTags } from "../../lib/releaseTags";
import { filterProfilesByTeam } from "../../lib/workstationHelpers";
import { logPicReassign } from "../../lib/auditLog";
// Round 417 — universal export button + bulk legacy-data import, per
// explicit request. See lib/spreadsheetExport.js's header for why this
// exists as shared infra rather than another bespoke CSV writer, and
// lib/BulkReleaseImport.js's header for how it differs from the existing
// single-release "Fast Input" template on the New Release create form.
import ExportButton from "../../lib/spreadsheetExport";
import { AdvFilterButton, AdvFilterPanel } from "../../lib/ReleaseAdvancedFilter";
import { applyAdvFilters, EXPORT_DETAIL_COLUMNS, EXPORT_SELECT_COLUMNS, FILTER_FIELDS } from "../../lib/releaseFilterCatalog";
import BulkReleaseImportPopup from "../../lib/BulkReleaseImport";
import DriveFolderBackfill from "../../lib/DriveFolderBackfill";   // Round 712
import styles from "../shared.module.css";

import LoadingSkeleton from "../../lib/LoadingSkeleton";
import { rosterQuery } from "../../lib/roster";
import { RightsCounterChips } from "../../lib/RightsCounters";
// Round 417 — Releases dashboard export column set. Deliberately a
// curated subset of RELEASE_COLUMNS (below), not every raw DB column —
// this is meant to read as a clean spreadsheet a human opens, not a
// table dump. format() reuses the exact same helpers/summaries the page
// itself renders with, so the exported numbers/labels always agree with
// what's on screen.
function releaseStageLabel(r) {
  const b = calendarBounds();
  const d = r.release_date;
  if (!d) return "—";
  if (d > dateStr(b.now)) return "Pre-release";
  if (d >= dateStr(b.sevenDaysAgo)) return "Release";
  return "Post-release";
}
const BASE_EXPORT_COLUMNS = [
  { key: "did", label: "DID" },
  { key: "title", label: "Title" },
  { key: "main_artist", label: "Main Artist" },
  { key: "label", label: "Label" },
  { key: "release_category", label: "Category" },
  { key: "project_type", label: "Type" },
  { key: "release_date", label: "Release Date" },
  { key: "requester_segment", label: "Channel" },
  { key: "stage", label: "Stage", format: (_, r) => releaseStageLabel(r) },
  { key: "status_general", label: "Status", format: (_, r) => r.__status?.general?.label || "" },
  { key: "status_tags", label: "Status tags", format: (_, r) => (r.__status?.tags || []).map((t) => `${t.name}: ${t.tone === "done" ? "có kết quả" : t.tone === "sent" ? "đã gửi" : "có yêu cầu"}`).join("; ") },
  { key: "meta", label: "Metadata %", format: (_, r) => `${metadataPercent(r)}%` },
  { key: "upload", label: "Upload %", format: (_, r) => `${uploadPercent(r)}%` },
  { key: "tags", label: "Tags" },
  { key: "created_at", label: "Created At", format: (v) => fmtDate(v) },
];
// Round 590 — every detail field of the release (general / data & legal / marketing / process / notes) after the curated columns above.
// Columns already covered above (label, type, channel, category, main artist…) are not repeated.
const EXPORT_COLUMNS = [
  ...BASE_EXPORT_COLUMNS,
  ...EXPORT_DETAIL_COLUMNS.filter((c) => !BASE_EXPORT_COLUMNS.some((b) => b.key === c.col)),
];

const CHANNELS = ["VIEENT", "ENVI"];

// Round 224 — "remember position" for this page: filters, search, date
// range, sort, page/page size, and scroll position, so clicking into a
// release and hitting Back lands you exactly where you left off instead
// of resetting to defaults. Purely a per-tab browser convenience —
// sessionStorage only (clears when the tab closes, never written to or
// read from the database, so this costs nothing beyond a few bytes in
// the browser and is per-device by nature — nobody else's session is
// affected).
const DASHBOARD_STATE_KEY = "vieent-releases-dashboard-v1";

function readDashboardState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DASHBOARD_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Round 654 — links from the daily email: /releases?from=YYYY-MM-DD&to=YYYY-MM-DD (or ?range=today|week|month) open the list already filtered,
// replacing whatever filters were remembered for this tab.
function readStartState() {
  const saved = readDashboardState();
  if (typeof window === "undefined") return saved;
  const p = new URLSearchParams(window.location.search);
  const okD = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || "");
  const from = p.get("from"), to = p.get("to"), range = p.get("range");
  const rg = ["today", "week", "month"].includes(range) ? range : null;
  if (!okD(from) && !okD(to) && !rg) return saved;
  return { ...(saved || {}), search: "", statusFilter: null, createdFilter: rg, channelFilter: null, typeFilter: "", labelFilter: "", tagFilter: "", dateRangeStart: okD(from) ? from : "", dateRangeEnd: okD(to) ? to : "", adv: {}, page: 1 };
}

function writeDashboardState(state) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(DASHBOARD_STATE_KEY, JSON.stringify(state));
  } catch {
    // sessionStorage can throw in private-browsing/storage-full edge cases —
    // this is a pure convenience, not worth surfacing an error for.
  }
}

// Round 247 — real server-side pagination (see project doc
// "server-side-pagination-pitch.md"). This page used to pull the ENTIRE
// releases table (fetchAllRows, no .range()) on every visit, then do
// EVERYTHING client-side: the 6 stat cards, search (regex-first against
// title/artist/label), every filter, sort, and the page slice itself all
// read the one full in-memory array. That doesn't scale with table size —
// see the pitch doc for the full case.
//
// What changed:
//  - The row fetch now uses .range() + { count: "exact" } — only the
//    current page's rows (and columns — RELEASE_COLUMNS below, unchanged)
//    cross the wire, with an exact total for Pagination's "Page X / Y".
//    Chosen over Postgres's cheaper estimated count per explicit request —
//    this page's numbers get reported off of, so exact was worth the extra
//    real scan.
//  - The 6 stat cards + the 2 channel cards are now 9 independent
//    `{ count: "exact", head: true }` queries instead of a client .reduce()
//    over the full array — see loadStats() below. These are INTENTIONALLY
//    independent of the active filters (matches the original behavior:
//    the old `stats` useMemo depended only on the unfiltered `releases`
//    array, never on statusFilter/channelFilter/etc.), so they're fetched
//    once on load/refresh, not on every filter change.
//  - Search moved server-side via Postgres regex (`imatch`, the `~*`
//    operator) across title/main_artist/label — per explicit request, kept
//    genuinely regex-capable rather than downgrading to plain substring
//    matching, matching the client's old "regex-first" behavior as closely
//    as PostgREST allows. An invalid regex previously fell back to a plain
//    substring match client-side (a JS try/catch around `new RegExp`) —
//    the server can't try/catch a bad pattern the same way, so an invalid
//    pattern here triggers a SECOND query using `ilike` (substring) as the
//    fallback instead. Debounced 350ms so normal typing doesn't fire a
//    query per keystroke.
//  - Sort now drives `.order()` instead of a client array sort
//    (useSortableRows) — every sortable column here (did, requester_segment,
//    release_category... see the <SortableTh> list below) is a real
//    `releases` column, not a computed/joined value, so this is a clean
//    1:1 swap with zero behavior change.
//  - bookingPct / pitchingData / albumNameByDid — previously joined against
//    ALL releases; now scoped to just the current page's release ids/DIDs
//    once that page's rows are known (see loadPageJoins below). Smaller
//    queries, same displayed values.
//  - The old 30s whole-page cache (loadDashboardData's dashboardCache) is
//    gone — each filter/sort/page change is its own small query now rather
//    than a slice of one giant cached blob, so there's no single blob left
//    to cache. Trade-off worth knowing about: a "click Back" revisit is no
//    longer free/instant the way it was within that 30s window — it's a
//    fresh (but now cheap) query every time.
//  - typeFilter's dropdown options used to come from `[...new
//    Set(releases.map(r => r.project_type))]` over the full loaded table —
//    with only one page in memory now that would silently shrink to
//    whatever types happen to be on the current page. loadTypeOptions()
//    below fetches just the `project_type` column (capped, deduped
//    client-side) once on load instead — see its own comment.
const RELEASE_COLUMNS = [
  "id", "did", "title", "main_artist", "label", "media_report_status", "project_type", "cancelled_at", "cancel_reason", "ar_pic_profile_id",
  "pseudo_package_parent_did", "release_category", "release_date", "release_time",
  "requester_segment", "status", "created_at",
  // Round 900 — the Status column's chips (lib/releaseStatusChips.js)
  "requested", "package_ticket_sent", "promotion_package_url", "link_media_report", "gate_pitching", "gate_goi_ho_tro_truyen_thong",
  // metadataPercent()
  "meta_audio", "meta_artwork", "meta_working_files", "meta_lyric", "meta_mv", "meta_doc",
  // uploadPercent()
  "link_lbm", "link_share", "smartlink", "gate_pre_order", "link_preorder",
  // pitchingSummary()/pitchingStatusFor()
  "priority_pitching", "pitching_status_spotify", "pitching_status_apple", "pitching_status_nct", "pitching_status_zing",
  // Round 88 — Copyright Checklist compiled summary subrow
  "copyright_checklist",
  // Round 435 — needed so the summary subrow below can tell whether
  // copyright_checklist is actually this release's live source of truth
  // (Single) or a stale, no-longer-edited leftover (EP/Album — see the
  // Round 435 fix comment right below).
  "single_album_ep",
  // Round 261 — per-subteam tags, {subteamName: boolean}. Round 262
  // retired the single cycling project_tag/project_tag_locked columns
  // (Round 258/260) in favor of this generic map — Marketing's old
  // INDIE/VPOP/ENVI/VIEENT values are now just 4 subteam_tags entries,
  // same shape as any other team's subteam tag.
  "subteam_tags", "subteam_tags_locked",
  // Round 294 — project rights-type tag (PRJ_INHOUSE/LICENSED/OWNED),
  // kept as the legacy fallback source — see lib/releaseTags.js's
  // effectiveReleaseTags(). Round 319 — the real, current tag storage,
  // OPS/AR/Marketing/Legal-visible (see canViewReleaseTags).
  "project_rights_type", "tags",
  // Round 302 — the dashboard's own AR PIC, separate from the New Release
  // Setup/Upload workstation's own OPS PIC (workstation_assignments).
  "ar_pic_profile_id",
  // Round 396 — Split Share's entries (lib/GateFields.js's split_share_
  // entries editor), for the small "label (%), label2 (%)" subrow under
  // the Label column's main value — see splitShareSummary()/case "label"
  // below.
  "split_share_entries",
].join(", ");
// Round 590 — the select list the widened export needs: the dashboard's own columns + every detail column (deduplicated)
const EXPORT_SELECT = [...new Set([...RELEASE_COLUMNS.split(", "), ...EXPORT_SELECT_COLUMNS])].join(", ");

// Mirrors app/workstation/pitching/page.js's DONE_VALUE/CANCEL_VALUES so the
// dashboard's "Status Pitching" column agrees with the Pitching workstation
// about what "done"/"cancelled" mean, instead of drifting into its own
// definition.
const PITCHING_DONE_VALUE = "Đã pitching";
const PITCHING_CANCEL_VALUES = ["Không thực hiện", "Không hỗ trợ"];
const PITCHING_TYPE_KEYS = ["priority", "spotify", "apple", "nct", "zing"]; // round 79 — Apple joined as a real tracked platform

function pitchingStatusFor(release, key) {
  if (key === "priority") return release?.priority_pitching;
  if (key === "spotify") return release?.pitching_status_spotify;
  if (key === "apple") return release?.pitching_status_apple;
  if (key === "nct") return release?.pitching_status_nct;
  if (key === "zing") return release?.pitching_status_zing;
  return null;
}

// Round 396 — "on the dashboard index, inside column label -> add label
// marked in share syntax 'label (%), label 2 (%)' smaller under main
// label". Same summary format lib/GateFields.js's own Split Share panel
// already shows above its "Split Share →" button
// (`${e.shared_label || "—"} (${e.percentage || "?"}%)`) — reused here
// verbatim so the two places agree on how a split reads, rather than
// inventing a second phrasing for the same data.
function splitShareSummary(entries) {
  if (!entries || entries.length === 0) return null;
  return entries.map((e) => `${e.shared_label || "—"} (${e.percentage || "?"}%)`).join(", ");
}

// "Status Pitching" summary for a release, given the selected types from its
// Pitching ticket (ticket.data — see app/releases/[id]/page.js's
// pitchingTypesDraft) and the per-type status columns on the release itself.
function pitchingSummary(release, ticketData) {
  if (!ticketData) return { label: "Not requested", tone: "gray" };
  const types = PITCHING_TYPE_KEYS.filter((k) => ticketData[k]);
  if (types.length === 0) return { label: "Not requested", tone: "gray" };
  if (types.every((k) => pitchingStatusFor(release, k) === PITCHING_DONE_VALUE)) return { label: "Done", tone: "orange" };
  if (types.every((k) => PITCHING_CANCEL_VALUES.includes(pitchingStatusFor(release, k)))) return { label: "Cancelled", tone: "gray" };
  return { label: "In Progress", tone: "yellow" };
}

// Round 268 — the old NOTE right here flagged this as unverified, and it
// turned out to be wrong: confirmed live, the "Today" stat card/filter was
// showing releases dated YESTERDAY (by local calendar), not today, for
// anyone in a timezone ahead of UTC (the team is GMT+7). Root cause: `iso()`
// below used to be `d.toISOString()`, which converts a local Date to a UTC
// INSTANT first — local midnight at GMT+7 becomes `...T17:00:00.000Z`,
// still the PREVIOUS UTC calendar day. `release_date` is a plain `date`
// column, and Postgres casts an incoming ISO string against a `date` column
// by taking its literal date part as written (dates have no timezone to
// re-interpret by) — so `startOfToday` silently became yesterday's date the
// moment it crossed that cast, and every boundary built the same way
// (This Week/Month, Pre-Release, Released, Post-Release) inherited the same
// one-day shift. Fixed by formatting the LOCAL calendar date directly as
// "YYYY-MM-DD" (matching release_date's own format and how
// dateRangeStart/dateRangeEnd below already work) instead of ever going
// through a UTC instant — see `dateStr` below, which replaced the old
// `iso` helper in both loadStats() and buildListQuery().
//
// Local-calendar boundaries, same math the old client `stats` useMemo used
// (now.getDate()/getDay()/getMonth() are all local-time getters).
function calendarBounds() {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfToday.getDate() + 1);
  // Round 669 — the week runs Monday → Sunday (getDay(): 0 = Sunday, so Sunday counts as day 7)
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  startOfWeek.setHours(0, 0, 0, 0);
  const startOfNextWeek = new Date(startOfWeek);
  startOfNextWeek.setDate(startOfWeek.getDate() + 7);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  return { now, startOfToday, startOfTomorrow, startOfWeek, startOfNextWeek, startOfMonth, startOfNextMonth, sevenDaysAgo };
}

// Local calendar date as "YYYY-MM-DD" — deliberately NOT toISOString(),
// which would shift to a UTC instant first (see the long comment on
// calendarBounds above for why that broke the Today/Week/Month stat cards).
// release_date is a plain `date` column, and this format is exactly what
// it, and dateRangeStart/dateRangeEnd's filter inputs, already use.
function dateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function countReleases(build) {
  let q = supabase.from("releases").select("id", { count: "exact", head: true }).is("cancelled_at", null);   // Round 669 — cancelled products are not counted
  q = build(q);
  const { count, error } = await q;
  if (error) throw error;
  return count || 0;
}

// The 6 stat cards + 2 channel cards — 9 independent head-only counts,
// fired together. Deliberately does NOT depend on the page's active
// filters (statusFilter/channelFilter/etc.) — matches the original
// behavior where these always reflected the WHOLE table, not the current
// filtered view (a stat card's job here is "how many total", the filters
// below are a separate, independent lens onto the list).
async function loadStats() {
  const b = calendarBounds();
  const [total, today, thisWeek, thisMonth, preRelease, released, postRelease, viennt, envi] = await Promise.all([
    countReleases((q) => q),
    countReleases((q) => q.gte("release_date", dateStr(b.startOfToday)).lt("release_date", dateStr(b.startOfTomorrow))),
    countReleases((q) => q.gte("release_date", dateStr(b.startOfWeek)).lt("release_date", dateStr(b.startOfNextWeek))),
    countReleases((q) => q.gte("release_date", dateStr(b.startOfMonth)).lt("release_date", dateStr(b.startOfNextMonth))),
    countReleases((q) => q.gt("release_date", dateStr(b.now))),
    countReleases((q) => q.lte("release_date", dateStr(b.now)).gte("release_date", dateStr(b.sevenDaysAgo))),
    countReleases((q) => q.lt("release_date", dateStr(b.sevenDaysAgo))),
    countReleases((q) => q.eq("requester_segment", "VIEENT")),
    countReleases((q) => q.eq("requester_segment", "ENVI")),
  ]);
  return {
    total, today, thisWeek, thisMonth, preRelease, released, postRelease,
    byChannel: { VIEENT: viennt, ENVI: envi },
  };
}

// Real SELECT DISTINCT isn't exposed through the Supabase JS client — this
// pulls just the `project_type` column (one skinny column, not the whole
// row) capped at a generous row count and dedupes client-side. Good enough
// for a filter dropdown: project_type is a small, reused vocabulary (a
// handful of literal pipeline-stage/package-type strings — see
// PIPELINE_STAGES in app/releases/[id]/page.js), so any real value is
// overwhelmingly likely to show up well within this cap even on a huge
// table — this is NOT a guarantee of true completeness the way a real
// `SELECT DISTINCT` would be, just a practical stand-in.
async function loadTypeOptions() {
  const { data } = await supabase.from("releases").select("project_type").not("project_type", "is", null).limit(5000);
  return [...new Set((data || []).map((r) => r.project_type).filter(Boolean))].sort();
}

// Round 323 — tag filter autocomplete source: every PRJ/PUB/LBL code
// (always offered, regardless of whether any release currently carries
// one — see allCategoryTagOptions()) plus every distinct freeform tag
// actually in use (same "capped select, dedupe client-side, not a real
// SELECT DISTINCT" practical stand-in as loadTypeOptions() above —
// getDisplayTags/getFreeTags already exclude Marketing's subteam names
// and the internal migration marker, so neither can leak into this
// list or become filterable by a non-Marketing viewer).
async function loadTagOptions() {
  const { data } = await supabase.from("releases").select("tags").not("tags", "is", null).limit(5000);
  const freeSet = new Set();
  (data || []).forEach((r) => getFreeTags(r.tags).forEach((t) => freeSet.add(t)));
  const freeOptions = [...freeSet].sort().map((t) => ({ value: t, label: t }));
  return [...allCategoryTagOptions(), ...freeOptions];
}

// PostgREST's `.or()` filter syntax uses `,` to separate conditions and
// `(`/`)` to group them — both are completely ordinary characters in real
// release titles ("State Lines, Pt. 2", "Deluxe (2024)"), so the raw search
// text can't go into the filter string unescaped or it desyncs PostgREST's
// own parser (not just a wrong-match risk — a real query error). PostgREST's
// fix for this is documented: wrap the value in double quotes, and escape
// any literal backslash/double-quote inside it. Applies to both the ilike
// substring value and the imatch regex pattern — quoting only affects how
// PostgREST's filter-string tokenizer reads the value, not what the
// operator itself receives, so a regex pattern that legitimately uses ()
// or {1,2} still works as a regex once unquoted server-side.
function escapeOrFilterValue(v) {
  return `"${String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

// Builds the filtered/sorted/paginated releases query. Shared by the real
// fetch and by the regex-invalid-pattern fallback below.
function buildListQuery({ page, pageSize, sort, filters, searchMode, searchQuery, columns }) {
  let q = supabase.from("releases").select(columns || RELEASE_COLUMNS, { count: "exact" });

  const b = calendarBounds();
  if (filters.createdFilter === "today") q = q.gte("release_date", dateStr(b.startOfToday)).lt("release_date", dateStr(b.startOfTomorrow));
  if (filters.createdFilter === "week") q = q.gte("release_date", dateStr(b.startOfWeek)).lt("release_date", dateStr(b.startOfNextWeek));
  if (filters.createdFilter === "month") q = q.gte("release_date", dateStr(b.startOfMonth)).lt("release_date", dateStr(b.startOfNextMonth));
  if (filters.statusFilter === "preRelease") q = q.gt("release_date", dateStr(b.now));
  if (filters.statusFilter === "released") q = q.lte("release_date", dateStr(b.now)).gte("release_date", dateStr(b.sevenDaysAgo));
  if (filters.statusFilter === "postRelease") q = q.lt("release_date", dateStr(b.sevenDaysAgo));
  if (filters.channelFilter) q = q.eq("requester_segment", filters.channelFilter);
  if (filters.typeFilter) q = q.eq("project_type", filters.typeFilter);
  if (filters.labelFilter) q = q.eq("label", filters.labelFilter);
  // Round 323 — tag filter. Matches against the real `tags` array only
  // (Postgres array-contains) — a release that hasn't been through the
  // Round 319/321 SQL backfill yet (still on legacy project_rights_type/
  // subteam_tags alone) won't match here until that backfill runs, same
  // "tags is the going-forward source of truth" tradeoff the rest of
  // this system already accepts.
  if (filters.tagFilter) q = q.contains("tags", [filters.tagFilter]);
  // Round 669 — PIC (AR PIC), team tag (INDIE / VPOP / ENVI / VIEENT / CAPCUT, also for releases not yet folded into `tags`), cancelled products
  if (filters.picFilter) q = filters.picFilter === "__none" ? q.is("ar_pic_profile_id", null) : q.eq("ar_pic_profile_id", filters.picFilter);
  if (filters.teamTagFilter) { const tt = String(filters.teamTagFilter).replace(/[^A-Za-z0-9_]/g, ""); q = q.or(`tags.cs.{${tt}},subteam_tags->>${tt}.eq.true`); }
  q = filters.cancelledOnly ? q.not("cancelled_at", "is", null) : q.is("cancelled_at", null);
  if (filters.dateRangeStart) q = q.gte("release_date", filters.dateRangeStart);
  if (filters.dateRangeEnd) q = q.lte("release_date", filters.dateRangeEnd);
  q = applyAdvFilters(q, filters.adv);   // Round 590 — advanced filter panel

  if (searchQuery) {
    const op = searchMode === "regex" ? "imatch" : "ilike";
    const rawVal = searchMode === "regex" ? searchQuery : `%${searchQuery}%`;
    const val = escapeOrFilterValue(rawVal);
    q = q.or(`title.${op}.${val},main_artist.${op}.${val},label.${op}.${val},did.${op}.${val}`);   // Round 740 — DID is searchable too
  }

  const sortKey = sort?.key || "release_date";
  const sortAsc = sort ? sort.dir === "asc" : false; // default: release date, newest first — matches the old useSortableRows default
  if (sortKey === "status") {
    // Round 900 — the Status column is computed (lib/releaseStatusChips.js); the database can only approximate it: stored status (Hoàn thành last), then upload sent, then marketing sent.
    // A product whose only started action is a pitching ticket still sorts with "not started" (that ticket lives in another table).
    q = q.order("status", { ascending: sortAsc }).order("requested", { ascending: sortAsc }).order("package_ticket_sent", { ascending: sortAsc }).order("id", { ascending: true });
  } else {
    q = q.order(sortKey, { ascending: sortAsc }).order("id", { ascending: true });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return q.range(from, to);
}

// Round 224 restore/save (see the two effects near the bottom of the
// component) still needs a plain object shape to read/write — unchanged
// from before other than dropping the fields that no longer exist
// (nothing removed here, sort/page/filters are all still real state).
function currentDashboardState({ search, statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv, page, pageSize, sort }) {
  return { search, statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv, page, pageSize, sort };
}

export default function ReleasesDashboard() {
  const [releases, setReleases] = useState([]); // current PAGE only, not the whole table
  const [totalRows, setTotalRows] = useState(0);
  const [bookingPct, setBookingPct] = useState({}); // release_id -> %, scoped to current page
  const [pitchingData, setPitchingData] = useState({}); // did -> pitching ticket's data, scoped to current page
  const [albumNameByDid, setAlbumNameByDid] = useState(new Map()); // scoped to current page's parent DIDs
  const [labelTagsByName, setLabelTagsByName] = useState({}); // Round 320 — label_name -> { default_lbl_tag }, scoped to current page
  const [trackCopyrightByRelease, setTrackCopyrightByRelease] = useState({}); // Round 435 — release_id -> {declared, total}, EP/Album only, scoped to current page
  const [labels, setLabels] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [productTagSets, setProductTagSets] = useState({}); // small, unfiltered — see fetchProductTagSets
  const [stats, setStats] = useState({ total: 0, today: 0, thisWeek: 0, thisMonth: 0, preRelease: 0, released: 0, postRelease: 0, byChannel: { VIEENT: 0, ENVI: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingChannel, setSavingChannel] = useState(null); // release id currently being saved

  const [statusFilter, setStatusFilter] = useState(null); // "preRelease" | "released" | "postRelease"
  const [createdFilter, setCreatedFilter] = useState(null); // "today" | "week" | "month"
  const [channelFilter, setChannelFilter] = useState(null); // "VIEENT" | "ENVI" (from stat click or dropdown, same state)
  const [typeFilter, setTypeFilter] = useState("");
  const [labelFilter, setLabelFilter] = useState("");
  const [adv, setAdv] = useState({});        // Round 590 — advanced filter panel values { fieldKey: value }
  const [advOpen, setAdvOpen] = useState(false);
  const [picFilter, setPicFilter] = useState(""); // Round 669 — AR PIC profile id | "__none"
  const [teamTagFilter, setTeamTagFilter] = useState(""); // Round 669 — INDIE / VPOP / ENVI / VIEENT / CAPCUT
  const [cancelledOnly, setCancelledOnly] = useState(false); // Round 669 — show only cancelled products (default: hidden)
  const [picOptions, setPicOptions] = useState([]);
  const [tagFilter, setTagFilter] = useState(""); // a tag code/value, e.g. "PUB_VCPMC" or a freeform tag string
  const [tagOptions, setTagOptions] = useState([]); // [{value, label}] — autocomplete source, see loadTagOptions()
  const [search, setSearch] = useState(""); // regex tested server-side against main_artist, title, label, did
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateRangeStart, setDateRangeStart] = useState("");
  const [dateRangeEnd, setDateRangeEnd] = useState("");
  const [savingSubteam, setSavingSubteam] = useState(null); // `${releaseId}:${subteamName}` currently being saved
  const [summaryPopupFor, setSummaryPopupFor] = useState(null); // release id whose admin summary popup is open
  const [hoverRelease, setHoverRelease] = useState(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  // Round 417 — Bulk Import Releases popup visibility, admin-gated (see
  // the trigger button in the topRow below).
  const [showBulkImport, setShowBulkImport] = useState(false);

  const { profile } = useAuth();
  // Per explicit correction — "tags only for marketing please", then
  // "is making a new subteam config like this better, or hardcode will
  // be better" — Marketing's 4 tag names are now a hardcoded constant
  // (lib/projectTags.js's MARKETING_SUBTEAM_TAGS), not read from the
  // SUBTEAM config table, since other code already hardcodes these exact
  // 4 strings (the automatic Indie auto-flag, the pill color map) and a
  // rename via the table would silently desync from those. No fetch
  // needed here anymore.
  // Round 261 — which subteam column(s), if any, THIS viewer gets on the
  // left of the table. Empty for anyone who isn't a Marketing team lead
  // with a subteam set (or dev).
  const visibleSubteams = visibleSubteamsFor(profile, MARKETING_SUBTEAM_TAGS);
  // Round 262 item 2 — admin on Marketing gets ONE collapsed column for
  // Marketing's subteams (view-only popup) instead of per-subteam
  // columns.
  const showAdminSummaryColumn = canViewSubteamSummaryColumn(profile, SUBTEAM_TAG_TEAM);
  // Round 319 — unified release tags column (PRJ/PUB/LBL + freeform —
  // see lib/releaseTags.js), replacing the old PRJ-only column. Read-only
  // here on the index per explicit spec ("index page, new tag column" —
  // editing happens on the release detail page's header only); furthest
  // left, same position the old PRJ-only column had.
  const showReleaseTagsColumn = canViewReleaseTags(profile);
  // Round 302 — the dashboard's own AR PIC column, separate from the New
  // Release Setup/Upload workstation's own OPS PIC. AR/dev/admin only,
  // same "view and edit share one gate" shape as the tag above.
  const showArPicColumn = canViewReleaseArPic(profile);
  const canEditArPicHere = canEditReleaseArPic(profile);
  const [arPicProfiles, setArPicProfiles] = useState([]);
  useEffect(() => {
    if (!supabase || !showArPicColumn) return;
    rosterQuery(supabase, "email").order("name").then(({ data }) => {   // Round 743 — rosterQuery also loads segment2 / segments_extra, so people on more than one team show up in the PIC list
      setArPicProfiles(filterProfilesByTeam(data || [], "AR"));
    });
  }, [showArPicColumn]);
  useEffect(() => {   // Round 669 — the PIC filter works for everybody who can open the dashboard
    if (!supabase) return;
    rosterQuery(supabase).order("name").then(({ data }) => setPicOptions(filterProfilesByTeam(data || [], "AR")));
  }, []);

  async function updateArPic(release, profileId) {
    logPicReassign({ actor: profile?.id, entity: "release", entityId: release.id, before: release.ar_pic_profile_id ?? null, after: profileId || null });
    const { error: err } = await supabase.from("releases").update({ ar_pic_profile_id: profileId || null }).eq("id", release.id);
    if (!err) {
      setReleases((rows) => rows.map((r) => (r.id === release.id ? { ...r, ar_pic_profile_id: profileId || null } : r)));
    }
  }

  // Round 318 — general-purpose column visibility/reorder picker (see
  // lib/ColumnVisibility.js), first applied here. Column list mirrors
  // this table's existing default header order exactly, so turning the
  // feature on changes nothing visually until someone actually opens the
  // picker. `did` and `name` are `required: true` — they're the two
  // columns that link into the release detail page, so hiding both would
  // leave a row with no way to click into it (still fully reorderable,
  // just not hideable). Every other column here was already gated by
  // permission above (showReleaseTagsColumn, showArPicColumn,
  // visibleSubteams, showAdminSummaryColumn) — this list only ever
  // contains columns the viewer is allowed to see in the first place;
  // the picker adds a "do I want to see it right now" layer on top.
  const releaseColumnDefs = useMemo(() => {
    const cols = [];
    if (showReleaseTagsColumn) cols.push({ key: "tags", label: "Tags" });
    if (showArPicColumn) cols.push({ key: "arPic", label: "AR PIC" });
    visibleSubteams.forEach((s) => cols.push({ key: `subteam:${s}`, label: `${s} tag` }));
    if (showAdminSummaryColumn) cols.push({ key: "adminSummary", label: `${profile?.segment || "Team"} Tags (summary)` });
    cols.push({ key: "did", label: "DID", required: true });
    cols.push({ key: "channel", label: "Channel" });
    cols.push({ key: "package", label: "Package" });
    cols.push({ key: "label", label: "Label" });
    cols.push({ key: "name", label: "Name", required: true });
    cols.push({ key: "artist", label: "Artist" });
    cols.push({ key: "release", label: "Release" });
    cols.push({ key: "status", label: "Status" });
    cols.push({ key: "statusPitching", label: "Status Pitching" });
    cols.push({ key: "metadata", label: "Metadata" });
    cols.push({ key: "booking", label: "Booking" });
    cols.push({ key: "upload", label: "Upload" });
    return cols;
  }, [showReleaseTagsColumn, showArPicColumn, visibleSubteams, showAdminSummaryColumn, profile?.segment]);
  const colVis = useColumnVisibility("releases-index", releaseColumnDefs, profile?.id);

  const [sort, setSort] = useState(null); // null = default (release date desc) | { key, dir }
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const [refreshing, setRefreshing] = useState(false);

  function toggleSort(key) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
    setPage(1);
  }
  function resetSort() {
    setSort(null);
  }
  const isDefault = sort === null;

  // Debounce search — 350ms of no typing before it becomes a query. Also
  // resets to page 1 whenever the effective search term actually changes
  // (a stale page number past the new, smaller result set would otherwise
  // render empty).
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const filters = useMemo(
    () => ({ statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv }),
    [statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv]
  );

  // Fires the actual list query, with the invalid-regex fallback baked in.
  // Returns { rows, total } so the caller (both the main effect and the
  // sessionStorage-restore path) can share one implementation.
  async function fetchListPage({ page, pageSize, sort, filters, searchTerm, columns }) {
    if (searchTerm) {
      const attempt = await buildListQuery({ page, pageSize, sort, filters, searchMode: "regex", searchQuery: searchTerm, columns });
      if (!attempt.error) return { rows: attempt.data || [], total: attempt.count || 0 };
      // Invalid regex (Postgres rejects it as a bad `~*` pattern) — same
      // "fall back to a plain substring match" the old client try/catch
      // around `new RegExp` did.
      const fallback = await buildListQuery({ page, pageSize, sort, filters, searchMode: "substring", searchQuery: searchTerm, columns });
      if (fallback.error) throw fallback.error;
      return { rows: fallback.data || [], total: fallback.count || 0 };
    }
    const result = await buildListQuery({ page, pageSize, sort, filters, searchMode: "substring", searchQuery: "", columns });
    if (result.error) throw result.error;
    return { rows: result.data || [], total: result.count || 0 };
  }

  // Round 417 — export whatever the CURRENT filters/search/sort match,
  // not just this page's on-screen slice (this page moved to real
  // server-side pagination in Round 247 — see that round's comment block
  // above RELEASE_COLUMNS — so `releases` in state is only ever one
  // page). Reuses fetchListPage's own query-building + regex-fallback
  // logic verbatim, just paged at 1000/request instead of the UI's
  // pageSize, accumulating until a page comes back short (same loop
  // shape as lib/helpers.js's fetchAllRows, adapted here since the
  // query needs the live filters/sort/search, not a fixed builder).
  // Round 741 — products with no pending/confirmed rights declaration, each with its /newproject/<token> link; uses the dashboard's release-date range when set
  async function exportMissingRights() {
    const { data: sd } = await supabase.auth.getSession();
    const qs = new URLSearchParams({ missing: "1", ...(dateRangeStart ? { from: dateRangeStart } : {}), ...(dateRangeEnd ? { to: dateRangeEnd } : {}) });
    const res = await fetch(`/api/rights-declaration/admin?${qs}`, { headers: { Authorization: `Bearer ${sd?.session?.access_token || ""}` } });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
    return j.rows || [];
  }

  async function exportMatchingReleases() {
    const EXPORT_PAGE_SIZE = 1000;
    let all = [];
    let p = 1;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { rows } = await fetchListPage({ page: p, pageSize: EXPORT_PAGE_SIZE, sort, filters, searchTerm: debouncedSearch, columns: EXPORT_SELECT });
      all = all.concat(rows);
      if (rows.length < EXPORT_PAGE_SIZE) break;
      p++;
    }
    // Round 900 — the computed Status needs each product's pitching ticket (same lookup the on-screen "Status Pitching" column uses)
    try {
      const { data: pt } = await supabase.from("ticket_tabs").select("id").eq("key", "pitching").single();
      const map = {};
      const dids = all.map((r) => r.did).filter(Boolean);
      for (let i = 0; pt && i < dids.length; i += 150) {
        const { data: tix } = await supabase.from("tickets").select("data").eq("tab_id", pt.id).is("deleted_at", null).filter("data->>releaseId", "in", `(${dids.slice(i, i + 150).join(",")})`);
        (tix || []).forEach((t) => { if (t.data?.releaseId) map[t.data.releaseId] = t.data; });
      }
      all.forEach((r) => { r.__status = releaseStatus(r, pitchingSummary(r, map[r.did]).label); });
    } catch { /* export still works; the Status columns just stay empty */ }
    return all;
  }

  // Booking %, pitching status, and parent-album title — scoped to just
  // the rows actually on screen, instead of the whole table (see the
  // Round 247 comment block above RELEASE_COLUMNS for why).
  async function loadPageJoins(rows, { includeLabelTags } = {}) {
    const releaseIds = rows.map((r) => r.id);
    const dids = rows.map((r) => r.did).filter(Boolean);
    const parentDids = [...new Set(rows.map((r) => r.pseudo_package_parent_did).filter(Boolean))];
    // Round 320 — label names of just THIS page's rows, for the LBL
    // reference-default fallback in the Tags column (see
    // lib/releaseTags.js's displayTagsWithLblFallback). Skipped
    // entirely for a viewer who can't see the Tags column at all
    // (includeLabelTags is showReleaseTagsColumn from the caller).
    const labelNames = includeLabelTags ? [...new Set(rows.map((r) => r.label).filter(Boolean))] : [];
    // Round 435 — this page's own EP/Album rows, whose "name" cell shows an
    // "x/y tracks declared" count instead of the (stale, no-longer-edited)
    // release-level copyright summary — see the render-side comment further
    // down for why. Single releases don't need this fetch at all.
    const epAlbumReleaseIds = rows.filter((r) => r.single_album_ep && r.single_album_ep !== "Single").map((r) => r.id);

    const [bookingsResult, pitchTabResult, parentsResult, labelTagsResult, trackCopyrightResult] = await Promise.all([
      releaseIds.length ? supabase.from("media_booking_entries").select("release_id, status").in("release_id", releaseIds) : Promise.resolve({ data: [] }),
      supabase.from("ticket_tabs").select("id").eq("key", "pitching").single(),
      parentDids.length ? supabase.from("releases").select("did, title").in("did", parentDids) : Promise.resolve({ data: [] }),
      labelNames.length ? supabase.from("labels").select("label_name, default_lbl_tag").in("label_name", labelNames) : Promise.resolve({ data: [] }),
      epAlbumReleaseIds.length
        ? supabase.from("release_tracks").select("release_id, copyright_checklist").in("release_id", epAlbumReleaseIds)
        : Promise.resolve({ data: [] }),
    ]);

    const grouped = {};
    (bookingsResult.data || []).forEach((b) => {
      if (!grouped[b.release_id]) grouped[b.release_id] = { total: 0, done: 0 };
      grouped[b.release_id].total++;
      if (isBookingDone(b.status)) grouped[b.release_id].done++;
    });
    const pctMap = {};
    Object.entries(grouped).forEach(([id, g]) => (pctMap[id] = Math.round((g.done / g.total) * 100)));

    let pitchingMap = {};
    const { data: pitchTab } = pitchTabResult;
    if (pitchTab && dids.length) {
      const { data: pitchTix } = await supabase
        .from("tickets")
        .select("data")
        .eq("tab_id", pitchTab.id)
        .is("deleted_at", null)
        .filter("data->>releaseId", "in", `(${dids.join(",")})`);
      (pitchTix || []).forEach((t) => {
        const did = t.data?.releaseId;
        if (did) pitchingMap[did] = t.data;
      });
    }

    const albumMap = new Map();
    (parentsResult.data || []).forEach((r) => { if (r.did) albumMap.set(r.did, r.title); });

    const labelTagsMap = {};
    (labelTagsResult.data || []).forEach((l) => { labelTagsMap[l.label_name] = l; });

    // Round 435 — same "fully complete" bar the release detail page's own
    // Copyrights tab badge uses (Owner + Contract + Validity Period all
    // filled in, not just started — see copyrightChecklistIsComplete),
    // so this count means the same thing here as it does there.
    const trackCopyrightMap = {};
    (trackCopyrightResult.data || []).forEach((t) => {
      if (!trackCopyrightMap[t.release_id]) trackCopyrightMap[t.release_id] = { declared: 0, total: 0 };
      trackCopyrightMap[t.release_id].total++;
      if (copyrightChecklistIsComplete(t.copyright_checklist)) trackCopyrightMap[t.release_id].declared++;
    });

    return { bookingPct: pctMap, pitchingData: pitchingMap, albumNameByDid: albumMap, labelTagsByName: labelTagsMap, trackCopyrightByRelease: trackCopyrightMap };
  }

  async function runLoad({ page, pageSize, sort, filters, searchTerm, isRefresh } = {}) {
    try {
      const { rows, total } = await fetchListPage({ page, pageSize, sort, filters, searchTerm });
      const joins = await loadPageJoins(rows, { includeLabelTags: showReleaseTagsColumn });
      setReleases(rows);
      setTotalRows(total);
      setBookingPct(joins.bookingPct);
      setPitchingData(joins.pitchingData);
      setAlbumNameByDid(joins.albumNameByDid);
      setLabelTagsByName(joins.labelTagsByName);
      setTrackCopyrightByRelease(joins.trackCopyrightByRelease);
      // A filter/search narrowed things (or pageSize changed) while sitting
      // on a later page — snap back into range instead of an empty table
      // with no obvious way back. Same guard usePagination used to do
      // client-side.
      const totalPagesNow = Math.max(1, Math.ceil(total / pageSize));
      if (page > totalPagesNow) setPage(totalPagesNow);
    } catch (err) {
      setError(err.message || "Failed to load.");
    } finally {
      setLoading(false);
      if (isRefresh) setRefreshing(false);
    }
  }

  // Restore remembered filters/sort/page — applied once, right after
  // mount, before the first fetch ever fires (see the skip-first-run guard
  // on the main fetch effect below), same "no visible flicker" ordering as
  // before. Deliberately NOT a useState lazy initializer — this page
  // prerenders statically (no sessionStorage at build time), so seeding
  // state at construction time would disagree with the prerendered HTML
  // and trip a hydration mismatch.
  const restoredRef = useRef(false);
  const pendingScrollRef = useRef(null);
  useEffect(() => {
    const saved = readStartState();
    if (saved) {
      if (saved.search) { setSearch(saved.search); setDebouncedSearch(saved.search); }
      if (saved.statusFilter) setStatusFilter(saved.statusFilter);
      if (saved.createdFilter) setCreatedFilter(saved.createdFilter);
      if (saved.channelFilter) setChannelFilter(saved.channelFilter);
      if (saved.typeFilter) setTypeFilter(saved.typeFilter);
      if (saved.labelFilter) setLabelFilter(saved.labelFilter);
      if (saved.tagFilter) setTagFilter(saved.tagFilter);
      if (saved.picFilter) setPicFilter(saved.picFilter);
      if (saved.teamTagFilter) setTeamTagFilter(saved.teamTagFilter);
      if (saved.cancelledOnly) setCancelledOnly(true);
      if (saved.dateRangeStart) setDateRangeStart(saved.dateRangeStart);
      if (saved.dateRangeEnd) setDateRangeEnd(saved.dateRangeEnd);
      if (saved.adv && typeof saved.adv === "object") { setAdv(saved.adv); if (Object.keys(saved.adv).length) setAdvOpen(true); }
      if (saved.page) setPage(saved.page);
      if (saved.pageSize) setPageSize(saved.pageSize);
      if (saved.sort) setSort(saved.sort);
      if (typeof saved.scrollY === "number") pendingScrollRef.current = saved.scrollY;
    }
    restoredRef.current = true;
    if (!supabase) return;
    Promise.all([supabase.from("labels").select("label_name").order("label_name"), loadTypeOptions(), loadTagOptions(), fetchProductTagSets(supabase), loadStats()]).then(
      ([labelsResult, types, tagOpts, tagSets, statsResult]) => {
        setLabels(labelsResult.data || []);
        setTypeOptions(types);
        setTagOptions(tagOpts);
        setProductTagSets(tagSets);
        setStats(statsResult);
      }
    );
    const restored = readStartState();
    runLoad({
      page: restored?.page || 1,
      pageSize: restored?.pageSize || 50,
      sort: restored?.sort || null,
      filters: {
        statusFilter: restored?.statusFilter || null,
        createdFilter: restored?.createdFilter || null,
        channelFilter: restored?.channelFilter || null,
        typeFilter: restored?.typeFilter || "",
        labelFilter: restored?.labelFilter || "",
        tagFilter: restored?.tagFilter || "",
        picFilter: restored?.picFilter || "",
        teamTagFilter: restored?.teamTagFilter || "",
        cancelledOnly: !!restored?.cancelledOnly,
        dateRangeStart: restored?.dateRangeStart || "",
        dateRangeEnd: restored?.dateRangeEnd || "",
        adv: restored?.adv && typeof restored.adv === "object" ? restored.adv : {},
      },
      searchTerm: restored?.search || "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every subsequent filter/sort/page/search change — skips the very first
  // run (mount is handled above, using the restored values directly, so
  // this doesn't double-fetch on load).
  useEffect(() => {
    if (!restoredRef.current) return;
    setLoading(true);
    runLoad({ page, pageSize, sort, filters, searchTerm: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, sort, filters, debouncedSearch]);

  // Any filter/search/sort change (not a page/pageSize change) snaps back
  // to page 1 — same behavior the old client-side filtering had for free
  // (a narrower array just naturally re-clamped via usePagination's own
  // effect); now explicit since filters and page are independent queries.
  const firstFilterRunRef = useRef(true);
  useEffect(() => {
    if (firstFilterRunRef.current) { firstFilterRunRef.current = false; return; }
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, debouncedSearch, sort]);

  function refresh() {
    setRefreshing(true);
    runLoad({ page, pageSize, sort, filters, searchTerm: debouncedSearch, isRefresh: true });
    loadStats().then(setStats);
  }

  // Scroll restore has to wait for the real content to actually be on the
  // page (rows rendered) — applying it while still showing "Loading…"
  // would just get overwritten by the layout shift once data arrives.
  useEffect(() => {
    if (loading || pendingScrollRef.current == null) return;
    const y = pendingScrollRef.current;
    pendingScrollRef.current = null;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [loading]);

  // Latest filter/sort/page state, mirrored into a ref on every render so
  // the unmount-time write below (a stable-identity effect, see its own
  // empty dep array) always sees the CURRENT values instead of whatever
  // they were at mount.
  const latestDashboardStateRef = useRef(null);
  latestDashboardStateRef.current = currentDashboardState({ search, statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv, page, pageSize, sort });
  useEffect(() => {
    return () => {
      writeDashboardState({ ...latestDashboardStateRef.current, scrollY: window.scrollY });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const anyStatClickFilter = statusFilter || channelFilter || createdFilter;
  // Round 590 — the advanced panel shows ONE set of values: its own fields + the filters that already live in separate state
  // (type / channel / stage / created / tag, which the stat cards and the old dropdowns set). onAdvChange routes each key home.
  const advValues = { ...adv, project_type: typeFilter, requester_segment: channelFilter || "", stage: statusFilter || "", created: createdFilter || "", tag: tagFilter };
  function onAdvChange(key, value) {
    if (key === "project_type") setTypeFilter(value);
    else if (key === "requester_segment") setChannelFilter(value || null);
    else if (key === "stage") setStatusFilter(value || null);
    else if (key === "created") setCreatedFilter(value || null);
    else if (key === "tag") setTagFilter(value);
    else setAdv((cur) => { const n = { ...cur }; if (value === "" || value == null) delete n[key]; else n[key] = value; return n; });
  }
  function clearAdv() { setAdv({}); setTypeFilter(""); setChannelFilter(null); setStatusFilter(null); setCreatedFilter(null); setTagFilter(""); setPicFilter(""); setTeamTagFilter(""); setCancelledOnly(false); }
  const advCount = FILTER_FIELDS.filter((x) => advValues[x.key] !== undefined && advValues[x.key] !== null && advValues[x.key] !== "").length;
  const advCoreOptions = {
    project_type: typeOptions.map((x) => [x, x]),
    requester_segment: CHANNELS.map((x) => [x, x]),
    stage: [["preRelease", "Pre-release"], ["released", "Release"], ["postRelease", "Post-release"]],
    created: [["today", "Today"], ["week", "This week"], ["month", "This month"]],
  };

  // Round 79's updateTrackDid (inline-editable EP/Album DID straight from
  // this dashboard row) was removed in round 86 item 2 — the column it fed
  // is now hidden here entirely (see the "Album Name" column below); the
  // field itself is untouched and still editable from the release detail
  // page.
  async function updateChannel(release, value) {
    setSavingChannel(release.id);
    const { error: err } = await supabase.from("releases").update({ requester_segment: value || null }).eq("id", release.id);
    if (!err) {
      setReleases((rows) => rows.map((r) => (r.id === release.id ? { ...r, requester_segment: value || null } : r)));
    }
    setSavingChannel(null);
  }

  // Round 261 — per-subteam tag toggle, left-most columns. Plain on/off —
  // per explicit spec, turning it OFF still confirms first ("in case they
  // incorrectly unflag"). Round 262 — also sets subteam_tags_locked for
  // this subteam so a manual choice is never silently overwritten by an
  // automatic flag later (see app/releases/[id]/page.js's INDIE
  // auto-flag check, the one surviving consumer of that lock).
  async function toggleSubteamTag(release, subteamName) {
    const current = effectiveSubteamTags(release).includes(subteamName);
    const next = !current;
    if (current && !next) {
      const ok = window.confirm(`Turn off the "${subteamName}" tag for "${release.title}"?`);
      if (!ok) return;
    }
    const key = `${release.id}:${subteamName}`;
    setSavingSubteam(key);
    // Round 321 — storage folded into releases.tags (see
    // lib/releaseTags.js's toggledSubteamTags); subteam_tags_locked
    // stays exactly as it was, unrelated to this fold.
    const nextTags = toggledSubteamTags(release, subteamName);
    const nextLocked = { ...(release.subteam_tags_locked || {}), [subteamName]: true };
    const { error: err } = await supabase.from("releases").update({ tags: nextTags, subteam_tags_locked: nextLocked }).eq("id", release.id);
    if (!err) {
      setReleases((rows) => rows.map((r) => (r.id === release.id ? { ...r, tags: nextTags, subteam_tags_locked: nextLocked } : r)));
    }
    setSavingSubteam(null);
  }

  // Round 318 — one render function per column key, used by both the
  // header row and the "reset to default" preview so the picker's order
  // is the single source of truth for what actually renders. Each case
  // reproduces exactly what that column's <th> looked like before this
  // round's refactor — no visual change, just table-driven instead of
  // hardcoded inline.
  function renderColumnHeader(col) {
    switch (col.key) {
      case "tags":
        return <th key="tags" title="PRJ/PUB/LBL + freeform tags — set on the release detail page">Tags</th>;
      case "arPic":
        return <th key="arPic" title="AR PIC">PIC</th>;
      case "adminSummary":
        return <th key="adminSummary" title={`${profile?.segment}'s subteam tags — view only`}>{profile?.segment} Tags</th>;
      case "did":
        return <SortableTh key="did" label="DID" sortKey="did" sort={sort} onToggle={toggleSort} />;
      case "channel":
        return <SortableTh key="channel" label="Channel" sortKey="requester_segment" sort={sort} onToggle={toggleSort} />;
      case "package":
        return <SortableTh key="package" label="Package" sortKey="release_category" sort={sort} onToggle={toggleSort} />;
      case "label":
        return <SortableTh key="label" label="Label" sortKey="label" sort={sort} onToggle={toggleSort} />;
      case "name":
        return <SortableTh key="name" label="Name" sortKey="title" sort={sort} onToggle={toggleSort} style={{ minWidth: 260 }} />;
      case "artist":
        return <SortableTh key="artist" label="Artist" sortKey="main_artist" sort={sort} onToggle={toggleSort} />;
      case "release":
        return <SortableTh key="release" label="Release" sortKey="release_date" sort={sort} onToggle={toggleSort} />;
      case "status":
        return <SortableTh key="status" label="Status" sortKey="status" sort={sort} onToggle={toggleSort} />;
      case "statusPitching":
        return <th key="statusPitching">Status Pitching</th>;
      case "metadata":
        return <th key="metadata">Metadata</th>;
      case "booking":
        return <th key="booking">Booking</th>;
      case "upload":
        return <th key="upload">Upload</th>;
      default:
        if (col.key.startsWith("subteam:")) {
          const s = col.key.slice("subteam:".length);
          return <th key={col.key} title={`${s} tag — only visible to ${s}'s team members`}>{s}</th>;
        }
        return null;
    }
  }

  // Same "one function, one switch" shape as the header, given the
  // current row plus the 4 values that used to be computed once per row
  // right above the <tr> (pct/bpct/upct/pitching) — passed in rather than
  // recomputed per cell.
  function renderColumnCell(col, r, { pct, bpct, upct, pitching }) {
    switch (col.key) {
      case "tags": {
        const rowTags = displayTagsWithLblFallback(getDisplayTags(effectiveReleaseTags(r)), labelTagsByName[r.label]);
        return (
          <td key="tags">
            {rowTags.length === 0 ? (
              <span style={{ color: "var(--text-faint)", fontSize: 11 }}>—</span>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {rowTags.map((t) => {
                  const info = releaseTagInfo(t);
                  return (
                    <span key={t} className={`${styles.pill} ${releaseTagPillClass(styles, t)}`} title={info.requirement || info.label} style={{ fontSize: 9 }}>
                      {info.short}
                    </span>
                  );
                })}
              </div>
            )}
          </td>
        );
      }
      case "arPic":
        return (
          <td key="arPic" onClick={(e) => e.stopPropagation()}>
            {canEditArPicHere ? (
              <select
                className={styles.select}
                style={{ fontSize: 12, minWidth: "12ch" }}
                value={r.ar_pic_profile_id || ""}
                onChange={(e) => updateArPic(r, e.target.value)}
              >
                <option value="">— Unassigned —</option>
                {arPicProfiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            ) : (
              <span className={styles.pill}>{arPicProfiles.find((p) => p.id === r.ar_pic_profile_id)?.name || "Unassigned"}</span>
            )}
          </td>
        );
      case "adminSummary":
        return (
          <td key="adminSummary" onClick={(e) => e.stopPropagation()} style={{ position: "relative" }}>
            <AdminSubteamSummaryButton
              release={r}
              subteamNames={MARKETING_SUBTEAM_TAGS}
              open={summaryPopupFor === r.id}
              onToggleOpen={() => setSummaryPopupFor((cur) => (cur === r.id ? null : r.id))}
              onClose={() => setSummaryPopupFor(null)}
            />
          </td>
        );
      case "did":
        return (
          <td
            key="did"
            onMouseEnter={(e) => { setHoverRelease(r); setHoverPos({ x: e.clientX, y: e.clientY }); }}
            onMouseLeave={() => setHoverRelease(null)}
          >
            <Link href={`/releases/${r.id}`} className={styles.rowLink}>{r.did || "—"}</Link>
          </td>
        );
      case "channel":
        return (
          <td key="channel" onClick={(e) => e.stopPropagation()}>
            <select
              className={styles.select}
              style={{ minWidth: 100, opacity: savingChannel === r.id ? 0.5 : 1 }}
              value={r.requester_segment || ""}
              disabled={savingChannel === r.id}
              onChange={(e) => updateChannel(r, e.target.value)}
              title={
                r.requester_segment && !CHANNELS.includes(r.requester_segment)
                  ? `Imported value doesn't match VIEENT/ENVI exactly — pick one to fix it`
                  : undefined
              }
            >
              <option value="">—</option>
              {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
              {r.requester_segment && !CHANNELS.includes(r.requester_segment) && (
                <option value={r.requester_segment}>{r.requester_segment} (unrecognized — pick to fix)</option>
              )}
            </select>
          </td>
        );
      case "package":
        return (
          <td key="package" style={{ maxWidth: 260 }}>
            <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {r.release_category ? `${r.release_category} - ${r.project_type || "—"}` : (r.project_type || "—")}
            </div>
            {effectiveSubteamTags(r).length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                {effectiveSubteamTags(r).map((name) => (
                  <span key={name} className={`${styles.pill} ${subteamTagPillClass(styles, name)}`} style={{ fontSize: 9 }}>{name}</span>
                ))}
              </div>
            )}
          </td>
        );
      case "label": {
        const splitShare = splitShareSummary(r.split_share_entries);
        return (
          <td key="label">
            {r.label || "—"}
            {splitShare && <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 2 }}>{splitShare}</div>}
          </td>
        );
      }
      case "name":
        return (
          <td
            key="name"
            onMouseEnter={(e) => { setHoverRelease(r); setHoverPos({ x: e.clientX, y: e.clientY }); }}
            onMouseLeave={() => setHoverRelease(null)}
          >
            <Link href={`/releases/${r.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{r.title}</Link>
            {r.cancelled_at && <span className={styles.pill} style={{ marginLeft: 6, fontSize: 9, background: "rgba(255,80,80,0.18)", color: "#ff6b6b" }} title={r.cancel_reason || "Cancelled"}>{String(r.cancel_reason || "").startsWith("[PENDING]") ? "PENDING" : "CANCELLED"}</span>}
            {r.pseudo_package_parent_did && albumNameByDid.get(r.pseudo_package_parent_did) && (
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>
                {albumNameByDid.get(r.pseudo_package_parent_did)}
              </div>
            )}
            <ProductTagPills styles={styles} release={r} tagSets={productTagSets} style={{ marginTop: 4 }} />
            {/* Round 435 — "Em Muốn" (EMPQ-27092026-0071) showed a stale
                "Q1: TBU · Q2: TBU · Q3: TBU" here despite having all 5
                tracks' rights fully declared. Root cause: this subrow
                always read the release-level `copyright_checklist` column,
                but that column is only the real source of truth for a
                Single — for EP/Album, the team fills copyright in PER
                TRACK instead (see release detail page's own
                isSingleForUpload branch and CopyrightsTab, which stop
                showing/editing the release-level checklist for EP/Album
                for exactly this reason). This release started out with
                placeholder text typed into the release-level Owner fields
                before it was set up with tracks; nothing ever cleared it,
                and the per-track data it was replaced by was never
                reflected here because this subrow didn't know the
                distinction existed.
                Matching the release detail page's own rule: Single still
                shows the release-level Q1/Q2/Q3 summary (unchanged);
                EP/Album shows an "x/y tracks declared" count instead
                (confirmed by the user as sufficient — no per-right
                breakdown needed here), using the exact same
                copyrightChecklistIsComplete bar the Copyrights tab's own
                "x/y tracks fully declared" badge uses, so the two never
                disagree. total === 0 means no tracks added yet — shown
                as-is rather than "0/0", which would read as done. */}
            {(!r.single_album_ep || r.single_album_ep === "Single") ? (
              copyrightChecklistSummary(r.copyright_checklist) && (
                <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 4 }}>
                  {copyrightChecklistSummary(r.copyright_checklist)}
                </div>
              )
            ) : (
              (() => {
                const tc = trackCopyrightByRelease[r.id];
                if (!tc || tc.total === 0) return null;
                return (
                  <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 4 }}>
                    {tc.declared}/{tc.total} tracks declared
                  </div>
                );
              })()
            )}
          </td>
        );
      case "artist":
        return <td key="artist">{r.main_artist}</td>;
      case "release":
        return <td key="release">{fmtDate(r.release_date)}{r.release_time ? ` ${r.release_time}` : ""}</td>;
      case "status":
        return (
          <td key="status">
            {(() => {
              const st = releaseStatus(r, pitching?.label);
              return (
                <>
                  <span className={styles.statusBadge} style={STATUS_STYLE[st.general.tone]}>{st.general.label}</span>
                  {st.tags.length > 0 && (
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                      {st.tags.map((t) => <span key={t.key} className={styles.statusBadge} title={t.tip} style={{ fontSize: 10.5, padding: "1px 7px", ...STATUS_STYLE[t.tone] }}>{t.name}</span>)}
                    </div>
                  )}
                </>
              );
            })()}
            {r.media_report_status && (
              <span
                className={styles.statusBadge}
                style={{ display: "block", marginTop: 4, background: r.media_report_status === "sent" ? "rgba(126,230,168,0.14)" : "rgba(255,202,77,0.14)", color: r.media_report_status === "sent" ? "#7ee6a8" : "#ffca4d" }}
              >
                {r.media_report_status === "sent" ? "Media Report — Artist Sent" : "Đã có media report"}
              </span>
            )}
          </td>
        );
      case "statusPitching":
        return (
          <td key="statusPitching">
            <span
              className={styles.statusBadge}
              style={
                pitching.tone === "orange"
                  ? { background: "rgba(255,107,26,0.12)", color: "#ff9d5c" }
                  : pitching.tone === "yellow"
                  ? { background: "rgba(234,179,8,0.14)", color: "#eab308" }
                  : { background: "rgba(148,163,184,0.14)", color: "var(--text-faint)" }
              }
            >
              {pitching.label}
            </span>
          </td>
        );
      case "metadata":
        return (
          <td key="metadata">
            <span className={`${styles.pill} ${pct > 0 ? styles.pillOrange : styles.pillGray}`}>{pct}%</span>
          </td>
        );
      case "booking":
        return (
          <td key="booking">
            <span className={`${styles.pill} ${bpct > 0 ? styles.pillOrange : styles.pillGray}`}>{bpct}%</span>
          </td>
        );
      case "upload":
        return (
          <td key="upload">
            <span className={`${styles.pill} ${upct > 0 ? styles.pillOrange : styles.pillGray}`}>{upct}%</span>
          </td>
        );
      default:
        if (col.key.startsWith("subteam:")) {
          const s = col.key.slice("subteam:".length);
          return (
            <td key={col.key} onClick={(e) => e.stopPropagation()}>
              <SubteamToggle
                on={effectiveSubteamTags(r).includes(s)}
                saving={savingSubteam === `${r.id}:${s}`}
                onClick={() => toggleSubteamTag(r, s)}
              />
            </td>
          );
        }
        return null;
    }
  }

  return (
    <AppShell>
    <div className={styles.page}>
      <div className={styles.container} style={{ maxWidth: 1400 }}>
        <div className={styles.topRow}>
          <div>
            <div className={styles.eyebrow}>// Overview</div>
            <h1 className={styles.title} style={{ marginBottom: 0 }}>New Release</h1>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {/* Round 417 — admin-only, per explicit request ("Im doing
                import old data soon enough too"): a real data migration
                tool, scoped to the smaller admin group rather than
                anyone who can view this dashboard. */}
            {(isAdminOrAbove(profile) || profile?.segment === "AR") && <DriveFolderBackfill />}
            {isAdminOrAbove(profile) && (
              <button type="button" className={styles.btnSecondary} onClick={() => setShowBulkImport(true)}>
                Import Releases
              </button>
            )}
            <Link href="/new-release" className={styles.btnPrimary}>+ New Release</Link>
          </div>
        </div>

        <div className={styles.statRow}>
          <StatCard label="Total Releases" value={stats.total} active={!createdFilter} onClick={() => setCreatedFilter(null)} onClear={() => setCreatedFilter(null)} hideClear />
          <StatCard label="Today" value={stats.today} active={createdFilter === "today"} onClick={() => setCreatedFilter((f) => (f === "today" ? null : "today"))} onClear={() => setCreatedFilter(null)} />
          <StatCard label="This Week" value={stats.thisWeek} active={createdFilter === "week"} onClick={() => setCreatedFilter((f) => (f === "week" ? null : "week"))} onClear={() => setCreatedFilter(null)} />
          <StatCard label="This Month" value={stats.thisMonth} active={createdFilter === "month"} onClick={() => setCreatedFilter((f) => (f === "month" ? null : "month"))} onClear={() => setCreatedFilter(null)} />
          <StatCard label="Pre-release" value={stats.preRelease} active={statusFilter === "preRelease"} onClick={() => setStatusFilter((f) => (f === "preRelease" ? null : "preRelease"))} onClear={() => setStatusFilter(null)} />
          <StatCard label="Release" value={stats.released} active={statusFilter === "released"} onClick={() => setStatusFilter((f) => (f === "released" ? null : "released"))} onClear={() => setStatusFilter(null)} />
          <StatCard label="Post-release" value={stats.postRelease} active={statusFilter === "postRelease"} onClick={() => setStatusFilter((f) => (f === "postRelease" ? null : "postRelease"))} onClear={() => setStatusFilter(null)} />
        </div>

        <div className={styles.subheading} style={{ marginTop: 4 }}>By Media Channel</div>
        <div className={styles.statRow} style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 24 }}>
          <StatCard label="All" value={stats.total} active={!channelFilter} onClick={() => setChannelFilter(null)} onClear={() => setChannelFilter(null)} hideClear />
          {CHANNELS.map((c) => (
            <StatCard key={c} label={c} value={stats.byChannel[c] || 0} active={channelFilter === c} onClick={() => setChannelFilter((f) => (f === c ? null : c))} onClear={() => setChannelFilter(null)} />
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
          <input
            className={styles.input}
            style={{ width: 260 }}
            placeholder="Tìm nghệ sĩ, bài hát, label, DID… (hỗ trợ regex)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <DateRangeFilter start={dateRangeStart} end={dateRangeEnd} onStartChange={setDateRangeStart} onEndChange={setDateRangeEnd} />
          <select className={styles.select} style={{ maxWidth: 200 }} value={labelFilter} onChange={(e) => setLabelFilter(e.target.value)}>
            <option value="">Label — all</option>
            {labels.map((l) => <option key={l.label_name} value={l.label_name}>{l.label_name}</option>)}
          </select>
          {/* Round 669 — quick filters: AR PIC, team tag, any other tag, cancelled products */}
          <select className={styles.select} style={{ maxWidth: 170 }} value={picFilter} onChange={(e) => setPicFilter(e.target.value)} title="AR PIC">
            <option value="">PIC — all</option>
            <option value="__none">(no PIC)</option>
            {picOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className={styles.select} style={{ maxWidth: 150 }} value={teamTagFilter} onChange={(e) => setTeamTagFilter(e.target.value)} title="Team tag">
            <option value="">Team tag — all</option>
            {MARKETING_SUBTEAM_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {showReleaseTagsColumn && <TagFilterAutocomplete options={tagOptions} value={tagFilter} onChange={setTagFilter} />}
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-faint)", cursor: "pointer" }}>
            <input type="checkbox" checked={cancelledOnly} onChange={(e) => setCancelledOnly(e.target.checked)} /> Cancelled only
          </label>
          <AdvFilterButton styles={styles} open={advOpen} onToggle={() => setAdvOpen((x) => !x)} count={advCount} />
          {(typeFilter || labelFilter || tagFilter || picFilter || teamTagFilter || cancelledOnly || search || dateRangeStart || dateRangeEnd || anyStatClickFilter || advCount > 0) && (
            <button
              onClick={() => { clearAdv(); setLabelFilter(""); setSearch(""); setDateRangeStart(""); setDateRangeEnd(""); }}
              style={{ background: "none", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "6px 12px", fontSize: 11, color: "var(--text-faint)", cursor: "pointer" }}
            >
              ✕ Clear all filters
            </button>
          )}
          <ResetSortButton isDefault={isDefault} onReset={resetSort} styles={styles} />
          <ColumnVisibilityButton
            orderedColumns={colVis.orderedColumns}
            isVisible={colVis.isVisible}
            toggle={colVis.toggle}
            moveTo={colVis.moveTo}
            reset={colVis.reset}
          />
          <button
            onClick={refresh}
            disabled={refreshing}
            title="Re-run the current search/filters/page against the database"
            style={{ background: "none", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "6px 12px", fontSize: 11, color: "var(--text-faint)", cursor: refreshing ? "default" : "pointer" }}
          >
            {refreshing ? "Refreshing…" : "↻ Refresh"}
          </button>
          {/* Round 417 — exports whatever the current filters/search/sort
              match (see exportMatchingReleases above), not just this
              page's on-screen 25/50/100 rows. */}
          <ExportButton columns={EXPORT_COLUMNS} filename={`releases-export-${dateStr(new Date())}`} fetchRows={exportMatchingReleases} />
          {(isAdminOrAbove(profile) || profile?.segment === "AR") && <RightsCounterChips />}   {/* Round 810 */}
          {(isAdminOrAbove(profile) || profile?.segment === "AR") && (
            <ExportButton
              label="Missing rights"
              columns={[{ key: "did", label: "DID" }, { key: "title", label: "Title" }, { key: "artist", label: "Artist" }, { key: "label", label: "Label" }, { key: "type", label: "Type" }, { key: "release_date", label: "Release date" }, { key: "link", label: "Form link (/newproject)" }]}
              filename={`missing-rights-${dateStr(new Date())}`}
              fetchRows={exportMissingRights}
            />
          )}
          <AdvFilterPanel
            styles={styles}
            open={advOpen}
            values={advValues}
            onChange={onAdvChange}
            onClear={clearAdv}
            options={advCoreOptions}
            tagSlot={showReleaseTagsColumn ? <TagFilterAutocomplete options={tagOptions} value={tagFilter} onChange={setTagFilter} /> : <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>Tags are not visible for your account.</span>}
          />
        </div>

        {error && <div className={styles.errorBox}>{error}</div>}

        {showBulkImport && (
          <BulkReleaseImportPopup
            styles={styles}
            profile={profile}
            onClose={() => setShowBulkImport(false)}
            onImported={() => refresh()}
          />
        )}

        {loading ? (
          <LoadingSkeleton />
        ) : releases.length === 0 ? (
          <div className={styles.emptyState}>No releases match these filters.</div>
        ) : (
          <>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
          <table className={styles.table}>
            <thead>
              <tr>
                {/* Round 318 — every header cell now comes from the column
                    visibility/reorder picker's own ordered+filtered list
                    (colVis.visibleColumns) instead of one hardcoded JSX
                    block per gate. Which columns are even IN that list is
                    still entirely permission-gated (see releaseColumnDefs
                    above) — the picker only controls order and show/hide
                    among columns the viewer is already allowed to see. */}
                {colVis.visibleColumns.map((col) => renderColumnHeader(col))}
              </tr>
            </thead>
            <tbody>
              {releases.map((r) => {
                const pct = metadataPercent(r);
                const bpct = bookingPct[r.id] ?? 0;
                const upct = uploadPercent(r);
                const pitching = pitchingSummary(r, pitchingData[r.did]);
                return (
                  <tr key={r.id}>
                    {colVis.visibleColumns.map((col) => renderColumnCell(col, r, { pct, bpct, upct, pitching }))}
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

    {hoverRelease && (
      <div
        style={{
          position: "fixed",
          left: Math.min(hoverPos.x + 16, (typeof window !== "undefined" ? window.innerWidth : 1200) - 380),
          top: hoverPos.y + 16,
          zIndex: 500,
          width: 360,
          maxHeight: 420,
          overflow: "hidden",
          background: "var(--bg-card)",
          border: "1px solid var(--border-strong)",
          borderRadius: 8,
          padding: 14,
          pointerEvents: "none",
          boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 10, color: "var(--accent)", fontWeight: 700, marginBottom: 4 }}>{hoverRelease.did}</div>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{hoverRelease.title}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>{hoverRelease.main_artist} · {hoverRelease.label}</div>
        {/* Round 78 — per explicit request, this now shows the same
            generated product note as the New Release Setup workstation's
            Note popup (lib/releaseNotes.js's buildProductNote — title,
            artist, release date/time, channel, then LINK DRIVE/LINK
            SHARE/SMARTLINK/LINKDASH/UPC/LINK UGC/MEDIA REPORT, whichever
            are filled in) instead of the previous Genre/Topic/Stage/
            Metadata/Booking/Upload summary. */}
        <pre style={{ fontSize: 11, color: "var(--text-faint)", whiteSpace: "pre-wrap", margin: 0, fontFamily: "inherit" }}>
{buildProductNote(hoverRelease)}
        </pre>
      </div>
    )}
    </AppShell>
  );
}

// Round 262 item 2 — admin's collapsed one-column-per-team summary.
// Clicking it opens a small VIEW-ONLY popup listing every one of that
// team's subteams and whether this release has each one — no click
// handler on the individual rows, per Round 261's "let's not let them
// change, only the team leader" policy (asked the user whether the popup
// should also let admin edit; view-only was the recommendation, matching
// the "crowded admin view" reasoning that kept admin out of the per-
// subteam columns in the first place).
function AdminSubteamSummaryButton({ release, subteamNames, open, onToggleOpen, onClose }) {
  const active = effectiveSubteamTags(release);
  const activeCount = subteamNames.filter((s) => active.includes(s)).length;
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={onToggleOpen}
        title="View this release's subteam tags"
        style={{
          display: "inline-flex", alignItems: "center", gap: 4,
          border: "1px solid var(--border-strong)", borderRadius: 20, padding: "3px 8px",
          background: activeCount > 0 ? "rgba(255,107,26,0.14)" : "transparent",
          cursor: "pointer", fontSize: 11, fontWeight: 700,
          color: activeCount > 0 ? "#ff9d5c" : "var(--text-faint)",
        }}
      >
        🏳 {activeCount > 0 ? activeCount : "—"}
      </button>
      {open && (
        <>
          <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 449 }} />
          <div
            style={{
              position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 450,
              minWidth: 160, background: "var(--bg-card)", border: "1px solid var(--border-strong)",
              borderRadius: 8, padding: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            }}
          >
            {subteamNames.map((s) => {
              const on = active.includes(s);
              return (
                <div key={s} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "3px 0", fontSize: 12 }}>
                  <span className={`${styles.pill} ${on ? subteamTagPillClass(styles, s) : styles.pillGray}`} style={{ opacity: on ? 1 : 0.5 }}>{s}</span>
                  <span style={{ color: "var(--text-faint)", fontSize: 10 }}>{on ? "On" : "Off"}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// Round 261 — per-subteam left-most column toggle. Same flag-icon switch
// look as ProjectTagFlag above (per explicit request — "I want that
// visual for the index page too") but binary, not a 4-way cycle: one
// click just flips it, no intermediate states. Always editable where
// rendered — visibleSubteamsFor already restricted which column(s) this
// viewer even sees, so by the time this renders, the viewer IS the one
// person allowed to touch it (or dev).
function SubteamToggle({ on, saving, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      title={on ? "On — click to turn off" : "Off — click to turn on"}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        border: "1px solid var(--border-strong)",
        borderRadius: 20,
        padding: "3px 8px 3px 3px",
        background: on ? "rgba(255,107,26,0.14)" : "transparent",
        cursor: saving ? "default" : "pointer",
        fontSize: 11,
        fontWeight: 700,
        color: on ? "#ff9d5c" : "var(--text-faint)",
        opacity: saving ? 0.5 : 1,
      }}
    >
      <span style={{ fontSize: 13, lineHeight: 1 }}>{on ? "🚩" : "⚑"}</span>
      {on ? "ON" : "OFF"}
    </button>
  );
}

// Round 323 — index Tags filter. `options` is [{value, label}] from
// loadTagOptions() (every PRJ/PUB/LBL code, always offered, plus every
// distinct freeform tag actually in use). Single-select, same shape as
// the Type/Label dropdowns right next to it, but typeahead since the
// freeform half of that list can grow to more entries than a plain
// <select> comfortably browses. Once a tag is picked it collapses into
// a labeled chip (with its own ✕) instead of leaving typed text sitting
// in the box looking uncommitted.
function TagFilterAutocomplete({ options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const selected = value ? options.find((o) => o.value === value) : null;

  const draftLower = draft.trim().toLowerCase();
  const suggestions = draftLower
    ? options.filter((o) => o.label.toLowerCase().includes(draftLower) || o.value.toLowerCase().includes(draftLower)).slice(0, 10)
    : options.slice(0, 10);

  if (selected) {
    return (
      <span
        className={styles.pill}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "default" }}
        title={selected.value}
      >
        Tag: {selected.label}
        <button
          type="button"
          onClick={() => onChange("")}
          title="Clear tag filter"
          style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, fontSize: 12, lineHeight: 1, opacity: 0.7 }}
        >
          ✕
        </button>
      </span>
    );
  }

  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <input
        className={styles.input}
        style={{ width: 180 }}
        placeholder="Tag — search…"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && suggestions.length > 0 && (
        <div
          style={{
            position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 450,
            minWidth: 220, maxWidth: 320, maxHeight: 260, overflowY: "auto",
            background: "var(--bg-card)", border: "1px solid var(--border-strong)",
            borderRadius: 8, padding: 4, boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          }}
        >
          {suggestions.map((o) => (
            <button
              key={o.value}
              type="button"
              // mousedown beats the input's onBlur close, same reasoning
              // as ReleaseTagsRow's freeform-tag suggestion dropdown.
              onMouseDown={(e) => { e.preventDefault(); onChange(o.value); setDraft(""); setOpen(false); }}
              style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", borderRadius: 6, padding: "5px 8px", fontSize: 12, color: "var(--text)", cursor: "pointer" }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

function StatCard({ label, value, active, onClick, onClear, hideClear }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        cursor: "pointer",
        background: active ? "rgba(255,107,26,0.08)" : undefined,
        border: active ? "1px solid var(--accent)" : undefined,
        borderRadius: active ? 8 : undefined,
      }}
      className={active ? undefined : styles.statCard}
    >
      {active && !hideClear && (
        <button
          onClick={(e) => { e.stopPropagation(); onClear(); }}
          style={{ position: "absolute", top: 6, right: 6, background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", fontSize: 12, padding: 0 }}
        >
          ✕
        </button>
      )}
      <div className={styles.statLabel} style={active ? { padding: "16px 16px 0" } : undefined}>{label}</div>
      <div className={styles.statValue} style={active ? { padding: "0 16px 16px" } : undefined}>{value}</div>
    </div>
  );
}
