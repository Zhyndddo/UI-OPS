// Round 831 — dev / admin read of the "who used LabelMaster" log (lib/lbmLog.js). GET ?from=YYYY-MM-DD&to=YYYY-MM-DD&actor=<profile id>&q=<text>
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";

export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));

export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || !["dev", "admin", "superadmin"].includes(me.role)) return bad("Not authorized.", 403);
  const q = new URL(request.url).searchParams;
  let query = supabaseAdmin.from("lbm_api_log").select("day, actor, release_id, lbm_product_id, via, entries, updated_at").order("day", { ascending: false }).order("updated_at", { ascending: false }).limit(500);
  if (isDay(q.get("from"))) query = query.gte("day", q.get("from"));
  if (isDay(q.get("to"))) query = query.lte("day", q.get("to"));
  if (/^[0-9a-f-]{36}$/i.test(q.get("actor") || "")) query = query.eq("actor", q.get("actor"));
  const { data, error } = await query;
  if (error) return bad(/relation|does not exist|schema cache/i.test(error.message) ? "Chưa chạy add-round831-lbm-api-log.sql trong Supabase." : error.message, 500);
  const aIds = [...new Set((data || []).map((r) => r.actor).filter(Boolean))], rIds = [...new Set((data || []).map((r) => r.release_id).filter(Boolean))];
  const [ps, rs] = await Promise.all([
    aIds.length ? supabaseAdmin.from("profiles").select("id, name, email").in("id", aIds) : { data: [] },
    rIds.length ? supabaseAdmin.from("releases").select("id, did, title, main_artist").in("id", rIds) : { data: [] },
  ]);
  const pm = new Map((ps.data || []).map((p) => [p.id, p])), rm = new Map((rs.data || []).map((r) => [r.id, r]));
  let rows = (data || []).map((r) => ({ ...r, who: r.actor ? (pm.get(r.actor)?.name || pm.get(r.actor)?.email || r.actor) : "hệ thống", release: rm.get(r.release_id) || null }));
  const text = (q.get("q") || "").trim().toLowerCase();
  if (text) rows = rows.filter((r) => `${r.who} ${r.release?.did || ""} ${r.release?.title || ""} ${r.release?.main_artist || ""} ${r.lbm_product_id || ""} ${Object.keys(r.entries || {}).join(" ")}`.toLowerCase().includes(text));
  return NextResponse.json({ rows });
}
