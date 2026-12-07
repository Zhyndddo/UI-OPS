// Round 781 — /newproject: links the partner typed instead of uploading.
//  * Google Drive file / folder links  -> copied into the submission's Drive folder (Apps Script v18 action linkCopy)
//  * every other host (WeTransfer, Dropbox, MediaFire, YouTube, …) -> NOT fetched; the Telegram notice tells AR to download them by hand
// Server-only, best effort (never blocks the submission).
import { callDrive } from "./releaseDriveFolder";
import { FILE_FIELDS, PROMO_FIELDS, DESIGN_FIELDS } from "./releaseInfoForm";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const isDriveUrl = (u) => /^https?:\/\/(drive|docs)\.google\.com\//i.test(String(u || ""));
const SUB = { "files.audio": "AUDIO", "files.artwork": "ARTWORK", "files.dsp_photo": "ARTWORK", "files.mv": "MV" };
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "link"; } };

// [{ field, label, sub, url }] — every non-empty link box of the file / promo / design sections (unique urls)
export function linkItems(info) {
  const out = [], seen = new Set();
  const add = (group, list, sub) => list.forEach((f) => {
    const url = String(info?.[group]?.[f.key] || "").trim();
    if (!/^https?:\/\/\S+$/i.test(url) || seen.has(url)) return;
    seen.add(url);
    out.push({ field: `${group}.${f.key}`, label: typeof f.label === "string" ? f.label : String(f.label), sub: sub || SUB[`${group}.${f.key}`] || "PROMO", url });
  });
  add("files", FILE_FIELDS);
  add("promo", PROMO_FIELDS, "PROMO");
  add("design", DESIGN_FIELDS, "DESIGN-SPECS");
  return out;
}

// target: { inboxKey } | { kind, year, month, name } | null (no folder to copy into yet)
export async function runLinkIntake(info, target) {
  const items = linkItems(info);
  if (!items.length) return null;
  const res = { done: [], noaccess: [], manual: [], failed: [], total: items.length };
  const drive = [];
  items.forEach((x) => { if (isDriveUrl(x.url) && target) drive.push(x); else res.manual.push({ ...x, host: hostOf(x.url), why: isDriveUrl(x.url) ? "chưa có thư mục để sao chép" : "" }); });
  if (drive.length) {
    const j = await callDrive({ action: "linkCopy", ...target, items: drive.map((x, i) => ({ i, sub: x.sub, url: x.url })) }, 50000);
    if (!j?.ok) drive.forEach((x) => res.failed.push(x));
    else drive.forEach((x, i) => {
      const r = (j.results || []).find((y) => y.i === i);
      const st = r?.status || "failed";
      if (st === "done") res.done.push({ ...x, n: r.n || 0 });
      else if (st === "noaccess") res.noaccess.push(x);
      else if (st === "manual") res.manual.push({ ...x, host: hostOf(x.url) });
      else if (st === "empty") res.noaccess.push({ ...x, empty: true });
      else res.failed.push(x);
    });
  }
  return res;
}

// Telegram lines (HTML). Empty array when there is nothing to say.
export function linkNoticeLines(res) {
  if (!res || !res.total) return [];
  const a = (x) => `<a href="${esc(x.url)}">${esc(x.label)}</a>`;
  const L = [];
  if (res.manual.length) L.push(`⚠️ <b>Link ngoài Drive — cần tải tay</b> về thư mục: ${res.manual.slice(0, 8).map((x) => `${a(x)} (${esc(x.host)}${x.why ? ` — ${esc(x.why)}` : ""})`).join(" · ")}${res.manual.length > 8 ? " …" : ""}`);
  if (res.noaccess.length) L.push(`⚠️ <b>Link Drive chưa mở quyền / rỗng</b> — nhờ đối tác chuyển "Anyone with the link" hoặc tải tay: ${res.noaccess.slice(0, 8).map(a).join(" · ")}`);
  if (res.failed.length) L.push(`⚠️ Chưa sao chép được ${res.failed.length} link Drive (Drive lỗi / chưa deploy Apps Script v18) — kiểm tra tay: ${res.failed.slice(0, 8).map(a).join(" · ")}`);
  if (res.done.length) L.push(`✅ Đã tự sao chép ${res.done.length} link Drive của đối tác vào thư mục.`);
  return L;
}
