import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { cleanPhaiSinhForm } from "../../../../lib/phaiSinhForm";
import { matchLabelNames } from "../../../../lib/phaiSinhCatalog";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";
import { sendTelegramTo } from "../../../../lib/telegram";
import { arChatIds } from "../../../../lib/tgChats";
import { rightsMailer } from "../../../../lib/mailer";
import { songKey, allSongKeys, refCode, keepPhaiSinhFiles } from "../../../../lib/phaiSinhNotify";
import { buildPullPlan } from "../../../../lib/phaiSinhPull";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const ip = clientIp(request);
  if (await countHits("psedit:" + ip) >= 20) return bad("B\u1EA1n thao t\xE1c qu\xE1 nhi\u1EC1u l\u1EA7n, h\xE3y th\u1EED l\u1EA1i sau \xEDt ph\xFAt.", 429);
  await addHit("psedit:" + ip);
  let b = {};
  try {
    b = await request.json();
  } catch {
    b = {};
  }
  const code = String(b.code || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
  if (!/^PS-[0-9A-F]{8}$/.test(code) || !EMAIL.test(email)) return bad("Nh\u1EADp \u0111\xFAng m\xE3 (d\u1EA1ng PS-XXXXXXXX) v\xE0 email \u0111\xE3 d\xF9ng khi g\u1EEDi.");
  const { data: rows } = await supabaseAdmin.from("phai_sinh_submissions").select("id, status, contact_email, label, payload, edit_count").ilike("contact_email", email.replace(/[\\%_]/g, "\\$&")).order("created_at", { ascending: false }).limit(100);
  let list = rows;
  if (!list) {
    const r2 = await supabaseAdmin.from("phai_sinh_submissions").select("id, status, contact_email, label, payload").ilike("contact_email", email.replace(/[\\%_]/g, "\\$&")).order("created_at", { ascending: false }).limit(100);
    list = r2.data;
  }
  const row = (list || []).find((r) => refCode(r.id) === code && String(r.contact_email || "").toLowerCase() === email);
  if (!row) return NextResponse.json({ found: false }, { headers: noStore });
  if (row.status !== "new") return NextResponse.json({ found: true, locked: true, message: row.status === "rejected" ? "Form n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c AR x\u1EED l\xFD (kh\xF4ng \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn), kh\xF4ng s\u1EEDa \u0111\u01B0\u1EE3c." : "AR \u0111\xE3 ti\u1EBFp nh\u1EADn form n\xE0y n\xEAn kh\xF4ng s\u1EEDa tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c. H\xE3y tr\u1EA3 l\u1EDDi email c\u1EE7a VIEENT k\xE8m m\xE3 " + code + " \u0111\u1EC3 b\u1ED5 sung." }, { headers: noStore });
  if (b.action === "load") {
    const form = Object.fromEntries(Object.entries(row.payload || {}).filter(([k]) => !k.startsWith("_")));
    return NextResponse.json({ found: true, locked: false, form }, { headers: noStore });
  }
  if (b.action === "save") {
    const ci = cleanPhaiSinhForm({ ...b.form || {}, contact_email: row.contact_email, parent: (row.payload || {})._parent?.code || (b.form || {}).parent || "" });
    if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
    const d = ci.data;
    let labelMatch = false;
    try {
      labelMatch = (await matchLabelNames(supabaseAdmin, d.label)).length > 0;
    } catch {
    }
    const old = row.payload || {}, pull = buildPullPlan(d);
    const payload = { ...d, _key: songKey(d.original_title, d.original_artist), _keys: allSongKeys(d), _label_match: labelMatch, ...old._drive ? { _drive: old._drive } : {}, ...pull ? { _pull: pull } : {}, ...old._parent ? { _parent: old._parent } : {} };
    const upd = { sender_name: d.sender_name, sender_role: d.sender_role || null, label: d.label, original_title: d.original_title, original_artist: d.original_artist, payload, updated_at: (/* @__PURE__ */ new Date()).toISOString(), edit_count: (row.edit_count || 0) + 1 };
    let { error: e1 } = await supabaseAdmin.from("phai_sinh_submissions").update(upd).eq("id", row.id).eq("status", "new");
    if (e1 && /updated_at|edit_count/.test(e1.message || "")) {
      const { updated_at, edit_count, ...plain } = upd;
      void updated_at;
      void edit_count;
      ({ error: e1 } = await supabaseAdmin.from("phai_sinh_submissions").update(plain).eq("id", row.id).eq("status", "new"));
    }
    if (e1) return bad("L\u1ED7i h\u1EC7 th\u1ED1ng, th\u1EED l\u1EA1i sau.", 500);
    if (d.inbox_key) {
      try {
        const folder = await keepPhaiSinhFiles(d, row.id);
        if (folder) await supabaseAdmin.from("phai_sinh_submissions").update({ payload: { ...payload, _drive: folder } }).eq("id", row.id);
      } catch {
      }
    }
    const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
    const tg = (async () => {
      try {
        const chat = arChatIds()[0];
        if (chat) await sendTelegramTo(chat, `<b>\u270F\uFE0F Form Ph\xE1i sinh \u0111\u01B0\u1EE3c c\u1EADp nh\u1EADt</b> \xB7 ${code}
${esc(d.sender_name)} \xB7 ${esc(d.label)}
${d.tracks.length} b\u1EA3n ph\xE1i sinh \u2014 b\xE0i g\u1ED1c: ${esc(d.original_artist)} \u2013 ${esc(d.original_title)}`);
      } catch (e) {
        console.error("phai-sinh edit notice:", e.message);
      }
    })();
    const mail = (async () => {
      const m = rightsMailer();
      if (!m) return false;
      try {
        await m.transport.sendMail({
          from: m.from,
          replyTo: m.replyTo,
          to: row.contact_email,
          subject: `VIEENT \u2014 \u0110\xE3 c\u1EADp nh\u1EADt form Ph\xE1i sinh ${code}: ${d.original_title}`.slice(0, 150),
          html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Form <b>Ph\xE1i sinh</b> m\xE3 <b>${code}</b> \u0111\xE3 \u0111\u01B0\u1EE3c <b>c\u1EADp nh\u1EADt</b> (${d.tracks.length} b\u1EA3n ph\xE1i sinh).</p><p><b>B\xE0i g\u1ED1c:</b> ${esc(d.original_artist)} \u2013 ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p><p>N\u1EBFu b\u1EA1n kh\xF4ng th\u1EF1c hi\u1EC7n thay \u0111\u1ED5i n\xE0y, h\xE3y tr\u1EA3 l\u1EDDi email n\xE0y k\xE8m m\xE3 ${code} \u0111\u1EC3 VIEENT ki\u1EC3m tra.</p><p>C\u1EA7n s\u1EEDa ti\u1EBFp: <a href="${base}/newphaisinh/edit?code=${encodeURIComponent(code)}">${base}/newphaisinh/edit</a> (nh\u1EADp m\xE3 ${code} v\xE0 email n\xE0y; s\u1EEDa \u0111\u01B0\u1EE3c t\u1EDBi khi AR ti\u1EBFp nh\u1EADn).</p></div>`
        });
        return true;
      } catch (e) {
        console.error("[phai-sinh edit mail]", e.message);
        return false;
      }
    })();
    const [, emailed] = await Promise.all([tg, mail]);
    return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
  }
  return bad("Unknown action.");
}
