// Round 837 — staff side of "Friday learns": list suggestions, approve / reject / edit, or type an instruction by hand. Same audience as pausing a product
// (AR team leader and above, admin, dev). Session token in Authorization: Bearer.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { canHoldRelease } from "../../../lib/permissions";
import { normPhrase, clearAliasCache } from "../../../lib/tgAliases";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

async function who(request) {
  if (!supabaseAdmin) return { err: bad("Server not configured.", 500) };
  const me = await getCallerProfile(request);
  if (!me) return { err: bad("Not signed in.", 401) };
  if (!canHoldRelease(me)) return { err: bad("Chỉ AR team leader trở lên, admin hoặc dev dùng được.", 403) };
  return { me };
}

export async function GET(request) {
  const w = await who(request); if (w.err) return w.err;
  const { data, error } = await supabaseAdmin.from("tg_ask_aliases").select("*").order("created_at", { ascending: false }).limit(300);
  if (error) return bad(error.message.includes("tg_ask_aliases") ? "Chưa chạy SQL add-round837-ask-aliases.sql." : error.message, 500);
  const since = new Date(Date.now() - 14 * 86400000).toISOString();
  const { data: miss } = await supabaseAdmin.from("tg_ask_log").select("question, created_at").eq("outcome", "miss").gte("created_at", since).order("created_at", { ascending: false }).limit(200);
  const g = new Map();
  for (const r of miss || []) { const k = normPhrase(r.question).slice(0, 100); const x = g.get(k) || { question: String(r.question || "").replace(/\s+/g, " ").slice(0, 160), n: 0 }; x.n += 1; g.set(k, x); }
  return NextResponse.json({ aliases: data || [], misses: [...g.values()].sort((a, b) => b.n - a.n).slice(0, 30) }, { headers: noStore });
}

export async function POST(request) {
  const w = await who(request); if (w.err) return w.err;
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const by = w.me.name || w.me.email || "";
  const now = new Date().toISOString();
  if (b?.action === "add") {   // a person types an instruction: "when someone writes <phrase>, treat it as <replacement>"
    const phrase = normPhrase(b.phrase), replacement = normPhrase(b.replacement);
    if (phrase.length < 3 || phrase.length > 80) return bad("Cụm từ cần 3–80 ký tự.");
    if (replacement.length < 2 || replacement.length > 120) return bad("Cách hiểu cần 2–120 ký tự.");
    if (phrase === replacement) return bad("Hai bên đang giống nhau.");
    const { error } = await supabaseAdmin.from("tg_ask_aliases").insert({ phrase, replacement, status: "approved", source: "manual", note: String(b.note || "").slice(0, 300) || null, decided_by: by, decided_at: now });
    if (error) return bad(error.code === "23505" ? "Cụm từ này đã có." : error.message, error.code === "23505" ? 409 : 500);
    clearAliasCache();
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  const id = parseInt(b?.id, 10);
  if (!id) return bad("id missing.");
  if (b?.action === "decide") {
    const status = b.status === "approved" ? "approved" : b.status === "rejected" ? "rejected" : null;
    if (!status) return bad("status must be approved or rejected.");
    const patch = { status, decided_by: by, decided_at: now, ...(b.note != null ? { note: String(b.note).slice(0, 300) || null } : {}) };
    if (b.replacement != null) { const r = normPhrase(b.replacement); if (r.length < 2 || r.length > 120) return bad("Cách hiểu cần 2–120 ký tự."); patch.replacement = r; }
    const { error } = await supabaseAdmin.from("tg_ask_aliases").update(patch).eq("id", id);
    if (error) return bad(error.code === "23505" ? "Cụm từ này đã có ở dòng khác." : error.message, 500);
    clearAliasCache();
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  return bad("Unknown action.");
}
