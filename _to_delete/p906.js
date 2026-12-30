export const TEAMS = ["AR", "Marketing", "Design", "OPS", "Legal"];
export const TEAM_SUBTEAMS = {
  OPS: ["Youtube", "Publishing", "Operation"]
};
export function isOpsTeam(segment) {
  return segment === "OPS";
}
export function resolveTeamKey(team) {
  return team;
}
export function isExecutorSegment(profileSegment, executorTeam) {
  if (!executorTeam) return true;
  if (executorTeam === "OPS") return isOpsTeam(profileSegment);
  return profileSegment === executorTeam;
}
export const REPORTING_TEAMS = ["AR", "Marketing", "OPS", "Design", "Legal"];
export const TEAM_TICKET_TYPES = {
  OPS: [
    "phai_sinh",
    "manual_claim",
    "report_conflict",
    "upload_youtube",
    // Round 834 — Upload YouTube (calendar page)
    // Round 146 — artist_profile added: lib/ticketConfigs.js has always
    // set executorTeam: "OPS" for this type, but it was only ever listed
    // in AR's own array below (the requester side) — OPS's Tickets
    // switcher/index never actually showed it. Per explicit report ("it's
    // not there at the moment"), OPS gets it here too, matching the
    // config's own executorTeam.
    "artist_profile",
    "pitching_info",
    "pitching",
    // New Data Request sub-tickets (OPS-executed) — see lib/ticketConfigs.js
    "co_trong_net_youtube",
    "pre_order_itunes",
    "priority_sync_lyric",
    "mv_spotify",
    "discovery_mode_spotify",
    "sony_publish",
    "design",
    // Round 903 — Design request is open to every team (Design stays the executor)
    // Round 280 — Bổ Sung DATA, requester side (OPS picks the release,
    // AR is the executor who resolves the missing Metadata Checklist
    // fields — see app/tickets/bo-sung-data/page.js).
    "bo_sung_data",
    // Round 290 — Publishing, per explicit request ("add ops team as
    // executor beside legal"). OPS's Tickets switcher/index now lists it,
    // and app/tickets/publishing/page.js's PIC dropdown now offers OPS
    // profiles alongside Legal's. Note: ticket_tabs.executor_team (the
    // column the new-ticket notification trigger reads — see this file's
    // top comment) is a single text value and still reads 'Legal' only
    // for this type, so a new Publishing ticket still only pings Legal —
    // extending that to both teams would need its own schema change
    // (executor_team -> text[], or a join table), not done here since it
    // wasn't asked for explicitly.
    "publishing"
  ],
  AR: [
    "phai_sinh",
    "manual_claim",
    "report_conflict",
    "artist_profile",
    "phu_luc",
    "pitching_info",
    "pitching",
    // AR is the requester side of every new Data Request sub-ticket below
    "co_trong_net_youtube",
    "pre_order_itunes",
    "priority_sync_lyric",
    "mv_spotify",
    "discovery_mode_spotify",
    "sony_publish",
    "split_share",
    "phu_luc_mg",
    "phu_luc_publishing",
    "rights_declaration",
    // Round 645 — rights declarations are a ticket now (was the Rights workstation)
    // Round 72 — "Publishing", a genuinely separate ticket type from
    // Phụ Lục Publishing above, built the same way as plain "phu_luc" is
    // (own releases columns, no fixed executor team) — same AR + Legal
    // visibility as phu_luc, per explicit request to use it as the model.
    "publishing",
    // Round 105 — AR can now also create/see Stream Update, per explicit
    // request. stream_update has no requesterTeam/executorTeam split in
    // ticketConfigs.js (both null — single unified view, same as Marketing
    // already gets), so this is purely a visibility change: AR's /tickets
    // switcher now lists it, same generic list+form engine, no dual-view
    // logic to add since there wasn't any to begin with.
    "stream_update",
    // Round 280 — Bổ Sung DATA, executor side.
    "bo_sung_data",
    // Round 562 — AR is the REQUESTER of Booking Không Trong Package (Marketing executes it) — per
    // explicit request. See requesterTeam/executorTeam in lib/ticketConfigs.js and
    // DUAL_VIEW_EXECUTOR_TEAM in lib/notDoneCounts.js. Further per-team changes: Config > Team Access.
    "booking_not_in_package",
    "design"
    // Round 903
  ],
  // Round 106 item 4 — 2 new standalone ticket types, both single-unified-
  // view (requesterTeam/executorTeam null in ticketConfigs.js), Marketing
  // runs both start to finish, same as media_booking/stream_update already
  // above. Neither is wired into media_booking or the Booking Board.
  Marketing: ["media_booking", "stream_update", "youtube_ads", "booking_not_in_package", "design"],
  // Round 903 — design added
  Design: ["design"],
  // New Legal Request sub-tickets (Legal-executed) — see lib/ticketConfigs.js.
  // "phu_luc" added per explicit correction — "Phụ Lục Truyền Thông" was
  // never a separate ticket type, it IS Phụ Lục (just relabeled below for
  // clarity), and Legal had visibility into it under its old name, so this
  // keeps that visibility rather than losing it in the retirement.
  // "publishing" (round 72) added the same way, same reasoning as "phu_luc".
  // Round 82 item 3 — 3 new blank Legal Request-style ticket types.
  Legal: ["split_share", "phu_luc_mg", "phu_luc_publishing", "phu_luc", "publishing", "hop_dong_youtube", "hop_dong_publishing", "hop_dong_nhac_so", "design"]
  // Round 903 — design added
};
export const TICKET_TYPE_LABELS = {
  design: "Design",
  newrelease_upload: "Newrelease Upload",
  phai_sinh: "Ph\xE1i Sinh",
  // Batch Phái Sinh — round 33, one ticket for a whole bulk derivative-
  // tracklist request instead of one ticket per song (see
  // app/tickets/batch-phai-sinh/ and phai_sinh_batch_items in schema.sql).
  batch_phai_sinh: "Ph\xE1i Sinh (Batch)",
  media_booking: "Media Booking",
  manual_claim: "Manual Claim",
  report_conflict: "Report Conflict",
  artist_profile: "Artist Profile",
  // Relabeled per explicit correction — "Phụ Lục Truyền Thông" (one of the
  // round-24 placeholder Legal Request sub-tickets) was never actually a
  // separate thing from this ticket type; that placeholder is retired
  // (see GATE_TICKET_TYPES's comment in lib/GateFields.js) and this is
  // the real one. Route/data/behavior are all unchanged — label only.
  phu_luc: "Ph\u1EE5 L\u1EE5c Truy\u1EC1n Th\xF4ng",
  stream_update: "Stream Update",
  khac: "Kh\xE1c",
  pitching: "Pitching",
  pitching_info: "Pitching Info",
  // New Data Request / Legal Request sub-tickets — one per gate field, see
  // lib/GateFields.js's DATA_REQUEST_FIELDS/LEGAL_REQUEST_FIELDS for the
  // field this mirrors.
  co_trong_net_youtube: "C\xF3 Trong Net YouTube",
  pre_order_itunes: "Pre-order Itunes",
  priority_sync_lyric: "Priority Sync Lyric",
  mv_spotify: "Music Video on Spotify",
  discovery_mode_spotify: "Discovery Mode on Spotify",
  sony_publish: "Sony Publish",
  split_share: "Splitshare",
  phu_luc_mg: "Ph\u1EE5 L\u1EE5c MG",
  phu_luc_publishing: "Ph\u1EE5 L\u1EE5c Publishing",
  // Round 72 — a separate ticket type from Phụ Lục Publishing above, not
  // a relabel of it.
  publishing: "Publishing",
  // phu_luc_truyen_thong retired — see phu_luc's label above.
  // Round 82 item 3 — 3 new blank Legal Request-style ticket types.
  hop_dong_youtube: "H\u1EE3p \u0110\u1ED3ng Youtube",
  hop_dong_publishing: "H\u1EE3p \u0110\u1ED3ng Publishing",
  hop_dong_nhac_so: "H\u1EE3p \u0110\u1ED3ng Nh\u1EA1c S\u1ED1",
  rights_declaration: "X\xE1c nh\u1EADn b\u1EA3n quy\u1EC1n v\xE0 Th\xF4ng tin ph\xE1t h\xE0nh",
  // Round 645
  // Round 106 item 4 — new standalone ticket types, see ticketConfigs.js.
  youtube_ads: "YouTube Ads",
  booking_not_in_package: "Booking Kh\xF4ng Trong Package (Ngh\u1EC7 S\u0129 Tr\u1EA3)",
  // Round 280 — see app/tickets/bo-sung-data/page.js.
  bo_sung_data: "B\u1ED5 Sung DATA",
  upload_youtube: "Upload YouTube"
  // Round 834
};
export const TICKET_ROUTES = {
  design: "/tickets/design",
  newrelease_upload: "/tickets/newrelease-upload",
  upload_youtube: "/tickets/upload-youtube",
  // Round 834
  phai_sinh: "/tickets/phai-sinh",
  batch_phai_sinh: "/tickets/batch-phai-sinh",
  media_booking: "/tickets/media-booking",
  manual_claim: "/tickets/manual-claim",
  report_conflict: "/tickets/report-conflict",
  artist_profile: "/tickets/artist-profile",
  phu_luc: "/tickets/phu-luc",
  stream_update: "/tickets/stream-update",
  khac: "/tickets/khac",
  // Now has a dedicated bespoke list page (app/tickets/pitching/page.js) —
  // "move that to the ticket system" per explicit request. Was previously
  // "/tickets/pitching-ticket" with no page behind it (fell back to
  // /tickets if visited directly).
  pitching: "/tickets/pitching",
  pitching_info: "/tickets/pitching-info",
  co_trong_net_youtube: "/tickets/co-trong-net-youtube",
  pre_order_itunes: "/tickets/pre-order-itunes",
  priority_sync_lyric: "/tickets/priority-sync-lyric",
  mv_spotify: "/tickets/mv-spotify",
  discovery_mode_spotify: "/tickets/discovery-mode-spotify",
  sony_publish: "/tickets/sony-publish",
  split_share: "/tickets/split-share",
  phu_luc_mg: "/tickets/phu-luc-mg",
  phu_luc_publishing: "/tickets/phu-luc-publishing",
  publishing: "/tickets/publishing",
  // phu_luc_truyen_thong retired — see phu_luc's label above.
  // Round 82 item 3 — 3 new blank Legal Request-style ticket types.
  hop_dong_youtube: "/tickets/hop-dong-youtube",
  hop_dong_publishing: "/tickets/hop-dong-publishing",
  hop_dong_nhac_so: "/tickets/hop-dong-nhac-so",
  rights_declaration: "/tickets/khai-bao-ban-quyen",
  // Round 645
  // Round 106 item 4 — new standalone ticket types, see ticketConfigs.js.
  youtube_ads: "/tickets/youtube-ads",
  booking_not_in_package: "/tickets/booking-not-in-package",
  // Round 280 — see app/tickets/bo-sung-data/page.js.
  bo_sung_data: "/tickets/bo-sung-data"
};
export const SHARED_TICKET_TYPES = ["khac"];
export const TEAM_WORKSTATION_TYPES = {
  Marketing: ["booking", "package_price", "milestone", "cost_mkt", "non_package_booking"],
  OPS: ["upload", "pitching", "confirm", "pre_release", "stream", "milestone"],
  AR: ["pitching", "milestone"]
  // Round 645 — "rights" moved to the ticket type rights_declaration
};
export const WORKSTATION_TYPE_LABELS = {
  booking: "Booking",
  upload: "New Release Setup",
  // round 77 — relabeled from "Upload" per explicit request
  confirm: "Re-Check",
  pre_release: "Pre-release",
  pitching: "Pitching",
  stream: "Streaming",
  milestone: "Milestone",
  package_price: "Package Price Management",
  cost_mkt: "Cost Marketing",
  non_package_booking: "NON-PACKAGE BOOKING"
};
export const WORKSTATION_ROUTES = {
  booking: "/booking",
  upload: "/workstation/upload",
  confirm: "/workstation/confirm",
  pre_release: "/workstation/pre-release",
  pitching: "/workstation/pitching",
  stream: "/workstation/stream",
  milestone: "/workstation/milestone",
  package_price: "/workstation/package-price",
  cost_mkt: "/workstation/cost-mkt",
  non_package_booking: "/workstation/non-package-booking"
};
export function typesForTeam(mapping, team, isDev) {
  if (isDev) return [...new Set(Object.values(mapping).flat())];
  if (Array.isArray(team)) return [...new Set(team.flatMap((t) => mapping[resolveTeamKey(t)] || []))];
  return mapping[resolveTeamKey(team)] || [];
}
export const profileTeams = (p) => [...new Set([p?.segment, p?.segment2, ...Array.isArray(p?.segments_extra) ? p.segments_extra : []].filter(Boolean))];
export const hasTeam = (p, team) => profileTeams(p).includes(team);
export const anyTeam = (p, fn) => profileTeams(p).some((t) => fn(t));
export const profileSubteams = (p) => {
  const list = Array.isArray(p?.subteams) && p.subteams.length ? p.subteams : p?.subteam ? [p.subteam] : [];
  return [...new Set(list.filter(Boolean))];
};
export const hasSubteam = (p, name) => profileSubteams(p).includes(name);
