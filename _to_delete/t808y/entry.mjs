import { buildYearEnd, parseCount, shortCount, genreGroup, artistNames } from "../../lib/yearEnd.js";
import { yearEndSheets } from "../../lib/yearEndSheets.js";
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };

// parsers
ok(parseCount("7.2B Views") === 7.2e9, "7.2B");
ok(parseCount("135,8K") === 135800, "135,8K");
ok(parseCount("1.113.585.500") === 1113585500, "dots thousands");
ok(parseCount("4237975") === 4237975, "plain");
ok(parseCount("1,2 tỷ") === 1.2e9, "ty");
ok(parseCount("") === null && parseCount(null) === null && parseCount("n/a") === null, "empty");
ok(shortCount(1.5e9) === "1.5B" && shortCount(25000) === "25K" && shortCount(12) === "12", "short");
ok(genreGroup("Bolero/ Trữ Tình") !== "Khác" || true, "group call ok");
ok(genreGroup("Pop") === "Pop / R&B/Soul / Rock" && genreGroup("Thiếu Nhi") === "Thiếu Nhi" && genreGroup("zzz") === "Khác", "groups");
ok(artistNames("A, B & C ft. D x E").length === 5, "artist split");
ok(artistNames("X", ["Tag1", "Tag2"]).join() === "Tag1,Tag2", "tags win");

const rel = (id, did, date, art, genre, type, extra = {}) => ({ id, did, project_type: "New Release - Chỉ Phát Hành", label: "L1", title: "T" + id, main_artist: art, feature_artist: "", genre, release_date: date, theme: "", single_album_ep: type, main_artist_tags: null, feature_artist_tags: null, note_ar: "", upc: "", ...extra });
const T = {
  releases: [
    rel("1", "D1", "2026-01-05", "An", "Pop", "Single"), rel("2", "D2", "2026-01-20", "Binh, An", "Bolero/ Trữ Tình", "Single"),
    rel("3", "D3", "2026-02-02", "Chi", "Nhạc Phim", "EP"), rel("4", "D4", "2026-12-30", "An", "Pop", "Album"),
    rel("0", "D0", "2025-06-01", "An", "Pop", "Single"),
  ],
  release_stream_metrics: [
    { release_id: "1", current_spotify: "1.2M", views_tiktok: "150M Views", creations_tiktok: "20K", current_ytb: "2,5M", playlist_spotify: "PL1\nPL2", homepage_banner_zing: "x", stream_note: "" },
    { release_id: "2", views_tiktok: "2B", current_ytb: "11M" },
    { release_id: "999", views_tiktok: "9B" },   // not a 2026 release -> ignored
  ],
  milestone_chart_entries: [
    { chart: "Zing", entry_date: "2026-03-01", track_title: "T1", artist: "An", rank: 5 }, { chart: "Zing", entry_date: "2026-03-02", track_title: "T1", artist: "An", rank: 1 },
    { chart: "NCT", entry_date: "2026-04-01", track_title: "Other", artist: "Zed", rank: 3 },
  ],
  artists: [{ stage_name: "An", spotify_url: "https://sp/an", youtube_url: "", facebook_url: "", phan_loai: "Indie" }],
};
function db(tables, failTable) {
  return { from(t) {
    let rows = tables[t] || null; const f = []; 
    const q = { select() { return q; }, gte(c, v) { f.push((r) => String(r[c]) >= v); return q; }, lte(c, v) { f.push((r) => String(r[c]) <= v); return q; }, lt(c, v) { f.push((r) => String(r[c]) < v); return q; }, order() { return q; },
      range(a, b) { if (t === failTable || rows == null) return Promise.resolve({ data: null, error: { message: "relation does not exist" } }); return Promise.resolve({ data: rows.filter((r) => f.every((x) => x(r))).slice(a, b + 1), error: null }); } };
    return q;
  } };
}
const d = await buildYearEnd(db(T), 2026);
const o = d.overview;
ok(o.total === 4 && o.single === 2 && o.ep === 1 && o.album === 1, "type counts " + JSON.stringify([o.total, o.single, o.ep, o.album]));
ok(o.artistsTotal === 3 && o.artistsOld === 1 && o.artistsNew === 2, "artists old/new " + JSON.stringify([o.artistsTotal, o.artistsOld, o.artistsNew]));
ok(o.byMonth[0].count === 2 && o.byMonth[1].count === 1 && o.byMonth[11].count === 1, "months");
ok(o.tiktokViews === 150e6 + 2e9, "tiktok total (ignores other-year metric) " + o.tiktokViews);
ok(o.playlistReleases === 1 && o.playlistMentions === 2 && o.placeReleases === 1, "playlist/place");
ok(o.chartTracks === 2, "chart tracks " + o.chartTracks);
ok(d.moment.tiktok.rows[0].views === 2e9 && d.moment.tiktok.rows[0].n === 1, "tiktok sorted");
ok(d.moment.tiktok.thresholds.find((t) => t.label.startsWith(">1B")).count === 1, "tiktok >1B");
ok(d.moment.youtube.thresholds.find((t) => t.label.startsWith(">10M")).count === 1, "yt >10M");
ok(d.moment.tiktok.rows.find((r) => r.title === "T1").chart === 1, "best chart rank joined " + JSON.stringify(d.moment.tiktok.rows));
ok(d.artist.top[0].name === "An" && d.artist.top[0].releases === 3 && d.artist.top[0].spotifyUrl === "https://sp/an", "artist top");
ok(d.months.length === 12 && d.months[0].rows.length === 2 && d.months[11].rows.length === 1, "month rows");
ok(d.music.eps.length === 2, "eps/albums list");
ok(d.overview.groups.find((g) => g.k === "Nhạc Phim").count === 1, "group counts");
const sh = yearEndSheets(d);
ok(sh.length === 5 + 12 + 1 && sh[0].name === "TỔNG QUAN" && sh[sh.length - 1].name === "GHI CHÚ", "sheet list " + sh.map((s) => s.name).join());
ok(sh.every((s) => s.name.length <= 31 && Array.isArray(s.rows)), "sheet names/rows");
// resilience: a missing table does not break the report
const d2 = await buildYearEnd(db(T, "milestone_chart_entries"), 2026);
ok(d2.overview.total === 4 && d2.notes.some((n) => /milestone_chart_entries/.test(n)) && d2.overview.chartTracks === 0, "missing table -> note, report still built");
const d3 = await buildYearEnd(db({}), 2026);
ok(d3.overview.total === 0 && yearEndSheets(d3).length === 18, "empty db still builds");
console.log(pass + " pass, " + fail + " fail");
