import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { buildYearEnd } from "../../../lib/yearEnd";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || me.role !== "dev") return bad("Not authorized.", 403);
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("N\u0103m kh\xF4ng h\u1EE3p l\u1EC7.");
  const { data, error } = await supabaseAdmin.from("year_end_cache").select("data, generated_at, generated_by").eq("year", year).maybeSingle();
  if (error) return NextResponse.json({ cached: null, cacheOff: true });
  return NextResponse.json({ cached: data ? { data: data.data, generatedAt: data.generated_at, by: data.generated_by || "" } : null });
}
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || me.role !== "dev") return bad("Not authorized.", 403);
  let b = {};
  try {
    b = await request.json();
  } catch {
  }
  const year = Number(b.year);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("N\u0103m kh\xF4ng h\u1EE3p l\u1EC7.");
  try {
    const report = await buildYearEnd(supabaseAdmin, year);
    const by = String(me.full_name || me.name || me.email || "").slice(0, 80);
    const { error } = await supabaseAdmin.from("year_end_cache").upsert({ year, data: report, generated_at: report.generatedAt, generated_by: by }, { onConflict: "year" });
    return NextResponse.json({ ...report, _cache: { saved: !error, by } });
  } catch (e) {
    return bad(e.message || "L\u1ED7i.", 500);
  }
}
