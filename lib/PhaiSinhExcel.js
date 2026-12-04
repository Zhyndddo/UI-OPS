"use client";
// Round 760 — Phái sinh form: download an Excel template and import many derivative versions (each row can have its own original song).
// Runs in the browser (SheetJS is loaded only when a button is pressed). The import only FILLS the form; the normal checks still run on submit.
import { useRef, useState } from "react";
import { patchDateCells } from "./xlsxDates";
import { emptyTrack, VERSIONS, MAX_TRACKS, autoName } from "./phaiSinhForm";
import { rightsUsed } from "./phaiSinhRights";
import { hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { L } from "./i18n";

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, "");
// key, template header, accepted header spellings (normalised, parentheses removed)
const COLS = [
  ["original_title", "Tên bài gốc *", ["tenbaigoc", "originaltitle", "originalsong", "baigoc"]],
  ["original_artist", "Nghệ sĩ bài gốc *", ["nghesibaigoc", "originalartist"]],
  ["original_did", "DID bài gốc", ["didbaigoc", "originaldid", "did"]],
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
  ["ai", "AI Tagging * (none / song, beat, vocal)", ["aitagging", "ai"]],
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
  const ws = XLSX.utils.aoa_to_sheet([COLS.map((c) => c[1])]);
  ws["!cols"] = COLS.map((c) => ({ wch: Math.max(18, c[1].length + 2) }));
  XLSX.utils.book_append_sheet(wb, ws, "Bản phái sinh");
  const help = [
    ["VIEENT — Mẫu nhập nhiều bản phái sinh / Template for many derivative versions"],
    [""],
    ["Mỗi dòng ở sheet 'Bản phái sinh' là MỘT bản phái sinh. Các cột có dấu * là bắt buộc (link audio có thể để trống và tải file lên trên form). / One row = one derivative version. Columns marked * are required (the audio link may stay empty and be uploaded on the form)."],
    ["Tác quyền khai báo ở mục 4 trên form (áp dụng cho tất cả các dòng). / Rights are declared in section 4 of the form (applies to all rows)."],
    ["Mỗi dòng có thể thuộc một bài gốc khác nhau: điền Tên / Nghệ sĩ / DID hoặc Link của bài gốc trên chính dòng đó. / Each row can have a different original song: fill the original's title / artist / DID or link on that row."],
    [""],
    ["Phiên bản / Version", VERSIONS.join(" | ")],
    ["AI Tagging", "none = không dùng AI / no AI;  song, beat, vocal = phần nào có dùng AI (vd: beat, vocal) / which parts used AI. VIEENT không nhận 100% AI."],
    ["Ngày phát hành / Date", "yyyy-mm-dd (vd 2026-12-25) hoặc dd/mm/yyyy"],
    ["Link", "Bắt đầu bằng https:// (Drive / Dropbox… đã mở quyền xem)"],
    [""],
    ["Ví dụ / Example (không nhập dòng này / do not import this row)"],
    COLS.map((c) => c[1]),
    ["Tên bài A", "Nghệ sĩ A", "DID123456", "", "Tên bài A (Lofi)", "Lofi", "Nghệ sĩ B", "", "", "", "", "", "Lofi", "2026-12-25", "https://drive.google.com/…", "", "", "", "none"],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(help);
  ws2["!cols"] = [{ wch: 28 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(wb, ws2, "Hướng dẫn");
  XLSX.writeFile(wb, "VIEENT-phai-sinh-mau.xlsx");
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
    const a = aiOf(get(r, "ai")); if (a.bad) warnings.push(`${L("Dòng")} ${line}: ${L("không hiểu mục AI Tagging — hãy chọn lại trên form.")}`); t.ai_tagging = a.ai;
    if (a.ai?.level === "all") warnings.push(`${L("Dòng")} ${line}: ${L("VIEENT không nhận sản phẩm 100% AI.")}`);
    const ot = get(r, "original_title"), oa = get(r, "original_artist");
    if (ot || oa) {
      const k = norm(ot || main.title) + "|" + norm(oa || main.artist);
      if (k === mk) { if (!mainFill) mainFill = { did: get(r, "original_did"), link: link(get(r, "original_link")) || "" }; }
      else { t.own_original = true; t.orig_title = ot; t.orig_artist = oa; t.orig_did = get(r, "original_did"); t.orig_link = link(get(r, "original_link")) || ""; others.add(k); }
    }
    if (!t.ten_bai) t.ten_bai = autoName(t.own_original ? t.orig_title : main.title, t.version);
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
        const r = parseRows(rows, { title: f.original_title, artist: f.original_artist, did: f.original_did, link: f.original_link });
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
      const blank = (t) => !t.version && !t.artist && !t.link_audio && (!t.ten_bai || t.ten_bai === o.original_title);
      const keep = o.tracks.filter((t) => !blank(t));
      const lastR = [...keep].reverse().find((t) => rightsUsed(t.rights));   // Round 762 — imported rows start with the rights of the last version already on the form
      const add = res.tracks.slice(0, Math.max(0, MAX_TRACKS - keep.length)).map((t) => (lastR && !rightsUsed(t.rights) ? { ...t, rights: JSON.parse(JSON.stringify(lastR.rights)) } : t));
      const next = { ...o, tracks: [...keep, ...add] };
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
        <button type="button" style={btn} onClick={() => downloadTemplate().catch((x) => setErr(x.message))}>{L("⬇ Tải file Excel mẫu")}</button>
        <button type="button" style={btn} disabled={busy} onClick={() => input.current?.click()}>{busy ? L("Đang đọc…") : L("⬆ Nhập từ Excel")}</button>
        <input ref={input} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={pick} />
      </div>
      <div style={{ ...hintS, marginTop: 4 }}>{L("Mỗi dòng Excel là một bản phái sinh và có thể thuộc một bài gốc khác nhau. Nhập xong bạn vẫn xem và sửa từng bản bên dưới, rồi tải file audio lên.")}</div>
      {err && <div style={{ color: "#a01818", fontSize: 13, marginTop: 6 }}>⚠️ {err}</div>}
      {res && (
        <div style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }}>
          <div>✅ <b>{res.fileName}</b>: {res.stats.total} {L("bản phái sinh")}{res.stats.own ? ` · ${res.stats.own} ${L("bản thuộc bài gốc khác")} (${res.stats.others} ${L("bài gốc khác nhau")})` : ""}.</div>
          <div style={{ maxHeight: 150, overflowY: "auto", margin: "6px 0", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }}>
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
