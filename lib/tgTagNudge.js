// Round 840 — "you were tagged and have not answered": opt-in hourly nudge with buttons.
//  • pushTagDms (tgLink.js) calls recordMentions() for every tagged linked person.
//  • the webhook calls markAnswered() when that person writes in the same chat + topic (any message = answered), so a quick reply cancels the nudge.
//  • cron /api/cron/tag-nudge (hourly): for each person with tg_links.tag_nudge = true and open mentions of the last 60 min that were not asked yet,
//    ONE private message "N tin tag chưa trả lời — nhắc lại không?" with [Nhắc lại] [Bỏ qua] [Tắt].  Buttons only change what Friday remembers.
import { supabaseAdmin as db } from "./supabaseAdmin";
import { sendOne, quietUntil } from "./tgOutbox";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const WINDOW_MIN = 60;
const vnShort = (iso) => new Date(new Date(iso).getTime() + 7 * 3600000).toISOString().slice(11, 16);

export async function recordMentions(m, text, links, url) {
  if (!db || !links?.length) return;
  const who = [m.from?.first_name, m.from?.last_name].filter(Boolean).join(" ") || m.from?.username || "Ai đó";
  const rows = links.filter((l) => l.tg_user_id !== m.from?.id).map((l) => ({
    chat_id: String(m.chat.id), thread_id: m.is_topic_message ? m.message_thread_id || null : null, msg_id: m.message_id,
    from_name: who, text: String(text).replace(/\s+/g, " ").slice(0, 300), url: url || null,
    tagged_profile_id: l.profile_id, tagged_tg_user_id: l.tg_user_id,
    created_at: new Date((m.date || Date.now() / 1000) * 1000).toISOString(),
  }));
  if (rows.length) await db.from("tg_mentions").upsert(rows, { onConflict: "chat_id,msg_id,tagged_profile_id", ignoreDuplicates: true });
}

// The tagged person wrote in the same chat + topic. Round 840b — only ONE tag is cleared per message:
//  • a direct reply to the tagging message → exactly that tag is answered;
//  • any other message → the most recent open tag of that topic (assumed to be what they are answering); older ones stay open and are asked about.
export async function markAnswered(m) {
  if (!db || !m.from?.id) return;
  const tid = m.is_topic_message ? m.message_thread_id || null : null;
  const open = () => {
    let q = db.from("tg_mentions").select("id").eq("tagged_tg_user_id", m.from.id).eq("chat_id", String(m.chat.id)).eq("status", "open");
    return tid == null ? q.is("thread_id", null) : q.eq("thread_id", tid);
  };
  const done = (ids) => db.from("tg_mentions").update({ status: "answered" }).in("id", ids);
  const rm = m.reply_to_message;
  const topicRoot = !!rm && (rm.forum_topic_created || rm.forum_topic_edited || rm.forum_topic_closed || rm.forum_topic_reopened || (m.message_thread_id && rm.message_id === m.message_thread_id));
  if (rm?.message_id && !topicRoot) {
    const { data } = await open().eq("msg_id", rm.message_id);
    if (data?.length) { await done(data.map((r) => r.id)); return; }
  }
  const { data: last } = await open().order("created_at", { ascending: false }).limit(1);
  if (last?.length) await done([last[0].id]);
}

export async function setTagNudge(tgUserId, arg) {
  const a = String(arg || "").trim().toLowerCase() || "on";
  if (!["on", "off"].includes(a)) return "Cú pháp: /tagnhac (bật) hoặc /tagnhac off (tắt) — mỗi giờ mình hỏi bạn có muốn nhắc lại các tin tag bạn mà chưa trả lời không.";
  const { data, error } = await db.from("tg_links").update({ tag_nudge: a === "on" }).eq("tg_user_id", tgUserId).select("tg_user_id");
  if (error) return "Lỗi: " + error.message;
  if (!data?.length) return "Bạn chưa liên kết. Gõ /link email-đăng-nhập-app trước.";
  return a === "on" ? "✅ Đã bật: mỗi giờ, nếu có tin tag bạn trong 60 phút qua mà bạn chưa trả lời, mình hỏi trước rồi mới liệt kê. Tắt bằng /tagnhac off." : "Đã tắt nhắc tin tag chưa trả lời. Bật lại bằng /tagnhac.";
}

// hourly. One question per person; asked_at stops a second question about the same messages.
export async function runTagNudge() {
  const res = { people: 0, asked: 0, blocked: 0, quiet: 0 };
  if (!db) return res;
  const since = new Date(Date.now() - WINDOW_MIN * 60000).toISOString();
  const { data: open } = await db.from("tg_mentions").select("id, tagged_profile_id").eq("status", "open").is("asked_at", null).gte("created_at", since).limit(500);
  const by = {};
  for (const r of open || []) (by[r.tagged_profile_id] ||= []).push(r.id);
  const ids = Object.keys(by);
  if (!ids.length) return res;
  let { data: links, error } = await db.from("tg_links").select("profile_id, dm_chat_id, tag_nudge, quiet_from, quiet_to, quiet_weekend").in("profile_id", ids);
  if (error) return { ...res, error: error.message };
  for (const lk of links || []) {
    if (lk.tag_nudge !== true) continue;
    if (quietUntil(lk)) { res.quiet += 1; continue; }
    res.people += 1;
    const out = await sendOne(lk.dm_chat_id, `🔔 Bạn có <b>${by[lk.profile_id].length}</b> tin tag trong 60 phút qua mà bạn chưa trả lời trong nhóm. Mình nhắc lại nội dung nhé?`,
      { inline_keyboard: [[{ text: "✅ Nhắc lại", callback_data: "mn:s" }, { text: "🙈 Bỏ qua", callback_data: "mn:x" }], [{ text: "🔕 Tắt nhắc này", callback_data: "mn:o" }]] });
    if (out.ok) { res.asked += 1; await db.from("tg_mentions").update({ asked_at: new Date().toISOString() }).in("id", by[lk.profile_id]); } else if (out.blocked) res.blocked += 1;
  }
  return res;
}

// callback "mn:s" (show) | "mn:x" (skip) | "mn:o" (turn off). Returns { answer, edit }.
export async function handleNudgeCb(_db, cb, linkedProfile) {
  const act = String(cb.data || "").split(":")[1];
  const lk = await linkedProfile(cb.from.id).catch(() => null);
  if (!lk) return { answer: "Bạn chưa liên kết." };
  if (act === "o") { await db.from("tg_links").update({ tag_nudge: false }).eq("profile_id", lk.profile_id); return { answer: "Đã tắt", edit: "🔕 Đã tắt nhắc tin tag chưa trả lời. Bật lại bằng /tagnhac." }; }
  const since = new Date(Date.now() - 3 * WINDOW_MIN * 60000).toISOString();   // the batch asked about is at most ~1-2 h old
  const { data: rows } = await db.from("tg_mentions").select("id, from_name, text, url, created_at").eq("tagged_profile_id", lk.profile_id).eq("status", "open").gte("created_at", since).order("created_at");
  if (act === "x") { if (rows?.length) await db.from("tg_mentions").update({ status: "dismissed" }).in("id", rows.map((r) => r.id)); return { answer: "Bỏ qua 🙈", edit: "🙈 Đã bỏ qua." }; }
  if (!rows?.length) return { answer: "Bạn đã trả lời hết rồi ✅", edit: "✅ Không còn tin tag nào chưa trả lời." };
  const lines = rows.slice(0, 10).map((r) => `• ${vnShort(r.created_at)} <b>${esc(r.from_name || "?")}</b>: ${esc(String(r.text || "").slice(0, 110))}${r.url ? ` — <a href="${esc(r.url)}">mở</a>` : ""}`);
  return { answer: "Đây ạ", edit: `<b>🔔 Tin tag bạn chưa trả lời (${rows.length})</b>\n${lines.join("\n")}${rows.length > 10 ? `\n<i>… và ${rows.length - 10} tin nữa</i>` : ""}` };
}
