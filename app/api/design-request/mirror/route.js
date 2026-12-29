// Round 899 — the app's own Design ticket form (/tickets/design/new) is the order form. After the ticket is created the form calls this route, which copies
// the request into the Google Sheet (Apps Script v20 "designAdd") and logs it in design_requests (old sheet layout). Team + user come from the sender's login.
// Best effort: the ticket already exists, so any problem here is returned as { skipped: reason } and never blocks the sender.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { callDrive } from "../../../../lib/releaseDriveFolder";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  const me = await getCallerProfile(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  let b = {};
  try { b = await request.json(); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 }); }
  const ticketId = String(b.ticketId || "");
  let summary = "";
  const skip = async (reason) => {
    await supabaseAdmin.from("design_request_skips").upsert({ ticket_id: ticketId, reason: String(reason).slice(0, 400), summary, created_by: me.id, created_by_name: String(me.full_name || me.name || me.email || "").slice(0, 80), created_at: new Date().toISOString() });
    return NextResponse.json({ ok: false, skipped: reason });
  };
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) return NextResponse.json({ error: "ticketId không hợp lệ." }, { status: 400 });

  const { data: t } = await supabaseAdmin.from("tickets").select("*").eq("id", ticketId).maybeSingle();
  if (!t || t.requester_profile_id !== me.id) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { data: dup } = await supabaseAdmin.from("design_requests").select("code").eq("ticket_id", ticketId).maybeSingle();
  if (dup) return NextResponse.json({ ok: true, code: dup.code, already: true });

  const d = t.data || {};
  summary = [d.project, d.artist].filter(Boolean).join(" - ").slice(0, 200);
  const typeRequest = /resize/i.test(d.typeRequest || "") ? "Resize" : /new|create/i.test(d.typeRequest || "") ? "Create new" : "";
  if (!typeRequest) return await skip(`Loại request "${d.typeRequest || ""}" không có trong sheet (chỉ Create new / Resize).`);
  if (!t.deadline) return await skip("Chưa có deadline.");

  const meta = await callDrive({ action: "designMeta" }, 40000);
  if (!meta?.ok) return await skip("Apps Script chưa trả lời (đã dán bản v20 chưa?).");
  const email = String(me.email || "").toLowerCase();
  const mine = (meta.people || []).filter((p) => String(p.email || "").toLowerCase() === email && p.team);
  if (!mine.length) return await skip("Email đăng nhập chưa có trong danh sách User của BACKLOG.");
  const seg = String(me.segment || "").toLowerCase();
  const who = mine.find((p) => p.team.toLowerCase() === seg) || mine[0];
  const L = meta.teams?.[who.team];
  if (!L) return await skip(`Team "${who.team}" không hợp lệ.`);
  // Round 902 — the master table BACKLOG!A4:F100 decides (Group = team): platform, then the design type OF that platform, then the ratio OF that type.
  // (Old script without "combos" falls back to the flat lists.)
  const lc = (v) => String(v || "").trim().toLowerCase();
  let platform = String(d.platform || "").trim(), designType = String(d.designType || "").trim(), ratio = "";
  const m = String(d.size || "").match(/\(([^()]*)\)\s*$/);
  if (Array.isArray(L.combos)) {
    const onPlat = L.combos.filter((x) => lc(x.platform) === lc(platform));
    if (!onPlat.length) return await skip(`Platform "${platform}" không có trong BACKLOG A4:F100 của nhóm ${who.team}.`);
    const onType = onPlat.filter((x) => lc(x.type) === lc(designType));
    if (!onType.length) {
      const have = [...new Set(onPlat.map((x) => x.type).filter(Boolean))];
      return await skip(have.length ? `Design type "${designType}" không có trong BACKLOG A4:F100 cho ${platform} (nhóm ${who.team}). Có: ${have.join(", ")}.` : `Platform "${platform}" có trong BACKLOG (hàng ${onPlat[0].row}) nhưng ô "Loại Artwork" đang trống. Điền loại (ví dụ Other) rồi bấm Thử lại.`);
    }
    platform = onType[0].platform; designType = onType[0].type;
    const want = [m && m[1].trim(), String(d.size || "").trim()].filter(Boolean).map(lc);
    const hit = onType.find((x) => x.ratio && want.includes(lc(x.ratio)));
    ratio = hit ? hit.ratio : "";
  } else {
    if (!L.platforms.includes(platform)) return await skip(`Platform "${platform}" không có trong danh sách của team ${who.team}.`);
    if (!L.types.includes(designType)) return await skip(`Design type "${designType}" không có trong danh sách của team ${who.team}.`);
    ratio = m && L.ratios.includes(m[1].trim()) ? m[1].trim() : (L.ratios.includes(String(d.size || "").trim()) ? String(d.size).trim() : "");
  }

  const p = { team: who.team, user: who.name, typeRequest, platform, designType, ratio, project: String(d.project || "").slice(0, 300), artist: String(d.artist || "").slice(0, 300), description: String(d.description || "").slice(0, 6000), priority: d.urgent ? "Urgent" : "Normal", deadline: String(t.deadline).slice(0, 10) };
  const j = await callDrive({ action: "designAdd", ...p }, 50000);
  if (!j?.ok) return await skip(j?.error === "duplicate" ? "Trùng mã (đã gửi trong cùng giây)." : (j?.error ? `Sheet từ chối: ${j.error}` : "Apps Script chưa trả lời."));
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  const { error } = await supabaseAdmin.from("design_requests").insert({
    ticket_id: ticketId, code: j.code, team: p.team, tab: j.tab || "", sheet_row: j.row || null, requested_at: new Date().toISOString(),
    type_request: typeRequest, priority: p.priority, platform, design_type: designType, ratio, project: p.project, artist: p.artist, description: p.description,
    task: j.task || "", start_date: today, deadline: p.deadline, user_name: p.user, user_email: j.email || "", created_by: me.id,
    created_by_name: String(me.full_name || me.name || me.email || "").slice(0, 80), status: "REQUEST",
  });
  await supabaseAdmin.from("design_request_skips").delete().eq("ticket_id", ticketId);
  return NextResponse.json({ ok: true, code: j.code, tab: j.tab, row: j.row, logged: !error });
}
