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
  if (await countHits("tracking:" + ip) >= 20) return NextResponse.json({ error: "B\u1EA1n tra c\u1EE9u qu\xE1 nhi\u1EC1u l\u1EA7n, h\xE3y th\u1EED l\u1EA1i sau \xEDt ph\xFAt." }, { status: 429, headers: noStore });
  await addHit("tracking:" + ip);
  let b = {};
  try {
    b = await request.json();
  } catch {
    b = {};
  }
  const code = String(b.code || "").trim().toUpperCase();
  const kp = b.k && /^(RQ|PS|RD)-[0-9A-F]{8}$/.test(code) ? trackKeyOk(String(b.k), code) : null;
  if (!/^(RQ|PS|RD)-[0-9A-F]{8}$/.test(code)) return NextResponse.json({ error: "Nh\u1EADp \u0111\xFAng m\xE3 phi\u1EBFu. M\xE3 b\u1EAFt \u0111\u1EA7u b\u1EB1ng RQ-, PS- ho\u1EB7c RD- (xem trong email x\xE1c nh\u1EADn)." }, { status: 400, headers: noStore });
  let email = norm(b.email);
  if (!kp && !EMAIL_RE.test(email)) return NextResponse.json({ error: "Nh\u1EADp \u0111\xFAng email b\u1EA1n \u0111\xE3 d\xF9ng khi g\u1EEDi." }, { status: 400, headers: noStore });
  const demo = request.headers.get("x-vieent-demo") === "1";
  const want = (c) => c === code;
  const items = [];
  const ticketIds = /* @__PURE__ */ new Set();
  let rq = [];
  if (!code || code.startsWith("RQ-")) {
    const base = supabaseAdmin.from("request_submissions").select("id, code, kind, status, created_at, handled_at, reject_reason, ticket_id, contact_email, payload");
    const { data } = await (kp ? base.eq("id", kp.i) : base.ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(60));
    rq = (data || []).filter((r) => (kp ? String(r.id) === kp.i : norm(r.contact_email) === email) && !!(r.payload && r.payload._demo) === demo && want(r.code || requestCode(r.id)));
    rq.forEach((r) => r.ticket_id && ticketIds.add(r.ticket_id));
  }
  let ps = [];
  if (!code || code.startsWith("PS-")) {
    const base = supabaseAdmin.from("phai_sinh_submissions").select("id, created_at, handled_at, status, label, contact_email, reject_reason, ticket_ids, original_title, original_artist, payload");
    const { data } = await (kp ? base.eq("id", kp.i) : base.ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(60));
    ps = (data || []).filter((r) => (kp ? String(r.id) === kp.i : norm(r.contact_email) === email) && !!(r.payload && r.payload._demo) === demo && want(refCode(r.id)));
    ps.forEach((r) => (r.ticket_ids || []).forEach((t) => t && ticketIds.add(t)));
  }
  let rd = [];
  if (!code || code.startsWith("RD-")) {
    const base = supabaseAdmin.from("rights_declarations").select("id, created_at, status, song_title, performer, contact_email, ticket_id, verify_audit");
    const { data } = await (kp ? base.eq("id", kp.i) : base.ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(60));
    rd = (data || []).filter((r) => (kp ? String(r.id) === kp.i : norm(r.contact_email) === email) && (r.verify_audit?._demo === true || r.verify_audit?._demo === "true") === demo && want("RD-" + String(r.id).replace(/-/g, "").slice(0, 8).toUpperCase()));
    rd.forEach((r) => r.ticket_id && ticketIds.add(r.ticket_id));
  }
  const tstat = {};
  if (ticketIds.size) {
    try {
      const { data } = await supabaseAdmin.from("tickets").select("id, status").in("id", [...ticketIds]);
      (data || []).forEach((t) => {
        tstat[t.id] = String(t.status || "").toUpperCase();
      });
    } catch {
    }
  }
  for (const r of rq) {
    const c = r.code || requestCode(r.id), p = r.payload || {};
    items.push({ type: "request", code: c, kind: REQUEST_KINDS[r.kind]?.vi || r.kind, title: requestTitle(p), subtitle: p.label || "", created_at: r.created_at, handled_at: r.handled_at, view: requestStatusView(r, tstat[r.ticket_id] || ""), reason: r.status === "rejected" ? r.reject_reason || "" : "" });
  }
  for (const r of ps) {
    const p = r.payload || {}, ids = r.ticket_ids || [];
    const sts = ids.map((t) => tstat[t]).filter(Boolean);
    let view;
    if (r.status === "rejected") view = { step: 0, label: "Ch\u01B0a \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn", tone: "bad" };
    else if (r.status === "ticket") {
      if (sts.length && sts.every((x) => DONE.includes(x))) view = { step: 3, label: "Ho\xE0n t\u1EA5t", tone: "ok" };
      else if (sts.length && sts.every((x) => DEAD.includes(x))) view = { step: 0, label: "\u0110\xE3 hu\u1EF7", tone: "bad" };
      else if (sts.some((x) => x === "PROCESS")) view = { step: 2, label: "\u0110ang x\u1EED l\xFD", tone: "go" };
      else view = { step: 1, label: "\u0110\xE3 ti\u1EBFp nh\u1EADn", tone: "go" };
    } else view = { step: 1, label: "\u0110\xE3 nh\u1EADn, ch\u1EDD AR ki\u1EC3m tra", tone: "wait" };
    const rs = p._rows || Object.fromEntries(ids.map((x, i) => [i, { st: "ticket" }]));
    const rows = (p.tracks || []).slice(0, 100).map((t, i) => {
      const x = rs[i];
      const st = x?.st === "ticket" || !x && r.status === "ticket" ? "ticket" : x?.st === "rejected" || !x && r.status === "rejected" ? "rejected" : "waiting";
      return { title: t.ten_bai || "", version: t.version || "", state: st, reason: st === "rejected" ? x?.reason || r.reject_reason || "" : "" };
    });
    const bt = p.batch_type === "chuyen_net" ? "Chuy\u1EC3n net" : p.batch_type === "kho_nhac" ? "Kho nh\u1EA1c" : "B\u1EA3n ph\xE1i sinh";
    items.push({ type: "phai_sinh", code: refCode(r.id), kind: bt, title: [r.original_title, r.original_artist].filter(Boolean).join(" \u2014 ") || bt, subtitle: r.label || "", created_at: r.created_at, handled_at: r.handled_at, view, reason: r.status === "rejected" ? r.reject_reason || "" : "", rows });
  }
  for (const r of rd) {
    const t = tstat[r.ticket_id] || "";
    let view;
    if (r.status === "rejected") view = { step: 0, label: "Ch\u01B0a \u0111\u01B0\u1EE3c ch\u1EA5p nh\u1EADn", tone: "bad" };
    else if (r.status === "superseded") view = { step: 3, label: "\u0110\xE3 \u0111\u01B0\u1EE3c thay b\u1EB1ng khai b\xE1o m\u1EDBi h\u01A1n", tone: "wait" };
    else if (r.status === "confirmed") view = DONE.includes(t) || !t ? { step: 3, label: "\u0110\xE3 x\xE1c nh\u1EADn", tone: "ok" } : { step: 2, label: "\u0110\xE3 x\xE1c nh\u1EADn, \u0111ang x\u1EED l\xFD", tone: "go" };
    else view = { step: 1, label: "\u0110\xE3 nh\u1EADn, ch\u1EDD AR ki\u1EC3m tra", tone: "wait" };
    items.push({ type: "rights", code: "RD-" + String(r.id).replace(/-/g, "").slice(0, 8).toUpperCase(), kind: "Khai b\xE1o b\u1EA3n quy\u1EC1n (S\u1EA3n ph\u1EA9m m\u1EDBi)", title: [r.song_title, r.performer].filter(Boolean).join(" \u2014 "), subtitle: "", created_at: r.created_at, handled_at: null, view, reason: "" });
  }
  items.sort((a, c) => new Date(c.created_at) - new Date(a.created_at));
  return NextResponse.json({ found: items.length > 0, items: items.slice(0, 80) }, { headers: noStore });
}
