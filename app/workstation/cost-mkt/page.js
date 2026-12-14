"use client";

import NumberInput from "../../../lib/NumberInput";
import MonthGridPicker from "../../../lib/MonthGridPicker";
import { TikTokBookingDetailPopup, SnapshotPopup } from "../../../lib/CostMktPopups";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../lib/AuthContext";
import { fetchAllRows } from "../../../lib/helpers";
import UrlField from "../../../lib/UrlField";
import PillSwitch from "../../../lib/PillSwitch";
import { TIKTOK_CHANNEL_GROUPS, TIKTOK_SUBCHANNELS, ADS_METRICS, buildPackageByRelease, makeBookedFor } from "../../booking/page";
import ExportButton from "../../../lib/spreadsheetExport";
import CostMktImportPopup from "../../../lib/CostMktImport";
import PicTagInput from "../../../lib/PicTagInput";
import { fetchNonDidProducts } from "../../../lib/nonDidProducts";
import { filterProfilesByTeam, autoAssignBatch } from "../../../lib/workstationHelpers";
import { logPicReassign } from "../../../lib/auditLog";
import { useSortableRows } from "../../../lib/useSortableRows";
import SortableTh, { ResetSortButton } from "../../../lib/SortableTh";
import styles from "../../shared.module.css";

import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import { rosterQuery } from "../../../lib/roster";
// Round 315 — new Workstation item, per explicit request + the
// "workstation template.xlsx" reference sheet. A cost-tracking layer on
// top of data that mostly already lives elsewhere: TikTok Channel
// Partner / Ads bookings for the VIEENT TRẢ side (read live via Booking
// Board's own bookedFor(), reused from app/booking/page.js's exports —
// see that file's Round 315 comment), and Booking Không Trong Package
// tickets for the ARTIST TRẢ side (read live from tickets.data). What's
// actually NEW and stored here is the per-release, per-partner/ads-brand
// cost fields — see sql/pending/add-round315-workstation-cost-mkt.sql's
// header for the full breakdown and the explicit clarifications this
// round's design is built on (TOTAL POST = the booked target, read live,
// NOT stored; No. Booking Post / No. Support Post are manually typed,
// not derived; one cost row per release PER partner/ads-brand; Sup
// Cashback is its own column, easy to drop later if it's wrong).
//
// Deliberately NOT the full Booking Board shell — per explicit request,
// this skips that board's big Hạng Mục filter entirely and instead has
// exactly 2 fixed top-level tabs (funded_by) each with exactly 2 fixed
// sub-filters (channel_kind: TikTok Channel / Ads), narrowing further to
// one partner or one ads brand at a time — same "pick a sub-filter, that
// picks the columns" shape Booking Board uses, just with a much smaller,
// fixed set of choices instead of that board's full category list.

const TIKTOK_PARTNERS = TIKTOK_CHANNEL_GROUPS["Partner"];
const ADS_BRANDS = Object.keys(ADS_METRICS);
const BOOKING_NOT_IN_PACKAGE_TAB_KEY = "booking_not_in_package";

function shortPartnerLabel(brand) {
  return (brand || "").replace("EXT TIKTOK - ", "");
}

function fmtVnd(n) {
  if (n === null || n === undefined || n === "") return "0 đ";
  return new Intl.NumberFormat("vi-VN").format(Number(n) || 0) + " đ";
}

function costEntryKey(releaseId, fundedBy, channelKind, brand) {
  return `${releaseId}:${fundedBy}:${channelKind}:${brand}`;
}

// Round 436 — "This Month" counter + the Is_thismonth override switch.
// sameMonth compares calendar month+year only (local time, same getter
// idiom app/releases/page.js's calendarBounds() uses), not a 30-day
// window or anything date-range-shaped — matches "this month = release
// month" literally.
function sameMonth(dateLike, now) {
  if (!dateLike) return false;
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return false;
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

// Round 445 — This Month's basis moved from release_date to Tháng Chi
// Trả, per explicit request ("change the filter this month from release
// date to check upon the column Tháng chi trả"): release date was the
// wrong signal for "does this belong in this month's cost log" — the
// actual payment month is what matters. Tháng Chi Trả is free text (see
// COST_FIELDS's placeholder, "vd: 08/2026"), so this parses defensively
// rather than assuming one clean value — it pulls out every "M/YYYY" or
// "MM/YYYY" token in the string, which also means a cell already holding
// more than one month (e.g. "08/2026, 09/2026", for a release that needed
// a 2nd payment — see Round 445's pitch doc on tracking that properly)
// just works today, with no format change required.
const MONTH_YEAR_RE = /(\d{1,2})\s*\/\s*(\d{4})/g;
function parseThangChiTraTokens(text) {
  if (!text) return [];
  const out = [];
  let m;
  MONTH_YEAR_RE.lastIndex = 0;
  while ((m = MONTH_YEAR_RE.exec(text))) {
    const month = Number(m[1]);
    const year = Number(m[2]);
    if (month >= 1 && month <= 12) out.push({ month: month - 1, year });
  }
  return out;
}
function thangChiTraMatchesMonth(text, now) {
  return parseThangChiTraTokens(text).some((t) => t.month === now.getMonth() && t.year === now.getFullYear());
}

// Round 446 — once a release has real installment rows (see
// workstation_cost_mkt_installments below), those are the authoritative
// answer: does ANY installment's month match the current calendar month.
// A release that's never been switched into installment mode (or has the
// switch on but hasn't added a month yet) falls back to the old Round 445
// text-parse of Tháng Chi Trả, so nothing that already worked stops
// working just because this round exists. override_month (Round 436)
// still wins outright on top of either — it was never removed from the
// schema, just retired from the UI (the Is_thismonth switch that used to
// set it is now Is_installment and does something else — see
// toggleInstallmentMode below) — a release with a still-active prior
// override keeps counting from it.
function isThisMonth(entry, installments, now) {
  if (overrideActive(entry, now)) return true;
  if (installments && installments.length > 0) {
    return installments.some((inst) => sameMonth(inst.month, now));
  }
  return thangChiTraMatchesMonth(entry?.thang_chi_tra, now);
}

// The Is_thismonth switch's own checked state — deliberately NOT the same
// as isThisMonth() above. isThisMonth() answers "does this row count
// toward This Month right now" (true either from release_date alone, or
// from an active override); this answers "is a manual override
// currently the reason." Using isThisMonth() for the switch would make a
// release whose OWN release_date already falls in this month show
// checked with no override present, and unchecking it would instantly
// snap back to checked next render (falling straight back to
// release_date) — confusing, and not what was asked for. This switch
// only reflects/sets the override itself.
function overrideActive(entry, now) {
  return !!(entry?.override_month && sameMonth(entry.override_month, now));
}

// The editable cost fields every row gets, TikTok or Ads alike (Sup
// Cashback included, per this round's explicit follow-up).
//
// Round 447 — "report_link" is relabeled "URL Ads Perform" and no longer
// its own per-row value: it now reads/writes releases.ads_perform_url —
// the SAME url already shared across Booking Board's Ads popups and the
// release detail page's URL tab (see app/booking/page.js's Round 308
// comment — "exactly ONE url per release"). Per explicit request ("merge
// and link to the url field already in dashboard detail page... all of
// the section in the cost marketing now share this one URL instead of
// fragmented like before"), every funded_by/channel_kind/brand combo for
// a release — TikTok Channel or Ads, Vieent or Artist — now shows and
// edits that one shared value, not a separate url per combo. The `key`
// stays "report_link" for this array's own bookkeeping (column
// matching/order), but it's handled as a special case everywhere it's
// actually read or saved — see saveAdsPerformUrl below and the render
// loop's `f.key === "report_link"` branch, which always uses EditableCell
// against `release.ads_perform_url`, same as Cost Dự Kiến, regardless of
// Is_installment (a url can't be "per payment month").
const COST_FIELDS = [
  { key: "cost_du_kien", label: "Cost Dự Kiến", type: "number" },
  { key: "cost_thuc_chay", label: "Cost Thực Chạy", type: "number" },
  { key: "thang_chi_tra", label: "Tháng Chi Trả", type: "text", placeholder: "vd: 08/2026" },
  { key: "report_link", label: "URL Ads Perform", type: "url" },
  { key: "vieent_ho_tro", label: "Vieent Hỗ Trợ", type: "number" },
  { key: "artist_tra", label: "Artist Trả", type: "number" },
  { key: "sup_cashback", label: "Sup Cashback", type: "number" },
];
// Round 581 — Booking Không Package (artist trả) side only: two manual columns at the far right of the table.
// Stored flat on the cost entry (workstation_cost_mkt_entries.payment_status / payment_method), not per month.
const PAYMENT_STATUS_OPTIONS = ["Đã thanh toán", "Chưa thanh toán"];
const PAYMENT_FIELDS = [
  { key: "payment_status", label: "Status Thanh Toán", type: "select" },
  { key: "payment_method", label: "Hình Thức Thanh Toán", type: "text", placeholder: "vd: chuyển khoản" },
];
// TikTok Channel tables only — per the reference sheet, Ads tables don't
// get these (a metric count isn't a "post").
const POST_FIELDS = [
  { key: "no_booking_post", label: "No. Booking Post" },
  { key: "no_support_post", label: "No. Support Post" },
];

// Round 446 — the fields that move INTO a per-installment row once a
// release's Is_installment switch is on; everything else in COST_FIELDS
// (Cost Dự Kiến — the estimate, never per-payment; Tháng Chi Trả — now the
// installment picker itself; URL Ads Perform — Round 447, one shared url
// per release, never per-payment either) stays exactly where it was. Same
// key/label/type shape as COST_FIELDS on purpose so InstallmentEditableCell
// can reuse EditableCell's own input rendering unchanged.
const INSTALLMENT_FIELDS = [
  { key: "cost_thuc_chay", label: "Cost Thực Chạy", type: "number" },
  { key: "vieent_ho_tro", label: "Vieent Hỗ Trợ", type: "number" },
  { key: "artist_tra", label: "Artist Trả", type: "number" },
  { key: "sup_cashback", label: "Sup Cashback", type: "number" },
];

// Round 579 — when a release is in Is_installment mode, these three also get a value PER MONTH (columns of the same names on
// workstation_cost_mkt_installments; sql/pending/add-round579-cost-mkt-month-numbers.sql). What was typed on the flat entry before
// months existed stays as an "all months" BASE: the All view = base + every month, a picked month = that month only.
// (Cost Thực Chạy was already per month; its flat value keeps being ignored once months exist, exactly as before.)
const MONTHLY_BASE_KEYS = ["no_booking_post", "no_support_post", "cost_du_kien"];

// "2026-08-01" -> "08/2026". Installments are always stored at the 1st of
// the month (see the Round 446 SQL migration's comment) — this only ever
// reads the month/year back off that, same display format the old free-
// text field's placeholder already used.
function fmtMonth(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
// "2026-08" (an <input type="month"> value) -> "2026-08-01", the date
// shape the table itself stores.
function monthInputToDate(monthStr) {
  return monthStr ? `${monthStr}-01` : null;
}
function currentMonthInputValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// Round 543 — Cost Marketing used to download EVERY TikTok-Channel/Ads row of
// media_booking_entries (+ media_booking_content_entries) just to count them
// per (release, category, brand, platform, subchannel): ~8 paged requests,
// ~560 kB per page load. The two RPCs in
// sql/pending/add-round543-cost-mkt-entry-totals.sql return the SAME counts
// already grouped on the server. Rows below are the grouped shape:
//   entry totals:   { release_id, category_id, channel_name, platform, subchannel_type, n, qty }
//   content totals: { release_id, package_id, category_id, brand, platform, n, posts }
// If the SQL hasn't been run yet (RPC missing) the page falls back to the old
// full download and groups it on the client into the same shape, so nothing
// breaks in between.
function groupEntryRows(rows) {
  const m = new Map();
  (rows || []).forEach((e) => {
    const key = [e.release_id, e.category_id, e.channel_name || "", e.platform || "", e.subchannel_type || ""].join("|");
    const g = m.get(key) || { release_id: e.release_id, category_id: e.category_id, channel_name: e.channel_name || "", platform: e.platform || "", subchannel_type: e.subchannel_type || "", n: 0, qty: 0 };
    g.n += 1;
    g.qty += Number(e.quantity) || 0;
    m.set(key, g);
  });
  return [...m.values()];
}
function groupContentRows(rows) {
  const m = new Map();
  (rows || []).forEach((c) => {
    const key = [c.release_id, c.package_id, c.category_id, c.brand ?? "\u0000", c.platform || ""].join("|");
    const g = m.get(key) || { release_id: c.release_id, package_id: c.package_id, category_id: c.category_id, brand: c.brand ?? null, platform: c.platform || "", n: 0, posts: 0 };
    g.n += 1;
    g.posts += Number(c.count_posts) || 0;
    m.set(key, g);
  });
  return [...m.values()];
}
async function fetchEntryTotals(categoryIds) {
  const { data, error } = await supabase.rpc("cost_mkt_entry_totals", { p_category_ids: categoryIds });
  if (!error && Array.isArray(data)) {
    return data.map((a) => ({ release_id: a[0], category_id: a[1], channel_name: a[2] || "", platform: a[3] || "", subchannel_type: a[4] || "", n: Number(a[5]) || 0, qty: Number(a[6]) || 0 }));
  }
  const { data: raw } = await fetchAllRows(() =>
    supabase.from("media_booking_entries").select("id, release_id, category_id, channel_name, platform, subchannel_type, quantity").in("category_id", categoryIds).order("id")
  );
  return groupEntryRows(raw);
}
async function fetchContentTotals(categoryIds) {
  const { data, error } = await supabase.rpc("cost_mkt_content_totals", { p_category_ids: categoryIds });
  if (!error && Array.isArray(data)) {
    return data.map((a) => ({ release_id: a[0], package_id: a[1], category_id: a[2], brand: a[3], platform: a[4] || "", n: Number(a[5]) || 0, posts: Number(a[6]) || 0 }));
  }
  const { data: raw } = await fetchAllRows(() =>
    supabase.from("media_booking_content_entries").select("id, release_id, package_id, category_id, brand, platform, count_posts").in("category_id", categoryIds).order("id")
  );
  return groupContentRows(raw);
}

export default function WorkstationCostMkt() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [releases, setReleases] = useState([]);
  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [contentEntries, setContentEntries] = useState([]); // Round 481 — media_booking_content_entries (package-scoped draft counts)
  const [entries, setEntries] = useState([]); // media_booking_entries — Round 316 fix, see below
  const [notInPackageTickets, setNotInPackageTickets] = useState([]);
  // Round 496 — the URLs / quantities added in the NON-PACKAGE BOOKING workstation (the "added" side of Artist Trả).
  const [npbEntries, setNpbEntries] = useState([]);
  // Round 493 — label name -> LBL_ type (labels.default_lbl_tag), for the Label filter's "External (Hợp Tác)" option.
  const [labelTagByName, setLabelTagByName] = useState({});
  const [labelFilter, setLabelFilter] = useState("");
  const [nonDidProducts, setNonDidProducts] = useState([]); // Round 488 — products without a release DID, shown as pseudo-releases on the Artist Trả side
  const [costEntries, setCostEntries] = useState({}); // costEntryKey -> row
  const [installmentsByKey, setInstallmentsByKey] = useState({}); // costEntryKey -> [row], sorted by month asc
  // Round 458 — §3b: real PIC tracking for this workstation for the first
  // time, multi-PIC from day one (workstation_assignments, same table/
  // precedence chain as Upload/Confirm/Pre-release — one row per release,
  // column_key "all", no per-month axis: see task-tracker-kpi-overhaul-
  // spec.md §3b's correction note on why "per month" didn't hold up).
  const [picProfiles, setPicProfiles] = useState([]);
  const [picDefaults, setPicDefaults] = useState([]);
  const [picAssignments, setPicAssignments] = useState({}); // release_id -> pic_profile_ids[]

  const [fundedBy, setFundedBy] = useState("vieent"); // "vieent" | "artist"
  const [channelKind, setChannelKind] = useState("tiktok"); // "tiktok" | "ads"
  const [partnerBrand, setPartnerBrand] = useState(TIKTOK_PARTNERS[0]);
  const [adsBrand, setAdsBrand] = useState(ADS_BRANDS[0]);
  const [showAll, setShowAll] = useState(false);   // Round 654 — "All" tab: read-only overview over every partner / ads brand
  const brand = channelKind === "tiktok" ? partnerBrand : adsBrand;

  // Round 445 — Sup Cashback only applies to TikTok Channel partners and
  // the Ads "TikTok Ads" brand, per explicit request ("hide sup cashback
  // for all but tiktok ads and TikTok channel"); every other Ads brand
  // (Facebook/YouTube/Spotify Ads) never shows or edits this column.
  // Doesn't touch saveField's payload shape or SummaryCard's all-time
  // total below — this only hides the column+header for brands it
  // doesn't apply to; any value already stored for another brand (legacy
  // data) is left alone, just no longer editable from here.
  const showSupCashback = channelKind === "tiktok" || brand === "TikTok Ads";
  // Round 475 — on the TikTok Channel tabs the url column is its OWN field
  // ("Report Link", stored per release+brand on the cost entry), no longer
  // the release-wide URL Ads Perform. Ads tabs keep URL Ads Perform.
  const costFields = useMemo(
    () => [
      ...COST_FIELDS
        .filter((f) => f.key !== "sup_cashback" || showSupCashback)
        .map((f) => (f.key === "report_link" && channelKind === "tiktok" ? { ...f, label: "Report Link" } : f)),
      ...(fundedBy === "artist" ? PAYMENT_FIELDS : []),
    ],
    [showSupCashback, channelKind, fundedBy]
  );
  const installmentFields = useMemo(
    () => INSTALLMENT_FIELDS.filter((f) => f.key !== "sup_cashback" || showSupCashback),
    [showSupCashback]
  );

  // Round 436 introduced "This Month" / "All" counters (This Month = the
  // real current calendar month, not pickable). Round 447 replaces "This
  // Month" with an actual month FILTER, per explicit request ("drop the
  // filter this month, instead, add filter for month... click on the
  // button open a popup to pick month, then filter base on that month
  // instead") — filterMonth is the picked "YYYY-MM" (defaults to the
  // current month so the page is still useful before anyone touches the
  // picker), monthFilterActive is still the same on/off switch "All" used
  // to flip, now just driven by picking a month (or clearing back to All)
  // instead of a fixed toggle. Same click-to-filter/click-again-to-clear
  // idiom app/releases/page.js's own stat cards use — "All" still clears
  // it the same way it always did.
  const [filterMonth, setFilterMonth] = useState(() => currentMonthInputValue());
  const [monthFilterActive, setMonthFilterActive] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const filterMonthDate = useMemo(() => {
    const [y, m] = filterMonth.split("-").map(Number);
    return new Date(y, (m || 1) - 1, 1);
  }, [filterMonth]);
  const [showOverrideColumn, setShowOverrideColumn] = useState(false);

  // Round 446 — which installment is currently showing per row (keyed by
  // costEntryKey), and which release the "Add Month" popup is open for
  // (null = closed). Defaults to the LATEST installment (highest index
  // once sorted ascending) the first time a row with any installments
  // renders — see the rows memo below for where that default gets
  // applied, since it needs the actual installments array to know how
  // many there are.
  const [activeInstallmentIdx, setActiveInstallmentIdx] = useState({});
  const [addInstallmentFor, setAddInstallmentFor] = useState(null);

  useEffect(() => {
    if (!supabase) return;
    load();
  }, []);

  async function load() {
    setLoading(true);
    const [{ data: rels }, { data: cats }, { data: tabRow }, { data: costEntryRows }, { data: installmentRows }, { data: profs }, { data: assigns }] = await Promise.all([
      fetchAllRows(() =>
        supabase.from("releases").select("id, did, title, main_artist, release_date, project_type, ads_perform_url, label, gate_co_trong_net_youtube").is("cancelled_at", null).order("release_date", { ascending: false })
      ),
      supabase.from("package_categories").select("id, name"),
      supabase.from("ticket_tabs").select("id").eq("key", BOOKING_NOT_IN_PACKAGE_TAB_KEY).maybeSingle(),
      fetchAllRows(() => supabase.from("workstation_cost_mkt_entries").select("*")),
      // Round 446 — sql/pending/add-round446-cost-mkt-installments.sql.
      // fetchAllRows never throws (it returns { data, error } even when
      // the table doesn't exist yet) — the `data || []` fallback below is
      // what actually keeps this page working before that SQL has been
      // applied: every row just falls back to legacy (non-installment)
      // behavior, same as a release that's never turned Is_installment on.
      fetchAllRows(() => supabase.from("workstation_cost_mkt_installments").select("*")),
      // Round 458 — PIC tracking, see state comment above.
      rosterQuery(supabase).order("name"),
      fetchAllRows(() => supabase.from("workstation_assignments").select("release_id, pic_profile_id, pic_profile_ids, auto_assigned").eq("workstation", "cost_mkt")),
    ]);
    // Round 488 — non-DID products (sql/pending/add-round488-non-did-products.sql).
    // Each becomes a pseudo-release keyed by the product's own id, with its
    // short code standing in for the DID, so every cost / installment / PIC /
    // import path that keys on release.id keeps working unchanged. Before the
    // SQL is applied the fetch just errors and the list stays empty.
    supabase.from("labels").select("label_name, default_lbl_tag").then(({ data: lbls }) => {
      const m = {};
      (lbls || []).forEach((l) => { if (l.label_name) m[l.label_name.trim().toLowerCase()] = l.default_lbl_tag || ""; });
      setLabelTagByName(m);
    });
    const nonDidList = await fetchNonDidProducts();
    setNonDidProducts(nonDidList);
    const pseudoReleases = nonDidList.map((p) => ({ id: p.id, did: p.code, title: p.name, main_artist: p.artist || "Non-DID product", release_date: null, project_type: null, ads_perform_url: null, label: p.label || "", isNonDid: true }));
    const releaseList = [...(rels || []), ...pseudoReleases];
    setReleases(releaseList);
    setCategories(cats || []);

    // Round 458 — PIC tracking load/reclaim/auto-assign, same shape as
    // app/workstation/upload/page.js's own load().
    const scopedProfs = filterProfilesByTeam(profs || [], "Marketing");
    setPicProfiles(scopedProfs);
    const picMap = {};
    let picDef = [];
    const picAutoAssignedIds = [];
    (assigns || []).forEach((a) => {
      const ids = a.pic_profile_ids || (a.pic_profile_id ? [a.pic_profile_id] : []);
      if (a.release_id === null) picDef = ids;
      else {
        picMap[a.release_id] = ids;
        if (a.auto_assigned) picAutoAssignedIds.push(a.release_id);
      }
    });
    if (picDef.length > 0 && picAutoAssignedIds.length > 0) {
      for (let i = 0; i < picAutoAssignedIds.length; i += 100) await supabase.from("workstation_assignments").delete().eq("workstation", "cost_mkt").eq("auto_assigned", true).in("release_id", picAutoAssignedIds.slice(i, i + 100));
      picAutoAssignedIds.forEach((rid) => { delete picMap[rid]; });
    }
    setPicDefaults(picDef);
    setPicAssignments(picMap);
    if (picDef.length === 0) {
      autoAssignBatch({
        profiles: scopedProfs, segment: "Marketing", workstation: "cost_mkt", releases: releaseList.filter((r) => !r.isNonDid), assigned: picMap,
        onAssigned: (ids, pid) => setPicAssignments((prev) => { const n = { ...prev }; ids.forEach((id) => { if (n[id] == null) n[id] = [pid]; }); return n; }),
      });
    }

    // Round 316 fix — this used to only fetch media_booking_packages
    // (the PLANNED/booked target, only present once a package is locked
    // in on the release) and never media_booking_entries at all — the
    // ACTUAL added links, which is what Booking Board's own cells mostly
    // show and what exists for a release regardless of whether it ever
    // got a locked package. That's why this page came up with nothing
    // hooked to it even for releases with real activity on the board: a
    // release with posted links but no locked package has bookedFor()
    // returning null for everything, so totalPost was always 0. Now
    // fetches entries too and reads added-vs-booked exactly the way
    // Booking Board's own BrandCell does (see makeAddedFor/makeBookedFor
    // in app/booking/page.js, both exported for this page to reuse).
    // Scoped to just the TikTok Channel + Ads categories (the only two
    // this page ever shows) instead of every release id, the same way
    // Booking Board itself scopes to its current page's ids — avoids an
    // .in() list of every release id in the system.
    const tiktokAdsCategoryIds = (cats || []).filter((c) => c.name === "TikTok Channel" || c.name === "Ads").map((c) => c.id);
    const releaseIds = releaseList.map((r) => r.id);
    const [{ data: pkgs }, { data: ents }, ticketRows, { data: contentRows }, npbRes] = await Promise.all([
      // Round 475 — was ONE .in("release_id", <every release id>) call. With
      // ~950 releases that URL is ~35 KB, which the API gateway can reject
      // outright (the call then returns no data and every "booked"/package
      // number on this page — Thruplay included — silently reads empty).
      // Now fetched in chunks of 100 ids.
      releaseIds.length > 0
        ? (async () => {
            const chunks = [];
            for (let i = 0; i < releaseIds.length; i += 100) chunks.push(releaseIds.slice(i, i + 100));
            const results = await Promise.all(
              chunks.map((ids) =>
                supabase
                  .from("media_booking_packages")
                  .select("id, release_id, name, media_booking_package_lines(category_id, brand, quantity, metric_quantities, brand_column_quantities)")
                  .in("release_id", ids)
              )
            );
            return { data: results.flatMap((r) => r.data || []) };
          })()
        : Promise.resolve({ data: [] }),
      // Round 543 — grouped on the server (see fetchEntryTotals above).
      tiktokAdsCategoryIds.length > 0
        ? fetchEntryTotals(tiktokAdsCategoryIds).then((data) => ({ data }))
        : Promise.resolve({ data: [] }),
      tabRow?.id
        ? fetchAllRows(() => supabase.from("tickets").select("id, data, status").eq("tab_id", tabRow.id).is("deleted_at", null))
        : Promise.resolve({ data: [] }),
      // Round 481 — the package's own DRAFT counts (what was typed in the
      // Media Booking grid per package). INT packages often have these but
      // were never Summarized into package lines, so they showed nothing.
      tiktokAdsCategoryIds.length > 0
        ? fetchContentTotals(tiktokAdsCategoryIds).then((data) => ({ data }))
        : Promise.resolve({ data: [] }),
      fetchAllRows(() => supabase.from("non_package_booking_entries").select("id, row_key, category, brand, hang_muc, link, quantity, status")),
    ]);
    setNpbEntries(npbRes?.error ? [] : npbRes?.data || []);
    setContentEntries(contentRows || []);
    setPackages(pkgs || []);
    setEntries(ents || []);
    setNotInPackageTickets(ticketRows?.data || []);

    // Round 504 — self-heal: a Booking Không Trong Package ticket carrying a Non-DID code that has no
    // non_did_products row (code typed by hand, product row deleted, ...) would never get a Cost
    // Marketing row. Create the missing product from the ticket's own data, then show it.
    {
      const have = new Set(nonDidList.map((p) => p.code));
      const missing = new Map();
      (ticketRows?.data || []).forEach((t) => {
        const d = t.data || {};
        const code = String(d.nonDidCode || "").trim();
        if (!code || d.relatedDid || have.has(code) || missing.has(code) || t.status === "CANCELED" || t.status === "REFUND") return;
        missing.set(code, {
          name: String(d.productName || d.tenBai || "").trim(),
          artist: String(d.nonDidArtist || "").trim() || null,
          label: String(d.label || "").trim() || null,
          code,
          created_by: profile?.id || null,
        });
      });
      const rowsToAdd = [...missing.values()].filter((r) => r.name);
      if (rowsToAdd.length > 0) {
        let res = await supabase.from("non_did_products").insert(rowsToAdd).select("id, name, artist, note, code, release_date, label");
        if (res.error) res = await supabase.from("non_did_products").insert(rowsToAdd.map(({ label, ...r }) => r)).select("id, name, artist, note, code");
        if (!res.error && res.data?.length) {
          setNonDidProducts((prev) => [...prev, ...res.data]);
          setReleases((prev) => [
            ...prev,
            ...res.data.map((p) => ({ id: p.id, did: p.code, title: p.name, main_artist: p.artist || "Non-DID product", release_date: null, project_type: null, ads_perform_url: null, label: p.label || "", isNonDid: true })),
          ]);
        }
      }
    }

    const byKey = {};
    (costEntryRows || []).forEach((e) => { byKey[costEntryKey(e.release_id, e.funded_by, e.channel_kind, e.brand)] = e; });
    setCostEntries(byKey);

    // Round 446 — same costEntryKey grouping, sorted ascending by month so
    // index 0 is always the earliest payment and the last index is always
    // the most recent — what the ◀/▶ cycling and the default-to-latest
    // starting index both rely on.
    const installmentsByKeyMap = {};
    (installmentRows || []).forEach((row) => {
      const k = costEntryKey(row.release_id, row.funded_by, row.channel_kind, row.brand);
      (installmentsByKeyMap[k] = installmentsByKeyMap[k] || []).push(row);
    });
    Object.values(installmentsByKeyMap).forEach((list) => list.sort((a, b) => new Date(a.month) - new Date(b.month)));
    setInstallmentsByKey(installmentsByKeyMap);
    setLoading(false);
  }

  const categoryIdByName = useMemo(() => {
    const map = {};
    categories.forEach((c) => (map[c.name] = c.id));
    return map;
  }, [categories]);
  const packageByRelease = useMemo(() => buildPackageByRelease(releases, packages), [releases, packages]);
  const bookedFor = useMemo(() => makeBookedFor(packageByRelease, categoryIdByName), [packageByRelease, categoryIdByName]);
  // Round 543 — same matching rule as makeAddedFor (app/booking/page.js), but over the
  // grouped totals: Ads sums quantity, every other category counts rows.
  const addedFor = useMemo(() => (release, categoryName, brand, platform, subchannelType, pool) => {
    const categoryId = categoryIdByName[categoryName];
    let total = 0;
    for (const e of pool) {
      if (e.release_id !== release.id || e.category_id !== categoryId) continue;
      if (!(brand === null || (e.channel_name || "") === (brand || ""))) continue;
      if (!(platform == null || (e.platform || "") === platform)) continue;
      if (!(subchannelType == null || (e.subchannel_type || "") === subchannelType)) continue;
      total += categoryName === "Ads" ? e.qty : e.n;
    }
    return total;
  }, [categoryIdByName]);

  // Booking Không Trong Package tickets, indexed by the release DID they
  // point at (ticket.data.relatedDid — see lib/ticketConfigs.js's
  // booking_not_in_package releaseFieldMap) so a lookup by release is a
  // plain object access instead of a filter() per cell.
  const ticketsByDid = useMemo(() => {
    const map = {};
    const codeByName = {};
    nonDidProducts.forEach((p) => { codeByName[p.name.trim().toLowerCase()] = p.code; });
    notInPackageTickets.forEach((t) => {
      // Round 491 — cancelled / refunded tickets are not real bookings.
      if (t.status === "CANCELED" || t.status === "REFUND") return;
      // Round 488 — a ticket for a non-DID product points at its product code.
      const did = t.data?.relatedDid || String(t.data?.nonDidCode || "").trim() || (t.data?.productName ? codeByName[String(t.data.productName).trim().toLowerCase()] : null) || codeByName[String(t.data?.tenBai || "").trim().toLowerCase()] || null;
      if (!did) return;
      (map[did] = map[did] || []).push(t.data);
    });
    return map;
  }, [notInPackageTickets, nonDidProducts]);

  // Round 493 — a row's Label: the release's own label; a non-DID product uses
  // its saved label, else the one typed on its booking tickets.
  const labelOf = (r) => (r.label || (r.isNonDid ? (ticketsByDid[r.did] || []).map((d) => d.label).find(Boolean) : "") || "").trim();
  const isExternalLabel = (name) => labelTagByName[String(name || "").trim().toLowerCase()] === "LBL_EXTERNAL";

  const npbEntriesByKey = useMemo(() => {
    const m = {};
    npbEntries.forEach((e) => { (m[e.row_key] = m[e.row_key] || []).push(e); });
    return m;
  }, [npbEntries]);

  // Artist Trả's per-(release, brand, hạng mục) quantity — sum of
  // Số Lượng across every matching ticket (Brand/Hạng Mục are free text
  // on that ticket type, so this only picks up a ticket whose text
  // matches this page's own vocabulary exactly — see this round's
  // clarifying-questions answer).
  // Round 487 — the NON-PACKAGE BOOKING workstation writes TikTok Channel
  // entries as one LINK per ticket (no Số Lượng), so those count 1 each;
  // before, they summed to 0 here. Ads entries still count their soLuong.
  // Rows are also matched on their own Hạng Mục category (TikTok Channel vs
  // Ads) so a same-named brand can't leak across the two kinds. Tickets
  // from the old New-Ticket form carry no category: they keep the old
  // soLuong behaviour.
  // Round 496 — Artist Trả works like the package side: BOOKED = the tickets' Số
  // liệu / Số lượng (the target), ADDED = what the NON-PACKAGE BOOKING workstation
  // recorded (TikTok: one per link, Ads: summed quantity). Tickets with no Brand
  // (or a Brand not on this tab) don't count anywhere yet.
  function artistQty(release, brandValue, hangMuc, kind) {
    const rows = ticketsByDid[release.did] || [];
    const catWanted = kind === "tiktok" ? "TikTok Channel" : "Ads";
    const booked = rows
      .filter((d) => (d.brand || "").trim() === brandValue && (d.hangMuc || "").trim() === hangMuc && (!d.category || d.category === catWanted))
      .reduce((sum, d) => sum + (Number(d.soLuong) || 0), 0);
    const mine = (npbEntriesByKey[release.did] || []).filter((e) => e.category === catWanted && (e.brand || "") === brandValue && (e.hang_muc || "") === hangMuc);
    const added = kind === "tiktok" ? mine.length : mine.reduce((sum, e) => sum + (Number(e.quantity) || 0), 0);
    return { added, booked: booked > 0 ? booked : null };
  }

  // Round 499 — Ads brand tabs are the same names on both sides, exactly like TikTok Channel: what
  // differs is the DATA (Vieent = package board, Artist Trả = non-package tickets / workstation).
  // A brand tab with no non-package data just shows an empty table — no fallback to package numbers.
  const adsBrandList = ADS_BRANDS;
  const columns = channelKind === "tiktok" ? TIKTOK_SUBCHANNELS : ADS_METRICS[adsBrand] || [];
  const categoryName = channelKind === "tiktok" ? "TikTok Channel" : "Ads";

  // One row per release, with its per-column values + whether it has
  // anything at all worth showing (real activity in any column, OR a
  // cost entry already saved for it — so a manually-entered cost row
  // never disappears just because the underlying booking count changed).
  //
  // Round 316 fix — each column's value is now { added, booked }, read
  // the exact same way Booking Board's own cells are (added = real
  // posted links from media_booking_entries; booked = the package's
  // target, null when no package is locked yet). Total Post sums ADDED
  // (actual posts), not booked — matches "TOTAL POST" as a literal count
  // of posts made, and means a release shows up here as soon as it has
  // real activity on the board, whether or not it ever got a package
  // locked. A release with only a booked target and 0 posts so far still
  // shows (hasSomething also checks totalBooked), same visibility rule
  // Booking Board itself uses.
  // Round 447 — isThisMonth is now evaluated against the PICKED filter
  // month (filterMonthDate), not always "today" — see filterMonth's own
  // comment above. The field name stays isThisMonth to minimize churn;
  // it now means "matches the currently selected month filter."
  function computeRows(kind, br, fb = fundedBy) {
    const cols = kind === "tiktok" ? TIKTOK_SUBCHANNELS : ADS_METRICS[br] || [];
    const catName = kind === "tiktok" ? "TikTok Channel" : "Ads";
    // Round 580 — the Round 507 "Có Trong Net YouTube" gate stays on the BOOKING PACKAGE (Vieent trả) side only: its YouTube Ads list shows
    // songs flagged "Có Trong Net YouTube". Booking Không Package (artist trả) is not gated (Round 579), so non-DID products and unflagged songs show there.
    const youtubeNetOnly = kind === "ads" && br === "YouTube Ads" && fb === "vieent";
    return releases
      .filter((r) => !youtubeNetOnly || r.gate_co_trong_net_youtube === "true")
      .map((r) => {
        const values = cols.map((col) => {
          const platform = kind === "ads" ? col : null;
          const subchannelType = kind === "tiktok" ? col : null;
          // Round 447 — Thru Play (YouTube Ads' one and only metric) now
          // shows ONLY the package's own quantity — the number the artist
          // picked when choosing the package — per explicit request
          // ("take from the package chosen by artist instead of the input
          // from booking board"). Booking Board's own "added" count (what
          // ops actually typed in as the ads ran) is no longer read here
          // at all for this one column; every other Ads metric and every
          // TikTok Channel column is unchanged. Stored in `added` (not
          // `booked`) so the existing "{added}{ / booked}" cell render,
          // totalPost sum, and hasSomething check all keep working with no
          // further changes — pkgSourced just lets the cell pick a
          // different title/tooltip.
          // Round 475 — Facebook Ads' metrics (Lượt tiếp cận / tương tác /
          // truy cập) get the same package-only treatment, per request
          // ("lấy số từ gói, bỏ qua" — take it from the package, ignore the
          // Booking Board input).
          // Round 498 — package-sourced numbers belong to the Vieent (package) side only; Artist Trả reads its own tickets below.
          if (fb === "vieent" && kind === "ads" && (br === "Facebook Ads" || (br === "YouTube Ads" && col === "Thruplay (Views)"))) {
            return { added: bookedFor(r, catName, br, platform, subchannelType), booked: null, pkgSourced: true };
          }
          if (fb === "vieent") {
            let booked = bookedFor(r, catName, br, platform, subchannelType);
            let draft = false;
            // Round 481 — no Summarized package line for this cell: fall back
            // to the resolved package's own content-entry count (INT
            // packages especially). Marked draft so the tooltip says so.
            if (booked == null) {
              const pkgId = packageByRelease[r.id]?.id;
              if (pkgId) {
                const hits = contentEntries.filter((c) => c.release_id === r.id && c.package_id === pkgId && c.category_id === categoryIdByName[catName] && c.brand === br && (c.platform || "") === col);
                if (hits.length > 0) { booked = hits.reduce((sum, c) => sum + c.posts, 0); draft = true; }
              }
            }
            return {
              added: addedFor(r, catName, br, platform, subchannelType, entries),
              booked,
              draft,
            };
          }
          return artistQty(r, br, col, kind);
        });
        const key = costEntryKey(r.id, fb, kind, br);
        const entry = costEntries[key];
        // Round 478 — manual overrides imported from a file (see
        // lib/CostMktImport.js): { [column label]: { added, booked? } },
        // stored on the cost entry. They replace the live number for that
        // one cell only; baseValues keeps the live ones so import can tell
        // "unchanged" from "edited" and a re-import can clear an override.
        const baseValues = values;
        const ov = entry?.metric_overrides || {};
        const shownValues = values.map((v, i) => {
          const o = ov[cols[i]];
          if (!o) return v;
          return { ...v, added: o.added ?? v.added, booked: o.booked !== undefined ? o.booked : v.booked, manual: true };
        });
        const totalPost = shownValues.reduce((sum, v) => sum + (v.added || 0), 0);
        const totalBooked = shownValues.reduce((sum, v) => sum + (v.booked || 0), 0);
        const installments = installmentsByKey[key] || [];
        const hasEntry = !!entry && Object.values(entry).some((v) => v !== null && v !== undefined && v !== "" && typeof v !== "object");
        return {
          release: r,
          values: shownValues,
          baseValues,
          totalPost,
          entry,
          installments,
          hasSomething: totalPost > 0 || totalBooked > 0 || hasEntry || installments.length > 0,
          isThisMonth: isThisMonth(entry, installments, filterMonthDate),
        };
      })
      .filter((row) => row.hasSomething);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }

  const rows = useMemo(() => computeRows(channelKind, brand),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  [releases, columns, fundedBy, channelKind, brand, bookedFor, addedFor, entries, contentEntries, packageByRelease, categoryIdByName, costEntries, installmentsByKey, ticketsByDid, npbEntriesByKey, filterMonthDate]);

  // Round 436 introduced This Month / All counters; Round 447 keeps the
  // same two-card/click-to-filter shape but "This Month" is now "the
  // picked month" (thisMonthCount/isThisMonth really mean "matches
  // filterMonth" now — see that state's comment above). Counters are
  // always over the FULL current-tab row set (not already narrowed by
  // monthFilterActive), same "counters don't move just because you
  // clicked them" rule the Releases page's own stat cards follow.
  // displayedRows is what the table actually renders.
  // Round 482 — "hide the zero rows": drop releases whose package booking
  // number OR posted/paid number is 0 (e.g. BK MUSIC rows that only exist
  // because of a 0 line). Rows holding hand-typed data (No. Booking/Support
  // Post or any cost) are always kept, so real cost entries never vanish.
  // Booking (package target) is only meaningful on the Vieent tab, so the
  // Artist tab only applies the "posted" half.
  const [hideZero, setHideZero] = useState(true);
  const isZeroRow = (row, fb = fundedBy) => {
    const e = row.entry || {};
    const typed = [e.no_booking_post, e.no_support_post, e.cost_du_kien, e.cost_thuc_chay, e.vieent_ho_tro, e.artist_tra, e.sup_cashback].some((v) => v != null && v !== "" && Number(v) !== 0);
    if (typed || (row.installments || []).length > 0) return false;
    const booked = row.values.reduce((sum, v) => sum + (v.booked || 0), 0);
    const bookingZero = fb === "vieent" && booked === 0 && !row.values.some((v) => v.pkgSourced && v.added);
    // Round 496 — on Artist Trả a booked target (ticket number) keeps the row even before anything is added.
    return bookingZero || (row.totalPost === 0 && (fb === "vieent" || booked === 0));
  };
  // Round 631 — sortable by release date (default: furthest in the future first).
  const rowsWithDate = useMemo(() => rows.map((r) => ({ ...r, release_date: r.release?.release_date || null })), [rows]);
  const { sorted: sortedRows, sort, toggleSort, resetSort, isDefault } = useSortableRows(rowsWithDate);
  const visibleRows = hideZero ? sortedRows.filter((row) => !isZeroRow(row)) : sortedRows;
  const hiddenZeroCount = sortedRows.length - visibleRows.length;
  // Round 482 — export scope: everything on the tab, or only releases whose
  // Cost Thực Chạy is still empty ("chưa có số") — handy for handing out a
  // fill-in sheet. Both respect the 0-row filter above.
  const [exportMissingOnly, setExportMissingOnly] = useState(false);
  const costMissing = (row) => row.entry?.cost_thuc_chay == null || row.entry?.cost_thuc_chay === "";
  const exportScope = (list) => {
    const base = hideZero ? list.filter((r) => !isZeroRow(r)) : list;
    return exportMissingOnly ? base.filter(costMissing) : base;
  };
  const thisMonthCount = useMemo(() => visibleRows.filter((row) => row.isThisMonth).length, [visibleRows]);
  const allCount = visibleRows.length;
  const displayedRows = monthFilterActive ? visibleRows.filter((row) => row.isThisMonth) : visibleRows;
  // Round 485 — song search: narrows only what the table shows (title or DID,
  // accent/case-insensitive). Counters, exports and frozen snapshots ignore it.
  const [songSearch, setSongSearch] = useState("");
  const foldText = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const searchNeedle = foldText(songSearch.trim());
  const labelOptions = [...new Set(displayedRows.map((row) => labelOf(row.release)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const labelScoped = labelFilter
    ? displayedRows.filter((row) => (labelFilter === "__EXTERNAL__" ? isExternalLabel(labelOf(row.release)) : labelOf(row.release) === labelFilter))
    : displayedRows;
  const tableRows = searchNeedle
    ? labelScoped.filter((row) => foldText(row.release.title).includes(searchNeedle) || foldText(row.release.did).includes(searchNeedle) || foldText(labelOf(row.release)).includes(searchNeedle))
    : labelScoped;

  // Round 654 — "All" tab rows: every partner (TikTok) or brand (Ads), same 0-row / month / label / song-search filters as the single tabs.
  const allOverviewRows = !showAll ? [] : (channelKind === "tiktok" ? TIKTOK_PARTNERS : adsBrandList)
    .flatMap((b) => computeRows(channelKind, b).filter((row) => !hideZero || !isZeroRow(row)).filter((row) => !monthFilterActive || row.isThisMonth).map((row) => ({ ...row, brandName: b })))
    .filter((row) => !labelFilter || (labelFilter === "__EXTERNAL__" ? isExternalLabel(labelOf(row.release)) : labelOf(row.release) === labelFilter))
    .filter((row) => !searchNeedle || foldText(row.release.title).includes(searchNeedle) || foldText(row.release.did).includes(searchNeedle) || foldText(labelOf(row.release)).includes(searchNeedle))
    .sort((a, b) => String(b.release.release_date || "").localeCompare(String(a.release.release_date || "")));

  // Round 445 — Import/Export, per explicit request ("make an
  // import/export so that the team can easily get a template, add data
  // and import back in quickly"). The "template" IS the export: it's
  // every release currently relevant to this exact tab/brand (same `rows`
  // the table renders, not narrowed by the This Month filter), pre-filled
  // with whatever cost data already exists — so there's no separate blank
  // template to keep in sync with this page's own fields. DID + Release
  // are carried along read-only, purely so a re-imported file can be
  // matched back to the right release; only the fields after them are
  // ever written. Column set follows the same tiktok/ads + Sup Cashback
  // visibility this tab's table already uses (see costFields above), so
  // the file someone downloads always matches what they can see/edit here.
  const importExportColumns = useMemo(() => {
    const cols = [
      { key: "did", label: "DID" },
      { key: "title", label: "Release" },
    ];
    // Round 475 — the numbers shown in the table (per-column counts, Total
    // Post) are exported too, as read-only reference columns. Import ignores
    // them (readOnly) — they always come from the package / Booking Board.
    columns.forEach((c, i) => cols.push({ key: `metric_${i}`, label: c, kind: "text", readOnly: true, idx: i }));
    if (channelKind === "tiktok") {
      cols.push({ key: "total_post", label: "Total Post", kind: "number", readOnly: true });
      POST_FIELDS.forEach((f) => cols.push({ key: f.key, label: f.label, kind: "number" }));
    }
    costFields.forEach((f) => cols.push({ key: f.key, label: f.label, kind: f.type === "number" ? "number" : "text" }));
    return cols;
  }, [channelKind, costFields, columns]);

  // Round 478 — the LIVE (un-overridden) text of one cell, same shape the
  // export writes ("2 / 3" or "2" or ""), so import can compare a file cell
  // against what the system itself would show.
  function baseCellText(release, idx) {
    const row = rows.find((x) => x.release.id === release.id);
    const v = row?.baseValues?.[idx];
    return !v || (!v.added && v.booked == null) ? "" : v.booked != null ? `${v.added} / ${v.booked}` : String(v.added);
  }
  const metricExport = {
    total_post: (_r, _v, totalPost) => totalPost ?? "",
  };
  // Round 480 — same columns/rows builders, but for ANY tab of the current
  // side (every partner / Ads brand), so one workbook can carry them all.
  function exportColumnsFor(kind, br) {
    const cols = kind === "tiktok" ? TIKTOK_SUBCHANNELS : ADS_METRICS[br] || [];
    const sup = kind === "tiktok" || br === "TikTok Ads";
    const out = [{ key: "did", label: "DID" }, { key: "title", label: "Release" }];
    cols.forEach((c, i) => out.push({ key: `metric_${i}`, label: c, kind: "text", readOnly: true, idx: i }));
    if (kind === "tiktok") {
      out.push({ key: "total_post", label: "Total Post", kind: "number", readOnly: true });
      POST_FIELDS.forEach((f) => out.push({ key: f.key, label: f.label, kind: "number" }));
    }
    COST_FIELDS.filter((f) => f.key !== "sup_cashback" || sup).forEach((f) => {
      out.push({ key: f.key, label: f.key === "report_link" && kind === "tiktok" ? "Report Link" : f.label, kind: f.type === "number" ? "number" : "text" });
    });
    if (fundedBy === "artist") PAYMENT_FIELDS.forEach((f) => out.push({ key: f.key, label: f.label, kind: "text" }));
    return out;
  }
  function exportRowsFor(tabRows, tabCols, kind) {
    return tabRows.map(({ release, entry, values, totalPost }) => {
      const out = { did: release.did, title: release.title };
      tabCols.slice(2).forEach((c) => {
        if (c.readOnly) {
          if (c.idx != null) {
            const v = values[c.idx];
            out[c.key] = !v || (!v.added && v.booked == null) ? "" : v.booked != null ? `${v.added} / ${v.booked}` : v.added;
          } else out[c.key] = totalPost ?? "";
          return;
        }
        out[c.key] = c.key === "report_link" && kind !== "tiktok" ? (release.ads_perform_url ?? "") : (entry?.[c.key] ?? "");
      });
      return out;
    });
  }
  function buildTabs() {
    const names = channelKind === "tiktok" ? TIKTOK_PARTNERS : adsBrandList;
    return names.map((b) => {
      const tabRows = b === brand ? rows : computeRows(channelKind, b);
      const byId = {};
      tabRows.forEach((x) => { byId[x.release.id] = x; });
      return {
        brand: b,
        label: shortPartnerLabel(b),
        columns: exportColumnsFor(channelKind, b),
        metricLabels: channelKind === "tiktok" ? TIKTOK_SUBCHANNELS : ADS_METRICS[b] || [],
        rows: tabRows,
        baseText: (release, idx) => {
          const v = byId[release.id]?.baseValues?.[idx];
          return !v || (!v.added && v.booked == null) ? "" : v.booked != null ? `${v.added} / ${v.booked}` : String(v.added);
        },
      };
    });
  }
  const [importTabs, setImportTabs] = useState([]);
  const [exportingAll, setExportingAll] = useState(false);
  async function exportAllTabs() {
    setExportingAll(true);
    try {
      const { downloadWorkbook } = await import("../../../lib/spreadsheetExport");
      const tabs = buildTabs();
      await downloadWorkbook(
        tabs.map((t) => ({ name: t.label, columns: t.columns, rows: exportRowsFor(exportScope(t.rows), t.columns, channelKind) })),
        `cost-mkt-${fundedBy}-${channelKind}-ALL-TABS`
      );
    } finally {
      setExportingAll(false);
    }
  }

  async function fetchExportRows() {
    return exportScope(rows).map(({ release, entry, values, totalPost }) => {
      const out = { did: release.did, title: release.title };
      importExportColumns.slice(2).forEach((c) => {
        // Round 447 — URL Ads Perform exports/imports from the release
        // itself (releases.ads_perform_url), not the per-row cost entry —
        // see COST_FIELDS' report_link comment.
        if (c.readOnly) {
          if (c.idx != null) {
            const v = values[c.idx];
            out[c.key] = !v || (!v.added && v.booked == null) ? "" : v.booked != null ? `${v.added} / ${v.booked}` : v.added;
          } else out[c.key] = metricExport[c.key]?.(release, values, totalPost) ?? "";
          return;
        }
        out[c.key] = c.key === "report_link" && channelKind !== "tiktok" ? (release.ads_perform_url ?? "") : (entry?.[c.key] ?? "");
      });
      return out;
    });
  }

  const [showImport, setShowImport] = useState(false);

  // Bulk-apply what CostMktImportPopup parsed — merges into local state the
  // same way the live `load()` → costEntries map does, so the table
  // reflects an import immediately without a full page reload.
  function handleImported(updatedRows) {
    setCostEntries((prev) => {
      const next = { ...prev };
      updatedRows.forEach((row) => { next[costEntryKey(row.release_id, row.funded_by, row.channel_kind, row.brand)] = row; });
      return next;
    });
  }

  // Round 447 — the Import popup's other half: URL Ads Perform values it
  // parsed land on `releases`, not a cost entry (see
  // lib/CostMktImport.js's adsPerformUrlByReleaseId) — merge those into
  // local `releases` state the same immediate way.
  function handleAdsPerformUrlsImported(updatedReleases) {
    setReleases((prev) => {
      const byId = {};
      updatedReleases.forEach((r) => { byId[r.id] = r.ads_perform_url; });
      return prev.map((r) => (r.id in byId ? { ...r, ads_perform_url: byId[r.id] } : r));
    });
  }

  // Round 458 — multi-PIC conversion, same shape as app/workstation/
  // upload/page.js's own updatePics.
  async function updatePics(release, ids) {
    const before = picAssignments[release.id] ?? [];
    setPicAssignments((prev) => ({ ...prev, [release.id]: ids.length > 0 ? ids : undefined }));
    logPicReassign({ actor: profile?.id, entity: "workstation_assignment", entityId: release.id, before: before[0] ?? null, after: ids[0] ?? null });
    if (ids.length === 0) {
      await supabase.from("workstation_assignments").delete().eq("workstation", "cost_mkt").eq("release_id", release.id);
      return;
    }
    const { data: existing } = await supabase
      .from("workstation_assignments")
      .select("id")
      .eq("workstation", "cost_mkt")
      .eq("column_key", "all")
      .eq("release_id", release.id)
      .maybeSingle();
    const { error } = existing
      ? await supabase.from("workstation_assignments").update({ pic_profile_id: ids[0], pic_profile_ids: ids, auto_assigned: false }).eq("id", existing.id)
      : await supabase.from("workstation_assignments").insert({ workstation: "cost_mkt", column_key: "all", release_id: release.id, pic_profile_id: ids[0], pic_profile_ids: ids, auto_assigned: false });
    if (error) {
      setPicAssignments((prev) => ({ ...prev, [release.id]: before.length > 0 ? before : undefined }));
      alert(`Couldn't save PIC — try again. (${error.message})`);
    }
  }

  async function saveField(release, field, value) {
    const key = costEntryKey(release.id, fundedBy, channelKind, brand);
    const existing = costEntries[key];
    const payload = {
      release_id: release.id,
      funded_by: fundedBy,
      channel_kind: channelKind,
      brand,
      no_booking_post: existing?.no_booking_post ?? null,
      no_support_post: existing?.no_support_post ?? null,
      cost_du_kien: existing?.cost_du_kien ?? null,
      cost_thuc_chay: existing?.cost_thuc_chay ?? null,
      thang_chi_tra: existing?.thang_chi_tra ?? null,
      report_link: existing?.report_link ?? null, // Round 475 — live again for TikTok Channel rows (Ads rows never write it)
      // Round 447 — report_link was retired for Ads; see
      // saveAdsPerformUrl below. No longer included in this payload at
      // all (not even carried forward), so this column just stops moving
      // for every row going forward — whatever a row already had here is
      // simply unused now, not overwritten.
      vieent_ho_tro: existing?.vieent_ho_tro ?? null,
      artist_tra: existing?.artist_tra ?? null,
      sup_cashback: existing?.sup_cashback ?? null,
      // Round 436 — still here, still consulted by isThisMonth() as a
      // last-resort override, but no longer user-settable from this page
      // (see toggleInstallmentMode below) — preserved so a release that
      // already had one active before Round 446 doesn't lose it.
      override_month: existing?.override_month ?? null,
      // Round 446 — the Is_installment switch's own stored value; see
      // toggleInstallmentMode below. Included here like every other field
      // so toggling anything else on this row doesn't clobber it.
      is_installment: existing?.is_installment ?? false,
      [field]: value,
      updated_at: new Date().toISOString(),
      updated_by: profile?.id || null,
    };
    // Optimistic — the cell already shows what was typed; this just
    // persists it. onConflict matches the table's own unique constraint
    // (release_id, funded_by, channel_kind, brand), so this both creates
    // the row the first time a cell in it is touched and updates it every
    // time after.
    setCostEntries((prev) => ({ ...prev, [key]: { ...prev[key], ...payload } }));
    const { data, error } = await supabase
      .from("workstation_cost_mkt_entries")
      .upsert(payload, { onConflict: "release_id,funded_by,channel_kind,brand" })
      .select()
      .single();
    if (!error && data) setCostEntries((prev) => ({ ...prev, [key]: data }));
  }

  // Round 447 — URL Ads Perform (the old "Report Link" cell) now reads/
  // writes releases.ads_perform_url directly — the one url already shared
  // across Booking Board's Ads popups and the release detail page's URL
  // tab (app/booking/page.js's Round 308 "exactly ONE url per release").
  // Saving here updates that SAME column, so a value typed from Cost
  // Marketing shows up in those other 2 places too, and vice versa —
  // that's the whole point of merging onto one field instead of each
  // surface keeping its own copy. Optimistic update touches local
  // `releases` state (not costEntries — this was never a cost-entry
  // field) so every row/tab referencing this release re-renders with the
  // new value immediately.
  async function saveAdsPerformUrl(release, value) {
    setReleases((prev) => prev.map((r) => (r.id === release.id ? { ...r, ads_perform_url: value } : r)));
    await supabase.from("releases").update({ ads_perform_url: value }).eq("id", release.id);
  }

  // Round 446 — Is_thismonth (Round 436) is now Is_installment: checking
  // it on no longer forces "this month" by itself — it switches that
  // row's Tháng Chi Trả cell (and the cost fields beside it) from the old
  // flat/legacy fields over to the new per-month installment picker/mini-
  // table (see the table body below). Unchecking it switches back to the
  // flat fields — any installments already added are NOT deleted, just
  // not shown while it's off, so re-checking it later picks up right
  // where it left off.
  function toggleInstallmentMode(release, checked) {
    saveField(release, "is_installment", checked);
  }

  // Round 446 — persists one field on ONE installment row (not the whole
  // release/brand's cost entry). Same optimistic-update-then-reconcile
  // shape as saveField, just against workstation_cost_mkt_installments
  // and addressed by the installment's own id rather than the
  // release/funded_by/channel_kind/brand compound key.
  async function saveInstallmentField(release, installment, field, value) {
    if (!installment) return;
    const key = costEntryKey(release.id, fundedBy, channelKind, brand);
    const patch = { [field]: value, updated_at: new Date().toISOString(), updated_by: profile?.id || null };
    setInstallmentsByKey((prev) => ({
      ...prev,
      [key]: (prev[key] || []).map((inst) => (inst.id === installment.id ? { ...inst, ...patch } : inst)),
    }));
    const { data, error } = await supabase
      .from("workstation_cost_mkt_installments")
      .update(patch)
      .eq("id", installment.id)
      .select()
      .single();
    if (!error && data) {
      setInstallmentsByKey((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((inst) => (inst.id === data.id ? data : inst)),
      }));
    }
  }

  // Round 446 — "Add Month" popup's Save action. Upserts (so re-picking a
  // month that already exists for this release/brand just re-selects it
  // rather than erroring on the unique constraint) and always jumps the
  // newly-added/re-selected month into view.
  async function addInstallment(release, monthInputValue) {
    const key = costEntryKey(release.id, fundedBy, channelKind, brand);
    const payload = {
      release_id: release.id,
      funded_by: fundedBy,
      channel_kind: channelKind,
      brand,
      month: monthInputToDate(monthInputValue),
      updated_at: new Date().toISOString(),
      updated_by: profile?.id || null,
    };
    const { data, error } = await supabase
      .from("workstation_cost_mkt_installments")
      .upsert(payload, { onConflict: "release_id,funded_by,channel_kind,brand,month" })
      .select()
      .single();
    if (error || !data) return;
    setInstallmentsByKey((prev) => {
      const next = (prev[key] || []).filter((inst) => inst.id !== data.id).concat(data);
      next.sort((a, b) => new Date(a.month) - new Date(b.month));
      const newIdx = next.findIndex((inst) => inst.id === data.id);
      setActiveInstallmentIdx((p) => ({ ...p, [key]: newIdx }));
      return { ...prev, [key]: next };
    });
    setAddInstallmentFor(null);
  }

  // ── Top summary card. Round 436/446 had this always all-time, across
  // every entry regardless of the tabs/filters currently selected ("the
  // top (unmoving part)"). Round 447 — per explicit follow-up ("make the
  // counter (the sum at the top of the workstation) also count based on
  // the month"), it now respects the SAME month filter as the per-tab
  // table below (filterMonth/monthFilterActive) — "All" still shows the
  // all-time sum, same as before, since that filter state is shared.
  // Cost totals use Cost Thực Chạy (actual spend), not Cost Dự Kiến
  // (estimate).
  //
  // A release in Is_installment mode (Round 446) keeps its money fields
  // on its installment rows instead of these flat entry columns — summed
  // here from installmentsByKey instead, matched against filterMonth the
  // same way the per-tab table's own InstallmentEditableCell picks which
  // installment is "active." A non-installment release is matched by
  // parsing its Tháng Chi Trả free text, same as isThisMonth() does for
  // the per-tab table.
  const allEntryPairs = useMemo(
    () => Object.entries(costEntries).map(([key, entry]) => ({ entry, installments: installmentsByKey[key] || [] })),
    [costEntries, installmentsByKey]
  );
  // Month-aware amount of one money field for one entry (+ its installments)
  // — the single rule the summary card, the TikTok Booking detail popup and
  // the frozen snapshots all share, so they always agree.
  function amountFor(entry, installments, field) {
    if (entry.is_installment) {
      const matching = monthFilterActive ? installments.filter((inst) => sameMonth(inst.month, filterMonthDate)) : installments;
      return matching.reduce((s, inst) => s + (Number(inst[field]) || 0), 0);
    }
    if (!monthFilterActive) return Number(entry[field]) || 0;
    return thangChiTraMatchesMonth(entry.thang_chi_tra, filterMonthDate) ? Number(entry[field]) || 0 : 0;
  }
  // Round 579 — Post / Cost Dự Kiến numbers: base (flat entry) + months. null = nothing typed anywhere.
  function monthlyNumber(entry, installments, field) {
    if (!entry) return null;
    const flat = entry[field] === "" ? null : entry[field];
    if (entry.is_installment && installments.length > 0) {
      const pool = monthFilterActive ? installments.filter((inst) => sameMonth(inst.month, filterMonthDate)) : installments;
      const vals = pool.map((inst) => inst[field]).filter((v) => v != null && v !== "");
      const base = !monthFilterActive && flat != null ? Number(flat) || 0 : null;
      if (!vals.length && base == null) return null;
      return vals.reduce((x, v) => x + (Number(v) || 0), 0) + (base || 0);
    }
    if (flat == null) return null;
    if (!monthFilterActive) return Number(flat) || 0;
    return thangChiTraMatchesMonth(entry.thang_chi_tra, filterMonthDate) ? Number(flat) || 0 : null;
  }
  function sumField(pred, field) {
    return allEntryPairs.reduce((sum, { entry, installments }) => {
      if (!entry || !pred(entry)) return sum;
      return sum + amountFor(entry, installments, field);
    }, 0);
  }
  const tiktokBookingTotal = sumField((e) => e.channel_kind === "tiktok", "cost_thuc_chay");
  const tiktokAdsTotal = sumField((e) => e.channel_kind === "ads" && e.brand === "TikTok Ads", "cost_thuc_chay");
  const youtubeAdsTotal = sumField((e) => e.channel_kind === "ads" && e.brand === "YouTube Ads", "cost_thuc_chay");
  const metaAdsTotal = sumField((e) => e.channel_kind === "ads" && e.brand === "Facebook Ads", "cost_thuc_chay");
  const vieentFundedTotal = sumField(() => true, "vieent_ho_tro");
  const artistFundedTotal = sumField(() => true, "artist_tra");
  const supCashbackTotal = sumField(() => true, "sup_cashback");

  // Round 480 — TikTok Booking detail (same numbers as the card, broken down).
  const [showTiktokDetail, setShowTiktokDetail] = useState(false);
  const [showSnapshot, setShowSnapshot] = useState(false);
  const tiktokDetailGroups = useMemo(() => {
    const releaseById = {};
    releases.forEach((r) => { releaseById[r.id] = r; });
    const map = {};
    allEntryPairs.forEach(({ entry, installments }) => {
      if (!entry || entry.channel_kind !== "tiktok") return;
      const amount = amountFor(entry, installments, "cost_thuc_chay");
      const cashback = amountFor(entry, installments, "sup_cashback");
      if (!amount && !cashback) return;
      const rel = releaseById[entry.release_id];
      const label = `${entry.funded_by === "vieent" ? "Vieent trả" : "Artist trả"} · ${shortPartnerLabel(entry.brand)}`;
      (map[label] = map[label] || []).push({ id: entry.id || `${entry.release_id}-${entry.brand}-${entry.funded_by}`, title: rel?.title || "(unknown release)", artist: rel?.main_artist || "", amount, cashback });
    });
    return Object.entries(map)
      .map(([label, list]) => ({ label, rows: list.sort((a, b) => b.amount - a.amount), subtotal: list.reduce((x, r) => x + r.amount, 0) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allEntryPairs, releases, monthFilterActive, filterMonthDate]);
  const monthScopeLabel = monthFilterActive ? `Month ${String(filterMonthDate.getMonth() + 1).padStart(2, "0")}/${filterMonthDate.getFullYear()}` : "All months";

  // Round 505 — Frozen-snapshot payload for the CURRENT tab + month. It now covers BOTH Booking
  // Package and Booking Không Package in one table: the same partner/brand, month filter and 0-row
  // rule, computed for each side and merged per release (numbers and costs are summed).
  function buildSnapshotPayload() {
    const sides = ["vieent", "artist"].map((fb) =>
      computeRows(channelKind, brand, fb)
        .filter((r) => !hideZero || !isZeroRow(r, fb))
        .filter((r) => !monthFilterActive || r.isThisMonth)
    );
    const merged = new Map();
    sides.flat().forEach((row) => {
      const id = row.release.id;
      const cost = row.entry ? amountFor(row.entry, row.installments, "cost_thuc_chay") : 0;
      const cash = row.entry ? amountFor(row.entry, row.installments, "sup_cashback") : 0;
      const booking = monthlyNumber(row.entry, row.installments, "no_booking_post");
      const support = monthlyNumber(row.entry, row.installments, "no_support_post");
      const hasManual = booking != null || support != null;
      const totalPost = hasManual ? (booking || 0) + (support || 0) : row.totalPost;
      const added = row.values.map((v) => v?.added || 0);
      const cur = merged.get(id);
      if (!cur) {
        merged.set(id, { album: row.release.title, artist: row.release.main_artist || "", totalPost: totalPost || 0, booking, support, actualCost: cost, cashback: cash, added });
      } else {
        cur.totalPost += totalPost || 0;
        cur.booking = booking == null ? cur.booking : (cur.booking || 0) + booking;
        cur.support = support == null ? cur.support : (cur.support || 0) + support;
        cur.actualCost += cost;
        cur.cashback += cash;
        cur.added = cur.added.map((n, i) => n + (added[i] || 0));
      }
    });
    const list = [...merged.values()].sort((a, b) => a.album.localeCompare(b.album));
    const cashback = list.reduce((sum, r) => sum + r.cashback, 0);
    const tongChiPhi = list.reduce((sum, r) => sum + r.actualCost, 0);
    const common = {
      fundedBy: "all",
      monthLabel: monthFilterActive ? `Tháng ${filterMonthDate.getMonth() + 1}` : "Tất cả",
      year: monthFilterActive ? String(filterMonthDate.getFullYear()) : null,
      tongChiPhi,
      tongDuAn: list.length,
    };
    if (channelKind === "ads") {
      return {
        ...common,
        kind: "ads",
        brandLabel: brand,
        cashback: showSupCashback ? cashback : null,
        net: tongChiPhi - (showSupCashback ? cashback : 0),
        metricLabels: columns,
        metricTotals: columns.map((_, i) => list.reduce((sum, r) => sum + (r.added[i] || 0), 0)),
        rows: list.map((r) => ({ album: r.album, artist: r.artist, cells: r.added.map((n) => (n ? String(n) : "")), added: r.added, actualCost: r.actualCost })),
      };
    }
    return {
      ...common,
      kind: "tiktok",
      brandLabel: shortPartnerLabel(brand),
      cashback,
      net: tongChiPhi - cashback,
      tongSoPost: list.reduce((sum, r) => sum + (r.totalPost || 0), 0),
      rows: list.map((r) => ({ album: r.album, artist: r.artist, totalPost: r.totalPost, booking: r.booking, support: r.support, actualCost: r.actualCost })),
    };
  }

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 1400 }}>
          <div className={styles.eyebrow}>// Workstation</div>
          <h1 className={styles.title}>Cost Marketing</h1>
          <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -16, marginBottom: 20, maxWidth: 760 }}>
            TikTok Channel and Ads bookings, split by who's paying, with cost tracking on top. Post/metric targets
            are read live from Booking Board and Booking Không Trong Package tickets — only the cost fields below
            are stored here.
          </p>

          <SummaryCard
            tiktokBookingTotal={tiktokBookingTotal} tiktokAdsTotal={tiktokAdsTotal}
            youtubeAdsTotal={youtubeAdsTotal}
            metaAdsTotal={metaAdsTotal}
            vieentFundedTotal={vieentFundedTotal}
            artistFundedTotal={artistFundedTotal}
            supCashbackTotal={supCashbackTotal}
            onTiktokClick={() => setShowTiktokDetail(true)}
          />

          <div style={{ display: "flex", gap: 4, marginTop: 24, marginBottom: 12 }}>
            {[["vieent", "BOOKING PACKAGE (VIEENT TRẢ)"], ["artist", "BOOKING KHÔNG PACKAGE"]].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFundedBy(key)}
                className={`${styles.tabBtn} ${fundedBy === key ? styles.tabBtnActive : ""}`}
                style={{ border: fundedBy === key ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: fundedBy === key ? "rgba(255,107,26,0.1)" : "transparent" }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
            {[["tiktok", "TIKTOK CHANNEL"], ["ads", "ADS"]].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setChannelKind(key)}
                className={`${styles.tabBtn} ${channelKind === key ? styles.tabBtnActive : ""}`}
                style={{ border: channelKind === key ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: channelKind === key ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 12 }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 16 }}>
            <button
              onClick={() => setShowAll(true)}
              className={`${styles.tabBtn} ${showAll ? styles.tabBtnActive : ""}`}
              title="Read-only overview of every partner / brand in one table"
              style={{ border: showAll ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: showAll ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 12, fontWeight: 800 }}
            >
              ALL
            </button>
            {(channelKind === "tiktok" ? TIKTOK_PARTNERS : adsBrandList).map((b) => (
              <button
                key={b}
                onClick={() => { setShowAll(false); if (channelKind === "tiktok") setPartnerBrand(b); else setAdsBrand(b); }}
                className={`${styles.tabBtn} ${!showAll && brand === b ? styles.tabBtnActive : ""}`}
                style={{ border: !showAll && brand === b ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: !showAll && brand === b ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 12 }}
              >
                {channelKind === "tiktok" ? shortPartnerLabel(b) : b}
              </button>
            ))}
          </div>

          {/* Round 436 — counters scoped to the currently selected
              tab/brand above (same rows the table below shows), not
              all-time like SummaryCard (SummaryCard itself now follows
              this same filter too, as of Round 447 — see its own comment
              below). Round 447 — "This Month" replaced with an actual
              month picker: click the month card to open the popup and
              pick (or re-pick) a month, filtering the table to just that
              month; click "All" to clear back to everything. */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <MonthStatCard
                label={`📅 ${fmtMonth(monthInputToDate(filterMonth))}`}
                value={thisMonthCount}
                active={monthFilterActive}
                onClick={() => setShowMonthPicker(true)}
              />
              <MonthStatCard label="All" value={allCount} active={!monthFilterActive} onClick={() => setMonthFilterActive(false)} />
            </div>
            <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <input
                className={styles.input}
                value={songSearch}
                onChange={(e) => setSongSearch(e.target.value)}
                placeholder="🔍 Search song or DID…"
                style={{ fontSize: 12, width: 220, paddingRight: songSearch ? 26 : undefined }}
              />
              {songSearch && (
                <button type="button" onClick={() => setSongSearch("")} title="Clear search" style={{ position: "absolute", right: 6, background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", fontSize: 14, lineHeight: 1 }}>×</button>
              )}
            </div>
            <select
              className={styles.input}
              value={labelFilter}
              onChange={(e) => setLabelFilter(e.target.value)}
              title="Filter rows by Label"
              style={{ fontSize: 12, width: 170 }}
            >
              <option value="">All labels</option>
              <option value="__EXTERNAL__">External (Hợp Tác)</option>
              {labelOptions.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <button
              onClick={() => setShowOverrideColumn((v) => !v)}
              className={`${styles.tabBtn} ${showOverrideColumn ? styles.tabBtnActive : ""}`}
              style={{ border: showOverrideColumn ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: showOverrideColumn ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 12 }}
              title="Show a per-row switch to track Tháng Chi Trả as real per-month installment rows instead of one free-text cell"
            >
              Is_installment
            </button>
            <button
              onClick={() => setHideZero((v) => !v)}
              className={`${styles.tabBtn} ${hideZero ? styles.tabBtnActive : ""}`}
              style={{ border: hideZero ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: hideZero ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 12 }}
              title="Hide releases whose package booking number or posted number is 0 (rows with typed cost/post data always stay)"
            >
              {hideZero ? `Hiding 0-rows (${hiddenZeroCount})` : "Show 0-rows"}
            </button>
            {/* Round 445 — Import/Export, scoped to the current tab/brand
                (same rows as the counters/table above). Export doubles as
                the template: download it, edit cells in Excel, re-import. */}
            <button
              type="button"
              onClick={() => setExportMissingOnly((v) => !v)}
              className={`${styles.tabBtn} ${exportMissingOnly ? styles.tabBtnActive : ""}`}
              style={{ border: exportMissingOnly ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: exportMissingOnly ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 11, padding: "6px 10px" }}
              title="Export / Template: ON = only releases with no Cost Thực Chạy yet; OFF = every release on this tab"
            >
              {exportMissingOnly ? "Export: only missing numbers" : "Export: all releases"}
            </button>
            <ExportButton
              columns={importExportColumns}
              filename={`cost-mkt-${fundedBy}-${channelKind}-${brand}`}
              fetchRows={fetchExportRows}
              label="Export / Template"
              disabled={loading}
            />
            <button
              type="button"
              onClick={exportAllTabs}
              disabled={loading || exportingAll}
              className={styles.tabBtn}
              style={{ border: "1px solid var(--border-strong)", borderRadius: 6, fontSize: 11, color: "var(--text-faint)", padding: "6px 12px" }}
              title="One Excel file with a sheet per tab — edit any of them and import the whole file back"
            >
              {exportingAll ? "Exporting…" : `⬇ All ${channelKind === "tiktok" ? "partners" : "brands"} (.xlsx)`}
            </button>
            {(
              <button
                type="button"
                onClick={() => setShowSnapshot(true)}
                disabled={loading}
                className={styles.tabBtn}
                style={{ border: "1px solid var(--border-strong)", borderRadius: 6, fontSize: 11, padding: "6px 12px" }}
                title="Freeze this tab + month (Booking Package and Booking Không Package together) into one shareable, never-changing link"
              >
                ❄ Freeze & share
              </button>
            )}
            <button
              type="button"
              onClick={() => { setImportTabs(buildTabs()); setShowImport(true); }}
              disabled={loading}
              className={styles.tabBtn}
              style={{ border: "1px solid var(--border-strong)", borderRadius: 6, fontSize: 11, color: "var(--text-faint)", padding: "6px 12px" }}
            >
              ⬆ Import
            </button>
          </div>

          {showTiktokDetail && (
            <TikTokBookingDetailPopup groups={tiktokDetailGroups} total={tiktokBookingTotal} scopeLabel={monthScopeLabel} onClose={() => setShowTiktokDetail(false)} />
          )}
          {showSnapshot && (
            <SnapshotPopup
              styles={styles}
              profile={profile}
              defaultTitle={`${channelKind === "tiktok" ? "TikTok Booking" : "Ads"} — ${channelKind === "tiktok" ? shortPartnerLabel(brand) : brand} — ${monthFilterActive ? `${String(filterMonthDate.getMonth() + 1).padStart(2, "0")}/${filterMonthDate.getFullYear()}` : "All"}`}
              buildPayload={buildSnapshotPayload}
              meta={{ fundedBy: "all", brand, channelKind }}
              onClose={() => setShowSnapshot(false)}
            />
          )}

          {showMonthPicker && (
            <MonthFilterPopup
              styles={styles}
              defaultMonth={filterMonth}
              onApply={(m) => { setFilterMonth(m); setMonthFilterActive(true); setShowMonthPicker(false); }}
              onClose={() => setShowMonthPicker(false)}
            />
          )}

          {showImport && (
            <CostMktImportPopup
              styles={styles}
              profile={profile}
              tabs={importTabs}
              currentBrand={brand}
              releases={releases}
              fundedBy={fundedBy}
              channelKind={channelKind}
              costEntries={costEntries}
              scopeLabel={`${fundedBy === "vieent" ? "Booking Package" : "Booking Không Package"} — ${channelKind === "tiktok" ? "TikTok Channel" : "Ads"} — all tabs`}
              onClose={() => setShowImport(false)}
              onImported={(updatedRows) => { handleImported(updatedRows); setShowImport(false); }}
              onAdsPerformUrlsImported={handleAdsPerformUrlsImported}
            />
          )}

          {showAll ? (
            loading ? <LoadingSkeleton /> : <AllOverview rows={allOverviewRows} channelKind={channelKind} amountFor={amountFor} labelOf={labelOf} monthFilterActive={monthFilterActive} />
          ) : loading ? (
            <LoadingSkeleton />
          ) : tableRows.length === 0 ? (
            <div className={styles.emptyState}>
              {monthFilterActive
                ? `No releases counted for this month yet for ${channelKind === "tiktok" ? shortPartnerLabel(brand) : brand}.`
                : <>Nothing booked yet for {channelKind === "tiktok" ? shortPartnerLabel(brand) : brand}
                  {fundedBy === "artist" ? " (or no Booking Không Trong Package ticket matches this Brand/Hạng Mục yet)." : "."}</>}
            </div>
          ) : (
            <div className={styles.scrollBox} style={{ overflow: "auto", maxHeight: "calc(100vh - 240px)" }}>
              <ResetSortButton isDefault={isDefault} onReset={resetSort} styles={styles} />
              <table className={styles.table}>
                <thead>
                  <tr>
                    {/* Round 436 — "pops out" on the left when Is_installment
                        is toggled on, ahead of Release. */}
                    {showOverrideColumn && <th className={styles.stickyLead} title="Track Tháng Chi Trả as real per-month installment rows for this release">Is_installment?</th>}
                    <SortableTh label="Release" sortKey="release_date" sort={sort} onToggle={toggleSort} className={`${styles.stickyName} ${showOverrideColumn ? styles.stickyLeadOffset : ""}`} />
                    <th>Label</th>
                    <th>PIC</th>
                    {columns.map((c) => <th key={c}>{c}</th>)}
                    {channelKind === "tiktok" && <th>Total Post</th>}
                    {channelKind === "tiktok" && POST_FIELDS.map((f) => <th key={f.key}>{f.label}</th>)}
                    {costFields.map((f) => <th key={f.key}>{f.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map(({ release, values, totalPost, entry, installments }) => {
                    const key = costEntryKey(release.id, fundedBy, channelKind, brand);
                    const isInstallment = !!entry?.is_installment;
                    const activeIdx = installments.length > 0
                      ? Math.min(activeInstallmentIdx[key] ?? installments.length - 1, installments.length - 1)
                      : -1;
                    const activeInstallment = activeIdx >= 0 ? installments[activeIdx] : null;
                    function setActiveIdx(idx) {
                      setActiveInstallmentIdx((prev) => ({ ...prev, [key]: idx }));
                    }
                    return (
                      <tr key={release.id}>
                        {showOverrideColumn && (
                          <td className={styles.stickyLead} style={{ textAlign: "center" }} title="On = Tháng Chi Trả becomes a mini-table of per-month installments instead of one free-text cell">
                            <PillSwitch
                              size="sm"
                              checked={isInstallment}
                              onChange={(checked) => toggleInstallmentMode(release, checked)}
                            />
                          </td>
                        )}
                        <td className={`${styles.stickyName} ${showOverrideColumn ? styles.stickyLeadOffset : ""}`} style={{ minWidth: 160 }}>
                          {release.isNonDid
                            ? <span className={styles.rowLink} title="Non-DID product">{release.title}</span>
                            : <Link href={`/releases/${release.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{release.title}</Link>}
                          <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{release.isNonDid ? `Non-DID · ${release.did}` : release.main_artist}</div>
                        </td>
                        <td style={{ minWidth: 110, fontSize: 12 }}>
                          {labelOf(release) || "—"}
                          {isExternalLabel(labelOf(release)) && <div style={{ fontSize: 10, color: "var(--text-faint)" }}>External · Hợp Tác</div>}
                        </td>
                        <td style={{ minWidth: 160 }}>
                          <PicTagInput styles={styles} value={picAssignments[release.id] ?? picDefaults} onChange={(ids) => updatePics(release, ids)} profiles={picProfiles} />
                        </td>
                        {values.map((v, i) => (
                          <td key={i} style={{ textAlign: "center", fontSize: 12 }} title={v.manual ? "manual value (from import)" : v.draft ? "target from the package's booking draft (not Summarized yet)" : v.pkgSourced ? "from the chosen package" : "added / booked target"}>
                            {v.added || v.booked != null ? `${v.added}${v.booked != null ? ` / ${v.booked}` : ""}` : "—"}{v.manual ? " ✎" : ""}
                          </td>
                        ))}
                        {channelKind === "tiktok" && (
                          <td style={{ textAlign: "center", fontSize: 12, fontWeight: 700 }}>{totalPost || "—"}</td>
                        )}
                        {channelKind === "tiktok" &&
                          POST_FIELDS.map((f) => (
                            isInstallment && activeInstallment
                              ? <MonthNumberCell key={f.key} field={{ ...f, type: "number" }} installment={activeInstallment} activeIdx={activeIdx} base={entry?.[f.key]}
                                  onSave={(v) => saveInstallmentField(release, activeInstallment, f.key, v)} onSaveBase={(v) => saveField(release, f.key, v)} />
                              : <EditableCell key={f.key} field={f} value={entry?.[f.key]} onSave={(v) => saveField(release, f.key, v)} />
                          ))}
                        {costFields.map((f) => {
                          if (f.key === "cost_du_kien") {
                            return isInstallment && activeInstallment
                              ? <MonthNumberCell key={f.key} field={f} installment={activeInstallment} activeIdx={activeIdx} base={entry?.[f.key]}
                                  onSave={(v) => saveInstallmentField(release, activeInstallment, f.key, v)} onSaveBase={(v) => saveField(release, f.key, v)} />
                              : <EditableCell key={f.key} field={f} value={entry?.[f.key]} onSave={(v) => saveField(release, f.key, v)} />;
                          }
                          if (f.key === "payment_status") {
                            return <PaymentStatusCell key={f.key} value={entry?.payment_status} onSave={(v) => saveField(release, "payment_status", v)} />;
                          }
                          if (f.key === "payment_method") {
                            return <EditableCell key={f.key} field={f} value={entry?.payment_method} onSave={(v) => saveField(release, "payment_method", v)} />;
                          }
                          if (f.key === "report_link" && channelKind === "tiktok") {
                            // Round 475 — own per-row Report Link on TikTok Channel.
                            return <EditableCell key={f.key} field={f} value={entry?.report_link} onSave={(v) => saveField(release, "report_link", v)} />;
                          }
                          if (f.key === "report_link") {
                            // Round 447 — one shared url per release
                            // (releases.ads_perform_url), same cell
                            // regardless of Is_installment — see
                            // saveAdsPerformUrl and this field's comment on
                            // COST_FIELDS above.
                            return <EditableCell key={f.key} field={f} value={release.ads_perform_url} onSave={(v) => saveAdsPerformUrl(release, v)} />;
                          }
                          if (f.key === "thang_chi_tra") {
                            return isInstallment ? (
                              <InstallmentMonthCell
                                key={f.key}
                                installments={installments}
                                activeIdx={activeIdx}
                                onNav={setActiveIdx}
                                onAdd={() => setAddInstallmentFor(release)}
                              />
                            ) : (
                              <EditableCell key={f.key} field={f} value={entry?.[f.key]} onSave={(v) => saveField(release, f.key, v)} />
                            );
                          }
                          return isInstallment ? (
                            <InstallmentEditableCell
                              key={f.key}
                              field={f}
                              installment={activeInstallment}
                              activeIdx={activeIdx}
                              onSave={(v) => saveInstallmentField(release, activeInstallment, f.key, v)}
                            />
                          ) : (
                            <EditableCell key={f.key} field={f} value={entry?.[f.key]} onSave={(v) => saveField(release, f.key, v)} />
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {addInstallmentFor && (
            <AddInstallmentPopup
              styles={styles}
              release={addInstallmentFor}
              defaultMonth={currentMonthInputValue()}
              onAdd={(monthInputValue) => addInstallment(addInstallmentFor, monthInputValue)}
              onClose={() => setAddInstallmentFor(null)}
            />
          )}
        </div>
      </div>
    </AppShell>
  );
}

// Round 654 — "ALL" tab: read-only overview of every partner / brand in one table (edit on the single tab).
function AllOverview({ rows, channelKind, amountFor, labelOf, monthFilterActive }) {
  const money = (e, inst, f) => (e ? amountFor(e, inst || [], f) : 0);
  const sum = (f) => rows.reduce((s, r) => s + money(r.entry, r.installments, f), 0);
  const posts = (r) => { const a = r.values.reduce((s, v) => s + (v.added || 0), 0), b = r.values.reduce((s, v) => s + (v.booked || 0), 0); return b ? `${a} / ${b}` : String(a || "—"); };
  const MONEY = [["cost_du_kien", "Cost Dự Kiến"], ["cost_thuc_chay", "Cost Thực Chạy"], ["vieent_ho_tro", "Vieent Hỗ Trợ"], ["artist_tra", "Artist Trả"]];
  if (!rows.length) return <div className={styles.emptyState}>{monthFilterActive ? "Nothing counted for this month on any " : "Nothing booked on any "}{channelKind === "tiktok" ? "partner" : "brand"} yet.</div>;
  return (
    <div className={styles.scrollBox} style={{ overflow: "auto", maxHeight: "calc(100vh - 240px)" }}>
      <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 6 }}>Overview of every {channelKind === "tiktok" ? "TikTok partner" : "Ads brand"} — read-only ({rows.length} rows). Pick a single tab to edit.</div>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Release</th><th>{channelKind === "tiktok" ? "Partner" : "Brand"}</th><th>Label</th><th>{channelKind === "tiktok" ? "Total Post" : "Posts (added / booked)"}</th>
            {MONEY.map(([k, l]) => <th key={k}>{l}</th>)}<th>Tháng Chi Trả</th><th>Payment</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.release.id}:${r.brandName}`}>
              <td style={{ minWidth: 160 }}>
                {r.release.isNonDid ? <span className={`${styles.rowLink} ${styles.productTitle}`}>{r.release.title}</span> : <Link href={`/releases/${r.release.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{r.release.title}</Link>}
                <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{r.release.isNonDid ? `Non-DID · ${r.release.did}` : r.release.main_artist}</div>
              </td>
              <td style={{ fontSize: 12, whiteSpace: "nowrap" }}>{channelKind === "tiktok" ? shortPartnerLabel(r.brandName) : r.brandName}</td>
              <td style={{ fontSize: 12 }}>{labelOf(r.release) || "—"}</td>
              <td style={{ textAlign: "center", fontSize: 12 }}>{posts(r)}</td>
              {MONEY.map(([k]) => <td key={k} style={{ fontSize: 12, textAlign: "right", whiteSpace: "nowrap" }}>{r.entry ? fmtVnd(money(r.entry, r.installments, k)) : "—"}</td>)}
              <td style={{ fontSize: 12 }}>{r.entry?.thang_chi_tra || (r.installments?.length ? `${r.installments.length} tháng` : "—")}</td>
              <td style={{ fontSize: 12 }}>{r.entry?.payment_status || "—"}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ fontWeight: 800 }}>
            <td colSpan={4}>Total</td>
            {MONEY.map(([k]) => <td key={k} style={{ textAlign: "right", whiteSpace: "nowrap" }}>{fmtVnd(sum(k))}</td>)}
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// Round 436 — This Month / All counter, click-to-filter. Small version of
// app/releases/page.js's own StatCard (same active/click idiom — click to
// select, click the active one again to go back to "All" — but no
// separate ✕ clear button since there are only ever these two states).
function MonthStatCard({ label, value, active, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        cursor: "pointer",
        minWidth: 90,
        background: active ? "rgba(255,107,26,0.08)" : undefined,
        border: active ? "1px solid var(--accent)" : "1px solid var(--border)",
        borderRadius: 8,
        padding: "10px 14px",
      }}
      className={active ? undefined : styles.statCard}
    >
      <div className={styles.statLabel}>{label}</div>
      <div className={styles.statValue}>{value}</div>
    </div>
  );
}

// One summary-card cell — plain uncolored value under a small caps label,
// matching KpiCard's shape on the Report page closely enough to read as
// the same idiom without importing across pages for one small component.
function SummaryStat({ label, value, onClick }) {
  return (
    <div onClick={onClick} title={onClick ? "Click for detail" : undefined} style={{ textAlign: "center", padding: "10px 6px", cursor: onClick ? "pointer" : undefined }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 800 }}>{value}</div>
    </div>
  );
}

function SummaryCard({ tiktokBookingTotal, tiktokAdsTotal, youtubeAdsTotal, metaAdsTotal, vieentFundedTotal, artistFundedTotal, supCashbackTotal, onTiktokClick }) {
  return (
    <div style={{ border: "1px solid var(--border-strong)", borderRadius: 10, overflow: "hidden", background: "var(--bg-card)" }}>
      <div style={{ background: "var(--accent)", color: "var(--accent-on)", textAlign: "center", fontWeight: 800, fontSize: 13, letterSpacing: 0.4, padding: "8px 12px" }}>
        BẢNG TÓM TẮT TỔNG CHI PHÍ
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        <SummaryStat label="TikTok Booking ▸" value={fmtVnd(tiktokBookingTotal)} onClick={onTiktokClick} />
        <SummaryStat label="TikTok Ads" value={fmtVnd(tiktokAdsTotal)} />
        <SummaryStat label="YouTube Ads" value={fmtVnd(youtubeAdsTotal)} />
        <SummaryStat label="Meta Ads" value={fmtVnd(metaAdsTotal)} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", borderTop: "1px solid var(--border)" }}>
        <SummaryStat label="Vieent-Funded" value={fmtVnd(vieentFundedTotal)} />
        <SummaryStat label="Artist-Funded" value={fmtVnd(artistFundedTotal)} />
        <SummaryStat label="Sup Cashback" value={fmtVnd(supCashbackTotal)} />
      </div>
    </div>
  );
}

// One editable cost/post cell — number/text inline input, or UrlField for
// Report Link (same universal URL-field idiom every other url column in
// this app uses). Local state so typing doesn't round-trip through the
// parent on every keystroke; onBlur is when it actually saves.
function EditableCell({ field, value, onSave }) {
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => { setLocal(value ?? ""); }, [value]);

  if (field.type === "url") {
    return (
      <td>
        <UrlField value={local} onChange={setLocal} onBlur={() => onSave(local || null)} styles={styles} placeholder="Report link…" />
      </td>
    );
  }
  return (
    <td>
      <input
        className={styles.input}
        style={{ width: field.type === "number" ? 90 : 110, fontSize: 12 }}
        type={field.type === "number" ? "number" : "text"}
        placeholder={field.placeholder}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => onSave(local === "" ? null : field.type === "number" ? Number(local) : local)}
      />
    </td>
  );
}

// Round 446 — replaces the Tháng Chi Trả free-text cell for a release
// that has Is_installment on. ◀/▶ cycle through that row's installment
// months (click-to-change-in-order, per the user's own call on "either
// we go with click to change in order or pick the specific, your
// choice on easier code" — order is simplest to wire up since
// installments are already kept sorted ascending by month); "+ Add
// Month" opens the date-picker popup for a new one. The .flipPerspective/
// .flipFace pair (shared.module.css) gives the "rectangle cube turning
// side" feel on every month change — keyed by activeIdx so React
// remounts (and thus re-plays) the animation each time.
function InstallmentMonthCell({ installments, activeIdx, onNav, onAdd }) {
  const current = activeIdx >= 0 ? installments[activeIdx] : null;
  return (
    <td>
      <div className={styles.flipPerspective} style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 110 }}>
        <button
          type="button"
          onClick={() => onNav(Math.max(0, activeIdx - 1))}
          disabled={activeIdx <= 0}
          style={{ background: "none", border: "none", cursor: activeIdx <= 0 ? "default" : "pointer", color: "var(--text-faint)", opacity: activeIdx <= 0 ? 0.3 : 1, fontSize: 12, padding: "0 2px" }}
          title="Previous month"
        >
          ◀
        </button>
        <div key={activeIdx} className={styles.flipFace} style={{ fontSize: 12, fontWeight: 700, minWidth: 54, textAlign: "center" }}>
          {current ? fmtMonth(current.month) : <span style={{ color: "var(--text-faint)", fontWeight: 400 }}>—</span>}
        </div>
        <button
          type="button"
          onClick={() => onNav(Math.min(installments.length - 1, activeIdx + 1))}
          disabled={activeIdx < 0 || activeIdx >= installments.length - 1}
          style={{ background: "none", border: "none", cursor: activeIdx >= installments.length - 1 ? "default" : "pointer", color: "var(--text-faint)", opacity: activeIdx >= installments.length - 1 ? 0.3 : 1, fontSize: 12, padding: "0 2px" }}
          title="Next month"
        >
          ▶
        </button>
        <button
          type="button"
          onClick={onAdd}
          style={{ background: "none", border: "1px dashed var(--border-strong)", borderRadius: 4, cursor: "pointer", color: "var(--text-faint)", fontSize: 11, padding: "2px 6px", marginLeft: 2 }}
          title="Add a payment month"
        >
          + Month
        </button>
      </div>
    </td>
  );
}

// Round 446 — same shape as EditableCell, but reads/writes the row's
// CURRENTLY ACTIVE installment (per InstallmentMonthCell's ◀/▶ above)
// instead of the flat workstation_cost_mkt_entries columns. Flip-
// animated in step with the month cell so the whole row visually turns
// together. Disabled with a placeholder when Is_installment is on but
// no month has been added yet — nothing to attach a value to.
function InstallmentEditableCell({ field, installment, activeIdx, onSave }) {
  const [local, setLocal] = useState(installment?.[field.key] ?? "");
  useEffect(() => { setLocal(installment?.[field.key] ?? ""); }, [installment, field.key]);

  if (!installment) {
    return (
      <td key={activeIdx}>
        <input className={styles.input} style={{ width: field.type === "number" ? 90 : 110, fontSize: 12 }} disabled placeholder="Add a month first" />
      </td>
    );
  }

  if (field.type === "url") {
    return (
      <td key={activeIdx} className={styles.flipFace}>
        <UrlField value={local} onChange={setLocal} onBlur={() => onSave(local || null)} styles={styles} placeholder="Report link…" />
      </td>
    );
  }
  return (
    <td key={activeIdx} className={styles.flipFace}>
      <input
        className={styles.input}
        style={{ width: field.type === "number" ? 90 : 110, fontSize: 12 }}
        type={field.type === "number" ? "number" : "text"}
        placeholder={field.placeholder}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => onSave(local === "" ? null : field.type === "number" ? Number(local) : local)}
      />
    </td>
  );
}

// Round 581 — Status Thanh Toán: pick Đã thanh toán / Chưa thanh toán (or clear it).
function PaymentStatusCell({ value, onSave }) {
  const paid = value === "Đã thanh toán";
  return (
    <td>
      <select
        className={styles.input}
        style={{ fontSize: 12, minWidth: 130, color: value ? (paid ? "var(--success-fg)" : "#e5484d") : undefined, fontWeight: value ? 700 : 400 }}
        value={value || ""}
        onChange={(e) => onSave(e.target.value || null)}
      >
        <option value="">—</option>
        {PAYMENT_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </td>
  );
}

// Round 579 — a number that has its own value for the month on screen (flips with ◀/▶ like the rest of the row), plus the
// "all months" base typed before months existed (small field under it; counts only in the All view).
function MonthNumberCell({ field, installment, activeIdx, base, onSave, onSaveBase }) {
  const [local, setLocal] = useState(installment?.[field.key] ?? "");
  const [localBase, setLocalBase] = useState(base ?? "");
  useEffect(() => { setLocal(installment?.[field.key] ?? ""); }, [installment, field.key]);
  useEffect(() => { setLocalBase(base ?? ""); }, [base]);
  const num = (v) => (v === "" ? null : Number(v));
  return (
    <td key={activeIdx} className={styles.flipFace}>
      <NumberInput decimal negative className={styles.input} style={{ width: 90, fontSize: 12 }} title={`${field.label} for this month`} value={local}
        onChange={(e) => setLocal(e.target.value)} onBlur={() => onSave(num(local))} />
      <div style={{ display: "flex", alignItems: "center", gap: 3, marginTop: 3, fontSize: 10, color: "var(--text-faint)" }} title="Typed before months were added. Counts in the All view only; a picked month shows that month only.">
        base
        <NumberInput decimal negative className={styles.input} style={{ width: 62, fontSize: 10, padding: "1px 4px" }} value={localBase}
          onChange={(e) => setLocalBase(e.target.value)} onBlur={() => onSaveBase(num(localBase))} />
      </div>
    </td>
  );
}

// Round 447 — the per-tab "pick a month to filter by" popup (replaces
// the old fixed "This Month" toggle). Same bare <input type="month">
// idiom as AddInstallmentPopup below, just applying to the page's
// filterMonth state instead of adding an installment row.
function MonthFilterPopup({ styles, defaultMonth, onApply, onClose }) {
  const [monthValue, setMonthValue] = useState(defaultMonth);
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 399, background: "rgba(0,0,0,0.5)" }} />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 400,
          width: "min(360px, calc(100vw - 32px))",
          background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10,
          padding: 20, boxShadow: "0 12px 36px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 10 }}>
          Filter By Month
        </div>
        <p style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 0, marginBottom: 14 }}>
          Pick the month to filter this tab's table — and the summary totals above — by.
        </p>
        <MonthGridPicker value={monthValue} onChange={setMonthValue} />
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={!monthValue}
            onClick={() => monthValue && onApply(monthValue)}
          >
            Apply
          </button>
        </div>
      </div>
    </>
  );
}

// Round 446 — the literal "date picker but only mm/yyyy" ask: a bare
// <input type="month">, browser-native, defaulting to the current month.
// Small modal, same idiom as CostMktImportPopup's overlay below it.
function AddInstallmentPopup({ styles, release, defaultMonth, onAdd, onClose }) {
  const [monthValue, setMonthValue] = useState(defaultMonth);
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 399, background: "rgba(0,0,0,0.5)" }} />
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 400,
          width: "min(360px, calc(100vw - 32px))",
          background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10,
          padding: 20, boxShadow: "0 12px 36px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 10 }}>
          Add Payment Month
        </div>
        <p style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 0, marginBottom: 14 }}>
          {release.title} — pick the month this installment covers.
        </p>
        <MonthGridPicker value={monthValue} onChange={setMonthValue} />
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={!monthValue}
            onClick={() => monthValue && onAdd(monthValue)}
          >
            Add
          </button>
        </div>
      </div>
    </>
  );
}
