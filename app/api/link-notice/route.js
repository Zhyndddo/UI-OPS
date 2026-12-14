// Round 815 — POST { releaseId, kind: "link_share" | "smartlink", seen? } (signed-in staff) -> { ok, tagged? } | { ok:false, error }
// The "Gửi Telegram" button next to a product's Link Share / Smartlink: posts the hand-written message to Telegram through Friday, tagging the AR PIC.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { sendLinkNoticeNow } from "../../../lib/tgLinkNotice";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ ok: false, error: "Server not configured." }, { status: 500 });
  const caller = await getCallerProfile(request);
  if (!caller) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const releaseId = String(b?.releaseId || "");
  if (!UUID.test(releaseId) || !["link_share", "smartlink"].includes(b?.kind)) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  const r = await sendLinkNoticeNow(supabaseAdmin, releaseId, b.kind, b.seen == null ? null : String(b.seen));
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
