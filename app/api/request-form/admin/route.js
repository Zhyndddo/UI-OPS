// Round 823 — AR side of the public request form. GET ?list=new|ticket|rejected|all ; POST { action: "convert"|"reject"|"reopen", id, reason }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { requestCode, requestTitle, requestStatusUrl, REQUEST_KINDS, buildRequestTicketData, needsDidLookup } from "../../../../lib/requestForm";
import { rightsMailer } from "../../../../lib/mailer";
import { notifyArGroup, eh } from "../../../../lib/phaiSinhNotify";
import { isDemoRow, sendMailDemoAware } from "../../../../lib/demoMode";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  if (!(await caller(request))) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  const st = new URL(request.url).searchParams.get("list") || "new";
  let q = supabaseAdmin.from("request_submissions").select("*").order("created_at", { ascending: false }).limit(200);
  if (["new", "ticket", "rejected"].includes(st)) q = q.eq("status", st);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
  let { count } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("status", "new");
  // Round 854 — rows sent from the /newrequestdemo copy are hidden from the real AR inbox (and from its "new" counter); ?demo=1 shows ONLY them.
  const onlyDemo = new URL(request.url).searchParams.get("demo") === "1";
  try { const { count: dn } = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("status", "new").contains("payload", { _demo: true }); count = Math.max(0, (count || 0) - (dn || 0)); } catch { /* counter only */ }
  const rows = (data || []).filter((r) => (onlyDemo ? isDemoRow(r) : !isDemoRow(r)));
  return NextResponse.json({ rows: rows.map((r) => ({ ...r, code: requestCode(r.id) })), newCount: count || 0 }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const id = String(body.id || "");
  if (!UUID.test(id)) return NextResponse.json({ error: "Bad id." }, { status: 400, headers: noStore });
  const { data: sub } = await supabaseAdmin.from("request_submissions").select("*").eq("id", id).maybeSingle();
  if (!sub) return NextResponse.json({ error: "Không tìm thấy yêu cầu." }, { status: 404, headers: noStore });
  if (isDemoRow(sub) && body.action === "convert") return NextResponse.json({ error: "Đây là yêu cầu thử (demo) từ /newrequestdemo — không chuyển thành ticket thật." }, { status: 400, headers: noStore });
  const p = sub.payload || {}, now = new Date().toISOString(), code = requestCode(id);

  if (body.action === "reopen") {
    await supabaseAdmin.from("request_submissions").update({ status: "new", reject_reason: null }).eq("id", id).neq("status", "ticket");
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "reject") {
    const reason = String(body.reason || "").slice(0, 300);
    await supabaseAdmin.from("request_submissions").update({ status: "rejected", reject_reason: reason || null, handled_by: me.name || me.email, handled_at: now }).eq("id", id).neq("status", "ticket");
    let emailed = false; const m = rightsMailer();
    if (m && sub.contact_email) {
      try { await sendMailDemoAware(m, isDemoRow(sub), { to: sub.contact_email, subject: `VIEENT — Yêu cầu ${code} chưa được chấp nhận`, html: `<div style="font-family:Arial,sans-serif;font-size:14px"><p>Yêu cầu <b>${eh(requestTitle(p))}</b> (mã ${code}) chưa thể xử lý.${reason ? `<br><b>Lý do:</b> ${eh(reason)}` : ""}</p><p>Bạn có thể gửi lại yêu cầu đã chỉnh sửa tại cùng đường link form.</p><p>Xem tình trạng: <a href="${requestStatusUrl(process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com", code)}">${code}</a></p></div>` }); emailed = true; }
      catch (e) { console.error("[request reject mail]", e.message); }
    }
    return NextResponse.json({ ok: true, emailed }, { headers: noStore });
  }
  if (body.action !== "convert") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (sub.status === "ticket") return NextResponse.json({ error: "Yêu cầu này đã được tạo ticket rồi." }, { status: 400, headers: noStore });
  const key = REQUEST_KINDS[sub.kind]?.ticket;
  const { data: tab } = await supabaseAdmin.from("ticket_tabs").select("id, default_status").eq("key", key).single();
  if (!tab) return NextResponse.json({ error: `Không tìm thấy loại ticket "${key}".` }, { status: 500, headers: noStore });
  const who = `${p.sender_name} · ${p.sender_role} · ${p.contact_email} · Label ${p.label}`;
  let did = "";   // the five DID tickets + YouTube Ads: find the release by title (+ artist) when exactly one matches, else keep what the sender typed
  if (needsDidLookup(sub.kind) && p.ten_bai) {
    const esc = (x) => String(x || "").replace(/[%_\\]/g, "");
    const { data: hits } = await supabaseAdmin.from("releases").select("did").ilike("title", esc(p.ten_bai)).ilike("main_artist", `%${esc(p.artist)}%`).limit(2);
    if ((hits || []).length === 1) did = hits[0].did || "";
  }
  const data = buildRequestTicketData(sub, who, code, did);
  // Round 838 — claim the request first (status new/rejected -> ticket) so two people pressing "Tạo ticket" at the same moment cannot make two tickets
  const { data: claimed } = await supabaseAdmin.from("request_submissions").update({ status: "ticket", handled_by: me.name || me.email, handled_at: now }).eq("id", id).neq("status", "ticket").select("id");
  if (!claimed?.length) return NextResponse.json({ error: "Yêu cầu này vừa được người khác tạo ticket rồi." }, { status: 409, headers: noStore });
  const undoClaim = () => supabaseAdmin.from("request_submissions").update({ status: sub.status, handled_by: sub.handled_by || null, handled_at: sub.handled_at || null }).eq("id", id);
  const { data: created, error } = await supabaseAdmin.from("tickets").insert({ tab_id: tab.id, data: { ...data, formCode: code }, status: tab.default_status, status_log: { [tab.default_status]: now }, requester_segment: null, requester_name: `${p.sender_name} (form công khai)`, requester_profile_id: null, pic_profile_id: me.id, pic_profile_ids: [me.id] }).select("id").single();
  if (error || !created) { await undoClaim().then(() => {}, () => {}); return NextResponse.json({ error: `Không tạo được ticket: ${error?.message || "unknown"}` }, { status: 500, headers: noStore }); }
  await supabaseAdmin.from("request_submissions").update({ ticket_id: created.id }).eq("id", id);
  // Round 832 — tell the sender their request was taken (status page link); a mail failure never blocks the ticket
  let emailed = false; const mm = rightsMailer();
  if (mm && sub.contact_email) {
    try {
      const url = requestStatusUrl(process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com", code);
      await mm.transport.sendMail({ from: mm.from, replyTo: mm.replyTo, to: sub.contact_email, subject: `VIEENT — Yêu cầu ${code} đã được tiếp nhận`, html: `<div style="font-family:Arial,sans-serif;font-size:14px"><p>Yêu cầu <b>${eh(requestTitle(p))}</b> (mã ${code}) đã được bộ phận AR tiếp nhận và đang được xử lý.</p><p>Theo dõi tình trạng: <a href="${url}">${url}</a> (nhập mã ${code} và email này).</p></div>` });
      emailed = true;
    } catch (e) { console.error("[request convert mail]", e.message); }
  }
  await notifyArGroup(`<b>✅ Yêu cầu đã tạo ticket</b> · ${code}\n${eh(REQUEST_KINDS[sub.kind].vi)} — ${eh(requestTitle(p))}\n(${eh(p.sender_name)} · ${eh(p.label)}) · bởi ${eh(me.name || me.email)}`);
  return NextResponse.json({ ok: true, ticket_id: created.id, emailed }, { headers: noStore });
}
