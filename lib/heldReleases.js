// Round 818 — products that are Pending / Canceled (releases.cancelled_at set). Their declaration / info-form tickets drop out of every queue and counter
// (nothing is changed or deleted — they just are not listed while the product is on hold, and come straight back on Reopen). Server only.
export async function heldReleaseIds(db) {
  try {
    const { data } = await db.from("releases").select("id").not("cancelled_at", "is", null).limit(5000);
    return new Set((data || []).map((r) => r.id));
  } catch { return new Set(); }
}
export const dropHeld = (rows, held, key = "release_id") => (!held || !held.size ? (rows || []) : (rows || []).filter((r) => !(r && r[key] && held.has(r[key]))));
