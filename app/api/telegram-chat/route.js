// Round 750 — read-only Telegram chat window inside the app. Reads Friday's own log (tg_chat_log); nothing is sent to Telegram.
// Who may read a group: the caller must have linked their account to Friday (/link) AND be a member of that group (checked live with
// getChatMember, cached 5 min). dev accounts may read both (support). The table itself stays closed to the browser.
import { NextResponse } from "next/server";
import { getCallerProfile, supabaseAdmin } from "../../../lib/supabaseAdmin";
import { arChatIds, internalChatIds } from "../../../lib/tgChats";

export const maxDuration = 20;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const LABEL = { ar: "AR (Artist)", ops: "Ops" };
const memberCache = new Map();   // `${tgUser}:${chatId}` -> { ok, at }

async function isMember(token, chatId, userId) {
  const key = `${userId}:${chatId}`, hit = memberCache.get(key);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.ok;
  let ok = false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getChatMember`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, user_id: userId }) });
    const j = await r.json();
    ok = !!j.ok && ["creator", "administrator", "member", "restricted"].includes(j.result?.status);
  } catch (e) { ok = false; }
  memberCache.set(key, { ok, at: Date.now() });
  return ok;
}

export async function POST(request) {
  const caller = await getCallerProfile(request);
  if (!caller) return NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore });
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ error: "Friday chưa được cấu hình." }, { status: 500, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }

  const groups = { ar: arChatIds(), ops: internalChatIds() };
  const isDev = caller.role === "dev";
  let tgUser = null;
  if (!isDev) {
    const { data: link } = await supabaseAdmin.from("tg_links").select("tg_user_id").eq("profile_id", caller.id).maybeSingle();
    if (!link) return NextResponse.json({ error: "unlinked" }, { status: 403, headers: noStore });
    tgUser = link.tg_user_id;
  }
  const allowed = [];
  for (const k of ["ar", "ops"]) {
    if (!groups[k].length) continue;
    if (isDev || (await Promise.all(groups[k].map((id) => isMember(token, id, tgUser)))).some(Boolean)) allowed.push(k);
  }
  const chats = allowed.map((k) => ({ key: k, label: LABEL[k] }));
  const chat = allowed.includes(body.chat) ? body.chat : allowed[0];
  if (!chat) return NextResponse.json({ chats: [], messages: [], threads: [] }, { headers: noStore });

  const ids = groups[chat];
  const thread = Number.isInteger(body.thread) ? body.thread : null;   // 0 = General (no topic)
  const after = Number.isInteger(body.after) && body.after > 0 ? body.after : 0;
  const before = Number.isInteger(body.before) && body.before > 0 ? body.before : 0;
  let q = supabaseAdmin.from("tg_chat_log").select("id, chat_id, thread_id, msg_id, sender, text, sent_at").in("chat_id", ids);
  if (thread === 0) q = q.is("thread_id", null); else if (thread) q = q.eq("thread_id", thread);
  if (after) q = q.gt("id", after).order("id", { ascending: true }).limit(200);
  else { if (before) q = q.lt("id", before); q = q.order("id", { ascending: false }).limit(80); }
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: "Lỗi hệ thống, thử lại sau." }, { status: 500, headers: noStore });
  const messages = (after ? data : [...(data || [])].reverse()).map((m) => ({ id: m.id, thread_id: m.thread_id, sender: m.sender, text: m.text, at: m.sent_at }));

  let threads = [];
  if (!after && !before) {   // topic list = topics seen in the last 7 days
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data: th } = await supabaseAdmin.from("tg_chat_log").select("thread_id").in("chat_id", ids).gte("sent_at", since).limit(5000);
    const c = new Map(); for (const r of th || []) c.set(r.thread_id || 0, (c.get(r.thread_id || 0) || 0) + 1);
    threads = [...c.entries()].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
  }
  return NextResponse.json({ chats, chat, messages, threads }, { headers: noStore });
}
