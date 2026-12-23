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
const MANAGEMENT_REQUEST_TYPE_KEYS = REQUEST_TYPES.filter((t) => t.group === "management").map((t) => t.key);
import { RELEASE_CRITICAL_FIELDS, notifyReleaseCriticalChange } from "../../../lib/releaseChangeNotify";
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
import ReleaseHoldTab from "../../../lib/ReleaseHoldTab";
import PackageRequestPopup from "../../../lib/PackageRequestPopup";
const TABS = [
  { key: "overview", label: "T\u1ED5ng H\u1EE3p" },
  { key: "copyrights", label: "Copyrights" },
  { key: "info", label: "H\u1ED3 s\u01A1 ph\xE1t h\xE0nh" },
  // Round 697 — step-2 release info form (answers, files, docs, AR confirm)
  { key: "url", label: "URL" },
  { key: "media_booking", label: "Media Booking" },
  { key: "pitching", label: "Pitching" },
  { key: "pre_release", label: "Pre-release & Note" },
  { key: "streaming_milestone", label: "Streaming/Milestone" },
  { key: "tasklist", label: "Tasklist" }
];
const PIPELINE_STAGES = ["BRIEF & DATA", "SENT TO MARKETING", "DEALING"];
export default function ReleaseDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const canSimulate = seesAllTeams(profile) || hasTeam(profile, "AR");
  const canResetToDealing = isAdminOrAbove(profile);
  const [release, setRelease] = useState(null);
  const [form, setForm] = useState(null);
  const [lblLabelRow, setLblLabelRow] = useState(null);
  useEffect(() => {
    if (!supabase || !form?.label) {
      setLblLabelRow(null);
      return;
    }
    supabase.from("labels").select("id, default_lbl_tag").eq("label_name", form.label).maybeSingle().then(({ data }) => setLblLabelRow(data || null));
  }, [form?.label]);
  const dirtyKeysRef = useRef(/* @__PURE__ */ new Set());
  const [pitchingTicket, setPitchingTicket] = useState(null);
  const [pitchingTypesDraft, setPitchingTypesDraft] = useState({ priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false });
  const [artistProfileTickets, setArtistProfileTickets] = useState([]);
  const artistProfileExistingKeys = new Set(artistProfileTickets.map((t) => artistVerifyKey(t.data?.artistName, artistVerifyRequestTypeOf(t))));
  const [artistProfileDraft, setArtistProfileDraft] = useState({ verification: {}, new: {} });
  function updateArtistProfileDraft(requestType, artistName, patch) {
    setArtistProfileDraft((prev) => ({
      ...prev,
      [requestType]: { ...prev[requestType], [artistName]: { ...prev[requestType]?.[artistName] || { checked: false, platforms: [] }, ...patch } }
    }));
  }
  const [managementPlatforms, setManagementPlatforms] = useState([]);
  const [managementDraft, setManagementDraft] = useState({});
  function updateManagementDraft(requestType, patch) {
    setManagementDraft((prev) => ({ ...prev, [requestType]: { ...prev[requestType] || { checked: false }, ...patch } }));
  }
  const [artistProfileDuplicateWarning, setArtistProfileDuplicateWarning] = useState(null);
  const [tab, setTab] = useState("overview");
  const [topNoteTeam, setTopNoteTeam] = useState(NOTE_PANEL_TEAMS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [packageItems, setPackageItems] = useState([]);
  const [bookingEntries, setBookingEntries] = useState([]);
  const [bookingCategories, setBookingCategories] = useState([]);
  const [magicLinkUrl, setMagicLinkUrl] = useState(null);
  const [hasMediaBookingTicket, setHasMediaBookingTicket] = useState(false);
  const [pkgPanel, setPkgPanel] = useState(false);
  const [mediaBookingTicket, setMediaBookingTicket] = useState(null);
  const [pitchingInfoTicket, setPitchingInfoTicket] = useState(null);
  const [gateTicketMap, setGateTicketMap] = useState({});
  const [gateTabsMap, setGateTabsMap] = useState({});
  const [productTagSets, setProductTagSets] = useState({});
  const [coTrongNetDraft, setCoTrongNetDraft] = useState(CO_TRONG_NET_DRAFT_DEFAULTS);
  const [trackCopyrightRows, setTrackCopyrightRows] = useState([]);
  const [copyrightGateVersion, setCopyrightGateVersion] = useState(0);
  const searchParams = useSearchParams();
  const mediaBookingSectionRef = useRef(null);
  const [autoScrolled, setAutoScrolled] = useState(false);
  const [pseudoParent, setPseudoParent] = useState(null);
  const [pseudoParentMagicLink, setPseudoParentMagicLink] = useState(null);
  const [pseudoParentError, setPseudoParentError] = useState(null);
  useEffect(() => {
    if (!supabase) return;
    const did = (form?.pseudo_package_parent_did || "").trim();
    if (!did) {
      setPseudoParent(null);
      setPseudoParentMagicLink(null);
      setPseudoParentError(null);
      return;
    }
    const t = setTimeout(async () => {
      const { data: parent } = await supabase.from("releases").select("id, did, title, main_artist, project_type, package_total_value, package_locked, pseudo_package_parent_did").eq("did", did).maybeSingle();
      if (!parent) {
        setPseudoParent(null);
        setPseudoParentMagicLink(null);
        setPseudoParentError("No release found with that DID.");
        return;
      }
      if (form?.did && parent.did === form.did) {
        setPseudoParent(null);
        setPseudoParentMagicLink(null);
        setPseudoParentError("A release can't be its own parent.");
        return;
      }
      if (parent.pseudo_package_parent_did) {
        setPseudoParent(null);
        setPseudoParentMagicLink(null);
        setPseudoParentError("That release is itself a pseudo-package track \u2014 link straight to the real EP/Album instead, not another track.");
        return;
      }
      setPseudoParent(parent);
      setPseudoParentError(null);
      const { data: link } = await supabase.from("magic_links").select("token").eq("release_id", parent.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      setPseudoParentMagicLink(link ? `${window.location.origin}/pick-package/${link.token}` : null);
    }, 400);
    return () => clearTimeout(t);
  }, [form?.pseudo_package_parent_did, form?.did]);
  useEffect(() => {
    if (!supabase) return;
    fetchProductTagSets(supabase).then(setProductTagSets);
  }, []);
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
  const [tagPopupOpen, setTagPopupOpen] = useState(false);
  const [freeTagOptions, setFreeTagOptions] = useState([]);
  useEffect(() => {
    if (!supabase) return;
    supabase.from("releases").select("tags").not("tags", "is", null).limit(5e3).then(({ data }) => {
      const set = /* @__PURE__ */ new Set();
      (data || []).forEach((r) => getFreeTags(r.tags).forEach((t) => set.add(t)));
      setFreeTagOptions([...set].sort());
    });
  }, []);
  function renderSubteamTagControl() {
    if (seesAllTeams(profile)) {
      return /* @__PURE__ */ React.createElement(
        DevSubteamTagButton,
        {
          form,
          subteamNames: MARKETING_SUBTEAM_TAGS,
          open: tagPopupOpen,
          onToggleOpen: () => setTagPopupOpen((o) => !o),
          onClose: () => setTagPopupOpen(false),
          onToggleTag: toggleSubteamTag
        }
      );
    }
    const ownMarketingTags = hasTeam(profile, SUBTEAM_TAG_TEAM) ? profileSubteams(profile).filter((n) => MARKETING_SUBTEAM_TAGS.includes(n)) : [];
    if (ownMarketingTags.length > 0) {
      return /* @__PURE__ */ React.createElement(React.Fragment, null, ownMarketingTags.map((tag) => /* @__PURE__ */ React.createElement(
        SubteamHeaderToggle,
        {
          key: tag,
          name: tag,
          on: effectiveSubteamTags(form).includes(tag),
          onClick: () => toggleSubteamTag(tag)
        }
      )));
    }
    if (canViewSubteamSummaryColumn(profile, SUBTEAM_TAG_TEAM)) {
      return /* @__PURE__ */ React.createElement(
        ReadOnlySubteamSummaryButton,
        {
          form,
          subteamNames: MARKETING_SUBTEAM_TAGS,
          open: tagPopupOpen,
          onToggleOpen: () => setTagPopupOpen((o) => !o),
          onClose: () => setTagPopupOpen(false)
        }
      );
    }
    return null;
  }
  useEffect(() => {
    if (!supabase || !id) return;
    if (!form || form.single_album_ep === "Single" || !form.single_album_ep) {
      setTrackCopyrightRows([]);
      return;
    }
    supabase.from("release_tracks").select("id, copyright_checklist").eq("release_id", id).then(({ data }) => setTrackCopyrightRows(data || []));
  }, [id, form?.single_album_ep, copyrightGateVersion]);
  useEffect(() => {
    if (!supabase || !id) return;
    supabase.from("releases").select("*").eq("id", id).single().then(async ({ data, error: err }) => {
      if (err) {
        setError(err.message);
        return;
      }
      setRelease(data);
      setForm(data);
      dirtyKeysRef.current = /* @__PURE__ */ new Set();
      const { data: confirmedPkgs } = await supabase.from("media_booking_packages").select("*, media_booking_package_lines(*)").eq("release_id", id).order("sort_order", { foreignTable: "media_booking_package_lines" });
      const confirmedPkg = resolvePackageForRelease(data.project_type, confirmedPkgs || []);
      if (confirmedPkg) {
        const { data: pkgCats } = await supabase.from("package_categories").select("id, name");
        const categoryNameById = {};
        (pkgCats || []).forEach((c) => categoryNameById[c.id] = c.name);
        setPackageItems(
          (confirmedPkg.media_booking_package_lines || []).map((l) => ({
            id: l.id,
            category: (categoryNameById[l.category_id] || l.platform || "\u2014") + (l.brand ? ` \u2014 ${l.brand}` : ""),
            unit: l.unit,
            quantity: l.quantity,
            detail: l.detail,
            amount: l.amount
          }))
        );
      } else {
        setPackageItems([]);
      }
      if (!(data.subteam_tags_locked || {}).INDIE) {
        const [catRes, pkgRes] = await Promise.all([
          supabase.from("media_booking_package_categories").select("total_posts, brand").eq("release_id", id).ilike("brand", "%indie%"),
          supabase.from("media_booking_packages").select("id, media_booking_package_lines(quantity, brand)").eq("release_id", id)
        ]);
        const hasIndieCategory = (catRes.data || []).some((r) => (r.total_posts || 0) > 0);
        const hasIndieLine = (pkgRes.data || []).some(
          (pkg) => (pkg.media_booking_package_lines || []).some((l) => (l.brand || "").toLowerCase().includes("indie") && (l.quantity || 0) > 0)
        );
        if (hasIndieCategory || hasIndieLine) {
          const nextTags = setSubteamTagValue(data, "INDIE", true);
          const nextLocked = { ...data.subteam_tags_locked || {}, INDIE: true };
          await supabase.from("releases").update({ tags: nextTags, subteam_tags_locked: nextLocked }).eq("id", id);
          setForm((f) => ({ ...f, tags: nextTags, subteam_tags_locked: nextLocked }));
          setRelease((r) => ({ ...r, tags: nextTags, subteam_tags_locked: nextLocked }));
        }
      }
      const gateTicketTypeKeys = [...new Set(Object.values(GATE_TICKET_TYPES))];
      const fixedTabKeys = ["pitching", "pitching_info", "artist_profile", "media_booking", "publishing"];
      const allTabKeys = [.../* @__PURE__ */ new Set([...fixedTabKeys, ...gateTicketTypeKeys])];
      const { data: allTabs } = await supabase.from("ticket_tabs").select("id, key, default_status").in("key", allTabKeys);
      const tabByKey = {};
      (allTabs || []).forEach((t) => tabByKey[t.key] = t);
      const [pitchingRes, pitchingInfoRes, artistProfileRes, mediaBookingRes, gateRes, publishingRes] = await Promise.all([
        tabByKey.pitching ? supabase.from("tickets").select("*").eq("tab_id", tabByKey.pitching.id).eq("data->>releaseId", data.did).is("deleted_at", null).limit(1) : Promise.resolve({ data: null }),
        tabByKey.pitching_info ? supabase.from("tickets").select("id").eq("tab_id", tabByKey.pitching_info.id).eq("data->>releaseId", data.did).is("deleted_at", null).limit(1) : Promise.resolve({ data: null }),
        tabByKey.artist_profile ? supabase.from("tickets").select("*").eq("tab_id", tabByKey.artist_profile.id).eq("data->>releaseId", data.did).is("deleted_at", null) : Promise.resolve({ data: null }),
        tabByKey.media_booking ? supabase.from("tickets").select("id, status, status_log, data").eq("tab_id", tabByKey.media_booking.id).eq("data->>releaseId", data.did).is("deleted_at", null).limit(1) : Promise.resolve({ data: null }),
        gateTicketTypeKeys.some((k) => tabByKey[k]) ? supabase.from("tickets").select("*").in("tab_id", gateTicketTypeKeys.filter((k) => tabByKey[k]).map((k) => tabByKey[k].id)).in("data->>releaseId", [data.did, data.id].filter(Boolean)).is("deleted_at", null) : Promise.resolve({ data: null }),
        // Round 86 item 4 — Publishing is matched by data.releaseId ===
        // the release's own id (its real UUID/PK), NOT its did like every
        // other gate-linked type — see app/tickets/publishing/page.js.
        tabByKey.publishing ? supabase.from("tickets").select("*").eq("tab_id", tabByKey.publishing.id).eq("data->>releaseId", data.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1) : Promise.resolve({ data: null })
      ]);
      const pitchingFound = pitchingRes.data?.[0] || null;
      setPitchingTicket(pitchingFound);
      if (pitchingFound) setPitchingTypesDraft({ priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false, ...pitchingFound.data });
      setPitchingInfoTicket(pitchingInfoRes.data?.[0] || null);
      setArtistProfileTickets(artistProfileRes.data || []);
      const mbFound = mediaBookingRes.data?.[0] || null;
      setHasMediaBookingTicket(!!mbFound);
      setMediaBookingTicket(mbFound);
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
          if (key && (!map[key] || new Date(t.created_at) > new Date(map[key].created_at))) map[key] = t;
        });
        if (publishingRes.data?.[0]) map.publishing = publishingRes.data[0];
        setGateTicketMap(map);
        if (map.co_trong_net_youtube) {
          setCoTrongNetDraft({ ...CO_TRONG_NET_DRAFT_DEFAULTS, ...map.co_trong_net_youtube.data });
        }
      }
    });
    supabase.from("media_booking_entries").select("*").eq("release_id", id).then(({ data }) => setBookingEntries(data || []));
    supabase.from("package_categories").select("id, name").order("sort_order").then(({ data }) => setBookingCategories(data || []));
    supabase.from("magic_links").select("token").eq("release_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle().then(({ data }) => {
      if (data?.token) setMagicLinkUrl(`${window.location.origin}/pick-package/${data.token}`);
    });
    const channel = supabase.channel(`release-${id}`).on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "releases", filter: `id=eq.${id}` },
      (payload) => {
        const incoming = { ...payload.new };
        dirtyKeysRef.current.forEach((k) => delete incoming[k]);
        setRelease((r) => r ? { ...r, ...incoming } : payload.new);
        setForm((f) => f ? { ...f, ...incoming } : payload.new);
      }
    ).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);
  function update(key, value) {
    dirtyKeysRef.current.add(key);
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }
  function updateArtistTags(tagsKey, textKey, tags) {
    dirtyKeysRef.current.add(tagsKey);
    dirtyKeysRef.current.add(textKey);
    setForm((f) => ({ ...f, [tagsKey]: tags, [textKey]: tags.join(", ") }));
    setSaved(false);
  }
  const artistProfileArtistTags = [.../* @__PURE__ */ new Set([...form?.main_artist_tags || [], ...form?.feature_artist_tags || []])];
  const featureNames = ((form?.feature_artist_tags && form.feature_artist_tags.length ? form.feature_artist_tags.join(", ") : String(form?.feature_artist || "")) || "").trim();
  const headerTitleLines = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, form?.title), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: "0.62em", fontWeight: 600, lineHeight: 1.3, marginTop: 2, color: "var(--text-faint)" } }, form?.main_artist, featureNames ? ` ft. ${featureNames}` : ""));
  useEffect(() => {
    if (searchParams?.get("focus") === "media_booking") setTab("media_booking");
    const tp = searchParams?.get("tab");
    if (tp && TABS.some((x) => x.key === tp)) setTab(tp);
  }, [searchParams]);
  useEffect(() => {
    if (!form) return;
    if (!PIPELINE_STAGES.includes(form.project_type) && form.gate_phu_luc_truyen_thong === "false") {
      update("gate_phu_luc_truyen_thong", "true");
    }
  }, [form?.id, form?.project_type]);
  useEffect(() => {
    if (!form) return;
    const computed = PIPELINE_STAGES.includes(form.project_type) ? "update" : form.project_type === "Ch\u1EC9 Ph\xE1t H\xE0nh" && !form.int_media_requested ? "false" : "true";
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
  async function saveTab() {
    setSaving(true);
    setError(null);
    const newDid = recomputeDid(form.did, form.title, form.main_artist, form.release_date);
    const didChanged = newDid !== form.did;
    const oldDid = form.did;
    const sonyPublishReady = form.gate_sony_publish === "true" && !gateTicketMap.sony_publish && REQUIRED_META_KEYS.every((k) => form[k] === "true");
    const sonyPublishSendsUpload = sonyPublishReady && !form.requested;
    const dirtyPatch = {};
    dirtyKeysRef.current.forEach((k) => {
      dirtyPatch[k] = form[k];
    });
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
    const releasePatch = { ...dirtyPatch, ...sonyPublishSendsUpload ? { requested: true } : {}, ...didChanged ? { did: newDid } : {} };
    const publishingReady = form.gate_publishing === "true" && !gateTicketMap.publishing && (form.publishing_gia_tri || "").trim() !== "";
    if (Object.keys(releasePatch).length > 0) {
      const { error: err } = await supabase.from("releases").update(releasePatch).eq("id", id);
      if (err) {
        setSaving(false);
        setError(err.message);
        return;
      }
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
          actorProfileId: profile?.id
        }).catch((e) => console.error("notifyReleaseCriticalChange failed:", e));
      }
      if ("release_category" in releasePatch && releasePatch.release_category === "Remarketing" && release?.release_category !== "Remarketing") {
        ensureRemarketingIntPackage(supabase, {
          release: { id, did: didChanged ? newDid : oldDid, title: form.title },
          actorProfileId: profile?.id
        }).catch((e) => console.error("ensureRemarketingIntPackage failed:", e));
      }
    }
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
        const mergedPitchingData = { ...pitchingTicket.data, releaseId: newDid, ...pitchingTypesDraft };
        if (JSON.stringify(pitchingTicket.data) !== JSON.stringify(mergedPitchingData)) {
          await supabase.from("tickets").update({ data: mergedPitchingData }).eq("id", pitchingTicket.id);
          setPitchingTicket((t) => ({ ...t, data: mergedPitchingData }));
        }
      } else {
        const { data: tab2 } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pitching").single();
        if (tab2) {
          const newData = { releaseId: newDid, priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false, ...pitchingTypesDraft };
          const { data: created } = await supabase.from("tickets").insert({
            tab_id: tab2.id,
            data: newData,
            status: tab2.default_status,
            status_log: { [tab2.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
            requester_segment: form.requester_segment || null,
            // Round 281 — audit log / requester attribution
            requester_profile_id: release?.created_by_profile_id || profile?.id || null
          }).select().single();
          if (created) {
            setPitchingTicket(created);
            logTicketCreate({ actor: profile?.id, ticketId: created.id });
          }
        }
      }
    }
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
          const dupCandidates = toCreate.map(({ type, artistName }) => ({
            label: artistVerifyKey(artistName, type),
            filters: { releaseId: newDid, artistName, requestType: type }
          }));
          const dupes = await findDuplicateTicketKeys(supabase, apTab.id, dupCandidates);
          const dupeKeys = new Set(dupes.map((d) => d.label));
          if (dupeKeys.size > 0) {
            setArtistProfileDuplicateWarning(
              [...dupeKeys].map((k) => {
                const [artistName, type] = k.split("::");
                return `${artistName} \u2014 ${requestTypeLabel(type)}`;
              })
            );
            dupeKeys.forEach((k) => {
              const [artistName, type] = k.split("::");
              updateArtistProfileDraft(type, artistName, { checked: false });
            });
          }
          const actuallyCreate = toCreate.filter(({ type, artistName }) => !dupeKeys.has(artistVerifyKey(artistName, type)));
          const created = await Promise.all(
            actuallyCreate.map(
              ({ type, artistName, row }) => supabase.from("tickets").insert({
                tab_id: apTab.id,
                data: { releaseId: newDid, requestType: type, artistName, platforms: row.platforms, ...Object.fromEntries(Object.entries(row).filter(([k]) => k !== "checked" && k !== "platforms")) },
                status: apTab.default_status,
                status_log: { [apTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
                requester_segment: form.requester_segment || null,
                // Round 281 — audit log / requester attribution
                requester_profile_id: release?.created_by_profile_id || profile?.id || null
              }).select().single().then(({ data }) => {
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
    if (form.gate_artist_profile_verify === "true") {
      const managementToCreate = MANAGEMENT_REQUEST_TYPE_KEYS.map((type) => ({ type, row: managementDraft?.[type] })).filter(({ row }) => row?.checked).map(({ type, row }) => ({ type, row, validation: validateManagementFields(type, managementPlatforms, row) })).filter(({ validation }) => validation.ok);
      if (managementToCreate.length > 0) {
        const { data: apTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "artist_profile").single();
        if (apTab) {
          const created = await Promise.all(
            managementToCreate.map(
              ({ type, row }) => supabase.from("tickets").insert({
                tab_id: apTab.id,
                data: { releaseId: newDid, ...buildManagementTicketData(type, managementPlatforms, row) },
                status: apTab.default_status,
                status_log: { [apTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
                requester_segment: form.requester_segment || null,
                // Round 281 — audit log / requester attribution
                requester_profile_id: release?.created_by_profile_id || profile?.id || null
              }).select().single().then(({ data }) => {
                if (data) logTicketCreate({ actor: profile?.id, ticketId: data.id });
                return data;
              })
            )
          );
          const createdManagementTickets = created.filter(Boolean);
          if (createdManagementTickets.length > 0) {
            setArtistProfileTickets((prev) => [...prev, ...createdManagementTickets]);
            setManagementDraft((prev) => {
              const next = { ...prev };
              managementToCreate.forEach(({ type }) => {
                next[type] = { ...next[type], checked: false };
              });
              return next;
            });
          }
        }
      }
    }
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
    if (form.package_locked && !PIPELINE_STAGES.includes(form.project_type) && !gateTicketMap.phu_luc) {
      const pl = await ensurePhuLucTicket(supabase, { id: release.id, label: form.label });
      if (pl.created) await refreshPhuLucInMap();
      else if (!pl.ok) console.error("Ph\u1EE5 L\u1EE5c ensure on Save failed:", pl.error);
    }
    const splitShareNeedsIsrc = form.gate_split_share === "true" && !gateTicketMap.split_share && !(form.isrc || "").trim();
    if (splitShareNeedsIsrc) window.alert("Ticket Splitshare ch\u01B0a \u0111\u01B0\u1EE3c g\u1EEDi v\xEC release ch\u01B0a c\xF3 ISRC. H\xE3y nh\u1EADp ISRC r\u1ED3i b\u1EA5m Save l\u1EA7n n\u1EEFa. / Split Share ticket not sent: set the ISRC first, then Save again.");
    const missingGateEntries = Object.entries(GATE_TICKET_TYPES).filter(
      ([gateKey, ticketType]) => !(gateKey === "gate_split_share" && splitShareNeedsIsrc) && gateKey !== "gate_sony_publish" && gateKey !== "gate_phu_luc_truyen_thong" && gateKey !== "gate_co_trong_net_youtube" && gateKey !== "gate_publishing" && form[gateKey] === "true" && !gateTicketMap[ticketType] && gateTabsMap[ticketType]
    );
    if (missingGateEntries.length > 0) {
      const created = await Promise.all(
        missingGateEntries.map(async ([, ticketType]) => {
          const tab2 = gateTabsMap[ticketType];
          const { data: row } = await supabase.from("tickets").insert({
            tab_id: tab2.id,
            data: { releaseId: newDid },
            status: tab2.default_status,
            status_log: { [tab2.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
            requester_segment: form.requester_segment || null,
            // Round 281 — audit log / requester attribution
            requester_profile_id: release?.created_by_profile_id || profile?.id || null
          }).select().single();
          if (row) logTicketCreate({ actor: profile?.id, ticketId: row.id });
          return row ? [ticketType, row] : null;
        })
      );
      const newlyCreated = created.filter(Boolean);
      if (newlyCreated.length > 0) {
        setGateTicketMap((m) => {
          const next = { ...m };
          newlyCreated.forEach(([ticketType, row]) => next[ticketType] = row);
          return next;
        });
      }
    }
    if (sonyPublishReady) {
      const spTab = gateTabsMap.sony_publish;
      if (spTab) {
        const { data: spCreated } = await supabase.from("tickets").insert({
          tab_id: spTab.id,
          data: { releaseId: newDid },
          status: spTab.default_status,
          status_log: { [spTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: release?.created_by_profile_id || profile?.id || null
        }).select().single();
        if (spCreated) {
          setGateTicketMap((m) => ({ ...m, sony_publish: spCreated }));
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
            requester_profile_id: release?.created_by_profile_id || profile?.id || null
          }).select().single();
          if (uploadCreated) logTicketCreate({ actor: profile?.id, ticketId: uploadCreated.id });
        }
      }
    }
    if (publishingReady) {
      const pubTab = gateTabsMap.publishing;
      if (pubTab) {
        const { data: pubCreated } = await supabase.from("tickets").insert({
          tab_id: pubTab.id,
          data: { releaseId: form.id, giaTri: form.publishing_gia_tri, composer: (form.publishing_composer || "").trim() || null },
          status: pubTab.default_status,
          status_log: { [pubTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: release?.created_by_profile_id || profile?.id || null
        }).select().single();
        if (pubCreated) {
          setGateTicketMap((m) => ({ ...m, publishing: pubCreated }));
          logTicketCreate({ actor: profile?.id, ticketId: pubCreated.id });
        }
      }
    }
    setSaving(false);
    setForm((f) => ({ ...f, ...releasePatch }));
    setRelease((r) => ({ ...r, ...releasePatch }));
    dirtyKeysRef.current = /* @__PURE__ */ new Set();
    if (blockedMetaKeys.length > 0) {
      const labels = blockedMetaKeys.map((k) => META_ITEMS.find((m) => m.key === k)?.label || k).join(", ");
      setError(`${labels} \u2014 already Yes with Upload already sent, can't be reverted to No/TBU. That change wasn't saved (everything else was).`);
    }
    setSaved(true);
  }
  async function sendUpload(source, notifyGroup) {
    if (form.requested) return;
    if (await lbmConnected() === false && !window.confirm("B\u1EA1n ch\u01B0a k\u1EBFt n\u1ED1i t\xE0i kho\u1EA3n LabelMaster (LBM) n\xEAn app s\u1EBD KH\xD4NG t\u1EA1o link / b\u1EA3n nh\xE1p LBM cho s\u1EA3n ph\u1EA9m n\xE0y.\n\n(K\u1EBFt n\u1ED1i: tab URL \u2192 khung LabelMaster.)\n\nV\u1EABn g\u1EEDi Upload?")) return;
    const { data: uploadTab } = await supabase.from("ticket_tabs").select("id").eq("key", "newrelease_upload").single();
    if (uploadTab) {
      const { data: uploadCreated } = await supabase.from("tickets").insert({
        tab_id: uploadTab.id,
        data: { releaseId: form.did, project: form.title, artist: form.main_artist, label: form.label },
        // Round 281 — audit log / requester attribution
        requester_profile_id: release?.created_by_profile_id || profile?.id || null
      }).select().single();
      if (uploadCreated) logTicketCreate({ actor: profile?.id, ticketId: uploadCreated.id });
    }
    const patch = { requested: true, link_lbm_source: source || null };
    if (requiredMetaDone < REQUIRED_META_KEYS.length) {
      patch.priority_pitching_used = true;
      patch.needs_update = true;
    }
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
    await sendPackageTicket({ createOnly: true });
    const lbmRes = await lbmAutoCreate(String(id));
    if (lbmRes.patch) {
      setForm((f) => ({ ...f, ...lbmRes.patch }));
      setRelease((r) => ({ ...r, ...lbmRes.patch }));
    }
    notifyTeam("upload_sent", { releaseId: String(id) });
    if (notifyGroup) {
      try {
        const { data: sd } = await supabase.auth.getSession();
        const res = await fetch("/api/release-upload-notice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId: String(id) }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || !j.ok) alert("Upload sent, but the Upload-group message failed: " + (j.error || res.status));
        else if (j.untagged?.length) alert("Posted to the Upload group. Not tagged (no /link yet): " + j.untagged.join(", "));
      } catch (e) {
        alert("Upload sent, but the Upload-group message failed: " + e.message);
      }
    }
    if (lbmRes.info) alert(lbmRes.info);
  }
  async function unlockNeedsUpdate() {
    if (requiredMetaDone < REQUIRED_META_KEYS.length) return;
    const patch = { needs_update: false };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }
  async function sendPackageTicket(opts) {
    if (opts && opts.createOnly === true && (mediaBookingTicket || hasMediaBookingTicket)) return;
    const rq = opts && opts.request ? opts.request : null;
    const reqData = rq ? { requestItems: rq.items || [], requestNote: rq.note || "" } : {};
    if (mediaBookingTicket) {
      const { data: freshTicket, error: fetchErr } = await supabase.from("tickets").select("id, status, status_log, data").eq("id", mediaBookingTicket.id).single();
      if (fetchErr) {
        setError(fetchErr.message);
        return;
      }
      if (freshTicket.status !== "COMPLETE") {
        setMediaBookingTicket(freshTicket);
        return;
      }
      const hasFeedback = !!freshTicket.data?.feedback;
      const newData = { ...freshTicket.data || {}, ...reqData };
      if (hasFeedback) {
        newData.proposedPackage = "Artist request package changed";
        newData.feedback = null;
      }
      const newLog = { ...freshTicket.status_log || {}, REQUESTED: (/* @__PURE__ */ new Date()).toISOString() };
      const requesterProfileId = profile?.id || freshTicket.requester_profile_id || null;
      const { error: updErr } = await supabase.from("tickets").update({ status: "REQUESTED", status_log: newLog, data: newData, requester_profile_id: requesterProfileId }).eq("id", freshTicket.id);
      if (updErr) {
        setError(updErr.message);
        return;
      }
      setMediaBookingTicket((t) => ({ ...t, status: "REQUESTED", status_log: newLog, data: newData, requester_profile_id: requesterProfileId }));
      logTicketStatusChange({ actor: profile?.id, ticketId: freshTicket.id, prevStatus: freshTicket.status, newStatus: "REQUESTED", statusOptions: void 0 });
      await supabase.rpc("fanout_notification", {
        p_team: "Marketing",
        p_type: "new_ticket",
        p_title: "Media Booking ticket reopened",
        p_body: hasFeedback ? `${form.title || "A release"}: artist requested a package change.` : `${form.title || "A release"} needs a package rebuild.`,
        p_link: "/tickets/media-booking",
        p_ticket_id: freshTicket.id
      });
      return;
    }
    const { data: mbTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "media_booking").single();
    if (mbTab) {
      const { data: created, error: insertErr } = await supabase.from("tickets").insert({
        tab_id: mbTab.id,
        data: { releaseId: form.did, proposedPackage: null, ...reqData },
        status: mbTab.default_status,
        status_log: { [mbTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
        // AR is always the requester of a Media Booking ticket — sets
        // trg_notify_on_ticket_complete up to notify AR the moment
        // Marketing marks it COMPLETE (the "magic link goes live +
        // notification fires simultaneously" step of the new cycle).
        requester_segment: "AR",
        // Round 281 — audit log / requester attribution
        requester_profile_id: release?.created_by_profile_id || profile?.id || null
      }).select().single();
      if (insertErr) {
        setError(insertErr.message.includes("only one is allowed per release") ? "A Media Booking ticket for this release already exists." : insertErr.message);
        setHasMediaBookingTicket(true);
        return;
      }
      setMediaBookingTicket(created);
      if (created) {
        logTicketCreate({ actor: profile?.id, ticketId: created.id });
      }
    }
    setHasMediaBookingTicket(true);
    const patch = { package_ticket_sent: true };
    if (form.project_type === "BRIEF & DATA") patch.project_type = "SENT TO MARKETING";
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }
  function handlePitchingToggle(key, checked) {
    setPitchingTypesDraft((d) => ({ ...d, [key]: checked }));
  }
  async function saveFullyHeld(value) {
    const { error: e } = await supabase.from("releases").update({ rights_fully_held: !!value }).eq("id", id);
    if (e) {
      window.alert("Could not save 'Fully held': " + e.message + " (has add-round677-rights-fully-held.sql been run?)");
      return;
    }
    setForm((f) => ({ ...f, rights_fully_held: !!value }));
    setRelease((r) => ({ ...r, rights_fully_held: !!value }));
  }
  async function saveCopyrightChecklist(next) {
    await supabase.from("releases").update({ copyright_checklist: next }).eq("id", id);
    setForm((f) => ({ ...f, copyright_checklist: next }));
    setRelease((r) => ({ ...r, copyright_checklist: next }));
    setCopyrightGateVersion((v) => v + 1);
  }
  async function sendPitchingInfoTicket() {
    if (pitchingInfoTicket) return;
    const { data: piTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pitching_info").single();
    if (!piTab) return;
    const { data: created } = await supabase.from("tickets").insert({
      tab_id: piTab.id,
      data: { releaseId: form.did },
      status: piTab.default_status,
      status_log: { [piTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
      requester_segment: form.requester_segment || null,
      // Round 281 — audit log / requester attribution
      requester_profile_id: release?.created_by_profile_id || profile?.id || null
    }).select().single();
    if (created) {
      setPitchingInfoTicket(created);
      logTicketCreate({ actor: profile?.id, ticketId: created.id });
    }
  }
  async function sendCoTrongNetYoutube() {
    if (gateTicketMap.co_trong_net_youtube) return;
    const tab2 = gateTabsMap.co_trong_net_youtube;
    if (!tab2) return;
    const { data: created } = await supabase.from("tickets").insert({
      tab_id: tab2.id,
      data: { releaseId: form.did, ...coTrongNetDraft },
      status: tab2.default_status,
      status_log: { [tab2.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
      requester_segment: form.requester_segment || null,
      // Round 281 — audit log / requester attribution
      requester_profile_id: release?.created_by_profile_id || profile?.id || null
    }).select().single();
    if (created) {
      setGateTicketMap((m) => ({ ...m, co_trong_net_youtube: created }));
      logTicketCreate({ actor: profile?.id, ticketId: created.id });
    }
  }
  async function sendIntPackage() {
    if (form.int_media_requested && mediaBookingTicket?.status === "COMPLETE") {
      if (!canSimulate || form.package_locked) return;
      const r = await runOne({ did: form.did, legacyDid: "", contractType: "INT MEDIA" }, { allowOverwrite: false });
      if (!r.ok) {
        setError(r.reason);
        return;
      }
      const patch2 = { project_type: "INT MEDIA", package_locked: true, package_total_value: null };
      setForm((f) => ({ ...f, ...patch2 }));
      setRelease((rel) => ({ ...rel, ...patch2 }));
      return;
    }
    const { data: mbTab } = await supabase.from("ticket_tabs").select("id").eq("key", "media_booking").single();
    if (mbTab) {
      const { data: existing } = await supabase.from("tickets").select("id, data, status, status_log").eq("tab_id", mbTab.id).contains("data", { releaseId: form.did }).is("deleted_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (existing) {
        const newLog = { ...existing.status_log || {}, REQUESTED: (/* @__PURE__ */ new Date()).toISOString() };
        const newData = { ...existing.data || {}, proposedPackage: "INT MEDIA" };
        await supabase.from("tickets").update({ status: "REQUESTED", status_log: newLog, data: newData }).eq("id", existing.id);
        setMediaBookingTicket((t) => t && t.id === existing.id ? { ...t, status: "REQUESTED", status_log: newLog, data: newData } : t);
        setHasMediaBookingTicket(true);
        logTicketStatusChange({ actor: profile?.id, ticketId: existing.id, prevStatus: existing.status, newStatus: "REQUESTED", statusOptions: void 0 });
        await supabase.rpc("fanout_notification", {
          p_team: "Marketing",
          p_type: "new_ticket",
          p_title: "Media Booking ticket reopened",
          p_body: `${form.title || "A release"} needs an INT Package add-on package.`,
          p_link: "/tickets/media-booking",
          p_ticket_id: existing.id
        });
      } else {
        const { data: created } = await supabase.from("tickets").insert({
          tab_id: mbTab.id,
          data: { releaseId: form.did, proposedPackage: "INT MEDIA" },
          status: "REQUESTED",
          status_log: { REQUESTED: (/* @__PURE__ */ new Date()).toISOString() },
          // Round 281 — audit log / requester attribution
          requester_profile_id: release?.created_by_profile_id || profile?.id || null
        }).select().single();
        if (created) {
          setMediaBookingTicket(created);
          logTicketCreate({ actor: profile?.id, ticketId: created.id });
        }
        setHasMediaBookingTicket(true);
      }
    }
    const patch = { int_media_requested: true };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
  }
  async function sendOnlyPh() {
    if (!canSimulate || form.package_locked) return;
    const r = await runOne({ did: form.did, legacyDid: "", contractType: "Ch\u1EC9 Ph\xE1t H\xE0nh" }, { allowOverwrite: false });
    if (!r.ok) {
      setError(r.reason);
      return;
    }
    const patch = { project_type: "Ch\u1EC9 Ph\xE1t H\xE0nh", package_locked: true, package_total_value: null };
    setForm((f) => ({ ...f, ...patch }));
    setRelease((rel) => ({ ...rel, ...patch }));
  }
  async function refreshPhuLucInMap() {
    const { data: tab2 } = await supabase.from("ticket_tabs").select("id").eq("key", "phu_luc").single();
    if (!tab2 || !release?.id) return;
    const { data: t } = await supabase.from("tickets").select("*").eq("tab_id", tab2.id).eq("data->>releaseId", release.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1);
    if (t?.[0]) setGateTicketMap((m) => ({ ...m, phu_luc: t[0] }));
  }
  async function createPhuLucTicket() {
    const rel = release || form;
    if (!rel?.id) return;
    const res = await ensurePhuLucTicket(supabase, { id: rel.id, label: form?.label ?? rel.label });
    if (!res.ok) {
      alert(`Could not create the Ph\u1EE5 L\u1EE5c ticket: ${res.error}`);
      return;
    }
    await refreshPhuLucInMap();
  }
  async function sendArtistMediaReport() {
    if (form.media_report_status !== "ready") return;
    if (!window.confirm("Send this Media Report to the artist? This can only be done once, and marks the product as complete.")) return;
    const patch = { media_report_status: "sent", status: "Ho\xE0n th\xE0nh" };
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
  const [creatingDrive, setCreatingDrive] = useState(false);
  async function createDriveFolder() {
    setCreatingDrive(true);
    try {
      const { data: sd } = await supabase.auth.getSession();
      const res = await fetch("/api/release-drive-folder", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId: String(id) }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) {
        alert(j.error || "Could not create the Drive folder.");
        return;
      }
      setForm((f) => f ? { ...f, drive_link: j.url } : f);
    } catch (e) {
      alert("Could not create the Drive folder: " + (e?.message || e));
    } finally {
      setCreatingDrive(false);
    }
  }
  async function updateReleaseTags(nextTags) {
    const prevLbl = getCategoryTag(effectiveReleaseTags(form), "LBL");
    const nextLbl = getCategoryTag(nextTags, "LBL");
    setForm((f) => ({ ...f, tags: nextTags }));
    setRelease((r) => ({ ...r, tags: nextTags }));
    await supabase.from("releases").update({ tags: nextTags }).eq("id", id);
    if (nextLbl && nextLbl !== prevLbl && lblLabelRow && !lblLabelRow.default_lbl_tag) {
      await supabase.from("labels").update({ default_lbl_tag: nextLbl }).eq("id", lblLabelRow.id);
      setLblLabelRow((r) => r ? { ...r, default_lbl_tag: nextLbl } : r);
    }
  }
  async function toggleSubteamTag(subteamName) {
    const current = effectiveSubteamTags(form).includes(subteamName);
    const next = !current;
    if (current && !next) {
      const ok = window.confirm(`Turn off the "${subteamName}" tag for this release?`);
      if (!ok) return;
    }
    const nextTags = toggledSubteamTags(form, subteamName);
    const nextLocked = { ...form.subteam_tags_locked || {}, [subteamName]: true };
    setForm((f) => ({ ...f, tags: nextTags, subteam_tags_locked: nextLocked }));
    await supabase.from("releases").update({ tags: nextTags, subteam_tags_locked: nextLocked }).eq("id", id);
    setRelease((r) => ({ ...r, tags: nextTags, subteam_tags_locked: nextLocked }));
  }
  async function resetToDealing() {
    if (!canResetToDealing) return;
    if (PIPELINE_STAGES.includes(form.project_type)) return;
    if (!window.confirm(`Reset "${form.title || form.did}" back to DEALING? This clears the resolved package decision (contract type, lock, total value) but keeps the already-built Media Booking package for reference.`)) return;
    const patch = { project_type: "DEALING", package_locked: false, package_total_value: null, int_media_requested: false };
    await supabase.from("releases").update(patch).eq("id", id);
    setForm((f) => ({ ...f, ...patch }));
    setRelease((r) => ({ ...r, ...patch }));
    if (mediaBookingTicket) {
      const newLog = { ...mediaBookingTicket.status_log || {}, REQUESTED: (/* @__PURE__ */ new Date()).toISOString() };
      await supabase.from("tickets").update({ status: "REQUESTED", status_log: newLog }).eq("id", mediaBookingTicket.id);
      setMediaBookingTicket((t) => ({ ...t, status: "REQUESTED", status_log: newLog }));
      logTicketStatusChange({ actor: profile?.id, ticketId: mediaBookingTicket.id, prevStatus: mediaBookingTicket.status, newStatus: "REQUESTED", statusOptions: void 0 });
      await supabase.rpc("fanout_notification", {
        p_team: "Marketing",
        p_type: "new_ticket",
        p_title: "Media Booking ticket reopened",
        p_body: `${form.title || "A release"} was reset back to DEALING \u2014 the package decision needs to be rebuilt.`,
        p_link: "/tickets/media-booking",
        p_ticket_id: mediaBookingTicket.id
      });
    }
  }
  if (error && !release) return /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement("div", { className: styles.errorBox }, error)));
  if (!form) return /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, "Loading\u2026"));
  const metaDone = META_ITEMS.filter((m) => form[m.key] === "true").length;
  const requiredMetaDone = REQUIRED_META_KEYS.filter((k) => release?.[k] === "true").length;
  const requiredMetaDoneLive = REQUIRED_META_KEYS.filter((k) => form[k] === "true").length;
  const nameGroupFilled = form.title && form.main_artist && form.release_date;
  const priorityConfirmed = !!pitchingTicket?.data?.priority;
  const isSingleForUpload = !form.single_album_ep || form.single_album_ep === "Single";
  const copyrightGateOk = isSingleForUpload ? copyrightChecklistIsComplete(release?.copyright_checklist) : trackCopyrightRows.length > 0 && trackCopyrightRows.every((t) => copyrightChecklistIsComplete(t.copyright_checklist));
  const uploadReady = nameGroupFilled && (requiredMetaDone === REQUIRED_META_KEYS.length || priorityConfirmed) && copyrightGateOk;
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        height: "calc(100vh - var(--topbar-height))",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "var(--bg)",
        color: "var(--text)"
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { flexShrink: 0, padding: "32px 24px 0", boxShadow: "0 4px 6px -4px rgba(0, 0, 0, 0.35)", position: "relative", zIndex: 1 } }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement(Link, { href: "/releases", className: styles.backLink }, "\u2190 Back to New Release"), release?.cancelled_at && /* @__PURE__ */ React.createElement("div", { style: { background: "rgba(255,80,80,0.14)", border: "1px solid rgba(255,80,80,0.45)", color: "#ff8a8a", borderRadius: 8, padding: "8px 12px", fontSize: 12, marginBottom: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("b", null, release.hold_status === "pending" ? "PENDING \u2014 t\u1EA1m d\u1EEBng" : "CANCELLED"), " \u2014 not counted anywhere", release.cancel_reason ? ` \xB7 ${release.cancel_reason}` : "", canHoldRelease(profile) && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setTab("hold"), style: { marginLeft: "auto", background: "none", border: "1px solid currentColor", color: "inherit", borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer" } }, "M\u1EDF l\u1EA1i / xem tr\u1EA1ng th\xE1i")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, alignItems: "start", marginBottom: 20 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow, style: { marginBottom: 0 } }, form.did || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } }, canHoldRelease(profile) && !release?.cancelled_at && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setTab("hold"), title: "T\u1EA1m d\u1EEBng ho\u1EB7c h\u1EE7y s\u1EA3n ph\u1EA9m (c\u1EA7n m\xE3 email)", style: { background: "none", border: "1px solid rgba(255,80,80,0.5)", color: "#ff6b6b", borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer" } }, "\u26D4 D\u1EEBng s\u1EA3n ph\u1EA9m"), canViewReleaseArPicReadOnly(profile) && /* @__PURE__ */ React.createElement(
      PicHeaderField,
      {
        styles,
        value: form.ar_pic_profile_id || "",
        profiles: arPicProfiles,
        canEdit: canEditReleaseArPic(profile),
        onChange: updateArPic
      }
    ))), firstUrl(form.link_lbm) ? /* @__PURE__ */ React.createElement(
      "a",
      {
        href: firstUrl(form.link_lbm),
        target: "_blank",
        rel: "noopener noreferrer",
        style: { display: "block", textDecoration: "none" },
        title: firstUrl(form.link_lbm)
      },
      /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 4, color: "inherit" } }, headerTitleLines)
    ) : /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 4 } }, headerTitleLines), /* @__PURE__ */ React.createElement(ProductTagPills, { styles, release: form, tagSets: productTagSets, style: { marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 13, marginBottom: form.upc ? 4 : 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", null, vnDate(form.release_date), " ", form.release_time), /* @__PURE__ */ React.createElement(GateStatusPill, { label: "Publishing", gateOn: form.gate_publishing === "true", ticket: gateTicketMap?.publishing }), /* @__PURE__ */ React.createElement(GateStatusPill, { label: "YouTube", gateOn: form.gate_co_trong_net_youtube === "true", ticket: gateTicketMap?.co_trong_net_youtube })), form.upc && /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 12, marginBottom: 14 } }, "UPC: ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, form.upc)), canViewReleaseTags(profile) && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { className: styles.fieldLabel, style: { marginBottom: 0 } }, "Tags"), /* @__PURE__ */ React.createElement(
      ReleaseTagsRow,
      {
        styles,
        tags: effectiveReleaseTags(form),
        canEdit: canEditReleaseTags(profile),
        onChange: updateReleaseTags,
        resolvedValues: { LBL: resolveLblTag(effectiveReleaseTags(form), lblLabelRow) },
        freeTagSuggestions: freeTagOptions
      },
      renderSubteamTagControl()
    )), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(LinkPill, { label: "Link Drive", href: firstUrl(form.drive_link) }), !String(form.drive_link || "").trim() && /* @__PURE__ */ React.createElement("button", { type: "button", disabled: creatingDrive, onClick: createDriveFolder, style: { fontSize: 12, padding: "2px 8px", borderRadius: 6, border: "1px solid #3b5bdb", background: "transparent", color: "#8fa8ff", cursor: "pointer" } }, creatingDrive ? "Creating\u2026" : "Create Drive folder"), /* @__PURE__ */ React.createElement("span", { style: { color: "#444" } }, "|"), /* @__PURE__ */ React.createElement(LinkPill, { label: "Smartlink", href: firstUrl(form.smartlink) }), /* @__PURE__ */ React.createElement("span", { style: { color: "#444" } }, "|"), /* @__PURE__ */ React.createElement(LinkPill, { label: form.media_report_status ? "Media Report" : "Package Offer", href: magicLinkUrl }), /* @__PURE__ */ React.createElement("span", { style: { color: "#444" } }, "|"), /* @__PURE__ */ React.createElement(LinkPill, { label: /^(PENDING|CANCELED)$/.test(form.promotion_package_url || "") ? `Promotion Package: ${form.promotion_package_url}` : "Promotion Package", href: firstUrl(form.promotion_package_url) }), release?.cancelled_at && /* @__PURE__ */ React.createElement("span", { title: release.cancel_reason || "", style: { fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: "rgba(255,80,80,0.15)", color: "#ff8a8a", border: "1px solid rgba(255,80,80,0.45)" } }, release.hold_status === "pending" ? "\u23F8 PENDING" : "\u{1F6D1} CANCELED"))), /* @__PURE__ */ React.createElement(ReleaseNotePanel, { form, update, team: topNoteTeam, setTeam: setTopNoteTeam })), error && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox }, error), saved && /* @__PURE__ */ React.createElement("div", { className: styles.successBox }, "Saved."), /* @__PURE__ */ React.createElement("div", { className: styles.tabBar }, [...TABS, ...canHoldRelease(profile) ? [{ key: "hold", label: release?.cancelled_at ? release?.hold_status === "pending" ? "\u23F8 D\u1EEBng s\u1EA3n ph\u1EA9m" : "\u{1F6D1} D\u1EEBng s\u1EA3n ph\u1EA9m" : "D\u1EEBng s\u1EA3n ph\u1EA9m" }] : []].map((t) => (
      // Round 817 — tab for AR team lead and above
      /* @__PURE__ */ React.createElement(
        "button",
        {
          key: t.key,
          className: `${styles.tabBtn} ${tab === t.key ? styles.tabBtnActive : ""}`,
          onClick: () => setTab(t.key)
        },
        t.label
      )
    ))))),
    /* @__PURE__ */ React.createElement("div", { style: { flex: 1, overflowY: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "20px 24px 80px" } }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, tab === "overview" && /* @__PURE__ */ React.createElement(
      OverviewTab,
      {
        form,
        release,
        update,
        metaDone,
        requiredMetaDone,
        requiredMetaDoneLive,
        uploadReady,
        onSave: saveTab,
        saving,
        onUpload: sendUpload,
        onUnlockNeedsUpdate: unlockNeedsUpdate,
        packageItems,
        magicLinkUrl,
        onToggleLock: togglePackageLock,
        onSendPackageTicket: () => setPkgPanel(true),
        hasMediaBookingTicket,
        mediaBookingTicket,
        onSendIntPackage: sendIntPackage,
        canSimulate,
        onSendOnlyPh: sendOnlyPh,
        canResetToDealing,
        onResetToDealing: resetToDealing,
        pseudoParent,
        pseudoParentMagicLink,
        pseudoParentError,
        pitchingTicket,
        pitchingTypesDraft,
        onPitchingToggle: handlePitchingToggle,
        pitchingInfoTicket,
        onSendPitchingInfoTicket: sendPitchingInfoTicket,
        updateArtistTags,
        artistProfileArtistTags,
        artistProfileDraft,
        onArtistProfileDraftChange: updateArtistProfileDraft,
        artistProfileExistingKeys,
        managementPlatforms,
        onManagementPlatformsChange: setManagementPlatforms,
        managementDraft,
        onManagementDraftChange: updateManagementDraft,
        coTrongNetDraft,
        onCoTrongNetChange: (key, value) => setCoTrongNetDraft((p) => ({ ...p, [key]: value })),
        onSendCoTrongNetYoutube: sendCoTrongNetYoutube,
        gateTicketMap,
        setTab,
        onCopyrightChange: () => setCopyrightGateVersion((v) => v + 1),
        copyrightGateOk,
        onSendArtistMediaReport: sendArtistMediaReport,
        onCreatePhuLuc: createPhuLucTicket,
        showLblTag: canViewReleaseTags(profile),
        releaseTags: effectiveReleaseTags(form)
      }
    ), tab === "copyrights" && /* @__PURE__ */ React.createElement(
      CopyrightsTab,
      {
        form,
        update,
        onSave: saveTab,
        saving,
        onCopyrightChange: () => setCopyrightGateVersion((v) => v + 1),
        saveCopyrightChecklist,
        saveFullyHeld
      }
    ), tab === "info" && /* @__PURE__ */ React.createElement(ReleaseInfoPanel, { releaseId: id }), tab === "url" && /* @__PURE__ */ React.createElement(UrlTab, { form, update, onSave: saveTab, saving, did: form.did, releaseId: id, onLbmPatch: (rp) => {
      setForm((f) => ({ ...f, ...rp }));
      setRelease((r) => ({ ...r, ...rp }));
    } }), tab === "media_booking" && /* @__PURE__ */ React.createElement(
      MediaBookingTab,
      {
        form,
        update,
        onSave: saveTab,
        saving,
        entries: bookingEntries,
        categories: bookingCategories,
        packageItems,
        mediaBookingTicket,
        sectionRef: mediaBookingSectionRef,
        pseudoParent,
        canSend: canSimulate
      }
    ), tab === "pitching" && /* @__PURE__ */ React.createElement(PitchingTab, { form, update, onSave: saveTab, saving }), tab === "pre_release" && /* @__PURE__ */ React.createElement(PreReleaseTab, { form, update, onSave: saveTab, saving }), tab === "streaming_milestone" && /* @__PURE__ */ React.createElement(StreamingMilestoneTab, { form }), tab === "tasklist" && /* @__PURE__ */ React.createElement(TasklistTab, { form, bookingEntries }), tab === "hold" && canHoldRelease(profile) && release && /* @__PURE__ */ React.createElement(ReleaseHoldTab, { styles, release, profile, onApplied: (patch) => setRelease((r) => ({ ...r, ...patch })) }), isDev(profile) && /* @__PURE__ */ React.createElement(ReleaseChangeLog, { releaseId: id }))))
  ), /* @__PURE__ */ React.createElement(
    DuplicateTicketWarning,
    {
      items: artistProfileDuplicateWarning,
      onClose: () => setArtistProfileDuplicateWarning(null),
      title: "Artist Profile ticket already exists \u2014 skipped",
      note: "These artists already have an Artist Profile ticket for this release, so Save didn't create another one \u2014 they've been unchecked. A genuinely new request for one of them goes through the Artist Profile ticket page instead."
    }
  ), pkgPanel && /* @__PURE__ */ React.createElement(PackageRequestPopup, { releaseId: String(id), label: release?.label, projectType: release?.project_type, again: !!hasMediaBookingTicket, onClose: () => setPkgPanel(false), onConfirm: (x) => sendPackageTicket({ request: x }) }));
}
function firstUrl(value) {
  const urls = (value || "").split("\n").map((s) => s.trim()).filter(Boolean);
  return urls[0] || null;
}
function GateStatusPill({ label, gateOn, ticket }) {
  if (!gateOn) return null;
  const done = ticket?.status === "COMPLETE";
  return /* @__PURE__ */ React.createElement(
    "span",
    {
      className: `${styles.pill} ${done ? styles.pillGreen : styles.pillOrange}`,
      title: done ? `${label} \u2014 ticket complete` : ticket ? `${label} \u2014 ticket in progress (${ticket.status})` : `${label} \u2014 gate is Yes, ticket not created yet`
    },
    label
  );
}
function SubteamHeaderToggle({ name, on, onClick }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick,
      title: on ? `${name} \u2014 click to turn off` : `${name} \u2014 click to turn on`,
      style: {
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
        flexShrink: 0
      }
    },
    /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, lineHeight: 1 } }, on ? "\u{1F6A9}" : "\u2691"),
    name
  );
}
function DevSubteamTagButton({ form, subteamNames, open, onToggleOpen, onClose, onToggleTag }) {
  const active = effectiveSubteamTags(form);
  const activeCount = active.length;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "relative", display: "inline-block" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: onToggleOpen,
      title: "Edit this release's subteam tags",
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        border: "1px solid var(--border-strong)",
        borderRadius: 20,
        padding: "3px 10px 3px 3px",
        background: activeCount > 0 ? "rgba(255,107,26,0.14)" : "transparent",
        cursor: "pointer",
        fontSize: 11,
        fontWeight: 700,
        color: activeCount > 0 ? "#ff9d5c" : "var(--text-faint)",
        flexShrink: 0
      }
    },
    /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, lineHeight: 1 } }, activeCount > 0 ? "\u{1F6A9}" : "\u2691"),
    activeCount > 0 ? `${activeCount} tag${activeCount > 1 ? "s" : ""}` : "TAG"
  ), open && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { onClick: onClose, style: { position: "fixed", inset: 0, zIndex: 449 } }), /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        position: "absolute",
        top: "calc(100% + 4px)",
        right: 0,
        zIndex: 450,
        minWidth: 180,
        background: "var(--bg-card)",
        border: "1px solid var(--border-strong)",
        borderRadius: 8,
        padding: 10,
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)"
      }
    },
    subteamNames.map((name) => {
      const on = active.includes(name);
      return /* @__PURE__ */ React.createElement(
        "button",
        {
          key: name,
          type: "button",
          onClick: () => onToggleTag(name),
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", padding: "4px 0", fontSize: 12, background: "none", border: "none", cursor: "pointer", textAlign: "left" }
        },
        /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, name),
        /* @__PURE__ */ React.createElement("span", { className: `${styles.pill} ${on ? subteamTagPillClass(styles, name) : styles.pillGray}`, style: { opacity: on ? 1 : 0.5 } }, on ? "On" : "Off")
      );
    })
  )));
}
function ReadOnlySubteamSummaryButton({ form, subteamNames, open, onToggleOpen, onClose }) {
  const active = effectiveSubteamTags(form);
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
        gap: 6,
        border: "1px solid var(--border-strong)",
        borderRadius: 20,
        padding: "3px 10px 3px 3px",
        background: activeCount > 0 ? "rgba(255,107,26,0.14)" : "transparent",
        cursor: "pointer",
        fontSize: 11,
        fontWeight: 700,
        color: activeCount > 0 ? "#ff9d5c" : "var(--text-faint)",
        flexShrink: 0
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
        right: 0,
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
function LinkPill({ label, href }) {
  const dot = /* @__PURE__ */ React.createElement(
    "span",
    {
      title: href ? "Link available" : "No link set yet",
      style: {
        display: "inline-block",
        width: 7,
        height: 7,
        borderRadius: "50%",
        marginRight: 5,
        background: href ? "#3ddc84" : "transparent",
        border: href ? "1px solid #3ddc84" : "1px solid #555"
      }
    }
  );
  if (!href) {
    return /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "var(--text-dim)" } }, dot, label);
  }
  return /* @__PURE__ */ React.createElement(
    "a",
    {
      href,
      target: "_blank",
      rel: "noopener noreferrer",
      title: href,
      style: { fontSize: 12, fontWeight: 700, color: "var(--accent)", textDecoration: "none" }
    },
    dot,
    label
  );
}
const NOTE_PANEL_TEAMS = REPORTING_TEAMS.filter((t) => t !== "Design");
const NOTE_FIELD_BY_TEAM = { AR: "note_ar", Marketing: "note_marketing", OPS: "note_ops", Legal: "note_legal" };
function ReleaseNotePanel({ form, update, team, setTeam }) {
  return /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 8, minWidth: 240, maxWidth: 340, background: "var(--bg-card)", padding: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 8, flexWrap: "wrap" } }, NOTE_PANEL_TEAMS.map((t) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: t,
      type: "button",
      onClick: () => setTeam(t),
      className: styles.tabBtn,
      style: {
        border: "1px solid var(--border)",
        borderRadius: 6,
        fontSize: 11,
        padding: "3px 8px",
        fontWeight: team === t ? 700 : 400,
        color: team === t ? "var(--accent)" : "var(--text-muted)"
      }
    },
    t
  ))), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      className: styles.textarea,
      style: { minHeight: 90 },
      value: form?.[NOTE_FIELD_BY_TEAM[team]] || "",
      onChange: (e) => update(NOTE_FIELD_BY_TEAM[team], e.target.value),
      placeholder: "T\xECnh tr\u1EA1ng data, x\xE1c nh\u1EADn g\xF3i HTTT..."
    }
  ));
}
function PicHeaderField({ styles: styles2, value, profiles, canEdit, onChange }) {
  const name = profiles.find((p) => p.id === value)?.name;
  if (!canEdit) {
    return /* @__PURE__ */ React.createElement("span", { className: styles2.pill, title: "AR PIC" }, "PIC: ", name || "Unassigned");
  }
  return /* @__PURE__ */ React.createElement(
    "select",
    {
      className: styles2.select,
      style: { fontSize: 12, minWidth: "14ch" },
      value: value || "",
      title: "AR PIC",
      onChange: (e) => onChange(e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "PIC: Unassigned"),
    profiles.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.id, value: p.id }, "PIC: ", p.name))
  );
}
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
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { marginTop: 20 } }, /* @__PURE__ */ React.createElement("button", { ref: btnRef, className: styles.btnPrimary, onClick: onSave, disabled: saving }, saving ? "Saving\u2026" : "Save")), showFloating && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnPrimary,
      onClick: onSave,
      disabled: saving,
      style: { position: "fixed", bottom: "calc(var(--bottombar-height) + 24px)", right: 24, zIndex: 250, boxShadow: "0 4px 16px rgba(0,0,0,0.45)" }
    },
    saving ? "Saving\u2026" : "Save"
  ));
}
function Field({ label, children, style }) {
  return /* @__PURE__ */ React.createElement("div", { className: styles.field, style }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, label), children);
}
function PipelineControl({ form, update, setTab, mediaReportStatus, onSendArtistMediaReport }) {
  const stage = form.project_type;
  const isPipelineStage = PIPELINE_STAGES.includes(stage);
  return /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, marginBottom: 20, position: "relative" } }, mediaReportStatus === "ready" && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: onSendArtistMediaReport,
      style: { position: "absolute", top: 14, right: 14, border: "1px solid #ffca4d", color: "#ffca4d" }
    },
    "Send Artist"
  ), mediaReportStatus === "sent" && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", top: 14, right: 14, fontSize: 11, color: "#7ee6a8", fontWeight: 700 } }, "\u2713 Sent to Artist"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { background: "rgba(255,107,26,0.15)", color: "#ff9d5c" } }, stage), !isPipelineStage && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setTab?.("media_booking"),
      title: "Jump to the chosen package's full details",
      style: { background: "none", border: "none", color: "#ff9d5c", fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" }
    },
    "View package details \u2192"
  ), stage === "BRIEF & DATA" && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 11 } }, "Moves to SENT TO MARKETING automatically once a Package Ticket is sent (see Package section below)"), stage === "SENT TO MARKETING" && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 11 } }, "Waiting on Marketing to build and complete the package \u2014 moves to DEALING automatically once that Media Booking ticket is marked COMPLETE"), stage === "DEALING" && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 11 } }, "Waiting on artist to pick a package via the magic link (see Package section below)")), !isPipelineStage && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 12, color: "var(--text-faint)" } }, "Resolved package \u2014 ", /* @__PURE__ */ React.createElement("span", { style: { color: "#ffca4d" } }, "Ph\u1EE5 L\u1EE5c required, see URL tab.")), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-dim)", fontSize: 11, marginTop: 8, marginBottom: 0 } }, "Click Save below to persist a stage change."));
}
function fmtVnd(n) {
  if (n === null || n === void 0) return "\u2014";
  return new Intl.NumberFormat("vi-VN").format(n) + " \u0111";
}
function SendUploadSourcePopup({ styles: styles2, onPick, onClose }) {
  const [notify, setNotify] = useState(false);
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }, onClick: onClose }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 380, width: "100%" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, marginBottom: 6 } }, "Who's doing the Link LBM upload?"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 0, marginBottom: 16 } }, "Just tags the Link LBM field so whoever checks it later in the Upload/Re-Check workstations knows what to expect \u2014 doesn't change anything about sending the upload either way."), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, marginBottom: 14, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: notify, onChange: (e) => setNotify(e.target.checked), style: { marginTop: 2 } }), /* @__PURE__ */ React.createElement("span", null, "Also post to the Upload group (Telegram) \u2014 tags Hi\u1EBFu & T\xE2m")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10 } }, /* @__PURE__ */ React.createElement("button", { className: styles2.btnPrimary, onClick: () => onPick("label", notify) }, "Label upload"), /* @__PURE__ */ React.createElement("button", { className: styles2.btnPrimary, onClick: () => onPick("ops", notify) }, "OPS upload")), /* @__PURE__ */ React.createElement("button", { className: styles2.btnSmall, style: { marginTop: 14 }, onClick: onClose }, "Cancel")));
}
function OverviewTab({ form, release, update, metaDone, requiredMetaDone, requiredMetaDoneLive, uploadReady, onSave, saving, onUpload, onUnlockNeedsUpdate, packageItems, magicLinkUrl, onToggleLock, onSendPackageTicket, hasMediaBookingTicket, mediaBookingTicket, onSendIntPackage, canSimulate, onSendOnlyPh, canResetToDealing, onResetToDealing, pitchingTicket, pitchingTypesDraft, onPitchingToggle, pitchingInfoTicket, onSendPitchingInfoTicket, updateArtistTags, artistProfileArtistTags, artistProfileDraft, onArtistProfileDraftChange, artistProfileExistingKeys, managementPlatforms, onManagementPlatformsChange, managementDraft, onManagementDraftChange, coTrongNetDraft, onCoTrongNetChange, onSendCoTrongNetYoutube, gateTicketMap, setTab, pseudoParent, pseudoParentMagicLink, pseudoParentError, onCopyrightChange, copyrightGateOk, onSendArtistMediaReport, onCreatePhuLuc, showLblTag, releaseTags }) {
  const [genres, setGenres] = useState([]);
  const [topics, setTopics] = useState([]);
  const [channels, setChannels] = useState([]);
  const [artistsList, setArtistsList] = useState([]);
  const [labelsList, setLabelsList] = useState([]);
  const [sharedLabels, setSharedLabels] = useState([]);
  const [labelDraft, setLabelDraft] = useState(form.label || "");
  const [showMvTypePopup, setShowMvTypePopup] = useState(false);
  const [showUploadSourcePopup, setShowUploadSourcePopup] = useState(false);
  useEffect(() => {
    setLabelDraft(form.label || "");
  }, [form.label]);
  const [labelRow, setLabelRow] = useState(null);
  useEffect(() => {
    if (!supabase || !form.label) {
      setLabelRow(null);
      return;
    }
    supabase.from("labels").select("hop_tac_status, default_lbl_tag").eq("label_name", form.label).maybeSingle().then(({ data }) => setLabelRow(data || null));
  }, [form.label]);
  const splitShareLabelOptions = Array.from(/* @__PURE__ */ new Set([...sharedLabels, ...labelsList.map((l) => l.label_name)])).sort((a, b) => a.localeCompare(b));
  const publishingHdLocked = publishingHdDone(labelRow);
  useEffect(() => {
    if (publishingHdLocked && form.gate_phu_luc_publishing !== "false") {
      update("gate_phu_luc_publishing", "false");
    }
  }, [publishingHdLocked]);
  useEffect(() => {
    if (!supabase) return;
    supabase.from("lookup_options").select("category, value, label").eq("active", true).in("category", ["genre", "topic", "channel"]).order("sort_order").then(({ data }) => {
      setGenres((data || []).filter((r) => r.category === "genre"));
      setTopics((data || []).filter((r) => r.category === "topic"));
      setChannels((data || []).filter((r) => r.category === "channel"));
    });
    fetchAllRows(() => supabase.from("artists").select("id, stage_name, labels(label_name)").order("stage_name").order("id")).then(({ data }) => setArtistsList(data || []));
    supabase.from("labels").select("label_name").order("label_name").then(({ data }) => setLabelsList(data || []));
    fetchAllRows(() => supabase.from("releases").select("split_share_entries").not("split_share_entries", "is", null)).then(({ data }) => {
      const set = /* @__PURE__ */ new Set();
      (data || []).forEach((r) => (r.split_share_entries || []).forEach((e) => {
        if (e?.shared_label?.trim()) set.add(e.shared_label.trim());
      }));
      setSharedLabels([...set].sort((a, b) => a.localeCompare(b)));
    });
  }, []);
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Media Channel" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.requester_segment || "", onChange: (e) => update("requester_segment", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Ch\u1ECDn \u2014"), channels.map((opt) => /* @__PURE__ */ React.createElement("option", { key: opt.value, value: opt.value }, opt.label || opt.value)))), /* @__PURE__ */ React.createElement(Field, { label: "Category" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.release_category || "New Release", onChange: (e) => update("release_category", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "New Release" }, "New Release"), /* @__PURE__ */ React.createElement("option", { value: "Remarketing" }, "Remarketing"))), /* @__PURE__ */ React.createElement(Field, { label: "Th\u1EC3 Lo\u1EA1i (Genre)" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.genre || "", onChange: (e) => update("genre", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Ch\u1ECDn th\u1EC3 lo\u1EA1i \u2014"), genres.map((opt) => /* @__PURE__ */ React.createElement("option", { key: opt.value, value: opt.value }, opt.label || opt.value)))), /* @__PURE__ */ React.createElement(Field, { label: "Ch\u1EE7 \u0110\u1EC1 (Topic)" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.theme || "", onChange: (e) => update("theme", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Ch\u1ECDn ch\u1EE7 \u0111\u1EC1 \u2014"), topics.map((opt) => /* @__PURE__ */ React.createElement("option", { key: opt.value, value: opt.value }, opt.label || opt.value)))), /* @__PURE__ */ React.createElement(Field, { label: "Single/Album/EP" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.single_album_ep || "Single", onChange: (e) => update("single_album_ep", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "Single" }, "Single"), /* @__PURE__ */ React.createElement("option", { value: "EP" }, "EP"), /* @__PURE__ */ React.createElement("option", { value: "Album" }, "Album")))), form.single_album_ep !== "Single" && /* @__PURE__ */ React.createElement(TracklistSection, { releaseId: form.id, onCopyrightChange }), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, alignItems: "start" } }, /* @__PURE__ */ React.createElement("div", null, pseudoParent ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Tr\u1EA1ng Th\xE1i G\xF3i (Lo\u1EA1i D\u1EF1 \xC1n)"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "var(--text-faint)", marginBottom: 0 } }, "This release inherits its package from", " ", /* @__PURE__ */ React.createElement(Link, { href: `/releases/${pseudoParent.id}`, className: `${styles.rowLink} ${styles.productTitle}` }, pseudoParent.title, " (", pseudoParent.did, ")"), " ", '\u2014 see "Package (Inherited)" below.')) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Tr\u1EA1ng Th\xE1i G\xF3i (Lo\u1EA1i D\u1EF1 \xC1n)"), /* @__PURE__ */ React.createElement(PipelineControl, { form, update, setTab, mediaReportStatus: form.media_report_status, onSendArtistMediaReport }), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Package (G\xF3i H\u1ED7 Tr\u1EE3 Truy\u1EC1n Th\xF4ng)"), PIPELINE_STAGES.includes(form.project_type) ? /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "var(--text-faint)", marginBottom: 0 } }, "No contract type resolved yet \u2014 package details will show once the artist locks one in.") : /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "var(--text-muted)", marginBottom: 0 } }, "Contract type: ", /* @__PURE__ */ React.createElement("strong", { style: { color: "#ff9d5c" } }, form.project_type), form.package_locked && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, " (locked)")))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Field, { label: "Label" }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "flex-start" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(
    LabelInput,
    {
      styles,
      value: labelDraft,
      onChange: setLabelDraft,
      onBlur: (e) => {
        const check = validateLabelNameEdit(form.label, e.target.value, labelsList);
        if (!check.ok) {
          window.alert(check.message);
          setLabelDraft(form.label || "");
          return;
        }
        update("label", e.target.value);
      },
      labels: labelsList,
      placeholder: "T\xEAn label"
    }
  )), /* @__PURE__ */ React.createElement(QuickCreate, { kind: "label", onCreated: (newLabel) => {
    setLabelsList((prev) => [...prev, newLabel]);
    setLabelDraft(newLabel.label_name);
    update("label", newLabel.label_name);
  } }))), labelRow && /* @__PURE__ */ React.createElement("div", { style: { marginTop: -8, marginBottom: 16 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "H\u1EE3p T\xE1c"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 } }, LABEL_HOP_TAC_OPTIONS.map((tag) => {
    const status = hopTacTagStatus(labelRow, tag);
    const color = hopTacStatusColor(status);
    return /* @__PURE__ */ React.createElement("span", { key: tag, style: { padding: "3px 10px", fontSize: 11, fontWeight: 700, borderRadius: 999, background: color.bg, color: color.fg, border: "1px solid var(--border)" } }, tag);
  }))), showLblTag && resolveLblTag(releaseTags, labelRow) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: -8, marginBottom: 16 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Label Type"), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("span", { className: `${styles.pill} ${releaseTagPillClass(styles, resolveLblTag(releaseTags, labelRow))}`, title: releaseTagInfo(resolveLblTag(releaseTags, labelRow)).label }, releaseTagInfo(resolveLblTag(releaseTags, labelRow)).short))))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "EP/Album DID (Pseudo Package)"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 11, color: "var(--text-faint)", marginBottom: 8, maxWidth: 520 } }, "If this release is a single spun off from an EP/Album, enter that parent EP/Album's DID here \u2014 it removes this release's own package flow entirely and inherits the parent's package and magic link instead, skips Package Actions below entirely, and won't show up on the Booking Board."), /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 420 } }, /* @__PURE__ */ React.createElement(RelatedDidField, { styles, value: form.pseudo_package_parent_did || "", onChange: (v) => update("pseudo_package_parent_did", v) })), pseudoParentError && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 11, color: "var(--error-fg, #e57373)", marginTop: 6 } }, "\u26A0 ", pseudoParentError), pseudoParent && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 11, color: "var(--success-fg, #7ee6a8)", marginTop: 6 } }, "\u2713 Linked to ", /* @__PURE__ */ React.createElement(Link, { href: `/releases/${pseudoParent.id}`, className: `${styles.rowLink} ${styles.productTitle}` }, pseudoParent.title, " (", pseudoParent.did, ")"), " \u2014 package/magic link below are inherited live from that release, not saved separately here.")), pseudoParent ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Package (Inherited)"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 8 } }, "This is a pseudo-package track \u2014 its package always mirrors its parent EP/Album's live, it's never its own. Build/edit the package on the parent release, not here."), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-muted)" } }, "Contract type: ", /* @__PURE__ */ React.createElement("strong", null, pseudoParent.project_type || "\u2014"), pseudoParent.package_total_value != null && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 T\u1ED5ng Gi\xE1 Tr\u1ECB G\xF3i: ", /* @__PURE__ */ React.createElement("strong", null, fmtVnd(pseudoParent.package_total_value)))), pseudoParentMagicLink ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginBottom: 6 } }, "Inherited link \u2014 this is the parent's own magic link; this track doesn't get its own:"), /* @__PURE__ */ React.createElement("a", { href: pseudoParentMagicLink, target: "_blank", rel: "noopener noreferrer", style: { color: "#ff6b1a", fontSize: 13, wordBreak: "break-all" } }, pseudoParentMagicLink)) : /* @__PURE__ */ React.createElement("p", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 8 } }, "The parent release doesn't have a magic link yet \u2014 one will show here automatically once it's built and confirmed on the parent.")) : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Package Actions"), form.package_total_value != null && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 12 } }, "T\u1ED5ng Gi\xE1 Tr\u1ECB G\xF3i: ", /* @__PURE__ */ React.createElement("strong", { style: { color: "var(--text-muted)" } }, fmtVnd(form.package_total_value)), " \xB7 ", "Thanh To\xE1n: ", /* @__PURE__ */ React.createElement("strong", { style: { color: "var(--text-muted)" } }, form.package_payment_status), " \xB7 ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "Full item breakdown is on the Media Booking tab.")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: onToggleLock,
      disabled: PIPELINE_STAGES.includes(form.project_type),
      style: PIPELINE_STAGES.includes(form.project_type) ? { opacity: 0.4, cursor: "not-allowed" } : void 0,
      title: PIPELINE_STAGES.includes(form.project_type) ? "Nothing to lock yet \u2014 wait until the artist has picked a package" : void 0
    },
    form.package_locked ? "Unlock editing" : "Lock editing"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: onSendPackageTicket,
      disabled: hasMediaBookingTicket && mediaBookingTicket?.status !== "COMPLETE",
      style: hasMediaBookingTicket && mediaBookingTicket?.status !== "COMPLETE" ? { opacity: 0.4, cursor: "not-allowed" } : void 0,
      title: !hasMediaBookingTicket ? void 0 : mediaBookingTicket?.status === "COMPLETE" ? "Reopens the same ticket for Marketing \u2014 use this after artist feedback, or for an internal rebook." : "A Media Booking ticket already exists for this release and is still in progress."
    },
    !hasMediaBookingTicket ? "Send Package Ticket to Marketing" : mediaBookingTicket?.status === "COMPLETE" ? "Send Package Ticket Again" : "Package Ticket Already Sent"
  ), !(form.project_type === "INT MEDIA" && form.package_locked) && (() => {
    const ticketComplete = mediaBookingTicket?.status === "COMPLETE";
    const requested = form.int_media_requested;
    let label, disabled, title;
    if (requested && ticketComplete) {
      if (canSimulate) {
        label = "Lock INT Package";
        disabled = false;
        title = "Marketing has completed the ticket \u2014 lock this release straight to INT MEDIA, same as a real artist confirm.";
      } else {
        label = "INT Package Ready";
        disabled = true;
        title = "Marketing has completed the built INT MEDIA package \u2014 confirm it via the artist magic link.";
      }
    } else if (requested) {
      label = "INT Package Requested";
      disabled = true;
      title = "Waiting on Marketing to complete the Media Booking ticket.";
    } else {
      label = "Send INT Package";
      disabled = false;
      title = "Sends (or reopens) the Media Booking ticket to Marketing with an INT MEDIA package request \u2014 skips the normal artist-picks-Ch\u1EC9-Ph\xE1t-H\xE0nh-first flow entirely.";
    }
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        className: styles.btnSmall,
        onClick: onSendIntPackage,
        disabled,
        style: disabled ? { opacity: 0.4, cursor: "not-allowed" } : void 0,
        title
      },
      label
    );
  })(), form.project_type === "INT MEDIA" && form.package_locked && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#7ee6a8", fontWeight: 700 } }, "\u2713 INT Package Locked"), canSimulate && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: onSendOnlyPh,
      disabled: form.package_locked,
      style: form.package_locked ? { opacity: 0.4, cursor: "not-allowed" } : void 0,
      title: form.package_locked ? "Already locked \u2014 this only runs before a package decision has been made." : "Locks this release to Ch\u1EC9 Ph\xE1t H\xE0nh (as if the artist picked no package) without sending any ticket."
    },
    "ONLY PH"
  )), canResetToDealing && !PIPELINE_STAGES.includes(form.project_type) && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: onResetToDealing,
      title: "Clears the resolved package decision (contract type, lock, total value) back to DEALING, as if nothing had been picked yet. Keeps the already-built Media Booking package for reference, and reopens its ticket for Marketing."
    },
    "Reset to DEALING"
  )), magicLinkUrl && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginBottom: 6 } }, "Existing link for this release:"), /* @__PURE__ */ React.createElement("a", { href: magicLinkUrl, target: "_blank", rel: "noopener noreferrer", style: { color: "#ff6b1a", fontSize: 13, wordBreak: "break-all" } }, magicLinkUrl))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Name / Artist / Release Date (editing updates the title above)"), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Name", style: { gridColumn: "1 / -1" } }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.title || "", onChange: (e) => update("title", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Main Artist" }, /* @__PURE__ */ React.createElement(
    ArtistTagInput,
    {
      styles,
      value: form.main_artist_tags,
      onChange: (tags) => updateArtistTags("main_artist_tags", "main_artist", tags),
      artists: artistsList,
      placeholder: "T\xECm ngh\u1EC7 s\u0129 ch\xEDnh\u2026",
      onArtistCreated: (newArtist) => setArtistsList((prev) => [...prev, newArtist])
    }
  )), /* @__PURE__ */ React.createElement(Field, { label: "Feature Artist" }, /* @__PURE__ */ React.createElement(
    ArtistTagInput,
    {
      styles,
      value: form.feature_artist_tags,
      onChange: (tags) => updateArtistTags("feature_artist_tags", "feature_artist", tags),
      artists: artistsList,
      placeholder: "T\xECm ngh\u1EC7 s\u0129 feature (n\u1EBFu c\xF3)\u2026",
      onArtistCreated: (newArtist) => setArtistsList((prev) => [...prev, newArtist])
    }
  )), /* @__PURE__ */ React.createElement(Field, { label: "Release Date" }, /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, value: form.release_date || "", onChange: (e) => update("release_date", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Release Time" }, /* @__PURE__ */ React.createElement("input", { type: "time", className: styles.input, value: form.release_time || "", onChange: (e) => update("release_time", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Composer (S\xE1ng t\xE1c)" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.publishing_composer || "", onChange: (e) => update("publishing_composer", e.target.value), maxLength: 200, placeholder: "Nh\u1EA1c s\u0129 / ng\u01B0\u1EDDi s\xE1ng t\xE1c" })), "credit_lyricist" in form && /* Round 800 — shown once the column exists (SQL add-round800-release-lyricist.sql) */
  /* @__PURE__ */ React.createElement(Field, { label: "Lyricist (L\u1EDDi)" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.credit_lyricist || "", onChange: (e) => update("credit_lyricist", e.target.value), maxLength: 200, placeholder: "Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi" })), /* @__PURE__ */ React.createElement(Field, { label: "Producer" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.credit_producer || "", onChange: (e) => update("credit_producer", e.target.value), maxLength: 200, placeholder: "Ng\u01B0\u1EDDi s\u1EA3n xu\u1EA5t \xE2m nh\u1EA1c" })), /* @__PURE__ */ React.createElement(Field, { label: "Mixer" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.credit_mixer || "", onChange: (e) => update("credit_mixer", e.target.value), maxLength: 200, placeholder: "Ng\u01B0\u1EDDi mix" }))), form.needs_update && /* @__PURE__ */ React.createElement("div", { style: { background: "rgba(229,115,115,0.1)", border: "1px solid #e57373", borderRadius: 8, padding: 12, marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { color: "#e57373", fontSize: 12, fontWeight: 700 } }, "\u26A0 ", PRIORITY_MODE_WARNING, " Smartlink is locked (URL tab) until the checklist below is complete."), requiredMetaDone === REQUIRED_META_KEYS.length && /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: onUnlockNeedsUpdate, style: { borderColor: "#7ee6a8", color: "#7ee6a8", flexShrink: 0 } }, "Checklist complete \u2014 unlock Smartlink")), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Metadata Checklist (", metaDone, "/6 \u2014 ", requiredMetaDone, "/", REQUIRED_META_KEYS.length, " required)"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 } }, META_ITEMS.map((m) => {
    const isRequired = REQUIRED_META_KEYS.includes(m.key);
    const locked = isRequired && form.requested && release?.[m.key] === "true";
    return /* @__PURE__ */ React.createElement("div", { key: m.key, className: styles.field, style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, m.label, isRequired ? " *" : ""), /* @__PURE__ */ React.createElement(
      GateToggle,
      {
        value: form[m.key] || "false",
        onChange: (v) => update(m.key, v),
        lockYes: locked,
        lockTitle: "Upload already sent \u2014 this required field can't be walked back from Yes."
      }
    ), m.key === "meta_mv" && form.meta_mv === "true" && /* @__PURE__ */ React.createElement(
      GatePanelTrigger,
      {
        styles,
        summary: form.canva_status || "No MV type yet.",
        onOpen: () => setShowMvTypePopup(true),
        label: form.canva_status ? "Edit \u2192" : "+ MV type"
      }
    ));
  }), /* @__PURE__ */ React.createElement("div", { className: styles.field, style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Gen AI"), /* @__PURE__ */ React.createElement(ChoiceToggle, { value: form.gen_ai || "", onChange: (v) => update("gen_ai", v), options: GEN_AI_OPTIONS, compact: true }))), showMvTypePopup && /* @__PURE__ */ React.createElement(GatePopupShell, { title: "MV Type", onClose: () => setShowMvTypePopup(false), width: 340 }, /* @__PURE__ */ React.createElement(PickSelect, { styles, opts: MV_TYPE_OPTIONS, value: form.canva_status, onChange: (v) => update("canva_status", v), placeholder: "\u2014 MV type \u2014" })), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: -12, marginBottom: 20 } }, "* Required for Send Upload (Audio, Artwork, Lyric, Metadata). Working Files and MV are tracked here but don't block the ticket. TBU counts the same as No for gating \u2014 it's not done yet."), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Marketing Checklist"), /* @__PURE__ */ React.createElement(GateGrid, { styles, fields: MARKETING_CHECKLIST_FIELDS, form, update }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnPrimary,
      disabled: !uploadReady || form.requested,
      onClick: () => setShowUploadSourcePopup(true),
      style: { opacity: form.requested ? 0.5 : uploadReady ? 1 : 0.3 }
    },
    form.requested ? "UPLOAD SENT" : "SEND UPLOAD"
  ), showUploadSourcePopup && /* @__PURE__ */ React.createElement(
    SendUploadSourcePopup,
    {
      styles,
      onClose: () => setShowUploadSourcePopup(false),
      onPick: (source, notify) => {
        setShowUploadSourcePopup(false);
        onUpload(source, notify);
      }
    }
  ), !form.requested && !!pitchingTicket?.data?.priority && requiredMetaDone < REQUIRED_META_KEYS.length && /* @__PURE__ */ React.createElement("p", { style: { color: "#e57373", fontSize: 11, marginTop: 8, marginBottom: 0 } }, "Priority Pitching is ticked \u2014 Send Upload is unlocked, please fill in Metadata Checklist."), !form.requested && pitchingTypesDraft.priority && !pitchingTicket?.data?.priority && requiredMetaDone < REQUIRED_META_KEYS.length && /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: 8, marginBottom: 0 } }, "Priority Pitching is ticked but not saved yet \u2014 hit Save below to unlock Send Upload."), !form.requested && !uploadReady && requiredMetaDoneLive !== requiredMetaDone && /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: 8, marginBottom: 0 } }, "Metadata Checklist has unsaved changes \u2014 hit Save below before Send Upload picks them up."), !form.requested && !uploadReady && !copyrightGateOk && /* @__PURE__ */ React.createElement("p", { style: { color: "#e57373", fontSize: 11, marginTop: 8, marginBottom: 0 } }, "Copyright Checklist isn't fully filled in yet \u2014 ", form.single_album_ep && form.single_album_ep !== "Single" ? "every track needs" : "the", " Owner, Contract, and Validity Period on all 3 rights before Send Upload unlocks.")), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement(
    GateFields,
    {
      styles,
      form,
      update,
      pitchingTypes: pitchingTypesDraft,
      onPitchingToggle,
      pitchingInfoTicket,
      onSendPitchingInfoTicket,
      artistProfileArtistTags,
      artistProfileDraft,
      onArtistProfileDraftChange,
      managementPlatforms,
      onManagementPlatformsChange,
      managementDraft,
      onManagementDraftChange,
      artistProfileExistingKeys,
      coTrongNetDraft,
      onCoTrongNetChange,
      onSendCoTrongNetYoutube,
      coTrongNetSent: !!gateTicketMap?.co_trong_net_youtube,
      youtubeAdsUrl: form.youtube_ads_url,
      youtubeBookingNote: form.youtube_ads_booking_note,
      onChangeYoutubeAdsUrl: (v) => update("youtube_ads_url", v),
      onChangeYoutubeBookingNote: (v) => update("youtube_ads_booking_note", v),
      ticketMap: gateTicketMap,
      sonyPublishMetaReady: requiredMetaDoneLive === REQUIRED_META_KEYS.length,
      onCreatePhuLuc,
      phuLucCreatable: !!form.package_locked && !gateTicketMap?.phu_luc,
      publishingHdLocked,
      sharedLabels: splitShareLabelOptions
    }
  ), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Next Step Note (AR)"), /* @__PURE__ */ React.createElement(Field, { label: "" }, /* @__PURE__ */ React.createElement(
    "textarea",
    {
      className: styles.textarea,
      value: form[NOTE_FIELD_BY_TEAM.AR] || "",
      onChange: (e) => update(NOTE_FIELD_BY_TEAM.AR, e.target.value),
      placeholder: "T\xECnh tr\u1EA1ng data, x\xE1c nh\u1EADn g\xF3i HTTT..."
    }
  )), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving })));
}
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
    const { data, error: err } = await supabase.from("release_tracks").insert({ release_id: releaseId, sort_order: nextOrder, track_name: "" }).select().single();
    if (!err && data) setTracks((prev) => [...prev, data]);
    onCopyrightChange?.();
  }
  async function updateTrack(track, field, value) {
    setTracks((prev) => prev.map((t) => t.id === track.id ? { ...t, [field]: value } : t));
    await supabase.from("release_tracks").update({ [field]: value }).eq("id", track.id);
    if (field === "copyright_checklist") onCopyrightChange?.();
  }
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  async function dropTrack(targetId) {
    const from = dragId;
    setDragId(null);
    setOverId(null);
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
    if (results.some((r) => r.error)) {
      alert("Could not save the new track order. Reloading.");
      load();
    }
  }
  async function removeTrack(track) {
    if (!window.confirm(`Remove "${track.track_name || "this track"}"?`)) return;
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
    await supabase.from("release_tracks").delete().eq("id", track.id);
    onCopyrightChange?.();
  }
  async function copyCopyrightToAllTracks(sourceTrack) {
    const others = tracks.filter((t) => t.id !== sourceTrack.id);
    if (others.length === 0) return;
    if (!window.confirm(`Copy this track's Copyright Checklist to all ${tracks.length} tracks? This overwrites every other track's copyright fields.`)) return;
    const value = sourceTrack.copyright_checklist;
    setTracks((prev) => prev.map((t) => t.id === sourceTrack.id ? t : { ...t, copyright_checklist: value }));
    await Promise.all(others.map((t) => supabase.from("release_tracks").update({ copyright_checklist: value }).eq("id", t.id)));
    onCopyrightChange?.();
  }
  if (loading) return null;
  const declaredCount = showCopyright ? tracks.filter((t) => copyrightChecklistIsComplete(t.copyright_checklist)).length : 0;
  return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Tracklist"), showCopyright && tracks.length > 0 && /* @__PURE__ */ React.createElement(
    CopyrightSummaryBar,
    {
      styles,
      declaredCount,
      totalCount: tracks.length,
      countLabel: "tracks",
      onCopyRights: tracks.length > 1 ? () => copyCopyrightToAllTracks(tracks[0]) : null
    }
  ), tracks.length === 0 && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 10 } }, "No tracks added yet."), tracks.map((t, idx) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: t.id,
      "data-trackrow": "1",
      onDragOver: (e) => {
        if (dragId != null) {
          e.preventDefault();
          if (overId !== t.id) setOverId(t.id);
        }
      },
      onDrop: (e) => {
        e.preventDefault();
        dropTrack(t.id);
      },
      style: { marginBottom: showCopyright ? 16 : 8, opacity: dragId === t.id ? 0.45 : 1, borderTop: overId === t.id && dragId != null && dragId !== t.id ? "2px solid var(--accent, #ff6a00)" : "2px solid transparent" }
    },
    /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "50px 2fr 1.5fr 1.5fr 32px", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 } }, tracks.length > 1 && /* @__PURE__ */ React.createElement(
      "span",
      {
        draggable: true,
        title: "Drag to re-order",
        onDragStart: (e) => {
          setDragId(t.id);
          e.dataTransfer.effectAllowed = "move";
          try {
            e.dataTransfer.setData("text/plain", String(t.id));
            const row = e.currentTarget.closest("[data-trackrow]");
            if (row) e.dataTransfer.setDragImage(row, 20, 20);
          } catch (err) {
          }
        },
        onDragEnd: () => {
          setDragId(null);
          setOverId(null);
        },
        style: { cursor: "grab", fontSize: 15, lineHeight: 1, userSelect: "none", padding: "2px 2px" }
      },
      "\u2630"
    ), "#", idx + 1), /* @__PURE__ */ React.createElement(
      "input",
      {
        className: styles.input,
        value: t.track_name || "",
        placeholder: "Track name",
        onChange: (e) => updateTrack(t, "track_name", e.target.value)
      }
    ), /* @__PURE__ */ React.createElement(
      ArtistTagInput,
      {
        styles,
        value: splitArtists(t.main_artist),
        onChange: (tags) => updateTrack(t, "main_artist", tags.join(", ")),
        artists: artistsList,
        placeholder: "Main artist",
        onArtistCreated: (a) => setArtistsList((prev) => [...prev, a])
      }
    ), /* @__PURE__ */ React.createElement(
      ArtistTagInput,
      {
        styles,
        value: splitArtists(t.feature_artist),
        onChange: (tags) => updateTrack(t, "feature_artist", tags.join(", ")),
        artists: artistsList,
        placeholder: "Feature artist",
        onArtistCreated: (a) => setArtistsList((prev) => [...prev, a])
      }
    ), /* @__PURE__ */ React.createElement("button", { onClick: () => removeTrack(t), className: styles.btnSmall, style: { padding: "4px 8px" }, title: "Remove track" }, "\u2715")),
    /* @__PURE__ */ React.createElement("details", { style: { marginTop: 6, paddingLeft: 58 }, open: !!(t.composer || t.lyricist || t.producer || t.mixer) }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", fontSize: 12, color: "var(--text-faint)" } }, "Credits (optional): composer \xB7 lyricist \xB7 producer \xB7 mixer"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8, marginTop: 6 } }, [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lb]) => /* @__PURE__ */ React.createElement("input", { key: k, className: styles.input, placeholder: lb, defaultValue: t[k] || "", onBlur: (e) => {
      if ((e.target.value || "") !== (t[k] || "")) updateTrack(t, k, e.target.value.trim() || null);
    } })))),
    showCopyright && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, paddingLeft: 58 } }, /* @__PURE__ */ React.createElement(
      CopyrightRowStatus,
      {
        styles,
        checklist: t.copyright_checklist,
        trackLabel: t.track_name || `Track ${t.sort_order}`,
        onSave: (next) => updateTrack(t, "copyright_checklist", next)
      }
    ))
  )), /* @__PURE__ */ React.createElement("button", { onClick: addTrack, className: styles.btnSmall }, "+ Add Track"));
}
function CopyrightsTab({ form, update, onSave, saving, onCopyrightChange, saveCopyrightChecklist, saveFullyHeld }) {
  const isSingle = form.single_album_ep === "Single";
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(RightsDeclarationBlock, { styles, releaseId: form.id, declaration: form.rights_declaration }), /* @__PURE__ */ React.createElement("label", { style: { display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, margin: "-8px 0 20px", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", "data-switch": true, checked: !!form.rights_fully_held, onChange: (e) => saveFullyHeld(e.target.checked) }), "N\u1EAFm to\xE0n b\u1ED9 quy\u1EC1n ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 400, color: "var(--text-faint)", fontSize: 12 } }, "\u2014 ", form.rights_fully_held ? "\u0111\xFAng: VIEENT n\u1EAFm to\xE0n b\u1ED9 quy\u1EC1n" : "ch\u01B0a")), /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Ghi ch\xFA AR"), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      className: styles.input,
      style: { width: "100%", boxSizing: "border-box", minHeight: 70, resize: "vertical", fontFamily: "inherit", marginBottom: 20 },
      value: form.ar_product_note || "",
      onChange: (e) => update("ar_product_note", e.target.value),
      placeholder: "Ghi ch\xFA chung c\u1EE7a AR cho s\u1EA3n ph\u1EA9m n\xE0y\u2026"
    }
  ), isSingle && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Checklist b\u1EA3n quy\u1EC1n"), /* @__PURE__ */ React.createElement(
    CopyrightSummaryBar,
    {
      styles,
      declaredCount: copyrightChecklistIsComplete(form.copyright_checklist) ? 1 : 0,
      totalCount: 1,
      countLabel: "rights"
    }
  ), /* @__PURE__ */ React.createElement(
    CopyrightRowStatus,
    {
      styles,
      checklist: form.copyright_checklist,
      onSave: (next) => saveCopyrightChecklist(next)
    }
  )), !isSingle && /* @__PURE__ */ React.createElement("div", { style: { marginTop: isSingle ? 24 : 0, borderTop: isSingle ? "1px solid var(--border)" : "none", paddingTop: isSingle ? 20 : 0 } }, /* @__PURE__ */ React.createElement(TracklistSection, { releaseId: form.id, showCopyright: true, onCopyrightChange })), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving }));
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
    ["link_goi_tt_legacy", "Link G\xF3i TT (Legacy)"]
  ];
  const plStatus = phuLucStatusClient(form);
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(LbmCard, { styles, releaseId, onPatch: onLbmPatch }), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "UPC" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.upc || "", onChange: (e) => update("upc", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: form.media_report_status ? "Link Media Report" : "Link Package Offer" }, form.link_media_report ? /* @__PURE__ */ React.createElement(
    "a",
    {
      href: form.link_media_report,
      target: "_blank",
      rel: "noopener noreferrer",
      className: styles.input,
      style: { display: "block", color: "var(--accent)", textDecoration: "none", wordBreak: "break-all", lineHeight: "1.4" }
    },
    form.link_media_report
  ) : /* @__PURE__ */ React.createElement("div", { className: styles.input, style: { color: "var(--text-dim)", display: "flex", alignItems: "center" } }, "auto-filled once a magic link is generated")), /* @__PURE__ */ React.createElement(Field, { label: "Custom Domain \u2014 Package Offer/Media Report" }, /* @__PURE__ */ React.createElement(UrlField, { styles, wide: true, value: form.link_media_report_custom, onChange: (v) => update("link_media_report_custom", v) })), urlFields.map(
    ([key, label]) => key === "smartlink" && form.needs_update ? /* @__PURE__ */ React.createElement(Field, { key, label }, /* @__PURE__ */ React.createElement(UrlField, { styles, wide: true, value: form[key], onChange: (v) => update(key, v), disabled: true, disabledTitle: PRIORITY_MODE_WARNING })) : key === "link_lbm" ? (
      // Round 211 — Label-vs-OPS-upload tag lives next to the field,
      // not inside it — see lib/LinkLbmSourceBadge.js.
      /* @__PURE__ */ React.createElement(Field, { key, label }, /* @__PURE__ */ React.createElement(UrlField, { styles, wide: true, value: form[key], onChange: (v) => update(key, v) }), /* @__PURE__ */ React.createElement(LinkLbmSourceBadge, { styles, value: form.link_lbm_source, onChange: (v) => update("link_lbm_source", v) }))
    ) : /* @__PURE__ */ React.createElement(Field, { key, label }, /* @__PURE__ */ React.createElement(UrlField, { styles, wide: true, value: form[key], onChange: (v) => update(key, v) }), (key === "link_share" || key === "smartlink") && /* @__PURE__ */ React.createElement(TgLinkNoticeButton, { styles, releaseId, kind: key, value: form[key] }))
  )), /* @__PURE__ */ React.createElement(Field, { label: "URL Ph\u1EE5 L\u1EE5c" }, /* @__PURE__ */ React.createElement(UrlField, { styles, wide: true, value: form.link_phu_luc, onChange: (v) => update("link_phu_luc", v) })), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 16 } }, "Status Ph\u1EE5 L\u1EE5c: ", /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c", fontWeight: 700 } }, plStatus), " \u2014 ", phuLucNextStep(form)), /* @__PURE__ */ React.createElement(Field, { label: "URL Publishing" }, /* @__PURE__ */ React.createElement(UrlField, { styles, wide: true, value: form.link_publishing, onChange: (v) => update("link_publishing", v) })), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 16 } }, "Status Publishing: ", /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c", fontWeight: 700 } }, publishingStatusClient(form)), " \u2014 ", publishingNextStep(form)), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving }), /* @__PURE__ */ React.createElement(AllUrlsSection, { did, releaseId }));
}
function publishingStatusClient(form) {
  if (form.link_publishing && form.publishing_ngay_ky) return "\u0110\xE3 K\xFD";
  if (form.link_publishing && form.publishing_ngay_gui) return "Ch\u1EDD K\xFD";
  if (form.link_publishing) return "\u0110\xE3 So\u1EA1n";
  return "Ch\u01B0a So\u1EA1n";
}
function publishingNextStep(form) {
  if (!form.link_publishing) return "add a URL Publishing above to begin.";
  if (!form.publishing_ngay_gui) return "next: set Ng\xE0y G\u1EEDi (Booking tab).";
  if (!form.publishing_ngay_ky) return "next: set Ng\xE0y K\xFD (Booking tab).";
  return "complete.";
}
function AllUrlsSection({ did, releaseId }) {
  const [groups, setGroups] = useState(null);
  useEffect(() => {
    if (!supabase || !did || !releaseId) return;
    let cancelled = false;
    (async () => {
      const found = [];
      const { data: bookingLinks } = await supabase.from("media_booking_entries").select("channel_name, platform, link").eq("release_id", releaseId).not("link", "is", null);
      (bookingLinks || []).forEach((b) => {
        (b.link || "").split("\n").map((u) => u.trim()).filter(Boolean).forEach((u) => {
          found.push({ source: "Booking Board", label: b.channel_name || b.platform || "Link", url: u });
        });
      });
      const { data: magicLinks } = await supabase.from("magic_links").select("token, sent_at, created_at").eq("release_id", releaseId).order("created_at", { ascending: false });
      (magicLinks || []).forEach((m, i) => {
        found.push({
          source: "Magic Link",
          label: m.sent_at ? "Sent" : `Generated${i > 0 ? " (older)" : ""}`,
          url: `${window.location.origin}/pick-package/${m.token}`
        });
      });
      const { data: tix } = await supabase.from("tickets").select("id, tab_id, data, ticket_tabs(key)").contains("data", { releaseId: did }).is("deleted_at", null);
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
    return () => {
      cancelled = true;
    };
  }, [did, releaseId]);
  const validLinks = (groups || []).filter((g) => /^https?:\/\/\S+$/i.test(g.url));
  return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 28, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "All URLs Related to This DID"), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: -8, marginBottom: 12 } }, "Read-only \u2014 pulled from the Booking Board, every ticket referencing this release, and Magic Links. Edit each at its own source."), groups === null ? /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 12 } }, "Loading\u2026") : validLinks.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 12 } }, "Nothing found elsewhere yet.") : /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 4 } }, validLinks.map((g, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, alignItems: "center", fontSize: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", minWidth: 110, flexShrink: 0 } }, g.source, " \u2014 ", g.label), /* @__PURE__ */ React.createElement("a", { href: g.url, target: "_blank", rel: "noopener noreferrer", style: { color: "var(--accent)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, g.url)))));
}
function phuLucNextStep(form) {
  if (!form.link_phu_luc) return "add a URL Ph\u1EE5 L\u1EE5c above to begin.";
  if (!form.phu_luc_ngay_gui) return "next: set Ng\xE0y G\u1EEDi (Pre-release & Note tab).";
  if (!form.phu_luc_ngay_ky) return "next: set Ng\xE0y K\xFD (Pre-release & Note tab).";
  return "complete.";
}
function phuLucStatusClient(form) {
  if (form.link_phu_luc && form.phu_luc_ngay_ky) return "\u0110\xE3 K\xFD";
  if (form.link_phu_luc && form.phu_luc_ngay_gui) return "Ch\u1EDD K\xFD";
  if (form.link_phu_luc) return "\u0110\xE3 So\u1EA1n";
  return "Ch\u01B0a So\u1EA1n";
}
function resolveBookingRound(form) {
  const isIntType = !!form.project_type && /int\s*media/i.test(form.project_type);
  if (isIntType || form.int_media_requested) return "INT";
  if (!PIPELINE_STAGES.includes(form.project_type) && form.project_type && form.project_type !== "Ch\u1EC9 Ph\xE1t H\xE0nh") return "\u0110\u1EE3t 1";
  return null;
}
function MediaBookingTab({ form, update, onSave, saving, entries, categories, packageItems, mediaBookingTicket, sectionRef, pseudoParent, canSend }) {
  if (pseudoParent) {
    return /* @__PURE__ */ React.createElement("div", { ref: sectionRef }, /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "var(--text-faint)" } }, "This release is a pseudo-package track \u2014 its package is built and managed on the parent EP/Album, not here. See", " ", /* @__PURE__ */ React.createElement(Link, { href: `/releases/${pseudoParent.id}`, className: `${styles.rowLink} ${styles.productTitle}` }, pseudoParent.title, " (", pseudoParent.did, ")"), "."));
  }
  const round = resolveBookingRound(form);
  const roundEntries = round ? entries.filter((e) => e.booking_round === round) : [];
  const feedbackText = mediaBookingTicket?.data?.feedback?.text;
  function bookedFor(categoryName) {
    const matching = packageItems.filter((it) => it.category === categoryName || (it.category || "").startsWith(`${categoryName} \u2014 `));
    if (matching.length === 0) return null;
    return matching.reduce((sum, it) => sum + (it.quantity || 0), 0);
  }
  function addedFor(categoryId) {
    return roundEntries.filter((e) => e.category_id === categoryId).length;
  }
  return /* @__PURE__ */ React.createElement("div", { ref: sectionRef }, feedbackText && /* @__PURE__ */ React.createElement("div", { style: { background: "rgba(255,107,26,0.08)", border: "1px solid var(--accent)", borderRadius: 8, padding: 12, marginBottom: 20 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--accent-soft)", marginBottom: 4 } }, "Artist feedback \u2014 package change requested"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#ddd", whiteSpace: "pre-line" } }, feedbackText), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 6 } }, 'Use "Send Package Ticket Again" above to send this back to Marketing.')), canSend && /* @__PURE__ */ React.createElement(BookingSendCard, { styles, releaseId: form.id }), packageItems.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Chosen Package \u2014 Itemized"), /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { marginBottom: 24 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "H\u1EA1ng M\u1EE5c"), /* @__PURE__ */ React.createElement("th", null, "S\u1ED1 L\u01B0\u1EE3ng"), /* @__PURE__ */ React.createElement("th", null, "Chi Ti\u1EBFt"), /* @__PURE__ */ React.createElement("th", null, "Th\xE0nh Ti\u1EC1n"))), /* @__PURE__ */ React.createElement("tbody", null, packageItems.map((item) => /* @__PURE__ */ React.createElement("tr", { key: item.id }, /* @__PURE__ */ React.createElement("td", null, item.category), /* @__PURE__ */ React.createElement("td", null, item.quantity != null ? `${item.quantity} ${item.unit || ""}` : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { fontSize: 11, color: "var(--text-faint)", whiteSpace: "pre-line" } }, formatDetailText(item.detail) || "\u2014"), /* @__PURE__ */ React.createElement("td", null, fmtVnd(item.amount))))))), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: -16, marginBottom: 24 } }, "The confirmed package itself isn't round-scoped \u2014 it's one package, picked once. Only the booking links and Added/Booked counts below change per round.")), round ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Booking Links \u2014 ", round), roundEntries.filter((e) => e.link).length > 0 ? /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, marginBottom: 24, fontFamily: "monospace", fontSize: 12, whiteSpace: "pre-line", color: "var(--text-muted)" } }, roundEntries.filter((e) => e.link).flatMap((e) => e.link.split("\n").map((u) => u.trim()).filter(Boolean).map((u) => `${e.channel_name ? e.channel_name : e.platform}: ${u}`)).join("\n")) : /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginBottom: 24 } }, "No links added for ", round, " yet."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 } }, categories.map((c) => {
    const booked = bookedFor(c.name);
    const added = addedFor(c.id);
    const isDone = booked != null && booked > 0 && added >= booked;
    return /* @__PURE__ */ React.createElement("div", { key: c.id, style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: "#ff6b1a", marginBottom: 8, textTransform: "uppercase" } }, c.name), isDone ? /* @__PURE__ */ React.createElement("span", { style: { color: "#7ee6a8", fontWeight: 800, fontSize: 13 } }, "DONE") : booked != null ? /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-muted)", fontSize: 13 } }, added, " / ", booked) : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontSize: 13 } }, added, " / \u2014"));
  })), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: 12 } }, 'Add/manage individual booking links on the Booking Board \u2014 this is a read-only summary per H\u1EA1ng M\u1EE5c, same as its "All" filter.')) : /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12 } }, "Booking links will show here once a package is picked (or, for Ch\u1EC9 Ph\xE1t H\xE0nh, once an INT MEDIA follow-up is sent)."), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Ph\u1EE5 L\u1EE5c (Booking)"), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Gi\xE1 Tr\u1ECB Ph\u1EE5 L\u1EE5c" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.phu_luc_gia_tri || "", onChange: (e) => update("phu_luc_gia_tri", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Ng\xE0y G\u1EEDi" }, /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, value: form.phu_luc_ngay_gui || "", onChange: (e) => update("phu_luc_ngay_gui", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Ng\xE0y K\xFD" }, /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, value: form.phu_luc_ngay_ky || "", onChange: (e) => update("phu_luc_ngay_ky", e.target.value) }))), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 0 } }, "Status Ph\u1EE5 L\u1EE5c: ", /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c", fontWeight: 700 } }, phuLucStatusClient(form)), " \u2014 ", phuLucNextStep(form)), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving })), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, "Publishing (Booking)"), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Ng\xE0y G\u1EEDi" }, /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, value: form.publishing_ngay_gui || "", onChange: (e) => update("publishing_ngay_gui", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Ng\xE0y K\xFD" }, /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, value: form.publishing_ngay_ky || "", onChange: (e) => update("publishing_ngay_ky", e.target.value) }))), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginTop: -8, marginBottom: 0 } }, "Status Publishing: ", /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9d5c", fontWeight: 700 } }, publishingStatusClient(form)), " \u2014 ", publishingNextStep(form)), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving })));
}
function PitchingTab({ form, update, onSave, saving }) {
  const statusOpts = ["", "Ch\u01B0a th\u1EF1c hi\u1EC7n", "\u0110ang th\u1EF1c hi\u1EC7n", "\u0110\xE3 pitching", "Kh\xF4ng th\u1EF1c hi\u1EC7n"];
  const nctZingOpts = ["", "Ch\u01B0a th\u1EF1c hi\u1EC7n", "\u0110\xE3 pitching", "Kh\xF4ng h\u1ED7 tr\u1EE3", "C\xF3 g\xF3i"];
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.grid2, style: { marginBottom: 16 } }, /* @__PURE__ */ React.createElement(Field, { label: "Priority Pitching" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.priority_pitching || "", onChange: (e) => update("priority_pitching", e.target.value) }, statusOpts.map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o || "\u2014")))), /* @__PURE__ */ React.createElement(Field, { label: "ISRC" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.isrc || "", onChange: (e) => update("isrc", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Apple ID" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.apple_id || "", onChange: (e) => update("apple_id", e.target.value) }))), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Spotify Status" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.pitching_status_spotify || "", onChange: (e) => update("pitching_status_spotify", e.target.value) }, statusOpts.map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o || "\u2014")))), /* @__PURE__ */ React.createElement(Field, { label: "Apple Status" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.pitching_status_apple || "", onChange: (e) => update("pitching_status_apple", e.target.value) }, statusOpts.map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o || "\u2014")))), /* @__PURE__ */ React.createElement(Field, { label: "NCT Status" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.pitching_status_nct || "", onChange: (e) => update("pitching_status_nct", e.target.value) }, nctZingOpts.map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o || "\u2014")))), /* @__PURE__ */ React.createElement(Field, { label: "Zing Status" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.pitching_status_zing || "", onChange: (e) => update("pitching_status_zing", e.target.value) }, nctZingOpts.map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o || "\u2014"))))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Spotify Extra Fields"), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Pitch Genre" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.pitch_genre || "", onChange: (e) => update("pitch_genre", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Mood" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.pitch_mood || "", onChange: (e) => update("pitch_mood", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Instrumental" }, /* @__PURE__ */ React.createElement("input", { className: styles.input, value: form.pitch_instrumental || "", onChange: (e) => update("pitch_instrumental", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Pitch Note" }, /* @__PURE__ */ React.createElement("textarea", { className: styles.textarea, value: form.pitch_note || "", onChange: (e) => update("pitch_note", e.target.value) })), /* @__PURE__ */ React.createElement(Field, { label: "Memo" }, /* @__PURE__ */ React.createElement("textarea", { className: styles.textarea, value: form.pitch_memo || "", onChange: (e) => update("pitch_memo", e.target.value) }))), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving }));
}
function ReadOnlyField({ label, value, isUrl }) {
  return /* @__PURE__ */ React.createElement(Field, { label }, value && isUrl ? /* @__PURE__ */ React.createElement("a", { href: value, target: "_blank", rel: "noopener noreferrer", className: styles.input, style: { display: "block", color: "var(--accent)", textDecoration: "none", wordBreak: "break-all", lineHeight: "1.4" } }, value) : /* @__PURE__ */ React.createElement("div", { className: styles.input, style: { color: value ? "var(--text-muted)" : "var(--text-dim)", display: "flex", alignItems: "center" } }, value || "\u2014"));
}
function PreReleaseTab({ form, update, onSave, saving }) {
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginTop: -4, marginBottom: 12 } }, "The 6 fields below are set on the Pre-release Workstation, not here \u2014 view only. Whatever OPS updates there shows up here the next time this page loads."), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(ReadOnlyField, { label: "CANVAS MV Status", value: form.canva_mv_status }), /* @__PURE__ */ React.createElement(ReadOnlyField, { label: "CANVAS Status", value: form.canva_status }), /* @__PURE__ */ React.createElement(ReadOnlyField, { label: "Artist Pick Status", value: form.artist_pick_status }), /* @__PURE__ */ React.createElement(ReadOnlyField, { label: "Musixmatch Link", value: form.musixmatch_link, isUrl: true }), /* @__PURE__ */ React.createElement(ReadOnlyField, { label: "Musixmatch Status", value: form.musixmatch_status }), /* @__PURE__ */ React.createElement(ReadOnlyField, { label: "NCT Lyric", value: form.nct_lyric })), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Linkshare Note"), /* @__PURE__ */ React.createElement("div", { className: styles.grid2 }, /* @__PURE__ */ React.createElement(Field, { label: "Tiktok Release Timing" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.linkshare_tiktok_timing || "", onChange: (e) => update("linkshare_tiktok_timing", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), LINKSHARE_TIKTOK_OPTIONS.map((o) => /* @__PURE__ */ React.createElement("option", { key: o }, o)))), /* @__PURE__ */ React.createElement(Field, { label: "Facebook Release Timing" }, /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.linkshare_facebook_timing || "", onChange: (e) => update("linkshare_facebook_timing", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), LINKSHARE_FACEBOOK_OPTIONS.map((o) => /* @__PURE__ */ React.createElement("option", { key: o }, o))))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Generated Notes (preview)"), /* @__PURE__ */ React.createElement("pre", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, fontSize: 12, color: "var(--text-muted)", whiteSpace: "pre-wrap" } }, buildProductNote(form)), /* @__PURE__ */ React.createElement("pre", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14, fontSize: 12, color: "var(--text-muted)", whiteSpace: "pre-wrap", marginTop: 10 } }, buildLinkshareNote(form)), /* @__PURE__ */ React.createElement(SaveBar, { onSave, saving }));
}
function StreamingMilestoneTab({ form }) {
  const [metrics, setMetrics] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!supabase || !form.did) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data: links } = await supabase.from("release_dsp_links").select("id, platform, url_or_id").eq("release_id", form.id);
      let snaps = [];
      if (links && links.length) {
        const { data } = await supabase.from("dsp_metrics_snapshots").select("*, release_dsp_links!inner(platform, release_id)").eq("release_dsp_links.release_id", form.id).order("fetched_at", { ascending: false }).limit(20);
        snaps = data || [];
      }
      const { data: chart } = await supabase.from("milestone_chart_entries").select("*").eq("did", form.did).order("entry_date", { ascending: false });
      setMetrics(snaps);
      setMilestones(chart || []);
      setLoading(false);
    })();
  }, [form.id, form.did]);
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 20 } }, /* @__PURE__ */ React.createElement("span", { className: styles.fieldLabel }, "Promotion Package"), form.cancelled_at && /* @__PURE__ */ React.createElement("span", { title: form.cancel_reason || "", style: { fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: "rgba(255,80,80,0.15)", color: "#ff8a8a", border: "1px solid rgba(255,80,80,0.45)" } }, form.hold_status === "pending" ? "\u23F8 PENDING" : "\u{1F6D1} CANCELED"), /^(PENDING|CANCELED)$/.test(form.promotion_package_url || "") ? /* @__PURE__ */ React.createElement("span", { title: "S\u1EA3n ph\u1EA9m \u0111ang d\u1EEBng \u2014 gi\xE1 tr\u1ECB c\u0169 \u0111\u01B0\u1EE3c gi\u1EEF l\u1EA1i v\xE0 tr\u1EA3 v\u1EC1 khi m\u1EDF l\u1EA1i (tab D\u1EEBng s\u1EA3n ph\u1EA9m)", style: { fontSize: 12, fontWeight: 700, color: "#ff8a8a" } }, form.promotion_package_url) : form.promotion_package_url ? /* @__PURE__ */ React.createElement("a", { href: form.promotion_package_url, target: "_blank", rel: "noopener noreferrer", title: "Open Promotion Package link", style: { fontSize: 18 } }, "\u{1F517}") : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)", fontSize: 12 } }, "no link set \u2014 add one on the URL tab")), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Stream Numbers"), metrics.length === 0 ? /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginBottom: 20 } }, "No stream data linked yet.") : /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { marginBottom: 24 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Platform"), /* @__PURE__ */ React.createElement("th", null, "Streams"), /* @__PURE__ */ React.createElement("th", null, "Fetched"))), /* @__PURE__ */ React.createElement("tbody", null, metrics.map((m) => /* @__PURE__ */ React.createElement("tr", { key: m.id }, /* @__PURE__ */ React.createElement("td", null, m.release_dsp_links?.platform), /* @__PURE__ */ React.createElement("td", null, m.streams ?? "\u2014"), /* @__PURE__ */ React.createElement("td", null, fmtDate(m.fetched_at))))))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Milestone (Chart Rank)"), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: -8, marginBottom: 12 } }, "Matched by exact DID (", form.did || "\u2014", "). Derivative-track matching isn't implemented yet."), milestones.length === 0 ? /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12 } }, "No milestone entries for this DID.") : /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Chart"), /* @__PURE__ */ React.createElement("th", null, "Date"), /* @__PURE__ */ React.createElement("th", null, "Rank"), /* @__PURE__ */ React.createElement("th", null, "Platform"))), /* @__PURE__ */ React.createElement("tbody", null, milestones.map((m) => /* @__PURE__ */ React.createElement("tr", { key: m.id }, /* @__PURE__ */ React.createElement("td", null, m.chart), /* @__PURE__ */ React.createElement("td", null, fmtDate(m.entry_date)), /* @__PURE__ */ React.createElement("td", null, m.rank), /* @__PURE__ */ React.createElement("td", null, m.platform || "\u2014"))))))));
}
function TasklistTab({ form, bookingEntries }) {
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
    ["Musixmatch", form.musixmatch_link, false, "OPS"]
  ];
  const grouped = TEAMS.map((team) => ({ team, rows: items.filter((it) => it[3] === team) })).filter((g) => g.rows.length > 0);
  return /* @__PURE__ */ React.createElement("div", null, grouped.map(({ team, rows }) => /* @__PURE__ */ React.createElement("div", { key: team, style: { marginBottom: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 0 } }, team), /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto" } }, /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Field"), /* @__PURE__ */ React.createElement("th", null, "Status"))), /* @__PURE__ */ React.createElement("tbody", null, rows.map(([label, val, isGate]) => /* @__PURE__ */ React.createElement("tr", { key: label }, /* @__PURE__ */ React.createElement("td", null, label), /* @__PURE__ */ React.createElement("td", null, isGate ? val === "true" ? /* @__PURE__ */ React.createElement("span", { style: { color: "#7ee6a8" } }, "\u2713 Filled") : val === "update" ? /* @__PURE__ */ React.createElement("span", { style: { color: "#ffca4d" } }, "\u25D0 TBU") : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)" } }, "\u2014 Empty") : val ? /* @__PURE__ */ React.createElement("span", { style: { color: "#7ee6a8" } }, "\u2713 Filled") : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)" } }, "\u2014 Empty"))))))))));
}
