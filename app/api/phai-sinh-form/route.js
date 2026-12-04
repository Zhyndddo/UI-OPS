// Round 753 — PUBLIC Phái sinh form submission (no login). Stored in phai_sinh_submissions; AR turns it into tickets from /tickets/phai-sinh/inbox.
// A small per-IP brake, everything re-validated here, AR group gets a Telegram notice.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { cleanPhaiSinhForm } from "../../../lib/phaiSinhForm";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { sendTelegramTo } from "../../../lib/telegram";
import { arChatIds } from "../../../lib/tgChats";
import { songKey, refCode, findPhaiSinhDuplicates, sendPhaiSinhConfirmation, logPhaiSinhRow } from "../../../lib/phaiSinhNotify";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (countHits("psform:" + ip) >= 6) return NextResponse.json({ error: "Bạn gửi quá nhiều lần, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const ci = cleanPhaiSinhForm(body.form);
  if (!ci.ok) return NextResponse.json({ error: ci.error }, { status: 400, headers: noStore });
  const d = ci.data;
  addHit("psform:" + ip);
  const dups = await findPhaiSinhDuplicates(supabaseAdmin, d, null);   // Round 754 — only warns AR, never blocks the sender
  const { data, error } = await supabaseAdmin.from("phai_sinh_submissions").insert({
    sender_name: d.sender_name, sender_role: d.sender_role || null, contact_email: d.contact_email, label: d.label,
    original_title: d.original_title, original_artist: d.original_artist, payload: { ...d, _key: songKey(d.original_title, d.original_artist) },
  }).select("id").single();
  if (error || !data) {
    console.error("phai-sinh-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu), vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  }
  const code = refCode(data.id);
  const dupLine = dups.length ? `\n⚠️ Bài gốc này đã có ${dups.length} form trước (${dups.map((x) => (x.status === "ticket" ? "đã tạo ticket" : "đang chờ")).join(", ")})${dups.some((x) => x.same_tracks.length) ? " — TRÙNG cả tên bản phái sinh: " + esc([...new Set(dups.flatMap((x) => x.same_tracks))].slice(0, 5).join(", ")) : ""}.` : "";
  const notice = async () => {   // AR notice (never blocks the submission)
    try {
      const chat = arChatIds()[0];
      if (chat) {
        const lines = d.tracks.slice(0, 8).map((t) => `• ${esc(t.ten_bai)} (${esc(t.version)})`);
        await sendTelegramTo(chat, `<b>🎶 Form Phái sinh mới</b> · ${code}\n${esc(d.sender_name)} · ${esc(d.label)}\nBài gốc: ${esc(d.original_artist)} – ${esc(d.original_title)}\n${d.tracks.length} bản phái sinh:\n${lines.join("\n")}${d.tracks.length > 8 ? `\n…và ${d.tracks.length - 8} bản nữa` : ""}${dupLine}\nMở: Tickets → Phái sinh → Hộp thư form.`);
      }
    } catch (e) { console.error("phai-sinh-form notice failed:", e.message); }
  };
  // email to the sender + Drive log row + Telegram run at the same time; each is best effort
  const [emailed] = await Promise.all([sendPhaiSinhConfirmation(d, data.id), logPhaiSinhRow(d, data.id), notice()]);
  return NextResponse.json({ ok: true, id: data.id, code, emailed }, { headers: noStore });
}
