import { buildYearEnd } from "./yearEnd.mjs";
import { matchToReleases, readTopProducts } from "./lbmTopProducts.mjs";
const T = {
  releases: [
    { id: "r1", did: "D1", title: "Bài Một", main_artist: "Tiên Tiên", release_date: "2026-03-05", genre: "Pop", upc: "111111111111", lbm_product_id: 11, publishing_composer: "A", credit_lyricist: "A", credit_producer: "P", credit_mixer: "M", single_album_ep: "Single" },
    { id: "r2", did: "D2", title: "Bài Hai", main_artist: "ICM", release_date: "2026-04-01", genre: "", upc: "", lbm_product_id: null, publishing_composer: "", credit_lyricist: "", credit_producer: "", credit_mixer: "", single_album_ep: "Single" },
    { id: "r3", did: "D3", title: "Chưa ra", main_artist: "X", release_date: "2999-01-01", genre: "Pop", upc: "", single_album_ep: "Single" },
  ],
  release_stream_metrics: [], milestone_chart_entries: [], artists: [], artist_lbm_streams: [],
  release_lbm_streams: [{ release_id: "r1", year: 2026, content_type: "Stream", streams: 5000000, rank: 1, fetched_at: "2026-12-14T10:00:00Z" }, { release_id: "r1", year: 2026, content_type: "Short", streams: 9000000, rank: 2, fetched_at: "2026-12-14T10:00:00Z" }, { release_id: "r2", year: 2026, content_type: "Short", streams: 1200000, rank: 9, fetched_at: "2026-12-14T10:00:00Z" }],
};
const db = { from: (t) => { let rows = [...(T[t] || [])]; const q = { select: () => q, eq: (c, v) => { rows = rows.filter((r) => r[c] === v); return q; }, gte: (c, v) => { rows = rows.filter((r) => String(r[c]) >= v); return q; }, lte: (c, v) => { rows = rows.filter((r) => String(r[c]) <= v); return q; }, lt: (c, v) => { rows = rows.filter((r) => String(r[c]) < v); return q; }, order: () => q, range: async (a, b) => ({ data: rows.slice(a, b + 1), error: null }) }; return q; } };
const d = await buildYearEnd(db, 2026);
const m = matchToReleases([{ rank: 1, streams: 10, productId: 11, upc: "", title: "x", artist: "y" }, { rank: 2, streams: 5, productId: 99, upc: "", title: "bai hai", artist: "ICM" }, { rank: 3, streams: 1, productId: 5, upc: "", title: "Không có", artist: "Z" }], T.releases);
const fakeTool = async () => ({ state: "Completed", data: [{ order: 1, totalStreams: 7, product: { id: 11, upcCode: "111", title: "T", displayArtistName: "A" } }] });
const rp = await readTopProducts(fakeTool, "k");
console.log("Q", d.quality.checked, d.quality.upcoming, d.quality.withGaps);
const ok = [
  d.lbm.stream.rows.length === 1 && d.lbm.stream.total === 5000000 && d.lbm.short.rows.length === 2 && d.lbm.short.rows[0].streams === 9000000,
  d.quality.checked === 2 && d.quality.upcoming === 0 && d.quality.withGaps === 1 && d.quality.rows[0].did === "D2" && d.quality.rows[0].missing.includes("Lyricist"),
  d.quality.perField.find((f) => f.k === "UPC").missing === 1,
  !d.notes.some((n) => /release_lbm_streams/.test(n)),
  m.matched.length === 2 && m.matched[0].how === "link" && m.matched[1].how === "title" && m.unmatched.length === 1,
  rp.state === "Completed" && rp.rows[0].streams === 7 && rp.rows[0].productId === 11,
];
console.log(ok.map((x) => (x ? "ok" : "FAIL")).join(" "), ok.every(Boolean) ? "-> all passed" : "-> FAILED"); if (!ok.every(Boolean)) console.log(JSON.stringify({ lbm: d.lbm, q: d.quality, n: d.notes }, null, 1).slice(0, 1500));
