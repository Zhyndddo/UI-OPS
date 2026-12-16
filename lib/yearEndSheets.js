// Round 808 — turns the numbers from buildYearEnd() into the sheets of the year-end workbook (same sections as last year's VIEENT ON RECORD).
import { shortCount } from "./yearEnd";

const pc = (n) => (n || n === 0 ? `${n}%` : "");
const kv = (rows) => rows.map(([a, b, c]) => [a, b ?? "", c ?? ""]);

export function yearEndSheets(d) {
  const o = d.overview, y = d.year;
  const sheets = [];

  sheets.push({ name: "TỔNG QUAN", rows: [
    [`VIEENT ON RECORD ${y}`], [`Tạo lúc ${d.generatedAt.slice(0, 16).replace("T", " ")} (UTC) — số liệu lấy tự động từ app, ô "nhập tay" để team điền`], [],
    ["TỔNG DỰ ÁN", o.total, "", `Single ${o.single} · EP ${o.ep} · Album ${o.album}`],
    ["Single", o.single, pc(Math.round((o.single / (o.total || 1)) * 1000) / 10)],
    ["EP", o.ep, pc(Math.round((o.ep / (o.total || 1)) * 1000) / 10)],
    ["Album", o.album, pc(Math.round((o.album / (o.total || 1)) * 1000) / 10)], [],
    ["CHART (bài có mặt trên bảng xếp hạng Milestone)", o.chartTracks],
    ["PLAYLIST (sản phẩm có playlist / lượt nhắc)", `${o.playlistReleases} sản phẩm`, `${o.playlistMentions} lượt`],
    ["PLACE / BANNER (sản phẩm có banner / vị trí)", o.placeReleases], [],
    ["NGHỆ SĨ", o.artistsTotal, "", `Cũ ${o.artistsOld} · Mới ${o.artistsNew}`],
    ["RISING STAR", "(nhập tay)"], [],
    ["TỔNG VIEW (số liệu đã nhập trong Stream & Milestone)"],
    ["TikTok views", o.tiktokViews, shortCount(o.tiktokViews)],
    ["TikTok creations", o.tiktokCreations, shortCount(o.tiktokCreations)],
    ["Spotify streams", o.spotifyStreams, shortCount(o.spotifyStreams)],
    ["YouTube views", o.youtubeViews, shortCount(o.youtubeViews)], [],
    ["THỂ LOẠI (nhóm)", "Số dự án", "%"],
    ...o.groups.map((g) => [g.k, g.count, pc(g.pct)]), [],
    ["DỰ ÁN THEO THÁNG"], ...o.byMonth.map((m) => [`Tháng ${m.m}`, m.count]), [],
    ["LABEL (top 20)", "Số dự án", "%"], ...o.labels.map((g) => [g.k, g.count, pc(g.pct)]),
  ] });

  sheets.push({ name: "MUSIC", rows: [
    [`MUSIC ${y}`], [],
    ["THỂ LOẠI", "Số dự án", "%"], ...o.genres.map((g) => [g.k, g.count, pc(g.pct)]), [],
    ["NHÓM THỂ LOẠI", "Số dự án", "%"], ...o.groups.map((g) => [g.k, g.count, pc(g.pct)]), [],
    ["EP / ALBUM", "Loại", "Nghệ sĩ", "Ngày phát hành", "Thể loại"],
    ...d.music.eps.map((e) => [e.title, e.type, e.artist, e.date, e.genre]), [],
    ["BẢNG XẾP HẠNG", "Số bài", "Bài hạng 1", "Hạng cao nhất", "Bài / nghệ sĩ"],
    ...d.charts.map((c) => [c.chart, c.tracks, c.no1, c.bestRank, c.bestTrack]),
  ] });

  sheets.push({ name: "ARTIST", rows: [
    [`ARTIST ${y}`, "", "", "", "", "", "", ""],
    ["Monthly Listeners lấy từ Artist List (kèm ngày đọc ở cột cuối); Subscribers (YouTube) và Followers (Facebook) app chưa lưu — nhập tay; link lấy từ bảng Artists."], [],
    ["#", "Nghệ sĩ", "Số dự án", "Cũ / Mới", "Spotify streams (tổng các bài đã nhập)", "Streams LabelMaster (cả năm, bài hợp tác tính cho mọi nghệ sĩ đứng tên)", "Monthly Listeners", "YouTube Subs", "Facebook Followers", "Spotify", "YouTube", "Facebook", "Ngày đọc Monthly Listeners"],
    ...d.artist.top.map((a) => [a.n, a.name, a.releases, a.isNew ? "Mới" : "Cũ", a.spotifyStreams ?? "", a.lbmStreams ?? "", a.monthlyListeners ?? "", "", "", a.spotifyUrl, a.youtubeUrl, a.facebookUrl, a.monthlyListenersAt ? String(a.monthlyListenersAt).slice(0, 10).split("-").reverse().join("/") : ""]), [],
    ["PHÂN LOẠI NGHỆ SĨ", "Số nghệ sĩ"], ...d.artist.phanLoai.map((p) => [p.k, p.count]),
  ] });

  const mt = d.moment;
  sheets.push({ name: "MOMENT", rows: [
    [`MOMENT ${y}`], [],
    ["TIKTOK", "Tổng views", mt.tiktok.total, shortCount(mt.tiktok.total), "Tổng creations", mt.tiktok.creations],
    ...mt.tiktok.thresholds.map((t) => [t.label, t.count, pc(t.pct)]), [],
    ["#", "Bài", "Nghệ sĩ", "Views", "Creations", "Hạng chart cao nhất", "Ngày phát hành", "DID"],
    ...mt.tiktok.rows.map((r) => [r.n, r.title, r.artist, r.views, r.creations ?? "", r.chart, r.date, r.did || ""]), [],
    ["YOUTUBE", "Tổng views", mt.youtube.total, shortCount(mt.youtube.total)],
    ...mt.youtube.thresholds.map((t) => [t.label, t.count, pc(t.pct)]), [],
    ["#", "Bài", "Nghệ sĩ", "Views", "", "Hạng chart cao nhất", "Ngày phát hành", "DID"],
    ...mt.youtube.rows.map((r) => [r.n, r.title, r.artist, r.views, "", r.chart, r.date, r.did || ""]),
  ] });

  sheets.push({ name: "PROJECT", rows: [
    [`PROJECT ${y}`], [],
    ["LOẠI DỰ ÁN", "Số dự án", "%"], ...o.projectTypes.map((g) => [g.k, g.count, pc(g.pct)]), [],
    ["SỰ KIỆN / DỰ ÁN NỔI BẬT (nhập tay)", "Ngày", "Mô tả", "Nghệ sĩ liên quan"], ["", "", "", ""], ["", "", "", ""], ["", "", "", ""], [],
    ["REMARKABLE ACHIEVEMENT — sản phẩm nổi bật trong năm (tự động, xếp theo tổng lượt đã nhập)"],
    ["#", "Bài", "Nghệ sĩ", "Spotify", "TikTok views", "TikTok creations", "YouTube", "Số playlist", "BXH Nhạc Mới", "YouTube Trending", "Hạng chart cao nhất", "Chart", "Ghi chú"],
    ...d.achievements.map((a, i) => [i + 1, a.title, a.artist, a.spotify ?? "", a.tiktok ?? "", a.creations ?? "", a.youtube ?? "", a.playlists || "", a.bxh, a.trending, a.bestRank, a.bestChart, a.note]),
  ] });

  for (const m of d.months) {
    sheets.push({ name: m.label, rows: [
      [`THÁNG ${m.m}/${y}`, "", "", "", "", "", "", "", "", "", `${m.rows.length} dự án`],
      ["THÁNG", "DID", "LOẠI DỰ ÁN", "LABEL", "DỰ ÁN", "NGHỆ SĨ CHÍNH", "NGHỆ SĨ FEATURE", "THỂ LOẠI", "CHỦ ĐỀ", "GHI CHÚ AR", "NGÀY PHÁT HÀNH"],
      ...m.rows,
    ] });
  }

  // Round 832 — LabelMaster top streams of the year and the products that still miss data
  if (d.lbm && (d.lbm.stream.rows.length || d.lbm.short.rows.length)) sheets.push({ name: "LBM TOP", rows: [
    [`TOP STREAM TỪ LABELMASTER ${d.year}`, "", "", "", ""], [`Lấy lúc ${String(d.lbm.fetchedAt).slice(0, 16).replace("T", " ")} UTC · ${d.lbm.releases} sản phẩm khớp trong app · LBM chỉ trả top 100 mỗi loại`], [],
    ["STREAM (Spotify, nhạc, YouTube video)", "", "", "", ""], ["#", "Bài", "Nghệ sĩ", "Streams", "Short (TikTok/Shorts) cùng bài"],
    ...d.lbm.stream.rows.map((x, i) => [i + 1, x.title, x.artist, x.streams, x.other ?? ""]), [],
    ["SHORT (TikTok, YouTube Shorts)", "", "", "", ""], ["#", "Bài", "Nghệ sĩ", "Views", "Stream cùng bài"],
    ...d.lbm.short.rows.map((x, i) => [i + 1, x.title, x.artist, x.streams, x.other ?? ""]),
  ] });
  if (d.quality) sheets.push({ name: "DỮ LIỆU THIẾU", rows: [
    [`DỮ LIỆU CÒN THIẾU ${d.year} — ${d.quality.checked} sản phẩm đã phát hành${d.quality.upcoming ? ` (chưa tính ${d.quality.upcoming} sản phẩm chưa tới ngày phát hành)` : ""}`], [],
    ["Trường", "Số sản phẩm thiếu"], ...d.quality.perField.map((f) => [f.k, f.missing]), [],
    ["DID", "Bài", "Nghệ sĩ", "Ngày phát hành", "Đang thiếu"], ...d.quality.rows.map((r) => [r.did, r.title, r.artist, r.date, r.missing.join(", ")]),
  ] });

  sheets.push({ name: "GHI CHÚ", rows: [
    ["PHẦN CẦN NHẬP TAY / LƯU Ý"], [], ...d.manual.map((t) => [t]), [],
    ...(d.notes.length ? [["CẢNH BÁO KHI TẠO BÁO CÁO"], ...d.notes.map((t) => [t])] : []),
  ] });
  return sheets;
}
export { kv };
