"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../lib/AuthContext";
import { yearEndSheets } from "../../lib/yearEndSheets";
import { shortCount } from "../../lib/yearEnd";
import { Donut, YearWheel, yearEndInsights } from "../../lib/YearEndCharts";
const card = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, marginBottom: 14 };
const btn = { padding: "9px 16px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: "pointer" };
const th = { textAlign: "left", padding: "6px 10px", fontSize: 11, color: "var(--text-faint)", fontWeight: 600, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
const td = { padding: "6px 10px", fontSize: 13, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
const tabBtn = (on) => ({ padding: "6px 12px", borderRadius: 8, border: "1px solid var(--border)", background: on ? "#ff7a1a" : "transparent", color: on ? "#fff" : "inherit", fontWeight: 700, cursor: "pointer", fontSize: 12 });
const TABS = [["overview", "T\u1ED5ng quan"], ["music", "Music"], ["artist", "Artist"], ["moment", "Moment"], ["project", "Project"], ["months", "12 th\xE1ng"], ["data", "D\u1EEF li\u1EC7u"], ["visual", "Tr\u1EF1c quan"], ["card", "Th\u1EBB ngh\u1EC7 s\u0129"]];
function Table({ head, rows }) {
  return /* @__PURE__ */ React.createElement("div", { style: { overflowX: "auto", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("table", { style: { borderCollapse: "collapse", width: "100%" } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, head.map((h) => /* @__PURE__ */ React.createElement("th", { key: h, style: th }, h)))), /* @__PURE__ */ React.createElement("tbody", null, rows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i }, r.map((c, j) => /* @__PURE__ */ React.createElement("td", { key: j, style: td }, c)))))));
}
const ORANGE = "#ff7a1a";
const fmt = (n) => n == null || n === "" ? "" : Number(n).toLocaleString("en-US");
function Bars({ title, rows, unit = "" }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...rows.map((r) => r.v || 0));
  if (!rows.length) return null;
  return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("h4", { style: { margin: "0 0 8px" } }, title), /* @__PURE__ */ React.createElement("div", { role: "img", "aria-label": title }, rows.map((r, i) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: i,
      onMouseEnter: () => setHover(i),
      onMouseLeave: () => setHover(null),
      title: `${r.k}: ${fmt(r.v)}${unit}`,
      style: { display: "grid", gridTemplateColumns: "minmax(90px, 200px) 1fr 90px", gap: 8, alignItems: "center", padding: "3px 0", opacity: hover == null || hover === i ? 1 : 0.55 }
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, r.k),
    /* @__PURE__ */ React.createElement("div", { style: { background: "var(--border)", borderRadius: 4, height: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { width: `${Math.max(1, (r.v || 0) / max * 100)}%`, height: 12, background: ORANGE, borderRadius: "0 4px 4px 0" } })),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, textAlign: "right", fontVariantNumeric: "tabular-nums" } }, r.label ?? fmt(r.v))
  ))));
}
export default function YearEndPage() {
  const { profile } = useAuth();
  const isDev = profile?.role === "dev";
  const [year, setYear] = useState((/* @__PURE__ */ new Date()).getFullYear());
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("overview");
  const [month, setMonth] = useState(1);
  const [cacheInfo, setCacheInfo] = useState(null);
  const [cacheLoaded, setCacheLoaded] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 6e4);
    return () => clearInterval(t);
  }, []);
  const [lbm, setLbm] = useState({ phase: "idle", keys: null, states: null, preview: null, msg: "", err: "" });
  const timer = useRef(null);
  const [cardArtist, setCardArtist] = useState(0);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  async function lbmCall(body) {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/lbm-streams", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ year, ...body }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
    return j;
  }
  async function lbmPoll(keys, tries) {
    try {
      const j = await lbmCall({ action: "poll", keys });
      if (j.ready) {
        setLbm((x) => ({ ...x, phase: "preview", states: j.states, preview: j.preview, msg: "" }));
        return;
      }
      if (tries > 60) throw new Error("LabelMaster ch\u1EA1y b\xE1o c\xE1o qu\xE1 l\xE2u (h\u01A1n 15 ph\xFAt). Th\u1EED l\u1EA1i sau.");
      setLbm((x) => ({ ...x, states: j.states, msg: `\u0110ang ch\u1EDD LabelMaster (l\u1EA7n ${tries + 1})\u2026` }));
      timer.current = setTimeout(() => lbmPoll(keys, tries + 1), 15e3);
    } catch (e) {
      setLbm((x) => ({ ...x, phase: "idle", err: e.message }));
    }
  }
  const [lbmInfo, setLbmInfo] = useState(null);
  useEffect(() => {
    if (!isDev || tab !== "data" || !data || lbmInfo !== null || lbm.phase !== "idle") return;
    setLbmInfo(false);
    lbmCall({ action: "latest" }).then((j) => {
      setLbmInfo({ lastSaved: j.lastSaved || null, job: j.job || null });
      const job = j.job;
      if (job && !job.saved_at && Date.now() - new Date(job.started_at).getTime() < 6 * 3600 * 1e3) {
        setLbm({ phase: "running", keys: job.keys, states: null, preview: null, msg: "Ti\u1EBFp t\u1EE5c b\xE1o c\xE1o \u0111\xE3 g\u1EEDi tr\u01B0\u1EDBc \u0111\xF3\u2026", err: "" });
        lbmPoll(job.keys, 0);
      }
    }).catch(() => setLbmInfo({ lastSaved: null, job: null }));
  }, [tab, data]);
  async function lbmStart() {
    if (timer.current) clearTimeout(timer.current);
    setLbm({ phase: "running", keys: null, states: null, preview: null, msg: "\u0110ang g\u1EEDi y\xEAu c\u1EA7u cho LabelMaster\u2026", err: "" });
    try {
      const j = await lbmCall({ action: "start" });
      setLbm((x) => ({ ...x, keys: j.keys, msg: "\u0110\xE3 g\u1EEDi, m\u1ED7i b\xE1o c\xE1o c\u1EA7n 2\u201310 ph\xFAt." }));
      timer.current = setTimeout(() => lbmPoll(j.keys, 0), 8e3);
    } catch (e) {
      setLbm({ phase: "idle", keys: null, states: null, preview: null, msg: "", err: e.message });
    }
  }
  async function lbmSave() {
    if (!lbm.keys) return;
    const n = ["Stream", "Short"].reduce((a, ct) => a + (lbm.preview?.[ct]?.matched?.length || 0), 0);
    if (!window.confirm(`L\u01B0u ${n} d\xF2ng s\u1ED1 stream c\u1EE7a n\u0103m ${year} v\xE0o app?
Ch\u1EC9 ghi b\u1EA3ng s\u1ED1 stream; kh\xF4ng \u0111\u1ED5i g\xEC tr\xEAn LabelMaster hay tr\xEAn s\u1EA3n ph\u1EA9m.`)) return;
    setLbm((x) => ({ ...x, phase: "saving", err: "" }));
    try {
      const j = await lbmCall({ action: "save", keys: lbm.keys });
      setLbm((x) => ({ ...x, phase: "done", msg: `\u0110\xE3 l\u01B0u ${j.saved} d\xF2ng.` }));
      load();
    } catch (e) {
      setLbm((x) => ({ ...x, phase: "preview", err: e.message }));
    }
  }
  const load = useCallback(async () => {
    setBusy(true);
    setErr("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/year-end", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ year }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
      setData(j);
      setCacheInfo(j._cache?.saved ? { at: j.generatedAt, by: j._cache.by } : { at: j.generatedAt, by: "", unsaved: true });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }, [year]);
  useEffect(() => {
    let dead = false;
    setCacheLoaded(false);
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(`/api/year-end?year=${year}`, { headers: { Authorization: `Bearer ${session?.access_token || ""}` }, cache: "no-store" });
        const j = await res.json().catch(() => ({}));
        if (dead) return;
        if (res.ok && j.cached?.data) {
          setData(j.cached.data);
          setCacheInfo({ at: j.cached.generatedAt, by: j.cached.by });
        } else {
          setData(null);
          setCacheInfo(null);
        }
      } catch {
      }
      if (!dead) setCacheLoaded(true);
    })();
    return () => {
      dead = true;
    };
  }, [year]);
  async function exportXlsx() {
    if (!data) return;
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    for (const s of yearEndSheets(data)) {
      const ws = XLSX.utils.aoa_to_sheet(s.rows);
      const w = [];
      for (const r of s.rows) r.forEach((c, i) => {
        w[i] = Math.max(w[i] || 8, Math.min(48, String(c ?? "").length + 2));
      });
      ws["!cols"] = w.map((wch) => ({ wch }));
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    }
    XLSX.writeFile(wb, `VIEENT_ON_RECORD_${data.year}.xlsx`);
  }
  const o = data?.overview;
  const ageH = cacheInfo?.at ? (nowMs - new Date(cacheInfo.at).getTime()) / 36e5 : null;
  const stale = cacheLoaded && !busy && (!data || ageH == null || ageH > 4);
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 1100, margin: "0 auto", padding: "16px 16px 40px" } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 4px" } }, "Year-end report"), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 13, marginBottom: 14 } }, "T\u1ED5ng k\u1EBFt n\u0103m (VIEENT ON RECORD). M\u1ECDi s\u1ED1 li\u1EC7u l\u1EA5y t\u1EEB database c\u1EE7a app; b\u1EA5m t\u1EA1o \u0111\u1EC3 t\xEDnh l\u1EA1i, r\u1ED3i xu\u1EA5t Excel. S\u1ED1 do app ch\u01B0a l\u01B0u (Subs, Followers, s\u1EF1 ki\u1EC7n, Rising Star) \u0111\u1EC3 tr\u1ED1ng cho team nh\u1EADp."), /* @__PURE__ */ React.createElement("div", { style: { ...card, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("label", { style: { fontSize: 13 } }, "N\u0103m ", /* @__PURE__ */ React.createElement("input", { type: "number", value: year, onChange: (e) => setYear(Number(e.target.value) || year), style: { width: 90, marginLeft: 6, padding: 6, borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit" } })), /* @__PURE__ */ React.createElement("style", null, "@keyframes yePulse{0%,100%{box-shadow:0 0 0 0 rgba(255,122,26,0)}50%{box-shadow:0 0 0 7px rgba(255,122,26,.35)}}@media (prefers-reduced-motion: reduce){.ye-blink{animation:none!important;outline:3px solid #ffb673}}"), /* @__PURE__ */ React.createElement("button", { className: stale ? "ye-blink" : void 0, style: { ...btn, ...stale ? { animation: "yePulse 1.2s ease-in-out infinite" } : null }, onClick: load, disabled: busy }, busy ? "\u0110ang t\xEDnh\u2026" : data ? "T\xEDnh l\u1EA1i" : "T\u1EA1o b\xE1o c\xE1o"), /* @__PURE__ */ React.createElement("button", { style: { ...btn, background: data ? "#1f9d55" : "#888" }, onClick: exportXlsx, disabled: !data }, "Xu\u1EA5t Excel"), data && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, "T\u1EA1o l\xFAc ", data.generatedAt.slice(0, 16).replace("T", " "), " UTC", cacheInfo?.by ? ` \xB7 b\u1EDFi ${cacheInfo.by}` : "", cacheInfo?.unsaved ? " \xB7 ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c cho ng\u01B0\u1EDDi kh\xE1c (ch\u1EA1y SQL Round 892)" : ""), stale && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#c2570c" } }, data ? `S\u1ED1 li\u1EC7u \u0111\xE3 ${ageH != null ? Math.floor(ageH) : "?"} gi\u1EDD ch\u01B0a t\xEDnh l\u1EA1i (qu\xE1 4 gi\u1EDD) \u2014 n\xEAn b\u1EA5m "T\xEDnh l\u1EA1i".` : 'Ch\u01B0a c\xF3 b\xE1o c\xE1o \u0111\xE3 l\u01B0u \u2014 b\u1EA5m "T\u1EA1o b\xE1o c\xE1o".')), err && /* @__PURE__ */ React.createElement("div", { style: { ...card, borderColor: "#d33", color: "#d33" } }, err), data?.notes?.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { ...card, borderColor: "#e0a100" } }, /* @__PURE__ */ React.createElement("b", null, "C\u1EA3nh b\xE1o:"), data.notes.map((n, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 12 } }, n))), data && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, TABS.map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, style: tabBtn(tab === k), onClick: () => setTab(k) }, l))), tab === "overview" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Table, { head: ["Ch\u1EC9 s\u1ED1", "Gi\xE1 tr\u1ECB", "Ghi ch\xFA"], rows: [
    ["T\u1ED5ng d\u1EF1 \xE1n", o.total, `Single ${o.single} \xB7 EP ${o.ep} \xB7 Album ${o.album}`],
    ["Ngh\u1EC7 s\u0129", o.artistsTotal, `C\u0169 ${o.artistsOld} \xB7 M\u1EDBi ${o.artistsNew}`],
    ["B\xE0i tr\xEAn b\u1EA3ng x\u1EBFp h\u1EA1ng", o.chartTracks, "Milestone"],
    ["S\u1EA3n ph\u1EA9m c\xF3 playlist", o.playlistReleases, `${o.playlistMentions} l\u01B0\u1EE3t`],
    ["S\u1EA3n ph\u1EA9m c\xF3 banner / v\u1ECB tr\xED", o.placeReleases, ""],
    ["TikTok views", shortCount(o.tiktokViews), `${shortCount(o.tiktokCreations)} creations`],
    ["Spotify streams", shortCount(o.spotifyStreams), ""],
    ["YouTube views", shortCount(o.youtubeViews), ""]
  ] }), /* @__PURE__ */ React.createElement(Table, { head: ["Nh\xF3m th\u1EC3 lo\u1EA1i", "D\u1EF1 \xE1n", "%"], rows: o.groups.map((g) => [g.k, g.count, g.pct + "%"]) }), /* @__PURE__ */ React.createElement(Table, { head: ["Th\xE1ng", "D\u1EF1 \xE1n"], rows: o.byMonth.map((m) => [m.m, m.count]) })), tab === "music" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Table, { head: ["Th\u1EC3 lo\u1EA1i", "D\u1EF1 \xE1n", "%"], rows: o.genres.map((g) => [g.k, g.count, g.pct + "%"]) }), /* @__PURE__ */ React.createElement(Table, { head: ["EP / Album", "Lo\u1EA1i", "Ngh\u1EC7 s\u0129", "Ng\xE0y", "Th\u1EC3 lo\u1EA1i"], rows: data.music.eps.map((e) => [e.title, e.type, e.artist, e.date, e.genre]) }), /* @__PURE__ */ React.createElement(Table, { head: ["B\u1EA3ng x\u1EBFp h\u1EA1ng", "S\u1ED1 b\xE0i", "H\u1EA1ng 1", "H\u1EA1ng cao nh\u1EA5t", "B\xE0i"], rows: data.charts.map((c) => [c.chart, c.tracks, c.no1, c.bestRank, c.bestTrack]) })), tab === "artist" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Table, { head: ["#", "Ngh\u1EC7 s\u0129", "D\u1EF1 \xE1n", "C\u0169 / M\u1EDBi", "Spotify streams (nh\u1EADp tay)", "Streams LBM", "Monthly listeners"], rows: data.artist.top.map((a) => [a.n, a.name, a.releases, a.isNew ? "M\u1EDBi" : "C\u0169", a.spotifyStreams ? shortCount(a.spotifyStreams) : "", a.lbmStreams != null ? shortCount(a.lbmStreams) : "", a.monthlyListeners != null ? Number(a.monthlyListeners).toLocaleString("en-US") : ""]) })), tab === "moment" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h4", { style: { margin: "0 0 6px" } }, "TikTok \u2014 ", shortCount(data.moment.tiktok.total), " views"), /* @__PURE__ */ React.createElement(Table, { head: ["Ng\u01B0\u1EE1ng", "S\u1ED1 b\xE0i", "%"], rows: data.moment.tiktok.thresholds.map((t) => [t.label, t.count, t.pct + "%"]) }), /* @__PURE__ */ React.createElement(Table, { head: ["#", "B\xE0i", "Ngh\u1EC7 s\u0129", "Views", "Creations", "H\u1EA1ng chart"], rows: data.moment.tiktok.rows.slice(0, 20).map((r) => [r.n, r.title, r.artist, shortCount(r.views), r.creations ? shortCount(r.creations) : "", r.chart]) }), /* @__PURE__ */ React.createElement("h4", { style: { margin: "10px 0 6px" } }, "YouTube \u2014 ", shortCount(data.moment.youtube.total), " views"), /* @__PURE__ */ React.createElement(Table, { head: ["Ng\u01B0\u1EE1ng", "S\u1ED1 b\xE0i", "%"], rows: data.moment.youtube.thresholds.map((t) => [t.label, t.count, t.pct + "%"]) }), /* @__PURE__ */ React.createElement(Table, { head: ["#", "B\xE0i", "Ngh\u1EC7 s\u0129", "Views", "H\u1EA1ng chart"], rows: data.moment.youtube.rows.slice(0, 20).map((r) => [r.n, r.title, r.artist, shortCount(r.views), r.chart]) })), tab === "project" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Table, { head: ["Lo\u1EA1i d\u1EF1 \xE1n", "D\u1EF1 \xE1n", "%"], rows: o.projectTypes.map((g) => [g.k, g.count, g.pct + "%"]) }), /* @__PURE__ */ React.createElement("h4", { style: { margin: "10px 0 6px" } }, "Remarkable achievement"), /* @__PURE__ */ React.createElement(Table, { head: ["#", "B\xE0i", "Ngh\u1EC7 s\u0129", "Spotify", "TikTok", "YouTube", "Playlist", "H\u1EA1ng chart"], rows: data.achievements.slice(0, 20).map((a, i) => [i + 1, a.title, a.artist, a.spotify ? shortCount(a.spotify) : "", a.tiktok ? shortCount(a.tiktok) : "", a.youtube ? shortCount(a.youtube) : "", a.playlists || "", a.bestRank]) })), tab === "months" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 } }, data.months.map((m) => /* @__PURE__ */ React.createElement("button", { key: m.m, style: tabBtn(month === m.m), onClick: () => setMonth(m.m) }, m.m, " (", m.rows.length, ")"))), /* @__PURE__ */ React.createElement(Table, { head: ["DID", "Lo\u1EA1i d\u1EF1 \xE1n", "Label", "D\u1EF1 \xE1n", "Ngh\u1EC7 s\u0129", "Feature", "Th\u1EC3 lo\u1EA1i", "Ng\xE0y"], rows: (data.months[month - 1]?.rows || []).map((r) => [r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[10]]) })), tab === "data" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h4", { style: { margin: "0 0 6px" } }, "Stream t\u1EEB LabelMaster (top 100 m\u1ED7i lo\u1EA1i, n\u0103m ", data.year, ")"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 8 } }, "D\xF9ng k\u1EBFt n\u1ED1i LabelMaster c\u1EE7a ch\xEDnh b\u1EA1n. Ch\u1EC9 \u0111\u1ECDc b\xE1o c\xE1o, r\u1ED3i gh\xE9p v\u1EDBi s\u1EA3n ph\u1EA9m b\u1EB1ng m\xE3 LBM, UPC, ho\u1EB7c t\xEAn b\xE0i + ngh\u1EC7 s\u0129. B\u1EA1n xem tr\u01B0\u1EDBc, b\u1EA5m L\u01B0u m\u1EDBi ghi v\xE0o app.", data.lbm?.fetchedAt ? ` \u0110ang d\xF9ng s\u1ED1 \u0111\xE3 l\u01B0u l\xFAc ${String(data.lbm.fetchedAt).slice(0, 16).replace("T", " ")} UTC (${data.lbm.releases} s\u1EA3n ph\u1EA9m), kh\xF4ng c\u1EA7n ch\u1EDD; b\u1EA5m l\u1EA5y l\u1EA1i ch\u1EC9 khi mu\u1ED1n l\xE0m m\u1EDBi.` : " Ch\u01B0a l\u01B0u l\u1EA7n n\xE0o."), !isDev && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, marginBottom: 8 } }, "Ch\u1EC9 t\xE0i kho\u1EA3n dev m\u1EDBi l\u1EA5y \u0111\u01B0\u1EE3c s\u1ED1 stream m\u1EDBi t\u1EEB LabelMaster; b\u1EA1n v\u1EABn xem \u0111\u01B0\u1EE3c s\u1ED1 \u0111\xE3 l\u01B0u."), isDev && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("button", { style: btn, onClick: lbmStart, disabled: lbm.phase === "running" || lbm.phase === "saving" }, lbm.phase === "running" ? "\u0110ang ch\u1EA1y\u2026" : data.lbm?.fetchedAt ? "L\xE0m m\u1EDBi s\u1ED1 stream t\u1EEB LabelMaster" : "L\u1EA5y top stream t\u1EEB LabelMaster"), lbm.phase === "preview" && /* @__PURE__ */ React.createElement("button", { style: { ...btn, background: "#1f9d55" }, onClick: lbmSave }, "L\u01B0u v\xE0o app"), lbm.msg && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12 } }, lbm.msg)), lbm.err && /* @__PURE__ */ React.createElement("div", { style: { color: "#d33", fontSize: 13, marginBottom: 8 } }, lbm.err), lbm.states && lbm.phase === "running" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, marginBottom: 8 } }, "Stream: ", lbm.states.Stream, " \xB7 Short: ", lbm.states.Short), lbm.preview && ["Stream", "Short"].map((ct) => /* @__PURE__ */ React.createElement("div", { key: ct, style: { marginBottom: 10 } }, /* @__PURE__ */ React.createElement("b", null, ct), ": ", lbm.preview[ct].total, " d\xF2ng, gh\xE9p \u0111\u01B0\u1EE3c ", lbm.preview[ct].matched.length, ", ch\u01B0a gh\xE9p ", lbm.preview[ct].unmatchedCount ?? lbm.preview[ct].unmatched.length, /* @__PURE__ */ React.createElement(Table, { head: ["#", "S\u1EA3n ph\u1EA9m trong app", "Ngh\u1EC7 s\u0129", "Streams", "Gh\xE9p b\u1EB1ng"], rows: lbm.preview[ct].matched.slice(0, 15).map((m) => [m.rank, m.release.title, m.release.main_artist, fmt(m.streams), m.how]) }), lbm.preview[ct].unmatched.length > 0 && /* @__PURE__ */ React.createElement("details", null, /* @__PURE__ */ React.createElement("summary", { style: { fontSize: 12, cursor: "pointer" } }, "Ch\u01B0a gh\xE9p (", lbm.preview[ct].unmatched.length, " \u0111\u1EA7u ti\xEAn, c\xF3 th\u1EC3 l\xE0 s\u1EA3n ph\u1EA9m kh\xF4ng c\xF3 trong app ho\u1EB7c ph\xE1t h\xE0nh n\u0103m kh\xE1c)"), /* @__PURE__ */ React.createElement(Table, { head: ["#", "T\xEAn tr\xEAn LBM", "Ngh\u1EC7 s\u0129", "Streams"], rows: lbm.preview[ct].unmatched.map((u) => [u.rank, u.title, u.artist, fmt(u.streams)]) })))), /* @__PURE__ */ React.createElement("h4", { style: { margin: "14px 0 6px" } }, "D\u1EEF li\u1EC7u c\xF2n thi\u1EBFu (", data.quality.withGaps, "/", data.quality.checked, " s\u1EA3n ph\u1EA9m \u0111\xE3 ph\xE1t h\xE0nh trong n\u0103m)"), /* @__PURE__ */ React.createElement(Table, { head: ["Tr\u01B0\u1EDDng", "Thi\u1EBFu"], rows: data.quality.perField.map((f) => [f.k, f.missing]) }), /* @__PURE__ */ React.createElement(Table, { head: ["DID", "B\xE0i", "Ngh\u1EC7 s\u0129", "Ng\xE0y", "\u0110ang thi\u1EBFu"], rows: data.quality.rows.slice(0, 40).map((r) => [r.did, r.title, r.artist, r.date, r.missing.join(", ")]) }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, 'Ch\u1EC9 hi\u1EC7n 40 s\u1EA3n ph\u1EA9m thi\u1EBFu nhi\u1EC1u nh\u1EA5t (b\u1EA3ng \u0111\u1EA7y \u0111\u1EE7 n\u1EB1m \u1EDF sheet "D\u1EEE LI\u1EC6U THI\u1EBEU" khi xu\u1EA5t Excel). Credits thi\u1EBFu c\u1EE7a s\u1EA3n ph\u1EA9m m\u1EDBi th\u01B0\u1EDDng do s\u1EA3n ph\u1EA9m ch\u01B0a l\xEAn LabelMaster; ch\u1EA1y l\u1EA1i backfill credits sau khi LBM c\xF3 d\u1EEF li\u1EC7u.')), tab === "visual" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(YearWheel, { title: "B\xE1nh xe 12 th\xE1ng (s\u1ED1 d\u1EF1 \xE1n m\u1ED7i th\xE1ng)", byMonth: o.byMonth }), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "6px 24px" } }, /* @__PURE__ */ React.createElement(Donut, { title: "Nh\xF3m th\u1EC3 lo\u1EA1i", unit: "d\u1EF1 \xE1n", rows: o.groups.map((g) => ({ k: g.k, v: g.count })) }), /* @__PURE__ */ React.createElement(Donut, { title: "\u0110\u1ECBnh d\u1EA1ng", unit: "d\u1EF1 \xE1n", rows: [{ k: "Single", v: o.single }, { k: "EP", v: o.ep }, { k: "Album", v: o.album }] }), /* @__PURE__ */ React.createElement(Donut, { title: "Ngh\u1EC7 s\u0129 c\u0169 / m\u1EDBi", unit: "ngh\u1EC7 s\u0129", rows: [{ k: "\u0110\xE3 ph\xE1t h\xE0nh tr\u01B0\u1EDBc \u0111\xF3", v: o.artistsOld }, { k: "M\u1EDBi", v: o.artistsNew }] }), /* @__PURE__ */ React.createElement(Donut, { title: "Label", unit: "d\u1EF1 \xE1n", rows: (o.labels || []).map((g) => ({ k: g.k, v: g.count })) }), data.lbm?.stream?.rows?.length > 0 && /* @__PURE__ */ React.createElement(Donut, { title: "Top 5 s\u1EA3n ph\u1EA9m theo Stream so v\u1EDBi ph\u1EA7n c\xF2n l\u1EA1i (LabelMaster)", unit: "streams", note: "Ch\u1EC9 g\u1ED3m c\xE1c s\u1EA3n ph\u1EA9m \u0111\xE3 l\u1EA5y s\u1ED1 \u1EDF tab D\u1EEF li\u1EC7u.", rows: [...data.lbm.stream.rows.slice(0, 5).map((r) => ({ k: `${r.title} \xB7 ${r.artist}`, v: r.streams })), { k: "Ph\u1EA7n c\xF2n l\u1EA1i", v: Math.max(0, (data.lbm.stream.total || 0) - data.lbm.stream.rows.slice(0, 5).reduce((t, r) => t + r.streams, 0)), other: true }] })), /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 10, padding: 12, margin: "6px 0 18px" } }, /* @__PURE__ */ React.createElement("h4", { style: { margin: "0 0 4px" } }, "G\u1EE3i \xFD quy\u1EBFt \u0111\u1ECBnh t\u1EEB c\xE1c con s\u1ED1"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 8 } }, 'S\u1ED1 li\u1EC7u t\u1EF1 t\xEDnh t\u1EEB b\xE1o c\xE1o hi\u1EC7n t\u1EA1i; ph\u1EA7n "N\xEAn c\xE2n nh\u1EAFc" ch\u1EC9 l\xE0 g\u1EE3i \xFD cho cu\u1ED9c h\u1ECDp, kh\xF4ng ph\u1EA3i k\u1EBFt lu\u1EADn.'), yearEndInsights(data).map((x, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { padding: "8px 0", borderTop: i ? "1px solid var(--border)" : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 13.5 } }, x.title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, margin: "2px 0" } }, x.fact), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "var(--text-dim, var(--text-faint))" } }, /* @__PURE__ */ React.createElement("b", null, "N\xEAn c\xE2n nh\u1EAFc:"), " ", x.decision)))), /* @__PURE__ */ React.createElement(Bars, { title: "S\u1ED1 d\u1EF1 \xE1n theo th\xE1ng", rows: o.byMonth.map((m) => ({ k: `Th\xE1ng ${m.m}`, v: m.count })) }), /* @__PURE__ */ React.createElement(Bars, { title: "Nh\xF3m th\u1EC3 lo\u1EA1i", rows: o.groups.map((g) => ({ k: g.k, v: g.count, label: `${g.count} (${g.pct}%)` })) }), /* @__PURE__ */ React.createElement(Bars, { title: "Top 10 ngh\u1EC7 s\u0129 theo s\u1ED1 d\u1EF1 \xE1n", rows: [...data.artist.top].sort((a, b) => b.releases - a.releases).slice(0, 10).map((a) => ({ k: a.name, v: a.releases })) }), data.lbm?.stream?.rows?.length > 0 && /* @__PURE__ */ React.createElement(Bars, { title: "Top 10 s\u1EA3n ph\u1EA9m theo Stream (LabelMaster)", rows: data.lbm.stream.rows.slice(0, 10).map((r) => ({ k: `${r.title} \xB7 ${r.artist}`, v: r.streams, label: shortCount(r.streams) })) }), data.lbm?.short?.rows?.length > 0 && /* @__PURE__ */ React.createElement(Bars, { title: "Top 10 s\u1EA3n ph\u1EA9m theo Short (LabelMaster)", rows: data.lbm.short.rows.slice(0, 10).map((r) => ({ k: `${r.title} \xB7 ${r.artist}`, v: r.streams, label: shortCount(r.streams) })) }), !data.lbm?.stream?.rows?.length && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, 'Ch\u01B0a c\xF3 s\u1ED1 stream LabelMaster: v\xE0o tab "D\u1EEF li\u1EC7u" \u0111\u1EC3 l\u1EA5y, r\u1ED3i quay l\u1EA1i \u0111\xE2y.')), tab === "card" && (() => {
    const a = data.artist.top[cardArtist] || data.artist.top[0];
    if (!a) return /* @__PURE__ */ React.createElement("div", { style: card }, "Ch\u01B0a c\xF3 ngh\u1EC7 s\u0129.");
    const nm = String(a.name || "").toLowerCase();
    const songs = data.months.flatMap((m) => m.rows).filter((r) => String(r[5] || "").toLowerCase().includes(nm)).sort((x, y) => String(x[10]).localeCompare(String(y[10])));
    const lbmRows = [...data.lbm?.stream?.rows || [], ...data.lbm?.short?.rows || []].filter((r) => String(r.artist || "").toLowerCase().includes(nm));
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("style", null, "@media print { body * { visibility: hidden; } .yec-print, .yec-print * { visibility: visible; } .yec-print { position: absolute; left: 0; top: 0; width: 100%; border: none !important; } }"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("select", { value: cardArtist, onChange: (e) => setCardArtist(Number(e.target.value)), style: { padding: 6, borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit", maxWidth: 260 } }, data.artist.top.map((x, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i }, x.n, ". ", x.name))), /* @__PURE__ */ React.createElement("button", { style: btn, onClick: () => window.print() }, "In / L\u01B0u PDF"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, 'Ch\u1ECDn ngh\u1EC7 s\u0129 r\u1ED3i In; trong h\u1ED9p tho\u1EA1i in ch\u1ECDn "L\u01B0u d\u01B0\u1EDBi d\u1EA1ng PDF" \u0111\u1EC3 g\u1EEDi l\u1EA1i cho ngh\u1EC7 s\u0129.')), /* @__PURE__ */ React.createElement("div", { className: "yec-print", style: { ...card, maxWidth: 760, background: "#fff", color: "#111" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, letterSpacing: 2, color: ORANGE, fontWeight: 800 } }, "VIEENT ON RECORD ", data.year), /* @__PURE__ */ React.createElement("h2", { style: { margin: "4px 0 2px", fontSize: 28 } }, a.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#555", marginBottom: 12 } }, a.isNew ? "Ngh\u1EC7 s\u0129 m\u1EDBi c\u1EE7a VIEENT trong n\u0103m" : "Ngh\u1EC7 s\u0129 \u0111\u1ED3ng h\xE0nh c\xF9ng VIEENT"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 22, flexWrap: "wrap", marginBottom: 14 } }, [["D\u1EF1 \xE1n trong n\u0103m", a.releases], ["Streams LabelMaster", a.lbmStreams ? shortCount(a.lbmStreams) : a.lbmReleaseStreams ? shortCount(a.lbmReleaseStreams) : ""], ["Spotify monthly listeners", a.monthlyListeners ? fmt(a.monthlyListeners) : ""]].filter(([, v]) => v !== "" && v != null).map(([k, v]) => /* @__PURE__ */ React.createElement("div", { key: k }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 26, fontWeight: 800 } }, v), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#555" } }, k)))), songs.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "6px 0" } }, "C\xE1c d\u1EF1 \xE1n ph\xE1t h\xE0nh"), songs.map((r, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 13, padding: "3px 0", borderBottom: "1px solid #eee" } }, r[10], " \xB7 ", r[4], " ", /* @__PURE__ */ React.createElement("span", { style: { color: "#777" } }, "(", r[2], ")")))), lbmRows.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "12px 0 6px" } }, "S\u1ED1 nghe n\u1ED5i b\u1EADt (LabelMaster, n\u1EB1m trong top)"), lbmRows.slice(0, 8).map((r, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 13, padding: "3px 0", borderBottom: "1px solid #eee" } }, r.title, " \xB7 ", shortCount(r.streams))))));
  })(), /* @__PURE__ */ React.createElement("div", { style: { ...card, fontSize: 12 } }, /* @__PURE__ */ React.createElement("b", null, "C\u1EA7n nh\u1EADp tay:"), data.manual.map((t, i) => /* @__PURE__ */ React.createElement("div", { key: i }, "\u2022 ", t))))));
}
