// Round 740 — recap sent to a person's DM (so nobody spams a group). /recap in a DM with Friday: pick AR group, Ops group or both,
// today or yesterday. Only people who are actually members of a group get that group's recap (checked live with getChatMember),
// so no link is needed and nobody sees a group they are not in. Every topic of the group is included (no thread filter).
import { arChatIds, internalChatIds } from "./tgChats";
import { arRecapHtml } from "./tgArRecap";
import { vnDayStart, vnDateLabel, loadMessages, analyse, aiSummary, renderRecapTelegram } from "./tgRecap";
import { loadIntakes, renderIntakeBlock } from "./tgIntake";
import { loadTags, renderTagBlock } from "./tgTags";
import { addOwners } from "./tgOwners";

export const RECAP_KEYBOARD = {
  inline_keyboard: [
    [{ text: "AR · hôm nay", callback_data: "rc:ar:t" }, { text: "Ops · hôm nay", callback_data: "rc:ops:t" }, { text: "Cả hai · hôm nay", callback_data: "rc:both:t" }],
    [{ text: "AR · hôm qua", callback_data: "rc:ar:y" }, { text: "Ops · hôm qua", callback_data: "rc:ops:y" }, { text: "Cả hai · hôm qua", callback_data: "rc:both:y" }],
  ],
};

// "ar" | "ops" | "both" | null from free text (/recap artist hôm qua ...)
export function parseRecapArgs(arg) {
  const t = String(arg || "").toLowerCase();
  const ar = /\b(ar|artist)\b/.test(t), ops = /\bops?\b/.test(t), both = /\b(both|all|cả hai|ca hai|hai)\b/.test(t) || (ar && ops);
  return { which: both ? "both" : ar ? "ar" : ops ? "ops" : null, yesterday: /hôm qua|hom qua|yesterday|\bqua\b/.test(t) };
}

async function isMember(token, chatId, userId) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getChatMember`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, user_id: userId }) });
    const j = await r.json();
    return !!j.ok && ["creator", "administrator", "member", "restricted"].includes(j.result?.status);
  } catch (e) { return false; }
}

async function opsRecapHtml(db, yesterday) {
  const now = new Date(), from = vnDayStart(yesterday ? 1 : 0, now), to = yesterday ? vnDayStart(0, now) : now;
  const msgs = await loadMessages(db, from, to, internalChatIds());
  const ai = await aiSummary(msgs);
  const an = analyse(msgs);
  await addOwners(db, an.open.slice(-6)).catch(() => {});
  const intakeBlock = renderIntakeBlock(await loadIntakes(db, from.toISOString(), to.toISOString()).catch(() => []));
  const tagBlock = renderTagBlock(await loadTags(db, from.toISOString(), to.toISOString()).catch(() => []));
  return "<b>🛠 OPS</b>\n" + renderRecapTelegram(an, vnDateLabel(from) + (yesterday ? "" : " (đến giờ)"), ai) + (intakeBlock ? "\n\n" + intakeBlock : "") + (tagBlock ? "\n\n" + tagBlock : "");
}

// Returns the HTML to send to the asker's DM.
export async function dmRecapHtml(db, token, userId, which, yesterday) {
  const wantAr = which === "ar" || which === "both", wantOps = which === "ops" || which === "both";
  const parts = [], denied = [];
  if (wantAr) {
    const ids = arChatIds();
    if (!ids.length) denied.push("AR (chưa cấu hình nhóm)");
    else if (!(await Promise.all(ids.map((id) => isMember(token, id, userId)))).some(Boolean)) denied.push("AR (bạn chưa ở trong nhóm này)");
    else parts.push(await arRecapHtml(db, yesterday));
  }
  if (wantOps) {
    const ids = internalChatIds();
    if (!ids.length) denied.push("Ops (chưa cấu hình nhóm)");
    else if (!(await Promise.all(ids.map((id) => isMember(token, id, userId)))).some(Boolean)) denied.push("Ops (bạn chưa ở trong nhóm này)");
    else parts.push(await opsRecapHtml(db, yesterday));
  }
  if (denied.length) parts.push("⚠️ Không có recap cho: " + denied.join("; "));
  return parts.join("\n\n━━━━━━━━━━\n\n");
}

export async function handleRecapCb(db, token, cb) {   // rc:<ar|ops|both>:<t|y>
  const [, which, d] = String(cb.data || "").split(":");
  if (!["ar", "ops", "both"].includes(which)) return { answer: "Lỗi." };
  const html = await dmRecapHtml(db, token, cb.from.id, which, d === "y");
  return { answer: "Đang gửi…", send: html };
}
