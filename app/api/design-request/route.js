// Round 898 — design / video requests ordered in the app. The row is written to the Google Sheet (Apps Script v20 action designAdd) and logged in design_requests (old sheet layout).
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { callDrive } from "../../../lib/releaseDriveFolder";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const TEAMS = ["Artist", "Social", "Other"];
let META = { at: 0, data: null };    // the sheet's dropdown lists change rarely: keep them for 5 minutes

async function getMeta(force) {
  if (!force && META.data && Date.now() - META.at < 5 * 60 * 1000) return { ok: true, ...META.data };
  const j = await callDrive({ action: "designMeta" }, 40000);
  if (!j?.ok) return { ok: false, error: j?.error ? `Sheet: ${j.error}` : "Apps Script chưa trả lời (đã dán bản v20 chưa?)." };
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
    const { data, error } = await supabaseAdmin.from("design_request_skips").select("*").order("created_at", { ascending: false }).limit(100);
    return NextResponse.json({ rows: error ? [] : (data || []).filter((r) => r.created_by === me.id || ["dev", "admin"].includes(String(me.role || "").toLowerCase())) });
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
  try { b = await request.json(); } catch { return bad("Dữ liệu không hợp lệ."); }
  const s = (v, n = 500) => String(v == null ? "" : v).replace(/\r/g, "").trim().slice(0, n);
  const p = { team: s(b.team, 10), typeRequest: s(b.typeRequest, 20), platform: s(b.platform, 80), designType: s(b.designType, 120), ratio: s(b.ratio, 40), project: s(b.project, 300), artist: s(b.artist, 300), description: s(b.description, 6000), priority: s(b.priority, 10), deadline: s(b.deadline, 10), user: s(b.user, 80) };
  if (!TEAMS.includes(p.team)) return bad("Chọn team (Artist / Social / Other).");
  for (const [k, label] of [["typeRequest", "Type request"], ["platform", "Platform"], ["designType", "Design type"], ["project", "Project"], ["user", "User"], ["deadline", "Deadline"]]) if (!p[k]) return bad(`Thiếu ${label}.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.deadline)) return bad("Deadline không hợp lệ.");
  // light rate limit: 30 requests / hour / person
  const since = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin.from("design_requests").select("id", { count: "exact", head: true }).eq("created_by", me.id).gte("requested_at", since);
  if ((count || 0) >= 30) return bad("Bạn đã gửi quá nhiều yêu cầu trong 1 giờ. Thử lại sau.", 429);
  const j = await callDrive({ action: "designAdd", ...p }, 50000);
  if (!j?.ok) {
    if (j?.error === "duplicate") return bad("Yêu cầu này vừa được gửi rồi (trùng mã). Đợi vài giây rồi gửi lại nếu cần.", 409);
    return bad(j?.error ? `Sheet từ chối: ${j.error}` : "Apps Script chưa trả lời (đã dán bản v20 và Deploy new version chưa?).", 502);
  }
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);   // Vietnam date
  const rec = {
    code: j.code, team: p.team, tab: j.tab || "", sheet_row: j.row || null, requested_at: new Date().toISOString(),
    type_request: p.typeRequest, priority: p.priority, platform: p.platform, design_type: p.designType, ratio: p.ratio, project: p.project, artist: p.artist,
    description: p.description, task: j.task || "", start_date: today, deadline: p.deadline, user_name: p.user, user_email: j.email || "",
    created_by: me.id, created_by_name: s(me.full_name || me.name || me.email, 80), status: "REQUEST",
  };
  const { error } = await supabaseAdmin.from("design_requests").insert(rec);
  // the sheet row is already written, so a failed log is reported but is not an error for the sender
  return NextResponse.json({ ok: true, code: j.code, tab: j.tab, row: j.row, logged: !error, logError: error ? error.message : undefined });
}
