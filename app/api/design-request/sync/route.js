// Round 898 — read the status / executor / dates of the not-yet-finished requests back from the sheet (BACKLOG) into design_requests.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { callDrive } from "../../../../lib/releaseDriveFolder";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const FINAL = ["COMPLETE", "REFUND", "ARCHIVED"];

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me) return bad("Not authorized.", 403);
  const { data: rows, error } = await supabaseAdmin.from("design_requests").select("id, code, status").not("status", "in", `(${FINAL.join(",")})`).order("requested_at", { ascending: false }).limit(200);
  if (error) return bad(error.message, 500);
  if (!rows?.length) return NextResponse.json({ ok: true, checked: 0, changed: 0 });
  const j = await callDrive({ action: "designStatus", codes: rows.map((r) => r.code) }, 50000);
  if (!j?.ok) return bad(j?.error ? `Sheet: ${j.error}` : "Apps Script chưa trả lời (bản v20?).", 502);
  let changed = 0;
  for (const r of rows) {
    const f = j.found?.[r.code];
    const patch = { synced_at: new Date().toISOString() };
    if (f) {
      Object.assign(patch, { status: String(f.status || "REQUEST").toUpperCase().slice(0, 12), executor: String(f.executor || "").slice(0, 80), received_at: f.received || "", processing_at: f.processing || "", completed_at: f.completed || "", refunded_at: f.refunded || "", archived_at: f.archived || "" });
      if (patch.status !== r.status) changed++;
    }
    await supabaseAdmin.from("design_requests").update(patch).eq("id", r.id);
  }
  return NextResponse.json({ ok: true, checked: rows.length, changed });
}
