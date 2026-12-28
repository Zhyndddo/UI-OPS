"use client";
import DateInput from "../../lib/DateInput";
import AppShell from "../../lib/AppShell";
import { notifyTeam } from "../../lib/teamNoticeClient";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";
import { fetchAllRows } from "../../lib/helpers";
import { foldName, findExistingArtist } from "../../lib/nameDedupe";
import { useAuth } from "../../lib/AuthContext";
import { logAudit, logTicketCreate } from "../../lib/auditLog";
import { GateFields, GateToggle, GateGrid, MARKETING_CHECKLIST_FIELDS, CO_TRONG_NET_DRAFT_DEFAULTS } from "../../lib/GateFields";
import { MV_TYPE_OPTIONS } from "../../lib/pickerOptions";
import { publishingHdDone } from "../../lib/labelHopTacStatus";
import PickSelect from "../../lib/PickSelect";
import { ChoiceToggle, GEN_AI_OPTIONS } from "../../lib/SwitchControls";
import QuickCreate from "../../lib/QuickCreate";
import { LabelInput, ArtistInput } from "../../lib/ReferenceInputs";
import ArtistTagInput from "../../lib/ArtistTagInput";
import { buildLinkshareNote, defaultLinkshareFacebookTiming, defaultLinkshareTiktokTiming, LINKSHARE_TIKTOK_OPTIONS, LINKSHARE_FACEBOOK_OPTIONS } from "../../lib/releaseNotes";
import { didPreview, didPrefixFor } from "../../lib/didHelpers";
import { emptyCopyrightChecklist, normalizeCopyrightChecklist, COPYRIGHT_ITEMS, copyrightEntryMissingFields } from "../../lib/copyrightChecklist";
import CopyrightChecklistFields from "../../lib/CopyrightChecklistFields";
import NewReleaseTemplateTools from "../../lib/NewReleaseTemplateTools";
import { canEditProjectRightsType } from "../../lib/permissions";
import ProjectRightsTypeTag from "../../lib/ProjectRightsTypeTag";
import { ensureRemarketingIntPackage } from "../../lib/remarketingIntPackage";
import { ARTIST_VERIFY_CARD_TYPES, isArtistVerifyRowComplete, artistVerifyKey, requestTypeLabel, REQUEST_TYPES, validateManagementFields, buildManagementTicketData } from "../../lib/artistProfileRequestTypes";
const MANAGEMENT_REQUEST_TYPE_KEYS = REQUEST_TYPES.filter((t) => t.group === "management").map((t) => t.key);
import { findDuplicateTicketKeys } from "../../lib/duplicateTicketGuard";
import DuplicateTicketWarning from "../../lib/DuplicateTicketWarning";
import styles from "./styles.module.css";
const EMPTY_FORM = {
  label: "",
  title: "",
  main_artist: "",
  feature_artist: "",
  // Round 97 — Main/Feature Artist as tags (see lib/ArtistTagInput.js).
  // main_artist/feature_artist above stay in sync (auto-derived, joined
  // with ", ") for DID generation and every existing string-based reader —
  // these arrays are the new SQL-filterable source of truth going forward.
  main_artist_tags: [],
  feature_artist_tags: [],
  // Round 97 — the real gate for creating Artist Profile ticket(s), split
  // out of gate_artist_profile ("Artist Info", now marketing-only — see
  // lib/GateFields.js). Default "false" like every other gate.
  gate_artist_profile_verify: "false",
  genre: "",
  requester_segment: "",
  release_category: "New Release",
  single_album_ep: "Single",
  tracks: [],
  // client-only — stripped before the releases insert, written to release_tracks after
  release_date: "",
  release_time: "19:00",
  theme: "",
  drive_link: "",
  // Round 212 — new field, per explicit request/layout change. Starts
  // blank (it's usually not known yet at setup time — "empty on the come
  // in, and then get filled by OPS team" via the same releases.upc
  // column the Upload/Re-Check workstations and the release detail
  // page's URL tab already read/write); just gives it a home on this
  // form's row 1 too instead of only ever being added later elsewhere.
  upc: "",
  brief: "",
  linkshare_tiktok_timing: "",
  linkshare_facebook_timing: "",
  meta_audio: "false",
  meta_artwork: "false",
  meta_working_files: "false",
  meta_lyric: "false",
  meta_mv: "false",
  canva_status: "",
  // MV type (Full/Lyric/Visualization) — same field the Pre-release Workstation edits, revealed under Metadata Checklist's MV toggle
  meta_doc: "false",
  gen_ai: "",
  // Round 591 — "No AI" | "Partly AI" | "Fully AI"
  gate_pitching: "false",
  // TBU by default — every release starts in BRIEF & DATA, which is
  // exactly the state that maps to "update" now that this is a read-only,
  // auto-computed status (see the effect in app/releases/[id]/page.js).
  gate_goi_ho_tro_truyen_thong: "update",
  gate_data_request: "false",
  gate_split_share: "false",
  gate_lyric_musixmatch: "false",
  gate_mv_spotify: "false",
  gate_discovery_mode_spotify: "false",
  gate_sony_publish: "false",
  gate_phu_luc_mg: "false",
  gate_phu_luc_truyen_thong: "false",
  gate_phu_luc_publishing: "false",
  gate_design: "false",
  gate_co_trong_net_youtube: "false",
  design_content_types: [],
  split_share_entries: [],
  // Round 86 item 4 — Publishing (distinct from Phụ Lục Publishing above).
  // publishing_gia_tri backs the inline "Giá Trị Publishing" field GateGrid
  // reveals once this is "true" (see TEXT_GATE_FIELDS in lib/GateFields.js)
  // — the real ticket needs that value, so auto-create waits on it instead
  // of firing blank like the other Legal Request types just above.
  gate_publishing: "false",
  publishing_gia_tri: "",
  // Round 290 — Composer, free text for now, per explicit request — same
  // popup as Tỉ Lệ Sở Hữu above (TEXT_GATE_FIELDS.gate_publishing.extraField
  // in lib/GateFields.js), carried into the auto-created ticket's
  // data.composer alongside giaTri below. Optional — doesn't gate ticket
  // creation the way publishing_gia_tri does.
  publishing_composer: "",
  // Round 88 — Copyright Checklist (Master/Vocal/Author rights) — see
  // lib/copyrightChecklist.js for the shape.
  copyright_checklist: emptyCopyrightChecklist(),
  // Round 294 — project rights-type tag (PRJ_INHOUSE/LICENSED/OWNED),
  // AR/OPS only — see lib/projectRightsType.js. Optional, no default.
  project_rights_type: null
};
const EMPTY_PITCHING_TYPES = { priority: false, spotifyBanner: false, spotifyS4a: false, domestic: false };
const EMPTY_ARTIST_PROFILE_DRAFT = { verification: {}, new: {} };
const META_ITEMS = [
  { key: "meta_audio", label: "Audio" },
  { key: "meta_artwork", label: "Artwork" },
  { key: "meta_working_files", label: "Working Files" },
  { key: "meta_lyric", label: "Lyric" },
  { key: "meta_mv", label: "MV" },
  { key: "meta_doc", label: "Metadata" }
];
const REQUIRED_META_KEYS = ["meta_audio", "meta_artwork", "meta_lyric", "meta_doc"];
export default function NewReleasePage() {
  const router = useRouter();
  const { profile } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [pitchingTypes, setPitchingTypes] = useState(EMPTY_PITCHING_TYPES);
  const [artistProfileDraft, setArtistProfileDraft] = useState(EMPTY_ARTIST_PROFILE_DRAFT);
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
  const [coTrongNetDraft, setCoTrongNetDraft] = useState(CO_TRONG_NET_DRAFT_DEFAULTS);
  const [genres, setGenres] = useState([]);
  const [topics, setTopics] = useState([]);
  const [channels, setChannels] = useState([]);
  const [artists, setArtists] = useState([]);
  const [labels, setLabels] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [createdDid, setCreatedDid] = useState(null);
  const [labelTouched, setLabelTouched] = useState(false);
  const [autofillNote, setAutofillNote] = useState(null);
  const [tiktokTimingTouched, setTiktokTimingTouched] = useState(false);
  const [facebookTimingTouched, setFacebookTimingTouched] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [uploadIssues, setUploadIssues] = useState(null);
  const [showUploadSourcePopup, setShowUploadSourcePopup] = useState(false);
  const uploadSourceRef = useRef(null);
  const uploadNotifyRef = useRef(false);
  const [uploadNotify, setUploadNotify] = useState(false);
  const submitBtnRef = useRef(null);
  const [showFloatingSave, setShowFloatingSave] = useState(false);
  useEffect(() => {
    const el = submitBtnRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setShowFloatingSave(!entry.isIntersecting), { threshold: 0 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickForm, setQuickForm] = useState({ label: "", title: "", main_artist: "" });
  const [quickError, setQuickError] = useState(null);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  useEffect(() => {
    if (facebookTimingTouched) return;
    setForm((f) => ({ ...f, linkshare_facebook_timing: defaultLinkshareFacebookTiming((/* @__PURE__ */ new Date()).toISOString(), f.release_date) }));
  }, [form.release_date, facebookTimingTouched]);
  useEffect(() => {
    if (tiktokTimingTouched) return;
    setForm((f) => ({ ...f, linkshare_tiktok_timing: defaultLinkshareTiktokTiming() }));
  }, [tiktokTimingTouched]);
  function handleTiktokTimingChange(v) {
    update("linkshare_tiktok_timing", v);
    setTiktokTimingTouched(v !== "");
  }
  function handleFacebookTimingChange(v) {
    update("linkshare_facebook_timing", v);
    setFacebookTimingTouched(v !== "");
  }
  const [labelRow, setLabelRow] = useState(null);
  useEffect(() => {
    if (!supabase || !form.label) {
      setLabelRow(null);
      return;
    }
    supabase.from("labels").select("hop_tac_status").eq("label_name", form.label).maybeSingle().then(({ data }) => setLabelRow(data || null));
  }, [form.label]);
  const publishingHdLocked = publishingHdDone(labelRow);
  useEffect(() => {
    if (publishingHdLocked && form.gate_phu_luc_publishing !== "false") {
      update("gate_phu_luc_publishing", "false");
    }
  }, [publishingHdLocked]);
  useEffect(() => {
    if (!supabase) return;
    supabase.from("lookup_options").select("category, value, label").eq("active", true).in("category", ["genre", "topic", "channel"]).order("sort_order").then(({ data, error: fetchError }) => {
      if (fetchError) {
        setError(`Couldn't load dropdown options: ${fetchError.message}`);
        return;
      }
      setGenres((data || []).filter((r) => r.category === "genre"));
      setTopics((data || []).filter((r) => r.category === "topic"));
      setChannels((data || []).filter((r) => r.category === "channel"));
    });
    fetchAllRows(() => supabase.from("artists").select("id, stage_name, labels(label_name)").order("stage_name").order("id")).then(({ data }) => setArtists(data || []));
    supabase.from("labels").select("label_name").order("label_name").then(({ data }) => setLabels(data || []));
  }, []);
  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    if (key === "label") setLabelTouched(true);
    if (createdDid) {
      setCreatedDid(null);
    }
  }
  function updateArtistTags(tagsKey, textKey, tags) {
    setForm((f) => ({ ...f, [tagsKey]: tags, [textKey]: tags.join(", ") }));
    if (createdDid) setCreatedDid(null);
    if (tagsKey === "main_artist_tags" && !labelTouched && tags.length > (form.main_artist_tags || []).length) {
      const addedName = tags[tags.length - 1];
      const match = artists.find((a) => a.stage_name.toLowerCase() === addedName.toLowerCase());
      if (match?.labels?.label_name) {
        setForm((f) => ({ ...f, label: match.labels.label_name }));
        setAutofillNote(`Label auto-filled from Artist List ("${match.stage_name}").`);
      }
    }
  }
  const artistProfileArtistTags = [.../* @__PURE__ */ new Set([...form.main_artist_tags || [], ...form.feature_artist_tags || []])];
  async function handleSubmit(e, navMode = "detail") {
    e.preventDefault();
    setError(null);
    setCreatedDid(null);
    if (!form.title.trim() || !form.main_artist.trim() || !form.release_date || !form.label.trim()) {
      setError("H\xE3ng \u0110\u0129a, T\xEAn b\xE0i h\xE1t, Main Artist, and Ng\xE0y ph\xE1t h\xE0nh are required.");
      return;
    }
    if (!supabase) {
      setError("Supabase isn't configured \u2014 check environment variables.");
      return;
    }
    const { tracks: trackRows, ...formForInsert } = form;
    const payload = {
      ...formForInsert,
      feature_artist: form.feature_artist || null,
      genre: form.genre || null,
      requester_segment: form.requester_segment || null,
      theme: form.theme || null,
      drive_link: form.drive_link || null,
      upc: form.upc || null,
      brief: form.brief || null,
      note_ar: form.brief || null
      // Round 745 — the detail page reads note_ar (per-team notes), not the old brief column, so the Next Step Note vanished after creation
    };
    const dup = await checkDuplicateRelease(payload);
    if (dup) {
      setDuplicateWarning({ ...dup, payload, trackRows, navMode });
      return;
    }
    await performInsert(payload, trackRows, navMode);
  }
  async function checkDuplicateRelease(payload) {
    const prefix = didPrefixFor(payload.title, payload.main_artist, payload.release_date);
    if (prefix) {
      const { data: existing } = await supabase.from("releases").select("id, did, title, main_artist, release_date").like("did", `${prefix}-%`).limit(1);
      if (existing && existing.length > 0) return { existing: existing[0], reason: "did-prefix" };
    }
    if (payload.title?.trim() && payload.main_artist?.trim()) {
      const { data: existing } = await supabase.from("releases").select("id, did, title, main_artist, release_date").ilike("title", payload.title.trim()).ilike("main_artist", payload.main_artist.trim()).limit(1);
      if (existing && existing.length > 0) return { existing: existing[0], reason: "title-artist" };
    }
    return null;
  }
  function collectUploadIssues() {
    const issues = [];
    if (!form.title.trim()) issues.push("Th\xF4ng tin ch\xEDnh: thi\u1EBFu T\xEAn b\xE0i h\xE1t");
    if (!form.main_artist.trim()) issues.push("Th\xF4ng tin ch\xEDnh: thi\u1EBFu Main Artist");
    if (!form.release_date) issues.push("Th\xF4ng tin ch\xEDnh: thi\u1EBFu Ng\xE0y ph\xE1t h\xE0nh");
    if (!form.label.trim()) issues.push("Th\xF4ng tin ch\xEDnh: thi\u1EBFu H\xE3ng \u0110\u0129a");
    REQUIRED_META_KEYS.forEach((k) => {
      if (form[k] !== "true") {
        const item = META_ITEMS.find((m) => m.key === k);
        issues.push(`Metadata checklist: "${item?.label || k}" ch\u01B0a tick`);
      }
    });
    if (form.single_album_ep && form.single_album_ep !== "Single") {
      issues.push("Copyright: EP/Album c\u1EA7n nh\u1EADp copyright cho t\u1EEBng track, m\xE0 form t\u1EA1o m\u1EDBi ch\u01B0a c\xF3 ph\u1EA7n n\xE0y. H\xE3y b\u1EA5m T\u1EA1o Release r\u1ED3i nh\u1EADp copyright t\u1EEBng track v\xE0 g\u1EEDi Upload \u1EDF trang chi ti\u1EBFt.");
    } else {
      const cc = normalizeCopyrightChecklist(form.copyright_checklist);
      COPYRIGHT_ITEMS.forEach((item) => {
        const miss = copyrightEntryMissingFields(cc[item.key]);
        if (miss.length) issues.push(`Copyright ${item.shortLabel || ""} (${item.label}): thi\u1EBFu ${miss.join(", ")}`);
      });
    }
    return issues;
  }
  function startCreateAndSendUpload() {
    setError(null);
    const issues = collectUploadIssues();
    if (issues.length) {
      setUploadIssues(issues);
      return;
    }
    setShowUploadSourcePopup(true);
  }
  function resetFormForAnother() {
    setForm(EMPTY_FORM);
    setPitchingTypes(EMPTY_PITCHING_TYPES);
    setArtistProfileDraft(EMPTY_ARTIST_PROFILE_DRAFT);
    setManagementPlatforms([]);
    setManagementDraft({});
    setCoTrongNetDraft(CO_TRONG_NET_DRAFT_DEFAULTS);
    setLabelTouched(false);
    setAutofillNote(null);
    setTiktokTimingTouched(false);
    setFacebookTimingTouched(false);
  }
  async function performInsert(payload, trackRows, navMode = "detail") {
    setSubmitting(true);
    const { data, error: insertError } = await supabase.from("releases").insert({ ...payload, created_by_profile_id: profile?.id || null }).select("id, did, project_type").single();
    setSubmitting(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    logAudit({ actor: profile?.id, action: "create", entity: "release", entityId: data.id });
    if (!String(payload.drive_link || "").trim() && String(payload.release_date || "").trim()) {
      supabase.auth.getSession().then(
        ({ data: sd }) => fetch("/api/release-drive-folder", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId: data.id }) })
      ).catch((e) => console.error("release-drive-folder failed:", e));
    }
    if (payload.release_category === "Remarketing") {
      ensureRemarketingIntPackage(supabase, {
        release: { id: data.id, did: data.did, title: payload.title },
        actorProfileId: profile?.id
      }).catch((e) => console.error("ensureRemarketingIntPackage failed:", e));
    }
    if (form.gate_pitching === "true") {
      const { data: tab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pitching").single();
      if (tab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: tab.id,
          // Round 106 item 5 — 4 merged top-level keys (was 5) — see
          // lib/GateFields.js's PITCHING_TYPES comment for the merge mapping.
          data: {
            releaseId: data.did,
            priority: pitchingTypes.priority,
            spotifyBanner: pitchingTypes.spotifyBanner,
            spotifyS4a: pitchingTypes.spotifyS4a,
            domestic: pitchingTypes.domestic
          },
          status: tab.default_status,
          status_log: { [tab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
      if (pitchingTypes.priority || pitchingTypes.spotifyS4a) {
        const { data: infoTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pitching_info").single();
        if (infoTab) {
          const { data: newTicket } = await supabase.from("tickets").insert({
            tab_id: infoTab.id,
            data: { releaseId: data.did },
            status: infoTab.default_status,
            status_log: { [infoTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
            requester_segment: form.requester_segment || null,
            // Round 281 — audit log / requester attribution
            requester_profile_id: profile?.id || null
          }).select("id").single();
          if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
        }
      }
    }
    {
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
            filters: { releaseId: data.did, artistName, requestType: type }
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
          }
          const actuallyCreate = toCreate.filter(({ type, artistName }) => !dupeKeys.has(artistVerifyKey(artistName, type)));
          await Promise.all(
            actuallyCreate.map(async ({ type, artistName, row }) => {
              const { data: newTicket } = await supabase.from("tickets").insert({
                tab_id: apTab.id,
                data: { releaseId: data.did, requestType: type, artistName, platforms: row.platforms, ...Object.fromEntries(Object.entries(row).filter(([k]) => k !== "checked" && k !== "platforms")) },
                status: apTab.default_status,
                status_log: { [apTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
                requester_segment: form.requester_segment || null,
                // Round 281 — audit log / requester attribution
                requester_profile_id: profile?.id || null
              }).select("id").single();
              if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
            })
          );
        }
      }
    }
    {
      const managementToCreate = MANAGEMENT_REQUEST_TYPE_KEYS.map((type) => ({ type, row: managementDraft?.[type] })).filter(({ row }) => row?.checked).map(({ type, row }) => ({ type, row, validation: validateManagementFields(type, managementPlatforms, row) })).filter(({ validation }) => validation.ok);
      if (managementToCreate.length > 0) {
        const { data: apTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "artist_profile").single();
        if (apTab) {
          await Promise.all(
            managementToCreate.map(async ({ type, row }) => {
              const { data: newTicket } = await supabase.from("tickets").insert({
                tab_id: apTab.id,
                data: { releaseId: data.did, ...buildManagementTicketData(type, managementPlatforms, row) },
                status: apTab.default_status,
                status_log: { [apTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
                requester_segment: form.requester_segment || null,
                // Round 281 — audit log / requester attribution
                requester_profile_id: profile?.id || null
              }).select("id").single();
              if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
            })
          );
        }
      }
    }
    if (form.gate_pre_order === "true") {
      const { data: poTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "pre_order_itunes").single();
      if (poTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: poTab.id,
          data: { releaseId: data.did },
          status: poTab.default_status,
          status_log: { [poTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_lyric_musixmatch === "true") {
      const { data: pslTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "priority_sync_lyric").single();
      if (pslTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: pslTab.id,
          data: { releaseId: data.did },
          status: pslTab.default_status,
          status_log: { [pslTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_mv_spotify === "true") {
      const { data: mvTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "mv_spotify").single();
      if (mvTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: mvTab.id,
          data: { releaseId: data.did },
          status: mvTab.default_status,
          status_log: { [mvTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_co_trong_net_youtube === "true") {
      const { data: ctnTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "co_trong_net_youtube").single();
      if (ctnTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: ctnTab.id,
          data: { releaseId: data.did, ...coTrongNetDraft },
          status: ctnTab.default_status,
          status_log: { [ctnTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_discovery_mode_spotify === "true") {
      const { data: dmTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "discovery_mode_spotify").single();
      if (dmTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: dmTab.id,
          data: { releaseId: data.did },
          status: dmTab.default_status,
          status_log: { [dmTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_split_share === "true" && (data.isrc || "").trim()) {
      const { data: ssTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "split_share").single();
      if (ssTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: ssTab.id,
          data: { releaseId: data.did },
          status: ssTab.default_status,
          status_log: { [ssTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_phu_luc_mg === "true") {
      const { data: mgTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "phu_luc_mg").single();
      if (mgTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: mgTab.id,
          data: { releaseId: data.did },
          status: mgTab.default_status,
          status_log: { [mgTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_phu_luc_publishing === "true") {
      const { data: pubTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "phu_luc_publishing").single();
      if (pubTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: pubTab.id,
          data: { releaseId: data.did },
          status: pubTab.default_status,
          status_log: { [pubTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    if (form.gate_publishing === "true" && (form.publishing_gia_tri || "").trim() !== "") {
      const { data: pubTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "publishing").single();
      if (pubTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: pubTab.id,
          data: { releaseId: data.id, giaTri: form.publishing_gia_tri, composer: (form.publishing_composer || "").trim() || null },
          status: pubTab.default_status,
          status_log: { [pubTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
    }
    let uploadSent = false;
    if (form.gate_sony_publish === "true" && REQUIRED_META_KEYS.every((k) => form[k] === "true")) {
      const { data: spTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "sony_publish").single();
      if (spTab) {
        const { data: newTicket } = await supabase.from("tickets").insert({
          tab_id: spTab.id,
          data: { releaseId: data.did },
          status: spTab.default_status,
          status_log: { [spTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: form.requester_segment || null,
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newTicket) logTicketCreate({ actor: profile?.id, ticketId: newTicket.id });
      }
      const { data: uploadTab } = await supabase.from("ticket_tabs").select("id").eq("key", "newrelease_upload").single();
      if (uploadTab) {
        const { data: newUploadTicket } = await supabase.from("tickets").insert({
          tab_id: uploadTab.id,
          data: { releaseId: data.did, project: form.title, artist: form.main_artist, label: form.label },
          // Round 281 — audit log / requester attribution
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (newUploadTicket) logTicketCreate({ actor: profile?.id, ticketId: newUploadTicket.id });
      }
      await supabase.from("releases").update({ requested: true, ...navMode === "sendUpload" ? { link_lbm_source: uploadSourceRef.current || null } : {} }).eq("id", data.id);
      uploadSent = true;
    }
    if (navMode === "sendUpload") {
      if (uploadNotifyRef.current) {
        uploadNotifyRef.current = false;
        setTimeout(async () => {
          try {
            const { data: sd } = await supabase.auth.getSession();
            const res = await fetch("/api/release-upload-notice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId: String(data.id) }) });
            const j = await res.json().catch(() => ({}));
            if (!res.ok || !j.ok) alert("Upload sent, but the Upload-group message failed: " + (j.error || res.status));
            else if (j.untagged?.length) alert("Posted to the Upload group. Not tagged (no /link yet): " + j.untagged.join(", "));
          } catch (e) {
            alert("Upload sent, but the Upload-group message failed: " + e.message);
          }
        }, 4e3);
      }
      if (!uploadSent) {
        const { data: uploadTab } = await supabase.from("ticket_tabs").select("id").eq("key", "newrelease_upload").single();
        if (uploadTab) {
          const { data: upCreated } = await supabase.from("tickets").insert({
            tab_id: uploadTab.id,
            data: { releaseId: data.did, project: form.title, artist: form.main_artist, label: form.label },
            requester_profile_id: profile?.id || null
          }).select("id").single();
          if (upCreated) logTicketCreate({ actor: profile?.id, ticketId: upCreated.id });
        }
        await supabase.from("releases").update({ requested: true, link_lbm_source: uploadSourceRef.current || null }).eq("id", data.id);
      }
      notifyTeam("upload_sent", { releaseId: data.id }, 4e3);
      const { data: mbTab } = await supabase.from("ticket_tabs").select("id, default_status").eq("key", "media_booking").single();
      if (mbTab) {
        const { data: mbCreated, error: mbErr } = await supabase.from("tickets").insert({
          tab_id: mbTab.id,
          data: { releaseId: data.did, proposedPackage: null },
          status: mbTab.default_status,
          status_log: { [mbTab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
          requester_segment: "AR",
          requester_profile_id: profile?.id || null
        }).select("id").single();
        if (!mbErr) {
          if (mbCreated) {
            logTicketCreate({ actor: profile?.id, ticketId: mbCreated.id });
            notifyTeam("media_booking", { releaseId: data.id, ticketId: mbCreated.id, variant: "new" });
          }
          const pkgPatch = { package_ticket_sent: true };
          if (data.project_type === "BRIEF & DATA") pkgPatch.project_type = "SENT TO MARKETING";
          await supabase.from("releases").update(pkgPatch).eq("id", data.id);
        }
      }
    }
    if (form.single_album_ep !== "Single" && trackRows && trackRows.length > 0) {
      await supabase.from("release_tracks").insert(
        trackRows.filter((t) => (t.track_name || "").trim()).map((t, i) => ({ release_id: data.id, sort_order: i + 1, track_name: t.track_name, main_artist: t.main_artist || null, feature_artist: t.feature_artist || null, ...Object.fromEntries(["composer", "lyricist", "producer", "mixer"].filter((k) => (t[k] || "").trim()).map((k) => [k, t[k].trim()])) }))
      );
    }
    if (navMode === "stay") {
      resetFormForAnother();
      setCreatedDid(data.did);
    } else {
      router.push(`/releases/${data.id}`);
    }
  }
  async function resolveQuickArtistTag(name) {
    const trimmed = name.trim();
    const match = artists.find((a) => foldName(a.stage_name) === foldName(trimmed));
    if (match) return match.stage_name;
    const already = await findExistingArtist(supabase, trimmed);
    if (already) {
      setArtists((prev) => prev.some((a) => a.id === already.id) ? prev : [...prev, already]);
      return already.stage_name;
    }
    const { data: created, error: createErr } = await supabase.from("artists").insert({ stage_name: trimmed }).select().single();
    if (!createErr && created) {
      setArtists((prev) => [...prev, created]);
      return created.stage_name;
    }
    return trimmed;
  }
  async function handleQuickSubmit(e) {
    e.preventDefault();
    setQuickError(null);
    if (!quickForm.label.trim() || !quickForm.title.trim() || !quickForm.main_artist.trim()) {
      setQuickError("Label, Title, and Main Artist are required.");
      return;
    }
    if (!supabase) {
      setQuickError("Supabase isn't configured \u2014 check environment variables.");
      return;
    }
    setQuickSubmitting(true);
    const resolvedArtist = await resolveQuickArtistTag(quickForm.main_artist);
    const todayIso = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const payload = {
      ...EMPTY_FORM,
      tracks: void 0,
      label: quickForm.label.trim(),
      title: quickForm.title.trim(),
      main_artist: resolvedArtist,
      main_artist_tags: [resolvedArtist],
      release_date: todayIso
    };
    delete payload.tracks;
    const dup = await checkDuplicateRelease(payload);
    if (dup) {
      setQuickSubmitting(false);
      setQuickCreateOpen(false);
      setDuplicateWarning({ ...dup, payload, trackRows: [], navMode: "detail" });
      return;
    }
    await performInsert(payload, [], "detail");
    setQuickSubmitting(false);
    setQuickCreateOpen(false);
    setQuickForm({ label: "", title: "", main_artist: "" });
  }
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// New Release"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "New Release")), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnSecondary,
      title: "Quick Create \u2014 Label / Title / Main Artist only",
      onClick: () => {
        setQuickError(null);
        setQuickForm({ label: "", title: "", main_artist: "" });
        setQuickCreateOpen(true);
      }
    },
    "\u26A1\uFE0F Quick Create"
  )), /* @__PURE__ */ React.createElement("div", { className: styles.didAccent, style: { marginBottom: 20 } }, /* @__PURE__ */ React.createElement("div", { className: styles.didLabel }, "// Release ID (DID)"), createdDid ? /* @__PURE__ */ React.createElement("div", { className: styles.didValue }, createdDid) : form.title.trim() || form.main_artist.trim() ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.didValue }, didPreview(form.title, form.main_artist, form.release_date)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 4 } }, "Preview \u2014 the final 4 digits are assigned by the database on creation, to guarantee no collisions")) : /* @__PURE__ */ React.createElement("div", { className: styles.didPlaceholder }, "---- ---- ----")), error && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox }, error), autofillNote && /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 12, marginBottom: 16 } }, autofillNote), createdDid && /* @__PURE__ */ React.createElement("div", { className: styles.successBox }, "Release created \u2014 DID ", createdDid, ". The form below has been cleared for the next one."), /* @__PURE__ */ React.createElement(
    NewReleaseTemplateTools,
    {
      styles,
      form,
      onImport: (patch) => setForm((f) => ({ ...f, ...patch }))
    }
  ), /* @__PURE__ */ React.createElement("form", { onSubmit: (e) => handleSubmit(e, "detail") }, /* @__PURE__ */ React.createElement("div", { className: styles.grid }, /* @__PURE__ */ React.createElement("div", { className: `${styles.field} ${styles.fieldFull}` }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "0 1 480px", display: "flex", flexDirection: "column", gap: 6, minWidth: 220 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Link Drive"), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      placeholder: "https://drive.google.com/...",
      value: form.drive_link,
      onChange: (e) => update("drive_link", e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 160px", display: "flex", flexDirection: "column", gap: 6 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "UPC"), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      placeholder: "UPC",
      value: form.upc,
      onChange: (e) => update("upc", e.target.value)
    }
  )))), /* @__PURE__ */ React.createElement("div", { className: `${styles.field} ${styles.fieldFull}` }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "T\xEAn b\xE0i h\xE1t / EP / Album ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      placeholder: "Nh\u1EADp t\xEAn d\u1EF1 \xE1n",
      value: form.title,
      onChange: (e) => update("title", e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Tr\u1EA1ng Th\xE1i G\xF3i (Lo\u1EA1i D\u1EF1 \xC1n)"), /* @__PURE__ */ React.createElement("div", { style: { padding: "9px 12px", background: "var(--bg-card)", border: "1px solid #2a2a2a", borderRadius: 6, color: "var(--text-faint)", fontSize: 13 } }, "BRIEF & DATA \u2014 s\u1EBD ti\u1EBFn tri\u1EC3n qua quy tr\xECnh g\xF3i sau khi t\u1EA1o")), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Category"), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: styles.select,
      value: form.release_category,
      onChange: (e) => update("release_category", e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "New Release" }, "New Release"),
    /* @__PURE__ */ React.createElement("option", { value: "Remarketing" }, "Remarketing")
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Single/Album/EP"), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: styles.select,
      value: form.single_album_ep,
      onChange: (e) => update("single_album_ep", e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "Single" }, "Single"),
    /* @__PURE__ */ React.createElement("option", { value: "EP" }, "EP"),
    /* @__PURE__ */ React.createElement("option", { value: "Album" }, "Album")
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Media Channel"), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: styles.select,
      value: form.requester_segment,
      onChange: (e) => update("requester_segment", e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Ch\u1ECDn \u2014"),
    channels.map((opt) => /* @__PURE__ */ React.createElement("option", { key: opt.value, value: opt.value }, opt.label || opt.value))
  )), form.single_album_ep !== "Single" && /* @__PURE__ */ React.createElement("div", { className: `${styles.field} ${styles.fieldFull}` }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Tracklist"), (form.tracks || []).map((t, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "grid", gridTemplateColumns: "40px 2fr 1.5fr 1.5fr 32px", gap: 8, alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", textAlign: "center" } }, "#", i + 1), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      placeholder: "Track name",
      value: t.track_name || "",
      onChange: (e) => {
        const next = [...form.tracks];
        next[i] = { ...next[i], track_name: e.target.value };
        update("tracks", next);
      }
    }
  ), /* @__PURE__ */ React.createElement(
    ArtistInput,
    {
      styles,
      value: t.main_artist || "",
      artists,
      placeholder: "Main artist",
      onChange: (v) => {
        const next = [...form.tracks];
        next[i] = { ...next[i], main_artist: v };
        update("tracks", next);
      }
    }
  ), /* @__PURE__ */ React.createElement(
    ArtistInput,
    {
      styles,
      value: t.feature_artist || "",
      artists,
      placeholder: "Feature artist",
      onChange: (v) => {
        const next = [...form.tracks];
        next[i] = { ...next[i], feature_artist: v };
        update("tracks", next);
      }
    }
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnSmall,
      style: { padding: "4px 8px" },
      onClick: () => update("tracks", form.tracks.filter((_, idx) => idx !== i))
    },
    "\u2715"
  ), /* @__PURE__ */ React.createElement("details", { style: { gridColumn: "2 / -1" }, open: !!(t.composer || t.lyricist || t.producer || t.mixer) }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", fontSize: 12, color: "var(--text-faint)" } }, "Credits (optional): composer \xB7 lyricist \xB7 producer \xB7 mixer"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 6 } }, [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lb]) => /* @__PURE__ */ React.createElement("input", { key: k, className: styles.input, placeholder: lb, value: t[k] || "", onChange: (e) => {
    const next = [...form.tracks];
    next[i] = { ...next[i], [k]: e.target.value };
    update("tracks", next);
  } })))))), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnSmall,
      onClick: () => update("tracks", [...form.tracks || [], { track_name: "", main_artist: "", feature_artist: "" }])
    },
    "+ Add Track"
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Th\u1EC3 lo\u1EA1i"), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: styles.select,
      value: form.genre,
      onChange: (e) => update("genre", e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Ch\u1ECDn th\u1EC3 lo\u1EA1i \u2014"),
    genres.map((opt) => /* @__PURE__ */ React.createElement("option", { key: opt.value, value: opt.value }, opt.label || opt.value))
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Ch\u1EE7 \u0111\u1EC1"), /* @__PURE__ */ React.createElement(
    "select",
    {
      className: styles.select,
      value: form.theme,
      onChange: (e) => update("theme", e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Ch\u1ECDn ch\u1EE7 \u0111\u1EC1 \u2014"),
    topics.map((opt) => /* @__PURE__ */ React.createElement("option", { key: opt.value, value: opt.value }, opt.label || opt.value))
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Ng\xE0y ph\xE1t h\xE0nh ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement(
    DateInput,
    {
      className: styles.input,
      value: form.release_date,
      onChange: (e) => update("release_date", e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Gi\u1EDD ph\xE1t h\xE0nh"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "time",
      className: styles.input,
      value: form.release_time,
      onChange: (e) => update("release_time", e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { className: `${styles.field} ${styles.fieldFull}` }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Next Step Note"), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      className: styles.textarea,
      placeholder: "T\xECnh tr\u1EA1ng data, x\xE1c nh\u1EADn g\xF3i HTTT\u2026",
      value: form.brief,
      onChange: (e) => update("brief", e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Tiktok Release Timing"), /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.linkshare_tiktok_timing, onChange: (e) => handleTiktokTimingChange(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), LINKSHARE_TIKTOK_OPTIONS.map((o) => /* @__PURE__ */ React.createElement("option", { key: o }, o))), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: 4, marginBottom: 0 } }, 'Defaults to "', LINKSHARE_TIKTOK_OPTIONS[2], '" if left blank.')), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Facebook Release Timing"), /* @__PURE__ */ React.createElement("select", { className: styles.select, value: form.linkshare_facebook_timing, onChange: (e) => handleFacebookTimingChange(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), LINKSHARE_FACEBOOK_OPTIONS.map((o) => /* @__PURE__ */ React.createElement("option", { key: o }, o))), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 11, marginTop: 4, marginBottom: 0 } }, "Auto-picked from today vs. Release Date \u2212 4 days \u2014 pick one yourself to override.")), /* @__PURE__ */ React.createElement("div", { className: `${styles.field} ${styles.fieldFull}` }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Linkshare Note (auto-generated preview)"), /* @__PURE__ */ React.createElement("pre", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, fontSize: 12, color: "var(--text-muted)", whiteSpace: "pre-wrap", margin: 0 } }, buildLinkshareNote(form))), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Main Artist ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement(
    ArtistTagInput,
    {
      styles,
      value: form.main_artist_tags,
      onChange: (tags) => updateArtistTags("main_artist_tags", "main_artist", tags),
      artists,
      placeholder: "T\xECm ngh\u1EC7 s\u0129 ch\xEDnh\u2026",
      onArtistCreated: (newArtist) => setArtists((prev) => [...prev, newArtist])
    }
  )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Feature Artist"), /* @__PURE__ */ React.createElement(
    ArtistTagInput,
    {
      styles,
      value: form.feature_artist_tags,
      onChange: (tags) => updateArtistTags("feature_artist_tags", "feature_artist", tags),
      artists,
      placeholder: "T\xECm ngh\u1EC7 s\u0129 feat (n\u1EBFu c\xF3)\u2026",
      onArtistCreated: (newArtist) => setArtists((prev) => [...prev, newArtist])
    }
  )), /* @__PURE__ */ React.createElement("div", { className: `${styles.field} ${styles.fieldFull}` }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "H\xE3ng \u0110\u0129a ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { className: styles.labelPrefix }, "Label:"), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(
    LabelInput,
    {
      styles,
      value: form.label,
      onChange: (v) => update("label", v),
      labels,
      placeholder: "T\xEAn label"
    }
  )), /* @__PURE__ */ React.createElement(
    QuickCreate,
    {
      kind: "label",
      onCreated: (newLabel) => {
        setLabels((prev) => [...prev, newLabel]);
        update("label", newLabel.label_name);
      }
    }
  )))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading, style: { marginTop: 8 } }, "Metadata Checklist"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 20 } }, META_ITEMS.map((m) => /* @__PURE__ */ React.createElement("div", { key: m.key, className: styles.field, style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, m.label), /* @__PURE__ */ React.createElement(GateToggle, { value: form[m.key] || "false", onChange: (v) => update(m.key, v) }), m.key === "meta_mv" && form.meta_mv === "true" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement(PickSelect, { styles, opts: MV_TYPE_OPTIONS, value: form.canva_status, onChange: (v) => update("canva_status", v), placeholder: "\u2014 MV type \u2014" })))), /* @__PURE__ */ React.createElement("div", { className: styles.field, style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Gen AI"), /* @__PURE__ */ React.createElement(ChoiceToggle, { value: form.gen_ai || "", onChange: (v) => update("gen_ai", v), options: GEN_AI_OPTIONS, compact: true }))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Marketing Checklist"), /* @__PURE__ */ React.createElement(GateGrid, { styles, fields: MARKETING_CHECKLIST_FIELDS, form, update }), canEditProjectRightsType(profile) && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Lo\u1EA1i D\u1EF1 \xC1n"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 16 } }, /* @__PURE__ */ React.createElement(
    ProjectRightsTypeTag,
    {
      styles,
      value: form.project_rights_type,
      canEdit: true,
      onChange: (code) => update("project_rights_type", code)
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: styles.subheading }, "Copyright Checklist"), /* @__PURE__ */ React.createElement(
    CopyrightChecklistFields,
    {
      styles,
      value: form.copyright_checklist,
      onChange: (v) => update("copyright_checklist", v)
    }
  ), /* @__PURE__ */ React.createElement(
    GateFields,
    {
      styles,
      form,
      update,
      pitchingTypes,
      onPitchingToggle: (key, checked) => setPitchingTypes((p) => ({ ...p, [key]: checked })),
      artistProfileArtistTags,
      artistProfileDraft,
      onArtistProfileDraftChange: updateArtistProfileDraft,
      managementPlatforms,
      onManagementPlatformsChange: setManagementPlatforms,
      managementDraft,
      onManagementDraftChange: updateManagementDraft,
      coTrongNetDraft,
      onCoTrongNetChange: (key, value) => setCoTrongNetDraft((p) => ({ ...p, [key]: value })),
      suppressUrlFor: ["gate_pre_order"],
      publishingHdLocked
    }
  ), /* @__PURE__ */ React.createElement("div", { className: styles.actions }, /* @__PURE__ */ React.createElement("button", { ref: submitBtnRef, type: "submit", className: styles.btnPrimary, disabled: submitting }, submitting ? "\u0110ang t\u1EA1o\u2026" : "T\u1EA1o Release"), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnPrimary,
      disabled: submitting,
      onClick: (e) => handleSubmit(e, "stay")
    },
    submitting ? "\u0110ang t\u1EA1o\u2026" : "Save and Create another"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnPrimary,
      disabled: submitting,
      onClick: startCreateAndSendUpload
    },
    submitting ? "\u0110ang t\u1EA1o\u2026" : "Create and send upload"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnSecondary,
      onClick: () => {
        setForm(EMPTY_FORM);
        setPitchingTypes(EMPTY_PITCHING_TYPES);
        setArtistProfileDraft(EMPTY_ARTIST_PROFILE_DRAFT);
        setManagementPlatforms([]);
        setManagementDraft({});
        setCoTrongNetDraft(CO_TRONG_NET_DRAFT_DEFAULTS);
        setError(null);
        setCreatedDid(null);
        setLabelTouched(false);
        setAutofillNote(null);
      }
    },
    "H\u1EE7y"
  ))), showFloatingSave && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: styles.btnPrimary,
      disabled: submitting,
      onClick: (e) => handleSubmit(e, "detail"),
      style: { position: "fixed", bottom: "calc(var(--bottombar-height) + 20px)", right: 20, zIndex: 8e3, borderRadius: 999, padding: "12px 22px", fontWeight: 700, boxShadow: "0 6px 20px rgba(0,0,0,0.5)" }
    },
    submitting ? "\u0110ang t\u1EA1o\u2026" : "T\u1EA1o Release"
  ), quickCreateOpen && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 20
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 24, maxWidth: 440, width: "100%" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "var(--text-muted)", marginBottom: 4 } }, "\u26A1\uFE0F Quick Create"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 16 } }, "Creates a placeholder release with just these 3 fields \u2014 Release Date defaults to today, everything else you fill in on the release's detail page afterward."), quickError && /* @__PURE__ */ React.createElement("div", { className: styles.errorBox, style: { marginBottom: 12 } }, quickError), /* @__PURE__ */ React.createElement("form", { onSubmit: handleQuickSubmit }, /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "H\xE3ng \u0110\u0129a ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement(
      LabelInput,
      {
        styles,
        value: quickForm.label,
        onChange: (v) => setQuickForm((f) => ({ ...f, label: v })),
        labels,
        placeholder: "T\xEAn label"
      }
    )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "T\xEAn b\xE0i h\xE1t ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement(
      "input",
      {
        className: styles.input,
        placeholder: "Nh\u1EADp t\xEAn d\u1EF1 \xE1n",
        value: quickForm.title,
        onChange: (e) => setQuickForm((f) => ({ ...f, title: e.target.value }))
      }
    )), /* @__PURE__ */ React.createElement("div", { className: styles.field }, /* @__PURE__ */ React.createElement("label", { className: styles.fieldLabel }, "Main Artist ", /* @__PURE__ */ React.createElement("span", { className: styles.required }, "*")), /* @__PURE__ */ React.createElement(
      ArtistInput,
      {
        styles,
        value: quickForm.main_artist,
        onChange: (v) => setQuickForm((f) => ({ ...f, main_artist: v })),
        artists,
        placeholder: "T\xEAn ngh\u1EC7 s\u0129 ch\xEDnh"
      }
    )), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => setQuickCreateOpen(false) }, "Cancel"), /* @__PURE__ */ React.createElement("button", { type: "submit", className: styles.btnPrimary, disabled: quickSubmitting }, quickSubmitting ? "\u0110ang t\u1EA1o\u2026" : "Create"))))
  ), uploadIssues && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 },
      onClick: () => setUploadIssues(null)
    },
    /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 24, maxWidth: 520, width: "100%", maxHeight: "80vh", overflowY: "auto" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#ff6b6b", marginBottom: 8 } }, "Ch\u01B0a th\u1EC3 g\u1EEDi Upload \u2014 release ch\u01B0a \u0111\u01B0\u1EE3c t\u1EA1o"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 0, marginBottom: 10 } }, "C\u1EA7n b\u1ED5 sung c\xE1c m\u1EE5c sau r\u1ED3i b\u1EA5m l\u1EA1i:"), /* @__PURE__ */ React.createElement("ul", { style: { fontSize: 13, color: "var(--text-muted)", paddingLeft: 18, margin: "0 0 16px" } }, uploadIssues.map((m, i) => /* @__PURE__ */ React.createElement("li", { key: i, style: { marginBottom: 4 } }, m))), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => setUploadIssues(null) }, "\u0110\xF3ng"))
  ), showUploadSourcePopup && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 },
      onClick: () => setShowUploadSourcePopup(false)
    },
    /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 24, maxWidth: 380, width: "100%" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, marginBottom: 6 } }, "Who's doing the Link LBM upload?"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", marginTop: 0, marginBottom: 16 } }, "T\u1EA1o release v\xE0 g\u1EEDi Upload ngay (gi\u1ED1ng b\u1EA5m Send Upload \u1EDF trang chi ti\u1EBFt)."), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, marginBottom: 14, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: uploadNotify, onChange: (e) => setUploadNotify(e.target.checked), style: { marginTop: 2 } }), /* @__PURE__ */ React.createElement("span", null, "Also post to the Upload group (Telegram) \u2014 tags Hi\u1EBFu & T\xE2m")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10 } }, [["label", "Label upload"], ["ops", "OPS upload"]].map(([k, l]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: k,
        type: "button",
        className: styles.btnPrimary,
        onClick: (e) => {
          uploadSourceRef.current = k;
          uploadNotifyRef.current = uploadNotify;
          setShowUploadSourcePopup(false);
          handleSubmit({ preventDefault() {
          } }, "sendUpload");
        }
      },
      l
    ))), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, style: { marginTop: 14 }, onClick: () => setShowUploadSourcePopup(false) }, "Cancel"))
  ), duplicateWarning && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 20
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 24, maxWidth: 440, width: "100%" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#ff9d5c", marginBottom: 10 } }, "\u26A0 Possible duplicate release"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "var(--text-muted)", marginBottom: 10 } }, duplicateWarning.reason === "title-artist" ? "An existing release already has the same Title + Main Artist (release date differs, so the DID prefix alone didn't catch it):" : "An existing release already has a matching DID prefix (same title/artist initials and release date):"), /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, color: "var(--text-muted)" } }, duplicateWarning.existing.title), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", marginTop: 2 } }, duplicateWarning.existing.main_artist, " \xB7 ", duplicateWarning.existing.did, " \xB7 ", duplicateWarning.existing.release_date)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, justifyContent: "flex-end" } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => setDuplicateWarning(null) }, "Cancel Creation"), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: styles.btnPrimary,
        onClick: async () => {
          const { payload, trackRows, navMode } = duplicateWarning;
          setDuplicateWarning(null);
          await performInsert(payload, trackRows, navMode);
        }
      },
      "Confirm New Creation"
    )))
  ))), /* @__PURE__ */ React.createElement(
    DuplicateTicketWarning,
    {
      items: artistProfileDuplicateWarning,
      onClose: () => setArtistProfileDuplicateWarning(null),
      title: "Artist Profile ticket already exists \u2014 skipped",
      note: "This release's DID already has an Artist Profile ticket for one of these artist+request combinations, so it wasn't created again."
    }
  ));
}
