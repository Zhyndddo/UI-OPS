import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { unsign } from "../../../lib/rightsOtp";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const BUCKET = "santa-gifts";
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const okCode = (c) => /^[a-f0-9]{20}$/.test(String(c || ""));
const hits = /* @__PURE__ */ new Map();
function throttled(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  const now = Date.now(), arr = (hits.get(ip) || []).filter((t) => now - t < 6e4);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 2e3) hits.clear();
  return arr.length > 60;
}
async function view(row) {
  const { count: total } = await supabaseAdmin.from("santa_gifts").select("id", { count: "exact", head: true }).eq("hunt", row.hunt).eq("created_by", row.created_by);
  const { count: found } = await supabaseAdmin.from("santa_gifts").select("id", { count: "exact", head: true }).eq("hunt", row.hunt).eq("created_by", row.created_by).not("found_at", "is", null);
  let photoUrl = null;
  if (row.photo_path) {
    const s = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(row.photo_path, 3600);
    photoUrl = s.data?.signedUrl || null;
  }
  return { wish: row.wish, photoUrl, found: !!row.found_at, foundBy: row.found_by || "", progress: { found: found || 0, total: total || 0, hunt: row.hunt || "" } };
}
const SEL = "id, wish, hunt, photo_path, created_by, found_at, found_by";
export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  if (throttled(request)) return bad("Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.", 429);
  const sp = new URL(request.url).searchParams;
  if (sp.get("board") === "all") {
    const { data: rows } = await supabaseAdmin.from("santa_gifts").select("code, hunt, found_at").order("created_at", { ascending: true }).limit(300);
    const hunts = [...new Set((rows || []).map((r) => r.hunt || "").filter(Boolean))];
    return NextResponse.json({ hunt: hunts.length === 1 ? hunts[0] : "", gifts: (rows || []).map((r, i) => ({ n: i + 1, code: r.code, found: !!r.found_at })) }, { headers: noStore });
  }
  if (sp.get("board")) {
    const b = unsign(sp.get("board"), "santa-board");
    if (!b || typeof b.u !== "string") return bad("Link b\xE0n th\u1EBB kh\xF4ng h\u1EE3p l\u1EC7.", 404);
    const { data: rows } = await supabaseAdmin.from("santa_gifts").select("code, found_at").eq("created_by", b.u).eq("hunt", String(b.h || "")).order("created_at", { ascending: true }).limit(300);
    return NextResponse.json({ hunt: String(b.h || ""), gifts: (rows || []).map((r, i) => ({ n: i + 1, code: r.code, found: !!r.found_at })) }, { headers: noStore });
  }
  const code = sp.get("code");
  if (!okCode(code)) return bad("M\xE3 kh\xF4ng h\u1EE3p l\u1EC7.", 404);
  const { data } = await supabaseAdmin.from("santa_gifts").select(SEL).eq("code", code).maybeSingle();
  if (!data) return bad("Kh\xF4ng t\xECm th\u1EA5y m\xF3n qu\xE0 n\xE0y.", 404);
  return NextResponse.json(await view(data), { headers: noStore });
}
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  if (throttled(request)) return bad("Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.", 429);
  const b = await request.json().catch(() => ({}));
  if (!okCode(b.code)) return bad("M\xE3 kh\xF4ng h\u1EE3p l\u1EC7.", 404);
  const { data } = await supabaseAdmin.from("santa_gifts").select(SEL).eq("code", b.code).maybeSingle();
  if (!data) return bad("Kh\xF4ng t\xECm th\u1EA5y m\xF3n qu\xE0 n\xE0y.", 404);
  if (!data.found_at) {
    const name = String(b.name || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const { data: upd } = await supabaseAdmin.from("santa_gifts").update({ found_at: (/* @__PURE__ */ new Date()).toISOString(), found_by: name || null }).eq("id", data.id).is("found_at", null).select(SEL).maybeSingle();
    return NextResponse.json(await view(upd || { ...data, found_at: (/* @__PURE__ */ new Date()).toISOString() }), { headers: noStore });
  }
  return NextResponse.json(await view(data), { headers: noStore });
}
