// Round 837 — approved "ways of asking" (table tg_ask_aliases). applyAliases rewrites the normalized question so the existing rules fire.
import { norm } from "./chatParse";

let cache = { at: 0, rows: [] };
export const normPhrase = (s) => norm(String(s || "")).replace(/\s+/g, " ").trim();

export async function loadAliases(db) {
  if (Date.now() - cache.at < 60000) return cache.rows;
  const { data, error } = await db.from("tg_ask_aliases").select("phrase, replacement").eq("status", "approved").limit(500);
  cache = { at: Date.now(), rows: error ? [] : (data || []).sort((a, b) => b.phrase.length - a.phrase.length) };   // longest phrase first
  return cache.rows;
}
export const clearAliasCache = () => { cache = { at: 0, rows: [] }; };

// q is the normalized question with a space on both ends, like in askFriday
export async function applyAliases(db, q) {
  let out = q;
  for (const a of await loadAliases(db).catch(() => [])) {
    const p = ` ${a.phrase} `;
    if (out.includes(p)) out = out.replace(p, ` ${normPhrase(a.replacement)} `);
  }
  return out;
}
