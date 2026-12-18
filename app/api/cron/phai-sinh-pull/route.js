// Round 764 — copies the Drive links of public Phái sinh forms into the form's Drive folder, a few files per run.
//   GET /api/cron/phai-sinh-pull   (pg_cron every 2 minutes)   Authorization: Bearer <CRON_SECRET>
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { runPull } from "../../../../lib/phaiSinhPull";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || (request.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  const { data, error } = await supabaseAdmin.from("phai_sinh_submissions").select("id, demo:payload->>_demo").eq("payload->_pull->>pending", "true").order("created_at", { ascending: true }).limit(3);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const real = (data || []).filter((r) => r.demo !== "true");   // Round 854 — demo forms are never pulled (they have no pull plan anyway)
  if (!real.length) return NextResponse.json({ skipped: "Nothing to pull.", count: 0 });
  const started = Date.now();
  const out = [];
  for (const r of real) {
    const left = 52000 - (Date.now() - started);
    if (left < 15000) break;
    out.push({ id: r.id, ...(await runPull(supabaseAdmin, r, Math.min(38000, left - 12000))) });
  }
  return NextResponse.json({ count: out.length, out });
}
