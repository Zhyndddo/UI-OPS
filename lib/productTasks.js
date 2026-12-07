// Round 785 — the AR task list per product (from "TEMPLATE PROJECT MASTER FILE" > Task tab). Pure data + auto rules, no I/O.
//  key   : stable id (used in the Telegram button, <= 24 chars)      label : short Vietnamese text shown in the message
//  team  : OPS / LEGAL / MARKETING / ARTIST / YOUTUBE                 due   : days relative to the release date (negative = before) — guessed from "Quy trình tổng", edit freely
//  auto  : (ctx) => true when the app already shows the task is done; no auto = ticked by hand with a button (open -> done -> skip "không áp dụng")
// ctx = { r: release row, info: release_info_forms row | null, rights: n confirmed declarations, mb: media_booking ticket | null }
export const PHASES = ["BRIEF & DATA", "DEALING", "LEGAL", "PRE-RELEASE", "RELEASE", "POST-RELEASE"];
const T = (key, phase, team, label, due, auto) => ({ key, phase, team, label, due, auto });
const yes = (v) => String(v) === "true";
const has = (v) => !!String(v ?? "").trim();
const anyVal = (o) => Object.values(o || {}).some((v) => has(v));

export const TASKS = [
  T("b_date", "BRIEF & DATA", "ARTIST", "Xác nhận ngày & giờ phát hành", -35, ({ r }) => has(r.release_date) && String(r.release_date).slice(0, 10) !== "2026-12-31"),
  T("b_type", "BRIEF & DATA", "ARTIST", "Xác nhận Single/EP/Album, số track", -35, ({ info }) => !!info),
  T("b_assets", "BRIEF & DATA", "ARTIST", "Thu thập asset ban đầu (demo, artwork, lyrics, metadata)", -35, ({ r }) => yes(r.meta_audio) && yes(r.meta_artwork) && yes(r.meta_lyric)),
  T("b_legal", "BRIEF & DATA", "LEGAL", "Legal check: quyền sở hữu / độc quyền", -35, ({ rights }) => rights > 0),
  T("b_quality", "BRIEF & DATA", "OPS", "Check chất lượng Audio, Artwork", -35),
  T("b_profile", "BRIEF & DATA", "ARTIST", "Thu thập social / DSP profile", -35, ({ info }) => !!info && (Array.isArray(info.answers?.profiles) ? info.answers.profiles.length > 0 : false)),
  T("b_drive", "BRIEF & DATA", "OPS", "Tạo link Drive + cập nhật File Project Management", -35, ({ r }) => has(r.drive_link)),
  T("d_info", "DEALING", "MARKETING", "Gửi thông tin team marketing + check Gói hỗ trợ truyền thông", -28, ({ r, mb }) => !!mb || yes(r.package_ticket_sent)),
  T("d_pkg", "DEALING", "MARKETING", "Gửi Gói hỗ trợ truyền thông", -28, ({ mb }) => !!mb?.status_log?.COMPLETE),
  T("l_pkg", "LEGAL", "MARKETING", "Chốt Gói hỗ trợ truyền thông (nghệ sĩ)", -21, ({ r }) => yes(r.package_locked)),
  T("l_c1", "LEGAL", "OPS", "[NEW LABEL] Thu thập thông tin hợp đồng", -21),
  T("l_c2", "LEGAL", "OPS", "[NEW LABEL] Gửi hợp đồng", -21),
  T("l_c3", "LEGAL", "OPS", "[NEW LABEL] Kí hợp đồng (nghệ sĩ)", -21),
  T("l_pl1", "LEGAL", "ARTIST", "Soạn Phụ lục truyền thông", -21, ({ r }) => yes(r.phu_luc_requested) || has(r.link_phu_luc)),
  T("l_pl2", "LEGAL", "LEGAL", "Gửi Phụ lục truyền thông", -21, ({ r }) => has(r.phu_luc_ngay_gui)),
  T("l_pl3", "LEGAL", "LEGAL", "Kí Phụ lục truyền thông (nghệ sĩ)", -21, ({ r }) => has(r.phu_luc_ngay_ky)),
  T("l_bk1", "LEGAL", "ARTIST", "Báo chi phí booking (nếu có)", -21),
  T("l_bk2", "LEGAL", "ARTIST", "Thanh toán booking / xác nhận cấn trừ doanh thu (nếu có)", -21),
  T("p_meta", "PRE-RELEASE", "OPS", "Xác nhận metadata (nghệ sĩ, credit, lyrics, audio, artwork)", -7, ({ r }) => ["meta_audio", "meta_artwork", "meta_lyric", "meta_doc"].every((k) => yes(r[k]))),
  T("p_aq", "PRE-RELEASE", "MARKETING", "Xác nhận audio, artwork đúng chuẩn", -7),
  T("p_sound", "PRE-RELEASE", "ARTIST", "Chốt phương án TikTok: sound phát hành hay sound gốc", -7),
  T("p_dates", "PRE-RELEASE", "OPS", "Xác nhận lịch: pre-order iTunes, phát hành, air TikTok / Facebook", -7),
  T("p_setup", "PRE-RELEASE", "OPS", "Gửi thông tin team DATA + set-up release lên hệ thống", -7, ({ r }) => yes(r.requested)),
  T("p_share", "PRE-RELEASE", "OPS", "Gửi link share cho nghệ sĩ xác nhận final", -3, ({ r }) => has(r.link_share)),
  T("p_smart", "PRE-RELEASE", "OPS", "Gửi smartlink / pre-order iTunes (nếu có)", -3, ({ r }) => has(r.smartlink) || has(r.link_preorder)),
  T("p_pitch", "PRE-RELEASE", "OPS", "Gửi pitching DSP + cập nhật kết quả cho nghệ sĩ", -7),
  T("p_mat", "PRE-RELEASE", "ARTIST", "Tổng hợp material truyền thông (MV, ảnh, BTS, video TikTok)", -7, ({ info }) => anyVal(info?.answers?.promo)),
  T("p_book", "PRE-RELEASE", "ARTIST", "Triển khai gói booking truyền thông", -7),
  T("p_tomkt", "PRE-RELEASE", "ARTIST", "Gửi thông tin truyền thông cho team Marketing", -7),
  T("p_q", "PRE-RELEASE", "MARKETING", "Gửi bộ câu hỏi truyền thông cho nghệ sĩ (nếu có)", -7),
  T("p_cd1", "PRE-RELEASE", "MARKETING", "Gửi Content Direction (nếu có)", -7),
  T("p_cd2", "PRE-RELEASE", "MARKETING", "Chốt Content Direction (nghệ sĩ)", -5),
  T("p_im1", "PRE-RELEASE", "MARKETING", "Gửi hình ảnh truyền thông (OUTNOW, CONGRATS, TIN TỨC)", -5),
  T("p_im2", "PRE-RELEASE", "MARKETING", "Chốt hình ảnh truyền thông (nghệ sĩ)", -3),
  T("p_pl1", "PRE-RELEASE", "MARKETING", "Gửi lịch trình triển khai truyền thông chi tiết", -5),
  T("p_pl2", "PRE-RELEASE", "MARKETING", "Chốt lịch trình truyền thông (nghệ sĩ)", -3),
  T("y_1", "PRE-RELEASE", "YOUTUBE", "[YT NET] Check hạng mục upload kênh YouTube nghệ sĩ", -7),
  T("y_2", "PRE-RELEASE", "YOUTUBE", "[YT NET] Hỗ trợ set up công chiếu Teaser, MV, Short", -5),
  T("y_3", "PRE-RELEASE", "YOUTUBE", "[YT NET] Gửi link YouTube MV Official cho nghệ sĩ xác nhận", -3),
  T("y_4", "PRE-RELEASE", "YOUTUBE", "[YT NET] Gửi link công chiếu MV Official", -1),
  T("y_5", "PRE-RELEASE", "OPS", "[YT KHÔNG NET] Hỗ trợ unclaim link MV Official trước công chiếu", -1),
  T("r_smart", "RELEASE", "OPS", "Update Smartlink đủ link DSP + kiểm tra hiển thị từng DSP", 0, ({ r }) => yes(r.confirm_smartlink_updated)),
  T("r_live", "RELEASE", "OPS", "Gửi link cho nghệ sĩ + confirm đã live đủ nền tảng", 0, ({ r }) => ["confirm_spotify_correct", "confirm_apple_correct", "confirm_zing_correct", "confirm_nct_correct"].every((k) => yes(r[k]))),
  T("r_share", "RELEASE", "MARKETING", "Hỗ trợ nghệ sĩ share post (nếu có)", 0),
  T("r_post", "RELEASE", "MARKETING", "Publish post truyền thông (fanpage, TikTok/Shorts)", 0),
  T("o_bk", "POST-RELEASE", "OPS", "Quick update: tình hình trả booking đợt 1", 3),
  T("o_24", "POST-RELEASE", "OPS", "Quick update: thành tích sau 24–72h", 3),
  T("o_rep", "POST-RELEASE", "MARKETING", "Tổng hợp Media Report (stream, kênh, banner, playlist)", 7, ({ r }) => has(r.link_media_report) || has(r.link_media_report_custom)),
  T("o_sendrep", "POST-RELEASE", "MARKETING", "Gửi Media Report cho nghệ sĩ sau 1 tuần", 8),
  T("o_social", "POST-RELEASE", "MARKETING", "Theo dõi social plan sau release + cập nhật nghệ sĩ", 14),
  T("o_1w", "POST-RELEASE", "MARKETING", "Quick update: thành tích sau 1 tuần", 8),
  T("o_next", "POST-RELEASE", "MARKETING", "Đề xuất bước tiếp theo (remarketing, PR)", 14),
  T("o_close", "POST-RELEASE", "MARKETING", "Tổng kết và lưu trữ dự án sau 1 tháng", 30),
  T("o_unc", "POST-RELEASE", "OPS", "Unclaim link YouTube phái sinh trong 24h sau khi nghệ sĩ xác nhận", 30),
  T("o_bad", "POST-RELEASE", "OPS", "Report link phát hành không chính thống", 30),
];
export const TASK_BY_KEY = Object.fromEntries(TASKS.map((t) => [t.key, t]));
