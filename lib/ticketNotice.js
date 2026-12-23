// Round 786 — Telegram notice for every ticket event (server only).
// Queue: table ticket_notice_outbox, filled by a DB trigger on `tickets` (create / complete / reopen) which also pokes
// /api/cron/ticket-notice through pg_net (instant). A pg_cron sweeper every minute catches anything the poke missed.
// Routing by the ticket tab's executor team:  TELEGRAM_NOTICE_TICKET_<AR|MARKETING|DESIGN|OPS|LEGAL> = chat[:topic]
//   fallback TELEGRAM_NOTICE_TICKET (all teams)  ·  none set = that team is silent (status 'skipped').
// Per-ticket-type topic: TELEGRAM_TICKET_TOPICS = "design=12, media_booking=-100123:45, phai_sinh=7"  (tab key = chat:topic, or just a topic id
//   which then uses the team's group). Types not listed fall back to the team route above.
// Media Booking COMPLETE: own destination "media_booking_done=chat:topic" (same list) or TELEGRAM_NOTICE_MEDIA_BOOKING_DONE; link = the package page (pick-package) when the product has one.
// Round 796 — Media Booking create/reopen is now sent from HERE (server, retried by the sweeper), not from the browser.
// TICKET_NOTICE_SKIP_TABS (default "newrelease_upload"): tabs whose create/reopen already have their own notice
//   (Round 783); their COMPLETE still posts.
import { postNotice, noticeRoutes } from "./tgNotice";
import { picTag } from "./tgLinkNotice";

const SITE = "https://internal.vieent.com";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const STALE_MIN = 30;   // rows older than this (downtime, bulk import) are skipped instead of flooding the group
const BATCH = 15;
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));
import { mediaBookingText } from "./teamNotices";
import { splitShareLine } from "./splitShareText";
import { ticketCode } from "./ticketCode";
const skipTabs = () => String(process.env.TICKET_NOTICE_SKIP_TABS ?? "newrelease_upload").split(/[\s,]+/).filter(Boolean);

function teamType(team) {
  const t = String(team || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (t && noticeRoutes(`ticket_${t}`).length) return `ticket_${t}`;
  return noticeRoutes("ticket").length ? "ticket" : null;
}

function topicRoutes(tabKey, type, data) {
  const map = {};
  for (const part of String(process.env.TELEGRAM_TICKET_TOPICS || "").split(/[,;\n]+/)) { const i = part.indexOf("="); if (i > 0) map[part.slice(0, i).trim().toLowerCase().replace(/-/g, "_")] = part.slice(i + 1).trim(); }
  const k = String(tabKey).toLowerCase().replace(/-/g, "_");
  // pitching tickets flagged Priority (data.priority) go to the `pitching_priority` topic when one is listed
  const v = (k === "pitching" && data?.priority && map.pitching_priority) || map[k];
  if (!v) return null;
  const [a, b] = v.split(":");
  if (b !== undefined) return [{ chat: a, topic: parseInt(b, 10) || null }];
  const base = noticeRoutes(type)[0];
  return base ? [{ chat: base.chat, topic: parseInt(a, 10) || null }] : null;
}

const TITLE_FIELD = { phai_sinh: "tenBai", manual_claim: "tenBai", report_conflict: "assetTitle", artist_profile: "artistName", khac: "request", design: "project", upload_youtube: "title" };
async function productOf(db, tabKey, data) {
  let title = TITLE_FIELD[tabKey] ? data?.[TITLE_FIELD[tabKey]] : null;
  let rel = null;
  const rid = data?.releaseId;
  if (rid) {
    const q = db.from("releases").select("id, did, title, main_artist");
    const { data: r } = await (isUuid(rid) ? q.eq("id", rid) : q.eq("did", rid)).maybeSingle();
    rel = r || null;
  }
  return { title: title || rel?.title || "", artist: rel?.main_artist || "", did: rel?.did || "", relId: rel?.id || null };
}

const EVENT = {
  create: { icon: "🆕", text: "Ticket mới" },
  complete: { icon: "✅", text: "Ticket hoàn thành" },
  reopen: { icon: "🔁", text: "Ticket mở lại / gửi lại" },
};

// Round 878 — the partner form answers of a product (for the rows of the Marketing notice); never stops the notice
async function formAnswers(db, releaseId) {
  try { const { data } = await db.from("release_info_forms").select("answers").eq("release_id", releaseId).in("status", ["submitted", "confirmed"]).order("updated_at", { ascending: false }).limit(1).maybeSingle(); return data?.answers || null; } catch { return null; }
}

export async function buildTicketNotice(db, row) {
  const { data: t } = await db.from("tickets").select("id, tab_id, data, status, requester_segment, requester_name, executor, pic_profile_id, deadline, deleted_at").eq("id", row.ticket_id).maybeSingle();
  if (!t) return { skip: "ticket not found" };
  if (t.deleted_at) return { skip: "ticket deleted" };
  const { data: tab } = await db.from("ticket_tabs").select("key, label, executor_team").eq("id", t.tab_id).maybeSingle();
  if (!tab) return { skip: "tab not found" };
  // Round 835 — Upload YouTube: Telegram on hold (flip with env UPLOAD_YOUTUBE_TELEGRAM=on)
  if (tab.key === "upload_youtube" && process.env.UPLOAD_YOUTUBE_TELEGRAM !== "on") return { skip: "upload_youtube telegram on hold" };
  if (row.event !== "complete" && skipTabs().includes(tab.key)) return { skip: "covered by its own notice" };
  // Round 796 — Media Booking request (new / resend / feedback / INT) = the same Marketing message the page used to send from the browser
  if (tab.key === "media_booking" && row.event !== "complete") {
    const d = t.data || {};
    const q = db.from("releases").select("id, did, title, main_artist, label, release_date, release_time, ar_pic_profile_id");
    const { data: rl } = await (isUuid(d.releaseId) ? q.eq("id", d.releaseId) : q.eq("did", d.releaseId)).maybeSingle();
    if (!rl) return { skip: "release not found" };
    const isInt = d.proposedPackage === "INT MEDIA";
    const variant = row.event === "create" ? (isInt ? "int_new" : "new") : (d.feedback ? "feedback" : isInt ? "int_update" : "resend");
    const mbRoutes = topicRoutes("media_booking", "media_booking", t.data) || (noticeRoutes("media_booking").length ? noticeRoutes("media_booking") : null) || (teamType(tab.executor_team) ? noticeRoutes(teamType(tab.executor_team)) : []);
    if (!mbRoutes?.length) return { skip: "no route for media_booking" };
    return { type: "media_booking", routes: mbRoutes, html: mediaBookingText(rl, t.id, variant, t.requester_name || "", d, await picTag(db, rl.ar_pic_profile_id).catch(() => ""), (Array.isArray(d.requestItems) && d.requestItems.length) ? null : await formAnswers(db, rl.id)) };
  }
  const type = teamType(tab.executor_team);
  // Round 792 — Media Booking DONE goes to its own group:topic (TELEGRAM_TICKET_TOPICS "media_booking_done=chat:topic" or env TELEGRAM_NOTICE_MEDIA_BOOKING_DONE),
  // falling back to the normal media_booking route when neither is set
  const isMbDone = tab.key === "media_booking" && row.event === "complete";
  const doneRoutes = isMbDone ? (topicRoutes("media_booking_done", type, t.data) || (noticeRoutes("media_booking_done").length ? noticeRoutes("media_booking_done") : null)) : null;
  const routes = doneRoutes || topicRoutes(tab.key, type, t.data) || (type ? noticeRoutes(type) : null);
  if (!routes?.length) return { skip: `no route for team ${tab.executor_team || "-"}` };
  const p = await productOf(db, tab.key, t.data || {});
  // Round 833 — PIC of the ticket (tagged when they did /link) and, when different, the AR PIC of the product
  let picHtml = "", arHtml = "";
  if (t.pic_profile_id) picHtml = await picTag(db, t.pic_profile_id).catch(() => "");
  if (p.relId) {
    const { data: rr } = await db.from("releases").select("ar_pic_profile_id").eq("id", p.relId).maybeSingle();
    if (rr?.ar_pic_profile_id && rr.ar_pic_profile_id !== t.pic_profile_id) arHtml = await picTag(db, rr.ar_pic_profile_id).catch(() => "");
  }
  const ev = EVENT[row.event] || EVENT.create;
  let url = `${SITE}/tickets/${String(tab.key).replace(/_/g, "-")}?ticket=${encodeURIComponent(t.id)}`;
  let linkLabel = "Mở ticket";
  if (isMbDone && p.relId) {   // the package page (pick-package magic link) instead of the ticket
    const { data: ml } = await db.from("magic_links").select("token").eq("release_id", p.relId).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (ml?.token) { url = `${SITE}/pick-package/${ml.token}`; linkLabel = "Mở gói (Package)"; }
  }
  // Round 808 — Splitshare: the % each label gets goes into the notice
  let splitLine = "";
  if (tab.key === "split_share" && p.relId) {
    const { data: sr } = await db.from("releases").select("split_share_entries").eq("id", p.relId).maybeSingle();
    splitLine = splitShareLine(sr?.split_share_entries);
  }
  const dl = t.deadline ? new Date(t.deadline).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
  const from = [t.requester_name, t.requester_segment].filter(Boolean).join(" · ");
  const lines = [
    `${ev.icon} <b>${ev.text}</b> — ${esc(tab.label)} · <code>${ticketCode(t.id)}</code>${t.data?.formCode ? ` · ${esc(t.data.formCode)}` : ""}`,
    p.title ? `<b>${esc(p.title)}</b>${p.artist ? ` - ${esc(p.artist)}` : ""}${p.did ? ` · ${esc(p.did)}` : ""}` : "",
    splitLine ? `Split share: ${esc(splitLine)}` : "",
    row.event === "reopen" && row.prev_status ? `Trạng thái: ${esc(row.prev_status)} → ${esc(row.new_status || t.status)}` : "",
    from ? `Từ: ${esc(from)}` : "",
    picHtml ? `PIC: ${picHtml}` : "",
    arHtml ? `AR phụ trách: ${arHtml}` : "",
    dl && row.event !== "complete" ? `Deadline: ${esc(dl)}` : "",
    [`<a href="${esc(url)}">${linkLabel}</a>`, p.relId ? `<a href="${SITE}/releases/${p.relId}">Trang sản phẩm</a>` : ""].filter(Boolean).join(" · "),
  ].filter(Boolean);
  return { type: type || "ticket", routes, html: lines.join("\n") };
}

export async function processTicketNotices(db) {
  const stale = new Date(Date.now() - STALE_MIN * 60000).toISOString();
  await db.from("ticket_notice_outbox").update({ status: "skipped", error: "stale" }).eq("status", "pending").lt("created_at", stale);
  const { data: rows } = await db.from("ticket_notice_outbox").select("*").eq("status", "pending").order("id").limit(BATCH);
  const out = { sent: 0, skipped: 0, failed: 0 };
  for (const row of rows || []) {
    const { data: claim } = await db.from("ticket_notice_outbox").update({ status: "sending", attempts: (row.attempts || 0) + 1 }).eq("id", row.id).eq("status", "pending").select("id");
    if (!claim?.length) continue;   // another run took it
    try {
      const b = await buildTicketNotice(db, row);
      if (b.skip) { await db.from("ticket_notice_outbox").update({ status: "skipped", error: b.skip }).eq("id", row.id); out.skipped++; continue; }
      const r = await postNotice(b.type, b.html, { onlyIfRouted: true, routes: b.routes });
      if (r.ok) { await db.from("ticket_notice_outbox").update({ status: "sent", sent_at: new Date().toISOString(), error: null }).eq("id", row.id); out.sent++; }
      else throw new Error(r.error || "send failed");
    } catch (e) {
      const final = (row.attempts || 0) + 1 >= 3;
      await db.from("ticket_notice_outbox").update({ status: final ? "failed" : "pending", error: String(e.message).slice(0, 300) }).eq("id", row.id);
      out.failed++;
    }
  }
  return out;
}
