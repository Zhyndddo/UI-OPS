// Round 791 — Friday notice when the executor adds / changes a product's Link Share or Smartlink (server only).
// Queue: table release_link_notice_outbox, filled by a trigger on releases (link_share, smartlink). The trigger keeps ONE pending row per
// product + kind and pushes its due time 3 minutes after the LAST edit, so typing / correcting a link does not spam the group; a pg_cron
// sweeper (every minute) calls /api/cron/link-notice, which sends rows that are due.
// Where: TELEGRAM_TICKET_TOPICS entries link_share= / smartlink= (same list as the tickets), or TELEGRAM_NOTICE_LINK_SHARE / TELEGRAM_NOTICE_SMARTLINK (chat[:topic]); not set = the Upload group exactly like the Send Upload notice
// (TELEGRAM_UPLOAD_CHAT_ID, topic FRIDAY_UPLOAD_NOTICE_THREAD_ID or the first FRIDAY_UPLOAD_ASK_THREADS).
import { postNotice, noticeRoutes } from "./tgNotice";
import { mainChatId } from "./tgChats";
import { whenText } from "./tgUploadNotice";

const SITE = "https://internal.vieent.com";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const KINDS = { link_share: { type: "link_share", icon: "🔗", label: "Link share" }, smartlink: { type: "smartlink", icon: "🔗", label: "Smartlink" } };

function routesFor(kind) {
  const own = noticeRoutes(KINDS[kind].type);
  if (own.length) return own;
  const chat = String(process.env.TELEGRAM_UPLOAD_CHAT_ID || "").trim() || mainChatId();
  // Round 792 — can also live in the same list as the ticket topics: TELEGRAM_TICKET_TOPICS="…, link_share=chat:topic, smartlink=topic"
  for (const part of String(process.env.TELEGRAM_TICKET_TOPICS || "").split(/[,;\n]+/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim().toLowerCase().replace(/-/g, "_") === kind) {
      const [a, b] = part.slice(i + 1).trim().split(":");
      if (b !== undefined) return [{ chat: a, topic: parseInt(b, 10) || null }];
      return chat ? [{ chat, topic: parseInt(a, 10) || null }] : [];
    }
  }
  const thread = parseInt(process.env.FRIDAY_UPLOAD_NOTICE_THREAD_ID || String(process.env.FRIDAY_UPLOAD_ASK_THREADS || "").split(",")[0] || "", 10) || null;
  return chat ? [{ chat, topic: thread }] : [];
}

export function buildLinkNotice(rel, kind, value, again) {
  const k = KINDS[kind];
  const artists = String(rel.main_artist || "").trim();
  return [
    `${k.icon} <b>${k.label}</b> ${again ? "đã cập nhật" : "đã có"}`,
    `<b>${esc(rel.title)}</b>${artists ? ` - ${esc(artists)}` : ""}${rel.did ? ` · ${esc(rel.did)}` : ""}`,
    rel.release_date ? `Phát hành: ${esc(whenText(rel.release_date, rel.release_time))}` : "",
    esc(String(value).trim().slice(0, 600)),
    `<a href="${SITE}/releases/${rel.id}">Trang sản phẩm</a>`,
  ].filter(Boolean).join("\n");
}

// Round 793 — Smartlink message in the layout the team writes by hand:
//   <PIC tag> e gửi link pre-save ạ / LINK AUDIO: Title - Artist / Landing page: <smartlink> / (blank) / Spotify: <smartlink>/spotify …
// The per-platform links are only built for lnk.to smartlinks (that service serves <link>/spotify, /applemusic, /zingmp3, /nct, /tiktok).
const PRESAVE_PLATFORMS = [["Spotify", "spotify"], ["Apple Music", "applemusic"], ["Zing MP3", "zingmp3"], ["NCT", "nct"], ["Tiktok", "tiktok"]];
export function buildSmartlinkNotice(rel, value, picHtml) {
  const url = String(value).trim().split(/\s+/)[0].replace(/\/+$/, "");
  const artists = String(rel.main_artist || "").trim();
  const lnk = /^https?:\/\/[a-z0-9.-]*lnk\.to\/[^/?#\s]+$/i.test(url);
  return [
    picHtml ? `${picHtml} e gửi link pre-save ạ` : "Gửi link pre-save ạ",
    `LINK AUDIO: ${esc(rel.title)}${artists ? ` - ${esc(artists)}` : ""}`,
    `Landing page: ${esc(url)}`,
    ...(lnk ? ["", ...PRESAVE_PLATFORMS.map(([n, slug]) => `${n}: ${esc(url)}/${slug}`)] : []),
  ].join("\n");
}

// Round 815 — Link share message in the same hand-written layout as the smartlink one, tagging the product's AR PIC
export function buildLinkShareNotice(rel, value, picHtml) {
  const url = String(value).trim().split(/\s+/)[0];
  const artists = String(rel.main_artist || "").trim();
  return [
    picHtml ? `${picHtml} e gửi link share ạ` : "Gửi link share ạ",
    `LINK SHARE: ${esc(rel.title)}${artists ? ` - ${esc(artists)}` : ""}${rel.did ? ` · ${esc(rel.did)}` : ""}`,
    rel.release_date ? `Phát hành: ${esc(whenText(rel.release_date, rel.release_time))}` : "",
    esc(url.slice(0, 600)),
    `<a href="${SITE}/releases/${rel.id}">Trang sản phẩm</a>`,
  ].filter(Boolean).join("\n");
}

// the AR PIC of the product (releases.ar_pic_profile_id): @username when they did /link, else a tg://user mention, else the bold name
export async function picTag(db, profileId) {
  if (!profileId) return "";
  const { data: p } = await db.from("profiles").select("id, name").eq("id", profileId).maybeSingle();
  if (!p) return "";
  const { data: lk } = await db.from("tg_links").select("tg_user_id, tg_username").eq("profile_id", p.id).maybeSingle();
  if (lk?.tg_username) return `@${esc(lk.tg_username)}`;
  if (lk?.tg_user_id) return `<a href="tg://user?id=${lk.tg_user_id}">${esc(p.name)}</a>`;
  return `<b>${esc(p.name)}</b>`;
}

export async function processLinkNotices(db) {
  const { data: rows } = await db.from("release_link_notice_outbox").select("*").eq("status", "pending").lte("due_at", new Date().toISOString()).order("id").limit(15);
  const out = { sent: 0, skipped: 0, failed: 0 };
  for (const row of rows || []) {
    const { data: claim } = await db.from("release_link_notice_outbox").update({ status: "sending", attempts: (row.attempts || 0) + 1 }).eq("id", row.id).eq("status", "pending").select("id");
    if (!claim?.length) continue;
    const done = (status, extra = {}) => db.from("release_link_notice_outbox").update({ status, ...extra }).eq("id", row.id);
    try {
      if (!KINDS[row.kind]) { await done("skipped", { error: "unknown kind" }); out.skipped++; continue; }
      const { data: rel } = await db.from("releases").select("id, did, title, main_artist, release_date, release_time, link_share, smartlink, ar_pic_profile_id").eq("id", row.release_id).maybeSingle();
      const value = String(rel?.[row.kind] || "").trim();
      if (!rel || !value) { await done("skipped", { error: "empty now" }); out.skipped++; continue; }
      const { data: prev } = await db.from("release_link_notice_outbox").select("value").eq("release_id", row.release_id).eq("kind", row.kind).eq("status", "sent").order("id", { ascending: false }).limit(1);
      if (prev?.[0] && prev[0].value === value) { await done("skipped", { error: "same as last notice", value }); out.skipped++; continue; }
      const routes = routesFor(row.kind);
      if (!routes.length) { await done("skipped", { error: "no chat configured", value }); out.skipped++; continue; }
      const html = row.kind === "smartlink" ? buildSmartlinkNotice(rel, value, await picTag(db, rel.ar_pic_profile_id).catch(() => "")) : buildLinkNotice(rel, row.kind, value, !!prev?.[0]);
      const r = await postNotice(KINDS[row.kind].type, html, { onlyIfRouted: true, routes });
      if (!r.ok) throw new Error(r.error || "send failed");
      await done("sent", { value, sent_at: new Date().toISOString(), error: null }); out.sent++;
    } catch (e) {
      const final = (row.attempts || 0) + 1 >= 3;
      await db.from("release_link_notice_outbox").update({ status: final ? "failed" : "pending", error: String(e.message).slice(0, 300), due_at: new Date(Date.now() + 60000).toISOString() }).eq("id", row.id);
      out.failed++;
    }
  }
  return out;
}

// Round 815 — the "Gửi Telegram" button: OPS posts the product's Link share / Smartlink to Telegram by hand (through Friday), tagging the AR PIC.
// `seen` = the value the page shows; refuses when it differs from what is saved (unsaved edit). Marks the pending automatic notice as done so the group is not told twice.
export async function sendLinkNoticeNow(db, releaseId, kind, seen) {
  if (!KINDS[kind]) return { ok: false, error: "Loại link không hợp lệ." };
  const { data: rel } = await db.from("releases").select("id, did, title, main_artist, release_date, release_time, link_share, smartlink, ar_pic_profile_id").eq("id", releaseId).maybeSingle();
  if (!rel) return { ok: false, error: "Không tìm thấy sản phẩm." };
  const value = String(rel[kind] || "").trim();
  if (!value) return { ok: false, error: `Sản phẩm chưa có ${KINDS[kind].label}.` };
  if (seen != null && String(seen).trim() !== value) return { ok: false, error: "Link trên trang khác với link đã lưu — hãy bấm Save trước rồi gửi." };
  const routes = routesFor(kind);
  if (!routes.length) return { ok: false, error: "Chưa cấu hình nhóm Telegram cho thông báo này." };
  const pic = await picTag(db, rel.ar_pic_profile_id).catch(() => "");
  const html = kind === "smartlink" ? buildSmartlinkNotice(rel, value, pic) : buildLinkShareNotice(rel, value, pic);
  const r = await postNotice(KINDS[kind].type, html, { onlyIfRouted: true, routes });
  if (!r.ok) return { ok: false, error: r.error || "Gửi Telegram thất bại." };
  try {
    const now = new Date().toISOString();
    await db.from("release_link_notice_outbox").update({ status: "skipped", error: "sent by hand" }).eq("release_id", releaseId).eq("kind", kind).eq("status", "pending");
    await db.from("release_link_notice_outbox").insert({ release_id: releaseId, kind, value, status: "sent", due_at: now, sent_at: now, attempts: 1, error: null });
  } catch { /* the message is out; the outbox row is only to avoid a duplicate automatic one */ }
  return { ok: true, tagged: !!pic };
}
