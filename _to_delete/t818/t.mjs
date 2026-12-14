import { applyHold, HOLD_MARK } from "../../lib/releaseHold.js";
import { heldReleaseIds, dropHeld } from "../../lib/heldReleases.js";
let ok = 0, bad = 0; const T = (n, c) => { c ? ok++ : (bad++, console.log("FAIL", n)); };
const mkDb = (rel) => ({ rel, from(t) { const st = { op: "select", payload: null };
  const q = { select() { return q; }, eq() { return q; }, is() { return q; }, not() { return q; }, limit() { return q; }, in() { return q; }, update(p) { st.op = "update"; st.payload = p; return q; }, insert() { return q; },
    then(res) { if (t === "releases" && st.op === "update") Object.assign(rel, st.payload); res({ data: [], error: null }); } };
  return q; } });
const base = () => ({ id: "r1", did: "D1", title: "A", main_artist: "B", release_date: "2026-12-26", release_time: null, cancelled_at: null, hold_status: null, promotion_package_url: "https://x.com/pkg", hold_prev_promotion_package: null });
const actor = { id: "u1" };
{ const rel = base(), db = mkDb(rel);
  let r = await applyHold(db, rel, "pending", "chờ ngày mới", actor);
  T("pending ok", r.ok && rel.promotion_package_url === "PENDING" && rel.hold_prev_promotion_package === "https://x.com/pkg" && rel.hold_status === "pending");
  r = await applyHold(db, rel, "canceled", "hủy hẳn", actor);
  T("pending->canceled keeps ORIGINAL", rel.promotion_package_url === "CANCELED" && rel.hold_prev_promotion_package === "https://x.com/pkg");
  r = await applyHold(db, rel, "reopen", "", actor, { newDate: "2027-02-01" });
  T("reopen restores field + date", rel.promotion_package_url === "https://x.com/pkg" && rel.hold_prev_promotion_package === null && rel.release_date === "2027-02-01" && rel.cancelled_at === null && rel.hold_status === null);
}
{ const rel = { ...base(), promotion_package_url: null }, db = mkDb(rel);
  await applyHold(db, rel, "pending", "chờ ngày mới", actor);
  T("empty field -> mark, prev null", rel.promotion_package_url === "PENDING" && rel.hold_prev_promotion_package === null);
  await applyHold(db, rel, "reopen", "", actor, { newDate: "bad" });
  T("reopen empty prev -> null, bad date ignored", rel.promotion_package_url === null && rel.release_date === "2026-12-26");
}
{ const rel = base(), db = mkDb(rel);
  await applyHold(db, rel, "canceled", "hủy", actor);
  rel.promotion_package_url = "https://new.com/edited";   // someone edited the field while on hold
  await applyHold(db, rel, "reopen", "", actor);
  T("edited meanwhile -> their value kept, prev cleared", rel.promotion_package_url === "https://new.com/edited" && rel.hold_prev_promotion_package === null);
}
{ const rel = base(), db = mkDb(rel);
  await applyHold(db, rel, "pending", "chờ ngày mới", actor);
  await applyHold(db, rel, "pending", "lặp lại", actor);   // pressed twice must not overwrite the saved original with the mark
  T("repeat does not lose original", rel.hold_prev_promotion_package === "https://x.com/pkg");
}
{ const held = await heldReleaseIds({ from() { const q = { select() { return q; }, not() { return q; }, limit() { return q; }, then(res) { res({ data: [{ id: "a" }, { id: "b" }] }); } }; return q; } });
  T("heldReleaseIds", held.size === 2 && held.has("a"));
  const rows = [{ id: 1, release_id: "a" }, { id: 2, release_id: "z" }, { id: 3, release_id: null }];
  T("dropHeld", dropHeld(rows, held).map((r) => r.id).join() === "2,3");
  T("dropHeld no set", dropHeld(rows, new Set()).length === 3 && dropHeld(null, held).length === 0);
  const f = await heldReleaseIds({ from() { throw new Error("boom"); } });
  T("db error -> empty set (never hides by accident)", f.size === 0);
}
console.log(`${ok} pass, ${bad} fail`);
