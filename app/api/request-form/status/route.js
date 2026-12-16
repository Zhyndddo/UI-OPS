// Round 832 — PUBLIC status lookup for a request sent through /newrequest. POST { code, email } -> { found, code, kind, title, created_at, view:{step,label,tone}, reject_reason?, handled_at? }
// The code alone is not enough (8 hex characters): the e-mail the request was sent with must match too, and lookups are rate limited.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { REQUEST_KINDS, requestTitle, requestStatusView, EMAIL_RE } from "../../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const miss = () => NextResponse.json({ found: false }, { headers: noStore });

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("rqstatus:" + ip) >= 20) return NextResponse.json({ error: "Bạn tra cứu quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("rqstatus:" + ip);
  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const code = String(b.code || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
  if (!/^RQ-[0-9A-F]{8}$/.test(code) || !EMAIL_RE.test(email)) return NextResponse.json({ error: "Nhập đúng mã yêu cầu (dạng RQ-XXXXXXXX) và email đã dùng khi gửi." }, { status: 400, headers: noStore });
  const { data: sub, error } = await supabaseAdmin.from("request_submissions").select("id, kind, status, created_at, handled_at, reject_reason, ticket_id, contact_email, payload").eq("code", code).maybeSingle();
  if (error) return NextResponse.json({ error: /column .*code|does not exist/i.test(error.message || "") ? "Hệ thống chưa sẵn sàng, vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  if (!sub || String(sub.contact_email || "").toLowerCase() !== email) return miss();   // same answer for "no such code" and "wrong e-mail"
  let ticketStatus = "";
  if (sub.ticket_id) { const { data: t } = await supabaseAdmin.from("tickets").select("status").eq("id", sub.ticket_id).maybeSingle(); ticketStatus = t?.status || ""; }
  const p = sub.payload || {};
  return NextResponse.json({ found: true, code, kind: REQUEST_KINDS[sub.kind]?.vi || sub.kind, title: requestTitle(p), created_at: sub.created_at, handled_at: sub.handled_at,
    reject_reason: sub.status === "rejected" ? sub.reject_reason || "" : "", view: requestStatusView(sub, ticketStatus) }, { headers: noStore });
}
