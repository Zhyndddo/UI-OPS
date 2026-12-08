// Round 791 — sends the Link Share / Smartlink notices that are due (3 minutes after the last edit). Called every minute by pg_cron.
// Auth: Authorization: Bearer <CRON_SECRET> (fails closed).
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { telegramConfigured } from "../../../../lib/telegram";
import { processLinkNotices } from "../../../../lib/tgLinkNotice";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

async function run(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || (request.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  if (!telegramConfigured()) return NextResponse.json({ skipped: "Telegram not configured." });
  try { return NextResponse.json(await processLinkNotices(supabaseAdmin)); } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
export const GET = run;
export const POST = run;
