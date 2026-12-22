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
import { isDemoRequest, sendMailDemoAware, demoUploadOk } from "../../../lib/demoMode";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const RIGHT_VI = { master: "B\u1EA3n ghi", performing: "Bi\u1EC3u di\u1EC5n", publishing: "T\xE1c gi\u1EA3" };
const logRightsText = (o, until) => Object.keys(RIGHT_VI).filter((k) => o && o[k]).map((k) => RIGHT_VI[k] + (until && until[k] ? ` (\u0111\u1EBFn ${until[k]})` : "")).join(", ");
const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();
const MAX_PDF = 4 * 1024 * 1024;
const isDemoVA = (va) => !!(va && va._demo);
const scopeDemo = (q, demo) => demo ? q.eq("verify_audit->>_demo", "true") : q.or("verify_audit->>_demo.is.null,verify_audit->>_demo.neq.true");
const slugAscii = (s, n = 60) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, n).replace(/-+$/, "");
const infoAttachName = (did, title, artist) => ["Thong-tin-phat-hanh", slugAscii(did, 30), slugAscii(title), slugAscii(artist)].filter(Boolean).join("-") + ".pdf";
async function loadRelease(id) {
  const { data } = await supabaseAdmin.from("releases").select("id, did, title, main_artist, publishing_composer, release_date, single_album_ep, drive_link").eq("id", id).maybeSingle();
  return data || null;
}
let CACHE = { at: 0, rows: [] };
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
async function titleCache() {
  if (Date.now() - CACHE.at < 5 * 60 * 1e3 && CACHE.rows.length) return CACHE.rows;
  const rows = [];
  for (let from = 0; from < 2e4; from += 1e3) {
    const { data, error } = await supabaseAdmin.from("releases").select("id, title, main_artist, publishing_composer").order("id").range(from, from + 999);
    if (error || !data) break;
    rows.push(...data.filter((r) => r.title).map((r) => ({ id: r.id, title: r.title, artist: r.main_artist || "", composer: r.publishing_composer || "", n: norm(`${r.title} ${r.main_artist || ""}`), tk: textKey(r.title), ak: artistKeyOf(r.main_artist) })));
    if (data.length < 1e3) break;
  }
  CACHE = { at: Date.now(), rows };
  return rows;
}
async function checkDup(request, ip, sp) {
  const demo = isDemoRequest(request);
  if (await countHits("rd-chk:" + ip) >= 40) return NextResponse.json({ error: "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t ki\u1EC3m tra. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt." }, { status: 429, headers: noStore });
  await addHit("rd-chk:" + ip);
  const tk = textKey(String(sp.get("title") || "").slice(0, 200)), ak = artistKeyOf(String(sp.get("artist") || "").slice(0, 200));
  const out = { declared: false, masked: null, claim: null, release: null };
  if (tk.length < 2) return NextResponse.json(out, { headers: noStore });
  try {
    const { data } = await scopeDemo(supabaseAdmin.from("rights_declarations").select("id, contact_email").eq("title_key", tk).eq("artist_key", ak).in("status", ["pending", "confirmed"]), demo).order("created_at", { ascending: false }).limit(1);
    if (data?.[0]) {
      out.declared = true;
      out.masked = data[0].contact_email ? maskEmail(data[0].contact_email) : null;
      out.maskedAlt = (await altEmailList(supabaseAdmin, data[0].id).catch(() => [])).map((x) => maskEmail(x.email));
      out.claim = sign({ id: data[0].id, x: Date.now() + 30 * 60 * 1e3 }, "claim");
    }
  } catch (e) {
  }
  if (ak && !demo) {
    const hits = (await titleCache()).filter((r) => r.tk === tk && r.ak === ak);
    if (hits.length === 1) out.release = { title: hits[0].title, token: makeRightsToken(hits[0].id) };
  }
  return NextResponse.json(out, { headers: noStore });
}
export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  const demo = isDemoRequest(request);
  if (new URL(request.url).searchParams.get("view") != null) return NextResponse.json({ vt: sign({ t: (/* @__PURE__ */ new Date()).toISOString(), ip, x: Date.now() + 3 * 3600 * 1e3 }, "view") }, { headers: noStore });
  if (new URL(request.url).searchParams.get("check") != null) return checkDup(request, ip, new URL(request.url).searchParams);
  const q = new URL(request.url).searchParams.get("q");
  if (q != null) {
    if (await countHits("rd-search:" + ip) >= 60) return NextResponse.json({ error: "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t t\xECm. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt." }, { status: 429, headers: noStore });
    await addHit("rd-search:" + ip);
    if (demo) return NextResponse.json({ results: [] }, { headers: noStore });
    if (q === "_warm") {
      await titleCache();
      return NextResponse.json({ results: [] }, { headers: noStore });
    }
    const needle = norm(q.trim().slice(0, 60));
    if (needle.length < 3) return NextResponse.json({ results: [] }, { headers: noStore });
    const hits = (await titleCache()).filter((r) => r.n.includes(needle)).slice(0, 6);
    return NextResponse.json({ results: hits.map((r) => ({ title: r.title, performer: r.artist, composer: r.composer, token: makeRightsToken(r.id) })) }, { headers: noStore });
  }
  if (await countHits("rd-get:" + ip) >= 60) return NextResponse.json({ error: "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t truy c\u1EADp. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt." }, { status: 429, headers: noStore });
  await addHit("rd-get:" + ip);
  const pre = new URL(request.url).searchParams.get("prefill");
  if (pre != null) {
    const c = unsign(pre, "prefill");
    if (!c || !c.id || c.x < Date.now()) return NextResponse.json({ error: "expired" }, { status: 404, headers: noStore });
    const { data: r } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", c.id).maybeSingle();
    if (!r || isDemoVA(r.verify_audit) !== demo) return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });
    let info = r.info && typeof r.info === "object" ? { ...r.info } : {};
    delete info._inbox;
    if (Object.keys(info).length < 4 && r.release_id) {
      const { data: fr } = await supabaseAdmin.from("release_info_forms").select("answers").eq("release_id", r.release_id).maybeSingle();
      if (fr?.answers) info = { ...fr.answers };
    }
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
const ATT = /* @__PURE__ */ new Map();
const fail = (error, status) => NextResponse.json({ error }, { status, headers: noStore });
const esc = (x) => String(x || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const ok = (o) => NextResponse.json({ ok: true, ...o }, { headers: noStore });
const rightsText = (row) => {
  const L = (o) => RIGHTS.filter((r) => o?.[r.key]).map((r) => r.vi).join(", ") || "\u2014";
  return `<table style="border-collapse:collapse;font-size:13px">${[["B\xE0i h\xE1t", row.song_title], ["S\xE1ng t\xE1c", row.composer], ["Tr\xECnh b\xE0y", row.performer], ["Producer", row.producer], ["Mixer", row.mixer], ["Quy\u1EC1n s\u1EDF h\u1EEFu", L(row.owned)], ["Quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p", L(row.licensed)], ["N\u1EC1n t\u1EA3ng", row.platforms === "all" ? "T\u1EA5t c\u1EA3" : row.platforms_note || "M\u1ED9t s\u1ED1"], ["Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i", row.term === "perpetual" ? "V\u0129nh vi\u1EC5n" : `C\xF3 th\u1EDDi h\u1EA1n ${row.term_note || ""}`], ["Ng\u01B0\u1EDDi g\u1EEDi", row.signer_name], ["Ch\u1EE9c v\u1EE5", row.signer_role || row.info?.sender_role || "\u2014"], ["Email", row.contact_email || "\u2014"], ["Ng\xE0y khai b\xE1o", new Date(row.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })]].map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#666">${k}</td><td style="padding:3px 0"><b>${esc(v || "\u2014")}</b></td></tr>`).join("")}</table>${row.pdf_url ? `<p><a href="${esc(row.pdf_url)}">M\u1EDF b\u1EA3n PDF \u0111\xE3 khai b\xE1o</a></p>` : ""}`;
};
async function staffByEmail(email) {
  const e = String(email || "").trim().toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(e)) return null;
  try {
    const { data } = await supabaseAdmin.from("profiles").select("id, name, email, role").ilike("email", e.replace(/[\\%_]/g, (m) => "\\" + m)).limit(1);
    const p = data?.[0];
    return p && String(p.email || "").trim().toLowerCase() === e ? p : null;
  } catch {
    return null;
  }
}
const staffActor = (p) => p ? `staff:${p.name || p.email}`.slice(0, 120) : void 0;
async function dupStep(request, body, ip) {
  const demo = isDemoRequest(request);
  const c = unsign(body.claim, "claim");
  if (!c || c.x < Date.now()) return fail("Phi\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng nh\u1EADp l\u1EA1i t\xEAn b\xE0i h\xE1t \u0111\u1EC3 ki\u1EC3m tra.", 400);
  const { data: row } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", c.id).maybeSingle();
  if (!row || !["pending", "confirmed"].includes(row.status) || isDemoVA(row.verify_audit) !== demo) return fail("Khai b\xE1o c\u0169 kh\xF4ng c\xF2n hi\u1EC7u l\u1EF1c. Vui l\xF2ng t\u1EA3i l\u1EA1i trang.", 404);
  const song_key = `${demo ? "demo|" : ""}${row.title_key}|${row.artist_key}`;
  const log = (action, extra = {}) => logRights(supabaseAdmin, { song_key, declaration_id: row.id, ticket_id: row.ticket_id, action, ip, ...extra });
  if (body.action === "view") {
    if (await countHits("rd-view-ip:" + ip) >= 20) return fail("\u0110\xE3 xem qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.", 429);
    await addHit("rd-view-ip:" + ip);
    await log("view_shown");
    return ok({ view: { song_title: row.song_title || "", composer: row.composer || "", performer: row.performer || "", producer: row.producer || "", mixer: row.mixer || "", owned: row.owned || {}, licensed: row.licensed || {}, licensed_until: row.licensed_until || {}, platforms: row.platforms || "", platforms_note: row.platforms_note || "", term: row.term || "", term_note: row.term_note || "", status: row.status, created_at: row.created_at } });
  }
  const to = String(row.contact_email || "").trim(), alts = (await altEmailList(supabaseAdmin, row.id).catch(() => [])).map((x) => x.email);
  const allowed = [to.toLowerCase(), ...alts].filter(Boolean);
  if (!allowed.length) {
    await log("old_no_email");
    return fail("Khai b\xE1o c\u0169 kh\xF4ng c\xF3 email \u0111\u1EC3 x\xE1c nh\u1EADn. Vui l\xF2ng li\xEAn h\u1EC7 VIEENT (AR) \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3.", 400);
  }
  const key = `old:${row.id}`, mail = rightsMailer();
  if (!mail) return fail("H\u1EC7 th\u1ED1ng email ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh. Vui l\xF2ng b\xE1o VIEENT.", 503);
  if (body.action === "copy") {
    if (!to) return fail("Khai b\xE1o c\u0169 kh\xF4ng c\xF3 email g\u1ED1c \u0111\u1EC3 g\u1EEDi b\u1EA3n sao. H\xE3y ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 v\xE0 nh\u1EADp email \u0111\xE3 \u0111\u01B0\u1EE3c VIEENT cho ph\xE9p.", 400);
    if (await countHits("rd-copy:" + row.id) >= 3 || await countHits("rd-copy-ip:" + ip) >= 6) return fail("\u0110\xE3 g\u1EEDi qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.", 429);
    await addHit("rd-copy:" + row.id);
    await addHit("rd-copy-ip:" + ip);
    try {
      await sendMailDemoAware(mail, demo, { to, subject: `VIEENT \u2014 B\u1EA3n sao khai b\xE1o b\u1EA3n quy\u1EC1n: ${row.song_title}`.slice(0, 150), html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>C\xF3 ng\u01B0\u1EDDi v\u1EEBa y\xEAu c\u1EA7u xem l\u1EA1i khai b\xE1o b\u1EA3n quy\u1EC1n \u0111\xE3 g\u1EEDi b\u1EB1ng email n\xE0y:</p>${rightsText(row)}<p style="font-size:12px;color:#666">N\u1EBFu kh\xF4ng ph\u1EA3i b\u1EA1n y\xEAu c\u1EA7u, b\u1EA1n c\xF3 th\u1EC3 b\u1ECF qua email n\xE0y.</p></div>` });
    } catch (e) {
      console.error("[rights-declaration] copy mail failed:", e.message);
      return fail("Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email. Vui l\xF2ng th\u1EED l\u1EA1i.", 502);
    }
    await log("copy_sent", { detail: { to: maskEmail(to) } });
    return ok({ masked: maskEmail(to) });
  }
  const reason = String(body.reason || "").trim().slice(0, 500);
  if (reason.length < 5) return fail("Vui l\xF2ng nh\u1EADp l\xFD do xo\xE1 khai b\xE1o c\u0169 (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1).", 400);
  if (body.action === "old_code") {
    if (await countHits("rd-old:" + row.id + ip) >= 5) return fail("Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.", 429);
    const typed = String(body.typed_email || "").trim().toLowerCase();
    const staff = allowed.includes(typed) ? null : await staffByEmail(typed);
    if (!allowed.includes(typed) && !staff) {
      await addHit("rd-old:" + row.id + ip);
      await log("old_email_mismatch", { reason, detail: { typed: maskEmail(typed) } });
      return fail("Email kh\xF4ng kh\u1EDBp v\u1EDBi email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o.", 400);
    }
    if (await countHits("rd-oldotp:" + row.id) >= 3) return fail("\u0110\xE3 g\u1EEDi m\xE3 qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.", 429);
    await addHit("rd-oldotp:" + row.id);
    const { challenge, code } = newChallenge(`${key}:${typed}`);
    try {
      await sendMailDemoAware(mail, demo, { to: typed, subject: `VIEENT \u2014 M\xE3 x\xE1c nh\u1EADn xo\xE1 khai b\xE1o b\u1EA3n quy\u1EC1n: ${code}`, html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>C\xF3 ng\u01B0\u1EDDi y\xEAu c\u1EA7u xo\xE1 khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc <b>${esc(row.song_title)}</b> \u0111\u1EC3 khai b\xE1o l\u1EA1i. M\xE3 x\xE1c nh\u1EADn:</p><p style="font-size:30px;font-weight:800;letter-spacing:6px">${code}</p><p>L\xFD do \u0111\u01B0\u1EE3c ghi: ${esc(reason)}</p><p>M\xE3 c\xF3 hi\u1EC7u l\u1EF1c 10 ph\xFAt. N\u1EBFu kh\xF4ng ph\u1EA3i b\u1EA1n, h\xE3y b\u1ECF qua email n\xE0y \u2014 khai b\xE1o c\u0169 v\u1EABn \u0111\u01B0\u1EE3c gi\u1EEF.</p></div>` });
    } catch (e) {
      console.error("[rights-declaration] old code mail failed:", e.message);
      return fail("Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email m\xE3 x\xE1c nh\u1EADn. Vui l\xF2ng th\u1EED l\u1EA1i.", 502);
    }
    await log("delete_requested", { reason, actor: staffActor(staff), detail: { to: maskEmail(typed), alt: typed !== to.toLowerCase(), ...staff ? { internal: true, profile_id: staff.id } : {} } });
    return ok({ challenge, masked: maskEmail(typed) });
  }
  const cc = readChallenge(body.challenge);
  if (!cc) return fail("M\xE3 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3.", 400);
  if (ATT.size > 500) ATT.clear();
  const tries = (ATT.get(cc.n) || 0) + 1;
  ATT.set(cc.n, tries);
  if (tries > 5) return fail("Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng g\u1EEDi l\u1EA1i m\xE3 m\u1EDBi.", 429);
  const typedV = String(body.typed_email || "").trim().toLowerCase();
  if (!typedV || !codeMatches(cc, `${key}:${typedV}`, body.code)) return fail("M\xE3 kh\xF4ng \u0111\xFAng.", 400);
  ATT.delete(cc.n);
  const staffV = allowed.includes(typedV) ? null : await staffByEmail(typedV);
  await log("delete_verified", { reason, actor: staffActor(staffV), detail: staffV ? { internal: true, profile_id: staffV.id } : void 0 });
  return ok({ replaceToken: sign({ id: row.id, tk: row.title_key, ak: row.artist_key, reason, x: Date.now() + 60 * 60 * 1e3 }, "replace") });
}
async function otpStep(request, body, ip) {
  const demo = isDemoRequest(request);
  const v = cleanDeclaration(body.form);
  if (!v.ok) return fail(v.error, 400);
  const d = v.data;
  if (body.consent !== true) return fail("Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn th\xF4ng tin x\xE1c minh.", 400);
  const email = d.contact_email.toLowerCase();
  if (body.action === "send_code") {
    if (await countHits("rd-otp:" + ip) >= 5 || await countHits("rd-otp-e:" + email) >= 3) return fail("\u0110\xE3 g\u1EEDi m\xE3 qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.", 429);
    const mail = rightsMailer();
    if (!mail) return fail("H\u1EC7 th\u1ED1ng email ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh. Vui l\xF2ng b\xE1o VIEENT.", 503);
    await addHit("rd-otp:" + ip);
    await addHit("rd-otp-e:" + email);
    const { challenge, code } = newChallenge(email);
    try {
      await sendMailDemoAware(mail, demo, {
        to: d.contact_email,
        subject: `VIEENT \u2014 M\xE3 x\xE1c nh\u1EADn khai b\xE1o b\u1EA3n quy\u1EC1n: ${code}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>M\xE3 x\xE1c nh\u1EADn c\u1EE7a b\u1EA1n \u0111\u1EC3 g\u1EEDi khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc <b>${esc(d.song_title)}</b>:</p><p style="font-size:30px;font-weight:800;letter-spacing:6px">${code}</p><p>M\xE3 c\xF3 hi\u1EC7u l\u1EF1c trong 10 ph\xFAt. N\u1EBFu b\u1EA1n kh\xF4ng th\u1EF1c hi\u1EC7n khai b\xE1o n\xE0y, h\xE3y b\u1ECF qua email.</p></div>`
      });
    } catch (e) {
      console.error("[rights-declaration] code mail failed:", e.message);
      return fail("Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email m\xE3 x\xE1c nh\u1EADn. Vui l\xF2ng ki\u1EC3m tra \u0111\u1ECBa ch\u1EC9 email v\xE0 th\u1EED l\u1EA1i.", 502);
    }
    return NextResponse.json({ ok: true, challenge, sentToken: sign({ t: (/* @__PURE__ */ new Date()).toISOString(), ip, x: Date.now() + 30 * 60 * 1e3 }, "sent") }, { headers: noStore });
  }
  const attest = body.action === "attest";
  if (attest) {
    if (await countHits("rd-att:" + ip) >= 30) return fail("Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t g\u1EEDi. Vui l\xF2ng th\u1EED l\u1EA1i sau \xEDt ph\xFAt.", 429);
    await addHit("rd-att:" + ip);
  } else {
    const c = readChallenge(body.challenge);
    if (!c) return fail("M\xE3 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3.", 400);
    if (ATT.size > 500) ATT.clear();
    const tries = (ATT.get(c.n) || 0) + 1;
    ATT.set(c.n, tries);
    if (tries > 5) return fail("Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3 m\u1EDBi.", 429);
    if (!codeMatches(c, email, body.code)) return fail(c.e !== email ? "Email \u0111\xE3 thay \u0111\u1ED5i sau khi g\u1EEDi m\xE3. Vui l\xF2ng g\u1EEDi l\u1EA1i m\xE3." : "M\xE3 kh\xF4ng \u0111\xFAng.", 400);
    ATT.delete(c.n);
  }
  const h = (k) => request.headers.get(k) || "";
  const dec = (s) => {
    try {
      return decodeURIComponent(s);
    } catch (e) {
      return s;
    }
  };
  const cl = body.client && typeof body.client === "object" ? body.client : {};
  const t = (x, n) => String(x == null ? "" : x).slice(0, n);
  const ua = h("user-agent").slice(0, 300);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const vw = unsign(body.viewToken, "view"), st = unsign(body.sentToken, "sent");
  const audit = {
    ...vw ? { viewed_at: vw.t, viewed_ip: vw.ip } : {},
    ...st ? { sent_at: st.t, sent_ip: st.ip } : {},
    email,
    ...attest ? { unverified: true } : {},
    verified_at: now,
    consent_at: now,
    form_hash: formHash(d),
    ip,
    ua,
    ...describeUa(ua),
    country: t(h("x-vercel-ip-country"), 8),
    region: t(h("x-vercel-ip-country-region"), 20),
    city: t(dec(h("x-vercel-ip-city")), 60),
    lat: t(h("x-vercel-ip-latitude"), 12),
    lon: t(h("x-vercel-ip-longitude"), 12),
    client: { tz: t(cl.tz, 60), lang: t(cl.lang, 20), screen: t(cl.screen, 20), platform: t(cl.platform, 40) },
    // Round 746 — every tick the artist confirmed, with the time and the form language (stored in verify_audit, inside the signed record)
    agreements: (() => {
      const a = body.agreements && typeof body.agreements === "object" ? body.agreements : {};
      return { consent: true, truth: a.truth === true, terms: a.terms === true, ai_policy: a.ai_policy === true, form_lang: t(a.lang, 4), at: now };
    })()
  };
  return NextResponse.json({ ok: true, audit, auditToken: sign({ ...audit, x: Date.now() + 30 * 60 * 1e3 }, "audit") }, { headers: noStore });
}
export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  const demo = isDemoRequest(request);
  if (await countHits("rd-post:" + ip) >= 8 || await countHits("rd-post:all") >= 300) return NextResponse.json({ error: "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t g\u1EEDi. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt." }, { status: 429, headers: noStore });
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    return NextResponse.json({ error: "D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7." }, { status: 400, headers: noStore });
  }
  if (body.website) return NextResponse.json({ ok: true, fake: true }, { headers: noStore });
  if (body.action === "send_code" || body.action === "verify" || body.action === "attest") return otpStep(request, body, ip);
  if (["copy", "view", "old_code", "old_verify"].includes(body.action)) return dupStep(request, body, ip);
  let rel = null;
  if (body.token && demo) return NextResponse.json({ error: "B\u1EA3n demo ch\u1EC9 d\xF9ng form tr\u1ED1ng (kh\xF4ng g\u1EAFn link s\u1EA3n ph\u1EA9m th\u1EADt)." }, { status: 400, headers: noStore });
  if (body.token) {
    const id2 = readRightsToken(body.token);
    rel = id2 ? await loadRelease(id2) : null;
    if (!rel) return NextResponse.json({ error: "Link kh\xF4ng h\u1EE3p l\u1EC7." }, { status: 404, headers: noStore });
  }
  const v = cleanDeclaration(body.form);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400, headers: noStore });
  const d = v.data;
  let info = null;
  if (body.info) {
    const ci = cleanReleaseInfo({ ...body.info, song_title: d.song_title, performer: d.performer, composer: d.composer, producer: d.producer, mixer: d.mixer, contact_email: d.contact_email }, { intro: true });
    if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
    if (ci.data.genres.some((g) => !GENRES.includes(g))) return NextResponse.json({ error: "Th\u1EC3 lo\u1EA1i ph\u1EA3i ch\u1ECDn t\u1EEB danh s\xE1ch." }, { status: 400, headers: noStore });
    info = ci.data;
  }
  const inboxKey = /^[a-f0-9]{16,40}$/.test(String(body.inboxKey || "")) ? String(body.inboxKey) : "";
  const infoDraft = info && !rel ? inboxKey ? { ...info, _inbox: inboxKey } : info : null;
  const au = unsign(body.auditToken, "audit");
  if (!au || au.x < Date.now() || au.form_hash !== formHash(d) || au.email !== d.contact_email.toLowerCase()) return fail("Ch\u01B0a x\xE1c minh email, ho\u1EB7c n\u1ED9i dung \u0111\xE3 thay \u0111\u1ED5i sau khi x\xE1c minh. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i \u0111\u1EC3 nh\u1EADn m\xE3 m\u1EDBi.", 400);
  await addHit("rd-post:" + ip);
  await addHit("rd-post:all");
  const tk = textKey(d.song_title), ak = artistKeyOf(d.performer), song_key = `${demo ? "demo|" : ""}${tk}|${ak}`;
  const reason = String(body.change_reason || "").trim().slice(0, 500);
  let replaced = null;
  if (body.replaceToken) {
    const rt = unsign(body.replaceToken, "replace");
    if (!rt || rt.x < Date.now()) return fail("Phi\xEAn x\xE1c nh\u1EADn xo\xE1 khai b\xE1o c\u0169 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng l\xE0m l\u1EA1i b\u01B0\u1EDBc x\xE1c nh\u1EADn.", 400);
    if (rt.tk !== tk || rt.ak !== ak) return fail("Khai b\xE1o m\u1EDBi ph\u1EA3i c\xF9ng t\xEAn b\xE0i h\xE1t v\xE0 ngh\u1EC7 s\u0129 v\u1EDBi khai b\xE1o c\u0169.", 400);
    const { data: o } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", rt.id).maybeSingle();
    if (o && ["pending", "confirmed"].includes(o.status) && isDemoVA(o.verify_audit) === demo) replaced = { ...o, replace_reason: rt.reason };
    if (replaced && reason.length < 5) return fail("Vui l\xF2ng nh\u1EADp l\xFD do thay \u0111\u1ED5i (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1).", 400);
  }
  if (!replaced && tk.length >= 2) {
    let dup = null;
    try {
      const { data } = await scopeDemo(supabaseAdmin.from("rights_declarations").select("id").eq("title_key", tk).eq("artist_key", ak).in("status", ["pending", "confirmed"]), demo).limit(1);
      dup = data?.[0] || null;
    } catch (e) {
    }
    if (dup) return NextResponse.json({ error: "B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o. Vui l\xF2ng t\u1EA3i l\u1EA1i trang v\xE0 ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o.", declared: true }, { status: 409, headers: noStore });
  }
  const b64 = String(body.pdfBase64 || "");
  let ib64 = String(body.infoPdfBase64 || "");
  {
    const ib = ib64 ? Buffer.from(ib64, "base64") : null;
    if (!(ib && ib.length > 100 && ib.length <= MAX_PDF && ib[0] === 37 && ib[1] === 80 && ib[2] === 68 && ib[3] === 70)) ib64 = "";
  }
  let infoPdfUrl = null;
  const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  let wordFiles = [];
  if (demo) {
    try {
      const b64of = async (blocks) => Buffer.from(await buildDocx(blocks)).toString("base64");
      if (info) {
        const mi = { ...info, lyricist: info.lyricist || d.composer };
        wordFiles = [["info", await b64of(infoBlocks(mi, { v2: true })), "ThongTinPhatHanh"], ["meta", await b64of(metadataBlocks(mi)), "Metadata"]];
      } else wordFiles = [["rights", await b64of(rightsBlocks(d, { name: d.signer_name, role: d.signer_role })), "KhaiBao"]];
    } catch (e) {
      wordFiles = [];
    }
  }
  const id = randomUUID();
  const needsHolder = !!(d.holder_name && d.holder_email);
  let sign2 = { status: "none", id: null, test: false, provider: null };
  const provider = process.env.RIGHTS_SIGN_PROVIDER === "dropbox" ? "dropbox" : "inhouse";
  if (needsHolder) {
    if (provider === "inhouse") sign2 = { status: "sent", id: null, test: false, provider: "inhouse" };
    else if (!dropboxConfigured()) sign2 = { status: "not_configured", id: null, test: false, provider: "dropbox" };
    else {
      const pdf = Buffer.from(b64, "base64");
      if (!(pdf.length > 100 && pdf.length <= MAX_PDF && pdf[0] === 37 && pdf[1] === 80)) return NextResponse.json({ error: "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c file PDF \u0111\u1EC3 g\u1EEDi k\xFD. Vui l\xF2ng th\u1EED l\u1EA1i." }, { status: 400, headers: noStore });
      const k = 595 / PDF_MW;
      try {
        const r = await sendForSignature({
          pdf,
          declarationId: id,
          name: d.holder_name,
          email: d.holder_email,
          title: `Khai b\xE1o b\u1EA3n quy\u1EC1n: ${d.song_title}`,
          subject: `VIEENT \u2014 x\xE1c nh\u1EADn quy\u1EC1n ca kh\xFAc "${d.song_title}"`.slice(0, 250),
          message: `${d.signer_name || "Ng\u01B0\u1EDDi khai b\xE1o"} \u0111\xE3 khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc "${d.song_title}" v\u1EDBi VIEENT v\xE0 ghi nh\u1EADn b\u1EA1n l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p. Vui l\xF2ng m\u1EDF v\u0103n b\u1EA3n v\xE0 k\xFD x\xE1c nh\u1EADn.`,
          field: { x: Math.round(HOLDER_BOX.x * k), y: Math.round(HOLDER_BOX.y * k), width: Math.round(HOLDER_BOX.w * k), height: Math.round(HOLDER_BOX.h * k) }
        });
        sign2 = { status: "sent", id: r.id, test: r.test, provider: "dropbox" };
      } catch (e) {
        console.error("[rights-declaration] Dropbox Sign failed:", e.message);
        return NextResponse.json({ error: "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u k\xFD t\u1EDBi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n. Vui l\xF2ng ki\u1EC3m tra email c\u1EE7a h\u1ECD v\xE0 th\u1EED l\u1EA1i." }, { status: 502, headers: noStore });
      }
    }
  }
  const uploadDrive = async () => {
    let pdfUrl2 = null;
    if (b64) {
      const buf = Buffer.from(b64, "base64");
      const isPdf = buf.length > 100 && buf.length <= MAX_PDF && buf[0] === 37 && buf[1] === 80 && buf[2] === 68 && buf[3] === 70;
      const url = clean(process.env.DRIVE_WEBHOOK_URL || process.env.HALLOWEEN_DRIVE_WEBHOOK_URL);
      const secret = clean(process.env.DRIVE_SECRET || process.env.HALLOWEEN_DRIVE_SECRET);
      if (isPdf && url && secret && (!demo || await demoUploadOk())) {
        const ascii = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
        const filename = `${demo ? "DEMO_" : ""}KhaiBao_${ascii(rel?.did) || "public"}_${ascii(d.song_title) || "song"}_${Date.now()}.pdf`;
        const post = async (name, data, ms, mime = "application/pdf") => {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), ms);
          try {
            const res = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              redirect: "follow",
              signal: ctrl.signal,
              body: JSON.stringify({ secret, filename: name, mimeType: mime, dataBase64: data, subfolder: "rights-declarations", ...demo ? { demo: true } : {} })
            });
            const j = await res.json().catch(() => null);
            return j?.ok && j.url ? j.url : null;
          } catch (e) {
            return null;
          } finally {
            clearTimeout(timer);
          }
        };
        const [u1, u2] = await Promise.all([post(filename, b64, 18e3), ib64 ? post(filename.replace(/^KhaiBao_/, "ThongTinPhatHanh_"), ib64, 18e3) : Promise.resolve(null), ...wordFiles.map(([, data, tag]) => post(filename.replace(/^KhaiBao_/, `${tag}_`).replace(/\.pdf$/, ".docx"), data, 18e3, DOCX_MIME))]);
        pdfUrl2 = u1;
        if (u2) infoPdfUrl = u2;
        if (pdfUrl2 && rel?.id && !demo) {
          try {
            await createReleaseFolder(supabaseAdmin, rel.id);
            const rp = await resolveReleasePath(supabaseAdmin, rel.id);
            if (rp.ok) {
              await Promise.all([
                callDrive({ action: "releaseSaveFile", ...rp.path, fileName: `Khai bao ban quyen - ${d.song_title || "bai hat"}.pdf`, mimeType: "application/pdf", dataBase64: b64 }, 2e4),
                ib64 ? callDrive({ action: "releaseSaveFile", ...rp.path, fileName: infoFileName(info || { song_title: d.song_title, performer: d.performer }) + ".pdf", mimeType: "application/pdf", dataBase64: ib64 }, 2e4) : Promise.resolve(null)
              ]);
            }
          } catch (e) {
          }
        }
      }
    }
    return pdfUrl2;
  };
  const row = {
    id,
    holder_name: d.holder_name || null,
    holder_email: d.holder_email || null,
    sign_request_id: sign2.id,
    sign_status: sign2.status,
    sign_test: sign2.test,
    sign_provider: sign2.provider,
    release_id: rel?.id || null,
    song_title: d.song_title,
    composer: d.composer,
    performer: d.performer,
    producer: d.producer,
    mixer: d.mixer,
    owned: d.owned,
    licensed: d.licensed,
    licensed_until: d.licensed_until,
    contact_email: d.contact_email || null,
    proof: d.proof || null,
    platforms: d.platforms || null,
    platforms_note: d.platforms_note || null,
    term: d.term,
    term_note: d.term_note || null,
    signer_name: d.signer_name,
    signer_role: d.signer_role || null,
    pdf_url: null,
    ...infoDraft ? { info: infoDraft } : {},
    title_key: tk,
    artist_key: ak,
    change_reason: replaced ? reason : null,
    verify_audit: (({ x, ...rest }) => ({ ...rest, submit_ip: ip, submit_at: (/* @__PURE__ */ new Date()).toISOString(), ...demo ? { _demo: true } : {} }))(au),
    pdf_sha256: b64 ? sha256Hex(Buffer.from(b64, "base64")) : null,
    consent_at: au.consent_at
  };
  let { error } = await supabaseAdmin.from("rights_declarations").insert(row);
  if (error && /licensed_until|contact_email|schema cache|column/i.test(error.message || "")) {
    const old = { ...row };
    for (const k of ["licensed_until", "contact_email", "holder_name", "holder_email", "sign_request_id", "sign_status", "sign_test", "sign_provider", "verify_audit", "pdf_sha256", "consent_at", "title_key", "artist_key", "change_reason", "info", "signer_role"]) delete old[k];
    ({ error } = await supabaseAdmin.from("rights_declarations").insert(old));
  }
  if (error) {
    console.error("[rights-declaration] insert failed:", error.message);
    const missing = /relation .* does not exist|schema cache/i.test(error.message || "");
    return NextResponse.json({ error: missing ? "H\u1EC7 th\u1ED1ng ch\u01B0a s\u1EB5n s\xE0ng (thi\u1EBFu b\u1EA3ng d\u1EEF li\u1EC7u). Vui l\xF2ng b\xE1o VIEENT." : "Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c. Vui l\xF2ng th\u1EED l\u1EA1i." }, { status: 500, headers: noStore });
  }
  if (info && rel) {
    try {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const { error: ie } = await supabaseAdmin.from("release_info_forms").upsert({ release_id: rel.id, answers: info, status: "submitted", source: body.infoDemo ? "demo" : "public", contact_email: d.contact_email || null, submitted_at: now, updated_at: now }, { onConflict: "release_id" });
      if (ie) console.error("[rights-declaration] info save failed:", ie.message);
      else if (inboxKey) {
        const mv = await moveInboxToRelease(supabaseAdmin, rel.id, inboxKey);
        if (!mv?.ok) console.error("[rights-declaration] inbox move failed:", mv?.error);
      }
    } catch (e) {
      console.error("[rights-declaration] info save failed:", e.message);
    }
  }
  if (replaced) await supabaseAdmin.from("rights_declarations").update({ status: "superseded", replaced_by: id, replace_reason: replaced.replace_reason || null }).eq("id", replaced.id);
  const tkt = demo ? null : await ensureRightsTicket(supabaseAdmin, { id, song_key, song_title: d.song_title, performer: d.performer, signer_name: d.signer_name, release_id: rel?.id || null });
  await logRights(supabaseAdmin, { song_key, declaration_id: id, ticket_id: tkt?.id, action: replaced ? "replaced" : "declared", reason: replaced ? reason : null, ip, detail: { old_id: replaced?.id || null, old_email: replaced?.contact_email ? maskEmail(replaced.contact_email) : null, new_email: maskEmail(d.contact_email), ticket_reopened: !!tkt?.reopened } });
  let mailFail = null;
  const sendMail = async () => {
    const mail = rightsMailer();
    if (!mail) return false;
    const cc = notifyEmails().filter((x) => x.toLowerCase() !== String(d.contact_email || "").toLowerCase());
    const to = d.contact_email || cc.join(", ");
    if (!to || !b64 && !ib64 && !wordFiles.length) return false;
    const lang = au?.agreements?.form_lang;
    const { subject, html } = buildRightsMailCurrent(lang, { d: { ...d, id }, replaced, reason, needsHolder, origin: siteOrigin(request) });
    try {
      await sendMailDemoAware(mail, demo, {
        replyTo: cc.length ? cc.join(", ") : mail.replyTo,
        to,
        ...d.contact_email && cc.length ? { cc: cc.join(", ") } : {},
        subject,
        html,
        attachments: [...b64 ? [{ filename: "Khai-bao-ban-quyen.pdf", content: Buffer.from(b64, "base64"), contentType: "application/pdf" }] : [], ...ib64 ? [{ filename: infoAttachName(rel?.did, d.song_title, d.performer), content: Buffer.from(ib64, "base64"), contentType: "application/pdf" }] : [], ...wordFiles.map(([k, data]) => ({ filename: k === "info" ? "Thong-tin-phat-hanh.docx" : k === "meta" ? "Metadata-Lyrics.docx" : "Khai-bao-ban-quyen.docx", content: Buffer.from(data, "base64"), contentType: DOCX_MIME }))]
      });
      return true;
    } catch (e) {
      console.error("[rights-declaration] mail failed:", e.message);
      mailFail = { to, error: String(e.message || e).slice(0, 300) };
      return false;
    }
  };
  const sendHolder = async () => {
    if (demo || !(needsHolder && sign2.provider === "inhouse")) return null;
    const m = rightsMailer();
    if (!m) return false;
    try {
      await sendHolderMail(m, { ...row, id }, makeHolderLink(siteOrigin(request), id));
      return true;
    } catch (e) {
      console.error("[rights-declaration] holder mail failed:", e.message);
      return false;
    }
  };
  const sendOld = async () => {
    if (!replaced?.contact_email || replaced.contact_email.toLowerCase() === d.contact_email.toLowerCase()) return null;
    const m = rightsMailer();
    if (!m) return false;
    try {
      await sendMailDemoAware(m, demo, {
        to: replaced.contact_email,
        subject: `VIEENT \u2014 Khai b\xE1o b\u1EA3n quy\u1EC1n "${d.song_title}" \u0111\xE3 \u0111\u01B0\u1EE3c thay b\u1EB1ng khai b\xE1o m\u1EDBi`.slice(0, 150),
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Khai b\xE1o b\u1EA3n quy\u1EC1n c\u1EE7a b\u1EA1n cho ca kh\xFAc <b>${esc(d.song_title)}</b> \u0111\xE3 \u0111\u01B0\u1EE3c thay b\u1EB1ng m\u1ED9t khai b\xE1o m\u1EDBi (g\u1EEDi t\u1EEB email ${esc(maskEmail(d.contact_email))}).</p><p>L\xFD do \u0111\u01B0\u1EE3c ghi: ${esc(reason)}</p><p>N\u1EBFu kh\xF4ng ph\u1EA3i b\u1EA1n th\u1EF1c hi\u1EC7n, vui l\xF2ng li\xEAn h\u1EC7 VIEENT (AR) ngay.</p></div>`
      });
      return true;
    } catch (e) {
      console.error("[rights-declaration] old-email notice failed:", e.message);
      return false;
    }
  };
  const uploadP = uploadDrive();
  const docsP = info && rel ? uploadP.catch(() => null).then(() => ensureInfoDocs(supabaseAdmin, rel.id, { force: true, timeoutMs: 15e3 })).catch((e) => ({ ok: false, error: e.message })) : Promise.resolve(null);
  const linkP = (async () => {
    if (!info || demo) return null;
    try {
      let target = null;
      if (rel) {
        const p = await resolveReleasePath(supabaseAdmin, rel.id);
        if (p?.ok) target = p.path;
      } else if (inboxKey) target = { inboxKey };
      return await runLinkIntake(info, target);
    } catch (e) {
      console.error("[rights-declaration] link intake failed:", e.message);
      return null;
    }
  })();
  const [pdfUrl, emailed, holderMailed, linkRes, docsRes] = await Promise.all([uploadP, sendMail(), sendHolder(), sendOld(), linkP, docsP]).then((r) => [r[0], r[1], r[2], r[4], r[5]]);
  if (docsRes && !docsRes.ok && !docsRes.skipped) await logRights(supabaseAdmin, { song_key, declaration_id: id, ticket_id: tkt?.id, action: "info_docs_failed", ip, detail: { errors: docsRes.errors || docsRes.error || "failed" } });
  if (!emailed && (d.contact_email || mailFail)) await logRights(supabaseAdmin, { song_key, declaration_id: id, ticket_id: tkt?.id, action: "confirm_email_failed", ip, detail: { to: mailFail?.to || d.contact_email || null, error: mailFail?.error || (rightsMailer() ? "no PDF or no recipient" : "SMTP not configured") } });
  const upd = { ...pdfUrl ? { pdf_url: pdfUrl } : {}, ...tkt?.id ? { ticket_id: tkt.id } : {}, ...infoPdfUrl && infoDraft ? { info: { ...infoDraft, _pdf_url: infoPdfUrl } } : {} };
  if (Object.keys(upd).length) await supabaseAdmin.from("rights_declarations").update(upd).eq("id", id);
  try {
    await logAndNotifyDeclaration({
      demo,
      id,
      title: d.song_title,
      performer: d.performer,
      composer: d.composer,
      type: info?.release_type || rel?.single_album_ep || "",
      releaseDate: info?.release_date || rel?.release_date || "",
      label: info?.label || "",
      sender: d.signer_name,
      role: d.signer_role || "",
      email: d.contact_email || "",
      owned: logRightsText(d.owned),
      licensed: logRightsText(d.licensed, d.licensed_until),
      proof: d.proof || "",
      replaced: replaced ? "c\xF3" : "",
      pdfUrl: pdfUrl || "",
      infoPdfUrl: infoPdfUrl || "",
      folderUrl: rel?.drive_link || "",
      inboxKey: inboxKey || "",
      did: rel?.did || "",
      linkLines: linkNoticeLines(linkRes),
      agreed: (() => {
        const a = au?.agreements;
        if (!a) return "";
        const y = (v2) => v2 ? "c\xF3" : "KH\xD4NG";
        return `thi\u1EBFt b\u1ECB: ${y(a.consent)}; cam k\u1EBFt: ${y(a.truth)}; \u0111i\u1EC1u kho\u1EA3n: ${y(a.terms)}; quy \u0111\u1ECBnh AI: ${y(a.ai_policy)}${a.form_lang ? " | " + a.form_lang : ""}`;
      })()
    });
  } catch (e) {
    console.error("[rights-declaration] notice failed:", e.message);
  }
  return NextResponse.json({ ok: true, pdfSaved: !!pdfUrl, emailed, signRequested: sign2.status === "sent", signTest: sign2.test, holderMailed, replaced: !!replaced }, { headers: noStore });
}
