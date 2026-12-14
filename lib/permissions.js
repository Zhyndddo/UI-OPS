import { hasTeam, profileSubteams, hasSubteam } from "./teamTypes";
// Round 57 — the app's role model, made real. Was 3 flat tiers
// (exc/admin/dev) where "admin" barely did anything beyond one deadline-
// edit check, and Config itself had almost NO role gating at all — any
// logged-in exc-level user could open /config and edit Team (including
// granting themselves admin/dev), Package Terms, Media Booking Pricing,
// Platforms, etc. This file is the single source of truth for the new
// 4-tier model (exc < teamlead < admin < dev) and every capability check
// built on it — see DATA_FIXES.md round 57 for the full matrix and the
// reasoning behind each line.
//
// Every other file should import from here rather than comparing
// `profile.role` directly, so the matrix stays in exactly one place.

export const ROLES = ["exc", "teamlead", "admin", "superadmin", "dev"];   // Round 678 — superadmin: admin access, can hold several teams, can be assigned like an admin (unlike dev)
export const ROLE_LABELS = {
  exc: "Member",
  teamlead: "Team Lead",
  admin: "Admin",
  superadmin: "Super admin",
  dev: "Dev",
};
const ROLE_RANK = { exc: 0, teamlead: 1, admin: 2, superadmin: 3, dev: 4 };

// Round 726 — per-person extra permissions (profiles.extra_permissions, managed in Config > Team > "Quyền"). The ids are
// the names of the capability functions below (registry: lib/capabilities.js); each of them returns true for an extra.
export function hasExtra(profile, id) {
  return Array.isArray(profile?.extra_permissions) && profile.extra_permissions.includes(id);
}

export function roleRank(profile) {
  return ROLE_RANK[profile?.role] ?? -1;
}
export function roleAtLeast(profile, role) {
  return roleRank(profile) >= (ROLE_RANK[role] ?? Infinity);
}

export function isDev(profile) {
  return profile?.role === "dev";
}
export function isSuperAdmin(profile) {
  return profile?.role === "superadmin";
}
// Round 729 — "sees everything": dev AND Super admin (Super admin also appears in PIC lists, unlike dev). Use this for VIEW gates
// (cross-team lists, every sub-team column). Keep isDev for dev-only powers (system tabs, sessions, package runner, View As, making a Super admin).
export function seesAllTeams(profile) {
  return profile?.role === "dev" || profile?.role === "superadmin";
}
// Round 729 — who may set a person's second/extra teams (database guard: dev or Super admin)
export function canSetExtraTeams(profile) {
  return profile?.role === "dev" || profile?.role === "superadmin";
}
// "admin" in the everyday sense of the word: Admin or Super admin (NOT dev) — use where the code used to say role === "admin"
export function isAdminRole(profile) {
  return profile?.role === "admin" || profile?.role === "superadmin";
}
export function isAdminOrAbove(profile) {
  return roleAtLeast(profile, "admin");
}
export function isTeamLeadOrAbove(profile) {
  return roleAtLeast(profile, "teamlead");
}

// ── Capability checks — one per real gate in the app, named for what it
// actually unlocks so a reader doesn't have to reverse-engineer role
// names. Grouped to match the matrix in DATA_FIXES.md round 57. ──

// Phái Sinh / Batch Phái Sinh / Design tickets — editing a deadline once
// it's locked past the normal edit window. Was admin/dev; team leads now
// get this for their own team's tickets too (the actual page-level code
// still scopes "their own team" via the executor/segment check that was
// already there — this only adds teamlead to the rank check, it doesn't
// add cross-team reach).
export function canEditLockedDeadline(profile) {
  if (hasExtra(profile, "canEditLockedDeadline")) return true;
  return isTeamLeadOrAbove(profile);
}

// Config → Team: whether the tab is visible at all. Team leads see it
// scoped to their own segment (see scopeableTeamMembers below); admin/dev
// see everyone.
export function canManageTeamMembers(profile) {
  if (hasExtra(profile, "canManageTeamMembers")) return true;
  return isTeamLeadOrAbove(profile);
}
// Given the FULL profiles list, returns just the ones this profile is
// allowed to see/edit in Config → Team. Team leads: their own segment
// only (can't see or touch other teams). Admin/dev: everyone.
export function scopeableTeamMembers(profile, allProfiles) {
  if (isAdminOrAbove(profile)) return allProfiles;
  if (profile?.role === "teamlead") return allProfiles.filter((p) => p.segment === profile.segment);
  return [];
}
// Which roles this profile is allowed to SET on someone else, when
// creating/editing a team member — prevents privilege escalation (a team
// lead granting themselves admin, an admin minting a dev). dev is the
// only rank that can grant dev.
export function assignableRoles(profile) {
  if (isDev(profile)) return ROLES;
  if (isAdminOrAbove(profile)) return ["exc", "teamlead", "admin"];   // only a dev can make a Super admin
  if (profile?.role === "teamlead") return ["exc"];
  return [];
}

// Config's org-wide settings tabs — Lookup Options, Package Terms, Media
// Booking Pricing, Platforms, Design Types, Sizes, PIC Defaults, External
// Tool Links. These affect every team at once, so they're admin+ even
// though a team lead can manage their own team's people.
export function canManageOrgConfig(profile) {
  if (hasExtra(profile, "canManageOrgConfig")) return true;
  return isAdminOrAbove(profile);
}

// The 4 dev-only Config tabs (Notifications, Design Notifications,
// Sessions, Sidebar Label) plus "View As" impersonation and cross-team
// ticket/workstation/report visibility — unchanged from before this
// round, kept here so every call site references the same function
// instead of re-typing `profile?.role === "dev"`.
export function canImpersonate(profile) {
  if (hasExtra(profile, "canImpersonate")) return true;
  return isDev(profile);
}
export function canViewCrossTeam(profile) {
  if (hasExtra(profile, "canViewCrossTeam")) return true;
  return seesAllTeams(profile);
}
export function canManageDangerousConfig(profile) {
  if (hasExtra(profile, "canManageDangerousConfig")) return true;
  return isDev(profile);
}

// Round 58 — Package Runner (see app/package-runner/page.js): lets
// Marketing fast-track a release straight to a locked package without
// waiting on the real artist-facing magic-link flow, for the common case
// where Marketing already knows the answer up front (e.g. an evaluated
// release that's going to be Chỉ Phát Hành regardless). Was admin+ on the
// Marketing team specifically, plus dev unconditionally.
//
// Round 77 — item 4a: per explicit request, narrowed to dev only. Admins
// on Marketing (previously allowed) can no longer reach /package-runner —
// flagging this plainly since it's a real access change, not just a label
// tweak: anyone who was using this as a Marketing admin loses it and needs
// a dev to run it for them (or to be promoted) going forward.
export function canRunPackageSimulator(profile) {
  if (hasExtra(profile, "canRunPackageSimulator")) return true;
  return isDev(profile);
}

// Round 141 — Media Booking ticket (app/tickets/media-booking/page.js's
// PackageBuilderPopup): "for now", per explicit request, locked to
// Marketing admin+ (the segment that actually executes this ticket type —
// see isExecutorView on the same page) plus dev unconditionally, same
// "dev is a global bypass regardless of segment" pattern every other
// capability check here already follows. Everyone else can still see the
// ticket list/status/counts; only the package-building popup itself is
// gated by this.
// Round 581 — Marketing TEAM LEADS are executors of this ticket too: team lead and above, on the Marketing segment (was admin+).
export function canEditMediaBookingTicket(profile) {
  if (hasExtra(profile, "canEditMediaBookingTicket")) return true;
  return isDev(profile) || (hasTeam(profile, "Marketing") && isTeamLeadOrAbove(profile));
}

// Round 261 — subteam tagging. Original spec: "each subteam has their
// own is_subteam tag for a product that only they can see... only the
// team leader" can view/change it — deliberately NOT admin, "for now"
// ("the more subteam the more complicated and crowded the admin view").
// dev keeps the usual global-bypass exception every other check in this
// file already gives it (here: sees/edits every subteam's column, not
// just one — accepted since dev already gets everything else too).
//
// Round 262 follow-up — per explicit correction ("tags only for
// marketing please"), this whole release-level tagging mechanism is
// Marketing-only. OPS's Youtube/Publishing/Operation (lib/teamTypes.js's
// TEAM_SUBTEAMS) are what a profile's Subteam field picks from too, but
// they're a team-ASSIGNMENT concept only; they never get a release tag
// column. SUBTEAM_TAG_TEAM names the one team this mechanism actually
// applies to — every function below filters or gates on it.
//
// Round 291 — widened from "team lead only" to "anyone on that subteam"
// per explicit correction: the team-lead-only gate meant nobody could
// actually see/toggle their own subteam's column unless they were
// specifically ranked teamlead, so in practice it was only reachable by
// setting someone to admin (which isn't even the same gate — that just
// opens the separate view-only summary column below) or dev. Now any
// profile whose segment/subteam match — "exc" (Member) or teamlead, both
// ranks — gets the same view/edit access to their own subteam's column.
// admin is intentionally still excluded from this per-column gate unless
// their own subteam happens to match (same as anyone else) — admin's
// dedicated access is the read-only summary column below, unchanged.
//
// subteamName is the exact text a profile's own `subteam` field holds
// (see profiles.subteam, sql/pending/add-round261-subteam-tags.sql) —
// there's no fixed list of subteams, so this just compares strings.
export const SUBTEAM_TAG_TEAM = "Marketing";
function isOwnSubteam(profile, subteamName) {
  return hasTeam(profile, SUBTEAM_TAG_TEAM) && hasSubteam(profile, subteamName);   // Round 729 — any of the person's teams + any of their sub-team tags
}
export function canViewSubteamColumn(profile, subteamName) {
  return seesAllTeams(profile) || isOwnSubteam(profile, subteamName);
}
export function canEditSubteamColumn(profile, subteamName) {
  return canViewSubteamColumn(profile, subteamName); // same gate, for now — no view-only-but-can't-edit tier yet
}
// Which subteam column(s) THIS profile should see on the dashboard —
// dev gets every Marketing subteam that exists (allSubteams should
// already be pre-filtered to Marketing by the caller); anyone on
// Marketing with a subteam set — member or team lead — gets just their
// own (a 1-item list, or empty if they have no subteam set yet);
// everyone else — including someone on any other team — gets none.
export function visibleSubteamsFor(profile, allSubteams) {
  if (seesAllTeams(profile)) return allSubteams;
  if (hasTeam(profile, SUBTEAM_TAG_TEAM)) return profileSubteams(profile).filter((n) => !allSubteams || allSubteams.includes(n));
  return [];
}

// Round 262 item 2 — admin (strictly the "admin" rank — not teamlead,
// which is handled by visibleSubteamsFor above, and not dev, which
// already sees every column) gets ONE collapsed column for Marketing's
// subteams instead of one column per subteam, to keep the dashboard from
// getting "complicated and crowded" as more subteams are added — same
// reasoning Round 261 originally used to keep admin out of the
// per-subteam columns entirely. Clicking it opens a small view-only
// popup listing every one of Marketing's subteams — VIEW ONLY: per
// Round 261's explicit "let's not let them change, only the team leader"
// policy, which nothing in this request reversed (asked the user which
// they wanted; view-only was the recommendation, matching the stated
// "crowded admin view" rationale — editing is easy to add later if
// they change their mind, same gate shape as canEditSubteamColumn).
// teamName is still a parameter (not hardcoded inside) so a call site
// has to explicitly pass SUBTEAM_TAG_TEAM — makes it obvious at the call
// site that this is a Marketing-only feature, not a per-team one.
export function canViewSubteamSummaryColumn(profile, teamName) {
  return isAdminRole(profile) && hasTeam(profile, teamName);
}

// Round 294 — project rights-type tag (PRJ_INHOUSE/PRJ_LICENSED/
// PRJ_OWNED — see lib/projectRightsType.js), per explicit request from
// AR/OPS: "available for team ops and ar, role member to admin". Unlike
// Marketing's subteam-tag mechanism above (teamlead+ only), this one has
// no rank floor beyond holding a real profile — exc ("Member"), the
// lowest rank, already qualifies — it only checks team. dev keeps the
// usual global-bypass exception. View and edit share the same gate; no
// view-only tier requested here.
export function canViewProjectRightsType(profile) {
  if (hasExtra(profile, "canViewProjectRightsType")) return true;
  return isDev(profile) || hasTeam(profile, "OPS") || hasTeam(profile, "AR");
}
export function canEditProjectRightsType(profile) {
  if (hasExtra(profile, "canEditProjectRightsType")) return true;
  return canViewProjectRightsType(profile);
}

// Round 302 — the Releases dashboard's own PIC field (index page column +
// detail page header field). Round 300 originally built this reusing the
// New Release Setup / Upload workstation's PIC data (workstation_
// assignments, workstation="upload") — that was wrong: per explicit
// correction, "NEW release setup is for OPS, the dashboard and its detail
// pages is for AR" — two separate PICs. This is the AR one: its own
// releases.ar_pic_profile_id column, AR team (any role) + admin/dev, same
// "no rank floor beyond holding a real profile" shape as
// canView/EditProjectRightsType above. New Release Setup's own PIC stays
// exactly as it was (OPS, workstation_assignments) — untouched.
export function canViewReleaseArPic(profile) {
  if (hasExtra(profile, "canViewReleaseArPic")) return true;
  return isDev(profile) || isAdminOrAbove(profile) || hasTeam(profile, "AR");
}
// Round 476 — edit is AR team only (admin/dev no longer included); everyone
// signed in can still SEE it read-only via canViewReleaseArPicReadOnly.
export function canEditReleaseArPic(profile) {
  if (hasExtra(profile, "canEditReleaseArPic")) return true;
  return hasTeam(profile, "AR");
}

// Round 817 — pend / cancel / reopen a product (detail page tab "Dừng sản phẩm"): team lead of AR and above (Admin, Super admin, Dev).
export function canHoldRelease(profile) {
  if (hasExtra(profile, "canHoldRelease")) return true;
  return isDev(profile) || isAdminOrAbove(profile) || (hasTeam(profile, "AR") && isTeamLeadOrAbove(profile));
}

// Round 427 — "dashboard detail page PIC (currently only show for AR)
// now also show to anyone as read only (use role and team member)": the
// detail page's PIC pill (app/releases/[id]/page.js) used
// canViewReleaseArPic above to gate whether it rendered AT ALL, so
// anyone outside AR/admin/dev never saw it, editable or not. That edit
// gate is untouched — canEditReleaseArPic still means AR/admin/dev only
// — but the detail page now uses THIS separate, wide-open gate to decide
// whether to render the pill in the first place: any signed-in profile
// (any role, any team) sees it, and PicHeaderField's own canEdit={false}
// path (see that component below) already renders a plain read-only
// "PIC: <name>" pill with no edit control, so no new read-only rendering
// path was needed — just widening who gets to see the existing one.
// Deliberately NOT applied to the Releases dashboard INDEX page's own
// PIC column (app/releases/page.js's showArPicColumn) — the explicit
// request was "dashboard detail page" specifically, and the list page's
// column is a different surface with its own separate gate.
export function canViewReleaseArPicReadOnly(profile) {
  if (hasExtra(profile, "canViewReleaseArPicReadOnly")) return true;
  return !!profile?.id;
}

// Round 319 — unified release tags (PRJ/PUB/LBL required categories +
// freeform extras — see lib/releaseTags.js), replacing the index/detail
// pages' old PRJ-only mechanism above (canView/EditProjectRightsType,
// which stays exactly as-is — it's still the real gate for the 3 OTHER
// independent PRJ copies this round deliberately left untouched:
// app/new-release/page.js's own field, batch_phai_sinh_items, and the
// Phái Sinh ticket's own data). Per explicit spec: "any other tag beside
// marketing is shown to everyone (OPS + AR + MARKETING + LEGAL)" — Legal
// is newly added here versus the old PRJ-only gate. Marketing's own
// subteam tags (canViewSubteamColumn above) are a separate mechanism and
// stay Marketing-only, unaffected by this. View and edit share the same
// gate, same shape as the mechanism this replaces.
export function canViewReleaseTags(profile) {
  if (hasExtra(profile, "canViewReleaseTags")) return true;
  return isDev(profile) || ["OPS", "AR", "Marketing", "Legal"].includes(profile?.segment);
}
export function canEditReleaseTags(profile) {
  if (hasExtra(profile, "canEditReleaseTags")) return true;
  return canViewReleaseTags(profile);
}

// Round 222 — Performance report (the "Performance" tab on /report,
// app/report/page.js): accumulates one artist's or song's performance
// across the app (chart history, streaming, package cost) and can mint
// a temporary shareable link. Admin+ only, per explicit request — the
// broadest-reach rollup view in the app short of dev-only cross-team
// visibility, and the only place that can generate an external-facing
// link, so it's gated above the usual team-scoped reporting.
export function canViewPerformanceReport(profile) {
  if (hasExtra(profile, "canViewPerformanceReport")) return true;
  return isAdminOrAbove(profile);
}

// Round 161 — Mã PL (app/tickets/phu-luc/page.js) is normally
// auto-assigned by the per-label counter (see lib/phuLucCounter.js) and
// left alone — this gates the manual override for genuine exceptions. Per
// explicit request: AR admin+ (not the whole AR team — matches
// canEditMediaBookingTicket's "segment admin+" shape above), plus the
// WHOLE Legal team unconditionally (Legal is the executor team for this
// ticket type — see TEAM_TICKET_TYPES in lib/teamTypes.js — so any Legal
// member working the ticket can fix it, not just Legal admins), plus dev
// as the usual global bypass.
export function canEditPhuLucMaPL(profile) {
  if (hasExtra(profile, "canEditPhuLucMaPL")) return true;
  return isDev(profile) || hasTeam(profile, "Legal") || (hasTeam(profile, "AR") && isAdminOrAbove(profile));
}

// Round 306 — Secret Messages send access. Was dev-only, entirely tucked
// inside Config → Secret Messages. Per explicit "team-based allowance"
// request: any admin can now send (not just dev) — but see
// hasUnrestrictedSecretMessageReach right below, which is what actually
// decides whether that admin's reach is their own team only or everyone
// (dev's original reach). teamlead and below still can't send at all —
// "admin only" per the request.
export function canSendSecretMessages(profile) {
  if (hasExtra(profile, "canSendSecretMessages")) return true;
  return isDev(profile) || isAdminRole(profile);
}
// dev, and an admin on Legal specifically, get the same unrestricted reach
// Secret Messages always had when it was dev-only (any person/team/
// subteam/role, or everyone). Every other team's admin is scoped to just
// their own team — see lib/secretMessages.js's allowedSecretMessageTargetTypes/
// scopedSecretMessageProfiles/scopedSecretMessageSubteamChoices for what
// that scoping actually restricts on the compose form, and the same file's
// isSecretMessageInAdminScope for how it's applied to the sent-history list.
export function hasUnrestrictedSecretMessageReach(profile) {
  if (hasExtra(profile, "hasUnrestrictedSecretMessageReach")) return true;
  return isDev(profile) || (isAdminRole(profile) && hasTeam(profile, "Legal"));
}
