// Round 743 — pure helpers for the "Làm lời" panel (lib/LyricTimerPanel.js): word-by-word lyric timing -> enhanced LRC.
// Enhanced LRC line:  [mm:ss.cc]<mm:ss.cc>word <mm:ss.cc>word ...   (what build_lyric_video.py on the staff machine reads)
// A line here is { words: [{ t: "chữ", ms: 12340 | null }] }.

export function fmtTime(ms) {
  ms = Math.max(0, Math.round(ms));
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), c = Math.floor((ms % 1000) / 10);
  return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}.${c < 10 ? "0" : ""}${c}`;
}

export function parseTime(s) {
  const m = /^(\d+):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(s);
  if (!m) return null;
  const f = m[3] ? parseInt((m[3] + "00").slice(0, 3), 10) : 0;
  return +m[1] * 60000 + +m[2] * 1000 + f;
}

// Accepts plain lines, LRC ([mm:ss.xx]text) or enhanced LRC. One line of text = one on-screen line.
export function parseLyrics(text) {
  const out = [];
  String(text || "").split(/\r?\n/).forEach((raw) => {
    let row = raw.trim();
    if (!row || /^\[[a-z]+:/i.test(row)) return;            // blank, or [ti:..] [ar:..] metadata
    let lineMs = null, tag;
    while ((tag = /^\[(\d+:\d{1,2}(?:[.:]\d{1,3})?)\]\s*/.exec(row))) { lineMs = parseTime(tag[1]); row = row.slice(tag[0].length); }
    if (lineMs === null && /^\[[^\]]*\]$/.test(row)) return;   // pasted section headers such as [Verse 1] / [Chorus] are not lyrics
    const words = [];
    if (/<\d+:\d{1,2}/.test(row)) {
      const re = /<(\d+:\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g;
      let m;
      while ((m = re.exec(row))) {
        const t = parseTime(m[1]);
        m[2].trim().split(/\s+/).filter(Boolean).forEach((p, i) => words.push({ t: p, ms: i === 0 ? t : null }));
      }
    } else {
      row.split(/\s+/).filter(Boolean).forEach((p) => words.push({ t: p, ms: null }));
      if (lineMs !== null && words.length) words[0].ms = lineMs;
    }
    if (words.length) out.push({ words });
  });
  return out;
}

export function lineStart(L) {
  for (const w of L.words) if (w.ms !== null) return w.ms;
  return null;
}

export function toEnhancedLrc(lines) {
  return lines.map((L) => {
    const s = lineStart(L);
    const plain = L.words.map((w) => w.t).join(" ");
    if (s === null) return plain;
    return `[${fmtTime(s)}]` + L.words.map((w) => (w.ms === null ? "" : `<${fmtTime(w.ms)}>`) + w.t).join(" ");
  }).join("\n");
}

// Line tap: only the first word was stamped; give the rest even steps up to endMs (the next line's start),
// but never slower than ~550 ms a word, so a long pause before the next line does not stretch the words out.
export function spreadLine(L, endMs) {
  const n = L.words.length, start = L.words[0]?.ms;
  if (start === null || start === undefined || n < 2) return L;
  const span = endMs !== null && endMs > start ? Math.min(endMs - start, n * 550) : n * 400;
  return { ...L, words: L.words.map((w, i) => ({ ...w, ms: Math.round(start + (span / n) * i) })) };
}

export function shiftAll(lines, d) {
  return lines.map((L) => ({ ...L, words: L.words.map((w) => (w.ms === null ? w : { ...w, ms: Math.max(0, w.ms + d) })) }));
}

// What still stops a clean export: words without a time, and words that start before (or exactly with) the word before them.
export function checkLines(lines) {
  let untimed = 0, total = 0, prev = null;
  const issues = [];
  lines.forEach((L, l) => L.words.forEach((w, i) => {
    total += 1;
    if (w.ms === null) { untimed += 1; return; }
    if (prev && w.ms < prev.ms) issues.push({ l, w: i, kind: "order", msg: `Dòng ${l + 1}: "${w.t}" (${fmtTime(w.ms)}) sớm hơn chữ trước "${prev.t}" (${fmtTime(prev.ms)})` });
    else if (prev && w.ms === prev.ms) issues.push({ l, w: i, kind: "same", msg: `Dòng ${l + 1}: "${prev.t}" và "${w.t}" cùng thời gian ${fmtTime(w.ms)}` });
    prev = w;
  }));
  return { untimed, total, issues };
}

// YouTube / Studio captions (.sbv): one block per line, "h:mm:ss.mmm,h:mm:ss.mmm" then the text. SBV has no per-word timing, so each line runs from its
// first word to just after its last word (never past the next line's start). Lines with no time at all are left out.
const sbvTime = (ms) => {
  ms = Math.max(0, Math.round(ms));
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), x = ms % 1000;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(x).padStart(3, "0")}`;
};
export function toSbv(lines) {
  const timed = lines.map((L) => ({ L, start: lineStart(L) })).filter((x) => x.start !== null);
  return timed.map((x, i) => {
    const lastMs = x.L.words.reduce((m, w) => (w.ms !== null && w.ms > m ? w.ms : m), x.start);
    const nextStart = i + 1 < timed.length ? timed[i + 1].start : Infinity;
    let end = Math.min(nextStart, lastMs + 1200);
    if (end <= x.start) end = x.start + 500;
    return `${sbvTime(x.start)},${sbvTime(end)}\n${x.L.words.map((w) => w.t).join(" ")}`;
  }).join("\n\n") + "\n";
}
