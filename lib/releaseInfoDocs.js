// Round 696 — the content of the two generated documents, as plain blocks used by BOTH the PDF drawer (browser) and the .docx writer (server).
//   infoBlocks(answers)     -> "THÔNG TIN PHÁT HÀNH" (handout: 01 terms, 02 deadlines, 03 A/B/C filled in)
//   metadataBlocks(answers) -> "Metadata (Lyrics <title>)" (composer/producer, mixer, lyricist, release date, lyrics) — same layout as the doc kept in each Data folder
// Block types: title, sub, h1, h2, kv {k,v}, p, bullet, gap
import { PROJECT_KINDS, PLATFORMS, FILE_FIELDS, PROMO_FIELDS, DIRECTION_FIELDS, DESIGN_FIELDS, SUPPORT_PACKAGES } from "./releaseInfoForm";

import { L } from "./i18n";
const dmy = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const dash = (v) => (String(v || "").trim() ? String(v).trim() : "—");
const when = (a) => [dmy(a.release_date), a.release_time].filter(Boolean).join(" ") || "—";

export function infoFileName(a) { return L("{0} - {1} - THÔNG TIN PHÁT HÀNH", a.performer || L("Nghệ sĩ"), a.song_title || L("Bài hát")).replace(/[\\/:*?"<>|]/g, " "); }
export function metadataFileName(a) { return `Metadata (Lyrics ${a.song_title || L("Bài hát")})`.replace(/[\\/:*?"<>|]/g, " "); }

const RT_NAME = { master: "Master", get performing() { return L("Biểu diễn"); }, get publishing() { return L("Tác giả"); } };
const rightsText = (r) => [Object.keys(r.owned || {}).length && L("sở hữu {0}", Object.keys(r.owned).map((k) => RT_NAME[k]).join("/")), Object.keys(r.licensed || {}).length && L("cấp phép {0}", Object.keys(r.licensed).map((k) => RT_NAME[k]).join("/")), r.platforms === "all" ? L("mọi nền tảng") : r.platforms === "some" ? L("nền tảng: {0}", r.platforms_note || L("một số")) : "", r.term === "perpetual" ? L("vĩnh viễn") : r.term === "limited" ? L("thời hạn {0} → {1}", r.term_from || "?", r.term_to || "?") : "", r.proof && L("minh chứng: {0}", r.proof)].filter(Boolean).join(", ");
// Round 874 (demo) — opts.v2: the tracklist is one row per track, and EP / Album get an extra last page listing every track with its own info and lyrics
const isMulti = (a) => (a.release_type === "EP" || a.release_type === "Album") && (a.tracks || []).some((t) => (typeof t === "string" ? t : t?.title));
export function infoBlocks(a, opts = {}) {
  const b = infoBlocksBase(a, opts);
  if (opts.v2 && isMulti(a)) b.push(...trackPageBlocks(a));
  return b;
}
function trackPageBlocks(a) {
  const dash2 = (x) => (String(x || "").trim() ? String(x).trim() : "—");
  const out = [{ t: "pagebreak" }, { t: "h1", text: L("DANH SÁCH TRACK") }, { t: "p", text: L("Mỗi track kèm thông tin và lời bài hát riêng. Ô để trống = giống thông tin sản phẩm.") }];
  (a.tracks || []).map((t) => (typeof t === "string" ? { title: t } : (t || {}))).filter((t) => String(t.title || "").trim()).forEach((t, i) => {
    out.push({ t: "h2", text: `Track ${i + 1}: ${t.title}` });
    out.push({ t: "kv", k: L("Nghệ sĩ"), v: dash2(t.performer || a.performer) + (t.featuring ? ` · feat. ${t.featuring}` : "") });
    out.push({ t: "kv", k: L("Sáng tác"), v: dash2(t.composer || a.composer) }, { t: "kv", k: L("Người viết lời"), v: dash2(t.lyricist || t.composer || a.lyricist || a.composer) });
    out.push({ t: "kv", k: "Producer", v: dash2(t.producer || a.producer) }, { t: "kv", k: "Mixer", v: dash2(t.mixer || a.mixer) });
    const pv = [t.preview_time, ...(t.preview_extra || [])].filter(Boolean).map((x) => (/^\d+$/.test(String(x)) ? x + "s" : x)).join(" · ");
    if (pv) out.push({ t: "kv", k: "Preview", v: pv });
    if (t.rights) out.push({ t: "kv", k: L("Quyền riêng"), v: rightsText(t.rights) || "—" });
    if (t.rights_note) out.push({ t: "kv", k: L("Ghi chú quyền"), v: t.rights_note });
    const ly = String(t.lyrics || "").trim();
    if (!ly) out.push({ t: "kv", k: "Lyrics", v: "—" });
    else if (/^https?:\/\/\S+$/i.test(ly)) out.push({ t: "kv", k: "Lyrics", v: ly });
    else { out.push({ t: "kv", k: "Lyrics", v: L("(xem bên dưới)") }); ly.split(/\r?\n/).forEach((l) => out.push({ t: "p", text: l })); }
    out.push({ t: "gap" });
  });
  return out;
}
function infoBlocksBase(a, opts = {}) {
  const kind = PROJECT_KINDS.find((k) => k.key === a.project_kind);
  const b = [
    { t: "title", text: L("THÔNG TIN PHÁT HÀNH") },
    { t: "sub", text: `${dash(a.performer)} — ${dash(a.song_title)}` },
    { t: "h2", text: L("THÔNG TIN CHUNG") },
    { t: "kv", k: L("Tên sản phẩm"), v: dash(a.song_title) },
    { t: "kv", k: L("Nghệ sĩ trình bày (Main artist)"), v: dash(a.performer) },
    { t: "kv", k: L("Ngày phát hành"), v: a.release_date ? a.release_date.split("-").reverse().join("/") : "—" },
    { t: "kv", k: L("Người gửi"), v: dash(a.sender_name) },
    { t: "kv", k: "Email", v: dash(a.contact_email) },
    { t: "kv", k: L("Vai trò / chức vụ"), v: dash(a.sender_role) },
    { t: "kv", k: L("Ngày gửi"), v: a.sent_date || new Date().toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) },
    { t: "h1", text: L("01. XÁC NHẬN BẢN QUYỀN & CAM KẾT SỬ DỤNG (COPYRIGHT DECLARATION & TERMS)") },
    { t: "p", text: L("Bằng việc điền và gửi Bản Thông Tin Phát Hành này, Quý Đối tác và Nghệ sĩ cam kết:") },
    { t: "h2", text: L("QUYỀN SỞ HỮU & TÍNH SÁNG TẠO") },
    { t: "p", text: L("Cam kết tác phẩm gửi phát hành là tác phẩm nguyên bản, tự sáng tạo, không sao chép/nhái lại và tuân thủ đúng Luật Sở hữu trí tuệ.") },
    { t: "p", text: L("Đối với các Sản phẩm KHÔNG sở hữu 100%: Đối tác bắt buộc khai báo đầy đủ, chính xác thông tin các bên liên quan + thời hạn sở hữu cụ thể đối với 03 nhóm quyền:") },
    { t: "bullet", text: L("Master Rights (Quyền Nhà xuất bản / Bản Ghi)") },
    { t: "bullet", text: L("Performing Rights (Quyền Biểu diễn / Nghệ sĩ)") },
    { t: "bullet", text: L("Publishing Rights (Quyền Tác giả / Sáng tác)") },
    { t: "h2", text: L("CAM KẾT CHỐNG GIAN LẬN & TRÁCH NHIỆM PHÁP LÝ") },
    { t: "bullet", text: L("Nghiêm cấm mọi hành vi khai báo giả mạo, gian lận hoặc cung cấp thông tin/tài liệu sai sự thật.") },
    { t: "bullet", text: L("Trong trường hợp phát sinh tranh chấp, vi phạm bản quyền hoặc gian lận thông tin: Quý Đối tác chịu hoàn toàn trách nhiệm trước pháp luật, đồng thời chi trả toàn bộ chi phí bồi thường thiệt hại liên quan.") },
    { t: "bullet", text: L("Bên phát hành có quyền ngay lập tức gỡ bỏ sản phẩm, tạm dừng hợp tác và khấu trừ doanh thu để khắc phục hậu quả.") },
    { t: "p", text: L("(Khai báo chi tiết 03 nhóm quyền được thực hiện ở form Khai báo bản quyền riêng.)") },
    { t: "h1", text: L("02. QUY ĐỊNH VỀ THỜI GIAN GỬI DỰ ÁN (DEADLINE SEEDING & RELEASE)") },
    { t: "bullet", text: L("Dự án Pitching & Hỗ trợ truyền thông: trước tối thiểu 14 ngày.") },
    { t: "bullet", text: L("Dự án chỉ Phát hành/Phân phối (Không Pitching): trước tối thiểu 04 ngày làm việc.") },
    { t: "bullet", text: L("Dự án Truyền thông sau phát hành: gửi trước ngày phát hành tối thiểu 04 ngày.") },
    { t: "bullet", text: L("Dự án Gấp (phát hành trong 24–48h): TikTok tối thiểu 24h · Zing MP3 tối thiểu 48h (chỉ nhận Thứ 2 – Thứ 5) · Meta (Facebook/Instagram) tối thiểu 04 ngày.") },
    { t: "kv", k: L("Loại dự án đã chọn"), v: kind ? kind.label : "—" },
    { t: "h1", text: L("03. THÔNG TIN KỸ THUẬT & HỒ SƠ PHÁT HÀNH (METADATA & RELEASE ASSETS)") },
    { t: "h2", text: L("A. DỮ LIỆU SẢN PHẨM (METADATA)") },
    { t: "kv", k: "   Label", v: dash(a.label) },
    { t: "kv", k: L("   Loại hình"), v: dash(a.release_type) },
    ...(opts.v2 && isMulti(a) ? a.tracks.filter((t) => (typeof t === "string" ? t : t?.title)).map((t, i) => ({ t: "kv", k: `   Track ${i + 1}`, v: typeof t === "string" ? t : t.title })) : (a.release_type === "EP" || a.release_type === "Album") && (a.tracks || []).some((t) => (typeof t === "string" ? t : t?.title)) ? [{ t: "kv", k: "   Tracklist", v: a.tracks.filter((t) => (typeof t === "string" ? t : t?.title)).map((t, i) => `${i + 1}. ${typeof t === "string" ? t : t.title}`).join(" · ") }] : []),
    { t: "kv", k: L("1. Tên sản phẩm"), v: dash(a.song_title) },
    { t: "kv", k: L("2. Thể loại"), v: (a.genres || []).filter(Boolean).join(", ") || "—" },
    { t: "kv", k: L("3. Nghệ sĩ trình bày (Main artist)"), v: dash(a.performer) },
    { t: "kv", k: L("   Nghệ sĩ hợp tác (Featuring)"), v: dash(a.featuring) },
    ...(a.ai_tagging && a.ai_tagging.level ? [{ t: "kv", k: "   AI Tagging", v: a.ai_tagging.level === "none" ? L("Không dùng AI") : a.ai_tagging.level === "all" ? L("AI tạo toàn bộ") : [a.ai_tagging.parts?.song && L("Viết bài hát (lời + nhạc)") + (a.ai_tagging.credits?.song ? ` [${a.ai_tagging.credits.song}]` : ""), a.ai_tagging.parts?.beat && L("Beat (audio)") + (a.ai_tagging.credits?.beat ? ` [${a.ai_tagging.credits.beat}]` : ""), a.ai_tagging.parts?.vocal && L("Vocal (audio)") + (a.ai_tagging.credits?.vocal ? ` [${a.ai_tagging.credits.vocal}]` : "")].filter(Boolean).join(" · ") }] : []),
    { t: "kv", k: L("4. Sáng tác"), v: dash(a.composer) },
    { t: "kv", k: L("   Người viết lời"), v: dash(a.lyricist) },
    { t: "kv", k: "5. Producer", v: dash(a.producer) },
    { t: "kv", k: "6. Mixer", v: dash(a.mixer) },
    ...(((a.release_type === "EP" || a.release_type === "Album") && (a.tracks || []).some((t) => (typeof t === "string" ? t : t?.title))) ? [] : [{ t: "kv", k: "7. Preview Time", v: [a.preview_time, ...(a.preview_extra || [])].filter((x) => String(x || "").trim()).map((x) => (/^\d+$/.test(String(x)) ? x + L(" giây") : x)).join(" · ") || "—" }]),
    { t: "kv", k: L("8. Ngày phát hành demo TikTok"), v: a.tiktok_demo_date ? dmy(a.tiktok_demo_date) : "—" },
    ...((a.demo_links || []).filter(Boolean).length ? [{ t: "kv", k: "   Link sound demo", v: a.demo_links.filter(Boolean).join("\n") }] : []),
    { t: "kv", k: L("10. Ngày giờ phát hành"), v: when(a) },
  ];
  FILE_FIELDS.forEach((f, i) => b.push({ t: "kv", k: `${11 + i}. ${f.label}`, v: dash(a.files?.[f.key]) + (f.key === "mv" && a.files?.mv && a.mv_type ? ` (${a.mv_type})` : "") + ((f.key === "audio" || f.key === "artwork") && a.files?.[f.key] ? ((f.key === "audio" ? a.audio_kind : a.artwork_kind) === "demo" ? " (DEMO)" : L(" (chính thức)")) : "") }));
  const prof = (a.profiles || []).filter((r) => r && r.url).map((r) => `${PLATFORMS.find((x) => x.key === r.p)?.label || r.p}: ${r.url === "NEW" ? L("NEW — nhờ VIEENT tạo profile") : r.url}`).join(" · ") || a.profile_links;
  b.push({ t: "kv", k: L("{0}. Link profile nghệ sĩ", 11 + FILE_FIELDS.length), v: dash(prof) + (a.profile_returning ? L(" (đã phát hành với VIEENT trước đây)") : "") });
  (opts.v2 ? [] : a.tracks || []).filter((t) => t && typeof t === "object" && (t.performer || t.featuring || t.preview_time || (t.preview_extra || []).length || t.rights_note || t.rights || t.composer || t.lyricist || t.producer || t.mixer || t.lyrics)).forEach((t, i) => {
    b.push({ t: "kv", k: `   Track ${(a.tracks || []).indexOf(t) + 1}: ${t.title}`, v: [t.performer && L("Nghệ sĩ: {0}", t.performer), t.featuring && `Feat: ${t.featuring}`, (t.preview_time || (t.preview_extra || []).length) && `Preview: ${[t.preview_time, ...(t.preview_extra || [])].filter(Boolean).map((x) => (/^\d+$/.test(String(x)) ? x + "s" : x)).join(" · ")}`, t.composer && L("Sáng tác: {0}", t.composer), t.lyricist && L("Lời: {0}", t.lyricist), t.producer && `Producer: ${t.producer}`, t.mixer && `Mixer: ${t.mixer}`, t.rights && L("Quyền riêng: {0}", rightsText(t.rights)), t.rights_note && L("Ghi chú quyền: {0}", t.rights_note), t.lyrics && L("Lyrics (có)")].filter(Boolean).join(" · ") });
  });
  const lyUrl = /^https?:\/\/\S+$/i.test(String(a.lyrics || "").trim());
  b.push({ t: "kv", k: "9. Lyrics", v: a.lyrics ? (lyUrl ? String(a.lyrics).trim() : L("(xem bên dưới)")) : "—" });
  if (a.note) b.push({ t: "kv", k: L("   Ghi chú của đối tác"), v: String(a.note).replace(/\s*\n\s*/g, " · ") });
  if (a.lyrics && !lyUrl) { b.push({ t: "gap" }); String(a.lyrics).split(/\r?\n/).forEach((l) => b.push({ t: "p", text: l })); b.push({ t: "gap" }); }
  if (a.deliver_only) { b.push({ t: "h2", text: L("B. CHỈ PHÁT HÀNH / ONLY DELIVER") }); b.push({ t: "p", text: L("Đối tác chọn chỉ phát hành: không có tư liệu truyền thông, định hướng nội dung hay thiết kế.") }); if (a.project_kind === "urgent") { const pk = SUPPORT_PACKAGES.find((p) => p.key === a.support_package); b.push({ t: "h2", text: "C. " + L("ĐỀ XUẤT GÓI HỖ TRỢ TRUYỀN THÔNG") }); b.push({ t: "kv", k: L("Gói đề xuất"), v: pk ? pk.label : "—" }); }
  b.push({ t: "gap" }); b.push({ t: "p", text: L("Liên hệ: {0}", dash(a.contact_email)) }); return b; }
  b.push({ t: "h2", text: L("B. TƯ LIỆU TRUYỀN THÔNG (PROMO ASSETS)") });
  PROMO_FIELDS.forEach((f, i) => b.push({ t: "kv", k: `${i + 1}. ${f.label}`, v: dash(a.promo?.[f.key]) }));
  DIRECTION_FIELDS.forEach((f, i) => b.push({ t: "kv", k: `${i + 1}. ${f.label}`, v: dash(a.direction?.[f.key]) }));
  if (a.project_kind === "pitching") {
    b.push({ t: "h2", text: L("C. TƯ LIỆU THIẾT KẾ (DESIGN SPECS)") });
    DESIGN_FIELDS.forEach((f) => b.push({ t: "kv", k: f.label, v: dash(a.design?.[f.key]) }));
  }
  { const pk = SUPPORT_PACKAGES.find((p) => p.key === a.support_package);
    b.push({ t: "h2", text: (a.project_kind === "pitching" ? "D. " : "C. ") + L("ĐỀ XUẤT GÓI HỖ TRỢ TRUYỀN THÔNG") }); b.push({ t: "kv", k: L("Gói đề xuất"), v: pk ? pk.label : "—" }); }
  b.push({ t: "gap" }); b.push({ t: "p", text: L("Liên hệ: {0}", dash(a.contact_email)) });
  return b;
}

// "24.11 19h" style, like the hand-made Metadata doc
export function shortWhen(a) {
  if (!a.release_date) return "";
  const [, m, d] = a.release_date.split("-");
  let t = "";
  if (a.release_time) { const [h, mi] = a.release_time.split(":"); t = ` ${Number(h)}h${mi === "00" ? "" : mi}`; }
  return `${d}.${m}${t}`;
}
export function metadataBlocks(a) {
  const same = !a.producer || String(a.producer).trim().toLowerCase() === String(a.composer || "").trim().toLowerCase();
  const b = [];
  if (same) b.push({ t: "p", text: L("Sáng tác, producer: {0}", a.composer || "") });
  else { b.push({ t: "p", text: L("Sáng tác: {0}", a.composer || "") }); b.push({ t: "p", text: `Producer: ${a.producer || ""}` }); }
  b.push({ t: "p", text: `Mixer: ${a.mixer || ""}` });
  b.push({ t: "p", text: L("Người viết lời (Thơ): {0}", a.lyricist || "") });
  b.push({ t: "p", text: L("Ngày phát hành: {0}", shortWhen(a)) });
  b.push({ t: "gap" });
  b.push({ t: "h2", text: L("Lời bài hát") });
  String(a.lyrics || "").split(/\r?\n/).forEach((l) => b.push({ t: "p", text: l }));
  return b;
}
