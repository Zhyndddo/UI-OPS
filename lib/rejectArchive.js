// Round 810 — "archived" = a REJECTED ticket nobody has touched for ARCHIVE_DAYS. Server only (service-role client).
// Rejected tickets stay in "Rejected" while the gang may still be talking to the artist; once a month passes with no action they move to
// "Archived", so what is done-and-gone is separate from what is just rejected and will be resent later. Nothing is deleted or changed.
export const ARCHIVE_DAYS = 30;
const cutoffMs = () => Date.now() - ARCHIVE_DAYS * 86400000;
const ms = (s) => { const t = s ? Date.parse(s) : NaN; return Number.isFinite(t) ? t : 0; };
import { heldReleaseIds, dropHeld } from "./heldReleases";
const chunks = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

// Rights declarations: last action = the reject itself or any later entry in rights_declaration_log (reopen, resend link, email…)
export async function rightsRejectedSplit(db) {
  const { data } = await db.from("rights_declarations").select("id, confirmed_at, created_at, release_id").eq("status", "rejected").limit(5000);
  const rows = dropHeld(data, await heldReleaseIds(db)), cut = cutoffMs();   // Round 818 — a product on hold takes its tickets out of the queue
  const old = rows.filter((r) => Math.max(ms(r.confirmed_at), ms(r.created_at)) < cut);
  const recent = new Set();
  for (const c of chunks(old.map((r) => r.id), 120)) {
    const { data: lg } = await db.from("rights_declaration_log").select("declaration_id").in("declaration_id", c).gte("created_at", new Date(cut).toISOString()).limit(3000);
    (lg || []).forEach((l) => recent.add(l.declaration_id));
  }
  const archived = new Set(old.filter((r) => !recent.has(r.id)).map((r) => r.id));
  // Round 830 — keys (release_id, else the row id) so the merged "Sản phẩm mới" counter counts one product once
  const k = (r) => r.release_id || "d:" + r.id;
  return { archived: [...archived], active: rows.filter((r) => !archived.has(r.id)).map((r) => r.id), archivedKeys: rows.filter((r) => archived.has(r.id)).map(k), activeKeys: rows.filter((r) => !archived.has(r.id)).map(k) };
}

// Release-info forms: last action = the latest of confirmed_at (the reject time) and updated_at
export async function infoRejectedSplit(db) {
  const { data } = await db.from("release_info_forms").select("id, confirmed_at, updated_at, created_at, release_id").eq("status", "rejected").limit(5000);
  const rows = dropHeld(data, await heldReleaseIds(db)), cut = cutoffMs();
  const archived = new Set(rows.filter((r) => Math.max(ms(r.confirmed_at), ms(r.updated_at), ms(r.created_at)) < cut).map((r) => r.id));
  const k = (r) => r.release_id || "i:" + r.id;
  return { archived: [...archived], active: rows.filter((r) => !archived.has(r.id)).map((r) => r.id), archivedKeys: rows.filter((r) => archived.has(r.id)).map(k), activeKeys: rows.filter((r) => !archived.has(r.id)).map(k) };
}
