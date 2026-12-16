// Round 823 — PUBLIC request form (no login): Manual claim / Gỡ bài / Khác. Stored in request_submissions, AR turns it into a ticket.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { randomUUID } from "crypto";
import { cleanRequestForm, requestCode, requestTitle, requestStatusUrl, REQUEST_KINDS } from "../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { rightsMailer } from "../../../lib/mailer";
import { notifyArGroup, eh } from "../../../lib/phaiSinhNotify";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("rqform:" + ip) >= 8) return NextResponse.json({ error: "Bạn gửi quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const c = cleanRequestForm(body.form);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400, headers: noStore });
  const d = c.data;
  await addHit("rqform:" + ip);
  // Round 838 — the in-memory counter above resets on every serverless instance, and the form e-mails a confirmation to whatever address is typed:
  // also cap by address in the database (5 per hour) so the form cannot be used to flood someone's inbox.
  try {
    const { count: recent } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("contact_email", d.contact_email).gte("created_at", new Date(Date.now() - 3600000).toISOString());
    if ((recent || 0) >= 5) return NextResponse.json({ error: "Email này đã gửi quá nhiều yêu cầu trong 1 giờ, hãy thử lại sau." }, { status: 429, headers: noStore });
  } catch (e) { /* never block the form on this check */ }
  // Round 832 — the id is made here so the tracking code can be stored with the row (the public status page looks a request up by code + email).
  // If the `code` column does not exist yet (SQL not run) the insert is retried without it: the form must never break.
  const id = randomUUID(), row = { id, kind: d.kind, sender_name: d.sender_name, sender_role: d.sender_role, contact_email: d.contact_email, label: d.label, payload: d };
  let { data, error } = await supabaseAdmin.from("request_submissions").insert({ ...row, code: requestCode(id) }).select("id").single();
  if (error && /column .*code|'code'/i.test(error.message || "")) ({ data, error } = await supabaseAdmin.from("request_submissions").insert(row).select("id").single());
  if (error || !data) {
    console.error("request-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu), vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  }
  const code = requestCode(data.id), kindName = REQUEST_KINDS[d.kind].vi, title = requestTitle(d);
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
  const statusUrl = requestStatusUrl(base, code);
  const tg = notifyArGroup(`<b>📨 Yêu cầu mới từ đối tác</b> · ${code}\n${eh(kindName)} — ${eh(title)}\n${eh(d.sender_name)} · ${eh(d.label)}\n${base}/tickets/yeu-cau-doi-tac?code=${code}`);
  const mail = (async () => {
    const m = rightsMailer(); if (!m) return false;
    try {
      await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: d.contact_email, subject: `VIEENT — Đã nhận yêu cầu ${code}: ${title}`.slice(0, 150),
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT đã nhận yêu cầu <b>${eh(kindName)}</b> của bạn. Mã tham chiếu: <b style="font-size:16px">${code}</b></p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>Bộ phận AR sẽ kiểm tra và liên hệ lại qua email này nếu cần bổ sung. Khi cần hỏi, hãy ghi kèm mã ${code}.</p><p>Theo dõi tình trạng yêu cầu: <a href="${statusUrl}">${statusUrl}</a> (nhập mã ${code} và email này).</p></div>` });
      return true;
    } catch (e) { console.error("[request-form mail]", e.message); return false; }
  })();
  const [, emailed] = await Promise.all([tg, mail]);
  return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
}
