// lib/lyricTimer.js
function parseTime(s) {
  const m = /^(\d+):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(s);
  if (!m) return null;
  const f = m[3] ? parseInt((m[3] + "00").slice(0, 3), 10) : 0;
  return +m[1] * 6e4 + +m[2] * 1e3 + f;
}
function parseLyrics(text) {
  const out = [];
  String(text || "").split(/\r?\n/).forEach((raw) => {
    let row = raw.trim();
    if (!row || /^\[[a-z]+:/i.test(row)) return;
    let lineMs = null, tag;
    while (tag = /^\[(\d+:\d{1,2}(?:[.:]\d{1,3})?)\]\s*/.exec(row)) {
      lineMs = parseTime(tag[1]);
      row = row.slice(tag[0].length);
    }
    if (lineMs === null && /^\[[^\]]*\]$/.test(row)) return;
    const words = [];
    if (/<\d+:\d{1,2}/.test(row)) {
      const re = /<(\d+:\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g;
      let m;
      while (m = re.exec(row)) {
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
function lineStart(L2) {
  for (const w of L2.words) if (w.ms !== null) return w.ms;
  return null;
}
var sbvTime = (ms) => {
  ms = Math.max(0, Math.round(ms));
  const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3), x = ms % 1e3;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(x).padStart(3, "0")}`;
};
function toSbv(lines) {
  const timed = lines.map((L2) => ({ L: L2, start: lineStart(L2) })).filter((x) => x.start !== null);
  return timed.map((x, i) => {
    const lastMs = x.L.words.reduce((m, w) => w.ms !== null && w.ms > m ? w.ms : m, x.start);
    const nextStart = i + 1 < timed.length ? timed[i + 1].start : Infinity;
    let end = Math.min(nextStart, lastMs + 1200);
    if (end <= x.start) end = x.start + 500;
    return `${sbvTime(x.start)},${sbvTime(end)}
${x.L.words.map((w) => w.t).join(" ")}`;
  }).join("\n\n") + "\n";
}

// _to_delete/sbv_test.mjs
var L = parseLyrics("[00:01.00]<00:01.00>Xin <00:01.50>ch\xE0o\n[00:05.00]<00:05.00>Hai <00:06.00>b\u1EA1n <00:62.00>\u01A1i\nch\u01B0a c\xF3 gi\u1EDD\n[01:10.00]<01:10.00>D\xF2ng cu\u1ED1i");
console.log(toSbv(L));
