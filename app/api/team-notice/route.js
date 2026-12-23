// Round 783 — POST { type: "upload_sent" | "media_booking", releaseId, ticketId?, variant? } (signed-in staff) -> { ok, skipped? }
// Posts the team-action notice to its own Telegram group (env TELEGRAM_NOTICE_UPLOAD_SENT / TELEGRAM_NOTICE_MEDIA_BOOKING). Best effort; the page never waits on it.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { postNotice, noticeRoutes } from "../../../lib/tgNotice";
import { uploadSentText, mediaBookingText } from "../../../lib/teamNotices";
import { picTag } from "../../../lib/tgLinkNotice";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPES = { upload_sent: "upload_sent", media_booking: "media_booking" };
// Round 795 — destination: TELEGRAM_NOTICE_<TYPE> (chat[:topic]) first; else an entry "<type>=chat:topic" in TELEGRAM_TICKET_TOPICS (the same list the ticket notices use)
function routesFor(type) {
  const own = noticeRoutes(type);
  if (own.length) return own;
  for (const part of String(process.env.TELEGRAM_TICKET_TOPICS || "").split(/[,;\n]+/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim().toLowerCase().replace(/-/g, "_") === type) {
      const [a, b] = part.slice(i + 1).trim().split(":");
      if (b !== undefined && /^-?\d+$/.test(a.trim())) return [{ chat: a.trim(), topic: parseInt(b, 10) || null }];
    }
  }
  return [];
}

async function handle(request) {
  if (!supabaseAdmin) return NextResponse.json({ ok: false, error: "Server not configured." }, { status: 500 });
  const caller = await getCallerProfile(request);
  if (!caller) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const type = TYPES[b?.type];
  const releaseId = String(b?.releaseId || "");
  if (!type || !UUID.test(releaseId)) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  const routes = routesFor(type);
  if (!routes.length) return NextResponse.json({ ok: true, skipped: "no Telegram route set for this notice" });
  const { data: rel } = await supabaseAdmin.from("releases").select("id, did, title, main_artist, label, release_date, release_time, link_lbm, ar_pic_profile_id").eq("id", releaseId).maybeSingle();
  if (!rel) return NextResponse.json({ ok: false, error: "Release not found." }, { status: 404 });
  const sender = caller.name || caller.email || "";
  let text;
  if (type === "upload_sent") {   // Round 825 — tag the AR PIC and carry the marketing / proposal answers of the partner form
    let pic = "", answers = null;
    try {   // the extras never stop the notice itself
      const [p, form] = await Promise.all([
        picTag(supabaseAdmin, rel.ar_pic_profile_id).catch(() => ""),
        supabaseAdmin.from("release_info_forms").select("answers, status").eq("release_id", releaseId).in("status", ["submitted", "confirmed"]).order("updated_at", { ascending: false }).limit(1).maybeSingle().then((r) => r.data).catch(() => null),
      ]);
      pic = p; answers = form?.answers || null;
    } catch (e) { console.error("[team-notice extras]", e.message); }
    try { text = uploadSentText(rel, sender, pic, answers); }
    catch (e) { console.error("[team-notice text]", e.message); text = uploadSentText(rel, sender); }
  }
  else {
    let ticketId = UUID.test(String(b?.ticketId || "")) ? String(b.ticketId) : "";
    if (!ticketId && rel.did) {
      const { data: tab } = await supabaseAdmin.from("ticket_tabs").select("id").eq("key", "media_booking").maybeSingle();
      if (tab) { const { data: t } = await supabaseAdmin.from("tickets").select("id").eq("tab_id", tab.id).eq("data->>releaseId", rel.did).is("deleted_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle(); ticketId = t?.id || ""; }
    }
    const mbPic = await picTag(supabaseAdmin, rel.ar_pic_profile_id).catch(() => "");
    let mbAnswers = null;   // Round 878 — same form rows as the OPS notice
    try { const { data: fm } = await supabaseAdmin.from("release_info_forms").select("answers").eq("release_id", releaseId).in("status", ["submitted", "confirmed"]).order("updated_at", { ascending: false }).limit(1).maybeSingle(); mbAnswers = fm?.answers || null; } catch { /* rows are extras */ }
    text = mediaBookingText(rel, ticketId, String(b?.variant || "new"), sender, null, mbPic, mbAnswers);
  }
  const r = await postNotice(type, text, { onlyIfRouted: true, routes });
  return NextResponse.json(r.ok ? { ok: true, sent: r.sent } : { ok: false, error: r.error }, { status: r.ok ? 200 : 502 });
}

// Round 827 — any unexpected error answers with the reason (JSON) instead of a bare 500, and lands in the server log
export async function POST(request) {
  try { return await handle(request); }
  catch (e) { console.error("[team-notice] failed:", e?.stack || e?.message); return NextResponse.json({ ok: false, error: "team-notice: " + (e?.message || "unknown error") }, { status: 502 }); }
}
