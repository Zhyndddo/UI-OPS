// Round 738 — POST { releaseId } (signed-in staff) -> { ok, untagged?, topic? } | { ok:false, error }
// Posts the "gửi Upload nha" request into the Upload group (tags Hiếu + Tâm). Called only when the sender ticked "also post to the Upload group".
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { postUploadNotice } from "../../../lib/tgUploadNotice";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

async function handle(request) {
  if (!supabaseAdmin) return NextResponse.json({ ok: false, error: "Server not configured." }, { status: 500 });
  const caller = await getCallerProfile(request);
  if (!caller) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const releaseId = String(b?.releaseId || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(releaseId)) return NextResponse.json({ ok: false, error: "releaseId missing." }, { status: 400 });
  const r = await postUploadNotice(supabaseAdmin, releaseId, caller.name || caller.email || "");
  return NextResponse.json(r, { status: r.ok ? 200 : 502 });
}

// Round 827 — an unexpected error answers with its reason (JSON) instead of a bare 500, and lands in the server log
export async function POST(request) {
  try { return await handle(request); }
  catch (e) { console.error("[release-upload-notice] failed:", e?.stack || e?.message); return NextResponse.json({ ok: false, error: "release-upload-notice: " + (e?.message || "unknown error") }, { status: 502 }); }
}
