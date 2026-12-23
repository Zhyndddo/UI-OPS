// Round 697 — AR / admin / dev side of the release-info forms.
//   GET  ?list=submitted|confirmed|rejected|all [&q=text]  -> rows (+ release title/artist/DID)
//   GET  ?release=<uuid>                                    -> the row of one release (or null)
//   POST { action:"confirm"|"reject"|"reopen", id }         -> confirm also fills EMPTY release fields (genre, release date/time, composer); never overwrites
import { NextResponse } from "next/server";
import { findExistingLabel } from "../../../../lib/nameDedupe";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { infoRejectedSplit } from "../../../../lib/rejectArchive";
import { heldReleaseIds, dropHeld } from "../../../../lib/heldReleases";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bad = (error, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}
async function withReleases(rows) {
  const ids = [...new Set((rows || []).map((r) => r.release_id).filter(Boolean))];
  const { data } = ids.length ? await supabaseAdmin.from("releases").select("id, did, title, main_artist, drive_link, genre, release_date, release_time, publishing_composer").in("id", ids) : { data: [] };
  const m = new Map((data || []).map((r) => [r.id, r]));
  return (rows || []).map((r) => ({ ...r, release: m.get(r.release_id) || null }));
}

export async function GET(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const q = new URL(request.url).searchParams;
  if (q.get("statusmap")) {   // Round 713 — any signed-in staff: only { release_id: status } (no answers) for the Kanban badges
    if (!(await getCallerProfile(request))) return bad("Not signed in.", 401);
    const { data } = await supabaseAdmin.from("release_info_forms").select("release_id, status").order("updated_at", { ascending: false }).limit(3000);
    const map = {}; (data || []).forEach((r) => { if (r.release_id && !(r.release_id in map)) map[r.release_id] = r.status; });
    return NextResponse.json({ map }, { headers: noStore });
  }
  if (!(await caller(request))) return bad("Not authorized.", 403);
  if (q.get("release")) {
    if (!UUID.test(q.get("release"))) return bad("Bad release id.");
    const { data } = await supabaseAdmin.from("release_info_forms").select("*").eq("release_id", q.get("release")).maybeSingle();
    return NextResponse.json({ row: data ? (await withReleases([data]))[0] : null }, { headers: noStore });
  }
  const list = q.get("list") || "submitted";
  const rejSplit = list === "rejected" || list === "archived";   // Round 810 — "Rejected" = still waiting, "Archived" = rejected with no action for 30 days
  let query = supabaseAdmin.from("release_info_forms").select("*").order("updated_at", { ascending: false }).limit(rejSplit ? 1000 : 200);
  if (list !== "all") query = query.eq("status", list === "archived" ? "rejected" : list);
  let { data, error } = await query;
  if (!error) data = dropHeld(data, await heldReleaseIds(supabaseAdmin));   // Round 818 — a product on hold takes its info forms out of the list
  if (!error && rejSplit) { const sp = await infoRejectedSplit(supabaseAdmin); const keep = new Set(list === "archived" ? sp.archived : sp.active); data = (data || []).filter((r) => keep.has(r.id)).slice(0, 200); }
  if (error) return bad(/relation|schema cache|does not exist/i.test(error.message || "") ? "Chưa chạy SQL của Round 695/697." : error.message, 500);
  let rows = await withReleases(data);
  const text = (q.get("q") || "").trim().toLowerCase();
  if (text) rows = rows.filter((r) => `${r.answers?.song_title || ""} ${r.answers?.performer || ""} ${r.release?.did || ""}`.toLowerCase().includes(text));
  return NextResponse.json({ rows }, { headers: noStore });
}

// Round 836 — per-track credits / lyrics / preview time from the form (only the non-empty ones)
const trackExtra = (t) => {
  const o = {};
  for (const k of ["composer", "lyricist", "producer", "mixer"]) { const v = String(t[k] || "").trim(); if (v) o[k] = v.slice(0, 200); }
  const ly = String(t.lyrics || "").trim(); if (ly) o.lyrics = ly.slice(0, 20000);
  const pt = String(t.preview_time || "").trim(); if (pt) o.preview_time = pt.slice(0, 40);
  return o;
};
const EXTRA_KEYS = ["composer", "lyricist", "producer", "mixer", "lyrics", "preview_time"];

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await caller(request);
  if (!me) return bad("Not authorized.", 403);
  let b = null; try { b = await request.json(); } catch { /* below */ }
  const id = String(b?.id || "");
  if (!UUID.test(id) || !["confirm", "reject", "reopen", "preview"].includes(b?.action)) return bad("Bad request.");
  const { data: row } = await supabaseAdmin.from("release_info_forms").select("*").eq("id", id).maybeSingle();
  if (!row) return bad("Not found.", 404);
  const now = new Date().toISOString();
  if (b.action === "reopen") {
    await supabaseAdmin.from("release_info_forms").update({ status: "submitted", confirmed_at: null, confirmed_by_name: null, updated_at: now }).eq("id", id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (b.action === "reject") {
    await supabaseAdmin.from("release_info_forms").update({ status: "rejected", confirmed_at: now, confirmed_by_name: me.name || null, updated_at: now }).eq("id", id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  // confirm: fill EMPTY release fields only. Round 778: the same plan is shown by action "preview" (nothing written) so AR sees what will be filled before confirming.
  const a = row.answers || {};
  let relRes = await supabaseAdmin.from("releases").select("id, genre, release_date, release_time, publishing_composer, credit_producer, credit_mixer, credit_lyricist, canva_status, label, single_album_ep, feature_artist").eq("id", row.release_id).maybeSingle();   // Round 881: + feature_artist. Round 803 (+ Round 808: canva_status = MV type): credit_lyricist (falls back when the SQL has not run)
  if (relRes.error) relRes = await supabaseAdmin.from("releases").select("id, genre, release_date, release_time, publishing_composer, credit_producer, credit_mixer, label, single_album_ep").eq("id", row.release_id).maybeSingle();
  const rel = relRes.data;
  if (rel) {   // Round 836 — optional columns (sql/pending/add-round836-lyrics-preview-columns.sql); missing = skipped
    const ex = await supabaseAdmin.from("releases").select("lyrics_text, preview_time").eq("id", rel.id).maybeSingle();
    if (!ex.error && ex.data) { rel.lyrics_text = ex.data.lyrics_text; rel.preview_time = ex.data.preview_time; rel._hasLy = true; }
  }
  const empty = (v) => v == null || String(v).trim() === "";
  const upd = {}; const filled = []; const items = [];   // items: { key, label, form, current, fill }
  const note = [];
  if (rel) {
    const want = async (key, label, formVal, cur, resolve) => {
      if (empty(formVal)) return;
      if (!empty(cur)) { items.push({ key, label, form: String(formVal), current: String(cur), fill: false }); return; }
      let val = formVal; if (resolve) { try { val = await resolve(formVal); } catch (e) { /* keep typed */ } }
      upd[key] = val; filled.push(key); items.push({ key, label, form: String(val), current: "", fill: true });
    };
    await want("genre", "Thể loại (genre)", a.genres?.[0], rel.genre);
    await want("release_date", "Ngày phát hành", a.release_date, rel.release_date);
    await want("release_time", "Giờ phát hành", a.release_time, rel.release_time);
    // the label as the Labels list spells it (a typed "ABC" finds "HĐ - ABC"); free text like "Independent" is kept as typed
    await want("label", "Label", a.label, rel.label, async (v) => { const ex = await findExistingLabel(supabaseAdmin, v); return ex?.label_name || v; });
    await want("publishing_composer", "Nhạc sĩ sáng tác (publishing composer)", a.composer, rel.publishing_composer);
    await want("credit_producer", "Producer", a.producer, rel.credit_producer);   // Round 783 — were never copied to the product page
    await want("credit_mixer", "Mixer", a.mixer, rel.credit_mixer);
    if ("credit_lyricist" in rel) await want("credit_lyricist", "Lyricist (lời)", a.lyricist, rel.credit_lyricist);   // Round 803
    if (rel._hasLy) {   // Round 836
      await want("preview_time", "Preview time (TikTok)", a.preview_time, rel.preview_time);
      const lyTxt = String(a.lyrics || "").trim();
      if (lyTxt && !(a.tracks || []).length) await want("lyrics_text", "Lyrics", lyTxt.slice(0, 20000), rel.lyrics_text);
    }
    if ("feature_artist" in rel) await want("feature_artist", "Feature artist", String(a.featuring || "").trim(), rel.feature_artist);   // Round 881 — the form's featuring was never copied to the product
    if ("canva_status" in rel) await want("canva_status", "Loại MV (MV type)", a.mv_type, rel.canva_status);   // Round 808 — the product page / Pre-release picker field
  }
  // Round 709 — EP / Album: the tracklist the artist typed goes into the product's tracks (release_tracks). Never overwrites: no tracks yet -> add them;
  // tracks already there -> only fill an EMPTY main / feature artist on a track with the same name; tracks that do not match are left alone.
  const formTracks = (Array.isArray(a.tracks) ? a.tracks : []).map((t) => (typeof t === "string" ? { title: t } : t || {})).filter((t) => String(t.title || "").trim());
  let trackPlan = null;   // { mode: "insert", rows } | { mode: "fill", fills: [{id, name, u}], miss }
  if (rel && (a.release_type === "EP" || a.release_type === "Album") && formTracks.length) {
    if (!rel.single_album_ep || rel.single_album_ep === "Single") note.push(`tracklist not copied (product is set as ${rel.single_album_ep || "empty"}, form says ${a.release_type})`);
    else {
      let { data: have, error: terr } = await supabaseAdmin.from("release_tracks").select("id, track_name, main_artist, feature_artist, sort_order, " + EXTRA_KEYS.join(", ")).eq("release_id", rel.id).order("sort_order");
      if (terr) ({ data: have, error: terr } = await supabaseAdmin.from("release_tracks").select("id, track_name, main_artist, feature_artist, sort_order").eq("release_id", rel.id).order("sort_order"));
      if (terr) note.push("tracks not written: " + terr.message);
      else if (!have || !have.length) {
        const rows = formTracks.slice(0, 40).map((t, i) => ({ release_id: rel.id, sort_order: i + 1, track_name: String(t.title).trim().slice(0, 200), main_artist: String(t.performer || "").trim() || null, feature_artist: String(t.featuring || "").trim() || null, ...trackExtra(t) }));
        trackPlan = { mode: "insert", rows };
        items.push({ key: "tracks", label: `Tracklist (${a.release_type})`, form: rows.map((r, i) => `${i + 1}. ${r.track_name}`).join(" · "), current: "", fill: true });
      } else {
        const norm = (x) => String(x || "").trim().toLowerCase();
        const fills = []; let miss = 0;
        for (const t of formTracks) {
          const m = have.find((h) => norm(h.track_name) === norm(t.title));
          if (!m) { miss += 1; continue; }
          const u = {};
          if (empty(m.main_artist) && String(t.performer || "").trim()) u.main_artist = String(t.performer).trim();
          if (empty(m.feature_artist) && String(t.featuring || "").trim()) u.feature_artist = String(t.featuring).trim();
          const ex = trackExtra(t);
          for (const k of EXTRA_KEYS) if (k in m && empty(m[k]) && ex[k]) u[k] = ex[k];
          if (Object.keys(u).length) fills.push({ id: m.id, name: m.track_name, u });
        }
        trackPlan = { mode: "fill", fills, miss };
        fills.forEach((f) => items.push({ key: "track:" + f.id, label: `Track “${f.name}”`, form: Object.entries(f.u).map(([k, v]) => `${k === "main_artist" ? "main" : k === "feature_artist" ? "feature" : k}: ${String(v).slice(0, 60)}`).join(" · "), current: "", fill: true }));
        if (miss) note.push(`${miss} track name(s) not found on the product, left alone`);
      }
    }
  }
  if (b.action === "preview") return NextResponse.json({ ok: true, items, note, product: rel ? { id: rel.id } : null }, { headers: noStore });
  if (Object.keys(upd).length) {
    const { error } = await supabaseAdmin.from("releases").update(upd).eq("id", rel.id);
    if (error) return bad("Không ghi được vào sản phẩm: " + error.message, 500);
  }
  if (trackPlan?.mode === "insert") {
    let { error: ierr } = await supabaseAdmin.from("release_tracks").insert(trackPlan.rows);
    if (ierr) { const plain = trackPlan.rows.map((r) => { const c = { ...r }; EXTRA_KEYS.forEach((k) => delete c[k]); return c; }); ({ error: ierr } = await supabaseAdmin.from("release_tracks").insert(plain)); }
    if (ierr) note.push("tracks not written: " + ierr.message); else filled.push(`${trackPlan.rows.length} tracks`);
  } else if (trackPlan?.mode === "fill") {
    let n = 0;
    for (const f of trackPlan.fills) { const { error: uerr } = await supabaseAdmin.from("release_tracks").update(f.u).eq("id", f.id); if (!uerr) n += 1; }
    if (n) filled.push(`artists on ${n} track(s)`);
  }
  await supabaseAdmin.from("release_info_forms").update({ status: "confirmed", confirmed_at: now, confirmed_by_name: me.name || null, updated_at: now }).eq("id", id);
  return NextResponse.json({ ok: true, filled, note }, { headers: noStore });
}
