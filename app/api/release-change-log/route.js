// Round 809 — dev-only read of the per-day "who changed what" log of one release.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";

export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || me.role !== "dev") return bad("Not authorized.", 403);
  let b = {};
  try { b = await request.json(); } catch { /* defaults */ }
  const id = String(b.releaseId || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad("Bad release id.");
  const { data, error } = await supabaseAdmin.from("release_change_log").select("day, changes").eq("release_id", id).order("day", { ascending: false }).limit(60);
  if (error) return bad(/relation|does not exist|schema cache/i.test(error.message) ? "Chưa chạy add-round809-release-change-log.sql trong Supabase." : error.message, 500);
  const ids = new Set();
  for (const r of data || []) for (const v of Object.values(r.changes || {})) if (v?.by) ids.add(v.by);
  const names = {};
  if (ids.size) {
    const { data: ps } = await supabaseAdmin.from("profiles").select("id, name, email").in("id", [...ids]);
    for (const p of ps || []) names[p.id] = p.name || p.email || p.id;
  }
  return NextResponse.json({ days: data || [], names });
}
