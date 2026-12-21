// Round 765 — public: the earlier Phái sinh forms of a label, shown only to the sender who typed the SAME e-mail address they used on that form (no account needed).
//   POST { label, email } -> { items:[{ code, created_at, status, batch_type, count, rows:[{ title, version, state: waiting|ticket|rejected, reason }] }] }
// Only titles + progress are returned (no files, no other people's e-mail). Small per-IP brake.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";
import { refCode } from "../../../../lib/phaiSinhNotify";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const norm = (s) => String(s || "").trim().toLowerCase();

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("pshist:" + ip) >= 12) return NextResponse.json({ error: "Quá nhiều lượt tra cứu. Thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("pshist:" + ip);
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const label = norm(body.label), email = norm(body.email);
  if (!label || !EMAIL.test(email)) return NextResponse.json({ items: [] }, { headers: noStore });
  const { data, error } = await supabaseAdmin.from("phai_sinh_submissions").select("id, created_at, status, label, contact_email, reject_reason, ticket_ids, payload").ilike("contact_email", email.replace(/[%_]/g, "")).order("created_at", { ascending: false }).limit(60);
  if (error) return NextResponse.json({ error: "Không tra cứu được lúc này." }, { status: 500, headers: noStore });
  const demoReq = request.headers.get("x-vieent-demo") === "1";   // Round 854 — demo page = demo forms only, real page = real forms only
  // Round 863 — suggestions the sender made after AR took a form: how many are still waiting / accepted / rejected (table may not exist yet)
  const sugg = {};
  try {
    const ids = (data || []).map((x) => x.id);
    if (ids.length) {
      const { data: chs, error: ce } = await supabaseAdmin.from("phai_sinh_changes").select("submission_id, created_at, status, changes, reason").in("submission_id", ids).order("created_at", { ascending: false });
      if (!ce) (chs || []).forEach((c) => { (sugg[c.submission_id] = sugg[c.submission_id] || []).push({ created_at: c.created_at, status: c.status, reason: c.reason || "", n: (c.changes || []).length, accepted: (c.changes || []).filter((x) => x.status === "accepted").length, rejected: (c.changes || []).filter((x) => x.status === "rejected").length }); });
    }
  } catch (e) { /* SQL not run yet: no suggestions listed */ }
  const items = (data || []).filter((r) => !!(r.payload && r.payload._demo) === demoReq && norm(r.contact_email) === email && norm(r.label) === label).slice(0, 20).map((r) => {
    const p = r.payload || {};
    const rs = p._rows || Object.fromEntries((r.ticket_ids || []).map((x, i) => [i, { st: "ticket" }]));
    const rows = (p.tracks || []).map((t, i) => {
      const x = rs[i];
      const state = x?.st === "ticket" || (!x && r.status === "ticket") ? "ticket" : x?.st === "rejected" || (!x && r.status === "rejected") ? "rejected" : "waiting";
      return { title: t.ten_bai, version: t.version, state, reason: state === "rejected" ? (x?.reason || r.reject_reason || "") : "" };
    });
    return { code: refCode(r.id), created_at: r.created_at, status: r.status, editable: r.status === "new", suggestions: sugg[r.id] || [], batch_type: p.batch_type || "song", count: rows.length, rows: rows.slice(0, 200) };
  });
  return NextResponse.json({ items }, { headers: noStore });
}
