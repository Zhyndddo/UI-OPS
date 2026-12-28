// Round 833 — keeps the LabelMaster connection used by the daily catalog run alive (refreshes its token before it idles out).
// Called every 30 minutes by pg_cron (see sql/pending/add-round833-lbm-keepalive.sql). Same CRON_SECRET convention as the other cron routes.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { keepAliveLbm } from "../../../../lib/lbmCatalogIngest";

export const maxDuration = 60;   // Round 894 — the token refresh may now wait up to 35 s
export const dynamic = "force-dynamic";

export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization") || "";
    if (authHeader !== `Bearer ${cronSecret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured (missing SUPABASE_SERVICE_ROLE_KEY)." }, { status: 500 });
  try {
    return NextResponse.json(await keepAliveLbm(supabaseAdmin));
  } catch (e) {
    return NextResponse.json({ status: "error", error: e.message }, { status: 500 });
  }
}
