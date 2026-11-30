"use client";

import AppShell from "../../lib/AppShell";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";
import { fmtDate, fetchAllRows } from "../../lib/helpers";
import { useAuth } from "../../lib/AuthContext";
import { REPORTING_TEAMS, TEAM_TICKET_TYPES, TICKET_TYPE_LABELS, SHARED_TICKET_TYPES, resolveTeamKey } from "../../lib/teamTypes";
import { canViewCrossTeam, canViewPerformanceReport } from "../../lib/permissions";
import { fetchDistinctArtists, usePerformanceRollup, PerformanceRollupView } from "../../lib/PerformanceReport";
import styles from "../shared.module.css";

import LoadingSkeleton from "../../lib/LoadingSkeleton";
// Round 56 — "Report" nav item: KPI cards, tables, and column/pie charts
// across releases/media_booking_package_categories/package value fields —
// (A) Release Pipeline Health, (B) Booking Board Activity, (C) Package/
// Revenue Value. Read-only, computed client-side.
//
// Round 57 — merged in what used to be the separate /summary page (a live
// per-team "what's not done yet" worklist) as a second tab, "Team
// Worklist", per explicit request ("I forgot we have the summary item
// already, can you merge them?"). /summary itself now just redirects here
// — see app/summary/page.js. Kept as a second TAB rather than mixed into
// Overview because they answer different questions (aggregate rollup vs.
// "what does MY team still need to finish") and the worklist needs its
// own team switcher, which doesn't make sense bolted onto Overview.

// Fixed categorical color order — reused app tokens (accent orange,
// blue, green, yellow, dark-orange, purple, red, teal), same identity-vs-
// magnitude split the rest of the app already uses (ADS_BRAND_COLORS,
// ADS_STATUS_COLORS, etc.) — assigned by position, never re-picked when a
// filter changes which categories are present.
const CHART_COLORS = ["#ff6b1a", "#5b9dff", "#7ee6a8", "#ffca4d", "#e0672c", "#a78bfa", "#ff8a80", "#3fa7a0"];

function fmtVnd(n) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat("vi-VN").format(n) + " đ";
}
function fmtCompactVnd(n) {
  if (n === null || n === undefined) return "—";
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B đ`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M đ`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(0)}K đ`;
  return fmtVnd(n);
}

// Round 314 — Release Pipeline Health's period filter (Monthly/Quarterly)
// works off release_date's "YYYY-MM" prefix. monthToQuarterKey folds a
// month into its quarter ("2026-04" → "2026-Q2"); the two format
// functions turn either key back into a short human label for the
// dropdown and the filter's own "showing ___" line.
function monthToQuarterKey(month) {
  const [y, m] = month.split("-").map(Number);
  return `${y}-Q${Math.ceil(m / 3)}`;
}
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatMonthLabel(month) {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}
function formatQuarterLabel(quarterKey) {
  const [y, q] = quarterKey.split("-Q");
  return `Q${q} ${y}`;
}

// Groups an array by keyFn, returns [{label, value}] sorted desc by value.
// Buckets past `capAt` fold into a single "Other" bucket, per the
// "a 9th series folds into Other" rule — a table/report shouldn't ever
// silently drop the tail, so the fold keeps the total honest.
function groupCounts(rows, keyFn, capAt = 8) {
  const counts = {};
  rows.forEach((r) => {
    const key = keyFn(r) || "—";
    counts[key] = (counts[key] || 0) + 1;
  });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  if (sorted.length <= capAt) return sorted;
  const head = sorted.slice(0, capAt - 1);
  const otherTotal = sorted.slice(capAt - 1).reduce((s, r) => s + r.value, 0);
  return [...head, { label: "Other", value: otherTotal }];
}

// New Release "done" logic, per the agreed exceptions — ported verbatim
// from the old /summary page:
//   - status Đã Hủy (cancel) or Đang chờ (pending) → done regardless
//   - Chỉ Phát Hành contract → only needs the core OPS URL fields
//   - everything else → the broad set of tracked fields across all tabs
function isReleaseDone(r) {
  if (r.status === "Đã Hủy" || r.status === "Đang chờ") return true;
  if (r.project_type === "Chỉ Phát Hành") {
    return !!(r.smartlink && r.upc && r.link_lbm);
  }
  const metaChecks = [r.meta_audio, r.meta_artwork, r.meta_working_files, r.meta_lyric, r.meta_mv, r.meta_doc];
  const checks = [
    r.smartlink, r.upc, r.link_lbm, r.link_share,
    r.pitching_status_spotify || r.pitching_status_nct || r.pitching_status_zing,
    r.canva_status, r.artist_pick_status, r.musixmatch_link,
  ];
  return metaChecks.every((v) => v === "true") && checks.every(Boolean);
}

// ── Column (bar) chart — plain CSS bars, no SVG lib needed. singleHue=true
// means every bar is the same accent (this is a magnitude series, not
// distinct identities) — otherwise bars take CHART_COLORS in fixed order.
function BarChart({ data, singleHue, valueFormatter = (v) => v, height = 160 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0) return <div style={{ color: "var(--text-faint)", fontSize: 12 }}>No data.</div>;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height, borderBottom: "1px solid var(--border)", paddingBottom: 4 }}>
        {data.map((d, i) => {
          const barHeight = Math.max(2, (d.value / max) * (height - 24));
          const color = singleHue ? "var(--accent)" : CHART_COLORS[i % CHART_COLORS.length];
          return (
            <div key={d.label} style={{ flex: "1 1 0", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", minWidth: 0, height: "100%" }} title={`${d.label}: ${valueFormatter(d.value)}`}>
              <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4, whiteSpace: "nowrap" }}>{valueFormatter(d.value)}</div>
              <div style={{ width: "100%", maxWidth: 44, height: barHeight, background: color, borderRadius: "4px 4px 0 0" }} />
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
        {data.map((d) => (
          <div key={d.label} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", fontSize: 10, color: "var(--text-faint)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={d.label}>
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Pie chart — CSS conic-gradient for the slices (no arc-path math
// needed), legend to the side carries the labels/%s so identity is never
// color-alone. Categorical colors, fixed order.
function PieChart({ data, valueFormatter = (v) => v }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0 || data.length === 0) return <div style={{ color: "var(--text-faint)", fontSize: 12 }}>No data.</div>;
  let cumulative = 0;
  const stops = data.map((d, i) => {
    const start = (cumulative / total) * 360;
    cumulative += d.value;
    const end = (cumulative / total) * 360;
    return `${CHART_COLORS[i % CHART_COLORS.length]} ${start}deg ${end}deg`;
  });
  return (
    <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ width: 140, height: 140, borderRadius: "50%", background: `conic-gradient(${stops.join(", ")})`, flexShrink: 0 }} />
      <div style={{ display: "grid", gap: 6 }}>
        {data.map((d, i) => (
          <div key={d.label} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
            <span style={{ color: "var(--text)" }}>{d.label}</span>
            <span style={{ color: "var(--text-faint)" }}>
              {valueFormatter(d.value)} ({total ? Math.round((d.value / total) * 100) : 0}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, children }) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 10, padding: 20, marginBottom: 16 }}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: subtitle ? 2 : 12 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 14 }}>{subtitle}</div>}
      {children}
    </div>
  );
}

function KpiCard({ label, value, sub }) {
  return (
    <div className={styles.statCard}>
      <div className={styles.statLabel}>{label}</div>
      <div className={styles.statValue}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

const PIPELINE_TYPES = ["BRIEF & DATA", "DEALING"];
const PAYMENT_STATUS_ORDER = ["Chưa Thực Hiện", "Đã Thanh Toán Một Phần", "Đã Thanh Toán"];

// Round 61 fix — the production build failed: "useSearchParams() should
// be wrapped in a suspense boundary" (Next.js requires this for a page
// that reads the URL's query string, so it can bail out of static
// prerendering just for that part instead of failing the whole build).
// Missed this in round 57 when ?tab=worklist was added — other pages in
// this app use useSearchParams without one (see app/releases/[id]/page.js)
// but apparently never got caught by a real build, just got lucky on
// however Next.js decided to prerender them. Split the component so the
// actual page logic lives in ReportPageInner and the default export just
// wraps it in <Suspense>.
export default function ReportPage() {
  return (
    <Suspense fallback={<AppShell><div className={styles.page}><div className={styles.container}>Loading…</div></div></AppShell>}>
      <ReportPageInner />
    </Suspense>
  );
}

function ReportPageInner() {
  const { profile } = useAuth();
  const searchParams = useSearchParams();
  // /summary redirects here with ?tab=worklist so old bookmarks land on
  // the right tab instead of always defaulting to Overview.
  const [tab, setTab] = useState(searchParams.get("tab") === "worklist" ? "worklist" : "overview");
  const [releases, setReleases] = useState([]);
  const [rollups, setRollups] = useState([]); // media_booking_package_categories, with category name
  const [ticketTabs, setTicketTabs] = useState([]); // Team Worklist tab only
  const [loading, setLoading] = useState(true);

  // Team Worklist's own team switcher — dev sees everyone and can browse
  // any team; teamlead/admin/exc are fixed to their own team (their real
  // scope, not a simulation). Same behavior /summary had, just renamed to
  // canViewCrossTeam (still dev-only) for clarity.
  const isCrossTeam = canViewCrossTeam(profile);
  const [viewTeam, setViewTeam] = useState(profile?.segment || "AR");
  const effectiveTeam = isCrossTeam ? viewTeam : profile?.segment;

  useEffect(() => {
    if (!supabase) return;
    load();
  }, []);

  // Round 150 — load-reduction pass, item 3 (see project doc
  // "load-reduction-additional-ideas.md"). This used to be a bare
  // supabase.from("releases").select("*") — every column, AND with no
  // fetchAllRows pagination, so once total release volume passed
  // PostgREST's default 1000-row cap this page was silently truncating
  // the same way /tickets and the confirm/pre_release worklist counts
  // did before their own Round 59/60/150 fixes (see DATA_FIXES.md). Two
  // fixes bundled here: (1) fetchAllRows so this no longer silently caps
  // at 1000 releases — a real correctness bug, not just a load-time one;
  // (2) pruned the column list to exactly what this page's charts and
  // isReleaseDone() read (verified by grepping every `r.<field>` use in
  // this file), instead of pulling every column on the table.
  const REPORT_RELEASE_FIELDS = [
    "id", "main_artist", "title", "label", "release_date", "project_type", "status",
    "link_media_report", "media_report_status",
    "package_total_value", "package_payment_status", "package_vieent_support", "package_locked",
    "smartlink", "upc", "link_lbm", "link_share",
    "pitching_status_spotify", "pitching_status_nct", "pitching_status_zing",
    "canva_status", "artist_pick_status", "musixmatch_link",
    "meta_audio", "meta_artwork", "meta_working_files", "meta_lyric", "meta_mv", "meta_doc",
  ].join(", ");

  async function load() {
    setLoading(true);
    const [{ data: rels }, { data: rollupRows }, { data: tabs }] = await Promise.all([
      fetchAllRows(() => supabase.from("releases").select(REPORT_RELEASE_FIELDS).is("cancelled_at", null).order("id")),
      supabase.from("media_booking_package_categories").select("release_id, category_id, brand, skipped, package_categories(name)"),
      supabase.from("ticket_tabs").select("id, key").order("sort_order"),
    ]);
    setReleases(rels || []);
    setRollups(rollupRows || []);
    setTicketTabs(tabs || []);
    setLoading(false);
  }

  // ── Team Worklist (merged in from the old /summary page) ─────────────
  const releaseStats = useMemo(() => {
    const total = releases.length;
    const done = releases.filter(isReleaseDone).length;
    return { total, done, notDone: total - done };
  }, [releases]);

  // Round 58 fix — this used to pull EVERY non-deleted ticket's full row
  // (select("*")) into `tickets` state and bucket-count client-side, same
  // as the bug found and fixed on /tickets: once total ticket volume
  // across the whole system passes Supabase/PostgREST's default 1000-row
  // response cap, that query silently truncates and most types read back
  // as 0/undercounted. Switched to per-type COUNT(*) queries (via
  // { count: "exact", head: true }, same pattern as the sidebar's release
  // total) — no row cap applies to a count. Runs whenever the visible
  // team/type list changes (dev's team switcher) rather than once on
  // mount, since which types are relevant depends on effectiveTeam.
  const [ticketStatsByType, setTicketStatsByType] = useState([]);
  const [ticketStatsLoading, setTicketStatsLoading] = useState(true);
  useEffect(() => {
    if (!supabase || ticketTabs.length === 0) return;
    setTicketStatsLoading(true);
    (async () => {
      const tabIdByKey = {};
      ticketTabs.forEach((t) => (tabIdByKey[t.key] = t.id));
      const visibleTypes =
        effectiveTeam === "All" ? ticketTabs.map((t) => t.key) : [...(TEAM_TICKET_TYPES[resolveTeamKey(effectiveTeam)] || []), ...SHARED_TICKET_TYPES];
      const results = await Promise.all(
        visibleTypes.map(async (key) => {
          const tabId = tabIdByKey[key];
          if (!tabId) return { key, label: TICKET_TYPE_LABELS[key] || key, total: 0, done: 0, notDone: 0 };
          const [{ count: total }, { count: done }] = await Promise.all([
            supabase.from("tickets").select("id", { count: "exact", head: true }).eq("tab_id", tabId).is("deleted_at", null),
            // Must match lib/helpers.js's isTicketDone() status list exactly.
            supabase
              .from("tickets")
              .select("id", { count: "exact", head: true })
              .eq("tab_id", tabId)
              .is("deleted_at", null)
              .in("status", ["COMPLETE", "REFUND", "CANCELED", "CANCEL", "Hoàn thành", "Từ chối", "Hủy"]),
          ]);
          return { key, label: TICKET_TYPE_LABELS[key] || key, total: total || 0, done: done || 0, notDone: (total || 0) - (done || 0) };
        })
      );
      setTicketStatsByType(results);
      setTicketStatsLoading(false);
    })();
  }, [effectiveTeam, ticketTabs]);
  const showNewRelease = effectiveTeam !== "Design";

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  // ── A. Release Pipeline Health ────────────────────────────────────────
  // Round 314 — per explicit request, this section gets its own period
  // filter (independent of every other section on this tab, which stay
  // all-time): All Time (unchanged default), Monthly, or Quarterly,
  // narrowing to releases whose release_date falls in the picked month/
  // quarter. availableMonths/availableQuarters list only periods that
  // actually have a release, newest first, so the dropdown never offers
  // an empty period.
  const [pipelinePeriodMode, setPipelinePeriodMode] = useState("all");
  const [pipelinePeriodValue, setPipelinePeriodValue] = useState("");
  const availableMonths = useMemo(() => {
    const months = new Set();
    releases.forEach((r) => { if (r.release_date) months.add(r.release_date.slice(0, 7)); });
    return [...months].sort().reverse();
  }, [releases]);
  const availableQuarters = useMemo(() => {
    const quarters = new Set(availableMonths.map(monthToQuarterKey));
    return [...quarters].sort().reverse();
  }, [availableMonths]);
  // Default (and re-default, if the current pick no longer has data) to
  // the newest available period whenever mode or the option list changes
  // — never leaves the dropdown pointed at a period with nothing in it.
  useEffect(() => {
    if (pipelinePeriodMode === "month" && !availableMonths.includes(pipelinePeriodValue)) {
      setPipelinePeriodValue(availableMonths[0] || "");
    } else if (pipelinePeriodMode === "quarter" && !availableQuarters.includes(pipelinePeriodValue)) {
      setPipelinePeriodValue(availableQuarters[0] || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pipelinePeriodMode, availableMonths, availableQuarters]);
  const pipelineReleases = useMemo(() => {
    if (pipelinePeriodMode === "all" || !pipelinePeriodValue) return releases;
    return releases.filter((r) => {
      if (!r.release_date) return false;
      const month = r.release_date.slice(0, 7);
      return pipelinePeriodMode === "month" ? month === pipelinePeriodValue : monthToQuarterKey(month) === pipelinePeriodValue;
    });
  }, [releases, pipelinePeriodMode, pipelinePeriodValue]);
  const projectTypeChart = useMemo(() => groupCounts(pipelineReleases, (r) => r.project_type), [pipelineReleases]);
  const statusChart = useMemo(() => groupCounts(pipelineReleases, (r) => r.status), [pipelineReleases]);
  const atRiskReleases = useMemo(() => {
    return pipelineReleases
      .filter((r) => PIPELINE_TYPES.includes(r.project_type) && r.release_date && r.release_date < todayStr)
      .sort((a, b) => (a.release_date || "").localeCompare(b.release_date || ""));
  }, [pipelineReleases, todayStr]);

  // ── B. Booking Board Activity ───────────────────────────────────────
  const mediaReportChart = useMemo(() => {
    const withLink = releases.filter((r) => r.link_media_report);
    return groupCounts(withLink, (r) => (r.media_report_status === "sent" ? "Artist Sent" : r.media_report_status === "ready" ? "Ready (not sent)" : "Not converted"));
  }, [releases]);
  // Round 442 — media_booking_package_categories is now package-scoped
  // (see sql/pending/add-round442-package-scope-content-entries.sql), so a
  // release with 2+ packages now has MULTIPLE rows per category+brand
  // here (one per package) instead of one shared row. Left unfiltered by
  // package_id on purpose: this chart only counts DISTINCT release_ids per
  // category via the Set below, never sums a quantity, so a release with
  // several packages that all touched a category still counts once here,
  // same as before this round. Flagging for review anyway since this is
  // exactly the kind of release-wide-across-packages read the task asked
  // to double-check — if a future addition to this report ever sums
  // total_posts/total_money across these rows, it needs an explicit
  // package_id filter (or a deliberate per-package breakdown) or it will
  // double/triple count releases with multiple packages.
  const categoryBreadthChart = useMemo(() => {
    const byCategory = {};
    rollups.forEach((row) => {
      if (row.skipped) return;
      const name = row.package_categories?.name;
      if (!name) return;
      if (!byCategory[name]) byCategory[name] = new Set();
      byCategory[name].add(row.release_id);
    });
    return Object.entries(byCategory)
      .map(([label, ids]) => ({ label, value: ids.size }))
      .sort((a, b) => b.value - a.value);
  }, [rollups]);
  const readyNotSent = useMemo(() => {
    return releases.filter((r) => r.media_report_status === "ready").sort((a, b) => (a.release_date || "").localeCompare(b.release_date || ""));
  }, [releases]);

  // ── C. Package / Revenue Value ──────────────────────────────────────
  const valueByMonthChart = useMemo(() => {
    const byMonth = {};
    releases.forEach((r) => {
      if (!r.release_date || r.package_total_value == null) return;
      const month = r.release_date.slice(0, 7); // YYYY-MM
      byMonth[month] = (byMonth[month] || 0) + Number(r.package_total_value || 0);
    });
    return Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0])).slice(-12).map(([label, value]) => ({ label, value }));
  }, [releases]);
  const paymentStatusChart = useMemo(() => {
    const withValue = releases.filter((r) => r.package_total_value != null);
    const counted = groupCounts(withValue, (r) => r.package_payment_status);
    // Keep the 3 real statuses in a fixed, meaningful order (progress, not
    // frequency) when all are present, rather than whatever groupCounts'
    // frequency sort landed on — falls back to frequency order if a status
    // outside the known 3 shows up (data drift), so nothing is dropped.
    if (counted.every((c) => PAYMENT_STATUS_ORDER.includes(c.label))) {
      return PAYMENT_STATUS_ORDER.map((label) => counted.find((c) => c.label === label)).filter(Boolean);
    }
    return counted;
  }, [releases]);
  const topByValue = useMemo(() => {
    return releases.filter((r) => r.package_total_value != null).sort((a, b) => (b.package_total_value || 0) - (a.package_total_value || 0)).slice(0, 10);
  }, [releases]);

  const totalPackageValue = useMemo(() => releases.reduce((s, r) => s + (Number(r.package_total_value) || 0), 0), [releases]);
  const totalVieentSupport = useMemo(() => releases.reduce((s, r) => s + (Number(r.package_vieent_support) || 0), 0), [releases]);
  const inPipelineCount = useMemo(() => releases.filter((r) => PIPELINE_TYPES.includes(r.project_type)).length, [releases]);
  const packageLockedCount = useMemo(() => releases.filter((r) => r.package_locked).length, [releases]);
  const mediaReportSentCount = useMemo(() => releases.filter((r) => r.media_report_status === "sent").length, [releases]);

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.eyebrow}>// Report</div>
          <h1 className={styles.title}>Report</h1>
          <p style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 16, maxWidth: 720 }}>
            A read-only rollup across releases, the Booking Board, and package value — tables and charts,
            computed live from the same data everywhere else in the app reads/writes. Nothing here is editable;
            follow a release's link to act on it.
          </p>

          <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
            {[
              ["overview", "Overview"],
              ["worklist", "Team Worklist"],
              ...(canViewPerformanceReport(profile) ? [["performance", "Performance"]] : []),
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`${styles.tabBtn} ${tab === key ? styles.tabBtnActive : ""}`}
                style={{ border: tab === key ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: tab === key ? "rgba(255,107,26,0.1)" : "transparent" }}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "performance" ? (
            <PerformanceTab profile={profile} />
          ) : loading ? (
            <LoadingSkeleton />
          ) : tab === "worklist" ? (
            <>
              {isCrossTeam ? (
                <>
                  <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
                    {["All", ...REPORTING_TEAMS].map((t) => (
                      <button
                        key={t}
                        onClick={() => setViewTeam(t)}
                        className={`${styles.tabBtn} ${viewTeam === t ? styles.tabBtnActive : ""}`}
                        style={{ border: viewTeam === t ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: viewTeam === t ? "rgba(255,107,26,0.1)" : "transparent" }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <p style={{ color: "var(--text-faint)", fontSize: 11, marginBottom: 24 }}>
                    Dev — browsing any team's view. Everyone else sees only their own team's data.
                  </p>
                </>
              ) : (
                <p style={{ color: "var(--text-faint)", fontSize: 11, marginBottom: 24 }}>
                  Showing {effectiveTeam || "—"} team's data.
                </p>
              )}

              {showNewRelease && (
                <>
                  <div className={styles.subheading} style={{ marginTop: 0 }}>New Release</div>
                  <div className={styles.statRow} style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                    <div className={styles.statCard}>
                      <div className={styles.statLabel}>Total</div>
                      <div className={styles.statValue}>{releaseStats.total}</div>
                    </div>
                    <div className={styles.statCard}>
                      <div className={styles.statLabel}>Not Done</div>
                      <div className={styles.statValue} style={{ color: "var(--warn-fg)" }}>{releaseStats.notDone}</div>
                    </div>
                    <div className={styles.statCard}>
                      <div className={styles.statLabel}>Done</div>
                      <div className={styles.statValue} style={{ color: "var(--success-fg)" }}>{releaseStats.done}</div>
                    </div>
                  </div>
                  <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: -16, marginBottom: 28 }}>
                    "Done" exceptions: Đã Hủy/Đang chờ always count as done; Chỉ Phát Hành contracts only need
                    Smartlink/UPC/Link LBM filled; everything else needs the broad field set across all tabs.
                  </p>
                </>
              )}

              <div className={styles.subheading} style={{ marginTop: 0 }}>Ticket</div>
              {ticketStatsLoading ? (
                <LoadingSkeleton />
              ) : ticketStatsByType.length === 0 ? (
                <div className={styles.emptyState}>No ticket types visible for this team.</div>
              ) : (
                <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
                  <table className={styles.table}>
                    <thead>
                      <tr><th>Type</th><th>Total</th><th>Not Done</th><th>Done</th></tr>
                    </thead>
                    <tbody>
                      {ticketStatsByType.map((t) => (
                        <tr key={t.key}>
                          <td>{t.label}</td>
                          <td>{t.total}</td>
                          <td style={{ color: "var(--warn-fg)" }}>{t.notDone}</td>
                          <td style={{ color: "var(--success-fg)" }}>{t.done}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
                <KpiCard label="Total Releases" value={releases.length} />
                <KpiCard label="In Pipeline" value={inPipelineCount} sub="BRIEF & DATA / DEALING" />
                <KpiCard label="Package Locked" value={packageLockedCount} />
                <KpiCard label="Media Report Sent" value={mediaReportSentCount} />
                <KpiCard label="Total Package Value" value={fmtCompactVnd(totalPackageValue)} />
                <KpiCard label="Total VIEENT Support" value={fmtCompactVnd(totalVieentSupport)} />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <div className={styles.subheading} style={{ marginBottom: 0 }}>A. Release Pipeline Health</div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  {[["all", "All Time"], ["month", "Monthly"], ["quarter", "Quarterly"]].map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setPipelinePeriodMode(key)}
                      className={`${styles.tabBtn} ${pipelinePeriodMode === key ? styles.tabBtnActive : ""}`}
                      style={{ border: pipelinePeriodMode === key ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: pipelinePeriodMode === key ? "rgba(255,107,26,0.1)" : "transparent", fontSize: 12 }}
                    >
                      {label}
                    </button>
                  ))}
                  {pipelinePeriodMode !== "all" && (
                    <select
                      className={styles.select}
                      style={{ fontSize: 12, padding: "4px 8px" }}
                      value={pipelinePeriodValue}
                      onChange={(e) => setPipelinePeriodValue(e.target.value)}
                    >
                      {(pipelinePeriodMode === "month" ? availableMonths : availableQuarters).map((v) => (
                        <option key={v} value={v}>
                          {pipelinePeriodMode === "month" ? formatMonthLabel(v) : formatQuarterLabel(v)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
              <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: 4, marginBottom: 12 }}>
                {pipelinePeriodMode === "all"
                  ? `All time — ${pipelineReleases.length} release${pipelineReleases.length === 1 ? "" : "s"}.`
                  : `By release date, ${pipelinePeriodMode === "month" ? "monthly" : "quarterly"} — ${pipelineReleases.length} release${pipelineReleases.length === 1 ? "" : "s"} in ${pipelinePeriodMode === "month" ? formatMonthLabel(pipelinePeriodValue) : formatQuarterLabel(pipelinePeriodValue)}.`}
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
                <SectionCard title="By Loại Dự Án (Project Type)">
                  <BarChart data={projectTypeChart} />
                </SectionCard>
                <SectionCard title="By Status">
                  <BarChart data={statusChart} />
                </SectionCard>
              </div>
              <SectionCard
                title={`At Risk — release date passed, still ${PIPELINE_TYPES.join("/")} (${atRiskReleases.length})`}
                subtitle="Release date has already come and gone but the package was never resolved past the pipeline stage."
              >
                {atRiskReleases.length === 0 ? (
                  <div style={{ color: "var(--text-faint)", fontSize: 12 }}>None — nothing overdue in the pipeline right now.</div>
                ) : (
                  <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
                    <table className={styles.table}>
                      <thead><tr><th>Release</th><th>Label</th><th>Release Date</th><th>Stage</th></tr></thead>
                      <tbody>
                        {atRiskReleases.slice(0, 20).map((r) => (
                          <tr key={r.id}>
                            <td><Link href={`/releases/${r.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{r.title}</Link> <span style={{ color: "var(--text-faint)", fontSize: 11 }}>· {r.main_artist}</span></td>
                            <td style={{ fontSize: 12 }}>{r.label}</td>
                            <td style={{ fontSize: 12, color: "#ff8a80" }}>{fmtDate(r.release_date)}</td>
                            <td style={{ fontSize: 12 }}>{r.project_type}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {atRiskReleases.length > 20 && (
                  <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 8 }}>+ {atRiskReleases.length - 20} more not shown.</div>
                )}
              </SectionCard>

              <div className={styles.subheading} style={{ marginTop: 20 }}>B. Booking Board Activity</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
                <SectionCard title="Media Report Conversion" subtitle="Of releases with a magic link generated.">
                  <PieChart data={mediaReportChart} />
                </SectionCard>
                <SectionCard title="Releases With a Summarized Hạng Mục" subtitle="How many releases have real (non-skipped) booking data per Hạng Mục.">
                  <BarChart data={categoryBreadthChart} />
                </SectionCard>
              </div>
              <SectionCard
                title={`Ready — Converted, Not Yet Sent to Artist (${readyNotSent.length})`}
                subtitle="Booking Board's Convert Media Report was clicked, but Send Artist hasn't been yet."
              >
                {readyNotSent.length === 0 ? (
                  <div style={{ color: "var(--text-faint)", fontSize: 12 }}>None right now.</div>
                ) : (
                  <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
                    <table className={styles.table}>
                      <thead><tr><th>Release</th><th>Label</th><th>Release Date</th></tr></thead>
                      <tbody>
                        {readyNotSent.slice(0, 20).map((r) => (
                          <tr key={r.id}>
                            <td><Link href={`/releases/${r.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{r.title}</Link> <span style={{ color: "var(--text-faint)", fontSize: 11 }}>· {r.main_artist}</span></td>
                            <td style={{ fontSize: 12 }}>{r.label}</td>
                            <td style={{ fontSize: 12 }}>{fmtDate(r.release_date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </SectionCard>

              <div className={styles.subheading} style={{ marginTop: 20 }}>C. Package / Revenue Value</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
                <SectionCard title="Total Package Value by Release Month" subtitle="Sum of Tổng Giá Trị Gói, grouped by release date's month (last 12 months with data).">
                  <BarChart data={valueByMonthChart} singleHue valueFormatter={fmtCompactVnd} />
                </SectionCard>
                <SectionCard title="Payment Status" subtitle="Of releases with a package value set.">
                  <PieChart data={paymentStatusChart} />
                </SectionCard>
              </div>
              <SectionCard title="Top 10 Releases by Package Value">
                {topByValue.length === 0 ? (
                  <div style={{ color: "var(--text-faint)", fontSize: 12 }}>No releases have a package value set yet.</div>
                ) : (
                  <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
                    <table className={styles.table}>
                      <thead><tr><th>Release</th><th>Label</th><th>Tổng Giá Trị Gói</th><th>VIEENT Hỗ Trợ</th><th>Payment Status</th></tr></thead>
                      <tbody>
                        {topByValue.map((r) => (
                          <tr key={r.id}>
                            <td><Link href={`/releases/${r.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{r.title}</Link> <span style={{ color: "var(--text-faint)", fontSize: 11 }}>· {r.main_artist}</span></td>
                            <td style={{ fontSize: 12 }}>{r.label}</td>
                            <td style={{ fontSize: 12, fontWeight: 700 }}>{fmtVnd(r.package_total_value)}</td>
                            <td style={{ fontSize: 12 }}>{fmtVnd(r.package_vieent_support)}</td>
                            <td style={{ fontSize: 12 }}>{r.package_payment_status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </SectionCard>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

// Round 222 — the "Performance" tab (admin+ only, gated by
// canViewPerformanceReport in lib/permissions.js). Own component so its
// data (artist list, song search, share-link history) only loads once
// this tab is actually opened, not on every /report visit.
//
// Round 224 — reworked per explicit request: (1) the artist field is now
// a search-and-propose picker, same pattern as the song field, instead
// of a plain <select>; (2) at most one ACTIVE share link exists per
// artist/song at a time — picking a filter that already has one shows it
// inline (readonly field + copy icon + a live countdown) instead of a
// Generate button, so two people looking up the same artist always land
// on the same link rather than minting duplicates. Once that link
// expires, the recommended path is "Renew" (same token, same row, just a
// new expires_at — so anything already pasted/shared with that token
// keeps working) with "Generate New Link" (a genuinely fresh token, new
// history row) as the deliberate secondary option for the rare case the
// old token itself needs to stop being valid. No schema change needed
// for any of this — renew is a plain UPDATE on the existing row.
function PerformanceTab({ profile }) {
  const [mode, setMode] = useState("artist"); // "artist" | "song"
  const [artists, setArtists] = useState([]);
  const [artistQuery, setArtistQuery] = useState("");
  const [selectedArtist, setSelectedArtist] = useState("");
  const [songQuery, setSongQuery] = useState("");
  const [songOptions, setSongOptions] = useState([]);
  const [selectedSong, setSelectedSong] = useState(null); // { id, title, main_artist }
  const [shareLinks, setShareLinks] = useState([]);
  const [linksLoading, setLinksLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copiedToken, setCopiedToken] = useState(null);

  // The most recent share-link row for whatever filter is currently
  // selected (active OR expired — "most recent" is what matters for
  // deciding whether to show the link, a countdown, or a renew prompt).
  // Re-queried fresh every time the filter changes, so this always
  // reflects what's really in the database — including a link someone
  // else generated a minute ago for the same artist/song.
  const [linkForQuery, setLinkForQuery] = useState(null);
  const [linkForQueryLoading, setLinkForQueryLoading] = useState(false);
  // Ticks every 15s (mid-point of the "10-30s" ask) purely to re-render
  // the countdown and to notice, without a refetch, the moment an active
  // link crosses over into expired.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    fetchDistinctArtists().then(setArtists);
    loadShareLinks();
  }, []);

  useEffect(() => {
    if (mode !== "song" || !supabase || songOptions.length > 0) return;
    supabase
      .from("releases")
      .select("id, title, main_artist")
      .is("cancelled_at", null)   // Round 669
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data }) => setSongOptions(data || []));
  }, [mode]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  async function loadShareLinks() {
    if (!supabase) return;
    setLinksLoading(true);
    const { data } = await supabase.from("performance_share_links").select("*").order("created_at", { ascending: false });
    setShareLinks(data || []);
    setLinksLoading(false);
  }

  const queryType = mode;
  const queryValue = mode === "artist" ? selectedArtist : selectedSong?.id || "";
  const queryLabel = mode === "artist" ? selectedArtist : selectedSong ? `${selectedSong.title} — ${selectedSong.main_artist}` : "";

  const { data, loading: rollupLoading } = usePerformanceRollup(queryValue ? queryType : null, queryValue);

  // Look up whether this exact filter already has a link, every time the
  // filter itself changes — this is what makes "someone else already
  // made one" and "no duplicate creation" actually true, since it's a
  // live query against the database rather than anything cached in this
  // browser tab.
  useEffect(() => {
    if (!supabase || !queryValue) {
      setLinkForQuery(null);
      return;
    }
    setLinkForQueryLoading(true);
    supabase
      .from("performance_share_links")
      .select("*")
      .eq("query_type", queryType)
      .eq("query_value", queryValue)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data: rows }) => {
        setLinkForQuery(rows?.[0] || null);
        setLinkForQueryLoading(false);
      });
  }, [queryType, queryValue]);

  const artistMatches = artistQuery.trim()
    ? artists.filter((a) => a.toLowerCase().includes(artistQuery.trim().toLowerCase())).slice(0, 12)
    : artists.slice(0, 12);
  const songMatches = songQuery.trim()
    ? songOptions.filter((r) => `${r.title} ${r.main_artist}`.toLowerCase().includes(songQuery.trim().toLowerCase())).slice(0, 12)
    : songOptions.slice(0, 12);

  const linkIsExpired = linkForQuery && new Date(linkForQuery.expires_at).getTime() < now;
  const linkIsActive = linkForQuery && !linkIsExpired;

  async function generateLink() {
    if (!supabase || !queryValue) return;
    setGenerating(true);
    const { data: row, error } = await supabase
      .from("performance_share_links")
      .insert({ query_type: queryType, query_value: queryValue, query_label: queryLabel, created_by: profile?.name || null })
      .select()
      .single();
    setGenerating(false);
    if (error) {
      alert("Couldn't generate the link: " + error.message);
      return;
    }
    setLinkForQuery(row);
    setShareLinks((prev) => [row, ...prev]);
    return row;
  }

  // Renew — same token, same row, just a fresh 72h window. Recommended
  // default once a link expires: anything already shared with that URL
  // (a Slack message, a doc) starts working again automatically, instead
  // of needing a brand new link passed around a second time.
  async function renewLink() {
    if (!supabase || !linkForQuery) return;
    setGenerating(true);
    const { data: row, error } = await supabase
      .from("performance_share_links")
      .update({ expires_at: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString() })
      .eq("id", linkForQuery.id)
      .select()
      .single();
    setGenerating(false);
    if (error) {
      alert("Couldn't renew the link: " + error.message);
      return;
    }
    setLinkForQuery(row);
    setShareLinks((prev) => prev.map((l) => (l.id === row.id ? row : l)));
    return row;
  }

  // Round 632 — email the share link to the subscribed recipients (Config digest recipients). Makes / renews the link first if needed.
  const [emailing, setEmailing] = useState(false);
  async function emailReport() {
    if (!supabase || !queryValue) return;
    setEmailing(true);
    try {
      let row = linkIsActive ? linkForQuery : null;
      if (!row) row = linkIsExpired ? await renewLink() : await generateLink();
      if (!row) return;
      const { data: sd } = await supabase.auth.getSession();
      const res = await fetch("/api/email-report", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` },
        body: JSON.stringify({ url: `${window.location.origin}/performance-report/${row.token}`, title: queryLabel || data?.label || "Performance report" }),
      });
      const j = await res.json().catch(() => ({}));
      alert(res.ok ? `Emailed to ${j.recipients} subscribed recipient(s).` : `Couldn't email: ${j.error || res.status}`);
    } finally { setEmailing(false); }
  }

  function copyLink(token) {
    const url = `${window.location.origin}/performance-report/${token}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedToken(token);
      setTimeout(() => setCopiedToken((t) => (t === token ? null : t)), 1500);
    });
  }

  function fmtCountdown(msRemaining) {
    if (msRemaining <= 0) return "expired";
    const totalMinutes = Math.floor(msRemaining / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m`;
    return `${Math.max(1, Math.floor(msRemaining / 1000))}s`;
  }

  const artistLinks = shareLinks.filter((l) => l.query_type === "artist");
  const songLinks = shareLinks.filter((l) => l.query_type === "song");

  return (
    <div>
      <div className={styles.subheading} style={{ marginTop: 0 }}>Filter</div>
      <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
        {[["artist", "By Artist"], ["song", "By Song"]].map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setMode(key);
              setSelectedArtist("");
              setArtistQuery("");
              setSelectedSong(null);
              setSongQuery("");
            }}
            className={`${styles.tabBtn} ${mode === key ? styles.tabBtnActive : ""}`}
            style={{ border: mode === key ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: mode === key ? "rgba(255,107,26,0.1)" : "transparent" }}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "artist" ? (
        <div style={{ position: "relative", width: "min(420px, 100%)", marginBottom: 20 }}>
          <input
            placeholder="Search an artist…"
            value={selectedArtist || artistQuery}
            onChange={(e) => {
              setSelectedArtist("");
              setArtistQuery(e.target.value);
            }}
            style={{ width: "100%", background: "var(--bg-input)", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "8px 10px", fontSize: 13, color: "var(--text)", boxSizing: "border-box" }}
          />
          {!selectedArtist && artistQuery.trim() && (
            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50, marginTop: 4, maxHeight: 260, overflowY: "auto", background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.3)" }}>
              {artistMatches.length === 0 ? (
                <div style={{ padding: 10, fontSize: 12, color: "var(--text-faint)" }}>No matches.</div>
              ) : (
                artistMatches.map((a) => (
                  <div
                    key={a}
                    onClick={() => {
                      setSelectedArtist(a);
                      setArtistQuery("");
                    }}
                    style={{ padding: "8px 10px", fontSize: 13, cursor: "pointer", borderBottom: "1px solid var(--border)" }}
                  >
                    {a}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={{ position: "relative", width: "min(420px, 100%)", marginBottom: 20 }}>
          <input
            placeholder="Search song title or artist…"
            value={selectedSong ? `${selectedSong.title} — ${selectedSong.main_artist}` : songQuery}
            onChange={(e) => {
              setSelectedSong(null);
              setSongQuery(e.target.value);
            }}
            style={{ width: "100%", background: "var(--bg-input)", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "8px 10px", fontSize: 13, color: "var(--text)", boxSizing: "border-box" }}
          />
          {!selectedSong && songQuery.trim() && (
            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50, marginTop: 4, maxHeight: 260, overflowY: "auto", background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.3)" }}>
              {songMatches.length === 0 ? (
                <div style={{ padding: 10, fontSize: 12, color: "var(--text-faint)" }}>No matches.</div>
              ) : (
                songMatches.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      setSelectedSong(r);
                      setSongQuery("");
                    }}
                    style={{ padding: "8px 10px", fontSize: 13, cursor: "pointer", borderBottom: "1px solid var(--border)" }}
                  >
                    {r.title} <span style={{ color: "var(--text-faint)", fontSize: 11 }}>· {r.main_artist}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {queryValue && (
        <>
          {rollupLoading || !data ? (
            <LoadingSkeleton />
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 10 }}>
                <div className={styles.subheading} style={{ margin: 0 }}>{data.label}</div>

                {linkForQueryLoading ? (
                  <span style={{ fontSize: 11, color: "var(--text-faint)" }}>Checking for an existing link…</span>
                ) : linkIsActive ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, color: "var(--text-faint)" }}>
                      Active link · expires in {fmtCountdown(new Date(linkForQuery.expires_at).getTime() - now)}
                    </span>
                    <input
                      readOnly
                      value={`${typeof window !== "undefined" ? window.location.origin : ""}/performance-report/${linkForQuery.token}`}
                      onFocus={(e) => e.target.select()}
                      style={{ width: 260, background: "var(--bg-input)", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "6px 8px", fontSize: 11, color: "var(--text)" }}
                    />
                    <button
                      onClick={() => copyLink(linkForQuery.token)}
                      title="Copy link"
                      style={{ border: "1px solid var(--border-strong)", borderRadius: 6, background: "transparent", fontSize: 14, padding: "6px 9px", cursor: "pointer" }}
                    >
                      {copiedToken === linkForQuery.token ? "✓" : "📋"}
                    </button>
                  </div>
                ) : linkIsExpired ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, color: "var(--text-faint)" }}>Previous link expired</span>
                    <button
                      onClick={renewLink}
                      disabled={generating}
                      className={styles.tabBtn}
                      style={{ border: "1px solid var(--accent)", borderRadius: 6, background: "rgba(255,107,26,0.1)" }}
                      title="Reuses the same link (same token) with a fresh 72h window — anything already shared with that URL keeps working"
                    >
                      {generating ? "Renewing…" : "Renew Previous Link (Recommended)"}
                    </button>
                    <button
                      onClick={generateLink}
                      disabled={generating}
                      style={{ border: "1px solid var(--border-strong)", borderRadius: 6, background: "transparent", fontSize: 11, padding: "6px 10px", color: "var(--text-faint)" }}
                      title="Mints a brand new token instead — the old link stays dead"
                    >
                      Generate New Link
                    </button>
                  </div>
                ) : (
                  <button onClick={generateLink} disabled={generating} className={styles.tabBtn} style={{ border: "1px solid var(--accent)", borderRadius: 6, background: "rgba(255,107,26,0.1)" }}>
                    {generating ? "Generating…" : "Generate Share Link (72h)"}
                  </button>
                )}
                <button onClick={emailReport} disabled={emailing || generating} className={styles.tabBtn} style={{ border: "1px solid var(--border-strong)", borderRadius: 6, background: "transparent" }} title="Email the share link to the subscribed recipients (Config → Recipients)">
                  {emailing ? "Sending…" : "✉ Email to subscribers"}
                </button>
              </div>
              <PerformanceRollupView data={data} styles={styles} linkToReleases mode={mode} />
            </>
          )}
        </>
      )}

      <div className={styles.subheading} style={{ marginTop: 24 }}>Share Link History</div>
      <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: -12, marginBottom: 12 }}>
        Every link ever generated, admin-visible, split by type. Renewing a link reuses its row (same token) rather
        than adding a new one — a link's row only ever multiplies if "Generate New Link" was used instead of Renew.
      </p>
      {linksLoading ? (
        <LoadingSkeleton />
      ) : (
        <>
          <ShareLinkHistoryTable title="Artist Links" rows={artistLinks} copiedToken={copiedToken} onCopy={copyLink} now={now} />
          <ShareLinkHistoryTable title="Song Links" rows={songLinks} copiedToken={copiedToken} onCopy={copyLink} now={now} />
        </>
      )}
    </div>
  );
}

// Round 224 — split out of PerformanceTab so Artist Links and Song Links
// render as two separate, clearly-labeled tables instead of one flat
// list interleaving both — per explicit request to "separate the history
// url from each other."
function ShareLinkHistoryTable({ title, rows, copiedToken, onCopy, now }) {
  return (
    <>
      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-faint)", marginTop: 12, marginBottom: 6 }}>{title} ({rows.length})</div>
      {rows.length === 0 ? (
        <div className={styles.emptyState} style={{ marginBottom: 12 }}>None yet.</div>
      ) : (
        <div className={styles.scrollBox} style={{ overflowX: "auto", marginBottom: 16 }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Filter</th>
                <th>Created By</th>
                <th>Created</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => {
                const expired = new Date(l.expires_at).getTime() < now;
                return (
                  <tr key={l.id}>
                    <td>{l.query_label || l.query_value}</td>
                    <td style={{ fontSize: 12 }}>{l.created_by || "—"}</td>
                    <td style={{ fontSize: 12 }}>{fmtDate(l.created_at)}</td>
                    <td style={{ fontSize: 12 }}>{fmtDate(l.expires_at)}</td>
                    <td>
                      <span style={{ fontSize: 11, fontWeight: 700, color: expired ? "var(--text-faint)" : "var(--success-fg)" }}>
                        {expired ? "Expired" : "Active"}
                      </span>
                    </td>
                    <td>
                      {!expired && (
                        <button
                          onClick={() => onCopy(l.token)}
                          className={styles.tabBtn}
                          style={{ border: "1px solid var(--border)", borderRadius: 6, background: "transparent", fontSize: 11, padding: "4px 8px" }}
                        >
                          {copiedToken === l.token ? "Copied!" : "Copy Link"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
