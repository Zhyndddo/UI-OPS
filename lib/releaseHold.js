// Round 817 — stop a product for real: Pending (can come back), Canceled, or Reopen. Server only.
// A stopped product reuses Round 669's cancelled_at / cancel_reason / cancelled_by — that is what already hides it from the dashboard counters, calendar,
// workstations and Friday — plus releases.hold_status to say which kind of stop it is. On top of that every open ticket of the product (Phái sinh, Manual claim,
// Media booking, Upload, … — anything whose data.releaseId is this product) is hidden from the queues by the existing soft-delete (tickets.deleted_at, status untouched),
// marked deleted_by = "hold:<release id>" so Reopen brings back exactly those and nothing a person deleted by hand.
import { postNotice, noticeRoutes } from "./tgNotice";
import { picTag } from "./tgLinkNotice";
import { supabaseAdmin } from "./supabaseAdmin";
import { mainChatId } from "./tgChats";
import { whenText } from "./tgUploadNotice";
import { holdState } from "./releaseHold.shared";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SITE = "https://internal.vieent.com";
export const OPS = ["pending", "canceled", "reopen"];
export const OP_LABEL = { pending: "Tạm dừng", canceled: "Hủy", reopen: "Mở lại" };

export { holdState };
export function opAllowed(state, op) {
  if (op === "pending") return state === null;
  if (op === "canceled") return state === null || state === "pending";
  if (op === "reopen") return state !== null;
  return false;
}

// every ticket of the product: data.releaseId holds the DID on most tickets and the release id on a few
async function ticketIds(db, rel, mode) {
  const keys = [...new Set([rel.did, rel.id].filter(Boolean).map(String))];
  const ids = new Set();
  for (const k of keys) {
    let q = db.from("tickets").select("id").eq("data->>releaseId", k).limit(2000);
    q = mode === "hide" ? q.is("deleted_at", null) : q.eq("deleted_by", `hold:${rel.id}`);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    for (const t of data || []) ids.add(t.id);
  }
  return [...ids];
}
export async function countTickets(db, rel) {
  try {
    return { open: (await ticketIds(db, rel, "hide")).length, hidden: (await ticketIds(db, rel, "restore")).length };
  } catch { return { open: null, hidden: null }; }
}

// Round 818 — the Promotion Package field itself says PENDING / CANCELED while the product is on hold; what it held before is kept in hold_prev_promotion_package
export const HOLD_MARK = { pending: "PENDING", canceled: "CANCELED" };
const isMark = (v) => v === HOLD_MARK.pending || v === HOLD_MARK.canceled;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function applyHold(db, rel, op, reason, actor, opts = {}) {
  const state = holdState(rel);
  const now = new Date().toISOString();
  const patch = op === "reopen"
    ? { hold_status: null, cancelled_at: null, cancel_reason: null, cancelled_by: null }
    : { hold_status: op, cancelled_at: now, cancel_reason: `${op === "pending" ? "[PENDING] " : ""}${reason}`.slice(0, 500), cancelled_by: actor.id };
  const cur = rel.promotion_package_url == null ? "" : String(rel.promotion_package_url);
  if (op === "reopen") {
    if (isMark(cur)) patch.promotion_package_url = rel.hold_prev_promotion_package || null;   // untouched since we wrote the mark: put the old value back (if someone edited it meanwhile we leave their value)
    patch.hold_prev_promotion_package = null;
    if (opts.newDate && ISO_DAY.test(String(opts.newDate))) patch.release_date = String(opts.newDate);   // a pending song comes back with its new date
  } else {
    patch.hold_prev_promotion_package = isMark(cur) ? (rel.hold_prev_promotion_package || null) : (cur || null);   // pending -> canceled keeps the ORIGINAL value, not the mark
    patch.promotion_package_url = HOLD_MARK[op];
  }
  const { error: e1 } = await db.from("releases").update(patch).eq("id", rel.id);
  if (e1) return { ok: false, error: e1.message + (/hold_status|hold_prev|column/i.test(e1.message) ? " (chạy sql/pending/add-round817-release-hold.sql và add-round818-hold-promotion-package.sql trước)" : "") };
  let moved = 0, warning = "";
  try {
    const ids = await ticketIds(db, rel, op === "reopen" ? "restore" : "hide");
    const upd = op === "reopen" ? { deleted_at: null, deleted_by: null } : { deleted_at: now, deleted_by: `hold:${rel.id}` };
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await db.from("tickets").update(upd).in("id", ids.slice(i, i + 100));
      if (error) throw new Error(error.message);
      moved += Math.min(100, ids.length - i);
    }
  } catch (e) { warning = `Sản phẩm đã đổi trạng thái nhưng chưa xử lý hết ticket: ${e.message}`; }
  db.from("audit_log").insert({ actor: actor.id, action: op === "reopen" ? "restore" : op === "pending" ? "hold_pending" : "cancel", entity: "release", entity_id: rel.id, field: "hold_status", before_val: state || "active", after_val: op === "reopen" ? "active" : `${op}: ${reason}`.slice(0, 500) }).then(() => {}, () => {});
  return { ok: true, patch, moved, warning };
}

function routes() {
  const own = noticeRoutes("release_hold");   // env TELEGRAM_NOTICE_RELEASE_HOLD=chat[:topic]
  if (own.length) return own;
  const chat = String(process.env.TELEGRAM_UPLOAD_CHAT_ID || "").trim() || mainChatId();
  const thread = parseInt(process.env.FRIDAY_UPLOAD_NOTICE_THREAD_ID || String(process.env.FRIDAY_UPLOAD_ASK_THREADS || "").split(",")[0] || "", 10) || null;
  return chat ? [{ chat, topic: thread }] : [];
}
export function buildHoldNotice(rel, op, reason, actorName, moved, pic) {
  const head = op === "pending" ? "⏸️ <b>SẢN PHẨM TẠM DỪNG</b>" : op === "canceled" ? "🛑 <b>SẢN PHẨM ĐÃ HỦY</b>" : "▶️ <b>SẢN PHẨM MỞ LẠI</b>";
  const artists = String(rel.main_artist || "").trim();
  return [
    head,
    `<b>${esc(rel.title)}</b>${artists ? ` - ${esc(artists)}` : ""}${rel.did ? ` · ${esc(rel.did)}` : ""}`,
    rel.release_date ? `Phát hành: ${esc(whenText(rel.release_date, rel.release_time))}` : "",
    op === "reopen" ? "" : `Lý do: ${esc(reason)}`,
    `Người thực hiện: ${esc(actorName || "—")}`,
    pic ? `PIC: ${pic}` : "",
    op === "reopen"
      ? `${moved} ticket được đưa trở lại hàng đợi.`
      : `Đã rút sản phẩm khỏi dashboard, Phái sinh, Manual claim và các hàng đợi${moved ? ` (${moved} ticket đang mở được ẩn đi)` : ""}. Không upload, không làm tiếp cho đến khi có thông báo mở lại.`,
    `<a href="${SITE}/releases/${rel.id}">Trang sản phẩm</a>`,
  ].filter(Boolean).join("\n");
}
export async function sendHoldNotice(rel, op, reason, actorName, moved) {
  try {
    const r = routes();
    if (!r.length) return { ok: true, sent: 0, skipped: true };
    let pic = "";
    try { if (supabaseAdmin && rel?.id) { const { data: pr } = await supabaseAdmin.from("releases").select("ar_pic_profile_id").eq("id", rel.id).maybeSingle(); pic = await picTag(supabaseAdmin, pr?.ar_pic_profile_id); } } catch { pic = ""; }   // Round 833 — the extras never stop the notice
    return await postNotice("release_hold", buildHoldNotice(rel, op, reason, actorName, moved, pic), { onlyIfRouted: true, routes: r });
  } catch (e) { return { ok: false, error: e.message }; }
}
