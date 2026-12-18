// Round 633 — AR side of the rights declarations (signed-in AR / admin / dev only).
//   GET  ?link=<releaseId>        -> the public form link for that release
//   GET  ?list=pending|confirmed|all
//   GET  ?search=<text>           -> releases to attach a declaration to
//   GET  ?similar=<declId>        -> products that look like the declaration's song (Round 767)
//   POST { action: "create_release", id, title, main_artist, release_date, label, single_album_ep } -> new product (Round 767)
//   POST { action: "confirm", id, release_id } -> writes the declaration on the release (detail page + Copyright checklist, empty fields only)
//   POST { action: "reject" | "reopen", id }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { makeRightsToken } from "../../../../lib/rightsToken";
import { RIGHTS } from "../../../../lib/rightsForm";
import { rightsMailer } from "../../../../lib/mailer";
import { sign } from "../../../../lib/rightsOtp";
import { buildRightsMailDraft, buildRightsMailCurrent, notifyEmails } from "../../../../lib/rightsEmail";
import { makeHolderLink, sendHolderMail, siteOrigin } from "../../../../lib/rightsHolder";
import { textKey, artistKeyOf, maskEmail } from "../../../../lib/rightsKey";
import { logRights, setRightsTicketStatus } from "../../../../lib/rightsLog";
import { callDrive, resolveReleasePath, createReleaseFolder, moveInboxToRelease } from "../../../../lib/releaseDriveFolder";
import { labelKey, labelSearchText } from "../../../../lib/labelName";
import { infoFileName } from "../../../../lib/releaseInfoDocs";
import { saveInfoDocs, ensureInfoDocs } from "../../../../lib/releaseInfoDocsSave";
import { rightsRejectedSplit, infoRejectedSplit } from "../../../../lib/rejectArchive";
import { heldReleaseIds, dropHeld } from "../../../../lib/heldReleases";
import { altEmailsFor, altEmailList, ALT_EMAIL_RE } from "../../../../lib/rightsAltEmail";

export const maxDuration = 60;   // Round 844 — the confirm's Drive copies need more than 30 s when Drive is slow
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}

// Round 803 — read a release with the extra credit_lyricist column; if the SQL (add-round800-release-lyricist.sql) has not run yet, fall back to the old column list
async function relWithLyricist(id, base) {
  let r = await supabaseAdmin.from("releases").select(base + ", credit_lyricist").eq("id", id).maybeSingle();
  if (r.error) r = await supabaseAdmin.from("releases").select(base).eq("id", id).maybeSingle();
  return r;
}

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  const q = new URL(request.url).searchParams;
  if (q.get("link")) {
    const t = makeRightsToken(q.get("link"));
    if (!t) return NextResponse.json({ error: "Could not make a link (bad release id or no secret configured)." }, { status: 400, headers: noStore });
    if (q.get("kind") === "phaisinh") return NextResponse.json({ url: `${new URL(request.url).origin}/newphaisinh/${t}` }, { headers: noStore });   // Round 757
    return NextResponse.json({ url: `${new URL(request.url).origin}/newproject/${t}` }, { headers: noStore });   // Round 806 — /khai-bao is no longer linked anywhere (kept for the rights-only draft)
  }
  if (q.get("missing")) {   // Round 741 — products with NO live rights declaration + the artist form link (/newproject/<token>), for the dashboard export
    const from = /^\d{4}-\d{2}-\d{2}$/.test(q.get("from") || "") ? q.get("from") : "", to = /^\d{4}-\d{2}-\d{2}$/.test(q.get("to") || "") ? q.get("to") : "";
    const origin = new URL(request.url).origin;
    const { data: decl } = await supabaseAdmin.from("rights_declarations").select("release_id, status").in("status", ["pending", "confirmed"]).not("release_id", "is", null).limit(20000);
    const have = new Set((decl || []).map((d) => d.release_id));
    const out = [];
    for (let page = 0; page < 40; page++) {   // up to 20 000 releases, 500 at a time
      let rq = supabaseAdmin.from("releases").select("id, did, title, main_artist, label, release_date, single_album_ep").order("release_date", { ascending: false }).order("id").range(page * 500, page * 500 + 499);
      if (from) rq = rq.gte("release_date", from);
      if (to) rq = rq.lte("release_date", to);
      const { data: rs, error } = await rq;
      if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
      for (const r of rs || []) if (!have.has(r.id)) { const t = makeRightsToken(r.id); if (t) out.push({ did: r.did, title: r.title, artist: r.main_artist, label: r.label, release_date: r.release_date, type: r.single_album_ep, link: `${origin}/newproject/${t}` }); }
      if (!rs || rs.length < 500) break;
    }
    return NextResponse.json({ rows: out }, { headers: noStore });
  }
  if (q.get("search") != null) {
    const s = q.get("search").trim().replace(/[%,()]/g, " ").slice(0, 60);
    if (s.length < 2) return NextResponse.json({ releases: [] }, { headers: noStore });
    const { data } = await supabaseAdmin.from("releases").select("id, did, title, main_artist").or(`title.ilike.%${s}%,did.ilike.%${s}%,main_artist.ilike.%${s}%`).limit(15);
    return NextResponse.json({ releases: data || [] }, { headers: noStore });
  }
  if (q.get("forRelease") != null) {   // Round 778 — the ticket (declaration) of a product, for the "back to ticket" button on the release page
    const rid = String(q.get("forRelease") || "");
    if (!/^[0-9a-f-]{36}$/i.test(rid)) return NextResponse.json({ id: null }, { headers: noStore });
    const { data } = await supabaseAdmin.from("rights_declarations").select("id, status").eq("release_id", rid).in("status", ["confirmed", "pending"]).order("created_at", { ascending: false }).limit(1);
    return NextResponse.json({ id: data?.[0]?.id || null }, { headers: noStore });
  }
  if (q.get("similar") != null) {   // Round 767 — products that look like this declaration's song (shown in the confirm popup)
    const { data: dr } = await supabaseAdmin.from("rights_declarations").select("song_title, performer, info").eq("id", q.get("similar")).maybeSingle();
    if (!dr) return NextResponse.json({ releases: [] }, { headers: noStore });
    const clean = (x) => String(x || "").replace(/[%,()_\\]/g, " ").trim().slice(0, 60);
    const tt = clean(dr.song_title), first = clean(String(dr.performer || "").split(/[,&;]/)[0]);
    const cols = "id, did, title, main_artist, release_date, label, single_album_ep";
    const found = new Map();
    const add = (rs, score) => { for (const r of rs || []) if (!found.has(r.id)) found.set(r.id, { ...r, score }); };
    if (tt.length >= 2) {
      add((await supabaseAdmin.from("releases").select(cols).ilike("title", tt).limit(10)).data, 3);
      add((await supabaseAdmin.from("releases").select(cols).ilike("title", `%${tt}%`).limit(15)).data, 2);
      const words = tt.split(/\s+/).filter((w) => w.length >= 3).slice(0, 2).join("%");
      if (first.length >= 2 && words) add((await supabaseAdmin.from("releases").select(cols).ilike("main_artist", `%${first}%`).ilike("title", `%${words}%`).limit(10)).data, 1);
    }
    const norm = (x) => textKey(x || "");
    // Round 800 — case / accent / punctuation-insensitive: an ALL-CAPS or differently punctuated title still finds the product made earlier
    const tk = norm(dr.song_title);
    if (tk.length >= 2) {
      const wds = String(dr.song_title || "").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3).sort((a, b) => b.length - a.length).slice(0, 2);
      for (const w of wds) {
        const rs = (await supabaseAdmin.from("releases").select(cols).ilike("title", `%${clean(w)}%`).limit(60)).data || [];
        add(rs.filter((r) => { const k = norm(r.title); return k === tk || k.includes(tk) || tk.includes(k); }), 2);
      }
    }
    const out = [...found.values()].map((r) => ({ ...r, score: r.score + (norm(r.title) === norm(dr.song_title) ? 2 : 0) + (first && norm(r.main_artist).includes(norm(first)) ? 1 : 0) })).sort((a, b) => b.score - a.score).slice(0, 8);
    return NextResponse.json({ releases: out, draft: { title: dr.song_title || "", main_artist: dr.performer || "", label: dr.info?.label || "" } }, { headers: noStore });
  }
  if (q.get("labelsearch") != null) {   // Round 716 — AR matches the label typed on the form to a real label
    const s = labelSearchText(q.get("labelsearch")).replace(/[%,()]/g, " ").slice(0, 60);   // Round 725: ignore the "HĐ -" prefix
    if (s.length < 2) return NextResponse.json({ labels: [] }, { headers: noStore });
    const { data } = await supabaseAdmin.from("labels").select("label_name").ilike("label_name", `%${s}%`).order("label_name").limit(15);
    return NextResponse.json({ labels: (data || []).map((x) => x.label_name).filter(Boolean) }, { headers: noStore });
  }
  if (q.get("history")) {   // Round 645 — everything that ever happened to one song (log + every declaration version)
    const sk = q.get("history");
    const [lg, ds] = await Promise.all([
      supabaseAdmin.from("rights_declaration_log").select("*").eq("song_key", sk).order("created_at", { ascending: false }).limit(200),
      supabaseAdmin.from("rights_declarations").select("id, status, created_at, signer_name, contact_email, change_reason, replace_reason, replaced_by, pdf_url").eq("title_key", sk.split("|")[0]).eq("artist_key", sk.split("|")[1] ?? "").order("created_at", { ascending: false }),
    ]);
    return NextResponse.json({ log: lg.data || [], versions: (ds.data || []).map((r) => ({ ...r, contact_email: r.contact_email ? maskEmail(r.contact_email) : null })) }, { headers: noStore });
  }
  if (q.get("counts")) {   // Round 810 — numbers for the ticket tabs and the dashboard chips: still to do, rejected and waiting, archived (rejected, no action for 30 days)
    const heldIds = await heldReleaseIds(supabaseAdmin);   // Round 818 — products on hold are not counted
    const [pd, ip, rs, is, ps] = await Promise.all([
      supabaseAdmin.from("rights_declarations").select("id, release_id, verify_audit").eq("status", "pending").limit(5000),
      supabaseAdmin.from("release_info_forms").select("id, release_id").eq("status", "submitted").limit(5000),
      rightsRejectedSplit(supabaseAdmin).catch(() => ({ active: [], archived: [] })),
      infoRejectedSplit(supabaseAdmin).catch(() => ({ active: [], archived: [] })),
      supabaseAdmin.from("phai_sinh_submissions").select("id, status, created_at, handled_at, demo:payload->>_demo").in("status", ["new", "rejected"]).limit(5000),   // Round 820 — public Phái sinh forms
    ]);
    const psCut = Date.now() - 30 * 86400000, psRows = ps.error ? [] : (ps.data || []).filter((x) => x.demo !== "true");   // Round 854 — demo forms are not counted
    const phaiSinh = { pending: psRows.filter((x) => x.status === "new").length, rejected: psRows.filter((x) => x.status === "rejected" && new Date(x.handled_at || x.created_at).getTime() >= psCut).length, archived: psRows.filter((x) => x.status === "rejected" && new Date(x.handled_at || x.created_at).getTime() < psCut).length };
    // Round 830 — ONE "Sản phẩm mới" number: a product that has both a declaration and an info form counts once
    const keySet = (...lists) => new Set(lists.flat()).size;
    const pdRows = dropHeld((pd.data || []).filter((x) => !x.verify_audit?._demo), heldIds)   /* Round 858 — demo declarations are not counted */, ipRows = dropHeld(ip.data, heldIds);
    const merged = {
      pending: keySet(pdRows.map((x) => x.release_id || "d:" + x.id), ipRows.map((x) => x.release_id || "i:" + x.id)),
      rejected: keySet(rs.activeKeys || [], is.activeKeys || []),
      archived: keySet(rs.archivedKeys || [], is.archivedKeys || []),
    };
    let requests = null;   // Round 832 — public /newrequest inbox: how many are still "new" (null when the table does not exist yet)
    try { const rq = await supabaseAdmin.from("request_submissions").select("id", { count: "exact", head: true }).eq("status", "new"); if (!rq.error) requests = { pending: rq.count || 0 }; } catch { /* table missing */ }
    return NextResponse.json({ merged, phaiSinh, requests, rights: { pending: pdRows.length, rejected: rs.active.length, archived: rs.archived.length }, info: { pending: dropHeld(ip.data, heldIds).length, rejected: is.active.length, archived: is.archived.length } }, { headers: noStore });
  }
  const list = q.get("list") || "pending";
  const text = (q.get("q") || "").trim().replace(/[%,()]/g, " ").slice(0, 80);
  const focusOne = !!(q.get("id") && /^[0-9a-f-]{36}$/i.test(q.get("id")));
  const rejSplit = !focusOne && (list === "rejected" || list === "archived");   // Round 810 — "Rejected" = still waiting, "Archived" = rejected with no action for 30 days
  let query = supabaseAdmin.from("rights_declarations").select("*").order("created_at", { ascending: false }).limit(rejSplit ? 1000 : 200);
  if (focusOne) query = query.eq("id", q.get("id"));   // Round 773: deep link from the Friday notice
  else if (list !== "all") query = query.eq("status", list === "archived" ? "rejected" : list);
  if (text) {
    const tk = textKey(text);
    // Round 740 — a DID typed in the search also finds its declarations (via the release)
    let didIds = [];
    if (/[A-Za-z]{2,}-?\d|\d{4,}/.test(text)) {
      const { data: rl } = await supabaseAdmin.from("releases").select("id").ilike("did", `%${text}%`).limit(50);
      didIds = (rl || []).map((r) => r.id);
    }
    query = query.or(`song_title.ilike.%${text}%,performer.ilike.%${text}%${tk ? `,title_key.ilike.%${tk}%,artist_key.ilike.%${tk}%` : ""}${didIds.length ? `,release_id.in.(${didIds.join(",")})` : ""}`);
  }
  let { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
  { const wantDemo = q.get("demo") === "1"; data = (data || []).filter((r) => !!r.verify_audit?._demo === wantDemo); }   // Round 858 — /newprojectdemo declarations are hidden from the real inbox (?demo=1 shows only them)
  if (!focusOne) data = dropHeld(data, await heldReleaseIds(supabaseAdmin));   // Round 818 — a product on hold takes its declarations out of the list (a deep link by id still opens)
  if (rejSplit) { const sp = await rightsRejectedSplit(supabaseAdmin); const keep = new Set(list === "archived" ? sp.archived : sp.active); data = (data || []).filter((r) => keep.has(r.id)).slice(0, 200); }
  const ids = [...new Set((data || []).map((r) => r.release_id).filter(Boolean))];
  const { data: rels } = ids.length ? await supabaseAdmin.from("releases").select("id, did, title, main_artist, label, drive_link").in("id", ids) : { data: [] };
  const byId = Object.fromEntries((rels || []).map((r) => [r.id, r]));
  const alts = await altEmailsFor(supabaseAdmin, (data || []).map((r) => r.id)).catch(() => new Map());   // Round 811 — extra emails AR allowed
  const whoIds = [...new Set((data || []).map((r) => r.confirmed_by).filter(Boolean))];   // Round 844 — who pressed Confirm / Reject
  const { data: whoRows } = whoIds.length ? await supabaseAdmin.from("profiles").select("id, name").in("id", whoIds) : { data: [] };
  const whoName = Object.fromEntries((whoRows || []).map((p) => [p.id, p.name]));
  return NextResponse.json({ rows: (data || []).map((r) => ({ ...r, release: byId[r.release_id] || null, alt_emails: alts.get(r.id) || [], confirmed_by_name: r.confirmed_by ? whoName[r.confirmed_by] || null : null })) }, { headers: noStore });
}

const emptyEntry = () => ({ owner: "", validFrom: "", validTo: "", noTimeLimit: false, contract: "", note: "", fullyHeld: "" });

// Round 778 — the shapes the confirm writes onto the product, as functions so "undo confirm" can rebuild an OLDER declaration's version
const declOf = (row, at, byName) => ({

    declaration_id: row.id, confirmed_at: at, confirmed_by_name: byName || null,
    song_title: row.song_title, composer: row.composer, performer: row.performer, producer: row.producer, mixer: row.mixer,
    owned: row.owned, licensed: row.licensed, licensed_until: row.licensed_until || {}, proof: row.proof, platforms: row.platforms, platforms_note: row.platforms_note,
    term: row.term, term_note: row.term_note, signer_name: row.signer_name, holder_name: row.holder_name || null, signed_pdf_url: row.signed_pdf_url || null, signed_at: row.signed_at || null, holder_confirmed: row.sign_status === "signed" && row.holder_audit ? { name: row.holder_audit.typed_name || row.holder_name, at: row.signed_at, ip: row.holder_audit.ip || null } : null, submitted_at: row.created_at, pdf_url: row.pdf_url,
});
// Round 788 — also fills Owner + Contract (+ a start date for a fixed term) so the product's Copyright Checklist reads "fully declared" right after the confirm
function ownerOf(r, row) {
  const signer = String(row.signer_name || "").trim();
  if (row.owned?.[r.key]) {
    const who = r.key === "publishing" ? row.composer : r.key === "performing" ? row.performer : row.label;
    return String(who || signer || "").trim().slice(0, 200);
  }
  if (row.licensed?.[r.key]) return String(row.holder_name || signer || "").trim().slice(0, 200);
  return "";
}
function fillChecklist(base, row, day, iso) {   // fills EMPTY cells only (never overwrites what AR typed)
  const cl = base && typeof base === "object" ? JSON.parse(JSON.stringify(base)) : {};
  const today = iso || new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  for (const r of RIGHTS) {
    const e = { ...emptyEntry(), ...(cl[r.checklist] || {}) };
    if (row.owned?.[r.key] && !e.fullyHeld) e.fullyHeld = "yes";
    if (!String(e.owner || "").trim()) e.owner = ownerOf(r, row);
    const declared = !!(row.owned?.[r.key] || row.licensed?.[r.key]);
    if (declared && !String(e.contract || "").trim()) {
      const url = /^https?:\/\//i.test(row.proof || "") && row.licensed?.[r.key] ? row.proof : (row.signed_pdf_url || row.pdf_url || "");
      if (url) e.contract = url;
    }
    if (row.licensed?.[r.key]) {
      const until = row.licensed_until?.[r.key];
      if (until && !e.validTo && !e.noTimeLimit) { e.validTo = until; if (!e.validFrom) e.validFrom = today; }   // Thời hạn from the form -> checklist "valid to" (empty only)
      if (!e.note) e.note = `Được cấp phép bởi chủ sở hữu (khai báo form ${day})`;
    }
    if (row.term === "perpetual" && !e.validFrom && !e.validTo) e.noTimeLimit = true;
    cl[r.checklist] = e;
  }
  return cl;
}

// Round 844 — copies the declaration's PDFs + the two Word files into the product's Drive folder. Used by Confirm (after the DB side is done) and by the "Đồng bộ file vào thư mục product" button.
// Never throws; every failure ends up in drive.errors.
// Round 847 — the Drive script saves ONE file at a time (it holds a lock), so 4 files sent together queue up and the LAST one (the Metadata Word file) waited longer than the old 20-25 s and was cut.
// The four calls run together but may each wait up to 45 s (the route allows 60 s; the DB side is already done before this runs).
const DRIVE_WAIT = 45000;
async function syncProductFiles(db, row, relId, { inbox = null, force = false } = {}) {
  const drive = { pdf: false, infoPdf: false, docs: null, errors: [] };
  const idOf = (u) => { const m = String(u || "").match(/\/d\/([\w-]{15,})|[?&]id=([\w-]{15,})/); return m ? (m[1] || m[2]) : null; };
  try {
    const f = await createReleaseFolder(db, relId);   // refuses by itself without a release date
    const rp = await resolveReleasePath(db, relId);
    if (!rp.ok) {
      const why = rp.error || (f && f.error) || "not found";
      if (/cancel/i.test(why)) { drive.skipped = why; return drive; }   // Round 846 — a cancelled product gets no Drive folder: nothing to save, not an error
      drive.errors.push("folder: " + why);
    }
    const tasks = [];
    if (inbox) tasks.push(moveInboxToRelease(db, relId, inbox).then((mv) => { if (!mv?.ok) drive.errors.push("inbox: " + (mv?.error || "failed")); }).catch((e) => drive.errors.push("inbox: " + e.message)));   // Round 700
    if (rp.ok) {
      const pid = idOf(row.pdf_url), iid = idOf(row.info && row.info._pdf_url);   // Round 725 — the signed PDF + the info PDF also go into the product's Drive folder (copies; the rights-declarations copies stay)
      if (pid) tasks.push(callDrive({ action: "releaseCopyFile", ...rp.path, fileId: pid, fileName: `Khai bao ban quyen - ${row.song_title || "bai hat"}.pdf` }, DRIVE_WAIT).then((j) => { if (j?.ok) drive.pdf = j.url || true; else drive.errors.push("pdf: " + (j?.error || "failed")); }).catch((e) => drive.errors.push("pdf: " + e.message)));
      if (iid) { const { _inbox: _i, ...ans } = row.info; tasks.push(callDrive({ action: "releaseCopyFile", ...rp.path, fileId: iid, fileName: infoFileName(ans) + ".pdf" }, DRIVE_WAIT).then((j) => { if (j?.ok) drive.infoPdf = true; else drive.errors.push("info pdf: " + (j?.error || "failed")); }).catch((e) => drive.errors.push("info pdf: " + e.message))); }
      tasks.push(ensureInfoDocs(db, relId, { force, timeoutMs: DRIVE_WAIT }).then((dr) => { drive.docs = !!(dr && dr.ok); if (dr && !dr.ok && !dr.skipped) drive.errors.push("word: " + JSON.stringify(dr.errors || dr.error || "failed")); }).catch((e) => drive.errors.push("word: " + e.message)));   // Round 843
    }
    await Promise.all(tasks);
  } catch (e) { drive.errors.push(String(e.message || e).slice(0, 200)); }
  return drive;
}

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { return NextResponse.json({ error: "Bad request." }, { status: 400, headers: noStore }); }
  if (body.action === "fix_log_rows") {   // Round 741 — repair the "[object Object]" cells of the Drive log sheet (needs Apps Script v15)
    const RV = { master: "Bản ghi", performing: "Biểu diễn", publishing: "Tác giả" };
    const txt = (o, u) => Object.keys(RV).filter((k) => o && o[k]).map((k) => RV[k] + (u && u[k] ? ` (đến ${u[k]})` : "")).join(", ");
    const { data: rs } = await supabaseAdmin.from("rights_declarations").select("id, owned, licensed, licensed_until, proof").order("created_at", { ascending: false }).limit(500);
    // ONE Drive call for all rows (the first version called Drive once per declaration and timed out)
    const rows = (rs || []).map((r) => ({ id: r.id, owned: txt(r.owned, null), licensed: txt(r.licensed, r.licensed_until), proof: r.proof || "" }));
    let fixed = 0;
    try { const j = await callDrive({ action: "declLogFix", rows }, 25000); if (!j?.ok) return NextResponse.json({ error: j?.error || "Apps Script did not accept declLogFix — paste the latest drive-webhook-v15.gs and deploy a new version." }, { status: 502, headers: noStore }); fixed = j.fixed || 0; }
    catch (e) { return NextResponse.json({ error: "Drive: " + e.message }, { status: 502, headers: noStore }); }
    return NextResponse.json({ ok: true, fixed }, { headers: noStore });
  }
  if (body.action === "list_unsynced") {   // Round 845 — confirmed declarations whose Confirm died halfway: status confirmed but no "confirmed" / "confirmed_backfill" line in the log
    const { data: cf } = await supabaseAdmin.from("rights_declarations").select("id, song_title, performer, confirmed_at, confirmed_by, release_id, ticket_id").eq("status", "confirmed").not("release_id", "is", null).order("confirmed_at", { ascending: false }).limit(1000);
    const ids = (cf || []).map((r) => r.id), logged = new Set();
    for (let i = 0; i < ids.length; i += 150) {
      const { data: lg0 } = await supabaseAdmin.from("rights_declaration_log").select("declaration_id").in("declaration_id", ids.slice(i, i + 150)).in("action", ["confirmed", "confirmed_backfill"]);
      (lg0 || []).forEach((l) => logged.add(l.declaration_id));
    }
    const missing = (cf || []).filter((r) => !logged.has(r.id)).map((r) => ({ ...r, mode: "full" }));
    // Round 846 — repaired / confirmed ones whose LAST file sync failed (Drive timeout): retry only the files
    const lastFiles = new Map();
    for (let i = 0; i < ids.length; i += 150) {
      const { data: fl } = await supabaseAdmin.from("rights_declaration_log").select("declaration_id, action, created_at").in("declaration_id", ids.slice(i, i + 150)).in("action", ["confirm_files_ok", "confirm_files_failed"]).order("created_at", { ascending: false });
      for (const l of fl || []) if (!lastFiles.has(l.declaration_id)) lastFiles.set(l.declaration_id, l.action);
    }
    const missingIds = new Set(missing.map((r) => r.id));
    const retry = (cf || []).filter((r) => !missingIds.has(r.id) && lastFiles.get(r.id) === "confirm_files_failed").map((r) => ({ ...r, mode: "files" }));
    return NextResponse.json({ rows: [...missing, ...retry] }, { headers: noStore });
  }
  if (body.action === "backfill_keys") {   // Round 645 — give declarations made before this round their match keys
    const { data: rs } = await supabaseAdmin.from("rights_declarations").select("id, song_title, performer").is("title_key", null).limit(1000);
    let n = 0;
    for (const r of rs || []) { await supabaseAdmin.from("rights_declarations").update({ title_key: textKey(r.song_title), artist_key: artistKeyOf(r.performer) }).eq("id", r.id); n++; }
    return NextResponse.json({ ok: true, updated: n }, { headers: noStore });
  }
  const { data: row } = await supabaseAdmin.from("rights_declarations").select("*").eq("id", body.id).maybeSingle();
  if (!row) return NextResponse.json({ error: "Declaration not found." }, { status: 404, headers: noStore });
  if (row.verify_audit?._demo) return NextResponse.json({ error: "Đây là phiếu DEMO (trang /newprojectdemo) — không xử lý trong hộp thư thật." }, { status: 400, headers: noStore });

  const song_key = `${row.title_key ?? textKey(row.song_title)}|${row.artist_key ?? artistKeyOf(row.performer)}`;
  const lg = (action, extra = {}) => logRights(supabaseAdmin, { song_key, declaration_id: row.id, ticket_id: row.ticket_id, action, actor: me.name || me.id, ...extra });
  if (body.action === "resend_confirm") {   // Round 776 — AR re-sends the confirmation e-mail (current wording) with freshly drawn PDFs (made in the browser). test = send only to that address.
    const test = body.test ? String(body.test).trim().toLowerCase() : "";
    const toEmail = body.to_email ? String(body.to_email).trim().toLowerCase() : "";   // Round 840 — corrected address for a mistyped sender e-mail (real send, not a test)
    const okMail = (x) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(x);
    if (test && !okMail(test)) return NextResponse.json({ error: "Email nhận thử không hợp lệ." }, { status: 400, headers: noStore });
    const pdf = (b) => { const v = String(b || ""); if (!v) return null; if (v.length > 5.6 * 1024 * 1024) return "big"; return Buffer.from(v, "base64"); };
    const b1 = pdf(body.pdfBase64), b2 = pdf(body.infoPdfBase64);
    if (b1 === "big" || b2 === "big") return NextResponse.json({ error: "PDF quá lớn để gửi email." }, { status: 413, headers: noStore });
    if (!b1 && !b2) return NextResponse.json({ error: "Thiếu file PDF." }, { status: 400, headers: noStore });
    const mail = rightsMailer();
    if (!mail) return NextResponse.json({ error: "Email chưa được cấu hình (SMTP)." }, { status: 500, headers: noStore });
    let did = "";
    if (row.release_id) { const { data: rl } = await supabaseAdmin.from("releases").select("did").eq("id", row.release_id).maybeSingle(); did = rl?.did || ""; }
    const { subject, html } = buildRightsMailCurrent(row.verify_audit?.agreements?.form_lang, { d: row, replaced: false, reason: "", needsHolder: false, origin: siteOrigin(request) });
    const cc = notifyEmails().filter((x) => x.toLowerCase() !== String(row.contact_email || "").toLowerCase());
    if (toEmail && !okMail(toEmail)) return NextResponse.json({ error: "Email nhận không hợp lệ." }, { status: 400, headers: noStore });
    const to = test || toEmail || row.contact_email || cc.join(", ");
    if (!to) return NextResponse.json({ error: "Khai báo này chưa có email người gửi." }, { status: 400, headers: noStore });
    const slug = (s, n = 60) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, n).replace(/-+$/, "");
    const infoName = ["Thong-tin-phat-hanh", slug(did, 30), slug(row.song_title), slug(row.performer)].filter(Boolean).join("-") + ".pdf";
    try {
      await mail.transport.sendMail({
        from: mail.from, replyTo: cc.length ? cc.join(", ") : mail.replyTo, to, ...(!test && (toEmail || row.contact_email) && cc.length ? { cc: cc.join(", ") } : {}),
        subject: test ? `[GỬI THỬ] ${subject}` : subject, html,
        attachments: [...(b1 ? [{ filename: "Khai-bao-ban-quyen.pdf", content: b1, contentType: "application/pdf" }] : []), ...(b2 ? [{ filename: infoName, content: b2, contentType: "application/pdf" }] : [])],
      });
    } catch (e) { return NextResponse.json({ error: "Không gửi được: " + e.message }, { status: 500, headers: noStore }); }
    await lg(test ? "confirm_email_test" : "confirm_email_resent", { detail: { to, ...(test ? {} : { cc: cc.join(", ") }), ...(toEmail ? { corrected_address: true, stored_email: row.contact_email || null } : {}) } });
    return NextResponse.json({ ok: true, to }, { headers: noStore });
  }
  if (body.action === "draft_email") {   // Round 773 — test the DRAFT wording: one email to a test address only (never to the artist / groups)
    const to = String(body.to || "suong.tuyet@vieent.com").trim().toLowerCase();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(to)) return NextResponse.json({ error: "Email nhận không hợp lệ." }, { status: 400, headers: noStore });
    const mail = rightsMailer();
    if (!mail) return NextResponse.json({ error: "Email chưa được cấu hình (SMTP)." }, { status: 500, headers: noStore });
    const variant = body.variant === "updated" ? "updated" : "new";
    const { subject, html } = buildRightsMailDraft(row.verify_audit?.agreements?.form_lang, { d: row, variant, reason: variant === "updated" ? (row.change_reason || row.replace_reason || "(lý do cập nhật mẫu)") : "", origin: siteOrigin(request) });
    try { await mail.transport.sendMail({ from: mail.from, to, subject, html }); }
    catch (e) { return NextResponse.json({ error: "Không gửi được: " + e.message }, { status: 500, headers: noStore }); }
    await lg("draft_email_sent", { detail: { to, variant } });
    return NextResponse.json({ ok: true, to }, { headers: noStore });
  }
  if (body.action === "create_release") {   // Round 767 — no product exists yet: create it here, the DID is assigned by the DB and goes onto the ticket
    const title = String(body.title || "").trim().slice(0, 200), main = String(body.main_artist || "").trim().slice(0, 200), label = String(body.label || "").trim().slice(0, 120);
    if (title.length < 2 || !main) return NextResponse.json({ error: "Cần tên bài và nghệ sĩ chính." }, { status: 400, headers: noStore });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(body.release_date || "") ? body.release_date : "2026-12-31";   // 2026-12-31 = the team's "no date yet" placeholder
    const realDate = date !== "2026-12-31";
    const kind = ["Single", "EP", "Album"].includes(body.single_album_ep) ? body.single_album_ep : "Single";
    const { data: rel, error } = await supabaseAdmin.from("releases").insert({
      title, main_artist: main, release_date: date, release_time: /^\d{2}:\d{2}$/.test(body.release_time || "") ? body.release_time : "19:00", label: label || main, release_category: "New Release", single_album_ep: kind,
      gate_goi_ho_tro_truyen_thong: "update", created_by_profile_id: me.id,
      ...(String(row?.composer || "").trim() ? { publishing_composer: String(row.composer).trim().slice(0, 200) } : {}), ...(String(row?.producer || "").trim() ? { credit_producer: String(row.producer).trim().slice(0, 200) } : {}), ...(String(row?.mixer || "").trim() ? { credit_mixer: String(row.mixer).trim().slice(0, 200) } : {}),   // Round 783 — credits from the ticket
    }).select("id, did, title, main_artist, release_date").single();
    if (error || !rel) return NextResponse.json({ error: error?.message || "Không tạo được product." }, { status: 500, headers: noStore });
    let nTracks = 0;   // EP / Album: tracklist from the artist's form goes into release_tracks
    if (kind !== "Single" && Array.isArray(body.tracks)) {
      const rows = body.tracks.map((t) => ({ track_name: String(t?.track_name || "").trim().slice(0, 200), main_artist: String(t?.main_artist || "").trim().slice(0, 200) || null, feature_artist: String(t?.feature_artist || "").trim().slice(0, 200) || null, ...Object.fromEntries(["composer", "lyricist", "producer", "mixer"].map((k) => [k, String(t?.[k] || "").trim().slice(0, 200) || null])) })).filter((t) => t.track_name).slice(0, 60).map((t, i) => ({ release_id: rel.id, sort_order: i + 1, ...t }));
      if (rows.length) {
        let { error: te } = await supabaseAdmin.from("release_tracks").insert(rows);
        if (te) {   // Round 768 SQL not run yet: retry without the credit columns
          const plain = rows.map(({ composer: _c, lyricist: _l, producer: _p, mixer: _m, ...r }) => r);
          ({ error: te } = await supabaseAdmin.from("release_tracks").insert(plain));
        }
        if (!te) nTracks = rows.length; else console.error("[rights-admin] tracks:", te.message);
      }
    }
    try { await supabaseAdmin.from("audit_log").insert({ actor: me.id, action: "create", entity: "release", entity_id: rel.id, field: "via", after_val: "Rights declaration board (confirm popup)" }); } catch (e) { /* best-effort */ }
    let folder = realDate ? "" : "skipped";   // "" = created, "skipped" = no date, anything else = the error
    if (realDate) { try { const f = await createReleaseFolder(supabaseAdmin, rel.id); folder = f.ok ? "" : (f.error || "lỗi không rõ"); } catch (e) { folder = e.message || "lỗi không rõ"; } }
    await lg("release_created", { detail: { release_id: rel.id, did: rel.did } });
    return NextResponse.json({ ok: true, release: rel, tracks: nTracks, folderNote: folder, folderUrl: folder === "" ? (await supabaseAdmin.from("releases").select("drive_link").eq("id", rel.id).maybeSingle()).data?.drive_link || "" : "", noDate: !realDate }, { headers: noStore });
  }
  if (body.action === "map_label") {   // Round 716 — a declaration whose song could not be matched: AR must match the label typed on the form to a real label
    const name = String(body.label || "").trim().slice(0, 120);
    if (!name) return NextResponse.json({ error: "Chọn label." }, { status: 400, headers: noStore });
    const { data: lb } = await supabaseAdmin.from("labels").select("label_name").ilike("label_name", `%${labelSearchText(name).replace(/[%_]/g, " ")}%`).limit(30);
    const hit = (lb || []).find((x) => String(x.label_name).toLowerCase() === name.toLowerCase()) || (lb || []).find((x) => labelKey(x.label_name) === labelKey(name));
    if (!hit) return NextResponse.json({ error: "Label này không có trong danh sách Labels." }, { status: 400, headers: noStore });
    const info = { ...(row.info && typeof row.info === "object" ? row.info : {}), label_match: hit.label_name };
    const { error: ue } = await supabaseAdmin.from("rights_declarations").update({ info }).eq("id", row.id);
    if (ue) return NextResponse.json({ error: ue.message }, { status: 500, headers: noStore });
    await lg("label_mapped", { detail: { typed: String(row.info?.label || "").slice(0, 120), label: hit.label_name } });
    return NextResponse.json({ ok: true, label: hit.label_name }, { headers: noStore });
  }
  if (body.action === "resend_link") {   // AR re-sends the public khai-bao page (per-release link when a product is attached) to an email
    const to = String(body.to || row.contact_email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return NextResponse.json({ error: "Email không hợp lệ." }, { status: 400, headers: noStore });
    const m = rightsMailer();
    if (!m) return NextResponse.json({ error: "Email chưa được cấu hình." }, { status: 503, headers: noStore });
    const t = row.release_id ? makeRightsToken(row.release_id) : null;
    // Round 800 — the NEW combined entry (/newproject), opened with the declaration's own answers filled in (signed, 30 days). Only AR / admin / dev can send it (this route's caller check).
    const pre = sign({ id: row.id, x: Date.now() + 30 * 86400000 }, "prefill");
    const url = `${siteOrigin(request)}/newproject${t ? "/" + t : ""}?p=${encodeURIComponent(pre)}`;
    try { await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to, subject: `VIEENT — Vui lòng khai báo bản quyền: ${row.song_title}`.slice(0, 150), html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>VIEENT đề nghị bạn khai báo (hoặc cập nhật) thông tin bản quyền cho ca khúc <b>${String(row.song_title).replace(/</g, "&lt;")}</b>.</p><p><a href="${url}">Mở trang khai báo</a></p></div>` }); }
    catch (e) { return NextResponse.json({ error: "Không gửi được email: " + e.message }, { status: 502, headers: noStore }); }
    await lg("link_resent", { detail: { to: maskEmail(to) } });
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "repair_confirm") {   // Round 845 — finish a Confirm that died halfway: handout row, ticket COMPLETE (+ product / DID on it), the log line, then the Drive files
    if (row.status !== "confirmed" || !row.release_id) return NextResponse.json({ error: "Khai báo này không ở trạng thái Confirmed có product." }, { status: 400, headers: noStore });
    const { data: rel0 } = await supabaseAdmin.from("releases").select("id, did").eq("id", row.release_id).maybeSingle();
    if (!rel0) return NextResponse.json({ error: "Product not found." }, { status: 404, headers: noStore });
    const { count: doneLog } = await supabaseAdmin.from("rights_declaration_log").select("id", { count: "exact", head: true }).eq("declaration_id", row.id).in("action", ["confirmed", "confirmed_backfill"]);
    const dbDone = (doneLog || 0) > 0;   // Round 846 — a second run (files retry) must not log / change the ticket again
    let handoutInbox = null;
    if (!dbDone && row.info && typeof row.info === "object") {
      try {
        const { data: have } = await supabaseAdmin.from("release_info_forms").select("release_id").eq("release_id", rel0.id).maybeSingle();
        if (!have) { const { _inbox, ...answers } = row.info; await supabaseAdmin.from("release_info_forms").insert({ release_id: rel0.id, answers, status: "submitted", source: "public", contact_email: row.contact_email || null, submitted_at: row.created_at || new Date().toISOString(), updated_at: new Date().toISOString() }); handoutInbox = _inbox || null; }
      } catch (e) { console.error("[rights-admin] repair handout:", e.message); }
    }
    if (!dbDone && row.ticket_id) {
      try { const { data: tk } = await supabaseAdmin.from("tickets").select("data").eq("id", row.ticket_id).maybeSingle(); if (tk) await supabaseAdmin.from("tickets").update({ data: { ...(tk.data || {}), releaseId: rel0.id, did: rel0.did || "" } }).eq("id", row.ticket_id); } catch (e) { console.error("[rights-admin] repair ticket:", e.message); }
      await setRightsTicketStatus(supabaseAdmin, row.ticket_id, "COMPLETE");
    }
    let origName = null;   // the history line shows the person who really pressed Confirm, not whoever runs the repair
    if (!dbDone && row.confirmed_by) { const { data: cp } = await supabaseAdmin.from("profiles").select("name").eq("id", row.confirmed_by).maybeSingle(); origName = cp?.name || null; }
    const origAt = row.confirmed_at ? new Date(row.confirmed_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "?";
    if (!dbDone) await lg("confirmed_backfill", { actor: origName || me.name || me.id, reason: `Bù nhật ký: Confirmed gốc lúc ${origAt}${origName ? ` bởi ${origName}` : ""}; chạy bù bởi ${me.name || me.id}`, detail: { release_id: rel0.id, original_confirmed_by: row.confirmed_by || null, original_confirmed_at: row.confirmed_at || null, repaired_by: me.name || me.id } });
    const r = await syncProductFiles(supabaseAdmin, row, rel0.id, { inbox: handoutInbox });
    await lg(r.errors.length ? "confirm_files_failed" : "confirm_files_ok", { detail: { at: "repair", pdf_copied: !!r.pdf, info_pdf_copied: r.infoPdf, word_docs: r.docs, skipped: r.skipped || undefined, errors: r.errors.length ? r.errors : undefined } });
    if (r.errors.length) return NextResponse.json({ error: "Đã hoàn tất phần ticket nhưng file Drive chưa lưu hết: " + r.errors.join(" | ") }, { status: 500, headers: noStore });
    return NextResponse.json({ ok: true, pdf: !!r.pdf, infoPdf: r.infoPdf, docs: r.docs }, { headers: noStore });
  }
  if (body.action === "sync_files" || body.action === "make_info_docs") {   // Round 843/844 — "Đồng bộ file vào thư mục product": PDFs + 2 Word files again (a confirm that died halfway, a Drive hiccup)
    if (!row.release_id) return NextResponse.json({ error: "Khai báo này chưa gắn với product." }, { status: 400, headers: noStore });
    const r = await syncProductFiles(supabaseAdmin, row, row.release_id, { force: true });
    await lg(r.errors.length ? "confirm_files_failed" : "confirm_files_ok", { detail: { at: "manual", pdf_copied: !!r.pdf, info_pdf_copied: r.infoPdf, word_docs: r.docs, errors: r.errors.length ? r.errors : undefined } });
    if (r.errors.length) return NextResponse.json({ error: "Một số file chưa lưu được: " + r.errors.join(" | ") }, { status: 500, headers: noStore });
    return NextResponse.json({ ok: true, pdf: !!r.pdf, infoPdf: r.infoPdf, docs: r.docs }, { headers: noStore });
  }
  if (body.action === "alt_email_add" || body.action === "alt_email_remove") {   // Round 811 — AR allows another email to change / delete this declaration (reason recorded)
    const email = String(body.email || "").trim().toLowerCase();
    if (!ALT_EMAIL_RE.test(email) || email.length > 120) return NextResponse.json({ error: "Email không hợp lệ." }, { status: 400, headers: noStore });
    const cur = await altEmailList(supabaseAdmin, row.id);
    if (body.action === "alt_email_add") {
      const reason = String(body.reason || "").trim().slice(0, 500);
      if (reason.length < 3) return NextResponse.json({ error: "Nhập lý do (ít nhất 3 ký tự) — lý do được ghi lại." }, { status: 400, headers: noStore });
      if (email === String(row.contact_email || "").trim().toLowerCase()) return NextResponse.json({ error: "Đây đã là email dùng để khai báo." }, { status: 400, headers: noStore });
      if (cur.some((x) => x.email === email)) return NextResponse.json({ error: "Email này đã được thêm." }, { status: 400, headers: noStore });
      if (cur.length >= 5) return NextResponse.json({ error: "Tối đa 5 email thêm cho mỗi khai báo." }, { status: 400, headers: noStore });
      await lg("alt_email_added", { reason, detail: { email } });
    } else {
      if (!cur.some((x) => x.email === email)) return NextResponse.json({ error: "Email này chưa được thêm." }, { status: 400, headers: noStore });
      await lg("alt_email_removed", { reason: String(body.reason || "").trim().slice(0, 500) || null, detail: { email } });
    }
    return NextResponse.json({ ok: true, alt_emails: await altEmailList(supabaseAdmin, row.id) }, { headers: noStore });
  }
  if (body.action === "reject" || body.action === "reopen") {
    if (row.status === "superseded") return NextResponse.json({ error: "Khai báo này đã bị thay thế bởi bản mới." }, { status: 400, headers: noStore });
    // Round 800 — a rejected declaration cannot be reopened once the artist has sent a NEWER one for the same song (that would leave two live rows on one ticket)
    if (body.action === "reopen" && row.title_key) {
      const { data: newer } = await supabaseAdmin.from("rights_declarations").select("id, status").eq("title_key", row.title_key).eq("artist_key", row.artist_key || "").in("status", ["pending", "confirmed"]).gt("created_at", row.created_at).limit(1);
      if (newer?.length) return NextResponse.json({ error: `Khách đã gửi khai báo mới hơn cho bài này (${newer[0].status === "confirmed" ? "đã xác nhận" : "đang chờ"}). Hãy dùng bản mới, không mở lại bản cũ.` }, { status: 400, headers: noStore });
    }
    // Round 800 — two declarations of the same song share ONE ticket: rejecting one must not cancel the ticket while another live (pending / confirmed) declaration of that song still uses it
    let sharedLive = false;
    if (body.action === "reject" && row.ticket_id && row.title_key) {
      const { data: others } = await supabaseAdmin.from("rights_declarations").select("id").eq("title_key", row.title_key).eq("artist_key", row.artist_key || "").in("status", ["pending", "confirmed"]).neq("id", row.id).limit(1);
      sharedLive = !!others?.length;
    }
    if (row.ticket_id && !sharedLive) await setRightsTicketStatus(supabaseAdmin, row.ticket_id, body.action === "reject" ? "CANCELED" : "PENDING");
    await lg(body.action === "reject" ? "rejected" : "reopened");
    const { error } = await supabaseAdmin.from("rights_declarations").update(body.action === "reject" ? { status: "rejected", confirmed_by: me.id, confirmed_at: new Date().toISOString() } : { status: "pending", confirmed_by: null, confirmed_at: null }).eq("id", row.id);
    return error ? NextResponse.json({ error: error.message }, { status: 500, headers: noStore }) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "fix_holder_email") {   // Round 648 — the right holder's email was typed wrong: AR corrects it and re-sends the confirmation link
    const to = String(body.to || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return NextResponse.json({ error: "Email không hợp lệ." }, { status: 400, headers: noStore });
    if (row.sign_status === "signed") return NextResponse.json({ error: "Chủ sở hữu đã xác nhận rồi — không thể đổi email." }, { status: 400, headers: noStore });
    if (!row.holder_name && !row.holder_email) return NextResponse.json({ error: "Khai báo này không có chủ sở hữu quyền để xác nhận." }, { status: 400, headers: noStore });
    if (row.sign_provider === "dropbox") return NextResponse.json({ error: "Yêu cầu đang ở Dropbox Sign — cần huỷ và tạo lại bên đó, không sửa email tại đây." }, { status: 400, headers: noStore });
    const m = rightsMailer();
    if (!m) return NextResponse.json({ error: "Email chưa được cấu hình." }, { status: 503, headers: noStore });
    const upd = { holder_email: to, sign_status: "sent" };
    if (body.name && String(body.name).trim()) upd.holder_name = String(body.name).trim().slice(0, 120);
    const { error: ue } = await supabaseAdmin.from("rights_declarations").update(upd).eq("id", row.id);
    if (ue) return NextResponse.json({ error: ue.message }, { status: 500, headers: noStore });
    await lg("holder_email_changed", { detail: { from: row.holder_email ? maskEmail(row.holder_email) : null, to: maskEmail(to) } });
    try { await sendHolderMail(m, { ...row, ...upd }, makeHolderLink(siteOrigin(request), row.id)); } catch (e) { return NextResponse.json({ error: "Đã đổi email nhưng không gửi được: " + e.message }, { status: 502, headers: noStore }); }
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "resend_holder") {   // AR re-sends the right holder's confirmation link
    if (row.sign_status !== "sent" || !row.holder_email || row.sign_provider === "dropbox") return NextResponse.json({ error: "Không có yêu cầu xác nhận đang chờ." }, { status: 400, headers: noStore });
    const m = rightsMailer();
    if (!m) return NextResponse.json({ error: "Email chưa được cấu hình." }, { status: 503, headers: noStore });
    try { await sendHolderMail(m, row, makeHolderLink(siteOrigin(request), row.id)); } catch (e) { return NextResponse.json({ error: "Không gửi được email: " + e.message }, { status: 502, headers: noStore }); }
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "undo_confirm") {   // Round 778 — a ticket was confirmed into the wrong product: put the product, its info form and the ticket back
    if (row.status !== "confirmed" || !row.release_id) return NextResponse.json({ error: "Khai báo này chưa được xác nhận vào product nào." }, { status: 400, headers: noStore });
    const relId = row.release_id;
    const { data: lgRow } = await supabaseAdmin.from("rights_declaration_log").select("detail").eq("declaration_id", row.id).eq("action", "confirmed").order("created_at", { ascending: false }).limit(1);
    const snap = lgRow?.[0]?.detail?.snapshot || null;
    const { data: rel } = await relWithLyricist(relId, "id, copyright_checklist, rights_declaration, rights_fully_held, publishing_composer, credit_producer, credit_mixer");
    const notes = [];
    if (rel) {
      const patch = {};
      if (rel.rights_declaration?.declaration_id === row.id) patch.rights_declaration = snap ? snap.decl_before : null;
      if (snap) patch.copyright_checklist = snap.checklist_before;
      if (snap?.fully_held_set && rel.rights_fully_held === true) patch.rights_fully_held = false;   // Round 788 — only if this confirm switched it on
      if (snap?.credits) for (const [col, v] of Object.entries(snap.credits)) { if (rel[col] === v) patch[col] = null; }   // Round 783 — clear a credit this confirm filled, unless someone changed it since
      else if (rel.copyright_checklist && typeof rel.copyright_checklist === "object") {   // older confirm without a snapshot: clear only what this declaration would have written (best effort)
        const cl = JSON.parse(JSON.stringify(rel.copyright_checklist));
        for (const r of RIGHTS) {
          const e = cl[r.checklist]; if (!e) continue;
          if (row.owned?.[r.key] && e.fullyHeld === "yes") e.fullyHeld = "";
          if (row.licensed?.[r.key]) {
            const until = row.licensed_until?.[r.key];
            if (until && e.validTo === until) e.validTo = "";
            if (String(e.note || "").startsWith("Được cấp phép bởi chủ sở hữu (khai báo form")) e.note = "";
            if (row.proof && e.contract === row.proof) e.contract = "";
          }
          if (row.term === "perpetual" && e.noTimeLimit === true) e.noTimeLimit = false;
        }
        // the product's EARLIER confirmed declaration (e.g. the old Single): put its contribution back, so a value it had written is not lost
        const { data: prevs } = await supabaseAdmin.from("rights_declarations").select("*").eq("release_id", relId).eq("status", "confirmed").neq("id", row.id).order("confirmed_at", { ascending: false }).limit(1);
        const prev = prevs?.[0] || null;
        patch.copyright_checklist = prev ? fillChecklist(cl, prev, new Date(prev.confirmed_at || prev.created_at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })) : cl;
        if (rel.rights_declaration?.declaration_id === row.id) patch.rights_declaration = prev ? declOf(prev, prev.confirmed_at, null) : null;
        notes.push(`Xác nhận cũ không có bản lưu — đã xoá các ô Copyrights khớp giá trị form này${prev ? ` và khôi phục khai báo trước đó của product (“${prev.song_title}”)` : ""}; kiểm tra lại tab Copyrights của product.`);
      }
      if (Object.keys(patch).length) { const { error: ue } = await supabaseAdmin.from("releases").update(patch).eq("id", relId); if (ue) return NextResponse.json({ error: ue.message }, { status: 500, headers: noStore }); }
    }
    // the release-info form that the confirm copied from the blank form (only that one: same sender e-mail + same submit time)
    if (snap ? snap.info_created : true) {
      try { await supabaseAdmin.from("release_info_forms").delete().eq("release_id", relId).eq("source", "public").eq("submitted_at", row.created_at).eq("contact_email", row.contact_email || ""); } catch (e) { /* keep */ }
    }
    await supabaseAdmin.from("rights_declarations").update({ status: "pending", release_id: null, confirmed_by: null, confirmed_at: null }).eq("id", row.id);
    if (row.ticket_id) {
      try { const { data: tk } = await supabaseAdmin.from("tickets").select("data").eq("id", row.ticket_id).maybeSingle(); if (tk) { const d2 = { ...(tk.data || {}) }; delete d2.releaseId; delete d2.did; await supabaseAdmin.from("tickets").update({ data: d2 }).eq("id", row.ticket_id); } } catch (e) { /* keep */ }
      await setRightsTicketStatus(supabaseAdmin, row.ticket_id, "PENDING");
    }
    await lg("undo_confirm", { detail: { release_id: relId, snapshot_used: !!snap } });
    notes.push("File đã chuyển vào thư mục Drive của product (nếu có) không được chuyển lại — di chuyển tay nếu cần.");
    return NextResponse.json({ ok: true, notes }, { headers: noStore });
  }
  if (body.action !== "confirm") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (row.status === "superseded") return NextResponse.json({ error: "Khai báo này đã bị thay thế bởi bản mới — hãy xác nhận bản mới." }, { status: 400, headers: noStore });

  // the right holder's e-signature is compulsory for licensed rights once a request was sent
  if (["sent", "declined"].includes(row.sign_status)) return NextResponse.json({ error: row.sign_status === "declined" ? "Chủ sở hữu quyền đã từ chối — không thể xác nhận." : "Chủ sở hữu quyền chưa xác nhận. Chờ họ xác nhận (hoặc bấm Gửi lại link) rồi xác nhận." }, { status: 400, headers: noStore });
  const releaseId = body.release_id || row.release_id;
  if (!releaseId) return NextResponse.json({ error: "Pick the product first." }, { status: 400, headers: noStore });
  const { data: rel } = await relWithLyricist(releaseId, "id, did, copyright_checklist, rights_declaration, rights_fully_held, publishing_composer, credit_producer, credit_mixer");
  if (!rel) return NextResponse.json({ error: "Product not found." }, { status: 404, headers: noStore });

  const now = new Date().toISOString();
  const day = new Date().toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  const decl = declOf(row, now, me.name || null);
  // Copyright checklist (Q1 master / Q2 vocal / Q3 author): fill EMPTY fields only — never overwrite what AR already entered.
  const snap = { release_id: rel.id, checklist_before: rel.copyright_checklist ?? null, decl_before: rel.rights_declaration ?? null, info_created: false };   // Round 778: lets "undo confirm" put everything back
  const cl = fillChecklist(rel.copyright_checklist, row, day);
  // Round 783 — credits from the ticket (Composer / Producer / Mixer): fill ONLY the product boxes that are still empty
  const credits = {};
  for (const [col, val] of [["publishing_composer", row.composer], ["credit_producer", row.producer], ["credit_mixer", row.mixer], ...("credit_lyricist" in rel ? [["credit_lyricist", row.info?.lyricist]] : [])]) {
    const v = String(val || "").trim().slice(0, 200);
    if (v && !String(rel[col] || "").trim()) credits[col] = v;
  }
  snap.credits = credits;
  // Round 788 — the product's "Fully held" switch: turned ON when this declaration says we own all three rights (never turned off here)
  const allOwned = RIGHTS.every((r) => row.owned?.[r.key]);
  const holdPatch = allOwned && rel.rights_fully_held === false ? { rights_fully_held: true } : {};
  if (holdPatch.rights_fully_held) snap.fully_held_set = true;
  let { error } = await supabaseAdmin.from("releases").update({ rights_declaration: decl, copyright_checklist: cl, ...credits, ...holdPatch }).eq("id", rel.id);
  if (error && holdPatch.rights_fully_held && /rights_fully_held/.test(error.message)) { delete snap.fully_held_set; ({ error } = await supabaseAdmin.from("releases").update({ rights_declaration: decl, copyright_checklist: cl, ...credits }).eq("id", rel.id)); }   // column not created yet
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
  await supabaseAdmin.from("rights_declarations").update({ status: "confirmed", release_id: rel.id, confirmed_by: me.id, confirmed_at: now }).eq("id", row.id);
  // Round 844 — DATABASE side first (fast): handout row, ticket, and the "confirmed" log line. The Drive work comes AFTER and never decides whether the confirm "happened".
  // Before: the Drive copies ran first; past the 30 s limit the request died after status = confirmed was already written -> no log line, ticket not completed, no PDF in the product folder.
  let handoutInbox = null;
  if (row.info && typeof row.info === "object") {   // Round 699 — handout info sent from the blank form (song was not linked yet): now it belongs to this product. Never overwrites a handout the product already has.
    try {
      const { data: have } = await supabaseAdmin.from("release_info_forms").select("release_id").eq("release_id", rel.id).maybeSingle();
      if (!have) {
        const { _inbox, ...answers } = row.info;
        snap.info_created = true;
        await supabaseAdmin.from("release_info_forms").insert({ release_id: rel.id, answers, status: "submitted", source: "public", contact_email: row.contact_email || null, submitted_at: row.created_at || now, updated_at: now });
        handoutInbox = _inbox || null;
      }
    } catch (e) { console.error("[rights-admin] handout copy failed:", e.message); }
  }
  if (row.ticket_id) {
    try {   // Round 767 — the ticket shows which product (and DID) it was confirmed into
      const { data: tk } = await supabaseAdmin.from("tickets").select("data").eq("id", row.ticket_id).maybeSingle();
      if (tk) await supabaseAdmin.from("tickets").update({ data: { ...(tk.data || {}), releaseId: rel.id, did: rel.did || "" } }).eq("id", row.ticket_id);
    } catch (e) { console.error("[rights-admin] ticket did:", e.message); }
    await setRightsTicketStatus(supabaseAdmin, row.ticket_id, "COMPLETE");
  }
  await lg("confirmed", { detail: { release_id: rel.id, snapshot: snap } });
  const drive = await syncProductFiles(supabaseAdmin, row, rel.id, { inbox: handoutInbox });   // Round 844
  await lg(drive.errors.length ? "confirm_files_failed" : "confirm_files_ok", { detail: { pdf_copied: !!drive.pdf, info_pdf_copied: drive.infoPdf, word_docs: drive.docs, errors: drive.errors.length ? drive.errors : undefined } });
  return NextResponse.json({ ok: true, pdfCopied: !!drive.pdf, filesFailed: drive.errors.length ? drive.errors : undefined }, { headers: noStore });
}
