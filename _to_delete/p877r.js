import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { randomUUID } from "crypto";
import { cleanRequestForm, requestCode, requestTitle, requestStatusUrl, REQUEST_KINDS } from "../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { rightsMailer } from "../../../lib/mailer";
import { eh } from "../../../lib/phaiSinhNotify";
import { isDemoRequest, sendMailDemoAware, notifyArDemoAware, formSeg } from "../../../lib/demoMode";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const demo = isDemoRequest(request);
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
  const list = [c.data];
  const f0 = body.form || {};
  if (demo && Array.isArray(f0.extra) && f0.extra.length && !REQUEST_KINDS[c.data.kind].special && !["other", "booking_vsounder"].includes(c.data.kind)) {
    const shared = { kind: f0.kind, label: f0.label, sender_name: f0.sender_name, sender_role: f0.sender_role, contact_email: f0.contact_email, proof: f0.proof, inbox_key: f0.inbox_key };
    for (let i = 0; i < Math.min(f0.extra.length, 9); i++) {
      const x = cleanRequestForm({ ...shared, ...f0.extra[i] && typeof f0.extra[i] === "object" ? f0.extra[i] : {} });
      if (!x.ok) return NextResponse.json({ error: `B\xE0i ${i + 2}: ${x.error}` }, { status: 400, headers: noStore });
      list.push(x.data);
    }
  }
  const d = list[0];
  await addHit("rqform:" + ip);
  if (!body.force) {
    try {
      const norm = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      for (const dd of list) {
        const mine = norm(requestTitle(dd));
        if (mine.length >= 3) {
          const { data: olds } = await supabaseAdmin.from("request_submissions").select("id, code, status, ticket_id, created_at, payload").ilike("contact_email", d.contact_email.replace(/[\\%_]/g, "\\$&")).eq("kind", dd.kind).in("status", ["new", "ticket"]).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(30);
          for (const o of olds || []) {
            if (norm(requestTitle(o.payload || {})) !== mine) continue;
            let open = o.status === "new";
            if (o.status === "ticket" && o.ticket_id) {
              const { data: t } = await supabaseAdmin.from("tickets").select("status").eq("id", o.ticket_id).maybeSingle();
              open = !["COMPLETE", "COMPLETED", "DONE", "CANCELED", "CANCELLED", "REJECTED"].includes(String(t?.status || "").toUpperCase());
            }
            if (open) return NextResponse.json({ duplicate: true, code: o.code || requestCode(o.id), status: o.status, editable: o.status === "new", created_at: o.created_at, songNo: list.indexOf(dd) + 1, songTitle: requestTitle(dd) }, { status: 409, headers: noStore });
          }
        }
      }
    } catch (e) {
    }
  }
  try {
    const { count: recent } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("contact_email", d.contact_email).gte("created_at", new Date(Date.now() - 36e5).toISOString());
    if ((recent || 0) + list.length - 1 >= (demo ? 25 : 5)) return NextResponse.json({ error: "Email n\xE0y \u0111\xE3 g\u1EEDi qu\xE1 nhi\u1EC1u y\xEAu c\u1EA7u trong 1 gi\u1EDD, h\xE3y th\u1EED l\u1EA1i sau." }, { status: 429, headers: noStore });
  } catch (e) {
  }
  const batchId = list.length > 1 ? randomUUID().slice(0, 8) : "";
  const items = [];
  for (let n = 0; n < list.length; n++) {
    const dx = list[n], id = randomUUID();
    const row = { id, kind: dx.kind, sender_name: dx.sender_name, sender_role: dx.sender_role, contact_email: dx.contact_email, label: dx.label, payload: { ...dx, ...demo ? { _demo: true } : {}, ...batchId ? { _batch: batchId, _batch_no: n + 1, _batch_of: list.length } : {} } };
    let { data, error } = await supabaseAdmin.from("request_submissions").insert({ ...row, code: requestCode(id) }).select("id").single();
    if (error && /column .*code|'code'/i.test(error.message || "")) ({ data, error } = await supabaseAdmin.from("request_submissions").insert(row).select("id").single());
    if (error || !data) {
      console.error("request-form insert failed:", error?.message);
      const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
      return NextResponse.json({ error: (missing ? "H\u1EC7 th\u1ED1ng ch\u01B0a s\u1EB5n s\xE0ng (thi\u1EBFu b\u1EA3ng d\u1EEF li\u1EC7u), vui l\xF2ng b\xE1o VIEENT." : "L\u1ED7i h\u1EC7 th\u1ED1ng, th\u1EED l\u1EA1i sau.") + (demo ? ` [demo: ${dx.kind} \u2014 ${String(error?.code || "")} ${String(error?.message || "no row returned").slice(0, 220)}]` : "") + (items.length ? ` (\u0111\xE3 t\u1EA1o ${items.length}/${list.length} phi\u1EBFu: ${items.map((x) => x.code).join(", ")})` : ""), created: items.map((x) => x.code) }, { status: 500, headers: noStore });
    }
    items.push({ code: requestCode(data.id), title: requestTitle(dx) });
  }
  const code = items[0].code, kindName = REQUEST_KINDS[d.kind].vi, title = items[0].title;
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
  const seg = formSeg(demo, "newrequest"), statusUrl = requestStatusUrl(base, code, seg);
  const many = items.length > 1;
  const tg = notifyArDemoAware(demo, many ? `<b>\u{1F4E8} ${items.length} y\xEAu c\u1EA7u m\u1EDBi t\u1EEB \u0111\u1ED1i t\xE1c</b> \xB7 ${eh(kindName)}
${items.map((x) => `${x.code} \u2014 ${eh(x.title)}`).join("\n")}
${eh(d.sender_name)} \xB7 ${eh(d.label)}
${base}/tickets/yeu-cau-doi-tac?code=${code}` : `<b>\u{1F4E8} Y\xEAu c\u1EA7u m\u1EDBi t\u1EEB \u0111\u1ED1i t\xE1c</b> \xB7 ${code}
${eh(kindName)} \u2014 ${eh(title)}
${eh(d.sender_name)} \xB7 ${eh(d.label)}
${base}/tickets/yeu-cau-doi-tac?code=${code}`);
  const mail = (async () => {
    const m = rightsMailer();
    if (!m) return false;
    try {
      const trackUrl = `${base}/${seg}/status?code=`;
      const html = many ? `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT \u0111\xE3 nh\u1EADn <b>${items.length}</b> y\xEAu c\u1EA7u <b>${eh(kindName)}</b> c\u1EE7a b\u1EA1n (m\u1ED7i b\xE0i l\xE0 m\u1ED9t phi\u1EBFu ri\xEAng):</p><ul>${items.map((x) => `<li><b style="font-size:15px">${x.code}</b> \u2014 ${eh(x.title)} \xB7 <a href="${trackUrl}${encodeURIComponent(x.code)}">theo d\xF5i</a></li>`).join("")}</ul><p>Label: ${eh(d.label)}</p><p>B\u1ED9 ph\u1EADn AR s\u1EBD ki\u1EC3m tra v\xE0 li\xEAn h\u1EC7 l\u1EA1i qua email n\xE0y n\u1EBFu c\u1EA7n b\u1ED5 sung. Khi c\u1EA7n h\u1ECFi, h\xE3y ghi k\xE8m m\xE3 c\u1EE7a phi\u1EBFu.</p><p>C\u1EA7n s\u1EEDa ho\u1EB7c b\u1ED5 sung? V\xE0o <a href="${base}/${seg}/edit?code=${encodeURIComponent(code)}">${base}/${seg}/edit</a>, nh\u1EADp m\xE3 c\u1EE7a phi\u1EBFu v\xE0 email n\xE0y (s\u1EEDa \u0111\u01B0\u1EE3c t\u1EDBi khi AR ti\u1EBFp nh\u1EADn).</p></div>` : `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT \u0111\xE3 nh\u1EADn y\xEAu c\u1EA7u <b>${eh(kindName)}</b> c\u1EE7a b\u1EA1n. M\xE3 tham chi\u1EBFu: <b style="font-size:16px">${code}</b></p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>B\u1ED9 ph\u1EADn AR s\u1EBD ki\u1EC3m tra v\xE0 li\xEAn h\u1EC7 l\u1EA1i qua email n\xE0y n\u1EBFu c\u1EA7n b\u1ED5 sung. Khi c\u1EA7n h\u1ECFi, h\xE3y ghi k\xE8m m\xE3 ${code}.</p><p>Theo d\xF5i t\xECnh tr\u1EA1ng y\xEAu c\u1EA7u: <a href="${statusUrl}">${statusUrl}</a> (nh\u1EADp m\xE3 ${code} v\xE0 email n\xE0y).</p><p>C\u1EA7n s\u1EEDa ho\u1EB7c b\u1ED5 sung th\xF4ng tin? V\xE0o <a href="${base}/${seg}/edit?code=${encodeURIComponent(code)}">${base}/newrequest/edit</a>, nh\u1EADp m\xE3 <b>${code}</b> v\xE0 email n\xE0y (s\u1EEDa \u0111\u01B0\u1EE3c t\u1EDBi khi AR ti\u1EBFp nh\u1EADn).</p></div>`;
      await sendMailDemoAware(m, demo, { to: d.contact_email, subject: (many ? `VIEENT \u2014 \u0110\xE3 nh\u1EADn ${items.length} y\xEAu c\u1EA7u ${items.map((x) => x.code).join(", ")}` : `VIEENT \u2014 \u0110\xE3 nh\u1EADn y\xEAu c\u1EA7u ${code}: ${title}`).slice(0, 150), html });
      return true;
    } catch (e) {
      console.error("[request-form mail]", e.message);
      return false;
    }
  })();
  const [, emailed] = await Promise.all([tg, mail]);
  return NextResponse.json({ ok: true, code, codes: items.map((x) => x.code), items, emailed }, { headers: noStore });
}
