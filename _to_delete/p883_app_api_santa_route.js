import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { isAdminOrAbove } from "../../../lib/permissions";
import { sign } from "../../../lib/rightsOtp";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const BUCKET = "santa-gifts";
const MAX_PHOTO_CHARS = 26e4;
const MAX_GIFTS = 200;
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const clean = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
const missingTable = (e) => !!e && /santa_gifts|does not exist|schema cache/i.test(String(e.message || ""));
async function savePhoto(photo) {
  if (!photo) return { path: null };
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > MAX_PHOTO_CHARS) return { error: "\u1EA2nh qu\xE1 l\u1EDBn ho\u1EB7c kh\xF4ng ph\u1EA3i JPEG." };
  const path = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.jpg`;
  const up = await supabaseAdmin.storage.from(BUCKET).upload(path, Buffer.from(photo.split(",")[1], "base64"), { contentType: "image/jpeg", upsert: false });
  if (up.error) return { error: "Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c \u1EA3nh (ki\u1EC3m tra bucket santa-gifts \u0111\xE3 t\u1EA1o ch\u01B0a)." };
  return { path };
}
export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const caller = await getCallerProfile(request);
  if (!caller) return bad("Ch\u01B0a \u0111\u0103ng nh\u1EADp.", 401);
  let q = supabaseAdmin.from("santa_gifts").select("id, code, hunt, wish, photo_path, found_at, found_by, created_by, created_at").order("created_at", { ascending: true }).limit(1e3);
  if (!isAdminOrAbove(caller)) q = q.eq("created_by", caller.id);
  const { data, error } = await q;
  if (error) return bad(missingTable(error) ? "Ch\u01B0a ch\u1EA1y SQL add-round882-santa-hunt.sql." : error.message, missingTable(error) ? 503 : 500);
  const paths = (data || []).map((r) => r.photo_path).filter(Boolean);
  const signed = paths.length ? (await supabaseAdmin.storage.from(BUCKET).createSignedUrls(paths, 3600)).data || [] : [];
  const url = new Map(signed.map((x) => [x.path, x.signedUrl]));
  const boards = [];
  const seenB = /* @__PURE__ */ new Set();
  for (const r of data || []) {
    if (r.created_by !== caller.id) continue;
    const h = r.hunt || "";
    if (seenB.has(h)) continue;
    seenB.add(h);
    boards.push({ hunt: h, k: sign({ u: caller.id, h }, "santa-board") });
  }
  return NextResponse.json({ boards, gifts: (data || []).map((r) => ({ id: r.id, code: r.code, hunt: r.hunt, wish: r.wish, photoUrl: r.photo_path ? url.get(r.photo_path) || null : null, foundAt: r.found_at, foundBy: r.found_by, mine: r.created_by === caller.id })) }, { headers: noStore });
}
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const caller = await getCallerProfile(request);
  if (!caller) return bad("Ch\u01B0a \u0111\u0103ng nh\u1EADp.", 401);
  const b = await request.json().catch(() => ({}));
  const admin = isAdminOrAbove(caller);
  const ownRow = async (id) => {
    const { data } = await supabaseAdmin.from("santa_gifts").select("id, created_by, photo_path").eq("id", String(id || "")).maybeSingle();
    return data && (admin || data.created_by === caller.id) ? data : null;
  };
  if (b.action === "create") {
    const wish = clean(b.wish, 600);
    if (!wish) return bad("H\xE3y nh\u1EADp l\u1EDDi \u01B0\u1EDBc.");
    const { count } = await supabaseAdmin.from("santa_gifts").select("id", { count: "exact", head: true }).eq("created_by", caller.id);
    if ((count || 0) >= MAX_GIFTS) return bad(`T\u1ED1i \u0111a ${MAX_GIFTS} m\xF3n qu\xE0.`);
    const ph = await savePhoto(b.photo || null);
    if (ph.error) return bad(ph.error);
    const { data, error } = await supabaseAdmin.from("santa_gifts").insert({ code: crypto.randomBytes(10).toString("hex"), hunt: clean(b.hunt, 80), wish, photo_path: ph.path, created_by: caller.id }).select("id, code").single();
    if (error) return bad(missingTable(error) ? "Ch\u01B0a ch\u1EA1y SQL add-round882-santa-hunt.sql." : error.message, 500);
    return NextResponse.json({ ok: true, id: data.id, code: data.code }, { headers: noStore });
  }
  const row = await ownRow(b.id);
  if (!row) return bad("Kh\xF4ng t\xECm th\u1EA5y m\xF3n qu\xE0.", 404);
  if (b.action === "update") {
    const patch = {};
    if (b.wish !== void 0) {
      const w = clean(b.wish, 600);
      if (!w) return bad("H\xE3y nh\u1EADp l\u1EDDi \u01B0\u1EDBc.");
      patch.wish = w;
    }
    if (b.hunt !== void 0) patch.hunt = clean(b.hunt, 80);
    if (b.photo) {
      const ph = await savePhoto(b.photo);
      if (ph.error) return bad(ph.error);
      patch.photo_path = ph.path;
      if (row.photo_path) await supabaseAdmin.storage.from(BUCKET).remove([row.photo_path]);
    }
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
  return bad("H\xE0nh \u0111\u1ED9ng kh\xF4ng h\u1EE3p l\u1EC7.");
}
