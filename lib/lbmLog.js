// Round 831 — our own "who used LabelMaster" log (LBM cannot tell people apart behind a server key, and the OAuth route only shows the account).
// ONE ROW PER PERSON PER RELEASE PER DAY; each row holds a tiny entry per action: { n, ok, fail, at }. Never throws: logging must not block the real work.
// Needs sql/pending/add-round831-lbm-api-log.sql (if the table is missing the call is silently skipped).
const ZERO = "-";
const vnDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const vnTime = (d = new Date()) => d.toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false });
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));

// who may WRITE to LabelMaster through the shared server key (the future server-to-server route); the per-person OAuth route keeps its own rules
export function canWriteLbm(me) {
  return !!me && (["dev", "admin", "superadmin", "teamleader"].includes(me.role) || me.segment === "AR");
}

export async function logLbm(supabase, { actor, releaseId, productId, via = "oauth", action, ok = true }) {
  try {
    if (!supabase || !action) return;
    const day = vnDay();
    const a = isUuid(actor) ? actor : null, r = isUuid(releaseId) ? releaseId : null;
    const key = `${day}|${a || ZERO}|${r || ZERO}`;
    const { data: cur } = await supabase.from("lbm_api_log").select("entries, lbm_product_id").eq("key", key).maybeSingle();
    const entries = { ...(cur?.entries || {}) };
    const e = entries[action] || { n: 0, ok: 0, fail: 0 };
    entries[action] = { n: (e.n || 0) + 1, ok: (e.ok || 0) + (ok ? 1 : 0), fail: (e.fail || 0) + (ok ? 0 : 1), at: vnTime() };
    const pid = Number(productId);
    await supabase.from("lbm_api_log").upsert({
      key, day, actor: a, release_id: r, via: a ? via : "system",
      lbm_product_id: Number.isInteger(pid) && pid > 0 ? pid : (cur?.lbm_product_id || null),
      entries, updated_at: new Date().toISOString(),
    }, { onConflict: "key" });
  } catch { /* never block the real work */ }
}
