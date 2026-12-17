import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { cleanRequestForm, requestTitle, requestStatusUrl, REQUEST_KINDS, EMAIL_RE } from "../../../../lib/requestForm";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";
import { rightsMailer } from "../../../../lib/mailer";
import { notifyArGroup, eh } from "../../../../lib/phaiSinhNotify";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const ip = clientIp(request);
  if (await countHits("rqedit:" + ip) >= 20) return bad("B\u1EA1n thao t\xE1c qu\xE1 nhi\u1EC1u l\u1EA7n, h\xE3y th\u1EED l\u1EA1i sau \xEDt ph\xFAt.", 429);
  await addHit("rqedit:" + ip);
  let b = {};
  try {
    b = await request.json();
  } catch {
    b = {};
  }
  const code = String(b.code || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
  if (!/^RQ-[0-9A-F]{8}$/.test(code) || !EMAIL_RE.test(email)) return bad("Nh\u1EADp \u0111\xFAng m\xE3 y\xEAu c\u1EA7u (d\u1EA1ng RQ-XXXXXXXX) v\xE0 email \u0111\xE3 d\xF9ng khi g\u1EEDi.");
  const { data: sub, error } = await supabaseAdmin.from("request_submissions").select("id, kind, status, contact_email, payload, edit_count").eq("code", code).maybeSingle();
  if (error && !/edit_count/.test(error.message || "")) return bad("L\u1ED7i h\u1EC7 th\u1ED1ng, th\u1EED l\u1EA1i sau.", 500);
  let row = sub;
  if (error) {
    const r2 = await supabaseAdmin.from("request_submissions").select("id, kind, status, contact_email, payload").eq("code", code).maybeSingle();
    row = r2.data;
  }
  if (!row || String(row.contact_email || "").toLowerCase() !== email) return NextResponse.json({ found: false }, { headers: noStore });
  if (row.status !== "new") return NextResponse.json({ found: true, locked: true, message: row.status === "rejected" ? "Y\xEAu c\u1EA7u n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c AR x\u1EED l\xFD (kh\xF4ng \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn), kh\xF4ng s\u1EEDa \u0111\u01B0\u1EE3c." : "AR \u0111\xE3 ti\u1EBFp nh\u1EADn y\xEAu c\u1EA7u n\xE0y n\xEAn kh\xF4ng s\u1EEDa tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c. H\xE3y tr\u1EA3 l\u1EDDi email c\u1EE7a VIEENT k\xE8m m\xE3 " + code + " \u0111\u1EC3 b\u1ED5 sung." }, { headers: noStore });
  if (b.action === "load") return NextResponse.json({ found: true, locked: false, kind: row.kind, form: row.payload || {} }, { headers: noStore });
  if (b.action === "save") {
    const f = { ...b.form || {}, kind: row.kind, contact_email: row.contact_email };
    const c = cleanRequestForm(f);
    if (!c.ok) return bad(c.error);
    const d = c.data;
    const upd = { sender_name: d.sender_name, sender_role: d.sender_role, label: d.label, payload: d, updated_at: (/* @__PURE__ */ new Date()).toISOString(), edit_count: (row.edit_count || 0) + 1 };
    let { error: e1 } = await supabaseAdmin.from("request_submissions").update(upd).eq("id", row.id).eq("status", "new");
    if (e1 && /updated_at|edit_count/.test(e1.message || "")) {
      const { updated_at, edit_count, ...plain } = upd;
      void updated_at;
      void edit_count;
      ({ error: e1 } = await supabaseAdmin.from("request_submissions").update(plain).eq("id", row.id).eq("status", "new"));
    }
    if (e1) return bad("L\u1ED7i h\u1EC7 th\u1ED1ng, th\u1EED l\u1EA1i sau.", 500);
    const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com", title = requestTitle(d), kindName = REQUEST_KINDS[d.kind]?.vi || d.kind;
    const tg = notifyArGroup(`<b>\u270F\uFE0F \u0110\u1ED1i t\xE1c c\u1EADp nh\u1EADt y\xEAu c\u1EA7u</b> \xB7 ${code}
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
          to: row.contact_email,
          subject: `VIEENT \u2014 \u0110\xE3 c\u1EADp nh\u1EADt y\xEAu c\u1EA7u ${code}: ${title}`.slice(0, 150),
          html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Y\xEAu c\u1EA7u <b>${eh(kindName)}</b> m\xE3 <b>${code}</b> \u0111\xE3 \u0111\u01B0\u1EE3c <b>c\u1EADp nh\u1EADt</b>.</p><p><b>${eh(title)}</b><br>Label: ${eh(d.label)}</p><p>N\u1EBFu b\u1EA1n kh\xF4ng th\u1EF1c hi\u1EC7n thay \u0111\u1ED5i n\xE0y, h\xE3y tr\u1EA3 l\u1EDDi email n\xE0y k\xE8m m\xE3 ${code} \u0111\u1EC3 VIEENT ki\u1EC3m tra.</p><p>Theo d\xF5i: <a href="${requestStatusUrl(base, code)}">${requestStatusUrl(base, code)}</a></p></div>`
        });
        return true;
      } catch (e) {
        console.error("[request-form edit mail]", e.message);
        return false;
      }
    })();
    const [, emailed] = await Promise.all([tg, mail]);
    return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
  }
  return bad("Unknown action.");
}
