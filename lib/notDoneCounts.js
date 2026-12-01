import { supabase } from "./supabaseClient";
import { isExecutorSegment, anyTeam } from "./teamTypes";
import { seesAllTeams } from "./permissions";
import { isKhoNhacType } from "./phaiSinhTypes";
import { fetchAllRows } from "./helpers";
import { DSP_CHECK_FIELDS, isConfirmPhase1Done, isConfirmPhase2Done } from "./workstationDoneRules";

// Terminal statuses for the shared English vocab (REQUESTED/PROCESS/
// COMPLETE/REFUND/CANCELED). REFUND is terminal from the executor's side
// (they've handled it, kicked it back) but NOT from the requester's side
// (it's still their problem — needs fixing and resubmitting), so it
// counts toward "not done" only in the requester view.
const TERMINAL_EXECUTOR = ["COMPLETE", "CANCELED", "REFUND"];
const TERMINAL_REQUESTER = ["COMPLETE", "CANCELED"];

// Report Conflict uses its own Vietnamese vocab — "Từ chối" (Rejected) is
// its REFUND-equivalent, same asymmetric rule applies.
const TERMINAL_REPORT_CONFLICT_EXECUTOR = ["Hoàn thành", "Từ chối", "Hủy"];
const TERMINAL_REPORT_CONFLICT_REQUESTER = ["Hoàn thành", "Hủy"];

// Round 34 — Design's own vocabulary (REQUEST/PROCESS/PENDING/REVISE/
// COMPLETE/CANCEL, see lib/designFlow.js) doesn't fit TERMINAL_EXECUTOR/
// TERMINAL_REQUESTER above: "CANCEL" (no D) wouldn't match the generic
// "CANCELED" literal, and PENDING/REVISE are active work states (not a
// REFUND-style "kicked back, requester's problem now" state) — both count
// as "not done" for BOTH sides, no asymmetry like the generic types have.
const TERMINAL_DESIGN = ["COMPLETE", "CANCEL"];

// Which generic ticket types have a real requester/executor split, and
// which team is the executor — matches ticketConfigs.js. Bespoke types
// (design, media_booking, newrelease_upload, phu_luc) have no dual view
// of their own, always counted the executor way.
export const DUAL_VIEW_EXECUTOR_TEAM = {
  // Round 41 — Phái Sinh (Batch) merged into "phai_sinh" (Type = Kho
  // nhạc / Chuyển net / Takedown drives the batch flow within this one
  // tab now, see lib/phaiSinhTypes.js). Same OPS-executes/AR-requests
  // split as before; its "not done" COUNT is bespoke (see
  // ticketNotDoneCount below) — per explicit request, each Kho Nhạc-
  // family ticket's songs count as their own workload items, not the
  // parent ticket as one, while plain Phái sinh tickets still count 1
  // each same as any other generic type.
  phai_sinh: "OPS",
  manual_claim: "OPS",
  report_conflict: "OPS",
  artist_profile: "OPS",
  pitching_info: "AR",
  // Pitching now also has a dedicated ticket page (app/tickets/pitching)
  // in addition to the OPS-only Pitching Workstation — same dual view as
  // every other generic type: OPS executes, AR requests.
  pitching: "OPS",
  // New Data Request / Legal Request sub-tickets — matches
  // executorTeam in lib/ticketConfigs.js for each.
  co_trong_net_youtube: "OPS",
  pre_order_itunes: "OPS",
  priority_sync_lyric: "OPS",
  mv_spotify: "OPS",
  discovery_mode_spotify: "OPS",
  sony_publish: "OPS",
  split_share: "Legal",
  phu_luc_mg: "Legal",
  phu_luc_publishing: "Legal",
  // Round 82 item 3 — 3 new blank Legal Request-style ticket types, same
  // dual-view shape as split_share/phu_luc_mg/phu_luc_publishing above.
  hop_dong_youtube: "Legal",
  hop_dong_publishing: "Legal",
  hop_dong_nhac_so: "Legal",
  // Round 562 — AR requests, Marketing executes (matches ticketConfigs.js).
  booking_not_in_package: "Marketing",
  // phu_luc_truyen_thong retired (merged into "phu_luc" — see
  // GATE_TICKET_TYPES's comment in lib/GateFields.js). "phu_luc" itself
  // deliberately stays OUT of this map — no dual-view change requested,
  // it keeps its existing single flat view for everyone.
};

function isExecutorView(typeKey, profile) {
  const team = DUAL_VIEW_EXECUTOR_TEAM[typeKey];
  if (!team) return true; // no dual view for this type — always "executor" rules
  return seesAllTeams(profile) || anyTeam(profile, (s) => isExecutorSegment(s, team));
}

// Round 401 — daily digest's "Ticket Counter — Not Done" / "Workstation —
// Not Done" sections wanted to stop counting genuinely old backlog rows
// ("exclude anything (created or release date) before august of 2026").
// Threaded through as an OPTIONAL param, default undefined/null — every
// existing caller (TypeSwitcher's tab badges, app/workstation/page.js,
// app/tickets/page.js) keeps counting everything, unfiltered, exactly as
// before. Only the digest route (app/api/cron/daily-digest/route.js)
// passes a real sinceDate, scoped to just those two sections.
function scopeCreatedAt(query, sinceDate) {
  return sinceDate ? query.gte("created_at", sinceDate) : query;
}

// Same idea for the release-backed workstation counts, but keyed off
// release_date instead of created_at (these are "how much release work is
// still outstanding," not "how recently was this row created") — and a
// release with no release_date set yet is deliberately kept rather than
// excluded: an undated release isn't "before August," it's just not
// scheduled yet, and it's exactly the kind of thing this list should still
// surface as outstanding work.
function scopeReleaseDate(query, sinceDate) {
  return sinceDate ? query.or(`release_date.is.null,release_date.gte.${sinceDate}`) : query;
}

async function ticketNotDoneCount(typeKey, profile, sinceDate) {
  // Round 41 — Phái Sinh merged with the former Phái Sinh (Batch): plain
  // Phái sinh tickets count 1 each (normal terminal-status rule below);
  // Kho Nhạc-family tickets (Type = Kho nhạc / Chuyển net / Takedown)
  // instead count their phai_sinh_batch_items children — "treat each
  // children row a workload row aka N item rather 1 item per batch" per
  // the original explicit request, carried over unchanged by the merge.
  // Children have no REFUND-equivalent state, so COMPLETE/CANCELED are
  // terminal for both sides, same as before.
  if (typeKey === "phai_sinh") {
    const { data: tab } = await supabase.from("ticket_tabs").select("id").eq("key", "phai_sinh").single();
    if (!tab) return null;
    const { data: tickets } = await scopeCreatedAt(supabase.from("tickets").select("id, status, data").eq("tab_id", tab.id).is("deleted_at", null), sinceDate);
    if (!tickets) return 0;
    const executor = isExecutorView("phai_sinh", profile);
    const terminal = executor ? TERMINAL_EXECUTOR : TERMINAL_REQUESTER;
    const plainCount = tickets.filter((t) => !isKhoNhacType(t.data?.typeRequest) && !terminal.includes(t.status)).length;
    const batchTicketIds = tickets.filter((t) => isKhoNhacType(t.data?.typeRequest)).map((t) => t.id);
    let batchCount = 0;
    if (batchTicketIds.length > 0) {
      const { data: items } = await supabase.from("phai_sinh_batch_items").select("status").in("batch_ticket_id", batchTicketIds).is("deleted_at", null);
      batchCount = (items || []).filter((i) => !["COMPLETE", "CANCELED"].includes(i.status)).length;
    }
    return plainCount + batchCount;
  }

  // Round 428 — "i think it may be due to the long old tickets in the
  // request status that belong to old release still counting": Media
  // Booking's not-done count was only ever scoped by the TICKET's own
  // created_at (scopeCreatedAt below, same as every other generic type).
  // That's the wrong old-ness signal here — a Media Booking ticket can
  // sit open/REQUESTED indefinitely against a release from long ago
  // without its own created_at ever being touched again, or (less
  // obviously) get a fresh created_at from something unrelated to the
  // release's actual age. The real "is this old backlog" question for
  // this type is the underlying RELEASE's release_date, same idea as
  // workstationNotDoneCount's scopeReleaseDate branches use for
  // release-backed workstation rows. Tickets link to their release via
  // data.releaseId -> releases.did (see app/tickets/media-booking/
  // page.js's own RELEASE_COLUMNS_FOR_TICKETS/dids pattern — PostgREST
  // can't join ticket.data->>'releaseId' directly, so this is two
  // fetches + a JS-side map, same as that page does). A ticket whose
  // release can't be resolved (no releaseId, release since deleted) or
  // whose release has no release_date set yet is deliberately KEPT, not
  // excluded — same "don't drop what we can't verify / undated isn't
  // stale, it's just unscheduled" rule scopeReleaseDate documents above.
  if (typeKey === "media_booking") {
    const { data: tab } = await supabase.from("ticket_tabs").select("id").eq("key", "media_booking").single();
    if (!tab) return null;
    const { data: tickets } = await scopeCreatedAt(supabase.from("tickets").select("status, data").eq("tab_id", tab.id).is("deleted_at", null), sinceDate);
    if (!tickets) return 0;
    const executor = isExecutorView("media_booking", profile);
    const terminal = executor ? TERMINAL_EXECUTOR : TERMINAL_REQUESTER;
    const notDone = tickets.filter((t) => !terminal.includes(t.status));
    if (!sinceDate) return notDone.length;
    const dids = [...new Set(notDone.map((t) => t.data?.releaseId).filter(Boolean))];
    let releaseDateByDid = {};
    if (dids.length > 0) {
      const { data: rels } = await supabase.from("releases").select("did, release_date").in("did", dids);
      (rels || []).forEach((r) => { releaseDateByDid[r.did] = r.release_date; });
    }
    return notDone.filter((t) => {
      const releaseDate = releaseDateByDid[t.data?.releaseId];
      return !(releaseDate && releaseDate < sinceDate);
    }).length;
  }

  const { data: tab } = await supabase.from("ticket_tabs").select("id").eq("key", typeKey).single();
  if (!tab) return null;
  const { data: tickets } = await scopeCreatedAt(supabase.from("tickets").select("status").eq("tab_id", tab.id).is("deleted_at", null), sinceDate);
  if (!tickets) return 0;

  const executor = isExecutorView(typeKey, profile);
  if (typeKey === "report_conflict") {
    const terminal = executor ? TERMINAL_REPORT_CONFLICT_EXECUTOR : TERMINAL_REPORT_CONFLICT_REQUESTER;
    return tickets.filter((t) => !terminal.includes(t.status)).length;
  }
  if (typeKey === "design") {
    return tickets.filter((t) => !TERMINAL_DESIGN.includes(t.status)).length;
  }
  const terminal = executor ? TERMINAL_EXECUTOR : TERMINAL_REQUESTER;
  return tickets.filter((t) => !terminal.includes(t.status)).length;
}

// Workstations have no shared status field — "done" is bespoke per page,
// re-implemented here to match each page's own rule exactly.
const PITCHING_DONE_VALUE = "Đã pitching";
const PITCHING_CANCEL_VALUES = ["Không thực hiện", "Không hỗ trợ"];

async function workstationNotDoneCount(typeKey, sinceDate) {
  if (typeKey === "upload") {
    const { data } = await scopeReleaseDate(
      supabase.from("releases").select("upload_status, link_lbm, link_share, smartlink, link_preorder, gate_pre_order").eq("requested", true).is("cancelled_at", null),
      sinceDate
    );
    if (!data) return 0;
    return data.filter((r) => {
      if (r.upload_status === "Cancel") return false; // cancelled isn't "not done" work
      const keys = ["link_lbm", "link_share", "smartlink"];
      if (r.gate_pre_order === "true") keys.push("link_preorder");
      const pct = keys.filter((k) => r[k]).length / keys.length;
      return pct < 1;
    }).length;
  }

  if (typeKey === "pitching") {
    const { data: tab } = await supabase.from("ticket_tabs").select("id").eq("key", "pitching").single();
    if (!tab) return 0;
    const { data: tickets } = await supabase.from("tickets").select("data").eq("tab_id", tab.id).is("deleted_at", null);
    const dids = [...new Set((tickets || []).map((t) => t.data?.releaseId).filter(Boolean))];
    if (dids.length === 0) return 0;
    const { data: rels } = await scopeReleaseDate(
      supabase.from("releases").select("did, upc, priority_pitching, pitching_status_spotify, pitching_status_apple, pitching_status_nct, pitching_status_zing").in("did", dids),
      sinceDate
    );
    const releaseMap = {};
    (rels || []).forEach((r) => (releaseMap[r.did] = r));
    const rows = (tickets || []).map((t) => ({ ticket: t, release: releaseMap[t.data?.releaseId] })).filter((row) => row.release?.upc);

    function statusFor(release, key) {
      if (key === "priority") return release?.priority_pitching;
      if (key === "spotify") return release?.pitching_status_spotify;
      if (key === "apple") return release?.pitching_status_apple;
      if (key === "nct") return release?.pitching_status_nct;
      if (key === "zing") return release?.pitching_status_zing;
    }
    return rows.filter((row) => {
      const types = ["priority", "spotify", "apple", "nct", "zing"].filter((k) => row.ticket.data?.[k]); // round 79 — Apple joined as a real tracked platform
      if (types.length === 0) return false;
      const allCancel = types.every((k) => PITCHING_CANCEL_VALUES.includes(statusFor(row.release, k)));
      if (allCancel) return false;
      const allDone = types.every((k) => statusFor(row.release, k) === PITCHING_DONE_VALUE);
      return !allDone;
    }).length;
  }

  if (typeKey === "confirm") {
    // "Re-Check" is one TypeSwitcher tab covering both phases internally
    // — combine both phases' outstanding work into one figure.
    // Round 60 — fetchAllRows instead of a plain select(): this is a
    // whole-table read with no filter, subject to Supabase's default
    // 1000-row cap (see DATA_FIXES.md round 59/60).
    const { data } = await fetchAllRows(() =>
      scopeReleaseDate(
        supabase.from("releases").select([...DSP_CHECK_FIELDS, "link_lbm", "confirm_tag", "smartlink", "confirm_insta_sound", "confirm_tiktok_sound_updated", "confirm_smartlink_updated"].join(", ")).is("cancelled_at", null).order("id"),
        sinceDate
      )
    );
    if (!data) return 0;
    // Round 153 — confirm_tag ("Tag Confirm") added to Phase 1's rule to
    // match app/workstation/confirm/page.js's isDonePhase1 fix — every
    // Yes/No toggle on the tab must be Yes, not just the DSP-check bundle.
    const phase1NotDone = data.filter((r) => !isConfirmPhase1Done(r)).length;
    const phase2NotDone = data.filter((r) => !isConfirmPhase2Done(r)).length;
    return phase1NotDone + phase2NotDone;
  }

  if (typeKey === "pre_release") {
    // Round 60 — same fetchAllRows fix, same reason (whole-table read, no
    // filter, subject to the default 1000-row cap).
    // Round 158 — artist_pick_status dropped: moved to Re-Check Phase 2
    // (app/workstation/confirm/page.js), matching that page's own
    // isDone's field list, which now excludes it too. Not added to
    // confirm's phase2NotDone rule above — the field moved location, but
    // per the "move the column" request wasn't asked to also become part
    // of Phase 2's completion criteria, so it stays purely informational
    // there for now.
    const { data } = await fetchAllRows(() =>
      scopeReleaseDate(supabase.from("releases").select("canva_mv_status, canva_status, musixmatch_link, musixmatch_status, nct_lyric, zing_lyric").is("cancelled_at", null).order("id"), sinceDate)
    );
    if (!data) return 0;
    return data.filter((r) => !(r.canva_mv_status && r.canva_status && r.musixmatch_link && r.musixmatch_status && r.nct_lyric && r.zing_lyric)).length;
  }

  return null; // booking, package_price, stream, milestone — no "done" concept defined, skip
}

// Round 150 — load-reduction pass. TypeSwitcher (lib/TypeSwitcher.js) sits atop
// ~50 ticket/workstation pages and fires ONE getNotDoneCount call per sibling
// tab type on every mount (8-15 round trips per navigation); the workstation
// and tickets index/picker pages (app/workstation/page.js, app/tickets/page.js)
// independently re-run the same fan-out for the same types. Two branches above
// (confirm, pre_release) are each a full fetchAllRows over the entire releases
// table just to produce one number. None of that per-call cost changes here —
// this instead collapses HOW OFTEN it's paid: a short-TTL cache plus in-flight
// de-duplication, keyed per (kind, typeKey, profile), shared by every caller.
// Concurrent callers asking for the same count within the same tick piggyback
// on one in-flight request instead of firing separate ones; a completed result
// is served straight from cache for CACHE_TTL_MS after that. Transparent to
// every call site — TypeSwitcher, app/workstation/page.js, and
// app/tickets/page.js needed no changes. See project doc
// "load-reduction-additional-ideas.md" item 1 for the fuller writeup and the
// still-open follow-up (replacing the two full-table branches with a real
// server-side count).
// Round 490 — egress: 20s -> 5 min, and the settled value is also kept in
// localStorage (shared by all tabs, survives reloads), so a page reload or a
// second tab no longer re-runs the whole fan-out (several whole-releases-table
// selects). A badge number being up to 5 minutes old is fine; the page you open
// still loads its own live data.
const CACHE_TTL_MS = 5 * 60 * 1000;
function readStoredCount(key) {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(`vieent_ndc_${key}`);
    if (!raw) return undefined;
    const { v, e } = JSON.parse(raw);
    return e > Date.now() ? { value: v, expiresAt: e } : undefined;
  } catch { return undefined; }
}
function storeCount(key, value, expiresAt) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(`vieent_ndc_${key}`, JSON.stringify({ v: value, e: expiresAt })); } catch { /* quota / blocked */ }
}
const notDoneCountCache = new Map(); // key -> { promise } while in flight, or { value, expiresAt } once settled

function notDoneCountCacheKey(kind, typeKey, profile, sinceDate) {
  // Round 401 — sinceDate folded into the cache key so the digest route's
  // date-scoped calls (see scopeCreatedAt/scopeReleaseDate above) never
  // collide with, or get served, every other caller's unfiltered count —
  // each distinct sinceDate (including "none") gets its own cache entry.
  return `${kind}:${typeKey}:${profile?.id || "anon"}:${sinceDate || "all"}`;
}

// Escape hatch for a future round that wants an immediate badge refresh right
// after a mutating action, instead of waiting out the TTL. Not wired into any
// mutation site yet — deliberately out of scope for this round (see project
// doc); left here so that work doesn't also require touching this file again.
export function invalidateNotDoneCount(kind, typeKey, profile) {
  const k = notDoneCountCacheKey(kind, typeKey, profile);
  notDoneCountCache.delete(k);
  try { if (typeof window !== "undefined") window.localStorage.removeItem(`vieent_ndc_${k}`); } catch { /* ignore */ }
}

// Returns null (meaning "don't show a count") for anything without a
// defined done-rule, rather than a misleading 0.
//
// opts.sinceDate (optional, "YYYY-MM-DD") — Round 401: excludes rows older
// than this date (created_at for tickets, release_date for releases — see
// scopeCreatedAt/scopeReleaseDate above). Every existing caller omits this
// and keeps counting everything unfiltered; only the daily digest route
// passes it, scoped to just its two "— Not Done" sections.
export async function getNotDoneCount(kind, typeKey, profile, opts) {
  const sinceDate = opts?.sinceDate || null;
  const key = notDoneCountCacheKey(kind, typeKey, profile, sinceDate);
  const cached = notDoneCountCache.get(key) || readStoredCount(key);
  if (cached) {
    if (cached.promise) return cached.promise;
    if (cached.expiresAt > Date.now()) return cached.value;
  }

  const promise = (async () => {
    try {
      if (kind === "ticket") return await ticketNotDoneCount(typeKey, profile, sinceDate);
      return await workstationNotDoneCount(typeKey, sinceDate);
    } catch {
      return null;
    }
  })();

  notDoneCountCache.set(key, { promise });
  const value = await promise;
  const expiresAt = Date.now() + CACHE_TTL_MS;
  notDoneCountCache.set(key, { value, expiresAt });
  if (value !== null && value !== undefined) storeCount(key, value, expiresAt);
  return value;
}
