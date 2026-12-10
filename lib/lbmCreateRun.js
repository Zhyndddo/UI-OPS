// Round 798 — WRITES to LabelMaster as the signed-in person (server only): create the artists that do not exist, a DRAFT product, its metadata,
// smartlink and the notes block. Never uploads files, never submits for review, never delivers. Stops at the draft; the team reviews on LBM.
import { productUrl } from "./lbmProduct";
import { notesBlock } from "./lbmDraft";

const idOf = (r) => { const v = r && typeof r === "object" ? (r.id ?? r.productId ?? r.artistId ?? r.data?.id) : r; const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const stepErr = (step, e, extra) => Object.assign(new Error(`${step}: ${e.message || e}`), { code: e.code || "step", step, ...(extra || {}) });

// onCreated(productId) is called right after the draft exists, so the release is linked even if a later step fails (no duplicate on retry)
export async function createOnLbm(tool, draft, resolved, onCreated) {
  const P = draft.product;
  if (!resolved?.label?.id) throw stepErr("Label", new Error("Label chưa có trên LBM."));
  const log = [];
  const artistId = {};
  for (const a of resolved.artists || []) {
    if (a.exists && a.id) { artistId[a.name] = a.id; continue; }
    try { const r = await tool("artists_create", { body: { name: a.name } }); const id = idOf(r); if (!id) throw new Error("LBM không trả về id nghệ sĩ."); artistId[a.name] = id; log.push(`Tạo nghệ sĩ ${a.name}`); }
    catch (e) { throw stepErr(`Tạo nghệ sĩ "${a.name}"`, e); }
  }
  let productId;
  try {
    const r = await tool("products_create_draft_product", { body: { title: P.title, labelId: resolved.label.id, releaseType: P.releaseType, type: "New" } });
    productId = idOf(r); if (!productId) throw new Error("LBM không trả về id sản phẩm.");
    log.push("Tạo sản phẩm nháp");
  } catch (e) { throw stepErr("Tạo sản phẩm nháp", e); }
  if (onCreated) await onCreated(productId);
  const fail = (step, e) => stepErr(step, e, { productId });
  try {
    await tool("products_update_product", { id: String(productId), body: {
      title: P.title, titleVersion: null, labelId: resolved.label.id, releaseType: P.releaseType, type: "New", isCompilation: false, catalogNumber: null, upcCode: null,
      releaseDate: P.releaseDate, originalReleaseDate: P.originalReleaseDate,
      cLineText: P.cLineText, cLineYear: P.cLineYear, pLineText: P.pLineText, pLineYear: P.pLineYear, rightHolder: P.rightHolder,
      metadataLanguageCode: P.metadataLanguageCode, metadataAudioLanguageCode: P.metadataAudioLanguageCode, metadataParentalAdvisory: P.metadataParentalAdvisory,
      containsAi: P.containsAi, releasePriceTier: P.releasePriceTier, trackPriceTier: P.trackPriceTier,
      primaryGenreId: resolved.genres?.[0]?.id ?? null, secondaryGenreId: resolved.genres?.[1]?.id ?? null,
      contributors: draft.contributors.map((c) => ({ artistId: artistId[c.name], contributorRole: c.role, ...(c.performerRole ? { performerRole: c.performerRole } : {}) })),
    } });
    log.push("Điền thông tin và người tham gia");
  } catch (e) { throw fail("Điền thông tin sản phẩm", e); }
  if (P.smartlink) { try { await tool("products_update_smartlink", { id: String(productId), body: { smartlink: P.smartlink } }); log.push("Điền smartlink"); } catch (e) { log.push(`⚠ Smartlink chưa điền được (${e.message})`); } }
  try {
    const notes = P.notes.replace(/^4\. LINKDASH: .*$/m, `4. LINKDASH: ${productUrl(productId)}`);
    await tool("products_update_notes", { id: String(productId), body: { notes } });
    log.push("Ghi chú (LINK DRIVE / SHARE / SMARTLINK / LINKDASH / UPC / MEDIA REPORT)");
  } catch (e) { log.push(`⚠ Ghi chú chưa ghi được (${e.message})`); }
  let validation = null;   // read-only: tells the team what is still missing (audio, cover…)
  try { const v = await tool("products_validate", { id: String(productId) }); validation = typeof v === "string" ? v.slice(0, 1500) : JSON.stringify(v).slice(0, 1500); } catch { /* optional */ }
  return { productId, url: productUrl(productId), log, validation };
}
export { notesBlock };
