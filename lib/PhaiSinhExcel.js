"use client";
// Round 760 — Phái sinh form: download an Excel template and import many derivative versions (each row can have its own original song).
// Runs in the browser (SheetJS is loaded only when a button is pressed). The import only FILLS the form; the normal checks still run on submit.
import { useRef, useState } from "react";
import { patchDateCells } from "./xlsxDates";
import { emptyTrack, applyAlbumNames, VERSIONS, MAX_TRACKS, autoName } from "./phaiSinhForm";
import { rightsUsed } from "./phaiSinhRights";
import { hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { L } from "./i18n";

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, "");
// key, template header, accepted header spellings (normalised, parentheses removed)
const COLS = [
  ["original_title", "Tên bài gốc *", ["tenbaigoc", "originaltitle", "originalsong", "baigoc"]],
  ["original_artist", "Nghệ sĩ bài gốc *", ["nghesibaigoc", "originalartist"]],
  ["original_link", "Link bài gốc", ["linkbaigoc", "originallink"]],
  ["ten_bai", "Tên bản phái sinh *", ["tenbanphaisinh", "tenbai", "derivativetitle", "title", "songtitle"]],
  ["version", "Phiên bản *", ["phienban", "version"]],
  ["artist", "Nghệ sĩ trình bày *", ["nghesitrinhbay", "artist", "performer"]],
  ["featuring", "Feature Artist", ["featureartist", "featuring", "feat", "ft"]],
  ["composer", "Composer", ["composer", "sangtac"]],
  ["lyricist", "Lyricist", ["lyricist"]],
  ["producer", "Producer", ["producer"]],
  ["mixer", "Mixer", ["mixer"]],
  ["genre", "Thể loại", ["theloai", "genre"]],
  ["release_date", "Ngày phát hành dự kiến (yyyy-mm-dd)", ["ngayphathanhdukien", "ngayphathanh", "releasedate"]],
  ["link_audio", "Link audio *", ["linkaudio", "audio", "audiolink"]],
  ["link_artwork", "Link artwork", ["linkartwork", "artwork", "artworklink"]],
  ["lyrics", "Lyrics / link lời bài hát", ["lyrics", "linklyrics", "loibaihat"]],
  ["note", "Ghi chú", ["ghichu", "note", "notes"]],
  ["ai_song", "AI - Song * (TRUE/FALSE)", ["aisong", "aitaggingsong"]],
  ["ai_beat", "AI - Beat * (TRUE/FALSE)", ["aibeat", "aitaggingbeat"]],
  ["ai_vocal", "AI - Vocal * (TRUE/FALSE)", ["aivocal", "aitaggingvocal"]],
  ["ai", "AI Tagging (cũ / old)", ["aitagging", "ai"]],
  ["album", "Album / EP (tùy chọn)", ["albumep", "album", "epalbum", "tenalbum", "ep", "tenep"]],
];
const ALIAS = {}; COLS.forEach(([k, h, al]) => { ALIAS[norm(h)] = k; al.forEach((a) => { ALIAS[a] = k; }); });

const versionOf = (v) => {
  const n = norm(v);
  if (!n) return "";
  if (n.includes("lofi")) return "Lofi";
  if (n.includes("remix")) return "Remix";
  if (n.includes("speed")) return "Speed up";
  if (n.includes("slow") || n.includes("reverb")) return "Slowed + Reverb";
  if (n.includes("instrumental") || n.includes("karaoke") || n === "beat") return "Instrumental / Beat";
  if (n.includes("acoustic")) return "Acoustic";
  if (n.includes("live")) return "Live";
  return "Khác";
};
const TCOLS = (cols) => cols.filter((c) => c[0] !== "ai");   // the old single AI column is still READ from old files, but no longer in the templates
const boolOf = (v) => { const n = norm(v); if (!n) return null; if (["true", "x", "1", "yes", "y", "co", "dung", "có"].includes(n)) return true; if (["false", "0", "no", "n", "khong", "sai"].includes(n)) return false; return undefined; };
// Round 791 — AI Tagging from three TRUE/FALSE columns (song, beat, vocal); falls back to the old single column
const aiFrom = (get, r) => {
  const v = ["ai_song", "ai_beat", "ai_vocal"].map((k) => boolOf(get(r, k)));
  if (v.every((x) => x === null)) return aiOf(get(r, "ai"));
  if (v.some((x) => x === undefined)) return { ai: null, bad: true };
  const parts = { song: !!v[0], beat: !!v[1], vocal: !!v[2] };
  const n = Object.values(parts).filter(Boolean).length;
  return { ai: { level: n === 0 ? "none" : n === 3 ? "all" : "some", parts, events: [] } };
};
const aiOf = (v) => {
  const n = norm(v);
  if (!n) return { ai: null };
  if (n.includes("100") || n === "all" || n.includes("hoantoan") || n.includes("toanbo")) return { ai: { level: "all", parts: { song: true, beat: true, vocal: true }, events: [] } };
  if (n === "none" || n === "no" || n.startsWith("khong") || n.startsWith("none")) return { ai: { level: "none", parts: { song: false, beat: false, vocal: false }, events: [] } };
  const parts = { song: /song|sangtac|composition|lyric/.test(n), beat: /beat|nhac/.test(n), vocal: /vocal|giong|voice/.test(n) };
  if (!parts.song && !parts.beat && !parts.vocal) return { ai: null, bad: true };
  return { ai: { level: parts.song && parts.beat && parts.vocal ? "all" : "some", parts, events: [] } };
};
const dateOf = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);   // day first, like the rest of the app
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};
const link = (v) => { const s = String(v ?? "").trim(); return /^https?:\/\/\S+$/i.test(s) ? s : s ? null : ""; };


export async function downloadTemplate() {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([TCOLS(COLS).map((c) => c[1])]);
  ws["!cols"] = TCOLS(COLS).map((c) => ({ wch: Math.max(18, c[1].length + 2) }));
  XLSX.utils.book_append_sheet(wb, ws, "Bản phái sinh");
  const help = [
    ["VIEENT — Mẫu nhập nhiều bản phái sinh / Template for many derivative versions"],
    [""],
    ["Mỗi dòng ở sheet 'Bản phái sinh' là MỘT bản phái sinh. Các cột có dấu * là bắt buộc (link audio có thể để trống và tải file lên trên form). / One row = one derivative version. Columns marked * are required (the audio link may stay empty and be uploaded on the form)."],
    ["Album / EP: ghi tên album hoặc EP ở cột 'Album / EP'; các bản có cùng tên (từ 2 bản trở lên) được gom thành một album. Để trống = Single. / Album / EP: write the album or EP name in the 'Album / EP' column; versions with the same name (2 or more) are grouped into one album. Empty = Single."],
    ["Tác quyền khai báo ở mục 4 trên form (áp dụng cho tất cả các dòng). / Rights are declared in section 4 of the form (applies to all rows)."],
    ["Mỗi dòng có thể thuộc một bài gốc khác nhau: điền Tên / Nghệ sĩ hoặc Link của bài gốc trên chính dòng đó. / Each row can have a different original song: fill the original's title / artist or link on that row."],
    [""],
    ["Phiên bản / Version", VERSIONS.join(" | ")],
    ["AI - Song / Beat / Vocal", "Mỗi cột trả lời TRUE (có dùng AI cho phần đó) hoặc FALSE (không dùng). / Each column: TRUE = AI was used for that part, FALSE = not used. VIEENT không nhận 100% AI (cả ba TRUE)."],
    ["Ngày phát hành / Date", "yyyy-mm-dd (vd 2026-12-25) hoặc dd/mm/yyyy"],
    ["Link", "Bắt đầu bằng https:// (Drive / Dropbox… đã mở quyền xem)"],
    [""],
    ["Ví dụ / Example (không nhập dòng này / do not import this row)"],
    TCOLS(COLS).map((c) => c[1]),
    TCOLS(COLS).map((c) => ({ original_title: "Tên bài A", original_artist: "Nghệ sĩ A", ten_bai: "Tên bài A (Lofi)", version: "Lofi", artist: "Nghệ sĩ B", genre: "Lofi", release_date: "2026-12-25", link_audio: "https://drive.google.com/…", ai_song: "FALSE", ai_beat: "FALSE", ai_vocal: "FALSE" }[c[0]] || "")),
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(help);
  ws2["!cols"] = [{ wch: 28 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(wb, ws2, "Hướng dẫn");
  XLSX.writeFile(wb, "VIEENT-phai-sinh-mau.xlsx");
}

// ───── Round 763 — BATCH sheet: ONE ROW PER ORIGINAL SONG, one tick column per version (expanded into one version row per tick) ─────
const BCOLS = [
  ["orig_title", "Tên bài gốc *", ["tenbaigoc", "originaltitle", "baigoc"]],
  ["orig_artist", "Nghệ sĩ bài gốc *", ["nghesibaigoc", "originalartist"]],
  ["orig_link", "Link Spotify bài gốc", ["linkspotifybaigoc", "linkbaigoc", "spotify", "spotifylink", "originallink"]],
  ["orig_upc", "UPC", ["upc", "upcbaigoc"]],
  ["orig_isrc", "ISRC", ["isrc", "isrcbaigoc"]],
  ["artist", "Nghệ sĩ trình bày (bản phái sinh)", ["nghesitrinhbay", "artist", "performer"]],
  ["featuring", "Feature Artist", ["featureartist", "featuring", "feat", "ft"]],
  ["composer", "Composer", ["composer", "sangtac"]],
  ["lyricist", "Lyricist", ["lyricist"]],
  ["producer", "Producer", ["producer"]],
  ["mixer", "Mixer", ["mixer"]],
  ["genre", "Thể loại", ["theloai", "genre"]],
  ["release_date", "Ngày phát hành dự kiến (yyyy-mm-dd)", ["ngayphathanhdukien", "ngayphathanh", "releasedate"]],
  ["link_audio", "Link audio (file / thư mục Drive)", ["linkaudio", "audio", "audiolink"]],
  ["link_artwork", "Link artwork", ["linkartwork", "artwork"]],
  ["ai_song", "AI - Song * (TRUE/FALSE)", ["aisong", "aitaggingsong"]],
  ["ai_beat", "AI - Beat * (TRUE/FALSE)", ["aibeat", "aitaggingbeat"]],
  ["ai_vocal", "AI - Vocal * (TRUE/FALSE)", ["aivocal", "aitaggingvocal"]],
  ["ai", "AI Tagging (cũ / old)", ["aitagging", "ai"]],
  ["album", "Album / EP (tùy chọn)", ["albumep", "album", "epalbum", "tenalbum", "ep", "tenep"]],
];
const BALIAS = {}; BCOLS.forEach(([k, h, al]) => { BALIAS[norm(h)] = k; al.forEach((a) => { BALIAS[a] = k; }); });
const VCOL = {}; VERSIONS.forEach((v) => { VCOL[norm(v)] = v; });
const tickOn = (v) => { const n = norm(v); return !!n && !["0", "no", "khong", "false", "n"].includes(n); };

export async function downloadBatchTemplate(type) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const head = [...TCOLS(BCOLS).map((c) => c[1]), ...VERSIONS];
  const ws = XLSX.utils.aoa_to_sheet([head]);
  ws["!cols"] = head.map((h) => ({ wch: Math.max(14, String(h).length + 2) }));
  XLSX.utils.book_append_sheet(wb, ws, "Danh sách bài gốc");
  const help = [
    ["VIEENT — Mẫu gửi NHIỀU BÀI GỐC cùng lúc / Template for a batch of originals" + (type === "kho_nhac" ? " (Kho nhạc)" : type === "chuyen_net" ? " (Chuyển net)" : "")],
    [""],
    ["Mỗi dòng là MỘT BÀI GỐC. Ở các cột phiên bản (Lofi, Remix…), ghi x vào phiên bản nào bạn muốn phát hành — mỗi dấu x tạo một bản phái sinh. / One row = ONE ORIGINAL SONG. Put an x under each version you want; every x becomes one derivative version."],
    ["Chuyển net (đã phát hành): cần Link Spotify HOẶC UPC / ISRC của bài gốc. / Transfer (already released): the original needs a Spotify link OR UPC / ISRC."],
    ["Kho nhạc (chưa phát hành): không cần link / mã của bài gốc. / Music stock (unreleased): no link or codes needed for the original."],
    ["Nghệ sĩ trình bày để trống = dùng nghệ sĩ bài gốc. Tác quyền khai báo từng bản trên form (có nút áp dụng cho tất cả). / Empty performer = the original's artist. Rights are set per version on the form (with an apply-to-all button)."],
    ["Link audio: link một file, hoặc link THƯ MỤC Drive chứa file của cả danh sách (đã mở quyền xem). / Audio link: one file, or a Drive FOLDER link holding the whole batch (view access on)."],
    ["AI - Song / Beat / Vocal", "Mỗi cột trả lời TRUE (có dùng AI cho phần đó) hoặc FALSE (không dùng). / Each column: TRUE = AI was used for that part, FALSE = not used. VIEENT không nhận 100% AI (cả ba TRUE)."],
    ["Ngày phát hành / Date", "yyyy-mm-dd (vd 2026-12-25) hoặc dd/mm/yyyy"],
    [""],
    ["Ví dụ / Example (không nhập dòng này / do not import this row)"],
    head,
    [...TCOLS(BCOLS).map((c) => ({ orig_title: "Tên bài A", orig_artist: "Nghệ sĩ A", orig_link: "https://open.spotify.com/track/…", release_date: "2026-12-25", link_audio: "https://drive.google.com/…", ai_song: "FALSE", ai_beat: "FALSE", ai_vocal: "FALSE" }[c[0]] || "")), ...VERSIONS.map((v) => (v === "Lofi" || v === "Remix" ? "x" : ""))],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(help);
  ws2["!cols"] = [{ wch: 28 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(wb, ws2, "Hướng dẫn");
  XLSX.writeFile(wb, "VIEENT-phai-sinh-lo-mau.xlsx");
}

// rows -> { batch:true, tracks, warnings, stats } | { error } ; returns null when the sheet is not a batch sheet
function parseBatchRows(rows) {
  let hi = -1, map = {}, vmap = {};
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const m = {}, vm = {};
    (rows[i] || []).forEach((c, ci) => { const n = norm(c); const k = BALIAS[n]; if (k && !(k in m)) m[k] = ci; if (VCOL[n] && !(VCOL[n] in vm)) vm[VCOL[n]] = ci; });
    if ("orig_title" in m && Object.keys(vm).length >= 1) { hi = i; map = m; vmap = vm; break; }
  }
  if (hi < 0) return null;
  const warnings = [], tracks = [];
  const get = (r, k) => (k in map ? String(r[map[k]] ?? "").trim() : "");
  let rowsRead = 0, noTick = 0;
  for (let ri = hi + 1; ri < rows.length; ri++) {
    const r = rows[ri] || [];
    const line = ri + 1;
    if (!get(r, "orig_title") && !get(r, "orig_artist")) continue;
    if (/^v[ií] d[uụ]|^example/i.test(String(r[0] ?? "").trim())) continue;
    rowsRead++;
    const vs = VERSIONS.filter((v) => v in vmap && tickOn(r[vmap[v]]));
    if (!vs.length) { noTick++; warnings.push(`${L("Dòng")} ${line}: ${L("chưa tick phiên bản nào, bỏ qua.")}`); continue; }
    const d = dateOf(get(r, "release_date")); if (d === null) warnings.push(`${L("Dòng")} ${line}: ${L("ngày phát hành không đọc được, bỏ qua.")}`);
    const lk = {}; for (const k of ["orig_link", "link_audio", "link_artwork"]) { const x = link(get(r, k)); if (x === null) { warnings.push(`${L("Dòng")} ${line}: ${L("link không hợp lệ")} (${k}).`); lk[k] = ""; } else lk[k] = x; }
    const a = aiFrom(get, r); if (a.bad) warnings.push(`${L("Dòng")} ${line}: ${L("không hiểu mục AI Tagging — hãy chọn lại trên form.")}`);
    if (a.ai?.level === "all") warnings.push(`${L("Dòng")} ${line}: ${L("VIEENT không nhận sản phẩm 100% AI.")}`);
    for (const v of vs) {
      if (tracks.length >= MAX_TRACKS) break;
      const t = emptyTrack();
      t.own_original = true; t.version = v;
      t.orig_title = get(r, "orig_title"); t.orig_artist = get(r, "orig_artist"); t.orig_did = get(r, "orig_did"); t.orig_link = lk.orig_link;
      t.orig_upc = get(r, "orig_upc").replace(/\D/g, "").slice(0, 14); t.orig_isrc = get(r, "orig_isrc").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      ["featuring", "composer", "lyricist", "producer", "mixer", "genre"].forEach((k) => { t[k] = get(r, k); });
      t.artist = get(r, "artist") || t.orig_artist;
      t.ten_bai = autoName(t.orig_title, v);
      t.release_date = d || ""; t.link_audio = lk.link_audio; t.link_artwork = lk.link_artwork; t.ai_tagging = a.ai; t.album_name = get(r, "album");
      tracks.push(t);
    }
  }
  if (!tracks.length) return { error: L("Không có dòng nào có tick phiên bản.") };
  if (tracks.length >= MAX_TRACKS) warnings.push(`${L("Chỉ đọc")} ${MAX_TRACKS} ${L("bản đầu tiên.")}`);
  return { batch: true, tracks, main: { title: "", artist: "", did: "", link: "" }, warnings, stats: { total: tracks.length, own: tracks.length, others: rowsRead } };
}

// rows (array of arrays) -> { tracks, main, warnings, stats } | { error }
function parseRows(rows, formMain) {
  let hi = -1, map = {};
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const m = {}; (rows[i] || []).forEach((c, ci) => { const k = ALIAS[norm(c)]; if (k && !(k in m)) m[k] = ci; });
    if (Object.keys(m).length >= 4 && "ten_bai" in m) { hi = i; map = m; break; }
  }
  if (hi < 0) return { error: L("Không nhận ra dòng tiêu đề. Hãy dùng file Excel mẫu (nút tải mẫu) và giữ nguyên tên các cột.") };
  const warnings = [];
  const get = (r, k) => (k in map ? String(r[map[k]] ?? "").trim() : "");
  const data = rows.slice(hi + 1).map((r, i) => ({ r, line: hi + 2 + i })).filter(({ r }) => (r || []).some((c) => String(c ?? "").trim()));
  if (!data.length) return { error: L("File không có dòng dữ liệu nào.") };
  const first = data.find(({ r }) => get(r, "original_title"));
  const main = formMain.title ? formMain : first ? { title: get(first.r, "original_title"), artist: get(first.r, "original_artist"), did: get(first.r, "original_did"), link: link(get(first.r, "original_link")) || "" } : formMain;
  const mk = norm(main.title) + "|" + norm(main.artist);
  const tracks = []; const others = new Set(); let mainFill = null;
  for (const { r, line } of data.slice(0, MAX_TRACKS)) {
    const t = emptyTrack();
    ["ten_bai", "artist", "featuring", "composer", "lyricist", "producer", "mixer", "genre", "lyrics", "note"].forEach((k) => { t[k] = get(r, k); });
    const v = get(r, "version"); t.version = versionOf(v);
    if (t.version === "Khác" && v) t.note = (t.note ? t.note + " · " : "") + "Phiên bản ghi trong Excel: " + v;
    if (v && !VERSIONS.includes(t.version)) t.version = "Khác";
    const d = dateOf(get(r, "release_date")); if (d === null) { warnings.push(`${L("Dòng")} ${line}: ${L("ngày phát hành không đọc được, bỏ qua.")}`); t.release_date = ""; } else t.release_date = d;
    for (const k of ["link_audio", "link_artwork"]) { const x = link(get(r, k)); if (x === null) { warnings.push(`${L("Dòng")} ${line}: ${L("link không hợp lệ")} (${k === "link_audio" ? "audio" : "artwork"}).`); t[k] = ""; } else t[k] = x; }
    const a = aiFrom(get, r); if (a.bad) warnings.push(`${L("Dòng")} ${line}: ${L("không hiểu mục AI Tagging — hãy chọn lại trên form.")}`); t.ai_tagging = a.ai;
    if (a.ai?.level === "all") warnings.push(`${L("Dòng")} ${line}: ${L("VIEENT không nhận sản phẩm 100% AI.")}`);
    const ot = get(r, "original_title"), oa = get(r, "original_artist");
    if (ot || oa) {
      const k = norm(ot || main.title) + "|" + norm(oa || main.artist);
      if (k === mk) { if (!mainFill) mainFill = { did: get(r, "original_did"), link: link(get(r, "original_link")) || "" }; }
      else { t.own_original = true; t.orig_title = ot; t.orig_artist = oa; t.orig_did = get(r, "original_did"); t.orig_link = link(get(r, "original_link")) || ""; others.add(k); }
    }
    if (!t.ten_bai) t.ten_bai = autoName(t.own_original ? t.orig_title : main.title, t.version);
    t.album_name = get(r, "album");
    tracks.push(t);
  }
  if (data.length > MAX_TRACKS) warnings.push(`${L("Chỉ đọc")} ${MAX_TRACKS} ${L("dòng đầu tiên.")}`);
  return { tracks, main, mainFill, warnings, stats: { total: tracks.length, own: tracks.filter((t) => t.own_original).length, others: others.size } };
}

export function ExcelImport({ f, setF }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef(null);
  const btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };

  async function pick(e) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    setErr(""); setRes(null);
    if (file.size > 3 * 1048576) { setErr(L("File quá lớn (tối đa 3 MB).")); return; }
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellNF: true });
      const names = wb.SheetNames.slice().sort((a) => (a === "Bản phái sinh" ? -1 : 0));
      let out = null;
      for (const name of names) {
        const sh = wb.Sheets[name];
        const rows = patchDateCells(XLSX, sh, XLSX.utils.sheet_to_json(sh, { header: 1, raw: false, defval: "" }));
        const r = parseBatchRows(rows) || parseRows(rows, { title: f.original_title, artist: f.original_artist, did: f.original_did, link: f.original_link });
        if (!r.error) { out = r; break; }
        out = out || r;
      }
      if (out?.error) setErr(out.error); else setRes({ ...out, fileName: file.name });
    } catch (x) { setErr(L("Không đọc được file Excel này.") + " " + (x?.message || "")); }
    setBusy(false);
  }
  function apply() {
    if (!res) return;
    setF((o) => {
      const blank = (t) => !t.version && !t.artist && !t.link_audio && !t.orig_title && (!t.ten_bai || t.ten_bai === o.original_title);
      const keep = o.tracks.filter((t) => !blank(t));
      const lastR = [...keep].reverse().find((t) => rightsUsed(t.rights));   // Round 762 — imported rows start with the rights of the last version already on the form
      const add = res.tracks.slice(0, Math.max(0, MAX_TRACKS - keep.length)).map((t) => (lastR && !rightsUsed(t.rights) ? { ...t, rights: JSON.parse(JSON.stringify(lastR.rights)) } : t));
      const g = applyAlbumNames(add);   // Round 790 — rows sharing an "Album / EP" name become one album
      const next = { ...o, tracks: [...keep, ...g.tracks], albums: [...(o.albums || []), ...g.albums] };
      if (res.batch) { if (o.batch_type === "song") next.batch_type = "chuyen_net"; return next; }   // a batch sheet brings its own originals
      if (!o.original_title) { next.original_title = res.main.title; next.original_artist = res.main.artist; }
      if (!next.original_did && (res.mainFill?.did || res.main.did)) next.original_did = res.mainFill?.did || res.main.did;
      if (!next.original_link && (res.mainFill?.link || res.main.link)) next.original_link = res.mainFill?.link || res.main.link;
      return next;
    });
    setRes(null);
  }
  return (
    <div style={{ border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "4px 0 10px", background: "#fafafa" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ fontSize: 13.5 }}>{L("Nhiều bản cùng lúc?")}</b>
        <button type="button" style={btn} onClick={() => (f.batch_type !== "song" ? downloadBatchTemplate(f.batch_type) : downloadTemplate()).catch((x) => setErr(x.message))}>{L("⬇ Tải file Excel mẫu")}</button>
        <button type="button" style={btn} disabled={busy} onClick={() => input.current?.click()}>{busy ? L("Đang đọc…") : L("⬆ Nhập từ Excel")}</button>
        <input ref={input} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={pick} />
      </div>
      <div style={{ ...hintS, marginTop: 4 }}>{f.batch_type !== "song" ? L("Mỗi dòng Excel là MỘT BÀI GỐC; tick (x) các phiên bản muốn phát hành, mỗi dấu x tạo một bản phái sinh. Nhập xong bạn vẫn xem và sửa từng bản bên dưới.") : L("Mỗi dòng Excel là một bản phái sinh và có thể thuộc một bài gốc khác nhau. Nhập xong bạn vẫn xem và sửa từng bản bên dưới, rồi tải file audio lên.")}</div>
      {err && <div style={{ color: "#a01818", fontSize: 13, marginTop: 6 }}>⚠️ {err}</div>}
      {res && (
        <div style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }}>
          <div>✅ <b>{res.fileName}</b>: {res.stats.total} {L("bản phái sinh")}{res.stats.own ? ` · ${res.stats.own} ${L("bản thuộc bài gốc khác")} (${res.stats.others} ${L("bài gốc khác nhau")})` : ""}.</div>
          <div style={{ maxHeight: 150, overflowY: "auto", margin: "6px 0", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }}>
            {res.batch && <div>{res.stats.others} {L("bài gốc")} → {res.stats.total} {L("bản phái sinh")}</div>}
            {res.tracks.slice(0, 40).map((t, i) => <div key={i}>{i + 1}. {t.ten_bai || "—"} · {t.version || "?"} · {t.artist || "?"}{t.own_original ? ` · ← ${t.orig_artist} – ${t.orig_title}` : ""}</div>)}
          </div>
          {res.warnings.length > 0 && <ul style={{ margin: "4px 0", paddingLeft: 18, color: "#9a5b00" }}>{res.warnings.slice(0, 10).map((w, i) => <li key={i}>{w}</li>)}{res.warnings.length > 10 && <li>…</li>}</ul>}
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" style={{ ...btn, background: OR, color: "#fff", border: "none" }} onClick={apply}>{L("Thêm vào form")}</button>
            <button type="button" style={btn} onClick={() => setRes(null)}>{L("Huỷ")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
