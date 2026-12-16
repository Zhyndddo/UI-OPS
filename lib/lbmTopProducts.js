// Round 832 — LabelMaster "top products" stream report for the year-end report (server only, READ-ONLY on LBM).
// LBM runs it as a background job (2–10 min) and returns only the 100 biggest products per run, so the caller starts one job per content type
// ("Stream" = Spotify & other audio / YouTube videos, "Short" = TikTok + YouTube Shorts) and polls until each is done.
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const obj = (r) => { if (typeof r === "string") { try { return JSON.parse(r); } catch { return { key: r.trim() }; } } return r || {}; };

export const CONTENT_TYPES = ["Stream", "Short"];
export async function startTopProducts(tool, { contentType, fromDate, toDate }) {
  const r = obj(await tool("stream_reports_get_top_products", { contentType, fromDate, toDate }));
  const key = r.key || r.data?.key || r.result?.key || (typeof r === "string" ? r : "");
  if (!key) throw new Error("LabelMaster không trả mã công việc báo cáo stream.");
  return String(key);
}
// -> { state: "Processing" | "Completed" | "Failed", rows: [{ rank, streams, premium, productId, upc, title, artist }] }
export async function readTopProducts(tool, key) {
  const r = obj(await tool("stream_reports_get_top_products_job_result", { key }));
  const state = r.state || r.data?.state || "Processing";
  const data = Array.isArray(r.data) ? r.data : [];
  const rows = data.map((x, i) => ({
    rank: x.order || i + 1, streams: Number(x.totalStreams) || 0, premium: x.totalPremiumStreams == null ? null : Number(x.totalPremiumStreams) || 0,
    productId: x.product?.id ?? null, upc: String(x.product?.upcCode || "").replace(/\D/g, ""), title: x.product?.title || "", artist: x.product?.displayArtistName || "",
  }));
  return { state, rows, error: r.errorMessage || "" };
}
// match each LBM row to a release: 1) linked product id, 2) UPC, 3) title + artist text. -> { matched:[{...row, release}], unmatched:[row] }
export function matchToReleases(rows, releases) {
  const byPid = new Map(), byUpc = new Map(), byTitle = new Map();
  for (const r of releases) {
    if (r.lbm_product_id) byPid.set(Number(r.lbm_product_id), r);
    const u = String(r.upc || "").replace(/\D/g, ""); if (u.length >= 8) byUpc.set(u, r);
    const k = norm(r.title); if (k) byTitle.set(k, [...(byTitle.get(k) || []), r]);
  }
  const matched = [], unmatched = [];
  for (const x of rows) {
    let rel = (x.productId != null && byPid.get(Number(x.productId))) || (x.upc && byUpc.get(x.upc)) || null, how = rel ? (x.productId != null && byPid.get(Number(x.productId)) ? "link" : "upc") : "";
    if (!rel) { const c = byTitle.get(norm(x.title)) || []; const a = norm(x.artist); const hit = c.find((r) => a && (norm(r.main_artist).includes(a) || a.includes(norm(r.main_artist)))) || (c.length === 1 ? c[0] : null); if (hit) { rel = hit; how = "title"; } }
    if (rel) matched.push({ ...x, how, release: { id: rel.id, did: rel.did || "", title: rel.title || "", main_artist: rel.main_artist || "", release_date: rel.release_date || "" } });
    else unmatched.push(x);
  }
  return { matched, unmatched };
}
