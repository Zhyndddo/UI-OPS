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
  if (await countHits("rqform:" + ip) >= 8) return NextResponse.json({ error: "B\u1EA1n g\u1EEDi qu\xE1 nhi\u1EC1u l\u1EA7n, h\xE3y th\u1EED l\u1EA1i sau \xEDt ph\xFAt." }, { status: 429, headers: noStore });
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }
  const c = cleanRequestForm(body.form);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400, headers: noStore });
  const d = c.data;
  await addHit("rqform:" + ip);
  if (!body.force) {
    try {
      const norm = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const mine = norm(requestTitle(d));
      if (mine.length >= 3) {
        const { data: olds } = await supabaseAdmin.from("request_submissions").select("id, code, status, ticket_id, created_at, payload").ilike("contact_email", d.contact_email).eq("kind", d.kind).in("status", ["new", "ticket"]).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(30);
        for (const o of olds || []) {
          if (norm(requestTitle(o.payload || {})) !== mine) continue;
          let open = o.status === "new";
          if (o.status === "ticket" && o.ticket_id) {
            const { data: t } = await supabaseAdmin.from("tickets").select("status").eq("id", o.ticket_id).maybeSingle();
            open = !["COMPLETE", "COMPLETED", "DONE", "CANCELED", "CANCELLED", "REJECTED"].includes(String(t?.status || "").toUpperCase());
          }
          if (open) return NextResponse.json({ duplicate: true, code: o.code || requestCode(o.id), status: o.status, editable: o.status === "new", created_at: o.created_at }, { status: 409, headers: noStore });
        }
      }
    } catch (e) {
    }
  }
  try {
    const { count: recent } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("contact_email", d.contact_email).gte("created_at", new Date(Date.now() - 36e5).toISOString());
    if ((recent || 0) >= 5) return NextResponse.json({ error: "Email n\xE0y \u0111\xE3 g\u1EEDi qu\xE1 nhi\u1EC1u y\xEAu c\u1EA7u trong 1 gi\u1EDD, h\xE3y th\u1EED l\u1EA1i sau." }, { status: 429, headers: noStore });
  } catch (e) {
  }
  const id = randomUUID(), row = { id, kind: d.kind, sender_name: d.sender_name, sender_role: d.sender_role, contact_email: d.contact_email, label: d.label, payload: d };
  let { data, error } = await supabaseAdmin.from("request_submissions").insert({ ...row, code: requestCode(id) }).select("id").single();
  if (error && /column .*code|'code'/i.test(error.message || "")) ({ data, error } = await supabaseAdmin.from("request_submissions").insert(row).select("id").single());
  if (error || !data) {
    console.error("request-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "H\u1EC7 th\u1ED1ng ch\u01B0a s\u1EB5n s\xE0ng (thi\u1EBFu b\u1EA3ng d\u1EEF li\u1EC7u), vui l\xF2ng b\xE1o VIEENT." : "L\u1ED7i h\u1EC7 th\u1ED1ng, th\u1EED l\u1EA1i sau." }, { status: 500, headers: noStore });
  }
  const code = requestCode(data.id), kindName = REQUEST_KINDS[d.kind].vi, title = requestTitle(d);
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
  const statusUrl = requestStatusUrl(base, code);
  const tg = notifyArGroup(`<b>\u{1F4E8} Y\xEAu c\u1EA7u m\u1EDBi t\u1EEB \u0111\u1ED1i t\xE1c</b> \xB7 ${code}
${eh(kindName)} \u2014 ${eh(title)}
${eh(d.sender_name)} \xB7 ${eh(d.label)}
${base}/tickets/yeu-cau-doi-tac?code=${code}`);
  const mail = (async () => {
    const m = rightsMailer();
    if (!m) return false;
    try {
      await m.transport.sendMail({
        from: m.from,
        replyTo: m.replyTo,
        to: d.contact_email,
        subject: `VIEENT \u2014 \u0110\xE3 nh\u1EADn y\xEAu c\u1EA7u ${code}: ${title}`.slice(0, 150),
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT \u0111\xE3 nh\u1EADn y\xEAu c\u1EA7u <b>${eh(kindName)}</b> c\u1EE7a b\u1EA1n. M\xE3 tham chi\u1EBFu: <b style="font-size:16px">${code}</b></p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>B\u1ED9 ph\u1EADn AR s\u1EBD ki\u1EC3m tra v\xE0 li\xEAn h\u1EC7 l\u1EA1i qua email n\xE0y n\u1EBFu c\u1EA7n b\u1ED5 sung. Khi c\u1EA7n h\u1ECFi, h\xE3y ghi k\xE8m m\xE3 ${code}.</p><p>Theo d\xF5i t\xECnh tr\u1EA1ng y\xEAu c\u1EA7u: <a href="${statusUrl}">${statusUrl}</a> (nh\u1EADp m\xE3 ${code} v\xE0 email n\xE0y).</p><p>C\u1EA7n s\u1EEDa ho\u1EB7c b\u1ED5 sung th\xF4ng tin? V\xE0o <a href="${base}/newrequest/edit?code=${encodeURIComponent(code)}">${base}/newrequest/edit</a>, nh\u1EADp m\xE3 <b>${code}</b> v\xE0 email n\xE0y (s\u1EEDa \u0111\u01B0\u1EE3c t\u1EDBi khi AR ti\u1EBFp nh\u1EADn).</p></div>`
      });
      return true;
    } catch (e) {
      console.error("[request-form mail]", e.message);
      return false;
    }
  })();
  const [, emailed] = await Promise.all([tg, mail]);
  return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
}
