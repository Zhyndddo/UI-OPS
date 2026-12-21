"use client";
import NumberInput, { groupNumber } from "../../../lib/NumberInput";
import DateInput from "../../../lib/DateInput";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../lib/AuthContext";
import { fmtDate, fetchAllRows } from "../../../lib/helpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import { buildStreamNote } from "../../../lib/releaseNotes";
import PicTagInput from "../../../lib/PicTagInput";
import FloatingMenu from "../../../lib/FloatingMenu";
import { filterProfilesByTeam, autoAssignBatch } from "../../../lib/workstationHelpers";
import { logPicReassign } from "../../../lib/auditLog";
import { useSortableRows } from "../../../lib/useSortableRows";
import SortableTh, { ResetSortButton } from "../../../lib/SortableTh";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import { rosterQuery } from "../../../lib/roster";
const METRIC_GROUPS = [
  ["Spotify", [["current_spotify", "Current"]]],
  ["TikTok", [["views_tiktok", "Views"], ["creations_tiktok", "Creations"]]],
  ["Zing", [["current_zing", "Current"]]],
  ["NCT", [["current_nct", "Current"]]],
  ["YouTube", [["current_ytb", "Current"]]],
  ["YTB Music", [["current_ytb_music", "Current"]]],
  ["Facebook", [["views_fb", "Views"], ["creations_fb", "Creations"]]]
];
const ALL_METRIC_KEYS = METRIC_GROUPS.flatMap(([, fields]) => fields.map(([k]) => k));
const GROUP_START_KEYS = new Set(METRIC_GROUPS.map(([, fields]) => fields[0][0]));
const STREAM_EXPANDED_MONTHS_KEY = "vieent_stream_expanded_months";
const STREAM_COLLAPSED_TRACKS_KEY = "vieent_stream_collapsed_tracks";
const readCollapsed = () => {
  try {
    return new Set(JSON.parse(window.sessionStorage.getItem(STREAM_COLLAPSED_TRACKS_KEY) || "[]"));
  } catch {
    return /* @__PURE__ */ new Set();
  }
};
const writeCollapsed = (set) => {
  try {
    window.sessionStorage.setItem(STREAM_COLLAPSED_TRACKS_KEY, JSON.stringify([...set]));
  } catch {
  }
};
export default function StreamWorkstation() {
  const { profile } = useAuth();
  const [tab, setTab] = useState("today");
  const [releases, setReleases] = useState([]);
  const [metricsByRelease, setMetricsByRelease] = useState({});
  const [supplements, setSupplements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [picProfiles, setPicProfiles] = useState([]);
  const [picDefaults, setPicDefaults] = useState([]);
  const [picAssignments, setPicAssignments] = useState({});
  const [monthlySearch, setMonthlySearch] = useState("");
  const [expandedMonths, setExpandedMonths] = useState(() => /* @__PURE__ */ new Set());
  const [loadingMonths, setLoadingMonths] = useState(() => /* @__PURE__ */ new Set());
  const [tracksByRelease, setTracksByRelease] = useState({});
  const [trackMetrics, setTrackMetrics] = useState({});
  const tracksByReleaseRef = useRef({});
  tracksByReleaseRef.current = tracksByRelease;
  const trackMetricsRef = useRef({});
  trackMetricsRef.current = trackMetrics;
  const metricsByReleaseRef = useRef({});
  metricsByReleaseRef.current = metricsByRelease;
  const loadedReleaseIdsRef = useRef(/* @__PURE__ */ new Set());
  const restoredExpandedRef = useRef(false);
  useEffect(() => {
    if (!supabase) return;
    load();
  }, []);
  useEffect(() => {
    if (!supabase) return void 0;
    let last = Date.now();
    async function refresh() {
      if (document.visibilityState !== "visible" || Date.now() - last < 15e3) return;
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
      const ids = [...loadedReleaseIdsRef.current];
      if (!ids.length) return;
      last = Date.now();
      for (let i = 0; i < ids.length; i += 150) {
        const { data } = await supabase.from("release_stream_metrics").select("*").in("release_id", ids.slice(i, i + 150));
        if (data?.length) setMetricsByRelease((prev) => {
          const next = { ...prev };
          data.forEach((m) => {
            next[m.release_id] = m;
          });
          return next;
        });
      }
      await loadTrackRows(ids.slice(0, 300));
    }
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  async function load() {
    setLoading(true);
    const [{ data: rels }, { data: supp }, { data: profs }, { data: assigns }] = await Promise.all([
      fetchAllRows(
        () => supabase.from("releases").select("id, did, title, main_artist, release_date, upc, isrc, smartlink, label, single_album_ep").is("cancelled_at", null).order("id")
      ),
      supabase.from("release_stream_metrics").select("*").is("release_id", null).order("manual_release_date", { ascending: false }),
      // Round 458 — PIC tracking, see state comment above.
      rosterQuery(supabase).order("name"),
      fetchAllRows(() => supabase.from("workstation_assignments").select("release_id, pic_profile_id, pic_profile_ids, auto_assigned").eq("workstation", "stream"))
    ]);
    const releaseList = rels || [];
    setReleases(releaseList);
    setSupplements(supp || []);
    const scopedProfs = filterProfilesByTeam(profs || [], "OPS");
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
      for (let i = 0; i < picAutoAssignedIds.length; i += 100) await supabase.from("workstation_assignments").delete().eq("workstation", "stream").eq("auto_assigned", true).in("release_id", picAutoAssignedIds.slice(i, i + 100));
      picAutoAssignedIds.forEach((rid) => {
        delete picMap[rid];
      });
    }
    setPicDefaults(picDef);
    setPicAssignments(picMap);
    if (picDef.length === 0) {
      autoAssignBatch({
        profiles: scopedProfs,
        segment: "OPS",
        workstation: "stream",
        releases: releaseList,
        assigned: picMap,
        onAssigned: (ids, pid) => setPicAssignments((prev) => {
          const n = { ...prev };
          ids.forEach((id) => {
            if (n[id] == null) n[id] = [pid];
          });
          return n;
        })
      });
    }
    setLoading(false);
  }
  async function updatePics(release, ids) {
    const before = picAssignments[release.id] ?? [];
    setPicAssignments((prev) => ({ ...prev, [release.id]: ids.length > 0 ? ids : void 0 }));
    logPicReassign({ actor: profile?.id, entity: "workstation_assignment", entityId: release.id, before: before[0] ?? null, after: ids[0] ?? null });
    if (ids.length === 0) {
      await supabase.from("workstation_assignments").delete().eq("workstation", "stream").eq("release_id", release.id);
      return;
    }
    const { data: existing } = await supabase.from("workstation_assignments").select("id").eq("workstation", "stream").eq("column_key", "all").eq("release_id", release.id).maybeSingle();
    const { error } = existing ? await supabase.from("workstation_assignments").update({ pic_profile_id: ids[0], pic_profile_ids: ids, auto_assigned: false }).eq("id", existing.id) : await supabase.from("workstation_assignments").insert({ workstation: "stream", column_key: "all", release_id: release.id, pic_profile_id: ids[0], pic_profile_ids: ids, auto_assigned: false });
    if (error) {
      setPicAssignments((prev) => ({ ...prev, [release.id]: before.length > 0 ? before : void 0 }));
      alert(`Couldn't save PIC \u2014 try again. (${error.message})`);
    }
  }
  async function ensureMetricsLoaded(ids) {
    const missing = ids.filter((id) => !loadedReleaseIdsRef.current.has(id));
    if (missing.length === 0) return;
    missing.forEach((id) => loadedReleaseIdsRef.current.add(id));
    const { data: metricRows } = await supabase.from("release_stream_metrics").select("*").in("release_id", missing);
    const found = new Map((metricRows || []).map((m) => [m.release_id, m]));
    const stillMissing = missing.filter((id) => !found.has(id));
    let created = [];
    if (stillMissing.length > 0) {
      const { data } = await supabase.from("release_stream_metrics").insert(stillMissing.map((release_id) => ({ release_id }))).select();
      created = data || [];
    }
    await loadTrackRows(missing);
    if (found.size > 0 || created.length > 0) {
      setMetricsByRelease((prev) => {
        const next = { ...prev };
        found.forEach((m, id) => {
          next[id] = m;
        });
        created.forEach((m) => {
          next[m.release_id] = m;
        });
        return next;
      });
    }
  }
  async function loadTrackRows(releaseIds) {
    try {
      const { data: tracks, error } = await supabase.from("release_tracks").select("id, release_id, sort_order, track_name, main_artist, feature_artist").in("release_id", releaseIds).order("sort_order");
      if (error || !tracks?.length) return;
      const withTracks = [...new Set(tracks.map((t) => t.release_id))];
      const { data: rows, error: e2 } = await supabase.from("release_track_stream_metrics").select("*").in("release_id", withTracks);
      if (e2) return;
      const have = new Map((rows || []).map((m) => [m.track_id, m]));
      const todo = tracks.filter((t) => !have.has(t.id));
      let created = [];
      if (todo.length) {
        const ins = await supabase.from("release_track_stream_metrics").insert(todo.map((t) => ({ track_id: t.id, release_id: t.release_id }))).select();
        created = ins.data || [];
      }
      setTracksByRelease((prev) => {
        const next = { ...prev };
        withTracks.forEach((rid) => {
          next[rid] = tracks.filter((t) => t.release_id === rid);
        });
        return next;
      });
      setTrackMetrics((prev) => {
        const next = { ...prev };
        have.forEach((m, tid) => {
          next[tid] = m;
        });
        created.forEach((m) => {
          next[m.track_id] = m;
        });
        return next;
      });
    } catch (e) {
    }
  }
  async function writeWithAuth(run) {
    let res = await run();
    if (res.error || !res.data?.length) {
      try {
        const { data: s2 } = await supabase.auth.refreshSession();
        if (s2?.session) res = await run();
      } catch {
      }
    }
    if (res.error || !res.data?.length) {
      let gone = false;
      try {
        const { data: s3 } = await supabase.auth.getSession();
        gone = !s3?.session;
      } catch {
        gone = true;
      }
      return { ok: false, gone, message: res.error ? res.error.message : "kh\xF4ng c\xF3 d\xF2ng n\xE0o \u0111\u01B0\u1EE3c c\u1EADp nh\u1EADt" };
    }
    return { ok: true };
  }
  const saveFailText = (what, r) => r.gone ? `PHI\xCAN \u0110\u0102NG NH\u1EACP \u0110\xC3 H\u1EBET H\u1EA0N \u2014 s\u1ED1 ${what} KH\xD4NG \u0111\u01B0\u1EE3c l\u01B0u. H\xE3y t\u1EA3i l\u1EA1i trang, \u0111\u0103ng nh\u1EADp l\u1EA1i r\u1ED3i nh\u1EADp l\u1EA1i s\u1ED1 n\xE0y.` : `Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c s\u1ED1 ${what} \u2014 ${r.message}. H\xE3y t\u1EA3i l\u1EA1i trang v\xE0 nh\u1EADp l\u1EA1i; n\u1EBFu v\u1EABn l\u1ED7i, b\xE1o AR/IT.`;
  async function updateTrackMetric(tm, field, value) {
    const patch = { [field]: value, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
    setTrackMetrics((prev) => ({ ...prev, [tm.track_id]: { ...prev[tm.track_id], ...patch } }));
    const wr = await writeWithAuth(() => supabase.from("release_track_stream_metrics").update(patch).eq("id", tm.id).select("id"));
    if (!wr.ok) {
      window.alert(field === "stream_note" ? `Couldn't save the track note (has the Round 725 SQL been run?) \u2014 ${wr.message}` : saveFailText(`track (${field})`, wr));
      return;
    }
    if (field === "stream_note") return;
    const tracks = tracksByReleaseRef.current[tm.release_id] || [];
    const sum = tracks.reduce((a, t) => a + (Number(t.id === tm.track_id ? value : trackMetricsRef.current[t.id]?.[field]) || 0), 0);
    const parent = metricsByReleaseRef.current[tm.release_id];
    if (parent?.id) await updateMetric(parent, field, sum > 0 ? String(sum) : "", false);
  }
  function persistExpandedMonths(set) {
    try {
      window.sessionStorage.setItem(STREAM_EXPANDED_MONTHS_KEY, JSON.stringify([...set]));
    } catch {
    }
  }
  async function toggleMonth(month, monthReleaseIds) {
    const willOpen = !expandedMonths.has(month);
    setExpandedMonths((prev) => {
      const next = new Set(prev);
      if (willOpen) next.add(month);
      else next.delete(month);
      persistExpandedMonths(next);
      return next;
    });
    if (!willOpen) return;
    setLoadingMonths((prev) => new Set(prev).add(month));
    await ensureMetricsLoaded(monthReleaseIds);
    setLoadingMonths((prev) => {
      const next = new Set(prev);
      next.delete(month);
      return next;
    });
  }
  async function updateMetric(row, field, value, isSupplement) {
    const patch = { [field]: value, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
    if (isSupplement) {
      setSupplements((prev) => prev.map((s) => s.id === row.id ? { ...s, ...patch } : s));
    } else {
      setMetricsByRelease((prev) => ({ ...prev, [row.release_id]: { ...prev[row.release_id], ...patch } }));
    }
    const wr = await writeWithAuth(() => supabase.from("release_stream_metrics").update(patch).eq("id", row.id).select("id"));
    if (!wr.ok) window.alert(saveFailText(field, wr));
  }
  async function addSupplement() {
    const { data } = await supabase.from("release_stream_metrics").insert({ manual_title: "", manual_artist: "" }).select().single();
    if (data) setSupplements((prev) => [data, ...prev]);
  }
  async function removeSupplement(row) {
    if (!window.confirm("Remove this supplement entry?")) return;
    await supabase.from("release_stream_metrics").delete().eq("id", row.id);
    setSupplements((prev) => prev.filter((s) => s.id !== row.id));
  }
  async function linkSupplementToRelease(supplementRow, release) {
    if (!window.confirm(`Merge this B\u1ED5 Sung entry into "${release.title}" (${release.did}) and remove it from B\u1ED5 Sung?`)) return;
    const { data: targetRow, error: targetErr } = await supabase.from("release_stream_metrics").select("*").eq("release_id", release.id).maybeSingle();
    if (targetErr) {
      window.alert(`Lookup failed: ${targetErr.message}`);
      return;
    }
    const mergeableKeys = [...ALL_METRIC_KEYS, "stream_note"];
    const patch = {};
    mergeableKeys.forEach((key) => {
      if (!targetRow?.[key] && supplementRow[key]) patch[key] = supplementRow[key];
    });
    if (targetRow) {
      if (Object.keys(patch).length > 0) {
        const { error: updErr } = await supabase.from("release_stream_metrics").update(patch).eq("id", targetRow.id);
        if (updErr) {
          window.alert(`Merge failed: ${updErr.message}`);
          return;
        }
      }
      await supabase.from("release_stream_metrics").delete().eq("id", supplementRow.id);
      setMetricsByRelease((prev) => ({ ...prev, [release.id]: { ...targetRow, ...patch } }));
    } else {
      const { error: updErr } = await supabase.from("release_stream_metrics").update({ release_id: release.id, manual_title: null, manual_artist: null, manual_release_date: null, manual_upc: null, manual_did: null }).eq("id", supplementRow.id);
      if (updErr) {
        window.alert(`Link failed: ${updErr.message}`);
        return;
      }
      setMetricsByRelease((prev) => ({ ...prev, [release.id]: { ...supplementRow, release_id: release.id } }));
    }
    loadedReleaseIdsRef.current.add(release.id);
    setSupplements((prev) => prev.filter((s) => s.id !== supplementRow.id));
  }
  const todayCheckReleases = useMemo(() => {
    const now = /* @__PURE__ */ new Date();
    const targets = [1, 2, 7].map((days) => {
      const d = new Date(now);
      d.setDate(now.getDate() - days);
      return d.toISOString().slice(0, 10);
    });
    return releases.filter((r) => r.release_date && targets.includes(r.release_date));
  }, [releases]);
  const monthlyGroups = useMemo(() => {
    const sorted = [...releases].filter((r) => r.release_date).sort((a, b) => (b.release_date || "").localeCompare(a.release_date || ""));
    const groups = {};
    sorted.forEach((r) => {
      const key = r.release_date.slice(0, 7);
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });
    return Object.entries(groups);
  }, [releases]);
  const filteredMonthlyGroups = useMemo(() => {
    const q = monthlySearch.trim().toLowerCase();
    if (!q) return monthlyGroups;
    return monthlyGroups.map(([month, rels]) => [month, rels.filter((r) => `${r.title} ${r.main_artist} ${r.did}`.toLowerCase().includes(q))]).filter(([, rels]) => rels.length > 0);
  }, [monthlyGroups, monthlySearch]);
  useEffect(() => {
    if (todayCheckReleases.length === 0) return;
    ensureMetricsLoaded(todayCheckReleases.map((r) => r.id));
  }, [todayCheckReleases]);
  useEffect(() => {
    if (restoredExpandedRef.current || releases.length === 0) return;
    restoredExpandedRef.current = true;
    let saved = [];
    try {
      saved = JSON.parse(window.sessionStorage.getItem(STREAM_EXPANDED_MONTHS_KEY) || "[]");
    } catch {
    }
    if (!Array.isArray(saved) || saved.length === 0) return;
    const groupMap = new Map(monthlyGroups);
    const valid = saved.filter((m) => groupMap.has(m));
    if (valid.length === 0) return;
    setExpandedMonths(new Set(valid));
    setLoadingMonths(new Set(valid));
    valid.forEach(async (m) => {
      await ensureMetricsLoaded(groupMap.get(m).map((r) => r.id));
      setLoadingMonths((prev) => {
        const next = new Set(prev);
        next.delete(m);
        return next;
      });
    });
  }, [releases, monthlyGroups]);
  useEffect(() => {
    if (!monthlySearch.trim()) return;
    filteredMonthlyGroups.forEach(([, rels]) => ensureMetricsLoaded(rels.map((r) => r.id)));
  }, [monthlySearch, filteredMonthlyGroups]);
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container, style: { maxWidth: 1400 } }, /* @__PURE__ */ React.createElement(TypeSwitcher, { kind: "workstation", current: "stream" }), /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Workstation"), /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 16 } }, "Streaming"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 20 } }, [["today", "Today Check"], ["monthly", "Monthly"], ["supplement", "B\u1ED5 Sung"]].map(([key, label]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key,
      onClick: () => setTab(key),
      className: `${styles.tabBtn} ${tab === key ? styles.tabBtnActive : ""}`,
      style: { border: tab === key ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: tab === key ? "rgba(255,107,26,0.1)" : "transparent" }
    },
    label
  ))), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : tab === "today" ? todayCheckReleases.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Nothing released yesterday, day-before-yesterday, or exactly a week ago.") : /* @__PURE__ */ React.createElement(
    StreamTable,
    {
      rows: todayCheckReleases.map((r) => ({ release: r, metrics: metricsByRelease[r.id] || {} })),
      onUpdate: (row, field, value) => updateMetric(row.metrics, field, value, false),
      picAssignments,
      picDefaults,
      picProfiles,
      onUpdatePics: updatePics,
      tracksByRelease,
      trackMetrics,
      onUpdateTrack: updateTrackMetric
    }
  ) : tab === "monthly" ? monthlyGroups.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "No releases with a release date yet.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      style: { maxWidth: 360, marginBottom: 12 },
      value: monthlySearch,
      onChange: (e) => setMonthlySearch(e.target.value),
      placeholder: "Search title / artist / DID\u2026"
    }
  ), !monthlySearch && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 } }, monthlyGroups.map(([month, rels]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: month,
      onClick: () => {
        if (!expandedMonths.has(month)) toggleMonth(month, rels.map((r) => r.id));
        document.getElementById(`stream-month-${month}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      className: styles.tabBtn,
      style: { border: "1px solid var(--border)", borderRadius: 6 }
    },
    month
  ))), filteredMonthlyGroups.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, 'No matches for "', monthlySearch, '".') : filteredMonthlyGroups.map(([month, rels]) => {
    const isOpen = !!monthlySearch.trim() || expandedMonths.has(month);
    const isLoading = loadingMonths.has(month) && !rels.some((r) => metricsByRelease[r.id]);
    return /* @__PURE__ */ React.createElement("div", { key: month, id: `stream-month-${month}`, style: { marginBottom: 12, scrollMarginTop: 16 } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => toggleMonth(month, rels.map((r) => r.id)),
        className: styles.subheading,
        style: { marginTop: 0, marginBottom: isOpen ? 10 : 0, background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: 0, width: "100%", textAlign: "left", fontFamily: "inherit" }
      },
      /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "var(--text-faint)" } }, isOpen ? "\u25BE" : "\u25B8"),
      month,
      /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontWeight: 400, fontSize: 12 } }, "(", rels.length, ")")
    ), isOpen && (isLoading ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState, style: { padding: 12 } }, "Loading\u2026") : /* @__PURE__ */ React.createElement(
      StreamTable,
      {
        rows: rels.map((r) => ({ release: r, metrics: metricsByRelease[r.id] || {} })),
        onUpdate: (row, field, value) => updateMetric(row.metrics, field, value, false),
        picAssignments,
        picDefaults,
        picProfiles,
        onUpdatePics: updatePics,
        tracksByRelease,
        trackMetrics,
        onUpdateTrack: updateTrackMetric
      }
    )));
  })) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: addSupplement, style: { marginBottom: 16 } }, "+ Add Product"), supplements.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "No supplement entries yet \u2014 for products that aren't in New Release.") : /* @__PURE__ */ React.createElement(
    StreamTable,
    {
      rows: supplements.map((s) => ({ release: null, metrics: s })),
      onUpdate: (row, field, value) => updateMetric(row.metrics, field, value, true),
      onRemove: (row) => removeSupplement(row.metrics),
      onLink: (row, release) => linkSupplementToRelease(row.metrics, release),
      picAssignments,
      picDefaults,
      picProfiles,
      onUpdatePics: updatePics,
      manual: true
    }
  )))));
}
function handleMetricBlur(row, key, e, onUpdate) {
  const newValue = e.target.value;
  const oldValue = row.metrics[key] || "";
  if (newValue === oldValue) return;
  const currentNote = row.metrics.stream_note || "";
  const freshNote = buildStreamNote({ ...row.metrics, [key]: newValue });
  if (currentNote && currentNote !== freshNote) {
    const ok = window.confirm("This number changed \u2014 regenerating this row's note will replace what's currently saved. Continue?");
    if (!ok) {
      e.target.value = oldValue;
      return;
    }
    onUpdate(row, key, newValue);
    onUpdate(row, "stream_note", freshNote);
    return;
  }
  onUpdate(row, key, newValue);
}
function StreamTable({ rows: rawRows, onUpdate, onRemove, onLink, manual, picAssignments, picDefaults, picProfiles, onUpdatePics, tracksByRelease, trackMetrics, onUpdateTrack }) {
  const datedRows = useMemo(() => rawRows.map((r) => ({ ...r, release_date: r.release?.release_date || r.metrics?.manual_release_date || null })), [rawRows]);
  const { sorted: rows, sort, toggleSort, resetSort, isDefault } = useSortableRows(datedRows);
  const [collapsed, setCollapsed] = useState(() => typeof window === "undefined" ? /* @__PURE__ */ new Set() : readCollapsed());
  const trackIds = rows.filter((r) => r.release?.id && (tracksByRelease?.[r.release.id] || []).length > 0).map((r) => r.release.id);
  function setAllCollapsed(fold) {
    const next = readCollapsed();
    trackIds.forEach((id) => fold ? next.add(id) : next.delete(id));
    writeCollapsed(next);
    setCollapsed(next);
  }
  function toggleCollapsed(id) {
    const next = readCollapsed();
    if (next.has(id)) next.delete(id);
    else next.add(id);
    writeCollapsed(next);
    setCollapsed(next);
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, trackIds.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", marginBottom: 6, fontSize: 11, color: "var(--text-faint)" } }, /* @__PURE__ */ React.createElement("span", null, trackIds.length, " EP/Album c\xF3 track"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, onClick: () => setAllCollapsed(true) }, "Thu g\u1ECDn t\u1EA5t c\u1EA3 track"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSmall, onClick: () => setAllCollapsed(false) }, "M\u1EDF t\u1EA5t c\u1EA3 track")), /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { overflowX: "auto", overflowY: "auto", maxHeight: "70vh" } }, /* @__PURE__ */ React.createElement("style", null, `.stream-sep > td { border-top: 2px solid color-mix(in srgb, var(--accent) 55%, transparent) !important; } .stream-man > td { padding-top: 10px !important; padding-bottom: 10px !important; }`), /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { minWidth: 1400 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement(SortableTh, { sortKey: "release_date", sort, onToggle: toggleSort, style: { position: "sticky", top: 0, left: 0, zIndex: 4, background: "var(--bg)", borderRight: "2px solid var(--accent)", width: 300, minWidth: 300, maxWidth: 300 } }, "Release", !isDefault && /* @__PURE__ */ React.createElement("span", { role: "button", onClick: (e) => {
    e.stopPropagation();
    resetSort();
  }, style: { marginLeft: 8, fontSize: 10 } }, "\u2715 reset")), /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 0, zIndex: 3, background: "var(--bg)" } }, "PIC"), METRIC_GROUPS.map(([group, fields]) => /* @__PURE__ */ React.createElement("th", { key: group, colSpan: fields.length, style: { position: "sticky", top: 0, zIndex: 3, background: "var(--bg)", textAlign: "center", borderLeft: "1px solid var(--border)" } }, group)), /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 0, zIndex: 3, background: "var(--bg)" } }, "Note"), manual && /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 0, zIndex: 3, background: "var(--bg)" } })), /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 27, left: 0, zIndex: 4, background: "var(--bg)", borderRight: "2px solid var(--accent)" } }), /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 27, zIndex: 3, background: "var(--bg)" } }), METRIC_GROUPS.flatMap(([group, fields]) => fields.map(([key, label]) => /* @__PURE__ */ React.createElement("th", { key, style: { position: "sticky", top: 27, zIndex: 3, background: "var(--bg)", fontSize: 10, fontWeight: 400, borderLeft: GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : void 0 } }, label))), /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 27, zIndex: 3, background: "var(--bg)" } }), manual && /* @__PURE__ */ React.createElement("th", { style: { position: "sticky", top: 27, zIndex: 3, background: "var(--bg)" } }))), /* @__PURE__ */ React.createElement("tbody", null, rows.map((row, i) => {
    const trackList = row.release?.id ? tracksByRelease?.[row.release.id] || [] : [];
    const hasTracks = trackList.length > 0 && !!trackMetrics;
    const folded = hasTracks && collapsed.has(row.release.id);
    return /* @__PURE__ */ React.createElement(Fragment, { key: row.release?.id || row.metrics.id || i }, /* @__PURE__ */ React.createElement("tr", { className: `${i > 0 ? "stream-sep" : ""} ${manual ? "stream-man" : ""}` }, /* @__PURE__ */ React.createElement("td", { style: { position: "sticky", left: 0, zIndex: 1, background: "var(--bg)", borderRight: "2px solid var(--accent)", padding: "4px 10px", width: 300, minWidth: 300, maxWidth: 300 } }, manual ? /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4 } }, /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { padding: "3px 6px", fontSize: 11 }, defaultValue: row.metrics.manual_title || "", placeholder: "Title\u2026", onBlur: (e) => onUpdate(row, "manual_title", e.target.value) }), /* @__PURE__ */ React.createElement("input", { className: styles.input, style: { padding: "3px 6px", fontSize: 11 }, defaultValue: row.metrics.manual_artist || "", placeholder: "Artist\u2026", onBlur: (e) => onUpdate(row, "manual_artist", e.target.value) }), /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, style: { padding: "3px 6px", fontSize: 11 }, defaultValue: row.metrics.manual_release_date || "", onBlur: (e) => onUpdate(row, "manual_release_date", e.target.value) })), /* @__PURE__ */ React.createElement(
      DidSearchField,
      {
        row,
        value: row.metrics.manual_did || "",
        onSaveText: (value) => onUpdate(row, "manual_did", value),
        onLink: (release) => onLink(row, release)
      }
    )) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, hasTracks && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => toggleCollapsed(row.release.id),
        title: folded ? "M\u1EDF c\xE1c track" : "Thu g\u1ECDn c\xE1c track",
        style: { background: "none", border: "none", color: "var(--accent)", cursor: "pointer", padding: "0 6px 0 0", fontSize: 11 }
      },
      folded ? "\u25B8" : "\u25BE",
      " ",
      /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, trackList.length)
    ), /* @__PURE__ */ React.createElement(Link, { href: `/releases/${row.release.id}`, className: `${styles.rowLink} ${styles.productTitle}` }, row.release.title), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, " \u2014 ", row.release.main_artist, " \xB7 ", fmtDate(row.release.release_date)))), /* @__PURE__ */ React.createElement("td", { style: { minWidth: 150, padding: "3px 4px" } }, row.release?.id ? /* @__PURE__ */ React.createElement(
      PicTagInput,
      {
        styles,
        value: picAssignments[row.release.id] ?? picDefaults,
        onChange: (ids) => onUpdatePics(row.release, ids),
        profiles: picProfiles
      }
    ) : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "var(--text-faint)" } }, "\u2014")), ALL_METRIC_KEYS.map((key) => /* @__PURE__ */ React.createElement("td", { key, style: { padding: "3px 4px", borderLeft: GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : void 0 } }, hasTracks ? /* @__PURE__ */ React.createElement("span", { title: "T\u1ED5ng c\u1EE7a c\xE1c track b\xEAn d\u01B0\u1EDBi (t\u1EF1 c\u1ED9ng)", style: { display: "inline-block", minWidth: 80, padding: "3px 6px", fontSize: 11, fontWeight: 700, color: "var(--text)" } }, row.metrics[key] ? `\u03A3 ${groupNumber(row.metrics[key])}` : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontWeight: 400 } }, "\u03A3 \u2014")) : /* @__PURE__ */ React.createElement(
      NumberInput,
      {
        key: `${row.metrics.id || ""}:${row.metrics[key] || ""}`,
        className: styles.input,
        style: { padding: "3px 6px", fontSize: 11, width: 80 },
        defaultValue: row.metrics[key] || "",
        onBlur: (e) => handleMetricBlur(row, key, e, onUpdate)
      }
    ))), /* @__PURE__ */ React.createElement("td", { style: { minWidth: 140, padding: "3px 4px" } }, /* @__PURE__ */ React.createElement(StreamNoteCell, { row, onUpdate })), manual && /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("button", { onClick: () => onRemove(row), style: { background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" } }, "\u2715"))), hasTracks && !folded && trackList.map((t) => {
      const tm = trackMetrics[t.id];
      return /* @__PURE__ */ React.createElement("tr", { key: t.id }, /* @__PURE__ */ React.createElement("td", { style: { position: "sticky", left: 0, zIndex: 1, background: "var(--bg)", borderRight: "2px solid var(--accent)", padding: "3px 10px 3px 26px", width: 300, minWidth: 300, maxWidth: 300 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-muted)" } }, "\u2514 #", t.sort_order || "\xB7", " ", t.track_name || "(ch\u01B0a \u0111\u1EB7t t\xEAn)", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, t.main_artist ? ` \u2014 ${t.main_artist}` : ""))), /* @__PURE__ */ React.createElement("td", null), ALL_METRIC_KEYS.map((key) => /* @__PURE__ */ React.createElement("td", { key, style: { padding: "3px 4px", borderLeft: GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : void 0 } }, tm ? /* @__PURE__ */ React.createElement(
        NumberInput,
        {
          className: styles.input,
          style: { padding: "3px 6px", fontSize: 11, width: 80 },
          defaultValue: tm[key] || "",
          onBlur: (e) => {
            if (e.target.value !== (tm[key] || "")) onUpdateTrack(tm, key, e.target.value);
          }
        }
      ) : null)), /* @__PURE__ */ React.createElement("td", { style: { minWidth: 140, padding: "3px 4px" } }, tm ? /* @__PURE__ */ React.createElement(StreamNoteCell, { row: { metrics: tm }, onUpdate: (_r, key, v) => onUpdateTrack(tm, key, v) }) : null));
    }));
  })))));
}
function StreamNoteCell({ row, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const generated = buildStreamNote(row.metrics);
  const note = row.metrics.stream_note || "";
  function openPopup() {
    setDraft(note);
    setOpen(true);
  }
  function handleCopy() {
    navigator.clipboard?.writeText(note).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  function handleSave() {
    onUpdate(row, "stream_note", draft);
    setOpen(false);
  }
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 2 } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: handleCopy,
      disabled: !note,
      title: note || "No note saved yet",
      style: { background: "none", border: "1px solid var(--border)", borderRadius: 4, color: note ? "var(--text-muted)" : "var(--text-faint)", fontSize: 10, cursor: note ? "pointer" : "default", padding: "2px 6px", opacity: note ? 1 : 0.5 }
    },
    copied ? "Copied!" : "\u{1F4CB} Copy"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: openPopup,
      style: { background: "none", border: "none", color: "var(--accent-soft)", fontSize: 10, cursor: "pointer", padding: "2px 0" }
    },
    "\u25B8 Auto note"
  ), open && /* @__PURE__ */ React.createElement(
    "div",
    {
      style: { position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
      onClick: () => setOpen(false)
    },
    /* @__PURE__ */ React.createElement(
      "div",
      {
        style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 420, width: "100%" },
        onClick: (e) => e.stopPropagation()
      },
      /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase" } }, "Note"), /* @__PURE__ */ React.createElement("button", { onClick: () => setOpen(false), style: { background: "none", border: "none", color: "var(--text-faint)", fontSize: 18, cursor: "pointer" } }, "\u2715")),
      /* @__PURE__ */ React.createElement(
        "textarea",
        {
          value: draft,
          onChange: (e) => setDraft(e.target.value),
          rows: 6,
          placeholder: "No note yet \u2014 type one, or use the auto-computed text below.",
          style: { width: "100%", boxSizing: "border-box", fontSize: 12, color: "var(--text)", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontFamily: "inherit", resize: "vertical" }
        }
      ),
      generated ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginTop: 12, marginBottom: 4 } }, "Auto-computed (reference)"), /* @__PURE__ */ React.createElement("pre", { style: { margin: 0, fontSize: 12, color: "var(--text-muted)", whiteSpace: "pre-wrap", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 } }, generated), /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => setDraft(generated),
          style: { marginTop: 6, background: "none", border: "none", color: "var(--accent-soft)", fontSize: 11, cursor: "pointer", padding: 0 }
        },
        "Use this \u2014 fills the box above with this text (not saved until you click Save)"
      )) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginTop: 10 } }, "No metrics entered yet, so there's nothing to auto-compute \u2014 type a note above directly."),
      /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnPrimary, style: { marginTop: 14, width: "100%" }, onClick: handleSave }, "Save")
    )
  ));
}
function DidSearchField({ row, value, onSaveText, onLink }) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  useEffect(() => {
    if (!query || query.trim().length < 3) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const { data } = await supabase.from("releases").select("id, did, title, main_artist").or(`did.ilike.%${query.trim()}%,legacy_id.ilike.%${query.trim()}%`).limit(8);
      if (!cancelled) {
        setResults(data || []);
        setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);
  return /* @__PURE__ */ React.createElement("div", { ref: anchorRef, style: { position: "relative" } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      style: { padding: "3px 6px", fontSize: 11, width: "100%" },
      value: query,
      placeholder: "Related DID \u2014 search to link\u2026",
      onChange: (e) => {
        setQuery(e.target.value);
        setOpen(true);
      },
      onFocus: () => setOpen(true),
      onBlur: () => {
        onSaveText(query);
        setTimeout(() => setOpen(false), 150);
      }
    }
  ), open && query.trim().length >= 3 && /* @__PURE__ */ React.createElement(FloatingMenu, { anchorRef, maxHeight: 180, style: { background: "var(--bg-hover)", border: "1px solid #333", borderRadius: 6 } }, searching ? /* @__PURE__ */ React.createElement("div", { style: { padding: 8, fontSize: 11, color: "var(--text-faint)" } }, "Searching\u2026") : results.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { padding: 8, fontSize: 11, color: "var(--text-faint)" } }, "No matching release \u2014 will be saved as text only.") : results.map((r) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: r.id,
      type: "button",
      onMouseDown: (e) => e.preventDefault(),
      onClick: () => {
        onLink(r);
        setOpen(false);
      },
      style: { display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "6px 8px", cursor: "pointer", borderBottom: "1px solid var(--border)" }
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#f4f4f4" } }, r.title, " \u2014 ", r.main_artist),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-faint)" } }, r.did)
  ))));
}
