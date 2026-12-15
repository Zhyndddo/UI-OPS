// Round 695 — shared pieces of the release-info form ("Thông tin phát hành", step 2 of /khai-bao). Browser + server.
import { composerError } from "./personName";
import { L, LE } from "./i18n";
import { MV_TYPE_OPTIONS } from "./pickerOptions";
// Round 720 — Preview Time is stored in SECONDS. "75" -> "75", "1:15" / "01:15" -> "75", "1:02:03" -> "3723". Anything else is kept as typed.
export function previewSeconds(v) {
  const s = String(v == null ? "" : v).trim().replace(/\s*(s|giây|sec)$/i, "");
  if (/^\d+(\.\d+)?$/.test(s)) return String(Math.round(Number(s)));
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(s);
  if (!m) return String(v == null ? "" : v).trim();
  return String(m[3] != null ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2]));
}
// Round 720 — links of the two commitments (leave "" = the words scroll to / open the terms block on the form)
export const TERMS_URL = "";
export const COPYRIGHT_POLICY_URL = "";
export const PROJECT_KINDS = [
  { key: "pitching", get label() { return L("Pitching & hỗ trợ truyền thông"); }, get sub() { return L("Gửi trước tối thiểu 14 ngày"); } },
  { key: "post_release", get label() { return L("Truyền thông sau phát hành"); }, get sub() { return L("Gửi trước ngày phát hành tối thiểu 04 ngày"); } },
  { key: "release_only", get label() { return L("Chỉ phát hành / phân phối (không Pitching)"); }, get sub() { return L("Gửi trước tối thiểu 04 ngày làm việc"); } },
  { key: "urgent", get label() { return L("Dự án gấp (phát hành trong 24–48h)"); }, get sub() { return L("TikTok ≥ 24h · Zing MP3 ≥ 48h (Thứ 2–Thứ 5) · Meta ≥ 04 ngày"); } },
];
// Round 781 — "Truyền thông sau phát hành" also opens the promo-assets section; both media kinds choose a support package
export const isMediaKind = (k) => k === "pitching" || k === "post_release";
// the support package is also asked on urgent projects (deliver-only otherwise)
export const hasPackageKind = (k) => isMediaKind(k) || k === "urgent";
export const SUPPORT_PACKAGES = [
  { key: "excl2", get label() { return L("Độc quyền 2 năm"); } },
  { key: "excl3", get label() { return L("Độc quyền 3 năm"); } },
  { key: "excl5", get label() { return L("Độc quyền 5 năm"); } },
  { key: "perpetual", get label() { return L("Độc quyền Vĩnh viễn"); } },
  { key: "vieent", get label() { return L("VIEENT đề xuất"); } },
];
// Round 808 — kind of MV (same list as the product page / Pre-release Workstation: releases.canva_status): Full, Lyric, Visualization
export const MV_TYPES = MV_TYPE_OPTIONS.filter(Boolean);
export const FILE_FIELDS = [
  { key: "audio", label: "File audio", hint: "24bit, 48000Hz, WAV" },
  { key: "artwork", get label() { return L("File hình"); }, hint: "3000x3000px" },
  { key: "mv", label: "File MV", get hint() { return L("nếu có"); } },
  { key: "dsp_photo", get label() { return L("Hình profile DSP"); }, get hint() { return L("nếu nghệ sĩ muốn cập nhật hình profile trước khi ra mắt"); } },
];
// Round 707 — artist profile links on the music platforms (picker with icons). Spotify + Apple Music are required unless the artist already released with VIEENT.
export const PLATFORMS = [
  { key: "spotify", label: "Spotify" }, { key: "apple", label: "Apple Music" }, { key: "zing", label: "Zing MP3" }, { key: "nct", label: "NCT" },
  { key: "tiktok", label: "TikTok" }, { key: "facebook", label: "Facebook" }, { key: "instagram", label: "Instagram" }, { key: "youtube", label: "YouTube" },
];
export const REQUIRED_PLATFORMS = ["spotify", "apple"];
export const PROMO_FIELDS = [
  { key: "artist_photo", label: "Artist Photo", get hint() { return L("bộ ảnh nghệ sĩ chất lượng cao"); } },
  { key: "mv_photo", label: "MV Photo", get hint() { return L("ảnh hậu trường, stills từ MV"); } },
  { key: "bts", label: "Behind The Scenes", get hint() { return L("clip / hình hậu trường thu âm, quay MV"); } },
  { key: "short_video", label: "Short Video / Lipsync TikTok", get hint() { return L("video ngắn quảng bá trước/sau phát hành"); } },
  { key: "cta", label: "CTA Video / Audio", get hint() { return L("video kêu gọi fan trên tất cả nền tảng"); } },
  { key: "media_plan", get label() { return L("Kế hoạch truyền thông"); }, get hint() { return L("master plan / timeline, nếu có"); } },
  { key: "design_file", get label() { return L("File hình thiết kế"); }, hint: "psd / tiff" },
];
export const DIRECTION_FIELDS = [
  { key: "goal", get label() { return L("Mục tiêu và ý định"); }, get hint() { return L("Lý do thực hiện dự án, thông điệp chính, cảm xúc mong muốn mang đến cho người nghe."); } },
  { key: "style", get label() { return L("Phong cách & cách tiếp cận"); }, get hint() { return L("Màu sắc âm nhạc, chất liệu / kỹ thuật sản xuất, sự thử nghiệm hoặc pha trộn phong cách."); } },
  { key: "story", get label() { return L("Ý nghĩa và câu chuyện"); }, get hint() { return L("Những suy nghĩ, cảm xúc, câu chuyện truyền cảm hứng gửi gắm trong tác phẩm."); } },
];
export const DESIGN_FIELDS = [
  { key: "spotify_video", label: "Spotify Video Banner", get hint() { return L("16:9 · .MOV/.MP4 · tối đa 30 giây · tối đa 500MB · tối thiểu 1280x720 · âm thanh chuẩn hóa theo Spotify"); } },
  { key: "spotify_image", label: "Spotify Image Banner", get hint() { return L("1.91:1 · 800x418 → 1200x628 px · .JPG · tối đa 1MB"); } },
  { key: "zing_psd", label: "Zing MP3", get hint() { return L("file PSD (Zing tự resize theo chuẩn hiển thị)"); } },
  { key: "nct", get label() { return L("Nhạc Của Tui (NCT)"); }, hint: "1280 x 256 px" },
  { key: "cta_clip", label: "Call-to-action video clip / audio", get hint() { return L("Zing MP3 / NCT / Spotify (khi BTV nền tảng yêu cầu)"); } },
];

const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const isoDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x));
// Round 770: tolerant link boxes — invisible characters (zero-width / BOM) are dropped, "drive.google.com/…" gets https://, and a link pasted after some text is cut out of it
const link = (v) => {
  let x = str(String(v == null ? "" : v).replace(/[\u200b-\u200d\u2060\ufeff]/g, ""), 500);
  // Round 792 — phone keyboards: full-width ：／, no-break spaces, "https//", "https:/", "https: //" are repaired; stray ) > " , . after a cut-out link are dropped
  x = x.replace(/\uff1a/g, ":").replace(/\uff0f/g, "/").replace(/[\u00a0\u2000-\u200a\u202a-\u202f\u205f\u3000]/g, " ").trim();
  x = x.replace(/(^|\s)(https?)\s*:?\s*\/{1,3}\s*(?=[a-z0-9])/i, (m0, a, h) => a + h.toLowerCase() + "://");
  const m = x.match(/https?:\/\/\S+/i);
  const sp = x.match(/^spotify:(artist|album|track|user|playlist|show|episode):([A-Za-z0-9]+)$/i);   // Spotify URI ("Copy Spotify URI") -> normal link
  if (sp) x = `https://open.spotify.com/${sp[1].toLowerCase()}/${sp[2]}`;
  else if (m && m.index > 0) x = m[0].replace(/[)>\]"'”’,.;]+$/, "");
  else if (!/^https?:\/\//i.test(x) && (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*/i.test(x) || /^www\.[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(x))) x = "https://" + x;
  return x;
};
const mapLinks = (src, fields) => Object.fromEntries(fields.map((f) => [f.key, link(src?.[f.key])]));

// working days from `from` (exclusive) to `to` (inclusive), Mon–Fri
export function workingDaysBetween(from, to) {
  let n = 0; const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (d < end) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) n += 1; }
  return n;
}
// Warning only (never blocks). Returns { level: "ok"|"warn"|"info", text }.
export function deadlineCheck(kind, releaseIso, now = new Date()) {
  if (!isoDate(releaseIso || "")) return { level: "info", text: L("Chọn ngày phát hành để kiểm tra thời hạn gửi dự án.") };
  const rel = new Date(releaseIso + "T00:00:00");
  const days = Math.round((rel - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  // Round 704 — a date in the past is allowed (catalogue / already-out songs) but flagged; it is a warning only
  if (days < 0) return { level: "warn", past: true, text: L("Ngày phát hành {0} đã qua. Bạn vẫn có thể gửi, nhưng hãy kiểm tra lại ngày phát hành.", releaseIso.split("-").reverse().join("/")) };
  if (kind === "pitching") return days >= 14 ? { level: "ok", text: L("Còn {0} ngày — đủ thời hạn Pitching (tối thiểu 14 ngày).", days) } : { level: "warn", late: true, text: L("Chỉ còn {0} ngày — dự án Pitching cần gửi trước tối thiểu 14 ngày.", days) };
  if (kind === "post_release") return days >= 4 ? { level: "ok", text: L("Còn {0} ngày — đủ thời hạn (tối thiểu 04 ngày trước ngày phát hành).", days) } : { level: "warn", late: true, text: L("Chỉ còn {0} ngày — dự án Truyền thông sau phát hành cần gửi trước ngày phát hành tối thiểu 04 ngày.", days) };
  if (kind === "release_only") { const w = workingDaysBetween(now, rel); return w >= 4 ? { level: "ok", text: L("Còn {0} ngày làm việc — đủ thời hạn (tối thiểu 04 ngày làm việc).", w) } : { level: "warn", text: L("Chỉ còn {0} ngày làm việc — dự án chỉ phát hành cần gửi trước tối thiểu 04 ngày làm việc.", w), late: true }; }
  if (kind === "urgent") return { level: "info", text: L("Dự án gấp: thời hạn tùy nền tảng — TikTok ≥ 24h, Zing MP3 ≥ 48h (chỉ nhận Thứ 2–Thứ 5), Meta ≥ 04 ngày.") };
  return { level: "info", text: L("Chọn loại dự án để kiểm tra thời hạn gửi.") };
}

// Returns { ok:true, data } | { ok:false, error } (Vietnamese messages shown to the submitter).
export const REST_MIN = 3;   // not "only deliver": at least this many of promo + direction (+ design for pitching) must be filled
// Round 703 — "Loại dự án" IS the gate: only Pitching & hỗ trợ truyền thông fills promo / direction / design; "Chỉ phát hành" and "Dự án gấp" deliver only.
export const isDeliverOnly = (a) => !!a.project_kind && !isMediaKind(a.project_kind);
export const RELEASE_TYPE_KEYS = ["Single", "EP", "Album"];
export function restFilled(a) {
  const n = (o) => Object.values(o || {}).filter((v) => String(v || "").trim()).length;
  return n(a.promo) + n(a.direction) + (a.project_kind === "pitching" ? n(a.design) : 0);
}
// opts.intro = the combined page (also needs the label + type page)
// Round 715 — optional per-track rights (only what differs from the shared declaration; empty = same as shared)
const cleanTrackRights = (r) => {
  const x = r && typeof r === "object" ? r : {};
  const keys = ["master", "performing", "publishing"];
  const pick = (g) => Object.fromEntries(keys.filter((k) => x[g] && x[g][k] === true).map((k) => [k, true]));
  const owned = pick("owned"), licensed = pick("licensed");
  keys.forEach((k) => { if (owned[k] && licensed[k]) delete licensed[k]; });
  const d = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "");
  const out = { owned, licensed, platforms: x.platforms === "all" || x.platforms === "some" ? x.platforms : "", platforms_note: String(x.platforms_note || "").slice(0, 300).trim(), term: x.term === "perpetual" || x.term === "limited" ? x.term : "", term_from: d(x.term_from), term_to: d(x.term_to), proof: String(x.proof || "").slice(0, 500).trim() };
  return out.platforms || out.term || out.proof || Object.keys(owned).length || Object.keys(licensed).length ? out : null;
};
// Round 830 — SOFT warning (never blocks): optional metadata the artist left empty. Names are shown as typed on the form; returns [] when all is filled.
export function softMissing(i) {
  const d = i || {}, e = (v) => !String(v ?? "").trim();
  const out = [];
  if (e(d.lyricist)) out.push("Lyricist");
  if (e(d.producer)) out.push("Producer");
  if (e(d.mixer)) out.push("Mixer");
  if (e(d.featuring)) out.push("Featuring");
  if (String(d.tiktok_demo_date || "").trim() && !(Array.isArray(d.demo_links) ? d.demo_links : []).some((x) => String(x || "").trim())) out.push("Link sound demo");
  if (e(d.lyrics) && !(d.files && String(d.files.lyrics || "").trim())) out.push("Lyrics");
  if (e(d.preview_time)) out.push("Preview time");
  return out;
}

export function cleanReleaseInfo(input, opts = {}) {
  const i = input || {};
  const kind = PROJECT_KINDS.some((k) => k.key === i.project_kind) ? i.project_kind : "";
  const genres = (Array.isArray(i.genres) ? i.genres : []).map((g) => str(g, 60)).filter(Boolean).slice(0, 2);
  // Round 805 — "NEW" / "New" / "new" (any case) in a profile box = the artist has no profile there yet and asks VIEENT to create one
  const profiles = (Array.isArray(i.profiles) ? i.profiles : []).map((r) => ({ p: PLATFORMS.some((x) => x.key === r?.p) ? r.p : "", url: /^\s*new\s*$/i.test(String(r?.url ?? "")) ? "NEW" : link(r?.url) })).filter((r) => r.p && r.url).slice(0, 16);
  const d = {
    song_title: str(i.song_title, 200), performer: str(i.performer, 200), composer: str(i.composer, 200), producer: str(i.producer, 200), mixer: str(i.mixer, 200), lyricist: str(i.lyricist, 200), featuring: str(i.featuring, 200),
    genres, project_kind: kind,
    release_date: isoDate(str(i.release_date, 10)) ? str(i.release_date, 10) : "",
    release_time: /^\d{2}:\d{2}$/.test(str(i.release_time, 5)) ? str(i.release_time, 5) : "",
    preview_time: previewSeconds(str(i.preview_time, 40)), tiktok_demo_date: isoDate(str(i.tiktok_demo_date, 10)) ? str(i.tiktok_demo_date, 10) : "",
    // Round 735: up to 4 extra preview times (beside the main one); "Link sound demo" rows when the TikTok demo date is already past
    preview_extra: (Array.isArray(i.preview_extra) ? i.preview_extra : []).map((x) => previewSeconds(str(x, 40))).filter(Boolean).slice(0, 4),
    demo_links: (Array.isArray(i.demo_links) ? i.demo_links : []).map((x) => link(x)).filter(Boolean).slice(0, 10),
    lyrics: str(i.lyrics, 20000), profile_links: str(i.profile_links, 1500), profiles, profile_returning: i.profile_returning === true,
    audio_kind: i.audio_kind === "demo" ? "demo" : "final", artwork_kind: i.artwork_kind === "demo" ? "demo" : "final", files: mapLinks(i.files, FILE_FIELDS), promo: mapLinks(i.promo, PROMO_FIELDS), design: kind === "pitching" ? mapLinks(i.design, DESIGN_FIELDS) : {},
    direction: Object.fromEntries(DIRECTION_FIELDS.map((f) => [f.key, str(i.direction?.[f.key], 2000)])),
    contact_email: str(i.contact_email, 120), sender_name: str(i.sender_name, 120), sender_role: str(i.sender_role, 120), note: str(i.note, 3000),
    label: str(i.label, 120), release_type: RELEASE_TYPE_KEYS.includes(i.release_type) ? i.release_type : "",
    deliver_only: !!kind && !isMediaKind(kind),
    support_package: hasPackageKind(kind) ? (SUPPORT_PACKAGES.some((p) => p.key === i.support_package) ? i.support_package : "vieent") : "",
  };
  // tracks: [{ title, composer, lyricist, producer, mixer, lyrics }] (an old plain string = just the title); empty detail = same as the main info
  d.tracks = d.release_type === "EP" || d.release_type === "Album" ? (Array.isArray(i.tracks) ? i.tracks : []).map((t) => {
    const o = typeof t === "string" ? { title: t } : (t || {});
    return { title: str(o.title, 200), performer: str(o.performer == null ? d.performer : o.performer, 200), featuring: str(o.featuring, 200), preview_time: previewSeconds(str(o.preview_time, 40)), preview_extra: (Array.isArray(o.preview_extra) ? o.preview_extra : []).map((x) => previewSeconds(str(x, 40))).filter(Boolean).slice(0, 4), rights_note: str(o.rights_note, 600), rights: cleanTrackRights(o.rights), composer: str(o.composer, 200), lyricist: str(o.lyricist, 200), producer: str(o.producer, 200), mixer: str(o.mixer, 200), lyrics: str(o.lyrics, 20000) };
  }).filter((t) => t.title).slice(0, 40) : [];
  d.late_ack = i.late_ack === true;
  d.mv_type = d.files && d.files.mv && MV_TYPES.includes(i.mv_type) ? i.mv_type : "";   // Round 808 — only kept while an MV link / file is there
  // Round 746 — AI Tagging (one answer per product). level none|some|all; parts only meaningful for "some"; credits = who is credited for each ticked part; events = what the sender did
  {
    const a = i.ai_tagging && typeof i.ai_tagging === "object" ? i.ai_tagging : {};
    const pt = { song: a.parts?.song === true, beat: a.parts?.beat === true, vocal: a.parts?.vocal === true };
    let level = ["none", "some", "all"].includes(a.level) ? a.level : "";
    if (level === "some" && pt.song && pt.beat && pt.vocal) level = "all";
    const join = (...xs) => xs.map((x) => String(x || "").trim()).filter(Boolean).join(" / ");
    const credits = level === "some" ? { ...(pt.song ? { song: join(d.composer, d.lyricist) } : {}), ...(pt.beat ? { beat: join(d.producer, d.mixer) } : {}), ...(pt.vocal ? { vocal: join(d.performer, d.featuring) } : {}) } : {};
    const evs = ["choose_none", "choose_some", "choose_all", "reenter_human", "decline_human", "tick_song", "tick_beat", "tick_vocal"];
    const events = (Array.isArray(a.events) ? a.events : []).filter((e) => e && evs.includes(e.ev)).slice(-30).map((e) => ({ ev: e.ev, at: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(e.at || "")) ? String(e.at) : "" }));
    d.ai_tagging = { level, parts: level === "some" ? pt : { song: false, beat: false, vocal: false }, credits, events };
  }
  if (d.deliver_only) { d.promo = {}; d.direction = {}; d.design = {}; }
  // Round 731 — collects EVERY problem: { ok:false, error: first message, errors:[{ key, error }] }; key = block of the form
  // (intro | meta | tracks | extra | time | files | promo | sender) so the page can scroll to the first one.
  const errors = [];
  const bad = (key, error, target) => errors.push({ key, error, ...(target ? { target } : {}) });   // target = id of the exact input (Round 771)
  if (opts.intro) {
    if (!d.label) bad("intro", LE("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng)."));
    if (!d.release_type) bad("intro", LE("Vui lòng chọn loại hình: Single / EP / Album."));
    else if ((d.release_type === "EP" || d.release_type === "Album") && d.tracks.length < (d.release_type === "Album" ? 6 : 4)) bad("intro", LE("Vui lòng nhập tracklist của {0} (ít nhất {1} track).", d.release_type, d.release_type === "Album" ? 6 : 4));
  }
  if (!d.song_title) bad("meta", LE("Vui lòng nhập tên bài hát."));
  if (!d.performer) bad("meta", LE("Vui lòng nhập nghệ sĩ trình bày."));
  if (!d.composer) bad("meta", LE("Vui lòng nhập tên người sáng tác."));
  { const ce = composerError(d.composer); if (ce && d.composer) bad("meta", ce); const te = d.tracks.map((t, n) => composerError(t.composer, LE("Track {0} – Sáng tác", n + 1))).find(Boolean); if (te) bad("tracks", te); }
  if (!d.profile_returning) {
    const miss = REQUIRED_PLATFORMS.filter((k) => !d.profiles.some((r) => r.p === k));
    if (miss.length) bad("extra", LE("Vui lòng thêm link profile nghệ sĩ trên {0} (hoặc tích \"Đã phát hành với VIEENT trước đây\").", miss.map((k) => PLATFORMS.find((x) => x.key === k).label).join(LE(" và "))));
  }
  if (opts.intro) {
    const t = d.ai_tagging;
    if (!t.level) bad("ai_tagging", LE("Vui lòng chọn mục AI Tagging: sản phẩm có sử dụng AI hay không."));
    else if (t.level === "some" && !(t.parts.song || t.parts.beat || t.parts.vocal)) bad("ai_tagging", LE("Vui lòng tích ít nhất một phần của sản phẩm có sử dụng AI."));
    else if (t.level === "all") bad("ai_tagging", LE("VIEENT không nhận sản phẩm được tạo hoàn toàn bằng AI. Vui lòng sử dụng vocal thật hoặc làm lại beat thủ công."));
  }
  if (!kind) bad("time", LE("Vui lòng chọn loại dự án (Pitching / Truyền thông sau phát hành / chỉ phát hành / gấp)."));
  if (!d.release_date) bad("time", LE("Vui lòng chọn ngày phát hành."));
  if (!d.files.audio || !d.files.artwork) bad("files", LE("Vui lòng thêm link hoặc tải lên File audio và File hình (artwork) — hai mục này bắt buộc."));
  if (kind && d.release_date) {
    const dlc = deadlineCheck(kind, d.release_date, opts.now);
    if (dlc.late && !d.late_ack) bad("time", LE("Ngày phát hành chưa đủ thời hạn gửi tối thiểu. Vui lòng tích xác nhận đã hiểu ở mục Thời gian phát hành."));
  }
  // Round 781 — promo assets are optional (the form warns before sending when empty); the support package defaults to "VIEENT đề xuất" when not chosen
  if (d.contact_email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(d.contact_email)) bad("sender", LE("Email liên hệ không hợp lệ."));
  d.demo_links.forEach((v, i) => { if (!/^https?:\/\/\S+$/i.test(v)) bad("time", LE("Link sound demo {0} phải là đường link bắt đầu bằng http:// hoặc https://.", i + 1), `fld-demo-${i}`); });
  // Round 771 — one error per wrong box, each with the id of its input so the page jumps to exactly that box
  const badBoxes = (src, fields, group, sec) => fields.forEach((f) => { const v = src?.[f.key]; if (v && !/^https?:\/\//i.test(v)) bad(sec, LE("Ô link “{0}” phải bắt đầu bằng http:// hoặc https://.", f.label) + ` («${String(v).slice(0, 40)}»)`, `fld-${group}.${f.key}`); });
  badBoxes(d.files, FILE_FIELDS, "files", "files");
  badBoxes(d.promo, PROMO_FIELDS, "promo", "promo");
  badBoxes(d.design, DESIGN_FIELDS, "design", "promo");
  { const seen = {}; d.profiles.forEach((r) => { const n = (seen[r.p] = (seen[r.p] ?? -1) + 1); if (r.url && r.url !== "NEW" && !/^https?:\/\//i.test(r.url)) bad("extra", LE("Link profile {0} phải bắt đầu bằng http:// hoặc https://.", (PLATFORMS.find((x) => x.key === r.p) || {}).label || r.p) + ` («${String(r.url).slice(0, 40)}»)`, `fld-profile-${r.p}-${n}`); }); }
  if (errors.length) return { ok: false, error: errors[0].error, errors };
  return { ok: true, data: d };
}
