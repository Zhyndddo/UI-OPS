// Round 758 — nudge in the AR group: public Phái sinh forms still waiting (status "new") for 2 days or more.
//   GET /api/cron/phai-sinh-nudge   (pg_cron, Mon–Fri 09:15 VN)   Authorization: Bearer <CRON_SECRET>
// Posts only when something is waiting; the oldest come first.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { sendTelegramTo } from "../../../../lib/telegram";
import { arChatIds } from "../../../../lib/tgChats";
import { refCode, eh } from "../../../../lib/phaiSinhNotify";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const MIN_DAYS = 2;

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || (request.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  const chat = arChatIds()[0];
  if (!chat) return NextResponse.json({ skipped: "TELEGRAM_AR_CHAT_IDS not set." });
  const before = new Date(Date.now() - MIN_DAYS * 86400000).toISOString();
  let { data, error } = await supabaseAdmin.from("phai_sinh_submissions").select("id, created_at, sender_name, label, original_title, original_artist, payload").eq("status", "new").lte("created_at", before).order("created_at", { ascending: true }).limit(50);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  data = (data || []).filter((r) => !(r.payload && r.payload._demo));   // Round 854 — demo forms never nudge the AR group
  if (!data?.length) return NextResponse.json({ skipped: "Nothing waiting.", count: 0 });
  const lines = data.slice(0, 10).map((r) => {
    const days = Math.floor((Date.now() - new Date(r.created_at).getTime()) / 86400000);
    return `• ${refCode(r.id)} · ${eh(r.original_artist)} – ${eh(r.original_title)} · ${(r.payload?.tracks || []).length} bản · ${eh(r.sender_name)} (${eh(r.label)}) · ${days} ngày`;
  });
  const res = await sendTelegramTo(chat, `<b>📥 Nhắc: ${data.length} form Phái sinh đang chờ AR</b> (từ ${MIN_DAYS} ngày trở lên)\n${lines.join("\n")}${data.length > 10 ? `\n…và ${data.length - 10} form nữa` : ""}\nMở: Tickets → Phái sinh → Hộp thư form.`);
  return NextResponse.json({ count: data.length, ...res }, { status: res.ok ? 200 : 502 });
}
