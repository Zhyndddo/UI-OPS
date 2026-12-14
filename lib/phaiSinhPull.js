// Round 764 — Phái sinh form: copy the Drive file / folder links a sender typed into the form's Drive folder (Apps Script v17 action phaiSinhPull).
// Server-only. State lives in payload._pull = { pending, items:[{ url, kind, status: pending|done|failed|manual, n, error }], notified }.
import { callDrive } from "./releaseDriveFolder";
import { refCode, notifyArGroup, eh } from "./phaiSinhNotify";

const DRIVE = /^https?:\/\/(drive|docs)\.google\.com\//i;
export const isDriveLink = (u) => DRIVE.test(String(u || ""));

// every audio / artwork link of the form (unique); non-Drive hosts are listed as "manual" (AR fetches them by hand)
export function buildPullPlan(d) {
  const seen = new Set(), items = [];
  for (const t of d.tracks || []) {
    for (const [k, kind] of [["link_audio", "audio"], ["link_artwork", "artwork"]]) {
      const u = String(t[k] || "");
      if (!u || seen.has(u)) continue;
      seen.add(u);
      items.push({ url: u, kind, status: isDriveLink(u) ? "pending" : "manual", n: 0 });
    }
  }
  if (!items.length) return null;
  return { pending: items.some((x) => x.status === "pending"), items, notified: false };
}

export const pullSummary = (pl) => {
  const c = { done: 0, pending: 0, failed: 0, manual: 0 };
  (pl?.items || []).forEach((x) => { c[x.status] = (c[x.status] || 0) + 1; });
  return c;
};

// one pass over a submission row (the cron calls it every few minutes; AR can press "Kéo ngay")
export async function runPull(db, row, budgetMs = 38000) {
  const { data: fresh } = await db.from("phai_sinh_submissions").select("id, payload, original_title").eq("id", row.id).maybeSingle();
  const p = fresh?.payload;
  const pl = p?._pull;
  if (!pl || !pl.items?.some((x) => x.status === "pending")) return { ok: true, nothing: true, summary: pullSummary(pl) };
  const todo = pl.items.map((x, i) => ({ i, url: x.url, st: x.status })).filter((x) => x.st === "pending").slice(0, 40);
  const j = await callDrive({ action: "phaiSinhPull", code: refCode(row.id), title: fresh.original_title || "", budgetMs, items: todo.map(({ i, url }) => ({ i, url })) }, budgetMs + 15000);
  if (!j?.ok) return { ok: false, error: j?.error || "Drive did not answer (is Apps Script v17 deployed?)", summary: pullSummary(pl) };
  const items = pl.items.map((x) => ({ ...x }));
  for (const r of j.results || []) {
    const it = items[r.i]; if (!it) continue;
    it.status = ["done", "failed", "manual", "pending"].includes(r.status) ? r.status : "failed";
    it.n = (it.n || 0) + (r.n || 0); it.error = r.error ? String(r.error).slice(0, 160) : "";
  }
  const pending = items.some((x) => x.status === "pending");
  const next = { ...pl, items, pending, ...(j.folderUrl ? { folder: j.folderUrl } : {}) };
  let notify = false;
  if (!pending && !pl.notified) { next.notified = true; notify = true; }
  await db.from("phai_sinh_submissions").update({ payload: { ...p, _pull: next, ...(j.folderUrl && !p._drive ? { _drive: j.folderUrl } : {}) } }).eq("id", row.id);
  const sum = pullSummary(next);
  if (notify) {
    try { await notifyArGroup(`<b>📥 Đã tải xong file từ link của đối tác</b> · ${refCode(row.id)} · ${eh(fresh.original_title || "")}\n${sum.done} xong · ${sum.failed} lỗi · ${sum.manual} cần lấy tay (không phải link Drive)${j.folderUrl ? `\n📁 ${eh(j.folderUrl)}` : ""}`); } catch (e) { /* informational */ }
  }
  return { ok: true, summary: sum };
}
