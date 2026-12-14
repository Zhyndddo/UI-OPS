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
  // Round 801/802 — blank tracks (no audio yet): a Single gets ONE titled like the song (inherits the product's values); an EP / Album gets one per song, each with its own credits.
  const addBlank = async () => {
    const t = await tool("product_tracks_add_draft_track_without_audio_file", { body: { productId } });
    let trackId = idOf(t);
    if (!trackId) { const g = await tool("product_tracks_get_by_product", { productId: String(productId) }); const arr = Array.isArray(g) ? g : (g?.data || g?.result || []); trackId = idOf(arr[arr.length - 1]); }
    if (!trackId) throw new Error("LBM không trả về id track.");
    return trackId;
  };
  // Round 812 — a track inherits the product's ℗/© when these stay null; a track with its own owner in the checklist overrides them
  const trackBody = (title, contributors, clip, own = {}) => ({
    productId, title, titleVersion: null, contributors, isrcCode: null, secondaryIsrcCode: null, youtubeVideoId: null, clipStartTimeInSeconds: clip,
    cLineText: own.cLine || null, cLineYear: own.cLine ? draft.year : null, pLineText: own.pLine || null, pLineYear: own.pLine ? draft.year : null, rightHolder: own.pLine || null, metadataAudioLanguageCode: null, metadataParentalAdvisory: null, containsAi: null, primaryGenreId: null, secondaryGenreId: null,
  });
  // "Fully held" ticks for a track's rights (record producer / performer / author); only sent when the checklist has something to tick
  const setHeld = async (trackId, h, label) => {
    if (!h) return;
    try {
      await tool("product_track_copy_rights_update_fully_held", { productTrackId: String(trackId), body: { isRecordProducerRightFullyHeld: !!h.master, isPerformerRightFullyHeld: !!h.vocal, isAuthorRightFullyHeld: !!h.author } });
      log.push(`Đánh dấu Fully held${label ? ` cho "${label}"` : ""}: ${[h.master && "bản ghi", h.vocal && "biểu diễn", h.author && "tác giả"].filter(Boolean).join(" + ")}`);
    } catch (e) { log.push(`⚠ Fully held${label ? ` của "${label}"` : ""} chưa điền được (${e.message}) — điền tay trên LBM`); }
  };
  // Round 813 — copyright records (owner + expiry + contract link in the notes) for a track; one per right that has an Owner
  const addRecords = async (trackId, recs, label) => {
    if (!recs?.length) return;
    let ok = 0;
    for (const r of recs) {
      try { await tool("product_track_copy_rights_add", { body: { productTrackId: Number(trackId), ownerName: r.ownerName, type: r.type, ...(r.expiresAt ? { expiresAt: r.expiresAt } : {}), notes: r.notes } }); ok++; }
      catch (e) { log.push(`⚠ Bản ghi quyền ${r.type}${label ? ` của "${label}"` : ""} chưa tạo được (${e.message}) — điền tay trên LBM`); }
    }
    if (ok) log.push(`Tạo ${ok} bản ghi quyền (owner / hạn / link hợp đồng)${label ? ` cho "${label}"` : ""}`);
  };
  if (P.releaseType === "Single") {
    try {
      const trackId = await addBlank();
      await tool("product_tracks_update_track", { id: String(trackId), body: trackBody(P.title, [], Number.isInteger(P.clipStartSeconds) ? P.clipStartSeconds : null) });
      log.push("Tạo track trống (chưa có audio) và điền tên bài");
      await setHeld(trackId, draft.singleHeld, "");
      await addRecords(trackId, draft.singleRecords, "");
    } catch (e) { log.push(`⚠ Track trống chưa tạo được (${e.message}) — thêm tay trên LBM`); }
  } else if (draft.tracks?.length) {
    let made = 0;
    for (const t of draft.tracks) {
      try {
        const trackId = await addBlank();
        await tool("product_tracks_update_track", { id: String(trackId), body: trackBody(t.title, t.contributors.map((c) => ({ artistId: artistId[c.name], contributorRole: c.role, ...(c.performerRole ? { performerRole: c.performerRole } : {}) })), null, { pLine: t.pLine, cLine: t.cLine }) });
        made++;
        await setHeld(trackId, t.held, t.title);
        await addRecords(trackId, t.records, t.title);
      } catch (e) { log.push(`⚠ Dừng ở bài "${t.title}" (${e.message}) — các bài còn lại thêm tay trên LBM`); break; }
    }
    if (made) log.push(`Tạo ${made}/${draft.tracks.length} track trống (chưa có audio) với tên bài và credits riêng`);
  } else if (P.releaseType === "EP" || P.releaseType === "Album") {
    log.push(`⚠ Chưa có danh sách bài — ${P.releaseType} đã tạo, hãy thêm track và điền metadata trên LBM`);
  }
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
