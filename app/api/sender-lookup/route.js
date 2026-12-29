// Round 902 — DEMO page 0: type an e-mail, get the sender block (label, name, role) of the newest form that e-mail sent, so page 0 can prefill it.
// POST { email } -> { found, label, sender_name, sender_role }. Only those three fields come back (no files, no payload). Per-IP brake.
// A demo page sees demo forms only, the real page real forms only (same rule as /api/tracking-lookup).
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const like = (e) => e.replace(/[\\%_]/g, "\\$&");

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ found: false }, { headers: noStore });
  const ip = clientIp(request);
  if (await countHits("sender-lookup:" + ip) >= 30) return NextResponse.json({ error: "Bạn thử quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("sender-lookup:" + ip);
  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const email = String(b.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ found: false }, { headers: noStore });
  const demo = request.headers.get("x-vieent-demo") === "1";
  const rows = [];
  try {
    const { data } = await supabaseAdmin.from("request_submissions").select("created_at, label, sender_name, sender_role, contact_email, payload").ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(10);
    (data || []).forEach((r) => rows.push(r));
  } catch { /* table missing: skip */ }
  try {
    const { data } = await supabaseAdmin.from("phai_sinh_submissions").select("created_at, label, sender_name, sender_role, contact_email, payload").ilike("contact_email", like(email)).order("created_at", { ascending: false }).limit(10);
    (data || []).forEach((r) => rows.push(r));
  } catch { /* skip */ }
  const best = rows
    .filter((r) => String(r.contact_email || "").trim().toLowerCase() === email && !!(r.payload && r.payload._demo) === demo && String(r.sender_name || "").trim())
    .sort((a, b2) => String(b2.created_at).localeCompare(String(a.created_at)))[0];
  if (!best) return NextResponse.json({ found: false }, { headers: noStore });
  return NextResponse.json({ found: true, label: best.label || "", sender_name: best.sender_name || "", sender_role: best.sender_role || "" }, { headers: noStore });
}
