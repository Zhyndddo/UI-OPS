// Round 808 — dev-only year-end wrap-up numbers (read-only). The page turns them into the Excel workbook.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { buildYearEnd } from "../../../lib/yearEnd";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || me.role !== "dev") return bad("Not authorized.", 403);
  let b = {};
  try { b = await request.json(); } catch { /* defaults */ }
  const year = Number(b.year);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("Năm không hợp lệ.");
  try {
    return NextResponse.json(await buildYearEnd(supabaseAdmin, year));
  } catch (e) {
    return bad(e.message || "Lỗi.", 500);
  }
}
