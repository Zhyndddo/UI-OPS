// Round 877 — PUBLIC tracking lookup for every kind of form a partner can send:
//   RQ-… request (/newrequest) · PS-… Phái sinh / Chuyển net / Kho nhạc form · RD-… copyright declaration (Sản phẩm mới).
// POST { email, code? } -> { items:[{ kind, code, title, subtitle, created_at, handled_at, view:{step,label,tone}, reason, rows? }] }
// Round 878 — needs the CODE and the e-mail that sent the form (typed correctly, no mail code step), or the CODE + a signed key `k` (from the QR code / link of the confirmation).
// One form per lookup: no "list everything for this e-mail" any more.
// Only titles + progress come back: no files, no contact details, no payload. Per-IP brake. A demo page sees demo forms only, the real page real forms only.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { REQUEST_KINDS, requestTitle, requestStatusView, requestCode, EMAIL_RE } from "../../../lib/requestForm";
import { refCode } from "../../../lib/phaiSinhNotify";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { trackKeyOk } from "../../../lib/trackKey";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const norm = (v) => String(v || "").trim().toLowerCase();
const DONE = ["COMPLETE", "COMPLETED", "DONE"], DEAD = ["CANCELED", "CANCELLED", "REJECTED"];
const like = (e) => e.replace(/[\\%_]/g, "\\$&");

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("tracking:" + ip) >= 20) return NextResponse.json({ error: "Bạn tra cứu quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("tracking:" + ip);
  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const code = String(b.code || "").trim().toUpperCase();
  const kp = b.k && /^(RQ|PS|RD)-[0-9A-F]{8}$/.test(code) ? trackKeyOk(String(b.k), code) : null;   // a valid QR key = this exact form (row id inside), no e-mail needed
  if (!/^(RQ|PS|RD)-[0-9A-F]{8}$/.test(code)) return NextResponse.json({ error: "Nhập đúng mã phiếu. Mã bắt đầu bằng RQ-, PS- hoặc RD- (xem trong email xác nhận)." }, { status: 400, headers: noStore });
  let email = norm(b.email);
  if (!kp && !EMAIL_RE.test(email)) return NextResponse.json({ error: "Nhập đúng email bạn đã dùng khi gửi." }, { status: 400, headers: noStore });
  const demo = request.headers.get("x-vieent-demo") === "1";
  const want = (c) => c === code;
  const items = [];
  const ticketIds = new Set();

  // --- requests (RQ-) ---
  let rq = [];
  if (!code || code.startsWith("RQ-")) {
    const base = supabaseAdmin.from("request_submissions").select("id, code, kind, status, created_at, handled_at, reject_reason, ticket_id, contact_email, payload"); const { data } = await (kp ? base.eq("id", kp.i) : base.ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(60));
    rq = (data || []).filter((r) => (kp ? String(r.id) === kp.i : norm(r.contact_email) === email) && !!(r.payload && r.payload._demo) === demo && want(r.code || requestCode(r.id)));
    rq.forEach((r) => r.ticket_id && ticketIds.add(r.ticket_id));
  }
  // --- Phái sinh / Chuyển net / Kho nhạc (PS-) ---
  let ps = [];
  if (!code || code.startsWith("PS-")) {
    const base = supabaseAdmin.from("phai_sinh_submissions").select("id, created_at, handled_at, status, label, contact_email, reject_reason, ticket_ids, original_title, original_artist, payload"); const { data } = await (kp ? base.eq("id", kp.i) : base.ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(60));
    ps = (data || []).filter((r) => (kp ? String(r.id) === kp.i : norm(r.contact_email) === email) && !!(r.payload && r.payload._demo) === demo && want(refCode(r.id)));
    ps.forEach((r) => (r.ticket_ids || []).forEach((t) => t && ticketIds.add(t)));
  }
  // --- copyright declarations (RD-) ---
  let rd = [];
  if (!code || code.startsWith("RD-")) {
    const base = supabaseAdmin.from("rights_declarations").select("id, created_at, status, song_title, performer, contact_email, ticket_id, verify_audit"); const { data } = await (kp ? base.eq("id", kp.i) : base.ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(60));
    rd = (data || []).filter((r) => (kp ? String(r.id) === kp.i : norm(r.contact_email) === email) && (r.verify_audit?._demo === true || r.verify_audit?._demo === "true") === demo && want("RD-" + String(r.id).replace(/-/g, "").slice(0, 8).toUpperCase()));
    rd.forEach((r) => r.ticket_id && ticketIds.add(r.ticket_id));
  }
  // ticket statuses in one go
  const tstat = {};
  if (ticketIds.size) {
    try { const { data } = await supabaseAdmin.from("tickets").select("id, status").in("id", [...ticketIds]); (data || []).forEach((t) => { tstat[t.id] = String(t.status || "").toUpperCase(); }); } catch { /* status stays "AR đã tiếp nhận" */ }
  }
  for (const r of rq) {
    const c = r.code || requestCode(r.id), p = r.payload || {};
    items.push({ type: "request", code: c, kind: REQUEST_KINDS[r.kind]?.vi || r.kind, title: requestTitle(p), subtitle: p.label || "", created_at: r.created_at, handled_at: r.handled_at, view: requestStatusView(r, tstat[r.ticket_id] || ""), reason: r.status === "rejected" ? r.reject_reason || "" : "" });
  }
  for (const r of ps) {
    const p = r.payload || {}, ids = r.ticket_ids || [];
    const sts = ids.map((t) => tstat[t]).filter(Boolean);
    let view;
    if (r.status === "rejected") view = { step: 0, label: "Chưa được chấp nhận", tone: "bad" };
    else if (r.status === "ticket") {
      if (sts.length && sts.every((x) => DONE.includes(x))) view = { step: 3, label: "Hoàn tất", tone: "ok" };
      else if (sts.length && sts.every((x) => DEAD.includes(x))) view = { step: 0, label: "Đã huỷ", tone: "bad" };
      else if (sts.some((x) => x === "PROCESS")) view = { step: 2, label: "Đang xử lý", tone: "go" };
      else view = { step: 1, label: "Đã tiếp nhận", tone: "go" };
    } else view = { step: 1, label: "Đã nhận, chờ AR kiểm tra", tone: "wait" };
    const rs = p._rows || Object.fromEntries(ids.map((x, i) => [i, { st: "ticket" }]));
    const rows = (p.tracks || []).slice(0, 100).map((t, i) => { const x = rs[i]; const st = x?.st === "ticket" || (!x && r.status === "ticket") ? "ticket" : x?.st === "rejected" || (!x && r.status === "rejected") ? "rejected" : "waiting"; return { title: t.ten_bai || "", version: t.version || "", state: st, reason: st === "rejected" ? (x?.reason || r.reject_reason || "") : "" }; });
    const bt = p.batch_type === "chuyen_net" ? "Chuyển net" : p.batch_type === "kho_nhac" ? "Kho nhạc" : "Bản phái sinh";
    items.push({ type: "phai_sinh", code: refCode(r.id), kind: bt, title: [r.original_title, r.original_artist].filter(Boolean).join(" — ") || bt, subtitle: r.label || "", created_at: r.created_at, handled_at: r.handled_at, view, reason: r.status === "rejected" ? r.reject_reason || "" : "", rows });
  }
  for (const r of rd) {
    const t = tstat[r.ticket_id] || "";
    let view;
    if (r.status === "rejected") view = { step: 0, label: "Chưa được chấp nhận", tone: "bad" };
    else if (r.status === "superseded") view = { step: 3, label: "Đã được thay bằng khai báo mới hơn", tone: "wait" };
    else if (r.status === "confirmed") view = DONE.includes(t) || !t ? { step: 3, label: "Đã xác nhận", tone: "ok" } : { step: 2, label: "Đã xác nhận, đang xử lý", tone: "go" };
    else view = { step: 1, label: "Đã nhận, chờ AR kiểm tra", tone: "wait" };
    items.push({ type: "rights", code: "RD-" + String(r.id).replace(/-/g, "").slice(0, 8).toUpperCase(), kind: "Khai báo bản quyền (Sản phẩm mới)", title: [r.song_title, r.performer].filter(Boolean).join(" — "), subtitle: "", created_at: r.created_at, handled_at: null, view, reason: "" });
  }
  items.sort((a, c) => new Date(c.created_at) - new Date(a.created_at));
  return NextResponse.json({ found: items.length > 0, items: items.slice(0, 80) }, { headers: noStore });
}
