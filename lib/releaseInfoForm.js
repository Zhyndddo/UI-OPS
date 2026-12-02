// Round 695 — shared pieces of the release-info form ("Thông tin phát hành", step 2 of /khai-bao). Browser + server.
import { composerError } from "./personName";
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
  { key: "pitching", label: "Pitching & hỗ trợ truyền thông", sub: "Gửi trước tối thiểu 14 ngày" },
  { key: "release_only", label: "Chỉ phát hành / phân phối (không Pitching)", sub: "Gửi trước tối thiểu 04 ngày làm việc" },
  { key: "urgent", label: "Dự án gấp (phát hành trong 24–48h)", sub: "TikTok ≥ 24h · Zing MP3 ≥ 48h (Thứ 2–Thứ 5) · Meta ≥ 04 ngày" },
];
export const FILE_FIELDS = [
  { key: "audio", label: "File audio", hint: "24bit, 48000Hz, WAV" },
  { key: "artwork", label: "File hình", hint: "3000x3000px" },
  { key: "mv", label: "File MV", hint: "nếu có" },
  { key: "dsp_photo", label: "Hình profile DSP", hint: "nếu nghệ sĩ muốn cập nhật hình profile trước khi ra mắt" },
];
// Round 707 — artist profile links on the music platforms (picker with icons). Spotify + Apple Music are required unless the artist already released with VIEENT.
export const PLATFORMS = [
  { key: "spotify", label: "Spotify" }, { key: "apple", label: "Apple Music" }, { key: "zing", label: "Zing MP3" }, { key: "nct", label: "NCT" },
  { key: "tiktok", label: "TikTok" }, { key: "facebook", label: "Facebook" }, { key: "instagram", label: "Instagram" }, { key: "youtube", label: "YouTube" },
];
export const REQUIRED_PLATFORMS = ["spotify", "apple"];
export const PROMO_FIELDS = [
  { key: "artist_photo", label: "Artist Photo", hint: "bộ ảnh nghệ sĩ chất lượng cao" },
  { key: "mv_photo", label: "MV Photo", hint: "ảnh hậu trường, stills từ MV" },
  { key: "bts", label: "Behind The Scenes", hint: "clip / hình hậu trường thu âm, quay MV" },
  { key: "short_video", label: "Short Video / Lipsync TikTok", hint: "video ngắn quảng bá trước/sau phát hành" },
  { key: "cta", label: "CTA Video / Audio", hint: "video kêu gọi fan trên tất cả nền tảng" },
  { key: "media_plan", label: "Kế hoạch truyền thông", hint: "master plan / timeline, nếu có" },
  { key: "design_file", label: "File hình thiết kế", hint: "psd / tiff" },
];
export const DIRECTION_FIELDS = [
  { key: "goal", label: "Mục tiêu và ý định", hint: "Lý do thực hiện dự án, thông điệp chính, cảm xúc mong muốn mang đến cho người nghe." },
  { key: "style", label: "Phong cách & cách tiếp cận", hint: "Màu sắc âm nhạc, chất liệu / kỹ thuật sản xuất, sự thử nghiệm hoặc pha trộn phong cách." },
  { key: "story", label: "Ý nghĩa và câu chuyện", hint: "Những suy nghĩ, cảm xúc, câu chuyện truyền cảm hứng gửi gắm trong tác phẩm." },
];
export const DESIGN_FIELDS = [
  { key: "spotify_video", label: "Spotify Video Banner", hint: "16:9 · .MOV/.MP4 · tối đa 30 giây · tối đa 500MB · tối thiểu 1280x720 · âm thanh chuẩn hóa theo Spotify" },
  { key: "spotify_image", label: "Spotify Image Banner", hint: "1.91:1 · 800x418 → 1200x628 px · .JPG · tối đa 1MB" },
  { key: "zing_psd", label: "Zing MP3", hint: "file PSD (Zing tự resize theo chuẩn hiển thị)" },
  { key: "nct", label: "Nhạc Của Tui (NCT)", hint: "1280 x 256 px" },
  { key: "cta_clip", label: "Call-to-action video clip / audio", hint: "Zing MP3 / NCT / Spotify (khi BTV nền tảng yêu cầu)" },
];

const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const isoDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x));
const link = (v) => str(v, 500);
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
  if (!isoDate(releaseIso || "")) return { level: "info", text: "Chọn ngày phát hành để kiểm tra thời hạn gửi dự án." };
  const rel = new Date(releaseIso + "T00:00:00");
  const days = Math.round((rel - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  // Round 704 — a date in the past is allowed (catalogue / already-out songs) but flagged; it is a warning only
  if (days < 0) return { level: "warn", past: true, text: `Ngày phát hành ${releaseIso.split("-").reverse().join("/")} đã qua. Bạn vẫn có thể gửi, nhưng hãy kiểm tra lại ngày phát hành.` };
  if (kind === "pitching") return days >= 14 ? { level: "ok", text: `Còn ${days} ngày — đủ thời hạn Pitching (tối thiểu 14 ngày).` } : { level: "warn", late: true, text: `Chỉ còn ${days} ngày — dự án Pitching cần gửi trước tối thiểu 14 ngày.` };
  if (kind === "release_only") { const w = workingDaysBetween(now, rel); return w >= 4 ? { level: "ok", text: `Còn ${w} ngày làm việc — đủ thời hạn (tối thiểu 04 ngày làm việc).` } : { level: "warn", text: `Chỉ còn ${w} ngày làm việc — dự án chỉ phát hành cần gửi trước tối thiểu 04 ngày làm việc.`, late: true }; }
  if (kind === "urgent") return { level: "info", text: "Dự án gấp: thời hạn tùy nền tảng — TikTok ≥ 24h, Zing MP3 ≥ 48h (chỉ nhận Thứ 2–Thứ 5), Meta ≥ 04 ngày." };
  return { level: "info", text: "Chọn loại dự án để kiểm tra thời hạn gửi." };
}

// Returns { ok:true, data } | { ok:false, error } (Vietnamese messages shown to the submitter).
export const REST_MIN = 3;   // not "only deliver": at least this many of promo + direction (+ design for pitching) must be filled
// Round 703 — "Loại dự án" IS the gate: only Pitching & hỗ trợ truyền thông fills promo / direction / design; "Chỉ phát hành" and "Dự án gấp" deliver only.
export const isDeliverOnly = (a) => !!a.project_kind && a.project_kind !== "pitching";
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
export function cleanReleaseInfo(input, opts = {}) {
  const i = input || {};
  const kind = PROJECT_KINDS.some((k) => k.key === i.project_kind) ? i.project_kind : "";
  const genres = (Array.isArray(i.genres) ? i.genres : []).map((g) => str(g, 60)).filter(Boolean).slice(0, 2);
  const profiles = (Array.isArray(i.profiles) ? i.profiles : []).map((r) => ({ p: PLATFORMS.some((x) => x.key === r?.p) ? r.p : "", url: link(r?.url) })).filter((r) => r.p && r.url).slice(0, 16);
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
    deliver_only: !!kind && kind !== "pitching",
  };
  // tracks: [{ title, composer, lyricist, producer, mixer, lyrics }] (an old plain string = just the title); empty detail = same as the main info
  d.tracks = d.release_type === "EP" || d.release_type === "Album" ? (Array.isArray(i.tracks) ? i.tracks : []).map((t) => {
    const o = typeof t === "string" ? { title: t } : (t || {});
    return { title: str(o.title, 200), performer: str(o.performer == null ? d.performer : o.performer, 200), featuring: str(o.featuring, 200), preview_time: previewSeconds(str(o.preview_time, 40)), preview_extra: (Array.isArray(o.preview_extra) ? o.preview_extra : []).map((x) => previewSeconds(str(x, 40))).filter(Boolean).slice(0, 4), rights_note: str(o.rights_note, 600), rights: cleanTrackRights(o.rights), composer: str(o.composer, 200), lyricist: str(o.lyricist, 200), producer: str(o.producer, 200), mixer: str(o.mixer, 200), lyrics: str(o.lyrics, 20000) };
  }).filter((t) => t.title).slice(0, 40) : [];
  d.late_ack = i.late_ack === true;
  if (d.deliver_only) { d.promo = {}; d.direction = {}; d.design = {}; }
  // Round 731 — collects EVERY problem: { ok:false, error: first message, errors:[{ key, error }] }; key = block of the form
  // (intro | meta | tracks | extra | time | files | promo | sender) so the page can scroll to the first one.
  const errors = [];
  const bad = (key, error) => errors.push({ key, error });
  if (opts.intro) {
    if (!d.label) bad("intro", "Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng).");
    if (!d.release_type) bad("intro", "Vui lòng chọn loại hình: Single / EP / Album.");
    else if ((d.release_type === "EP" || d.release_type === "Album") && d.tracks.length < (d.release_type === "Album" ? 6 : 4)) bad("intro", `Vui lòng nhập tracklist của ${d.release_type} (ít nhất ${d.release_type === "Album" ? 6 : 4} track).`);
  }
  if (!d.song_title) bad("meta", "Vui lòng nhập tên bài hát.");
  if (!d.performer) bad("meta", "Vui lòng nhập nghệ sĩ trình bày.");
  if (!d.composer) bad("meta", "Vui lòng nhập tên người sáng tác.");
  { const ce = composerError(d.composer); if (ce && d.composer) bad("meta", ce); const te = d.tracks.map((t, n) => composerError(t.composer, `Track ${n + 1} – Sáng tác`)).find(Boolean); if (te) bad("tracks", te); }
  if (!d.profile_returning) {
    const miss = REQUIRED_PLATFORMS.filter((k) => !d.profiles.some((r) => r.p === k));
    if (miss.length) bad("extra", `Vui lòng thêm link profile nghệ sĩ trên ${miss.map((k) => PLATFORMS.find((x) => x.key === k).label).join(" và ")} (hoặc tích "Đã phát hành với VIEENT trước đây").`);
  }
  if (!kind) bad("time", "Vui lòng chọn loại dự án (Pitching / chỉ phát hành / gấp).");
  if (!d.release_date) bad("time", "Vui lòng chọn ngày phát hành.");
  if (!d.files.audio || !d.files.artwork) bad("files", "Vui lòng thêm link hoặc tải lên File audio và File hình (artwork) — hai mục này bắt buộc.");
  if (kind && d.release_date) {
    const dlc = deadlineCheck(kind, d.release_date, opts.now);
    if (dlc.late && !d.late_ack) bad("time", "Ngày phát hành chưa đủ thời hạn gửi tối thiểu. Vui lòng tích xác nhận đã hiểu ở mục Thời gian phát hành.");
  }
  if (kind && !d.deliver_only && restFilled(d) < REST_MIN) bad("promo", `Vui lòng điền ít nhất ${REST_MIN} mục ở phần Tư liệu truyền thông / Định hướng nội dung${d.project_kind === "pitching" ? " / Thiết kế" : ""} (hiện có ${restFilled(d)}), hoặc chọn loại dự án "Chỉ phát hành".`);
  if (d.contact_email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(d.contact_email)) bad("sender", "Email liên hệ không hợp lệ.");
  if (d.demo_links.some((v) => !/^https?:\/\/\S+$/i.test(v))) bad("time", "Link sound demo phải là đường link bắt đầu bằng http:// hoặc https://.");
  const badLink = [...Object.values(d.files), ...Object.values(d.promo), ...Object.values(d.design), ...d.profiles.map((r) => r.url)].find((v) => v && !/^https?:\/\//i.test(v));
  if (badLink) bad("files", "Các ô link phải bắt đầu bằng http:// hoặc https://.");
  if (errors.length) return { ok: false, error: errors[0].error, errors };
  return { ok: true, data: d };
}
