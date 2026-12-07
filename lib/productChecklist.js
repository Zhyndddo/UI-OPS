// Round 785 — one Telegram message per product with the AR task list, edited in place as tasks tick off.
//  * auto ticks come from the app's own data (lib/productTasks.js rules); the rest are buttons under the message: open -> ✅ -> ➖ (không áp dụng) -> open
//  * created when a product appears (cron tick), refreshed on every tick when something changed, daily overdue reminder at ~09:00 VN
//  * where: env TELEGRAM_NOTICE_PRODUCT_CHECKLIST = chatId[:topicId]  (not set = the feature stays off)
// Server only. Tables: product_checklists / product_checklist_meta (sql/pending/add-round785-product-checklists.sql).
import { createHash } from "crypto";
import { PHASES, TASKS, TASK_BY_KEY } from "./productTasks";
import { noticeRoutes } from "./tgNotice";

const SITE = "https://internal.vieent.com";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const vnToday = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(new Date(iso + "T00:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
const dm = (iso) => iso.split("-").reverse().slice(0, 2).join("/");
const ICON = { done: "✅", skip: "➖", open: "☐" };

export const checklistRoute = () => noticeRoutes("product_checklist")[0] || null;

// ---- state of every task for one product
export function taskStates(ctx, manual) {
  const rel = ctx.r, out = [];
  const today = vnToday();
  const rd = String(rel.release_date || "").slice(0, 10);
  for (const t of TASKS) {
    const m = manual?.[t.key];
    let s = "open", src = "";
    if (m?.s === "skip") { s = "skip"; src = "tay"; }
    else if (m?.s === "done") { s = "done"; src = "tay"; }
    else if (t.auto) { try { if (t.auto(ctx)) { s = "done"; src = "auto"; } } catch { /* a bad rule must never break the message */ } }
    const due = /^\d{4}-\d{2}-\d{2}$/.test(rd) && rd !== "2026-12-31" ? addDays(rd, t.due) : "";
    out.push({ ...t, s, src, dueDate: due, overdue: s === "open" && !!due && due < today });
  }
  return out;
}

// ---- message text + buttons (current phase = first phase that still has open tasks)
export function renderChecklist(rel, states) {
  const by = {}; PHASES.forEach((p) => { by[p] = states.filter((x) => x.phase === p); });
  const cur = PHASES.find((p) => by[p].some((x) => x.s === "open")) || null;
  const total = states.length, done = states.filter((x) => x.s !== "open").length;
  const overdue = states.filter((x) => x.overdue).length;
  const rd = String(rel.release_date || "").slice(0, 10);
  const lines = [
    `📋 <b>${esc(rel.title)}</b>${rel.main_artist ? ` — ${esc(rel.main_artist)}` : ""}${rel.did ? ` · ${esc(rel.did)}` : ""}`,
    `Phát hành: ${rd && rd !== "2026-12-31" ? esc(rd.split("-").reverse().join("/")) : "chưa có ngày"} · Tiến độ <b>${done}/${total}</b>${overdue ? ` · ⏰ ${overdue} quá hạn` : ""}`,
    `<a href="${SITE}/releases/${rel.id}">Trang sản phẩm</a>`,
    "",
  ];
  const keyboard = [];
  for (const p of PHASES) {
    const list = by[p], d = list.filter((x) => x.s !== "open").length;
    if (!cur || p !== cur) { lines.push(`${d === list.length ? "✅" : p === PHASES[PHASES.indexOf(cur)] ? "▶️" : "▫️"} ${p} ${d}/${list.length}`); continue; }
    lines.push(`▶️ <b>${p}</b> ${d}/${list.length}`);
    for (const x of list) {
      const who = x.team === "ARTIST" ? "🎤" : x.team === "MARKETING" ? "📣" : x.team === "LEGAL" ? "⚖️" : x.team === "YOUTUBE" ? "▶️" : "🛠";
      lines.push(`${ICON[x.s]} ${who} ${esc(x.label)}${x.s === "open" && x.dueDate ? ` — ${x.overdue ? "⏰ " : ""}hạn ${dm(x.dueDate)}` : ""}${x.src === "auto" ? " <i>(tự động)</i>" : ""}`);
      if (!x.auto) keyboard.push([{ text: `${ICON[x.s]} ${x.label}`.slice(0, 60), callback_data: `pc:${rel.id}:${x.key}` }]);
    }
  }
  lines.push("", "<i>Task có nút: bấm để ✅ xong → ➖ không áp dụng → ☐ mở lại. Task “(tự động)” tự tích theo dữ liệu trong app.</i>");
  return { html: lines.join("\n").slice(0, 4000), markup: keyboard.length ? { inline_keyboard: keyboard.slice(0, 40) } : undefined };
}

// ---- Telegram calls (return the message id)
async function tg(method, body) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: "no token" };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return await r.json().catch(() => ({ ok: false, description: `HTTP ${r.status}` }));
  } catch (e) { return { ok: false, description: e.message }; }
}
const hashOf = (html, markup) => createHash("sha1").update(html + JSON.stringify(markup || "")).digest("hex").slice(0, 16);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- load everything a batch of releases needs (3 queries)
async function loadCtx(db, rels) {
  const ids = rels.map((r) => r.id), dids = rels.map((r) => r.did).filter(Boolean);
  const [rd, inf, tab] = await Promise.all([
    ids.length ? db.from("rights_declarations").select("release_id").in("release_id", ids).eq("status", "confirmed") : { data: [] },
    ids.length ? db.from("release_info_forms").select("release_id, status, answers").in("release_id", ids) : { data: [] },
    db.from("ticket_tabs").select("id").eq("key", "media_booking").maybeSingle(),
  ]);
  const rights = {}; (rd.data || []).forEach((x) => { rights[x.release_id] = (rights[x.release_id] || 0) + 1; });
  const info = {}; (inf.data || []).forEach((x) => { if (["submitted", "confirmed"].includes(x.status)) info[x.release_id] = x; });
  const mb = {};
  if (tab?.data?.id && dids.length) {
    const { data: ts } = await db.from("tickets").select("id, status, status_log, data").eq("tab_id", tab.data.id).in("data->>releaseId", dids).is("deleted_at", null);
    (ts || []).forEach((t) => { mb[t.data?.releaseId] = t; });
  }
  return (r) => ({ r, info: info[r.id] || null, rights: rights[r.id] || 0, mb: mb[r.did] || null });
}

const REL_COLS = "id, did, title, main_artist, release_date, release_time, drive_link, created_at, cancelled_at, meta_audio, meta_artwork, meta_lyric, meta_doc, requested, package_ticket_sent, package_locked, smartlink, link_share, link_preorder, link_phu_luc, phu_luc_requested, phu_luc_ngay_gui, phu_luc_ngay_ky, link_media_report, link_media_report_custom, confirm_smartlink_updated, confirm_spotify_correct, confirm_apple_correct, confirm_zing_correct, confirm_nct_correct";

// ---- the cron tick: create new messages, refresh changed ones. Returns counts.
export async function tickProductChecklists(db) {
  const route = checklistRoute();
  if (!route) return { skipped: "TELEGRAM_NOTICE_PRODUCT_CHECKLIST not set" };
  const out = { created: 0, edited: 0, unchanged: 0, errors: 0 };
  const today = vnToday();
  // (1) existing, still-open checklists (released within the last 45 days or in the future)
  const { data: rows } = await db.from("product_checklists").select("*").eq("closed", false).order("updated_at", { ascending: true }).limit(40);
  const have = new Set((rows || []).map((x) => x.release_id));
  // (2) new products without a message yet: created in the last 3 days (or since PRODUCT_CHECKLIST_FROM)
  const from = /^\d{4}-\d{2}-\d{2}/.test(String(process.env.PRODUCT_CHECKLIST_FROM || "")) ? process.env.PRODUCT_CHECKLIST_FROM : addDays(today, -3);
  const { data: fresh } = await db.from("releases").select(REL_COLS).gte("created_at", from).is("cancelled_at", null).order("created_at", { ascending: true }).limit(60);
  const { data: knownRows } = fresh?.length ? await db.from("product_checklists").select("release_id").in("release_id", fresh.map((x) => x.id)) : { data: [] };
  const known = new Set((knownRows || []).map((x) => x.release_id));
  const toCreate = (fresh || []).filter((x) => !known.has(x.id) && !have.has(x.id)).slice(0, 8);
  const ids = [...new Set([...(rows || []).map((x) => x.release_id), ...toCreate.map((x) => x.id)])];
  if (!ids.length) return out;
  const { data: rels } = await db.from("releases").select(REL_COLS).in("id", ids);
  const ctxOf = await loadCtx(db, rels || []);
  const relById = Object.fromEntries((rels || []).map((r) => [r.id, r]));

  for (const r of toCreate) {
    const rel = relById[r.id]; if (!rel) continue;
    const { html, markup } = renderChecklist(rel, taskStates(ctxOf(rel), {}));
    const j = await tg("sendMessage", { chat_id: route.chat, text: html, parse_mode: "HTML", disable_web_page_preview: true, ...(markup ? { reply_markup: markup } : {}), ...(route.topic ? { message_thread_id: route.topic } : {}) });
    if (!j.ok) { out.errors++; console.error("[product-checklist] send:", j.description); continue; }
    await db.from("product_checklists").insert({ release_id: rel.id, chat_id: String(route.chat), thread_id: route.topic || null, message_id: j.result.message_id, last_hash: hashOf(html, markup) });
    out.created++; await sleep(1200);
  }
  for (const row of rows || []) {
    const rel = relById[row.release_id];
    if (!rel) continue;
    const rd = String(rel.release_date || "").slice(0, 10);
    if (rel.cancelled_at || (rd && rd !== "2026-12-31" && rd < addDays(today, -45))) { await db.from("product_checklists").update({ closed: true, updated_at: new Date().toISOString() }).eq("release_id", row.release_id); continue; }
    const { html, markup } = renderChecklist(rel, taskStates(ctxOf(rel), row.manual));
    const h = hashOf(html, markup);
    if (h === row.last_hash) { out.unchanged++; await db.from("product_checklists").update({ updated_at: new Date().toISOString() }).eq("release_id", row.release_id); continue; }
    let j = await tg("editMessageText", { chat_id: row.chat_id, message_id: row.message_id, text: html, parse_mode: "HTML", disable_web_page_preview: true, ...(markup ? { reply_markup: markup } : {}) });
    if (!j.ok && /message to edit not found|MESSAGE_ID_INVALID/i.test(j.description || "")) {   // somebody deleted the message: post a new one
      j = await tg("sendMessage", { chat_id: row.chat_id, text: html, parse_mode: "HTML", disable_web_page_preview: true, ...(markup ? { reply_markup: markup } : {}), ...(row.thread_id ? { message_thread_id: row.thread_id } : {}) });
      if (j.ok) await db.from("product_checklists").update({ message_id: j.result.message_id }).eq("release_id", row.release_id);
    }
    if (j.ok || /not modified/i.test(j.description || "")) { await db.from("product_checklists").update({ last_hash: h, updated_at: new Date().toISOString() }).eq("release_id", row.release_id); out.edited++; }
    else { out.errors++; console.error("[product-checklist] edit:", j.description); }
    await sleep(400);
  }
  return out;
}

// ---- button tap: pc:<releaseId>:<taskKey>  ->  { answer, edit, editMarkup }
export async function handleChecklistCb(db, cb) {
  const m = /^pc:([0-9a-f-]{36}):([a-z0-9_]{1,24})$/i.exec(String(cb.data || ""));
  if (!m || !TASK_BY_KEY[m[2]]) return { answer: "Nút không hợp lệ." };
  const [, relId, key] = m;
  const { data: row } = await db.from("product_checklists").select("*").eq("release_id", relId).maybeSingle();
  if (!row) return { answer: "Không tìm thấy checklist." };
  if (String(cb.message?.chat?.id) !== String(row.chat_id)) return { answer: "Chỉ dùng trong nhóm AR." };
  const { data: rel } = await db.from("releases").select(REL_COLS).eq("id", relId).maybeSingle();
  if (!rel) return { answer: "Không tìm thấy sản phẩm." };
  const cur = row.manual?.[key]?.s || "open";
  const next = cur === "open" ? "done" : cur === "done" ? "skip" : "open";
  const who = [cb.from?.first_name, cb.from?.last_name].filter(Boolean).join(" ") || cb.from?.username || "ai đó";
  const manual = { ...(row.manual || {}) };
  if (next === "open") delete manual[key]; else manual[key] = { s: next, by: who, at: new Date().toISOString() };
  const ctxOf = await loadCtx(db, [rel]);
  const { html, markup } = renderChecklist(rel, taskStates(ctxOf(rel), manual));
  await db.from("product_checklists").update({ manual, last_hash: hashOf(html, markup), updated_at: new Date().toISOString() }).eq("release_id", relId);
  return { answer: next === "done" ? "✅ Xong" : next === "skip" ? "➖ Không áp dụng" : "☐ Mở lại", edit: html, editMarkup: markup || { inline_keyboard: [] } };
}

// ---- daily reminder (call every tick; it posts once per day, 09:00–09:59 VN, Mon–Fri)
export async function dailyOverdueReminder(db) {
  const route = checklistRoute(); if (!route) return { skipped: true };
  const vn = new Date(Date.now() + 7 * 3600000);
  if (vn.getUTCHours() !== 9 || [0, 6].includes(vn.getUTCDay())) return { skipped: "not 09:xx on a weekday" };
  const today = vnToday();
  const { data: meta } = await db.from("product_checklist_meta").select("value").eq("key", "last_overdue_day").maybeSingle();
  if (meta?.value === today) return { skipped: "already sent today" };
  await db.from("product_checklist_meta").upsert({ key: "last_overdue_day", value: today });   // claim first so two ticks never double-post
  const { data: rows } = await db.from("product_checklists").select("release_id, manual").eq("closed", false).limit(80);
  if (!rows?.length) return { sent: 0 };
  const { data: rels } = await db.from("releases").select(REL_COLS).in("id", rows.map((x) => x.release_id));
  const ctxOf = await loadCtx(db, rels || []);
  const lines = []; let n = 0;
  for (const row of rows) {
    const rel = (rels || []).find((x) => x.id === row.release_id); if (!rel) continue;
    const od = taskStates(ctxOf(rel), row.manual).filter((x) => x.overdue);
    if (!od.length) continue;
    n += od.length;
    lines.push(`<b><a href="${SITE}/releases/${rel.id}">${esc(rel.title)}</a></b>${rel.did ? ` · ${esc(rel.did)}` : ""} — ${od.length} quá hạn`);
    od.slice(0, 4).forEach((x) => lines.push(`  ⏰ ${esc(x.label)} (hạn ${dm(x.dueDate)})`));
    if (od.length > 4) lines.push(`  … +${od.length - 4} task nữa`);
  }
  if (!lines.length) return { sent: 0 };
  const text = `⏰ <b>Task quá hạn hôm nay</b> (${n} task)\n\n${lines.join("\n")}`.slice(0, 4000);
  const j = await tg("sendMessage", { chat_id: route.chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...(route.topic ? { message_thread_id: route.topic } : {}) });
  return { sent: j.ok ? 1 : 0, error: j.ok ? undefined : j.description };
}
