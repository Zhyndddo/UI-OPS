// Round 823 — AR side of the public request form. GET ?list=new|ticket|rejected|all ; POST { action: "convert"|"reject"|"reopen", id, reason }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { requestCode, requestTitle, REQUEST_KINDS } from "../../../../lib/requestForm";
import { rightsMailer } from "../../../../lib/mailer";
import { notifyArGroup, eh } from "../../../../lib/phaiSinhNotify";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  if (!(await caller(request))) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  const st = new URL(request.url).searchParams.get("list") || "new";
  let q = supabaseAdmin.from("request_submissions").select("*").order("created_at", { ascending: false }).limit(200);
  if (["new", "ticket", "rejected"].includes(st)) q = q.eq("status", st);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
  const { count } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("status", "new");
  return NextResponse.json({ rows: (data || []).map((r) => ({ ...r, code: requestCode(r.id) })), newCount: count || 0 }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const id = String(body.id || "");
  if (!UUID.test(id)) return NextResponse.json({ error: "Bad id." }, { status: 400, headers: noStore });
  const { data: sub } = await supabaseAdmin.from("request_submissions").select("*").eq("id", id).maybeSingle();
  if (!sub) return NextResponse.json({ error: "Không tìm thấy yêu cầu." }, { status: 404, headers: noStore });
  const p = sub.payload || {}, now = new Date().toISOString(), code = requestCode(id);

  if (body.action === "reopen") {
    await supabaseAdmin.from("request_submissions").update({ status: "new", reject_reason: null }).eq("id", id).neq("status", "ticket");
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "reject") {
    const reason = String(body.reason || "").slice(0, 300);
    await supabaseAdmin.from("request_submissions").update({ status: "rejected", reject_reason: reason || null, handled_by: me.name || me.email, handled_at: now }).eq("id", id).neq("status", "ticket");
    let emailed = false; const m = rightsMailer();
    if (m && sub.contact_email) {
      try { await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: sub.contact_email, subject: `VIEENT — Yêu cầu ${code} chưa được chấp nhận`, html: `<div style="font-family:Arial,sans-serif;font-size:14px"><p>Yêu cầu <b>${eh(requestTitle(p))}</b> (mã ${code}) chưa thể xử lý.${reason ? `<br><b>Lý do:</b> ${eh(reason)}` : ""}</p><p>Bạn có thể gửi lại yêu cầu đã chỉnh sửa tại cùng đường link form.</p></div>` }); emailed = true; }
      catch (e) { console.error("[request reject mail]", e.message); }
    }
    return NextResponse.json({ ok: true, emailed }, { headers: noStore });
  }
  if (body.action !== "convert") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (sub.status === "ticket") return NextResponse.json({ error: "Yêu cầu này đã được tạo ticket rồi." }, { status: 400, headers: noStore });
  const key = REQUEST_KINDS[sub.kind]?.ticket;
  const { data: tab } = await supabaseAdmin.from("ticket_tabs").select("id, default_status").eq("key", key).single();
  if (!tab) return NextResponse.json({ error: `Không tìm thấy loại ticket "${key}".` }, { status: 500, headers: noStore });
  const who = `${p.sender_name} · ${p.sender_role} · ${p.contact_email} · Label ${p.label}`;
  let data;
  if (sub.kind === "manual_claim") data = { label: p.label, tenBai: p.ten_bai, artist: p.artist, claimTimestamp: p.claim_timestamp || "", url: p.url, note: [p.note, `Từ form công khai ${code} — ${who}`].filter(Boolean).join("\n") };
  else if (sub.kind === "takedown") data = { request: `Gỡ bài: ${p.ten_bai} — ${p.artist}`, chiTiet: [`Link cần gỡ:\n${p.url}`, `Lý do: ${p.reason}`, p.note, `Từ form công khai ${code} — ${who}`].filter(Boolean).join("\n\n") };
  else data = { request: p.title, chiTiet: [p.note, p.url && `Link: ${p.url}`, `Từ form công khai ${code} — ${who}`].filter(Boolean).join("\n\n") };
  const { data: created, error } = await supabaseAdmin.from("tickets").insert({ tab_id: tab.id, data, status: tab.default_status, status_log: { [tab.default_status]: now }, requester_segment: null, requester_name: `${p.sender_name} (form công khai)`, requester_profile_id: null }).select("id").single();
  if (error || !created) return NextResponse.json({ error: `Không tạo được ticket: ${error?.message || "unknown"}` }, { status: 500, headers: noStore });
  await supabaseAdmin.from("request_submissions").update({ status: "ticket", ticket_id: created.id, handled_by: me.name || me.email, handled_at: now }).eq("id", id);
  await notifyArGroup(`<b>✅ Yêu cầu đã tạo ticket</b> · ${code}\n${eh(REQUEST_KINDS[sub.kind].vi)} — ${eh(requestTitle(p))}\n(${eh(p.sender_name)} · ${eh(p.label)}) · bởi ${eh(me.name || me.email)}`);
  return NextResponse.json({ ok: true, ticket_id: created.id }, { headers: noStore });
}
