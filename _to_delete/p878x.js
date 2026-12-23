import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { cleanPhaiSinhForm } from "../../../lib/phaiSinhForm";
import { matchLabelNames } from "../../../lib/phaiSinhCatalog";
import { readRightsToken } from "../../../lib/rightsToken";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { sendTelegramTo } from "../../../lib/telegram";
import { arChatIds } from "../../../lib/tgChats";
import { songKey, allSongKeys, refCode, findPhaiSinhDuplicates, sendPhaiSinhConfirmation, logPhaiSinhRow, keepPhaiSinhFiles } from "../../../lib/phaiSinhNotify";
import { isDemoRequest, isDemoRow, DEMO_TG_CHAT } from "../../../lib/demoMode";
import { buildPullPlan } from "../../../lib/phaiSinhPull";
import { trackKey } from "../../../lib/trackKey";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const demo = isDemoRequest(request);
  const ip = clientIp(request);
  if (await countHits("psform:" + ip) >= 6) return NextResponse.json({ error: "B\u1EA1n g\u1EEDi qu\xE1 nhi\u1EC1u l\u1EA7n, h\xE3y th\u1EED l\u1EA1i sau \xEDt ph\xFAt." }, { status: 429, headers: noStore });
  let body = {};
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }
  const ci = cleanPhaiSinhForm(body.form, { v2: demo });
  if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
  const d = ci.data;
  if (body.token) {
    const rid = readRightsToken(String(body.token));
    if (!rid) return NextResponse.json({ error: "Link kh\xF4ng h\u1EE3p l\u1EC7 ho\u1EB7c \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng xin l\u1EA1i link t\u1EEB VIEENT." }, { status: 400, headers: noStore });
    const { data: rel } = await supabaseAdmin.from("releases").select("title, main_artist, did").eq("id", rid).maybeSingle();
    if (!rel) return NextResponse.json({ error: "Kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m g\u1ED1c." }, { status: 400, headers: noStore });
    d.original_title = rel.title || d.original_title;
    d.original_artist = rel.main_artist || d.original_artist;
    d.original_did = rel.did || d.original_did;
    d.release_id = rid;
  }
  await addHit("psform:" + ip);
  if (!body.force) {
    try {
      const norm = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const mine = new Set((d.tracks || []).map((t) => norm(t.ten_bai) + "|" + norm(t.version)).filter((x) => x.length > 2));
      const { data: olds } = await supabaseAdmin.from("phai_sinh_submissions").select("id, status, ticket_ids, created_at, payload").ilike("contact_email", d.contact_email.replace(/[\\%_]/g, "\\$&")).in("status", ["new", "ticket"]).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(40);
      for (const o of (olds || []).filter((x) => isDemoRow(x) === demo)) {
        const p = o.payload || {};
        if (!(p.tracks || []).some((t) => mine.has(norm(t.ten_bai) + "|" + norm(t.version)))) continue;
        let open = o.status === "new";
        if (o.status === "ticket" && (o.ticket_ids || []).length) {
          const { data: ts } = await supabaseAdmin.from("tickets").select("status").in("id", o.ticket_ids);
          open = (ts || []).some((t) => !["COMPLETE", "COMPLETED", "DONE", "CANCELED", "CANCELLED", "REJECTED"].includes(String(t.status || "").toUpperCase()));
        }
        if (open) return NextResponse.json({ duplicate: true, code: refCode(o.id), status: o.status, editable: o.status === "new", created_at: o.created_at }, { status: 409, headers: noStore });
      }
    } catch (e) {
    }
  }
  const dups = await findPhaiSinhDuplicates(supabaseAdmin, d, null, demo);
  let labelMatch = false;
  try {
    labelMatch = (await matchLabelNames(supabaseAdmin, d.label)).length > 0;
  } catch (e) {
  }
  let parent = null;
  if (d.parent) {
    const { data: prev } = await supabaseAdmin.from("phai_sinh_submissions").select("id, label, contact_email, payload").ilike("contact_email", d.contact_email.replace(/[%_]/g, "")).order("created_at", { ascending: false }).limit(60);
    const hit = (prev || []).find((r) => isDemoRow(r) === demo && refCode(r.id) === d.parent && String(r.label || "").trim().toLowerCase() === d.label.toLowerCase() && String(r.contact_email || "").toLowerCase() === d.contact_email);
    if (hit) parent = { id: hit.id, code: d.parent };
  }
  const pull = demo ? null : buildPullPlan(d);
  const { data, error } = await supabaseAdmin.from("phai_sinh_submissions").insert({
    sender_name: d.sender_name,
    sender_role: d.sender_role || null,
    contact_email: d.contact_email,
    label: d.label,
    original_title: d.original_title,
    original_artist: d.original_artist,
    payload: { ...d, ...demo ? { _demo: true } : {}, _key: songKey(d.original_title, d.original_artist), _keys: allSongKeys(d), _label_match: labelMatch, ...pull ? { _pull: pull } : {}, ...parent ? { _parent: parent } : {} }
  }).select("id").single();
  if (error || !data) {
    console.error("phai-sinh-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "H\u1EC7 th\u1ED1ng ch\u01B0a s\u1EB5n s\xE0ng (thi\u1EBFu b\u1EA3ng d\u1EEF li\u1EC7u), vui l\xF2ng b\xE1o VIEENT." : "L\u1ED7i h\u1EC7 th\u1ED1ng, th\u1EED l\u1EA1i sau." }, { status: 500, headers: noStore });
  }
  const code = refCode(data.id);
  const mailP = sendPhaiSinhConfirmation(d, data.id, demo);
  const folderUrl = await keepPhaiSinhFiles(d, data.id, demo);
  if (folderUrl) await supabaseAdmin.from("phai_sinh_submissions").update({ payload: { ...d, ...demo ? { _demo: true } : {}, _key: songKey(d.original_title, d.original_artist), _keys: allSongKeys(d), _label_match: labelMatch, _drive: folderUrl, ...pull ? { _pull: pull } : {}, ...parent ? { _parent: parent } : {} } }).eq("id", data.id);
  const dupLine = dups.length ? `
\u26A0\uFE0F B\xE0i g\u1ED1c n\xE0y \u0111\xE3 c\xF3 ${dups.length} form tr\u01B0\u1EDBc (${dups.map((x) => x.status === "ticket" ? "\u0111\xE3 t\u1EA1o ticket" : "\u0111ang ch\u1EDD").join(", ")})${dups.some((x) => x.same_tracks.length) ? " \u2014 TR\xD9NG c\u1EA3 t\xEAn b\u1EA3n ph\xE1i sinh: " + esc([...new Set(dups.flatMap((x) => x.same_tracks))].slice(0, 5).join(", ")) : ""}.` : "";
  const notice = async () => {
    try {
      const chat = demo ? DEMO_TG_CHAT : arChatIds()[0];
      if (chat) {
        const lines = d.tracks.slice(0, 8).map((t) => `\u2022 ${esc(t.ten_bai)} (${esc(t.version)})${t.album ? ` \u2014 \u{1F4BF} ${esc(((d.albums || []).find((x) => x.id === t.album) || {}).name || "album")}` : ""}${(t.songs || []).length >= 2 ? ` \u2014 EP/Album ${t.songs.length} b\xE0i` : ""}`);
        await sendTelegramTo(chat, `<b>\u{1F3B6} Form Ph\xE1i sinh m\u1EDBi</b> \xB7 ${code}${parent ? ` (th\xEAm v\xE0o l\xF4 ${parent.code})` : ""}
${esc(d.sender_name)} \xB7 ${esc(d.label)}
${d.batch_type && d.batch_type !== "song" ? `L\xF4 ${d.batch_type === "chuyen_net" ? "CHUY\u1EC2N NET" : "KHO NH\u1EA0C"}: ${new Set(d.tracks.map((t) => t.orig_artist + "|" + t.orig_title)).size} b\xE0i g\u1ED1c` : `B\xE0i g\u1ED1c: ${esc(d.original_artist)} \u2013 ${esc(d.original_title)}`}
${d.tracks.length} b\u1EA3n ph\xE1i sinh:
${lines.join("\n")}${d.tracks.length > 8 ? `
\u2026v\xE0 ${d.tracks.length - 8} b\u1EA3n n\u1EEFa` : ""}${dupLine}${folderUrl ? `
\u{1F4C1} <a href="${esc(folderUrl)}">Th\u01B0 m\u1EE5c Drive</a>` : ""}${pull?.pending ? "\n\u23F3 \u0110ang t\u1EA3i file t\u1EEB link c\u1EE7a \u0111\u1ED1i t\xE1c v\xE0o th\u01B0 m\u1EE5c Drive \u2014 s\u1EBD c\xF3 th\xF4ng b\xE1o khi xong." : ""}${pull && pull.items.some((x) => x.status === "manual") ? `
\u270B ${pull.items.filter((x) => x.status === "manual").length} link kh\xF4ng ph\u1EA3i Drive \u2014 c\u1EA7n l\u1EA5y file tay.` : ""}
M\u1EDF: Tickets \u2192 Ph\xE1i sinh \u2192 H\u1ED9p th\u01B0 form.
\u{1F517} <a href="https://internal.vieent.com/tickets/phai-sinh/inbox?code=${code}">M\u1EDF form ${code} trong H\u1ED9p th\u01B0</a>`);
      }
    } catch (e) {
      console.error("phai-sinh-form notice failed:", e.message);
    }
  };
  const [emailed] = await Promise.all([mailP, logPhaiSinhRow(d, data.id, folderUrl, demo), notice()]);
  return NextResponse.json({ ok: true, id: data.id, code, emailed, ...demo ? { k: trackKey(code, data.id) } : {} }, { headers: noStore });
}
