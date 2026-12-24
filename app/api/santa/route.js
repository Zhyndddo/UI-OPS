// Round 882 — Secret Santa gift hunt, HOST side (signed in).
//   GET                      -> { gifts:[{ id, code, hunt, wish, photoUrl, foundAt, foundBy }], boards:[{ hunt, k }] } (admins also see everyone's gifts; boards = signed keys for the public card board /santa/board?k=…)
//   POST { action:"create", wish, photo, hunt } | { action:"update", id, wish, photo?, hunt? } | { action:"delete", id } | { action:"reset", id } (clears "found")
// Pictures: small JPEG data-URL from the browser -> private Storage bucket santa-gifts (signed URLs for display, never stored in the table).
import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { isAdminOrAbove } from "../../../lib/permissions";
import { sign } from "../../../lib/rightsOtp";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const BUCKET = "santa-gifts";
const MAX_PHOTO_CHARS = 260000;
const MAX_GIFTS = 200;
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const clean = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
const missingTable = (e) => !!e && /santa_gifts|does not exist|schema cache/i.test(String(e.message || ""));

async function savePhoto(photo) {
  if (!photo) return { path: null };
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > MAX_PHOTO_CHARS) return { error: "Ảnh quá lớn hoặc không phải JPEG." };
  const path = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.jpg`;
  const up = await supabaseAdmin.storage.from(BUCKET).upload(path, Buffer.from(photo.split(",")[1], "base64"), { contentType: "image/jpeg", upsert: false });
  if (up.error) return { error: "Không lưu được ảnh (kiểm tra bucket santa-gifts đã tạo chưa)." };
  return { path };
}

export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const caller = await getCallerProfile(request);
  if (!caller) return bad("Chưa đăng nhập.", 401);
  let q = supabaseAdmin.from("santa_gifts").select("id, code, hunt, wish, photo_path, found_at, found_by, created_by, created_at").order("created_at", { ascending: true }).limit(1000);
  if (!isAdminOrAbove(caller)) q = q.eq("created_by", caller.id);
  const { data, error } = await q;
  if (error) return bad(missingTable(error) ? "Chưa chạy SQL add-round882-santa-hunt.sql." : error.message, missingTable(error) ? 503 : 500);
  const paths = (data || []).map((r) => r.photo_path).filter(Boolean);
  const signed = paths.length ? (await supabaseAdmin.storage.from(BUCKET).createSignedUrls(paths, 3600)).data || [] : [];
  const url = new Map(signed.map((x) => [x.path, x.signedUrl]));
  const boards = []; const seenB = new Set();
  for (const r of data || []) { if (r.created_by !== caller.id) continue; const h = r.hunt || ""; if (seenB.has(h)) continue; seenB.add(h); boards.push({ hunt: h, k: sign({ u: caller.id, h }, "santa-board") }); }
  return NextResponse.json({ boards, gifts: (data || []).map((r) => ({ id: r.id, code: r.code, hunt: r.hunt, wish: r.wish, photoUrl: r.photo_path ? url.get(r.photo_path) || null : null, foundAt: r.found_at, foundBy: r.found_by, mine: r.created_by === caller.id })) }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const caller = await getCallerProfile(request);
  if (!caller) return bad("Chưa đăng nhập.", 401);
  const b = await request.json().catch(() => ({}));
  const admin = isAdminOrAbove(caller);
  const ownRow = async (id) => {
    const { data } = await supabaseAdmin.from("santa_gifts").select("id, created_by, photo_path").eq("id", String(id || "")).maybeSingle();
    return data && (admin || data.created_by === caller.id) ? data : null;
  };
  if (b.action === "create") {
    const wish = clean(b.wish, 600);
    if (!wish) return bad("Hãy nhập lời ước.");
    const { count } = await supabaseAdmin.from("santa_gifts").select("id", { count: "exact", head: true }).eq("created_by", caller.id);
    if ((count || 0) >= MAX_GIFTS) return bad(`Tối đa ${MAX_GIFTS} món quà.`);
    const ph = await savePhoto(b.photo || null);
    if (ph.error) return bad(ph.error);
    const { data, error } = await supabaseAdmin.from("santa_gifts").insert({ code: crypto.randomBytes(10).toString("hex"), hunt: clean(b.hunt, 80), wish, photo_path: ph.path, created_by: caller.id }).select("id, code").single();
    if (error) return bad(missingTable(error) ? "Chưa chạy SQL add-round882-santa-hunt.sql." : error.message, 500);
    return NextResponse.json({ ok: true, id: data.id, code: data.code }, { headers: noStore });
  }
  const row = await ownRow(b.id);
  if (!row) return bad("Không tìm thấy món quà.", 404);
  if (b.action === "update") {
    const patch = {};
    if (b.wish !== undefined) { const w = clean(b.wish, 600); if (!w) return bad("Hãy nhập lời ước."); patch.wish = w; }
    if (b.hunt !== undefined) patch.hunt = clean(b.hunt, 80);
    if (b.photo) { const ph = await savePhoto(b.photo); if (ph.error) return bad(ph.error); patch.photo_path = ph.path; if (row.photo_path) await supabaseAdmin.storage.from(BUCKET).remove([row.photo_path]); }
    const { error } = await supabaseAdmin.from("santa_gifts").update(patch).eq("id", row.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (b.action === "reset") {
    const { error } = await supabaseAdmin.from("santa_gifts").update({ found_at: null, found_by: null }).eq("id", row.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (b.action === "delete") {
    if (row.photo_path) await supabaseAdmin.storage.from(BUCKET).remove([row.photo_path]);
    const { error } = await supabaseAdmin.from("santa_gifts").delete().eq("id", row.id);
    return error ? bad(error.message, 500) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  return bad("Hành động không hợp lệ.");
}
