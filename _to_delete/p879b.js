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
  `<b>${esc(rel.title)}</b>${rel.main_artist ? ` - ${esc(rel.main_artist)}` : ""}${rel.did ? ` \xB7 ${esc(rel.did)}` : ""}`,
  rel.label ? `Label: ${esc(stripLabelPrefix(rel.label))}` : "",
  rel.release_date ? `Ph\xE1t h\xE0nh: ${esc(when(rel.release_date, rel.release_time))}` : ""
];
function formLines(ans) {
  if (!ans || typeof ans !== "object") return [];
  const out = [];
  const kind = PROJECT_KINDS.find((k) => k.key === ans.project_kind);
  if (kind) out.push(`Lo\u1EA1i d\u1EF1 \xE1n: <b>${esc(kind.label)}</b>`);
  const pk = SUPPORT_PACKAGES.find((p) => p.key === ans.support_package);
  if (pk) out.push(`G\xF3i h\u1ED7 tr\u1EE3 \u0111\u1EC1 xu\u1EA5t: <b>${esc(pk.label)}</b>`);
  const promo = PROMO_FIELDS.filter((f) => ans.promo && ans.promo[f.key]);
  if (promo.length) out.push(`T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng: ${promo.map((f) => /^https?:\/\//i.test(String(ans.promo[f.key])) ? a(String(ans.promo[f.key]).trim().split(/\s+/)[0], f.label) : esc(f.label)).join(" \xB7 ")}`);
  DIRECTION_FIELDS.filter((f) => ans.direction && String(ans.direction[f.key] || "").trim()).forEach((f) => {
    const t = String(ans.direction[f.key]).replace(/\s+/g, " ").trim();
    out.push(`${esc(f.label)}: ${esc(t.length > 220 ? t.slice(0, 220) + "\u2026" : t)}`);
  });
  return out;
}
export function uploadSentText(rel, sender, pic, answers) {
  return [
    `\u{1F4E4} <b>Send Upload</b> \u2014 c\xF3 s\u1EA3n ph\u1EA9m m\u1EDBi c\u1EA7n upload${pic ? ` \xB7 PIC ${pic}` : ""}`,
    ...head(rel),
    ...process.env.UPLOAD_NOTICE_FORM_ROWS === "on" ? formLines(answers) : [],
    // Round 878 — these rows now go to the Marketing notice; set UPLOAD_NOTICE_FORM_ROWS=on to bring them back here
    /^https?:\/\//i.test(String(rel.link_lbm || "").trim()) ? `LBM (review): ${a(String(rel.link_lbm).trim().split(/\s+/)[0], "M\u1EDF tr\xEAn LabelMaster")}` : "",
    [a(`${SITE}/workstation/upload`, "Workstation Upload"), a(`${SITE}/releases/${rel.id}`, "Trang s\u1EA3n ph\u1EA9m"), a(`${SITE}/tickets/newrelease-upload`, "Ticket Upload")].join(" \xB7 "),
    sender ? `(g\u1EEDi b\u1EDFi ${esc(sender)})` : ""
  ].filter(Boolean).join("\n");
}
const MB_TITLE = {
  new: "\u{1F3AC} <b>Media Booking \u2014 y\xEAu c\u1EA7u m\u1EDBi</b>",
  resend: "\u{1F501} <b>Media Booking \u2014 g\u1EEDi l\u1EA1i / c\u1EADp nh\u1EADt</b> (c\xF9ng ticket)",
  feedback: "\u{1F501} <b>Media Booking \u2014 ngh\u1EC7 s\u0129 y\xEAu c\u1EA7u \u0111\u1ED5i g\xF3i</b> (c\xF9ng ticket)",
  int_new: "\u{1F3AC} <b>Media Booking \u2014 y\xEAu c\u1EA7u m\u1EDBi (g\xF3i INT Package)</b>",
  int_update: "\u{1F501} <b>Media Booking \u2014 c\u1EADp nh\u1EADt: th\xEAm g\xF3i INT Package</b> (c\xF9ng ticket)"
};
const MB_NOTE = {
  new: "C\u1EA7n Marketing d\u1EF1ng g\xF3i media cho s\u1EA3n ph\u1EA9m n\xE0y.",
  resend: "AR c\u1EA7n Marketing d\u1EF1ng l\u1EA1i g\xF3i (kh\xF4ng ph\u1EA3i ticket m\u1EDBi).",
  feedback: "Ngh\u1EC7 s\u0129 \u0111\xE3 g\u1EEDi ph\u1EA3n h\u1ED3i qua magic link mu\u1ED1n \u0111\u1ED5i g\xF3i \u2014 xem n\u1ED9i dung ph\u1EA3n h\u1ED3i trong ticket.",
  int_new: "C\u1EA7n Marketing d\u1EF1ng g\xF3i INT Package.",
  int_update: "C\u1EA7n Marketing b\u1ED5 sung g\xF3i INT Package (ticket \u0111\xE3 c\xF3, \u0111\u01B0\u1EE3c m\u1EDF l\u1EA1i)."
};
export function mediaBookingText(rel, ticketId, variant, sender, tdata, pic, answers = null) {
  const v = MB_TITLE[variant] ? variant : "new";
  const items = Array.isArray(tdata?.requestItems) ? tdata.requestItems.filter(Boolean) : [];
  const note = String(tdata?.requestNote || "").trim();
  return [
    MB_TITLE[v],
    ...head(rel),
    pic ? `PIC: ${pic}` : "",
    items.length ? "<b>Y\xEAu c\u1EA7u c\u1EE7a ngh\u1EC7 s\u0129 (form):</b>\n" + items.map((x) => `\u2022 ${esc(x)}`).join("\n") : "",
    // Round 878 — no lines kept by AR in the "Gửi gói" panel (e.g. the ticket made by Send Upload): carry the same rows the OPS "Send Upload" notice shows (kind, proposed package, material, direction)
    ...!items.length ? formLines(answers) : [],
    note ? `<b>Ghi ch\xFA th\xEAm t\u1EEB AR:</b> ${esc(note)}` : "",
    MB_NOTE[v],
    [ticketId ? a(`${SITE}/tickets/media-booking?ticket=${encodeURIComponent(ticketId)}`, "Ticket Media Booking") : a(`${SITE}/tickets/media-booking`, "Media Booking"), a(`${SITE}/releases/${rel.id}?focus=media_booking`, "Trang s\u1EA3n ph\u1EA9m")].join(" \xB7 "),
    sender ? `(g\u1EEDi b\u1EDFi ${esc(sender)})` : ""
  ].filter(Boolean).join("\n");
}
