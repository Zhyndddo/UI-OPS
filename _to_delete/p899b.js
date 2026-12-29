import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { callDrive } from "../../../lib/releaseDriveFolder";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const TEAMS = ["Artist", "Social", "Other"];
let META = { at: 0, data: null };
async function getMeta(force) {
  if (!force && META.data && Date.now() - META.at < 5 * 60 * 1e3) return { ok: true, ...META.data };
  const j = await callDrive({ action: "designMeta" }, 4e4);
  if (!j?.ok) return { ok: false, error: j?.error ? `Sheet: ${j.error}` : "Apps Script ch\u01B0a tr\u1EA3 l\u1EDDi (\u0111\xE3 d\xE1n b\u1EA3n v20 ch\u01B0a?)." };
  const { ok, ...data } = j;
  META = { at: Date.now(), data };
  return { ok: true, ...data };
}
export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me) return bad("Not authorized.", 403);
  const u = new URL(request.url);
  if (u.searchParams.get("meta")) {
    const m = await getMeta(u.searchParams.get("meta") === "refresh");
    if (!m.ok) return bad(m.error, 502);
    return NextResponse.json({ ...m, me: { id: me.id, name: me.full_name || me.name || "", email: String(me.email || "").toLowerCase() } });
  }
  if (u.searchParams.get("scope") === "skips") {
    const { data: data2, error: error2 } = await supabaseAdmin.from("design_request_skips").select("*").order("created_at", { ascending: false }).limit(100);
    return NextResponse.json({ rows: error2 ? [] : (data2 || []).filter((r) => r.created_by === me.id || ["dev", "admin"].includes(String(me.role || "").toLowerCase())) });
  }
  const all = u.searchParams.get("scope") === "all";
  let q = supabaseAdmin.from("design_requests").select("*").order("requested_at", { ascending: false }).limit(300);
  if (!all) q = q.eq("created_by", me.id);
  const { data, error } = await q;
  if (error) return NextResponse.json({ rows: [], tableMissing: /does not exist|relation/i.test(error.message || "") });
  return NextResponse.json({ rows: data || [] });
}
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me) return bad("Not authorized.", 403);
  let b = {};
  try {
    b = await request.json();
  } catch {
    return bad("D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7.");
  }
  const s = (v, n = 500) => String(v == null ? "" : v).replace(/\r/g, "").trim().slice(0, n);
  const p = { team: s(b.team, 10), typeRequest: s(b.typeRequest, 20), platform: s(b.platform, 80), designType: s(b.designType, 120), ratio: s(b.ratio, 40), project: s(b.project, 300), artist: s(b.artist, 300), description: s(b.description, 6e3), priority: s(b.priority, 10), deadline: s(b.deadline, 10), user: s(b.user, 80) };
  if (!TEAMS.includes(p.team)) return bad("Ch\u1ECDn team (Artist / Social / Other).");
  for (const [k, label] of [["typeRequest", "Type request"], ["platform", "Platform"], ["designType", "Design type"], ["project", "Project"], ["user", "User"], ["deadline", "Deadline"]]) if (!p[k]) return bad(`Thi\u1EBFu ${label}.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.deadline)) return bad("Deadline kh\xF4ng h\u1EE3p l\u1EC7.");
  const since = new Date(Date.now() - 3600 * 1e3).toISOString();
  const { count } = await supabaseAdmin.from("design_requests").select("id", { count: "exact", head: true }).eq("created_by", me.id).gte("requested_at", since);
  if ((count || 0) >= 30) return bad("B\u1EA1n \u0111\xE3 g\u1EEDi qu\xE1 nhi\u1EC1u y\xEAu c\u1EA7u trong 1 gi\u1EDD. Th\u1EED l\u1EA1i sau.", 429);
  const j = await callDrive({ action: "designAdd", ...p }, 5e4);
  if (!j?.ok) {
    if (j?.error === "duplicate") return bad("Y\xEAu c\u1EA7u n\xE0y v\u1EEBa \u0111\u01B0\u1EE3c g\u1EEDi r\u1ED3i (tr\xF9ng m\xE3). \u0110\u1EE3i v\xE0i gi\xE2y r\u1ED3i g\u1EEDi l\u1EA1i n\u1EBFu c\u1EA7n.", 409);
    return bad(j?.error ? `Sheet t\u1EEB ch\u1ED1i: ${j.error}` : "Apps Script ch\u01B0a tr\u1EA3 l\u1EDDi (\u0111\xE3 d\xE1n b\u1EA3n v20 v\xE0 Deploy new version ch\u01B0a?).", 502);
  }
  const today = new Date(Date.now() + 7 * 3600 * 1e3).toISOString().slice(0, 10);
  const rec = {
    code: j.code,
    team: p.team,
    tab: j.tab || "",
    sheet_row: j.row || null,
    requested_at: (/* @__PURE__ */ new Date()).toISOString(),
    type_request: p.typeRequest,
    priority: p.priority,
    platform: p.platform,
    design_type: p.designType,
    ratio: p.ratio,
    project: p.project,
    artist: p.artist,
    description: p.description,
    task: j.task || "",
    start_date: today,
    deadline: p.deadline,
    user_name: p.user,
    user_email: j.email || "",
    created_by: me.id,
    created_by_name: s(me.full_name || me.name || me.email, 80),
    status: "REQUEST"
  };
  const { error } = await supabaseAdmin.from("design_requests").insert(rec);
  return NextResponse.json({ ok: true, code: j.code, tab: j.tab, row: j.row, logged: !error, logError: error ? error.message : void 0 });
}
