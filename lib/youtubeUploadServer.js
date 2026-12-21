// Round 834 — server side of the Upload YouTube ticket: the status check and the "result sent" notice. Never throws into the callers' happy path.
import { TAB_KEY, videoId, checkVideos, statusLabel, vnDate, dayStr } from "./youtubeUpload";
import { postNotice, noticeRoutes } from "./tgNotice";
import { picTag } from "./tgLinkNotice";

const SITE = "https://internal.vieent.com";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const DAY = 24 * 3600 * 1000;

export async function tabId(db) {
  const { data } = await db.from("ticket_tabs").select("id").eq("key", TAB_KEY).maybeSingle();
  return data?.id || null;
}

// Round 872 — the scheduled (cron) run now checks ONLY links whose upload date + time has been reached, one by one: nothing is looked at before its time.
// Scheduled time = ticket date + time (Vietnam, UTC+7; no time = 00:00). A link is checked from that moment on, again on every run until it shows the expected status
// (public, or premiere for a premiere ticket) — the check made after the due time is what counts — and given up on 48 h after the scheduled time. A ticket without a date is never checked by the cron.
// The buttons (ticketIds / force) still check exactly what they are told to, due or not.
const GIVE_UP = 2 * DAY;
export function scheduledAt(d) {
  const day = dayStr(d?.date); if (!day) return null;
  const m = String(d?.time || "").match(/^(\d{1,2}):(\d{2})/);
  const hh = m ? String(Math.min(23, Number(m[1]))).padStart(2, "0") : "00", mm = m ? m[2] : "00";
  const t = Date.parse(`${day}T${hh}:${mm}:00+07:00`);
  return Number.isFinite(t) ? t : null;
}
export function isDueNow(d, now = Date.now()) {
  const at = scheduledAt(d); if (at == null || at > now || now - at > GIVE_UP) return false;
  const expected = d.is_premiere ? ["premiere", "public"] : ["public"];
  const checked = d.video_status_checked_at ? Date.parse(d.video_status_checked_at) : 0;
  return !(expected.includes(d.video_status) && checked >= at);
}

// force = recheck every open video with a link (button); otherwise only the links that reached their date + time (see above)
export async function runStatusCheck(db, { ticketIds = null, force = false } = {}) {
  const tid = await tabId(db);
  if (!tid) return { ok: false, error: "Chưa chạy add-round834-upload-youtube.sql." };
  let q = db.from("tickets").select("id, data, status").eq("tab_id", tid).is("deleted_at", null).neq("status", "CANCELED").limit(500);
  if (ticketIds?.length) q = q.in("id", ticketIds);
  const { data: rows, error } = await q;
  if (error) return { ok: false, error: error.message };
  const todo = (rows || []).filter((t) => {
    const d = t.data || {};
    if (!videoId(d.video_link)) return false;
    if (d.video_status_auto === false) return false;
    if (!force && !ticketIds?.length && !isDueNow(d)) return false;   // Round 872 — the cron: only links that reached their time
    return true;
  });
  if (!todo.length) return { ok: true, checked: 0, changed: 0, source: "none" };
  let chk;
  try { chk = await checkVideos(todo.map((t) => videoId(t.data.video_link))); }
  catch (e) { return { ok: false, error: e.message }; }
  const now = new Date().toISOString();
  let changed = 0, checked = 0;
  const updated = [];
  for (const t of todo) {
    const id = videoId(t.data.video_link);
    const st = chk.result[id];
    if (!st) continue;
    checked += 1;
    // oEmbed cannot see premieres or unlisted: never downgrade a more specific manual value to plain "public"
    let next = st;
    if (chk.source === "oembed" && st === "public" && ["premiere", "hidden"].includes(t.data.video_status)) next = t.data.video_status;
    if (next !== t.data.video_status) changed += 1;
    const data = { ...t.data, video_status: next, video_status_checked_at: now, video_status_source: chk.source };
    const { error: e2 } = await db.from("tickets").update({ data }).eq("id", t.id);
    if (!e2) updated.push({ id: t.id, video_status: next, checked_at: now, source: chk.source });
  }
  return { ok: true, checked, changed, source: chk.source, updated };
}

function routesFor(type) {
  const own = noticeRoutes(type);
  if (own.length) return own;
  for (const part of String(process.env.TELEGRAM_TICKET_TOPICS || "").split(/[,;\n]+/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim().toLowerCase().replace(/-/g, "_") === type) {
      const [a, b] = part.slice(i + 1).trim().split(":");
      if (b !== undefined && /^-?\d+$/.test(a.trim())) return [{ chat: a.trim(), topic: parseInt(b, 10) || null }];
    }
  }
  return noticeRoutes("ticket_ops");   // the OPS ticket group
}

export async function sendResult(db, ticketId, senderName) {
  // Round 835 — Telegram for this ticket is ON HOLD until the owner switches it on (set env UPLOAD_YOUTUBE_TELEGRAM=on).
  if (process.env.UPLOAD_YOUTUBE_TELEGRAM !== "on") return { ok: false, status: 400, error: "Gửi Telegram cho ticket Upload YouTube đang tạm tắt." };
  const { data: t } = await db.from("tickets").select("id, data, pic_profile_id, deleted_at").eq("id", ticketId).maybeSingle();
  if (!t || t.deleted_at) return { ok: false, status: 404, error: "Không tìm thấy ticket." };
  const d = t.data || {};
  const link = String(d.video_link || "").trim();
  if (!/^https?:\/\//i.test(link)) return { ok: false, status: 400, error: "Ticket chưa có link video." };
  const routes = routesFor("upload_youtube");
  if (!routes.length) return { ok: false, status: 400, error: "Chưa cấu hình nhóm nhận (TELEGRAM_NOTICE_UPLOAD_YOUTUBE hoặc \"upload_youtube=chat:topic\" trong TELEGRAM_TICKET_TOPICS)." };
  const pic = t.pic_profile_id ? await picTag(db, t.pic_profile_id).catch(() => "") : "";
  const html = [
    "▶️ <b>Upload YouTube — kết quả</b>",
    `<b>${esc(d.title || "(chưa có tiêu đề)")}</b>`,
    `Ngày: ${esc(vnDate(dayStr(d.date)) || "—")}${d.is_premiere ? " · Premiere" : ""} · Trạng thái: ${esc(statusLabel(d.video_status))}`,
    `Link: <a href="${esc(link)}">${esc(link)}</a>`,
    pic ? `PIC: ${pic}` : "",
    `<a href="${SITE}/tickets/upload-youtube?ticket=${encodeURIComponent(t.id)}">Mở ticket</a>`,
    senderName ? `(gửi bởi ${esc(senderName)})` : "",
  ].filter(Boolean).join("\n");
  const r = await postNotice("upload_youtube", html, { onlyIfRouted: true, routes });
  if (!r.ok) return { ok: false, status: 502, error: r.error || "Gửi Telegram không thành công." };
  const sentAt = new Date().toISOString();
  await db.from("tickets").update({ data: { ...d, is_send: true, sent_at: sentAt, sent_by: senderName || "" } }).eq("id", t.id);
  return { ok: true, sent_at: sentAt };
}
