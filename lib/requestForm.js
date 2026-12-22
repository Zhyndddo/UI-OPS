// Round 823/824 — shared by the public form (/newrequest), its API and the AR inbox: every request kind, its fields, and server-side cleaning.
// Each kind maps onto an existing ticket type and re-uses that ticket's own field keys (see lib/ticketConfigs.js, app/tickets/report-conflict/new/page.js,
// lib/artistProfileRequestTypes.js), so AR's "Tạo ticket" produces the same shape as a ticket typed in by hand.
import { REQUEST_TYPES, fieldsForType, platformOptionsForType, validateManagementFields, buildManagementTicketData, requestTypeLabel } from "./artistProfileRequestTypes";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const s = (v, n) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);
const F = (key, label, o = {}) => ({ key, label, type: "text", ...o });
const SONG = [F("ten_bai", "Tên bài", { required: true }), F("artist", "Nghệ sĩ", { required: true }), F("did", "Mã DID của bài (nếu bạn biết)")];
const NOTE = F("note", "Ghi chú", { type: "textarea" });
// Round 867 — same vocabulary as the Booking Board (app/booking/page.js TIKTOK_SUBCHANNELS / ADS_METRICS); keep them in sync by hand (a lib file must not import a page)
const BK_TIKTOK_COLS = ["TIKTOK CAPCUT", "TIKTOK LYRICS", "MẪU CAPCUT", "TIKTOK NEWS", "TIKTOK REUP MV"];
const BK_ADS_METRICS = ["Lượt tiếp cận", "Lượt tương tác", "Lượt truy cập (Link click)", "Thruplay (Views)", "Lượt xem video", "Lượt theo dõi", "HPTO", "In-Stream Audio", "In-Stream Video", "In-Feed Display", "In-Feed Video"];

export const REQUEST_KINDS = {
  manual_claim: { vi: "Manual claim", sub: "Claim tay các link vi phạm / UGC của một bài.", group: "Claim · Gỡ · Xung đột", ticket: "manual_claim",
    fields: [F("ten_bai", "Tên bài", { required: true }), F("artist", "Nghệ sĩ", { required: true }), F("url", "Link cần claim (mỗi dòng một link, hoặc link Google Sheet)", { type: "textarea", required: true, max: 4000 }), F("claim_timestamp", "Thời điểm claim (nếu có)"), NOTE] },
  takedown: { vi: "Gỡ bài (takedown)", sub: "Yêu cầu gỡ một bài / video khỏi nền tảng.", group: "Claim · Gỡ · Xung đột", ticket: "khac",
    fields: [F("ten_bai", "Tên bài", { required: true }), F("artist", "Nghệ sĩ", { required: true }), F("url", "Link cần gỡ (mỗi dòng một link)", { type: "textarea", required: true, max: 4000 }), F("reason", "Lý do gỡ bài", { required: true }), NOTE] },
  report_conflict: { vi: "Report Conflict", sub: "Báo xung đột / bài bị người khác đăng trái phép trên TikTok, YouTube, Facebook, Spotify.", group: "Claim · Gỡ · Xung đột", ticket: "report_conflict",
    fields: [F("conflictType", "Nền tảng", { type: "select", options: ["TikTok", "YouTube", "Facebook", "Spotify"], required: true }), F("assetTitle", "Tên bài bị xung đột", { required: true }), F("artist", "Nghệ sĩ", { required: true }),
      F("reportedURL", "Link bị xung đột (cần report)", { required: true }), F("reportedISRC", "ISRC bị report"), F("reportedUPC", "UPC bị report"),
      F("officialSongTitle", "Tên bài chính thức"), F("officialArtist", "Nghệ sĩ chính thức"), F("officialURL", "Link chính thức (Official sound / MV)"), F("officialISRC", "ISRC chính thức"), F("officialUPC", "UPC chính thức"), F("tiktokProfile", "Link profile TikTok của nghệ sĩ"), NOTE] },
  artist_profile: { vi: "Artist Profile", sub: "Tạo mới, verify, cập nhật, gộp hoặc chuyển profile nghệ sĩ trên các nền tảng.", group: "Artist Profile", ticket: "artist_profile", special: "artist_profile" },
  co_trong_net_youtube: { vi: "Có trong Net YouTube", sub: "Đưa bài vào Net YouTube.", group: "Yêu cầu nền tảng", ticket: "co_trong_net_youtube", fields: [...SONG, NOTE] },
  pre_order_itunes: { vi: "Pre-order iTunes", sub: "Đặt pre-order trên iTunes.", group: "Yêu cầu nền tảng", ticket: "pre_order_itunes", fields: [...SONG, NOTE] },
  priority_sync_lyric: { vi: "Priority Sync Lyric", sub: "Đồng bộ lời ưu tiên.", group: "Yêu cầu nền tảng", ticket: "priority_sync_lyric", fields: [...SONG, NOTE] },
  mv_spotify: { vi: "Music Video on Spotify", sub: "Đưa MV lên Spotify.", group: "Yêu cầu nền tảng", ticket: "mv_spotify", fields: [...SONG, NOTE] },
  discovery_mode_spotify: { vi: "Discovery Mode on Spotify", sub: "Đăng ký Discovery Mode trên Spotify.", group: "Yêu cầu nền tảng", ticket: "discovery_mode_spotify", fields: [...SONG, NOTE] },
  youtube_ads: { vi: "YouTube Ads", sub: "Chạy quảng cáo YouTube cho một bài.", group: "Yêu cầu nền tảng", ticket: "youtube_ads",
    fields: [F("ten_bai", "Tên bài", { required: true }), F("artist", "Nghệ sĩ", { required: true }), F("did", "Mã DID của bài (nếu bạn biết)"), F("adUrl", "Link video chạy Ads", { required: true }), F("soLuong", "Số lượng đặt (nếu có)"), NOTE] },
  // Round 867 — based on the internal "Booking Không Trong Package (Nghệ Sĩ Trả)" ticket (lib/ticketConfigs.js booking_not_in_package): a booking for a product
  // that is NOT in a package — Hạng Mục (TikTok Channel | Ads), then the TikTok link(s) or the Ads platform + metric + quantity. Marketing picks the Brand, so it is not asked here.
  booking_vsounder: { vi: "Booking VSounder", sub: "Gửi yêu cầu booking (TikTok Channel hoặc Ads) cho một sản phẩm không nằm trong package.", group: "Booking", ticket: "booking_not_in_package",
    fields: [F("ten_bai", "Tên bài / sản phẩm", { required: true }), F("artist", "Nghệ sĩ", { required: true }), F("did", "Mã DID (nếu sản phẩm đã có DID)"), F("release_date", "Ngày phát hành (nếu chưa có DID)"),
      F("category", "Hạng mục", { type: "select", options: ["TikTok Channel", "Ads"], required: true }),
      F("tiktok_col", "Loại kênh TikTok", { type: "select", options: BK_TIKTOK_COLS, required: true, showIf: { key: "category", equals: "TikTok Channel" } }),
      F("linkUrl", "Link bài đăng / video cần booking hoặc chạy Ads (mỗi dòng một link)", { type: "textarea", required: true, max: 4000 }),   // Round 874 — Ads need the post link too (the ticket's Link column)
      F("platform", "Nền tảng chạy Ads", { type: "select", options: ["Facebook", "YouTube", "TikTok", "Spotify"], required: true, showIf: { key: "category", equals: "Ads" } }),
      F("ads_metric", "Chỉ số cần chạy", { type: "select", options: BK_ADS_METRICS, required: true, showIf: { key: "category", equals: "Ads" } }),
      F("soLuong", "Số lượng / số liệu cần đạt", { required: true, showIf: { key: "category", equals: "Ads" } }),
      NOTE] },
  other: { vi: "Yêu cầu khác", sub: "Bất kỳ yêu cầu nào không thuộc các loại trên.", group: "Khác", ticket: "khac",
    fields: [F("title", "Tiêu đề", { required: true }), F("note", "Mô tả chi tiết", { type: "textarea", required: true }), F("url", "Link liên quan (nếu có)", { type: "textarea", max: 4000 })] },
};
export const REQUEST_GROUPS = [...new Set(Object.values(REQUEST_KINDS).map((k) => k.group))];

export function cleanRequestForm(f) {
  if (!f || typeof f !== "object") return { ok: false, error: "Form trống." };
  const kind = String(f.kind || "");
  const K = REQUEST_KINDS[kind];
  if (!K) return { ok: false, error: "Vui lòng chọn loại yêu cầu." };
  const d = { kind, label: s(f.label, 160), sender_name: s(f.sender_name, 120), sender_role: s(f.sender_role, 120), contact_email: s(f.contact_email, 160).toLowerCase() };
  if (!d.label) return { ok: false, error: "Vui lòng nhập Label." };
  if (d.sender_name.length < 2) return { ok: false, error: "Vui lòng nhập tên người gửi." };
  if (!d.sender_role) return { ok: false, error: "Vui lòng chọn vai trò của bạn." };
  if (!EMAIL_RE.test(d.contact_email)) return { ok: false, error: "Vui lòng nhập email liên hệ hợp lệ." };
  // Round 832 — optional proof: a Drive link made by the upload box (or pasted); only Google Drive links are kept, plus the upload session key so AR can find the folder
  const proof = s(f.proof, 600); if (/^https:\/\/(drive|docs)\.google\.com\//i.test(proof)) d.proof = proof;
  const ik = s(f.inbox_key, 40); if (/^[a-f0-9]{16,40}$/.test(ik)) d.inbox_key = ik;
  if (K.special === "artist_profile") {
    const type = String(f.request_type || "");
    if (!REQUEST_TYPES.some((t) => t.key === type)) return { ok: false, error: "Vui lòng chọn loại yêu cầu profile." };
    const allowed = new Set(platformOptionsForType(type).map(([k]) => k));
    d.request_type = type; d.platforms = (Array.isArray(f.platforms) ? f.platforms : []).map(String).filter((p) => allowed.has(p));
    d.values = {};
    for (const fl of fieldsForType(type)) {
      const raw = f.values && f.values[fl.key];
      if (fl.perPlatform) { const o = {}; d.platforms.forEach((p) => { o[p] = s(raw && raw[p], 2000); }); d.values[fl.key] = o; }
      else d.values[fl.key] = s(raw, 2000);
    }
    d.note = s(f.note, 4000);
    const v = validateManagementFields(type, d.platforms, d.values);
    if (!v.ok) return { ok: false, error: v.reason || "Thiếu thông tin." };
    return { ok: true, data: d };
  }
  for (const fl of K.fields) {
    if (fl.showIf && d[fl.showIf.key] !== fl.showIf.equals) { d[fl.key] = ""; continue; }   // Round 867 — a field that is hidden on the form is neither required nor kept
    const v = s(f[fl.key], fl.max || (fl.type === "textarea" ? 4000 : 300));
    if (fl.type === "select" && v && !fl.options.includes(v)) return { ok: false, error: `${fl.label}: lựa chọn không hợp lệ.` };
    if (fl.required && !v) return { ok: false, error: `Vui lòng điền: ${fl.label}.` };
    d[fl.key] = v;
  }
  return { ok: true, data: d };
}
export const requestCode = (id) => "RQ-" + String(id || "").replace(/-/g, "").slice(0, 8).toUpperCase();
export function requestTitle(p) {
  if (p.kind === "other") return p.title || "";
  if (p.kind === "booking_vsounder") return `${p.ten_bai || p.event || ""} — ${p.artist || ""}`;
  if (p.kind === "report_conflict") return `${p.assetTitle || ""} — ${p.artist || ""}`;
  if (p.kind === "artist_profile") { const v = p.values || {}; return `${requestTypeLabel(p.request_type)} — ${v.artistName || (v.oldStageName && Object.values(v.oldStageName)[0]) || ""}`; }
  return `${p.ten_bai || ""} — ${p.artist || ""}`;
}
// the ticket.data AR's "Tạo ticket" writes (relatedDid = a DID resolved from title + artist, or what the sender typed)
export function buildRequestTicketData(sub, who, code, relatedDid = "") {
  const p = sub.payload || {}, from = `Từ form công khai ${code} — ${who}${p.proof ? `\nMinh chứng: ${p.proof}` : ""}`;
  switch (sub.kind) {
    case "manual_claim": return { label: p.label, tenBai: p.ten_bai, artist: p.artist, claimTimestamp: p.claim_timestamp || "", url: p.url, note: [p.note, from].filter(Boolean).join("\n") };
    case "takedown": return { request: `Gỡ bài: ${p.ten_bai} — ${p.artist}`, chiTiet: [`Link cần gỡ:\n${p.url}`, `Lý do: ${p.reason}`, p.note, from].filter(Boolean).join("\n\n") };
    case "report_conflict": { const o = { label: p.label }; REQUEST_KINDS.report_conflict.fields.forEach((fl) => { o[fl.key] = p[fl.key] || ""; }); o.note = [p.note, from].filter(Boolean).join("\n"); return o; }
    case "artist_profile": return { releaseId: "", ...buildManagementTicketData(p.request_type, p.platforms, p.values), note: [p.note, from].filter(Boolean).join("\n") };
    case "youtube_ads": return { relatedDid: relatedDid || p.did || "", adUrl: p.adUrl, soLuong: p.soLuong || "", note: [`${p.ten_bai} — ${p.artist}`, p.note, from].filter(Boolean).join("\n") };
    case "booking_vsounder": {   // Round 867 — the keys of booking_not_in_package; AR sees the same shape as a ticket typed in by hand. Brand is left for Marketing to pick.
      const did = relatedDid || p.did || "", ads = p.category === "Ads";
      return { relatedDid: did, productName: did ? "" : p.ten_bai, nonDidArtist: did ? "" : p.artist, nonDidReleaseDate: did ? "" : (p.release_date || ""), tenBai: p.ten_bai, label: p.label, category: p.category,
        platform: ads ? p.platform : "", hangMuc: ads ? p.ads_metric : p.tiktok_col, linkUrl: p.linkUrl, soLuong: ads ? p.soLuong : "", note: [p.note, from].filter(Boolean).join("\n") };
    }
    case "other": return { request: p.title, chiTiet: [p.note, p.url && `Link: ${p.url}`, from].filter(Boolean).join("\n\n") };
    default: return { releaseId: relatedDid || p.did || "", note: [`${p.ten_bai} — ${p.artist}`, p.note, from].filter(Boolean).join("\n") };   // the five DID + note platform tickets
  }
}
export const needsDidLookup = (kind) => ["booking_vsounder", "co_trong_net_youtube", "pre_order_itunes", "priority_sync_lyric", "mv_spotify", "discovery_mode_spotify", "youtube_ads"].includes(kind);

// Round 832 — what the public status page (/newrequest/status) shows. A request is "new" (received), "ticket" (taken by AR, the ticket moves on) or "rejected".
export const TICKET_STATUS_VI = { REQUESTED: "Đã tiếp nhận", PROCESS: "Đang xử lý", PENDING: "Đang chờ", COMPLETE: "Hoàn tất", COMPLETED: "Hoàn tất", DONE: "Hoàn tất", CANCELED: "Đã huỷ", CANCELLED: "Đã huỷ", REJECTED: "Không thực hiện được" };
export const requestStatusView = (sub, ticketStatus) => {
  if (sub.status === "rejected") return { step: 0, label: "Chưa được chấp nhận", tone: "bad" };
  if (sub.status === "ticket") {
    const t = String(ticketStatus || "").toUpperCase();
    if (["COMPLETE", "COMPLETED", "DONE"].includes(t)) return { step: 3, label: "Hoàn tất", tone: "ok" };
    if (["CANCELED", "CANCELLED", "REJECTED"].includes(t)) return { step: 0, label: TICKET_STATUS_VI[t] || t, tone: "bad" };
    if (t === "PROCESS") return { step: 2, label: "Đang xử lý", tone: "go" };
    return { step: 1, label: "Đã tiếp nhận", tone: "go" };
  }
  return { step: 1, label: "Đã nhận, chờ AR kiểm tra", tone: "wait" };
};
export const requestStatusUrl = (base, code, seg = "newrequest") => `${base}/${seg}/status?code=${encodeURIComponent(code)}`;
