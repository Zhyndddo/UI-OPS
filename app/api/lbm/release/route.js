// Round 797 — release ↔ LabelMaster product (READ-ONLY on LBM; only writes our own release row).
//   GET  ?release_id=<id>                      -> { connected, linked, product? (live), cached? }
//   POST { action:"search", release_id }       -> { exact, items[] }       candidates on LBM (by UPC, else title)
//   POST { action:"preview", release_id }      -> { draft, resolved? }    what WOULD be created on LBM (nothing is written); resolved = read-only lookups when the person is connected
//   POST { action:"create", release_id, auto? }  -> WRITES a DRAFT product on LBM as this person (artists, draft, metadata, smartlink, notes). auto = from Send Upload: skips quietly when not connected
//   POST { action:"link", release_id, product_id } / { action:"unlink", release_id }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { withLbm } from "../../../../lib/lbmService";
import { loadConn, isConnected } from "../../../../lib/lbmService";
import { findCandidates, readProduct, productUrl } from "../../../../lib/lbmProduct";
import { buildDraft, resolveDraft } from "../../../../lib/lbmDraft";
import { createOnLbm } from "../../../../lib/lbmCreateRun";
import { logLbm } from "../../../../lib/lbmLog";   // Round 831 — who used LabelMaster (our own log)

export const maxDuration = 45;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));
const COLS = "id, did, title, main_artist, upc, link_lbm, smartlink, lbm_product_id, lbm_status, lbm_deliveries, lbm_checked_at";
const fail = (e) => NextResponse.json({ error: e.message || "Lỗi LabelMaster.", code: e.code || "" }, { status: e.code === "auth_expired" || e.code === "not_connected" ? 401 : 502, headers: noStore });

async function ctx(request, releaseId) {
  if (!supabaseAdmin) return { res: NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore }) };
  const me = await getCallerProfile(request);
  if (!me) return { res: NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore }) };
  if (!isUuid(releaseId)) return { res: NextResponse.json({ error: "Bad release id." }, { status: 400, headers: noStore }) };
  const { data: rel } = await supabaseAdmin.from("releases").select(COLS).eq("id", releaseId).maybeSingle();
  if (!rel) return { res: NextResponse.json({ error: "Release not found." }, { status: 404, headers: noStore }) };
  return { me, rel };
}
const tracksOf = async (rid) => { try { const { data } = await supabaseAdmin.from("release_tracks").select("*").eq("release_id", rid).order("sort_order"); return data || []; } catch { return []; } };   // Round 802 — EP / Album tracklist
const cachedOf = (rel) => (rel.lbm_product_id ? { product_id: rel.lbm_product_id, url: rel.link_lbm || productUrl(rel.lbm_product_id), status: rel.lbm_status || "", deliveries: rel.lbm_deliveries || null, checked_at: rel.lbm_checked_at } : null);

export async function GET(request) {
  const c = await ctx(request, new URL(request.url).searchParams.get("release_id"));
  if (c.res) return c.res;
  const conn = await loadConn(supabaseAdmin, c.me.id);
  const connected = isConnected(conn);
  const base = { connected, configured: !!process.env.LBM_TOKEN_KEY, linked: !!c.rel.lbm_product_id, cached: cachedOf(c.rel) };
  if (!connected || !c.rel.lbm_product_id) return NextResponse.json(base, { headers: noStore });
  try {
    const product = await withLbm(supabaseAdmin, c.me.id, (tool) => readProduct(tool, c.rel.lbm_product_id));
    await supabaseAdmin.from("releases").update({ lbm_status: product.status, lbm_deliveries: { total: product.deliveries.total, done: product.deliveries.done, failed: product.deliveries.failed, running: product.deliveries.running }, lbm_checked_at: new Date().toISOString() }).eq("id", c.rel.id);
    return NextResponse.json({ ...base, product }, { headers: noStore });
  } catch (e) {
    if (e.code === "auth_expired" || e.code === "not_connected") return NextResponse.json({ ...base, connected: false, expired: true }, { headers: noStore });
    return NextResponse.json({ ...base, error: e.message || "Không đọc được LabelMaster." }, { headers: noStore });
  }
}

export async function POST(request) {
  const b = await request.json().catch(() => ({}));
  const c = await ctx(request, b.release_id);
  if (c.res) return c.res;
  try {
    if (b.action === "search") {
      const r = await withLbm(supabaseAdmin, c.me.id, (tool) => findCandidates(tool, c.rel));
      return NextResponse.json(r, { headers: noStore });
    }
    if (b.action === "preview") {
      const { data: full } = await supabaseAdmin.from("releases").select("*").eq("id", c.rel.id).maybeSingle();
      const { data: inf } = await supabaseAdmin.from("release_info_forms").select("answers, status").eq("release_id", c.rel.id).in("status", ["submitted", "confirmed"]).maybeSingle();
      const draft = buildDraft(full || c.rel, inf?.answers || null, await tracksOf(c.rel.id));
      let resolved = null;
      const conn = await loadConn(supabaseAdmin, c.me.id);
      if (isConnected(conn)) {
        try { resolved = await withLbm(supabaseAdmin, c.me.id, (tool) => resolveDraft(tool, draft)); }
        catch (e) { resolved = { problems: [e.code === "auth_expired" ? "Phiên đăng nhập LabelMaster đã hết hạn — kết nối lại để kiểm tra label / artist trên LBM." : `Không kiểm tra được trên LBM: ${e.message}`], label: null, genres: [], artists: [] }; }
      }
      return NextResponse.json({ draft, resolved, hasInfoForm: !!inf }, { headers: noStore });
    }
    if (b.action === "create") {
      const conn = await loadConn(supabaseAdmin, c.me.id);
      if (!isConnected(conn)) return NextResponse.json(b.auto ? { skipped: "not_connected" } : { error: "Bạn chưa kết nối LabelMaster." }, { status: b.auto ? 200 : 401, headers: noStore });
      if (c.rel.lbm_product_id) return NextResponse.json(b.auto ? { skipped: "already_linked" } : { error: "Sản phẩm này đã liên kết với LBM." }, { status: b.auto ? 200 : 400, headers: noStore });
      const { data: full } = await supabaseAdmin.from("releases").select("*").eq("id", c.rel.id).maybeSingle();
      const { data: inf } = await supabaseAdmin.from("release_info_forms").select("answers, status").eq("release_id", c.rel.id).in("status", ["submitted", "confirmed"]).maybeSingle();
      const draft = buildDraft(full || c.rel, inf?.answers || null, await tracksOf(c.rel.id));
      if (!draft.ready) return NextResponse.json(b.auto ? { skipped: "not_ready", reasons: draft.errors } : { error: "Chưa đủ dữ liệu để tạo: " + draft.errors.join(" · ") }, { status: b.auto ? 200 : 400, headers: noStore });
      // claim the release so a double click / second tab cannot create two products
      const { data: claim } = await supabaseAdmin.from("releases").update({ lbm_status: "creating", lbm_checked_at: new Date().toISOString() }).eq("id", c.rel.id).is("lbm_product_id", null).or(`lbm_status.is.null,lbm_status.neq.creating,lbm_checked_at.lt.${new Date(Date.now() - 10 * 60 * 1000).toISOString()}`).select("id");
      if (!claim?.length) return NextResponse.json(b.auto ? { skipped: "busy" } : { error: "Đang tạo trên LBM — thử lại sau ít phút." }, { status: b.auto ? 200 : 409, headers: noStore });
      let madeId = null;
      try {
        const out = await withLbm(supabaseAdmin, c.me.id, async (tool) => {
          const resolved = await resolveDraft(tool, draft);
          if (!resolved.label) { const e = new Error(resolved.problems.join(" ") || "Label chưa có trên LBM."); e.code = "not_ready"; throw e; }
          return createOnLbm(tool, draft, resolved, async (pid) => {
            madeId = pid;
            const patch = { lbm_product_id: pid, lbm_status: "Draft", lbm_checked_at: new Date().toISOString() };
            if (!String(c.rel.link_lbm || "").trim()) patch.link_lbm = productUrl(pid);
            await supabaseAdmin.from("releases").update(patch).eq("id", c.rel.id);
          });
        });
        try { await supabaseAdmin.from("audit_log").insert({ actor: c.me.id, action: "create", entity: "release", entity_id: c.rel.id, field: "lbm_product_id", before_val: null, after_val: String(out.productId) }); } catch { /* best effort */ }
        await logLbm(supabaseAdmin, { actor: c.me.id, releaseId: c.rel.id, productId: out.productId, action: "create", ok: true });
        const release_patch = { lbm_product_id: out.productId, lbm_status: "Draft", link_lbm: String(c.rel.link_lbm || "").trim() ? c.rel.link_lbm : productUrl(out.productId) };   // Round 801 — the page updates itself with this (no refresh)
        return NextResponse.json({ ok: true, ...out, release_patch, warnings: draft.warnings }, { headers: noStore });
      } catch (e) {
        if (!madeId) await supabaseAdmin.from("releases").update({ lbm_status: null }).eq("id", c.rel.id).eq("lbm_status", "creating");
        if (e.code !== "not_ready") await logLbm(supabaseAdmin, { actor: c.me.id, releaseId: c.rel.id, productId: e.productId || madeId, action: "create", ok: false });
        if (e.code === "not_ready") return NextResponse.json(b.auto ? { skipped: "not_ready", reasons: [e.message] } : { error: e.message }, { status: b.auto ? 200 : 400, headers: noStore });
        return NextResponse.json({ error: e.message || "Tạo trên LBM không thành công.", productId: e.productId || madeId || null, partial: !!(e.productId || madeId) }, { status: e.code === "auth_expired" ? 401 : 502, headers: noStore });
      }
    }
    if (b.action === "link") {
      const pid = Number(b.product_id);
      if (!Number.isInteger(pid) || pid <= 0) return NextResponse.json({ error: "Bad product id." }, { status: 400, headers: noStore });
      const p = await withLbm(supabaseAdmin, c.me.id, (tool) => readProduct(tool, pid));   // proves the person can open it on LBM
      const patch = { lbm_product_id: pid, lbm_status: p.status, lbm_deliveries: { total: p.deliveries.total, done: p.deliveries.done, failed: p.deliveries.failed, running: p.deliveries.running }, lbm_checked_at: new Date().toISOString() };
      if (!String(c.rel.link_lbm || "").trim()) patch.link_lbm = productUrl(pid);
      if (!String(c.rel.smartlink || "").trim() && p.smartlink) patch.smartlink = p.smartlink;
      const { error } = await supabaseAdmin.from("releases").update(patch).eq("id", c.rel.id);
      if (error) return NextResponse.json({ error: "Không lưu được liên kết." }, { status: 500, headers: noStore });
      try { await supabaseAdmin.from("audit_log").insert({ actor: c.me.id, action: "update", entity: "release", entity_id: c.rel.id, field: "lbm_product_id", before_val: c.rel.lbm_product_id ? String(c.rel.lbm_product_id) : null, after_val: String(pid) }); } catch { /* best effort */ }
      await logLbm(supabaseAdmin, { actor: c.me.id, releaseId: c.rel.id, productId: pid, action: "link", ok: true });
      return NextResponse.json({ ok: true, release_patch: { lbm_product_id: pid, ...(patch.link_lbm ? { link_lbm: patch.link_lbm } : {}) } }, { headers: noStore });
    }
    if (b.action === "unlink") {
      await supabaseAdmin.from("releases").update({ lbm_product_id: null, lbm_status: null, lbm_deliveries: null, lbm_checked_at: null }).eq("id", c.rel.id);
      try { await supabaseAdmin.from("audit_log").insert({ actor: c.me.id, action: "update", entity: "release", entity_id: c.rel.id, field: "lbm_product_id", before_val: c.rel.lbm_product_id ? String(c.rel.lbm_product_id) : null, after_val: null }); } catch { /* best effort */ }
      await logLbm(supabaseAdmin, { actor: c.me.id, releaseId: c.rel.id, productId: c.rel.lbm_product_id, action: "unlink", ok: true });
      return NextResponse.json({ ok: true }, { headers: noStore });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  } catch (e) { return fail(e); }
}
