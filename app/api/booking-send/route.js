// Round 794 — AR side of "Booking gửi Marketing" (signed-in AR / admin / dev only).
//   GET  ?release_id=<id>                               -> { release, packageName, locked, lines, sentMap, history, last, lyrics, text? }
//   POST { action:"preview"|"send", release_id, line_ids[], extra, link_sound, audio_cut, resend? }  -> preview: { html } · send: posts to Telegram after the AR confirmed
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { loadBookingContext, buildBookingText, sendBooking } from "../../../lib/bookingSend";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));

async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  if (!(await caller(request))) return NextResponse.json({ error: "Chỉ AR / admin mới gửi được booking." }, { status: 403, headers: noStore });
  const id = new URL(request.url).searchParams.get("release_id");
  if (!isUuid(id)) return NextResponse.json({ error: "Bad release id." }, { status: 400, headers: noStore });
  const ctx = await loadBookingContext(supabaseAdmin, id);
  if (!ctx) return NextResponse.json({ error: "Release not found." }, { status: 404, headers: noStore });
  const { release, ...rest } = ctx;
  return NextResponse.json({ release: { id: release.id, did: release.did, title: release.title, artist: release.main_artist, label: ctx.labelName, drive_link: release.drive_link }, ...rest }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Chỉ AR / admin mới gửi được booking." }, { status: 403, headers: noStore });
  const b = await request.json().catch(() => ({}));
  if (!isUuid(b.release_id)) return NextResponse.json({ error: "Bad release id." }, { status: 400, headers: noStore });
  const ctx = await loadBookingContext(supabaseAdmin, b.release_id);
  if (!ctx) return NextResponse.json({ error: "Release not found." }, { status: 404, headers: noStore });
  const lineIds = (Array.isArray(b.line_ids) ? b.line_ids : []).filter((x) => ctx.lines.some((l) => l.id === x));
  const formKeys = (Array.isArray(b.form_keys) ? b.form_keys : []).filter((x) => (ctx.formItems || []).some((f) => f.key === x));
  const input = { lineIds, formKeys, extra: String(b.extra || "").slice(0, 1500), linkSound: String(b.link_sound || "").slice(0, 600), audioCut: String(b.audio_cut || "").slice(0, 600), lyricsLink: String(b.lyrics_link || "").slice(0, 600) };
  if (b.action === "preview") return NextResponse.json({ html: buildBookingText(ctx, input).html }, { headers: noStore });
  if (b.action !== "send") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (!ctx.locked) return NextResponse.json({ error: "Nghệ sĩ chưa chốt gói — chưa gửi được booking." }, { status: 400, headers: noStore });
  if (!lineIds.length && !formKeys.length && !input.extra.trim()) return NextResponse.json({ error: "Hãy tick ít nhất một hạng mục (hoặc ghi hạng mục khác)." }, { status: 400, headers: noStore });
  if (!b.resend) {
    const again = lineIds.filter((x) => ctx.sentMap[x]);
    if (again.length) return NextResponse.json({ error: "Có hạng mục đã gửi trước đó. Bật “Cho phép gửi lại” nếu muốn gửi lại." }, { status: 400, headers: noStore });
  }
  const r = await sendBooking(supabaseAdmin, ctx, input, me);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status || 500, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
