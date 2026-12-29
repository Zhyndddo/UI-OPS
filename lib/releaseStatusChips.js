// Round 900 — dashboard "Status" column = ONE general status + small tags for the three actions that can have a ticket.
//   general: Chưa bắt đầu (no tag) | Đang thực hiện (at least one tag) | Đã hoàn thành (see below)
//   tag colour: grey = requested (gate on) but not sent · yellow = sent, no result yet · green = result is back. Not requested -> no tag.
//   Upload   : sent = releases.requested                                  · result = link_share
//   Gói      : requested = gate_goi_ho_tro_truyen_thong "true"; sent = package_ticket_sent · result = promotion_package_url (PENDING / CANCELED are not links)
//   Pitching : requested = gate_pitching "true"; sent = a pitching ticket exists (pitchingSummary "In Progress") · result = pitchingSummary "Done"
//   Đã hoàn thành: the team ticked "report sent" (media_report_status = sent / stored status Hoàn thành), OR every tag is green and link_media_report is filled.
// Only these three for now; more actions can be added as one more block in `tags`.
const has = (v) => !!String(v || "").trim();
const realUrl = (v) => has(v) && !/^(PENDING|CANCELED)$/i.test(String(v).trim());

export function releaseStatus(r, pitchingLabel) {
  const tags = [];
  // Upload
  if (r?.requested) tags.push(has(r.link_share) ? { key: "upload", name: "Upload", tone: "done", tip: "Upload: đã có link share" } : { key: "upload", name: "Upload", tone: "sent", tip: "Upload: đã gửi, chưa có link share" });
  // Package (marketing)
  if (realUrl(r?.promotion_package_url)) tags.push({ key: "pack", name: "Gói", tone: "done", tip: "Gói: đã có link gói" });
  else if (r?.package_ticket_sent) tags.push({ key: "pack", name: "Gói", tone: "sent", tip: "Gói: đã gửi marketing, chưa có link gói" });
  else if (r?.gate_goi_ho_tro_truyen_thong === "true") tags.push({ key: "pack", name: "Gói", tone: "req", tip: "Gói: có yêu cầu, chưa gửi marketing" });
  // Pitching
  if (pitchingLabel === "Done") tags.push({ key: "pitch", name: "Pitching", tone: "done", tip: "Pitching: đã có kết quả" });
  else if (pitchingLabel === "In Progress") tags.push({ key: "pitch", name: "Pitching", tone: "sent", tip: "Pitching: đã gửi, chưa có kết quả" });
  else if (r?.gate_pitching === "true" && pitchingLabel !== "Cancelled") tags.push({ key: "pitch", name: "Pitching", tone: "req", tip: "Pitching: có yêu cầu, chưa gửi ticket" });
  const sentTick = r?.media_report_status === "sent" || r?.status === "Hoàn thành";
  const allGreen = tags.length > 0 && tags.every((t) => t.tone === "done");
  const complete = sentTick || (allGreen && realUrl(r?.link_media_report));
  const general = complete ? { label: "Đã hoàn thành", tone: "complete" } : tags.length ? { label: "Đang thực hiện", tone: "doing" } : { label: "Chưa bắt đầu", tone: "none" };
  return { general, tags };
}

export const STATUS_STYLE = {
  none: { background: "rgba(150,150,150,0.14)", color: "#a8a8a8" },
  doing: { background: "rgba(106,169,255,0.14)", color: "#8dbbff" },
  complete: { background: "rgba(255,107,26,0.16)", color: "#ff9d5c" },
  req: { background: "rgba(150,150,150,0.16)", color: "#b5b5b5" },
  sent: { background: "rgba(255,202,77,0.16)", color: "#ffca4d" },
  done: { background: "rgba(126,230,168,0.16)", color: "#7ee6a8" },
};
