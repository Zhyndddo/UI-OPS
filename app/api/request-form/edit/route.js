// Round 851 — PUBLIC: a partner opens the request they sent through /newrequest with its code (RQ-XXXXXXXX) + the same e-mail, edits it and sends it again as an UPDATE of the same ticket request.
// POST { action: "load" | "save", code, email, form? }. Editable only while the request is still "new" (AR has not taken it). The e-mail can never be changed here.
// After a save the original e-mail gets a "đã cập nhật" mail and the AR group is told, so a leaked code cannot change a request silently.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { cleanRequestForm, requestTitle, requestStatusUrl, REQUEST_KINDS, EMAIL_RE } from "../../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";
import { rightsMailer } from "../../../../lib/mailer";
import { eh } from "../../../../lib/phaiSinhNotify";
import { isDemoRequest, isDemoRow, sendMailDemoAware, notifyArDemoAware, formSeg } from "../../../../lib/demoMode";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const ip = clientIp(request);
  if (await countHits("rqedit:" + ip) >= 20) return bad("Bạn thao tác quá nhiều lần, hãy thử lại sau ít phút.", 429);
  await addHit("rqedit:" + ip);
  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const code = String(b.code || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
  if (!/^RQ-[0-9A-F]{8}$/.test(code) || !EMAIL_RE.test(email)) return bad("Nhập đúng mã yêu cầu (dạng RQ-XXXXXXXX) và email đã dùng khi gửi.");
  const { data: sub, error } = await supabaseAdmin.from("request_submissions").select("id, kind, status, contact_email, payload, edit_count").eq("code", code).maybeSingle();
  if (error && !/edit_count/.test(error.message || "")) return bad("Lỗi hệ thống, thử lại sau.", 500);
  let row = sub;
  if (error) { const r2 = await supabaseAdmin.from("request_submissions").select("id, kind, status, contact_email, payload").eq("code", code).maybeSingle(); row = r2.data; }
  if (!row || String(row.contact_email || "").toLowerCase() !== email) return NextResponse.json({ found: false }, { headers: noStore });   // same answer for no such code / wrong e-mail
  if (row.status !== "new") return NextResponse.json({ found: true, locked: true, message: row.status === "rejected" ? "Yêu cầu này đã được AR xử lý (không được chấp nhận), không sửa được." : "AR đã tiếp nhận yêu cầu này nên không sửa trực tiếp được. Hãy trả lời email của VIEENT kèm mã " + code + " để bổ sung." }, { headers: noStore });

  const demo = isDemoRow(row);   // Round 854 — a demo row stays demo; and a demo page can only open demo rows (a real code on the demo page = not found, so a real row can never be flagged by mistake)
  if (isDemoRequest(request) !== demo) return NextResponse.json({ found: false }, { headers: noStore });
  if (b.action === "load") return NextResponse.json({ found: true, locked: false, kind: row.kind, form: row.payload || {} }, { headers: noStore });

  if (b.action === "save") {
    const f = { ...(b.form || {}), kind: row.kind, contact_email: row.contact_email };   // kind and e-mail are fixed
    const c = cleanRequestForm(f);
    if (!c.ok) return bad(c.error);
    const d = c.data;
    const upd = { sender_name: d.sender_name, sender_role: d.sender_role, label: d.label, payload: demo ? { ...d, _demo: true } : d, updated_at: new Date().toISOString(), edit_count: (row.edit_count || 0) + 1 };
    let { error: e1 } = await supabaseAdmin.from("request_submissions").update(upd).eq("id", row.id).eq("status", "new");
    if (e1 && /updated_at|edit_count/.test(e1.message || "")) { const { updated_at, edit_count, ...plain } = upd; void updated_at; void edit_count; ({ error: e1 } = await supabaseAdmin.from("request_submissions").update(plain).eq("id", row.id).eq("status", "new")); }
    if (e1) return bad("Lỗi hệ thống, thử lại sau.", 500);
    const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com", title = requestTitle(d), kindName = REQUEST_KINDS[d.kind]?.vi || d.kind;
    const tg = notifyArDemoAware(demo, `<b>✏️ Đối tác cập nhật yêu cầu</b> · ${code}\n${eh(kindName)} — ${eh(title)}\n${eh(d.sender_name)} · ${eh(d.label)}\n${base}/tickets/yeu-cau-doi-tac?code=${code}`);
    const mail = (async () => {
      const m = rightsMailer(); if (!m) return false;
      try {
        await sendMailDemoAware(m, demo, { to: row.contact_email, subject: `VIEENT — Đã cập nhật yêu cầu ${code}: ${title}`.slice(0, 150),
          html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Yêu cầu <b>${eh(kindName)}</b> mã <b>${code}</b> đã được <b>cập nhật</b>.</p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>Nếu bạn không thực hiện thay đổi này, hãy trả lời email này kèm mã ${code} để VIEENT kiểm tra.</p><p>Theo dõi: <a href="${requestStatusUrl(base, code, formSeg(demo, "newrequest"))}">${requestStatusUrl(base, code, formSeg(demo, "newrequest"))}</a></p></div>` });
        return true;
      } catch (e) { console.error("[request-form edit mail]", e.message); return false; }
    })();
    const [, emailed] = await Promise.all([tg, mail]);
    return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
  }
  return bad("Unknown action.");
}
