// Round 751 — weekly nudge in the AR group: products that still have no rights declaration.
//   GET /api/cron/rights-nudge   (pg_cron, Monday 09:00 VN)   Authorization: Bearer <CRON_SECRET>
// Posts only when there is something missing.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { sendTelegramTo } from "../../../../lib/telegram";
import { arChatIds } from "../../../../lib/tgChats";
import { noRightsRows, noRightsHtml } from "../../../../lib/tgNoRights";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || (request.headers.get("authorization") || "") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  const chat = arChatIds()[0];
  if (!chat) return NextResponse.json({ skipped: "TELEGRAM_AR_CHAT_IDS not set." });
  const rows = await noRightsRows(supabaseAdmin);
  if (!rows.length) return NextResponse.json({ skipped: "Nothing missing.", count: 0 });
  const res = await sendTelegramTo(chat, noRightsHtml(rows, { title: "📝 Nhắc tuần này: chưa có xác nhận bản quyền" }));
  return NextResponse.json({ count: rows.length, ...res }, { status: res.ok ? 200 : 502 });
}
