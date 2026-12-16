// Round 834 — hourly: refresh the video status of Upload YouTube tickets (pg_cron, see sql/pending/add-round834-youtube-status-cron.sql). Same CRON_SECRET convention as the other cron routes.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { runStatusCheck } from "../../../../lib/youtubeUploadServer";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization") || "";
    if (authHeader !== `Bearer ${cronSecret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured (missing SUPABASE_SERVICE_ROLE_KEY)." }, { status: 500 });
  try {
    const r = await runStatusCheck(supabaseAdmin, {});
    return NextResponse.json({ ...r, updated: undefined }, { status: r.ok ? 200 : 500 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
