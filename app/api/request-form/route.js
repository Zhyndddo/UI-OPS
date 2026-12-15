// Round 823 — PUBLIC request form (no login): Manual claim / Gỡ bài / Khác. Stored in request_submissions, AR turns it into a ticket.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { cleanRequestForm, requestCode, requestTitle, REQUEST_KINDS } from "../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { rightsMailer } from "../../../lib/mailer";
import { notifyArGroup, eh } from "../../../lib/phaiSinhNotify";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (countHits("rqform:" + ip) >= 8) return NextResponse.json({ error: "Bạn gửi quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const c = cleanRequestForm(body.form);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400, headers: noStore });
  const d = c.data;
  addHit("rqform:" + ip);
  const { data, error } = await supabaseAdmin.from("request_submissions").insert({ kind: d.kind, sender_name: d.sender_name, sender_role: d.sender_role, contact_email: d.contact_email, label: d.label, payload: d }).select("id").single();
  if (error || !data) {
    console.error("request-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu), vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  }
  const code = requestCode(data.id), kindName = REQUEST_KINDS[d.kind].vi, title = requestTitle(d);
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
  const tg = notifyArGroup(`<b>📨 Yêu cầu mới từ đối tác</b> · ${code}\n${eh(kindName)} — ${eh(title)}\n${eh(d.sender_name)} · ${eh(d.label)}\n${base}/tickets/yeu-cau-doi-tac?code=${code}`);
  const mail = (async () => {
    const m = rightsMailer(); if (!m) return false;
    try {
      await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: d.contact_email, subject: `VIEENT — Đã nhận yêu cầu ${code}: ${title}`.slice(0, 150),
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT đã nhận yêu cầu <b>${eh(kindName)}</b> của bạn. Mã tham chiếu: <b style="font-size:16px">${code}</b></p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>Bộ phận AR sẽ kiểm tra và liên hệ lại qua email này nếu cần bổ sung. Khi cần hỏi, hãy ghi kèm mã ${code}.</p></div>` });
      return true;
    } catch (e) { console.error("[request-form mail]", e.message); return false; }
  })();
  const [, emailed] = await Promise.all([tg, mail]);
  return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
}
