// Round 738 — after "Send Upload" on the web: optionally post the request in the Upload group, tagging the Upload PICs
// (default Hiếu + Tâm = env FRIDAY_UPLOAD_ASK_NAMES), in the same layout people write by hand:
//   <tags> ơi gửi Upload nha / Label: X / Title - Artist / Phát hành: 19h30 14.10.2026 / Link data: <drive> / (who sent it)
// Where: chat = TELEGRAM_UPLOAD_CHAT_ID (optional) else the main internal group; topic = FRIDAY_UPLOAD_NOTICE_THREAD_ID (optional) else the
// first id of FRIDAY_UPLOAD_ASK_THREADS (the uploads topic) else the group's main chat. Best effort: never blocks the upload itself.
import { findPic, norm } from "./chatParse";
import { loadPeople } from "./tgIntake";
import { mainChatId } from "./tgChats";
import { stripLabelPrefix } from "./labelHelpers";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const askNames = () => String(process.env.FRIDAY_UPLOAD_ASK_NAMES || "hiếu,tâm").split(",").map((s) => s.trim()).filter(Boolean);

export const uploadNoticeConfigured = () => !!(process.env.TELEGRAM_BOT_TOKEN && (process.env.TELEGRAM_UPLOAD_CHAT_ID || mainChatId()));

// "19:00:00" + "2026-10-14" -> "19h 14.10.2026" (the shapes the group already uses and Friday's parser reads)
export function whenText(date, time) {
  const [y, m, d] = String(date || "").split("-");
  const day = y && m && d ? `${d}.${m}.${y}` : "";
  const t = /^(\d{1,2}):(\d{2})/.exec(String(time || ""));
  const hh = t ? `${Number(t[1])}h${t[2] === "00" ? "" : t[2]}` : "";
  return [hh, day].filter(Boolean).join(" ");
}

export function buildUploadNotice({ rel, tagsHtml, sender }) {
  const artists = String(rel.main_artist || "").trim();
  const lines = [
    `${tagsHtml} ơi gửi Upload nha`,
    rel.label ? `Label: ${esc(stripLabelPrefix(rel.label))}` : "",
    `<b>${esc(rel.title)}</b>${artists ? ` - ${esc(artists)}` : ""}`,
    rel.release_date ? `Phát hành: ${esc(whenText(rel.release_date, rel.release_time))}` : "",
    /^https?:\/\//i.test(String(rel.drive_link || "").trim()) ? `Link data: ${esc(String(rel.drive_link).trim().split(/\s+/)[0])}` : "",
    /^https?:\/\//i.test(String(rel.link_lbm || "").trim()) ? `Link LBM: ${esc(String(rel.link_lbm).trim().split(/\s+/)[0])}` : "",
    rel.did ? `DID: ${esc(rel.did)}` : "",
    sender ? `(gửi từ web bởi ${esc(sender)})` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

// tags for the Upload PICs: @username when the person did /link (and we know the username), else a tg://user mention, else the bare name
export async function uploadTags(db) {
  const people = await loadPeople(db).catch(() => []);
  const out = [], plain = [];
  for (const name of askNames()) {
    const pic = findPic(`${name} ơi`, people);
    const p = pic.profile;
    if (!p) { out.push(`<b>${esc(name.charAt(0).toUpperCase() + name.slice(1))}</b>`); plain.push(name); continue; }
    const { data: lk } = await db.from("tg_links").select("tg_user_id, tg_username").eq("profile_id", p.id).maybeSingle().catch(() => ({ data: null }));
    if (lk?.tg_username) out.push(`@${esc(lk.tg_username)}`);
    else if (lk?.tg_user_id) out.push(`<a href="tg://user?id=${lk.tg_user_id}">${esc(String(p.name).split(/\s+/).pop())}</a>`);
    else { out.push(`<b>${esc(String(p.name).split(/\s+/).pop())}</b>`); plain.push(p.name); }
  }
  return { html: out.join(" "), untagged: plain };
}

export async function postUploadNotice(db, releaseId, senderName) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = String(process.env.TELEGRAM_UPLOAD_CHAT_ID || "").trim() || mainChatId();
  if (!token || !chat) return { ok: false, error: "Telegram is not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_INTERNAL_CHAT_ID)." };
  const { data: rel } = await db.from("releases").select("id, did, title, main_artist, label, release_date, release_time, drive_link, link_lbm").eq("id", releaseId).maybeSingle();
  if (!rel) return { ok: false, error: "Release not found." };
  const tags = await uploadTags(db);
  const text = buildUploadNotice({ rel, tagsHtml: tags.html, sender: senderName });
  const thread = parseInt(process.env.FRIDAY_UPLOAD_NOTICE_THREAD_ID || String(process.env.FRIDAY_UPLOAD_ASK_THREADS || "").split(",")[0] || "", 10) || null;
  const body = { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...(thread ? { message_thread_id: thread } : {}) };
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) return { ok: false, error: j.description || `Telegram answered ${res.status}` };
    return { ok: true, untagged: tags.untagged, topic: !!thread };
  } catch (e) { return { ok: false, error: e.message }; }
}
