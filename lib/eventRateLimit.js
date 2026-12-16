// Round 574 — brake for the public routes. Round 839: now backed by the database (table rate_hits, sql/pending/add-round839-rate-hits.sql) so it
// holds across every server instance; until that table exists (or if the database call fails) it falls back to the old per-instance memory counter,
// so a public form never breaks because of the brake.   Usage:  if ((await countHits(key)) >= N) -> 429;   await addHit(key);
import { supabaseAdmin } from "./supabaseAdmin";

const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
let dbOk = true, dbRetryAt = 0;   // after a failure (e.g. table missing) skip the database for a minute

function memCount(key) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, a] of hits) if (!a.length || now - a[a.length - 1] > WINDOW_MS) hits.delete(k);
  return arr.length;
}
const memAdd = (key) => { memCount(key); hits.get(key).push(Date.now()); };
const dbUsable = () => !!supabaseAdmin && (dbOk || Date.now() > dbRetryAt);
const fail = () => { dbOk = false; dbRetryAt = Date.now() + 60000; };

export async function countHits(key) {
  const mem = memCount(key);
  if (!dbUsable()) return mem;
  try {
    const { count, error } = await supabaseAdmin.from("rate_hits").select("id", { count: "exact", head: true }).eq("key", key).gte("at", new Date(Date.now() - WINDOW_MS).toISOString());
    if (error) { fail(); return mem; }
    dbOk = true;
    return Math.max(count || 0, mem);
  } catch { fail(); return mem; }
}

export async function addHit(key) {
  memAdd(key);
  if (!dbUsable()) return;
  try {
    const { error } = await supabaseAdmin.from("rate_hits").insert({ key });
    if (error) { fail(); return; }
    dbOk = true;
    if (Math.random() < 0.02) await supabaseAdmin.from("rate_hits").delete().lt("at", new Date(Date.now() - 86400000).toISOString());   // purge now and then
  } catch { fail(); }
}
export const clientIp = (request) => (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
