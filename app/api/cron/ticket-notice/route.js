// Round 786 — delivers queued ticket notices. Called instantly by the DB trigger (pg_net) and every minute by pg_cron.
// Auth: Authorization: Bearer <CRON_SECRET> (fails closed).
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { telegramConfigured } from "../../../../lib/telegram";
import { processTicketNotices } from "../../../../lib/ticketNotice";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

async function run(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || (request.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  if (!telegramConfigured()) return NextResponse.json({ skipped: "Telegram not configured." });
  try { return NextResponse.json(await processTicketNotices(supabaseAdmin)); } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
export const GET = run;
export const POST = run;
