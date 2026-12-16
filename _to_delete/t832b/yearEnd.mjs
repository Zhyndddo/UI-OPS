// Round 808 — year-end wrap-up report ("VIEENT ON RECORD"), built from the app's own data (server only).
// Sections follow last year's workbook: TỔNG QUAN, MUSIC, ARTIST, MOMENT, PROJECT + one sheet per month.
// Everything is best effort: a table that cannot be read becomes a note, never a failed report. Numbers the app does not hold (monthly listeners,
// followers, events, rising stars) are left for the team and listed in `manual`.

const PAGE = 1000;
async function fetchAll(db, table, cols, shape, notes, label) {
  const out = [];
  for (let from = 0; from < 50000; from += PAGE) {
    let q = db.from(table).select(cols);
    if (shape) q = shape(q);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) { notes.push(`${label || table}: ${String(error.message || error).slice(0, 160)}`); return out; }
    out.push(...(data || []));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

// "7.2B Views", "1,2 tỷ", "135,8K", "1.113.585.500", "4237975" -> number (first figure found); null when there is none
export function parseCount(v) {
  if (v == null) return null;
  const s = String(v).toLowerCase().replace(/\s+/g, " ").trim();
  const m = /(\d[\d.,]*)\s*(nghìn|ngàn|triệu|tỷ|tr|ty|k|m|b)?(?![a-z])/.exec(s);
  if (!m) return null;
  const mult = { k: 1e3, nghìn: 1e3, ngàn: 1e3, m: 1e6, tr: 1e6, triệu: 1e6, b: 1e9, tỷ: 1e9, ty: 1e9 }[m[2]] || 1;
  let n = m[1];
  if (m[2]) n = parseFloat(n.replace(",", "."));
  else if (/^\d{1,3}([.,]\d{3})+$/.test(n)) n = parseFloat(n.replace(/[.,]/g, ""));
  else n = parseFloat(n.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * mult) : null;
}
export function shortCount(n) {
  if (n == null) return "";
  const a = Math.abs(n);
  const f = (x, u) => (Math.round(x * 10) / 10).toString().replace(/\.0$/, "") + u;
  return a >= 1e9 ? f(n / 1e9, "B") : a >= 1e6 ? f(n / 1e6, "M") : a >= 1e3 ? f(n / 1e3, "K") : String(n);
}

const strip = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
// last year's grouping of genres
const GROUPS = [
  { key: "pop", label: "Pop / R&B/Soul / Rock", has: ["pop", "r b soul", "rock"] },
  { key: "bolero", label: "Bolero/ Trữ Tình / Hip-hop/Rap / Nhạc Miền Tây", has: ["bolero tru tinh", "hip hop rap", "nhac mien tay"] },
  { key: "hoa", label: "Nhạc Hoa Lời Việt", has: ["nhac hoa loi viet"] },
  { key: "phim", label: "Nhạc Phim", has: ["nhac phim"] },
  { key: "kids", label: "Thiếu Nhi", has: ["thieu nhi"] },
  { key: "indie", label: "Indie/Alternative", has: ["indie alternative"] },
];
export function genreGroup(g) {
  const k = strip(g);
  const hit = GROUPS.find((x) => x.has.includes(k));
  return hit ? hit.label : "Khác";
}
export const GROUP_LABELS = [...GROUPS.map((x) => x.label), "Khác"];

// "A, B & C ft. D x E" -> ["A","B","C","D","E"]  (the product's own artist tags win when the app has them)
export function artistNames(main, tags) {
  const t = (Array.isArray(tags) ? tags : []).map((x) => String(x || "").trim()).filter(Boolean);
  if (t.length) return t;
  return String(main || "").split(/\s*(?:,|;|&|\+|\sx\s|\sft\.?\s|\sfeat\.?\s|\sfeaturing\s)\s*/i).map((x) => x.trim()).filter(Boolean);
}

const pctOf = (n, total) => (total ? Math.round((n / total) * 1000) / 10 : 0);
const topN = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
const nonEmpty = (v) => v != null && String(v).trim() !== "" && !/^(-|—|n\/a|none|false)$/i.test(String(v).trim());

export async function buildYearEnd(db, year) {
  const y = Number(year) || new Date().getFullYear();
  const from = `${y}-01-01`, to = `${y}-12-31`;
  const notes = [];

  // ---- releases of the year (explicit columns first, "*" if one is missing) ----
  const COLS = "id, did, project_type, label, title, main_artist, feature_artist, genre, release_date, theme, single_album_ep, main_artist_tags, feature_artist_tags, note_ar, upc, publishing_composer, credit_lyricist, credit_producer, credit_mixer, lbm_product_id";
  const yearQ = (q) => q.gte("release_date", from).lte("release_date", to).order("release_date", { ascending: false });
  let rels = await fetchAll(db, "releases", COLS, yearQ, notes, "releases");
  if (!rels.length && notes.length) { notes.length = 0; rels = await fetchAll(db, "releases", "*", yearQ, notes, "releases"); }
  const relById = new Map(rels.map((r) => [r.id, r]));
  const total = rels.length;

  // ---- who released before this year (old vs new artists) ----
  const before = await fetchAll(db, "releases", "main_artist, main_artist_tags, feature_artist_tags", (q) => q.lt("release_date", from), notes, "releases (trước năm)");
  const oldArtists = new Set();
  for (const r of before) for (const n of artistNames(r.main_artist, r.main_artist_tags)) oldArtists.add(strip(n));

  // ---- overview numbers ----
  const types = { Single: 0, EP: 0, Album: 0 };
  const genreCount = new Map(), groupCount = new Map(), labelCount = new Map(), typeCount = new Map(), monthCount = new Array(12).fill(0);
  const artistReleases = new Map(), artistDisplay = new Map();
  for (const r of rels) {
    const k = /^ep$/i.test(String(r.single_album_ep || "").trim()) ? "EP" : /^album$/i.test(String(r.single_album_ep || "").trim()) ? "Album" : "Single";
    types[k]++;
    const g = String(r.genre || "").trim() || "(chưa có thể loại)";
    genreCount.set(g, (genreCount.get(g) || 0) + 1);
    const gl = genreGroup(r.genre); groupCount.set(gl, (groupCount.get(gl) || 0) + 1);
    const lb = String(r.label || "").trim() || "(chưa có label)"; labelCount.set(lb, (labelCount.get(lb) || 0) + 1);
    const pt = String(r.project_type || "").trim() || "(chưa có loại dự án)"; typeCount.set(pt, (typeCount.get(pt) || 0) + 1);
    const m = Number(String(r.release_date || "").slice(5, 7)) - 1; if (m >= 0 && m < 12) monthCount[m]++;
    const names = new Set([...artistNames(r.main_artist, r.main_artist_tags), ...artistNames(r.feature_artist, r.feature_artist_tags)].filter((n) => !/^none$/i.test(n)));
    for (const n of names) { const kk = strip(n); if (!kk) continue; artistReleases.set(kk, (artistReleases.get(kk) || 0) + 1); if (!artistDisplay.has(kk)) artistDisplay.set(kk, n); }
  }
  const artistsTotal = artistReleases.size;
  const artistsOld = [...artistReleases.keys()].filter((k) => oldArtists.has(k)).length;

  // ---- stream metrics of the year's releases ----
  const metricsAll = await fetchAll(db, "release_stream_metrics", "*", null, notes, "release_stream_metrics");
  const metrics = metricsAll.filter((m) => m.release_id && relById.has(m.release_id));
  const val = (m, k) => parseCount(m[k]);

  // ---- charts of the year (Milestone) ----
  const chartRows = await fetchAll(db, "milestone_chart_entries", "chart, entry_date, track_title, artist, rank, did", (q) => q.gte("entry_date", from).lte("entry_date", to), notes, "milestone_chart_entries");
  const chartBy = new Map();   // chart -> { tracks:Set, best:{rank,track,artist}, days:Set, no1:Set }
  const bestByTrack = new Map();   // strip(title|artist) -> { rank, chart }
  for (const c of chartRows) {
    const e = chartBy.get(c.chart) || { tracks: new Set(), best: null, no1: new Set() };
    const tk = strip(c.track_title) + "|" + strip(c.artist);
    e.tracks.add(tk);
    if (!e.best || c.rank < e.best.rank) e.best = { rank: c.rank, track: c.track_title, artist: c.artist };
    if (c.rank === 1) e.no1.add(tk);
    chartBy.set(c.chart, e);
    const b = bestByTrack.get(tk);
    if (!b || c.rank < b.rank) bestByTrack.set(tk, { rank: c.rank, chart: c.chart });
  }
  const chartTracks = new Set([...chartBy.values()].flatMap((e) => [...e.tracks])).size;

  // ---- playlists / placements ----
  const PL = ["playlist_spotify", "playlist_zing", "playlist_nct", "cover_playlist_zing", "cover_playlist_nct"];
  const PLACE = ["homepage_banner_zing", "banner_homepage_nct", "album_hot_zing"];
  let playlistReleases = 0, playlistMentions = 0, placeReleases = 0;
  for (const m of metrics) {
    const lines = PL.flatMap((k) => (nonEmpty(m[k]) ? String(m[k]).split(/\r?\n|;/).map((x) => x.trim()).filter(Boolean) : []));
    if (lines.length) { playlistReleases++; playlistMentions += lines.length; }
    if (PLACE.some((k) => nonEmpty(m[k]))) placeReleases++;
  }

  // ---- totals + MOMENT ----
  const rowOf = (m) => { const r = relById.get(m.release_id) || {}; return { id: r.id, did: r.did, title: r.title || m.manual_title || "", artist: r.main_artist || m.manual_artist || "", date: r.release_date || "" }; };
  const tk = metrics.map((m) => ({ ...rowOf(m), views: val(m, "views_tiktok"), creations: val(m, "creations_tiktok") })).filter((x) => x.views);
  const yt = metrics.map((m) => ({ ...rowOf(m), views: Math.max(val(m, "current_ytb") || 0, val(m, "current_ytb_music") || 0) || null })).filter((x) => x.views);
  const sp = metrics.map((m) => ({ ...rowOf(m), streams: val(m, "current_spotify") })).filter((x) => x.streams);
  const sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);
  const thresholds = (rows, steps) => steps.map(([label, n]) => { const c = rows.filter((x) => x.views >= n).length; return { label, count: c, pct: pctOf(c, total) }; });
  const rankIdx = (rows) => rows.sort((a, b) => b.views - a.views).slice(0, 50).map((x, i) => ({ ...x, n: i + 1, chart: (bestByTrack.get(strip(x.title) + "|" + strip(x.artist)) || {}).rank ?? "" }));
  const tkSorted = rankIdx([...tk]), ytSorted = rankIdx([...yt]);

  // ---- artists (top by releases + link coverage from the artists table) ----
  const artRows = await fetchAll(db, "artists", "id, stage_name, spotify_url, youtube_url, facebook_url, phan_loai, spotify_monthly_listeners, spotify_monthly_listeners_at", null, notes, "artists");
  // Round 819 — LabelMaster stream totals per artist for this year (loaded by sql/pending/add-round819-artist-monthly-listeners.sql; missing table just leaves the column empty)
  const lbmRows = await fetchAll(db, "artist_lbm_streams", "artist_id, streams", (q) => q.eq("year", y), notes, "artist_lbm_streams");
  const lbmByArtist = new Map(lbmRows.map((x) => [x.artist_id, Number(x.streams) || 0]));
  const artBy = new Map(artRows.map((a) => [strip(a.stage_name), a]));
  const spotifyByArtist = new Map();
  for (const m of metrics) { const r = relById.get(m.release_id); const v = val(m, "current_spotify"); if (!r || !v) continue; for (const n of artistNames(r.main_artist, r.main_artist_tags)) spotifyByArtist.set(strip(n), (spotifyByArtist.get(strip(n)) || 0) + v); }
  // Round 820 — the list used to be "the 60 artists with the most 2026 releases", so an artist with one or two projects (Tiên Tiên, ICM …) fell off even
  // though the LBM streams / monthly listeners were stored for them. Now: those 60 PLUS every artist that has a stored LBM total or monthly listeners,
  // ranked by LBM streams (biggest first), then by the typed Spotify streams, then by number of projects.
  const keyOf = (name) => strip(name);
  const artistKeys = new Set([...artistReleases.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k]) => k));
  for (const a of artRows) { const k = keyOf(a.stage_name); if (k && (lbmByArtist.has(a.id) || a.spotify_monthly_listeners != null)) artistKeys.add(k); }
  const topArtists = [...artistKeys].map((k) => {
    const a = artBy.get(k) || {};
    return { k, a, releases: artistReleases.get(k) || 0 };
  }).sort((x, y) => (lbmByArtist.get(y.a.id) ?? -1) - (lbmByArtist.get(x.a.id) ?? -1) || (spotifyByArtist.get(strip(y.k)) || 0) - (spotifyByArtist.get(strip(x.k)) || 0) || y.releases - x.releases)
    .slice(0, 100).map(({ k, a, releases }, i) => {
    return { n: i + 1, name: artistDisplay.get(k) || a.stage_name || k, releases, isNew: !oldArtists.has(k), spotifyStreams: spotifyByArtist.get(k) || null, lbmStreams: lbmByArtist.get(a.id) ?? null, monthlyListeners: a.spotify_monthly_listeners ?? null, monthlyListenersAt: a.spotify_monthly_listeners_at || "", spotifyUrl: a.spotify_url || "", youtubeUrl: a.youtube_url || "", facebookUrl: a.facebook_url || "" };
  });
  const phanLoai = new Map();
  for (const k of artistReleases.keys()) { const p = String((artBy.get(k) || {}).phan_loai || "").trim() || "(chưa phân loại)"; phanLoai.set(p, (phanLoai.get(p) || 0) + 1); }

  // ---- remarkable achievements: the year's biggest releases with every number the app has ----
  const bestSteps = new Map();
  for (const m of metrics) { const r = rowOf(m); bestSteps.set(m.release_id, { ...r, spotify: val(m, "current_spotify"), tiktok: val(m, "views_tiktok"), creations: val(m, "creations_tiktok"), youtube: Math.max(val(m, "current_ytb") || 0, val(m, "current_ytb_music") || 0) || null, playlists: PL.flatMap((k) => (nonEmpty(m[k]) ? String(m[k]).split(/\r?\n|;/).map((x) => x.trim()).filter(Boolean) : [])).length, bxh: String(m.bxh_nhac_moi || "").trim(), trending: String(m.youtube_trending || "").trim(), note: String(m.stream_note || "").trim() }); }
  const achievements = [...bestSteps.values()].map((x) => ({ ...x, bestRank: (bestByTrack.get(strip(x.title) + "|" + strip(x.artist)) || {}).rank ?? "", bestChart: (bestByTrack.get(strip(x.title) + "|" + strip(x.artist)) || {}).chart || "" }))
    .sort((a, b) => ((b.tiktok || 0) + (b.spotify || 0) + (b.youtube || 0)) - ((a.tiktok || 0) + (a.spotify || 0) + (a.youtube || 0))).slice(0, 30);

  // ---- Round 832 — LabelMaster stream totals per release (filled from /year-end: "Lấy top stream từ LabelMaster"; table missing = just empty) ----
  const lbmRel = await fetchAll(db, "release_lbm_streams", "release_id, content_type, streams, rank, fetched_at", (q) => q.eq("year", y), notes, "release_lbm_streams");
  const lbmOf = new Map();   // release_id -> { Stream, Short }
  for (const x of lbmRel) { if (!relById.has(x.release_id)) continue; const e = lbmOf.get(x.release_id) || {}; e[x.content_type] = Number(x.streams) || 0; lbmOf.set(x.release_id, e); }
  const lbmList = (ct) => [...lbmOf.entries()].filter(([, e]) => e[ct]).map(([id, e]) => { const r = relById.get(id) || {}; return { id, did: r.did || "", title: r.title || "", artist: r.main_artist || "", date: r.release_date || "", streams: e[ct], other: ct === "Stream" ? e.Short || null : e.Stream || null }; }).sort((a, b) => b.streams - a.streams);
  const lbmStreamList = lbmList("Stream"), lbmShortList = lbmList("Short");
  const lbmArtistSum = new Map();   // strip(artist) -> Stream + Short summed over the year's releases that LBM reported
  for (const [id, e] of lbmOf.entries()) { const r = relById.get(id); if (!r) continue; for (const n of artistNames(r.main_artist, r.main_artist_tags)) { const kk = strip(n); lbmArtistSum.set(kk, (lbmArtistSum.get(kk) || 0) + (e.Stream || 0) + (e.Short || 0)); } }
  const lbm = { fetchedAt: lbmRel.map((x) => x.fetched_at).sort().slice(-1)[0] || "", releases: lbmOf.size, stream: { total: lbmStreamList.reduce((t, x) => t + x.streams, 0), rows: lbmStreamList.slice(0, 50) }, short: { total: lbmShortList.reduce((t, x) => t + x.streams, 0), rows: lbmShortList.slice(0, 50) } };
  for (const a of topArtists) a.lbmReleaseStreams = lbmArtistSum.get(strip(a.name)) || null;
  for (let i = notes.length - 1; i >= 0; i--) if (/^release_lbm_streams:.*(does not exist|schema cache)/i.test(notes[i])) notes.splice(i, 1);   // table not created yet: not a warning

  // ---- Round 832 — what is still missing on the year's released products (credits, genre, UPC, LBM link) ----
  const todayVn = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const done = rels.filter((r) => String(r.release_date || "") <= todayVn);
  const QF = [["publishing_composer", "Sáng tác"], ["credit_lyricist", "Lyricist"], ["credit_producer", "Producer"], ["credit_mixer", "Mixer"], ["genre", "Thể loại"], ["upc", "UPC"], ["lbm_product_id", "Link LBM"]];
  const gaps = done.map((r) => ({ id: r.id, did: r.did || "", title: r.title || "", artist: r.main_artist || "", date: r.release_date || "", missing: QF.filter(([k]) => !nonEmpty(r[k])).map(([, l]) => l), hasLbmStreams: lbmOf.has(r.id) })).filter((x) => x.missing.length);
  const quality = { checked: done.length, upcoming: total - done.length, perField: QF.map(([k, l]) => ({ k: l, missing: done.filter((r) => !nonEmpty(r[k])).length })), withGaps: gaps.length, rows: gaps.sort((a, b) => b.missing.length - a.missing.length || String(b.date).localeCompare(String(a.date))).slice(0, 80) };

  // ---- monthly sheets ----
  const months = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, label: `THÁNG ${i + 1}`, rows: [] }));
  for (const r of rels) {
    const m = Number(String(r.release_date || "").slice(5, 7)); if (m < 1 || m > 12) continue;
    months[m - 1].rows.push([`${String(m).padStart(2, "0")}   |   ${y}`, r.did || "", r.project_type || "", r.label || "", r.title || "", r.main_artist || "", r.feature_artist || "", r.genre || "", r.theme || "", r.note_ar || "", r.release_date || ""]);
  }

  const group = (map, n) => topN(map, n).map(([k, c]) => ({ k, count: c, pct: pctOf(c, total) }));
  return {
    year: y, generatedAt: new Date().toISOString(), notes,
    overview: {
      total, single: types.Single, ep: types.EP, album: types.Album,
      chartTracks, playlistReleases, playlistMentions, placeReleases,
      artistsTotal, artistsOld, artistsNew: artistsTotal - artistsOld,
      tiktokViews: sum(tk, "views"), tiktokCreations: sum(tk, "creations"), spotifyStreams: sum(sp, "streams"), youtubeViews: sum(yt, "views"),
      groups: GROUP_LABELS.map((g) => ({ k: g, count: groupCount.get(g) || 0, pct: pctOf(groupCount.get(g) || 0, total) })),
      genres: group(genreCount, 40), labels: group(labelCount, 20), projectTypes: group(typeCount, 30),
      byMonth: monthCount.map((c, i) => ({ m: i + 1, count: c })),
    },
    music: { eps: rels.filter((r) => /^(ep|album)$/i.test(String(r.single_album_ep || "").trim())).map((r) => ({ type: String(r.single_album_ep).trim(), title: r.title, artist: r.main_artist, date: r.release_date, genre: r.genre || "" })) },
    charts: [...chartBy.entries()].map(([c, e]) => ({ chart: c, tracks: e.tracks.size, no1: e.no1.size, bestRank: e.best?.rank ?? "", bestTrack: e.best ? `${e.best.track} — ${e.best.artist}` : "" })).sort((a, b) => b.tracks - a.tracks),
    artist: { top: topArtists, phanLoai: [...phanLoai.entries()].sort((a, b) => b[1] - a[1]).map(([k, c]) => ({ k, count: c })) },
    moment: {
      tiktok: { total: sum(tk, "views"), creations: sum(tk, "creations"), thresholds: thresholds(tk, [[">100M Views", 1e8], [">500M Views", 5e8], [">1B", 1e9], [">2B", 2e9]]), rows: tkSorted },
      youtube: { total: sum(yt, "views"), thresholds: thresholds(yt, [[">1M Views", 1e6], [">2M Views", 2e6], [">5M Views", 5e6], [">10M Views", 1e7]]), rows: ytSorted },
    },
    achievements, lbm, quality,
    months,
    manual: [
      "ARTIST: Subscribers (YouTube), Followers (Facebook) — app chưa lưu; Monthly Listeners lấy từ Artist List (ô trống = chưa có số); link đã điền sẵn từ bảng Artists.",
      "TỔNG QUAN: RISING STAR, tổng số view/streaming tất cả bài hát (số liệu cả hệ thống), Hana/Highlights của nghệ sĩ.",
      "PROJECT: sự kiện / dự án hàng năm (Listening Event, Tour, Album ra mắt…) — nhập tay.",
      "MOMENT / Remarkable: số liệu lấy từ phần Stream & Milestone mà team đã nhập; bài chưa nhập sẽ không có mặt.",
    ],
  };
}
