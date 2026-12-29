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
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7." }, { status: 400 });
  }
  const ticketId = String(b.ticketId || "");
  let summary = "";
  const skip = async (reason) => {
    await supabaseAdmin.from("design_request_skips").upsert({ ticket_id: ticketId, reason: String(reason).slice(0, 400), summary, created_by: me.id, created_by_name: String(me.full_name || me.name || me.email || "").slice(0, 80), created_at: (/* @__PURE__ */ new Date()).toISOString() });
    return NextResponse.json({ ok: false, skipped: reason });
  };
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) return NextResponse.json({ error: "ticketId kh\xF4ng h\u1EE3p l\u1EC7." }, { status: 400 });
  const { data: t } = await supabaseAdmin.from("tickets").select("*").eq("id", ticketId).maybeSingle();
  if (!t || t.requester_profile_id !== me.id) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { data: dup } = await supabaseAdmin.from("design_requests").select("code").eq("ticket_id", ticketId).maybeSingle();
  if (dup) return NextResponse.json({ ok: true, code: dup.code, already: true });
  const d = t.data || {};
  summary = [d.project, d.artist].filter(Boolean).join(" - ").slice(0, 200);
  const typeRequest = /resize/i.test(d.typeRequest || "") ? "Resize" : /new|create/i.test(d.typeRequest || "") ? "Create new" : "";
  if (!typeRequest) return await skip(`Lo\u1EA1i request "${d.typeRequest || ""}" kh\xF4ng c\xF3 trong sheet (ch\u1EC9 Create new / Resize).`);
  if (!t.deadline) return await skip("Ch\u01B0a c\xF3 deadline.");
  const meta = await callDrive({ action: "designMeta" }, 4e4);
  if (!meta?.ok) return await skip("Apps Script ch\u01B0a tr\u1EA3 l\u1EDDi (\u0111\xE3 d\xE1n b\u1EA3n v20 ch\u01B0a?).");
  const email = String(me.email || "").toLowerCase();
  const mine = (meta.people || []).filter((p2) => String(p2.email || "").toLowerCase() === email && p2.team);
  if (!mine.length) return await skip("Email \u0111\u0103ng nh\u1EADp ch\u01B0a c\xF3 trong danh s\xE1ch User c\u1EE7a BACKLOG.");
  const seg = String(me.segment || "").toLowerCase();
  const who = mine.find((p2) => p2.team.toLowerCase() === seg) || mine[0];
  const L = meta.teams?.[who.team];
  if (!L) return await skip(`Team "${who.team}" kh\xF4ng h\u1EE3p l\u1EC7.`);
  const lc = (v) => String(v || "").trim().toLowerCase();
  let platform = String(d.platform || "").trim(), designType = String(d.designType || "").trim(), ratio = "";
  const m = String(d.size || "").match(/\(([^()]*)\)\s*$/);
  if (Array.isArray(L.combos)) {
    const onPlat = L.combos.filter((x) => lc(x.platform) === lc(platform));
    if (!onPlat.length) return await skip(`Platform "${platform}" kh\xF4ng c\xF3 trong BACKLOG A4:F100 c\u1EE7a nh\xF3m ${who.team}.`);
    const onType = onPlat.filter((x) => lc(x.type) === lc(designType));
    if (!onType.length) {
      const have = [...new Set(onPlat.map((x) => x.type).filter(Boolean))];
      return await skip(have.length ? `Design type "${designType}" kh\xF4ng c\xF3 trong BACKLOG A4:F100 cho ${platform} (nh\xF3m ${who.team}). C\xF3: ${have.join(", ")}.` : `Platform "${platform}" c\xF3 trong BACKLOG (h\xE0ng ${onPlat[0].row}) nh\u01B0ng \xF4 "Lo\u1EA1i Artwork" \u0111ang tr\u1ED1ng. \u0110i\u1EC1n lo\u1EA1i (v\xED d\u1EE5 Other) r\u1ED3i b\u1EA5m Th\u1EED l\u1EA1i.`);
    }
    platform = onType[0].platform;
    designType = onType[0].type;
    const want = [m && m[1].trim(), String(d.size || "").trim()].filter(Boolean).map(lc);
    const hit = onType.find((x) => x.ratio && want.includes(lc(x.ratio)));
    ratio = hit ? hit.ratio : "";
  } else {
    if (!L.platforms.includes(platform)) return await skip(`Platform "${platform}" kh\xF4ng c\xF3 trong danh s\xE1ch c\u1EE7a team ${who.team}.`);
    if (!L.types.includes(designType)) return await skip(`Design type "${designType}" kh\xF4ng c\xF3 trong danh s\xE1ch c\u1EE7a team ${who.team}.`);
    ratio = m && L.ratios.includes(m[1].trim()) ? m[1].trim() : L.ratios.includes(String(d.size || "").trim()) ? String(d.size).trim() : "";
  }
  const p = { team: who.team, user: who.name, typeRequest, platform, designType, ratio, project: String(d.project || "").slice(0, 300), artist: String(d.artist || "").slice(0, 300), description: String(d.description || "").slice(0, 6e3), priority: d.urgent ? "Urgent" : "Normal", deadline: String(t.deadline).slice(0, 10) };
  const j = await callDrive({ action: "designAdd", ...p }, 5e4);
  if (!j?.ok) return await skip(j?.error === "duplicate" ? "Tr\xF9ng m\xE3 (\u0111\xE3 g\u1EEDi trong c\xF9ng gi\xE2y)." : j?.error ? `Sheet t\u1EEB ch\u1ED1i: ${j.error}` : "Apps Script ch\u01B0a tr\u1EA3 l\u1EDDi.");
  const today = new Date(Date.now() + 7 * 3600 * 1e3).toISOString().slice(0, 10);
  const { error } = await supabaseAdmin.from("design_requests").insert({
    ticket_id: ticketId,
    code: j.code,
    team: p.team,
    tab: j.tab || "",
    sheet_row: j.row || null,
    requested_at: (/* @__PURE__ */ new Date()).toISOString(),
    type_request: typeRequest,
    priority: p.priority,
    platform,
    design_type: designType,
    ratio,
    project: p.project,
    artist: p.artist,
    description: p.description,
    task: j.task || "",
    start_date: today,
    deadline: p.deadline,
    user_name: p.user,
    user_email: j.email || "",
    created_by: me.id,
    created_by_name: String(me.full_name || me.name || me.email || "").slice(0, 80),
    status: "REQUEST"
  });
  await supabaseAdmin.from("design_request_skips").delete().eq("ticket_id", ticketId);
  return NextResponse.json({ ok: true, code: j.code, tab: j.tab, row: j.row, logged: !error });
}
