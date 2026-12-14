// Round 797 — LBM product helpers (server only): find the product of a release, read its status / deliveries / media. READ-ONLY.
import { LBM_WEB } from "./lbmMcp";
import { listOf } from "./lbmDraft";

export const productUrl = (id) => `${LBM_WEB}/products/${id}`;
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();   // Round 810 — any script
const list = listOf;

const slim = (p) => ({ id: p.id, title: p.title, artist: p.displayArtistName || "", status: p.status, upc: p.upcCode || "", releaseDate: p.releaseDate || null, label: p.label?.name || "", url: productUrl(p.id) });

// 1) exact UPC, 2) title (+ artist) text search — returns candidates; the person confirms before anything is linked
export async function findCandidates(tool, rel) {
  const upc = String(rel.upc || "").replace(/\D/g, "");
  if (upc.length >= 8) {
    const r = await tool("products_search_products", { body: { search: upc, page: 1, pageSize: 5 } });
    const hit = list(r).filter((p) => String(p.upcCode || "").replace(/\D/g, "") === upc);
    if (hit.length) return { exact: true, items: hit.map(slim) };
  }
  const title = String(rel.title || "").trim();
  if (!title) return { exact: false, items: [] };
  const r = await tool("products_search_products", { body: { search: title, page: 1, pageSize: 15 } });
  const t = norm(title), a = norm(rel.main_artist);
  const items = list(r).filter((p) => norm(p.title) === t || norm(p.title).includes(t) || t.includes(norm(p.title))).map(slim);
  const scored = items.map((p) => ({ p, s: (norm(p.title) === t ? 2 : 1) + (a && norm(p.artist).includes(a) ? 2 : 0) })).sort((x, y) => y.s - x.s);
  return { exact: false, items: scored.map((x) => x.p).slice(0, 6) };
}

const DONE = new Set(["Completed", "CompletedWithWarning", "TakedownCompleted", "TakedownCompletedWithWarning"]);
const FAIL = new Set(["Failed", "AcknowledgementFailed", "TakedownFailed", "TakedownAcknowledgementFailed"]);
export function summarizeDeliveries(jobs) {
  const rows = list(jobs).map((j) => ({ provider: String(j.provider || "").replace(/_/g, " ").trim(), state: j.state, date: j.deliveryDate || null, retries: j.retryCount || 0, takedown: /^Takedown/.test(j.state || "") }));
  const done = rows.filter((r) => DONE.has(r.state)).length, failed = rows.filter((r) => FAIL.has(r.state)).length;
  return { total: rows.length, done, failed, running: rows.length - done - failed, rows };
}

const MEDIA_ORDER = ["Mp3", "FullPreview", "ClipPreview", "Flac", "Wav"];   // smallest first — the player should not pull a 50 MB WAV
export async function readProduct(tool, productId) {
  const id = String(productId);
  const [d, jobs, tracks] = await Promise.all([
    tool("products_get_product_details", { id }),
    tool("delivery_batch_job_get_by_product", { productId: id }).catch(() => []),
    tool("product_tracks_get_by_product", { productId: id }).catch(() => []),
  ]);
  const media = list(tracks).map((t) => {
    const ms = (t.trackMedias || []).filter((m) => m.mediaUrl && m.isValidFile !== false);
    const pick = MEDIA_ORDER.map((ty) => ms.find((m) => m.type === ty)).find(Boolean) || ms[0] || null;
    return { id: t.id, title: t.title || d.title || "", order: t.order, isrc: t.isrcCode || "", seconds: pick?.durationInSeconds || 0, audioType: pick?.type || "", audioUrl: pick?.mediaUrl || "", sizeMb: pick?.fileSizeInMB || 0 };
  });
  return {
    id: d.id, url: productUrl(d.id), title: d.title, artist: d.displayArtistName || "", status: d.status, upc: d.upcCode || "", releaseDate: d.releaseDate || null, deliveryDate: d.deliveryDate || null,
    smartlink: d.smartlink || "", label: d.label?.name || "", cover: d.coverPreviewImageUrl || d.coverImageUrl || "",
    deliveries: summarizeDeliveries(jobs), tracks: media,
  };
}
