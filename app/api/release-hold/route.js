// Round 817 — Pending / Canceled / Reopen a product, behind an email code (signed-in staff who pass canHoldRelease: AR team lead and above, Admin, Super admin, Dev).
//   GET  ?releaseId=…                                   -> { ok, state, can, open, hidden }   (what the tab shows; counts of tickets that would be hidden / brought back)
//   POST { releaseId, op, reason, step: "request" }       -> mails a 6-digit code to the signed-in person's own login email  -> { ok, challenge, masked }
//   POST { releaseId, op, reason, step: "confirm", challenge, code } -> applies it, hides / restores the tickets, tells the OPS upload group -> { ok, state, patch, moved, notified }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { rightsMailer } from "../../../lib/mailer";
import { newChallenge, readChallenge, codeMatches } from "../../../lib/rightsOtp";
import { canHoldRelease } from "../../../lib/permissions";
import { OPS, OP_LABEL, holdState, opAllowed, countTickets, applyHold, sendHoldNotice } from "../../../lib/releaseHold";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const maskEmail = (e) => String(e || "").replace(/^(.).*(@.*)$/, "$1***$2");
const fail = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
const SENT = new Map();   // "profile:release" -> [timestamps]  (3 codes per 10 minutes)
const TRIES = new Map();  // challenge nonce -> wrong codes so far (5 max)

async function load(request) {
  if (!supabaseAdmin) return { err: fail("Server not configured.", 500) };
  const caller = await getCallerProfile(request);
  if (!caller) return { err: fail("Not signed in.", 401) };
  if (!canHoldRelease(caller)) return { err: fail("Chỉ Team Lead AR trở lên mới dùng được chức năng này.", 403) };
  return { caller };
}
async function release(id) {
  if (!UUID.test(String(id || ""))) return null;
  const base = "id, did, title, main_artist, release_date, release_time, cancelled_at, cancel_reason, hold_status, promotion_package_url";
  let { data, error } = await supabaseAdmin.from("releases").select(`${base}, hold_prev_promotion_package`).eq("id", id).maybeSingle();
  if (error) ({ data } = await supabaseAdmin.from("releases").select(base).eq("id", id).maybeSingle());   // the Round 818 column is not there yet: still show the tab (applying will tell them to run the SQL)
  return data || null;
}

export async function GET(request) {
  const { caller, err } = await load(request); if (err) return err;
  const rel = await release(new URL(request.url).searchParams.get("releaseId"));
  if (!rel) return fail("Không tìm thấy sản phẩm.", 404);
  return NextResponse.json({ ok: true, state: holdState(rel), ...(await countTickets(supabaseAdmin, rel)) });
}

export async function POST(request) {
  const { caller, err } = await load(request); if (err) return err;
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const op = String(b?.op || ""), reason = String(b?.reason || "").trim();
  if (!OPS.includes(op)) return fail("Bad request.");
  const rel = await release(b?.releaseId);
  if (!rel) return fail("Không tìm thấy sản phẩm.", 404);
  const state = holdState(rel);
  if (!opAllowed(state, op)) return fail(state ? "Sản phẩm đang ở trạng thái dừng — chỉ có thể Mở lại hoặc Hủy." : "Sản phẩm chưa bị dừng nên không thể mở lại.", 409);
  if (op !== "reopen" && reason.length < 5) return fail("Vui lòng nhập lý do (ít nhất 5 ký tự).");
  const email = String(caller.email || "").trim().toLowerCase();
  if (!email) return fail("Tài khoản của bạn chưa có email đăng nhập để nhận mã.", 400);
  const bind = `hold:${rel.id}:${op}:${caller.id}`;   // the code only works for this product, this action, this person

  if (b.step === "request") {
    const mail = rightsMailer();
    if (!mail) return fail("Chưa cấu hình email gửi mã (SMTP).", 500);
    const hk = `${caller.id}:${rel.id}`, now = Date.now();
    const recent = (SENT.get(hk) || []).filter((t) => now - t < 10 * 60 * 1000);
    if (recent.length >= 3) return fail("Đã gửi mã quá nhiều lần. Vui lòng thử lại sau 10 phút.", 429);
    SENT.set(hk, [...recent, now]); if (SENT.size > 500) SENT.clear();
    const { challenge, code } = newChallenge(bind);
    try {
      await mail.transport.sendMail({
        from: mail.from, replyTo: mail.replyTo, to: email,
        subject: `VIEENT — Mã xác nhận ${OP_LABEL[op].toLowerCase()} sản phẩm: ${code}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Bạn (hoặc ai đó dùng tài khoản của bạn) vừa yêu cầu <b>${esc(OP_LABEL[op])}</b> sản phẩm <b>${esc(rel.title)}</b> (${esc(rel.did || "")}).</p>${op === "reopen" ? "" : `<p>Lý do: ${esc(reason)}</p>`}<p>Mã xác nhận (có hiệu lực 10 phút):</p><p style="font-size:26px;letter-spacing:6px;font-weight:bold">${esc(code)}</p><p style="color:#a33">Nếu không phải bạn, đừng nhập mã này và báo dev.</p></div>`,
      });
    } catch (e) { console.error("[release-hold] mail failed:", e.message); return fail("Không gửi được email mã xác nhận. Vui lòng thử lại.", 502); }
    return NextResponse.json({ ok: true, challenge, masked: maskEmail(email) });
  }

  if (b.step !== "confirm") return fail("Bad request.");
  const cc = readChallenge(b.challenge);
  if (!cc) return fail("Mã đã hết hạn. Vui lòng bấm gửi lại mã.");
  const tries = (TRIES.get(cc.n) || 0) + 1; TRIES.set(cc.n, tries); if (TRIES.size > 500) TRIES.clear();
  if (tries > 5) return fail("Nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.", 429);
  if (!codeMatches(cc, bind, b.code)) return fail("Mã không đúng.");
  TRIES.delete(cc.n);
  const newDate = /^\d{4}-\d{2}-\d{2}$/.test(String(b?.newDate || "")) ? String(b.newDate) : "";
  const done = await applyHold(supabaseAdmin, rel, op, reason, caller, { newDate });
  if (!done.ok) return fail(done.error, 500);
  const notice = await sendHoldNotice(op === "reopen" && newDate ? { ...rel, release_date: newDate } : rel, op, reason, caller.name || caller.email, done.moved);
  return NextResponse.json({ ok: true, state: op === "reopen" ? null : op, patch: done.patch, moved: done.moved, warning: done.warning || undefined, notified: !!(notice && notice.ok && !notice.skipped), notice_error: notice && !notice.ok ? notice.error : undefined });
}
