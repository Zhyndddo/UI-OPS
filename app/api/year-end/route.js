// Round 808 — dev-only year-end wrap-up numbers (read-only). The page turns them into the Excel workbook.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { buildYearEnd } from "../../../lib/yearEnd";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Round 892 — the last calculated report is kept in year_end_cache so everyone sees it without recalculating.
export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me) return bad("Not authorized.", 403);   // Round 893 — any signed-in app user may read the report
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("Năm không hợp lệ.");
  const { data, error } = await supabaseAdmin.from("year_end_cache").select("data, generated_at, generated_by").eq("year", year).maybeSingle();
  if (error) return NextResponse.json({ cached: null, cacheOff: true });   // table not created yet: the page still works, just without a saved copy
  return NextResponse.json({ cached: data ? { data: data.data, generatedAt: data.generated_at, by: data.generated_by || "" } : null });
}

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me) return bad("Not authorized.", 403);   // Round 893 — any signed-in app user may (re)calculate; it only reads the app's own tables and saves the shared copy
  let b = {};
  try { b = await request.json(); } catch { /* defaults */ }
  const year = Number(b.year);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("Năm không hợp lệ.");
  try {
    const report = await buildYearEnd(supabaseAdmin, year);
    const by = String(me.full_name || me.name || me.email || "").slice(0, 80);
    const { error } = await supabaseAdmin.from("year_end_cache").upsert({ year, data: report, generated_at: report.generatedAt, generated_by: by }, { onConflict: "year" });
    return NextResponse.json({ ...report, _cache: { saved: !error, by } });
  } catch (e) {
    return bad(e.message || "Lỗi.", 500);
  }
}
