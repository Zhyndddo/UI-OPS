// Round 633 — PUBLIC rights-declaration form (per-release signed link, no login).
//   GET  ?token=...                    -> { release: { title, performer, composer } } to pre-fill the form
//   POST { token, form, pdfBase64 }    -> saves the declaration (database row, status "pending") and the signed PDF (Google Drive, link only in the row)
// Protected by: HMAC token per release, per-visitor + global rate limits, strict field cleaning, PDF magic-byte + size check.
import { GENRES } from "../../../lib/releaseGenres";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { newChallenge, readChallenge, codeMatches, sign, unsign, formHash, sha256Hex, describeUa } from "../../../lib/rightsOtp";
import { rightsMailer } from "../../../lib/mailer";
import { buildRightsMailCurrent, notifyEmails } from "../../../lib/rightsEmail";
import { makeHolderLink, sendHolderMail, siteOrigin } from "../../../lib/rightsHolder";
import { dropboxConfigured, sendForSignature } from "../../../lib/dropboxSign";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { readRightsToken, makeRightsToken } from "../../../lib/rightsToken";
import { cleanDeclaration, RIGHTS, PDF_MW, PDF_MH_HOLDER, HOLDER_BOX } from "../../../lib/rightsForm";
import { textKey, artistKeyOf, maskEmail } from "../../../lib/rightsKey";
import { logRights, ensureRightsTicket } from "../../../lib/rightsLog";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { cleanReleaseInfo } from "../../../lib/releaseInfoForm";
import { infoFileName, infoBlocks, metadataBlocks } from "../../../lib/releaseInfoDocs";
import { buildDocx } from "../../../lib/docxLite";
import { rightsBlocks } from "../../../lib/rightsDocBlocks";
import { logAndNotifyDeclaration } from "../../../lib/tgFormNotice";
import { moveInboxToRelease, callDrive, resolveReleasePath, createReleaseFolder } from "../../../lib/releaseDriveFolder";
import { ensureInfoDocs } from "../../../lib/releaseInfoDocsSave";
import { runLinkIntake, linkNoticeLines } from "../../../lib/linkIntake";
import { altEmailList } from "../../../lib/rightsAltEmail";
import { isDemoRequest, sendMailDemoAware, demoUploadOk } from "../../../lib/demoMode";   // Round 858 — /newprojectdemo: same API, side effects go to the test targets

export const maxDuration = 60;   // Round 814 — was 30: replace-submit (two Drive uploads + email + notices) could pass it and answer 504
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
// Round 741 — {master:true,...} -> "Bản ghi, Biểu diễn, Tác giả" for the log sheet (was "[object Object]")
const RIGHT_VI = { master: "Bản ghi", performing: "Biểu diễn", publishing: "Tác giả" };
const logRightsText = (o, until) => Object.keys(RIGHT_VI).filter((k) => o && o[k]).map((k) => RIGHT_VI[k] + (until && until[k] ? ` (đến ${until[k]})` : "")).join(", ");
const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();
const MAX_PDF = 4 * 1024 * 1024;
// Round 858 — demo rows carry verify_audit._demo:true; a demo page only ever sees / compares with demo rows and a real page never sees them
const isDemoVA = (va) => !!(va && va._demo);
const scopeDemo = (q, demo) => (demo ? q.eq("verify_audit->>_demo", "true") : q.or("verify_audit->>_demo.is.null,verify_audit->>_demo.neq.true"));
const slugAscii = (s, n = 60) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, n).replace(/-+$/, "");
// Round 731 — email attachment name of the release-info PDF: Thong-tin-phat-hanh-<DID>-<title>-<artist>.pdf (parts that are empty are skipped)
const infoAttachName = (did, title, artist) => ["Thong-tin-phat-hanh", slugAscii(did, 30), slugAscii(title), slugAscii(artist)].filter(Boolean).join("-") + ".pdf";

async function loadRelease(id) {
  const { data } = await supabaseAdmin.from("releases").select("id, did, title, main_artist, publishing_composer, release_date, single_album_ep, drive_link").eq("id", id).maybeSingle();
  return data || null;
}

// Song-title suggestions: the (id, title, artist, composer) list is kept in server memory for 5 minutes and filtered there,
// so typing in the form costs the database about ONE read per 5 minutes per server instance (nothing is written).
let CACHE = { at: 0, rows: [] };
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
async function titleCache() {
  if (Date.now() - CACHE.at < 5 * 60 * 1000 && CACHE.rows.length) return CACHE.rows;
  const rows = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabaseAdmin.from("releases").select("id, title, main_artist, publishing_composer").order("id").range(from, from + 999);
    if (error || !data) break;
    rows.push(...data.filter((r) => r.title).map((r) => ({ id: r.id, title: r.title, artist: r.main_artist || "", composer: r.publishing_composer || "", n: norm(`${r.title} ${r.main_artist || ""}`), tk: textKey(r.title), ak: artistKeyOf(r.main_artist) })));
    if (data.length < 1000) break;
  }
  CACHE = { at: Date.now(), rows };
  return rows;
}

// Round 645 — as the declarer types title + performer: is that song already declared (same title + performer ignoring accents, case, symbols, look-alike letters)?
// Returns only a MASKED email and a signed claim; the product match lets the declaration attach to the app's release automatically.
async function checkDup(request, ip, sp) {
  const demo = isDemoRequest(request);
  if (await countHits("rd-chk:" + ip) >= 40) return NextResponse.json({ error: "Quá nhiều lượt kiểm tra. Thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("rd-chk:" + ip);
  const tk = textKey(String(sp.get("title") || "").slice(0, 200)), ak = artistKeyOf(String(sp.get("artist") || "").slice(0, 200));
  const out = { declared: false, masked: null, claim: null, release: null };
  if (tk.length < 2) return NextResponse.json(out, { headers: noStore });
  try {
    const { data } = await scopeDemo(supabaseAdmin.from("rights_declarations").select("id, contact_email").eq("title_key", tk).eq("artist_key", ak).in("status", ["pending", "confirmed"]), demo).order("created_at", { ascending: false }).limit(1);
    if (data?.[0]) { out.declared = true; out.masked = data[0].contact_email ? maskEmail(data[0].contact_email) : null; out.maskedAlt = (await altEmailList(supabaseAdmin, data[0].id).catch(() => [])).map((x) => maskEmail(x.email)); out.claim = sign({ id: data[0].id, x: Date.now() + 30 * 60 * 1000 }, "claim"); }
  } catch (e) { /* SQL not run yet: no duplicate check */ }
  if (ak && !demo) {   // demo never links to a real product
    const hits = (await titleCache()).filter((r) => r.tk === tk && r.ak === ak);
    if (hits.length === 1) out.release = { title: hits[0].title, token: makeRightsToken(hits[0].id) };
  }
  return NextResponse.json(out, { headers: noStore });
}

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  const demo = isDemoRequest(request);
  if (new URL(request.url).searchParams.get("view") != null) return NextResponse.json({ vt: sign({ t: new Date().toISOString(), ip, x: Date.now() + 3 * 3600 * 1000 }, "view") }, { headers: noStore });   // Round 649: "form opened" evidence, signed by the server
  if (new URL(request.url).searchParams.get("check") != null) return checkDup(request, ip, new URL(request.url).searchParams);   // Round 645
  const q = new URL(request.url).searchParams.get("q");
  if (q != null) {
    if (await countHits("rd-search:" + ip) >= 60) return NextResponse.json({ error: "Quá nhiều lượt tìm. Thử lại sau ít phút." }, { status: 429, headers: noStore });
    await addHit("rd-search:" + ip);
    if (demo) return NextResponse.json({ results: [] }, { headers: noStore });   // Round 858 — demo form: no real products to pick
    if (q === "_warm") { await titleCache(); return NextResponse.json({ results: [] }, { headers: noStore }); }   // page-load warm-up: first real search is instant
    const needle = norm(q.trim().slice(0, 60));
    if (needle.length < 3) return NextResponse.json({ results: [] }, { headers: noStore });
    const hits = (await titleCache()).filter((r) => r.n.includes(needle)).slice(0, 6);
    // only title / artist / composer are returned; the token links the submit to that product (AR still confirms)
    return NextResponse.json({ results: hits.map((r) => ({ title: r.title, performer: r.artist, composer: r.composer, token: makeRightsToken(r.id) })) }, { headers: noStore });
  }
  if (await countHits("rd-get:" + ip) >= 60) return NextResponse.json({ error: "Quá nhiều lượt truy cập. Thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("rd-get:" + ip);
  const pre = new URL(request.url).searchParams.get("prefill");
  if (pre != null) {   // Round 800 — AR's resend link: the form opens with what this declaration already says (signed + expiring link, made only on the admin side)
    const c = unsign(pre, "prefill");
    if (!c || !c.id || c.x < Date.now()) return NextResponse.json({ error: "expired" }, { status: 404, headers: noStore });
    const { data: r } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", c.id).maybeSingle();
    if (!r || isDemoVA(r.verify_audit) !== demo) return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });
    let info = (r.info && typeof r.info === "object") ? { ...r.info } : {};
    delete info._inbox;
    if (Object.keys(info).length < 4 && r.release_id) { const { data: fr } = await supabaseAdmin.from("release_info_forms").select("answers").eq("release_id", r.release_id).maybeSingle(); if (fr?.answers) info = { ...fr.answers }; }
    const form = {};
    for (const k of ["song_title", "composer", "performer", "producer", "mixer", "contact_email", "proof", "platforms", "platforms_note", "term", "term_note", "signer_name", "holder_name", "holder_email"]) if (r[k] != null) form[k] = r[k];
    for (const k of ["owned", "licensed", "licensed_until"]) if (r[k] && typeof r[k] === "object") form[k] = r[k];
    return NextResponse.json({ form, info }, { headers: noStore });
  }
  const id = demo ? null : readRightsToken(new URL(request.url).searchParams.get("token"));
  const rel = id ? await loadRelease(id) : null;
  if (!rel) return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });
  return NextResponse.json({ release: { title: rel.title || "", performer: rel.main_artist || "", composer: rel.publishing_composer || "" } }, { headers: noStore });
}

const ATT = new Map();   // challenge nonce -> wrong-code attempts (best effort, per server instance)
const fail = (error, status) => NextResponse.json({ error }, { status, headers: noStore });
const esc = (x) => String(x || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

// Round 639 — step A "send_code": email a 6-digit code. step B "verify": check code + consent, return the signed evidence record.
// Round 645 — the song is already declared: send a copy to the old email, or (type old email + code sent to it) unlock a replacement.
const ok = (o) => NextResponse.json({ ok: true, ...o }, { headers: noStore });
const rightsText = (row) => {
  const L = (o) => RIGHTS.filter((r) => o?.[r.key]).map((r) => r.vi).join(", ") || "—";
  return `<table style="border-collapse:collapse;font-size:13px">${[["Bài hát", row.song_title], ["Sáng tác", row.composer], ["Trình bày", row.performer], ["Producer", row.producer], ["Mixer", row.mixer], ["Quyền sở hữu", L(row.owned)], ["Quyền được cấp phép", L(row.licensed)], ["Nền tảng", row.platforms === "all" ? "Tất cả" : row.platforms_note || "Một số"], ["Thời hạn đăng tải", row.term === "perpetual" ? "Vĩnh viễn" : `Có thời hạn ${row.term_note || ""}`], ["Người gửi", row.signer_name], ["Chức vụ", row.signer_role || row.info?.sender_role || "—"], ["Email", row.contact_email || "—"], ["Ngày khai báo", new Date(row.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })]].map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#666">${k}</td><td style="padding:3px 0"><b>${esc(v || "—")}</b></td></tr>`).join("")}</table>${row.pdf_url ? `<p><a href="${esc(row.pdf_url)}">Mở bản PDF đã khai báo</a></p>` : ""}`;
};
// Round 812 — VIEENT staff may unlock with the internal email they sign in to the app with (profiles.email); the log then names who did it.
async function staffByEmail(email) {
  const e = String(email || "").trim().toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(e)) return null;
  try {
    const { data } = await supabaseAdmin.from("profiles").select("id, name, email, role").ilike("email", e.replace(/[\\%_]/g, (m) => "\\" + m)).limit(1);
    const p = data?.[0];
    return p && String(p.email || "").trim().toLowerCase() === e ? p : null;
  } catch { return null; }
}
const staffActor = (p) => (p ? `staff:${p.name || p.email}`.slice(0, 120) : undefined);

async function dupStep(request, body, ip) {
  const demo = isDemoRequest(request);
  const c = unsign(body.claim, "claim");
  if (!c || c.x < Date.now()) return fail("Phiên đã hết hạn. Vui lòng nhập lại tên bài hát để kiểm tra.", 400);
  const { data: row } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", c.id).maybeSingle();
  if (!row || !["pending", "confirmed"].includes(row.status) || isDemoVA(row.verify_audit) !== demo) return fail("Khai báo cũ không còn hiệu lực. Vui lòng tải lại trang.", 404);
  const song_key = `${demo ? "demo|" : ""}${row.title_key}|${row.artist_key}`;
  const log = (action, extra = {}) => logRights(supabaseAdmin, { song_key, declaration_id: row.id, ticket_id: row.ticket_id, action, ip, ...extra });
  // Round 806 — "xem lại bản đã khai báo": shown on screen (read-only, greyed) instead of emailed. Only the declaration itself — never the contact email,
  // right-holder, signer or proof — so a person who merely typed the same title + artist does not get private details.
  if (body.action === "view") {
    if (await countHits("rd-view-ip:" + ip) >= 20) return fail("Đã xem quá nhiều lần. Vui lòng thử lại sau 10 phút.", 429);
    await addHit("rd-view-ip:" + ip);
    await log("view_shown");
    return ok({ view: { song_title: row.song_title || "", composer: row.composer || "", performer: row.performer || "", producer: row.producer || "", mixer: row.mixer || "", owned: row.owned || {}, licensed: row.licensed || {}, licensed_until: row.licensed_until || {}, platforms: row.platforms || "", platforms_note: row.platforms_note || "", term: row.term || "", term_note: row.term_note || "", status: row.status, created_at: row.created_at } });
  }
  // Round 811 — besides the email that sent the declaration, AR can allow extra emails (with a recorded reason); a code goes to whichever allowed email is typed
  const to = String(row.contact_email || "").trim(), alts = (await altEmailList(supabaseAdmin, row.id).catch(() => [])).map((x) => x.email);
  const allowed = [to.toLowerCase(), ...alts].filter(Boolean);
  if (!allowed.length) { await log("old_no_email"); return fail("Khai báo cũ không có email để xác nhận. Vui lòng liên hệ VIEENT (AR) để được hỗ trợ.", 400); }
  const key = `old:${row.id}`, mail = rightsMailer();
  if (!mail) return fail("Hệ thống email chưa được cấu hình. Vui lòng báo VIEENT.", 503);

  if (body.action === "copy") {
    if (!to) return fail("Khai báo cũ không có email gốc để gửi bản sao. Hãy chọn xoá khai báo cũ và nhập email đã được VIEENT cho phép.", 400);
    if (await countHits("rd-copy:" + row.id) >= 3 || await countHits("rd-copy-ip:" + ip) >= 6) return fail("Đã gửi quá nhiều lần. Vui lòng thử lại sau 10 phút.", 429);
    await addHit("rd-copy:" + row.id); await addHit("rd-copy-ip:" + ip);
    try { await sendMailDemoAware(mail, demo, { to, subject: `VIEENT — Bản sao khai báo bản quyền: ${row.song_title}`.slice(0, 150), html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Có người vừa yêu cầu xem lại khai báo bản quyền đã gửi bằng email này:</p>${rightsText(row)}<p style="font-size:12px;color:#666">Nếu không phải bạn yêu cầu, bạn có thể bỏ qua email này.</p></div>` }); }
    catch (e) { console.error("[rights-declaration] copy mail failed:", e.message); return fail("Không gửi được email. Vui lòng thử lại.", 502); }
    await log("copy_sent", { detail: { to: maskEmail(to) } });
    return ok({ masked: maskEmail(to) });
  }
  const reason = String(body.reason || "").trim().slice(0, 500);
  if (reason.length < 5) return fail("Vui lòng nhập lý do xoá khai báo cũ (ít nhất 5 ký tự).", 400);

  if (body.action === "old_code") {
    if (await countHits("rd-old:" + row.id + ip) >= 5) return fail("Nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút.", 429);
    const typed = String(body.typed_email || "").trim().toLowerCase();
    const staff = allowed.includes(typed) ? null : await staffByEmail(typed);
    if (!allowed.includes(typed) && !staff) { await addHit("rd-old:" + row.id + ip); await log("old_email_mismatch", { reason, detail: { typed: maskEmail(typed) } }); return fail("Email không khớp với email đã dùng để khai báo.", 400); }
    if (await countHits("rd-oldotp:" + row.id) >= 3) return fail("Đã gửi mã quá nhiều lần. Vui lòng thử lại sau 10 phút.", 429);
    await addHit("rd-oldotp:" + row.id);
    const { challenge, code } = newChallenge(`${key}:${typed}`);   // the code is bound to the typed email
    try { await sendMailDemoAware(mail, demo, { to: typed, subject: `VIEENT — Mã xác nhận xoá khai báo bản quyền: ${code}`, html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Có người yêu cầu xoá khai báo bản quyền ca khúc <b>${esc(row.song_title)}</b> để khai báo lại. Mã xác nhận:</p><p style="font-size:30px;font-weight:800;letter-spacing:6px">${code}</p><p>Lý do được ghi: ${esc(reason)}</p><p>Mã có hiệu lực 10 phút. Nếu không phải bạn, hãy bỏ qua email này — khai báo cũ vẫn được giữ.</p></div>` }); }
    catch (e) { console.error("[rights-declaration] old code mail failed:", e.message); return fail("Không gửi được email mã xác nhận. Vui lòng thử lại.", 502); }
    await log("delete_requested", { reason, actor: staffActor(staff), detail: { to: maskEmail(typed), alt: typed !== to.toLowerCase(), ...(staff ? { internal: true, profile_id: staff.id } : {}) } });
    return ok({ challenge, masked: maskEmail(typed) });
  }
  // old_verify
  const cc = readChallenge(body.challenge);
  if (!cc) return fail("Mã đã hết hạn. Vui lòng bấm gửi lại mã.", 400);
  if (ATT.size > 500) ATT.clear();
  const tries = (ATT.get(cc.n) || 0) + 1; ATT.set(cc.n, tries);
  if (tries > 5) return fail("Nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.", 429);
  const typedV = String(body.typed_email || "").trim().toLowerCase();
  if (!typedV || !codeMatches(cc, `${key}:${typedV}`, body.code)) return fail("Mã không đúng.", 400);
  ATT.delete(cc.n);
  const staffV = allowed.includes(typedV) ? null : await staffByEmail(typedV);
  await log("delete_verified", { reason, actor: staffActor(staffV), detail: staffV ? { internal: true, profile_id: staffV.id } : undefined });
  return ok({ replaceToken: sign({ id: row.id, tk: row.title_key, ak: row.artist_key, reason, x: Date.now() + 60 * 60 * 1000 }, "replace") });
}

async function otpStep(request, body, ip) {
  const demo = isDemoRequest(request);
  const v = cleanDeclaration(body.form);
  if (!v.ok) return fail(v.error, 400);
  const d = v.data;
  if (body.consent !== true) return fail("Vui lòng tích đồng ý cho VIEENT ghi nhận thông tin xác minh.", 400);
  const email = d.contact_email.toLowerCase();
  if (body.action === "send_code") {
    if (await countHits("rd-otp:" + ip) >= 5 || await countHits("rd-otp-e:" + email) >= 3) return fail("Đã gửi mã quá nhiều lần. Vui lòng thử lại sau 10 phút.", 429);
    const mail = rightsMailer();
    if (!mail) return fail("Hệ thống email chưa được cấu hình. Vui lòng báo VIEENT.", 503);
    await addHit("rd-otp:" + ip); await addHit("rd-otp-e:" + email);
    const { challenge, code } = newChallenge(email);
    try {
      await sendMailDemoAware(mail, demo, {
        to: d.contact_email, subject: `VIEENT — Mã xác nhận khai báo bản quyền: ${code}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Mã xác nhận của bạn để gửi khai báo bản quyền ca khúc <b>${esc(d.song_title)}</b>:</p><p style="font-size:30px;font-weight:800;letter-spacing:6px">${code}</p><p>Mã có hiệu lực trong 10 phút. Nếu bạn không thực hiện khai báo này, hãy bỏ qua email.</p></div>`,
      });
    } catch (e) { console.error("[rights-declaration] code mail failed:", e.message); return fail("Không gửi được email mã xác nhận. Vui lòng kiểm tra địa chỉ email và thử lại.", 502); }
    return NextResponse.json({ ok: true, challenge, sentToken: sign({ t: new Date().toISOString(), ip, x: Date.now() + 30 * 60 * 1000 }, "sent") }, { headers: noStore });
  }
  // Round 720 — "attest": no email code any more. Same signed evidence record, flagged unverified (the email was typed, not proven).
  const attest = body.action === "attest";
  if (attest) { if (await countHits("rd-att:" + ip) >= 30) return fail("Quá nhiều lượt gửi. Vui lòng thử lại sau ít phút.", 429); await addHit("rd-att:" + ip); }
  else {
  const c = readChallenge(body.challenge);
  if (!c) return fail("Mã đã hết hạn. Vui lòng bấm gửi lại mã.", 400);
  if (ATT.size > 500) ATT.clear();
  const tries = (ATT.get(c.n) || 0) + 1; ATT.set(c.n, tries);
  if (tries > 5) return fail("Nhập sai quá nhiều lần. Vui lòng bấm gửi lại mã mới.", 429);
  if (!codeMatches(c, email, body.code)) return fail(c.e !== email ? "Email đã thay đổi sau khi gửi mã. Vui lòng gửi lại mã." : "Mã không đúng.", 400);
  ATT.delete(c.n);
  }
  const h = (k) => request.headers.get(k) || "";
  const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const cl = body.client && typeof body.client === "object" ? body.client : {};
  const t = (x, n) => String(x == null ? "" : x).slice(0, n);
  const ua = h("user-agent").slice(0, 300);
  const now = new Date().toISOString();
  const vw = unsign(body.viewToken, "view"), st = unsign(body.sentToken, "sent");   // Round 649: when the form was opened / the code was sent (server-signed, so they cannot be faked)
  const audit = {
    ...(vw ? { viewed_at: vw.t, viewed_ip: vw.ip } : {}), ...(st ? { sent_at: st.t, sent_ip: st.ip } : {}),
    email, ...(attest ? { unverified: true } : {}), verified_at: now, consent_at: now, form_hash: formHash(d), ip, ua, ...describeUa(ua),
    country: t(h("x-vercel-ip-country"), 8), region: t(h("x-vercel-ip-country-region"), 20), city: t(dec(h("x-vercel-ip-city")), 60),
    lat: t(h("x-vercel-ip-latitude"), 12), lon: t(h("x-vercel-ip-longitude"), 12),
    client: { tz: t(cl.tz, 60), lang: t(cl.lang, 20), screen: t(cl.screen, 20), platform: t(cl.platform, 40) },
    // Round 746 — every tick the artist confirmed, with the time and the form language (stored in verify_audit, inside the signed record)
    agreements: (() => { const a = body.agreements && typeof body.agreements === "object" ? body.agreements : {}; return { consent: true, truth: a.truth === true, terms: a.terms === true, ai_policy: a.ai_policy === true, form_lang: t(a.lang, 4), at: now }; })(),
  };
  return NextResponse.json({ ok: true, audit, auditToken: sign({ ...audit, x: Date.now() + 30 * 60 * 1000 }, "audit") }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  const demo = isDemoRequest(request);
  if (await countHits("rd-post:" + ip) >= 8 || await countHits("rd-post:all") >= 300) return NextResponse.json({ error: "Quá nhiều lượt gửi. Vui lòng thử lại sau 10 phút." }, { status: 429, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400, headers: noStore }); }
  if (body.website) return NextResponse.json({ ok: true, fake: true }, { headers: noStore });   // honeypot
  if (body.action === "send_code" || body.action === "verify" || body.action === "attest") return otpStep(request, body, ip);
  if (["copy", "view", "old_code", "old_verify"].includes(body.action)) return dupStep(request, body, ip);   // Round 645
  // No token = the one public link: the declaration is saved unlinked and AR picks the product when confirming.
  let rel = null;
  if (body.token && demo) return NextResponse.json({ error: "Bản demo chỉ dùng form trống (không gắn link sản phẩm thật)." }, { status: 400, headers: noStore });
  if (body.token) {
    const id = readRightsToken(body.token);
    rel = id ? await loadRelease(id) : null;
    if (!rel) return NextResponse.json({ error: "Link không hợp lệ." }, { status: 404, headers: noStore });
  }
  const v = cleanDeclaration(body.form);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400, headers: noStore });
  const d = v.data;
  // Round 698 — combined page: the release-info answers travel with the declaration (one email code, one submit). Checked BEFORE anything is stored.
  let info = null;
  if (body.info) {
    const ci = cleanReleaseInfo({ ...body.info, song_title: d.song_title, performer: d.performer, composer: d.composer, producer: d.producer, mixer: d.mixer, contact_email: d.contact_email }, { intro: true });
    if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
    if (ci.data.genres.some((g) => !GENRES.includes(g))) return NextResponse.json({ error: "Thể loại phải chọn từ danh sách." }, { status: 400, headers: noStore });   // Round 720
    info = ci.data;
  }
  const inboxKey = /^[a-f0-9]{16,40}$/.test(String(body.inboxKey || "")) ? String(body.inboxKey) : "";
  const infoDraft = info && !rel ? (inboxKey ? { ...info, _inbox: inboxKey } : info) : null;   // Round 699: blank form, song not linked to a product yet -> kept on the declaration until AR links it
  // Round 639: the submit must carry the signed evidence record from the email-code step, for exactly this form content + email
  const au = unsign(body.auditToken, "audit");
  if (!au || au.x < Date.now() || au.form_hash !== formHash(d) || au.email !== d.contact_email.toLowerCase()) return fail("Chưa xác minh email, hoặc nội dung đã thay đổi sau khi xác minh. Vui lòng bấm gửi lại để nhận mã mới.", 400);
  await addHit("rd-post:" + ip); await addHit("rd-post:all");

  // Round 645 — same song (title + performer ignoring accents / case / symbols / look-alike letters)
  const tk = textKey(d.song_title), ak = artistKeyOf(d.performer), song_key = `${demo ? "demo|" : ""}${tk}|${ak}`;
  const reason = String(body.change_reason || "").trim().slice(0, 500);
  let replaced = null;
  if (body.replaceToken) {
    const rt = unsign(body.replaceToken, "replace");
    if (!rt || rt.x < Date.now()) return fail("Phiên xác nhận xoá khai báo cũ đã hết hạn. Vui lòng làm lại bước xác nhận.", 400);
    if (rt.tk !== tk || rt.ak !== ak) return fail("Khai báo mới phải cùng tên bài hát và nghệ sĩ với khai báo cũ.", 400);
    const { data: o } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", rt.id).maybeSingle();
    if (o && ["pending", "confirmed"].includes(o.status) && isDemoVA(o.verify_audit) === demo) replaced = { ...o, replace_reason: rt.reason };
    if (replaced && reason.length < 5) return fail("Vui lòng nhập lý do thay đổi (ít nhất 5 ký tự).", 400);
  }
  if (!replaced && tk.length >= 2) {   // the form hides the rest when a duplicate is found; this stops anyone skipping that
    let dup = null;
    try { const { data } = await scopeDemo(supabaseAdmin.from("rights_declarations").select("id").eq("title_key", tk).eq("artist_key", ak).in("status", ["pending", "confirmed"]), demo).limit(1); dup = data?.[0] || null; } catch (e) { /* SQL not run yet */ }
    if (dup) return NextResponse.json({ error: "Bài hát này đã được khai báo. Vui lòng tải lại trang và chọn xoá khai báo cũ hoặc xem lại bản đã khai báo.", declared: true }, { status: 409, headers: noStore });
  }

  const b64 = String(body.pdfBase64 || "");
  // Round 725: the info part is a SECOND, separate PDF (only when the combined form was used). Validated like the rights PDF.
  let ib64 = String(body.infoPdfBase64 || "");
  { const ib = ib64 ? Buffer.from(ib64, "base64") : null; if (!(ib && ib.length > 100 && ib.length <= MAX_PDF && ib[0] === 0x25 && ib[1] === 0x50 && ib[2] === 0x44 && ib[3] === 0x46)) ib64 = ""; }
  let infoPdfUrl = null;
  // Round 873 (demo) — Word copies are built HERE, in parallel with the Drive uploads (the browser no longer builds them before sending): the info doc + the metadata/lyrics doc, or a plain summary of the declaration
  const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  let wordFiles = [];
  if (demo) {
    try {
      const b64of = async (blocks) => Buffer.from(await buildDocx(blocks)).toString("base64");
      if (info) { const mi = { ...info, lyricist: info.lyricist || d.composer }; wordFiles = [["info", await b64of(infoBlocks(mi, { v2: true })), "ThongTinPhatHanh"], ["meta", await b64of(metadataBlocks(mi)), "Metadata"]]; }
      else wordFiles = [["rights", await b64of(rightsBlocks(d, { name: d.signer_name, role: d.signer_role })), "KhaiBao"]];
    } catch (e) { wordFiles = []; /* the PDFs still go */ }
  }
  const id = randomUUID();

  // 0) right holder must sign (licensed rights): Dropbox Sign request FIRST, so if it fails nothing is stored and the form keeps its data
  const needsHolder = !!(d.holder_name && d.holder_email);
  let sign = { status: "none", id: null, test: false, provider: null };
  // Round 641: default = in-house confirmation (email link + email code). RIGHTS_SIGN_PROVIDER=dropbox switches back to Dropbox Sign.
  const provider = process.env.RIGHTS_SIGN_PROVIDER === "dropbox" ? "dropbox" : "inhouse";
  if (needsHolder) {
    if (provider === "inhouse") sign = { status: "sent", id: null, test: false, provider: "inhouse" };
    else if (!dropboxConfigured()) sign = { status: "not_configured", id: null, test: false, provider: "dropbox" };
    else {
      const pdf = Buffer.from(b64, "base64");
      if (!(pdf.length > 100 && pdf.length <= MAX_PDF && pdf[0] === 0x25 && pdf[1] === 0x50)) return NextResponse.json({ error: "Không tạo được file PDF để gửi ký. Vui lòng thử lại." }, { status: 400, headers: noStore });
      const k = 595 / PDF_MW;   // mock-up units -> PDF points
      try {
        const r = await sendForSignature({
          pdf, declarationId: id, name: d.holder_name, email: d.holder_email,
          title: `Khai báo bản quyền: ${d.song_title}`, subject: `VIEENT — xác nhận quyền ca khúc "${d.song_title}"`.slice(0, 250),
          message: `${d.signer_name || "Người khai báo"} đã khai báo bản quyền ca khúc "${d.song_title}" với VIEENT và ghi nhận bạn là chủ sở hữu quyền được cấp phép. Vui lòng mở văn bản và ký xác nhận.`,
          field: { x: Math.round(HOLDER_BOX.x * k), y: Math.round(HOLDER_BOX.y * k), width: Math.round(HOLDER_BOX.w * k), height: Math.round(HOLDER_BOX.h * k) },
        });
        sign = { status: "sent", id: r.id, test: r.test, provider: "dropbox" };
      } catch (e) {
        console.error("[rights-declaration] Dropbox Sign failed:", e.message);
        return NextResponse.json({ error: "Không gửi được yêu cầu ký tới chủ sở hữu quyền. Vui lòng kiểm tra email của họ và thử lại." }, { status: 502, headers: noStore });
      }
    }
  }

  // 1) the filled PDF -> Google Drive (never the database)
  const uploadDrive = async () => {
  let pdfUrl = null;
  if (b64) {
    const buf = Buffer.from(b64, "base64");
    const isPdf = buf.length > 100 && buf.length <= MAX_PDF && buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46;
    const url = clean(process.env.DRIVE_WEBHOOK_URL || process.env.HALLOWEEN_DRIVE_WEBHOOK_URL);
    const secret = clean(process.env.DRIVE_SECRET || process.env.HALLOWEEN_DRIVE_SECRET);
    // Round 867 — demo: the PDFs go to a small "rights-declarations" folder INSIDE the demo Drive folder (when Apps Script v19c answers the ping); otherwise they are only e-mailed. Nothing ever goes to the real folder in demo.
    if (isPdf && url && secret && (!demo || await demoUploadOk())) {
      const ascii = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
      const filename = `${demo ? "DEMO_" : ""}KhaiBao_${ascii(rel?.did) || "public"}_${ascii(d.song_title) || "song"}_${Date.now()}.pdf`;
      // Round 814 — the two PDFs go to Drive AT THE SAME TIME and the product-folder copies too (was one after the other: up to 22+22+25+25 s, past the 30 s limit -> 504 on replace)
      const post = async (name, data, ms, mime = "application/pdf") => {
        const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), ms);
        try {
          const res = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow", signal: ctrl.signal,
            body: JSON.stringify({ secret, filename: name, mimeType: mime, dataBase64: data, subfolder: "rights-declarations", ...(demo ? { demo: true } : {}) }) });
          const j = await res.json().catch(() => null);
          return j?.ok && j.url ? j.url : null;
        } catch (e) { return null; /* the declaration is still saved; AR sees "no PDF" / the file is still emailed */ } finally { clearTimeout(timer); }
      };
      const [u1, u2] = await Promise.all([post(filename, b64, 18000), ib64 ? post(filename.replace(/^KhaiBao_/, "ThongTinPhatHanh_"), ib64, 18000) : Promise.resolve(null), ...wordFiles.map(([, data, tag]) => post(filename.replace(/^KhaiBao_/, `${tag}_`).replace(/\.pdf$/, ".docx"), data, 18000, DOCX_MIME))]);
      pdfUrl = u1; if (u2) infoPdfUrl = u2;
      // Round 725: product already known -> the PDF also goes into that product's own Drive folder (never blocks the submit)
      if (pdfUrl && rel?.id && !demo) {
        try {
          await createReleaseFolder(supabaseAdmin, rel.id);
          const rp = await resolveReleasePath(supabaseAdmin, rel.id);
          if (rp.ok) {
            await Promise.all([
              callDrive({ action: "releaseSaveFile", ...rp.path, fileName: `Khai bao ban quyen - ${d.song_title || "bai hat"}.pdf`, mimeType: "application/pdf", dataBase64: b64 }, 20000),
              ib64 ? callDrive({ action: "releaseSaveFile", ...rp.path, fileName: infoFileName(info || { song_title: d.song_title, performer: d.performer }) + ".pdf", mimeType: "application/pdf", dataBase64: ib64 }, 20000) : Promise.resolve(null),
            ]);
          }
        } catch (e) { /* ignore */ }
      }
    }
  }
  return pdfUrl;
  };

  // 2) the answers -> a small database row
  const row = {
    id, holder_name: d.holder_name || null, holder_email: d.holder_email || null, sign_request_id: sign.id, sign_status: sign.status, sign_test: sign.test, sign_provider: sign.provider,
    release_id: rel?.id || null, song_title: d.song_title, composer: d.composer, performer: d.performer, producer: d.producer, mixer: d.mixer,
    owned: d.owned, licensed: d.licensed, licensed_until: d.licensed_until, contact_email: d.contact_email || null, proof: d.proof || null, platforms: d.platforms || null, platforms_note: d.platforms_note || null,
    term: d.term, term_note: d.term_note || null, signer_name: d.signer_name, signer_role: d.signer_role || null, pdf_url: null, ...(infoDraft ? { info: infoDraft } : {}),
    title_key: tk, artist_key: ak, change_reason: replaced ? reason : null,
    verify_audit: (({ x, ...rest }) => ({ ...rest, submit_ip: ip, submit_at: new Date().toISOString(), ...(demo ? { _demo: true } : {}) }))(au),
    pdf_sha256: b64 ? sha256Hex(Buffer.from(b64, "base64")) : null, consent_at: au.consent_at,
  };
  let { error } = await supabaseAdmin.from("rights_declarations").insert(row);
  // Round 637 hotfix: if the Round 637 SQL has not been run yet (unknown column), save without the two new fields instead of failing.
  if (error && /licensed_until|contact_email|schema cache|column/i.test(error.message || "")) {
    const old = { ...row };
    for (const k of ["licensed_until", "contact_email", "holder_name", "holder_email", "sign_request_id", "sign_status", "sign_test", "sign_provider", "verify_audit", "pdf_sha256", "consent_at", "title_key", "artist_key", "change_reason", "info", "signer_role"]) delete old[k];
    ({ error } = await supabaseAdmin.from("rights_declarations").insert(old));
  }
  if (error) {
    console.error("[rights-declaration] insert failed:", error.message);
    const missing = /relation .* does not exist|schema cache/i.test(error.message || "");
    return NextResponse.json({ error: missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu). Vui lòng báo VIEENT." : "Không lưu được. Vui lòng thử lại." }, { status: 500, headers: noStore });
  }
  if (info && rel) {   // the info row is written once the declaration itself is stored; a failure here never loses the declaration
    try {
      const now = new Date().toISOString();
      const { error: ie } = await supabaseAdmin.from("release_info_forms").upsert({ release_id: rel.id, answers: info, status: "submitted", source: body.infoDemo ? "demo" : "public", contact_email: d.contact_email || null, submitted_at: now, updated_at: now }, { onConflict: "release_id" });
      if (ie) console.error("[rights-declaration] info save failed:", ie.message);
      else if (inboxKey) { const mv = await moveInboxToRelease(supabaseAdmin, rel.id, inboxKey); if (!mv?.ok) console.error("[rights-declaration] inbox move failed:", mv?.error); }   // picked a product after uploading
    } catch (e) { console.error("[rights-declaration] info save failed:", e.message); }
  }
  // Round 645 — the old declaration is kept (status "superseded", never deleted); the song's ticket is created or REOPENED; everything is logged
  if (replaced) await supabaseAdmin.from("rights_declarations").update({ status: "superseded", replaced_by: id, replace_reason: replaced.replace_reason || null }).eq("id", replaced.id);
  const tkt = demo ? null : await ensureRightsTicket(supabaseAdmin, { id, song_key, song_title: d.song_title, performer: d.performer, signer_name: d.signer_name, release_id: rel?.id || null });
  await logRights(supabaseAdmin, { song_key, declaration_id: id, ticket_id: tkt?.id, action: replaced ? "replaced" : "declared", reason: replaced ? reason : null, ip, detail: { old_id: replaced?.id || null, old_email: replaced?.contact_email ? maskEmail(replaced.contact_email) : null, new_email: maskEmail(d.contact_email), ticket_reopened: !!tkt?.reopened } });
  // optional: email the SAME pdf to the address the submitter typed (one recipient, fixed template). No email / failure -> the page downloads it.
  // Round 640: Drive upload and email now run AT THE SAME TIME (was one after the other) -> the submit waits for the slower one only.
  let mailFail = null;   // Round 841 — remembered so a failed confirmation e-mail leaves a record in the ticket history (before: only the server log)
  const sendMail = async () => {
    // Round 766 — ONE e-mail: To = the artist, Cc = leader + AR groups (RIGHTS_NOTIFY_EMAILS), the artist is asked to "Reply all" with a confirmation sentence.
    // It replaces the separate internal copy. Written in the language chosen on the form. No artist e-mail typed -> the groups get it directly.
    const mail = rightsMailer();
    if (!mail) return false;
    const cc = notifyEmails().filter((x) => x.toLowerCase() !== String(d.contact_email || "").toLowerCase());
    const to = d.contact_email || cc.join(", ");
    if (!to || (!b64 && !ib64 && !wordFiles.length)) return false;
    const lang = au?.agreements?.form_lang;
    const { subject, html } = buildRightsMailCurrent(lang, { d: { ...d, id }, replaced, reason, needsHolder, origin: siteOrigin(request) });
    try {
      await sendMailDemoAware(mail, demo, {
        replyTo: cc.length ? cc.join(", ") : mail.replyTo, to, ...(d.contact_email && cc.length ? { cc: cc.join(", ") } : {}), subject, html,
        attachments: [...(b64 ? [{ filename: "Khai-bao-ban-quyen.pdf", content: Buffer.from(b64, "base64"), contentType: "application/pdf" }] : []), ...(ib64 ? [{ filename: infoAttachName(rel?.did, d.song_title, d.performer), content: Buffer.from(ib64, "base64"), contentType: "application/pdf" }] : []), ...wordFiles.map(([k, data]) => ({ filename: k === "info" ? "Thong-tin-phat-hanh.docx" : k === "meta" ? "Metadata-Lyrics.docx" : "Khai-bao-ban-quyen.docx", content: Buffer.from(data, "base64"), contentType: DOCX_MIME }))],
      });
      return true;
    } catch (e) { console.error("[rights-declaration] mail failed:", e.message); mailFail = { to, error: String(e.message || e).slice(0, 300) }; return false; }
  };
  const sendHolder = async () => {   // the right holder gets their private confirmation link
    if (demo || !(needsHolder && sign.provider === "inhouse")) return null;   // Round 858 — demo: no holder mail yet
    const m = rightsMailer();
    if (!m) return false;
    try { await sendHolderMail(m, { ...row, id }, makeHolderLink(siteOrigin(request), id)); return true; } catch (e) { console.error("[rights-declaration] holder mail failed:", e.message); return false; }
  };
  const sendOld = async () => {   // the OLD email is told when its declaration was replaced (same inbox: the mail above already says so)
    if (!replaced?.contact_email || replaced.contact_email.toLowerCase() === d.contact_email.toLowerCase()) return null;
    const m = rightsMailer();
    if (!m) return false;
    try {
      await sendMailDemoAware(m, demo, { to: replaced.contact_email, subject: `VIEENT — Khai báo bản quyền "${d.song_title}" đã được thay bằng khai báo mới`.slice(0, 150),
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Khai báo bản quyền của bạn cho ca khúc <b>${esc(d.song_title)}</b> đã được thay bằng một khai báo mới (gửi từ email ${esc(maskEmail(d.contact_email))}).</p><p>Lý do được ghi: ${esc(reason)}</p><p>Nếu không phải bạn thực hiện, vui lòng liên hệ VIEENT (AR) ngay.</p></div>` });
      return true;
    } catch (e) { console.error("[rights-declaration] old-email notice failed:", e.message); return false; }
  };
  const uploadP = uploadDrive();
  // Round 843 — product already known: the two editable Word files (Thông tin phát hành + Metadata/Lyrics) are made too, after the PDF upload (so the product folder exists). A failure is logged, never blocks.
  const docsP = (info && rel) ? uploadP.catch(() => null).then(() => ensureInfoDocs(supabaseAdmin, rel.id, { force: true, timeoutMs: 15000 })).catch((e) => ({ ok: false, error: e.message })) : Promise.resolve(null);
  // Round 781 — Drive links the partner typed are copied into the submission folder; other hosts are flagged in the Telegram notice (download by hand)
  const linkP = (async () => {
    if (!info || demo) return null;
    try {
      let target = null;
      if (rel) { const p = await resolveReleasePath(supabaseAdmin, rel.id); if (p?.ok) target = p.path; }
      else if (inboxKey) target = { inboxKey };
      return await runLinkIntake(info, target);
    } catch (e) { console.error("[rights-declaration] link intake failed:", e.message); return null; }
  })();
  const [pdfUrl, emailed, holderMailed, linkRes, docsRes] = await Promise.all([uploadP, sendMail(), sendHolder(), sendOld(), linkP, docsP]).then((r) => [r[0], r[1], r[2], r[4], r[5]]);
  if (docsRes && !docsRes.ok && !docsRes.skipped) await logRights(supabaseAdmin, { song_key, declaration_id: id, ticket_id: tkt?.id, action: "info_docs_failed", ip, detail: { errors: docsRes.errors || docsRes.error || "failed" } });
  if (!emailed && (d.contact_email || mailFail)) await logRights(supabaseAdmin, { song_key, declaration_id: id, ticket_id: tkt?.id, action: "confirm_email_failed", ip, detail: { to: mailFail?.to || d.contact_email || null, error: mailFail?.error || (rightsMailer() ? "no PDF or no recipient" : "SMTP not configured") } });
  const upd = { ...(pdfUrl ? { pdf_url: pdfUrl } : {}), ...(tkt?.id ? { ticket_id: tkt.id } : {}), ...(infoPdfUrl && infoDraft ? { info: { ...infoDraft, _pdf_url: infoPdfUrl } } : {}) };
  if (Object.keys(upd).length) await supabaseAdmin.from("rights_declarations").update(upd).eq("id", id);
  try {   // Round 727: Excel log row + Friday message in the AR group topic (best effort)
    await logAndNotifyDeclaration({
      demo, id, title: d.song_title, performer: d.performer, composer: d.composer, type: info?.release_type || rel?.single_album_ep || "", releaseDate: info?.release_date || rel?.release_date || "",
      label: info?.label || "", sender: d.signer_name, role: d.signer_role || "", email: d.contact_email || "", owned: logRightsText(d.owned), licensed: logRightsText(d.licensed, d.licensed_until), proof: d.proof || "", replaced: replaced ? "có" : "",
      pdfUrl: pdfUrl || "", infoPdfUrl: infoPdfUrl || "", folderUrl: rel?.drive_link || "", inboxKey: inboxKey || "", did: rel?.did || "", linkLines: linkNoticeLines(linkRes),
      agreed: (() => { const a = au?.agreements; if (!a) return ""; const y = (v) => (v ? "có" : "KHÔNG"); return `thiết bị: ${y(a.consent)}; cam kết: ${y(a.truth)}; điều khoản: ${y(a.terms)}; quy định AI: ${y(a.ai_policy)}${a.form_lang ? " | " + a.form_lang : ""}`; })(),
    });
  } catch (e) { console.error("[rights-declaration] notice failed:", e.message); }
  return NextResponse.json({ ok: true, pdfSaved: !!pdfUrl, emailed, signRequested: sign.status === "sent", signTest: sign.test, holderMailed, replaced: !!replaced }, { headers: noStore });
}
