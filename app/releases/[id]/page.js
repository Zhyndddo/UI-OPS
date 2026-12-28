"use client";

import DateInput from "../../../lib/DateInput";
import AppShell from "../../../lib/AppShell";
import { notifyTeam } from "../../../lib/teamNoticeClient";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";
import { resolvePackageForRelease } from "../../../lib/resolvePackage";
import { fmtDate, vnDate, formatDetailText, fetchAllRows } from "../../../lib/helpers";
import { ensurePhuLucTicket } from "../../../lib/ensurePhuLucTicket";
import { GateFields, GateToggle, GateGrid, MARKETING_CHECKLIST_FIELDS, GATE_TICKET_TYPES, CO_TRONG_NET_DRAFT_DEFAULTS, GatePopupShell, GatePanelTrigger } from "../../../lib/GateFields";
import { META_ITEMS, REQUIRED_META_KEYS } from "../../../lib/metadataChecklist";
import { ChoiceToggle, GEN_AI_OPTIONS } from "../../../lib/SwitchControls";
import QuickCreate from "../../../lib/QuickCreate";
import { LabelInput } from "../../../lib/ReferenceInputs";
import ArtistTagInput from "../../../lib/ArtistTagInput";
const splitArtists = (v) => String(v || "").split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean);
import UrlField from "../../../lib/UrlField";
import LinkLbmSourceBadge from "../../../lib/LinkLbmSourceBadge";
import { validateLabelNameEdit } from "../../../lib/labelHelpers";
import { MV_TYPE_OPTIONS, LABEL_HOP_TAC_OPTIONS } from "../../../lib/pickerOptions";
import { hopTacTagStatus, hopTacStatusColor, publishingHdDone } from "../../../lib/labelHopTacStatus";
import PickSelect from "../../../lib/PickSelect";
import { TICKET_TYPE_LABELS, TEAMS, REPORTING_TEAMS, hasTeam, profileSubteams } from "../../../lib/teamTypes";
import { buildProductNote, buildLinkshareNote, LINKSHARE_TIKTOK_OPTIONS, LINKSHARE_FACEBOOK_OPTIONS, PRIORITY_MODE_WARNING } from "../../../lib/releaseNotes";
import { useAuth } from "../../../lib/AuthContext";
// Round 281 — audit log / requester attribution. Only logTicketCreate and
// logTicketStatusChange were used on this page at the time — this file had
// no deleted_at soft-delete writes and no pic_profile_id/deadline field
// updates to hang logTicketDelete/logPicReassign/logDeadlineChange off of.
// Round 300/302 added the first one — see updateArPic below — so
// logPicReassign is now imported too.
import { logTicketCreate, logTicketStatusChange, logPicReassign } from "../../../lib/auditLog";
import { isDev, seesAllTeams, isAdminOrAbove, canViewSubteamSummaryColumn, SUBTEAM_TAG_TEAM, canViewReleaseTags, canEditReleaseTags, canViewReleaseArPicReadOnly, canEditReleaseArPic, canHoldRelease } from "../../../lib/permissions";
import { ReleaseTagsRow, effectiveReleaseTags, getCategoryTag, getFreeTags, releaseTagInfo, releaseTagPillClass, resolveLblTag, effectiveSubteamTags, setSubteamTagValue, toggledSubteamTags } from "../../../lib/releaseTags";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import { rosterQuery } from "../../../lib/roster";
import { subteamTagPillClass, MARKETING_SUBTEAM_TAGS } from "../../../lib/projectTags";
import { runOne } from "../../../lib/packageSimulator";
import { fetchProductTagSets, ProductTagPills } from "../../../lib/productTags";
import { recomputeDid } from "../../../lib/didHelpers";
import RelatedDidField from "../../../lib/RelatedDidField";
import { CopyrightSummaryBar, CopyrightRowStatus } from "../../../lib/CopyrightRights";
import { copyrightChecklistIsComplete } from "../../../lib/copyrightChecklist";
import { findDuplicateTicketKeys } from "../../../lib/duplicateTicketGuard";
import DuplicateTicketWarning from "../../../lib/DuplicateTicketWarning";
import { ARTIST_VERIFY_CARD_TYPES, isArtistVerifyRowComplete, artistVerifyRequestTypeOf, artistVerifyKey, requestTypeLabel, REQUEST_TYPES, validateManagementFields, buildManagementTicketData } from "../../../lib/artistProfileRequestTypes";

// Round 415 (Phase 2) — the 5 Profile Management request-type keys, pulled
// once from REQUEST_TYPES' group tag rather than hardcoded here, so a
// future addition/removal to that list doesn't need a second edit site.
const MANAGEMENT_REQUEST_TYPE_KEYS = REQUEST_TYPES.filter((t) => t.group === "management").map((t) => t.key);
import { RELEASE_CRITICAL_FIELDS, notifyReleaseCriticalChange } from "../../../lib/releaseChangeNotify";
// Round 409 — auto-fires when an existing release's Category flips to
// "Remarketing" here, same hook point as notifyReleaseCriticalChange just
// above. See its own header comment for the full behavior.
import { ensureRemarketingIntPackage } from "../../../lib/remarketingIntPackage";
import RightsDeclarationBlock from "../../../lib/RightsDeclarationBlock";
import BookingSendCard from "../../../lib/BookingSendCard";
import LbmCard from "../../../lib/LbmCard";
import { lbmAutoCreate, lbmConnected } from "../../../lib/lbmAuto";
import { ReleaseInfoPanel } from "../../../lib/ReleaseInfoBoard";
import TgLinkNoticeButton from "../../../lib/TgLinkNoticeButton";
import styles from "../../shared.module.css";

import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import ReleaseChangeLog from "../../../lib/ReleaseChangeLog";
import ReleaseHoldTab from "../../../lib/ReleaseHoldTab";   // Round 817
import PackageRequestPopup from "../../../lib/PackageRequestPopup";   // Round 826
const TABS = [
  { key: "overview", label: "Tổng Hợp" },
  { key: "copyrights", label: "Copyrights" },
  { key: "info", label: "Hồ sơ phát hành" },   // Round 697 — step-2 release info form (answers, files, docs, AR confirm)
  { key: "url", label: "URL" },
  { key: "media_booking", label: "Media Booking" },
  { key: "pitching", label: "Pitching" },
  { key: "pre_release", label: "Pre-release & Note" },
  { key: "streaming_milestone", label: "Streaming/Milestone" },
  { key: "tasklist", label: "Tasklist" },
];

// Round 80 — "SENT TO MARKETING" is the new interlude stage between
// BRIEF & DATA and DEALING: entered the moment the Package Ticket is sent
// to Marketing, held while Marketing is still building it, and left for
// DEALING only once that Media Booking ticket is marked COMPLETE (see the
// media-booking ticket list's updateStatus). Treated identically to the
// other two pipeline stages everywhere in this file (still "no real
// package resolved yet").
const PIPELINE_STAGES = ["BRIEF & DATA", "SENT TO MARKETING", "DEALING"];

// Round 280 — moved to lib/metadataChecklist.js (imported below) so the
// new Bổ Sung DATA ticket type can read the exact same list/required set
// instead of duplicating it. No behavior change here — same objects, same
// values, just no longer defined twice.

export default function ReleaseDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  // Round 77 — item 4: both new Package Actions buttons below run the same
  // "simulation" commit Package Runner uses (lib/packageSimulator.js),
  // originally restricted to dev only (item 4a) to keep this access point
  // consistent with the dev-only Package Runner page.
  //
  // Round 83 item 1 — per explicit request, opened up to every AR team
  // member (any role tier, not just dev) since these buttons are AR's own
  // day-to-day tool, not a dev-only simulation shortcut. Package Runner
  // itself (the standalone page, see lib/permissions.js's
  // canRunPackageSimulator) is untouched — still dev/admin+Marketing only.
  const canSimulate = seesAllTeams(profile) || hasTeam(profile, "AR");
  // Round 121 — "reset to DEALING" undoes a resolved package decision
  // (e.g. one made via SEND INT SUPPORT PACKAGE, or a real artist pick),
  // admin+ only per explicit request — a step up from canSimulate, since
  // this is the undo for what those buttons do, not just another shortcut
  // to run one of them.
  const canResetToDealing = isAdminOrAbove(profile);
  const [release, setRelease] = useState(null);
  const [form, setForm] = useState(null);

  // Round 320 — this release's linked label row, just enough to
  // resolve/seed the LBL reference default (labels.default_lbl_tag) from
  // the header's Tags row edit — see resolveLblTag/updateReleaseTags.
  // Separate, lighter fetch from OverviewTab's own labelRow (that one's
  // scoped to the Hợp Tác display further down the page) since this
  // needs to be reachable from up here, where the header Tags editor
  // actually lives.
  const [lblLabelRow, setLblLabelRow] = useState(null);
  useEffect(() => {
    if (!supabase || !form?.label) { setLblLabelRow(null); return; }
    supabase.from("labels").select("id, default_lbl_tag").eq("label_name", form.label).maybeSingle()
      .then(({ data }) => setLblLabelRow(data || null));
  }, [form?.label]);

  // Round 162 — diff-based save. Tracks exactly which top-level `form` keys
  // the user has actually edited (via update()/updateArtistTags() below)
  // since the last successful save/load, so saveTab() can send ONLY those
  // fields to the DB instead of the entire in-memory `form` object. A ref
  // (not state) on purpose — updating it should never itself trigger a
  // re-render, it's only read at save time and by the realtime handler.
  //
  // Why this exists: saveTab() used to write `{ ...form, ... }` wholesale
  // on every save. `form` is only ever fully (re)loaded once per page
  // mount (the fetch effect below depends on `[id]` only) — so if this tab
  // sat open for a while, or a second tab/device changed the release in
  // the meantime, saving from here silently rolled every OTHER field back
  // to this tab's stale snapshot (reported as "URLs going missing after
  // input"). The realtime subscription below is supposed to keep `form`
  // current, but that only helps while the websocket connection is
  // actually alive — a dropped connection (laptop sleep, network blip)
  // leaves `form` stale with no signal that it's stale. Sending only the
  // fields this tab actually touched removes the danger even when that
  // happens: an untouched field is never part of the outgoing patch, so it
  // can't be rolled back no matter how stale the rest of `form` is.
  const dirtyKeysRef = useRef(new Set());
  const [pitchingTicket, setPitchingTicket] = useState(null);
  // Round 106 item 5 — 4 merged top-level keys (was 5) — see
  // lib/GateFields.js's PITCHING_TYPES comment for the merge mapping.
  const [pitchingTypesDraft, setPitchingTypesDraft] = useState({ priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false });
  // Round 97 — one Artist Profile ticket per ARTIST (a ticket is shaped
  // around a single artist), not one shared ticket for the whole release.
  // artistProfileTickets holds every existing one for this release.
  //
  // Round 414 — rework: artistProfileExistingKeys replaces the old
  // artistProfileTicketByArtist (keyed by artist name only) with a Set of
  // `${artistName}::${requestType}` — "already has a ticket" is now
  // checked PER REQUEST TYPE (Verification and NEW Profile independently),
  // not once per artist, per explicit spec ("only artist profile that
  // hasn't had a ticket of same type yet can show up here"). artistProfileDraft
  // replaces artistProfileVerifySelected/artistProfileTypesDraft — one
  // shared flat "selected names" list + one shared platform draft applied
  // to the whole batch — with a per-artist, per-type mini-form:
  // { [requestType]: { [artistName]: { checked, platforms: [], ...fields } } }.
  // No more "default every tag to selected" — each artist's info has to be
  // filled in individually now, so there's nothing useful to default.
  const [artistProfileTickets, setArtistProfileTickets] = useState([]);
  const artistProfileExistingKeys = new Set(artistProfileTickets.map((t) => artistVerifyKey(t.data?.artistName, artistVerifyRequestTypeOf(t))));
  const [artistProfileDraft, setArtistProfileDraft] = useState({ verification: {}, new: {} });
  function updateArtistProfileDraft(requestType, artistName, patch) {
    setArtistProfileDraft((prev) => ({
      ...prev,
      [requestType]: { ...prev[requestType], [artistName]: { ...(prev[requestType]?.[artistName] || { checked: false, platforms: [] }), ...patch } },
    }));
  }
  // Round 415 (Phase 2) — Profile Management: ONE shared platform picker
  // (not per-artist, not per-action — "first pick platform, then under it
  // is collapsable options") plus a per-action draft, keyed by request
  // type, holding that action's own checked flag + field values (some
  // scalar, some perPlatform objects — see FIELDS_BY_REQUEST_TYPE). No
  // dedup check for these 5 types, deliberately — see saveTab() below.
  const [managementPlatforms, setManagementPlatforms] = useState([]);
  const [managementDraft, setManagementDraft] = useState({});
  function updateManagementDraft(requestType, patch) {
    setManagementDraft((prev) => ({ ...prev, [requestType]: { ...(prev[requestType] || { checked: false }), ...patch } }));
  }
  // Round 167 — pilot of the "one ticket per key" rule (see
  // claude/one-ticket-per-key-rule.md): labels any artist+type saveTab()
  // found ALREADY had a ticket at the moment of a live re-check, right
  // before Save would have created a duplicate for them. Non-null shows
  // the warning-only popup (DuplicateTicketWarning) — no "create anyway"
  // bypass, per explicit request.
  const [artistProfileDuplicateWarning, setArtistProfileDuplicateWarning] = useState(null);
  const [tab, setTab] = useState("overview");
  // Round 86 follow-up item 3 — which team's note the top-right
  // ReleaseNotePanel is currently showing/editing (see NOTE_PANEL_TEAMS
  // below). Lives here, not in OverviewTab, since the panel itself renders
  // from this component.
  const [topNoteTeam, setTopNoteTeam] = useState(NOTE_PANEL_TEAMS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [packageItems, setPackageItems] = useState([]);
  const [bookingEntries, setBookingEntries] = useState([]);
  const [bookingCategories, setBookingCategories] = useState([]); // package_categories — for the Media Booking tab's per-Hạng-Mục summary
  const [magicLinkUrl, setMagicLinkUrl] = useState(null);
  const [hasMediaBookingTicket, setHasMediaBookingTicket] = useState(false);
  const [pkgPanel, setPkgPanel] = useState(false);   // Round 826 — "Gửi gói cho Marketing" panel
  // Full Media Booking ticket row (not just the existence boolean above) —
  // needed for the reopen/rebook cycle: reading its live status (to know
  // whether "Send Package" should be clickable again) and its data.feedback
  // (the artist's Feed Back submission from the magic link page, shown here
  // in a small box so AR can see what changed before resending).
  const [mediaBookingTicket, setMediaBookingTicket] = useState(null);
  const [pitchingInfoTicket, setPitchingInfoTicket] = useState(null);
  // One ticket per Data Request/Marketing Request/Legal Request field that
  // has a related ticket type (see lib/GateFields.js GATE_TICKET_TYPES) —
  // keyed by ticket TYPE key (e.g. "co_trong_net_youtube"), not gate field
  // key, so it can be handed straight to <GateFields ticketMap=.../>.
  const [gateTicketMap, setGateTicketMap] = useState({});
  // ticket_tabs row (id + default_status) per GATE_TICKET_TYPES ticket
  // type, keyed by ticket TYPE key — fetched once on load alongside
  // gateTicketMap above, so saveTab() below can create any missing gate
  // tickets without an extra read per type on every single save.
  const [gateTabsMap, setGateTabsMap] = useState({});
  // Round 86 item 5 — see lib/productTags.js
  const [productTagSets, setProductTagSets] = useState({});
  // Có Trong Net YouTube's own draft (Teaser/Official/Short from-to/Mô Tả)
  // — same "local draft state, only written on Save" pattern as
  // pitchingTypesDraft/artistProfileDraft above, seeded once from the
  // existing ticket's data (if any) once the batched gate-ticket fetch
  // below resolves.
  const [coTrongNetDraft, setCoTrongNetDraft] = useState(CO_TRONG_NET_DRAFT_DEFAULTS);
  // Round 105 — Send Upload's copyright gate needs to know whether EVERY
  // track's own checklist is complete for an EP/Album (Single instead
  // gates on the release-level `release.copyright_checklist`, no fetch
  // needed for that case). TracklistSection owns its own `tracks` state
  // locally and doesn't expose it upward, so this is an independent,
  // lightweight fetch of just the one column this gate needs — kept in
  // sync the same way TracklistSection keeps its own copy in sync
  // (re-fetches whenever the release id or track/copyright edits happen;
  // see the effect below and copyrightGateVersion, bumped by
  // TracklistSection via onCopyrightChange).
  const [trackCopyrightRows, setTrackCopyrightRows] = useState([]);
  const [copyrightGateVersion, setCopyrightGateVersion] = useState(0);
  const searchParams = useSearchParams();
  const mediaBookingSectionRef = useRef(null);
  const [autoScrolled, setAutoScrolled] = useState(false);

  // Round 79 — item 2: "pseudo package" — a single spun off from an EP/
  // Album can be linked (via Track DID, on the Overview tab) to its parent
  // product instead of going through the whole booking process itself.
  // Live-linked per explicit request: this always re-reads the parent's
  // CURRENT package/magic-link fresh, never a one-time copy, so it stays
  // accurate if the parent's package changes later. Debounced since the
  // search field's onChange fires on every keystroke.
  const [pseudoParent, setPseudoParent] = useState(null);
  const [pseudoParentMagicLink, setPseudoParentMagicLink] = useState(null);
  const [pseudoParentError, setPseudoParentError] = useState(null);
  useEffect(() => {
    if (!supabase) return;
    const did = (form?.pseudo_package_parent_did || "").trim();
    if (!did) { setPseudoParent(null); setPseudoParentMagicLink(null); setPseudoParentError(null); return; }
    const t = setTimeout(async () => {
      const { data: parent } = await supabase
        .from("releases")
        .select("id, did, title, main_artist, project_type, package_total_value, package_locked, pseudo_package_parent_did")
        .eq("did", did)
        .maybeSingle();
      if (!parent) { setPseudoParent(null); setPseudoParentMagicLink(null); setPseudoParentError("No release found with that DID."); return; }
      if (form?.did && parent.did === form.did) { setPseudoParent(null); setPseudoParentMagicLink(null); setPseudoParentError("A release can't be its own parent."); return; }
      if (parent.pseudo_package_parent_did) { setPseudoParent(null); setPseudoParentMagicLink(null); setPseudoParentError("That release is itself a pseudo-package track — link straight to the real EP/Album instead, not another track."); return; }
      setPseudoParent(parent);
      setPseudoParentError(null);
      const { data: link } = await supabase.from("magic_links").select("token").eq("release_id", parent.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      setPseudoParentMagicLink(link ? `${window.location.origin}/pick-package/${link.token}` : null);
    }, 400);
    return () => clearTimeout(t);
  }, [form?.pseudo_package_parent_did, form?.did]);

  // Round 86 item 5 — same batched fetch the dashboard uses, just for this
  // one release's pills.
  useEffect(() => {
    if (!supabase) return;
    fetchProductTagSets(supabase).then(setProductTagSets);
  }, []);

  // Round 300 — PIC field on the detail page. Originally built reusing
  // the New Release Setup / Upload workstation's PIC data
  // (workstation_assignments, workstation="upload") — corrected in Round
  // 302 per explicit follow-up: "shooot, dashboard PIC is AR team, can
  // you make the change, it's currently ops team members" / "NEW release
  // setup is for OPS, the dashboard and its detail pages is for AR". So
  // this is now its OWN, separate PIC — releases.ar_pic_profile_id, an AR
  // team field — not the Upload workstation's OPS one, which is untouched
  // and still lives entirely on app/workstation/upload/page.js. Also now
  // shown on the Releases dashboard index (app/releases/page.js), same
  // column, matching "the dashboard and its detail pages" together.
  const [arPicProfiles, setArPicProfiles] = useState([]);
  useEffect(() => {
    if (!supabase) return;
    rosterQuery(supabase, "email").order("name").then(({ data }) => {
      setArPicProfiles(filterProfilesByTeam(data || [], "AR"));
    });
  }, []);

  async function updateArPic(profileId) {
    const before = form.ar_pic_profile_id ?? null;
    logPicReassign({ actor: profile?.id, entity: "release", entityId: id, before, after: profileId || null });
    setForm((f) => ({ ...f, ar_pic_profile_id: profileId || null }));
    setRelease((r) => ({ ...r, ar_pic_profile_id: profileId || null }));
    await supabase.from("releases").update({ ar_pic_profile_id: profileId || null }).eq("id", id);
  }

  // Round 262 follow-up — Marketing's 4 tag names are a hardcoded
  // constant (lib/projectTags.js's MARKETING_SUBTEAM_TAGS), not read
  // from the SUBTEAM config table — see that file's header comment for
  // why. No fetch needed for the header's dev/admin popups anymore.
  const [tagPopupOpen, setTagPopupOpen] = useState(false);

  // Round 323 — freeform tags already in use elsewhere, for
  // ReleaseTagsRow's "+ tag" autocomplete (steers people toward reusing
  // an existing tag instead of minting a near-duplicate). Same "select
  // just the array column, capped, dedupe client-side" shape as the
  // Releases index's loadTagOptions() — not a real SELECT DISTINCT, just
  // a practical stand-in; see that function's own comment for why that's
  // an acceptable tradeoff here.
  const [freeTagOptions, setFreeTagOptions] = useState([]);
  useEffect(() => {
    if (!supabase) return;
    supabase.from("releases").select("tags").not("tags", "is", null).limit(5000).then(({ data }) => {
      const set = new Set();
      (data || []).forEach((r) => getFreeTags(r.tags).forEach((t) => set.add(t)));
      setFreeTagOptions([...set].sort());
    });
  }, []);

  // Round 323 — Marketing's per-subteam tag control, moved from its old
  // separate eyebrow spot into the unified Tags row (ReleaseTagsRow's
  // `children` slot) as one more "pick tag," per explicit request
  // ("move the marketing tag to the tag row as one of the pick tag, not
  // the free one"). Still renders differently by who's looking — dev
  // (edits any subteam, small popup), anyone on Marketing with a
  // subteam set (their own on/off toggle), an admin whose team has
  // subteams (read-only summary popup) — but the old catch-all "anyone
  // else sees read-only pills" branch is gone: per the system's own
  // stated rule ("marketing is just there own thing, no show to
  // others"), a non-Marketing/non-dev/non-admin-of-Marketing viewer now
  // sees nothing here at all, same as they already see nothing for
  // Marketing's subteam columns on the Releases index.
  function renderSubteamTagControl() {
    if (seesAllTeams(profile)) {   // Round 729 — dev AND Super admin edit every sub-team tag
      return (
        <DevSubteamTagButton
          form={form}
          subteamNames={MARKETING_SUBTEAM_TAGS}
          open={tagPopupOpen}
          onToggleOpen={() => setTagPopupOpen((o) => !o)}
          onClose={() => setTagPopupOpen(false)}
          onToggleTag={toggleSubteamTag}
        />
      );
    }
    // Round 729 — sub-teams are tags now: one toggle per Marketing tag the person carries (any of their teams)
    const ownMarketingTags = hasTeam(profile, SUBTEAM_TAG_TEAM) ? profileSubteams(profile).filter((n) => MARKETING_SUBTEAM_TAGS.includes(n)) : [];
    if (ownMarketingTags.length > 0) {
      return (
        <>
          {ownMarketingTags.map((tag) => (
            <SubteamHeaderToggle
              key={tag}
              name={tag}
              on={effectiveSubteamTags(form).includes(tag)}
              onClick={() => toggleSubteamTag(tag)}
            />
          ))}
        </>
      );
    }
    if (canViewSubteamSummaryColumn(profile, SUBTEAM_TAG_TEAM)) {
      return (
        <ReadOnlySubteamSummaryButton
          form={form}
          subteamNames={MARKETING_SUBTEAM_TAGS}
          open={tagPopupOpen}
          onToggleOpen={() => setTagPopupOpen((o) => !o)}
          onClose={() => setTagPopupOpen(false)}
        />
      );
    }
    return null;
  }

  // Round 105 — Send Upload's copyright gate, EP/Album half. Only fetches
  // when it's actually not a Single (no point querying release_tracks for
  // a product type that has none) — re-fetches whenever the release id
  // changes, the product type flips into EP/Album, or copyrightGateVersion
  // is bumped (TracklistSection calls onCopyrightChange after any track's
  // checklist edit or "Copy to all tracks," so this stays live without
  // needing to lift TracklistSection's whole `tracks` state up here).
  useEffect(() => {
    if (!supabase || !id) return;
    if (!form || form.single_album_ep === "Single" || !form.single_album_ep) { setTrackCopyrightRows([]); return; }
    supabase.from("release_tracks").select("id, copyright_checklist").eq("release_id", id).then(({ data }) => setTrackCopyrightRows(data || []));
  }, [id, form?.single_album_ep, copyrightGateVersion]);

  useEffect(() => {
    if (!supabase || !id) return;
    supabase
      .from("releases")
      .select("*")
      .eq("id", id)
      .single()
      .then(async ({ data, error: err }) => {
        if (err) { setError(err.message); return; }
        setRelease(data);
        setForm(data);
        // Fresh load — nothing edited yet against this baseline.
        dirtyKeysRef.current = new Set();

        // Round 430 — "Chosen Package — Itemized" below (and bookedFor())
        // used to read release_package_items, a one-time snapshot copied
        // in at confirmChoice()/artist-pick time and never touched again —
        // so any number Marketing later changed via the Package Builder's
        // Summarize (media_booking_package_lines, the live source of
        // truth the Booking Board and Package Builder both read) never
        // reached this page. That's why the team's fix "isn't saving" here
        // — it saved fine, this table just kept showing the old snapshot.
        // Same staleness Round 168 already fixed on the artist-facing
        // pick-package page; same fix here — read the confirmed package's
        // LIVE lines instead of the frozen snapshot. Matched by name
        // against project_type, which is set straight to "INT MEDIA" once
        // that follow-up is locked in (see sendIntPackage below), so no
        // separate override is needed here the way pick-package's
        // followUpBuilt handles it.
        // Round 514 — resolve like the Booking Board (INT MEDIA is stored as "Internal Package" since Round 501).
        const { data: confirmedPkgs } = await supabase
          .from("media_booking_packages")
          .select("*, media_booking_package_lines(*)")
          .eq("release_id", id)
          .order("sort_order", { foreignTable: "media_booking_package_lines" });
        const confirmedPkg = resolvePackageForRelease(data.project_type, confirmedPkgs || []);
        if (confirmedPkg) {
          const { data: pkgCats } = await supabase.from("package_categories").select("id, name");
          const categoryNameById = {};
          (pkgCats || []).forEach((c) => (categoryNameById[c.id] = c.name));
          setPackageItems(
            (confirmedPkg.media_booking_package_lines || []).map((l) => ({
              id: l.id,
              category: (categoryNameById[l.category_id] || l.platform || "—") + (l.brand ? ` — ${l.brand}` : ""),
              unit: l.unit,
              quantity: l.quantity,
              detail: l.detail,
              amount: l.amount,
            }))
          );
        } else {
          setPackageItems([]);
        }

        // Round 260 — automatic Indie-channel flag, ported in Round 262 to
        // write subteam_tags.INDIE instead of the retired single-cycling
        // project_tag column. Fires only when nobody has ever manually
        // (or automatically) touched this release's INDIE subteam tag yet
        // (subteam_tags_locked.INDIE not true — see sql/pending/
        // add-round262-subteam-rework.sql). "Any booking package that has
        // a number for indie channel" is read here as:
        // media_booking_package_categories.total_posts or
        // media_booking_package_lines.quantity > 0 on a row whose brand
        // mentions "Indie" — the closest join available, since there's no
        // real FK from a package line back to booking_channels (whose own
        // "brand" column is the real INDIE/VPOP/ENVI/VIEENT grouping this
        // tag is modeled on). Once it fires, subteam_tags_locked.INDIE
        // flips to true so this never re-fires or overwrites a later
        // manual change — same lock toggleSubteamTag below sets on a
        // manual pick. NOTE: this only runs when someone actually opens
        // THIS release's detail page (no DB trigger backing it) —
        // flagged as worth confirming against live data, couldn't verify
        // the brand-text vocabulary or test this join without a live DB
        // connection.
        if (!(data.subteam_tags_locked || {}).INDIE) {
          // Round 442 — media_booking_package_categories is now
          // package-scoped, so this release-wide query can return one row
          // PER PACKAGE for the same indie brand. Left unfiltered by
          // package_id on purpose: hasIndieCategory below is a plain
          // .some() presence check ("does ANY package have a real indie
          // number"), not a sum, so extra per-package rows don't change
          // the result — any package having indie content is enough to
          // fire this auto-tag, same as before this round.
          const [catRes, pkgRes] = await Promise.all([
            supabase.from("media_booking_package_categories").select("total_posts, brand").eq("release_id", id).ilike("brand", "%indie%"),
            supabase.from("media_booking_packages").select("id, media_booking_package_lines(quantity, brand)").eq("release_id", id),
          ]);
          const hasIndieCategory = (catRes.data || []).some((r) => (r.total_posts || 0) > 0);
          const hasIndieLine = (pkgRes.data || []).some((pkg) =>
            (pkg.media_booking_package_lines || []).some((l) => (l.brand || "").toLowerCase().includes("indie") && (l.quantity || 0) > 0)
          );
          if (hasIndieCategory || hasIndieLine) {
            // Round 321 — storage folded into releases.tags (see
            // lib/releaseTags.js's setSubteamTagValue); subteam_tags_locked
            // stays exactly as it was, unrelated to this fold.
            const nextTags = setSubteamTagValue(data, "INDIE", true);
            const nextLocked = { ...(data.subteam_tags_locked || {}), INDIE: true };
            await supabase.from("releases").update({ tags: nextTags, subteam_tags_locked: nextLocked }).eq("id", id);
            setForm((f) => ({ ...f, tags: nextTags, subteam_tags_locked: nextLocked }));
            setRelease((r) => ({ ...r, tags: nextTags, subteam_tags_locked: nextLocked }));
          }
        }
        // Round 151 — load-reduction pass, release detail page. This block
        // used to look up each of the 4 fixed ticket-tab ids (pitching,
        // pitching_info, artist_profile, media_booking) one at a time —
        // each its own round trip — THEN fetch that type's tickets, THEN
        // move to the next type, all sequentially, before even getting to
        // the already-batched gate-tabs fetch below. None of these 4
        // lookups depend on each other (each only needs `data.did`, which
        // is already in hand), so folded them into the SAME batched
        // ticket_tabs lookup the gate-types fetch already used — one
        // query for every tab id (fixed + gate + publishing) instead of 5
        // separate ones. See project doc "booking-board-lazy-load-pitch.md"
        // for the fuller writeup (this page's mount effect was audited
        // there for side effects — none of these 4 fetches has one, they're
        // pure existence/display reads — but the audit didn't check
        // sequential-vs-parallel efficiency, which is what this fixes).
        const gateTicketTypeKeys = [...new Set(Object.values(GATE_TICKET_TYPES))];
        const fixedTabKeys = ["pitching", "pitching_info", "artist_profile", "media_booking", "publishing"];
        const allTabKeys = [...new Set([...fixedTabKeys, ...gateTicketTypeKeys])];
        const { data: allTabs } = await supabase.from("ticket_tabs").select("id, key, default_status").in("key", allTabKeys);
        const tabByKey = {};
        (allTabs || []).forEach((t) => (tabByKey[t.key] = t));

        // Every ticket-fetch below only depends on a tab id (already in
        // hand) and `data.did`/`data.id` — none depend on each other or on
        // one another's results, so they all fire concurrently instead of
        // one after another.
        const [pitchingRes, pitchingInfoRes, artistProfileRes, mediaBookingRes, gateRes, publishingRes] = await Promise.all([
          tabByKey.pitching
            ? supabase.from("tickets").select("*").eq("tab_id", tabByKey.pitching.id).eq("data->>releaseId", data.did).is("deleted_at", null).limit(1)
            : Promise.resolve({ data: null }),
          tabByKey.pitching_info
            ? supabase.from("tickets").select("id").eq("tab_id", tabByKey.pitching_info.id).eq("data->>releaseId", data.did).is("deleted_at", null).limit(1)
            : Promise.resolve({ data: null }),
          tabByKey.artist_profile
            ? supabase.from("tickets").select("*").eq("tab_id", tabByKey.artist_profile.id).eq("data->>releaseId", data.did).is("deleted_at", null)
            : Promise.resolve({ data: null }),
          tabByKey.media_booking
            ? supabase.from("tickets").select("id, status, status_log, data").eq("tab_id", tabByKey.media_booking.id).eq("data->>releaseId", data.did).is("deleted_at", null).limit(1)
            : Promise.resolve({ data: null }),
          gateTicketTypeKeys.some((k) => tabByKey[k])
            ? supabase.from("tickets").select("*").in("tab_id", gateTicketTypeKeys.filter((k) => tabByKey[k]).map((k) => tabByKey[k].id)).in("data->>releaseId", [data.did, data.id].filter(Boolean)).is("deleted_at", null)
            : Promise.resolve({ data: null }),
          // Round 86 item 4 — Publishing is matched by data.releaseId ===
          // the release's own id (its real UUID/PK), NOT its did like every
          // other gate-linked type — see app/tickets/publishing/page.js.
          tabByKey.publishing
            ? supabase.from("tickets").select("*").eq("tab_id", tabByKey.publishing.id).eq("data->>releaseId", data.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1)
            : Promise.resolve({ data: null }),
        ]);

        // Fetch the real Pitching ticket for this release, if one exists.
        const pitchingFound = pitchingRes.data?.[0] || null;
        setPitchingTicket(pitchingFound);
        if (pitchingFound) setPitchingTypesDraft({ priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false, ...pitchingFound.data });

        // Pitching Info (AR's genre/mood/DSP tagging ticket) — the New
        // Release create form already auto-sends this the moment Priority
        // or Spotify is ticked, but that side effect didn't exist here on
        // the detail page, so releases edited after creation could tick
        // Priority later and nothing would ever notify AR. Fetch existing
        // state so the button below can tell "already sent" from "not yet".
        setPitchingInfoTicket(pitchingInfoRes.data?.[0] || null);

        // Round 97 — idempotency check for Artist Profile, now per-artist:
        // fetch EVERY ticket for this release (not just the first one) so
        // ArtistProfileVerifyPanel can show "✓ already sent" per artist
        // tag individually. artistProfileTypesDraft is left at its
        // all-false default here — it only feeds NEW tickets going
        // forward (see saveTab() below), each existing ticket's own
        // platform picks are edited on /tickets/artist-profile itself.
        setArtistProfileTickets(artistProfileRes.data || []);

        // The real gate for "Send Package Ticket" — whether a Media
        // Booking ticket for this release ACTUALLY exists right now, not
        // the release.package_ticket_sent flag (imported releases don't
        // always have that flag mapped, so it can't be trusted alone).
        const mbFound = mediaBookingRes.data?.[0] || null;
        setHasMediaBookingTicket(!!mbFound);
        setMediaBookingTicket(mbFound);

        // Data Request / Marketing Request / Legal Request sub-tickets —
        // one batched fetch for all 10 mapped types at once (see
        // GATE_TICKET_TYPES in lib/GateFields.js), rather than 10 separate
        // round trips like the older per-field fetches above.
        if (gateTicketTypeKeys.some((k) => tabByKey[k])) {
          const tabIdToKey = {};
          const tabsMap = {};
          gateTicketTypeKeys.forEach((k) => {
            if (!tabByKey[k]) return;
            tabIdToKey[tabByKey[k].id] = k;
            tabsMap[k] = { id: tabByKey[k].id, default_status: tabByKey[k].default_status };
          });
          setGateTabsMap(tabsMap);
          const map = {};
          (gateRes.data || []).forEach((t) => {
            const key = tabIdToKey[t.tab_id];
            // If somehow more than one exists for a type, keep the newest.
            if (key && (!map[key] || new Date(t.created_at) > new Date(map[key].created_at))) map[key] = t;
          });
          if (publishingRes.data?.[0]) map.publishing = publishingRes.data[0];
          setGateTicketMap(map);
          if (map.co_trong_net_youtube) {
            setCoTrongNetDraft({ ...CO_TRONG_NET_DRAFT_DEFAULTS, ...map.co_trong_net_youtube.data });
          }
        }
      });
    supabase
      .from("media_booking_entries")
      .select("*")
      .eq("release_id", id)
      .then(({ data }) => setBookingEntries(data || []));
    supabase
      .from("package_categories")
      .select("id, name")
      .order("sort_order")
      .then(({ data }) => setBookingCategories(data || []));
    // Magic links never expire once created — fetch the most recent one so
    // it shows up on return visits instead of only right after generating.
    supabase
      .from("magic_links")
      .select("token")
      .eq("release_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.token) setMagicLinkUrl(`${window.location.origin}/pick-package/${data.token}`);
      });

    // Live updates — e.g. an artist picking a package on the magic-link
    // page should show up here without a manual refresh. Only patches
    // fields the user isn't actively editing (per dirtyKeysRef, Round 162),
    // so it won't stomp on in-progress typing in another tab — this used to
    // just be a comment's claim without matching code (the merge below was
    // unconditional over every key in payload.new), fixed alongside the
    // saveTab() diff-based-save change since both bugs come from the same
    // root cause (this page never distinguished "locally edited" from
    // "not yet saved").
    const channel = supabase
      .channel(`release-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "releases", filter: `id=eq.${id}` },
        (payload) => {
          const incoming = { ...payload.new };
          dirtyKeysRef.current.forEach((k) => delete incoming[k]);
          setRelease((r) => (r ? { ...r, ...incoming } : payload.new));
          setForm((f) => (f ? { ...f, ...incoming } : payload.new));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  function update(key, value) {
    dirtyKeysRef.current.add(key);
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  // Round 97 — Main/Feature Artist tags. main_artist/feature_artist stay
  // auto-derived (joined with ", ") from the tags for DID re-derivation
  // and every other existing string-based reader — same idiom as the New
  // Release create form's updateArtistTags.
  function updateArtistTags(tagsKey, textKey, tags) {
    dirtyKeysRef.current.add(tagsKey);
    dirtyKeysRef.current.add(textKey);
    setForm((f) => ({ ...f, [tagsKey]: tags, [textKey]: tags.join(", ") }));
    setSaved(false);
  }

  // Round 97 — Artist Profile Verify's artist tag list, same shape as the
  // New Release create form. Round 414 — no more "default every tag to
  // checked" effect: each artist's per-type info has to be filled in by
  // hand now (see updateArtistProfileDraft above), so there's nothing
  // useful to default.
  const artistProfileArtistTags = [...new Set([...(form?.main_artist_tags || []), ...(form?.feature_artist_tags || [])])];

  // Round 880 — the fixed header shows the product on TWO lines: line 1 = title, line 2 = main artist (+ " ft. " feature artist when there is one)
  const featureNames = ((form?.feature_artist_tags && form.feature_artist_tags.length ? form.feature_artist_tags.join(", ") : String(form?.feature_artist || "")) || "").trim();
  const headerTitleLines = (
    <>
      <span style={{ display: "block" }}>{form?.title}</span>
      <span style={{ display: "block", fontSize: "0.62em", fontWeight: 600, lineHeight: 1.3, marginTop: 2, color: "var(--text-faint)" }}>{form?.main_artist}{featureNames ? ` ft. ${featureNames}` : ""}</span>
    </>
  );

  // Clicking the "artist request package changed" notification links here
  // with ?focus=media_booking — jump straight to the tab and scroll the
  // package section into view instead of leaving AR to find it themselves.
  useEffect(() => {
    if (searchParams?.get("focus") === "media_booking") setTab("media_booking");
    const tp = searchParams?.get("tab");   // Round 778: /releases/<id>?tab=info opens that tab (link from the rights ticket)
    if (tp && TABS.some((x) => x.key === tp)) setTab(tp);
  }, [searchParams]);

  // "PHỤ LỤC TRUYỀN THÔNG (CHỌN GÓI TỰ ĐỘNG CHỌN YES)" — the moment the
  // release leaves BRIEF & DATA/DEALING (i.e. a real package/contract type
  // has been picked), auto-flip this to "true" if it's still at its
  // untouched default. Never overwrites an explicit "No"/"TBU" someone
  // already set — only fires from the true default, once.
  useEffect(() => {
    // `form` starts out as `null` (useState(null) above) and only becomes
    // an object once the Supabase fetch in the load effect resolves. This
    // effect runs on EVERY render including the very first one, and a bare
    // `form.id` / `form.project_type` in the dependency array is evaluated
    // during render itself — reading `.id` off `null` throws
    // "TypeError: Cannot read properties of null (reading 'id')" and
    // crashes the whole page before the "if (!form) return Loading…" guard
    // further down ever gets a chance to help (that guard runs after hooks,
    // but hooks — including this dependency array — always run first, on
    // every mount, per React's rules). This was crashing literally every
    // release detail page on first load. Optional-chaining both the guard
    // and the dependency array fixes it: on that first null render the
    // effect just does nothing and re-fires once `form` is actually set.
    if (!form) return;
    if (!PIPELINE_STAGES.includes(form.project_type) && form.gate_phu_luc_truyen_thong === "false") {
      update("gate_phu_luc_truyen_thong", "true");
    }
  }, [form?.id, form?.project_type]);

  // Gói Hỗ Trợ Truyền Thông is now a read-only, continuously-recomputed
  // status (not a manual toggle — see LEGAL... no, MARKETING_REQUEST_FIELDS
  // in lib/GateFields.js), so unlike the one-time flip above this keeps
  // recomputing on every relevant change rather than only firing once from
  // a default: TBU while still in BRIEF & DATA/DEALING; NO once the artist
  // has locked "Chỉ Phát Hành" UNLESS the INT MEDIA follow-up has been sent
  // (form.int_media_requested, set by the "Send INT MEDIA Follow-up"
  // button below); YES for every other resolved package.
  useEffect(() => {
    if (!form) return;
    const computed = PIPELINE_STAGES.includes(form.project_type)
      ? "update"
      : form.project_type === "Chỉ Phát Hành" && !form.int_media_requested
      ? "false"
      : "true";
    if (form.gate_goi_ho_tro_truyen_thong !== computed) {
      update("gate_goi_ho_tro_truyen_thong", computed);
    }
  }, [form?.id, form?.project_type, form?.int_media_requested]);

  useEffect(() => {
    if (tab === "media_booking" && searchParams?.get("focus") === "media_booking" && mediaBookingSectionRef.current && !autoScrolled) {
      mediaBookingSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      setAutoScrolled(true);
    }
  }, [tab, searchParams, autoScrolled]);

  // The one and only place Pitching/Artist Profile tickets get created or
  // updated from this page now — no more immediate-on-click side effects.
  // Both are idempotent per release (checked via pitchingTicket/
  // artistProfileTicketByArtist, fetched on load) so clicking Save more
  // than once never creates a second ticket for the same artist/product.
  async function saveTab() {
    setSaving(true);
    setError(null);

    // Round 86 follow-up item 7 — DID re-check. Computed ahead of the
    // release write (same idea as sonyPublishReady below) so the new DID
    // can ride the same write instead of a second round trip. Only the
    // PREFIX (title/artist initials + release date) is re-derived from
    // current field values — the trailing sequence suffix from creation
    // is kept as-is, so this can never collide with another release. See
    // recomputeDid()'s comment in lib/didHelpers.js for why this exists
    // and what it deliberately breaks (the DID's earlier "never changes"
    // guarantee) — accepted per explicit request.
    const newDid = recomputeDid(form.did, form.title, form.main_artist, form.release_date);
    const didChanged = newDid !== form.did;
    const oldDid = form.did;

    // Sony Publish is special-cased ahead of the write: unlike every
    // other gate-linked ticket, per explicit request it only auto-creates
    // once the 4 required metadata fields (REQUIRED_META_KEYS) are ALL
    // filled in — until then, ticking "Yes" and saving just saves the
    // gate field itself, with no ticket, same "loop until ready" idea as
    // the generic gate tickets below but gated on metadata instead of
    // just existence. The moment it IS ready, creating the ticket also
    // sends the release to the Upload workstation (same effect as the
    // SEND UPLOAD button — a newrelease_upload ticket + requested=true —
    // deliberately NOT the Priority Pitching shortcut or Media Booking
    // cascade, neither of which Sony Publish asked for), if it hasn't
    // already gone out via the normal button. Computed here (against the
    // in-memory form, not yet-saved DB state) so the requested:true flag
    // can ride the same release write below instead of a second round
    // trip.
    const sonyPublishReady =
      form.gate_sony_publish === "true" && !gateTicketMap.sony_publish && REQUIRED_META_KEYS.every((k) => form[k] === "true");
    const sonyPublishSendsUpload = sonyPublishReady && !form.requested;
    // Round 162 — diff-based save. Used to be `{ ...form, ... }`, writing
    // every field on the release row (even ones this tab never touched)
    // straight from whatever `form` happened to hold at save time. `form`
    // is only fully reloaded once per page mount, so a stale tab (left
    // open a while, or missing a realtime update after a dropped
    // connection) would silently roll back any field it hadn't itself
    // edited to its own stale snapshot. Now only the keys actually edited
    // via update()/updateArtistTags() since load (dirtyKeysRef) go out,
    // plus the two fields this function computes and writes itself
    // (requested/did) — untouched fields are never part of the patch, so
    // they can't be clobbered no matter how stale the rest of `form` is.
    const dirtyPatch = {};
    dirtyKeysRef.current.forEach((k) => {
      dirtyPatch[k] = form[k];
    });

    // Round 217 — defense in depth alongside the UI lock on GateToggle
    // (Metadata Checklist above): once Send Upload has gone out and a
    // required field's last-SAVED value is genuinely "Yes", that field
    // can never be walked back to No/TBU — the UI already disables those
    // buttons once locked, but this refuses the same thing at the actual
    // write too, in case a stale tab or a devtools edit slips a
    // disallowed value into dirtyPatch anyway. Checked against `release`
    // (the value this same save is about to diff against), not `form` —
    // it's the last-saved truth that decides whether the lock is armed.
    const blockedMetaKeys = REQUIRED_META_KEYS.filter(
      (k) => release?.[k] === "true" && release?.requested && k in dirtyPatch && dirtyPatch[k] !== "true"
    );
    if (blockedMetaKeys.length > 0) {
      blockedMetaKeys.forEach((k) => {
        delete dirtyPatch[k];
        dirtyKeysRef.current.delete(k);
      });
      setForm((f) => ({ ...f, ...Object.fromEntries(blockedMetaKeys.map((k) => [k, "true"])) }));
    }

    const releasePatch = { ...dirtyPatch, ...(sonyPublishSendsUpload ? { requested: true } : {}), ...(didChanged ? { did: newDid } : {}) };

    // Round 86 item 4 — Publishing, same "loop until ready" idea as Sony
    // Publish just above, but gated on the inline Giá Trị Publishing value
    // (see TEXT_GATE_FIELDS in lib/GateFields.js) instead of the Metadata
    // Checklist. Once ready, the ticket is created with data.releaseId set
    // to the release's own id (its real UUID/PK) — deliberately NOT
    // form.did like every other gate-linked ticket type — matching what
    // app/tickets/publishing/page.js's list actually looks up by.
    const publishingReady =
      form.gate_publishing === "true" && !gateTicketMap.publishing && (form.publishing_gia_tri || "").trim() !== "";

    // Nothing edited on this tab and no computed field changed (e.g.
    // hitting Save just to fire one of the ticket-creation side effects
    // below off an already-persisted gate value) — skip the write
    // entirely rather than sending a no-op empty patch.
    if (Object.keys(releasePatch).length > 0) {
      const { error: err } = await supabase.from("releases").update(releasePatch).eq("id", id);
      if (err) {
        setSaving(false);
        setError(err.message);
        return;
      }

      // Round 404 item 3 — "when a release get change the required info
      // (release date + time, main artist, feature artist, title)".
      // Diffed against `release` (the last-loaded/saved values, same
      // baseline the dirty-patch write itself diffs against) rather than
      // just checking dirtyKeysRef, so a field that was edited and then
      // edited back to its original value before Save doesn't fire a
      // false "changed" notice. Fire-and-forget — a failure here must
      // never block or roll back the release write that already
      // succeeded above.
      const changedCriticalFields = {};
      Object.keys(RELEASE_CRITICAL_FIELDS).forEach((k) => {
        if (!(k in releasePatch)) return;
        const from = release?.[k] ?? null;
        const to = releasePatch[k] ?? null;
        if (from !== to) changedCriticalFields[k] = { from, to };
      });
      if (Object.keys(changedCriticalFields).length > 0) {
        notifyReleaseCriticalChange(supabase, {
          release: { ...release, id, did: didChanged ? newDid : oldDid },
          changedFields: changedCriticalFields,
          actorProfileId: profile?.id,
        }).catch((e) => console.error("notifyReleaseCriticalChange failed:", e));
      }

      // Round 409 — Category flipping to "Remarketing" on an existing
      // release. Only fires on an actual change (release?.release_category
      // was something else, or unset) — a save that leaves an
      // already-Remarketing release as Remarketing doesn't re-fire (though
      // ensureRemarketingIntPackage would just no-op harmlessly either way,
      // since it always checks for an existing ticket/lock first).
      if ("release_category" in releasePatch && releasePatch.release_category === "Remarketing" && release?.release_category !== "Remarketing") {
        ensureRemarketingIntPackage(supabase, {
          release: { id, did: didChanged ? newDid : oldDid, title: form.title },
          actorProfileId: profile?.id,
        }).catch((e) => console.error("ensureRemarketingIntPackage failed:", e));
      }
    }

    // Round 86 follow-up item 7 — since most ticket types store this
    // release's DID as a point-in-time snapshot string in their own data
    // (data.releaseId), not a live foreign key, a DID prefix change here
    // would silently orphan every ticket already pointing at the old one
    // (Pitching, Splitshare, Media Booking, Upload, etc. — anything NOT
    // matched by release.id, like Publishing — see lib/productTags.js's
    // comment on that same id-vs-did split). Per explicit request, migrate
    // every ticket's stored data.releaseId from old → new in the same
    // save, so nothing loses its link to this release. Scans across ALL
    // ticket types at once (no tab_id filter) rather than one query per
    // type, and doesn't filter out deleted_at — a deleted ticket's
    // historical record should still point at a DID that actually existed.
    if (didChanged) {
      const { data: staleTix } = await supabase.from("tickets").select("id, data").eq("data->>releaseId", oldDid);
      if (staleTix && staleTix.length > 0) {
        await Promise.all(
          staleTix.map((t) => supabase.from("tickets").update({ data: { ...t.data, releaseId: newDid } }).eq("id", t.id))
        );
      }
    }

    if (form.gate_pitching === "true") {
      if (pitchingTicket) {
        // Round 136 fix — this used to write `data: pitchingTypesDraft`
        // straight over the ticket's existing `data`, wholesale.
        // pitchingTypesDraft only ever holds the 4 checkbox booleans
        // (priority/spotifyBanner/spotifyS4a/domestic) — it never carries
        // releaseId — so every Save after the ticket's first creation
        // silently WIPED data.releaseId back to undefined. That explains
        // both reported symptoms at once: (1) the Pitching ticket list
        // showing "—" for Release on tickets that clearly belong to a
        // real product (app/tickets/pitching/page.js falls back to "—"
        // exactly when data.releaseId is missing), and (2) a SECOND
        // ticket getting created for the same release next time this page
        // is opened and Saved — because this page's own initial-load
        // lookup (`eq("data->>releaseId", data.did)`) can no longer find
        // the now-releaseId-less ticket, so `pitchingTicket` loads back to
        // null and the `else` branch below creates a brand-new one,
        // repeating the same bug on ITS next Save. Also explicitly
        // refreshes releaseId to newDid (not just preserving whatever was
        // there) — same DID-migration reasoning as the didChanged block
        // above, and it self-heals any ticket already corrupted by this
        // bug the next time its release is saved, without needing a
        // separate backfill for tickets whose original releaseId is
        // otherwise unrecoverable.
        const mergedPitchingData = { ...pitchingTicket.data, releaseId: newDid, ...pitchingTypesDraft };
        if (JSON.stringify(pitchingTicket.data) !== JSON.stringify(mergedPitchingData)) {
          await supabase.from("tickets").update({ data: mergedPitchingData }).eq("id", pitchingTicket.id);
          setPitchingTicket((t) => ({ ...t, data: mergedPitchingData }));
        }
      } else {
        const { data: tab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pitching").single();
        if (tab) {
          const newData = { releaseId: newDid, priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false, ...pitchingTypesDraft };
          const { data: created } = await supabase
            .from("tickets")
            .insert({
              tab_id: tab.id,
              data: newData,
              status: tab.default_status,
              status_log: { [tab.default_status]: new Date().toISOString() },
              requester_segment: form.requester_segment || null,
              // Round 281 — audit log / requester attribution
              requester_profile_id: release?.created_by_profile_id || profile?.id || null,
            })
            .select()
            .single();
          if (created) {
            setPitchingTicket(created);
            // Round 281 — audit log / requester attribution
            logTicketCreate({ actor: profile?.id, ticketId: created.id });
          }
        }
      }
    }

    // Round 97 — Artist Profile Verify is the real ticket-creation gate
    // now (gate_artist_profile/"Artist Info" is marketing-only — just the
    // portfolio URL popup, see URL_GATE_FIELDS in lib/GateFields.js). One
    // ticket per artist checked in ArtistProfileVerifyPanel that doesn't
    // already have one — existing tickets are never touched here (their
    // own platform picks are edited on /tickets/artist-profile), only new
    // artists get a new ticket, same idempotent-on-repeated-Save shape as
    // every other gate-triggered ticket on this page.
    // Round 414 — rebuilt to create one REAL request-type ticket per
    // (artist, type) pair — was always the pre-Round-166 flat legacy shape
    // before, regardless of what was actually being asked for. "Each
    // action get its own ticket, so verify and create count
    // independently" — Verification and NEW Profile checked/dedup'd fully
    // separately, per explicit spec.
    if (form.gate_artist_profile_verify === "true") {
      const toCreate = [];
      ARTIST_VERIFY_CARD_TYPES.forEach((type) => {
        Object.entries(artistProfileDraft?.[type] || {}).forEach(([artistName, row]) => {
          if (isArtistVerifyRowComplete(type, row)) toCreate.push({ type, artistName, row });
        });
      });
      if (toCreate.length > 0) {
        const { data: apTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "artist_profile").single();
        if (apTab) {
          // Round 167 — live re-check right before creating, not just the
          // artistProfileExistingKeys snapshot from page load (`toCreate`
          // above). That snapshot goes stale the moment a second tab/
          // session creates this exact artist+type's ticket in the
          // meantime — this catches that race. Any artist+type that
          // already has one gets dropped from what's created and surfaced
          // via the warning-only popup (no bypass — see lib/
          // DuplicateTicketWarning.js); its checkbox is reverted to
          // unticked so the panel reflects reality on the next render.
          // Everything else in this Save still goes through normally.
          const dupCandidates = toCreate.map(({ type, artistName }) => ({
            label: artistVerifyKey(artistName, type),
            filters: { releaseId: newDid, artistName, requestType: type },
          }));
          const dupes = await findDuplicateTicketKeys(supabase, apTab.id, dupCandidates);
          const dupeKeys = new Set(dupes.map((d) => d.label));
          if (dupeKeys.size > 0) {
            setArtistProfileDuplicateWarning(
              [...dupeKeys].map((k) => {
                const [artistName, type] = k.split("::");
                return `${artistName} — ${requestTypeLabel(type)}`;
              })
            );
            dupeKeys.forEach((k) => {
              const [artistName, type] = k.split("::");
              updateArtistProfileDraft(type, artistName, { checked: false });
            });
          }
          const actuallyCreate = toCreate.filter(({ type, artistName }) => !dupeKeys.has(artistVerifyKey(artistName, type)));
          const created = await Promise.all(
            actuallyCreate.map(({ type, artistName, row }) =>
              supabase
                .from("tickets")
                .insert({
                  tab_id: apTab.id,
                  data: { releaseId: newDid, requestType: type, artistName, platforms: row.platforms, ...Object.fromEntries(Object.entries(row).filter(([k]) => k !== "checked" && k !== "platforms")) },
                  status: apTab.default_status,
                  status_log: { [apTab.default_status]: new Date().toISOString() },
                  requester_segment: form.requester_segment || null,
                  // Round 281 — audit log / requester attribution
                  requester_profile_id: release?.created_by_profile_id || profile?.id || null,
                })
                .select()
                .single()
                .then(({ data }) => {
                  // Round 281 — audit log / requester attribution
                  if (data) logTicketCreate({ actor: profile?.id, ticketId: data.id });
                  return data;
                })
            )
          );
          const createdTickets = created.filter(Boolean);
          if (createdTickets.length > 0) setArtistProfileTickets((prev) => [...prev, ...createdTickets]);
        }
      }
    }

    // Round 415 (Phase 2) — Profile Management's 5 actions (Update Ảnh &
    // Bio/Add Song/Remove Song/Gộp Profile/Chuyển Profile). Each checked
    // action that passes validateManagementFields (Merge's hard name-match
    // block, ≥1 effective platform after gating, every required field
    // filled for that effective set) becomes its own ticket, independent
    // of the other 4 and of Artist Verification's 2 — same "each action
    // gets its own ticket" spec as Verification/NEW. Deliberately NO dedup
    // check here (unlike Verification/NEW above) — this isn't scanning a
    // release's artist tag list for "already has one," it's a one-off
    // manual identity entry per action, same as the still-untouched manual
    // "+ New Ticket" popup's existing lack of dedup for these types.
    if (form.gate_artist_profile_verify === "true") {
      const managementToCreate = MANAGEMENT_REQUEST_TYPE_KEYS
        .map((type) => ({ type, row: managementDraft?.[type] }))
        .filter(({ row }) => row?.checked)
        .map(({ type, row }) => ({ type, row, validation: validateManagementFields(type, managementPlatforms, row) }))
        .filter(({ validation }) => validation.ok);
      if (managementToCreate.length > 0) {
        const { data: apTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "artist_profile").single();
        if (apTab) {
          const created = await Promise.all(
            managementToCreate.map(({ type, row }) =>
              supabase
                .from("tickets")
                .insert({
                  tab_id: apTab.id,
                  data: { releaseId: newDid, ...buildManagementTicketData(type, managementPlatforms, row) },
                  status: apTab.default_status,
                  status_log: { [apTab.default_status]: new Date().toISOString() },
                  requester_segment: form.requester_segment || null,
                  // Round 281 — audit log / requester attribution
                  requester_profile_id: release?.created_by_profile_id || profile?.id || null,
                })
                .select()
                .single()
                .then(({ data }) => {
                  if (data) logTicketCreate({ actor: profile?.id, ticketId: data.id });
                  return data;
                })
            )
          );
          const createdManagementTickets = created.filter(Boolean);
          if (createdManagementTickets.length > 0) {
            setArtistProfileTickets((prev) => [...prev, ...createdManagementTickets]);
            // Sent actions clear from the draft so Save doesn't re-send
            // them next time — same "checked rows only count once" idea as
            // Verification/NEW, just without a dedup check to also lean on.
            setManagementDraft((prev) => {
              const next = { ...prev };
              managementToCreate.forEach(({ type }) => { next[type] = { ...next[type], checked: false }; });
              return next;
            });
          }
        }
      }
    }

    // Có Trong Net YouTube — write-if-changed only now. Round 92, per
    // explicit request: creating the ticket in the first place moved OFF
    // Save entirely, onto the real "SET UP YOUTUBE" button in
    // CoTrongNetYoutubePanel (see sendCoTrongNetYoutube below) — Save here
    // only keeps an ALREADY-SENT ticket's Teaser/Official/Short/Mô Tả draft
    // in sync with whatever's been edited since, same as before.
    if (form.gate_co_trong_net_youtube === "true") {
      const ctnTicket = gateTicketMap.co_trong_net_youtube;
      if (ctnTicket) {
        const newData = { ...ctnTicket.data, ...coTrongNetDraft };
        if (JSON.stringify(ctnTicket.data) !== JSON.stringify(newData)) {
          await supabase.from("tickets").update({ data: newData }).eq("id", ctnTicket.id);
          setGateTicketMap((m) => ({ ...m, co_trong_net_youtube: { ...ctnTicket, data: newData } }));
        }
      }
    }

    // Data Request / Marketing Request / Legal Request sub-tickets (see
    // GATE_TICKET_TYPES in lib/GateFields.js) — folded into Save instead of
    // a separate manual "Send Ticket" click, same idempotent-on-save
    // pattern as Pitching/Artist Profile just above. This also closes a
    // real bug the manual button had: it read live off local form state, so
    // clicking it before Save created a ticket referencing a gate field
    // that hadn't actually been persisted yet. Uses gateTabsMap (fetched
    // once on load, alongside gateTicketMap) instead of a fresh
    // ticket_tabs lookup per type, so this adds zero extra reads per save —
    // only a write for whichever types are newly "Yes" and don't have a
    // ticket yet.
    // gate_sony_publish is excluded here — it has its own metadata-gated
    // block right below instead of the unconditional "Yes + no ticket yet"
    // rule every other gate type follows. gate_phu_luc_truyen_thong is
    // also excluded — it maps to the existing "phu_luc" ticket type for
    // DISPLAY purposes only (see GATE_TICKET_TYPES's comment in
    // lib/GateFields.js); that ticket is created by the pick-package
    // magic-link flow with real required data, never auto-created from
    // here.
    // gate_co_trong_net_youtube is also excluded from the generic loop
    // below — it carries its own Teaser/Official/Short/Mô Tả draft (see
    // coTrongNetDraft above), handled by its own block right after, same
    // reason Pitching/Artist Profile aren't in this generic loop either.
    // gate_publishing is also excluded — see publishingReady's bespoke
    // block below, same "gated on real required data, plus a different
    // releaseId key" reason Sony Publish is excluded.
    // Round 523 — a locked, non-pipeline package must have its Phụ Lục
    // ticket; Save repairs a missing one (safe: helper dup-checks live DB).
    if (form.package_locked && !PIPELINE_STAGES.includes(form.project_type) && !gateTicketMap.phu_luc) {
      const pl = await ensurePhuLucTicket(supabase, { id: release.id, label: form.label });
      if (pl.created) await refreshPhuLucInMap();
      else if (!pl.ok) console.error("Phụ Lục ensure on Save failed:", pl.error);
    }

    // Round 680 — Split Share ticket is not sent while the release has no ISRC; it goes out on the first Save after the ISRC is filled in
    const splitShareNeedsIsrc = form.gate_split_share === "true" && !gateTicketMap.split_share && !(form.isrc || "").trim();
    if (splitShareNeedsIsrc) window.alert("Ticket Splitshare chưa được gửi vì release chưa có ISRC. Hãy nhập ISRC rồi bấm Save lần nữa. / Split Share ticket not sent: set the ISRC first, then Save again.");
    const missingGateEntries = Object.entries(GATE_TICKET_TYPES).filter(
      ([gateKey, ticketType]) =>
        !(gateKey === "gate_split_share" && splitShareNeedsIsrc) &&
        gateKey !== "gate_sony_publish" &&
        gateKey !== "gate_phu_luc_truyen_thong" &&
        gateKey !== "gate_co_trong_net_youtube" &&
        gateKey !== "gate_publishing" &&
        form[gateKey] === "true" &&
        !gateTicketMap[ticketType] &&
        gateTabsMap[ticketType]
    );
    if (missingGateEntries.length > 0) {
      const created = await Promise.all(
        missingGateEntries.map(async ([, ticketType]) => {
          const tab = gateTabsMap[ticketType];
          const { data: row } = await supabase
            .from("tickets")
            .insert({
              tab_id: tab.id,
              data: { releaseId: newDid },
              status: tab.default_status,
              status_log: { [tab.default_status]: new Date().toISOString() },
              requester_segment: form.requester_segment || null,
              // Round 281 — audit log / requester attribution
              requester_profile_id: release?.created_by_profile_id || profile?.id || null,
            })
            .select()
            .single();
          // Round 281 — audit log / requester attribution
          if (row) logTicketCreate({ actor: profile?.id, ticketId: row.id });
          return row ? [ticketType, row] : null;
        })
      );
      const newlyCreated = created.filter(Boolean);
      if (newlyCreated.length > 0) {
        setGateTicketMap((m) => {
          const next = { ...m };
          newlyCreated.forEach(([ticketType, row]) => (next[ticketType] = row));
          return next;
        });
      }
    }

    // Sony Publish — fires only when sonyPublishReady (computed above,
    // before the write) was true. Creates the ticket, then — the "special"
    // part — also sends the release to the Upload workstation exactly
    // like the SEND UPLOAD button would (newrelease_upload ticket +
    // requested=true, the latter already folded into releasePatch above)
    // if it hasn't already been sent some other way.
    if (sonyPublishReady) {
      const spTab = gateTabsMap.sony_publish;
      if (spTab) {
        const { data: spCreated } = await supabase
          .from("tickets")
          .insert({
            tab_id: spTab.id,
            data: { releaseId: newDid },
            status: spTab.default_status,
            status_log: { [spTab.default_status]: new Date().toISOString() },
            requester_segment: form.requester_segment || null,
            // Round 281 — audit log / requester attribution
            requester_profile_id: release?.created_by_profile_id || profile?.id || null,
          })
          .select()
          .single();
        if (spCreated) {
          setGateTicketMap((m) => ({ ...m, sony_publish: spCreated }));
          // Round 281 — audit log / requester attribution
          logTicketCreate({ actor: profile?.id, ticketId: spCreated.id });
        }
      }
      if (sonyPublishSendsUpload) {
        const { data: uploadTab } = await supabase.from("ticket_tabs").select("id").eq("key", "newrelease_upload").single();
        if (uploadTab) {
          const { data: uploadCreated } = await supabase.from("tickets").insert({
            tab_id: uploadTab.id,
            data: { releaseId: newDid, project: form.title, artist: form.main_artist, label: form.label },
            // Round 281 — audit log / requester attribution
            requester_profile_id: release?.created_by_profile_id || profile?.id || null,
          }).select().single();
          // Round 281 — audit log / requester attribution
          if (uploadCreated) logTicketCreate({ actor: profile?.id, ticketId: uploadCreated.id });
        }
      }
    }

    // Publishing — fires only when publishingReady (computed above, before
    // the write) was true. data.releaseId is the release's own id, not its
    // did — see publishingReady's comment above.
    if (publishingReady) {
      const pubTab = gateTabsMap.publishing;
      if (pubTab) {
        const { data: pubCreated } = await supabase
          .from("tickets")
          .insert({
            tab_id: pubTab.id,
            data: { releaseId: form.id, giaTri: form.publishing_gia_tri, composer: (form.publishing_composer || "").trim() || null },
            status: pubTab.default_status,
            status_log: { [pubTab.default_status]: new Date().toISOString() },
            requester_segment: form.requester_segment || null,
            // Round 281 — audit log / requester attribution
            requester_profile_id: release?.created_by_profile_id || profile?.id || null,
          })
          .select()
          .single();
        if (pubCreated) {
          setGateTicketMap((m) => ({ ...m, publishing: pubCreated }));
          // Round 281 — audit log / requester attribution
          logTicketCreate({ actor: profile?.id, ticketId: pubCreated.id });
        }
      }
    }

    setSaving(false);
    // Round 162 — merge only what was actually written (releasePatch,
    // now just the dirty fields + computed ones), instead of replacing
    // `form`/`release` wholesale with it. A full replace here used to
    // silently drop any field `form` didn't carry at save time — e.g. one
    // patched in locally by another action, or one this stale tab never
    // picked up from the realtime subscription — the same stale-overwrite
    // problem as the write above, just on the client side after a
    // successful save instead of in the DB write itself.
    setForm((f) => ({ ...f, ...releasePatch }));
    setRelease((r) => ({ ...r, ...releasePatch }));
    dirtyKeysRef.current = new Set();

    // Round 217 — surfaces the blockedMetaKeys guard above. Everything
    // ELSE on this save still went through fine (releasePatch above
    // simply never included these keys) — this only reports the fields
    // that got refused, so it doesn't read as a full save failure.
    if (blockedMetaKeys.length > 0) {
      const labels = blockedMetaKeys.map((k) => META_ITEMS.find((m) => m.key === k)?.label || k).join(", ");
      setError(`${labels} — already Yes with Upload already sent, can't be reverted to No/TBU. That change wasn't saved (everything else was).`);
    }
    setSaved(true);
  }

  // Asymmetric on purpose: SEND UPLOAD sends both (Newrelease Upload +
  // Media Booking), but Send Package Ticket only ever sends itself — it
  // never touches Upload. Upload keeps its own one-time gate (`requested`)
  // so this whole function — including the sendPackageTicket() call below
  // — only ever runs once per release from this path; Send Package
  // Ticket's own button is a separate, repeatable action (see its comment).
  // Round 211 — `source` ("label" | "ops" | undefined) comes from the new
  // popup OverviewTab now shows before this ever runs (see
  // SendUploadSourcePopup below) — records who's actually expected to
  // CREATE the Link LBM upload, not who eventually pastes the URL in.
  // Written once here as a starting value, but link_lbm_source stays a
  // normal editable field afterward (LinkLbmSourceBadge, wherever Link
  // LBM itself is edited) in case the real answer turns out different.
  async function sendUpload(source, notifyGroup) {
    if (form.requested) return;
    // Round 802 — warn FIRST when this person has not connected LabelMaster: Send Upload still works, but no LBM link / draft will be made
    if ((await lbmConnected()) === false && !window.confirm("Bạn chưa kết nối tài khoản LabelMaster (LBM) nên app sẽ KHÔNG tạo link / bản nháp LBM cho sản phẩm này.\n\n(Kết nối: tab URL → khung LabelMaster.)\n\nVẫn gửi Upload?")) return;

    const { data: uploadTab } = await supabase.from("ticket_tabs").select("id").eq("key", "newrelease_upload").single();
    if (uploadTab) {
      const { data: uploadCreated } = await supabase.from("tickets").insert({
        tab_id: uploadTab.id,
        data: { releaseId: form.did, project: form.title, artist: form.main_artist, label: form.label },
        // Round 281 — audit log / requester attribution
        requester_profile_id: release?.created_by_profile_id || profile?.id || null,
      }).select().single();
      // Round 281 — audit log / requester attribution
      if (uploadCreated) logTicketCreate({ actor: profile?.id, ticketId: uploadCreated.id });
    }

    const patch = { requested: true, link_lbm_source: source || null };
    // Went out via the Priority Pitching shortcut (required checklist items
    // not yet all filled in, only allowed through because Priority is
    // ticked — see uploadReady above). priority_pitching_used records that
    // the shortcut was actually used; needs_update is the live "still
    // incomplete" flag everything else (Smartlink lock, the warning banner)
    // reads — cleared by unlockNeedsUpdate() once the required items are
    // genuinely filled in.
    if (requiredMetaDone < REQUIRED_META_KEYS.length) {
      patch.priority_pitching_used = true;
      patch.needs_update = true;
    }
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));

    await sendPackageTicket({ createOnly: true });   // Round 825 — Send Upload only CREATES the package ticket the first time; re-sending / feedback / INT go through their own buttons
    // Round 802 — the LBM link is made FIRST (so the Telegram notices below can carry it), then the notices go out; the LBM message is shown at the very end
    const lbmRes = await lbmAutoCreate(String(id));
    if (lbmRes.patch) { setForm((f) => ({ ...f, ...lbmRes.patch })); setRelease((r) => ({ ...r, ...lbmRes.patch })); }
    notifyTeam("upload_sent", { releaseId: String(id) });   // Round 783 — notice to the OPS group (env TELEGRAM_NOTICE_UPLOAD_SENT)

    // Round 738 — optional: also post the upload request to the Telegram Upload group (tags Hiếu, Tâm)
    if (notifyGroup) {
      try {
        const { data: sd } = await supabase.auth.getSession();
        const res = await fetch("/api/release-upload-notice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId: String(id) }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || !j.ok) alert("Upload sent, but the Upload-group message failed: " + (j.error || res.status));
        else if (j.untagged?.length) alert("Posted to the Upload group. Not tagged (no /link yet): " + j.untagged.join(", "));
      } catch (e) { alert("Upload sent, but the Upload-group message failed: " + e.message); }
    }
    if (lbmRes.info) alert(lbmRes.info);
  }

  // The only way Smartlink unlocks again once the priority shortcut set
  // needs_update — requires the checklist to actually be 6/6 first, so
  // this can't be used to just wave the warning away.
  async function unlockNeedsUpdate() {
    if (requiredMetaDone < REQUIRED_META_KEYS.length) return;
    const patch = { needs_update: false };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }

  // Gated on hasMediaBookingTicket (a real existence check), not on
  // release.package_ticket_sent — that flag isn't reliably set for
  // imported releases, which was letting duplicate tickets slip through.
  //
  // No longer a strict one-shot button: once the ticket reaches COMPLETE,
  // this same button doubles as the "resend" action for both branches of
  // the new booking cycle —
  //   - artist sent feedback via the magic link's Feed Back box (ticket.
  //     data.feedback is set) -> tags the reopened ticket with the hidden
  //     proposedPackage "Artist request package changed" so Marketing can
  //     tell it apart from a first-time request, and clears the feedback
  //     flag (consumed once AR acts on it)
  //   - AR just wants an internal rebook, no artist feedback involved ->
  //     reopens with no special tag, proposedPackage left as-is
  // Either way it's the SAME ticket flipped back to REQUESTED (never a
  // second ticket — trg_prevent_duplicate_media_booking would reject that
  // anyway), and it's a purely internal do-over: the magic link keeps
  // showing whatever package last reached COMPLETE until Marketing
  // finishes the rebuild and completes it again (see pick-package's
  // packagesEverCompleted gating, which reads status_log.COMPLETE ever
  // having been set, not the live status).
  async function sendPackageTicket(opts) {
    // Round 825 — { createOnly: true } (Send Upload): never reopen / resend an existing ticket, even a COMPLETE one; the clicked button passes an event here, which is not createOnly
    if (opts && opts.createOnly === true && (mediaBookingTicket || hasMediaBookingTicket)) return;
    // Round 826 — what the panel collected: the artist's request lines AR kept + AR's own note (both go to the Marketing notice)
    const rq = opts && opts.request ? opts.request : null;
    const reqData = rq ? { requestItems: rq.items || [], requestNote: rq.note || "" } : {};
    if (mediaBookingTicket) {
      // Re-fetch the ticket row fresh right before acting on it instead of
      // trusting the component's `mediaBookingTicket` state — the artist's
      // Feed Back submission on the magic link page writes data.feedback
      // straight to the DB from a completely separate page/session, so if
      // this page was already open (loaded before that write happened),
      // the in-memory state here is stale and would silently reopen the
      // ticket without the feedback tag, or bail out entirely if the
      // stale status wasn't "COMPLETE" yet.
      const { data: freshTicket, error: fetchErr } = await supabase
        .from("tickets")
        .select("id, status, status_log, data")
        .eq("id", mediaBookingTicket.id)
        .single();
      if (fetchErr) { setError(fetchErr.message); return; }
      if (freshTicket.status !== "COMPLETE") {
        // Reflect whatever's actually in the DB now, so the button/label
        // above stop showing a stale "ready to resend" state.
        setMediaBookingTicket(freshTicket);
        return; // already in progress — nothing to (re)send yet
      }
      const hasFeedback = !!freshTicket.data?.feedback;
      const newData = { ...(freshTicket.data || {}), ...reqData };
      if (hasFeedback) {
        newData.proposedPackage = "Artist request package changed";
        newData.feedback = null;
      }
      const newLog = { ...(freshTicket.status_log || {}), REQUESTED: new Date().toISOString() };
      // Round 453 followup — requester_profile_id was never touched by this
      // resend/reopen path, only by first-time creation further below (the
      // `else` branch's insert). So the Requester column (reads
      // requesterProfile — the requester_profile_id FK, see
      // app/tickets/media-booking/page.js's TICKET_COLUMNS) just kept
      // showing whoever created the ticket, however long ago, or "—" if
      // that was never set — never whoever actually clicked resend just
      // now. Each resend is a fresh ask on behalf of AR, same as a
      // first-time send, so it gets the same attribution: whoever is
      // clicking this button right now.
      const requesterProfileId = profile?.id || freshTicket.requester_profile_id || null;
      const { error: updErr } = await supabase.from("tickets").update({ status: "REQUESTED", status_log: newLog, data: newData, requester_profile_id: requesterProfileId }).eq("id", freshTicket.id);
      if (updErr) { setError(updErr.message); return; }
      setMediaBookingTicket((t) => ({ ...t, status: "REQUESTED", status_log: newLog, data: newData, requester_profile_id: requesterProfileId }));
      // Round 281 — audit log / requester attribution — sendPackageTicket()
      // reopening an already-COMPLETE Media Booking ticket back to REQUESTED.
      logTicketStatusChange({ actor: profile?.id, ticketId: freshTicket.id, prevStatus: freshTicket.status, newStatus: "REQUESTED", statusOptions: undefined });
      // Reopening is an UPDATE, not an INSERT, so trg_notify_on_ticket_insert
      // never fires for it — fire the same "Marketing has new work" fanout
      // by hand via the existing helper function.
      await supabase.rpc("fanout_notification", {
        p_team: "Marketing",
        p_type: "new_ticket",
        p_title: "Media Booking ticket reopened",
        p_body: hasFeedback
          ? `${form.title || "A release"}: artist requested a package change.`
          : `${form.title || "A release"} needs a package rebuild.`,
        p_link: "/tickets/media-booking",
        p_ticket_id: freshTicket.id,
      });
     /* Round 796 — Marketing notice is sent by the server when the ticket is created / reopened */
      return;
    }

    const { data: mbTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "media_booking").single();
    if (mbTab) {
      const { data: created, error: insertErr } = await supabase
        .from("tickets")
        .insert({
          tab_id: mbTab.id,
          data: { releaseId: form.did, proposedPackage: null, ...reqData },
          status: mbTab.default_status,
          status_log: { [mbTab.default_status]: new Date().toISOString() },
          // AR is always the requester of a Media Booking ticket — sets
          // trg_notify_on_ticket_complete up to notify AR the moment
          // Marketing marks it COMPLETE (the "magic link goes live +
          // notification fires simultaneously" step of the new cycle).
          requester_segment: "AR",
          // Round 281 — audit log / requester attribution
          requester_profile_id: release?.created_by_profile_id || profile?.id || null,
        })
        .select()
        .single();
      // trg_prevent_duplicate_media_booking (add-media-booking-dedup.sql)
      // rejects this if one already exists for this release — that should
      // only happen if hasMediaBookingTicket's own lookup was stale, but
      // don't mark the state/project stage as advanced if the insert
      // itself didn't actually go through.
      if (insertErr) {
        setError(insertErr.message.includes("only one is allowed per release") ? "A Media Booking ticket for this release already exists." : insertErr.message);
        setHasMediaBookingTicket(true);
        return;
      }
      setMediaBookingTicket(created);
      // Round 281 — audit log / requester attribution
      if (created) { logTicketCreate({ actor: profile?.id, ticketId: created.id });/* Round 796 — Marketing notice is sent by the server when the ticket is created / reopened */ }   // Round 783
    }
    setHasMediaBookingTicket(true);

    const patch = { package_ticket_sent: true };
    // Round 80 — sending the Package Ticket now moves BRIEF & DATA into
    // the new SENT TO MARKETING interlude, not straight to DEALING —
    // DEALING is reached once Marketing actually marks that ticket
    // COMPLETE (see media-booking ticket list's updateStatus).
    if (form.project_type === "BRIEF & DATA") patch.project_type = "SENT TO MARKETING";
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }

  // Ticking a pitching type only updates the local draft now — it's
  // persisted (created or updated, idempotently) by saveTab() above, same
  // as every other field on this page. No more save-button bypass.
  function handlePitchingToggle(key, checked) {
    setPitchingTypesDraft((d) => ({ ...d, [key]: checked }));
  }

  // Round 109 — the Copyrights tab's release-level checklist (Single only)
  // used to just patch local `form` state via the generic `update()` and
  // wait for the page's own SaveBar to persist it, same as every other
  // field on this tab. The new CopyrightRightsPopup's explicit Save button
  // is supposed to actually commit immediately (per explicit request,
  // replacing "fill in and auto save" — this is now "fill in and SAVE to
  // commit"), so this writes straight to `releases` the moment Save is
  // clicked, same immediate-write pattern TracklistSection's updateTrack
  // already uses for the EP/Album per-track case — no more waiting on the
  // page-level Save button for this one field.
  // Round 677 — "Fully held" tick under the rights declaration (Copyrights tab): writes straight away like the checklist above.
  async function saveFullyHeld(value) {
    const { error: e } = await supabase.from("releases").update({ rights_fully_held: !!value }).eq("id", id);
    if (e) { window.alert("Could not save 'Fully held': " + e.message + " (has add-round677-rights-fully-held.sql been run?)"); return; }
    setForm((f) => ({ ...f, rights_fully_held: !!value }));
    setRelease((r) => ({ ...r, rights_fully_held: !!value }));
  }

  async function saveCopyrightChecklist(next) {
    await supabase.from("releases").update({ copyright_checklist: next }).eq("id", id);
    setForm((f) => ({ ...f, copyright_checklist: next }));
    setRelease((r) => ({ ...r, copyright_checklist: next }));
    setCopyrightGateVersion((v) => v + 1); // keeps Send Upload's gate live, same as onCopyrightChange elsewhere
  }

  // Explicit button rather than auto-firing on the Priority checkbox —
  // ticking the box is just a draft edit until Save (like everything else
  // here), and this needs the Pitching ticket to exist first anyway, so an
  // automatic send right on click would either race Save or silently do
  // nothing. Mirrors app/new-release/page.js's create-time logic (send
  // Pitching Info the moment Priority or Spotify is wanted), just as an
  // explicit action here instead of an implicit one at creation time.
  async function sendPitchingInfoTicket() {
    if (pitchingInfoTicket) return;
    const { data: piTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pitching_info").single();
    if (!piTab) return;
    const { data: created } = await supabase
      .from("tickets")
      .insert({
        tab_id: piTab.id,
        data: { releaseId: form.did },
        status: piTab.default_status,
        status_log: { [piTab.default_status]: new Date().toISOString() },
        requester_segment: form.requester_segment || null,
        // Round 281 — audit log / requester attribution
        requester_profile_id: release?.created_by_profile_id || profile?.id || null,
      })
      .select()
      .single();
    if (created) {
      setPitchingInfoTicket(created);
      // Round 281 — audit log / requester attribution
      logTicketCreate({ actor: profile?.id, ticketId: created.id });
    }
  }

  // The standalone "Send Ticket" click for Data Request/Marketing
  // Request/Legal Request sub-tickets (see GATE_TICKET_TYPES in
  // lib/GateFields.js) is gone — folded into saveTab() above instead, same
  // idempotent-on-save pattern as Pitching/Artist Profile. GateTicketLink
  // now only ever displays state (sent vs. not yet), never triggers a
  // write itself. Có Trong Net YouTube is the one exception (Round 92) —
  // see sendCoTrongNetYoutube right below, mirroring sendPitchingInfoTicket
  // above: a real manual button instead of an auto-create-on-Save.

  // Round 92 — "Set Up YouTube" button (CoTrongNetYoutubePanel), per
  // explicit request: ticking Có Trong Net YouTube to Yes used to
  // silently create this ticket the next time Save succeeded — same
  // pattern as every other Data/Marketing/Legal Request field. That's
  // fine for a plain "log this request" ticket, but this one starts a
  // real handoff (Operation or the label needs to go set YouTube Ads up
  // and come back with a URL), so it now needs an explicit click, same
  // idiom as SEND UPLOAD. Same idempotent-on-click guard as every other
  // manual send here — a second click after the ticket already exists is
  // a no-op. Save still keeps this ticket's Teaser/Official/Short/Mô Tả
  // draft in sync afterward (see saveTab() above), same as before — only
  // the FIRST creation moved off Save.
  async function sendCoTrongNetYoutube() {
    if (gateTicketMap.co_trong_net_youtube) return;
    const tab = gateTabsMap.co_trong_net_youtube;
    if (!tab) return;
    const { data: created } = await supabase
      .from("tickets")
      .insert({
        tab_id: tab.id,
        data: { releaseId: form.did, ...coTrongNetDraft },
        status: tab.default_status,
        status_log: { [tab.default_status]: new Date().toISOString() },
        requester_segment: form.requester_segment || null,
        // Round 281 — audit log / requester attribution
        requester_profile_id: release?.created_by_profile_id || profile?.id || null,
      })
      .select()
      .single();
    if (created) {
      setGateTicketMap((m) => ({ ...m, co_trong_net_youtube: created }));
      // Round 281 — audit log / requester attribution
      logTicketCreate({ actor: profile?.id, ticketId: created.id });
    }
  }

  // Magic link generation moved to Marketing's package spec builder (not
  // built yet) — this page only reads/displays an existing link now,
  // fetched on load below, never creates one.

  // Round 188 — INT Package, consolidated per explicit request ("we have
  // [...] button doing differently to the INT package... make it so it
  // only have 1 button at a time" — confirmed on follow-up to cover all 3
  // of the former "Send INT MEDIA Follow-up", "Send Internal Package
  // Follow-up", and "SEND INT SUPPORT PACKAGE" buttons). One button, one
  // function, always offered (no more "must already be locked to Chỉ
  // Phát Hành" precondition), always targeting proposedPackage = "INT
  // MEDIA" — "Internal Package" as a separate name/flag is retired,
  // internal_package_requested is no longer written by this flow (the
  // column stays in the schema, just unused going forward). 3 states,
  // all driven off the SAME Media Booking ticket:
  //
  //   A. No ticket yet for this release  -> creates one fresh, proposed
  //      Package = INT MEDIA. Package stays unresolved, waiting on
  //      Marketing — exactly like the old "Send Package Ticket to
  //      Marketing" flow, just pre-filled.
  //   B. Ticket exists, not yet COMPLETE -> force it back to REQUESTED
  //      (existing built detail untouched), re-set proposedPackage, and
  //      re-notify Marketing. Per explicit request this stays clickable
  //      right up until the click itself, i.e. it can force a resend even
  //      while one is already in flight — the button then goes into its
  //      own one-time disabled state until Marketing completes it (see
  //      the render logic below, not this function).
  //   C. Ticket IS COMPLETE          -> dev/AR-team only (canSimulate,
  //      same audience the old SEND INT SUPPORT PACKAGE had): runs the
  //      exact commit path a real artist magic-link confirm would (the
  //      same runOne() Package Runner uses), locking this release
  //      straight to INT MEDIA so Phụ Lục etc. auto-create identically to
  //      a real pick. Everyone else has no action left here — the
  //      release resolves through the ordinary magic-link confirm once
  //      Marketing's built INT MEDIA package shows up there, completely
  //      unchanged from before.
  //
  // State C is only ever reached if THIS flow is the one that requested
  // the ticket (form.int_media_requested) — a ticket that happened to
  // complete for an unrelated normal package request doesn't make this
  // button offer to "lock" anything.
  async function sendIntPackage() {
    if (form.int_media_requested && mediaBookingTicket?.status === "COMPLETE") {
      // State C.
      if (!canSimulate || form.package_locked) return;
      const r = await runOne({ did: form.did, legacyDid: "", contractType: "INT MEDIA" }, { allowOverwrite: false });
      if (!r.ok) { setError(r.reason); return; }
      const patch = { project_type: "INT MEDIA", package_locked: true, package_total_value: null };
      setForm((f) => ({ ...f, ...patch }));
      setRelease((rel) => ({ ...rel, ...patch }));
      return;
    }

    // States A/B.
    const { data: mbTab } = await supabase.from("ticket_tabs").select("id").eq("key", "media_booking").single();
    if (mbTab) {
      const { data: existing } = await supabase
        .from("tickets")
        .select("id, data, status, status_log")
        .eq("tab_id", mbTab.id)
        .contains("data", { releaseId: form.did })
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        const newLog = { ...(existing.status_log || {}), REQUESTED: new Date().toISOString() };
        const newData = { ...(existing.data || {}), proposedPackage: "INT MEDIA" };
        await supabase
          .from("tickets")
          .update({ status: "REQUESTED", status_log: newLog, data: newData })
          .eq("id", existing.id);
        setMediaBookingTicket((t) => (t && t.id === existing.id ? { ...t, status: "REQUESTED", status_log: newLog, data: newData } : t));
        setHasMediaBookingTicket(true);
        // Round 281 — audit log / requester attribution — sendIntPackage()
        // reopening an existing Media Booking ticket back to REQUESTED.
        logTicketStatusChange({ actor: profile?.id, ticketId: existing.id, prevStatus: existing.status, newStatus: "REQUESTED", statusOptions: undefined });
        // Same as sendPackageTicket's reopen path — an UPDATE never fires
        // trg_notify_on_ticket_insert, so tell Marketing by hand.
        await supabase.rpc("fanout_notification", {
          p_team: "Marketing",
          p_type: "new_ticket",
          p_title: "Media Booking ticket reopened",
          p_body: `${form.title || "A release"} needs an INT Package add-on package.`,
          p_link: "/tickets/media-booking",
          p_ticket_id: existing.id,
        });
       /* Round 796 — Marketing notice is sent by the server when the ticket is created / reopened */
      } else {
        const { data: created } = await supabase
          .from("tickets")
          .insert({
            tab_id: mbTab.id,
            data: { releaseId: form.did, proposedPackage: "INT MEDIA" },
            status: "REQUESTED",
            status_log: { REQUESTED: new Date().toISOString() },
            // Round 281 — audit log / requester attribution
            requester_profile_id: release?.created_by_profile_id || profile?.id || null,
          })
          .select()
          .single();
        if (created) {
          setMediaBookingTicket(created);
          // Round 281 — audit log / requester attribution
          logTicketCreate({ actor: profile?.id, ticketId: created.id });
         /* Round 796 — Marketing notice is sent by the server when the ticket is created / reopened */
        }
        setHasMediaBookingTicket(true);
      }
    }

    const patch = { int_media_requested: true };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }

  // Round 77 — item 4b: "ONLY PH" (round 83 item 1 — opened up from
  // dev-only to dev + any AR team member, see canSimulate above). Runs
  // the same simulation as Package Runner's default Chỉ Phát Hành pick —
  // "the artist chose no package" — WITHOUT touching the Media Booking
  // ticket at all (a Chỉ Phát Hành pick never has one in the real flow
  // either, so there's nothing to send). Still gets the same auto-created
  // Phụ Lục ticket runOne() already handles if this release was sitting in
  // BRIEF & DATA/DEALING — that's "set the package for the product" doing
  // its normal job, not an extra step bolted on here.
  async function sendOnlyPh() {
    if (!canSimulate || form.package_locked) return;
    const r = await runOne({ did: form.did, legacyDid: "", contractType: "Chỉ Phát Hành" }, { allowOverwrite: false });
    if (!r.ok) { setError(r.reason); return; }
    const patch = { project_type: "Chỉ Phát Hành", package_locked: true, package_total_value: null };
    setForm((f) => ({ ...f, ...patch }));
    setRelease((rel) => ({ ...rel, ...patch }));
  }

  // Round 523 — creates the Phụ Lục Truyền Thông ticket on demand (button in
  // the Phụ Lục Truyền Thông field) for a locked release that has none.
  async function refreshPhuLucInMap() {
    const { data: tab } = await supabase.from("ticket_tabs").select("id").eq("key", "phu_luc").single();
    if (!tab || !release?.id) return;
    const { data: t } = await supabase.from("tickets").select("*").eq("tab_id", tab.id).eq("data->>releaseId", release.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1);
    if (t?.[0]) setGateTicketMap((m) => ({ ...m, phu_luc: t[0] }));
  }

  async function createPhuLucTicket() {
    const rel = release || form;
    if (!rel?.id) return;
    const res = await ensurePhuLucTicket(supabase, { id: rel.id, label: form?.label ?? rel.label });
    if (!res.ok) { alert(`Could not create the Phụ Lục ticket: ${res.error}`); return; }
    await refreshPhuLucInMap();
  }

  // Round 188 — "Send Artist" moved here from the Booking Board's Media
  // Report cell, per explicit correction ("I believe i ask you to do it,
  // bet i word it wrong"). Same one-time, irreversible action as before
  // (media_report_status "ready" -> "sent", release marked complete) —
  // just relocated, and the Booking Board's own MediaReportCell now shows
  // the magic link URL directly once converted instead of this button
  // (see convertMediaReport/MediaReportCell in app/booking/page.js).
  async function sendArtistMediaReport() {
    if (form.media_report_status !== "ready") return;
    if (!window.confirm("Send this Media Report to the artist? This can only be done once, and marks the product as complete.")) return;
    const patch = { media_report_status: "sent", status: "Hoàn thành" };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }

  async function togglePackageLock() {
    const newVal = !form.package_locked;
    setForm((f) => ({ ...f, package_locked: newVal }));
    await supabase.from("releases").update({ package_locked: newVal }).eq("id", id);
    setRelease((r) => ({ ...r, package_locked: newVal }));
  }

  // Round 319 — unified release tags (PRJ/PUB/LBL + freeform — see
  // lib/releaseTags.js). Writes the whole array immediately, same
  // "don't wait for Save" idiom the old PRJ-only picker used (and the
  // subteam toggle right below). Replaces the old project_rights_type-
  // only updateProjectRightsType — that column is still READ (as a
  // fallback for releases not yet backfilled, see effectiveReleaseTags)
  // but no longer written from here; new edits only ever go to `tags`.
  // Round 693 — builds the Drive folder set for this release (only when Link Drive is empty) and fills the field.
  const [creatingDrive, setCreatingDrive] = useState(false);
  async function createDriveFolder() {
    setCreatingDrive(true);
    try {
      const { data: sd } = await supabase.auth.getSession();
      const res = await fetch("/api/release-drive-folder", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId: String(id) }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) { alert(j.error || "Could not create the Drive folder."); return; }
      setForm((f) => (f ? { ...f, drive_link: j.url } : f));
    } catch (e) { alert("Could not create the Drive folder: " + (e?.message || e)); }
    finally { setCreatingDrive(false); }
  }

  async function updateReleaseTags(nextTags) {
    const prevLbl = getCategoryTag(effectiveReleaseTags(form), "LBL");
    const nextLbl = getCategoryTag(nextTags, "LBL");
    setForm((f) => ({ ...f, tags: nextTags }));
    setRelease((r) => ({ ...r, tags: nextTags }));
    await supabase.from("releases").update({ tags: nextTags }).eq("id", id);
    // Round 320 — seed the label's reference default the first time this
    // release supplies a real LBL answer and the label didn't have one
    // yet ("when someone fix via either side, it write to the tag (as
    // info) and fix the reference table as well" — see
    // sql/pending/add-round320-labels-default-lbl-tag.sql). Never
    // overwrites an existing default — this is a one-time seed, not a
    // standing sync.
    if (nextLbl && nextLbl !== prevLbl && lblLabelRow && !lblLabelRow.default_lbl_tag) {
      await supabase.from("labels").update({ default_lbl_tag: nextLbl }).eq("id", lblLabelRow.id);
      setLblLabelRow((r) => (r ? { ...r, default_lbl_tag: nextLbl } : r));
    }
  }

  // Round 261/262 — per-subteam tag toggle, header switch. Same "write
  // immediately, don't wait for Save" idiom as togglePackageLock right
  // above. Round 262 retired the Round 258/260 single-cycling project_tag
  // switch this used to be ("what i mean of round 261 is not the
  // [cycling] behavior... it should be the other round, one pill tag
  // toggle for one subteam") — plain on/off for ONE named subteam, same
  // shape as the dashboard's own per-subteam toggle. Turning it off
  // confirms first ("in case they incorrectly unflag"), and any manual
  // change locks that subteam so the automatic Indie-channel check above
  // never overwrites it again.
  async function toggleSubteamTag(subteamName) {
    const current = effectiveSubteamTags(form).includes(subteamName);
    const next = !current;
    if (current && !next) {
      const ok = window.confirm(`Turn off the "${subteamName}" tag for this release?`);
      if (!ok) return;
    }
    // Round 321 — storage folded into releases.tags (see
    // lib/releaseTags.js's toggledSubteamTags); subteam_tags_locked
    // stays exactly as it was, unrelated to this fold.
    const nextTags = toggledSubteamTags(form, subteamName);
    const nextLocked = { ...(form.subteam_tags_locked || {}), [subteamName]: true };
    setForm((f) => ({ ...f, tags: nextTags, subteam_tags_locked: nextLocked }));
    await supabase.from("releases").update({ tags: nextTags, subteam_tags_locked: nextLocked }).eq("id", id);
    setRelease((r) => ({ ...r, tags: nextTags, subteam_tags_locked: nextLocked }));
  }

  // Round 121 — undoes a resolved package decision (INT MEDIA via SEND INT
  // SUPPORT PACKAGE, or any other real contract type — e.g. a genuine
  // artist pick via the magic link) back to DEALING, as if nothing had
  // been picked yet. Admin+ only (canResetToDealing) — this is the undo
  // for the internal-shortcut buttons above, not another version of them.
  //
  // Per explicit request: the already-built Media Booking package/lines
  // are left untouched in the DB (in case the same package gets re-picked
  // later, or for reference) — this only clears the release-level
  // resolution fields (project_type, package_locked, package_total_value)
  // and int_media_requested (so SEND INT SUPPORT PACKAGE/Send INT MEDIA
  // Follow-up above aren't left permanently disabled if this release needs
  // to go through that path again).
  //
  // Also reopens the SAME Media Booking ticket (if one exists) back to
  // REQUESTED, same "flip status + notify Marketing" shape
  // sendPackageTicket() already uses for its resend case — but
  // unconditionally, regardless of the ticket's current status, since this
  // is an admin override rather than a "wait for Marketing to finish
  // first" resend.
  // Round 817 — cancel / pend / restore moved to the "Dừng sản phẩm" tab (lib/ReleaseHoldTab.js): email code, tickets hidden, OPS notified.

  async function resetToDealing() {
    if (!canResetToDealing) return;
    if (PIPELINE_STAGES.includes(form.project_type)) return; // nothing resolved yet — nothing to undo
    if (!window.confirm(`Reset "${form.title || form.did}" back to DEALING? This clears the resolved package decision (contract type, lock, total value) but keeps the already-built Media Booking package for reference.`)) return;
    const patch = { project_type: "DEALING", package_locked: false, package_total_value: null, int_media_requested: false };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));

    if (mediaBookingTicket) {
      const newLog = { ...(mediaBookingTicket.status_log || {}), REQUESTED: new Date().toISOString() };
      await supabase.from("tickets").update({ status: "REQUESTED", status_log: newLog }).eq("id", mediaBookingTicket.id);
      setMediaBookingTicket((t) => ({ ...t, status: "REQUESTED", status_log: newLog }));
      // Round 281 — audit log / requester attribution — resetToDealing()
      // unconditionally reopening the release's Media Booking ticket.
      logTicketStatusChange({ actor: profile?.id, ticketId: mediaBookingTicket.id, prevStatus: mediaBookingTicket.status, newStatus: "REQUESTED", statusOptions: undefined });
      // Same manual fanout sendPackageTicket()'s resend uses — an UPDATE
      // never fires trg_notify_on_ticket_insert.
      await supabase.rpc("fanout_notification", {
        p_team: "Marketing",
        p_type: "new_ticket",
        p_title: "Media Booking ticket reopened",
        p_body: `${form.title || "A release"} was reset back to DEALING — the package decision needs to be rebuilt.`,
        p_link: "/tickets/media-booking",
        p_ticket_id: mediaBookingTicket.id,
      });
    }
  }

  if (error && !release) return <div className={styles.page}><div className={styles.container}><div className={styles.errorBox}>{error}</div></div></div>;
  if (!form) return <div className={styles.page}><div className={styles.container}>Loading…</div></div>;

  const metaDone = META_ITEMS.filter((m) => form[m.key] === "true").length;
  // Send Upload only actually requires 4 of the 6 checklist items (Audio,
  // Artwork, Lyric, Metadata) — Working Files and MV are still tracked in
  // the checklist above for visibility, they just don't gate the ticket.
  // Gated on the SAVED release (release), not the live form draft — same
  // "must hit Save first" rule already applied to Priority Pitching below.
  // Ticking a checklist box is a draft edit like every other field on this
  // page; it must not unlock Send Upload until Save actually persists it.
  // requiredMetaDoneLive tracks the live/unsaved count purely to show a
  // "you have unsaved checklist changes" hint near the button.
  const requiredMetaDone = REQUIRED_META_KEYS.filter((k) => release?.[k] === "true").length;
  const requiredMetaDoneLive = REQUIRED_META_KEYS.filter((k) => form[k] === "true").length;
  const nameGroupFilled = form.title && form.main_artist && form.release_date;
  // Priority Pitching is the one exception to "must have the required
  // checklist items before Send Upload" — a priority release needs to
  // reach OPS before its data is complete, that's the whole point of it
  // being priority. requiredMetaDone still isn't required, but the basic
  // name/date group still is (the upload ticket needs those to mean
  // anything).
  // Reads the SAVED priority flag (pitchingTicket.data), not the live
  // pitchingTypesDraft — ticking the Priority checkbox alone must not
  // unlock Send Upload; only hitting Save (saveTab persisting the draft
  // into pitchingTicket) does.
  const priorityConfirmed = !!pitchingTicket?.data?.priority;
  // Round 105 — Send Upload now also gates on the Copyright Checklist
  // being fully filled in (not just started), per explicit request. Single
  // gates on the release-level checklist (release.copyright_checklist —
  // the SAVED value, same "must hit Save first" rule as the meta checklist
  // above); EP/Album gates on EVERY track's own checklist instead, since
  // the release-level one is no longer shown/editable for those product
  // types (see CopyrightsTab) — the team confirmed they always fill it in
  // per-track for EP/Album, using "Copy to all tracks" when it's the same
  // across the whole product. An EP/Album with zero tracks yet can't be
  // "complete" either — nothing to check off.
  const isSingleForUpload = !form.single_album_ep || form.single_album_ep === "Single";
  const copyrightGateOk = isSingleForUpload
    ? copyrightChecklistIsComplete(release?.copyright_checklist)
    : trackCopyrightRows.length > 0 && trackCopyrightRows.every((t) => copyrightChecklistIsComplete(t.copyright_checklist));
  const uploadReady = nameGroupFilled && (requiredMetaDone === REQUIRED_META_KEYS.length || priorityConfirmed) && copyrightGateOk;

  return (
    <AppShell>
    {/* Round 257 — the page's own 3-layer model, per explicit request:
        Layer 1 is AppShell's frame (Sidebar + TopBar, fixed — untouched
        here); Layer 2 is the block right below (back link, identification
        + note panel, tab bar) — genuinely fixed in place now, not sticky-
        following a document scroll; Layer 3 is the one thing that
        actually scrolls, in its own overflow:auto box. This replaces
        Round 255's position:sticky first pass, which only ever
        half-worked — sticky is scoped to whatever ancestor happens to
        scroll, and that ancestor was the whole document, so the header
        visibly slid before "catching." Giving Layer 2 and Layer 3 their
        own real boxes (this outer flex column is exactly
        100vh - topbar height, so the page itself never scrolls — only
        Layer 3 does) is the fix, same idea as Booking Board's CellPopup
        working around the same scroll/clipping family of issues
        elsewhere in this app. */}
    <div
      style={{
        height: "calc(100vh - var(--topbar-height))",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "var(--bg)",
        color: "var(--text)",
      }}
    >
      {/* Layer 2 — unmoving. */}
      <div style={{ flexShrink: 0, padding: "32px 24px 0", boxShadow: "0 4px 6px -4px rgba(0, 0, 0, 0.35)", position: "relative", zIndex: 1 }}>
        <div className={styles.container}>
          <Link href="/releases" className={styles.backLink}>
            ← Back to New Release
          </Link>

          {release?.cancelled_at && (
            <div style={{ background: "rgba(255,80,80,0.14)", border: "1px solid rgba(255,80,80,0.45)", color: "#ff8a8a", borderRadius: 8, padding: "8px 12px", fontSize: 12, marginBottom: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <b>{release.hold_status === "pending" ? "PENDING — tạm dừng" : "CANCELLED"}</b> — not counted anywhere{release.cancel_reason ? ` · ${release.cancel_reason}` : ""}
              {canHoldRelease(profile) && <button type="button" onClick={() => setTab("hold")} style={{ marginLeft: "auto", background: "none", border: "1px solid currentColor", color: "inherit", borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer" }}>Mở lại / xem trạng thái</button>}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, alignItems: "start", marginBottom: 20 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                <div className={styles.eyebrow} style={{ marginBottom: 0 }}>{form.did || "—"}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {canHoldRelease(profile) && !release?.cancelled_at && (
                  <button type="button" onClick={() => setTab("hold")} title="Tạm dừng hoặc hủy sản phẩm (cần mã email)" style={{ background: "none", border: "1px solid rgba(255,80,80,0.5)", color: "#ff6b6b", borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer" }}>⛔ Dừng sản phẩm</button>
                )}
                {/* Round 300/302 — the Releases dashboard's own PIC, AR
                    team (releases.ar_pic_profile_id — see updateArPic
                    above; NOT the New Release Setup/Upload workstation's
                    separate OPS PIC, which lives entirely on that
                    workstation's own page).
                    Round 427 — "now also show to anyone as read only":
                    used to be gated by canViewReleaseArPic (AR/dev/admin
                    only, the same check as who can edit it), so nobody
                    outside AR ever even saw the pill. Now gated by the
                    wide-open canViewReleaseArPicReadOnly (any signed-in
                    profile) so every team sees it; canEdit below still
                    uses canEditReleaseArPic, unchanged — AR/dev/admin can
                    still change it, everyone else gets PicHeaderField's
                    plain read-only "PIC: <name>" pill. */}
                {canViewReleaseArPicReadOnly(profile) && (
                  <PicHeaderField
                    styles={styles}
                    value={form.ar_pic_profile_id || ""}
                    profiles={arPicProfiles}
                    canEdit={canEditReleaseArPic(profile)}
                    onChange={updateArPic}
                  />
                )}
                </div>
              </div>
              {firstUrl(form.link_lbm) ? (
                <a
                  href={firstUrl(form.link_lbm)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "block", textDecoration: "none" }}
                  title={firstUrl(form.link_lbm)}
                >
                  <h1 className={styles.title} style={{ marginBottom: 4, color: "inherit" }}>
                    {headerTitleLines}
                  </h1>
                </a>
              ) : (
                <h1 className={styles.title} style={{ marginBottom: 4 }}>
                  {headerTitleLines}
                </h1>
              )}
              {/* Round 86 item 5 — product tag pills, right next to the Name row */}
              <ProductTagPills styles={styles} release={form} tagSets={productTagSets} style={{ marginBottom: 8 }} />
              <div style={{ color: "var(--text-faint)", fontSize: 13, marginBottom: form.upc ? 4 : 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span>{vnDate(form.release_date)} {form.release_time}</span>
                {/* Round 255 — Publishing / YouTube gate pills, per explicit
                    request: only shown once the gate is actually "Yes" (not
                    "No" or "TBU" — see GATE_OPTIONS in lib/GateFields.js),
                    orange while its linked ticket is still open, green once
                    that ticket's status is COMPLETE. gateTicketMap already
                    holds these tickets (fetched once on load, keyed by
                    ticket type — see the useState near the top of this
                    component), so this is zero new queries. */}
                <GateStatusPill label="Publishing" gateOn={form.gate_publishing === "true"} ticket={gateTicketMap?.publishing} />
                <GateStatusPill label="YouTube" gateOn={form.gate_co_trong_net_youtube === "true"} ticket={gateTicketMap?.co_trong_net_youtube} />
              </div>
              {form.upc && (
                <div style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 14 }}>
                  UPC: <span style={{ color: "var(--text-faint)" }}>{form.upc}</span>
                </div>
              )}
              {/* Round 319 — unified release tags row ("in the detail
                  page, header section, add a new row, label Tags, all tag
                  can be added there by their category") — the one edit
                  surface for PRJ/PUB/LBL + freeform tags (LBL also shows
                  read-only down by the Label field — see below). Replaces
                  the old PRJ-only pill that used to sit up in the eyebrow
                  row next to the subteam switch. */}
              {canViewReleaseTags(profile) && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                  <span className={styles.fieldLabel} style={{ marginBottom: 0 }}>Tags</span>
                  <ReleaseTagsRow
                    styles={styles}
                    tags={effectiveReleaseTags(form)}
                    canEdit={canEditReleaseTags(profile)}
                    onChange={updateReleaseTags}
                    resolvedValues={{ LBL: resolveLblTag(effectiveReleaseTags(form), lblLabelRow) }}
                    freeTagSuggestions={freeTagOptions}
                  >
                    {renderSubteamTagControl()}
                  </ReleaseTagsRow>
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <LinkPill label="Link Drive" href={firstUrl(form.drive_link)} />
                {!String(form.drive_link || "").trim() && (
                  <button type="button" disabled={creatingDrive} onClick={createDriveFolder} style={{ fontSize: 12, padding: "2px 8px", borderRadius: 6, border: "1px solid #3b5bdb", background: "transparent", color: "#8fa8ff", cursor: "pointer" }}>
                    {creatingDrive ? "Creating…" : "Create Drive folder"}
                  </button>
                )}
                <span style={{ color: "#444" }}>|</span>
                <LinkPill label="Smartlink" href={firstUrl(form.smartlink)} />
                <span style={{ color: "#444" }}>|</span>
                {/* Round 66 — item 1: same "Package Offer" -> "Media Report"
                    label swap already used below for the Link Media Report
                    field (see form.media_report_status), applied here too —
                    UI label only, doesn't touch what the link actually is. */}
                <LinkPill label={form.media_report_status ? "Media Report" : "Package Offer"} href={magicLinkUrl} />
                <span style={{ color: "#444" }}>|</span>
                {/* Round 308 briefly renamed this pill to "Ads Perform"
                    (form.ads_perform_url) — Round 309 correction, per
                    explicit clarification: Promotion Package and Ads
                    Perform are two separate urls after all. This pill
                    stays Promotion Package as it always was; Ads Perform
                    doesn't get a header pill of its own — it's edited from
                    the Booking Board's Ads popups (one url for the whole
                    release) and only needs quick-glance access there, not
                    up here too. Both fields are still reachable from the
                    URL tab below. */}
                <LinkPill label={/^(PENDING|CANCELED)$/.test(form.promotion_package_url || "") ? `Promotion Package: ${form.promotion_package_url}` : "Promotion Package"} href={firstUrl(form.promotion_package_url)} />
                {release?.cancelled_at && <span title={release.cancel_reason || ""} style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: "rgba(255,80,80,0.15)", color: "#ff8a8a", border: "1px solid rgba(255,80,80,0.45)" }}>{release.hold_status === "pending" ? "⏸ PENDING" : "🛑 CANCELED"}</span>}
              </div>
            </div>

            <ReleaseNotePanel form={form} update={update} team={topNoteTeam} setTeam={setTopNoteTeam} />
          </div>

          {error && <div className={styles.errorBox}>{error}</div>}
          {saved && <div className={styles.successBox}>Saved.</div>}

          <div className={styles.tabBar}>
            {[...TABS, ...(canHoldRelease(profile) ? [{ key: "hold", label: release?.cancelled_at ? (release?.hold_status === "pending" ? "⏸ Dừng sản phẩm" : "🛑 Dừng sản phẩm") : "Dừng sản phẩm" }] : [])].map((t) => (   // Round 817 — tab for AR team lead and above
              <button
                key={t.key}
                className={`${styles.tabBtn} ${tab === t.key ? styles.tabBtnActive : ""}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Layer 3 — the only part of this page that scrolls. */}
      <div style={{ flex: 1, overflowY: "auto" }}>
      <div style={{ padding: "20px 24px 80px" }}>
      <div className={styles.container}>
        {tab === "overview" && (
          <OverviewTab
            form={form}
            release={release}
            update={update}
            metaDone={metaDone}
            requiredMetaDone={requiredMetaDone}
            requiredMetaDoneLive={requiredMetaDoneLive}
            uploadReady={uploadReady}
            onSave={saveTab}
            saving={saving}
            onUpload={sendUpload}
            onUnlockNeedsUpdate={unlockNeedsUpdate}
            packageItems={packageItems}
            magicLinkUrl={magicLinkUrl}
            onToggleLock={togglePackageLock}
            onSendPackageTicket={() => setPkgPanel(true)}
            hasMediaBookingTicket={hasMediaBookingTicket}
            mediaBookingTicket={mediaBookingTicket}
            onSendIntPackage={sendIntPackage}
            canSimulate={canSimulate}
            onSendOnlyPh={sendOnlyPh}
            canResetToDealing={canResetToDealing}
            onResetToDealing={resetToDealing}
            pseudoParent={pseudoParent}
            pseudoParentMagicLink={pseudoParentMagicLink}
            pseudoParentError={pseudoParentError}
            pitchingTicket={pitchingTicket}
            pitchingTypesDraft={pitchingTypesDraft}
            onPitchingToggle={handlePitchingToggle}
            pitchingInfoTicket={pitchingInfoTicket}
            onSendPitchingInfoTicket={sendPitchingInfoTicket}
            updateArtistTags={updateArtistTags}
            artistProfileArtistTags={artistProfileArtistTags}
            artistProfileDraft={artistProfileDraft}
            onArtistProfileDraftChange={updateArtistProfileDraft}
            artistProfileExistingKeys={artistProfileExistingKeys}
            managementPlatforms={managementPlatforms}
            onManagementPlatformsChange={setManagementPlatforms}
            managementDraft={managementDraft}
            onManagementDraftChange={updateManagementDraft}
            coTrongNetDraft={coTrongNetDraft}
            onCoTrongNetChange={(key, value) => setCoTrongNetDraft((p) => ({ ...p, [key]: value }))}
            onSendCoTrongNetYoutube={sendCoTrongNetYoutube}
            gateTicketMap={gateTicketMap}
            setTab={setTab}
            onCopyrightChange={() => setCopyrightGateVersion((v) => v + 1)}
            copyrightGateOk={copyrightGateOk}
            onSendArtistMediaReport={sendArtistMediaReport}
            onCreatePhuLuc={createPhuLucTicket}
            showLblTag={canViewReleaseTags(profile)}
            releaseTags={effectiveReleaseTags(form)}
          />
        )}
        {tab === "copyrights" && (
          <CopyrightsTab
            form={form}
            update={update}
            onSave={saveTab}
            saving={saving}
            onCopyrightChange={() => setCopyrightGateVersion((v) => v + 1)}
            saveCopyrightChecklist={saveCopyrightChecklist}
            saveFullyHeld={saveFullyHeld}
          />
        )}
        {tab === "info" && <ReleaseInfoPanel releaseId={id} />}
        {tab === "url" && <UrlTab form={form} update={update} onSave={saveTab} saving={saving} did={form.did} releaseId={id} onLbmPatch={(rp) => { setForm((f) => ({ ...f, ...rp })); setRelease((r) => ({ ...r, ...rp })); }} />}
        {tab === "media_booking" && (
          <MediaBookingTab
            form={form}
            update={update}
            onSave={saveTab}
            saving={saving}
            entries={bookingEntries}
            categories={bookingCategories}
            packageItems={packageItems}
            mediaBookingTicket={mediaBookingTicket}
            sectionRef={mediaBookingSectionRef}
            pseudoParent={pseudoParent}
            canSend={canSimulate}
          />
        )}
        {tab === "pitching" && <PitchingTab form={form} update={update} onSave={saveTab} saving={saving} />}
        {tab === "pre_release" && <PreReleaseTab form={form} update={update} onSave={saveTab} saving={saving} />}
        {tab === "streaming_milestone" && <StreamingMilestoneTab form={form} />}
        {tab === "tasklist" && <TasklistTab form={form} bookingEntries={bookingEntries} />}
        {tab === "hold" && canHoldRelease(profile) && release && (
          <ReleaseHoldTab styles={styles} release={release} profile={profile} onApplied={(patch) => setRelease((r) => ({ ...r, ...patch }))} />
        )}
        {isDev(profile) && <ReleaseChangeLog releaseId={id} />}
      </div>
      </div>
      </div>
    </div>
    <DuplicateTicketWarning
      items={artistProfileDuplicateWarning}
      onClose={() => setArtistProfileDuplicateWarning(null)}
      title="Artist Profile ticket already exists — skipped"
      note="These artists already have an Artist Profile ticket for this release, so Save didn't create another one — they've been unchecked. A genuinely new request for one of them goes through the Artist Profile ticket page instead."
    />
    {pkgPanel && <PackageRequestPopup releaseId={String(id)} label={release?.label} projectType={release?.project_type} again={!!hasMediaBookingTicket} onClose={() => setPkgPanel(false)} onConfirm={(x) => sendPackageTicket({ request: x })} />}
    </AppShell>
  );
}


// First non-empty URL out of a newline-joined multi-URL field (the same
// storage convention UrlField/QuickCreate use everywhere) — used wherever
// only ONE representative link is needed (the title hyperlink, the
// Link Drive/Smartlink pills), not the full list.
function firstUrl(value) {
  const urls = (value || "").split("\n").map((s) => s.trim()).filter(Boolean);
  return urls[0] || null;
}

// Short label-as-hyperlink — "Link Drive" / "Smartlink" / "Magic Link"
// text itself is the link, not the raw URL. Dims to plain text (no href)
// when there's nothing to link to yet. A small dot in front makes the
// available/not-available state scannable at a glance without having to
// notice the text color/underline — green + filled when a URL is set,
// grey + hollow when it isn't.
// Round 255 — Publishing/YouTube gate status pill, next to the release
// date/time in the header. Orange while the gate is Yes but the linked
// ticket isn't COMPLETE yet, green once it is; renders nothing at all when
// the gate isn't Yes (matches "if they are yes, show the tag" — a "No" or
// "TBU" gate shows no pill, not a gray/off one).
function GateStatusPill({ label, gateOn, ticket }) {
  if (!gateOn) return null;
  const done = ticket?.status === "COMPLETE";
  return (
    <span
      className={`${styles.pill} ${done ? styles.pillGreen : styles.pillOrange}`}
      title={done ? `${label} — ticket complete` : ticket ? `${label} — ticket in progress (${ticket.status})` : `${label} — gate is Yes, ticket not created yet`}
    >
      {label}
    </span>
  );
}

// Round 262 — single named subteam on/off switch, header. Replaces the
// Round 258/260 4-way cycling ProjectTagSwitch — a team lead only ever
// has ONE subteam, so this is just plain on/off for that one name, same
// idiom as the dashboard's own SubteamToggle. Writes immediately on
// click, same as the rest of the header's inline controls
// (togglePackageLock) — no "hit Save first".
function SubteamHeaderToggle({ name, on, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={on ? `${name} — click to turn off` : `${name} — click to turn on`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        border: "1px solid var(--border-strong)",
        borderRadius: 20,
        padding: "3px 10px 3px 3px",
        background: on ? "rgba(255,107,26,0.14)" : "transparent",
        cursor: "pointer",
        fontSize: 11,
        fontWeight: 700,
        color: on ? "#ff9d5c" : "var(--text-faint)",
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: 13, lineHeight: 1 }}>{on ? "🚩" : "⚑"}</span>
      {name}
    </button>
  );
}

// Round 262 — dev's header control: dev can edit ANY subteam's tag (the
// usual global-bypass exception), but with no single "their own" subteam
// to show inline like a team lead, this is a small popup listing every
// one of Marketing's tags (subteamNames — MARKETING_SUBTEAM_TAGS, a
// hardcoded constant, see lib/projectTags.js) with its own editable
// toggle.
function DevSubteamTagButton({ form, subteamNames, open, onToggleOpen, onClose, onToggleTag }) {
  const active = effectiveSubteamTags(form);
  const activeCount = active.length;
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={onToggleOpen}
        title="Edit this release's subteam tags"
        style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          border: "1px solid var(--border-strong)", borderRadius: 20, padding: "3px 10px 3px 3px",
          background: activeCount > 0 ? "rgba(255,107,26,0.14)" : "transparent",
          cursor: "pointer", fontSize: 11, fontWeight: 700,
          color: activeCount > 0 ? "#ff9d5c" : "var(--text-faint)", flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 13, lineHeight: 1 }}>{activeCount > 0 ? "🚩" : "⚑"}</span>
        {activeCount > 0 ? `${activeCount} tag${activeCount > 1 ? "s" : ""}` : "TAG"}
      </button>
      {open && (
        <>
          <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 449 }} />
          <div
            style={{
              position: "absolute", top: "calc(100% + 4px)", right: 0, zIndex: 450,
              minWidth: 180, background: "var(--bg-card)", border: "1px solid var(--border-strong)",
              borderRadius: 8, padding: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            }}
          >
            {subteamNames.map((name) => {
              const on = active.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onToggleTag(name)}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", padding: "4px 0", fontSize: 12, background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                >
                  <span style={{ color: "var(--text-faint)" }}>{name}</span>
                  <span className={`${styles.pill} ${on ? subteamTagPillClass(styles, name) : styles.pillGray}`} style={{ opacity: on ? 1 : 0.5 }}>{on ? "On" : "Off"}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// Round 262 item 2 — admin's read-only summary popup, header. Same
// view-only policy as the dashboard's collapsed admin column
// (canViewSubteamSummaryColumn) — admin can look, only a team lead (or
// dev) can change it.
function ReadOnlySubteamSummaryButton({ form, subteamNames, open, onToggleOpen, onClose }) {
  const active = effectiveSubteamTags(form);
  const activeCount = subteamNames.filter((s) => active.includes(s)).length;
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={onToggleOpen}
        title="View this release's subteam tags"
        style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          border: "1px solid var(--border-strong)", borderRadius: 20, padding: "3px 10px 3px 3px",
          background: activeCount > 0 ? "rgba(255,107,26,0.14)" : "transparent",
          cursor: "pointer", fontSize: 11, fontWeight: 700,
          color: activeCount > 0 ? "#ff9d5c" : "var(--text-faint)", flexShrink: 0,
        }}
      >
        🏳 {activeCount > 0 ? activeCount : "—"}
      </button>
      {open && (
        <>
          <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 449 }} />
          <div
            style={{
              position: "absolute", top: "calc(100% + 4px)", right: 0, zIndex: 450,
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

function LinkPill({ label, href }) {
  const dot = (
    <span
      title={href ? "Link available" : "No link set yet"}
      style={{
        display: "inline-block",
        width: 7,
        height: 7,
        borderRadius: "50%",
        marginRight: 5,
        background: href ? "#3ddc84" : "transparent",
        border: href ? "1px solid #3ddc84" : "1px solid #555",
      }}
    />
  );
  if (!href) {
    return (
      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-dim)" }}>
        {dot}
        {label}
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={href}
      style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", textDecoration: "none" }}
    >
      {dot}
      {label}
    </a>
  );
}

// Top-right note panel, sitting next to the header — same two-pane shape
// as the notification bell dropdown (lib/NotificationBell.js: fixed-width
// list on the left, content on the right).
//
// Round 68 — item 4: this used to be ONE shared field (releases.brief) for
// every team, by an earlier explicit decision. Per a later explicit
// correction, each team now has its own real note — clicking a different
// team here actually changes what's shown now, backed by
// releases.note_ar/note_marketing/note_ops/note_legal (round 68 migration;
// see NOTE_FIELD_BY_TEAM below). The old shared releases.brief column
// still exists and its prior content was copied into all 4 new columns as
// a one-time backfill (see the migration) so nothing already written was
// lost — it's just not read/written from here anymore.
// Round 86 follow-up item 3 — swapped roles with the Overview/near-Save
// field per explicit request: THIS panel is now the editable, team-tabbed
// one (every team's note, one at a time via the tabs below — same picker
// idiom the near-Save field used to have). The near-Save field (see
// SaveBar's caller below) is now a plain single-team AR-only textbox, no
// tabs — matches every other team's note living in "their corresponding
// workstation" instead. Like the rest of this page's fields, edits here
// only land in local form state — Save (the same button further down the
// page) is still what persists them.
// "possibly the ticket in the future too" (per the original request) is a
// noted extension point, not built yet — there's no per-ticket note source
// to pull from at the moment.
// Design excluded from this panel's team list per explicit request ("they
// don't really note anything for the product") — Design still exists as a
// real team everywhere else (its own ticket type, TEAMS, etc.), this is
// just a display-only filter local to the note panel.
// Round 34 item 2: was TEAMS.filter(...), which listed Youtube/Publishing/
// Operation as 3 separate note tabs. REPORTING_TEAMS already folds those
// into one combined "OPS" entry (same list the Summary page's dev tab
// picker uses), so switching to it compiles the note panel down to one
// OPS tab instead of three.
const NOTE_PANEL_TEAMS = REPORTING_TEAMS.filter((t) => t !== "Design");
const NOTE_FIELD_BY_TEAM = { AR: "note_ar", Marketing: "note_marketing", OPS: "note_ops", Legal: "note_legal" };

function ReleaseNotePanel({ form, update, team, setTeam }) {
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 8, minWidth: 240, maxWidth: 340, background: "var(--bg-card)", padding: 10 }}>
      <div style={{ display: "flex", gap: 4, marginBottom: 8, flexWrap: "wrap" }}>
        {NOTE_PANEL_TEAMS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTeam(t)}
            className={styles.tabBtn}
            style={{
              border: "1px solid var(--border)",
              borderRadius: 6,
              fontSize: 11,
              padding: "3px 8px",
              fontWeight: team === t ? 700 : 400,
              color: team === t ? "var(--accent)" : "var(--text-muted)",
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <textarea
        className={styles.textarea}
        style={{ minHeight: 90 }}
        value={form?.[NOTE_FIELD_BY_TEAM[team]] || ""}
        onChange={(e) => update(NOTE_FIELD_BY_TEAM[team], e.target.value)}
        placeholder="Tình trạng data, xác nhận gói HTTT..."
      />
    </div>
  );
}

// Round 300 — small header PIC pill/select, same idea as the New Release
// Setup dashboard's own PIC column but for one release from its own detail
// page. Read-only pill (name, or "Unassigned") when canEdit is false;
// otherwise an inline <select> that writes immediately, no Save needed —
// same "don't wait for Save" idiom as togglePackageLock/toggleSubteamTag
// elsewhere on this page. title matches the dashboard's own
// override-vs-default distinction.
function PicHeaderField({ styles, value, profiles, canEdit, onChange }) {
  const name = profiles.find((p) => p.id === value)?.name;
  if (!canEdit) {
    return (
      <span className={styles.pill} title="AR PIC">
        PIC: {name || "Unassigned"}
      </span>
    );
  }
  return (
    <select
      className={styles.select}
      style={{ fontSize: 12, minWidth: "14ch" }}
      value={value || ""}
      title="AR PIC"
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">PIC: Unassigned</option>
      {profiles.map((p) => <option key={p.id} value={p.id}>PIC: {p.name}</option>)}
    </select>
  );
}

// Round 88 item 3 — floating Save button. Every tab on this page ends
// with a SaveBar, and the form itself can run long (Overview especially),
// so per explicit request Save now also floats bottom-right — "where
// nothing live" — so it's reachable without scrolling all the way down.
// It only shows up once the REAL (inline) Save button has scrolled out of
// view, via IntersectionObserver on that real button — the moment it's
// back in view (i.e. actually at the bottom), the floating one disappears
// so there's never two Save buttons visible at once, per "if they have a
// view on the button, show it where it is as current instead".
function SaveBar({ onSave, saving }) {
  const btnRef = useRef(null);
  const [showFloating, setShowFloating] = useState(false);

  useEffect(() => {
    const el = btnRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setShowFloating(!entry.isIntersecting), { threshold: 0 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div style={{ marginTop: 20 }}>
        <button ref={btnRef} className={styles.btnPrimary} onClick={onSave} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
      {showFloating && (
        <button
          className={styles.btnPrimary}
          onClick={onSave}
          disabled={saving}
          // Round 897 — now a round "bubble" above the Tết decorations (z-index 8000). Round 284 — bumped up by --bottombar-height so the new fixed
          // BottomBar (site-wide now, see lib/BottomBar.js) doesn't sit on
          // top of/overlap this floating Save button.
          style={{ position: "fixed", bottom: "calc(var(--bottombar-height) + 20px)", right: 20, zIndex: 8000, borderRadius: 999, padding: "12px 22px", fontWeight: 700, boxShadow: "0 6px 20px rgba(0,0,0,0.5)" }}
        >
          {saving ? "Saving…" : "Save"}
        </button>
      )}
    </>
  );
}

function Field({ label, children, style }) {
  return (
    <div className={styles.field} style={style}>
      <label className={styles.fieldLabel}>{label}</label>
      {children}
    </div>
  );
}

// Loại Dự Án is no longer a static dropdown — it's the booking pipeline:
// BRIEF & DATA -> SENT TO MARKETING (once the Package Ticket is sent) ->
// DEALING (once Marketing marks that ticket COMPLETE, persists until
// artist locks in) -> a real resolved package (set once the artist locks
// one in via the magic link). Shows the current stage — no manual
// "Advance" action anymore; sending the package ticket to Marketing
// (below, in the Package section) is what moves BRIEF & DATA -> SENT TO
// MARKETING, and Marketing completing that ticket is what moves SENT TO
// MARKETING -> DEALING. Once resolved to a real package, shows that value
// read-only plus the derived Phụ Lục requirement.
// Round 236 — "Send Artist" (see onSendArtistMediaReport below) moved
// again, per explicit follow-up with a screenshot: into the blank space
// on the right side of THIS card, instead of sitting further down in the
// Label/Hợp Tác column. Absolutely positioned within this card (now
// position:relative) rather than added to the top flex row, since that
// row's content (badge, "View package details", stage hints) is left-
// aligned and variable-width — an absolute top-right placement lands in
// the same empty area regardless of how much of that row is filled.
function PipelineControl({ form, update, setTab, mediaReportStatus, onSendArtistMediaReport }) {
  const stage = form.project_type;
  const isPipelineStage = PIPELINE_STAGES.includes(stage);

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, marginBottom: 20, position: "relative" }}>
      {mediaReportStatus === "ready" && (
        <button
          className={styles.btnSmall}
          onClick={onSendArtistMediaReport}
          style={{ position: "absolute", top: 14, right: 14, border: "1px solid #ffca4d", color: "#ffca4d" }}
        >
          Send Artist
        </button>
      )}
      {mediaReportStatus === "sent" && (
        <div style={{ position: "absolute", top: 14, right: 14, fontSize: 11, color: "#7ee6a8", fontWeight: 700 }}>
          ✓ Sent to Artist
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className={styles.statusBadge} style={{ background: "rgba(255,107,26,0.15)", color: "#ff9d5c" }}>
          {stage}
        </span>
        {!isPipelineStage && (
          <button
            onClick={() => setTab?.("media_booking")}
            title="Jump to the chosen package's full details"
            style={{ background: "none", border: "none", color: "#ff9d5c", fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" }}
          >
            View package details →
          </button>
        )}
        {stage === "BRIEF & DATA" && (
          <span style={{ color: "var(--text-faint)", fontSize: 11 }}>
            Moves to SENT TO MARKETING automatically once a Package Ticket is sent (see Package section below)
          </span>
        )}
        {stage === "SENT TO MARKETING" && (
          <span style={{ color: "var(--text-faint)", fontSize: 11 }}>
            Waiting on Marketing to build and complete the package — moves to DEALING automatically once that Media Booking ticket is marked COMPLETE
          </span>
        )}
        {stage === "DEALING" && (
          <span style={{ color: "var(--text-faint)", fontSize: 11 }}>
            Waiting on artist to pick a package via the magic link (see Package section below)
          </span>
        )}
      </div>
      {!isPipelineStage && (
        <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-faint)" }}>
          Resolved package — <span style={{ color: "#ffca4d" }}>Phụ Lục required, see URL tab.</span>
        </div>
      )}
      <p style={{ color: "var(--text-dim)", fontSize: 11, marginTop: 8, marginBottom: 0 }}>
        Click Save below to persist a stage change.
      </p>
    </div>
  );
}

function fmtVnd(n) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat("vi-VN").format(n) + " đ";
}

// Round 211 — shown once, right when SEND UPLOAD is clicked, per explicit
// request ("send upload button ... add a small popup to pick 'label
// upload' or 'OPS upload'"). Purely informational — Cancel just closes it
// without sending anything; picking either option sends the upload
// exactly as before, just also stamping releases.link_lbm_source so the
// Upload/Re-Check workstations can show who's actually expected to
// create the Link LBM upload (see lib/LinkLbmSourceBadge.js). Not a
// one-shot decision — link_lbm_source stays editable afterward wherever
// Link LBM itself is edited, in case the real answer changes.
function SendUploadSourcePopup({ styles, onPick, onClose }) {
  const [notify, setNotify] = useState(false);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 380, width: "100%" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Who's doing the Link LBM upload?</div>
        <p style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 0, marginBottom: 16 }}>
          Just tags the Link LBM field so whoever checks it later in the Upload/Re-Check workstations knows what to expect — doesn't change anything about sending the upload either way.
        </p>
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, marginBottom: 14, cursor: "pointer" }}>
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} style={{ marginTop: 2 }} />
          <span>Also post to the Upload group (Telegram) — tags Hiếu &amp; Tâm</span>
        </label>
        <div style={{ display: "flex", gap: 10 }}>
          <button className={styles.btnPrimary} onClick={() => onPick("label", notify)}>Label upload</button>
          <button className={styles.btnPrimary} onClick={() => onPick("ops", notify)}>OPS upload</button>
        </div>
        <button className={styles.btnSmall} style={{ marginTop: 14 }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function OverviewTab({ form, release, update, metaDone, requiredMetaDone, requiredMetaDoneLive, uploadReady, onSave, saving, onUpload, onUnlockNeedsUpdate, packageItems, magicLinkUrl, onToggleLock, onSendPackageTicket, hasMediaBookingTicket, mediaBookingTicket, onSendIntPackage, canSimulate, onSendOnlyPh, canResetToDealing, onResetToDealing, pitchingTicket, pitchingTypesDraft, onPitchingToggle, pitchingInfoTicket, onSendPitchingInfoTicket, updateArtistTags, artistProfileArtistTags, artistProfileDraft, onArtistProfileDraftChange, artistProfileExistingKeys, managementPlatforms, onManagementPlatformsChange, managementDraft, onManagementDraftChange, coTrongNetDraft, onCoTrongNetChange, onSendCoTrongNetYoutube, gateTicketMap, setTab, pseudoParent, pseudoParentMagicLink, pseudoParentError, onCopyrightChange, copyrightGateOk, onSendArtistMediaReport, onCreatePhuLuc, showLblTag, releaseTags }) {
  const [genres, setGenres] = useState([]);
  const [topics, setTopics] = useState([]);
  const [channels, setChannels] = useState([]);
  const [artistsList, setArtistsList] = useState([]);
  const [labelsList, setLabelsList] = useState([]);
  // Round 396 — distinct shared_label values already used across every
  // release's split_share_entries, feeding GateFields' new SharedLabelInput
  // ("splitshare label field now searchable (by typing in)"). Fetched
  // once per page load, not per release — the whole point is catching a
  // typo'd near-duplicate against what's ALREADY out there app-wide, not
  // just this one release's own history. split_share_entries is a jsonb
  // array column, not a plain scalar, so this can't be a single indexed
  // SQL DISTINCT — fetchAllRows pages past Supabase's row cap pulling
  // just that one column, then the distinct/sort happens client-side.
  // Round 416 — merged with labelsList (the real Labels reference table)
  // right before being handed to GateFields — see splitShareLabelOptions
  // below — so this stays "what's actually been used" on its own.
  const [sharedLabels, setSharedLabels] = useState([]);
  const [labelDraft, setLabelDraft] = useState(form.label || "");
  // Round 173 — MV type (canva_status) used to reveal its picker inline the
  // moment meta_mv was ticked "Yes". Per explicit request ("every tick...
  // that has additional input... live in a popup, show the current choices
  // under the tick"), same treatment as every gate field in GateFields.js.
  const [showMvTypePopup, setShowMvTypePopup] = useState(false);
  // Round 211 — see SendUploadSourcePopup below and lib/LinkLbmSourceBadge.js.
  const [showUploadSourcePopup, setShowUploadSourcePopup] = useState(false);

  useEffect(() => {
    setLabelDraft(form.label || "");
  }, [form.label]);

  // Hợp Tác lives on the labels table, not the release — same
  // denormalized-text lookup pattern the old Curve ID field used (matches
  // by label_name). Shown read-only right below Label, in the space that
  // opened up once Curve ID was removed from this column.
  // Round 87 — now pulls hop_tac_status (not just hop_tac) so this can show
  // the same white/grey/gold/green status colors as the Label List itself
  // (item 4: "This will also apply the view to the detail new release
  // page"), and so Phụ Lục Publishing can be force-locked once this
  // label's Hợp Đồng Publishing is done (item 6).
  const [labelRow, setLabelRow] = useState(null);
  useEffect(() => {
    if (!supabase || !form.label) { setLabelRow(null); return; }
    // Round 320 — default_lbl_tag added to this select so the LBL
    // display right below (Label Relationship) can resolve through the
    // label's reference default via resolveLblTag, same widened select
    // reasoning as everything else already pulled here.
    supabase.from("labels").select("hop_tac_status, default_lbl_tag").eq("label_name", form.label).maybeSingle()
      .then(({ data }) => setLabelRow(data || null));
  }, [form.label]);

  // Round 416 — Split Share's "Shared Label" field used to only suggest
  // values already used somewhere in split_share_entries (sharedLabels,
  // above). Per explicit request ("allows to search by reference too"),
  // it now also searches the real Labels reference table (labelsList,
  // already fetched below for LabelInput) — so a label that's a real
  // reference entry but has never been used as a split share before still
  // shows up. Merged + deduped here rather than inside sharedLabels' own
  // fetch effect, so that state keeps its original "actually used"
  // meaning if anything else ever reads it directly.
  const splitShareLabelOptions = Array.from(new Set([...sharedLabels, ...labelsList.map((l) => l.label_name)])).sort((a, b) => a.localeCompare(b));

  const publishingHdLocked = publishingHdDone(labelRow);
  useEffect(() => {
    if (publishingHdLocked && form.gate_phu_luc_publishing !== "false") {
      update("gate_phu_luc_publishing", "false");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishingHdLocked]);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("lookup_options")
      .select("category, value, label")
      .eq("active", true)
      .in("category", ["genre", "topic", "channel"])
      .order("sort_order")
      .then(({ data }) => {
        setGenres((data || []).filter((r) => r.category === "genre"));
        setTopics((data || []).filter((r) => r.category === "topic"));
        setChannels((data || []).filter((r) => r.category === "channel"));
      });
    fetchAllRows(() => supabase.from("artists").select("id, stage_name, labels(label_name)").order("stage_name").order("id")).then(({ data }) => setArtistsList(data || []));
    supabase.from("labels").select("label_name").order("label_name").then(({ data }) => setLabelsList(data || []));
    fetchAllRows(() => supabase.from("releases").select("split_share_entries").not("split_share_entries", "is", null)).then(({ data }) => {
      const set = new Set();
      (data || []).forEach((r) => (r.split_share_entries || []).forEach((e) => { if (e?.shared_label?.trim()) set.add(e.shared_label.trim()); }));
      setSharedLabels([...set].sort((a, b) => a.localeCompare(b)));
    });
  }, []);

  return (
    <div>
      <div className={styles.grid2}>
        <Field label="Media Channel">
          <select className={styles.select} value={form.requester_segment || ""} onChange={(e) => update("requester_segment", e.target.value)}>
            <option value="">— Chọn —</option>
            {channels.map((opt) => <option key={opt.value} value={opt.value}>{opt.label || opt.value}</option>)}
          </select>
        </Field>
        <Field label="Category">
          <select className={styles.select} value={form.release_category || "New Release"} onChange={(e) => update("release_category", e.target.value)}>
            <option value="New Release">New Release</option>
            <option value="Remarketing">Remarketing</option>
          </select>
        </Field>
        <Field label="Thể Loại (Genre)">
          <select className={styles.select} value={form.genre || ""} onChange={(e) => update("genre", e.target.value)}>
            <option value="">— Chọn thể loại —</option>
            {genres.map((opt) => <option key={opt.value} value={opt.value}>{opt.label || opt.value}</option>)}
          </select>
        </Field>
        <Field label="Chủ Đề (Topic)">
          <select className={styles.select} value={form.theme || ""} onChange={(e) => update("theme", e.target.value)}>
            <option value="">— Chọn chủ đề —</option>
            {topics.map((opt) => <option key={opt.value} value={opt.value}>{opt.label || opt.value}</option>)}
          </select>
        </Field>
        <Field label="Single/Album/EP">
          <select className={styles.select} value={form.single_album_ep || "Single"} onChange={(e) => update("single_album_ep", e.target.value)}>
            <option value="Single">Single</option>
            <option value="EP">EP</option>
            <option value="Album">Album</option>
          </select>
        </Field>
      </div>

      {form.single_album_ep !== "Single" && (
        <TracklistSection releaseId={form.id} onCopyrightChange={onCopyrightChange} />
      )}

      {/* UPC/ISRC/Apple ID hidden from Overview ("ẩn đi, không hiện ở dự án")
          — they're redundant here: UPC already lives on the URL tab
          (:1219), ISRC/Apple ID already live on the Pitching tab (:1516,
          :1519). Same form.upc/isrc/apple_id columns, just one fewer place
          showing them. */}

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, alignItems: "start" }}>
        <div>
          {/* Round 83 item 3 — gap fix: this whole block (pipeline stage +
              the "Package (Gói Hỗ Trợ Truyền Thông)" summary) used to
              render unconditionally even for a pseudo-linked track, so it
              kept showing that track's OWN (stuck-at-BRIEF-&-DATA, never
              actually going anywhere) package status right above the
              correctly-hidden Package Actions section below — misleading,
              since this release's package flow is supposed to be fully
              replaced by the parent's. Now swapped for a short pointer to
              the inherited package instead, same as everywhere else this
              page already handles the pseudoParent case. */}
          {pseudoParent ? (
            <>
              <div className={styles.subheading} style={{ marginTop: 0 }}>Trạng Thái Gói (Loại Dự Án)</div>
              <p style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 0 }}>
                This release inherits its package from{" "}
                <Link href={`/releases/${pseudoParent.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{pseudoParent.title} ({pseudoParent.did})</Link>
                {" "}— see "Package (Inherited)" below.
              </p>
            </>
          ) : (
            <>
              <div className={styles.subheading} style={{ marginTop: 0 }}>Trạng Thái Gói (Loại Dự Án)</div>
              <PipelineControl form={form} update={update} setTab={setTab} mediaReportStatus={form.media_report_status} onSendArtistMediaReport={onSendArtistMediaReport} />

              {/* Round 72 — item 3: moved here from further down the page
                  (used to sit right before the Upload section, well below
                  this box) — per explicit request, right under the package
                  status box instead. The rest of that section (Tổng Giá Trị
                  Gói, Lock/Send Ticket buttons, magic link box) stays where
                  it was. */}
              <div className={styles.subheading}>Package (Gói Hỗ Trợ Truyền Thông)</div>
              {PIPELINE_STAGES.includes(form.project_type) ? (
                <p style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 0 }}>
                  No contract type resolved yet — package details will show once the artist locks one in.
                </p>
              ) : (
                <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 0 }}>
                  Contract type: <strong style={{ color: "#ff9d5c" }}>{form.project_type}</strong>
                  {form.package_locked && <span style={{ color: "var(--text-faint)" }}> (locked)</span>}
                </p>
              )}
            </>
          )}
        </div>
        <div>
          <Field label="Label">
            <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <LabelInput
                  styles={styles}
                  value={labelDraft}
                  onChange={setLabelDraft}
                  onBlur={(e) => {
                    const check = validateLabelNameEdit(form.label, e.target.value, labelsList);
                    if (!check.ok) {
                      window.alert(check.message);
                      setLabelDraft(form.label || "");
                      return;
                    }
                    update("label", e.target.value);
                  }}
                  labels={labelsList}
                  placeholder="Tên label"
                />
              </div>
              <QuickCreate kind="label" onCreated={(newLabel) => { setLabelsList((prev) => [...prev, newLabel]); setLabelDraft(newLabel.label_name); update("label", newLabel.label_name); }} />
            </div>
          </Field>
          {/* Blank space that opened up below Label once Curve ID was
              removed from this column — now shows the label's Hợp Tác
              tags (read-only; edited on the Label List itself), colored by
              status the same way the Label List shows them (Round 87). */}
          {labelRow && (
            <div style={{ marginTop: -8, marginBottom: 16 }}>
              <label className={styles.fieldLabel}>Hợp Tác</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                {LABEL_HOP_TAC_OPTIONS.map((tag) => {
                  const status = hopTacTagStatus(labelRow, tag);
                  const color = hopTacStatusColor(status);
                  return (
                    <span key={tag} style={{ padding: "3px 10px", fontSize: 11, fontWeight: 700, borderRadius: 999, background: color.bg, color: color.fg, border: "1px solid var(--border)" }}>
                      {tag}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
          {/* Round 319/320 — this release's LBL tag (its relationship to
              the label above — Songwriter/Producer/Record Label/etc.,
              see lib/releaseTags.js), read-only here per explicit spec
              ("the other spot is right under the label name in the
              detail page") — the real edit surfaces are the Tags row up
              in the header, and the label's own reference row on
              /labels. Round 320 — resolves through the label's reference
              default (resolveLblTag) when this release has no LBL tag of
              its own, same "check the reference first" fallback the
              header row uses. */}
          {showLblTag && resolveLblTag(releaseTags, labelRow) && (
            <div style={{ marginTop: -8, marginBottom: 16 }}>
              <label className={styles.fieldLabel}>Label Type</label>
              <div style={{ marginTop: 4 }}>
                <span className={`${styles.pill} ${releaseTagPillClass(styles, resolveLblTag(releaseTags, labelRow))}`} title={releaseTagInfo(resolveLblTag(releaseTags, labelRow)).label}>
                  {releaseTagInfo(resolveLblTag(releaseTags, labelRow)).short}
                </span>
              </div>
            </div>
          )}
          {/* Round 188 — originally "Send Artist" lived here, right next to
              the package/label text. Round 236 moved it into the blank
              space on PipelineControl's own card instead (see that
              component, above) per explicit follow-up with a screenshot —
              nothing left to render at this spot any more. */}
        </div>
      </div>

      {/* Round 79 — moved Package Actions (and the Track DID / pseudo-
          package section that gates it) up here, right under the Package
          (Gói Hỗ Trợ Truyền Thông) summary box above — per explicit
          request, everything about the package should live in one place
          instead of Package Actions sitting far down the page below
          Metadata/Marketing/Upload. */}
      {/* Round 79 — item 2: "pseudo package" — a single spun off from an
          EP/Album can link here to its parent product instead of going
          through the whole booking process itself. Always shown (not
          hidden behind a toggle) since clearing it is just erasing this
          field's text. */}
      <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
        {/* Round 83 item 3 — relabeled from "Track DID (Pseudo Package)"
            per explicit request, to say what's actually being entered
            here: the PARENT EP/Album's DID, not this track's own. Field
            name/behavior unchanged (still releases.pseudo_package_parent_did). */}
        <div className={styles.subheading} style={{ marginTop: 0 }}>EP/Album DID (Pseudo Package)</div>
        <p style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 8, maxWidth: 520 }}>
          If this release is a single spun off from an EP/Album, enter that parent EP/Album's DID here
          — it removes this release's own package flow entirely and inherits the parent's package and
          magic link instead, skips Package Actions below entirely, and won't show up on the Booking Board.
        </p>
        <div style={{ maxWidth: 420 }}>
          <RelatedDidField styles={styles} value={form.pseudo_package_parent_did || ""} onChange={(v) => update("pseudo_package_parent_did", v)} />
        </div>
        {pseudoParentError && (
          <p style={{ fontSize: 11, color: "var(--error-fg, #e57373)", marginTop: 6 }}>⚠ {pseudoParentError}</p>
        )}
        {pseudoParent && (
          <p style={{ fontSize: 11, color: "var(--success-fg, #7ee6a8)", marginTop: 6 }}>
            ✓ Linked to <Link href={`/releases/${pseudoParent.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{pseudoParent.title} ({pseudoParent.did})</Link> — package/magic link below are inherited live from that release, not saved separately here.
          </p>
        )}
      </div>

      {pseudoParent ? (
        <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
          <div className={styles.subheading} style={{ marginTop: 0 }}>Package (Inherited)</div>
          <p style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8 }}>
            This is a pseudo-package track — its package always mirrors its parent EP/Album's live,
            it's never its own. Build/edit the package on the parent release, not here.
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Contract type: <strong>{pseudoParent.project_type || "—"}</strong>
            {pseudoParent.package_total_value != null && <> · Tổng Giá Trị Gói: <strong>{fmtVnd(pseudoParent.package_total_value)}</strong></>}
          </p>
          {pseudoParentMagicLink ? (
            <div style={{ marginTop: 10, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 6 }}>
                Inherited link — this is the parent's own magic link; this track doesn't get its own:
              </div>
              <a href={pseudoParentMagicLink} target="_blank" rel="noopener noreferrer" style={{ color: "#ff6b1a", fontSize: 13, wordBreak: "break-all" }}>
                {pseudoParentMagicLink}
              </a>
            </div>
          ) : (
            <p style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 8 }}>
              The parent release doesn't have a magic link yet — one will show here automatically
              once it's built and confirmed on the parent.
            </p>
          )}
        </div>
      ) : (
      <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
        {/* Round 72 — item 3: heading + contract-type line moved up to
            right under the package status box (see above) — kept this
            smaller continuation heading so the actions below still read
            as belonging to the Package section instead of dangling with
            no context. */}
        <div className={styles.subheading} style={{ marginTop: 0 }}>Package Actions</div>

        {form.package_total_value != null && (
          <p style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 12 }}>
            Tổng Giá Trị Gói: <strong style={{ color: "var(--text-muted)" }}>{fmtVnd(form.package_total_value)}</strong>
            {" · "}Thanh Toán: <strong style={{ color: "var(--text-muted)" }}>{form.package_payment_status}</strong>
            {" · "}<span style={{ color: "var(--text-faint)" }}>Full item breakdown is on the Media Booking tab.</span>
          </p>
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button
            className={styles.btnSmall}
            onClick={onToggleLock}
            disabled={PIPELINE_STAGES.includes(form.project_type)}
            style={PIPELINE_STAGES.includes(form.project_type) ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
            title={PIPELINE_STAGES.includes(form.project_type) ? "Nothing to lock yet — wait until the artist has picked a package" : undefined}
          >
            {form.package_locked ? "Unlock editing" : "Lock editing"}
          </button>
          <button
            className={styles.btnSmall}
            onClick={onSendPackageTicket}
            disabled={hasMediaBookingTicket && mediaBookingTicket?.status !== "COMPLETE"}
            style={hasMediaBookingTicket && mediaBookingTicket?.status !== "COMPLETE" ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
            title={
              !hasMediaBookingTicket
                ? undefined
                : mediaBookingTicket?.status === "COMPLETE"
                ? "Reopens the same ticket for Marketing — use this after artist feedback, or for an internal rebook."
                : "A Media Booking ticket already exists for this release and is still in progress."
            }
          >
            {!hasMediaBookingTicket
              ? "Send Package Ticket to Marketing"
              : mediaBookingTicket?.status === "COMPLETE"
              ? "Send Package Ticket Again"
              : "Package Ticket Already Sent"}
          </button>
          {/* Round 188 — the 3 former INT-package buttons ("Send INT MEDIA
              Follow-up", "Send Internal Package Follow-up", "SEND INT
              SUPPORT PACKAGE") collapse into this ONE button, per explicit
              request ("we have [...] button doing differently to the INT
              package... make it so it only have 1 button at a time").
              Always offered — no more "must already be Chỉ Phát Hành"
              gate. Its label/action switches across the 3 states
              sendIntPackage() itself documents (send a new ticket / force
              a resend / dev-AR-only instant-lock once Marketing's ticket
              is COMPLETE) — see that function for the full writeup. Hidden
              entirely once this release is actually resolved to INT
              MEDIA, replaced by a plain locked indicator right below. */}
          {!(form.project_type === "INT MEDIA" && form.package_locked) && (() => {
            const ticketComplete = mediaBookingTicket?.status === "COMPLETE";
            const requested = form.int_media_requested;
            let label, disabled, title;
            if (requested && ticketComplete) {
              if (canSimulate) {
                label = "Lock INT Package";
                disabled = false;
                title = "Marketing has completed the ticket — lock this release straight to INT MEDIA, same as a real artist confirm.";
              } else {
                label = "INT Package Ready";
                disabled = true;
                title = "Marketing has completed the built INT MEDIA package — confirm it via the artist magic link.";
              }
            } else if (requested) {
              label = "INT Package Requested";
              disabled = true;
              title = "Waiting on Marketing to complete the Media Booking ticket.";
            } else {
              label = "Send INT Package";
              disabled = false;
              title = "Sends (or reopens) the Media Booking ticket to Marketing with an INT MEDIA package request — skips the normal artist-picks-Chỉ-Phát-Hành-first flow entirely.";
            }
            return (
              <button
                className={styles.btnSmall}
                onClick={onSendIntPackage}
                disabled={disabled}
                style={disabled ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                title={title}
              >
                {label}
              </button>
            );
          })()}
          {form.project_type === "INT MEDIA" && form.package_locked && (
            <span style={{ fontSize: 11, color: "#7ee6a8", fontWeight: 700 }}>✓ INT Package Locked</span>
          )}
          {/* Round 77 — item 4b: fast-track button that runs the same
              "simulation" Package Runner does (see canSimulate,
              lib/packageSimulator.js), directly from the release itself
              instead of a separate tool page. Round 83 item 1 — opened up
              to every AR team member, not just dev (see canSimulate).
              Round 188 — its INT-MEDIA-specific sibling (SEND INT SUPPORT
              PACKAGE) is gone, folded into the unified button above; ONLY
              PH (the Chỉ Phát Hành fast-track) is untouched. */}
          {canSimulate && (
            <>
              <button
                className={styles.btnSmall}
                onClick={onSendOnlyPh}
                disabled={form.package_locked}
                style={form.package_locked ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                title={
                  form.package_locked
                    ? "Already locked — this only runs before a package decision has been made."
                    : "Locks this release to Chỉ Phát Hành (as if the artist picked no package) without sending any ticket."
                }
              >
                ONLY PH
              </button>
            </>
          )}
          {/* Round 121 — the undo for a resolved package decision (INT
              MEDIA via the unified INT Package button above, or any other
              real contract type) — puts the release back at DEALING. Admin+
              only (canResetToDealing), independent of canSimulate — this
              is a step up from the shortcuts above, not another one of
              them. Only shown once there's actually something resolved to
              undo. */}
          {canResetToDealing && !PIPELINE_STAGES.includes(form.project_type) && (
            <button
              className={styles.btnSmall}
              onClick={onResetToDealing}
              title="Clears the resolved package decision (contract type, lock, total value) back to DEALING, as if nothing had been picked yet. Keeps the already-built Media Booking package for reference, and reopens its ticket for Marketing."
            >
              Reset to DEALING
            </button>
          )}
        </div>

        {magicLinkUrl && (
          <div style={{ marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 11, color: "var(--text-faint)", marginBottom: 6 }}>
              Existing link for this release:
            </div>
            <a href={magicLinkUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#ff6b1a", fontSize: 13, wordBreak: "break-all" }}>
              {magicLinkUrl}
            </a>
          </div>
        )}
      </div>
      )}

      <div className={styles.subheading}>Name / Artist / Release Date (editing updates the title above)</div>
      <div className={styles.grid2}>
        {/* Round 68 — item 5: Feature Artist added back — it's a real
            releases.feature_artist column (used at New Release creation,
            and per-track on the Tracks tab), but was never actually
            rendered here on the detail page's own Overview fields. Name
            now spans the full row alone (per explicit layout ask) so Main
            Artist and Feature Artist can share the row right below it,
            same shape as the New Release form. */}
        <Field label="Name" style={{ gridColumn: "1 / -1" }}>
          <input className={styles.input} value={form.title || ""} onChange={(e) => update("title", e.target.value)} />
        </Field>
        <Field label="Main Artist">
          <ArtistTagInput
            styles={styles}
            value={form.main_artist_tags}
            onChange={(tags) => updateArtistTags("main_artist_tags", "main_artist", tags)}
            artists={artistsList}
            placeholder="Tìm nghệ sĩ chính…"
            onArtistCreated={(newArtist) => setArtistsList((prev) => [...prev, newArtist])}
          />
        </Field>
        <Field label="Feature Artist">
          <ArtistTagInput
            styles={styles}
            value={form.feature_artist_tags}
            onChange={(tags) => updateArtistTags("feature_artist_tags", "feature_artist", tags)}
            artists={artistsList}
            placeholder="Tìm nghệ sĩ feature (nếu có)…"
            onArtistCreated={(newArtist) => setArtistsList((prev) => [...prev, newArtist])}
          />
        </Field>
        <Field label="Release Date">
          <DateInput className={styles.input} value={form.release_date || ""} onChange={(e) => update("release_date", e.target.value)} />
        </Field>
        <Field label="Release Time">
          <input type="time" className={styles.input} value={form.release_time || ""} onChange={(e) => update("release_time", e.target.value)} />
        </Field>
        {/* Round 636 — credits. Composer is the same value as the Publishing gate's Composer (releases.publishing_composer). */}
        <Field label="Composer (Sáng tác)">
          <input className={styles.input} value={form.publishing_composer || ""} onChange={(e) => update("publishing_composer", e.target.value)} maxLength={200} placeholder="Nhạc sĩ / người sáng tác" />
        </Field>
        {"credit_lyricist" in form && (   /* Round 800 — shown once the column exists (SQL add-round800-release-lyricist.sql) */
          <Field label="Lyricist (Lời)">
            <input className={styles.input} value={form.credit_lyricist || ""} onChange={(e) => update("credit_lyricist", e.target.value)} maxLength={200} placeholder="Người viết lời" />
          </Field>
        )}
        <Field label="Producer">
          <input className={styles.input} value={form.credit_producer || ""} onChange={(e) => update("credit_producer", e.target.value)} maxLength={200} placeholder="Người sản xuất âm nhạc" />
        </Field>
        <Field label="Mixer">
          <input className={styles.input} value={form.credit_mixer || ""} onChange={(e) => update("credit_mixer", e.target.value)} maxLength={200} placeholder="Người mix" />
        </Field>
      </div>

      {form.needs_update && (
        <div style={{ background: "rgba(229,115,115,0.1)", border: "1px solid #e57373", borderRadius: 8, padding: 12, marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ color: "#e57373", fontSize: 12, fontWeight: 700 }}>
            ⚠ {PRIORITY_MODE_WARNING} Smartlink is locked (URL tab) until the checklist below is complete.
          </div>
          {requiredMetaDone === REQUIRED_META_KEYS.length && (
            <button className={styles.btnSmall} onClick={onUnlockNeedsUpdate} style={{ borderColor: "#7ee6a8", color: "#7ee6a8", flexShrink: 0 }}>
              Checklist complete — unlock Smartlink
            </button>
          )}
        </div>
      )}

      <div className={styles.subheading}>Metadata Checklist ({metaDone}/6 — {requiredMetaDone}/{REQUIRED_META_KEYS.length} required)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
        {META_ITEMS.map((m) => {
          const isRequired = REQUIRED_META_KEYS.includes(m.key);
          // Round 217 — per explicit request: once Send Upload has gone
          // out, a required field that's genuinely SAVED as Yes can never
          // be walked back to No/TBU again — No and TBU still swap freely
          // with each other, and a field still No/TBU post-send stays
          // fully open (can still become Yes later, e.g. the Priority
          // Pitching shortcut sent before the checklist was complete).
          // Reads `release` (the last-saved value), not `form` (the live
          // draft) — an unsaved toggle in the draft must not itself
          // trigger or lift the lock, same "must hit Save first" rule the
          // rest of this gate already follows (see uploadReady above).
          const locked = isRequired && form.requested && release?.[m.key] === "true";
          return (
          <div key={m.key} className={styles.field} style={{ marginBottom: 0 }}>
            <label className={styles.fieldLabel}>{m.label}{isRequired ? " *" : ""}</label>
            <GateToggle
              value={form[m.key] || "false"}
              onChange={(v) => update(m.key, v)}
              lockYes={locked}
              lockTitle="Upload already sent — this required field can't be walked back from Yes."
            />
            {/* MV type — same field the Pre-release Workstation edits
                (releases.canva_status, labeled "MV" there), surfaced here
                too once MV is ticked Yes, per explicit request. */}
            {m.key === "meta_mv" && form.meta_mv === "true" && (
              <GatePanelTrigger
                styles={styles}
                summary={form.canva_status || "No MV type yet."}
                onOpen={() => setShowMvTypePopup(true)}
                label={form.canva_status ? "Edit →" : "+ MV type"}
              />
            )}
          </div>
          );
        })}
        {/* Round 591 — Gen AI: one choice (No AI / Partly AI / Fully AI). Also edited from the New Release Setup (upload) workstation. */}
        <div className={styles.field} style={{ marginBottom: 0 }}>
          <label className={styles.fieldLabel}>Gen AI</label>
          <ChoiceToggle value={form.gen_ai || ""} onChange={(v) => update("gen_ai", v)} options={GEN_AI_OPTIONS} compact />
        </div>
      </div>
      {showMvTypePopup && (
        <GatePopupShell title="MV Type" onClose={() => setShowMvTypePopup(false)} width={340}>
          <PickSelect styles={styles} opts={MV_TYPE_OPTIONS} value={form.canva_status} onChange={(v) => update("canva_status", v)} placeholder="— MV type —" />
        </GatePopupShell>
      )}
      <p style={{ fontSize: 11, color: "var(--text-faint)", marginTop: -12, marginBottom: 20 }}>
        * Required for Send Upload (Audio, Artwork, Lyric, Metadata). Working Files and MV are tracked here but don't block the ticket. TBU counts the same as No for gating — it's not done yet.
      </p>

      {/* Marketing Checklist — rendered directly under Metadata Checklist
          (not inside GateFields) per follow-up feedback: the whole group
          belongs here, not split with Project Proposal alone up here and
          Artist Info/Artist Photo left below in the request section. */}
      <div className={styles.subheading}>Marketing Checklist</div>
      <GateGrid styles={styles} fields={MARKETING_CHECKLIST_FIELDS} form={form} update={update} />

      {/* "Other Checklist" (Sony Publish/Publishing/Splitshare/Request Phụ
          Lục as plain Yes/No) removed — it duplicated fields that now live
          as tri-state (with TBU) in the Marketing Request group below via
          GateFields: gate_sony_publish, gate_split_share, gate_phu_luc_mg /
          gate_phu_luc_truyen_thong / gate_phu_luc_publishing. The old
          "PUBLISHING" box here was also a straight duplicate of
          Additional Request's old gate_publishing field ("bị trùng
          publishing") — both are gone now, folded into the Phụ Lục
          Publishing field instead. */}

      <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
        <button
          className={styles.btnPrimary}
          disabled={!uploadReady || form.requested}
          onClick={() => setShowUploadSourcePopup(true)}
          style={{ opacity: form.requested ? 0.5 : uploadReady ? 1 : 0.3 }}
        >
          {form.requested ? "UPLOAD SENT" : "SEND UPLOAD"}
        </button>
        {showUploadSourcePopup && (
          <SendUploadSourcePopup
            styles={styles}
            onClose={() => setShowUploadSourcePopup(false)}
            onPick={(source, notify) => { setShowUploadSourcePopup(false); onUpload(source, notify); }}
          />
        )}
        {!form.requested && !!pitchingTicket?.data?.priority && requiredMetaDone < REQUIRED_META_KEYS.length && (
          <p style={{ color: "#e57373", fontSize: 11, marginTop: 8, marginBottom: 0 }}>
            Priority Pitching is ticked — Send Upload is unlocked, please fill in Metadata Checklist.
          </p>
        )}
        {!form.requested && pitchingTypesDraft.priority && !pitchingTicket?.data?.priority && requiredMetaDone < REQUIRED_META_KEYS.length && (
          <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: 8, marginBottom: 0 }}>
            Priority Pitching is ticked but not saved yet — hit Save below to unlock Send Upload.
          </p>
        )}
        {!form.requested && !uploadReady && requiredMetaDoneLive !== requiredMetaDone && (
          <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: 8, marginBottom: 0 }}>
            Metadata Checklist has unsaved changes — hit Save below before Send Upload picks them up.
          </p>
        )}
        {/* Round 105 — Copyright Checklist gate. Shown whenever it's the
            reason uploadReady is false and every other reason above isn't
            already covering it, so this doesn't stack redundant messages
            with the Priority Pitching / unsaved-metadata hints. */}
        {!form.requested && !uploadReady && !copyrightGateOk && (
          <p style={{ color: "#e57373", fontSize: 11, marginTop: 8, marginBottom: 0 }}>
            Copyright Checklist isn't fully filled in yet — {form.single_album_ep && form.single_album_ep !== "Single" ? "every track needs" : "the"} Owner, Contract, and Validity Period on all 3 rights before Send Upload unlocks.
          </p>
        )}
      </div>

      {/* Round 88 2nd follow-up — Copyright Checklist moved out of
          Overview into its own "Copyrights" tab (see CopyrightsTab below)
          per explicit request; no longer rendered here. */}

      <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
        <GateFields
          styles={styles}
          form={form}
          update={update}
          pitchingTypes={pitchingTypesDraft}
          onPitchingToggle={onPitchingToggle}
          pitchingInfoTicket={pitchingInfoTicket}
          onSendPitchingInfoTicket={onSendPitchingInfoTicket}
          artistProfileArtistTags={artistProfileArtistTags}
          artistProfileDraft={artistProfileDraft}
          onArtistProfileDraftChange={onArtistProfileDraftChange}
          managementPlatforms={managementPlatforms}
          onManagementPlatformsChange={onManagementPlatformsChange}
          managementDraft={managementDraft}
          onManagementDraftChange={onManagementDraftChange}
          artistProfileExistingKeys={artistProfileExistingKeys}
          coTrongNetDraft={coTrongNetDraft}
          onCoTrongNetChange={onCoTrongNetChange}
          onSendCoTrongNetYoutube={onSendCoTrongNetYoutube}
          coTrongNetSent={!!gateTicketMap?.co_trong_net_youtube}
          youtubeAdsUrl={form.youtube_ads_url}
          youtubeBookingNote={form.youtube_ads_booking_note}
          onChangeYoutubeAdsUrl={(v) => update("youtube_ads_url", v)}
          onChangeYoutubeBookingNote={(v) => update("youtube_ads_booking_note", v)}
          ticketMap={gateTicketMap}
          sonyPublishMetaReady={requiredMetaDoneLive === REQUIRED_META_KEYS.length}
          onCreatePhuLuc={onCreatePhuLuc}
          phuLucCreatable={!!form.package_locked && !gateTicketMap?.phu_luc}
          publishingHdLocked={publishingHdLocked}
          sharedLabels={splitShareLabelOptions}
        />

        {/* Moved here from the old "Pre-release & Note" tab, right before
            Save. Round 68 — item 4 first introduced one note PER TEAM here
            with its own tab picker. Round 86 follow-up item 3 swapped that
            around per explicit request: team-switching now lives on the
            top-right ReleaseNotePanel next to the header instead (see
            NOTE_PANEL_TEAMS/ReleaseNotePanel above) — every OTHER team's
            note belongs in "their corresponding workstation", so this
            Overview field is AR's own note only, plain textbox, no tabs. */}
        <div className={styles.subheading}>Next Step Note (AR)</div>
        <Field label="">
          <textarea
            className={styles.textarea}
            value={form[NOTE_FIELD_BY_TEAM.AR] || ""}
            onChange={(e) => update(NOTE_FIELD_BY_TEAM.AR, e.target.value)}
            placeholder="Tình trạng data, xác nhận gói HTTT..."
          />
        </Field>

        <SaveBar onSave={onSave} saving={saving} />
      </div>
    </div>
  );
}

// Tracklist — only shown when single_album_ep is EP/Album. Own supabase
// CRUD (immediate-write, matching the app's default pattern elsewhere)
// rather than going through the Overview tab's staged form/Save, since
// these are separate rows in release_tracks, not columns on releases.
//
// Round 88 2nd follow-up — reused (unchanged) from the Overview tab, AND
// now also rendered inside the new Copyrights tab for EP/Album releases,
// per explicit "allow to change the list from here or the tổng hợp tab" —
// both are just independent mounts of this same component against the
// same release_tracks rows, so an edit from either tab is immediately
// visible the next time the other tab loads. The `showCopyright` prop is
// the only difference between the two call sites: Copyrights renders it
// `true` to get each track's own copyright combo (4 fields × 3 rights)
// underneath; Overview keeps calling it with no copyright UI at all.
function TracklistSection({ releaseId, showCopyright = false, onCopyrightChange }) {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [artistsList, setArtistsList] = useState([]);

  useEffect(() => {
    if (!supabase || !releaseId) return;
    load();
    fetchAllRows(() => supabase.from("artists").select("id, stage_name, labels(label_name)").order("stage_name").order("id")).then(({ data }) => setArtistsList(data || []));
  }, [releaseId]);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("release_tracks").select("*").eq("release_id", releaseId).order("sort_order");
    setTracks(data || []);
    setLoading(false);
  }

  async function addTrack() {
    const nextOrder = tracks.length ? Math.max(...tracks.map((t) => t.sort_order)) + 1 : 1;
    const { data, error: err } = await supabase
      .from("release_tracks")
      .insert({ release_id: releaseId, sort_order: nextOrder, track_name: "" })
      .select()
      .single();
    if (!err && data) setTracks((prev) => [...prev, data]);
    onCopyrightChange?.(); // Round 105 — a new blank track resets EP/Album's copyright-complete gate to false
  }

  async function updateTrack(track, field, value) {
    setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, [field]: value } : t)));
    await supabase.from("release_tracks").update({ [field]: value }).eq("id", track.id);
    if (field === "copyright_checklist") onCopyrightChange?.(); // Round 105 — keeps Send Upload's gate live
  }

  // Round 695 — drag a track by its ☰ handle to re-order. Numbers are re-written 1..n (only the rows whose number changed are saved).
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  async function dropTrack(targetId) {
    const from = dragId;
    setDragId(null); setOverId(null);
    if (from == null || from === targetId) return;
    const list = [...tracks];
    const fi = list.findIndex((t) => t.id === from), ti = list.findIndex((t) => t.id === targetId);
    if (fi < 0 || ti < 0) return;
    const [moved] = list.splice(fi, 1);
    list.splice(ti, 0, moved);
    const next = list.map((t, i) => ({ ...t, sort_order: i + 1 }));
    const changed = next.filter((t) => tracks.find((o) => o.id === t.id)?.sort_order !== t.sort_order);
    setTracks(next);
    const results = await Promise.all(changed.map((t) => supabase.from("release_tracks").update({ sort_order: t.sort_order }).eq("id", t.id)));
    if (results.some((r) => r.error)) { alert("Could not save the new track order. Reloading."); load(); }
  }

  async function removeTrack(track) {
    if (!window.confirm(`Remove "${track.track_name || "this track"}"?`)) return;
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
    await supabase.from("release_tracks").delete().eq("id", track.id);
    onCopyrightChange?.(); // Round 105 — removing a track can flip the gate true if the rest are already complete
  }

  // Round 88 follow-up 4 — "copy this track's copyright fields to the
  // whole bunch," per explicit request. Filling in Owner/Validity/Contract
  // per-right on one track and then copying it to every other track saves
  // re-typing the same combo N times when a whole EP/Album genuinely
  // shares the same owner/contract — an EP/Album with per-track exceptions
  // can still edit any individual track afterward, this is just a fast
  // starting point, not a lock. Confirms first since it overwrites every
  // other track's copyright fields, not just fills in blanks.
  async function copyCopyrightToAllTracks(sourceTrack) {
    const others = tracks.filter((t) => t.id !== sourceTrack.id);
    if (others.length === 0) return;
    if (!window.confirm(`Copy this track's Copyright Checklist to all ${tracks.length} tracks? This overwrites every other track's copyright fields.`)) return;
    const value = sourceTrack.copyright_checklist;
    setTracks((prev) => prev.map((t) => (t.id === sourceTrack.id ? t : { ...t, copyright_checklist: value })));
    await Promise.all(others.map((t) => supabase.from("release_tracks").update({ copyright_checklist: value }).eq("id", t.id)));
    onCopyrightChange?.(); // Round 105 — keeps Send Upload's gate live
  }

  if (loading) return null;

  // Round 115 — declaredCount/totalCount for the summary badge, now
  // computed here directly (CopyrightSummaryBar is just the badge/button,
  // no longer owns the row data — see lib/CopyrightRights.js).
  const declaredCount = showCopyright ? tracks.filter((t) => copyrightChecklistIsComplete(t.copyright_checklist)).length : 0;

  return (
    <div style={{ marginBottom: 20 }}>
      <div className={styles.subheading} style={{ marginTop: 0 }}>Tracklist</div>
      {/* Round 115 item 1 — "move the declare button to up, under each
          track... just one declare button for all three [rights]" — the
          summary badge + Copy rights button now sit once above the whole
          list (same info as before, no longer per-row), and each track
          gets its own CopyrightRowStatus (pills + one Declare/Edit Rights
          button opening all 3 rights in one tabbed popup — see
          CopyrightRightsPopup) directly under that track's own fields,
          instead of a separate table block below the whole tracklist. */}
      {showCopyright && tracks.length > 0 && (
        <CopyrightSummaryBar
          styles={styles}
          declaredCount={declaredCount}
          totalCount={tracks.length}
          countLabel="tracks"
          onCopyRights={tracks.length > 1 ? () => copyCopyrightToAllTracks(tracks[0]) : null}
        />
      )}
      {tracks.length === 0 && <p style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 10 }}>No tracks added yet.</p>}
      {tracks.map((t, idx) => (
        <div
          key={t.id}
          data-trackrow="1"
          onDragOver={(e) => { if (dragId != null) { e.preventDefault(); if (overId !== t.id) setOverId(t.id); } }}
          onDrop={(e) => { e.preventDefault(); dropTrack(t.id); }}
          style={{ marginBottom: showCopyright ? 16 : 8, opacity: dragId === t.id ? 0.45 : 1, borderTop: overId === t.id && dragId != null && dragId !== t.id ? "2px solid var(--accent, #ff6a00)" : "2px solid transparent" }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "50px 2fr 1.5fr 1.5fr 32px", gap: 8, alignItems: "center" }}>
            <div style={{ fontSize: 12, color: "var(--text-faint)", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
              {tracks.length > 1 && (
                <span
                  draggable
                  title="Drag to re-order"
                  onDragStart={(e) => { setDragId(t.id); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(t.id)); const row = e.currentTarget.closest("[data-trackrow]"); if (row) e.dataTransfer.setDragImage(row, 20, 20); } catch (err) { /* some browsers refuse */ } }}
                  onDragEnd={() => { setDragId(null); setOverId(null); }}
                  style={{ cursor: "grab", fontSize: 15, lineHeight: 1, userSelect: "none", padding: "2px 2px" }}
                >☰</span>
              )}
              #{idx + 1}
            </div>
            <input
              className={styles.input}
              value={t.track_name || ""}
              placeholder="Track name"
              onChange={(e) => updateTrack(t, "track_name", e.target.value)}
            />
            {/* Round 725: per-track artists as TAGS (same picker as the release's Main / Feature Artist); stored as "A, B" text like the release-level field */}
            <ArtistTagInput
              styles={styles}
              value={splitArtists(t.main_artist)}
              onChange={(tags) => updateTrack(t, "main_artist", tags.join(", "))}
              artists={artistsList}
              placeholder="Main artist"
              onArtistCreated={(a) => setArtistsList((prev) => [...prev, a])}
            />
            <ArtistTagInput
              styles={styles}
              value={splitArtists(t.feature_artist)}
              onChange={(tags) => updateTrack(t, "feature_artist", tags.join(", "))}
              artists={artistsList}
              placeholder="Feature artist"
              onArtistCreated={(a) => setArtistsList((prev) => [...prev, a])}
            />
            <button onClick={() => removeTrack(t)} className={styles.btnSmall} style={{ padding: "4px 8px" }} title="Remove track">✕</button>
          </div>
          {/* Round 768: optional per-track credits */}
          <details style={{ marginTop: 6, paddingLeft: 58 }} open={!!(t.composer || t.lyricist || t.producer || t.mixer)}>
            <summary style={{ cursor: "pointer", fontSize: 12, color: "var(--text-faint)" }}>Credits (optional): composer · lyricist · producer · mixer</summary>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8, marginTop: 6 }}>
              {[["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lb]) => (
                <input key={k} className={styles.input} placeholder={lb} defaultValue={t[k] || ""} onBlur={(e) => { if ((e.target.value || "") !== (t[k] || "")) updateTrack(t, k, e.target.value.trim() || null); }} />
              ))}
            </div>
          </details>
          {showCopyright && (
            <div style={{ marginTop: 8, paddingLeft: 58 }}>
              <CopyrightRowStatus
                styles={styles}
                checklist={t.copyright_checklist}
                trackLabel={t.track_name || `Track ${t.sort_order}`}
                onSave={(next) => updateTrack(t, "copyright_checklist", next)}
              />
            </div>
          )}
        </div>
      ))}
      <button onClick={addTrack} className={styles.btnSmall}>+ Add Track</button>
    </div>
  );
}

// Round 88 2nd follow-up — the Copyright Checklist's own tab. Release-
// level checklist always shows (this is "just the move" for a Single —
// same 3 rights, same fields, previously rendered inline on Overview).
// For EP/Album, the tracklist ALSO shows here (same TracklistSection
// Overview already uses, just with showCopyright — see above), with each
// track getting its own independent copyright combo underneath it, since
// an EP/Album's individual songs can genuinely have different
// owners/contracts from each other and from the release as a whole.
function CopyrightsTab({ form, update, onSave, saving, onCopyrightChange, saveCopyrightChecklist, saveFullyHeld }) {
  const isSingle = form.single_album_ep === "Single";
  return (
    <div>
      <RightsDeclarationBlock styles={styles} releaseId={form.id} declaration={form.rights_declaration} />
      <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, margin: "-8px 0 20px", cursor: "pointer" }}>
        <input type="checkbox" data-switch checked={!!form.rights_fully_held} onChange={(e) => saveFullyHeld(e.target.checked)} />
        Nắm toàn bộ quyền <span style={{ fontWeight: 400, color: "var(--text-faint)", fontSize: 12 }}>— {form.rights_fully_held ? "đúng: VIEENT nắm toàn bộ quyền" : "chưa"}</span>
      </label>
      {/* Round 92 — AR's own general note for the product, per explicit
          request ("count as the AR team note for the product note") —
          not itself part of the copyright data, just living on this tab
          since that's where it was asked for. Plain text, staged/saved
          the same way as every other field on this tab (releases.ar_product_note). */}
      <div className={styles.subheading} style={{ marginTop: 0 }}>Ghi chú AR</div>
      <textarea
        className={styles.input}
        style={{ width: "100%", boxSizing: "border-box", minHeight: 70, resize: "vertical", fontFamily: "inherit", marginBottom: 20 }}
        value={form.ar_product_note || ""}
        onChange={(e) => update("ar_product_note", e.target.value)}
        placeholder="Ghi chú chung của AR cho sản phẩm này…"
      />

      {/* Round 105 — the release-wide checklist is Single-only now. Per
          explicit request/team confirmation, EP/Album never actually used
          this one — they fill copyright in PER TRACK below and use that
          section's own "Copy to all tracks" button when a whole EP/Album
          genuinely shares one owner/contract, rather than a separate
          release-level copy that then has to somehow reconcile with the
          per-track data. Removing it for EP/Album also avoids a dead field
          that Send Upload's new copyright gate would otherwise have to
          decide whether to check (it doesn't — see uploadReady in the
          parent component, which only reads release-level for Single and
          only reads every track for EP/Album). */}
      {isSingle && (
        <>
          <div className={styles.subheading}>Checklist bản quyền</div>
          {/* Round 109 — "if the product isn't an EP or Album, just show 1
              combo... no need to show the track name" — a single synthetic
              row (a Single has exactly 1 track sharing the release's own
              name, so a Track column would be redundant). Round 115 — same
              pills+one-button consolidation as the EP/Album case, via
              CopyrightRowStatus; nothing to "move up" here (there's no
              separate tracklist section to relocate into for a Single —
              this already IS the one row). Saves straight to `releases` on
              the popup's Save button, same immediate-write pattern as the
              per-track case — no more waiting on this tab's own SaveBar
              for this one field. */}
          <CopyrightSummaryBar
            styles={styles}
            declaredCount={copyrightChecklistIsComplete(form.copyright_checklist) ? 1 : 0}
            totalCount={1}
            countLabel="rights"
          />
          <CopyrightRowStatus
            styles={styles}
            checklist={form.copyright_checklist}
            onSave={(next) => saveCopyrightChecklist(next)}
          />
        </>
      )}

      {!isSingle && (
        <div style={{ marginTop: isSingle ? 24 : 0, borderTop: isSingle ? "1px solid var(--border)" : "none", paddingTop: isSingle ? 20 : 0 }}>
          <TracklistSection releaseId={form.id} showCopyright onCopyrightChange={onCopyrightChange} />
        </div>
      )}

      <SaveBar onSave={onSave} saving={saving} />
    </div>
  );
}

function UrlTab({ form, update, onSave, saving, did, releaseId, onLbmPatch }) {
  const urlFields = [
    ["smartlink", "Smartlink"],
    ["link_lbm", "Link LBM"],
    ["link_share", "Link Share"],
    ["link_preorder", "Link Pre-order"],
    ["link_ugc", "Link Sound TikTok"],
    // Round 307 added ads_perform_url; Round 308 briefly renamed
    // promotion_package_url to it (treating them as one field) — Round
    // 309 correction, per explicit clarification: they're two separate
    // urls, both kept here side by side. promotion_package_url is edited
    // only here and shown among the Media Report magic link's Streaming &
    // Milestone rows; ads_perform_url is edited from the Booking Board's
    // Ads popups (one url for the whole release, not per-brand) and also
    // editable here for convenience, shown on the magic link's Ads card.
    ["promotion_package_url", "URL Promotion Package"],
    ["ads_perform_url", "URL Ads Perform"],
    ["artist_photo_url", "Artist Photo URL"],
    ["project_proposal_url", "Project Proposal URL"],
    ["drive_link", "Link Drive"],
    // Round 92 — same underlying value as the Có Trong Net YouTube panel's
    // YouTube URL field (Data Request grid, Overview tab) and Booking
    // Board's YouTube Ads column popup — one column, editable from any of
    // the 3 places per explicit "add and link to the url tab" request.
    ["youtube_ads_url", "YouTube Ads URL"],
    // Taken from / linked with the same column edited on the Pre-release
    // Workstation (app/workstation/pre-release/page.js) — that page still
    // has its own edit surface too; this is an added edit surface on the
    // detail page's URL tab, not a move.
    ["musixmatch_link", "Musixmatch URL"],
    // Round 46 — old-system "LINK GÓI TT" from the legacy booking board
    // data, kept for backup/reference only. Not tied to any V2 workflow.
    ["link_goi_tt_legacy", "Link Gói TT (Legacy)"],
  ];
  const plStatus = phuLucStatusClient(form);
  return (
    <div>
      <LbmCard styles={styles} releaseId={releaseId} onPatch={onLbmPatch} />
      <div className={styles.grid2}>
        <Field label="UPC">
          <input className={styles.input} value={form.upc || ""} onChange={(e) => update("upc", e.target.value)} />
        </Field>
        {/* Link Media Report keeps its label but is no longer hand-typed —
            it's auto-mapped to whatever magic link exists for this release
            (set the moment one is generated from the media-booking ticket),
            so it always matches what the artist was actually sent. Round 54
            — the SAME link now has 2 names depending on whether the Booking
            Board's "Convert Media Report" has been clicked yet for this
            release: "Package Offer" before, "Media Report" after — see
            release.media_report_status. */}
        <Field label={form.media_report_status ? "Link Media Report" : "Link Package Offer"}>
          {form.link_media_report ? (
            <a
              href={form.link_media_report}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.input}
              style={{ display: "block", color: "var(--accent)", textDecoration: "none", wordBreak: "break-all", lineHeight: "1.4" }}
            >
              {form.link_media_report}
            </a>
          ) : (
            <div className={styles.input} style={{ color: "var(--text-dim)", display: "flex", alignItems: "center" }}>
              auto-filled once a magic link is generated
            </div>
          )}
        </Field>
        {/* Round 432 — "Custom Domain — Package Offer/Media Report"
            (releases.link_media_report_custom) restored, per explicit
            request, ONLY here on the release detail page's URL tab. Round
            88 follow-up 5 removed this field (plus the Media Booking
            ticket list's old "Linkfire url" column and the Package
            Builder popup's "Custom package url" field — all 3 edited this
            same value) because having 3 boxes for one link was causing
            people to fill in the wrong one — see that removal's own
            comment, still accurate history, just no longer the whole
            story. This isn't reversing that reasoning: the other 2 edit
            surfaces (ticket list, Package Builder popup) and the Booking
            Board stay exactly as they are, still with no custom-url
            field. This is narrower — a batch of older tracks still
            actively in progress need their own custom/aesthetic link
            because the new auto-generated Link Media Report doesn't fit
            them, and the detail page is the one place ops needs to be
            able to set that per release. */}
        <Field label="Custom Domain — Package Offer/Media Report">
          <UrlField styles={styles} wide value={form.link_media_report_custom} onChange={(v) => update("link_media_report_custom", v)} />
        </Field>
        {urlFields.map(([key, label]) =>
          key === "smartlink" && form.needs_update ? (
            <Field key={key} label={label}>
              <UrlField styles={styles} wide value={form[key]} onChange={(v) => update(key, v)} disabled disabledTitle={PRIORITY_MODE_WARNING} />
            </Field>
          ) : key === "link_lbm" ? (
            // Round 211 — Label-vs-OPS-upload tag lives next to the field,
            // not inside it — see lib/LinkLbmSourceBadge.js.
            <Field key={key} label={label}>
              <UrlField styles={styles} wide value={form[key]} onChange={(v) => update(key, v)} />
              <LinkLbmSourceBadge styles={styles} value={form.link_lbm_source} onChange={(v) => update("link_lbm_source", v)} />
            </Field>
          ) : (
            <Field key={key} label={label}>
              <UrlField styles={styles} wide value={form[key]} onChange={(v) => update(key, v)} />
                          {(key === "link_share" || key === "smartlink") && <TgLinkNoticeButton styles={styles} releaseId={releaseId} kind={key} value={form[key]} />}
            </Field>
          )
        )}
      </div>
      <Field label="URL Phụ Lục">
        <UrlField styles={styles} wide value={form.link_phu_luc} onChange={(v) => update("link_phu_luc", v)} />
      </Field>
      <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 16 }}>
        Status Phụ Lục: <span style={{ color: "#ff9d5c", fontWeight: 700 }}>{plStatus}</span>
        {" — "}{phuLucNextStep(form)}
      </p>

      {/* Round 72 — a real, separate "Publishing" ticket, built the same
          way the original Phụ Lục ticket is (releases.link_publishing/
          publishing_ngay_gui/publishing_ngay_ky, own status state machine,
          own ticket type) — NOT the same thing as Phụ Lục Publishing
          (round 71's PublishingUrlField reading a ticket's `data` was
          wrong/reverted; that field belongs to Phụ Lục Publishing only,
          left untouched again). See app/tickets/publishing/ for the list. */}
      <Field label="URL Publishing">
        <UrlField styles={styles} wide value={form.link_publishing} onChange={(v) => update("link_publishing", v)} />
      </Field>
      <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 16 }}>
        Status Publishing: <span style={{ color: "#ff9d5c", fontWeight: 700 }}>{publishingStatusClient(form)}</span>
        {" — "}{publishingNextStep(form)}
      </p>

      <SaveBar onSave={onSave} saving={saving} />

      <AllUrlsSection did={did} releaseId={releaseId} />
    </div>
  );
}

// Mirrors publishing_status() in schema.sql — client-side, same idea as
// phuLucStatusClient above.
function publishingStatusClient(form) {
  if (form.link_publishing && form.publishing_ngay_ky) return "Đã Ký";
  if (form.link_publishing && form.publishing_ngay_gui) return "Chờ Ký";
  if (form.link_publishing) return "Đã Soạn";
  return "Chưa Soạn";
}

function publishingNextStep(form) {
  if (!form.link_publishing) return "add a URL Publishing above to begin.";
  if (!form.publishing_ngay_gui) return "next: set Ngày Gửi (Booking tab).";
  if (!form.publishing_ngay_ky) return "next: set Ngày Ký (Booking tab).";
  return "complete.";
}

// Pulls together every URL-shaped piece of data tied to this DID from
// everywhere else in the system — Booking Board links, ticket URL fields
// (Phái Sinh / Manual Claim / Report Conflict / any other type with a url
// or refLink field), and Magic Links — so this tab is the one place to
// see every link connected to the release, not just the columns on the
// release row itself. Read-only: each source still gets edited at its own
// canonical location (Booking Board, the ticket itself, etc.) — this is a
// convenience index, not a second copy to keep in sync.
function AllUrlsSection({ did, releaseId }) {
  const [groups, setGroups] = useState(null); // null = loading

  useEffect(() => {
    if (!supabase || !did || !releaseId) return;
    let cancelled = false;

    (async () => {
      const found = [];

      const { data: bookingLinks } = await supabase
        .from("media_booking_entries")
        .select("channel_name, platform, link")
        .eq("release_id", releaseId)
        .not("link", "is", null);
      (bookingLinks || []).forEach((b) => {
        (b.link || "").split("\n").map((u) => u.trim()).filter(Boolean).forEach((u) => {
          found.push({ source: "Booking Board", label: b.channel_name || b.platform || "Link", url: u });
        });
      });

      const { data: magicLinks } = await supabase
        .from("magic_links")
        .select("token, sent_at, created_at")
        .eq("release_id", releaseId)
        .order("created_at", { ascending: false });
      (magicLinks || []).forEach((m, i) => {
        found.push({
          source: "Magic Link",
          label: m.sent_at ? "Sent" : `Generated${i > 0 ? " (older)" : ""}`,
          url: `${window.location.origin}/pick-package/${m.token}`,
        });
      });

      const { data: tix } = await supabase
        .from("tickets")
        .select("id, tab_id, data, ticket_tabs(key)")
        .contains("data", { releaseId: did })
        .is("deleted_at", null);
      (tix || []).forEach((t) => {
        const tabKey = t.ticket_tabs?.key || "ticket";
        ["url", "refLink"].forEach((field) => {
          const raw = t.data?.[field];
          if (!raw) return;
          raw.split("\n").map((u) => u.trim()).filter(Boolean).forEach((u) => {
            found.push({ source: TICKET_TYPE_LABELS[tabKey] || tabKey, label: field === "refLink" ? "LBM url" : "URL", url: u });
          });
        });
      });

      if (!cancelled) setGroups(found);
    })();

    return () => { cancelled = true; };
  }, [did, releaseId]);

  const validLinks = (groups || []).filter((g) => /^https?:\/\/\S+$/i.test(g.url));

  return (
    <div style={{ marginTop: 28, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
      <div className={styles.subheading} style={{ marginTop: 0 }}>All URLs Related to This DID</div>
      <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: -8, marginBottom: 12 }}>
        Read-only — pulled from the Booking Board, every ticket referencing this release, and Magic Links. Edit each at its own source.
      </p>
      {groups === null ? (
        <div style={{ color: "var(--text-faint)", fontSize: 12 }}>Loading…</div>
      ) : validLinks.length === 0 ? (
        <div style={{ color: "var(--text-faint)", fontSize: 12 }}>Nothing found elsewhere yet.</div>
      ) : (
        <div style={{ display: "grid", gap: 4 }}>
          {validLinks.map((g, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
              <span style={{ color: "var(--text-faint)", minWidth: 110, flexShrink: 0 }}>{g.source} — {g.label}</span>
              <a href={g.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {g.url}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Clear, actionable next step instead of a vague "go check another tab"
// pointer — tells you exactly what's missing right now.
function phuLucNextStep(form) {
  if (!form.link_phu_luc) return "add a URL Phụ Lục above to begin.";
  if (!form.phu_luc_ngay_gui) return "next: set Ngày Gửi (Pre-release & Note tab).";
  if (!form.phu_luc_ngay_ky) return "next: set Ngày Ký (Pre-release & Note tab).";
  return "complete.";
}

// Mirrors phu_luc_status() in schema.sql — client-side so the URL tab can
// show it live without a round trip.
function phuLucStatusClient(form) {
  if (form.link_phu_luc && form.phu_luc_ngay_ky) return "Đã Ký";
  if (form.link_phu_luc && form.phu_luc_ngay_gui) return "Chờ Ký";
  if (form.link_phu_luc) return "Đã Soạn";
  return "Chưa Soạn";
}

// Mirrors the Booking Board's "All" filter exactly (app/booking/page.js) —
// one aggregate ratio per Hạng Mục, no brand/platform breakdown, and (same
// as Booking Board's "All" view) read-only: no add-link here anymore.
// Actual booking happens on the Booking Board, which has the real
// brand/platform-scoped columns this page used to fake with a flat
// TikTok/Facebook/Instagram/YouTube grid — that grid predated the
// category+brand model entirely and could drift from it (no category_id,
// no brand), so it's gone rather than kept in sync by hand. The old
// Direct/Partner "Channel Type" switch here is gone for the same reason —
// that split only ever applied to TikTok Channel (see Booking Board), not
// every category the way this page treated it.
// Which booking round applies to this release, decided automatically —
// no more manual INT/Đợt 1/Đợt 2 picker here (that's still on the Booking
// Board itself, unaffected — this tab is read-only, see the hint text
// below). Đợt 2 is never auto-picked yet ("hidden always for now" per the
// request that added this — nothing wired for it here yet). Rules:
//   - INT MEDIA package (project_type matches /int media/i), OR the
//     Chỉ Phát Hành + "Send INT MEDIA Follow-up" combo (int_media_requested)
//     -> "INT"
//   - any OTHER real resolved package (not BRIEF & DATA/DEALING, and not
//     bare Chỉ Phát Hành with no INT MEDIA follow-up yet) -> "Đợt 1"
//   - still BRIEF & DATA/DEALING, or Chỉ Phát Hành with no INT MEDIA
//     follow-up sent yet -> null, nothing to show
function resolveBookingRound(form) {
  const isIntType = !!form.project_type && /int\s*media/i.test(form.project_type);
  if (isIntType || form.int_media_requested) return "INT";
  if (!PIPELINE_STAGES.includes(form.project_type) && form.project_type && form.project_type !== "Chỉ Phát Hành") return "Đợt 1";
  return null;
}

function MediaBookingTab({ form, update, onSave, saving, entries, categories, packageItems, mediaBookingTicket, sectionRef, pseudoParent, canSend }) {
  // Round 83 item 3 — gap fix: a pseudo-linked track's own Media Booking
  // tab used to still render its own (separate, always-empty) package
  // builder content — a user could click into it and interact with data
  // that has nothing to do with the inherited package actually in effect.
  // Short-circuited here, same "removes all the package flow from that
  // product" intent as the Package Actions/pipeline-status gates already
  // applied elsewhere on this page.
  if (pseudoParent) {
    return (
      <div ref={sectionRef}>
        <p style={{ fontSize: 13, color: "var(--text-faint)" }}>
          This release is a pseudo-package track — its package is built and managed on the parent
          EP/Album, not here. See{" "}
          <Link href={`/releases/${pseudoParent.id}`} className={`${styles.rowLink} ${styles.productTitle}`}>{pseudoParent.title} ({pseudoParent.did})</Link>.
        </p>
      </div>
    );
  }
  const round = resolveBookingRound(form);
  const roundEntries = round ? entries.filter((e) => e.booking_round === round) : [];
  const feedbackText = mediaBookingTicket?.data?.feedback?.text;

  // "Booked" per Hạng Mục, read off the confirmed package's LIVE lines
  // (packageItems, built from media_booking_package_lines — see Round 430
  // above; no longer the frozen release_package_items snapshot). Its
  // `category` field is either "CategoryName" or "CategoryName — Brand",
  // so matching by prefix sums every brand under that Hạng Mục, same
  // aggregate the Booking Board's "All" column computes from the live
  // package lines.
  function bookedFor(categoryName) {
    const matching = packageItems.filter((it) => it.category === categoryName || (it.category || "").startsWith(`${categoryName} — `));
    if (matching.length === 0) return null;
    return matching.reduce((sum, it) => sum + (it.quantity || 0), 0);
  }

  function addedFor(categoryId) {
    return roundEntries.filter((e) => e.category_id === categoryId).length;
  }

  return (
    <div ref={sectionRef}>
      {feedbackText && (
        <div style={{ background: "rgba(255,107,26,0.08)", border: "1px solid var(--accent)", borderRadius: 8, padding: 12, marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--accent-soft)", marginBottom: 4 }}>
            Artist feedback — package change requested
          </div>
          <div style={{ fontSize: 12, color: "#ddd", whiteSpace: "pre-line" }}>{feedbackText}</div>
          <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 6 }}>
            Use "Send Package Ticket Again" above to send this back to Marketing.
          </div>
        </div>
      )}

      {canSend && <BookingSendCard styles={styles} releaseId={form.id} />}

      {packageItems.length > 0 && (
        <>
          <div className={styles.subheading} style={{ marginTop: 0 }}>Chosen Package — Itemized</div>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
          <table className={styles.table} style={{ marginBottom: 24 }}>
            <thead><tr><th>Hạng Mục</th><th>Số Lượng</th><th>Chi Tiết</th><th>Thành Tiền</th></tr></thead>
            <tbody>
              {packageItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.category}</td>
                  <td>{item.quantity != null ? `${item.quantity} ${item.unit || ""}` : "—"}</td>
                  <td style={{ fontSize: 11, color: "var(--text-faint)", whiteSpace: "pre-line" }}>{formatDetailText(item.detail) || "—"}</td>
                  <td>{fmtVnd(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: -16, marginBottom: 24 }}>
            The confirmed package itself isn't round-scoped — it's one package, picked once. Only the booking links and Added/Booked counts below change per round.
          </p>
        </>
      )}

      {/* No more manual INT/Đợt 1/Đợt 2 picker — round is decided
          automatically from the release's package state (see
          resolveBookingRound above) and just shown as a label, not a
          choice. Editing which round a link belongs to still happens on
          the Booking Board itself; this tab has only ever been a
          read-only summary (see the hint text at the bottom). */}
      {round ? (
        <>
          <div className={styles.subheading} style={{ marginTop: 0 }}>Booking Links — {round}</div>
          {roundEntries.filter((e) => e.link).length > 0 ? (
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, marginBottom: 24, fontFamily: "monospace", fontSize: 12, whiteSpace: "pre-line", color: "var(--text-muted)" }}>
              {roundEntries
                .filter((e) => e.link)
                .flatMap((e) => e.link.split("\n").map((u) => u.trim()).filter(Boolean).map((u) => `${e.channel_name ? e.channel_name : e.platform}: ${u}`))
                .join("\n")}
            </div>
          ) : (
            <p style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 24 }}>No links added for {round} yet.</p>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            {categories.map((c) => {
              const booked = bookedFor(c.name);
              const added = addedFor(c.id);
              const isDone = booked != null && booked > 0 && added >= booked;
              return (
                <div key={c.id} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#ff6b1a", marginBottom: 8, textTransform: "uppercase" }}>
                    {c.name}
                  </div>
                  {isDone ? (
                    <span style={{ color: "#7ee6a8", fontWeight: 800, fontSize: 13 }}>DONE</span>
                  ) : booked != null ? (
                    <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{added} / {booked}</span>
                  ) : (
                    <span style={{ color: "var(--text-faint)", fontSize: 13 }}>{added} / —</span>
                  )}
                </div>
              );
            })}
          </div>
          <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: 12 }}>
            Add/manage individual booking links on the Booking Board — this is a read-only summary per Hạng Mục, same as its "All" filter.
          </p>
        </>
      ) : (
        <p style={{ color: "var(--text-faint)", fontSize: 12 }}>
          Booking links will show here once a package is picked (or, for Chỉ Phát Hành, once an INT MEDIA follow-up is sent).
        </p>
      )}

      {/* Moved here from the old "Pre-release & Note" tab — Phụ Lục is a
          Booking-side deliverable, this tab is where it belongs. */}
      <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
        <div className={styles.subheading} style={{ marginTop: 0 }}>Phụ Lục (Booking)</div>
        <div className={styles.grid2}>
          {/* Round 161 — new field, per explicit request: AR fills this in
              here on the release itself; the Phụ Lục ticket list (Giá Trị
              PL column) reads/writes the exact same releases.phu_luc_gia_tri
              column — same "release is the single source of truth, ticket
              just points at it" pattern Ngày Gửi/Ngày Ký already use right
              below. Falls back to displaying a pre-Round-161 ticket's own
              data.giaTri if this is still blank — see app/tickets/phu-luc/
              page.js's own comment — but always WRITES here from now on. */}
          <Field label="Giá Trị Phụ Lục">
            <input className={styles.input} value={form.phu_luc_gia_tri || ""} onChange={(e) => update("phu_luc_gia_tri", e.target.value)} />
          </Field>
          <Field label="Ngày Gửi">
            <DateInput className={styles.input} value={form.phu_luc_ngay_gui || ""} onChange={(e) => update("phu_luc_ngay_gui", e.target.value)} />
          </Field>
          <Field label="Ngày Ký">
            <DateInput className={styles.input} value={form.phu_luc_ngay_ky || ""} onChange={(e) => update("phu_luc_ngay_ky", e.target.value)} />
          </Field>
        </div>
        <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 0 }}>
          Status Phụ Lục: <span style={{ color: "#ff9d5c", fontWeight: 700 }}>{phuLucStatusClient(form)}</span>
          {" — "}{phuLucNextStep(form)}
        </p>
        <SaveBar onSave={onSave} saving={saving} />
      </div>

      {/* Round 72 — same "Ngày Gửi/Ngày Ký" pattern as Phụ Lục (Booking)
          above, for the new separate Publishing ticket (URL Publishing
          lives on the URL tab). */}
      <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 }}>
        <div className={styles.subheading} style={{ marginTop: 0 }}>Publishing (Booking)</div>
        <div className={styles.grid2}>
          <Field label="Ngày Gửi">
            <DateInput className={styles.input} value={form.publishing_ngay_gui || ""} onChange={(e) => update("publishing_ngay_gui", e.target.value)} />
          </Field>
          <Field label="Ngày Ký">
            <DateInput className={styles.input} value={form.publishing_ngay_ky || ""} onChange={(e) => update("publishing_ngay_ky", e.target.value)} />
          </Field>
        </div>
        <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 0 }}>
          Status Publishing: <span style={{ color: "#ff9d5c", fontWeight: 700 }}>{publishingStatusClient(form)}</span>
          {" — "}{publishingNextStep(form)}
        </p>
        <SaveBar onSave={onSave} saving={saving} />
      </div>
    </div>
  );
}

function PitchingTab({ form, update, onSave, saving }) {
  const statusOpts = ["", "Chưa thực hiện", "Đang thực hiện", "Đã pitching", "Không thực hiện"];
  const nctZingOpts = ["", "Chưa thực hiện", "Đã pitching", "Không hỗ trợ", "Có gói"];
  return (
    <div>
      <div className={styles.grid2} style={{ marginBottom: 16 }}>
        <Field label="Priority Pitching">
          <select className={styles.select} value={form.priority_pitching || ""} onChange={(e) => update("priority_pitching", e.target.value)}>
            {statusOpts.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
          </select>
        </Field>
        <Field label="ISRC">
          <input className={styles.input} value={form.isrc || ""} onChange={(e) => update("isrc", e.target.value)} />
        </Field>
        <Field label="Apple ID">
          <input className={styles.input} value={form.apple_id || ""} onChange={(e) => update("apple_id", e.target.value)} />
        </Field>
      </div>

      <div className={styles.grid2}>
        <Field label="Spotify Status">
          <select className={styles.select} value={form.pitching_status_spotify || ""} onChange={(e) => update("pitching_status_spotify", e.target.value)}>
            {statusOpts.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
          </select>
        </Field>
        {/* Round 79 — Apple joined Priority/Spotify/NCT/Zing as a real
            tracked pitching platform (its own status column, own tab in
            the Pitching Workstation popup) — added here too so this
            column isn't only editable from the workstation. */}
        <Field label="Apple Status">
          <select className={styles.select} value={form.pitching_status_apple || ""} onChange={(e) => update("pitching_status_apple", e.target.value)}>
            {statusOpts.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
          </select>
        </Field>
        <Field label="NCT Status">
          <select className={styles.select} value={form.pitching_status_nct || ""} onChange={(e) => update("pitching_status_nct", e.target.value)}>
            {nctZingOpts.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
          </select>
        </Field>
        <Field label="Zing Status">
          <select className={styles.select} value={form.pitching_status_zing || ""} onChange={(e) => update("pitching_status_zing", e.target.value)}>
            {nctZingOpts.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
          </select>
        </Field>
      </div>

      <div className={styles.subheading}>Spotify Extra Fields</div>
      <div className={styles.grid2}>
        <Field label="Pitch Genre">
          <input className={styles.input} value={form.pitch_genre || ""} onChange={(e) => update("pitch_genre", e.target.value)} />
        </Field>
        <Field label="Mood">
          <input className={styles.input} value={form.pitch_mood || ""} onChange={(e) => update("pitch_mood", e.target.value)} />
        </Field>
        <Field label="Instrumental">
          <input className={styles.input} value={form.pitch_instrumental || ""} onChange={(e) => update("pitch_instrumental", e.target.value)} />
        </Field>
        <Field label="Pitch Note">
          <textarea className={styles.textarea} value={form.pitch_note || ""} onChange={(e) => update("pitch_note", e.target.value)} />
        </Field>
        <Field label="Memo">
          <textarea className={styles.textarea} value={form.pitch_memo || ""} onChange={(e) => update("pitch_memo", e.target.value)} />
        </Field>
      </div>
      <SaveBar onSave={onSave} saving={saving} />
    </div>
  );
}

// View-only display for a field OPS updates from its own workstation, not
// from here — reads straight off `form` (the same release row the
// workstation writes to), so it always reflects whatever OPS's workstation
// has live, no separate copy to fall out of sync. A URL renders as an
// openable link like everywhere else url-shaped values show up.
function ReadOnlyField({ label, value, isUrl }) {
  return (
    <Field label={label}>
      {value && isUrl ? (
        <a href={value} target="_blank" rel="noopener noreferrer" className={styles.input} style={{ display: "block", color: "var(--accent)", textDecoration: "none", wordBreak: "break-all", lineHeight: "1.4" }}>
          {value}
        </a>
      ) : (
        <div className={styles.input} style={{ color: value ? "var(--text-muted)" : "var(--text-dim)", display: "flex", alignItems: "center" }}>
          {value || "—"}
        </div>
      )}
    </Field>
  );
}

function PreReleaseTab({ form, update, onSave, saving }) {
  return (
    <div>
      <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -4, marginBottom: 12 }}>
        The 6 fields below are set on the Pre-release Workstation, not here — view only. Whatever OPS updates there shows up here the next time this page loads.
      </p>
      <div className={styles.grid2}>
        <ReadOnlyField label="CANVAS MV Status" value={form.canva_mv_status} />
        <ReadOnlyField label="CANVAS Status" value={form.canva_status} />
        <ReadOnlyField label="Artist Pick Status" value={form.artist_pick_status} />
        <ReadOnlyField label="Musixmatch Link" value={form.musixmatch_link} isUrl />
        <ReadOnlyField label="Musixmatch Status" value={form.musixmatch_status} />
        <ReadOnlyField label="NCT Lyric" value={form.nct_lyric} />
      </div>

      {/* Phụ Lục (Booking) moved to the Media Booking tab, and Next Step
          Note moved to the bottom of Overview (right before Save) — both
          per explicit request. */}

      <div className={styles.subheading}>Linkshare Note</div>
      <div className={styles.grid2}>
        <Field label="Tiktok Release Timing">
          <select className={styles.select} value={form.linkshare_tiktok_timing || ""} onChange={(e) => update("linkshare_tiktok_timing", e.target.value)}>
            <option value="">—</option>
            {LINKSHARE_TIKTOK_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Facebook Release Timing">
          <select className={styles.select} value={form.linkshare_facebook_timing || ""} onChange={(e) => update("linkshare_facebook_timing", e.target.value)}>
            <option value="">—</option>
            {LINKSHARE_FACEBOOK_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
      </div>

      <div className={styles.subheading}>Generated Notes (preview)</div>
      <pre style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, fontSize: 12, color: "var(--text-muted)", whiteSpace: "pre-wrap" }}>
{buildProductNote(form)}
      </pre>
      <pre style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, fontSize: 12, color: "var(--text-muted)", whiteSpace: "pre-wrap", marginTop: 10 }}>
{buildLinkshareNote(form)}
      </pre>

      <SaveBar onSave={onSave} saving={saving} />
    </div>
  );
}

// View-only. Pulls stream metrics + milestone chart entries by DID.
// NOTE: matching derivative (phái sinh) tracks that aren't in NEW RELEASE
// isn't resolved yet — only an exact DID match is done here; fuzzy/derivative
// matching is flagged as a follow-up, not implemented in this pass.
function StreamingMilestoneTab({ form }) {
  const [metrics, setMetrics] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !form.did) { setLoading(false); return; }
    (async () => {
      const { data: links } = await supabase.from("release_dsp_links").select("id, platform, url_or_id").eq("release_id", form.id);
      let snaps = [];
      if (links && links.length) {
        const { data } = await supabase
          .from("dsp_metrics_snapshots")
          .select("*, release_dsp_links!inner(platform, release_id)")
          .eq("release_dsp_links.release_id", form.id)
          .order("fetched_at", { ascending: false })
          .limit(20);
        snaps = data || [];
      }
      const { data: chart } = await supabase
        .from("milestone_chart_entries")
        .select("*")
        .eq("did", form.did)
        .order("entry_date", { ascending: false });
      setMetrics(snaps);
      setMilestones(chart || []);
      setLoading(false);
    })();
  }, [form.id, form.did]);

  return (
    <div>
      {/* Round 308 briefly renamed this to "Ads Perform" — Round 309
          correction restores it to Promotion Package (they're two
          separate urls; this Streaming & Milestone tab is specifically
          where Promotion Package lives, per explicit placement request —
          Ads Perform belongs on the Booking Board's Ads popups instead,
          see AdsCell). The Media Report magic link's own Streaming &
          Milestone section mirrors this same placement. */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <span className={styles.fieldLabel}>Promotion Package</span>
        {form.cancelled_at && <span title={form.cancel_reason || ""} style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: "rgba(255,80,80,0.15)", color: "#ff8a8a", border: "1px solid rgba(255,80,80,0.45)" }}>{form.hold_status === "pending" ? "⏸ PENDING" : "🛑 CANCELED"}</span>}
        {/^(PENDING|CANCELED)$/.test(form.promotion_package_url || "") ? (
          <span title="Sản phẩm đang dừng — giá trị cũ được giữ lại và trả về khi mở lại (tab Dừng sản phẩm)" style={{ fontSize: 12, fontWeight: 700, color: "#ff8a8a" }}>{form.promotion_package_url}</span>
        ) : form.promotion_package_url ? (
          <a href={form.promotion_package_url} target="_blank" rel="noopener noreferrer" title="Open Promotion Package link" style={{ fontSize: 18 }}>
            🔗
          </a>
        ) : (
          <span style={{ color: "var(--text-dim)", fontSize: 12 }}>no link set — add one on the URL tab</span>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton />
      ) : (
        <>
          <div className={styles.subheading}>Stream Numbers</div>
          {metrics.length === 0 ? (
            <p style={{ color: "var(--text-faint)", fontSize: 12, marginBottom: 20 }}>No stream data linked yet.</p>
          ) : (
            <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table} style={{ marginBottom: 24 }}>
              <thead><tr><th>Platform</th><th>Streams</th><th>Fetched</th></tr></thead>
              <tbody>
                {metrics.map((m) => (
                  <tr key={m.id}>
                    <td>{m.release_dsp_links?.platform}</td>
                    <td>{m.streams ?? "—"}</td>
                    <td>{fmtDate(m.fetched_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}

          <div className={styles.subheading}>Milestone (Chart Rank)</div>
          <p style={{ color: "var(--text-faint)", fontSize: 11, marginTop: -8, marginBottom: 12 }}>
            Matched by exact DID ({form.did || "—"}). Derivative-track matching isn't implemented yet.
          </p>
          {milestones.length === 0 ? (
            <p style={{ color: "var(--text-faint)", fontSize: 12 }}>No milestone entries for this DID.</p>
          ) : (
            <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <thead><tr><th>Chart</th><th>Date</th><th>Rank</th><th>Platform</th></tr></thead>
              <tbody>
                {milestones.map((m) => (
                  <tr key={m.id}>
                    <td>{m.chart}</td>
                    <td>{fmtDate(m.entry_date)}</td>
                    <td>{m.rank}</td>
                    <td>{m.platform || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Team assignment per row is a BEST-GUESS mapping (per explicit request),
// not sourced from any existing data — nothing in the codebase ties these
// release-level fields to a team today. Assigned by which
// workstation/tab each field is normally edited from: Metadata Checklist,
// Smartlink/UPC/Link LBM/Link Share are all Upload/Confirm territory
// (OPS); Pitching status fields are the Pitching workstation (OPS);
// CANVAS Status/Artist Pick Status/Musixmatch are the Pre-release
// workstation (OPS); Media Booking entries is the Booking Board
// (Marketing); Link Drive is filled in at creation (AR). This is heavily
// OPS-weighted because most of these fields genuinely are OPS workstation
// fields today — correct any of these if they should sit elsewhere.
function TasklistTab({ form, bookingEntries }) {
  // Metadata Checklist fields are tri-state strings ("false"/"true"/"update"),
  // not real booleans — flagged with "gate: true" so the row below renders a
  // TBU state instead of just falling through the plain truthy check (which
  // would otherwise show "✓ Filled" for the string "false").
  const items = [
    ["Link Drive", form.drive_link, false, "AR"],
    ["Metadata: Audio", form.meta_audio, true, "OPS"],
    ["Metadata: Artwork", form.meta_artwork, true, "OPS"],
    ["Metadata: Working Files", form.meta_working_files, true, "OPS"],
    ["Metadata: Lyric", form.meta_lyric, true, "OPS"],
    ["Metadata: MV", form.meta_mv, true, "OPS"],
    ["Metadata: Doc", form.meta_doc, true, "OPS"],
    ["Gen AI", form.gen_ai, false, "OPS"],
    ["Smartlink", form.smartlink, false, "OPS"],
    ["UPC", form.upc, false, "OPS"],
    ["Link LBM", form.link_lbm, false, "OPS"],
    ["Link Share", form.link_share, false, "OPS"],
    ["Media Booking entries", bookingEntries.length > 0, false, "Marketing"],
    ["Pitching: Spotify", form.pitching_status_spotify, false, "OPS"],
    ["Pitching: NCT", form.pitching_status_nct, false, "OPS"],
    ["Pitching: Zing", form.pitching_status_zing, false, "OPS"],
    ["CANVAS Status", form.canva_status, false, "OPS"],
    ["Artist Pick Status", form.artist_pick_status, false, "OPS"],
    ["Musixmatch", form.musixmatch_link, false, "OPS"],
  ];

  const grouped = TEAMS.map((team) => ({ team, rows: items.filter((it) => it[3] === team) })).filter((g) => g.rows.length > 0);

  return (
    <div>
      {grouped.map(({ team, rows }) => (
        <div key={team} style={{ marginBottom: 20 }}>
          <div className={styles.subheading} style={{ marginTop: 0 }}>{team}</div>
          <div className={styles.scrollBox} style={{ overflowX: "auto" }}>
          <table className={styles.table}>
            <thead>
              <tr><th>Field</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map(([label, val, isGate]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td>
                    {isGate ? (
                      val === "true" ? (
                        <span style={{ color: "#7ee6a8" }}>✓ Filled</span>
                      ) : val === "update" ? (
                        <span style={{ color: "#ffca4d" }}>◐ TBU</span>
                      ) : (
                        <span style={{ color: "var(--text-dim)" }}>— Empty</span>
                      )
                    ) : val ? (
                      <span style={{ color: "#7ee6a8" }}>✓ Filled</span>
                    ) : (
                      <span style={{ color: "var(--text-dim)" }}>— Empty</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ))}
    </div>
  );
}

// buildProductNote/buildLinkshareNote moved to lib/releaseNotes.js so the
// OPS Upload ticket list can show the exact same live-computed notes
// (imported at the top of this file) without re-deriving the template.
