"use client";
import { releaseStatus, STATUS_STYLE } from "../../lib/releaseStatusChips";
import AppShell from "../../lib/AppShell";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabaseClient";
import { fmtDate, metadataPercent, uploadPercent } from "../../lib/helpers";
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
import ExportButton from "../../lib/spreadsheetExport";
import { AdvFilterButton, AdvFilterPanel } from "../../lib/ReleaseAdvancedFilter";
import { applyAdvFilters, EXPORT_DETAIL_COLUMNS, EXPORT_SELECT_COLUMNS, FILTER_FIELDS } from "../../lib/releaseFilterCatalog";
import BulkReleaseImportPopup from "../../lib/BulkReleaseImport";
import DriveFolderBackfill from "../../lib/DriveFolderBackfill";
import styles from "../shared.module.css";
import LoadingSkeleton from "../../lib/LoadingSkeleton";
import { rosterQuery } from "../../lib/roster";
import { RightsCounterChips } from "../../lib/RightsCounters";
function releaseStageLabel(r) {
  const b = calendarBounds();
  const d = r.release_date;
  if (!d) return "\u2014";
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
  { key: "meta", label: "Metadata %", format: (_, r) => `${metadataPercent(r)}%` },
  { key: "upload", label: "Upload %", format: (_, r) => `${uploadPercent(r)}%` },
  { key: "tags", label: "Tags" },
  { key: "created_at", label: "Created At", format: (v) => fmtDate(v) }
];
const EXPORT_COLUMNS = [
  ...BASE_EXPORT_COLUMNS,
  ...EXPORT_DETAIL_COLUMNS.filter((c) => !BASE_EXPORT_COLUMNS.some((b) => b.key === c.col))
];
const CHANNELS = ["VIEENT", "ENVI"];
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
function readStartState() {
  const saved = readDashboardState();
  if (typeof window === "undefined") return saved;
  const p = new URLSearchParams(window.location.search);
  const okD = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || "");
  const from = p.get("from"), to = p.get("to"), range = p.get("range");
  const rg = ["today", "week", "month"].includes(range) ? range : null;
  if (!okD(from) && !okD(to) && !rg) return saved;
  return { ...saved || {}, search: "", statusFilter: null, createdFilter: rg, channelFilter: null, typeFilter: "", labelFilter: "", tagFilter: "", dateRangeStart: okD(from) ? from : "", dateRangeEnd: okD(to) ? to : "", adv: {}, page: 1 };
}
function writeDashboardState(state) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(DASHBOARD_STATE_KEY, JSON.stringify(state));
  } catch {
  }
}
const RELEASE_COLUMNS = [
  "id",
  "did",
  "title",
  "main_artist",
  "label",
  "media_report_status",
  "project_type",
  "cancelled_at",
  "cancel_reason",
  "ar_pic_profile_id",
  "pseudo_package_parent_did",
  "release_category",
  "release_date",
  "release_time",
  "requester_segment",
  "status",
  "created_at",
  // Round 900 — the Status column's chips (lib/releaseStatusChips.js)
  "requested",
  "package_ticket_sent",
  "promotion_package_url",
  "link_media_report",
  "gate_pitching",
  "gate_goi_ho_tro_truyen_thong",
  // metadataPercent()
  "meta_audio",
  "meta_artwork",
  "meta_working_files",
  "meta_lyric",
  "meta_mv",
  "meta_doc",
  // uploadPercent()
  "link_lbm",
  "link_share",
  "smartlink",
  "gate_pre_order",
  "link_preorder",
  // pitchingSummary()/pitchingStatusFor()
  "priority_pitching",
  "pitching_status_spotify",
  "pitching_status_apple",
  "pitching_status_nct",
  "pitching_status_zing",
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
  "subteam_tags",
  "subteam_tags_locked",
  // Round 294 — project rights-type tag (PRJ_INHOUSE/LICENSED/OWNED),
  // kept as the legacy fallback source — see lib/releaseTags.js's
  // effectiveReleaseTags(). Round 319 — the real, current tag storage,
  // OPS/AR/Marketing/Legal-visible (see canViewReleaseTags).
  "project_rights_type",
  "tags",
  // Round 302 — the dashboard's own AR PIC, separate from the New Release
  // Setup/Upload workstation's own OPS PIC (workstation_assignments).
  "ar_pic_profile_id",
  // Round 396 — Split Share's entries (lib/GateFields.js's split_share_
  // entries editor), for the small "label (%), label2 (%)" subrow under
  // the Label column's main value — see splitShareSummary()/case "label"
  // below.
  "split_share_entries"
].join(", ");
const EXPORT_SELECT = [.../* @__PURE__ */ new Set([...RELEASE_COLUMNS.split(", "), ...EXPORT_SELECT_COLUMNS])].join(", ");
const PITCHING_DONE_VALUE = "\u0110\xE3 pitching";
const PITCHING_CANCEL_VALUES = ["Kh\xF4ng th\u1EF1c hi\u1EC7n", "Kh\xF4ng h\u1ED7 tr\u1EE3"];
const PITCHING_TYPE_KEYS = ["priority", "spotify", "apple", "nct", "zing"];
function pitchingStatusFor(release, key) {
  if (key === "priority") return release?.priority_pitching;
  if (key === "spotify") return release?.pitching_status_spotify;
  if (key === "apple") return release?.pitching_status_apple;
  if (key === "nct") return release?.pitching_status_nct;
  if (key === "zing") return release?.pitching_status_zing;
  return null;
}
function splitShareSummary(entries) {
  if (!entries || entries.length === 0) return null;
  return entries.map((e) => `${e.shared_label || "\u2014"} (${e.percentage || "?"}%)`).join(", ");
}
function pitchingSummary(release, ticketData) {
  if (!ticketData) return { label: "Not requested", tone: "gray" };
  const types = PITCHING_TYPE_KEYS.filter((k) => ticketData[k]);
  if (types.length === 0) return { label: "Not requested", tone: "gray" };
  if (types.every((k) => pitchingStatusFor(release, k) === PITCHING_DONE_VALUE)) return { label: "Done", tone: "orange" };
  if (types.every((k) => PITCHING_CANCEL_VALUES.includes(pitchingStatusFor(release, k)))) return { label: "Cancelled", tone: "gray" };
  return { label: "In Progress", tone: "yellow" };
}
function calendarBounds() {
  const now = /* @__PURE__ */ new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfToday.getDate() + 1);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - (now.getDay() + 6) % 7);
  startOfWeek.setHours(0, 0, 0, 0);
  const startOfNextWeek = new Date(startOfWeek);
  startOfNextWeek.setDate(startOfWeek.getDate() + 7);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1e3);
  return { now, startOfToday, startOfTomorrow, startOfWeek, startOfNextWeek, startOfMonth, startOfNextMonth, sevenDaysAgo };
}
function dateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
async function countReleases(build) {
  let q = supabase.from("releases").select("id", { count: "exact", head: true }).is("cancelled_at", null);
  q = build(q);
  const { count, error } = await q;
  if (error) throw error;
  return count || 0;
}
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
    countReleases((q) => q.eq("requester_segment", "ENVI"))
  ]);
  return {
    total,
    today,
    thisWeek,
    thisMonth,
    preRelease,
    released,
    postRelease,
    byChannel: { VIEENT: viennt, ENVI: envi }
  };
}
async function loadTypeOptions() {
  const { data } = await supabase.from("releases").select("project_type").not("project_type", "is", null).limit(5e3);
  return [...new Set((data || []).map((r) => r.project_type).filter(Boolean))].sort();
}
async function loadTagOptions() {
  const { data } = await supabase.from("releases").select("tags").not("tags", "is", null).limit(5e3);
  const freeSet = /* @__PURE__ */ new Set();
  (data || []).forEach((r) => getFreeTags(r.tags).forEach((t) => freeSet.add(t)));
  const freeOptions = [...freeSet].sort().map((t) => ({ value: t, label: t }));
  return [...allCategoryTagOptions(), ...freeOptions];
}
function escapeOrFilterValue(v) {
  return `"${String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}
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
  if (filters.tagFilter) q = q.contains("tags", [filters.tagFilter]);
  if (filters.picFilter) q = filters.picFilter === "__none" ? q.is("ar_pic_profile_id", null) : q.eq("ar_pic_profile_id", filters.picFilter);
  if (filters.teamTagFilter) {
    const tt = String(filters.teamTagFilter).replace(/[^A-Za-z0-9_]/g, "");
    q = q.or(`tags.cs.{${tt}},subteam_tags->>${tt}.eq.true`);
  }
  q = filters.cancelledOnly ? q.not("cancelled_at", "is", null) : q.is("cancelled_at", null);
  if (filters.dateRangeStart) q = q.gte("release_date", filters.dateRangeStart);
  if (filters.dateRangeEnd) q = q.lte("release_date", filters.dateRangeEnd);
  q = applyAdvFilters(q, filters.adv);
  if (searchQuery) {
    const op = searchMode === "regex" ? "imatch" : "ilike";
    const rawVal = searchMode === "regex" ? searchQuery : `%${searchQuery}%`;
    const val = escapeOrFilterValue(rawVal);
    q = q.or(`title.${op}.${val},main_artist.${op}.${val},label.${op}.${val},did.${op}.${val}`);
  }
  const sortKey = sort?.key || "release_date";
  const sortAsc = sort ? sort.dir === "asc" : false;
  q = q.order(sortKey, { ascending: sortAsc }).order("id", { ascending: true });
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return q.range(from, to);
}
function currentDashboardState({ search, statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv, page, pageSize, sort }) {
  return { search, statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv, page, pageSize, sort };
}
export default function ReleasesDashboard() {
  const [releases, setReleases] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [bookingPct, setBookingPct] = useState({});
  const [pitchingData, setPitchingData] = useState({});
  const [albumNameByDid, setAlbumNameByDid] = useState(/* @__PURE__ */ new Map());
  const [labelTagsByName, setLabelTagsByName] = useState({});
  const [trackCopyrightByRelease, setTrackCopyrightByRelease] = useState({});
  const [labels, setLabels] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [productTagSets, setProductTagSets] = useState({});
  const [stats, setStats] = useState({ total: 0, today: 0, thisWeek: 0, thisMonth: 0, preRelease: 0, released: 0, postRelease: 0, byChannel: { VIEENT: 0, ENVI: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingChannel, setSavingChannel] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);
  const [createdFilter, setCreatedFilter] = useState(null);
  const [channelFilter, setChannelFilter] = useState(null);
  const [typeFilter, setTypeFilter] = useState("");
  const [labelFilter, setLabelFilter] = useState("");
  const [adv, setAdv] = useState({});
  const [advOpen, setAdvOpen] = useState(false);
  const [picFilter, setPicFilter] = useState("");
  const [teamTagFilter, setTeamTagFilter] = useState("");
  const [cancelledOnly, setCancelledOnly] = useState(false);
  const [picOptions, setPicOptions] = useState([]);
  const [tagFilter, setTagFilter] = useState("");
  const [tagOptions, setTagOptions] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateRangeStart, setDateRangeStart] = useState("");
  const [dateRangeEnd, setDateRangeEnd] = useState("");
  const [savingSubteam, setSavingSubteam] = useState(null);
  const [summaryPopupFor, setSummaryPopupFor] = useState(null);
  const [hoverRelease, setHoverRelease] = useState(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  const [showBulkImport, setShowBulkImport] = useState(false);
  const { profile } = useAuth();
  const visibleSubteams = visibleSubteamsFor(profile, MARKETING_SUBTEAM_TAGS);
  const showAdminSummaryColumn = canViewSubteamSummaryColumn(profile, SUBTEAM_TAG_TEAM);
  const showReleaseTagsColumn = canViewReleaseTags(profile);
  const showArPicColumn = canViewReleaseArPic(profile);
  const canEditArPicHere = canEditReleaseArPic(profile);
  const [arPicProfiles, setArPicProfiles] = useState([]);
  useEffect(() => {
    if (!supabase || !showArPicColumn) return;
    rosterQuery(supabase, "email").order("name").then(({ data }) => {
      setArPicProfiles(filterProfilesByTeam(data || [], "AR"));
    });
  }, [showArPicColumn]);
  useEffect(() => {
    if (!supabase) return;
    rosterQuery(supabase).order("name").then(({ data }) => setPicOptions(filterProfilesByTeam(data || [], "AR")));
  }, []);
  async function updateArPic(release, profileId) {
    logPicReassign({ actor: profile?.id, entity: "release", entityId: release.id, before: release.ar_pic_profile_id ?? null, after: profileId || null });
    const { error: err } = await supabase.from("releases").update({ ar_pic_profile_id: profileId || null }).eq("id", release.id);
    if (!err) {
      setReleases((rows) => rows.map((r) => r.id === release.id ? { ...r, ar_pic_profile_id: profileId || null } : r));
    }
  }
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
  const [sort, setSort] = useState(null);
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
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);
  const filters = useMemo(
    () => ({ statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv }),
    [statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv]
  );
  async function fetchListPage({ page: page2, pageSize: pageSize2, sort: sort2, filters: filters2, searchTerm, columns }) {
    if (searchTerm) {
      const attempt = await buildListQuery({ page: page2, pageSize: pageSize2, sort: sort2, filters: filters2, searchMode: "regex", searchQuery: searchTerm, columns });
      if (!attempt.error) return { rows: attempt.data || [], total: attempt.count || 0 };
      const fallback = await buildListQuery({ page: page2, pageSize: pageSize2, sort: sort2, filters: filters2, searchMode: "substring", searchQuery: searchTerm, columns });
      if (fallback.error) throw fallback.error;
      return { rows: fallback.data || [], total: fallback.count || 0 };
    }
    const result = await buildListQuery({ page: page2, pageSize: pageSize2, sort: sort2, filters: filters2, searchMode: "substring", searchQuery: "", columns });
    if (result.error) throw result.error;
    return { rows: result.data || [], total: result.count || 0 };
  }
  async function exportMissingRights() {
    const { data: sd } = await supabase.auth.getSession();
    const qs = new URLSearchParams({ missing: "1", ...dateRangeStart ? { from: dateRangeStart } : {}, ...dateRangeEnd ? { to: dateRangeEnd } : {} });
    const res = await fetch(`/api/rights-declaration/admin?${qs}`, { headers: { Authorization: `Bearer ${sd?.session?.access_token || ""}` } });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
    return j.rows || [];
  }
  async function exportMatchingReleases() {
    const EXPORT_PAGE_SIZE = 1e3;
    let all = [];
    let p = 1;
    while (true) {
      const { rows } = await fetchListPage({ page: p, pageSize: EXPORT_PAGE_SIZE, sort, filters, searchTerm: debouncedSearch, columns: EXPORT_SELECT });
      all = all.concat(rows);
      if (rows.length < EXPORT_PAGE_SIZE) break;
      p++;
    }
    return all;
  }
  async function loadPageJoins(rows, { includeLabelTags } = {}) {
    const releaseIds = rows.map((r) => r.id);
    const dids = rows.map((r) => r.did).filter(Boolean);
    const parentDids = [...new Set(rows.map((r) => r.pseudo_package_parent_did).filter(Boolean))];
    const labelNames = includeLabelTags ? [...new Set(rows.map((r) => r.label).filter(Boolean))] : [];
    const epAlbumReleaseIds = rows.filter((r) => r.single_album_ep && r.single_album_ep !== "Single").map((r) => r.id);
    const [bookingsResult, pitchTabResult, parentsResult, labelTagsResult, trackCopyrightResult] = await Promise.all([
      releaseIds.length ? supabase.from("media_booking_entries").select("release_id, status").in("release_id", releaseIds) : Promise.resolve({ data: [] }),
      supabase.from("ticket_tabs").select("id").eq("key", "pitching").single(),
      parentDids.length ? supabase.from("releases").select("did, title").in("did", parentDids) : Promise.resolve({ data: [] }),
      labelNames.length ? supabase.from("labels").select("label_name, default_lbl_tag").in("label_name", labelNames) : Promise.resolve({ data: [] }),
      epAlbumReleaseIds.length ? supabase.from("release_tracks").select("release_id, copyright_checklist").in("release_id", epAlbumReleaseIds) : Promise.resolve({ data: [] })
    ]);
    const grouped = {};
    (bookingsResult.data || []).forEach((b) => {
      if (!grouped[b.release_id]) grouped[b.release_id] = { total: 0, done: 0 };
      grouped[b.release_id].total++;
      if (b.status === "Done") grouped[b.release_id].done++;
    });
    const pctMap = {};
    Object.entries(grouped).forEach(([id, g]) => pctMap[id] = Math.round(g.done / g.total * 100));
    let pitchingMap = {};
    const { data: pitchTab } = pitchTabResult;
    if (pitchTab && dids.length) {
      const { data: pitchTix } = await supabase.from("tickets").select("data").eq("tab_id", pitchTab.id).is("deleted_at", null).filter("data->>releaseId", "in", `(${dids.join(",")})`);
      (pitchTix || []).forEach((t) => {
        const did = t.data?.releaseId;
        if (did) pitchingMap[did] = t.data;
      });
    }
    const albumMap = /* @__PURE__ */ new Map();
    (parentsResult.data || []).forEach((r) => {
      if (r.did) albumMap.set(r.did, r.title);
    });
    const labelTagsMap = {};
    (labelTagsResult.data || []).forEach((l) => {
      labelTagsMap[l.label_name] = l;
    });
    const trackCopyrightMap = {};
    (trackCopyrightResult.data || []).forEach((t) => {
      if (!trackCopyrightMap[t.release_id]) trackCopyrightMap[t.release_id] = { declared: 0, total: 0 };
      trackCopyrightMap[t.release_id].total++;
      if (copyrightChecklistIsComplete(t.copyright_checklist)) trackCopyrightMap[t.release_id].declared++;
    });
    return { bookingPct: pctMap, pitchingData: pitchingMap, albumNameByDid: albumMap, labelTagsByName: labelTagsMap, trackCopyrightByRelease: trackCopyrightMap };
  }
  async function runLoad({ page: page2, pageSize: pageSize2, sort: sort2, filters: filters2, searchTerm, isRefresh } = {}) {
    try {
      const { rows, total } = await fetchListPage({ page: page2, pageSize: pageSize2, sort: sort2, filters: filters2, searchTerm });
      const joins = await loadPageJoins(rows, { includeLabelTags: showReleaseTagsColumn });
      setReleases(rows);
      setTotalRows(total);
      setBookingPct(joins.bookingPct);
      setPitchingData(joins.pitchingData);
      setAlbumNameByDid(joins.albumNameByDid);
      setLabelTagsByName(joins.labelTagsByName);
      setTrackCopyrightByRelease(joins.trackCopyrightByRelease);
      const totalPagesNow = Math.max(1, Math.ceil(total / pageSize2));
      if (page2 > totalPagesNow) setPage(totalPagesNow);
    } catch (err) {
      setError(err.message || "Failed to load.");
    } finally {
      setLoading(false);
      if (isRefresh) setRefreshing(false);
    }
  }
  const restoredRef = useRef(false);
  const pendingScrollRef = useRef(null);
  useEffect(() => {
    const saved = readStartState();
    if (saved) {
      if (saved.search) {
        setSearch(saved.search);
        setDebouncedSearch(saved.search);
      }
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
      if (saved.adv && typeof saved.adv === "object") {
        setAdv(saved.adv);
        if (Object.keys(saved.adv).length) setAdvOpen(true);
      }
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
        adv: restored?.adv && typeof restored.adv === "object" ? restored.adv : {}
      },
      searchTerm: restored?.search || ""
    });
  }, []);
  useEffect(() => {
    if (!restoredRef.current) return;
    setLoading(true);
    runLoad({ page, pageSize, sort, filters, searchTerm: debouncedSearch });
  }, [page, pageSize, sort, filters, debouncedSearch]);
  const firstFilterRunRef = useRef(true);
  useEffect(() => {
    if (firstFilterRunRef.current) {
      firstFilterRunRef.current = false;
      return;
    }
    setPage(1);
  }, [filters, debouncedSearch, sort]);
  function refresh() {
    setRefreshing(true);
    runLoad({ page, pageSize, sort, filters, searchTerm: debouncedSearch, isRefresh: true });
    loadStats().then(setStats);
  }
  useEffect(() => {
    if (loading || pendingScrollRef.current == null) return;
    const y = pendingScrollRef.current;
    pendingScrollRef.current = null;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [loading]);
  const latestDashboardStateRef = useRef(null);
  latestDashboardStateRef.current = currentDashboardState({ search, statusFilter, createdFilter, channelFilter, typeFilter, labelFilter, tagFilter, picFilter, teamTagFilter, cancelledOnly, dateRangeStart, dateRangeEnd, adv, page, pageSize, sort });
  useEffect(() => {
    return () => {
      writeDashboardState({ ...latestDashboardStateRef.current, scrollY: window.scrollY });
    };
  }, []);
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const anyStatClickFilter = statusFilter || channelFilter || createdFilter;
  const advValues = { ...adv, project_type: typeFilter, requester_segment: channelFilter || "", stage: statusFilter || "", created: createdFilter || "", tag: tagFilter };
  function onAdvChange(key, value) {
    if (key === "project_type") setTypeFilter(value);
    else if (key === "requester_segment") setChannelFilter(value || null);
    else if (key === "stage") setStatusFilter(value || null);
    else if (key === "created") setCreatedFilter(value || null);
    else if (key === "tag") setTagFilter(value);
    else setAdv((cur) => {
      const n = { ...cur };
      if (value === "" || value == null) delete n[key];
      else n[key] = value;
      return n;
    });
  }
  function clearAdv() {
    setAdv({});
    setTypeFilter("");
    setChannelFilter(null);
    setStatusFilter(null);
    setCreatedFilter(null);
    setTagFilter("");
    setPicFilter("");
    setTeamTagFilter("");
    setCancelledOnly(false);
  }
  const advCount = FILTER_FIELDS.filter((x) => advValues[x.key] !== void 0 && advValues[x.key] !== null && advValues[x.key] !== "").length;
  const advCoreOptions = {
    project_type: typeOptions.map((x) => [x, x]),
    requester_segment: CHANNELS.map((x) => [x, x]),
    stage: [["preRelease", "Pre-release"], ["released", "Release"], ["postRelease", "Post-release"]],
    created: [["today", "Today"], ["week", "This week"], ["month", "This month"]]
  };
  async function updateChannel(release, value) {
    setSavingChannel(release.id);
    const { error: err } = await supabase.from("releases").update({ requester_segment: value || null }).eq("id", release.id);
    if (!err) {
      setReleases((rows) => rows.map((r) => r.id === release.id ? { ...r, requester_segment: value || null } : r));
    }
    setSavingChannel(null);
  }
  async function toggleSubteamTag(release, subteamName) {
    const current = effectiveSubteamTags(release).includes(subteamName);
    const next = !current;
    if (current && !next) {
      const ok = window.confirm(`Turn off the "${subteamName}" tag for "${release.title}"?`);
      if (!ok) return;
    }
    const key = `${release.id}:${subteamName}`;
    setSavingSubteam(key);
    const nextTags = toggledSubteamTags(release, subteamName);
    const nextLocked = { ...release.subteam_tags_locked || {}, [subteamName]: true };
    const { error: err } = await supabase.from("releases").update({ tags: nextTags, subteam_tags_locked: nextLocked }).eq("id", release.id);
    if (!err) {
      setReleases((rows) => rows.map((r) => r.id === release.id ? { ...r, tags: nextTags, subteam_tags_locked: nextLocked } : r));
    }
    setSavingSubteam(null);
  }
  function renderColumnHeader(col) {
    switch (col.key) {
      case "tags":
        return /* @__PURE__ */ React.createElement("th", { key: "tags", title: "PRJ/PUB/LBL + freeform tags \u2014 set on the release detail page" }, "Tags");
      case "arPic":
        return /* @__PURE__ */ React.createElement("th", { key: "arPic", title: "AR PIC" }, "PIC");
      case "adminSummary":
        return /* @__PURE__ */ React.createElement("th", { key: "adminSummary", title: `${profile?.segment}'s subteam tags \u2014 view only` }, profile?.segment, " Tags");
      case "did":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "did", label: "DID", sortKey: "did", sort, onToggle: toggleSort });
      case "channel":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "channel", label: "Channel", sortKey: "requester_segment", sort, onToggle: toggleSort });
      case "package":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "package", label: "Package", sortKey: "release_category", sort, onToggle: toggleSort });
      case "label":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "label", label: "Label", sortKey: "label", sort, onToggle: toggleSort });
      case "name":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "name", label: "Name", sortKey: "title", sort, onToggle: toggleSort, style: { minWidth: 260 } });
      case "artist":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "artist", label: "Artist", sortKey: "main_artist", sort, onToggle: toggleSort });
      case "release":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "release", label: "Release", sortKey: "release_date", sort, onToggle: toggleSort });
      case "status":
        return /* @__PURE__ */ React.createElement(SortableTh, { key: "status", label: "Status", sortKey: "status", sort, onToggle: toggleSort });
      case "statusPitching":
        return /* @__PURE__ */ React.createElement("th", { key: "statusPitching" }, "Status Pitching");
      case "metadata":
        return /* @__PURE__ */ React.createElement("th", { key: "metadata" }, "Metadata");
      case "booking":
        return /* @__PURE__ */ React.createElement("th", { key: "booking" }, "Booking");
      case "upload":
        return /* @__PURE__ */ React.createElement("th", { key: "upload" }, "Upload");
      default:
        if (col.key.startsWith("subteam:")) {
          const s = col.key.slice("subteam:".length);
          return /* @__PURE__ */ React.createElement("th", { key: col.key, title: `${s} tag \u2014 only visible to ${s}'s team members` }, s);
        }
        return null;
    }
  }
  function renderColumnCell(col, r, { pct, bpct, upct, pitching }) {
    switch (col.key) {
      case "tags": {
        const rowTags = displayTagsWithLblFallback(getDisplayTags(effectiveReleaseTags(r)), labelTagsByName[r.label]);
        return /* @__PURE__ */ React.createElement("td", { key: "tags" }, rowTags.length === 0 ? /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 11 } }, "\u2014") : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } }, rowTags.map((t) => {
          const info = releaseTagInfo(t);
          return /* @__PURE__ */ React.createElement("span", { key: t, className: `${styles.pill} ${releaseTagPillClass(styles, t)}`, title: info.requirement || info.label, style: { fontSize: 9 } }, info.short);
        })));
      }
      case "arPic":
        return /* @__PURE__ */ React.createElement("td", { key: "arPic", onClick: (e) => e.stopPropagation() }, canEditArPicHere ? /* @__PURE__ */ React.createElement(
          "select",
          {
            className: styles.select,
            style: { fontSize: 12, minWidth: "12ch" },
            value: r.ar_pic_profile_id || "",
            onChange: (e) => updateArPic(r, e.target.value)
          },
          /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Unassigned \u2014"),
          arPicProfiles.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.id, value: p.id }, p.name))
        ) : /* @__PURE__ */ React.createElement("span", { className: styles.pill }, arPicProfiles.find((p) => p.id === r.ar_pic_profile_id)?.name || "Unassigned"));
      case "adminSummary":
        return /* @__PURE__ */ React.createElement("td", { key: "adminSummary", onClick: (e) => e.stopPropagation(), style: { position: "relative" } }, /* @__PURE__ */ React.createElement(
          AdminSubteamSummaryButton,
          {
            release: r,
            subteamNames: MARKETING_SUBTEAM_TAGS,
            open: summaryPopupFor === r.id,
            onToggleOpen: () => setSummaryPopupFor((cur) => cur === r.id ? null : r.id),
            onClose: () => setSummaryPopupFor(null)
          }
        ));
      case "did":
        return /* @__PURE__ */ React.createElement(
          "td",
          {
            key: "did",
            onMouseEnter: (e) => {
              setHoverRelease(r);
              setHoverPos({ x: e.clientX, y: e.clientY });
            },
            onMouseLeave: () => setHoverRelease(null)
          },
          /* @__PURE__ */ React.createElement(Link, { href: `/releases/${r.id}`, className: styles.rowLink }, r.did || "\u2014")
        );
      case "channel":
        return /* @__PURE__ */ React.createElement("td", { key: "channel", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(
          "select",
          {
            className: styles.select,
            style: { minWidth: 100, opacity: savingChannel === r.id ? 0.5 : 1 },
            value: r.requester_segment || "",
            disabled: savingChannel === r.id,
            onChange: (e) => updateChannel(r, e.target.value),
            title: r.requester_segment && !CHANNELS.includes(r.requester_segment) ? `Imported value doesn't match VIEENT/ENVI exactly \u2014 pick one to fix it` : void 0
          },
          /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"),
          CHANNELS.map((c) => /* @__PURE__ */ React.createElement("option", { key: c, value: c }, c)),
          r.requester_segment && !CHANNELS.includes(r.requester_segment) && /* @__PURE__ */ React.createElement("option", { value: r.requester_segment }, r.requester_segment, " (unrecognized \u2014 pick to fix)")
        ));
      case "package":
        return /* @__PURE__ */ React.createElement("td", { key: "package", style: { maxWidth: 260 } }, /* @__PURE__ */ React.createElement("div", { style: { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, r.release_category ? `${r.release_category} - ${r.project_type || "\u2014"}` : r.project_type || "\u2014"), effectiveSubteamTags(r).length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 } }, effectiveSubteamTags(r).map((name) => /* @__PURE__ */ React.createElement("span", { key: name, className: `${styles.pill} ${subteamTagPillClass(styles, name)}`, style: { fontSize: 9 } }, name))));
      case "label": {
        const splitShare = splitShareSummary(r.split_share_entries);
        return /* @__PURE__ */ React.createElement("td", { key: "label" }, r.label || "\u2014", splitShare && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-faint)", marginTop: 2 } }, splitShare));
      }
      case "name":
        return /* @__PURE__ */ React.createElement(
          "td",
          {
            key: "name",
            onMouseEnter: (e) => {
              setHoverRelease(r);
              setHoverPos({ x: e.clientX, y: e.clientY });
            },
            onMouseLeave: () => setHoverRelease(null)
          },
          /* @__PURE__ */ React.createElement(Link, { href: `/releases/${r.id}`, className: `${styles.rowLink} ${styles.productTitle}` }, r.title),
          r.cancelled_at && /* @__PURE__ */ React.createElement("span", { className: styles.pill, style: { marginLeft: 6, fontSize: 9, background: "rgba(255,80,80,0.18)", color: "#ff6b6b" }, title: r.cancel_reason || "Cancelled" }, String(r.cancel_reason || "").startsWith("[PENDING]") ? "PENDING" : "CANCELLED"),
          r.pseudo_package_parent_did && albumNameByDid.get(r.pseudo_package_parent_did) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 2 } }, albumNameByDid.get(r.pseudo_package_parent_did)),
          /* @__PURE__ */ React.createElement(ProductTagPills, { styles, release: r, tagSets: productTagSets, style: { marginTop: 4 } }),
          !r.single_album_ep || r.single_album_ep === "Single" ? copyrightChecklistSummary(r.copyright_checklist) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-faint)", marginTop: 4 } }, copyrightChecklistSummary(r.copyright_checklist)) : (() => {
            const tc = trackCopyrightByRelease[r.id];
            if (!tc || tc.total === 0) return null;
            return /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-faint)", marginTop: 4 } }, tc.declared, "/", tc.total, " tracks declared");
          })()
        );
      case "artist":
        return /* @__PURE__ */ React.createElement("td", { key: "artist" }, r.main_artist);
      case "release":
        return /* @__PURE__ */ React.createElement("td", { key: "release" }, fmtDate(r.release_date), r.release_time ? ` ${r.release_time}` : "");
      case "status":
        return /* @__PURE__ */ React.createElement("td", { key: "status" }, (() => {
          const st = releaseStatus(r, pitching?.label);
          return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: STATUS_STYLE[st.general.tone] }, st.general.label), st.tags.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 } }, st.tags.map((t) => /* @__PURE__ */ React.createElement("span", { key: t.key, className: styles.statusBadge, title: t.tip, style: { fontSize: 10.5, padding: "1px 7px", ...STATUS_STYLE[t.tone] } }, t.name))));
        })(), r.media_report_status && /* @__PURE__ */ React.createElement(
          "span",
          {
            className: styles.statusBadge,
            style: { display: "block", marginTop: 4, background: r.media_report_status === "sent" ? "rgba(126,230,168,0.14)" : "rgba(255,202,77,0.14)", color: r.media_report_status === "sent" ? "#7ee6a8" : "#ffca4d" }
          },
          r.media_report_status === "sent" ? "Media Report \u2014 Artist Sent" : "\u0110\xE3 c\xF3 media report"
        ));
      case "statusPitching":
        return /* @__PURE__ */ React.createElement("td", { key: "statusPitching" }, /* @__PURE__ */ React.createElement(
          "span",
          {
            className: styles.statusBadge,
            style: pitching.tone === "orange" ? { background: "rgba(255,107,26,0.12)", color: "#ff9d5c" } : pitching.tone === "yellow" ? { background: "rgba(234,179,8,0.14)", color: "#eab308" } : { background: "rgba(148,163,184,0.14)", color: "var(--text-faint)" }
          },
          pitching.label
        ));
      case "metadata":
        return /* @__PURE__ */ React.createElement("td", { key: "metadata" }, /* @__PURE__ */ React.createElement("span", { className: `${styles.pill} ${pct > 0 ? styles.pillOrange : styles.pillGray}` }, pct, "%"));
      case "booking":
        return /* @__PURE__ */ React.createElement("td", { key: "booking" }, /* @__PURE__ */ React.createElement("span", { className: `${styles.pill} ${bpct > 0 ? styles.pillOrange : styles.pillGray}` }, bpct, "%"));
      case "upload":
        return /* @__PURE__ */ React.createElement("td", { key: "upload" }, /* @__PURE__ */ React.createElement("span", { className: `${styles.pill} ${upct > 0 ? styles.pillOrange : styles.pillGray}` }, upct, "%"));
      default:
        if (col.key.startsWith("subteam:")) {
          const s = col.key.slice("subteam:".length);
          return /* @__PURE__ */ React.createElement("td", { key: col.key, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(
            SubteamToggle,
            {
              on: effectiveSubteamTags(r).includes(s),
              saving: savingSubteam === `${r.id}:${s}`,
              onClick: () => toggleSubteamTag(r, s)
            }
          ));
        }
        return null;
    }
  }
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container, style: { maxWidth: 1400 } }, /* @__PURE__ */ React.createElement("div", { className: styles.topRow }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Overview"), /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 0 } }, "New Release")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center" } }, (isAdminOrAbove(profile) || profile?.segment === "AR") && /* @__PURE__ */ React.createElement(DriveFolderBackfill, null), isAdminOrAbove(profile) && /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => setShowBulkImport(true) }, "Import Releases"), /* @__PURE__ */ React.createElement(Link, { href: "/new-release", className: styles.btnPrimary }, "+ New Release"))), /* @__PURE__ */ React.createElement("div", { className: styles.statRow }, /* @__PURE__ */ React.createElement(StatCard, { label: "Total Releases", value: stats.total, active: !createdFilter, onClick: () => setCreatedFilter(null), onClear: () => setCreatedFilter(null), hideClear: true }), /* @__PURE__ */ React.createElement(StatCard, { label: "Today", value: stats.today, active: createdFilter === "today", onClick: () => setCreatedFilter((f) => f === "today" ? null : "today"), onClear: () => setCreatedFilter(null) }), /* @__PURE__ */ React.createElement(StatCard, { label: "This Week", value: stats.thisWeek, active: createdFilter === "week", onClick: () => setCreatedFilter((f) => f === "week" ? null : "week"), onClear: () => setCreatedFilter(null) }), /* @__PURE__ */ React.createElement(StatCard, { label: "This Month", value: stats.thisMonth, active: createdFilter === "month", onClick: () => setCreatedFilter((f) => f === "month" ? null : "month"), onClear: () => setCreatedFilter(null) }), /* @__PURE__ */ React.createElement(StatCard, { label: "Pre-release", value: stats.preRelease, active: statusFilter === "preRelease", onClick: () => setStatusFilter((f) => f === "preRelease" ? null : "preRelease"), onClear: () => setStatusFilter(null) }), /* @__PURE__ */ React.createElement(StatCard, { label: "Release", value: stats.released, active: statusFilter === "released", onClick: () => setStatusFilter((f) => f === "released" ? null : "released"), onClear: () => setStatusFilter(null) }), /* @__PURE__ */ React.createElement(StatCard, { label: "Post-release", value: stats.postRelease, active: statusFilter === "postRelease", onClick: () => setStatusFilter((f) => f === "postRelease" ? null : "postRelease"), onClear: () => setStatusFilter(null) })), /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 4 } }, "By Media Channel"), /* @__PURE__ */ React.createElement("div", { className: styles.statRow, style: { gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 24 } }, /* @__PURE__ */ React.createElement(StatCard, { label: "All", value: stats.total, active: !channelFilter, onClick: () => setChannelFilter(null), onClear: () => setChannelFilter(null), hideClear: true }), CHANNELS.map((c) => /* @__PURE__ */ React.createElement(StatCard, { key: c, label: c, value: stats.byChannel[c] || 0, active: channelFilter === c, onClick: () => setChannelFilter((f) => f === c ? null : c), onClear: () => setChannelFilter(null) }))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      style: { width: 260 },
      placeholder: "T\xECm ngh\u1EC7 s\u0129, b\xE0i h\xE1t, label, DID\u2026 (h\u1ED7 tr\u1EE3 regex)",
      value: search,
      onChange: (e) => setSearch(e.target.value)
    }
  ), /* @__PURE__ */ React.createElement(DateRangeFilter, { start: dateRangeStart, end: dateRangeEnd, onStartChange: setDateRangeStart, onEndChange: setDateRangeEnd }), /* @__PURE__ */ React.createElement("select", { className: styles.select, style: { maxWidth: 200 }, value: labelFilter, onChange: (e) => setLabelFilter(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Label \u2014 all"), labels.map((l) => /* @__PURE__ */ React.createElement("option", { key: l.label_name, value: l.label_name }, l.label_name))), /* @__PURE__ */ React.createElement("select", { className: styles.select, style: { maxWidth: 170 }, value: picFilter, onChange: (e) => setPicFilter(e.target.value), title: "AR PIC" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "PIC \u2014 all"), /* @__PURE__ */ React.createElement("option", { value: "__none" }, "(no PIC)"), picOptions.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.id, value: p.id }, p.name))), /* @__PURE__ */ React.createElement("select", { className: styles.select, style: { maxWidth: 150 }, value: teamTagFilter, onChange: (e) => setTeamTagFilter(e.target.value), title: "Team tag" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Team tag \u2014 all"), MARKETING_SUBTEAM_TAGS.map((t) => /* @__PURE__ */ React.createElement("option", { key: t, value: t }, t))), showReleaseTagsColumn && /* @__PURE__ */ React.createElement(TagFilterAutocomplete, { options: tagOptions, value: tagFilter, onChange: setTagFilter }), /* @__PURE__ */ React.createElement("label", { style: { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-faint)", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: cancelledOnly, onChange: (e) => setCancelledOnly(e.target.checked) }), " Cancelled only"), /* @__PURE__ */ React.createElement(AdvFilterButton, { styles, open: advOpen, onToggle: () => setAdvOpen((x) => !x), count: advCount }), (typeFilter || labelFilter || tagFilter || picFilter || teamTagFilter || cancelledOnly || search || dateRangeStart || dateRangeEnd || anyStatClickFilter || advCount > 0) && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => {
        clearAdv();
        setLabelFilter("");
        setSearch("");
        setDateRangeStart("");
        setDateRangeEnd("");
      },
      style: { background: "none", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "6px 12px", fontSize: 11, color: "var(--text-faint)", cursor: "pointer" }
    },
    "\u2715 Clear all filters"
  ), /* @__PURE__ */ React.createElement(ResetSortButton, { isDefault, onReset: resetSort, styles }), /* @__PURE__ */ React.createElement(
    ColumnVisibilityButton,
    {
      orderedColumns: colVis.orderedColumns,
      isVisible: colVis.isVisible,
      toggle: colVis.toggle,
      moveTo: colVis.moveTo,
      reset: colVis.reset
    }
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: refresh,
      disabled: refreshing,
      title: "Re-run the current search/filters/page against the database",
      style: { background: "none", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "6px 12px", fontSize: 11, color: "var(--text-faint)", cursor: refreshing ? "default" : "pointer" }
    },
    refreshing ? "Refreshing\u2026" : "\u21BB Refresh"
  ), /* @__PURE__ */ React.createElement(ExportButton, { columns: EXPORT_COLUMNS, filename: `releases-export-${dateStr(/* @__PURE__ */ new Date())}`, fetchRows: exportMatchingReleases }), (isAdminOrAbove(profile) || profile?.segment === "AR") && /* @__PURE__ */ React.createElement(RightsCounterChips, null), "   ", (isAdminOrAbove(profile) || profile?.segment === "AR") && /* @__PURE__ */ React.createElement(
    ExportButton,
    {
      label: "Missing rights",
      columns: [{ key: "did", label: "DID" }, { key: "title", label: "Title" }, { key: "artist", label: "Artist" }, { key: "label", label: "Label" }, { key: "type", label: "Type" }, { key: "release_date", label: "Release date" }, { key: "link", label: "Form link (/newproject)" }],
      filename: `missing-rights-${dateStr(/* @__PURE__ */ new Date())}`,
      fetchRows: exportMissingRights
    }
  ), /* @__PURE__ */ React.createElement(
    AdvFilterPanel,
    {
      styles,
      open: advOpen,
      values: advValues,
      onChange: onAdvChange,
      onClear: clearAdv,
      options: advCoreOptions,
      tagSlot: showReleaseTagsColumn ? /* @__PURE__ */ React.createElement(TagFilterAutocomplete, { options: tagOptions, value: tagFilter, onChange: setTagFilter }) : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text-faint)" } }, "Tags are not visible for your account.")
    }
  )), error && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox }, error), showBulkImport && /* @__PURE__ */ React.createElement(
    BulkReleaseImportPopup,
    {
      styles,
      profile,
      onClose: () => setShowBulkImport(false),
      onImported: () => refresh()
    }
  ), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : releases.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "No releases match these filters.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, colVis.visibleColumns.map((col) => renderColumnHeader(col)))), /* @__PURE__ */ React.createElement("tbody", null, releases.map((r) => {
    const pct = metadataPercent(r);
    const bpct = bookingPct[r.id] ?? 0;
    const upct = uploadPercent(r);
    const pitching = pitchingSummary(r, pitchingData[r.did]);
    return /* @__PURE__ */ React.createElement("tr", { key: r.id }, colVis.visibleColumns.map((col) => renderColumnCell(col, r, { pct, bpct, upct, pitching })));
  })))), /* @__PURE__ */ React.createElement(Pagination, { page, setPage, pageSize, setPageSize, totalPages, totalRows, styles })))), hoverRelease && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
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
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)"
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--accent)", fontWeight: 700, marginBottom: 4 } }, hoverRelease.did),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 6 } }, hoverRelease.title),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-muted)", marginBottom: 8 } }, hoverRelease.main_artist, " \xB7 ", hoverRelease.label),
    /* @__PURE__ */ React.createElement("pre", { style: { fontSize: 11, color: "var(--text-faint)", whiteSpace: "pre-wrap", margin: 0, fontFamily: "inherit" } }, buildProductNote(hoverRelease))
  ));
}
function AdminSubteamSummaryButton({ release, subteamNames, open, onToggleOpen, onClose }) {
  const active = effectiveSubteamTags(release);
  const activeCount = subteamNames.filter((s) => active.includes(s)).length;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "relative", display: "inline-block" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: onToggleOpen,
      title: "View this release's subteam tags",
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        border: "1px solid var(--border-strong)",
        borderRadius: 20,
        padding: "3px 8px",
        background: activeCount > 0 ? "rgba(255,107,26,0.14)" : "transparent",
        cursor: "pointer",
        fontSize: 11,
        fontWeight: 700,
        color: activeCount > 0 ? "#ff9d5c" : "var(--text-faint)"
      }
    },
    "\u{1F3F3} ",
    activeCount > 0 ? activeCount : "\u2014"
  ), open && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { onClick: onClose, style: { position: "fixed", inset: 0, zIndex: 449 } }), /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        position: "absolute",
        top: "calc(100% + 4px)",
        left: 0,
        zIndex: 450,
        minWidth: 160,
        background: "var(--bg-card)",
        border: "1px solid var(--border-strong)",
        borderRadius: 8,
        padding: 10,
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)"
      }
    },
    subteamNames.map((s) => {
      const on = active.includes(s);
      return /* @__PURE__ */ React.createElement("div", { key: s, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "3px 0", fontSize: 12 } }, /* @__PURE__ */ React.createElement("span", { className: `${styles.pill} ${on ? subteamTagPillClass(styles, s) : styles.pillGray}`, style: { opacity: on ? 1 : 0.5 } }, s), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 10 } }, on ? "On" : "Off"));
    })
  )));
}
function SubteamToggle({ on, saving, onClick }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick,
      disabled: saving,
      title: on ? "On \u2014 click to turn off" : "Off \u2014 click to turn on",
      style: {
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
        opacity: saving ? 0.5 : 1
      }
    },
    /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, lineHeight: 1 } }, on ? "\u{1F6A9}" : "\u2691"),
    on ? "ON" : "OFF"
  );
}
function TagFilterAutocomplete({ options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const selected = value ? options.find((o) => o.value === value) : null;
  const draftLower = draft.trim().toLowerCase();
  const suggestions = draftLower ? options.filter((o) => o.label.toLowerCase().includes(draftLower) || o.value.toLowerCase().includes(draftLower)).slice(0, 10) : options.slice(0, 10);
  if (selected) {
    return /* @__PURE__ */ React.createElement(
      "span",
      {
        className: styles.pill,
        style: { display: "inline-flex", alignItems: "center", gap: 6, cursor: "default" },
        title: selected.value
      },
      "Tag: ",
      selected.label,
      /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => onChange(""),
          title: "Clear tag filter",
          style: { background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, fontSize: 12, lineHeight: 1, opacity: 0.7 }
        },
        "\u2715"
      )
    );
  }
  return /* @__PURE__ */ React.createElement("span", { style: { position: "relative", display: "inline-block" } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      style: { width: 180 },
      placeholder: "Tag \u2014 search\u2026",
      value: draft,
      onChange: (e) => setDraft(e.target.value),
      onFocus: () => setOpen(true),
      onBlur: () => setTimeout(() => setOpen(false), 150)
    }
  ), open && suggestions.length > 0 && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        position: "absolute",
        top: "calc(100% + 4px)",
        left: 0,
        zIndex: 450,
        minWidth: 220,
        maxWidth: 320,
        maxHeight: 260,
        overflowY: "auto",
        background: "var(--bg-card)",
        border: "1px solid var(--border-strong)",
        borderRadius: 8,
        padding: 4,
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)"
      }
    },
    suggestions.map((o) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: o.value,
        type: "button",
        onMouseDown: (e) => {
          e.preventDefault();
          onChange(o.value);
          setDraft("");
          setOpen(false);
        },
        style: { display: "block", width: "100%", textAlign: "left", background: "none", border: "none", borderRadius: 6, padding: "5px 8px", fontSize: 12, color: "var(--text)", cursor: "pointer" }
      },
      o.label
    ))
  ));
}
function StatCard({ label, value, active, onClick, onClear, hideClear }) {
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      onClick,
      style: {
        position: "relative",
        cursor: "pointer",
        background: active ? "rgba(255,107,26,0.08)" : void 0,
        border: active ? "1px solid var(--accent)" : void 0,
        borderRadius: active ? 8 : void 0
      },
      className: active ? void 0 : styles.statCard
    },
    active && !hideClear && /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: (e) => {
          e.stopPropagation();
          onClear();
        },
        style: { position: "absolute", top: 6, right: 6, background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", fontSize: 12, padding: 0 }
      },
      "\u2715"
    ),
    /* @__PURE__ */ React.createElement("div", { className: styles.statLabel, style: active ? { padding: "16px 16px 0" } : void 0 }, label),
    /* @__PURE__ */ React.createElement("div", { className: styles.statValue, style: active ? { padding: "0 16px 16px" } : void 0 }, value)
  );
}
