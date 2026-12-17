// Round 699 — server-side: build the two .docx from saved answers and file them (plus an optional PDF) in <product>/Data on Drive.
import { resolveReleasePath, callDrive, createReleaseFolder } from "./releaseDriveFolder";
import { infoBlocks, metadataBlocks, infoFileName, metadataFileName } from "./releaseInfoDocs";
import { buildDocx } from "./docxLite";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export async function saveInfoDocs(db, releaseId, answers, pdfBytes, timeoutMs = 40000) {
  const p = await resolveReleasePath(db, releaseId);
  if (!p.ok) return { ok: false, error: p.error };
  const files = [
    { key: "info_docx", fileName: infoFileName(answers) + ".docx", mimeType: DOCX, bytes: Buffer.from(await buildDocx(infoBlocks(answers))) },
    { key: "metadata_docx", fileName: metadataFileName(answers) + ".docx", mimeType: DOCX, bytes: Buffer.from(await buildDocx(metadataBlocks(answers))) },
  ];
  if (pdfBytes) files.unshift({ key: "pdf", fileName: infoFileName(answers) + ".pdf", mimeType: "application/pdf", bytes: pdfBytes });
  const docs = {}; const errors = {};
  // Round 843 — the files go to Drive AT THE SAME TIME (one after the other could take 2 x 40 s)
  const res = await Promise.all(files.map((f) => callDrive({ action: "releaseSaveFile", ...p.path, fileName: f.fileName, mimeType: f.mimeType, dataBase64: f.bytes.toString("base64") }, timeoutMs).catch((e) => ({ ok: false, error: e.message }))));
  files.forEach((f, i) => { const j = res[i] || {}; if (j.ok) docs[f.key] = j.url; else errors[f.key] = j.error || "failed"; });
  return { ok: Object.keys(errors).length === 0, docs, errors };
}

// Round 843 — make sure the two Word files exist for a product: builds them from the saved answers when missing (or when force = true), keeps the links in release_info_forms.docs.
// Used right after a combined /newproject submit, when AR confirms, and by the "Tạo lại file Word" button. Never throws.
export async function ensureInfoDocs(db, releaseId, { force = false, timeoutMs = 20000 } = {}) {
  try {
    const { data: row } = await db.from("release_info_forms").select("answers, docs").eq("release_id", releaseId).maybeSingle();
    if (!row?.answers || Object.keys(row.answers).length < 3) return { ok: false, skipped: true, error: "no saved answers" };
    if (!force && row.docs?.info_docx && row.docs?.metadata_docx) return { ok: true, skipped: true, docs: row.docs };
    await createReleaseFolder(db, releaseId).catch(() => {});   // the Data folder must exist; refuses by itself without a release date
    const sv = await saveInfoDocs(db, releaseId, row.answers, null, timeoutMs);
    if (sv.docs && Object.keys(sv.docs).length) await db.from("release_info_forms").update({ docs: { ...(row.docs || {}), ...sv.docs }, updated_at: new Date().toISOString() }).eq("release_id", releaseId);
    return { ...sv, docs: { ...(row.docs || {}), ...(sv.docs || {}) } };
  } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 300) }; }
}
