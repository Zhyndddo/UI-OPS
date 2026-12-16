// Round 753 — PUBLIC Phái sinh form submission (no login). Stored in phai_sinh_submissions; AR turns it into tickets from /tickets/phai-sinh/inbox.
// A small per-IP brake, everything re-validated here, AR group gets a Telegram notice.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { cleanPhaiSinhForm } from "../../../lib/phaiSinhForm";
import { matchLabelNames } from "../../../lib/phaiSinhCatalog";
import { readRightsToken } from "../../../lib/rightsToken";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { sendTelegramTo } from "../../../lib/telegram";
import { arChatIds } from "../../../lib/tgChats";
import { songKey, allSongKeys, refCode, findPhaiSinhDuplicates, sendPhaiSinhConfirmation, logPhaiSinhRow, keepPhaiSinhFiles } from "../../../lib/phaiSinhNotify";
import { buildPullPlan } from "../../../lib/phaiSinhPull";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("psform:" + ip) >= 6) return NextResponse.json({ error: "Bạn gửi quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const ci = cleanPhaiSinhForm(body.form);
  if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
  const d = ci.data;
  // Round 757 — signed per-release link: the original song comes from the database, whatever the browser sent
  if (body.token) {
    const rid = readRightsToken(String(body.token));
    if (!rid) return NextResponse.json({ error: "Link không hợp lệ hoặc đã hết hạn. Vui lòng xin lại link từ VIEENT." }, { status: 400, headers: noStore });
    const { data: rel } = await supabaseAdmin.from("releases").select("title, main_artist, did").eq("id", rid).maybeSingle();
    if (!rel) return NextResponse.json({ error: "Không tìm thấy sản phẩm gốc." }, { status: 400, headers: noStore });
    d.original_title = rel.title || d.original_title; d.original_artist = rel.main_artist || d.original_artist; d.original_did = rel.did || d.original_did; d.release_id = rid;
  }
  await addHit("psform:" + ip);
  const dups = await findPhaiSinhDuplicates(supabaseAdmin, d, null);   // Round 754 — only warns AR, never blocks the sender
  let labelMatch = false;
  try { labelMatch = (await matchLabelNames(supabaseAdmin, d.label)).length > 0; } catch (e) { /* informational only */ }
  let parent = null;   // Round 765 — an earlier form of the same label + same e-mail: this one is added to its batch
  if (d.parent) {
    const { data: prev } = await supabaseAdmin.from("phai_sinh_submissions").select("id, label, contact_email").ilike("contact_email", d.contact_email.replace(/[%_]/g, "")).order("created_at", { ascending: false }).limit(60);
    const hit = (prev || []).find((r) => refCode(r.id) === d.parent && String(r.label || "").trim().toLowerCase() === d.label.toLowerCase() && String(r.contact_email || "").toLowerCase() === d.contact_email);
    if (hit) parent = { id: hit.id, code: d.parent };
  }
  const pull = buildPullPlan(d);   // Round 764 — Drive links to copy into the form folder later (cron)
  const { data, error } = await supabaseAdmin.from("phai_sinh_submissions").insert({
    sender_name: d.sender_name, sender_role: d.sender_role || null, contact_email: d.contact_email, label: d.label,
    original_title: d.original_title, original_artist: d.original_artist, payload: { ...d, _key: songKey(d.original_title, d.original_artist), _keys: allSongKeys(d), _label_match: labelMatch, ...(pull ? { _pull: pull } : {}), ...(parent ? { _parent: parent } : {}) },
  }).select("id").single();
  if (error || !data) {
    console.error("phai-sinh-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu), vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  }
  const code = refCode(data.id);
  const folderUrl = await keepPhaiSinhFiles(d, data.id);   // uploaded files -> permanent folder (best effort)
  if (folderUrl) await supabaseAdmin.from("phai_sinh_submissions").update({ payload: { ...d, _key: songKey(d.original_title, d.original_artist), _keys: allSongKeys(d), _label_match: labelMatch, _drive: folderUrl, ...(pull ? { _pull: pull } : {}), ...(parent ? { _parent: parent } : {}) } }).eq("id", data.id);
  const dupLine = dups.length ? `\n⚠️ Bài gốc này đã có ${dups.length} form trước (${dups.map((x) => (x.status === "ticket" ? "đã tạo ticket" : "đang chờ")).join(", ")})${dups.some((x) => x.same_tracks.length) ? " — TRÙNG cả tên bản phái sinh: " + esc([...new Set(dups.flatMap((x) => x.same_tracks))].slice(0, 5).join(", ")) : ""}.` : "";
  const notice = async () => {   // AR notice (never blocks the submission)
    try {
      const chat = arChatIds()[0];
      if (chat) {
        const lines = d.tracks.slice(0, 8).map((t) => `• ${esc(t.ten_bai)} (${esc(t.version)})${t.album ? ` — 💿 ${esc(((d.albums || []).find((x) => x.id === t.album) || {}).name || "album")}` : ""}${(t.songs || []).length >= 2 ? ` — EP/Album ${t.songs.length} bài` : ""}`);
        await sendTelegramTo(chat, `<b>🎶 Form Phái sinh mới</b> · ${code}${parent ? ` (thêm vào lô ${parent.code})` : ""}\n${esc(d.sender_name)} · ${esc(d.label)}\n${d.batch_type && d.batch_type !== "song" ? `Lô ${d.batch_type === "chuyen_net" ? "CHUYỂN NET" : "KHO NHẠC"}: ${new Set(d.tracks.map((t) => t.orig_artist + "|" + t.orig_title)).size} bài gốc` : `Bài gốc: ${esc(d.original_artist)} – ${esc(d.original_title)}`}\n${d.tracks.length} bản phái sinh:\n${lines.join("\n")}${d.tracks.length > 8 ? `\n…và ${d.tracks.length - 8} bản nữa` : ""}${dupLine}${folderUrl ? `\n📁 <a href="${esc(folderUrl)}">Thư mục Drive</a>` : ""}${pull?.pending ? "\n⏳ Đang tải file từ link của đối tác vào thư mục Drive — sẽ có thông báo khi xong." : ""}${pull && pull.items.some((x) => x.status === "manual") ? `\n✋ ${pull.items.filter((x) => x.status === "manual").length} link không phải Drive — cần lấy file tay.` : ""}\nMở: Tickets → Phái sinh → Hộp thư form.\n🔗 <a href="https://internal.vieent.com/tickets/phai-sinh/inbox?code=${code}">Mở form ${code} trong Hộp thư</a>`);
      }
    } catch (e) { console.error("phai-sinh-form notice failed:", e.message); }
  };
  // email to the sender + Drive log row + Telegram run at the same time; each is best effort
  const [emailed] = await Promise.all([sendPhaiSinhConfirmation(d, data.id), logPhaiSinhRow(d, data.id, folderUrl), notice()]);
  return NextResponse.json({ ok: true, id: data.id, code, emailed }, { headers: noStore });
}
