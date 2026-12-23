// Round 823 — PUBLIC request form (no login): Manual claim / Gỡ bài / Khác. Stored in request_submissions, AR turns it into a ticket.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { randomUUID } from "crypto";
import { cleanRequestForm, requestCode, requestTitle, requestStatusUrl, REQUEST_KINDS } from "../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { trackKey } from "../../../lib/trackKey";
import { rightsMailer } from "../../../lib/mailer";
import { eh } from "../../../lib/phaiSinhNotify";
import { isDemoRequest, sendMailDemoAware, notifyArDemoAware, formSeg } from "../../../lib/demoMode";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const demo = isDemoRequest(request);   // Round 854 — the /newrequestdemo copy: mail/Telegram go to the test targets, the row is flagged
  const ip = clientIp(request);
  if (await countHits("rqform:" + ip) >= 8) return NextResponse.json({ error: "Bạn gửi quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const c = cleanRequestForm(body.form);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400, headers: noStore });
  // Round 877 — DEMO only: "+ Thêm bài khác" sends form.extra = [{…the kind's song fields}]; every song becomes its OWN request row with its own RQ- code.
  // Sender, label, e-mail, proof and request kind are shared. Not for Artist Profile / Booking VSounder / Khác.
  const list = [c.data];
  const f0 = body.form || {};
  if (demo && Array.isArray(f0.extra) && f0.extra.length && !REQUEST_KINDS[c.data.kind].special && !["other", "booking_vsounder"].includes(c.data.kind)) {
    const shared = { kind: f0.kind, label: f0.label, sender_name: f0.sender_name, sender_role: f0.sender_role, contact_email: f0.contact_email, proof: f0.proof, inbox_key: f0.inbox_key };
    for (let i = 0; i < Math.min(f0.extra.length, 9); i++) {
      const x = cleanRequestForm({ ...shared, ...(f0.extra[i] && typeof f0.extra[i] === "object" ? f0.extra[i] : {}) });
      if (!x.ok) return NextResponse.json({ error: `Bài ${i + 2}: ${x.error}` }, { status: 400, headers: noStore });
      list.push(x.data);
    }
  }
  const d = list[0];
  await addHit("rqform:" + ip);
  // Round 851 — duplicate guard: same e-mail + same kind + same song/title, and the earlier request is not finished yet -> do not open a second one,
  // tell the sender the old code (they can edit it, follow it, or press "Vẫn gửi mới" which sends force:true).
  if (!body.force) {
    try {
      const norm = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      for (const dd of list) {
      const mine = norm(requestTitle(dd));
      if (mine.length >= 3) {
        const { data: olds } = await supabaseAdmin.from("request_submissions").select("id, code, status, ticket_id, created_at, payload").ilike("contact_email", d.contact_email.replace(/[\\%_]/g, "\\$&")).eq("kind", dd.kind).in("status", ["new", "ticket"]).gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString()).order("created_at", { ascending: false }).limit(30);
        for (const o of olds || []) {
          if (norm(requestTitle(o.payload || {})) !== mine) continue;
          let open = o.status === "new";
          if (o.status === "ticket" && o.ticket_id) { const { data: t } = await supabaseAdmin.from("tickets").select("status").eq("id", o.ticket_id).maybeSingle(); open = !["COMPLETE", "COMPLETED", "DONE", "CANCELED", "CANCELLED", "REJECTED"].includes(String(t?.status || "").toUpperCase()); }
          if (open) return NextResponse.json({ duplicate: true, code: o.code || requestCode(o.id), status: o.status, editable: o.status === "new", created_at: o.created_at, songNo: list.indexOf(dd) + 1, songTitle: requestTitle(dd) }, { status: 409, headers: noStore });
        }
      }
      }
    } catch (e) { /* never block the form on this check */ }
  }
  // Round 838 — the in-memory counter above resets on every serverless instance, and the form e-mails a confirmation to whatever address is typed:
  // also cap by address in the database (5 per hour) so the form cannot be used to flood someone's inbox.
  try {
    const { count: recent } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("contact_email", d.contact_email).gte("created_at", new Date(Date.now() - 3600000).toISOString());
    if ((recent || 0) + list.length - 1 >= (demo ? 25 : 5)) return NextResponse.json({ error: "Email này đã gửi quá nhiều yêu cầu trong 1 giờ, hãy thử lại sau." }, { status: 429, headers: noStore });
  } catch (e) { /* never block the form on this check */ }
  // Round 832 — the id is made here so the tracking code can be stored with the row (the public status page looks a request up by code + email).
  // If the `code` column does not exist yet (SQL not run) the insert is retried without it: the form must never break.
  const batchId = list.length > 1 ? randomUUID().slice(0, 8) : "";
  const items = [];
  for (let n = 0; n < list.length; n++) {
    const dx = list[n], id = randomUUID();
    const row = { id, kind: dx.kind, sender_name: dx.sender_name, sender_role: dx.sender_role, contact_email: dx.contact_email, label: dx.label, payload: { ...dx, ...(demo ? { _demo: true } : {}), ...(batchId ? { _batch: batchId, _batch_no: n + 1, _batch_of: list.length } : {}) } };
    let { data, error } = await supabaseAdmin.from("request_submissions").insert({ ...row, code: requestCode(id) }).select("id").single();
    if (error && /column .*code|'code'/i.test(error.message || "")) ({ data, error } = await supabaseAdmin.from("request_submissions").insert(row).select("id").single());
    if (error || !data) {
      console.error("request-form insert failed:", error?.message);
      const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
      return NextResponse.json({ error: (missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu), vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau.") + (demo ? ` [demo: ${dx.kind} — ${String(error?.code || "")} ${String(error?.message || "no row returned").slice(0, 220)}]` : "") + (items.length ? ` (đã tạo ${items.length}/${list.length} phiếu: ${items.map((x) => x.code).join(", ")})` : ""), created: items.map((x) => x.code) }, { status: 500, headers: noStore });   // Round 874 — demo shows the real database reason
    }
    const ic = requestCode(data.id); items.push({ code: ic, title: requestTitle(dx), k: trackKey(ic, data.id) });
  }
  const code = items[0].code, kindName = REQUEST_KINDS[d.kind].vi, title = items[0].title;
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
  const seg = formSeg(demo, "newrequest"), statusUrl = requestStatusUrl(base, code, seg);
  const many = items.length > 1;
  const tg = notifyArDemoAware(demo, many
    ? `<b>📨 ${items.length} yêu cầu mới từ đối tác</b> · ${eh(kindName)}\n${items.map((x) => `${x.code} — ${eh(x.title)}`).join("\n")}\n${eh(d.sender_name)} · ${eh(d.label)}\n${base}/tickets/yeu-cau-doi-tac?code=${code}`
    : `<b>📨 Yêu cầu mới từ đối tác</b> · ${code}\n${eh(kindName)} — ${eh(title)}\n${eh(d.sender_name)} · ${eh(d.label)}\n${base}/tickets/yeu-cau-doi-tac?code=${code}`);
  const mail = (async () => {
    const m = rightsMailer(); if (!m) return false;
    try {
      const trackUrl = `${base}/${seg}/status?code=`;
      const html = many
        ? `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT đã nhận <b>${items.length}</b> yêu cầu <b>${eh(kindName)}</b> của bạn (mỗi bài là một phiếu riêng):</p><ul>${items.map((x) => `<li><b style="font-size:15px">${x.code}</b> — ${eh(x.title)} · <a href="${demo ? `${base}/tracuudemo?code=${x.code}&k=${encodeURIComponent(x.k)}` : `${trackUrl}${encodeURIComponent(x.code)}`}">theo dõi</a></li>`).join("")}</ul><p>Label: ${eh(d.label)}</p><p>Bộ phận AR sẽ kiểm tra và liên hệ lại qua email này nếu cần bổ sung. Khi cần hỏi, hãy ghi kèm mã của phiếu.</p><p>Cần sửa hoặc bổ sung? Vào <a href="${base}/${seg}/edit?code=${encodeURIComponent(code)}">${base}/${seg}/edit</a>, nhập mã của phiếu và email này (sửa được tới khi AR tiếp nhận).</p></div>`
        : `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT đã nhận yêu cầu <b>${eh(kindName)}</b> của bạn. Mã tham chiếu: <b style="font-size:16px">${code}</b></p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>Bộ phận AR sẽ kiểm tra và liên hệ lại qua email này nếu cần bổ sung. Khi cần hỏi, hãy ghi kèm mã ${code}.</p><p>Theo dõi tình trạng yêu cầu: <a href="${statusUrl}">${statusUrl}</a> (nhập mã ${code} và email này).</p>${demo ? `<p>Tra cứu nhanh, không cần nhập email: <a href="${base}/tracuudemo?code=${code}&k=${encodeURIComponent(items[0].k)}">mở trang tra cứu</a></p>` : ""}<p>Cần sửa hoặc bổ sung thông tin? Vào <a href="${base}/${seg}/edit?code=${encodeURIComponent(code)}">${base}/newrequest/edit</a>, nhập mã <b>${code}</b> và email này (sửa được tới khi AR tiếp nhận).</p></div>`;
      await sendMailDemoAware(m, demo, { to: d.contact_email, subject: (many ? `VIEENT — Đã nhận ${items.length} yêu cầu ${items.map((x) => x.code).join(", ")}` : `VIEENT — Đã nhận yêu cầu ${code}: ${title}`).slice(0, 150), html });
      return true;
    } catch (e) { console.error("[request-form mail]", e.message); return false; }
  })();
  const [, emailed] = await Promise.all([tg, mail]);
  return NextResponse.json({ ok: true, code, codes: items.map((x) => x.code), items, k: items[0].k, emailed }, { headers: noStore });
}
