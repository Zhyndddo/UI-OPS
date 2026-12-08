"use client";
// Round 780 — "Dán văn bản": partners send songs as text blocks
//   Title\nMain artist: …\nComposer: …\nProducer, Mixer: …\nPhát hành: 19:19 ngày 23.01.27
// One block per song (blank line between). Labels are matched loosely through ALIAS; labels we do not
// know are listed in the preview so the user maps them once for the whole paste (remembered per browser).
import { useMemo, useState } from "react";
import { emptyTrack, applyAlbumNames, VERSIONS, MAX_TRACKS } from "./phaiSinhForm";
import { rightsUsed } from "./phaiSinhRights";
import { hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { L } from "./i18n";

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");

// target key -> accepted label spellings (normalised on load)
const ALIAS_SRC = {
  title: ["tên bài", "tên bài hát", "bài hát", "song", "song title", "title", "track", "track title", "tên ca khúc", "ca khúc"],
  artist: ["main artist", "artist", "main", "ca sĩ", "ca sỹ", "nghệ sĩ", "nghệ sĩ trình bày", "nghệ sỹ", "người hát", "người thể hiện", "thể hiện", "trình bày", "performer", "singer", "vocal", "vocals", "primary artist", "lead artist", "casi", "nghe si"],
  featuring: ["feature", "featuring", "feature artist", "feat", "ft", "featured artist", "kết hợp", "ca sĩ kết hợp", "nghệ sĩ kết hợp"],
  composer: ["composer", "sáng tác", "nhạc sĩ", "nhạc sỹ", "tác giả", "tác giả nhạc", "nhạc", "music", "music by", "written by", "songwriter", "author", "compose", "composed by", "soạn nhạc"],
  lyricist: ["lyricist", "lyric", "lyrics by", "lời", "lời bài hát", "tác giả lời", "người viết lời", "viết lời", "writer", "lyrics writer", "lời việt", "tác giả lời bài hát"],
  producer: ["producer", "produce", "produced by", "sản xuất", "nhà sản xuất", "hòa âm", "hoà âm", "phối khí", "phối", "arranger", "arranged by", "beat", "beatmaker", "beat maker", "hòa âm phối khí"],
  mixer: ["mixer", "mix", "mixed by", "mixing", "master", "mastering", "mix master", "mix & master", "mixing & mastering", "mix/master"],
  genre: ["genre", "thể loại", "dòng nhạc", "style"],
  release: ["phát hành", "release", "release date", "ngày phát hành", "ngày giờ phát hành", "giờ phát hành", "ra mắt", "lên sóng", "release time", "ngày ra mắt", "thời gian phát hành", "launch"],
  version: ["version", "phiên bản", "bản", "type", "loại"],
  link_audio: ["audio", "link audio", "file audio", "link nhạc", "nhạc mp3", "link file", "link bài hát", "drive"],
  link_artwork: ["artwork", "link artwork", "cover", "ảnh bìa", "link ảnh", "link cover", "ảnh cover"],
  note_start: ["start time", "start", "bắt đầu", "thời gian bắt đầu", "bắt đầu từ", "đoạn 1", "đoạn một", "đoạn đầu"],
  note_part2: ["đoạn 2", "đoạn hai", "doan 2", "đoạn thứ 2", "part 2"],
  note_cut: ["best cut", "cut", "đoạn hay nhất", "đoạn hay", "highlight", "đoạn cao trào", "cao trào", "preview", "đoạn preview", "đoạn trích"],
  album: ["album", "ep", "album/ep", "ep/album", "tên album", "album name", "tên ep", "thuộc album", "thuộc ep"],
  note: ["ghi chú", "note", "notes", "lưu ý", "chú thích", "mô tả", "description"],
};
const ALIAS = {};
Object.entries(ALIAS_SRC).forEach(([k, arr]) => arr.forEach((a) => { ALIAS[norm(a)] = k; }));

const NOTE_LABEL = { note_start: "Start time", note_part2: "Đoạn 2", note_cut: "Best cut" };
// what the user may pick for an unknown label
export const TARGETS = [
  ["artist", "Nghệ sĩ trình bày"], ["featuring", "Feature Artist"], ["composer", "Composer"], ["lyricist", "Lyricist"],
  ["producer", "Producer"], ["mixer", "Mixer"], ["genre", "Thể loại"], ["album", "Album / EP"], ["note", "Ghi chú (giữ lại dạng chữ)"], ["skip", "Bỏ qua"],
];

const LS = "ps_text_alias_v1";
export const loadMap = () => { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch { return {}; } };
const saveMap = (m) => { try { localStorage.setItem(LS, JSON.stringify(m)); } catch { /* private window etc. */ } };

// "Producer, Mixer" / "Producer & Mixer" / "Mix/Master và Producer" -> keys; null when any piece is unknown
function keysOf(label, userMap) {
  const whole = norm(label);
  if (userMap[whole]) return [userMap[whole]];
  if (ALIAS[whole]) return [ALIAS[whole]];
  const parts = String(label).split(/\s*(?:,|&|\+|\/|\bvà\b|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const ks = parts.map((p) => userMap[norm(p)] || ALIAS[norm(p)]);
  return ks.every(Boolean) ? ks : null;
}

function splitBlocks(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n").map((s) => s.trim());
  const blocks = []; let cur = [];
  const push = () => { if (cur.length) blocks.push(cur); cur = []; };
  const hasColon = (s) => /^[^:：]{1,40}[:：]/.test(s);
  for (const ln of lines) {
    if (!ln) { push(); continue; }
    // no blank lines between songs: a title-looking line (no colon) right after a field line starts a new block
    if (cur.length && !hasColon(ln) && cur.some(hasColon) && hasColon(cur[cur.length - 1])) push();
    cur.push(ln);
  }
  push();
  return blocks;
}

function parseRelease(raw) {
  let s = String(raw || ""), time = "", date = "";
  const tm = s.match(/(\d{1,2})\s*[:h]\s*(\d{2})\b/i);
  if (tm && +tm[1] < 24 && +tm[2] < 60) { time = `${tm[1].padStart(2, "0")}:${tm[2]}`; s = s.replace(tm[0], " "); }
  else { const th = s.match(/\b(\d{1,2})\s*h\b/i); if (th && +th[1] < 24) { time = `${th[1].padStart(2, "0")}:00`; s = s.replace(th[0], " "); } }
  const dm = s.match(/(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{4}|\d{2})\b/);
  if (dm) {
    const y = dm[3].length === 2 ? "20" + dm[3] : dm[3];
    const mo = +dm[2], d = +dm[1];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) date = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  } else {
    const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (iso) date = iso[0];
  }
  return { time, date, ok: !!(time || date) };
}

const link = (v) => { const m = String(v || "").match(/https?:\/\/\S+/i); return m ? m[0] : ""; };
const join = (a, b) => (a ? a + ", " + b : b);

// -> { tracks, warnings, unknown: [{label, count, sample}] }
export function parseTextBlocks(text, userMap = {}) {
  const warnings = [], tracks = [], unknown = new Map();
  const blocks = splitBlocks(text);
  blocks.forEach((lines, bi) => {
    const t = emptyTrack(); const notes = []; const noteExtra = [];
    let titleSet = false;
    lines.forEach((ln, li) => {
      const m = ln.match(/^([^:：]{1,40})[:：]\s*(.*)$/);
      if (!m) {
        if (!titleSet && li === 0) { t.ten_bai = ln; titleSet = true; }
        else noteExtra.push(ln);
        return;
      }
      const label = m[1].trim(), val = m[2].trim();
      const keys = keysOf(label, userMap);
      if (!keys) {
        const u = unknown.get(norm(label)) || { label, count: 0, sample: val };
        u.count++; unknown.set(norm(label), u);
        return;
      }
      for (const k of keys) {
        if (k === "skip") continue;
        if (k === "title") { t.ten_bai = val; titleSet = true; }
        else if (k === "album") t.album_name = val;
        else if (k === "release") {
          const r = parseRelease(val);
          if (!r.ok) warnings.push(`${L("Bài")} ${bi + 1}: ${L("không đọc được ngày giờ phát hành")} "${val}"`);
          if (r.date) t.release_date = r.date;
          if (r.time) t.release_time = r.time;
        } else if (k === "version") {
          const v = VERSIONS.find((x) => norm(x) === norm(val) || norm(val).includes(norm(x).slice(0, 4)));
          t.version = v || "Khác";
        } else if (k === "link_audio" || k === "link_artwork") {
          const u = link(val); if (u) t[k] = u; else if (val) warnings.push(`${L("Bài")} ${bi + 1}: ${L("link không hợp lệ")} (${label})`);
        } else if (NOTE_LABEL[k]) notes.push(`${NOTE_LABEL[k]}: ${val}`);
        else if (k === "note") notes.push(keys.length === 1 && ALIAS[norm(label)] === "note" ? val : `${label}: ${val}`);
        else t[k] = t[k] ? join(t[k], val) : val;
      }
    });
    if (noteExtra.length) notes.push(...noteExtra);
    if (notes.length) t.note = notes.join(" · ");
    if (!t.ten_bai) { warnings.push(`${L("Bài")} ${bi + 1}: ${L("không có tên bài, bỏ qua.")}`); return; }
    tracks.push(t);
  });
  if (tracks.length > MAX_TRACKS) warnings.push(`${L("Chỉ đọc")} ${MAX_TRACKS} ${L("bài đầu tiên.")}`);
  return { tracks: tracks.slice(0, MAX_TRACKS), warnings, unknown: [...unknown.values()], blocks: blocks.length };
}

export function TextImport({ f, setF }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [map, setMap] = useState(() => (typeof window === "undefined" ? {} : loadMap()));
  const [ver, setVer] = useState("");
  const [done, setDone] = useState("");
  const res = useMemo(() => (text.trim() ? parseTextBlocks(text, map) : null), [text, map]);
  const btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };

  function setLabel(label, target) {
    const next = { ...map, [norm(label)]: target };
    setMap(next); saveMap(next);
  }
  function apply() {
    if (!res?.tracks.length) return;
    setF((o) => {
      const blank = (t) => !t.version && !t.artist && !t.link_audio && !t.orig_title && (!t.ten_bai || t.ten_bai === o.original_title);
      const keep = o.tracks.filter((t) => !blank(t));
      const lastR = [...keep].reverse().find((t) => rightsUsed(t.rights));
      const add = res.tracks.slice(0, Math.max(0, MAX_TRACKS - keep.length)).map((t) => {
        const x = { ...t, version: t.version || ver };
        return lastR && !rightsUsed(x.rights) ? { ...x, rights: JSON.parse(JSON.stringify(lastR.rights)) } : x;
      });
      const g = applyAlbumNames(add);   // Round 790 — blocks with the same "Album:" line become one album
      return { ...o, tracks: [...keep, ...g.tracks], albums: [...(o.albums || []), ...g.albums] };
    });
    setDone(`${res.tracks.length} ${L("bài đã thêm vào form.")}`);
    setText(""); setOpen(false);
  }
  const inp = { width: "100%", boxSizing: "border-box", border: "1px solid #ddd", borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit" };
  return (
    <div style={{ border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "4px 0 10px", background: "#fafafa" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ fontSize: 13.5 }}>{L("Có sẵn danh sách dạng chữ?")}</b>
        <button type="button" style={btn} onClick={() => { setOpen((v) => !v); setDone(""); }}>{open ? L("Đóng") : L("📋 Dán văn bản")}</button>
        {done && <span style={{ fontSize: 13, color: "#1a7a3a" }}>✅ {done}</span>}
      </div>
      {open && (
        <div style={{ marginTop: 8 }}>
          <div style={{ ...hintS, marginTop: 0 }}>{L("Mỗi bài một khối, cách nhau một dòng trống. Dòng đầu là tên bài, các dòng sau dạng 'Nhãn: nội dung' (Main artist, Composer, Producer, Mixer, Phát hành…).")}</div>
          <textarea style={{ ...inp, minHeight: 150 }} value={text} onChange={(e) => { setText(e.target.value); setDone(""); }} placeholder={"Đường Buồn Em Nhé\nMain artist: …\nComposer: …\nProducer, Mixer: …\nPhát hành: 19:19 ngày 23.01.27"} />
          {res && (
            <div style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }}>
              {res.unknown.length > 0 && (
                <div style={{ border: "1px solid #f0c27a", background: "#fff8ec", borderRadius: 8, padding: "6px 10px", marginBottom: 6 }}>
                  <b>{L("Nhãn chưa nhận ra — chọn một lần, áp dụng cho mọi bài:")}</b>
                  {res.unknown.map((u) => (
                    <div key={u.label} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 }}>
                      <span>“{u.label}” <span style={hintS}>({u.count} {L("lần")} · vd: {u.sample.slice(0, 30)})</span> →</span>
                      <select style={{ ...inp, width: "auto" }} value="" onChange={(e) => e.target.value && setLabel(u.label, e.target.value)}>
                        <option value="">{L("— chọn —")}</option>
                        {TARGETS.map(([k, n]) => <option key={k} value={k}>{L(n)}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              )}
              <div>✅ <b>{res.tracks.length}</b> {L("bài đọc được")} ({res.blocks} {L("khối")})</div>
              <div style={{ maxHeight: 170, overflowY: "auto", margin: "6px 0", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }}>
                {res.tracks.slice(0, 40).map((t, i) => (
                  <div key={i}>{i + 1}. <b>{t.ten_bai}</b> · {t.artist || "?"}{t.composer ? ` · ✍ ${t.composer}` : ""}{t.producer ? ` · 🎛 ${t.producer}` : ""}{t.mixer && t.mixer !== t.producer ? ` · mix ${t.mixer}` : ""}{t.release_date ? ` · ${t.release_date}` : ""}{t.release_time ? ` ${t.release_time}` : ""}</div>
                ))}
              </div>
              {res.warnings.length > 0 && <ul style={{ margin: "4px 0", paddingLeft: 18, color: "#9a5b00" }}>{res.warnings.slice(0, 10).map((w, i) => <li key={i}>{w}</li>)}</ul>}
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span>{L("Phiên bản cho cả loạt (nếu chưa ghi):")}</span>
                <select style={{ ...inp, width: "auto" }} value={ver} onChange={(e) => setVer(e.target.value)}>
                  <option value="">{L("— để trống, chọn sau —")}</option>
                  {VERSIONS.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
                <button type="button" disabled={!res.tracks.length} style={{ ...btn, background: OR, color: "#fff", border: "none" }} onClick={apply}>{L("Thêm vào form")}</button>
                <button type="button" style={btn} onClick={() => { setText(""); }}>{L("Xoá")}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
