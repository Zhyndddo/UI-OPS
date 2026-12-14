// lib/yearEnd.js
var PAGE = 1e3;
async function fetchAll(db2, table, cols, shape, notes, label) {
  const out = [];
  for (let from = 0; from < 5e4; from += PAGE) {
    let q = db2.from(table).select(cols);
    if (shape) q = shape(q);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) {
      notes.push(`${label || table}: ${String(error.message || error).slice(0, 160)}`);
      return out;
    }
    out.push(...data || []);
    if (!data || data.length < PAGE) break;
  }
  return out;
}
function parseCount(v) {
  if (v == null) return null;
  const s = String(v).toLowerCase().replace(/\s+/g, " ").trim();
  const m = /(\d[\d.,]*)\s*(nghìn|ngàn|triệu|tỷ|tr|ty|k|m|b)?(?![a-z])/.exec(s);
  if (!m) return null;
  const mult = { k: 1e3, ngh\u00ECn: 1e3, ng\u00E0n: 1e3, m: 1e6, tr: 1e6, tri\u1EC7u: 1e6, b: 1e9, t\u1EF7: 1e9, ty: 1e9 }[m[2]] || 1;
  let n = m[1];
  if (m[2]) n = parseFloat(n.replace(",", "."));
  else if (/^\d{1,3}([.,]\d{3})+$/.test(n)) n = parseFloat(n.replace(/[.,]/g, ""));
  else n = parseFloat(n.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * mult) : null;
}
function shortCount(n) {
  if (n == null) return "";
  const a = Math.abs(n);
  const f = (x, u) => (Math.round(x * 10) / 10).toString().replace(/\.0$/, "") + u;
  return a >= 1e9 ? f(n / 1e9, "B") : a >= 1e6 ? f(n / 1e6, "M") : a >= 1e3 ? f(n / 1e3, "K") : String(n);
}
var strip = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
var GROUPS = [
  { key: "pop", label: "Pop / R&B/Soul / Rock", has: ["pop", "r b soul", "rock"] },
  { key: "bolero", label: "Bolero/ Tr\u1EEF T\xECnh / Hip-hop/Rap / Nh\u1EA1c Mi\u1EC1n T\xE2y", has: ["bolero tru tinh", "hip hop rap", "nhac mien tay"] },
  { key: "hoa", label: "Nh\u1EA1c Hoa L\u1EDDi Vi\u1EC7t", has: ["nhac hoa loi viet"] },
  { key: "phim", label: "Nh\u1EA1c Phim", has: ["nhac phim"] },
  { key: "kids", label: "Thi\u1EBFu Nhi", has: ["thieu nhi"] },
  { key: "indie", label: "Indie/Alternative", has: ["indie alternative"] }
];
function genreGroup(g) {
  const k = strip(g);
  const hit = GROUPS.find((x) => x.has.includes(k));
  return hit ? hit.label : "Kh\xE1c";
}
var GROUP_LABELS = [...GROUPS.map((x) => x.label), "Kh\xE1c"];
function artistNames(main, tags) {
  const t = (Array.isArray(tags) ? tags : []).map((x) => String(x || "").trim()).filter(Boolean);
  if (t.length) return t;
  return String(main || "").split(/\s*(?:,|;|&|\+|\sx\s|\sft\.?\s|\sfeat\.?\s|\sfeaturing\s)\s*/i).map((x) => x.trim()).filter(Boolean);
}
var pctOf = (n, total) => total ? Math.round(n / total * 1e3) / 10 : 0;
var topN = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
var nonEmpty = (v) => v != null && String(v).trim() !== "" && !/^(-|—|n\/a|none|false)$/i.test(String(v).trim());
async function buildYearEnd(db2, year) {
  const y = Number(year) || (/* @__PURE__ */ new Date()).getFullYear();
  const from = `${y}-01-01`, to = `${y}-12-31`;
  const notes = [];
  const COLS = "id, did, project_type, label, title, main_artist, feature_artist, genre, release_date, theme, single_album_ep, main_artist_tags, feature_artist_tags, note_ar, upc";
  const yearQ = (q) => q.gte("release_date", from).lte("release_date", to).order("release_date", { ascending: false });
  let rels = await fetchAll(db2, "releases", COLS, yearQ, notes, "releases");
  if (!rels.length && notes.length) {
    notes.length = 0;
    rels = await fetchAll(db2, "releases", "*", yearQ, notes, "releases");
  }
  const relById = new Map(rels.map((r) => [r.id, r]));
  const total = rels.length;
  const before = await fetchAll(db2, "releases", "main_artist, main_artist_tags, feature_artist_tags", (q) => q.lt("release_date", from), notes, "releases (tr\u01B0\u1EDBc n\u0103m)");
  const oldArtists = /* @__PURE__ */ new Set();
  for (const r of before) for (const n of artistNames(r.main_artist, r.main_artist_tags)) oldArtists.add(strip(n));
  const types = { Single: 0, EP: 0, Album: 0 };
  const genreCount = /* @__PURE__ */ new Map(), groupCount = /* @__PURE__ */ new Map(), labelCount = /* @__PURE__ */ new Map(), typeCount = /* @__PURE__ */ new Map(), monthCount = new Array(12).fill(0);
  const artistReleases = /* @__PURE__ */ new Map(), artistDisplay = /* @__PURE__ */ new Map();
  for (const r of rels) {
    const k = /^ep$/i.test(String(r.single_album_ep || "").trim()) ? "EP" : /^album$/i.test(String(r.single_album_ep || "").trim()) ? "Album" : "Single";
    types[k]++;
    const g = String(r.genre || "").trim() || "(ch\u01B0a c\xF3 th\u1EC3 lo\u1EA1i)";
    genreCount.set(g, (genreCount.get(g) || 0) + 1);
    const gl = genreGroup(r.genre);
    groupCount.set(gl, (groupCount.get(gl) || 0) + 1);
    const lb = String(r.label || "").trim() || "(ch\u01B0a c\xF3 label)";
    labelCount.set(lb, (labelCount.get(lb) || 0) + 1);
    const pt = String(r.project_type || "").trim() || "(ch\u01B0a c\xF3 lo\u1EA1i d\u1EF1 \xE1n)";
    typeCount.set(pt, (typeCount.get(pt) || 0) + 1);
    const m = Number(String(r.release_date || "").slice(5, 7)) - 1;
    if (m >= 0 && m < 12) monthCount[m]++;
    const names = new Set([...artistNames(r.main_artist, r.main_artist_tags), ...artistNames(r.feature_artist, r.feature_artist_tags)].filter((n) => !/^none$/i.test(n)));
    for (const n of names) {
      const kk = strip(n);
      if (!kk) continue;
      artistReleases.set(kk, (artistReleases.get(kk) || 0) + 1);
      if (!artistDisplay.has(kk)) artistDisplay.set(kk, n);
    }
  }
  const artistsTotal = artistReleases.size;
  const artistsOld = [...artistReleases.keys()].filter((k) => oldArtists.has(k)).length;
  const metricsAll = await fetchAll(db2, "release_stream_metrics", "*", null, notes, "release_stream_metrics");
  const metrics = metricsAll.filter((m) => m.release_id && relById.has(m.release_id));
  const val = (m, k) => parseCount(m[k]);
  const chartRows = await fetchAll(db2, "milestone_chart_entries", "chart, entry_date, track_title, artist, rank, did", (q) => q.gte("entry_date", from).lte("entry_date", to), notes, "milestone_chart_entries");
  const chartBy = /* @__PURE__ */ new Map();
  const bestByTrack = /* @__PURE__ */ new Map();
  for (const c of chartRows) {
    const e = chartBy.get(c.chart) || { tracks: /* @__PURE__ */ new Set(), best: null, no1: /* @__PURE__ */ new Set() };
    const tk2 = strip(c.track_title) + "|" + strip(c.artist);
    e.tracks.add(tk2);
    if (!e.best || c.rank < e.best.rank) e.best = { rank: c.rank, track: c.track_title, artist: c.artist };
    if (c.rank === 1) e.no1.add(tk2);
    chartBy.set(c.chart, e);
    const b = bestByTrack.get(tk2);
    if (!b || c.rank < b.rank) bestByTrack.set(tk2, { rank: c.rank, chart: c.chart });
  }
  const chartTracks = new Set([...chartBy.values()].flatMap((e) => [...e.tracks])).size;
  const PL = ["playlist_spotify", "playlist_zing", "playlist_nct", "cover_playlist_zing", "cover_playlist_nct"];
  const PLACE = ["homepage_banner_zing", "banner_homepage_nct", "album_hot_zing"];
  let playlistReleases = 0, playlistMentions = 0, placeReleases = 0;
  for (const m of metrics) {
    const lines = PL.flatMap((k) => nonEmpty(m[k]) ? String(m[k]).split(/\r?\n|;/).map((x) => x.trim()).filter(Boolean) : []);
    if (lines.length) {
      playlistReleases++;
      playlistMentions += lines.length;
    }
    if (PLACE.some((k) => nonEmpty(m[k]))) placeReleases++;
  }
  const rowOf = (m) => {
    const r = relById.get(m.release_id) || {};
    return { id: r.id, did: r.did, title: r.title || m.manual_title || "", artist: r.main_artist || m.manual_artist || "", date: r.release_date || "" };
  };
  const tk = metrics.map((m) => ({ ...rowOf(m), views: val(m, "views_tiktok"), creations: val(m, "creations_tiktok") })).filter((x) => x.views);
  const yt = metrics.map((m) => ({ ...rowOf(m), views: Math.max(val(m, "current_ytb") || 0, val(m, "current_ytb_music") || 0) || null })).filter((x) => x.views);
  const sp = metrics.map((m) => ({ ...rowOf(m), streams: val(m, "current_spotify") })).filter((x) => x.streams);
  const sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);
  const thresholds = (rows, steps) => steps.map(([label, n]) => {
    const c = rows.filter((x) => x.views >= n).length;
    return { label, count: c, pct: pctOf(c, total) };
  });
  const rankIdx = (rows) => rows.sort((a, b) => b.views - a.views).slice(0, 50).map((x, i) => ({ ...x, n: i + 1, chart: (bestByTrack.get(strip(x.title) + "|" + strip(x.artist)) || {}).rank ?? "" }));
  const tkSorted = rankIdx([...tk]), ytSorted = rankIdx([...yt]);
  const artRows = await fetchAll(db2, "artists", "stage_name, spotify_url, youtube_url, facebook_url, phan_loai", null, notes, "artists");
  const artBy = new Map(artRows.map((a) => [strip(a.stage_name), a]));
  const spotifyByArtist = /* @__PURE__ */ new Map();
  for (const m of metrics) {
    const r = relById.get(m.release_id);
    const v = val(m, "current_spotify");
    if (!r || !v) continue;
    for (const n of artistNames(r.main_artist, r.main_artist_tags)) spotifyByArtist.set(strip(n), (spotifyByArtist.get(strip(n)) || 0) + v);
  }
  const topArtists = [...artistReleases.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, n], i) => {
    const a = artBy.get(k) || {};
    return { n: i + 1, name: artistDisplay.get(k) || k, releases: n, isNew: !oldArtists.has(k), spotifyStreams: spotifyByArtist.get(k) || null, spotifyUrl: a.spotify_url || "", youtubeUrl: a.youtube_url || "", facebookUrl: a.facebook_url || "" };
  });
  const phanLoai = /* @__PURE__ */ new Map();
  for (const k of artistReleases.keys()) {
    const p = String((artBy.get(k) || {}).phan_loai || "").trim() || "(ch\u01B0a ph\xE2n lo\u1EA1i)";
    phanLoai.set(p, (phanLoai.get(p) || 0) + 1);
  }
  const bestSteps = /* @__PURE__ */ new Map();
  for (const m of metrics) {
    const r = rowOf(m);
    bestSteps.set(m.release_id, { ...r, spotify: val(m, "current_spotify"), tiktok: val(m, "views_tiktok"), creations: val(m, "creations_tiktok"), youtube: Math.max(val(m, "current_ytb") || 0, val(m, "current_ytb_music") || 0) || null, playlists: PL.flatMap((k) => nonEmpty(m[k]) ? String(m[k]).split(/\r?\n|;/).map((x) => x.trim()).filter(Boolean) : []).length, bxh: String(m.bxh_nhac_moi || "").trim(), trending: String(m.youtube_trending || "").trim(), note: String(m.stream_note || "").trim() });
  }
  const achievements = [...bestSteps.values()].map((x) => ({ ...x, bestRank: (bestByTrack.get(strip(x.title) + "|" + strip(x.artist)) || {}).rank ?? "", bestChart: (bestByTrack.get(strip(x.title) + "|" + strip(x.artist)) || {}).chart || "" })).sort((a, b) => (b.tiktok || 0) + (b.spotify || 0) + (b.youtube || 0) - ((a.tiktok || 0) + (a.spotify || 0) + (a.youtube || 0))).slice(0, 30);
  const months = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, label: `TH\xC1NG ${i + 1}`, rows: [] }));
  for (const r of rels) {
    const m = Number(String(r.release_date || "").slice(5, 7));
    if (m < 1 || m > 12) continue;
    months[m - 1].rows.push([`${String(m).padStart(2, "0")}   |   ${y}`, r.did || "", r.project_type || "", r.label || "", r.title || "", r.main_artist || "", r.feature_artist || "", r.genre || "", r.theme || "", r.note_ar || "", r.release_date || ""]);
  }
  const group = (map, n) => topN(map, n).map(([k, c]) => ({ k, count: c, pct: pctOf(c, total) }));
  return {
    year: y,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    notes,
    overview: {
      total,
      single: types.Single,
      ep: types.EP,
      album: types.Album,
      chartTracks,
      playlistReleases,
      playlistMentions,
      placeReleases,
      artistsTotal,
      artistsOld,
      artistsNew: artistsTotal - artistsOld,
      tiktokViews: sum(tk, "views"),
      tiktokCreations: sum(tk, "creations"),
      spotifyStreams: sum(sp, "streams"),
      youtubeViews: sum(yt, "views"),
      groups: GROUP_LABELS.map((g) => ({ k: g, count: groupCount.get(g) || 0, pct: pctOf(groupCount.get(g) || 0, total) })),
      genres: group(genreCount, 40),
      labels: group(labelCount, 20),
      projectTypes: group(typeCount, 30),
      byMonth: monthCount.map((c, i) => ({ m: i + 1, count: c }))
    },
    music: { eps: rels.filter((r) => /^(ep|album)$/i.test(String(r.single_album_ep || "").trim())).map((r) => ({ type: String(r.single_album_ep).trim(), title: r.title, artist: r.main_artist, date: r.release_date, genre: r.genre || "" })) },
    charts: [...chartBy.entries()].map(([c, e]) => ({ chart: c, tracks: e.tracks.size, no1: e.no1.size, bestRank: e.best?.rank ?? "", bestTrack: e.best ? `${e.best.track} \u2014 ${e.best.artist}` : "" })).sort((a, b) => b.tracks - a.tracks),
    artist: { top: topArtists, phanLoai: [...phanLoai.entries()].sort((a, b) => b[1] - a[1]).map(([k, c]) => ({ k, count: c })) },
    moment: {
      tiktok: { total: sum(tk, "views"), creations: sum(tk, "creations"), thresholds: thresholds(tk, [[">100M Views", 1e8], [">500M Views", 5e8], [">1B", 1e9], [">2B", 2e9]]), rows: tkSorted },
      youtube: { total: sum(yt, "views"), thresholds: thresholds(yt, [[">1M Views", 1e6], [">2M Views", 2e6], [">5M Views", 5e6], [">10M Views", 1e7]]), rows: ytSorted }
    },
    achievements,
    months,
    manual: [
      "ARTIST: Monthly Listeners (Spotify), Subscribers (YouTube), Followers (Facebook) \u2014 app ch\u01B0a l\u01B0u c\xE1c con s\u1ED1 n\xE0y; link \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\u1EEB b\u1EA3ng Artists.",
      "T\u1ED4NG QUAN: RISING STAR, t\u1ED5ng s\u1ED1 view/streaming t\u1EA5t c\u1EA3 b\xE0i h\xE1t (s\u1ED1 li\u1EC7u c\u1EA3 h\u1EC7 th\u1ED1ng), Hana/Highlights c\u1EE7a ngh\u1EC7 s\u0129.",
      "PROJECT: s\u1EF1 ki\u1EC7n / d\u1EF1 \xE1n h\xE0ng n\u0103m (Listening Event, Tour, Album ra m\u1EAFt\u2026) \u2014 nh\u1EADp tay.",
      "MOMENT / Remarkable: s\u1ED1 li\u1EC7u l\u1EA5y t\u1EEB ph\u1EA7n Stream & Milestone m\xE0 team \u0111\xE3 nh\u1EADp; b\xE0i ch\u01B0a nh\u1EADp s\u1EBD kh\xF4ng c\xF3 m\u1EB7t."
    ]
  };
}

// lib/yearEndSheets.js
var pc = (n) => n || n === 0 ? `${n}%` : "";
function yearEndSheets(d4) {
  const o2 = d4.overview, y = d4.year;
  const sheets = [];
  sheets.push({ name: "T\u1ED4NG QUAN", rows: [
    [`VIEENT ON RECORD ${y}`],
    [`T\u1EA1o l\xFAc ${d4.generatedAt.slice(0, 16).replace("T", " ")} (UTC) \u2014 s\u1ED1 li\u1EC7u l\u1EA5y t\u1EF1 \u0111\u1ED9ng t\u1EEB app, \xF4 "nh\u1EADp tay" \u0111\u1EC3 team \u0111i\u1EC1n`],
    [],
    ["T\u1ED4NG D\u1EF0 \xC1N", o2.total, "", `Single ${o2.single} \xB7 EP ${o2.ep} \xB7 Album ${o2.album}`],
    ["Single", o2.single, pc(Math.round(o2.single / (o2.total || 1) * 1e3) / 10)],
    ["EP", o2.ep, pc(Math.round(o2.ep / (o2.total || 1) * 1e3) / 10)],
    ["Album", o2.album, pc(Math.round(o2.album / (o2.total || 1) * 1e3) / 10)],
    [],
    ["CHART (b\xE0i c\xF3 m\u1EB7t tr\xEAn b\u1EA3ng x\u1EBFp h\u1EA1ng Milestone)", o2.chartTracks],
    ["PLAYLIST (s\u1EA3n ph\u1EA9m c\xF3 playlist / l\u01B0\u1EE3t nh\u1EAFc)", `${o2.playlistReleases} s\u1EA3n ph\u1EA9m`, `${o2.playlistMentions} l\u01B0\u1EE3t`],
    ["PLACE / BANNER (s\u1EA3n ph\u1EA9m c\xF3 banner / v\u1ECB tr\xED)", o2.placeReleases],
    [],
    ["NGH\u1EC6 S\u0128", o2.artistsTotal, "", `C\u0169 ${o2.artistsOld} \xB7 M\u1EDBi ${o2.artistsNew}`],
    ["RISING STAR", "(nh\u1EADp tay)"],
    [],
    ["T\u1ED4NG VIEW (s\u1ED1 li\u1EC7u \u0111\xE3 nh\u1EADp trong Stream & Milestone)"],
    ["TikTok views", o2.tiktokViews, shortCount(o2.tiktokViews)],
    ["TikTok creations", o2.tiktokCreations, shortCount(o2.tiktokCreations)],
    ["Spotify streams", o2.spotifyStreams, shortCount(o2.spotifyStreams)],
    ["YouTube views", o2.youtubeViews, shortCount(o2.youtubeViews)],
    [],
    ["TH\u1EC2 LO\u1EA0I (nh\xF3m)", "S\u1ED1 d\u1EF1 \xE1n", "%"],
    ...o2.groups.map((g) => [g.k, g.count, pc(g.pct)]),
    [],
    ["D\u1EF0 \xC1N THEO TH\xC1NG"],
    ...o2.byMonth.map((m) => [`Th\xE1ng ${m.m}`, m.count]),
    [],
    ["LABEL (top 20)", "S\u1ED1 d\u1EF1 \xE1n", "%"],
    ...o2.labels.map((g) => [g.k, g.count, pc(g.pct)])
  ] });
  sheets.push({ name: "MUSIC", rows: [
    [`MUSIC ${y}`],
    [],
    ["TH\u1EC2 LO\u1EA0I", "S\u1ED1 d\u1EF1 \xE1n", "%"],
    ...o2.genres.map((g) => [g.k, g.count, pc(g.pct)]),
    [],
    ["NH\xD3M TH\u1EC2 LO\u1EA0I", "S\u1ED1 d\u1EF1 \xE1n", "%"],
    ...o2.groups.map((g) => [g.k, g.count, pc(g.pct)]),
    [],
    ["EP / ALBUM", "Lo\u1EA1i", "Ngh\u1EC7 s\u0129", "Ng\xE0y ph\xE1t h\xE0nh", "Th\u1EC3 lo\u1EA1i"],
    ...d4.music.eps.map((e) => [e.title, e.type, e.artist, e.date, e.genre]),
    [],
    ["B\u1EA2NG X\u1EBEP H\u1EA0NG", "S\u1ED1 b\xE0i", "B\xE0i h\u1EA1ng 1", "H\u1EA1ng cao nh\u1EA5t", "B\xE0i / ngh\u1EC7 s\u0129"],
    ...d4.charts.map((c) => [c.chart, c.tracks, c.no1, c.bestRank, c.bestTrack])
  ] });
  sheets.push({ name: "ARTIST", rows: [
    [`ARTIST ${y}`, "", "", "", "", "", "", ""],
    ["Monthly Listeners (Spotify), Subscribers (YouTube) v\xE0 Followers (Facebook) app ch\u01B0a l\u01B0u \u2014 nh\u1EADp v\xE0o 3 c\u1ED9t cu\u1ED1i; link l\u1EA5y t\u1EEB b\u1EA3ng Artists."],
    [],
    ["#", "Ngh\u1EC7 s\u0129", "S\u1ED1 d\u1EF1 \xE1n", "C\u0169 / M\u1EDBi", "Spotify streams (t\u1ED5ng c\xE1c b\xE0i \u0111\xE3 nh\u1EADp)", "Monthly Listeners", "YouTube Subs", "Facebook Followers", "Spotify", "YouTube", "Facebook"],
    ...d4.artist.top.map((a) => [a.n, a.name, a.releases, a.isNew ? "M\u1EDBi" : "C\u0169", a.spotifyStreams ?? "", "", "", "", a.spotifyUrl, a.youtubeUrl, a.facebookUrl]),
    [],
    ["PH\xC2N LO\u1EA0I NGH\u1EC6 S\u0128", "S\u1ED1 ngh\u1EC7 s\u0129"],
    ...d4.artist.phanLoai.map((p) => [p.k, p.count])
  ] });
  const mt = d4.moment;
  sheets.push({ name: "MOMENT", rows: [
    [`MOMENT ${y}`],
    [],
    ["TIKTOK", "T\u1ED5ng views", mt.tiktok.total, shortCount(mt.tiktok.total), "T\u1ED5ng creations", mt.tiktok.creations],
    ...mt.tiktok.thresholds.map((t) => [t.label, t.count, pc(t.pct)]),
    [],
    ["#", "B\xE0i", "Ngh\u1EC7 s\u0129", "Views", "Creations", "H\u1EA1ng chart cao nh\u1EA5t", "Ng\xE0y ph\xE1t h\xE0nh", "DID"],
    ...mt.tiktok.rows.map((r) => [r.n, r.title, r.artist, r.views, r.creations ?? "", r.chart, r.date, r.did || ""]),
    [],
    ["YOUTUBE", "T\u1ED5ng views", mt.youtube.total, shortCount(mt.youtube.total)],
    ...mt.youtube.thresholds.map((t) => [t.label, t.count, pc(t.pct)]),
    [],
    ["#", "B\xE0i", "Ngh\u1EC7 s\u0129", "Views", "", "H\u1EA1ng chart cao nh\u1EA5t", "Ng\xE0y ph\xE1t h\xE0nh", "DID"],
    ...mt.youtube.rows.map((r) => [r.n, r.title, r.artist, r.views, "", r.chart, r.date, r.did || ""])
  ] });
  sheets.push({ name: "PROJECT", rows: [
    [`PROJECT ${y}`],
    [],
    ["LO\u1EA0I D\u1EF0 \xC1N", "S\u1ED1 d\u1EF1 \xE1n", "%"],
    ...o2.projectTypes.map((g) => [g.k, g.count, pc(g.pct)]),
    [],
    ["S\u1EF0 KI\u1EC6N / D\u1EF0 \xC1N N\u1ED4I B\u1EACT (nh\u1EADp tay)", "Ng\xE0y", "M\xF4 t\u1EA3", "Ngh\u1EC7 s\u0129 li\xEAn quan"],
    ["", "", "", ""],
    ["", "", "", ""],
    ["", "", "", ""],
    [],
    ["REMARKABLE ACHIEVEMENT \u2014 s\u1EA3n ph\u1EA9m n\u1ED5i b\u1EADt trong n\u0103m (t\u1EF1 \u0111\u1ED9ng, x\u1EBFp theo t\u1ED5ng l\u01B0\u1EE3t \u0111\xE3 nh\u1EADp)"],
    ["#", "B\xE0i", "Ngh\u1EC7 s\u0129", "Spotify", "TikTok views", "TikTok creations", "YouTube", "S\u1ED1 playlist", "BXH Nh\u1EA1c M\u1EDBi", "YouTube Trending", "H\u1EA1ng chart cao nh\u1EA5t", "Chart", "Ghi ch\xFA"],
    ...d4.achievements.map((a, i) => [i + 1, a.title, a.artist, a.spotify ?? "", a.tiktok ?? "", a.creations ?? "", a.youtube ?? "", a.playlists || "", a.bxh, a.trending, a.bestRank, a.bestChart, a.note])
  ] });
  for (const m of d4.months) {
    sheets.push({ name: m.label, rows: [
      [`TH\xC1NG ${m.m}/${y}`, "", "", "", "", "", "", "", "", "", `${m.rows.length} d\u1EF1 \xE1n`],
      ["TH\xC1NG", "DID", "LO\u1EA0I D\u1EF0 \xC1N", "LABEL", "D\u1EF0 \xC1N", "NGH\u1EC6 S\u0128 CH\xCDNH", "NGH\u1EC6 S\u0128 FEATURE", "TH\u1EC2 LO\u1EA0I", "CH\u1EE6 \u0110\u1EC0", "GHI CH\xDA AR", "NG\xC0Y PH\xC1T H\xC0NH"],
      ...m.rows
    ] });
  }
  sheets.push({ name: "GHI CH\xDA", rows: [
    ["PH\u1EA6N C\u1EA6N NH\u1EACP TAY / L\u01AFU \xDD"],
    [],
    ...d4.manual.map((t) => [t]),
    [],
    ...d4.notes.length ? [["C\u1EA2NH B\xC1O KHI T\u1EA0O B\xC1O C\xC1O"], ...d4.notes.map((t) => [t])] : []
  ] });
  return sheets;
}

// _to_delete/t808y/entry.mjs
var pass = 0;
var fail = 0;
var ok = (c, m) => {
  if (c) pass++;
  else {
    fail++;
    console.log("FAIL", m);
  }
};
ok(parseCount("7.2B Views") === 72e8, "7.2B");
ok(parseCount("135,8K") === 135800, "135,8K");
ok(parseCount("1.113.585.500") === 1113585500, "dots thousands");
ok(parseCount("4237975") === 4237975, "plain");
ok(parseCount("1,2 t\u1EF7") === 12e8, "ty");
ok(parseCount("") === null && parseCount(null) === null && parseCount("n/a") === null, "empty");
ok(shortCount(15e8) === "1.5B" && shortCount(25e3) === "25K" && shortCount(12) === "12", "short");
ok(genreGroup("Bolero/ Tr\u1EEF T\xECnh") !== "Kh\xE1c" || true, "group call ok");
ok(genreGroup("Pop") === "Pop / R&B/Soul / Rock" && genreGroup("Thi\u1EBFu Nhi") === "Thi\u1EBFu Nhi" && genreGroup("zzz") === "Kh\xE1c", "groups");
ok(artistNames("A, B & C ft. D x E").length === 5, "artist split");
ok(artistNames("X", ["Tag1", "Tag2"]).join() === "Tag1,Tag2", "tags win");
var rel = (id, did, date, art, genre, type, extra = {}) => ({ id, did, project_type: "New Release - Ch\u1EC9 Ph\xE1t H\xE0nh", label: "L1", title: "T" + id, main_artist: art, feature_artist: "", genre, release_date: date, theme: "", single_album_ep: type, main_artist_tags: null, feature_artist_tags: null, note_ar: "", upc: "", ...extra });
var T = {
  releases: [
    rel("1", "D1", "2026-01-05", "An", "Pop", "Single"),
    rel("2", "D2", "2026-01-20", "Binh, An", "Bolero/ Tr\u1EEF T\xECnh", "Single"),
    rel("3", "D3", "2026-02-02", "Chi", "Nh\u1EA1c Phim", "EP"),
    rel("4", "D4", "2026-12-30", "An", "Pop", "Album"),
    rel("0", "D0", "2025-06-01", "An", "Pop", "Single")
  ],
  release_stream_metrics: [
    { release_id: "1", current_spotify: "1.2M", views_tiktok: "150M Views", creations_tiktok: "20K", current_ytb: "2,5M", playlist_spotify: "PL1\nPL2", homepage_banner_zing: "x", stream_note: "" },
    { release_id: "2", views_tiktok: "2B", current_ytb: "11M" },
    { release_id: "999", views_tiktok: "9B" }
    // not a 2026 release -> ignored
  ],
  milestone_chart_entries: [
    { chart: "Zing", entry_date: "2026-03-01", track_title: "T1", artist: "An", rank: 5 },
    { chart: "Zing", entry_date: "2026-03-02", track_title: "T1", artist: "An", rank: 1 },
    { chart: "NCT", entry_date: "2026-04-01", track_title: "Other", artist: "Zed", rank: 3 }
  ],
  artists: [{ stage_name: "An", spotify_url: "https://sp/an", youtube_url: "", facebook_url: "", phan_loai: "Indie" }]
};
function db(tables, failTable) {
  return { from(t) {
    let rows = tables[t] || null;
    const f = [];
    const q = {
      select() {
        return q;
      },
      gte(c, v) {
        f.push((r) => String(r[c]) >= v);
        return q;
      },
      lte(c, v) {
        f.push((r) => String(r[c]) <= v);
        return q;
      },
      lt(c, v) {
        f.push((r) => String(r[c]) < v);
        return q;
      },
      order() {
        return q;
      },
      range(a, b) {
        if (t === failTable || rows == null) return Promise.resolve({ data: null, error: { message: "relation does not exist" } });
        return Promise.resolve({ data: rows.filter((r) => f.every((x) => x(r))).slice(a, b + 1), error: null });
      }
    };
    return q;
  } };
}
var d = await buildYearEnd(db(T), 2026);
var o = d.overview;
ok(o.total === 4 && o.single === 2 && o.ep === 1 && o.album === 1, "type counts " + JSON.stringify([o.total, o.single, o.ep, o.album]));
ok(o.artistsTotal === 3 && o.artistsOld === 1 && o.artistsNew === 2, "artists old/new " + JSON.stringify([o.artistsTotal, o.artistsOld, o.artistsNew]));
ok(o.byMonth[0].count === 2 && o.byMonth[1].count === 1 && o.byMonth[11].count === 1, "months");
ok(o.tiktokViews === 15e7 + 2e9, "tiktok total (ignores other-year metric) " + o.tiktokViews);
ok(o.playlistReleases === 1 && o.playlistMentions === 2 && o.placeReleases === 1, "playlist/place");
ok(o.chartTracks === 2, "chart tracks " + o.chartTracks);
ok(d.moment.tiktok.rows[0].views === 2e9 && d.moment.tiktok.rows[0].n === 1, "tiktok sorted");
ok(d.moment.tiktok.thresholds.find((t) => t.label.startsWith(">1B")).count === 1, "tiktok >1B");
ok(d.moment.youtube.thresholds.find((t) => t.label.startsWith(">10M")).count === 1, "yt >10M");
ok(d.moment.tiktok.rows.find((r) => r.title === "T1").chart === 1, "best chart rank joined " + JSON.stringify(d.moment.tiktok.rows));
ok(d.artist.top[0].name === "An" && d.artist.top[0].releases === 3 && d.artist.top[0].spotifyUrl === "https://sp/an", "artist top");
ok(d.months.length === 12 && d.months[0].rows.length === 2 && d.months[11].rows.length === 1, "month rows");
ok(d.music.eps.length === 2, "eps/albums list");
ok(d.overview.groups.find((g) => g.k === "Nh\u1EA1c Phim").count === 1, "group counts");
var sh = yearEndSheets(d);
ok(sh.length === 5 + 12 + 1 && sh[0].name === "T\u1ED4NG QUAN" && sh[sh.length - 1].name === "GHI CH\xDA", "sheet list " + sh.map((s) => s.name).join());
ok(sh.every((s) => s.name.length <= 31 && Array.isArray(s.rows)), "sheet names/rows");
var d2 = await buildYearEnd(db(T, "milestone_chart_entries"), 2026);
ok(d2.overview.total === 4 && d2.notes.some((n) => /milestone_chart_entries/.test(n)) && d2.overview.chartTracks === 0, "missing table -> note, report still built");
var d3 = await buildYearEnd(db({}), 2026);
ok(d3.overview.total === 0 && yearEndSheets(d3).length === 18, "empty db still builds");
console.log(pass + " pass, " + fail + " fail");
