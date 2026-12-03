"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";

// Round 561/563 — Milestone -> "Spotify VN": our tracks on kworb's Vietnam Spotify daily chart (real daily streams, 7-day, total),
// our videos on YouTube trending (Vietnam), and one review popup for suspicious ones (same title / our artist).
// Data comes from the daily cron (lib/kworbVn.js).
// Deliberately standalone: not connected to the Report tab.
const fmt = (n) => (n == null ? "—" : Number(n).toLocaleString("en-US"));
const spotifyUrl = (id) => `https://open.spotify.com/track/${id}`;
const ago = (iso) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

// DID of the app release, or — for matches that come from the full catalog — the catalog track id (+ UPC on hover)
function DidCell({ x }) {
  if (x.release_id) return <Link href={`/releases/${x.release_id}`} style={{ color: "var(--text)" }}>{x.did || "open"}</Link>;
  if (x.catalog_id) return <span title={x.upc ? `UPC ${x.upc}` : "From the full catalog"} style={{ color: "var(--text-muted)" }}>Catalog #{x.catalog_id}</span>;
  return "—";
}

function catalogNote(ci) {
  if (!ci) return "";
  if (!ci.ok) return ` · FULL CATALOG NOT USED: ${ci.error} (run add-round577-full-catalog.sql)`;
  if (!ci.rows) return " · full catalog empty — upload it on the Full catalog page";
  return ` · full catalog ${Number(ci.rows).toLocaleString("en-US")} tracks (uploaded ${ci.ageHours} h ago${ci.stale ? " — OLD, upload today's file" : ""})`;
}

export default function KworbVnPanel({ styles }) {
  const { profile } = useAuth();
  const [tracks, setTracks] = useState([]);
  const [snaps, setSnaps] = useState({});       // track_id -> [{chart_date,total,...}] newest first
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [videos, setVideos] = useState([]);
  const [vRank, setVRank] = useState({});       // video_id -> [{seen_on,list_no,rank}] newest first
  const [view, setView] = useState("spotify");  // spotify | youtube
  const [review, setReview] = useState(false);
  const [reviewTab, setReviewTab] = useState("pending");

  const load = useCallback(async () => {
    setErr("");
    const t = await supabase.from("kworb_vn_tracks").select("*").order("title");
    if (t.error) { setErr(t.error.message.includes("kworb_vn") ? "Tables missing — run add-round561-kworb-vn.sql" : t.error.message); setLoading(false); return; }
    setTracks(t.data || []);
    const since = new Date(Date.now() - 40 * 86400000).toISOString().slice(0, 10);
    const s = await supabase.from("kworb_vn_snapshots").select("track_id, chart_date, total, days, peak, peak_streams, taken_at, pos, streams, streams_7d").gte("chart_date", since).order("chart_date", { ascending: false }).limit(5000);
    const map = {};
    (s.data || []).forEach((r) => { (map[r.track_id] = map[r.track_id] || []).push(r); });
    setSnaps(map);
    const v = await supabase.from("kworb_vn_videos").select("*").order("title");
    if (!v.error) {
      setVideos(v.data || []);
      const vs = await supabase.from("kworb_vn_video_snapshots").select("video_id, seen_on, list_no, rank").gte("seen_on", since).order("seen_on", { ascending: false }).limit(5000);
      const vm = {};
      (vs.data || []).forEach((r) => { (vm[r.video_id] = vm[r.video_id] || []).push(r); });
      setVRank(vm);
    }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  // Round 752 — run log: last successful run + the latest failure if it is newer (table may not exist yet -> line simply hidden)
  const [runs, setRuns] = useState([]);
  const loadRuns = useCallback(async () => { const r = await supabase.from("kworb_vn_runs").select("ran_at, source, ok, error").order("ran_at", { ascending: false }).limit(10); if (!r.error) setRuns(r.data || []); }, []);
  useEffect(() => { loadRuns(); }, [loadRuns]);
  const lastOk = runs.find((x) => x.ok), lastFail = runs.find((x) => !x.ok && (!lastOk || x.ran_at > lastOk.ran_at));

  const ours = useMemo(() => tracks.filter((x) => x.status === "ours" && x.review !== "dismissed"), [tracks]);
  const suspects = useMemo(() => tracks.filter((x) => x.status === "suspect"), [tracks]);
  const vOurs = useMemo(() => videos.filter((x) => x.status === "ours" && x.review !== "dismissed"), [videos]);
  // Round 577 — "Not ours": a match (same name + artist) that a person says is somebody else's song. Same effect as Dismiss on a suspect: the crawler skips that id for good.
  const notOurs = useMemo(() => [
    ...tracks.filter((x) => x.status === "ours" && x.review === "dismissed").map((x) => ({ ...x, kind: "track", key: x.track_id, reason: "Marked “not ours” (name and artist matched our catalog)" })),
    ...videos.filter((x) => x.status === "ours" && x.review === "dismissed").map((x) => ({ ...x, kind: "video", key: x.video_id, reason: "Marked “not ours” (title and artist matched our catalog)" })),
  ], [tracks, videos]);
  // one list for the review popup: Spotify tracks + YouTube videos
  const allSuspects = useMemo(() => [
    ...suspects.map((x) => ({ ...x, kind: "track", key: x.track_id })),
    ...videos.filter((x) => x.status === "suspect").map((x) => ({ ...x, kind: "video", key: x.video_id })),
  ], [suspects, videos]);
  const pending = allSuspects.filter((x) => !x.review);
  const lastTaken = useMemo(() => Object.values(snaps).flat().reduce((a, r) => (r.taken_at > a ? r.taken_at : a), ""), [snaps]);
  const lastChart = useMemo(() => Object.values(snaps).flat().reduce((a, r) => (r.chart_date > a ? r.chart_date : a), ""), [snaps]);

  // daily streams = total on the newest chart date minus the total on the previous one; 7-day = vs the snapshot 7+ days earlier
  function stats(id) {
    const list = snaps[id] || [];
    const cur = list[0];
    if (!cur) return {};
    const prev = list[1];
    const wk = list.find((r) => (new Date(cur.chart_date) - new Date(r.chart_date)) / 86400000 >= 7);
    const gap = prev ? Math.round((new Date(cur.chart_date) - new Date(prev.chart_date)) / 86400000) : null;
    // the daily chart page gives the real numbers; the diff of totals is only the fallback for days it did not cover
    return {
      cur, gap,
      daily: cur.streams != null ? cur.streams : prev ? cur.total - prev.total : null,
      week: cur.streams_7d != null ? cur.streams_7d : wk ? cur.total - wk.total : null,
    };
  }

  async function refreshNow(dry = false) {
    setBusy(true); setInfo(""); setErr("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/kworb-vn-refresh", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ dry }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Refresh failed");
      const src = Object.entries(j.sources || {}).map(([k, v]) => (v.ok ? `${k}: ${v.rows} rows` : `${k}: FAILED — ${v.error}`)).join(" · ");
      setInfo(`${dry ? "TEST (nothing saved) · " : ""}${src} · Spotify ${j.ours} ours / ${j.suspects} suspects (${j.newSuspects} new) · YouTube ${j.videos?.ours ?? 0} ours / ${j.videos?.suspects ?? 0} suspects (${j.videos?.newSuspects ?? 0} new)${j.skippedDismissed ? ` · ${j.skippedDismissed} dismissed skipped` : ""}${j.ignoredList === false ? " · dismissed list unavailable — run add-round565-kworb-ignore.sql" : ""}${catalogNote(j.catalogInfo)}`);
      if (dry) console.log("kworb test parse", j.preview);
      await load();
    } catch (e) { setErr(e.message); }
    await loadRuns();
    setBusy(false);
  }

  async function decide(row, decision) {
    const patch = { review: decision, reviewed_by: profile?.name || null, reviewed_at: decision ? new Date().toISOString() : null };
    const isVideo = row.kind === "video";
    const fix = (cur) => cur.map((x) => ((isVideo ? x.video_id === row.key : x.track_id === row.key) ? { ...x, ...patch } : x));
    if (isVideo) setVideos(fix); else setTracks(fix);
    // Round 588 — ask for the changed row back: if the database changed nothing (0 rows, no error), say so instead of silently reloading the old list
    const q = isVideo ? supabase.from("kworb_vn_videos").update(patch).eq("video_id", row.key).select("video_id") : supabase.from("kworb_vn_tracks").update(patch).eq("track_id", row.key).select("track_id");
    const { data, error } = await q;
    if (error) { setErr(`Could not save “${decision || "undo"}”: ${error.message}`); load(); }
    else if (!data || data.length === 0) { setErr("Could not save — the database changed 0 rows (permission). Ask dev to run the kworb check SQL."); load(); }
  }

  const shown = reviewTab === "dismissed" ? [...allSuspects.filter((x) => x.review === "dismissed"), ...notOurs] : allSuspects.filter((x) => (reviewTab === "pending" ? !x.review : x.review === reviewTab));
  const th = { textAlign: "left", padding: "6px 10px", fontSize: 11, color: "var(--text-faint)", fontWeight: 600, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
  const td = { padding: "6px 10px", fontSize: 13, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
  const btn = { background: "var(--bg-hover)", border: "1px solid var(--border)", color: "var(--text)", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
        <strong>Spotify · Vietnam daily chart (kworb)</strong>
        <span style={{ fontSize: 12, color: "var(--text-faint)" }}>chart up to {lastChart || "—"} · fetched {ago(lastTaken)} · updates daily</span>
        {runs.length > 0 && <span style={{ fontSize: 12, color: lastFail ? "#e5484d" : "var(--text-faint)" }}>{lastOk ? `last successful run ${ago(lastOk.ran_at)} (${lastOk.source})` : "no successful run logged yet"}{lastFail ? ` · last failure ${ago(lastFail.ran_at)}: ${lastFail.error || "error"}` : ""}</span>}
        {[["spotify", "Spotify"], ["youtube", `YouTube trending${vOurs.length ? ` (${vOurs.length})` : ""}`]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setView(k)} style={{ ...btn, background: view === k ? "rgba(255,107,26,0.15)" : "var(--bg-hover)", borderColor: view === k ? "var(--accent)" : "var(--border)" }}>{l}</button>
        ))}
        <span style={{ flex: 1 }} />
        <button type="button" style={btn} onClick={() => setReview(true)}>
          Review suspects{pending.length ? <span style={{ marginLeft: 6, background: "#e5484d", color: "#fff", borderRadius: 999, padding: "0 7px", fontSize: 11, fontWeight: 800 }}>{pending.length}</span> : null}
        </button>
        {profile?.role === "dev" && <button type="button" style={btn} disabled={busy} onClick={() => refreshNow(true)} title="Reads and checks all 3 kworb pages but saves nothing">Test parse</button>}
        <button type="button" style={btn} disabled={busy} onClick={() => refreshNow(false)}>{busy ? "Fetching…" : "↻ Refresh now"}</button>
      </div>
      {info && <div style={{ fontSize: 12, color: "var(--success-fg)", marginBottom: 8 }}>{info}</div>}
      {err && <div style={{ background: "var(--error-bg)", color: "var(--error-fg)", fontSize: 12, padding: "6px 12px", marginBottom: 8 }}>{err}</div>}
      <p style={{ fontSize: 12, color: "var(--text-faint)", margin: "0 0 10px" }}>
        Only tracks whose title AND artist both match a release or a track in the full catalog are listed. Wrong match? Press “Not ours” and it never comes back. Daily and 7 days come straight from kworb's daily chart page; Total is kworb's all-time count (it does not include time spent outside the chart).
      </p>
      {view === "youtube" ? (
        <div style={{ overflowX: "auto" }}>
          {vOurs.length === 0 ? <div style={{ color: "var(--text-faint)", fontSize: 13 }}>None of our videos are on the Vietnam YouTube trending list right now (matched on the video title; the page has no channel name).</div> : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={th}>Video</th><th style={th}>DID</th><th style={{ ...th, textAlign: "right" }}>Rank now</th><th style={{ ...th, textAlign: "right" }}>Best (40 d)</th><th style={{ ...th, textAlign: "right" }}>Days seen</th><th style={th}></th></tr></thead>
              <tbody>
                {vOurs.map((x) => {
                  const list = (vRank[x.video_id] || []).filter((r) => r.list_no === 1);
                  const latest = list[0];
                  const live = x.in_chart && latest;
                  return (
                    <tr key={x.video_id} style={{ opacity: x.in_chart ? 1 : 0.55 }}>
                      <td style={td}><a href={`https://youtu.be/${x.video_id}`} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>{x.title}</a>{!x.in_chart ? <span style={{ color: "var(--text-faint)", fontSize: 11 }}> · left the list</span> : null}</td>
                      <td style={td}><DidCell x={x} /></td>
                      <td style={{ ...td, textAlign: "right", fontWeight: 700 }}>{live ? `#${latest.rank}` : "—"}</td>
                      <td style={{ ...td, textAlign: "right" }}>{list.length ? `#${Math.min(...list.map((r) => r.rank))}` : "—"}</td>
                      <td style={{ ...td, textAlign: "right" }}>{list.length}</td>
                      <td style={{ ...td, whiteSpace: "nowrap" }}><button type="button" style={btn} title="Not our video: hide it and never match it again" onClick={() => decide({ ...x, kind: "video", key: x.video_id }, "dismissed")}>Not ours</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : loading ? <div className="uix-skeleton" style={{ height: 120, borderRadius: 8 }} /> : ours.length === 0 ? (
        <div style={{ color: "var(--text-faint)", fontSize: 13 }}>No tracks of ours on the Vietnam chart yet (or the first fetch has not run). Press Refresh now.</div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>
              <th style={th}>Track</th><th style={th}>Artist</th><th style={th}>DID</th>
              <th style={{ ...th, textAlign: "right" }}>Daily</th><th style={{ ...th, textAlign: "right" }}>7 days</th>
              <th style={{ ...th, textAlign: "right" }}>Total</th><th style={{ ...th, textAlign: "right" }}>Days on chart</th><th style={{ ...th, textAlign: "right" }}>Peak</th><th style={th}></th>
            </tr></thead>
            <tbody>
              {[...ours].sort((a, b) => (stats(b.track_id).cur?.total || 0) - (stats(a.track_id).cur?.total || 0)).map((x) => {
                const st = stats(x.track_id);
                return (
                  <tr key={x.track_id} style={{ opacity: x.in_chart ? 1 : 0.55 }}>
                    <td style={td}><a href={spotifyUrl(x.track_id)} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>{x.title}</a>{!x.in_chart ? <span style={{ color: "var(--text-faint)", fontSize: 11 }}> · left the chart</span> : null}</td>
                    <td style={td}>{x.artist}</td>
                    <td style={td}><DidCell x={x} /></td>
                    <td style={{ ...td, textAlign: "right", fontWeight: 700 }} title={st.gap ? `vs ${st.gap} day(s) earlier` : ""}>{st.daily == null ? "—" : (st.daily >= 0 ? "+" : "") + fmt(st.daily)}</td>
                    <td style={{ ...td, textAlign: "right" }}>{st.week == null ? "—" : "+" + fmt(st.week)}</td>
                    <td style={{ ...td, textAlign: "right" }}>{fmt(st.cur?.total)}</td>
                    <td style={{ ...td, textAlign: "right" }}>{fmt(st.cur?.days)}</td>
                    <td style={{ ...td, textAlign: "right" }}>{st.cur?.peak ? `#${st.cur.peak}` : "—"}</td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}><button type="button" style={btn} title="Same name and artist, but not our song: hide it and never match it again" onClick={() => decide({ ...x, kind: "track", key: x.track_id }, "dismissed")}>Not ours</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {review && (
        <div onClick={() => setReview(false)} style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(900px, 100%)", maxHeight: "85vh", display: "flex", flexDirection: "column", background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
              <strong>Suspicious tracks &amp; videos (Vietnam)</strong>
              <span style={{ flex: 1 }} />
              {[["pending", `Pending (${pending.length})`], ["follow_up", `Follow up (${allSuspects.filter((x) => x.review === "follow_up").length})`], ["dismissed", `Dismissed (${allSuspects.filter((x) => x.review === "dismissed").length + notOurs.length})`]].map(([k, l]) => (
                <button key={k} type="button" onClick={() => setReviewTab(k)} style={{ ...btn, background: reviewTab === k ? "rgba(255,107,26,0.15)" : "var(--bg-hover)", borderColor: reviewTab === k ? "var(--accent)" : "var(--border)" }}>{l}</button>
              ))}
              <button type="button" onClick={() => setReview(false)} aria-label="Close" style={{ background: "transparent", border: "none", color: "var(--text)", fontSize: 18, cursor: "pointer" }}>×</button>
            </div>
            <div style={{ overflowY: "auto", padding: "4px 16px 12px" }}>
              {reviewTab === "dismissed" && <div style={{ padding: "8px 0", fontSize: 12, color: "var(--text-faint)" }}>Dismissed items are skipped by the crawler for good — not flagged or stored again, even after a reset or re-crawl. Undo puts one back.</div>}
              {shown.length === 0 ? <div style={{ padding: 16, color: "var(--text-faint)", fontSize: 13 }}>Nothing here.</div> : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr><th style={th}>Track · artist</th><th style={th}>Why flagged</th><th style={{ ...th, textAlign: "right" }}>Total / rank</th><th style={th}></th></tr></thead>
                  <tbody>
                    {shown.map((x) => (
                      <tr key={x.kind + x.key}>
                        <td style={td}><a href={x.kind === "video" ? `https://youtu.be/${x.key}` : spotifyUrl(x.key)} target="_blank" rel="noreferrer" style={{ color: "var(--accent)", fontWeight: 700 }}>{x.title}</a><div style={{ fontSize: 12, color: "var(--text-muted)" }}>{x.kind === "video" ? "YouTube trending" : `Spotify · ${x.artist}`}</div></td>
                        <td style={{ ...td, fontSize: 12, color: "var(--text-muted)" }}>{x.reason}{x.release_id ? <> · <Link href={`/releases/${x.release_id}`} style={{ color: "var(--accent)" }}>open our release</Link></> : null}{x.review ? <div style={{ color: "var(--text-faint)" }}>{x.review === "follow_up" ? "Follow up" : "Dismissed"} by {x.reviewed_by || "?"}</div> : null}</td>
                        <td style={{ ...td, textAlign: "right" }}>{x.kind === "video" ? (vRank[x.key]?.[0] ? `#${vRank[x.key][0].rank}` : "—") : fmt(snaps[x.key]?.[0]?.total)}</td>
                        <td style={{ ...td, whiteSpace: "nowrap" }}>
                          {x.review !== "follow_up" && <button type="button" style={{ ...btn, marginRight: 6 }} onClick={() => decide(x, "follow_up")}>Follow up</button>}
                          {x.review !== "dismissed" && <button type="button" style={btn} onClick={() => decide(x, "dismissed")}>Dismiss</button>}
                          {x.review && <button type="button" style={{ ...btn, marginLeft: 6 }} onClick={() => decide(x, null)}>Undo</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
