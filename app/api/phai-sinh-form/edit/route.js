// Round 852 — PUBLIC: a sender opens a Phái sinh form already sent through /newphaisinh with its code (PS-XXXXXXXX) + the same e-mail, edits it and sends it again as an UPDATE of the same form.
// POST { action: "load" | "save", code, email, form? }. Editable only while the form is still "new" (AR has not made tickets). The e-mail can never be changed here.
// After a save the original e-mail gets a "đã cập nhật" mail and the AR group is told (a leaked code cannot change a form silently).
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { cleanPhaiSinhForm } from "../../../../lib/phaiSinhForm";
import { matchLabelNames } from "../../../../lib/phaiSinhCatalog";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";
import { sendTelegramTo } from "../../../../lib/telegram";
import { arChatIds } from "../../../../lib/tgChats";
import { rightsMailer } from "../../../../lib/mailer";
import { songKey, allSongKeys, refCode, keepPhaiSinhFiles } from "../../../../lib/phaiSinhNotify";
import { isDemoRequest, isDemoRow, sendMailDemoAware, DEMO_TG_CHAT, formSeg } from "../../../../lib/demoMode";
import { buildPullPlan } from "../../../../lib/phaiSinhPull";
import { diffForms, showVal } from "../../../../lib/phaiSinhChanges";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const ip = clientIp(request);
  if (await countHits("psedit:" + ip) >= 20) return bad("Bạn thao tác quá nhiều lần, hãy thử lại sau ít phút.", 429);
  await addHit("psedit:" + ip);
  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const code = String(b.code || "").trim().toUpperCase(), email = String(b.email || "").trim().toLowerCase();
  if (!/^PS-[0-9A-F]{8}$/.test(code) || !EMAIL.test(email)) return bad("Nhập đúng mã (dạng PS-XXXXXXXX) và email đã dùng khi gửi.");
  // the code is derived from the id (no column): find it among this e-mail's recent forms
  const { data: rows } = await supabaseAdmin.from("phai_sinh_submissions").select("id, status, contact_email, label, payload, edit_count").ilike("contact_email", email.replace(/[\\%_]/g, "\\$&")).order("created_at", { ascending: false }).limit(100);
  let list = rows;
  if (!list) { const r2 = await supabaseAdmin.from("phai_sinh_submissions").select("id, status, contact_email, label, payload").ilike("contact_email", email.replace(/[\\%_]/g, "\\$&")).order("created_at", { ascending: false }).limit(100); list = r2.data; }
  const row = (list || []).find((r) => refCode(r.id) === code && String(r.contact_email || "").toLowerCase() === email);
  if (!row) return NextResponse.json({ found: false }, { headers: noStore });   // same answer for no such code / wrong e-mail
  const demo = isDemoRow(row);   // Round 854 — a demo form can only be opened from the demo page (and the other way round), so a real form can never be flagged by mistake
  if (isDemoRequest(request) !== demo) return NextResponse.json({ found: false }, { headers: noStore });
  // Round 861 — "clone": hand the answers of ANY of this sender's forms (whatever its status) back so a NEW form can start from them (same code + e-mail check)
  if (b.action === "clone") {
    const form = Object.fromEntries(Object.entries(row.payload || {}).filter(([k]) => !k.startsWith("_") && k !== "inbox_key" && k !== "parent"));
    return NextResponse.json({ found: true, locked: false, clone: true, form }, { headers: noStore });
  }
  // Round 863 — "suggest": AR has already taken the form, so the edits do NOT change it; they are stored as field-by-field suggestions AR accepts / rejects (like Suggesting mode in Google Docs)
  if (b.action === "suggest") {
    if (row.status === "new") return bad("Form này AR chưa tiếp nhận nên bạn sửa trực tiếp được (bấm “Sửa form này”).");
    const reason = String(b.reason || "").trim().slice(0, 600);
    if (reason.length < 5) return bad("Vui lòng ghi bạn muốn đổi gì và vì sao (ít nhất 5 ký tự).");
    const ci = cleanPhaiSinhForm({ ...(b.form || {}), contact_email: row.contact_email, parent: (row.payload || {})._parent?.code || (b.form || {}).parent || "" }, { v2: demo });
    if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
    const oldForm = Object.fromEntries(Object.entries(row.payload || {}).filter(([k]) => !k.startsWith("_")));
    const changes = diffForms(oldForm, ci.data);
    if (!changes.length) return bad("Không có thay đổi nào so với form đã gửi.");
    const pend = await supabaseAdmin.from("phai_sinh_changes").select("id", { count: "exact", head: true }).eq("submission_id", row.id).in("status", ["pending", "partial"]);
    if (pend.error && /relation .* does not exist|schema cache/i.test(pend.error.message || "")) return bad("Tính năng đề xuất sửa chưa được bật (thiếu bảng dữ liệu). Vui lòng báo VIEENT.", 503);
    if ((pend.count || 0) > 0) return bad("Form này đã có một đề xuất sửa đang chờ AR duyệt. Hãy đợi AR xử lý xong rồi gửi thêm.", 409);
    const ins = await supabaseAdmin.from("phai_sinh_changes").insert({ submission_id: row.id, code, contact_email: row.contact_email, reason, changes, is_demo: demo }).select("id").single();
    if (ins.error) return bad("Lỗi hệ thống, thử lại sau.", 500);
    const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
    const tg = (async () => { try { const chat = demo ? DEMO_TG_CHAT : arChatIds()[0]; if (chat) await sendTelegramTo(chat, `<b>🔁 Đề xuất sửa form Phái sinh</b> · ${code}\n${esc(ci.data.sender_name)} · ${esc(ci.data.label)}\n${changes.length} thay đổi — lý do: ${esc(reason).slice(0, 200)}\n<a href="${base}/tickets/phai-sinh/inbox?code=${code}${demo ? "&demo=1" : ""}">Mở để duyệt</a>`); } catch { /* best effort */ } })();
    const mail = (async () => {
      const m = rightsMailer(); if (!m) return false;
      try {
        await sendMailDemoAware(m, demo, { to: row.contact_email, subject: `VIEENT — Đã nhận đề xuất sửa form Phái sinh ${code}`.slice(0, 150),
          html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT đã nhận <b>${changes.length} đề xuất sửa</b> cho form <b>Phái sinh</b> mã <b>${code}</b>. Form gốc <b>chưa thay đổi</b> cho tới khi AR duyệt; bạn sẽ nhận email khi có kết quả.</p><p><b>Lý do:</b> ${esc(reason)}</p><ul>${changes.slice(0, 30).map((c) => `<li>${esc(c.label)}: <s>${esc(showVal(c.old))}</s> → <b>${esc(showVal(c.new))}</b></li>`).join("")}</ul></div>` });
        return true;
      } catch (e) { console.error("[phai-sinh suggest mail]", e.message); return false; }
    })();
    const [, emailed] = await Promise.all([tg, mail]);
    return NextResponse.json({ ok: true, code, suggested: changes.length, emailed }, { headers: noStore });
  }
  if (row.status !== "new") return NextResponse.json({ found: true, locked: true, message: row.status === "rejected" ? "Form này đã được AR xử lý (không được chấp nhận), không sửa được." : "AR đã tiếp nhận form này nên không sửa trực tiếp được. Hãy trả lời email của VIEENT kèm mã " + code + " để bổ sung." }, { headers: noStore });

  if (b.action === "load") {
    const form = Object.fromEntries(Object.entries(row.payload || {}).filter(([k]) => !k.startsWith("_")));
    return NextResponse.json({ found: true, locked: false, form }, { headers: noStore });
  }
  if (b.action === "save") {
    const ci = cleanPhaiSinhForm({ ...(b.form || {}), contact_email: row.contact_email, parent: (row.payload || {})._parent?.code || (b.form || {}).parent || "" }, { v2: demo });
    if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
    const d = ci.data;
    let labelMatch = false; try { labelMatch = (await matchLabelNames(supabaseAdmin, d.label)).length > 0; } catch { /* informational only */ }
    const old = row.payload || {}, pull = demo ? null : buildPullPlan(d);
    const payload = { ...d, ...(demo ? { _demo: true } : {}), _key: songKey(d.original_title, d.original_artist), _keys: allSongKeys(d), _label_match: labelMatch, ...(old._drive ? { _drive: old._drive } : {}), ...(pull ? { _pull: pull } : {}), ...(old._parent ? { _parent: old._parent } : {}) };
    const upd = { sender_name: d.sender_name, sender_role: d.sender_role || null, label: d.label, original_title: d.original_title, original_artist: d.original_artist, payload, updated_at: new Date().toISOString(), edit_count: (row.edit_count || 0) + 1 };
    let { error: e1 } = await supabaseAdmin.from("phai_sinh_submissions").update(upd).eq("id", row.id).eq("status", "new");
    if (e1 && /updated_at|edit_count/.test(e1.message || "")) { const { updated_at, edit_count, ...plain } = upd; void updated_at; void edit_count; ({ error: e1 } = await supabaseAdmin.from("phai_sinh_submissions").update(plain).eq("id", row.id).eq("status", "new")); }
    if (e1) return bad("Lỗi hệ thống, thử lại sau.", 500);
    if (d.inbox_key) { try { const folder = await keepPhaiSinhFiles(d, row.id, demo); if (folder) await supabaseAdmin.from("phai_sinh_submissions").update({ payload: { ...payload, _drive: folder } }).eq("id", row.id); } catch { /* files are best effort */ } }
    const base = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
    const tg = (async () => { try { const chat = demo ? DEMO_TG_CHAT : arChatIds()[0]; if (chat) await sendTelegramTo(chat, `<b>✏️ Form Phái sinh được cập nhật</b> · ${code}\n${esc(d.sender_name)} · ${esc(d.label)}\n${d.tracks.length} bản phái sinh — bài gốc: ${esc(d.original_artist)} – ${esc(d.original_title)}`); } catch (e) { console.error("phai-sinh edit notice:", e.message); } })();
    const mail = (async () => {
      const m = rightsMailer(); if (!m) return false;
      try {
        await sendMailDemoAware(m, demo, { to: row.contact_email, subject: `VIEENT — Đã cập nhật form Phái sinh ${code}: ${d.original_title}`.slice(0, 150),
          html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Form <b>Phái sinh</b> mã <b>${code}</b> đã được <b>cập nhật</b> (${d.tracks.length} bản phái sinh).</p><p><b>Bài gốc:</b> ${esc(d.original_artist)} – ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p><p>Nếu bạn không thực hiện thay đổi này, hãy trả lời email này kèm mã ${code} để VIEENT kiểm tra.</p><p>Cần sửa tiếp: <a href="${base}/${formSeg(demo, "newphaisinh")}/edit?code=${encodeURIComponent(code)}">${base}/${formSeg(demo, "newphaisinh")}/edit</a> (nhập mã ${code} và email này; sửa được tới khi AR tiếp nhận).</p></div>` });
        return true;
      } catch (e) { console.error("[phai-sinh edit mail]", e.message); return false; }
    })();
    const [, emailed] = await Promise.all([tg, mail]);
    return NextResponse.json({ ok: true, code, emailed }, { headers: noStore });
  }
  return bad("Unknown action.");
}
