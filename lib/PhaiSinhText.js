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
import { norm, ALIAS, NOTE_LABEL, cleanLabel, keysOf, isNumberedTemplate, splitNumbered, tokenize, parseRelease, firstLink, lyricsOrWriter, HEADING } from "./pasteTemplate";

// what the user may pick for an unknown label
export const TARGETS = [
  ["artist", "Nghệ sĩ trình bày"], ["featuring", "Feature Artist"], ["composer", "Composer"], ["lyricist", "Lyricist"],
  ["producer", "Producer"], ["mixer", "Mixer"], ["genre", "Thể loại"], ["album", "Album / EP"], ["note", "Ghi chú (giữ lại dạng chữ)"], ["skip", "Bỏ qua"],
];

const LS = "ps_text_alias_v1";
export const loadMap = () => { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch { return {}; } };
const saveMap = (m) => { try { localStorage.setItem(LS, JSON.stringify(m)); } catch { /* private window etc. */ } };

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

const join = (a, b) => (a ? a + ", " + b : b);

// -> { tracks, warnings, unknown: [{label, count, sample}] }
// Round 792 — also reads the numbered template ("1. Tên bài hát: …", "9. Lyrics:" + lines, headings, labels with (hints), dates without a year)
export function parseTextBlocks(text, userMap = {}) {
  const warnings = [], tracks = [], unknown = new Map();
  const numbered = isNumberedTemplate(text);
  const blocks = numbered ? splitNumbered(text) : splitBlocks(text);
  blocks.forEach((lines, bi) => {
    const t = emptyTrack(); const notes = [];
    const tk = tokenize(lines, { numbered, userMap });
    let titleSet = false;
    const loose = tk.loose.filter((x) => !HEADING.test(x));
    if (!tk.entries.some((en) => (keysOf(en.label, userMap) || []).includes("title")) && loose.length) { t.ten_bai = loose[0]; titleSet = true; loose.shift(); }
    notes.push(...loose);
    for (const en of tk.entries) {
      const label = en.label, val = en.val;
      const keys = keysOf(label, userMap);
      if (!keys) {
        if (!val && !en.extra.length) continue;
        const u = unknown.get(norm(label)) || { label, count: 0, sample: val || en.extra[0] || "" };
        u.count++; unknown.set(norm(label), u);
        continue;
      }
      if (!val && !en.extra.length) continue;   // an empty answer ("13. File hình thiết kế:") is just skipped
      for (const k of keys) {
        if (k === "skip") continue;
        if (k === "title") { t.ten_bai = val; titleSet = true; }
        else if (k === "album") t.album_name = val;
        else if (k === "lyrics") {
          const lw = lyricsOrWriter(en);
          if (lw.kind === "lyrics") t.lyrics = lw.text; else if (lw.kind === "writer") t.lyricist = t.lyricist ? join(t.lyricist, lw.text) : lw.text;
        } else if (k === "release") {
          const r = parseRelease(val);
          if (!r.ok) warnings.push(`${L("Bài")} ${bi + 1}: ${L("không đọc được ngày giờ phát hành")} "${val}"`);
          if (r.date) t.release_date = r.date;
          if (r.time) t.release_time = r.time;
        } else if (k === "version") {
          const v = VERSIONS.find((x) => norm(x) === norm(val) || norm(val).includes(norm(x).slice(0, 4)));
          t.version = v || "Khác";
        } else if (k === "link_audio" || k === "link_artwork") {
          const u = firstLink(val); if (u) t[k] = u; else if (val) warnings.push(`${L("Bài")} ${bi + 1}: ${L("link không hợp lệ")} (${label})`);
        } else if (k === "note_demo" || k === "note_design" || k === "note_mv") {
          notes.push(`${NOTE_LABEL[k]}: ${val}`);
        } else if (NOTE_LABEL[k]) notes.push(`${NOTE_LABEL[k]}: ${val}`);
        else if (k === "note") notes.push(keys.length === 1 && ALIAS[norm(cleanLabel(label))] === "note" ? val : `${label}: ${val}`);
        else t[k] = t[k] ? join(t[k], val) : val;
      }
      if (!keys.includes("lyrics") && en.extra.length) notes.push(...en.extra.filter(Boolean));
    }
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
