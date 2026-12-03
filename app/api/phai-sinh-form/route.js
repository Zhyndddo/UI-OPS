// Round 753 — PUBLIC Phái sinh form submission (no login). Stored in phai_sinh_submissions; AR turns it into tickets from /tickets/phai-sinh/inbox.
// A small per-IP brake, everything re-validated here, AR group gets a Telegram notice.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { cleanPhaiSinhForm } from "../../../lib/phaiSinhForm";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";
import { sendTelegramTo } from "../../../lib/telegram";
import { arChatIds } from "../../../lib/tgChats";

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
  const { data, error } = await supabaseAdmin.from("phai_sinh_submissions").insert({
    sender_name: d.sender_name, sender_role: d.sender_role || null, contact_email: d.contact_email, label: d.label,
    original_title: d.original_title, original_artist: d.original_artist, payload: d,
  }).select("id").single();
  if (error || !data) {
    console.error("phai-sinh-form insert failed:", error?.message);
    const missing = /relation .* does not exist|Could not find the table/i.test(error?.message || "");
    return NextResponse.json({ error: missing ? "Hệ thống chưa sẵn sàng (thiếu bảng dữ liệu), vui lòng báo VIEENT." : "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  }
  try {   // AR notice (never blocks the submission)
    const chat = arChatIds()[0];
    if (chat) {
      const lines = d.tracks.slice(0, 8).map((t) => `• ${esc(t.ten_bai)} (${esc(t.version)})`);
      await sendTelegramTo(chat, `<b>🎶 Form Phái sinh mới</b>\n${esc(d.sender_name)} · ${esc(d.label)}\nBài gốc: ${esc(d.original_artist)} – ${esc(d.original_title)}\n${d.tracks.length} bản phái sinh:\n${lines.join("\n")}${d.tracks.length > 8 ? `\n…và ${d.tracks.length - 8} bản nữa` : ""}\nMở: Tickets → Phái sinh → Hộp thư form.`);
    }
  } catch (e) { console.error("phai-sinh-form notice failed:", e.message); }
  return NextResponse.json({ ok: true, id: data.id }, { headers: noStore });
}
