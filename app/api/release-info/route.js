// Round 695 — release-info form API (PUBLIC, per-release signed link, same token as /khai-bao).
//   GET  ?token=...          -> { release:{ title, performer, composer, release_date }, saved: {answers,status}|null }
//   POST { token, answers, demo? } -> cleans + saves one row per release (release_info_forms). source = "demo" (/newproject, was /khai-bao-demo) or "public" (demo:false from /khai-bao/<token>/thong-tin).
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { readRightsToken } from "../../../lib/rightsToken";
import { cleanReleaseInfo } from "../../../lib/releaseInfoForm";
import { GENRE_OPTIONS } from "../../../lib/releaseGenres";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

// Round 720 — genre choices = the owner's list (lib/releaseGenres.js), no longer the Config lookup
async function genreOptions() { return GENRE_OPTIONS; }
async function loadRelease(id) {
  const { data } = await supabaseAdmin.from("releases").select("id, title, main_artist, publishing_composer, release_date").eq("id", id).maybeSingle();
  return data || null;
}
// Round 811 — extra product data used only to PRE-FILL the blank form (never overrides what the artist already saved). Each query is
// best-effort, so a column that does not exist yet (SQL not run) just leaves that part empty.
async function productPrefill(id) {
  const out = {};
  const t = (v) => String(v == null ? "" : v).trim();
  for (const cols of ["label, credit_producer, credit_mixer, credit_lyricist, feature_artist, genre, release_time, single_album_ep", "label, credit_producer, credit_mixer, feature_artist, genre, release_time, single_album_ep", "label, feature_artist, genre, release_time, single_album_ep"]) {
    try {
      const { data, error } = await supabaseAdmin.from("releases").select(cols).eq("id", id).maybeSingle();
      if (error || !data) continue;
      if (t(data.label)) out.label = t(data.label);
      if (t(data.credit_producer)) out.producer = t(data.credit_producer);
      if (t(data.credit_mixer)) out.mixer = t(data.credit_mixer);
      if (t(data.credit_lyricist)) out.lyricist = t(data.credit_lyricist);
      if (t(data.feature_artist)) out.featuring = t(data.feature_artist);
      if (t(data.genre)) out.genre = t(data.genre);
      if (/^\d{2}:\d{2}/.test(t(data.release_time))) out.release_time = t(data.release_time).slice(0, 5);
      if (["Single", "EP", "Album"].includes(t(data.single_album_ep))) out.release_type = t(data.single_album_ep);
      break;
    } catch { /* try the smaller column list */ }
  }
  if (out.release_type === "EP" || out.release_type === "Album") {
    try {
      const { data } = await supabaseAdmin.from("release_tracks").select("track_name, sort_order").eq("release_id", id).order("sort_order");
      const names = (data || []).map((r) => t(r.track_name)).filter(Boolean).slice(0, 60);
      if (names.length) out.tracks = names;
    } catch { /* no tracklist */ }
  }
  return out;
}

export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const ip = clientIp(request);
  if (await countHits("ri-get:" + ip) >= 60) return bad("Quá nhiều lượt truy cập. Thử lại sau ít phút.", 429);
  await addHit("ri-get:" + ip);
  const lq = new URL(request.url).searchParams.get("labels");   // Round 703: label name suggestions for the first page of the form (names only, 2+ letters)
  if (lq != null) {
    const q = String(lq).trim().replace(/^HĐ\s*-\s*/i, "").replace(/[%_\\]/g, "").slice(0, 40);
    if (q.length < 2) return NextResponse.json({ labels: [] }, { headers: noStore });
    const { data } = await supabaseAdmin.from("labels").select("label_name").ilike("label_name", `%${q}%`).limit(8);
    const names = [...new Set((data || []).map((r) => String(r.label_name || "").replace(/^HĐ\s*-\s*/i, "").trim()).filter(Boolean))];
    return NextResponse.json({ labels: names }, { headers: noStore });
  }
  if (new URL(request.url).searchParams.get("genres") === "1") return NextResponse.json({ genres: await genreOptions() }, { headers: noStore });   // Round 699: blank form needs the list before any product is linked
  const id = readRightsToken(new URL(request.url).searchParams.get("token"));
  const rel = id ? await loadRelease(id) : null;
  if (!rel) return bad("not_found", 404);
  let saved = null;
  try {
    const { data } = await supabaseAdmin.from("release_info_forms").select("answers, status").eq("release_id", id).maybeSingle();
    if (data) saved = { answers: data.answers, status: data.status };
  } catch { /* SQL not run yet */ }
  return NextResponse.json({ release: { title: rel.title || "", performer: rel.main_artist || "", composer: rel.publishing_composer || "", release_date: rel.release_date || "" }, product: saved ? null : await productPrefill(id), saved, genres: await genreOptions() }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const ip = clientIp(request);
  if (await countHits("ri-post:" + ip) >= 20) return bad("Quá nhiều lần gửi. Thử lại sau ít phút.", 429);
  await addHit("ri-post:" + ip);
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const id = readRightsToken(b?.token);
  if (!id || !(await loadRelease(id))) return bad("Link không hợp lệ.", 404);
  const c = cleanReleaseInfo(b?.answers, { intro: b?.intro === true });   // intro:true = the re-access page also edits label / type / tracklist
  if (!c.ok) return bad(c.error);
  const opts = await genreOptions();
  if (opts.length && c.data.genres.some((g) => !opts.some((o) => o.value === g))) return bad("Thể loại phải chọn từ danh sách.");
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin.from("release_info_forms").upsert({ release_id: id, answers: c.data, status: "submitted", source: b?.demo === false ? "public" : "demo", contact_email: c.data.contact_email || null, submitted_at: now, updated_at: now }, { onConflict: "release_id" });
  if (error) return bad(/relation|schema cache|does not exist/i.test(error.message || "") ? "Chưa chạy SQL của Round 695." : "Không lưu được. Vui lòng thử lại.", 500);
  return NextResponse.json({ ok: true, answers: c.data }, { headers: noStore });
}
