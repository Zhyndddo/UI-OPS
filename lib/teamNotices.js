// Round 783 — Telegram notices for team actions (server only). Routing = lib/tgNotice.js:
//   upload_sent   -> TELEGRAM_NOTICE_UPLOAD_SENT   (OPS group)        "Send Upload" pressed
//   media_booking -> TELEGRAM_NOTICE_MEDIA_BOOKING (Marketing group)  Media Booking request: new / resend / update (same ticket, different wording)
// No env set = that notice type is simply not sent (never falls back to the main group).
import { PROJECT_KINDS, SUPPORT_PACKAGES, PROMO_FIELDS, DIRECTION_FIELDS } from "./releaseInfoForm";
import { stripLabelPrefix } from "./labelHelpers";
const SITE = "https://internal.vieent.com";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const a = (url, label) => `<a href="${esc(url)}">${esc(label)}</a>`;
function when(date, time) {
  const [y, m, d] = String(date || "").split("-");
  const day = y && m && d ? `${d}.${m}.${y}` : "";
  const t = /^(\d{1,2}):(\d{2})/.exec(String(time || ""));
  return [t ? `${Number(t[1])}h${t[2] === "00" ? "" : t[2]}` : "", day].filter(Boolean).join(" ");
}
const head = (rel) => [
  `<b>${esc(rel.title)}</b>${rel.main_artist ? ` - ${esc(rel.main_artist)}` : ""}${rel.did ? ` · ${esc(rel.did)}` : ""}`,
  rel.label ? `Label: ${esc(stripLabelPrefix(rel.label))}` : "",
  rel.release_date ? `Phát hành: ${esc(when(rel.release_date, rel.release_time))}` : "",
];

// Round 825 — what the partner wrote in the release-info form about the project (kind), the proposed support package and the marketing material / direction
function formLines(ans) {
  if (!ans || typeof ans !== "object") return [];
  const out = [];
  const kind = PROJECT_KINDS.find((k) => k.key === ans.project_kind);
  if (kind) out.push(`Loại dự án: <b>${esc(kind.label)}</b>`);
  const pk = SUPPORT_PACKAGES.find((p) => p.key === ans.support_package);
  if (pk) out.push(`Gói hỗ trợ đề xuất: <b>${esc(pk.label)}</b>`);
  const promo = PROMO_FIELDS.filter((f) => ans.promo && ans.promo[f.key]);
  if (promo.length) out.push(`Tư liệu truyền thông: ${promo.map((f) => (/^https?:\/\//i.test(String(ans.promo[f.key])) ? a(String(ans.promo[f.key]).trim().split(/\s+/)[0], f.label) : esc(f.label))).join(" · ")}`);
  DIRECTION_FIELDS.filter((f) => ans.direction && String(ans.direction[f.key] || "").trim()).forEach((f) => {
    const t = String(ans.direction[f.key]).replace(/\s+/g, " ").trim();
    out.push(`${esc(f.label)}: ${esc(t.length > 220 ? t.slice(0, 220) + "…" : t)}`);
  });
  return out;
}

export function uploadSentText(rel, sender, pic, answers) {
  return [
    `📤 <b>Send Upload</b> — có sản phẩm mới cần upload${pic ? ` · PIC ${pic}` : ""}`,
    ...head(rel),
    ...(process.env.UPLOAD_NOTICE_FORM_ROWS === "on" ? formLines(answers) : []),   // Round 878 — these rows now go to the Marketing notice; set UPLOAD_NOTICE_FORM_ROWS=on to bring them back here
    /^https?:\/\//i.test(String(rel.link_lbm || "").trim()) ? `LBM (review): ${a(String(rel.link_lbm).trim().split(/\s+/)[0], "Mở trên LabelMaster")}` : "",
    [a(`${SITE}/workstation/upload`, "Workstation Upload"), a(`${SITE}/releases/${rel.id}`, "Trang sản phẩm"), a(`${SITE}/tickets/newrelease-upload`, "Ticket Upload")].join(" · "),
    sender ? `(gửi bởi ${esc(sender)})` : "",
  ].filter(Boolean).join("\n");
}

// variant: new | resend (reopened, AR rebuild) | feedback (artist asked for a package change) | int_new | int_update (INT Package add-on)
const MB_TITLE = {
  new: "🎬 <b>Media Booking — yêu cầu mới</b>",
  resend: "🔁 <b>Media Booking — gửi lại / cập nhật</b> (cùng ticket)",
  feedback: "🔁 <b>Media Booking — nghệ sĩ yêu cầu đổi gói</b> (cùng ticket)",
  int_new: "🎬 <b>Media Booking — yêu cầu mới (gói INT Package)</b>",
  int_update: "🔁 <b>Media Booking — cập nhật: thêm gói INT Package</b> (cùng ticket)",
};
const MB_NOTE = {
  new: "Cần Marketing dựng gói media cho sản phẩm này.",
  resend: "AR cần Marketing dựng lại gói (không phải ticket mới).",
  feedback: "Nghệ sĩ đã gửi phản hồi qua magic link muốn đổi gói — xem nội dung phản hồi trong ticket.",
  int_new: "Cần Marketing dựng gói INT Package.",
  int_update: "Cần Marketing bổ sung gói INT Package (ticket đã có, được mở lại).",
};
export function mediaBookingText(rel, ticketId, variant, sender, tdata, pic, answers = null) {
  const v = MB_TITLE[variant] ? variant : "new";
  // Round 826 — the lines of the artist's form request that AR kept in the "Gửi gói" panel + AR's own note
  const items = Array.isArray(tdata?.requestItems) ? tdata.requestItems.filter(Boolean) : [];
  const note = String(tdata?.requestNote || "").trim();
  return [
    MB_TITLE[v],
    ...head(rel),
    pic ? `PIC: ${pic}` : "",
    items.length ? "<b>Yêu cầu của nghệ sĩ (form):</b>\n" + items.map((x) => `• ${esc(x)}`).join("\n") : "",
    // Round 878 — no lines kept by AR in the "Gửi gói" panel (e.g. the ticket made by Send Upload): carry the same rows the OPS "Send Upload" notice shows (kind, proposed package, material, direction)
    ...(!items.length ? formLines(answers) : []),
    note ? `<b>Ghi chú thêm từ AR:</b> ${esc(note)}` : "",
    MB_NOTE[v],
    [ticketId ? a(`${SITE}/tickets/media-booking?ticket=${encodeURIComponent(ticketId)}`, "Ticket Media Booking") : a(`${SITE}/tickets/media-booking`, "Media Booking"), a(`${SITE}/releases/${rel.id}?focus=media_booking`, "Trang sản phẩm")].join(" · "),
    sender ? `(gửi bởi ${esc(sender)})` : "",
  ].filter(Boolean).join("\n");
}
