// Round 782 — one place to post a NEW notice type to Telegram (server only).
//   postNotice("secret_santa", html)
// Routing: env TELEGRAM_NOTICE_<TYPE upper-case> = "chatId[:topicId],chatId[:topicId]" (e.g. TELEGRAM_NOTICE_SECRET_SANTA).
// No env = the main internal group (TELEGRAM_INTERNAL_CHAT_ID, topic TELEGRAM_THREAD_ID) exactly like the digests.
// Returns { ok, sent, error? }. Never throws.
import { sendTelegram, splitText } from "./telegram";

export function noticeRoutes(type) {
  const raw = String(process.env[`TELEGRAM_NOTICE_${String(type).toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`] || "");
  return raw.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const [chat, tp] = x.split(":"); return { chat, topic: tp ? parseInt(tp, 10) || null : null }; });
}

export async function postNotice(type, html, opts = {}) {
  try {
    const routes = opts.routes || noticeRoutes(type);
    if (!routes.length) return opts.onlyIfRouted ? { ok: true, sent: 0, skipped: true } : await sendTelegram(html);
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return { ok: false, error: "Chưa cấu hình TELEGRAM_BOT_TOKEN." };
    let sent = 0;
    for (const r of routes) {
      for (const part of splitText(html)) {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: r.chat, text: part, parse_mode: "HTML", disable_web_page_preview: true, ...(r.topic ? { message_thread_id: r.topic } : {}) }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || !j.ok) return { ok: false, sent, error: `Telegram (${r.chat}): ${j.description || res.status}` };
        sent += 1;
        await new Promise((ok) => setTimeout(ok, 1100));
      }
    }
    return { ok: true, sent };
  } catch (e) { return { ok: false, error: e.message }; }
}
