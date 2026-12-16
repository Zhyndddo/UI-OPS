// Round 837 — daily review of what people ask Friday. Auth: Authorization: Bearer <FRIDAY_RELAY_TOKEN> (same token as friday-relay; fails closed).
//   GET  -> { since, questions:[{question, n, outcome, rating, picked}], approved:[{phrase, replacement}], pending, supported }  (last 24 h, deduplicated)
//   POST { suggestions:[{ phrase, replacement, example, reason }] } -> stored as status "suggested" for a person to confirm in /friday-aliases
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { normPhrase } from "../../../lib/tgAliases";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const SUPPORTED = [
  "<bài> thiếu gì / ai là PIC <bài> / tình trạng <bài>", "tuần này | ngày mai | tháng này phát hành", "việc của <tên> / <tên> đang làm gì", "quá hạn",
  "bài sắp ra của <nghệ sĩ> / <nghệ sĩ> có bài nào", "ticket <bài>", "label <tên> có hợp đồng chưa", "upload youtube hôm nay | tuần này", "bài nào đang pending",
];

function authed(request) {
  const t = process.env.FRIDAY_RELAY_TOKEN;
  return !!t && (request.headers.get("authorization") || "") === `Bearer ${t}`;
}

export async function GET(request) {
  if (!authed(request)) return NextResponse.json({ error: "Not authorized." }, { status: 401, headers: noStore });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const hours = Math.min(168, Math.max(1, parseInt(new URL(request.url).searchParams.get("hours"), 10) || 24));
  const since = new Date(Date.now() - hours * 3600000).toISOString();
  const { data: rows } = await supabaseAdmin.from("tg_ask_log").select("question, outcome, rating, picked").gte("created_at", since).order("created_at", { ascending: false }).limit(800);
  const groups = new Map();
  for (const r of rows || []) {
    const k = normPhrase(r.question).slice(0, 120);
    const g = groups.get(k) || { question: String(r.question || "").replace(/\s+/g, " ").slice(0, 200), n: 0, outcome: r.outcome, rating: null, picked: null };
    g.n += 1; if (r.rating != null) g.rating = r.rating; if (r.picked) g.picked = r.picked;
    if (r.outcome === "miss") g.outcome = "miss";
    groups.set(k, g);
  }
  const { data: ap } = await supabaseAdmin.from("tg_ask_aliases").select("phrase, replacement").eq("status", "approved").limit(500);
  const { count } = await supabaseAdmin.from("tg_ask_aliases").select("id", { count: "exact", head: true }).eq("status", "suggested");
  return NextResponse.json({ since, hours, total_asks: (rows || []).length, questions: [...groups.values()].sort((a, b) => b.n - a.n).slice(0, 150), approved: ap || [], pending_suggestions: count || 0, supported: SUPPORTED }, { headers: noStore });
}

export async function POST(request) {
  if (!authed(request)) return NextResponse.json({ error: "Not authorized." }, { status: 401, headers: noStore });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const list = (Array.isArray(b?.suggestions) ? b.suggestions : []).slice(0, 20);
  const rows = [], seen = new Set();
  for (const s of list) {
    const phrase = normPhrase(s?.phrase), replacement = normPhrase(s?.replacement);
    if (phrase.length < 3 || phrase.length > 80 || replacement.length < 2 || replacement.length > 120 || phrase === replacement || seen.has(phrase)) continue;
    seen.add(phrase);
    rows.push({ phrase, replacement, status: "suggested", source: "claude", example: String(s?.example || "").slice(0, 300) || null, reason: String(s?.reason || "").slice(0, 300) || null });
  }
  if (!rows.length) return NextResponse.json({ ok: true, added: 0, skipped: list.length }, { headers: noStore });
  const { data: have } = await supabaseAdmin.from("tg_ask_aliases").select("phrase").in("phrase", rows.map((r) => r.phrase)).neq("status", "rejected");
  const taken = new Set((have || []).map((x) => x.phrase));
  const fresh = rows.filter((r) => !taken.has(r.phrase));
  if (fresh.length) { const { error } = await supabaseAdmin.from("tg_ask_aliases").insert(fresh); if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore }); }
  return NextResponse.json({ ok: true, added: fresh.length, skipped: list.length - fresh.length }, { headers: noStore });
}
