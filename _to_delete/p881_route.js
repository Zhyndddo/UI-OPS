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
function rowStateOf(sub) {
  const p = sub.payload || {};
  if (p._rows) return { ...p._rows };
  const st = {};
  (sub.ticket_ids || []).forEach((tid, i) => {
    st[i] = { st: "ticket", ticket_id: tid };
  });
  return st;
}
async function caller(request) {
  const p = await getCallerProfile(request);
  if (!p) return null;
  return p.role === "dev" || p.role === "admin" || p.role === "superadmin" || p.segment === "AR" ? p : null;
}
export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  if (!await caller(request)) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  const st = new URL(request.url).searchParams.get("list") || "new";
  let q = supabaseAdmin.from("phai_sinh_submissions").select("*").order("created_at", { ascending: false }).limit(200);
  if (["new", "ticket"].includes(st)) q = q.eq("status", st);
  else if (st === "rejected" || st === "archived") q = q.eq("status", "rejected");
  let { data, error } = await q;
  if (!error && (st === "rejected" || st === "archived")) {
    const cut = Date.now() - 30 * 864e5, at = (x) => new Date(x.handled_at || x.created_at).getTime();
    data = (data || []).filter((x) => st === "rejected" ? at(x) >= cut : at(x) < cut);
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500, headers: noStore });
  let { count } = await supabaseAdmin.from("phai_sinh_submissions").select("id", { count: "exact", head: true }).eq("status", "new");
  const onlyDemo = new URL(request.url).searchParams.get("demo") === "1";
  try {
    const { count: dn } = await supabaseAdmin.from("phai_sinh_submissions").select("id", { count: "exact", head: true }).eq("status", "new").eq("payload->>_demo", "true");
    count = Math.max(0, (count || 0) - (dn || 0));
  } catch {
  }
  data = (data || []).filter((x) => onlyDemo ? isDemoRow(x) : !isDemoRow(x));
  const chById = {};
  try {
    const ids = (data || []).map((x) => x.id);
    if (ids.length) {
      const { data: chs, error: ce } = await supabaseAdmin.from("phai_sinh_changes").select("*").in("submission_id", ids).order("created_at", { ascending: false });
      if (!ce) (chs || []).forEach((c) => {
        (chById[c.submission_id] = chById[c.submission_id] || []).push(c);
      });
    }
  } catch (e) {
  }
  const rows = await Promise.all((data || []).map(async (r) => ({ ...r, changes: chById[r.id] || [], code: refCode(r.id), dups: r.status === "new" ? await findPhaiSinhDuplicates(supabaseAdmin, r.payload || {}, r.id) : [] })));
  return NextResponse.json({ rows, newCount: count || 0 }, { headers: noStore });
}
export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await caller(request);
  if (!me) return NextResponse.json({ error: "Not authorized." }, { status: 403, headers: noStore });
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }
  const id = String(body.id || "");
  if (!UUID.test(id)) return NextResponse.json({ error: "Bad id." }, { status: 400, headers: noStore });
  const { data: sub } = await supabaseAdmin.from("phai_sinh_submissions").select("*").eq("id", id).maybeSingle();
  if (!sub) return NextResponse.json({ error: "Kh\xF4ng t\xECm th\u1EA5y form." }, { status: 404, headers: noStore });
  if (isDemoRow(sub) && !["change_decide", "demo_mark"].includes(body.action)) return NextResponse.json({ error: "\u0110\xE2y l\xE0 form th\u1EED (demo) t\u1EEB /newphaisinhdemo \u2014 kh\xF4ng x\u1EED l\xFD nh\u01B0 form th\u1EADt." }, { status: 400, headers: noStore });
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (body.action === "demo_mark") {
    if (!isDemoRow(sub)) return NextResponse.json({ error: "Ch\u1EC9 d\xF9ng cho form demo." }, { status: 400, headers: noStore });
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: body.to === "rejected" ? "rejected" : "ticket", handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action === "change_decide") {
    const { data: ch } = await supabaseAdmin.from("phai_sinh_changes").select("*").eq("id", String(body.change_id || "")).eq("submission_id", id).maybeSingle();
    if (!ch) return NextResponse.json({ error: "Kh\xF4ng t\xECm th\u1EA5y \u0111\u1EC1 xu\u1EA5t s\u1EEDa." }, { status: 404, headers: noStore });
    const acc = new Set((body.accept || []).map(Number)), rej = new Set((body.reject || []).map(Number));
    const before = ch.changes || [];
    const items = before.map((c, i) => c.status === "pending" && acc.has(i) ? { ...c, status: "accepted" } : c.status === "pending" && rej.has(i) ? { ...c, status: "rejected" } : c);
    const decidedNow = items.filter((c, i) => c.status !== before[i].status);
    if (!decidedNow.length) return NextResponse.json({ error: "Ch\u01B0a ch\u1ECDn thay \u0111\u1ED5i n\xE0o \u0111\u1EC3 duy\u1EC7t." }, { status: 400, headers: noStore });
    const accepted = decidedNow.filter((c) => c.status === "accepted");
    if (accepted.length) {
      const np = applyChanges(sub.payload || {}, accepted);
      const rmIdx = accepted.filter((x) => x.kind === "remove_track").map((x) => Number(x.path.match(/\[(\d+)\]/)[1]));
      if (rmIdx.length && np._rows) {
        const nr = {};
        Object.keys(np._rows).forEach((k) => {
          const i = Number(k);
          if (rmIdx.includes(i)) return;
          nr[i - rmIdx.filter((r) => r < i).length] = np._rows[k];
        });
        np._rows = nr;
      }
      const { error: ue } = await supabaseAdmin.from("phai_sinh_submissions").update({ payload: np }).eq("id", id);
      if (ue) return NextResponse.json({ error: "Kh\xF4ng ghi \u0111\u01B0\u1EE3c v\xE0o form: " + ue.message }, { status: 500, headers: noStore });
    }
    const left2 = items.filter((c) => c.status === "pending").length;
    const status = left2 ? "partial" : items.every((c) => c.status === "rejected") ? "rejected" : items.every((c) => c.status === "accepted") ? "accepted" : "partial";
    await supabaseAdmin.from("phai_sinh_changes").update({ changes: items, status, decided_by: me.name || me.email, decided_at: now }).eq("id", ch.id);
    let emailed = false;
    if (!left2) {
      const m = rightsMailer();
      if (m) {
        try {
          await sendMailDemoAware(m, !!ch.is_demo, {
            to: sub.contact_email,
            subject: `VIEENT \u2014 K\u1EBFt qu\u1EA3 \u0111\u1EC1 xu\u1EA5t s\u1EEDa form Ph\xE1i sinh ${ch.code}`.slice(0, 150),
            html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>AR \u0111\xE3 xem \u0111\u1EC1 xu\u1EA5t s\u1EEDa form <b>Ph\xE1i sinh</b> m\xE3 <b>${ch.code}</b>:</p><ul>${items.map((c) => `<li>${c.status === "accepted" ? "\u2705 \u0110\xE3 ch\u1EA5p nh\u1EADn" : "\u26D4 Kh\xF4ng ch\u1EA5p nh\u1EADn"} \u2014 ${eh(c.label)}: <s>${eh(showVal(c.old))}</s> \u2192 <b>${eh(showVal(c.new))}</b></li>`).join("")}</ul></div>`
          });
          emailed = true;
        } catch (e) {
          console.error("[phai-sinh change mail]", e.message);
        }
      }
    }
    return NextResponse.json({ ok: true, status, emailed, accepted: accepted.length, ticketTaken: sub.status === "ticket" && accepted.length > 0 }, { headers: noStore });
  }
  if (body.action === "pull") {
    const r = await runPull(supabaseAdmin, sub, 4e4);
    return NextResponse.json(r.ok ? { ok: true, summary: r.summary } : { error: r.error || "Kh\xF4ng k\xE9o \u0111\u01B0\u1EE3c file." }, { status: r.ok ? 200 : 502, headers: noStore });
  }
  if (body.action === "reject" && Array.isArray(body.rows) && body.rows.length) {
    const p2 = sub.payload || {}, tracks = p2.tracks || [], state2 = rowStateOf(sub), rej = [];
    for (const r of body.rows) {
      const i = Number(r?.i);
      if (!Number.isInteger(i) || i < 0 || i >= tracks.length || state2[i]) continue;
      const reason = String(r.reason || "").slice(0, 300);
      state2[i] = { st: "rejected", reason };
      rej.push({ i, title: tracks[i].ten_bai, version: tracks[i].version, reason });
    }
    if (!rej.length) return NextResponse.json({ error: "Kh\xF4ng c\xF3 b\u1EA3n n\xE0o \u0111\u1EC3 t\u1EEB ch\u1ED1i (\u0111\xE3 x\u1EED l\xFD r\u1ED3i?)." }, { status: 400, headers: noStore });
    const left2 = tracks.some((_, i) => !state2[i]);
    const anyTicket = Object.values(state2).some((x) => x.st === "ticket");
    await supabaseAdmin.from("phai_sinh_submissions").update({ payload: { ...p2, _rows: state2 }, status: left2 ? "new" : anyTicket ? "ticket" : "rejected", ...!left2 && !anyTicket ? { reject_reason: String(body.reason || "").slice(0, 500) || null } : {}, handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    const emailed = body.notify === false ? false : await sendPhaiSinhRejectEmail(sub, String(body.reason || ""), rej, tracks.length - rej.length);
    await notifyArGroup(`<b>\u26D4 Form Ph\xE1i sinh: t\u1EEB ch\u1ED1i ${rej.length}/${tracks.length} b\u1EA3n</b> \xB7 ${refCode(id)}
${eh(sub.original_artist)} \u2013 ${eh(sub.original_title)} (${eh(sub.sender_name)} \xB7 ${eh(sub.label)})
B\u1EDFi ${eh(me.name || me.email)}
${rej.slice(0, 10).map((x) => `\u2022 ${eh(x.title)}${x.reason ? " \u2014 " + eh(x.reason) : ""}`).join("\n")}${rej.length > 10 ? `
\u2026v\xE0 ${rej.length - 10} b\u1EA3n n\u1EEFa` : ""}`);
    return NextResponse.json({ ok: true, emailed, left: left2 }, { headers: noStore });
  }
  if (body.action === "reject") {
    const reason = String(body.reason || "").slice(0, 500);
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: "rejected", reject_reason: reason || null, handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    const emailed = body.notify === false ? false : await sendPhaiSinhRejectEmail(sub, reason);
    await notifyArGroup(`<b>\u26D4 Form Ph\xE1i sinh b\u1ECB t\u1EEB ch\u1ED1i</b> \xB7 ${refCode(id)}
${eh(sub.original_artist)} \u2013 ${eh(sub.original_title)} (${eh(sub.sender_name)} \xB7 ${eh(sub.label)})
B\u1EDFi ${eh(me.name || me.email)}${reason ? `
L\xFD do: ${eh(reason)}` : ""}
${emailed ? "\u0110\xE3 g\u1EEDi email cho ng\u01B0\u1EDDi g\u1EEDi." : "\u26A0\uFE0F Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email cho ng\u01B0\u1EDDi g\u1EEDi."}`);
    return NextResponse.json({ ok: true, emailed }, { headers: noStore });
  }
  if (body.action === "reopen") {
    const st = rowStateOf(sub);
    Object.keys(st).forEach((k) => {
      if (st[k].st === "rejected") delete st[k];
    });
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: "new", reject_reason: null, payload: { ...sub.payload || {}, _rows: st } }).eq("id", id).neq("status", "ticket");
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (body.action !== "convert") return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  if (sub.status === "ticket") return NextResponse.json({ error: "Form n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA1o ticket r\u1ED3i." }, { status: 400, headers: noStore });
  if (!body.force && !(sub.ticket_ids || []).length) {
    const done = (await findPhaiSinhDuplicates(supabaseAdmin, sub.payload || {}, id)).filter((x) => x.status === "ticket");
    if (done.length) return NextResponse.json({ error: `B\xE0i g\u1ED1c n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA1o ticket t\u1EEB ${done.length} form tr\u01B0\u1EDBc${done.some((x) => x.same_tracks.length) ? " (c\xF3 b\u1EA3n ph\xE1i sinh tr\xF9ng t\xEAn: " + [...new Set(done.flatMap((x) => x.same_tracks))].slice(0, 4).join(", ") + ")" : ""}. B\u1EA5m "T\u1EA1o ticket" l\u1EA7n n\u1EEFa v\xE0 ch\u1ECDn ti\u1EBFp t\u1EE5c n\u1EBFu v\u1EABn mu\u1ED1n t\u1EA1o.`, duplicate: true }, { status: 409, headers: noStore });
  }
  const { data: tab } = await supabaseAdmin.from("ticket_tabs").select("id, default_status").eq("key", "phai_sinh").single();
  if (!tab) return NextResponse.json({ error: "Kh\xF4ng t\xECm th\u1EA5y lo\u1EA1i ticket Ph\xE1i sinh." }, { status: 500, headers: noStore });
  const p = sub.payload || {};
  const ai = (t) => {
    const a = t.ai_tagging || {};
    return a.level === "none" ? "Kh\xF4ng d\xF9ng AI" : a.level === "some" ? "C\xF3 d\xF9ng AI: " + [a.parts?.song && "s\xE1ng t\xE1c", a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", ") : "";
  };
  const ids = [...sub.ticket_ids || []];
  const state = rowStateOf(sub), all = p.tracks || [];
  const wanted = Array.isArray(body.rows) && body.rows.length ? [...new Set(body.rows.map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < all.length) : all.map((_, i) => i);
  const todo = wanted.filter((i) => !state[i]);
  if (!todo.length) return NextResponse.json({ error: "Kh\xF4ng c\xF2n b\u1EA3n n\xE0o \u0111\u1EC3 t\u1EA1o ticket (\u0111\xE3 t\u1EA1o ho\u1EB7c \u0111\xE3 t\u1EEB ch\u1ED1i)." }, { status: 400, headers: noStore });
  const persist = (extra) => supabaseAdmin.from("phai_sinh_submissions").update({ ticket_ids: ids, payload: { ...p, _rows: state }, ...extra }).eq("id", id);
  const startIds = ids.length;
  const doneIdx = /* @__PURE__ */ new Set();
  for (const ti of todo) {
    if (doneIdx.has(ti)) continue;
    const t = all[ti];
    const alb = t.album ? (p.albums || []).find((x) => x.id === t.album) : null;
    const memIdx = alb ? todo.filter((k) => all[k].album === alb.id) : [ti];
    memIdx.forEach((k) => doneIdx.add(k));
    const o = effOriginal(p, t);
    const data = {
      typeRequest: "Ph\xE1i sinh",
      tenBai: alb && alb.name ? `${alb.name} (${alb.kind})` : t.ten_bai,
      relatedDid: o.did || "",
      artist: t.artist,
      label: p.label,
      composer: t.composer || "",
      producer: t.producer || "",
      url: t.link_audio,
      tacQuyen: p.rights ? tacQuyenText(p, t) : "Khai b\xE1o qua form c\xF4ng khai: ng\u01B0\u1EDDi g\u1EEDi x\xE1c nh\u1EADn s\u1EDF h\u1EEFu / \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p c\xE1c b\u1EA3n ph\xE1i sinh; b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) \u0111\xE3 ph\xE1t h\xE0nh.",
      releaseDate: t.release_date || "",
      releaseTime: t.release_time || "",
      description: ["Full CID, FB +4 ng\xE0y, TikTok +7 ng\xE0y", `Version: ${t.version}`, alb ? `${alb.kind} \u201C${alb.name}\u201D \u2014 ${memIdx.length} b\xE0i:
` + memIdx.map((k, j) => `${j + 1}. ${all[k].ten_bai} (${all[k].version}) \u2014 ${all[k].artist}${all[k].link_audio ? " \u2014 " + all[k].link_audio : ""}`).join("\n") : "", (t.songs || []).length >= 2 ? `EP/Album \u2014 ${t.songs.length} b\xE0i:
` + t.songs.map((x, j) => `${j + 1}. ${x.title}${x.link_audio ? " \u2014 " + x.link_audio : ""}${[x.composer && "Composer: " + x.composer, x.lyricist && "Lyricist: " + x.lyricist, x.producer && "Producer: " + x.producer, x.mixer && "Mixer: " + x.mixer].filter(Boolean).length ? " (" + [x.composer && "Composer: " + x.composer, x.lyricist && "Lyricist: " + x.lyricist, x.producer && "Producer: " + x.producer, x.mixer && "Mixer: " + x.mixer].filter(Boolean).join(", ") + ")" : ""}`).join("\n") : "", `B\xE0i g\u1ED1c: ${o.artist} \u2013 ${o.title}${o.link ? " (" + o.link + ")" : ""}${p.release_id && !o.own ? " [s\u1EA3n ph\u1EA9m trong app, link c\xF3 ch\u1EEF k\xFD]" : ""}`, ai(t), [o.composer && "Composer g\u1ED1c: " + o.composer, o.lyricist && "Lyricist g\u1ED1c: " + o.lyricist, o.producer && "Producer g\u1ED1c: " + o.producer, o.mixer && "Mixer g\u1ED1c: " + o.mixer].filter(Boolean).join(" \xB7 "), t.genre ? "Th\u1EC3 lo\u1EA1i: " + t.genre : "", t.link_artwork ? "Artwork: " + t.link_artwork : "", t.lyrics ? "Lyrics: " + t.lyrics.slice(0, 500) : "", t.note, p.note, p._drive ? "Th\u01B0 m\u1EE5c Drive: " + p._drive : "", `Form c\xF4ng khai #${id.slice(0, 8)} \u2014 ${p.sender_name} <${p.contact_email}>`].filter(Boolean).join("\n")
    };
    data.formCode = refCode(id);
    if (t.featuring) data.featureArtist = t.featuring;
    if (t.lyricist) data.lyricist = t.lyricist;
    if (t.mixer) data.mixer = t.mixer;
    const { data: created, error } = await supabaseAdmin.from("tickets").insert({
      tab_id: tab.id,
      data,
      deadline: t.release_date || null,
      status: tab.default_status,
      status_log: { [tab.default_status]: now },
      requester_segment: null,
      requester_name: `${p.sender_name} (form c\xF4ng khai)`,
      requester_profile_id: null
    }).select("id").single();
    if (error || !created) {
      await persist({});
      return NextResponse.json({ error: `\u0110\xE3 t\u1EA1o ${ids.length} ticket, l\u1ED7i \u1EDF b\u1EA3n "${t.ten_bai}": ${error?.message || "unknown"}. B\u1EA5m "T\u1EA1o ticket" l\u1EA7n n\u1EEFa \u0111\u1EC3 l\xE0m ti\u1EBFp ph\u1EA7n c\xF2n l\u1EA1i.` }, { status: 500, headers: noStore });
    }
    ids.push(created.id);
    memIdx.forEach((k) => {
      state[k] = { st: "ticket", ticket_id: created.id };
    });
  }
  const left = all.filter((_, i) => !state[i]).length;
  await persist({ status: left ? "new" : "ticket", handled_by: me.name || me.email, handled_at: now });
  await notifyArGroup(`<b>\u2705 Form Ph\xE1i sinh \u0111\xE3 t\u1EA1o ticket</b> \xB7 ${refCode(id)}
${eh(p.original_artist)} \u2013 ${eh(p.original_title)} (${eh(p.sender_name)} \xB7 ${eh(p.label)})
${ids.length - startIds} ticket Ph\xE1i sinh \xB7 b\u1EDFi ${eh(me.name || me.email)}${left ? `
C\xF2n ${left} b\u1EA3n ch\u01B0a x\u1EED l\xFD` : ""}`);
  return NextResponse.json({ ok: true, ticket_ids: ids, left }, { headers: noStore });
}
