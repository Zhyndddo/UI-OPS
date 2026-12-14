// Round 807 — dev-only helper for the automatic catalog on /full-catalog: status, choose whose LabelMaster connection the cron uses, a no-write test, run now.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { loadConn, isConnected } from "../../../lib/lbmService";
import { loadState, runLbmCatalog, testLbmCatalog, REPORT_ID } from "../../../lib/lbmCatalogIngest";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || me.role !== "dev") return bad("Not authorized.", 403);
  let b;
  try { b = await request.json(); } catch { return bad("Bad request."); }
  try {
    const st = await loadState(supabaseAdmin);
    if (b.action === "status") {
      let who = null;
      if (st.service_profile_id) { const { data } = await supabaseAdmin.from("profiles").select("name, email").eq("id", st.service_profile_id).maybeSingle(); who = data?.name || data?.email || "?"; }
      const mine = isConnected(await loadConn(supabaseAdmin, me.id));
      return NextResponse.json({ reportId: REPORT_ID, who, mineConnected: mine, isMine: st.service_profile_id === me.id, state: { stage: st.stage, day: st.day, completed_date: st.completed_date, byte_offset: st.byte_offset, total_bytes: st.total_bytes, rows_ok: st.rows_ok, added: st.added, updated: st.updated, unchanged: st.unchanged, expected: st.expected, attempts: st.attempts, last_error: st.last_error, started_at: st.started_at, finished_at: st.finished_at } });
    }
    if (b.action === "use_mine") {
      if (!isConnected(await loadConn(supabaseAdmin, me.id))) return bad("Bạn chưa kết nối LabelMaster — kết nối ở thẻ LabelMaster trong một release trước.");
      const { error } = await supabaseAdmin.from("lbm_catalog_run").upsert({ id: 1, service_profile_id: me.id, updated_at: new Date().toISOString() }, { onConflict: "id" });
      if (error) return bad(/relation|does not exist|schema cache/i.test(error.message) ? "Chưa chạy add-round807-lbm-catalog-auto.sql trong Supabase." : error.message, 500);
      return NextResponse.json({ ok: true });
    }
    const pid = st.service_profile_id || me.id;
    if (b.action === "test") return NextResponse.json(await testLbmCatalog(supabaseAdmin, pid));
    if (b.action === "run") return NextResponse.json(await runLbmCatalog(supabaseAdmin, { force: !!b.force }));
    return bad("Unknown action.");
  } catch (e) {
    return bad(e.message || "Lỗi.", e.code === "not_connected" || e.code === "auth_expired" ? 409 : 500);
  }
}
