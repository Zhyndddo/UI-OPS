// Round 832 — dev only: pull LabelMaster's top-products stream report for a year into release_lbm_streams (used by /year-end).
//   POST { action:"start", year }                     -> { keys: { Stream, Short }, from, to }
//   POST { action:"poll",  year, keys }               -> { ready, states, preview? }   preview = matched rows (nothing written)
//   POST { action:"save",  year, keys }               -> { saved }                      re-reads the finished jobs and upserts the matched rows
// Uses the caller's own LabelMaster connection (same as the product page card); nothing on LabelMaster is changed and no release row is touched.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { withLbm } from "../../../lib/lbmService";
import { CONTENT_TYPES, startTopProducts, readTopProducts, matchToReleases } from "../../../lib/lbmTopProducts";
import { logLbm } from "../../../lib/lbmLog";

export const maxDuration = 45;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s, headers: noStore });
const KEY = /^[A-Za-z0-9_-]{4,64}$/;

async function loadReleases(year) {
  const out = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabaseAdmin.from("releases").select("id, did, title, main_artist, upc, release_date, lbm_product_id").gte("release_date", `${year}-01-01`).lte("release_date", `${year}-12-31`).range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}
const range = (year) => ({ from: `${year}-01-01`, to: (() => { const t = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }); return t.startsWith(String(year)) ? t : `${year}-12-31`; })() });

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || me.role !== "dev") return bad("Not authorized.", 403);
  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const year = Number(b.year);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("Năm không hợp lệ.");
  const { from, to } = range(year);
  try {
    if (b.action === "start") {
      const keys = await withLbm(supabaseAdmin, me.id, async (tool) => {
        const k = {}; for (const ct of CONTENT_TYPES) k[ct] = await startTopProducts(tool, { contentType: ct, fromDate: from, toDate: to });
        return k;
      });
      await logLbm(supabaseAdmin, { actor: me.id, action: "stream_report", ok: true });
      // Round 833 — remember the job (best effort: a missing table just means no resume)
      let jobId = null;
      try { const { data: j } = await supabaseAdmin.from("lbm_stream_jobs").insert({ year, keys, started_by: me.id }).select("id").single(); jobId = j?.id || null; } catch { /* table not created yet */ }
      return NextResponse.json({ keys, from, to, jobId }, { headers: noStore });
    }
    if (b.action === "latest") {
      let job = null;
      try { const { data } = await supabaseAdmin.from("lbm_stream_jobs").select("id, keys, started_at, saved_at").eq("year", year).order("started_at", { ascending: false }).limit(1).maybeSingle(); job = data || null; } catch { job = null; }
      let lastSaved = null;
      try { const { data } = await supabaseAdmin.from("release_lbm_streams").select("fetched_at").eq("year", year).order("fetched_at", { ascending: false }).limit(1).maybeSingle(); lastSaved = data?.fetched_at || null; } catch { lastSaved = null; }
      return NextResponse.json({ job, lastSaved }, { headers: noStore });
    }
    if (b.action === "poll" || b.action === "save") {
      const keys = b.keys || {};
      if (!CONTENT_TYPES.every((ct) => KEY.test(String(keys[ct] || "")))) return bad("Thiếu mã công việc báo cáo.");
      const res = await withLbm(supabaseAdmin, me.id, async (tool) => { const o = {}; for (const ct of CONTENT_TYPES) o[ct] = await readTopProducts(tool, keys[ct]); return o; });
      const states = Object.fromEntries(CONTENT_TYPES.map((ct) => [ct, res[ct].state]));
      const failed = CONTENT_TYPES.find((ct) => res[ct].state === "Failed");
      if (failed) return bad(`LabelMaster báo lỗi báo cáo ${failed}: ${res[failed].error || "không rõ"}`, 502);
      const ready = CONTENT_TYPES.every((ct) => res[ct].state === "Completed");
      if (!ready) return NextResponse.json({ ready: false, states }, { headers: noStore });
      const releases = await loadReleases(year);
      const preview = {};
      for (const ct of CONTENT_TYPES) { const m = matchToReleases(res[ct].rows, releases); preview[ct] = { total: res[ct].rows.length, matched: m.matched, unmatched: m.unmatched.slice(0, 40), unmatchedCount: m.unmatched.length }; }
      if (b.action === "poll") return NextResponse.json({ ready: true, states, preview }, { headers: noStore });
      const upserts = [];
      for (const ct of CONTENT_TYPES) for (const x of preview[ct].matched) upserts.push({ release_id: x.release.id, year, content_type: ct, streams: x.streams, premium_streams: x.premium, rank: x.rank, lbm_product_id: x.productId, fetched_at: new Date().toISOString() });
      if (upserts.length) {
        const { error } = await supabaseAdmin.from("release_lbm_streams").upsert(upserts, { onConflict: "release_id,year,content_type" });
        if (error) return bad(/relation|does not exist|schema cache/i.test(error.message || "") ? "Chưa chạy add-round832-release-lbm-streams.sql trong Supabase." : error.message, 500);
      }
      await logLbm(supabaseAdmin, { actor: me.id, action: "stream_report_save", ok: true });
      try { await supabaseAdmin.from("lbm_stream_jobs").update({ saved_at: new Date().toISOString() }).eq("year", year).is("saved_at", null); } catch { /* optional */ }
      return NextResponse.json({ saved: upserts.length }, { headers: noStore });
    }
    return bad("Unknown action.");
  } catch (e) {
    const code = e.code === "auth_expired" || e.code === "not_connected" ? 401 : 502;
    return bad(e.code === "not_connected" ? "Bạn chưa kết nối LabelMaster (mở một sản phẩm, tab URL, thẻ LabelMaster)." : e.message || "Lỗi LabelMaster.", code);
  }
}
