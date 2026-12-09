// Round 792 — shared reader for the "paste the partner's text" feature (/newphaisinh "Dán văn bản" and /newproject "Dán thông tin").
// Handles the numbered template partners send:
//   PHÁT HÀNH AUDIO            <- heading, ignored
//   1. Tên Bài hát: Ban Mê Mời Gọi
//   9. Lyrics:                 <- value on the following lines (blank lines kept) until the next numbered field
//   10. Ngày giờ phát hành: ngày 26/12 - 19h30     <- no year = the next such date
//   11. File audio (24bit, 48000Hz, WAV): https://…   <- hints in (brackets) are ignored when matching the label
// Pure functions (no React) so both forms and the tests can use them.
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");

// target key -> accepted label spellings
export const ALIAS_SRC = {
  title: ["tên bài", "tên bài hát", "tên sản phẩm", "bài hát", "song", "song title", "product title", "title", "track", "track title", "tên ca khúc", "ca khúc"],
  artist: ["main artist", "artist", "main", "ca sĩ", "ca sỹ", "nghệ sĩ", "nghệ sĩ trình bày", "nghệ sỹ", "người hát", "người thể hiện", "thể hiện", "trình bày", "performer", "singer", "vocal", "vocals", "primary artist", "lead artist", "casi", "nghe si"],
  featuring: ["feature", "featuring", "feature artist", "feat", "ft", "featured artist", "kết hợp", "ca sĩ kết hợp", "nghệ sĩ kết hợp", "nghệ sĩ hợp tác"],
  composer: ["composer", "sáng tác", "nhạc sĩ", "nhạc sỹ", "tác giả", "tác giả nhạc", "nhạc", "music", "music by", "written by", "songwriter", "author", "compose", "composed by", "soạn nhạc"],
  lyricist: ["lyricist", "lyrics by", "lời", "tác giả lời", "người viết lời", "viết lời", "writer", "lyrics writer", "lời việt", "tác giả lời bài hát"],
  lyrics: ["lyrics", "lyric", "lời bài hát", "lời nhạc"],   // a long / multi-line value = the lyrics text, a short name = the lyricist
  producer: ["producer", "produce", "produced by", "sản xuất", "nhà sản xuất", "hòa âm", "hoà âm", "phối khí", "phối", "arranger", "arranged by", "beat", "beatmaker", "beat maker", "hòa âm phối khí"],
  mixer: ["mixer", "mix", "mixed by", "mixing", "master", "mastering", "mix master", "mix & master", "mixing & mastering", "mix/master"],
  genre: ["genre", "thể loại", "dòng nhạc", "style"],
  release: ["phát hành", "release", "release date", "ngày phát hành", "ngày giờ phát hành", "giờ phát hành", "ra mắt", "lên sóng", "release time", "ngày ra mắt", "thời gian phát hành", "launch"],
  version: ["version", "phiên bản", "bản", "type", "loại"],
  link_audio: ["audio", "link audio", "file audio", "link nhạc", "nhạc mp3", "link file", "link bài hát", "drive"],
  link_artwork: ["artwork", "link artwork", "cover", "ảnh bìa", "link ảnh", "link cover", "ảnh cover", "file hình", "file ảnh", "hình ảnh"],
  note_start: ["start time", "start", "bắt đầu", "thời gian bắt đầu", "bắt đầu từ", "đoạn 1", "đoạn một", "đoạn đầu", "preview time"],
  note_part2: ["đoạn 2", "đoạn hai", "doan 2", "đoạn thứ 2", "part 2"],
  note_cut: ["best cut", "cut", "đoạn hay nhất", "đoạn hay", "highlight", "đoạn cao trào", "cao trào", "preview", "đoạn preview", "đoạn trích"],
  note_demo: ["ngày phát hành demo tiktok", "ngày phát hành demo", "demo tiktok", "tiktok demo", "ngày demo tiktok"],
  note_design: ["file hình thiết kế", "file thiết kế", "hình thiết kế", "design file", "file psd"],
  note_mv: ["file mv", "mv", "link mv", "file mv dùng làm clip truyền thông"],
  album: ["album", "ep", "album/ep", "ep/album", "tên album", "album name", "tên ep", "thuộc album", "thuộc ep"],
  note: ["ghi chú", "note", "notes", "lưu ý", "chú thích", "mô tả", "description"],
};
export const ALIAS = {};
Object.entries(ALIAS_SRC).forEach(([k, arr]) => arr.forEach((a) => { ALIAS[norm(a)] = k; }));
export const NOTE_LABEL = { note_start: "Start time", note_part2: "Đoạn 2", note_cut: "Best cut", note_demo: "Demo TikTok", note_design: "File thiết kế", note_mv: "File MV" };

// "File audio (24bit, 48000Hz, WAV)" -> "File audio"
export const cleanLabel = (s) => String(s ?? "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();

// "Producer, Mixer" / "Producer & Mixer" -> keys; null when any piece is unknown
export function keysOf(label, userMap = {}) {
  const lab = cleanLabel(label);
  const whole = norm(lab);
  if (userMap[whole]) return [userMap[whole]];
  if (ALIAS[whole]) return [ALIAS[whole]];
  const parts = lab.split(/\s*(?:,|&|\+|\/|\bvà\b|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const ks = parts.map((p) => userMap[norm(p)] || ALIAS[norm(p)]);
  return ks.every(Boolean) ? ks : null;
}

const NUMBERED = /^\s*(\d{1,2})\s*[.)]\s*(.*)$/;
const LABELED = /^([^:：]{1,80}?)\s*[:：]\s*(.*)$/;
// does the text use the numbered template (1. …  2. …)?
export const isNumberedTemplate = (text) => (String(text || "").match(/^\s*\d{1,2}\s*[.)]\s*[^:：\n]{1,80}[:：]/gm) || []).length >= 3;

// Split a numbered template into blocks: a new block starts when the field number goes back down (1. again). Blank lines stay inside a block (lyrics).
export function splitNumbered(text) {
  const blocks = []; let cur = [], last = 0;
  for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
    const m = raw.match(NUMBERED);
    if (m && LABELED.test(m[2])) {
      const n = +m[1];
      if (n <= last && cur.length) { blocks.push(cur); cur = []; }
      last = n;
    }
    cur.push(raw);
  }
  if (cur.some((l) => l.trim())) blocks.push(cur);
  return blocks;
}

// One block's lines -> { entries: [{ label, val, extra:[lines] }], loose: [lines that belong to no field] }
// numbered=true: only "N. label: value" lines start a field (everything else continues the previous one); otherwise any "label: value" with a known
// or short label does (unknown labels are reported so the user can map them).
export function tokenize(lines, { numbered = false, userMap = {} } = {}) {
  const entries = [], loose = [];
  let cur = null;
  for (const raw of lines) {
    const ln = String(raw ?? "").trim();
    if (!ln) { if (cur && (cur.lyrics || cur.extra.length)) cur.extra.push(""); continue; }
    let rest = ln, wasNum = false;
    const nm = ln.match(NUMBERED);
    if (nm && LABELED.test(nm[2])) { rest = nm[2]; wasNum = true; }
    const lm = rest.match(LABELED);
    let start = false;
    if (lm) {
      const known = !!keysOf(lm[1], userMap);
      if (numbered) start = wasNum;
      else start = wasNum || known || (!(cur && cur.lyrics) && cleanLabel(lm[1]).length <= 40);
    }
    if (start) {
      const keys = keysOf(lm[1], userMap);
      cur = { label: cleanLabel(lm[1]), val: lm[2].trim(), extra: [], lyrics: !!keys && keys.includes("lyrics") };
      entries.push(cur);
    } else if (cur) cur.extra.push(ln);
    else loose.push(ln);
  }
  entries.forEach((e) => { while (e.extra.length && !e.extra[e.extra.length - 1]) e.extra.pop(); });
  return { entries, loose };
}

// "ngày 26/12 - 19h30" -> { date:"2026-12-26", time:"19:30" }.  No year = the next such date (a date a month in the past rolls to next year).
export function parseRelease(raw, now = new Date()) {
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
    const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) date = iso[0];
    else {
      const dd = s.match(/(\d{1,2})\s*[/.\-]\s*(\d{1,2})\b/);
      if (dd && +dd[2] >= 1 && +dd[2] <= 12 && +dd[1] >= 1 && +dd[1] <= 31) {
        let y = now.getFullYear();
        const cand = new Date(Date.UTC(y, +dd[2] - 1, +dd[1]));
        if (cand.getTime() < now.getTime() - 30 * 86400000) y += 1;
        date = `${y}-${String(+dd[2]).padStart(2, "0")}-${String(+dd[1]).padStart(2, "0")}`;
      }
    }
  }
  return { time, date, ok: !!(time || date) };
}

export const firstLink = (v) => { const m = String(v || "").replace(/[​-‍⁠﻿]/g, "").match(/https?:\/\/\S+/i); return m ? m[0].replace(/[)>\]"'”’,.;]+$/, "") : ""; };
// lyrics key: short single-line name -> it was the lyricist; otherwise the lyrics text
export const lyricsOrWriter = (e) => {
  const text = [e.val, ...e.extra].join("\n").trim();
  if (!text) return { kind: "none" };
  if (!e.extra.length && !firstLink(text) && text.length <= 80) return { kind: "writer", text };
  return { kind: "lyrics", text };
};

// words that mean "this line is only a heading", never a song title
export const HEADING = /^(phát hành|release|thông tin|khai báo|submission|info|form)\b/i;
