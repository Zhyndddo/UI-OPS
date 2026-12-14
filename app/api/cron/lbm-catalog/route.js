// Round 807 — daily FULL CATALOG from LabelMaster report 497. Called every 10 minutes between 08:00 and 10:50 Vietnam time by pg_cron
// (and once a day by Vercel as a backup). Does nothing once today's catalog is done. Same CRON_SECRET convention as the other cron routes.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { runLbmCatalog } from "../../../../lib/lbmCatalogIngest";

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
    return NextResponse.json(await runLbmCatalog(supabaseAdmin));
  } catch (e) {
    return NextResponse.json({ status: "error", error: e.message }, { status: 500 });
  }
}
