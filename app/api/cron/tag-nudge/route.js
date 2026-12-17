// Round 840 — hourly: ask opted-in people whether to remind them of tags they have not answered (pg_cron → this route).
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { runTagNudge } from "../../../../lib/tgTagNudge";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || (request.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not authorized." }, { status: 401 });   // fails closed
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  try { return NextResponse.json(await runTagNudge()); } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
