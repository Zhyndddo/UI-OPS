// Round 834 — POST { action: "check", ticketIds? } | { action: "send", ticketId } (signed-in staff).
//   check: re-reads the YouTube status of the videos now (force) -> { ok, checked, changed, source, updated:[{id,video_status,checked_at,source}] }
//   send : posts the result link of one ticket to Telegram and ticks is_send -> { ok, sent_at }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { runStatusCheck, sendResult } from "../../../lib/youtubeUploadServer";

export const maxDuration = 55;
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const out = (j, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  try {
    if (!supabaseAdmin) return out({ ok: false, error: "Server not configured." }, 500);
    const me = await getCallerProfile(request);
    if (!me) return out({ ok: false, error: "Not signed in." }, 401);
    let b = {}; try { b = await request.json(); } catch { b = {}; }
    if (b.action === "check") {
      const ids = Array.isArray(b.ticketIds) ? b.ticketIds.filter((x) => UUID.test(String(x))).slice(0, 200) : null;
      const r = await runStatusCheck(supabaseAdmin, { ticketIds: ids && ids.length ? ids : null, force: true });
      return out(r, r.ok ? 200 : 502);
    }
    if (b.action === "send") {
      if (!UUID.test(String(b.ticketId || ""))) return out({ ok: false, error: "Bad request." }, 400);
      const r = await sendResult(supabaseAdmin, String(b.ticketId), me.name || me.email || "");
      return out(r, r.status || (r.ok ? 200 : 500));
    }
    return out({ ok: false, error: "Unknown action." }, 400);
  } catch (e) {
    console.error("[youtube-upload]", e.message);
    return out({ ok: false, error: e.message || "Lỗi." }, 500);
  }
}
