"use client";

import NumberInput from "../../../lib/NumberInput";
import DateInput from "../../../lib/DateInput";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { fmtDate, vnDate, fetchAllRows } from "../../../lib/helpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import { useIsMobile } from "../../../lib/useIsMobile";
import { useAuth } from "../../../lib/AuthContext";
import { isDev, isTeamLeadOrAbove, seesAllTeams } from "../../../lib/permissions";
import ReferenceCombo from "../../../lib/ReferenceCombo";
import { isOpsTeam, anyTeam, hasTeam } from "../../../lib/teamTypes";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import DailyPicPanel from "../../../lib/DailyPicPanel";
import { MILESTONE_HIGHLIGHT_SETTING_KEY, DEFAULT_MILESTONE_HIGHLIGHT_CONFIG, parseMilestoneHighlightConfig } from "../../../lib/milestoneHighlight";
import { MILESTONE_CHART_LINKS } from "../../../lib/milestoneChartLinks";
import { TOOL_DIRECTORY_SETTING_KEY, mergeToolDirectory } from "../../../lib/toolDirectory";
import { SharedLabelInput } from "../../../lib/ReferenceInputs";
import KworbVnPanel from "../../../lib/KworbVnPanel";
import styles from "../../shared.module.css";

import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import { rosterQuery } from "../../../lib/roster";
// Real platform → chart lists, straight from v1's MILESTONE_PLATFORM_TABS.
const PLATFORM_CHARTS = {
  Zing: ["ZMP3|ZING CHART", "ZMP3|BXH NHẠC MỚI"],
  // Round 155 item 1c — "Playlist Đoá Hồng Nhạc Việt" added, per explicit
  // request: the team's xlsx tracked this 5th Spotify playlist chart but
  // it had no entry here yet (see lib/milestoneChartLinks.js's comment on
  // where its URL came from).
  Spotify: ["WEEKLY TOP ALBUM", "WEEKLY TOP ARTIST", "WEEKLY TOP SONG", "DAILY TOP SONG", "DAILY TOP ARTIST", "DAILY VIRAL SONGs", "HANOI", "LOCAL PULSE - HANOI", "HOCHIMINH CITY", "LOCAL PULSE - HOCHIMINH CITY", "Playlist NEW MUSIC FRIDAY VIETNAM", "Playlist Fresh Find Vietnam", "Playlist Vsound Ngay Lúc Này", "Playlist Thiên Hạ Nghe Gì", "Playlist Đoá Hồng Nhạc Việt"],
  // Round 171 — "Vietnam iTunes Top Songs" and "Apple Daily Album" added:
  // both showed up with real, sustained volume (138 and 50 rows
  // respectively) in the TOTAL_STREAK historical import but had no home
  // in this list yet — see scripts/import-milestone-total-streak.js's
  // CHART_MAP for the full mapping this round worked from.
  // Round 190 — "New Release on Apple" added: showed up unmapped in both
  // "total today" and TOTAL_STREAK (2 rows each), a real recurring chart
  // the team's started tracking, not a one-off typo — see
  // lib/milestoneChartMap.js's CHART_MAP for the raw-name mapping.
  Apple: ["Playlist Vietnam Ơi!", "Playlist New Music Daily", "APPLE MUSIC - Top ALBUMs Vietnam", "APPLE MUSIC - Top POP Albums", "APPLE MUSIC -Top HIPHOP/RAP Albums", "APPLE MUSIC - Top DANCE Albums", "APPLE MUSIC - Top ALTERNATIVE Albums", "Apple Music - Top Songs Vietnam", "Apple Music - Top POP Songs", "Apple - Top Alternative Songs", "Apple Music - Top Dance Songs", "Apple Music - Top Hiphop/Rap Songs", "Vietnam iTunes Top Songs", "Apple Daily Album", "New Release on Apple"],
  TikTok: ["TIKTOK POPULAR", "TIKTOK BREAKOUT", "TIKTOK HOT"],
  Instagram: ["INSTAGRAM"],
  // Round 207 — corrected per the team's own recheck of these tab
  // labels ("most of them is not correct"). Of the old 10:
  //  - 4 renamed (existing rows migrated to the new name, see
  //    add-round207-youtube-chart-renames.sql, so today-vs-yesterday
  //    comparisons and streaks stay continuous across the rename):
  //    VIETNAM TRENDING MUSIC -> Trending Music, Top Videos Daily ->
  //    Daily Top Music Videos, TOP ARTISTS WEEKLY -> Weekly Top Artists,
  //    both PLAYLIST YOUTUBE entries -> PLAYLIST YOUTUBE MUSIC.
  //  - 2 unchanged: Daily Top Songs on Shorts, Weekly Top Music Videos.
  //  - 3 dropped entirely, not renamed into anything (TOP SONGS WEEKLY,
  //    TOP SONGS DAILY, Top Video Trending on YTB) — per explicit
  //    confirmation their existing rows are left in place untouched,
  //    just no longer editable here since there's no tab for them.
  YouTube: ["YOUTUBE CHARTS | Trending Music", "YOUTUBE CHARTS | Daily Top Music Videos", "YOUTUBE CHARTS | Weekly Top Music Videos", "YOUTUBE CHARTS | Weekly Top Artists", "YOUTUBE CHARTS | Daily Top Songs on Shorts", "PLAYLIST YOUTUBE MUSIC | The Hit List", "PLAYLIST YOUTUBE MUSIC | RELEASED"],
  Shazam: ["Shazam Top Songs"],
};
const PLATFORMS = Object.keys(PLATFORM_CHARTS);

// Round 209 — the Input tab's platform picker already shows Zing first
// (it's just the first key in PLATFORM_CHARTS above), but the Report
// tab's digest and Chart Highlight summary both group-sort platforms
// with a plain alphabetical `localeCompare`, which puts "Zing" dead
// last (Z is the last letter) — per explicit request ("make zing goes
// first"), those two now use this instead: Zing always sorts first,
// everything else alphabetical after it.
function platformCompare(a, b) {
  if (a === "Zing" && b !== "Zing") return -1;
  if (b === "Zing" && a !== "Zing") return 1;
  return a.localeCompare(b);
}

// Round 193 — fixed a real timezone bug, per explicit report ("import
// somehow drop the rank column data... should be us wiping the thing
// after every save or at open"). Both of these used to build the date
// string via `new Date().toISOString().slice(0, 10)` — toISOString
// always converts to UTC first. For this team (Vietnam, UTC+7), any
// time between local midnight and ~7am, the UTC date is still
// YESTERDAY's date, so todayStr() silently returned the wrong (earlier)
// day during that ~7-hour window every single day. The Input popup's
// "does today already have rows saved?" check (see ChartEntryPopup
// below) uses this exact string to filter `entries` — when it's wrong,
// today's already-imported rows (real ranks and all) don't match, the
// popup falls through to the round-174 "carry forward prior day, rank
// deliberately blank" branch instead, and the rank column reads empty
// even though the real data is sitting right there in the database.
// Fixed by reading the LOCAL date components directly instead of
// converting through UTC — this reflects whatever calendar day it
// actually is for the person looking at the screen, in their own
// timezone, at any hour.
function localDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function todayStr() { return localDateStr(new Date()); }
function daysAgoStr(n) { const d = new Date(); d.setDate(d.getDate() - n); return localDateStr(d); }
// Round 243 — like daysAgoStr, but shifts from an arbitrary date string
// instead of always from today. Log's section-by-section pagination walks
// backward from wherever its cursor currently is, not from "today", so it
// needs this instead. UTC on purpose (no local-timezone drift creeping in
// as this gets called over and over walking further and further back).
function shiftDateStr(dateStr, deltaDays) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}
const key = (chart, track, artist) => `${chart}|${track}|${artist}`.replace(/\s+/g, "").toLowerCase();

// Round 174 — manual row order (see add-round174-milestone-sort-order.sql).
// null sort_order (every pre-round-174 row, and any row saved before ever
// touching the reorder buttons) sorts after anything that DOES have one —
// existing rows just keep whatever order they came back from Supabase in,
// nothing shuffles unexpectedly the first time this ships.
function sortByOrder(rows) {
  return [...rows].sort((a, b) => {
    const ao = a.sort_order, bo = b.sort_order;
    if (ao == null && bo == null) return 0;
    if (ao == null) return 1;
    if (bo == null) return -1;
    return ao - bo;
  });
}

// Round 174 — the Input popup used to only ever pre-fill from TODAY's own
// already-saved rows (see ChartEntryPopup below); the moment a new day
// starts and nothing's been saved yet, every chart fell back to one blank
// row, meaning every previously-tracked song had to be retyped from
// scratch daily. Per explicit report + the "swipe the number, leave the
// row intact" rule already established for the historical import (round
// 171), this looks at the most recent PRIOR day with any rows for this
// (platform, chart) and hands those back (still ordered by sort_order) so
// the caller can carry the song/artist/DID forward while blanking rank.
function findPriorRows(entries, platform, chart, today) {
  const priorDates = [...new Set(
    entries.filter((e) => e.platform === platform && e.chart === chart && e.entry_date < today).map((e) => e.entry_date)
  )].sort().reverse();
  if (priorDates.length === 0) return null;
  const latestDate = priorDates[0];
  return sortByOrder(entries.filter((e) => e.platform === platform && e.chart === chart && e.entry_date === latestDate));
}

// Round 235 — Input/Report stay OPS-only (the real daily chart-entry work
// and its Telegram digest); AR/Marketing get read-only Log access only
// (see TEAM_WORKSTATION_TYPES's round-235 comment in lib/teamTypes.js).
// dev sees everything, same as every other team-gated page in this app.
// Round 396 — "Implement" added: one-off milestones that aren't on any
// of the fixed Input charts (see ImplementPanel below for the full
// reasoning). Same OPS-only gate as Input/Report — this is active data
// entry, not the read-only history Log gives AR/Marketing.
// Round 437 — "Viral Posts" added, per explicit request. Full-access
// (OPS/dev) gets it alongside everything else; Marketing specifically
// (not AR — the two used to be lumped together as "Log-only") gets it
// plus Log, a step up from AR's still-plain Log-only view. Marketing owns
// this data the same way it owns Cost Marketing (see TEAM_WORKSTATION_TYPES'
// own round-315 comment) — social-post tracking is a Marketing job, not
// an OPS one, so it's deliberately NOT folded into FULL_ACCESS_TABS'
// existing Input/Implement/Report (those stay OPS-only daily chart work).
const FULL_ACCESS_TABS = [["input", "Input"], ["implement", "Implement"], ["viralPosts", "Viral Posts"], ["spotifyVn", "Spotify VN"], ["report", "Report"], ["log", "Log"]];
const MARKETING_TABS = [["viralPosts", "Viral Posts"], ["log", "Log"]];
const LOG_ONLY_TABS = [["log", "Log"]];

// Round 242 — how far back the eager Report/Input load reaches. Report's
// own streak walk (see the `report` useMemo below) only ever needs to look
// back until it hits a gap, so any chart whose current streak is shorter
// than this window computes exactly right; a chart that's been
// uninterrupted for longer than this just reports a streak capped at the
// window instead of its true, longer count — a quiet undercount, not a
// crash, and not a realistic case for how this team's charts move day to
// day. Input's carry-forward (`findPriorRows`) only ever wants the single
// most recent prior date, which is always well inside this window too.
const RECENT_WINDOW_DAYS = 60;

// Round 243 — Log tab's own pagination, replacing round 242's "fetch the
// whole table the first time Log is opened" with real section-by-section
// browsing (see the loadLog-era comment this replaces, further down).
// 30 days per section — at this team's ongoing ~200 rows/day, that's
// roughly a 6,000-row chunk per scroll step, small enough to feel
// instant, big enough that scrolling doesn't trigger a network request
// every few rows.
const LOG_SECTION_DAYS = 30;

export default function MilestoneWorkstation() {
  const { profile } = useAuth();
  const hasFullAccess = seesAllTeams(profile) || anyTeam(profile, isOpsTeam);
  // Round 437 — Marketing gets Viral Posts + Log; everyone else who isn't
  // full-access (AR) stays Log-only, unchanged.
  const isMarketing = hasTeam(profile, "Marketing");
  const tabsForRole = hasFullAccess ? FULL_ACCESS_TABS : isMarketing ? MARKETING_TABS : LOG_ONLY_TABS;
  const [tab, setTab] = useState("input");
  // Once the profile's loaded, a viewer can never land on/stay on a tab
  // their role doesn't have — covers both the initial "input" default
  // above and anyone who had a now-disallowed tab picked up from a stale
  // render. Falls back to that role's own first tab (Log for AR, Viral
  // Posts for Marketing, Input for full access).
  useEffect(() => {
    if (profile && !tabsForRole.some(([k]) => k === tab)) setTab(tabsForRole[0][0]);
  }, [profile, tabsForRole, tab]);
  const [entries, setEntries] = useState([]);
  // Round 458 — §3b: Milestone has no per-release row, so PIC is tracked
  // per log day instead (see lib/DailyPicPanel.js). Needs its own
  // OPS-scoped profiles list, same scoping every other workstation's PIC
  // picker uses.
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  // Round 243 — Log tab's own section-by-section pagination state,
  // replacing round 242's "fetch the whole table the first time Log is
  // opened" (that was already an improvement over the original full fetch
  // on EVERY mount, but still meant one big ~20k+-row pull the first time
  // anyone actually looked at Log — this walks it back 30 days at a time
  // instead). `logEntries` is what's actually revealed/rendered so far;
  // null means "not seeded yet" (distinct from [] — seeded, genuinely
  // empty) so the render below can tell the difference. `logBuffer` holds
  // a section that's been fetched ahead of need but not revealed yet (see
  // prefetchNextLogSection below) — kept separate from logEntries so it
  // doesn't render until the user actually scrolls to it; its own
  // `cursor` field is threaded through directly into the next
  // prefetchNextLogSection call on reveal, so there's no separate
  // "current cursor" state to keep in sync. `logExhausted` flips true once
  // a section fetch comes back empty (reached the oldest row in the
  // table).
  const [logEntries, setLogEntries] = useState(null);
  const [logBuffer, setLogBuffer] = useState(null);
  const [logBufferLoading, setLogBufferLoading] = useState(false);
  const [logExhausted, setLogExhausted] = useState(false);
  // Whether the Log tab's scroll sentinel is currently in view — reported
  // by LogTable's own IntersectionObserver via onLogSentinelChange below.
  // Kept here (not inside LogTable) so the reveal effect can react the
  // instant a prefetch resolves even if the sentinel became visible
  // BEFORE that prefetch finished (the "wait for it, then cycle in" case).
  const [logSentinelVisible, setLogSentinelVisible] = useState(false);
  const [openPlatform, setOpenPlatform] = useState(null);
  // Round 127 — Config → Milestone's admin-editable Highlight thresholds
  // (see lib/milestoneHighlight.js). Starts at the real system's own
  // hardcoded defaults so the Report tab isn't empty/wrong before an
  // admin ever opens Config.
  const [highlightConfig, setHighlightConfig] = useState(DEFAULT_MILESTONE_HIGHLIGHT_CONFIG);
  // Round 238 — fix for "I fixed a chart's URL in Tools but it's still wrong
  // in the workstation." The ChartEntryPopup's inline "🔗 Tool" button (next
  // to the chart tab name) used to read straight from the hardcoded
  // MILESTONE_CHART_LINKS constant, completely bypassing any dev edit saved
  // through the Tool Directory page — that edit only ever changed what
  // app_settings.tool_directory_links held (which the Tool Directory PAGE
  // itself reads via mergeToolDirectory), never the constant this popup was
  // reading. Two different data sources for what should've been one. Now
  // this page fetches+merges the same way ToolsButton.js already does for
  // every other bucket, so both surfaces agree — starts from
  // MILESTONE_CHART_LINKS (nothing changes before this loads) and swaps in
  // the merged, dev-editable map once the fetch resolves.
  const [chartLinks, setChartLinks] = useState(MILESTONE_CHART_LINKS);
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data } = await supabase.from("app_settings").select("value").eq("key", TOOL_DIRECTORY_SETTING_KEY).maybeSingle();
      const merged = mergeToolDirectory(data?.value, MILESTONE_CHART_LINKS);
      const byLabel = {};
      (merged.milestone?.tools || []).forEach((t) => { if (t.url) byLabel[t.label] = t.url; });
      setChartLinks(byLabel);
    })();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    load();
  }, []);

  async function load() {
    setLoading(true);
    // Round 237 fixed the silent-1000-row-cap bug here (see
    // lib/helpers.js's fetchAllRows and DATA_FIXES.md round 59/60/142/150)
    // by paginating a full-table fetch instead of a bare `.select("*")`.
    // That was correct at the time, but round 240's wipe/reinstate put the
    // table's real row count well into five figures (~20.9k historical
    // rows alone, plus ~200/day ongoing) — "slow load is back" after that
    // reimport isn't the cap bug returning, it's this same full-table
    // fetch now genuinely being a lot of data to pull on every mount, for
    // tabs (Report, Input) that only ever look at recent rows anyway.
    //
    // Round 242 — scoped to a rolling RECENT_WINDOW_DAYS window instead of
    // the whole table. Report's streak walk and Input's carry-forward
    // (findPriorRows) are both bounded lookups by nature (see
    // RECENT_WINDOW_DAYS' own comment above) — neither one needed full
    // history, they were just getting it because this was the only fetch
    // in the file. `.order("entry_date", ...)` alone isn't a unique sort
    // for stable `.range()` paging (many rows share a date) — `id` stays
    // as the tiebreaker fetchAllRows' own doc calls for.
    const cutoff = daysAgoStr(RECENT_WINDOW_DAYS);
    const { data } = await fetchAllRows(() =>
      supabase.from("milestone_chart_entries").select("*").gte("entry_date", cutoff).order("entry_date", { ascending: false }).order("id", { ascending: false })
    );
    setEntries(data || []);
    const { data: cfg } = await supabase.from("app_settings").select("value").eq("key", MILESTONE_HIGHLIGHT_SETTING_KEY).maybeSingle();
    setHighlightConfig(parseMilestoneHighlightConfig(cfg?.value));
    // Round 458 — see DailyPicPanel's own comment.
    const { data: profs } = await rosterQuery(supabase).order("name");
    setProfiles(filterProfilesByTeam(profs || [], "OPS"));
    setLoading(false);
  }

  // Round 243 — replaces round 242's loadLog() (one fetch, the WHOLE rest
  // of the table, the first time Log was opened). That was already better
  // than fetching everything on every mount, but still meant paying for
  // ~20k+ rows in one shot the first time anyone actually looked at Log.
  // Real section-by-section pagination instead: `entries` (the rolling
  // RECENT_WINDOW_DAYS window Input/Report already loaded) IS Log's first
  // section — no separate fetch needed to show it — and every section
  // after that is fetched LOG_SECTION_DAYS at a time, read-ahead of what's
  // actually revealed (see prefetchNextLogSection + the reveal effect
  // below), so scrolling to the bottom of what's loaded almost always
  // finds the next chunk already sitting there instead of waiting on a
  // fresh network round trip.
  function seedLog() {
    const cutoff = daysAgoStr(RECENT_WINDOW_DAYS);
    setLogEntries(entries);
    setLogExhausted(false);
    setLogBuffer(null);
    prefetchNextLogSection(cutoff);
  }

  // Fetches the next-older LOG_SECTION_DAYS chunk (the half-open interval
  // [cursor - LOG_SECTION_DAYS, cursor)) into `logBuffer`, WITHOUT
  // revealing it — the reveal effect below is what actually appends it to
  // `logEntries`, once the user scrolls far enough to need it. An empty
  // result means there's nothing older left in the table at all.
  async function prefetchNextLogSection(fromDate) {
    setLogBufferLoading(true);
    const nextLower = shiftDateStr(fromDate, -LOG_SECTION_DAYS);
    const { data } = await fetchAllRows(() =>
      supabase.from("milestone_chart_entries").select("*").gte("entry_date", nextLower).lt("entry_date", fromDate).order("entry_date", { ascending: false }).order("id", { ascending: false })
    );
    setLogBufferLoading(false);
    if (!data || data.length === 0) {
      setLogExhausted(true);
      return;
    }
    setLogBuffer({ data, cursor: nextLower });
  }

  // Seeds Log the first time it's actually needed: a full-access user
  // switches to the Log tab, or a Log-only viewer (AR/Marketing) is on
  // this page at all (their whole reason for being here) — `hasFullAccess`
  // is false for them from the start, so this fires as soon as `profile`
  // resolves. Gated on `!loading` so `entries` (this section's starting
  // data) is actually populated by the time it's used.
  useEffect(() => {
    if (!supabase || !profile || loading) return;
    if ((tab === "log" || !hasFullAccess) && logEntries === null) seedLog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, hasFullAccess, tab, loading, logEntries]);

  // Reveals a buffered section the moment BOTH are true: the sentinel's in
  // view, and a prefetched section is actually sitting in `logBuffer`.
  // Handles both orderings the read-ahead design needs to cover — buffer
  // already ready when the user scrolls down (instant reveal), and user
  // already scrolled down before the buffer finished (this effect re-fires
  // the moment `logBuffer` is set, since `logSentinelVisible` is already
  // true by then). Immediately kicks off the NEXT prefetch on reveal, so
  // there's always at most one section's worth of scrolling before the
  // next wait, never more.
  useEffect(() => {
    if (!logSentinelVisible || logExhausted || !logBuffer) return;
    setLogEntries((prev) => [...(prev || []), ...logBuffer.data]);
    const nextCursor = logBuffer.cursor;
    setLogBuffer(null);
    prefetchNextLogSection(nextCursor);
  }, [logSentinelVisible, logBuffer, logExhausted]);

  const onLogSentinelChange = useCallback((visible) => setLogSentinelVisible(visible), []);

  // Round 243 — a save only ever touches TODAY's rows. Those always fall
  // inside the rolling `entries` window, so refreshing `entries` (via
  // load()) keeps Report/Input correct on its own. If Log has already
  // been seeded this visit, its own revealed set is now stale by exactly
  // that same "today" slice — re-sync just that slice (everything with
  // entry_date >= the RECENT_WINDOW_DAYS cutoff) from the freshly reloaded
  // `entries`, keeping every older, already-paginated-in section
  // untouched. Cheap (same ~60-day cost as load() itself) instead of
  // round 242's approach of re-fetching Log's entire accumulated history
  // on every save.
  useEffect(() => {
    if (logEntries === null) return;
    const cutoff = daysAgoStr(RECENT_WINDOW_DAYS);
    setLogEntries((prev) => [...entries, ...prev.filter((e) => e.entry_date < cutoff)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  function refreshAfterSave() {
    load();
  }

  async function saveRows(platform, chart, rows) {
    const payload = rows
      // Round 202 — was `.filter((r) => r.track_title?.trim())`, which
      // required EVERY row on EVERY chart to have a Song filled in. That's
      // fine for song charts, but an artist-ranking chart (e.g. Spotify's
      // "WEEKLY TOP ARTIST"/"DAILY TOP ARTIST", YouTube's "TOP ARTISTS
      // WEEKLY") has no song at all — the user only fills in Artist and
      // leaves Song blank, since there's nothing to put there. Every row on
      // those charts was silently dropped by this filter, so `payload`
      // ended up empty even though the user genuinely typed data in — and
      // since the delete below runs unconditionally BEFORE the
      // `payload.length === 0` check, that emptied payload meant today's
      // real rows got deleted with nothing to reinsert: "click save just
      // throws everything away," exactly as reported for the Weekly Artist
      // tab. Now a row counts as real if EITHER Song or Artist is filled.
      .filter((r) => r.track_title?.trim() || r.artist?.trim())
      .map((r, i) => {
        const parsedRank = parseInt(r.rank, 10);
        return {
          chart, platform, entry_date: todayStr(),
          // Round 127 — artist stays "" (not null) for entries with no
          // artist typed, matching the codebase's established fix for this
          // exact class of bug (see MUSHED_BRAND_CATEGORIES in
          // app/booking/page.js): NULL is never equal to NULL in a unique
          // constraint, so an artist column that could be null let every
          // artist-less save silently create a NEW duplicate row instead of
          // upserting onto the existing one — found while importing the
          // real system's historical log (see add-round127-milestone-
          // artist-notnull.sql), not something visible from this file
          // alone since every read path already tolerates "" the same as
          // null (r.artist || "—").
          // track_title stays "" (not left undefined) for artist-only
          // charts — the column is NOT NULL but has no default, unlike
          // artist, so an explicit "" is required rather than relying on
          // the DB to fill it in.
          track_title: r.track_title?.trim() || "", artist: r.artist?.trim() || "",
          // Round 193 — a blank/unparseable rank used to become a real
          // `0` here (`parseInt(...) || 0`); kept as `null` now and
          // filtered out below instead, so a row with no rank typed in
          // is simply left out of what gets (re)written rather than
          // recorded as rank 0.
          rank: Number.isFinite(parsedRank) ? parsedRank : null, did: r.did?.trim() || null,
          // Round 174 — persists this row's position in the popup's own
          // list (see sortByOrder above) — index is taken AFTER the
          // blank-title filter above, so it's always a clean 0..N-1 over
          // just the rows that actually saved. Every save writes this
          // (not just ones that touched the reorder buttons), so a row
          // naturally picks up a real value the next time it's touched.
          sort_order: i,
        };
      })
      .filter((r) => r.rank != null);

    // Round 194 — full replace instead of merge-upsert, per explicit
    // request/confirmation ("usually only 1-2 people but they do not
    // overlap doing it on the same platform"). A plain upsert (the old
    // behavior) only ever created/updated rows present in the popup's
    // current list — a row REMOVED from the popup (a wrong entry the
    // user deleted) stayed sitting in the database forever, since
    // nothing ever told it to go away. Since this team never has two
    // people editing the same chart at once, it's safe to treat
    // "what's in the popup right now" as the full, authoritative set of
    // today's rows for this chart: clear everything already saved for
    // (platform, chart, today), then write back exactly what's here —
    // an intentionally blank/removed row now actually disappears
    // instead of lingering with stale data.
    //
    // Not fully atomic (two separate requests, not one DB transaction):
    // if the delete succeeds but the insert below fails (e.g. a network
    // drop), today's rows for this chart are gone until the next
    // successful save. The error is surfaced (not swallowed) specifically
    // so a failed save is obvious and worth retrying rather than assumed
    // to have silently kept the old data.
    const { error: deleteError } = await supabase
      .from("milestone_chart_entries")
      .delete()
      .eq("platform", platform)
      .eq("chart", chart)
      .eq("entry_date", todayStr());
    if (deleteError) {
      alert(`Failed to clear old rows for ${chart}: ${deleteError.message}`);
      throw deleteError;
    }
    if (payload.length === 0) {
      // Every row was blank/deleted — today's rows for this chart are
      // now intentionally empty. Still reload so the UI reflects that.
      refreshAfterSave();
      return;
    }
    // Round 182 — de-dupe on the exact same natural key the upsert itself
    // conflicts on (chart/track_title/artist/entry_date — platform is
    // fixed per call already), keeping the LAST occurrence. Two rows in
    // one popup save sharing that key (e.g. a song typed in twice, or
    // left over from a carry-forward that wasn't cleaned up) used to make
    // Postgres itself reject the whole batch — "ON CONFLICT DO UPDATE
    // command cannot affect row a second time" — and this call had no
    // error handling at all, so that failure was completely silent: the
    // popup called load() right after regardless, which then reflected
    // NONE of this chart's just-typed rows, reading exactly like they'd
    // been deleted.
    const seen = new Map();
    payload.forEach((row) => seen.set(`${row.track_title}␟${row.artist}`, row));
    const deduped = [...seen.values()];
    // Still upserts (not a plain insert) even after the delete above —
    // a defensive no-op in the normal case, but a safety net rather than
    // a hard failure if anything else (a concurrent import script, say)
    // wrote a matching row in the moment between the delete and here.
    const { error } = await supabase.from("milestone_chart_entries").upsert(deduped, { onConflict: "chart,track_title,artist,entry_date" });
    if (error) {
      // Round 182 — surface a failed save instead of silently reloading
      // as if it had worked; the caller (ChartEntryPopup's handleSaveAll)
      // still awaits this, so throwing here stops it from moving on to
      // the next chart or closing the popup on a failed write.
      alert(`Failed to save ${chart}: ${error.message}`);
      throw error;
    }
    refreshAfterSave();
  }

  // Round 127 — rewritten to match the REAL system's refreshDashboard()
  // Apps Script function (the team sent its source directly), not just
  // v1's spec-approximation the way this used to be built. Still
  // computed client-side over the fetched history rather than as a SQL
  // view — same idiom as before, just a truer algorithm:
  //   - IN: never appeared on this chart before today.
  //   - RETURN: appeared before (any earlier date), but not yesterday.
  //   - REMAIN: appeared yesterday too.
  //   - streak: resets to 1 on IN/RETURN, +1 on REMAIN (based on the
  //     longest run of consecutive days ending yesterday, same "walk
  //     backward from yesterday" approach the streak already used).
  //   - rankChange: only meaningful for REMAIN (both today's and
  //     yesterday's rank are known) — {dir:"up"|"down"|"same", amount}.
  //     "up" = climbed (rank NUMBER went down, e.g. #12 -> #7).
  //   - dayIn: the date this streak run started (entry_date minus
  //     streak-1 days) — matches the real report's "Day in" column.
  const report = useMemo(() => {
    const today = todayStr(), yesterday = daysAgoStr(1);
    const todayRowsRaw = entries.filter((e) => e.entry_date === today);
    const yesterdayRows = entries.filter((e) => e.entry_date === yesterday);
    const yesterdayRankByKey = new Map();
    yesterdayRows.forEach((r) => yesterdayRankByKey.set(key(r.chart, r.track_title, r.artist), r.rank));

    function streakEndingYesterday(k) {
      const all = entries.filter((r) => key(r.chart, r.track_title, r.artist) === k && r.entry_date < today).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
      let streak = 0, checkDate = yesterday;
      for (const r of all) {
        if (r.entry_date === checkDate) {
          streak++;
          const d = new Date(checkDate); d.setDate(d.getDate() - 1);
          checkDate = d.toISOString().slice(0, 10);
        } else break;
      }
      return streak;
    }

    const todayRows = todayRowsRaw.map((r) => {
      const k = key(r.chart, r.track_title, r.artist);
      const inYesterday = yesterdayRankByKey.has(k);
      let status;
      if (inYesterday) status = "REMAIN";
      else {
        const everAppearedBefore = entries.some((x) => key(x.chart, x.track_title, x.artist) === k && x.entry_date < today);
        status = everAppearedBefore ? "RETURN" : "IN";
      }
      const streak = inYesterday ? streakEndingYesterday(k) + 1 : 1;

      let rankChange = null;
      if (inYesterday) {
        const diff = yesterdayRankByKey.get(k) - r.rank; // positive = climbed (lower rank number)
        rankChange = diff > 0 ? { dir: "up", amount: diff } : diff < 0 ? { dir: "down", amount: Math.abs(diff) } : { dir: "same", amount: 0 };
      }

      const dayInDate = new Date(r.entry_date);
      dayInDate.setDate(dayInDate.getDate() - (streak - 1));

      return { ...r, status, streak, rankChange, dayIn: dayInDate.toISOString().slice(0, 10) };
    });

    // OUT — kept as an additive, useful view of what fell off since
    // yesterday. The real refreshDashboard() doesn't write these to its
    // own output sheet, but the workflow's earlier draft already showed
    // them and the team's never asked to drop it.
    const todayKeys = new Set(todayRowsRaw.map((r) => key(r.chart, r.track_title, r.artist)));
    // Round 220 — same "highest rank first" rule as the Report digest
    // (round 215), extended here per explicit follow-up request ("check
    // if we have the highest rank in the highlight, filter, and all
    // that") — the Fell-off list is the one other place on this same
    // Report panel that was still showing raw fetch order.
    const outRows = yesterdayRows
      .filter((r) => !todayKeys.has(key(r.chart, r.track_title, r.artist)))
      .map((r) => ({ ...r, status: "OUT", streak: streakEndingYesterday(key(r.chart, r.track_title, r.artist)) + 1, rankChange: null, dayIn: null, entry_date: yesterday }))
      .sort((a, b) => a.rank - b.rank);

    return { today, yesterday, todayRows, outRows };
  }, [entries]);

  // Round 127 — the "Highlight" rule set (see lib/milestoneHighlight.js),
  // computed straight from report.todayRows using the admin-editable
  // thresholds. Round 192 — simplified to 3 rules per explicit request:
  // it's IN, it's RETURN, or (while REMAIN) it's either climbing and now
  // at or better than climbToRankHighlight, OR its rank — regardless of
  // movement — is at or better than topRankAlwaysHighlight. That last
  // condition subsumes the old separate "held #1" rule, so there's no
  // longer a 4th case to track.
  const highlight = useMemo(() => {
    const isRemainHighlighted = (r) =>
      r.status === "REMAIN" &&
      ((r.rankChange?.dir === "up" && r.rank <= highlightConfig.climbToRankHighlight) || r.rank <= highlightConfig.topRankAlwaysHighlight);

    const isHighlighted = (r) => r.status === "IN" || r.status === "RETURN" || isRemainHighlighted(r);

    // Round 220 — same "highest rank first" rule as the Report digest
    // (round 215: plain ascending numeric sort — #1 above #2 above #12)
    // applied to all 3 Highlight lists too, per explicit follow-up
    // request. These lists span multiple charts/platforms at once (not
    // grouped like the Report digest), so "highest rank" here just means
    // the numerically best rank sits first regardless of which chart it
    // came from — same reading of "highest rank" as everywhere else on
    // this page.
    const inRows = report.todayRows.filter((r) => r.status === "IN").sort((a, b) => a.rank - b.rank);
    const returnRows = report.todayRows.filter((r) => r.status === "RETURN").sort((a, b) => a.rank - b.rank);
    const topRows = report.todayRows.filter(isRemainHighlighted).sort((a, b) => a.rank - b.rank);

    // Chart Highlight summary — per platform, every chart currently
    // charting more than highlightConfig.minChartCount entries, excluding
    // highlightConfig.excludedCharts.
    const countByPlatformChart = new Map(); // platform -> chart -> count
    report.todayRows.forEach((r) => {
      if (highlightConfig.excludedCharts.includes(r.chart)) return;
      const platform = r.platform || "—";
      if (!countByPlatformChart.has(platform)) countByPlatformChart.set(platform, new Map());
      const m = countByPlatformChart.get(platform);
      m.set(r.chart, (m.get(r.chart) || 0) + 1);
    });
    const chartSummary = [];
    for (const [platform, chartCounts] of countByPlatformChart) {
      const charts = [...chartCounts.entries()].filter(([, count]) => count > highlightConfig.minChartCount).sort((a, b) => b[1] - a[1]);
      if (charts.length > 0) chartSummary.push({ platform, charts });
    }
    chartSummary.sort((a, b) => platformCompare(a.platform, b.platform));

    return { inRows, returnRows, topRows, chartSummary, isHighlighted };
  }, [report, highlightConfig]);

  // Digest grouping for the Report panel — every today row grouped by
  // (platform, chart), matching the real report's numbered
  // "N. Platform | Chart -- filled/depth --" sections.
  // Round 458 — distinct log days this page already has entries for,
  // newest first, today always included even with zero entries logged
  // yet (so today's PIC picker always shows up) — feeds DailyPicPanel.
  const inputLogDates = useMemo(() => {
    const set = new Set(entries.map((e) => e.entry_date));
    set.add(todayStr());
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [entries]);

  const digest = useMemo(() => {
    const groups = new Map(); // `${platform}||${chart}` -> rows
    report.todayRows.forEach((r) => {
      const gk = `${r.platform || "—"}||${r.chart}`;
      if (!groups.has(gk)) groups.set(gk, { platform: r.platform || "—", chart: r.chart, rows: [] });
      groups.get(gk).rows.push(r);
    });
    // Round 215 — per explicit request, each chart's rows now auto-sort
    // highest rank first (smaller rank number = higher, so plain
    // ascending numeric sort — #1 above #2 above #12, etc.) instead of
    // whatever order they happened to be imported/entered in.
    groups.forEach((g) => g.rows.sort((a, b) => a.rank - b.rank));
    return [...groups.values()].sort((a, b) => platformCompare(a.platform, b.platform) || a.chart.localeCompare(b.chart));
  }, [report]);

  // Round 243 — shared between both places Log renders (full-access user's
  // Log tab, and the Log-only viewer's whole page) so the prop list isn't
  // duplicated twice and doesn't drift between the two call sites.
  const logTableEl =
    logEntries === null ? (
      <LoadingSkeleton />
    ) : (
      <LogTable
        entries={logEntries}
        hasMore={!logExhausted}
        loadingMore={logSentinelVisible && logBufferLoading && !logExhausted}
        onSentinelChange={onLogSentinelChange}
      />
    );

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 1400 }}>
          <TypeSwitcher kind="workstation" current="milestone" />
          <div className={styles.eyebrow}>// Workstation</div>
          <h1 className={styles.title} style={{ marginBottom: 16 }}>Milestone</h1>

          <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
            {tabsForRole.map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} className={`${styles.tabBtn} ${tab === k ? styles.tabBtnActive : ""}`} style={{ border: tab === k ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: tab === k ? "rgba(255,107,26,0.1)" : "transparent" }}>
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingSkeleton />
          ) : tab === "input" && hasFullAccess ? (
            <>
            <DailyPicPanel styles={styles} workstation="milestone_input" dates={inputLogDates} defaultEmail="hie.tran@vieent.vn" profiles={profiles} label="Today's Log" />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  onClick={() => setOpenPlatform(p)}
                  style={{ width: 110, height: 80, border: "1px solid var(--border-strong)", borderRadius: 10, background: "var(--bg-card)", color: "var(--text)", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
                >
                  {p}
                </button>
              ))}
            </div>
            </>
          ) : tab === "implement" && hasFullAccess ? (
            <ImplementPanel styles={styles} onSaved={refreshAfterSave} />
          ) : tab === "viralPosts" && (hasFullAccess || isMarketing) ? (
            <ViralPostsPanel styles={styles} profiles={profiles} />
          ) : tab === "spotifyVn" && hasFullAccess ? (
            <KworbVnPanel styles={styles} />
          ) : tab === "report" && hasFullAccess ? (
            <ReportAndHighlight digest={digest} highlight={highlight} report={report} highlightConfig={highlightConfig} />
          ) : (
            // tab === "log" (or a tab this role isn't allowed on — the
            // tabsForRole effect above will already be steering `tab` back
            // to something valid; this is just what's on screen for the
            // one render before that effect catches up).
            logTableEl
          )}
        </div>
      </div>

      {openPlatform && (
        <ChartEntryPopup platform={openPlatform} onClose={() => setOpenPlatform(null)} onSave={saveRows} entries={entries} chartLinks={chartLinks} />
      )}
    </AppShell>
  );
}

const TAG_COLOR = { IN: "var(--success-fg)", REMAIN: "#5cb3ff", RETURN: "#ffca4d", OUT: "var(--error-fg)" };

function RankChangeArrow({ rankChange }) {
  if (!rankChange || rankChange.dir === "same") return <span style={{ color: "var(--text-faint)" }}>0</span>;
  return rankChange.dir === "up"
    ? <span style={{ color: "var(--success-fg)" }}>↑{rankChange.amount}</span>
    : <span style={{ color: "var(--error-fg)" }}>↓{rankChange.amount}</span>;
}

function SongLine({ r, showChart }) {
  return (
    <div style={{ fontSize: 11, color: "var(--text-muted)", padding: "3px 0", display: "flex", flexWrap: "wrap", gap: 6, alignItems: "baseline" }}>
      <span style={{ fontWeight: 700, color: "var(--text)" }}>#{r.rank}</span>
      {/* Round 192 — relabeled to "Platform | Chart" per explicit
          request, so a chart name shown outside its own group header
          (Fell-off, and previously the Highlight panel) is unambiguous
          even though the underlying value is the CHART_MAP-canonicalized
          name, not whatever raw label the sheet happened to use. */}
      {showChart && <span style={{ color: "#ff9d5c" }}>{r.platform} | {r.chart} |</span>}
      <span>{r.track_title}{r.artist ? ` - ${r.artist}` : ""}</span>
      {r.dayIn && <span style={{ color: "var(--text-faint)" }}>{fmtDate(r.dayIn)}</span>}
      {r.rankChange && <RankChangeArrow rankChange={r.rankChange} />}
      <span style={{ color: TAG_COLOR[r.status], fontWeight: 700 }}>{r.status}</span>
    </div>
  );
}

// Round 192 — compact per-row line for the Highlight panel specifically
// (IN / RETURN / Top rows), split out from SongLine per explicit
// request: "yes do that, but keep the arrow, since highlight is each
// day already" — the Highlight panel doesn't need SongLine's date or
// status tag (each Highlight section's own title already says the
// status; the date matters for the full Report digest, not for a
// same-day highlight), but the rank-change arrow stays since it's the
// whole point of the "Thăng Hạng" section.
function HighlightLine({ r }) {
  return (
    <div style={{ fontSize: 11, color: "var(--text-muted)", padding: "3px 0", display: "flex", flexWrap: "wrap", gap: 6, alignItems: "baseline" }}>
      <span style={{ fontWeight: 700, color: "var(--text)" }}>#{r.rank}</span>
      <span style={{ color: "#ff9d5c" }}>{r.platform} | {r.chart} |</span>
      <span>{r.track_title}{r.artist ? ` - ${r.artist}` : ""}</span>
      {r.rankChange && <RankChangeArrow rankChange={r.rankChange} />}
    </div>
  );
}

// Round 204 — plain-text version of one SongLine, for the "Copy for
// Telegram" button below. SongLine itself renders rank/song-artist/date/
// status as separate flex spans that wrap onto their own visual line
// once the panel gets narrow — fine on screen, but per explicit report
// ("tab here somehow show line break in telegram text box"), copying
// that on-screen text (the only way to get it into Telegram before this
// button existed) copied each wrapped line as its own line in the
// clipboard, turning one song into 4 separate lines once pasted. This
// builds the same fields as one deliberate string instead, so the
// button's output can never pick up stray wrapping.
// Round 208 — per explicit follow-up ("make the copied text also have
// a line break to separate the platform, and chart"), the Fell-off
// section's "Platform | Chart |" prefix (only place songLineText ever
// sets showChart) now sits on its own line above the song details
// instead of jammed onto the front of the same line.
function songLineText(r, showChart) {
  const songDetails = `#${r.rank} ${r.track_title}${r.artist ? ` - ${r.artist}` : ""} — ${fmtDate(r.dayIn || r.entry_date)} — ${r.status}`;
  return showChart ? `${r.platform} | ${r.chart}\n${songDetails}` : songDetails;
}

// Round 204 — builds the whole day's digest as one plain-text block,
// same order/grouping as the on-screen Report panel (digest groups, then
// the Fell-off section if there is one). Header line matches the format
// already used when sending these by hand ("Em gửi BXH hnay d.m.yyyy").
// Round 271 — a blank line between each chart block, and 2 blank lines
// between platforms, per explicit request ("put a linebreak between each
// chart, and 2 line break between platforms"). digest is already sorted
// platform-then-chart (see the `digest` useMemo below, platformCompare
// then chart name), so consecutive same-platform groups are always
// adjacent — comparing each group's platform to the previous one is
// enough to tell "new chart, same platform" from "new platform" without
// re-sorting or grouping again here. Same separator helper reused for
// the Fell-off list, where each row carries its own platform|chart
// header (there's no group to key off, so the row IS the chart unit).
function pushChartSeparator(lines, samePlatform) {
  if (samePlatform) lines.push("");
  else lines.push("", "");
}

function buildReportText(digest, report, highlightConfig) {
  // Reuses fmtDate (same "YYYY-MM-DD" -> locale date-string conversion
  // already used everywhere else in this file, e.g. the on-screen "Report
  // — {fmtDate(report.today)}" heading) rather than a second, separate
  // `new Date(...)` parse — keeps this in exact sync with what's already
  // shown on screen instead of risking a different date under a different
  // parsing path. Only reformats fmtDate's "27/8/2026" to the dotted
  // "27.8.2026" the team already writes by hand ("hnay 27.8.2026").
  const lines = [`Em gửi BXH hnay ${fmtDate(report.today).replace(/\//g, ".")}`];
  let prevPlatform = null;
  digest.forEach((g, i) => {
    if (i > 0) pushChartSeparator(lines, g.platform === prevPlatform);
    lines.push(`${i + 1}. ${g.platform} | ${g.chart} — ${g.rows.length}/${highlightConfig.chartDepth}`);
    g.rows.forEach((r) => lines.push(songLineText(r, false)));
    prevPlatform = g.platform;
  });
  if (report.outRows.length > 0) {
    lines.push(`Fell off since ${fmtDate(report.yesterday)}`);
    let prevOutPlatform = null;
    report.outRows.forEach((r, i) => {
      if (i > 0) pushChartSeparator(lines, r.platform === prevOutPlatform);
      lines.push(songLineText(r, true));
      prevOutPlatform = r.platform;
    });
  }
  return lines.join("\n");
}

// Round 205 — same fix as songLineText/buildReportText above, applied to
// the Highlight panel per explicit request ("same button for highlight
// table, no change, just different content"). Plain-text version of one
// HighlightLine (rank, platform|chart, title-artist, rank-change arrow —
// no date/status, matching what HighlightLine actually shows on screen).
function rankChangeText(rankChange) {
  if (!rankChange || rankChange.dir === "same") return "0";
  return rankChange.dir === "up" ? `↑${rankChange.amount}` : `↓${rankChange.amount}`;
}
// Round 208 — same line-break-before-song-details treatment as
// songLineText above, applied here too since every HighlightLine always
// shows its platform|chart (there's no non-showChart variant on this
// side).
function highlightLineText(r) {
  return `${r.platform} | ${r.chart}\n#${r.rank} ${r.track_title}${r.artist ? ` - ${r.artist}` : ""} ${rankChangeText(r.rankChange)}`;
}

// Round 205 — builds the whole Highlight panel as one plain-text block,
// same sections/order as on screen: the 3 HighlightSections (skipped if
// empty, same as their on-screen counterparts), then the Chart Highlight
// summary if there is one.
// Round 271 — same spacing request as buildReportText above, applied
// here too: a blank line between each chart, 2 between platforms. Each
// HighlightLine row already carries its own platform|chart header (no
// grouped block the way the Report digest has), so the row itself is the
// chart unit here. Chart Highlight's charts ARE already grouped under a
// platform heading, so the same rule reads as "blank line between charts
// under one platform, 2 blank lines before the next platform's heading."
function buildHighlightText(highlight, highlightConfig) {
  const lines = [];
  const section = (title, rows) => {
    if (rows.length === 0) return;
    lines.push(title);
    let prevPlatform = null;
    rows.forEach((r, i) => {
      if (i > 0) pushChartSeparator(lines, r.platform === prevPlatform);
      lines.push(highlightLineText(r));
      prevPlatform = r.platform;
    });
  };
  section("Bắt Đầu Vào Chart", highlight.inRows);
  section("Quay Lại Chart", highlight.returnRows);
  section(`Thăng Hạng (lên top ${highlightConfig.climbToRankHighlight}) / Top ${highlightConfig.topRankAlwaysHighlight}`, highlight.topRows);
  if (highlight.chartSummary.length > 0) {
    lines.push("Chart Highlight");
    highlight.chartSummary.forEach(({ platform, charts }, pi) => {
      if (pi > 0) lines.push("", "");
      lines.push(platform);
      charts.forEach(([chart, count], ci) => {
        if (ci > 0) lines.push("");
        lines.push(`${chart} — ${count}/${highlightConfig.chartDepth}`);
      });
    });
  }
  return lines.join("\n");
}

// Round 244 — Log tab's own "Copy" button, same idea as the Report/
// Highlight panels' "Copy for Telegram" above (plain deliberate text
// instead of copying on-screen content, which would pick up stray line
// wraps — see songLineText's own round-204 comment on why that matters)
// applied to a Log search result instead of the daily digest. Only
// offered once a filter's narrowed the log to `displayRows`'s collapsed
// "best rank per chart" view (see LogTable's own round-225 comment) —
// that's the "here's what I found, let me paste it somewhere" moment
// this is for, not the raw unfiltered browse. Log rows don't carry
// rankChange/dayIn the way Report's processed rows do, so this borrows
// highlightLineText's shape (platform|chart line, then rank/title/
// artist) and adds the date that rank was achieved, since that's the
// one piece of context a Log search result actually needs that a same-
// day Highlight line doesn't.
function logLineText(r) {
  return `${r.platform} | ${r.chart}\n#${r.rank} ${r.track_title}${r.artist ? ` - ${r.artist}` : ""} — ${fmtDate(r.entry_date)}`;
}
function buildLogNoteText(displayRows) {
  return displayRows.map(logLineText).join("\n");
}

// Round 127 — the Report tab, rebuilt to match the real system's "report"
// + "Highlight" sheets side by side, per explicit request ("showing side
// by side for comparison is preferred"). Left = the full digest (every
// today row, grouped by platform/chart, numbered — same shape as the
// real report!A:I sheet). Right = Highlight (the config-driven
// IN/climbed/RETURN sections plus the per-platform Chart Highlight
// summary — same shape as the real Highlight sheet's O4 TEXTJOIN digest).
function ReportAndHighlight({ digest, highlight, report, highlightConfig }) {
  const isMobile = useIsMobile();
  // Round 204 — brief "Copied!" confirmation on the button itself so a
  // click gives visible feedback without a popup/alert interrupting the
  // flow of copy → switch to Telegram → paste.
  const [copied, setCopied] = useState(false);
  function handleCopyReport() {
    navigator.clipboard?.writeText(buildReportText(digest, report, highlightConfig)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  // Round 205 — separate copied/handler pair for the Highlight panel
  // (its own button, own text builder) — kept independent of the Report
  // panel's so each button's "Copied!" only shows on the button actually
  // clicked, not both at once.
  const [copiedHighlight, setCopiedHighlight] = useState(false);
  function handleCopyHighlight() {
    navigator.clipboard?.writeText(buildHighlightText(highlight, highlightConfig)).then(() => {
      setCopiedHighlight(true);
      setTimeout(() => setCopiedHighlight(false), 1500);
    });
  }
  if (report.todayRows.length === 0) {
    return <div className={styles.emptyState}>No entries for today ({fmtDate(report.today)}) yet — use the Input tab.</div>;
  }
  return (
    <div style={{ display: "flex", gap: 16, flexDirection: isMobile ? "column" : "row", alignItems: "flex-start" }}>
      {/* Report — full digest */}
      <div style={{ flex: 1, minWidth: 0, width: isMobile ? "100%" : undefined, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#ff6b1a", textTransform: "uppercase" }}>Report — {fmtDate(report.today)}</div>
          <button className={styles.btnSmall} onClick={handleCopyReport}>{copied ? "Copied!" : "Copy for Telegram"}</button>
        </div>
        {digest.map((g, i) => (
          <div key={`${g.platform}||${g.chart}`} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>
              {i + 1}. {g.platform} | {g.chart} — {g.rows.length}/{highlightConfig.chartDepth}
            </div>
            {g.rows.map((r) => <SongLine key={r.id} r={r} />)}
          </div>
        ))}
        {report.outRows.length > 0 && (
          <div style={{ marginTop: 14, borderTop: "1px dashed var(--border-strong)", paddingTop: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 4, textTransform: "uppercase" }}>
              Fell off since {fmtDate(report.yesterday)}
            </div>
            {report.outRows.map((r) => <SongLine key={r.id} r={r} showChart />)}
          </div>
        )}
      </div>

      {/* Highlight */}
      <div style={{ flex: 1, minWidth: 0, width: isMobile ? "100%" : undefined, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#ff6b1a", textTransform: "uppercase" }}>Highlight</div>
          <button className={styles.btnSmall} onClick={handleCopyHighlight}>{copiedHighlight ? "Copied!" : "Copy for Telegram"}</button>
        </div>

        <HighlightSection title="Bắt Đầu Vào Chart" rows={highlight.inRows} />
        <HighlightSection title="Quay Lại Chart" rows={highlight.returnRows} />
        <HighlightSection title={`Thăng Hạng (lên top ${highlightConfig.climbToRankHighlight}) / Top ${highlightConfig.topRankAlwaysHighlight}`} rows={highlight.topRows} />

        {highlight.chartSummary.length > 0 && (
          <div style={{ marginTop: 14, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 6, textTransform: "uppercase" }}>Chart Highlight</div>
            {highlight.chartSummary.map(({ platform, charts }) => (
              <div key={platform} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#ff9d5c", marginBottom: 2 }}>{platform}</div>
                {charts.map(([chart, count]) => (
                  <div key={chart} style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {chart} — {count}/{highlightConfig.chartDepth}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HighlightSection({ title, rows }) {
  if (rows.length === 0) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text)", marginBottom: 4, textTransform: "uppercase" }}>{title}</div>
      {rows.map((r) => <HighlightLine key={r.id} r={r} />)}
    </div>
  );
}

function LogTable({ entries, hasMore, loadingMore, onSentinelChange }) {
  const [artistFilter, setArtistFilter] = useState("");
  const [songFilter, setSongFilter] = useState("");
  const hasFilter = !!(artistFilter.trim() || songFilter.trim());

  // Round 243 — a filter used to only ever narrow whatever's currently
  // been paginated into `entries` (the browsing set — see the parent's
  // seedLog/prefetchNextLogSection above), which meant searching for
  // something older than wherever the user happened to have scrolled to
  // would silently come back "no results" even though it's really in the
  // table. This fires a real server-side query (debounced, `.ilike()` on
  // whichever field(s) are filled in) scanning the WHOLE table the moment
  // a filter's typed, so a match is found no matter how far back it is —
  // its cost is bounded by how many rows actually match, not by how far
  // the person happened to have scrolled. `entries` (whatever's already
  // loaded/revealed from browsing) is used as an instant, zero-latency
  // preview while that resolves — same client-filter logic this used to
  // be the ONLY mechanism for — then swapped for the authoritative server
  // result the moment it lands. `searchTokenRef` guards against a stale
  // response landing after a NEWER filter has already superseded it (e.g.
  // typing fast) — only the most recently fired query is ever applied.
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchTokenRef = useRef(0);
  // Round 437 — same search, second table. When the artist/song filter is
  // active, also pull matching milestone_viral_posts rows (same ilike-
  // on-artist/track_title idiom as the chart-entries query right above,
  // same debounce/staleness guard via searchTokenRef) and collapse them
  // to one row per url (bestPerUrl — highest views) for display below the
  // main results, per explicit request ("show all the url for each url in
  // one line but each time they update with new (higher number per url)
  // use that").
  const [viralPostResults, setViralPostResults] = useState(null);

  useEffect(() => {
    if (!hasFilter || !supabase) {
      setSearchResults(null);
      setViralPostResults(null);
      setSearching(false);
      return;
    }
    const token = ++searchTokenRef.current;
    setSearching(true);
    setSearchResults(null);
    setViralPostResults(null);
    const artist = artistFilter.trim();
    const song = songFilter.trim();
    const handle = setTimeout(async () => {
      const [{ data }, { data: viralData }] = await Promise.all([
        fetchAllRows(() => {
          let q = supabase.from("milestone_chart_entries").select("*");
          if (artist) q = q.ilike("artist", `%${artist}%`);
          if (song) q = q.ilike("track_title", `%${song}%`);
          return q.order("entry_date", { ascending: false }).order("id", { ascending: false });
        }),
        fetchAllRows(() => {
          let q = supabase.from("milestone_viral_posts").select("*");
          if (artist) q = q.ilike("artist", `%${artist}%`);
          if (song) q = q.ilike("track_title", `%${song}%`);
          return q.order("created_at", { ascending: false });
        }),
      ]);
      if (searchTokenRef.current !== token) return; // superseded by a newer filter — drop this stale response
      setSearchResults(data || []);
      setViralPostResults(bestPerUrl(viralData || []));
      setSearching(false);
    }, 300);
    return () => clearTimeout(handle);
  }, [artistFilter, songFilter, hasFilter]);

  // Round 221 — corrected per explicit follow-up: round 220 kept date as
  // the primary sort (newest first) and only used rank to break ties on
  // the exact same date, which in practice meant this filter showed the
  // LATEST entry first, not the best one — not what "highest rank
  // first" was actually asking for. Rank ascending is the primary sort
  // for the FILTERED/collapsed "best ever" view below (the whole point of
  // typing an artist/song filter here is usually "what's the best this
  // has ever charted") — see round 236's note on the unfiltered browsing
  // sort, which is deliberately different.
  const filtered = useMemo(() => {
    if (!hasFilter) return entries;
    if (searchResults !== null) return searchResults; // authoritative, full-history match
    return entries.filter((e) =>
      (!artistFilter || (e.artist || "").toLowerCase().includes(artistFilter.toLowerCase())) &&
      (!songFilter || (e.track_title || "").toLowerCase().includes(songFilter.toLowerCase()))
    );
  }, [entries, hasFilter, searchResults, artistFilter, songFilter]);

  // Round 225 — per explicit request/follow-up ("the log tab still show
  // everything, just when filter does this apply"): browsing the FULL,
  // unfiltered log is untouched — every dated entry, nothing collapsed.
  // The moment a filter narrows this to a specific artist/song, collapse
  // to one row per chart — its best-ever rank — instead of every date it
  // was logged on that chart, matching the same rule now applied to the
  // Performance report's Milestones table (see lib/PerformanceReport.js).
  const displayRows = useMemo(() => {
    if (!hasFilter) {
      // Round 236 — per explicit request, plain unfiltered browsing now
      // sorts by entry date (newest first), not by rank — rank as the
      // primary sort made sense for "what's the best ever" (the filtered
      // view below, untouched here), but not for "browse the log", where
      // date is what someone scanning day-to-day activity actually wants
      // first. Rank is still the tiebreaker for two rows logged the same
      // day.
      return [...filtered].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || a.rank - b.rank);
    }
    const bestByChart = new Map();
    filtered.forEach((e) => {
      const key = `${e.chart}::${e.track_title}::${e.artist || ""}`;
      const existing = bestByChart.get(key);
      if (!existing || e.rank < existing.rank) bestByChart.set(key, e);
    });
    return [...bestByChart.values()].sort((a, b) => a.rank - b.rank || b.entry_date.localeCompare(a.entry_date));
  }, [filtered, hasFilter]);

  // Round 244 — brief "Copied!" confirmation on the button itself, same
  // pattern as the Report/Highlight panels' own copy buttons (round 204/
  // 205) — visible feedback without an alert interrupting copy → paste.
  const [copiedLog, setCopiedLog] = useState(false);
  function handleCopyLog() {
    navigator.clipboard?.writeText(buildLogNoteText(displayRows)).then(() => {
      setCopiedLog(true);
      setTimeout(() => setCopiedLog(false), 1500);
    });
  }

  // Round 243 — infinite-scroll sentinel for the browsing (unfiltered)
  // case only; a search bypasses this entirely (the server query above
  // already scans the whole table in one go, there's nothing to page
  // through). `rootMargin: "400px"` fires the callback a bit before the
  // sentinel is actually on-screen, so the read-ahead buffer (see the
  // parent) has a head start rather than the reveal only starting once
  // the user has already scrolled all the way to the bottom.
  const sentinelRef = useRef(null);
  useEffect(() => {
    if (hasFilter || !onSentinelChange || !sentinelRef.current) return;
    const el = sentinelRef.current;
    const obs = new IntersectionObserver(([entry]) => onSentinelChange(entry.isIntersecting), { rootMargin: "400px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasFilter, onSentinelChange]);

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16, alignItems: "center", flexWrap: "wrap" }}>
        <input className={styles.input} style={{ maxWidth: 220 }} placeholder="Filter artist…" value={artistFilter} onChange={(e) => setArtistFilter(e.target.value)} />
        <input className={styles.input} style={{ maxWidth: 220 }} placeholder="Filter song…" value={songFilter} onChange={(e) => setSongFilter(e.target.value)} />
        {hasFilter && (
          <>
            <span style={{ fontSize: 11, color: "var(--text-faint)" }}>
              Showing best rank per chart ({displayRows.length} of {filtered.length} entries)
              {searching && " — searching full history…"}
            </span>
            {displayRows.length > 0 && (
              <button type="button" className={styles.btnSmall} onClick={handleCopyLog}>{copiedLog ? "Copied!" : "Copy"}</button>
            )}
          </>
        )}
      </div>
      {displayRows.length === 0 && (!hasFilter || !viralPostResults || viralPostResults.length === 0) ? (
        <div className={styles.emptyState}>{searching ? "Searching…" : "No results."}</div>
      ) : displayRows.length === 0 ? null : (
        <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
          <table className={styles.table}>
            <thead><tr><th>Date</th><th>Chart</th><th>Song</th><th>Artist</th><th>Rank</th><th>Platform</th><th>DID</th></tr></thead>
            <tbody>
              {displayRows.map((e) => (
                <tr key={e.id}>
                  <td>{fmtDate(e.entry_date)}</td>
                  <td style={{ fontSize: 11 }}>{e.chart}</td>
                  <td>{e.track_title}</td>
                  <td>{e.artist || "—"}</td>
                  <td>#{e.rank}</td>
                  <td>{e.platform}</td>
                  <td style={{ fontSize: 11, color: "var(--text-faint)" }}>{e.did || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Round 437 — Viral Posts: only ever shown while actively
          filtered/searched (per explicit request), collapsed to one row
          per url already (viralPostResults comes in pre-collapsed via
          bestPerUrl in the search effect above). Kept as its own labeled
          section rather than merged into the table above — the two data
          sets don't share a column shape (rank/chart vs url/views/
          reactions). */}
      {hasFilter && viralPostResults && viralPostResults.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 6, textTransform: "uppercase" }}>
            Viral Posts ({viralPostResults.length})
          </div>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <thead><tr><th>Channel</th><th>URL</th><th>View</th><th>Reaction</th><th>Song</th><th>Artist</th><th>Last Checked</th></tr></thead>
              <tbody>
                {viralPostResults.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontSize: 12 }}>{p.channel_name || p.platform || "—"}</td>
                    <td style={{ fontSize: 11, maxWidth: 260, wordBreak: "break-all" }}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: "#ff6b1a" }}>{p.url}</a>
                    </td>
                    <td>{p.views ?? "—"}</td>
                    <td>{p.reactions ?? "—"}</td>
                    <td>{p.track_title || "—"}</td>
                    <td>{p.artist || "—"}</td>
                    <td style={{ fontSize: 11, color: "var(--text-faint)" }}>{fmtDate(p.entry_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {!hasFilter && (
        <div ref={sentinelRef} style={{ padding: 12, textAlign: "center", fontSize: 11, color: "var(--text-faint)" }}>
          {loadingMore ? "Loading more…" : hasMore ? "" : "— end of history —"}
        </div>
      )}
    </div>
  );
}

// Round 201 — Song/Artist swapped from plain single-line <input>s to
// this, per explicit request: wider fields that GROW IN HEIGHT (wrap to
// a second/third line, same as a textarea) once typed content outruns
// the width, instead of silently scrolling sideways inside a fixed-height
// box the way a native <input> always does — a native input can't wrap
// at all, so a textarea is the only way to get that. Auto-resize is the
// classic two-step: reset height to "auto" so scrollHeight reports the
// CURRENT content's real height (otherwise it only ever reports the
// tallest height this element has ever had), then set height to that.
// Runs on every value change AND once on mount, so a row that already
// has a long title (loaded from today's saved data, or carried forward
// from yesterday) starts at the right height instead of a single blank
// line that only grows the next time it's typed into.
function AutoGrowField({ value, onChange, style, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={onChange}
      style={{ resize: "none", overflow: "hidden", whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.4, ...style }}
      {...props}
    />
  );
}

// Round 396 — "add a tab for implement. Like if its not in any of the
// chart item. and it's just a one off. No repeat or low repeat. They can
// add it somewhere and it will register in the log". Every existing save
// path (saveRows above) is built around the fixed PLATFORM_CHARTS
// structure — pick a platform, pick one of ITS predefined charts, one row
// per song. That's the wrong shape for a genuine one-off ("we hit #1 on
// some platform/list that isn't in the regular rotation, this won't
// repeat, just log it") — forcing it through the regular Input flow would
// mean either inventing a fake permanent chart entry for something that
// happens once, or not recording it at all.
//
// No schema change needed: milestone_chart_entries.platform/chart are
// already plain free text (see sql/reference/prod_schema_clean.sql — only
// entry_date/track_title/artist/rank are constrained), so this just
// writes a normal row with whatever platform/chart text the person types,
// same table, same unique key (chart, track_title, artist, entry_date)
// as every other row. The Log tab already renders every
// milestone_chart_entries row with no PLATFORM_CHARTS filtering (see
// logTableEl/LogTable above) — a one-off row shows up there automatically
// the moment it's saved, exactly per "it will register in the log", with
// zero changes needed to Log itself.
//
// Deliberately its own plain insert, not saveRows' delete-then-upsert —
// that function clears every OTHER row already saved for the same
// (platform, chart, date) before writing, which is correct for "here's
// today's full, authoritative list for this recurring chart" but wrong
// for "add one more one-off note without touching anything else."
// Round 400 — Implement tab, item 1: Track Title / Artist / DID each
// independently searchable against the existing releases table, same
// free-text-with-suggestions idiom as lib/ReferenceInputs.js's
// LabelInput/ArtistInput (not a hard foreign key — a one-off milestone
// can be for something that isn't even a release row, e.g. a cover or a
// non-catalog placement, so typing something that matches nothing is
// still allowed). Picking a DID suggestion additionally auto-fills
// Artist and Track Title from that release (the literal ask: "if choose
// DID auto fetch the artist and song name") — the Track Title and Artist
// fields' own suggestions only ever fill their own field.
// Round 437 — added an optional onBlur passthrough (fires alongside the
// existing dropdown-close-on-blur behavior, not instead of it) so
// ViralPostPopup's DID field can resolve an exact hand-typed DID on blur,
// the same way ChartEntryPopup's own row-level DID field already does —
// without duplicating this whole component for one extra callback.
function ImplementReleaseField({ value, onChange, releases, matchKey, placeholder, styles, onBlur }) {
  const [open, setOpen] = useState(false);
  const trimmed = (value || "").trim().toLowerCase();
  const matches = (trimmed.length > 0 ? releases.filter((r) => (r[matchKey] || "").toLowerCase().includes(trimmed)) : releases).slice(0, 8);

  return (
    <div style={{ position: "relative" }}>
      <input
        className={styles.input}
        placeholder={placeholder}
        value={value || ""}
        onChange={(e) => { onChange({ value: e.target.value }); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setTimeout(() => setOpen(false), 150); onBlur?.(); }} // lets a click on a suggestion register first
      />
      {open && matches.length > 0 && (
        <div
          style={{
            position: "absolute", top: "100%", left: 0, right: 0, zIndex: 100,
            background: "var(--bg-hover)", border: "1px solid #333", borderRadius: 6, boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            marginTop: 4, maxHeight: 220, overflowY: "auto",
          }}
        >
          {matches.map((r) => (
            <div
              key={r.id}
              onClick={() => { onChange({ value: r[matchKey], release: r }); setOpen(false); }}
              onMouseDown={(e) => e.preventDefault()}
              style={{ padding: "8px 12px", fontSize: 13, cursor: "pointer", borderBottom: "1px solid var(--border)" }}
            >
              <div style={{ fontWeight: 700 }}>{r[matchKey] || "—"}</div>
              <div style={{ color: "var(--text-faint)", fontSize: 11 }}>{r.title} · {r.main_artist} · {r.did}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ImplementPanel({ styles, onSaved }) {
  const EMPTY = { platform: "", chart: "", track_title: "", artist: "", rank: "1", entry_date: todayStr(), did: "", drive_link: "" };
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  // Session-only feedback list ("what did I just log?") — not a second
  // source of truth, Log itself is that; this just saves a trip over
  // there to confirm the last few one-offs actually saved. Cleared on
  // page reload, same as any other purely-local UI state in this file.
  const [justAdded, setJustAdded] = useState([]);
  // Round 400 item 1 — a light, one-time fetch of recent releases to back
  // the Track Title / Artist / DID suggestion dropdowns, same shape/limit
  // as lib/ReleasePicker.js (id, did, title, main_artist, newest first,
  // capped at 200 — a one-off milestone is almost always for something
  // recently released, and this stays a single cheap query for the whole
  // panel instead of a per-field fetch).
  const [releaseOptions, setReleaseOptions] = useState([]);
  // Round 400 item 2 — platform free text -> a picker. 'picker' shows the
  // fixed PLATFORMS list (same list Input's regular charts use) plus a
  // "+" for a custom one-off platform name; 'custom' shows a plain text
  // input instead. Starts in 'custom' only if there's already a saved
  // platform value that isn't one of the fixed ones (shouldn't normally
  // happen on a fresh EMPTY form, but keeps the picker honest if this
  // component is ever seeded with a non-empty form later).
  const [platformMode, setPlatformMode] = useState(() => (form.platform && !PLATFORMS.includes(form.platform) ? "custom" : "picker"));
  // Round 400 item 3 — chart-name suggestions, backed by the new
  // milestone_chart_names table (sql/pending/add-round400-milestone-
  // chart-names.sql), seeded with every PLATFORM_CHARTS name plus every
  // distinct historical chart value. Fetched once on mount; handleSave
  // below upserts any brand-new typed value into it so it's suggested
  // again next time without a second migration.
  const [chartNameOptions, setChartNameOptions] = useState([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("releases")
      .select("id, did, title, main_artist")
      .is("cancelled_at", null)   // Round 669
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => { if (!cancelled) setReleaseOptions(data || []); });
    supabase
      .from("milestone_chart_names")
      .select("name")
      .order("name")
      .then(({ data, error: fetchError }) => {
        // Table may not exist yet if sql/pending/add-round400-milestone-
        // chart-names.sql hasn't been run — fail quiet, SharedLabelInput
        // just shows no suggestions rather than breaking the field.
        if (!cancelled && !fetchError) setChartNameOptions((data || []).map((r) => r.name));
      });
    return () => { cancelled = true; };
  }, []);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  }

  // Only the DID field's own suggestions auto-fill Artist/Track Title —
  // per the literal request ("if choose DID auto fetch the artist and
  // song name"); picking a Track Title or Artist suggestion just fills
  // that one field, same as typing it by hand.
  function handleReleaseFieldChange(field, { value, release }) {
    if (field === "did" && release) {
      setForm((f) => ({ ...f, did: release.did || value, artist: release.main_artist || f.artist, track_title: release.title || f.track_title }));
      setError(null);
      return;
    }
    set(field, value);
  }

  async function handleSave() {
    const chart = form.chart.trim();
    const track_title = form.track_title.trim();
    const rank = parseInt(form.rank, 10);
    if (!chart) return setError("What happened / chart name can't be blank — this is what tells it apart from a regular chart in the Log.");
    if (!track_title) return setError("Track title can't be blank.");
    if (!Number.isFinite(rank)) return setError("Rank has to be a number — if there's no real rank for this one-off, any placeholder number (e.g. 1) is fine, it's just a required column.");

    setSaving(true);
    const row = {
      platform: form.platform.trim() || null,
      chart,
      track_title,
      artist: form.artist.trim(),
      rank,
      entry_date: form.entry_date || todayStr(),
      did: form.did.trim() || null,
      drive_link: form.drive_link.trim() || null,
    };
    const { error: insertError } = await supabase.from("milestone_chart_entries").insert(row);
    setSaving(false);
    if (insertError) {
      // 23505 = the same natural-key unique constraint every other save
      // in this file relies on (chart, track_title, artist, entry_date) —
      // most likely cause here is clicking Save twice on the same entry.
      setError(
        insertError.code === "23505"
          ? "Already logged — a row with this exact chart/song/artist/date is already saved."
          : `Failed to save: ${insertError.message}`
      );
      return;
    }
    // Round 400 item 3 — "if they made a new chart, they can choose it
    // again later": upsert whatever chart name was just typed into
    // milestone_chart_names so it shows up as a suggestion next time,
    // with no second migration needed. on conflict do nothing (the table's
    // own unique constraint on name) makes this a no-op for anything
    // already there. Fire-and-forget-ish but awaited so chartNameOptions
    // below reflects it immediately; failure here (e.g. table doesn't
    // exist yet) is silently ignored — it must never block the entry
    // itself from having saved.
    const { error: chartNameError } = await supabase.from("milestone_chart_names").upsert({ name: chart, platform: row.platform }, { onConflict: "name", ignoreDuplicates: true });
    if (!chartNameError) setChartNameOptions((prev) => (prev.includes(chart) ? prev : [...prev, chart].sort()));
    setJustAdded((prev) => [{ ...row }, ...prev].slice(0, 10));
    setForm((f) => ({ ...EMPTY, entry_date: f.entry_date })); // keep the date, clear everything else
    setPlatformMode("picker");
    onSaved();
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: 0 }}>
        For a one-off milestone that isn't on any of the regular Input charts and isn't expected to repeat (or repeats too rarely to earn its own
        permanent chart) — log it here once and it shows up in the Log tab like any other entry, no new chart needed.
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <div className={styles.field} style={{ minWidth: 160 }}>
          <label className={styles.fieldLabel}>Platform (optional)</label>
          {platformMode === "custom" ? (
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input className={styles.input} value={form.platform} onChange={(e) => set("platform", e.target.value)} placeholder="Custom platform name" autoFocus />
              <button
                type="button"
                onClick={() => { setPlatformMode("picker"); set("platform", ""); }}
                title="Back to the platform list"
                style={{ background: "none", border: "1px solid var(--border-strong)", borderRadius: 6, color: "var(--text-faint)", cursor: "pointer", padding: "8px 10px", fontSize: 12, flexShrink: 0 }}
              >
                ✕
              </button>
            </div>
          ) : (
            <select
              className={styles.select}
              value={PLATFORMS.includes(form.platform) ? form.platform : ""}
              onChange={(e) => {
                if (e.target.value === "__custom__") { setPlatformMode("custom"); set("platform", ""); return; }
                set("platform", e.target.value);
              }}
            >
              <option value="">— none —</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
              {/* Round 400 item 2 — "+" for a custom free-text platform;
                  per explicit request, nothing validates what's typed once
                  chosen ("this will be on them if they choose + and write
                  wrong platform"). */}
              <option value="__custom__">+ Custom…</option>
            </select>
          )}
        </div>
        <div className={styles.field} style={{ flex: 1, minWidth: 220 }}>
          <label className={styles.fieldLabel}>What happened / Chart name</label>
          {/* Round 400 item 3 — backed by milestone_chart_names, seeded
              from every hardcoded PLATFORM_CHARTS name plus every distinct
              value already logged historically; handleSave() upserts any
              new typed value in so it's suggested again next time. */}
          <SharedLabelInput
            value={form.chart}
            onChange={(v) => set("chart", v)}
            options={chartNameOptions}
            placeholder="e.g. Featured on XYZ Editorial Playlist"
            styles={styles}
          />
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
        <div className={styles.field} style={{ flex: 1, minWidth: 200 }}>
          <label className={styles.fieldLabel}>Track Title</label>
          <ImplementReleaseField
            value={form.track_title}
            onChange={(v) => handleReleaseFieldChange("track_title", v)}
            releases={releaseOptions}
            matchKey="title"
            placeholder="Search existing releases, or type freely"
            styles={styles}
          />
        </div>
        <div className={styles.field} style={{ flex: 1, minWidth: 160 }}>
          <label className={styles.fieldLabel}>Artist (optional)</label>
          <ImplementReleaseField
            value={form.artist}
            onChange={(v) => handleReleaseFieldChange("artist", v)}
            releases={releaseOptions}
            matchKey="main_artist"
            placeholder="Search existing releases, or type freely"
            styles={styles}
          />
        </div>
        <div className={styles.field} style={{ width: 90 }}>
          <label className={styles.fieldLabel}>Rank</label>
          <input className={styles.input} value={form.rank} onChange={(e) => set("rank", e.target.value)} placeholder="1" />
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
        <div className={styles.field} style={{ width: 160 }}>
          <label className={styles.fieldLabel}>Date</label>
          <DateInput className={styles.input} value={form.entry_date} onChange={(e) => set("entry_date", e.target.value)} />
        </div>
        <div className={styles.field} style={{ flex: 1, minWidth: 140 }}>
          <label className={styles.fieldLabel}>DID (optional)</label>
          {/* Round 400 item 1 — picking a suggestion here also fills
              Artist and Track Title from the matched release ("if choose
              DID auto fetch the artist and song name"). */}
          <ImplementReleaseField
            value={form.did}
            onChange={(v) => handleReleaseFieldChange("did", v)}
            releases={releaseOptions}
            matchKey="did"
            placeholder="Search existing releases, or paste a DID"
            styles={styles}
          />
        </div>
        <div className={styles.field} style={{ flex: 1, minWidth: 160 }}>
          <label className={styles.fieldLabel}>Drive Link (optional)</label>
          <input className={styles.input} value={form.drive_link} onChange={(e) => set("drive_link", e.target.value)} />
        </div>
      </div>
      {error && <p style={{ color: "var(--error-fg)", fontSize: 12, marginTop: 8 }}>{error}</p>}
      <button className={styles.btnPrimary} style={{ marginTop: 12 }} onClick={handleSave} disabled={saving}>
        {saving ? "Saving…" : "+ Log It"}
      </button>

      {justAdded.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 6 }}>Logged just now (this session) — also in the Log tab:</div>
          {justAdded.map((r, i) => (
            <div key={i} style={{ fontSize: 12, padding: "6px 10px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span style={{ color: "var(--text-faint)" }}>{vnDate(r.entry_date)}</span>
              <span>{r.platform ? `${r.platform} — ` : ""}{r.chart}</span>
              <span style={{ color: "var(--text-muted)" }}>{r.track_title}{r.artist ? ` · ${r.artist}` : ""}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Round 437 — "Viral Posts" tab. Every reader of milestone_viral_posts
// (this panel's own Channel:url column, Log tab's search-result section,
// and the pick-package magic link's new section) needs the exact same
// collapse: many snapshot rows can share one url (that's the whole point
// — each check-in is its own row, see the table's own comment), and every
// place that shows "the" number for a url wants the highest-views one,
// not the most recent. One shared helper so all three agree.
function bestPerUrl(rows) {
  const byUrl = new Map();
  (rows || []).forEach((r) => {
    const existing = byUrl.get(r.url);
    if (!existing || (Number(r.views) || 0) > (Number(existing.views) || 0)) byUrl.set(r.url, r);
  });
  return [...byUrl.values()];
}

// Round 437 — one row of the popup's platform/channel/url/view/reaction
// table. Plain controlled inputs, no autocomplete — unlike the DID/Title/
// Artist fields above it (which lean on the existing releases table),
// there's no existing catalog of "channels" to suggest from.
function ViralPostRow({ row, onChange, onRemove, canRemove, styles, platformOptions, channelOptionsFor, onAddPlatform, onAddChannel }) {
  const set = (field) => (e) => onChange({ ...row, [field]: e.target.value });
  return (
    <tr>
      <td>
        <ReferenceCombo
          styles={styles}
          width={130}
          value={row.platform}
          options={platformOptions}
          placeholder="Platform…"
          addLabel="Add platform"
          onChange={(v) => onChange({ ...row, platform: v, channel_name: v === row.platform ? row.channel_name : "" })}
          onAdd={onAddPlatform}
        />
      </td>
      <td>
        <ReferenceCombo
          styles={styles}
          width={170}
          value={row.channel_name}
          options={channelOptionsFor(row.platform)}
          placeholder={row.platform ? "Channel…" : "Pick platform first"}
          addLabel="Add channel"
          disabled={!row.platform}
          onChange={(v) => onChange({ ...row, channel_name: v })}
          onAdd={(name) => onAddChannel(row.platform, name)}
        />
      </td>
      <td><input className={styles.input} style={{ width: 220, fontSize: 12 }} value={row.url} onChange={set("url")} placeholder="https://…" /></td>
      <td><NumberInput className={styles.input} style={{ width: 90, fontSize: 12 }} value={row.views} onChange={set("views")} placeholder="0" /></td>
      <td><NumberInput className={styles.input} style={{ width: 90, fontSize: 12 }} value={row.reactions} onChange={set("reactions")} placeholder="0" /></td>
      <td>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            title="Remove this row"
            style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", fontSize: 14, padding: "0 6px" }}
          >
            ✕
          </button>
        )}
      </td>
    </tr>
  );
}

// Round 535 — platforms always offered in the Platform select (besides whatever booking_channels already holds).
const VIRAL_BASE_PLATFORMS = ["TikTok", "Facebook", "Instagram", "YouTube", "Thread"];
const EMPTY_VIRAL_ROW = { platform: "", channel_name: "", url: "", views: "", reactions: "" };

// Round 437 — the popup itself: DID/Title/Artist up top (mimics
// ImplementPanel's own ImplementReleaseField trio exactly — per explicit
// request, "mimic the implement feature already there" — picking a DID
// suggestion auto-fills Title/Artist the same way), then the snapshot
// rows table underneath. `initialRelease` pre-fills all three when opened
// from a specific release row on the main table (see ViralPostsPanel);
// null when opened from the panel's own standalone "+ Log Viral Post"
// button, same blank-start the DID field's free typing already supports.
//
// Deliberately requires a REAL release match (not free-text-only, unlike
// Implement's fields) — a viral post with no release_id has nowhere to
// show up on the main table or the media report magic link, the two
// places this data is actually meant to surface. handleDidBlur below
// mirrors ChartEntryPopup's own same-named function: an exact DID typed
// by hand (not clicked from the suggestion dropdown) still resolves on
// blur, same as that popup's row-level DID field already does.
function ViralPostPopup({ initialRelease, releaseOptions, onClose, onSaved, styles }) {
  const isMobile = useIsMobile();
  const { profile } = useAuth();
  // Round 535 — team leaders (and above) may log a track with no matched
  // release / no DID check at all; what they type is what is saved.
  const canNoDid = isTeamLeadOrAbove(profile);
  const [did, setDid] = useState(initialRelease?.did || "");
  const [trackTitle, setTrackTitle] = useState(initialRelease?.title || "");
  const [artist, setArtist] = useState(initialRelease?.main_artist || "");
  const [matchedRelease, setMatchedRelease] = useState(initialRelease?.id ? initialRelease : null);
  const [rows, setRows] = useState([{ ...EMPTY_VIRAL_ROW }]);
  // Round 535 — reference lists for the Platform / Channel selects, loaded once when the popup opens.
  const [bookingChannels, setBookingChannels] = useState([]); // booking_channels (platform, name)
  const [customPlatforms, setCustomPlatforms] = useState([]); // viral_post_platforms — used only by this field
  const [customChannels, setCustomChannels] = useState([]); // viral_post_channels — channels of custom platforms
  useEffect(() => {
    if (!supabase) return;
    Promise.all([
      supabase.from("booking_channels").select("platform, name, sort_order"),
      supabase.from("viral_post_platforms").select("name").order("name"),
      supabase.from("viral_post_channels").select("platform, name"),
    ]).then(([a, b, c]) => {
      setBookingChannels(a.data || []);
      setCustomPlatforms((b.data || []).map((r) => r.name));
      setCustomChannels(c.data || []);
    });
  }, []);
  const bookingPlatformSet = useMemo(() => new Set([...VIRAL_BASE_PLATFORMS, ...bookingChannels.map((c) => c.platform).filter(Boolean)]), [bookingChannels]);
  const platformOptions = useMemo(
    () => [...new Set([...bookingPlatformSet, ...customPlatforms])].sort((x, y) => x.localeCompare(y)),
    [bookingPlatformSet, customPlatforms]
  );
  function channelOptionsFor(platform) {
    if (!platform) return [];
    const names = [...bookingChannels.filter((c) => c.platform === platform).map((c) => c.name), ...customChannels.filter((c) => c.platform === platform).map((c) => c.name)];
    return [...new Set(names.filter(Boolean))].sort((x, y) => x.localeCompare(y));
  }
  async function addPlatform(text) {
    const hit = platformOptions.find((o) => o.toLowerCase() === text.toLowerCase());
    if (hit) return hit;
    // Not in booking_channels' list: kept in its own list, only ever used by this field.
    const { error: e } = await supabase.from("viral_post_platforms").insert({ name: text, created_by: profile?.id || null });
    if (e) { setError(`Could not add platform: ${e.message}`); return null; }
    setCustomPlatforms((p) => [...p, text]);
    return text;
  }
  async function addChannel(platform, text) {
    const hit = channelOptionsFor(platform).find((o) => o.toLowerCase() === text.toLowerCase());
    if (hit) return hit;
    if (bookingPlatformSet.has(platform)) {
      // A platform the Booking Channels reference already knows: add the channel to that table (type Direct — editable on Booking Channels).
      const siblings = bookingChannels.filter((c) => c.platform === platform);
      const maxSort = Math.max(-1, ...siblings.map((c) => c.sort_order ?? 0));
      const { error: e } = await supabase.from("booking_channels").insert({ name: text, platform, channel_type: "Direct", sort_order: maxSort + 1 });
      if (e) { setError(`Could not add channel: ${e.message}`); return null; }
      setBookingChannels((c) => [...c, { platform, name: text, sort_order: maxSort + 1 }]);
    } else {
      // A custom platform never touches booking_channels.
      const { error: e } = await supabase.from("viral_post_channels").insert({ platform, name: text, created_by: profile?.id || null });
      if (e) { setError(`Could not add channel: ${e.message}`); return null; }
      setCustomChannels((c) => [...c, { platform, name: text }]);
    }
    return text;
  }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function handleReleaseFieldChange(field, { value, release }) {
    setError(null);
    if (field === "did") {
      setDid(value);
      if (release) {
        setMatchedRelease(release);
        setTrackTitle(release.title || trackTitle);
        setArtist(release.main_artist || artist);
      } else {
        setMatchedRelease(null);
      }
      return;
    }
    if (field === "track_title") setTrackTitle(value);
    if (field === "artist") setArtist(value);
    // Typing Title/Artist directly (not via a suggestion click) doesn't
    // change which release is matched — same as ImplementPanel, only the
    // DID field's own selection drives the match.
  }

  async function handleDidBlur() {
    if (matchedRelease || !did.trim()) return;
    const { data } = await supabase.from("releases").select("id, did, title, main_artist").eq("did", did.trim()).maybeSingle();
    if (data) {
      setMatchedRelease(data);
      setTrackTitle((t) => t || data.title || "");
      setArtist((a) => a || data.main_artist || "");
    }
  }

  function updateRow(i, next) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? next : r)));
  }
  function removeRow(i) {
    setRows((prev) => prev.filter((_, idx) => idx !== i));
  }
  function addRow() {
    setRows((prev) => [...prev, { ...EMPTY_VIRAL_ROW }]);
  }

  async function handleSave() {
    if (!matchedRelease && !canNoDid) return setError("Pick a real release by DID first — Viral Posts need a matched release to show up on this table or the media report link.");
    if (!matchedRelease && !trackTitle.trim() && !did.trim()) return setError("Type the release name (or a DID) for this track.");
    const payload = rows
      .filter((r) => r.url.trim())
      .map((r) => ({
        release_id: matchedRelease ? matchedRelease.id : null,
        did: matchedRelease ? matchedRelease.did : did.trim() || null,
        track_title: trackTitle.trim() || matchedRelease?.title || null,
        artist: artist.trim() || matchedRelease?.main_artist || null,
        created_by: profile?.id || null,
        platform: r.platform.trim() || null,
        channel_name: r.channel_name.trim() || null,
        url: r.url.trim(),
        views: r.views === "" ? null : Number(r.views),
        reactions: r.reactions === "" ? null : Number(r.reactions),
      }));
    if (payload.length === 0) return setError("Add at least one row with a URL.");
    setSaving(true);
    const { error: insertError } = await supabase.from("milestone_viral_posts").insert(payload);
    setSaving(false);
    if (insertError) {
      setError(`Failed to save: ${insertError.message}`);
      return;
    }
    onSaved();
    onClose();
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div
        style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, width: isMobile ? "100%" : "min(900px, calc(100vw - 40px))", maxHeight: "85vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 800 }}>Log Viral Posts</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-faint)", fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div className={styles.field} style={{ flex: 1, minWidth: 160 }}>
            <label className={styles.fieldLabel}>DID</label>
            <ImplementReleaseField
              value={did}
              onChange={(v) => handleReleaseFieldChange("did", v)}
              releases={releaseOptions}
              matchKey="did"
              placeholder="Search existing releases, or paste a DID"
              styles={styles}
              onBlur={handleDidBlur}
            />
          </div>
          <div className={styles.field} style={{ flex: 1, minWidth: 200 }}>
            <label className={styles.fieldLabel}>Release Name</label>
            <ImplementReleaseField
              value={trackTitle}
              onChange={(v) => handleReleaseFieldChange("track_title", v)}
              releases={releaseOptions}
              matchKey="title"
              placeholder="Search existing releases"
              styles={styles}
            />
          </div>
          <div className={styles.field} style={{ flex: 1, minWidth: 160 }}>
            <label className={styles.fieldLabel}>Artist</label>
            <ImplementReleaseField
              value={artist}
              onChange={(v) => handleReleaseFieldChange("artist", v)}
              releases={releaseOptions}
              matchKey="main_artist"
              placeholder="Search existing releases"
              styles={styles}
            />
          </div>
        </div>
        {matchedRelease ? (
          <div style={{ fontSize: 11, color: "var(--success-fg)", marginTop: 6 }}>✓ Matched release: {matchedRelease.title} — {matchedRelease.did}</div>
        ) : canNoDid ? (
          <div style={{ fontSize: 11, color: "var(--warn-fg)", marginTop: 6 }}>No release matched — this will be saved as a standalone track with exactly what you typed (no DID check). Double-check the name, artist and DID.</div>
        ) : (
          <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 6 }}>Pick a DID suggestion (or type an exact one and click out of the field) to match a release.</div>
        )}

        <div style={{ marginTop: 18 }}>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Channel Name</th>
                  <th>URL</th>
                  <th>View</th>
                  <th>Reaction</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <ViralPostRow
                    key={i}
                    row={row}
                    onChange={(next) => updateRow(i, next)}
                    onRemove={() => removeRow(i)}
                    canRemove={rows.length > 1}
                    styles={styles}
                    platformOptions={platformOptions}
                    channelOptionsFor={channelOptionsFor}
                    onAddPlatform={addPlatform}
                    onAddChannel={addChannel}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className={styles.btnSmall} style={{ marginTop: 8 }} onClick={addRow}>+ Add Row</button>
        </div>

        {error && <p style={{ color: "var(--error-fg)", fontSize: 12, marginTop: 10 }}>{error}</p>}
        <button className={styles.btnPrimary} style={{ marginTop: 14 }} onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "+ Log It"}
        </button>
      </div>
    </div>
  );
}

// Round 437 — main Viral Posts tab: one row per release regardless of
// package, as long as it has a UPC (per explicit request — that's the
// same "actually released" bar app/workstation/confirm/page.js already
// uses for its own release-readiness check). Package name/link reuse the
// exact same data Booking Board itself reads (buildPackageByRelease for
// the locked package's name; release.link_media_report for the magic
// link — see app/booking/page.js's own MediaReportCell for that same
// field). Channel:url column shows this release's viral posts collapsed
// to one line per url (bestPerUrl, highest views) — clicking that cell
// (or the standalone button above the table) opens ViralPostPopup,
// pre-filled with this row's release when clicked from a row.
function ViralPostsPanel({ styles, profiles }) {
  const { profile: panelProfile } = useAuth();
  const canAddStandalone = isTeamLeadOrAbove(panelProfile); // Round 535 — only team leaders+ can add tracks without a DID
  const [loading, setLoading] = useState(true);
  const [releases, setReleases] = useState([]);
  const [packages, setPackages] = useState([]);
  const [viralPosts, setViralPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [popupRelease, setPopupRelease] = useState(undefined); // undefined = closed; null = open blank; object = open pre-filled

  async function load() {
    setLoading(true);
    const [{ data: rels }, { data: posts }] = await Promise.all([
      fetchAllRows(() =>
        supabase
          .from("releases")
          .select("id, did, title, main_artist, upc, link_media_report, project_type")
          .is("cancelled_at", null)   // Round 669
          .not("upc", "is", null)
          .neq("upc", "")
          .order("release_date", { ascending: false })
      ),
      fetchAllRows(() => supabase.from("milestone_viral_posts").select("*").order("created_at", { ascending: false })),
    ]);
    const releaseList = rels || [];
    setReleases(releaseList);
    setViralPosts(posts || []);
    const releaseIds = releaseList.map((r) => r.id);
    const { data: pkgs } = releaseIds.length
      ? await supabase.from("media_booking_packages").select("id, release_id, name").in("release_id", releaseIds)
      : { data: [] };
    setPackages(pkgs || []);
    setLoading(false);
  }

  useEffect(() => {
    if (!supabase) return;
    load();
  }, []);

  // Same DID/Title/Artist suggestion source ImplementPanel uses, capped
  // the same way (200, newest first) — this panel already has the full
  // UPC'd release list loaded for its own table, but that's filtered to
  // UPC'd-only and could still be large; the popup's own lighter, capped
  // fetch keeps typing-to-search snappy regardless of how big the main
  // table gets.
  const [releaseOptions, setReleaseOptions] = useState([]);
  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("releases")
      .select("id, did, title, main_artist")
      .is("cancelled_at", null)   // Round 669
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => setReleaseOptions(data || []));
  }, []);

  const packageNameByRelease = useMemo(() => {
    const map = {};
    packages.forEach((p) => {
      // First package found per release, same "one locked package" idea
      // Booking Board's own buildPackageByRelease resolves more precisely
      // (project_type-aware) — this panel only needs a label, not the
      // booked/added machinery, so the simpler "first row" is enough here.
      if (!map[p.release_id]) map[p.release_id] = p.name;
    });
    return map;
  }, [packages]);

  // Round 535 — tracks logged without a matched release (team leaders only can add them), grouped per typed track.
  const standaloneGroups = useMemo(() => {
    const groups = new Map();
    viralPosts.filter((v) => !v.release_id).forEach((v) => {
      const key = `${v.did || ""}|${v.track_title || ""}|${v.artist || ""}`.toLowerCase();
      if (!groups.has(key)) groups.set(key, { key, did: v.did, title: v.track_title, artist: v.artist, rows: [] });
      groups.get(key).rows.push(v);
    });
    return [...groups.values()].map((g) => ({ ...g, posts: bestPerUrl(g.rows) }));
  }, [viralPosts]);
  const filteredStandalone = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return standaloneGroups;
    return standaloneGroups.filter((g) => `${g.title || ""} ${g.artist || ""} ${g.did || ""}`.toLowerCase().includes(q));
  }, [standaloneGroups, search]);

  const viralPostsByRelease = useMemo(() => {
    const map = {};
    viralPosts.filter((v) => v.release_id).forEach((v) => {
      (map[v.release_id] = map[v.release_id] || []).push(v);
    });
    const collapsed = {};
    Object.entries(map).forEach(([releaseId, rows]) => { collapsed[releaseId] = bestPerUrl(rows); });
    return collapsed;
  }, [viralPosts]);

  const filteredReleases = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return releases;
    return releases.filter((r) => (r.title || "").toLowerCase().includes(q) || (r.main_artist || "").toLowerCase().includes(q) || (r.did || "").toLowerCase().includes(q));
  }, [releases, search]);

  // Round 458 — same per-log-day PIC idea as the Input tab (see
  // DailyPicPanel's own comment), capped to the last 60 days (viralPosts
  // itself has no date cutoff — this panel's own full-history load — so
  // this caps how many days' worth of backfill rows a first-ever load
  // here would create).
  const viralLogDates = useMemo(() => {
    const cutoff = daysAgoStr(RECENT_WINDOW_DAYS);
    const set = new Set(viralPosts.filter((v) => v.entry_date >= cutoff).map((v) => v.entry_date));
    set.add(todayStr());
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [viralPosts]);

  function refresh() {
    load();
  }

  if (loading) return <LoadingSkeleton />;

  return (
    <div>
      <DailyPicPanel styles={styles} workstation="milestone_viral_posts" dates={viralLogDates} defaultEmail="tien.le@vieent.vn" profiles={profiles} label="Today's Viral Post Log" />
      <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: 0, maxWidth: 760 }}>
        Every release with a UPC, regardless of package. Click a release's Channel:URL cell to log a new viral-post snapshot for it — the same
        entries also show up on that release's media report magic link and in the Log tab when searched.
      </p>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
        <input className={styles.input} style={{ maxWidth: 260 }} placeholder="Filter by title, artist, or DID…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className={styles.btnPrimary} onClick={() => setPopupRelease(null)}>+ Log Viral Post</button>
      </div>
      {filteredReleases.length === 0 ? (
        <div className={styles.emptyState}>No UPC'd releases match.</div>
      ) : (
        <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Release</th>
                <th>Package</th>
                <th>Media Report Link</th>
                <th>Channel : URL</th>
              </tr>
            </thead>
            <tbody>
              {filteredReleases.map((r) => {
                const posts = viralPostsByRelease[r.id] || [];
                return (
                  <tr key={r.id}>
                    <td style={{ minWidth: 160 }}>
                      <Link href={`/releases/${r.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{r.title}</Link>
                      <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{r.main_artist} · {r.did}</div>
                    </td>
                    <td style={{ fontSize: 12 }}>{packageNameByRelease[r.id] || "—"}</td>
                    <td style={{ fontSize: 11, maxWidth: 200 }}>
                      {r.link_media_report ? (
                        <a href={r.link_media_report} target="_blank" rel="noopener noreferrer" style={{ color: "#ff9d5c", wordBreak: "break-all" }}>{r.link_media_report}</a>
                      ) : (
                        <span style={{ color: "var(--text-faint)" }}>—</span>
                      )}
                    </td>
                    <td
                      onClick={() => setPopupRelease(r)}
                      style={{ cursor: "pointer", fontSize: 11, maxWidth: 260, minWidth: 180 }}
                      title="Click to log a viral-post snapshot for this release"
                    >
                      {posts.length === 0 ? (
                        <span style={{ color: "var(--text-faint)" }}>— + Add</span>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          {posts.map((p) => (
                            <div key={p.id} style={{ wordBreak: "break-all" }}>
                              <span style={{ color: "var(--text)", fontWeight: 700 }}>{p.channel_name || p.platform || "—"}: </span>
                              <span style={{ color: "#ff6b1a" }}>{p.url}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filteredStandalone.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 6, textTransform: "uppercase" }}>
            Tracks without a matched release ({filteredStandalone.length}) — typed in by team leaders, not checked against any DID
          </div>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <thead><tr><th>Track</th><th>Channel : URL</th></tr></thead>
              <tbody>
                {filteredStandalone.map((g) => (
                  <tr key={g.key}>
                    <td style={{ minWidth: 160 }}>
                      <div style={{ fontWeight: 700 }}>{g.title || "—"}</div>
                      <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{g.artist || "—"} · {g.did || "no DID"}</div>
                    </td>
                    <td
                      onClick={canAddStandalone ? () => setPopupRelease({ standalone: true, did: g.did, title: g.title, main_artist: g.artist }) : undefined}
                      style={{ cursor: canAddStandalone ? "pointer" : "default", fontSize: 11, maxWidth: 300, minWidth: 180 }}
                      title={canAddStandalone ? "Click to log another snapshot for this track" : undefined}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                        {g.posts.map((p) => (
                          <div key={p.id} style={{ wordBreak: "break-all" }}>
                            <span style={{ color: "var(--text)", fontWeight: 700 }}>{p.channel_name || p.platform || "—"}: </span>
                            <span style={{ color: "#ff6b1a" }}>{p.url}</span>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {popupRelease !== undefined && (
        <ViralPostPopup
          initialRelease={popupRelease}
          releaseOptions={releaseOptions}
          onClose={() => setPopupRelease(undefined)}
          onSaved={refresh}
          styles={styles}
        />
      )}
    </div>
  );
}

function ChartEntryPopup({ platform, onClose, onSave, entries, chartLinks }) {
  const isMobile = useIsMobile();
  const charts = PLATFORM_CHARTS[platform];
  const [activeChart, setActiveChart] = useState(charts[0]);
  // Round 171 — per explicit request: pre-fill from whatever's already
  // saved for TODAY (same date saveRows always writes to) instead of
  // always starting blank, so re-opening this popup shows what's already
  // there for review/completion rather than risking a re-typed row typo.
  // Saving still upserts on the natural key (chart, track_title, artist,
  // entry_date — see saveRows), so editing a pre-filled row updates it in
  // place; nothing here can create a duplicate. Charts with nothing saved
  // yet for today are left out of this initial map entirely, so the
  // existing "one blank starter row" fallback below still applies to
  // them exactly as before.
  // Round 174 — a chart with nothing saved yet TODAY used to fall back to
  // the most recent PRIOR day's row list (song/artist/DID carried over,
  // rank deliberately blanked — "swipe the number, leave the row intact")
  // instead of one lone blank row, per explicit report that a fresh day
  // meant retyping every previously-tracked song from scratch.
  //
  // Round 372 — BUG FIX/walk-back ("delete a row and save table, exit out
  // and click to open the panel back on — still have the row, just blank
  // rank"): saveRows' delete-then-write is a full replace (Round 194) —
  // deleting every row of a chart and saving genuinely empties today's DB
  // rows for it. But this auto-carry-forward couldn't tell "genuinely
  // emptied today" apart from "haven't touched today yet" — both look
  // identical (zero rows for today), so it silently resurrected the very
  // row that was just deleted, with its rank blanked, looking exactly
  // like the delete never took. Per explicit request, this no longer
  // auto-populates the live, editable table at all — a chart with zero
  // rows for today now genuinely starts from the single blank row below,
  // same as any other empty chart. The Rewind panel's own "Yesterday" tab
  // (see RewindPanel/priorRows below) already shows this exact same prior
  // day's list with a one-click ↩ restore per row — that's now the only
  // way prior-day rows come back, a deliberate per-row pick instead of an
  // automatic all-or-nothing repopulate.
  const [rowsByChart, setRowsByChart] = useState(() => {
    const today = todayStr();
    const initial = {};
    charts.forEach((c) => {
      const todays = (entries || []).filter((e) => e.platform === platform && e.chart === c && e.entry_date === today);
      if (todays.length > 0) {
        initial[c] = sortByOrder(todays).map((e) => ({ track_title: e.track_title || "", artist: e.artist || "", rank: e.rank != null ? String(e.rank) : "", did: e.did || "" }));
      }
    });
    return initial;
  });
  // Round 195 — "Rewind" reference panel. Round 194 made Save a full
  // replace (a row removed from the popup is genuinely gone from the
  // database once saved — "any save that delete by user saving is on
  // them"), so this exists purely as a fast, no-retype way to look at
  // what used to be there and pull a row back in with one click, not to
  // auto-recover anything. Two sources, both already sitting in memory
  // (no extra DB read — `entries` already holds every date's rows):
  // yesterday's saved rows for the active chart (recomputed live per
  // chart below, since "yesterday" never changes while this popup is
  // open — no need to snapshot it), and a ONE-TIME snapshot of today's
  // rows exactly as they were loaded when this popup opened, captured
  // once here and never updated as the user edits. Per explicit request
  // ("keep the rewind temporary for them") this only ever lives in this
  // component's own state — never written to the database — so it's
  // gone the moment this popup closes.
  const [rewindToday] = useState(() => {
    const today = todayStr();
    const initial = {};
    charts.forEach((c) => {
      const todays = (entries || []).filter((e) => e.platform === platform && e.chart === c && e.entry_date === today);
      if (todays.length > 0) {
        initial[c] = sortByOrder(todays).map((e) => ({ track_title: e.track_title || "", artist: e.artist || "", rank: e.rank != null ? String(e.rank) : "", did: e.did || "" }));
      }
    });
    return initial;
  });
  // Round 174 — off by default so the reorder controls don't clutter the
  // table or risk an accidental tap during normal typing; per explicit
  // request, gated behind a toggle switch rather than always shown.
  const [reorderMode, setReorderMode] = useState(false);
  // Round 177 — per explicit request, the old ↑/↓ button pair is now a
  // single drag handle (native HTML5 drag-and-drop) — dragIndex tracks
  // which row is currently being dragged so the drop target can reorder
  // relative to it.
  const [dragIndex, setDragIndex] = useState(null);

  const rows = rowsByChart[activeChart] || [{ track_title: "", artist: "", rank: "", did: "" }];

  // Round 202 — fix for "2 out of 5 it doesn't save, just returns blank".
  // handleSaveAll below used to loop over EVERY chart in `rowsByChart`, not
  // just the one the user actually worked on. Round 174's carry-forward
  // feature pre-populates rowsByChart for every chart that has today's OR
  // a prior day's rows, with rank left blank on carry-forward — so any
  // chart the user never touched this session still had payload.length
  // === 0 in saveRows (see parent), whose unconditional delete-before-
  // check then wiped that chart's real, already-saved data for today with
  // nothing re-inserted. touchedCharts tracks which charts were actually
  // edited in THIS popup session so handleSaveAll can skip (not delete,
  // not even call onSave for) every chart the user never touched.
  const [touchedCharts, setTouchedCharts] = useState(() => new Set());

  function setRows(newRows) {
    setRowsByChart((prev) => ({ ...prev, [activeChart]: newRows }));
    setTouchedCharts((prev) => (prev.has(activeChart) ? prev : new Set(prev).add(activeChart)));
  }
  function updateRow(i, field, value) {
    const next = [...rows];
    next[i] = { ...next[i], [field]: value };
    setRows(next);
  }
  // Round 177 — replaces round 174's moveRow (adjacent swap only) with a
  // real move-to-position, since a drag can drop a row anywhere in the
  // list, not just one slot up/down. Same deal as before: the new array
  // order IS the new sort_order, persisted on the next Save (see
  // saveRows' payload mapping above) — no separate "confirm order" step.
  function reorderRows(from, to) {
    if (from == null || to == null || from === to) return;
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setRows(next);
  }
  // Round 195 — appends a Rewind row back into the active chart's live
  // table. `keepRank` is true only for the "Today (before edit)" tab,
  // where the rank shown is real and worth restoring as-is (a fast
  // undo); the "Yesterday" tab always blanks the rank on restore, same
  // convention as the round-174 carry-forward fallback below — a prior
  // day's rank isn't necessarily today's, so it's left for the user to
  // retype rather than silently reused.
  function restoreRow(row, keepRank) {
    setRows([...rows, { track_title: row.track_title || "", artist: row.artist || "", rank: keepRank ? row.rank || "" : "", did: row.did || "" }]);
  }
  // Round 195 — recomputed live per render (not snapshotted like
  // rewindToday above) since "yesterday" is fixed data that can't change
  // while this popup is open; reuses the same prior-day lookup the
  // round-174 carry-forward fallback already relies on.
  const priorRows = (findPriorRows(entries || [], platform, activeChart, todayStr()) || [])
    .map((e) => ({ track_title: e.track_title || "", artist: e.artist || "", rank: e.rank != null ? String(e.rank) : "", did: e.did || "" }));
  // Round 182 — fix for "rows getting deleted, some retain, some don't"
  // (a real bug, not user error): this used to compute `next` off the
  // `rows` closure captured at the moment the DID input was blurred, then
  // call setRows(next) only after awaiting a network round-trip (the
  // releases lookup). Any edit made to this chart's rows WHILE that
  // lookup was in flight — typing in another row, adding/deleting a row,
  // dragging a reorder — got silently clobbered the instant this resolved
  // and wrote back its now-stale snapshot, overwriting whatever the user
  // had done in the meantime. Classic stale-closure race, and exactly
  // "quirky": only reproduces when a DID lookup happens to still be
  // pending when something else touches the same chart's rows. Fixed by
  // reading and writing through setRowsByChart's functional updater, so
  // this always applies its patch on top of whatever `rowsByChart` state
  // is CURRENT when the lookup resolves, not a snapshot from before it
  // started. Also now bails out safely (no-op) if the row at index `i`
  // no longer exists by then (e.g. it was deleted while the lookup was
  // in flight) instead of writing into an out-of-bounds hole.
  async function handleDidBlur(i, did, chart) {
    if (!did.trim()) return;
    const { data } = await supabase.from("releases").select("title, main_artist").eq("did", did.trim()).maybeSingle();
    if (!data) return;
    setRowsByChart((prev) => {
      const currentRows = prev[chart];
      if (!currentRows || !currentRows[i]) return prev;
      const next = [...currentRows];
      const row = { ...next[i] };
      if (!row.track_title) row.track_title = data.title;
      if (!row.artist) row.artist = data.main_artist;
      next[i] = row;
      return { ...prev, [chart]: next };
    });
    // Round 202 — this auto-fill is a real edit too; mark the chart touched
    // so a save afterward doesn't skip it (see touchedCharts above).
    setTouchedCharts((prev) => (prev.has(chart) ? prev : new Set(prev).add(chart)));
  }

  // Round 178 — fix for "rows aren't persisting after Save + reopen",
  // per explicit report. onSave (saveRows in the parent) is async — it
  // awaits the upsert, THEN calls the parent's load() to refresh
  // `entries`. This used to fire every chart's onSave with no await at
  // all (fire-and-forget) and close the popup immediately afterward:
  // closing unmounts this popup instantly, well before any of those
  // network round-trips even started resolving, so a quick reopen built
  // its initial rowsByChart from the parent's STILL-STALE `entries` prop
  // (the just-typed rows genuinely were saved server-side, just not
  // reflected back into this popup yet) — reading as "it didn't save".
  // Awaiting each save in sequence (not Promise.all) guarantees every
  // upsert AND its own reload have both finished — in particular the
  // LAST chart's reload only fires once every earlier chart's upsert has
  // already committed, so it reflects the complete picture — before
  // onClose() ever runs.
  const [saving, setSaving] = useState(false);
  async function handleSaveAll() {
    if (saving) return;
    setSaving(true);
    try {
      // Round 202 — only save charts the user actually touched this
      // session (see touchedCharts above). A chart sitting untouched in
      // rowsByChart is either today's already-saved data (nothing to do)
      // or a carry-forward preview with blank ranks (not real data yet)
      // — saving either one would hit saveRows' unconditional delete and
      // silently wipe that chart's existing rows for today.
      for (const [chart, chartRows] of Object.entries(rowsByChart)) {
        if (!touchedCharts.has(chart)) continue;
        await onSave(platform, chart, chartRows);
      }
      onClose();
    } catch {
      // Round 182 — saveRows now throws (after alerting) on a real
      // upsert failure instead of failing silently — catch it here so
      // the popup stays open (nothing was closed/lost) and the button
      // re-enables for another try, instead of the whole save flow
      // dying with an unhandled rejection.
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      {/* Round 202 — widened again (was maxWidth 1000, round 195) per
          direct report that the table's Song(200)/Artist(150)/Rank(60)/
          DID(100) columns — round 201's wider Song/Artist plus the
          existing Rewind panel — no longer fit without an internal
          horizontal scrollbar cutting off DID. "min(…, calc(100vw -
          40px))" matches the same responsive idiom this app's other
          popups already use (e.g. lib/NewArtistProfileTicketPopup.js). */}
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 0, width: isMobile ? "100%" : "min(1360px, calc(100vw - 40px))", maxHeight: "85vh", display: "flex", flexDirection: isMobile ? "column" : "row", overflow: "hidden" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ width: isMobile ? "100%" : 200, maxHeight: isMobile ? 140 : undefined, borderRight: isMobile ? "none" : "1px solid var(--border)", borderBottom: isMobile ? "1px solid var(--border)" : "none", overflowY: "auto", flexShrink: 0 }}>
          <div style={{ padding: 14, fontSize: 13, fontWeight: 800 }}>{platform}</div>
          {charts.map((c) => {
            const filled = (rowsByChart[c] || []).filter((r) => r.track_title).length;
            return (
              <button
                key={c}
                onClick={() => setActiveChart(c)}
                style={{
                  display: "block", width: "100%", textAlign: "left", padding: "8px 14px", fontSize: 11,
                  background: activeChart === c ? "var(--bg-hover)" : "transparent",
                  borderLeft: activeChart === c ? "3px solid var(--accent)" : "3px solid transparent",
                  border: "none", cursor: "pointer", color: activeChart === c ? "var(--accent)" : "var(--text)",
                }}
              >
                {c} {filled > 0 && <span style={{ color: "var(--success-fg)" }}>●</span>}
              </button>
            );
          })}
        </div>
        <div style={{ flex: 1, padding: 16, overflowY: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-faint)" }}>{activeChart}</div>
              {/* Round 155 item 1h — tool button placed right next to the
                  active chart's own tab name, not the topbar, per explicit
                  request ("so many of them"). Desktop only (isMobile check
                  above); simply doesn't render for a chart with no
                  confirmed URL yet (see lib/milestoneChartLinks.js's own
                  comment for the still-open list) rather than showing a
                  dead link. */}
              {!isMobile && chartLinks[activeChart] && (
                <a
                  href={chartLinks[activeChart]}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btnSmall}
                  style={{ textDecoration: "none", fontSize: 10, padding: "2px 8px" }}
                >
                  🔗 Tool
                </a>
              )}
              {/* Round 174 — off by default; per explicit request the
                  reorder controls (a drag handle per row, round 177) live
                  behind this toggle rather than always showing, one flag
                  for the whole popup (not per-chart) since switching tabs
                  is already a clean context break. */}
              <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: "var(--text-faint)", cursor: "pointer", userSelect: "none" }}>
                <input type="checkbox" checked={reorderMode} onChange={(e) => setReorderMode(e.target.checked)} />
                Reorder
              </label>
            </div>
            <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-faint)", fontSize: 18, cursor: "pointer" }}>✕</button>
          </div>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table} style={{ marginBottom: 10 }}>
              <thead><tr>{reorderMode && <th></th>}<th>Song</th><th>Artist</th><th>Rank</th><th>DID</th><th></th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={i}
                    // Round 177 — the row itself is the drop target (drag
                    // can start ONLY from the handle below, via its own
                    // draggable=true — the row isn't draggable as a
                    // whole, so clicking/typing in its inputs is
                    // unaffected). onDragOver must preventDefault or the
                    // browser never fires onDrop.
                    onDragOver={reorderMode ? (e) => e.preventDefault() : undefined}
                    onDrop={reorderMode ? (e) => { e.preventDefault(); reorderRows(dragIndex, i); setDragIndex(null); } : undefined}
                    style={reorderMode && dragIndex === i ? { opacity: 0.5 } : undefined}
                  >
                    {reorderMode && (
                      <td>
                        <span
                          draggable
                          onDragStart={() => setDragIndex(i)}
                          onDragEnd={() => setDragIndex(null)}
                          title="Drag to reorder"
                          style={{ display: "inline-flex", flexDirection: "column", gap: 3, padding: "6px 7px", border: "1px solid var(--border)", borderRadius: 4, cursor: "grab" }}
                        >
                          <span style={{ width: 13, height: 2, background: "var(--text-faint)", borderRadius: 1 }} />
                          <span style={{ width: 13, height: 2, background: "var(--text-faint)", borderRadius: 1 }} />
                          <span style={{ width: 13, height: 2, background: "var(--text-faint)", borderRadius: 1 }} />
                        </span>
                      </td>
                    )}
                    {/* Round 201 — Song is 2x, Artist 1.5x the app's
                        common 100px field unit (the DID field two
                        columns over is exactly that unit, unchanged) —
                        both now auto-grow in height via AutoGrowField
                        instead of scrolling sideways once text outruns
                        the width. */}
                    <td><AutoGrowField className={styles.input} style={{ padding: "4px 6px", fontSize: 12, width: 200 }} value={r.track_title} onChange={(e) => updateRow(i, "track_title", e.target.value)} /></td>
                    <td><AutoGrowField className={styles.input} style={{ padding: "4px 6px", fontSize: 12, width: 150 }} value={r.artist} onChange={(e) => updateRow(i, "artist", e.target.value)} /></td>
                    <td><input className={styles.input} style={{ padding: "4px 6px", fontSize: 12, width: 60 }} value={r.rank} onChange={(e) => updateRow(i, "rank", e.target.value)} /></td>
                    <td><input className={styles.input} style={{ padding: "4px 6px", fontSize: 12, width: 100 }} value={r.did} onChange={(e) => updateRow(i, "did", e.target.value)} onBlur={(e) => handleDidBlur(i, e.target.value, activeChart)} /></td>
                    <td><button onClick={() => setRows(rows.filter((_, idx) => idx !== i))} style={{ background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" }}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className={styles.btnSmall} onClick={() => setRows([...rows, { track_title: "", artist: "", rank: "", did: "" }])}>+ Add row</button>
          <div style={{ marginTop: 20, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
            <button className={styles.btnPrimary} onClick={handleSaveAll} disabled={saving} style={saving ? { opacity: 0.6, cursor: "not-allowed" } : undefined}>
              {saving ? "Saving…" : "Save All Charts"}
            </button>
          </div>
        </div>
        {/* Round 195 — Rewind panel sits right next to the main table,
            same as the chart-list sidebar on the other side, per explicit
            request. Stacks below on mobile since the whole popup already
            drops to a column layout there. */}
        <div style={{ width: isMobile ? "100%" : 240, maxHeight: isMobile ? 220 : undefined, borderLeft: isMobile ? "none" : "1px solid var(--border)", borderTop: isMobile ? "1px solid var(--border)" : "none", overflowY: "auto", flexShrink: 0, padding: 14 }}>
          <RewindPanel priorRows={priorRows} todayBefore={rewindToday[activeChart] || []} onRestore={restoreRow} />
        </div>
      </div>
    </div>
  );
}

// Round 195 — read-only reference list with a one-click restore per row;
// never auto-applies anything to the live table on its own. See the
// `rewindToday`/`priorRows` comments in ChartEntryPopup above for what
// each tab actually sources.
function RewindPanel({ priorRows, todayBefore, onRestore }) {
  const [tab, setTab] = useState("today");
  const list = tab === "today" ? todayBefore : priorRows;
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 8 }}>Rewind</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <button
          onClick={() => setTab("today")}
          className={styles.btnSmall}
          style={{ fontSize: 10, padding: "3px 8px", background: tab === "today" ? "var(--bg-hover)" : "transparent" }}
        >
          Today (before edit)
        </button>
        <button
          onClick={() => setTab("yesterday")}
          className={styles.btnSmall}
          style={{ fontSize: 10, padding: "3px 8px", background: tab === "yesterday" ? "var(--bg-hover)" : "transparent" }}
        >
          Yesterday
        </button>
      </div>
      {list.length === 0 && <div style={{ fontSize: 10, color: "var(--text-faint)" }}>Nothing here.</div>}
      {list.map((r, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, fontSize: 10, padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
          <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={`${r.track_title}${r.artist ? ` - ${r.artist}` : ""}`}>
            <span style={{ fontWeight: 700 }}>{r.rank || "–"}</span> {r.track_title}{r.artist ? ` - ${r.artist}` : ""}
          </div>
          <button
            title="Add this row back into the table"
            onClick={() => onRestore(r, tab === "today")}
            style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", flexShrink: 0, fontSize: 13 }}
          >
            ↩
          </button>
        </div>
      ))}
    </div>
  );
}
