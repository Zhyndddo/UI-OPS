// Round 753 — AR side of the public Phái sinh form (signed-in AR / admin / dev only).
//   GET  ?list=new|ticket|rejected|archived|all      -> submissions (newest first) — rejected = rejected within the last 30 days, archived = rejected longer ago (Round 829, same split as the counters)
//   POST { action: "convert", id }          -> one "Phái sinh" ticket per derivative version
//   POST { action: "reject", id, reason } / { action: "reopen", id }
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { effOriginal } from "../../../../lib/phaiSinhForm";
import { tacQuyenText } from "../../../../lib/phaiSinhRights";
import { runPull } from "../../../../lib/phaiSinhPull";
import { findPhaiSinhDuplicates, refCode, sendPhaiSinhRejectEmail, notifyArGroup, eh } from "../../../../lib/phaiSinhNotify";
import { isDemoRow, sendMailDemoAware } from "../../../../lib/demoMode";
import { rightsMailer } from "../../../../lib/mailer";
import { applyChanges, showVal } from "../../../../lib/phaiSinhChanges";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Round 765 — per-version state of a batch: payload._rows = { "<index>": { st: "ticket"|"rejected", reason, ticket_id } } (forms converted before this round: the first N versions have tickets)
function rowStateOf(sub) {
  const p = sub.payload || {};
  if (p._rows) return { ...p._rows };
  const st = {}; (sub.ticket_ids || []).forEach((tid, i) => { st[i] = { st: "ticket", ticket_id: tid }; });
  return st;
}

async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  if (!(await caller(request))) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  const st = new URL(request.url).searchParams.get("list") || "new";
  let q = supabaseAdmin.from("phai_sinh_submissions").select("*").order("created_at", { ascending: false }).limit(200);
  if (["new", "ticket"].includes(st)) q = q.eq("status", st);
  else if (st === "rejected" || st === "archived") q = q.eq("status", "rejected");
  let { data, error } = await q;
  if (!error && (st === "rejected" || st === "archived")) {   // Round 829 — same 30-day rule as the dashboard counters (handled_at, else created_at)
    const cut = Date.now() - 30 * 86400000, at = (x) => new Date(x.handled_at || x.created_at).getTime();
    data = (data || []).filter((x) => (st === "rejected" ? at(x) >= cut : at(x) < cut));
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
  let { count } = await supabaseAdmin.from("phai_sinh_submissions").select("id", { count: "exact", head: true }).eq("status", "new");
  // Round 854 — forms sent from /newphaisinhdemo are hidden from the real AR inbox and its counter; ?demo=1 shows ONLY them
  const onlyDemo = new URL(request.url).searchParams.get("demo") === "1";
  try { const { count: dn } = await supabaseAdmin.from("phai_sinh_submissions").select("id", { count: "exact", head: true }).eq("status", "new").eq("payload->>_demo", "true"); count = Math.max(0, (count || 0) - (dn || 0)); } catch { /* counter only */ }
  data = (data || []).filter((x) => (onlyDemo ? isDemoRow(x) : !isDemoRow(x)));
  // Round 754 — for forms still waiting: earlier forms for the same original song (and which derivative titles repeat)
  // Round 863 — the sender's suggestions (after AR took the form), newest first
  const chById = {};
  try {
    const ids = (data || []).map((x) => x.id);
    if (ids.length) { const { data: chs, error: ce } = await supabaseAdmin.from("phai_sinh_changes").select("*").in("submission_id", ids).order("created_at", { ascending: false }); if (!ce) (chs || []).forEach((c) => { (chById[c.submission_id] = chById[c.submission_id] || []).push(c); }); }
  } catch (e) { /* SQL not run yet */ }
  const rows = await Promise.all((data || []).map(async (r) => ({ ...r, changes: chById[r.id] || [], code: refCode(r.id), dups: r.status === "new" ? await findPhaiSinhDuplicates(supabaseAdmin, r.payload || {}, r.id) : [] })));
  return NextResponse.json({ rows, newCount: count || 0 }, { headers: noStore });
}

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const id = String(body.id || "");
  if (!UUID.test(id)) return NextResponse.json({ error: "Bad id." }, { status: 400, headers: noStore });
  const { data: sub } = await supabaseAdmin.from("phai_sinh_submissions").select("*").eq("id", id).maybeSingle();
  if (!sub) return NextResponse.json({ error: "Không tìm thấy form." }, { status: 404, headers: noStore });
  if (isDemoRow(sub) && !["change_decide", "demo_mark"].includes(body.action)) return NextResponse.json({ error: "Đây là form thử (demo) từ /newphaisinhdemo — không xử lý như form thật." }, { status: 400, headers: noStore });
  const now = new Date().toISOString();

  // Round 863 — demo only: pretend AR took / rejected a demo form (no tickets are made) so the "Đề xuất sửa" flow can be tried
  if (body.action === "demo_mark") {
    if (!isDemoRow(sub)) return NextResponse.json({ error: "Chỉ dùng cho form demo." }, { status: 400, headers: noStore });
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: body.to === "rejected" ? "rejected" : "ticket", handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  // Round 863 — AR decides the sender's suggestions (field by field): accepted ones are written into the stored form, rejected ones are kept as history
  if (body.action === "change_decide") {
    const { data: ch } = await supabaseAdmin.from("phai_sinh_changes").select("*").eq("id", String(body.change_id || "")).eq("submission_id", id).maybeSingle();
    if (!ch) return NextResponse.json({ error: "Không tìm thấy đề xuất sửa." }, { status: 404, headers: noStore });
    const acc = new Set((body.accept || []).map(Number)), rej = new Set((body.reject || []).map(Number));
    const before = ch.changes || [];
    const items = before.map((c, i) => (c.status === "pending" && acc.has(i) ? { ...c, status: "accepted" } : c.status === "pending" && rej.has(i) ? { ...c, status: "rejected" } : c));
    const decidedNow = items.filter((c, i) => c.status !== before[i].status);
    if (!decidedNow.length) return NextResponse.json({ error: "Chưa chọn thay đổi nào để duyệt." }, { status: 400, headers: noStore });
    const accepted = decidedNow.filter((c) => c.status === "accepted");
    if (accepted.length) {
      const np = applyChanges(sub.payload || {}, accepted);
      const rmIdx = accepted.filter((x) => x.kind === "remove_track").map((x) => Number(x.path.match(/\[(\d+)\]/)[1]));
      if (rmIdx.length && np._rows) { const nr = {}; Object.keys(np._rows).forEach((k) => { const i = Number(k); if (rmIdx.includes(i)) return; nr[i - rmIdx.filter((r) => r < i).length] = np._rows[k]; }); np._rows = nr; }
      const { error: ue } = await supabaseAdmin.from("phai_sinh_submissions").update({ payload: np }).eq("id", id);
      if (ue) return NextResponse.json({ error: "Không ghi được vào form: " + ue.message }, { status: 500, headers: noStore });
    }
    const left = items.filter((c) => c.status === "pending").length;
    const status = left ? "partial" : items.every((c) => c.status === "rejected") ? "rejected" : items.every((c) => c.status === "accepted") ? "accepted" : "partial";
    await supabaseAdmin.from("phai_sinh_changes").update({ changes: items, status, decided_by: me.name || me.email, decided_at: now }).eq("id", ch.id);
    let emailed = false;
    if (!left) {
      const m = rightsMailer();
      if (m) {
        try {
          await sendMailDemoAware(m, !!ch.is_demo, { to: sub.contact_email, subject: `VIEENT — Kết quả đề xuất sửa form Phái sinh ${ch.code}`.slice(0, 150),
            html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>AR đã xem đề xuất sửa form <b>Phái sinh</b> mã <b>${ch.code}</b>:</p><ul>${items.map((c) => `<li>${c.status === "accepted" ? "✅ Đã chấp nhận" : "⛔ Không chấp nhận"} — ${eh(c.label)}: <s>${eh(showVal(c.old))}</s> → <b>${eh(showVal(c.new))}</b></li>`).join("")}</ul></div>` });
          emailed = true;
        } catch (e) { console.error("[phai-sinh change mail]", e.message); }
      }
    }
    return NextResponse.json({ ok: true, status, emailed, accepted: accepted.length, ticketTaken: sub.status === "ticket" && accepted.length > 0 }, { headers: noStore });
  }
  if (body.action === "pull") {   // Round 764 — copy this form's Drive links into its folder now (the cron does the same every 2 minutes)
    const r = await runPull(supabaseAdmin, sub, 40000);
    return NextResponse.json(r.ok ? { ok: true, summary: r.summary } : { error: r.error || "Không kéo được file." }, { status: r.ok ? 200 : 502, headers: noStore });
  }
  if (body.action === "reject" && Array.isArray(body.rows) && body.rows.length) {   // Round 765 — reject only some versions: ONE email lists them with a reason each, the rest count as accepted
    const p = sub.payload || {}, tracks = p.tracks || [], state = rowStateOf(sub), rej = [];
    for (const r of body.rows) {
      const i = Number(r?.i);
      if (!Number.isInteger(i) || i < 0 || i >= tracks.length || state[i]) continue;
      const reason = String(r.reason || "").slice(0, 300);
      state[i] = { st: "rejected", reason };
      rej.push({ i, title: tracks[i].ten_bai, version: tracks[i].version, reason });
    }
    if (!rej.length) return NextResponse.json({ error: "Không có bản nào để từ chối (đã xử lý rồi?)." }, { status: 400, headers: noStore });
    const left = tracks.some((_, i) => !state[i]);
    const anyTicket = Object.values(state).some((x) => x.st === "ticket");
    await supabaseAdmin.from("phai_sinh_submissions").update({ payload: { ...p, _rows: state }, status: left ? "new" : anyTicket ? "ticket" : "rejected", ...(!left && !anyTicket ? { reject_reason: String(body.reason || "").slice(0, 500) || null } : {}), handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    const emailed = body.notify === false ? false : await sendPhaiSinhRejectEmail(sub, String(body.reason || ""), rej, tracks.length - rej.length);
    await notifyArGroup(`<b>⛔ Form Phái sinh: từ chối ${rej.length}/${tracks.length} bản</b> · ${refCode(id)}\n${eh(sub.original_artist)} – ${eh(sub.original_title)} (${eh(sub.sender_name)} · ${eh(sub.label)})\nBởi ${eh(me.name || me.email)}\n${rej.slice(0, 10).map((x) => `• ${eh(x.title)}${x.reason ? " — " + eh(x.reason) : ""}`).join("\n")}${rej.length > 10 ? `\n…và ${rej.length - 10} bản nữa` : ""}`);
    return NextResponse.json({ ok: true, emailed, left }, { headers: noStore });
  }
  if (body.action === "reject") {
    const reason = String(body.reason || "").slice(0, 500);
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: "rejected", reject_reason: reason || null, handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    // Round 758 — the sender is told by email (with the reason), and the AR group sees who rejected what
    const emailed = body.notify === false ? false : await sendPhaiSinhRejectEmail(sub, reason);
    await notifyArGroup(`<b>⛔ Form Phái sinh bị từ chối</b> · ${refCode(id)}\n${eh(sub.original_artist)} – ${eh(sub.original_title)} (${eh(sub.sender_name)} · ${eh(sub.label)})\nBởi ${eh(me.name || me.email)}${reason ? `\nLý do: ${eh(reason)}` : ""}\n${emailed ? "Đã gửi email cho người gửi." : "⚠️ Chưa gửi được email cho người gửi."}`);
    return NextResponse.json({ ok: true, emailed }, { headers: noStore });
  }
  if (body.action === "reopen") {
    const st = rowStateOf(sub); Object.keys(st).forEach((k) => { if (st[k].st === "rejected") delete st[k]; });
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: "new", reject_reason: null, payload: { ...(sub.payload || {}), _rows: st } }).eq("id", id).neq("status", "ticket");
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action !== "convert") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (sub.status === "ticket") return NextResponse.json({ error: "Form này đã được tạo ticket rồi." }, { status: 400, headers: noStore });

  if (!body.force && !(sub.ticket_ids || []).length) {   // Round 754 — same original already turned into tickets: ask AR to confirm
    const done = (await findPhaiSinhDuplicates(supabaseAdmin, sub.payload || {}, id)).filter((x) => x.status === "ticket");
    if (done.length) return NextResponse.json({ error: `Bài gốc này đã được tạo ticket từ ${done.length} form trước${done.some((x) => x.same_tracks.length) ? " (có bản phái sinh trùng tên: " + [...new Set(done.flatMap((x) => x.same_tracks))].slice(0, 4).join(", ") + ")" : ""}. Bấm "Tạo ticket" lần nữa và chọn tiếp tục nếu vẫn muốn tạo.`, duplicate: true }, { status: 409, headers: noStore });
  }
  const { data: tab } = await supabaseAdmin.from("ticket_tabs").select("id, default_status").eq("key", "phai_sinh").single();
  if (!tab) return NextResponse.json({ error: "Không tìm thấy loại ticket Phái sinh." }, { status: 500, headers: noStore });
  const p = sub.payload || {};
  const ai = (t) => { const a = t.ai_tagging || {}; return a.level === "none" ? "Không dùng AI" : a.level === "some" ? "Có dùng AI: " + [a.parts?.song && "sáng tác", a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", ") : ""; };
  const ids = [...(sub.ticket_ids || [])];   // a half-finished earlier try is resumed, never duplicated
  const state = rowStateOf(sub), all = p.tracks || [];
  const wanted = Array.isArray(body.rows) && body.rows.length ? [...new Set(body.rows.map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < all.length) : all.map((_, i) => i);   // Round 765 — AR can pick which versions become tickets
  const todo = wanted.filter((i) => !state[i]);
  if (!todo.length) return NextResponse.json({ error: "Không còn bản nào để tạo ticket (đã tạo hoặc đã từ chối)." }, { status: 400, headers: noStore });
  const persist = (extra) => supabaseAdmin.from("phai_sinh_submissions").update({ ticket_ids: ids, payload: { ...p, _rows: state }, ...extra }).eq("id", id);
  const startIds = ids.length;
  const doneIdx = new Set();   // Round 789 — an album becomes ONE ticket (its songs are listed in the description)
  for (const ti of todo) {
    if (doneIdx.has(ti)) continue;
    const t = all[ti];
    const alb = t.album ? (p.albums || []).find((x) => x.id === t.album) : null;
    const memIdx = alb ? todo.filter((k) => all[k].album === alb.id) : [ti];
    memIdx.forEach((k) => doneIdx.add(k));
    const o = effOriginal(p, t);   // Round 760 — this version's own original when it has one
    const data = {
      typeRequest: "Phái sinh", tenBai: alb && alb.name ? `${alb.name} (${alb.kind})` : t.ten_bai, relatedDid: o.did || "", artist: t.artist, label: p.label, composer: t.composer || "", producer: t.producer || "",
      url: t.link_audio, tacQuyen: p.rights ? tacQuyenText(p, t) : "Khai báo qua form công khai: người gửi xác nhận sở hữu / được ủy quyền hợp pháp các bản phái sinh; bản gốc (vocal người thật) đã phát hành.", releaseDate: t.release_date || "", releaseTime: t.release_time || "",
      description: ["Full CID, FB +4 ngày, TikTok +7 ngày", `Version: ${t.version}`, alb ? `${alb.kind} “${alb.name}” — ${memIdx.length} bài:\n` + memIdx.map((k, j) => `${j + 1}. ${all[k].ten_bai} (${all[k].version}) — ${all[k].artist}${all[k].link_audio ? " — " + all[k].link_audio : ""}`).join("\n") : "", (t.songs || []).length >= 2 ? `EP/Album — ${t.songs.length} bài:\n` + t.songs.map((x, j) => `${j + 1}. ${x.title}${x.link_audio ? " — " + x.link_audio : ""}${[x.composer && "Composer: " + x.composer, x.lyricist && "Lyricist: " + x.lyricist, x.producer && "Producer: " + x.producer, x.mixer && "Mixer: " + x.mixer].filter(Boolean).length ? " (" + [x.composer && "Composer: " + x.composer, x.lyricist && "Lyricist: " + x.lyricist, x.producer && "Producer: " + x.producer, x.mixer && "Mixer: " + x.mixer].filter(Boolean).join(", ") + ")" : ""}`).join("\n") : "", `Bài gốc: ${o.artist} – ${o.title}${o.link ? " (" + o.link + ")" : ""}${p.release_id && !o.own ? " [sản phẩm trong app, link có chữ ký]" : ""}`, ai(t), [o.composer && "Composer gốc: " + o.composer, o.lyricist && "Lyricist gốc: " + o.lyricist, o.producer && "Producer gốc: " + o.producer, o.mixer && "Mixer gốc: " + o.mixer].filter(Boolean).join(" · "), t.genre ? "Thể loại: " + t.genre : "", t.link_artwork ? "Artwork: " + t.link_artwork : "", t.lyrics ? "Lyrics: " + t.lyrics.slice(0, 500) : "", t.note, p.note, p._drive ? "Thư mục Drive: " + p._drive : "", `Form công khai #${id.slice(0, 8)} — ${p.sender_name} <${p.contact_email}>`].filter(Boolean).join("\n"),
    };
    data.formCode = refCode(id);   // Round 853 — the form's code PS-… stays visible on every ticket made from it
    if (t.featuring) data.featureArtist = t.featuring;
    if (t.lyricist) data.lyricist = t.lyricist;
    if (t.mixer) data.mixer = t.mixer;
    const { data: created, error } = await supabaseAdmin.from("tickets").insert({
      tab_id: tab.id, data, deadline: t.release_date || null, status: tab.default_status, status_log: { [tab.default_status]: now },
      requester_segment: null, requester_name: `${p.sender_name} (form công khai)`, requester_profile_id: null,
    }).select("id").single();
    if (error || !created) {
      await persist({});
      return NextResponse.json({ error: `Đã tạo ${ids.length} ticket, lỗi ở bản "${t.ten_bai}": ${error?.message || "unknown"}. Bấm "Tạo ticket" lần nữa để làm tiếp phần còn lại.` }, { status: 500, headers: noStore });
    }
    ids.push(created.id); memIdx.forEach((k) => { state[k] = { st: "ticket", ticket_id: created.id }; });
  }
  const left = all.filter((_, i) => !state[i]).length;
  await persist({ status: left ? "new" : "ticket", handled_by: me.name || me.email, handled_at: now });
  await notifyArGroup(`<b>✅ Form Phái sinh đã tạo ticket</b> · ${refCode(id)}\n${eh(p.original_artist)} – ${eh(p.original_title)} (${eh(p.sender_name)} · ${eh(p.label)})\n${ids.length - startIds} ticket Phái sinh · bởi ${eh(me.name || me.email)}${left ? `\nCòn ${left} bản chưa xử lý` : ""}`);
  return NextResponse.json({ ok: true, ticket_ids: ids, left }, { headers: noStore });
}
