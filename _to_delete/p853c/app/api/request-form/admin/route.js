import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { requestCode, requestTitle, requestStatusUrl, REQUEST_KINDS, buildRequestTicketData, needsDidLookup } from "../../../../lib/requestForm";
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
  if (!await caller(request)) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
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
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }
  const id = String(body.id || "");
  if (!UUID.test(id)) return NextResponse.json({ error: "Bad id." }, { status: 400, headers: noStore });
  const { data: sub } = await supabaseAdmin.from("request_submissions").select("*").eq("id", id).maybeSingle();
  if (!sub) return NextResponse.json({ error: "Kh\xF4ng t\xECm th\u1EA5y y\xEAu c\u1EA7u." }, { status: 404, headers: noStore });
  const p = sub.payload || {}, now = (/* @__PURE__ */ new Date()).toISOString(), code = requestCode(id);
  if (body.action === "reopen") {
    await supabaseAdmin.from("request_submissions").update({ status: "new", reject_reason: null }).eq("id", id).neq("status", "ticket");
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "reject") {
    const reason = String(body.reason || "").slice(0, 300);
    await supabaseAdmin.from("request_submissions").update({ status: "rejected", reject_reason: reason || null, handled_by: me.name || me.email, handled_at: now }).eq("id", id).neq("status", "ticket");
    let emailed2 = false;
    const m = rightsMailer();
    if (m && sub.contact_email) {
      try {
        await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: sub.contact_email, subject: `VIEENT \u2014 Y\xEAu c\u1EA7u ${code} ch\u01B0a \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn`, html: `<div style="font-family:Arial,sans-serif;font-size:14px"><p>Y\xEAu c\u1EA7u <b>${eh(requestTitle(p))}</b> (m\xE3 ${code}) ch\u01B0a th\u1EC3 x\u1EED l\xFD.${reason ? `<br><b>L\xFD do:</b> ${eh(reason)}` : ""}</p><p>B\u1EA1n c\xF3 th\u1EC3 g\u1EEDi l\u1EA1i y\xEAu c\u1EA7u \u0111\xE3 ch\u1EC9nh s\u1EEDa t\u1EA1i c\xF9ng \u0111\u01B0\u1EDDng link form.</p><p>Xem t\xECnh tr\u1EA1ng: <a href="${requestStatusUrl(process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com", code)}">${code}</a></p></div>` });
        emailed2 = true;
      } catch (e) {
        console.error("[request reject mail]", e.message);
      }
    }
    return NextResponse.json({ ok: true, emailed: emailed2 }, { headers: noStore });
  }
  if (body.action !== "convert") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (sub.status === "ticket") return NextResponse.json({ error: "Y\xEAu c\u1EA7u n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA1o ticket r\u1ED3i." }, { status: 400, headers: noStore });
  const key = REQUEST_KINDS[sub.kind]?.ticket;
  const { data: tab } = await supabaseAdmin.from("ticket_tabs").select("id, default_status").eq("key", key).single();
  if (!tab) return NextResponse.json({ error: `Kh\xF4ng t\xECm th\u1EA5y lo\u1EA1i ticket "${key}".` }, { status: 500, headers: noStore });
  const who = `${p.sender_name} \xB7 ${p.sender_role} \xB7 ${p.contact_email} \xB7 Label ${p.label}`;
  let did = "";
  if (needsDidLookup(sub.kind) && p.ten_bai) {
    const esc = (x) => String(x || "").replace(/[%_\\]/g, "");
    const { data: hits } = await supabaseAdmin.from("releases").select("did").ilike("title", esc(p.ten_bai)).ilike("main_artist", `%${esc(p.artist)}%`).limit(2);
    if ((hits || []).length === 1) did = hits[0].did || "";
  }
  const data = buildRequestTicketData(sub, who, code, did);
  const { data: claimed } = await supabaseAdmin.from("request_submissions").update({ status: "ticket", handled_by: me.name || me.email, handled_at: now }).eq("id", id).neq("status", "ticket").select("id");
  if (!claimed?.length) return NextResponse.json({ error: "Y\xEAu c\u1EA7u n\xE0y v\u1EEBa \u0111\u01B0\u1EE3c ng\u01B0\u1EDDi kh\xE1c t\u1EA1o ticket r\u1ED3i." }, { status: 409, headers: noStore });
  const undoClaim = () => supabaseAdmin.from("request_submissions").update({ status: sub.status, handled_by: sub.handled_by || null, handled_at: sub.handled_at || null }).eq("id", id);
  const { data: created, error } = await supabaseAdmin.from("tickets").insert({ tab_id: tab.id, data: { ...data, formCode: code }, status: tab.default_status, status_log: { [tab.default_status]: now }, requester_segment: null, requester_name: `${p.sender_name} (form c\xF4ng khai)`, requester_profile_id: null, pic_profile_id: me.id, pic_profile_ids: [me.id] }).select("id").single();
  if (error || !created) {
    await undoClaim().then(() => {
    }, () => {
    });
    return NextResponse.json({ error: `Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c ticket: ${error?.message || "unknown"}` }, { status: 500, headers: noStore });
  }
  await supabaseAdmin.from("request_submissions").update({ ticket_id: created.id }).eq("id", id);
  let emailed = false;
  const mm = rightsMailer();
  if (mm && sub.contact_email) {
    try {
      const url = requestStatusUrl(process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com", code);
      await mm.transport.sendMail({ from: mm.from, replyTo: mm.replyTo, to: sub.contact_email, subject: `VIEENT \u2014 Y\xEAu c\u1EA7u ${code} \u0111\xE3 \u0111\u01B0\u1EE3c ti\u1EBFp nh\u1EADn`, html: `<div style="font-family:Arial,sans-serif;font-size:14px"><p>Y\xEAu c\u1EA7u <b>${eh(requestTitle(p))}</b> (m\xE3 ${code}) \u0111\xE3 \u0111\u01B0\u1EE3c b\u1ED9 ph\u1EADn AR ti\u1EBFp nh\u1EADn v\xE0 \u0111ang \u0111\u01B0\u1EE3c x\u1EED l\xFD.</p><p>Theo d\xF5i t\xECnh tr\u1EA1ng: <a href="${url}">${url}</a> (nh\u1EADp m\xE3 ${code} v\xE0 email n\xE0y).</p></div>` });
      emailed = true;
    } catch (e) {
      console.error("[request convert mail]", e.message);
    }
  }
  await notifyArGroup(`<b>\u2705 Y\xEAu c\u1EA7u \u0111\xE3 t\u1EA1o ticket</b> \xB7 ${code}
${eh(REQUEST_KINDS[sub.kind].vi)} \u2014 ${eh(requestTitle(p))}
(${eh(p.sender_name)} \xB7 ${eh(p.label)}) \xB7 b\u1EDFi ${eh(me.name || me.email)}`);
  return NextResponse.json({ ok: true, ticket_id: created.id, emailed }, { headers: noStore });
}
