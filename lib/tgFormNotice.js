// Round 727 — each rights/info form submission: (1) one row in the Drive log sheet (Apps Script v13, action declLogRow),
// (2) a short Friday message in the AR group (TELEGRAM_AR_CHAT_IDS), in the topic FRIDAY_AR_FORM_THREAD_ID (optional; no topic = the group's main chat).
// Best effort: a failure here never affects the artist's submission.
import { arChatIds } from "./tgChats";
import { callDriveDemoAware, DEMO_TG_CHAT } from "./demoMode";   // Round 858 — r.demo: demo log sheet + the test chat only

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SITE = "https://internal.vieent.com";
const link = (url, label) => (url ? `<a href="${esc(url)}">${esc(label)}</a>` : "");

export async function logAndNotifyDeclaration(r) {
  const out = { logged: false, sent: 0 };
  let sheetUrl = "";
  try {
    const j = await callDriveDemoAware(!!r.demo, { action: "declLogRow", row: r }, 15000);
    if (j?.ok) { out.logged = true; sheetUrl = j.sheetUrl || ""; } else console.error("[form-notice] log failed:", j?.error);
  } catch (e) { console.error("[form-notice] log error:", e.message); }
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN, arChats = arChatIds();
    // Round 766 — extra group(s) that also get this notice (no topic): env TELEGRAM_FORM_NOTICE_CHAT_IDS, default the group the owner added on 7 Dec 2026
    // Round 769 — each entry is "<chatId>" or "<chatId>:<topicId>", comma separated, e.g. "-1005989326510:274,-1001234567890:12". No ":topic" = TELEGRAM_FORM_NOTICE_THREAD_ID (default 274).
    const defTopic = parseInt(process.env.TELEGRAM_FORM_NOTICE_THREAD_ID ?? "274", 10) || null;
    const topicOf = new Map();
    const extraChats = String(process.env.TELEGRAM_FORM_NOTICE_CHAT_IDS ?? "-1005989326510:274").split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const [id, tp] = x.split(":"); topicOf.set(id, tp ? parseInt(tp, 10) || null : defTopic); return id; }).filter((id) => !arChats.includes(id));
    const chats = r.demo ? [DEMO_TG_CHAT] : [...arChats, ...extraChats];
    if (!token || !chats.length) return out;
    // Round 773 — the Drive folder we made (the product folder; before a product is linked: the temporary inbox folder of the uploaded files) + the ticket
    let folderUrl = r.folderUrl || "", folderLabel = "Thư mục Drive";
    if (!folderUrl && r.inboxKey) {
      try { const j = await callDriveDemoAware(!!r.demo, { action: "inboxInfo", inboxKey: r.inboxKey }, 12000); if (j?.ok && j.url) { folderUrl = j.url; folderLabel = "Thư mục Drive (tạm, chưa gắn sản phẩm)"; } } catch (e) { /* best effort */ }
    }
    const ticketUrl = r.id && !r.demo ? `${SITE}/tickets/khai-bao-ban-quyen?id=${encodeURIComponent(r.id)}` : "";
    const thread = parseInt(process.env.FRIDAY_AR_FORM_THREAD_ID || "", 10) || null;
    const lines = [
      `${r.demo ? "🧪 <b>DEMO</b> " : ""}📝 <b>Khai báo mới${r.replaced ? " (thay khai báo cũ)" : ""}</b>`,
      `<b>${esc(r.title)}</b> — ${esc(r.performer)}${r.type ? ` · ${esc(r.type)}` : ""}${r.releaseDate ? ` · phát hành ${esc(r.releaseDate)}` : ""}`,
      r.label ? `Label: ${esc(r.label)}` : "",
      `Người gửi: ${esc(r.sender)}${r.role ? ` (${esc(r.role)})` : ""}${r.email ? ` · ${esc(r.email)}` : ""}`,
      [link(r.pdfUrl, "PDF bản quyền"), link(r.infoPdfUrl, "PDF thông tin"), link(folderUrl, folderLabel), link(ticketUrl, "Ticket"), link(sheetUrl, "Excel log")].filter(Boolean).join(" · "),
      ...(Array.isArray(r.linkLines) ? r.linkLines : []),
    ].filter(Boolean);
    for (const chat of chats) {
      const body = { chat_id: chat, text: lines.join("\n"), parse_mode: "HTML", disable_web_page_preview: true, ...((arChats.includes(chat) ? thread : topicOf.get(chat)) ? { message_thread_id: arChats.includes(chat) ? thread : topicOf.get(chat) } : {}) };
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const jj = await res.json().catch(() => ({}));
      if (res.ok && jj.ok) out.sent += 1; else console.error("[form-notice] telegram:", jj.description || res.status);
    }
  } catch (e) { console.error("[form-notice] telegram error:", e.message); }
  return out;
}
