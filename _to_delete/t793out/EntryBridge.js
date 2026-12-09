"use client";

// lib/EntryBridge.js
import { useEffect as useEffect6, useState as useState11 } from "react";

// lib/ReleaseInfoPaste.js
import { useMemo, useState } from "react";

// lib/pasteTemplate.js
var norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");
var ALIAS_SRC = {
  title: ["t\xEAn b\xE0i", "t\xEAn b\xE0i h\xE1t", "t\xEAn s\u1EA3n ph\u1EA9m", "b\xE0i h\xE1t", "song", "song title", "product title", "title", "track", "track title", "t\xEAn ca kh\xFAc", "ca kh\xFAc"],
  artist: ["main artist", "artist", "main", "ca s\u0129", "ca s\u1EF9", "ngh\u1EC7 s\u0129", "ngh\u1EC7 s\u0129 tr\xECnh b\xE0y", "ngh\u1EC7 s\u1EF9", "ng\u01B0\u1EDDi h\xE1t", "ng\u01B0\u1EDDi th\u1EC3 hi\u1EC7n", "th\u1EC3 hi\u1EC7n", "tr\xECnh b\xE0y", "performer", "singer", "vocal", "vocals", "primary artist", "lead artist", "casi", "nghe si"],
  featuring: ["feature", "featuring", "feature artist", "feat", "ft", "featured artist", "k\u1EBFt h\u1EE3p", "ca s\u0129 k\u1EBFt h\u1EE3p", "ngh\u1EC7 s\u0129 k\u1EBFt h\u1EE3p", "ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c"],
  composer: ["composer", "s\xE1ng t\xE1c", "nh\u1EA1c s\u0129", "nh\u1EA1c s\u1EF9", "t\xE1c gi\u1EA3", "t\xE1c gi\u1EA3 nh\u1EA1c", "nh\u1EA1c", "music", "music by", "written by", "songwriter", "author", "compose", "composed by", "so\u1EA1n nh\u1EA1c"],
  lyricist: ["lyricist", "lyrics by", "l\u1EDDi", "t\xE1c gi\u1EA3 l\u1EDDi", "ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi", "vi\u1EBFt l\u1EDDi", "writer", "lyrics writer", "l\u1EDDi vi\u1EC7t", "t\xE1c gi\u1EA3 l\u1EDDi b\xE0i h\xE1t"],
  lyrics: ["lyrics", "lyric", "l\u1EDDi b\xE0i h\xE1t", "l\u1EDDi nh\u1EA1c"],
  // a long / multi-line value = the lyrics text, a short name = the lyricist
  producer: ["producer", "produce", "produced by", "s\u1EA3n xu\u1EA5t", "nh\xE0 s\u1EA3n xu\u1EA5t", "h\xF2a \xE2m", "ho\xE0 \xE2m", "ph\u1ED1i kh\xED", "ph\u1ED1i", "arranger", "arranged by", "beat", "beatmaker", "beat maker", "h\xF2a \xE2m ph\u1ED1i kh\xED"],
  mixer: ["mixer", "mix", "mixed by", "mixing", "master", "mastering", "mix master", "mix & master", "mixing & mastering", "mix/master"],
  genre: ["genre", "th\u1EC3 lo\u1EA1i", "d\xF2ng nh\u1EA1c", "style"],
  release: ["ph\xE1t h\xE0nh", "release", "release date", "ng\xE0y ph\xE1t h\xE0nh", "ng\xE0y gi\u1EDD ph\xE1t h\xE0nh", "gi\u1EDD ph\xE1t h\xE0nh", "ra m\u1EAFt", "l\xEAn s\xF3ng", "release time", "ng\xE0y ra m\u1EAFt", "th\u1EDDi gian ph\xE1t h\xE0nh", "launch"],
  version: ["version", "phi\xEAn b\u1EA3n", "b\u1EA3n", "type", "lo\u1EA1i"],
  link_audio: ["audio", "link audio", "file audio", "link nh\u1EA1c", "nh\u1EA1c mp3", "link file", "link b\xE0i h\xE1t", "drive"],
  link_artwork: ["artwork", "link artwork", "cover", "\u1EA3nh b\xECa", "link \u1EA3nh", "link cover", "\u1EA3nh cover", "file h\xECnh", "file \u1EA3nh", "h\xECnh \u1EA3nh"],
  note_start: ["start time", "start", "b\u1EAFt \u0111\u1EA7u", "th\u1EDDi gian b\u1EAFt \u0111\u1EA7u", "b\u1EAFt \u0111\u1EA7u t\u1EEB", "\u0111o\u1EA1n 1", "\u0111o\u1EA1n m\u1ED9t", "\u0111o\u1EA1n \u0111\u1EA7u", "preview time"],
  note_part2: ["\u0111o\u1EA1n 2", "\u0111o\u1EA1n hai", "doan 2", "\u0111o\u1EA1n th\u1EE9 2", "part 2"],
  note_cut: ["best cut", "cut", "\u0111o\u1EA1n hay nh\u1EA5t", "\u0111o\u1EA1n hay", "highlight", "\u0111o\u1EA1n cao tr\xE0o", "cao tr\xE0o", "preview", "\u0111o\u1EA1n preview", "\u0111o\u1EA1n tr\xEDch"],
  note_demo: ["ng\xE0y ph\xE1t h\xE0nh demo tiktok", "ng\xE0y ph\xE1t h\xE0nh demo", "demo tiktok", "tiktok demo", "ng\xE0y demo tiktok"],
  note_design: ["file h\xECnh thi\u1EBFt k\u1EBF", "file thi\u1EBFt k\u1EBF", "h\xECnh thi\u1EBFt k\u1EBF", "design file", "file psd"],
  note_mv: ["file mv", "mv", "link mv", "file mv d\xF9ng l\xE0m clip truy\u1EC1n th\xF4ng"],
  album: ["album", "ep", "album/ep", "ep/album", "t\xEAn album", "album name", "t\xEAn ep", "thu\u1ED9c album", "thu\u1ED9c ep"],
  note: ["ghi ch\xFA", "note", "notes", "l\u01B0u \xFD", "ch\xFA th\xEDch", "m\xF4 t\u1EA3", "description"]
};
var ALIAS = {};
Object.entries(ALIAS_SRC).forEach(([k, arr]) => arr.forEach((a) => {
  ALIAS[norm(a)] = k;
}));
var NOTE_LABEL = { note_start: "Start time", note_part2: "\u0110o\u1EA1n 2", note_cut: "Best cut", note_demo: "Demo TikTok", note_design: "File thi\u1EBFt k\u1EBF", note_mv: "File MV" };
var cleanLabel = (s) => String(s ?? "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
function keysOf(label, userMap = {}) {
  const lab2 = cleanLabel(label);
  const whole = norm(lab2);
  if (userMap[whole]) return [userMap[whole]];
  if (ALIAS[whole]) return [ALIAS[whole]];
  const parts = lab2.split(/\s*(?:,|&|\+|\/|\bvà\b|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const ks = parts.map((p) => userMap[norm(p)] || ALIAS[norm(p)]);
  return ks.every(Boolean) ? ks : null;
}
var NUMBERED = /^\s*(\d{1,2})\s*[.)]\s*(.*)$/;
var LABELED = /^([^:：]{1,80}?)\s*[:：]\s*(.*)$/;
var isNumberedTemplate = (text) => (String(text || "").match(/^\s*\d{1,2}\s*[.)]\s*[^:：\n]{1,80}[:：]/gm) || []).length >= 3;
function splitNumbered(text) {
  const blocks = [];
  let cur2 = [], last = 0;
  for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
    const m = raw.match(NUMBERED);
    if (m && LABELED.test(m[2])) {
      const n = +m[1];
      if (n <= last && cur2.length) {
        blocks.push(cur2);
        cur2 = [];
      }
      last = n;
    }
    cur2.push(raw);
  }
  if (cur2.some((l) => l.trim())) blocks.push(cur2);
  return blocks;
}
function tokenize(lines, { numbered = false, userMap = {} } = {}) {
  const entries = [], loose = [];
  let cur2 = null;
  for (const raw of lines) {
    const ln = String(raw ?? "").trim();
    if (!ln) {
      if (cur2 && (cur2.lyrics || cur2.extra.length)) cur2.extra.push("");
      continue;
    }
    let rest = ln, wasNum = false;
    const nm = ln.match(NUMBERED);
    if (nm && LABELED.test(nm[2])) {
      rest = nm[2];
      wasNum = true;
    }
    const lm = rest.match(LABELED);
    let start = false;
    if (lm) {
      const known = !!keysOf(lm[1], userMap);
      if (numbered) start = wasNum;
      else start = wasNum || known || !(cur2 && cur2.lyrics) && cleanLabel(lm[1]).length <= 40;
    }
    if (start) {
      const keys = keysOf(lm[1], userMap);
      cur2 = { label: cleanLabel(lm[1]), val: lm[2].trim(), extra: [], lyrics: !!keys && keys.includes("lyrics") };
      entries.push(cur2);
    } else if (cur2) cur2.extra.push(ln);
    else loose.push(ln);
  }
  entries.forEach((e) => {
    while (e.extra.length && !e.extra[e.extra.length - 1]) e.extra.pop();
  });
  return { entries, loose };
}
function parseRelease(raw, now = /* @__PURE__ */ new Date()) {
  let s = String(raw || ""), time = "", date = "";
  const tm = s.match(/(\d{1,2})\s*[:h]\s*(\d{2})\b/i);
  if (tm && +tm[1] < 24 && +tm[2] < 60) {
    time = `${tm[1].padStart(2, "0")}:${tm[2]}`;
    s = s.replace(tm[0], " ");
  } else {
    const th = s.match(/\b(\d{1,2})\s*h\b/i);
    if (th && +th[1] < 24) {
      time = `${th[1].padStart(2, "0")}:00`;
      s = s.replace(th[0], " ");
    }
  }
  const dm = s.match(/(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{4}|\d{2})\b/);
  if (dm) {
    const y = dm[3].length === 2 ? "20" + dm[3] : dm[3];
    const mo = +dm[2], d = +dm[1];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) date = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  } else {
    const iso2 = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso2) date = iso2[0];
    else {
      const dd = s.match(/(\d{1,2})\s*[/.\-]\s*(\d{1,2})\b/);
      if (dd && +dd[2] >= 1 && +dd[2] <= 12 && +dd[1] >= 1 && +dd[1] <= 31) {
        let y = now.getFullYear();
        const cand = new Date(Date.UTC(y, +dd[2] - 1, +dd[1]));
        if (cand.getTime() < now.getTime() - 30 * 864e5) y += 1;
        date = `${y}-${String(+dd[2]).padStart(2, "0")}-${String(+dd[1]).padStart(2, "0")}`;
      }
    }
  }
  return { time, date, ok: !!(time || date) };
}
var firstLink = (v) => {
  const m = String(v || "").replace(/[​-‍⁠﻿]/g, "").match(/https?:\/\/\S+/i);
  return m ? m[0].replace(/[)>\]"'”’,.;]+$/, "") : "";
};
var lyricsOrWriter = (e) => {
  const text = [e.val, ...e.extra].join("\n").trim();
  if (!text) return { kind: "none" };
  if (!e.extra.length && !firstLink(text) && text.length <= 80) return { kind: "writer", text };
  return { kind: "lyrics", text };
};
var HEADING = /^(phát hành|release|thông tin|khai báo|submission|info|form)\b/i;

// lib/i18nEn.js
var EN = {
  // Round 746 — server error messages shown in the form
  "B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o. Vui l\xF2ng t\u1EA3i l\u1EA1i trang v\xE0 ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o.": "This song has already been declared. Please reload the page and choose to delete the old declaration or review the one already submitted.",
  "Ch\u01B0a x\xE1c minh email, ho\u1EB7c n\u1ED9i dung \u0111\xE3 thay \u0111\u1ED5i sau khi x\xE1c minh. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i \u0111\u1EC3 nh\u1EADn m\xE3 m\u1EDBi.": "The email has not been verified, or the content changed after verification. Please press send again to get a new code.",
  "D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7.": "Invalid data.",
  "Email kh\xF4ng kh\u1EDBp v\u1EDBi email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o.": "The email does not match the one used for the declaration.",
  "H\u1EC7 th\u1ED1ng email ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh. Vui l\xF2ng b\xE1o VIEENT.": "The email system is not configured. Please tell VIEENT.",
  "Khai b\xE1o c\u0169 kh\xF4ng c\xF2n hi\u1EC7u l\u1EF1c. Vui l\xF2ng t\u1EA3i l\u1EA1i trang.": "The old declaration is no longer valid. Please reload the page.",
  "Khai b\xE1o c\u0169 kh\xF4ng c\xF3 email \u0111\u1EC3 x\xE1c nh\u1EADn. Vui l\xF2ng li\xEAn h\u1EC7 VIEENT (AR) \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3.": "The old declaration has no email to confirm with. Please contact VIEENT (AR) for help.",
  "Khai b\xE1o m\u1EDBi ph\u1EA3i c\xF9ng t\xEAn b\xE0i h\xE1t v\xE0 ngh\u1EC7 s\u0129 v\u1EDBi khai b\xE1o c\u0169.": "The new declaration must have the same song title and artist as the old one.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email m\xE3 x\xE1c nh\u1EADn. Vui l\xF2ng ki\u1EC3m tra \u0111\u1ECBa ch\u1EC9 email v\xE0 th\u1EED l\u1EA1i.": "Could not send the confirmation code email. Please check the email address and try again.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email m\xE3 x\xE1c nh\u1EADn. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not send the confirmation code email. Please try again.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not send the email. Please try again.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u k\xFD t\u1EDBi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n. Vui l\xF2ng ki\u1EC3m tra email c\u1EE7a h\u1ECD v\xE0 th\u1EED l\u1EA1i.": "Could not send the signing request to the rights holder. Please check their email and try again.",
  "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c file PDF \u0111\u1EC3 g\u1EEDi k\xFD. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not create the PDF for signing. Please try again.",
  "Link kh\xF4ng h\u1EE3p l\u1EC7.": "Invalid link.",
  "M\xE3 kh\xF4ng \u0111\xFAng.": "Incorrect code.",
  "M\xE3 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3.": "The code has expired. Please press resend.",
  "Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng b\u1EA5m g\u1EEDi l\u1EA1i m\xE3 m\u1EDBi.": "Too many wrong attempts. Please press resend for a new code.",
  "Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng g\u1EEDi l\u1EA1i m\xE3 m\u1EDBi.": "Too many wrong attempts. Please resend a new code.",
  "Nh\u1EADp sai qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Too many wrong attempts. Please try again in 10 minutes.",
  "Phi\xEAn x\xE1c nh\u1EADn xo\xE1 khai b\xE1o c\u0169 \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng l\xE0m l\u1EA1i b\u01B0\u1EDBc x\xE1c nh\u1EADn.": "The confirmation to delete the old declaration has expired. Please redo the confirmation step.",
  "Phi\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n. Vui l\xF2ng nh\u1EADp l\u1EA1i t\xEAn b\xE0i h\xE1t \u0111\u1EC3 ki\u1EC3m tra.": "The session has expired. Please re-enter the song title to check.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t g\u1EEDi. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Too many submissions. Please try again in 10 minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t g\u1EEDi. Vui l\xF2ng th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many submissions. Please try again in a few minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t ki\u1EC3m tra. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many checks. Please try again in a few minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t truy c\u1EADp. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many requests. Please try again in a few minutes.",
  "Qu\xE1 nhi\u1EC1u l\u01B0\u1EE3t t\xECm. Th\u1EED l\u1EA1i sau \xEDt ph\xFAt.": "Too many searches. Please try again in a few minutes.",
  "Th\u1EC3 lo\u1EA1i ph\u1EA3i ch\u1ECDn t\u1EEB danh s\xE1ch.": "The genre must be chosen from the list.",
  "Vui l\xF2ng nh\u1EADp l\xFD do xo\xE1 khai b\xE1o c\u0169 (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1).": "Please enter the reason for deleting the old declaration (at least 5 characters).",
  "\u0110\xE3 g\u1EEDi m\xE3 qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Too many codes sent. Please try again in 10 minutes.",
  "\u0110\xE3 g\u1EEDi qu\xE1 nhi\u1EC1u l\u1EA7n. Vui l\xF2ng th\u1EED l\u1EA1i sau 10 ph\xFAt.": "Sent too many times. Please try again in 10 minutes.",
  // Round 745 — AI-assisted music release policy
  "\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT \xE1p d\u1EE5ng c\xE1c quy \u0111\u1ECBnh sau v\u1EDBi m\u1ECDi s\u1EA3n ph\u1EA9m \xE2m nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng c\xF4ng ngh\u1EC7 AI:": "To ensure compliance with the distribution platforms' policies and limit copyright risks, VIEENT applies the following rules to every music product that uses AI technology:",
  "1. Kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI": "1. No 100% AI products",
  "Kh\xF4ng ti\u1EBFp nh\u1EADn c\xE1c s\u1EA3n ph\u1EA9m m\xE0 c\u1EA3 beat v\xE0 vocal \u0111\u1EC1u \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.": "We do not accept products in which both the beat and the vocals are created entirely by AI.",
  "2. B\u1EAFt bu\u1ED9c c\xF3 b\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt": "2. An original with a real human vocal is required",
  "M\u1ED7i t\xE1c ph\u1EA9m ph\u1EA3i c\xF3 m\u1ED9t b\u1EA3n g\u1ED1c do ca s\u0129 th\u1EADt th\u1EC3 hi\u1EC7n. B\u1EA3n g\u1ED1c n\xE0y \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh c\xF3 s\u1EED d\u1EE5ng AI.": "Every work must have an original performed by a real singer. This original is released first; AI-assisted derivative versions may only be released afterwards.",
  "3. Beat ph\u1EA3i c\xF3 s\u1EF1 s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi": "3. The beat must have human creativity",
  "Beat ph\u1EA3i \u0111\u01B0\u1EE3c ch\u1EC9nh s\u1EEDa ho\u1EB7c s\u1EA3n xu\u1EA5t l\u1EA1i, th\u1EC3 hi\u1EC7n r\xF5 s\u1EF1 can thi\u1EC7p s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi, kh\xF4ng d\xF9ng nguy\xEAn b\u1EA3n do AI t\u1EA1o ra.": "The beat must be edited or re-produced, showing clear creative human input \u2014 the AI-generated original must not be used as is.",
  "4. Cung c\u1EA5p file multitrack (stems)": "4. Provide multitrack files (stems)",
  "\u0110\u1ED1i t\xE1c cam k\u1EBFt cung c\u1EA5p \u0111\u1EA7y \u0111\u1EE7 file multitrack (stems) khi VIEENT ho\u1EB7c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i y\xEAu c\u1EA7u.": "The partner undertakes to provide complete multitrack files (stems) whenever VIEENT or the distribution platform requests them.",
  "5. S\u1EED d\u1EE5ng t\xE0i kho\u1EA3n AI c\xF3 quy\u1EC1n th\u01B0\u01A1ng m\u1EA1i": "5. Use an AI account with commercial rights",
  "N\u1EBFu s\u1EED d\u1EE5ng Suno, Udio ho\u1EB7c b\u1EA5t k\u1EF3 n\u1EC1n t\u1EA3ng t\u1EA1o nh\u1EA1c AI n\xE0o kh\xE1c, \u0111\u1ED1i t\xE1c ph\u1EA3i d\xF9ng g\xF3i tr\u1EA3 ph\xED (Pro / Premium / Creator\u2026) c\xF3 bao g\u1ED3m quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i (Commercial Rights).": "If using Suno, Udio or any other AI music platform, the partner must use a paid plan (Pro / Premium / Creator\u2026) that includes commercial exploitation rights (Commercial Rights).",
  "6. Cam k\u1EBFt v\u1EC1 quy\u1EC1n v\xE0 tr\xE1ch nhi\u1EC7m": "6. Commitment on rights and responsibility",
  "\u0110\u1ED1i t\xE1c cam k\u1EBFt c\xF3 \u0111\u1EA7y \u0111\u1EE7 quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i \u0111\u1ED1i v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EF1 ch\u1ECBu to\xE0n b\u1ED9 tr\xE1ch nhi\u1EC7m n\u1EBFu ph\xE1t sinh tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.": "The partner undertakes to hold full commercial exploitation rights to the product and bears sole responsibility for any copyright dispute that arises.",
  "VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i ph\xE1t h\xE0nh ho\u1EB7c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m vi ph\u1EA1m c\xE1c quy \u0111\u1ECBnh tr\xEAn.": "VIEENT reserves the right to refuse to release, or to take down, any product that violates the rules above.",
  "03 . QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI": "03 . AI-ASSISTED MUSIC RELEASE POLICY",
  "QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI": "AI-ASSISTED MUSIC RELEASE POLICY",
  "\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT s\u1EBD t\u1EEB ch\u1ED1i c\xE1c t\xE1c ph\u1EA9m \u0111\u01B0\u1EE3c l\xE0m ho\xE0n to\xE0n b\u1EB1ng AI c\u1EA3 ph\u1EA7n vocal v\xE0 beat.": "To ensure compliance with the distribution platforms' policies and limit copyright risks, VIEENT will reject works made entirely with AI, both vocals and beat.",
  "Xem th\xEAm c\xE1c quy \u0111\u1ECBnh v\u1EC1 ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng A.I c\u1EE7a VIEENT": "Read VIEENT's rules on releasing music that uses A.I.",
  "T\xF4i \u0111\xE3 hi\u1EC3u, ti\u1EBFp t\u1EE5c": "I understand, continue",
  "Quay l\u1EA1i": "Back",
  "Thu g\u1ECDn": "Collapse",
  "T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi": "I have read and agree to",
  "Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI": "the AI-assisted music release policy",
  "c\u1EE7a VIEENT.": "of VIEENT.",
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT.": "Please tick to agree to VIEENT's AI-assisted music release policy.",
  "   Ghi ch\xFA c\u1EE7a \u0111\u1ED1i t\xE1c": "   Partner's note",
  "   Lo\u1EA1i h\xECnh": "   Type",
  "   Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c (Featuring)": "   Featuring artist",
  "   Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi": "   Lyricist",
  "  \xB7  Ng\xE0y ph\xE1t h\xE0nh: ": "  \xB7  Release date: ",
  " \u2014 b\u1EA5m T\u1EA3i l\xEAn v\xE0 ch\u1ECDn l\u1EA1i \u0110\xDANG file n\xE0y \u0111\u1EC3 ti\u1EBFp t\u1EE5c t\u1EEB ch\u1ED7 \u0111\xE3 g\u1EEDi, ho\u1EB7c d\xE1n link thay th\u1EBF.": " \u2014 press Upload and pick EXACTLY this same file again to continue from where it stopped, or paste a link instead.",
  " (ch\xEDnh th\u1EE9c)": " (final)",
  " (\u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y)": " (has released with VIEENT before)",
  " / Thi\u1EBFt k\u1EBF": " / Design",
  " \u0111\u1EC3 ph\xE1t h\xE0nh ca kh\xFAc n\xE0y, g\u1ED3m:": " to release this song, including:",
  " gi\xE2y": " sec",
  " Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email, n\xEAn file \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i v\u1EC1 thi\u1EBFt b\u1ECB.": " The email could not be sent, so the file was downloaded to your device.",
  " v\xE0 ": " and ",
  "\u2014 b\u1EA5m bi\u1EC3u t\u01B0\u1EE3ng \u1EDF tr\xEAn \u0111\u1EC3 th\xEAm.": "\u2014 press the icon above to add more.",
  "\u2014 ch\u1EC9 \u0111\u1EC3 VIEENT xem th\u1EED giao di\u1EC7n. D\u1EEF li\u1EC7u g\u1EEDi \u1EDF \u0111\xE2y ch\u1EC9 d\xF9ng \u0111\u1EC3 ki\u1EC3m tra.": "\u2014 just for VIEENT to preview the layout. Data sent here is only used for testing.",
  "\u2014 d\xF9ng cho s\u1EA3n ph\u1EA9m th\u1EED. G\u1EEDi \u1EDF cu\u1ED1i form s\u1EBD t\u1EA1o khai b\xE1o th\u1EADt (c\xF3 email m\xE3, ticket cho AR).": "\u2014 for test products. Sending at the end of the form creates a real declaration (code email, ticket for AR).",
  "\u2014 d\xF9ng cho s\u1EA3n ph\u1EA9m th\u1EED. G\u1EEDi \u1EDF \u0111\xE2y s\u1EBD t\u1EA1o khai b\xE1o th\u1EADt (c\xF3 email m\xE3, ticket cho AR) n\xEAn h\xE3y d\xF9ng s\u1EA3n ph\u1EA9m test.": "\u2014 for test products. Sending here creates a real declaration (code email, ticket for AR), so please use a test product.",
  "\u2014 Th\u1EC3 lo\u1EA1i {0} \u2014": "\u2014 Genre {0} \u2014",
  ", g\u1ED3m:": ", including:",
  ". Nh\u1EADp m\xE3:": ". Enter the code:",
  "\xB7 \u0110\u1EEBng \u0111\xF3ng trang cho t\u1EDBi khi xong. M\u1EA5t m\u1EA1ng th\xEC t\u1EF1 th\u1EED l\u1EA1i.": "\xB7 Please keep this page open until it finishes. If the connection drops it retries automatically.",
  "(d\xE1n link Drive / Docs ch\u1EE9a l\u1EDDi, ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t / paste a link or the full lyrics)": ["(paste a Drive / Docs link containing the lyrics, or paste the full lyrics)", true],
  "(\u0111o\u1EA1n nh\u1EA1c TikTok 60s b\u1EAFt \u0111\u1EA7u t\u1EEB gi\xE2y th\u1EE9\u2026)": "(the 60s TikTok clip starts at second\u2026)",
  "(ghi t\xEAn h\xE3ng \u0111\u0129a, ho\u1EB7c t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)": "(enter the label name, or the artist name if there is no label)",
  "(h\u1ECD & t\xEAn th\u1EADt, ho\u1EB7c \xEDt nh\u1EA5t 2 ch\u1EEF, m\u1ED7i ch\u1EEF \u2265 2 k\xFD t\u1EF1 / real full name or at least 2 words, 2+ characters each)": ["(real full name, or at least 2 words, 2+ characters each)", true],
  "(\xEDt nh\u1EA5t": "(at least",
  "(Khai b\xE1o chi ti\u1EBFt 03 nh\xF3m quy\u1EC1n \u0111\u01B0\u1EE3c th\u1EF1c hi\u1EC7n \u1EDF form Khai b\xE1o b\u1EA3n quy\u1EC1n ri\xEAng.)": "(The detailed declaration of the 3 rights is done in the separate Copyright declaration form.)",
  "(kh\xF4ng b\u1EAFt bu\u1ED9c)": "(optional)",
  "(kh\xF4ng c\xF3)": "(none)",
  "(m\u1ED7i link m\u1ED9t d\xF2ng \u2014 b\u1EA5m + \u0111\u1EC3 th\xEAm)": "(one link per row \u2014 press + to add)",
  "(n\u1EBFu c\xF3 / if any)": ["(if any)", true],
  "(n\u1EBFu c\xF3)": "(if any)",
  "(n\u1EBFu kh\xE1c ng\u01B0\u1EDDi s\xE1ng t\xE1c / if different from the composer)": ["(if different from the composer)", true],
  "(n\u1EBFu l\u1EA7n \u0111\u1EA7u ph\xE1t h\xE0nh v\u1EDBi VIEENT \u2014 b\u1EAFt bu\u1ED9c Spotify v\xE0 Apple Music)": "(if this is your first release with VIEENT \u2014 Spotify and Apple Music are required)",
  "(Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)": "(Performing Rights / Artist)",
  "(Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)": "(Master Rights / Recording)",
  "(Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)": "(Publishing Rights / Composition)",
  "(s\u1EEDa)": "(edited)",
  "(t\u1ED1i \u0111a 02 th\u1EC3 lo\u1EA1i m\xF4 t\u1EA3 \u0111\xFAng nh\u1EA5t v\u1EC1 b\xE0i h\xE1t / up to 2 genres that best describe the song)": ["(up to 2 genres that best describe the song)", true],
  "(xem b\xEAn d\u01B0\u1EDBi)": "(see below)",
  "). B\u1EA1n v\u1EABn t\u1EA3i \u0111\u01B0\u1EE3c file b\xEAn d\u01B0\u1EDBi.": "). You can still download the file below.",
  '). N\u1EBFu ch\u1EC9 c\u1EA7n ph\xE1t h\xE0nh, h\xE3y \u0111\u1ED5i "Lo\u1EA1i d\u1EF1 \xE1n" th\xE0nh Ch\u1EC9 ph\xE1t h\xE0nh.': '). If you only need to release, change "Project type" to Release only.',
  "[VIEENT] Khai b\xE1o b\u1EA3n quy\u1EC1n - {0}": "[VIEENT] Copyright declaration - {0}",
  "{0} - {1} - TH\xD4NG TIN PH\xC1T H\xC0NH": "{0} - {1} - RELEASE INFORMATION",
  '{0}: ch\u1EC9 ch\u1ECDn "s\u1EDF h\u1EEFu" ho\u1EB7c "\u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p", kh\xF4ng ch\u1ECDn c\u1EA3 hai.': '{0}: choose either "owned" or "licensed", not both.',
  "{0}. Link profile ngh\u1EC7 s\u0129": "{0}. Artist profile links",
  "\u2022 TikTok: T\u1ED1i thi\u1EC3u 24h.\n\u2022 Zing MP3: T\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn t\u1EEB Th\u1EE9 2 \u2013 Th\u1EE9 5).\n\u2022 Meta (Facebook/Instagram): T\u1ED1i thi\u1EC3u 04 ng\xE0y.": "\u2022 TikTok: at least 24h.\n\u2022 Zing MP3: at least 48h (accepted Monday \u2013 Thursday only).\n\u2022 Meta (Facebook/Instagram): at least 4 days.",
  "\u2190 Quay l\u1EA1i ch\u1EC9nh s\u1EEDa": "\u2190 Back to editing",
  "+ Th\xEAm track": "+ Add track",
  "\u25CF \u0111\xE3 ghi ri\xEAng": "\u25CF filled separately",
  "\u26A0\uFE0F Tr\xECnh duy\u1EC7t/m\u1EA1ng n\xE0y kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive. H\xE3y th\u1EED m\u1EA1ng kh\xE1c ho\u1EB7c d\xE1n link (Drive/WeTransfer) v\xE0o \xF4 b\xEAn tr\xEAn.": "\u26A0\uFE0F This browser/network cannot send directly to Drive. Try another network or paste a link (Drive/WeTransfer) in the box above.",
  "\u2713 \u0110\xE3 copy": "\u2713 Copied",
  "\u2713 \u0110\xE3 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (Data).": "\u2713 Saved to the product's Drive folder (Data).",
  "\u2713 \u0110\xE3 t\u1EA3i l\xEAn: {0} ({1})": "\u2713 Uploaded: {0} ({1})",
  "\u2713 \u0110ang d\xF9ng link l\u1EDDi b\xE0i h\xE1t.": "\u2713 Using the lyrics link.",
  "\u2715 Hu\u1EF7 (": "\u2715 Cancel (",
  "\u2B06 T\u1EA3i l\xEAn": "\u2B06 Upload",
  "\u2B07 T\u1EA3i file Word \u2014 Metadata (Lyrics) (.docx)": "\u2B07 Download Word file \u2014 Metadata (Lyrics) (.docx)",
  "\u2B07 T\u1EA3i file Word \u2014 Th\xF4ng tin ph\xE1t h\xE0nh (.docx)": "\u2B07 Download Word file \u2014 Release information (.docx)",
  "\u2B07 T\u1EA3i PDF \u2014 Th\xF4ng tin ph\xE1t h\xE0nh": "\u2B07 Download PDF \u2014 Release information",
  "01 . X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG": "01. COPYRIGHT CONFIRMATION & TERMS OF USE",
  "01. X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG (COPYRIGHT DECLARATION & TERMS)": "01. COPYRIGHT CONFIRMATION & TERMS OF USE (COPYRIGHT DECLARATION & TERMS)",
  "02 . QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N": "02. PROJECT SUBMISSION DEADLINES",
  "02. QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N (DEADLINE SEEDING & RELEASE)": "02. PROJECT SUBMISSION DEADLINES (DEADLINE SEEDING & RELEASE)",
  "03. TH\xD4NG TIN K\u1EF8 THU\u1EACT & H\u1ED2 S\u01A0 PH\xC1T H\xC0NH (METADATA & RELEASE ASSETS)": "03. TECHNICAL INFORMATION & RELEASE DOSSIER (METADATA & RELEASE ASSETS)",
  "1. \u0110\u1ED3ng \xFD xo\xE1": "1. Agree to delete",
  "1. T\xEAn s\u1EA3n ph\u1EA9m": "1. Product title",
  "1.91:1 \xB7 800x418 \u2192 1200x628 px \xB7 .JPG \xB7 t\u1ED1i \u0111a 1MB": "1.91:1 \xB7 800x418 \u2192 1200x628 px \xB7 .JPG \xB7 max 1MB",
  "10. Ng\xE0y gi\u1EDD ph\xE1t h\xE0nh": "10. Release date & time",
  "16:9 \xB7 .MOV/.MP4 \xB7 t\u1ED1i \u0111a 30 gi\xE2y \xB7 t\u1ED1i \u0111a 500MB \xB7 t\u1ED1i thi\u1EC3u 1280x720 \xB7 \xE2m thanh chu\u1EA9n h\xF3a theo Spotify": "16:9 \xB7 .MOV/.MP4 \xB7 max 30 seconds \xB7 max 500MB \xB7 min 1280x720 \xB7 audio normalised to Spotify's standard",
  "2. Th\u1EC3 lo\u1EA1i": "2. Genre",
  "2. Xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o": "2. View the submitted declaration",
  "3. Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (Main artist)": "3. Main artist",
  "4. S\xE1ng t\xE1c": "4. Composer",
  "8. Ng\xE0y ph\xE1t h\xE0nh demo TikTok": "8. TikTok demo release date",
  "A. D\u1EEE LI\u1EC6U S\u1EA2N PH\u1EA8M (METADATA)": "A. PRODUCT DATA (METADATA)",
  "\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng \u2014 \u0111\u01B0\u1EE3c l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m": "screenshot of messages / emails / contract \u2014 saved to the product's Drive folder",
  "\u1EA3nh h\u1EADu tr\u01B0\u1EDDng, stills t\u1EEB MV": "behind-the-scenes photos, stills from the MV",
  "\u1EA2nh minh ch\u1EE9ng: ": "Proof picture: ",
  "\xC1p d\u1EE5ng cho c\xE1c d\u1EF1 \xE1n \u0111\u0103ng k\xFD Pitching Editorial Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1.": "For projects registering for Editorial Banner pitching on digital music platforms.",
  "B. CH\u1EC8 PH\xC1T H\xC0NH / ONLY DELIVER": "B. RELEASE ONLY / ONLY DELIVER",
  "B. T\u01AF LI\u1EC6U TRUY\u1EC0N TH\xD4NG (PROMO ASSETS)": "B. PROMO ASSETS",
  "B\xE0i h\xE1t": "Song",
  "B\xE0i h\xE1t \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o, b\u1EA1n c\xF3 ch\u1EAFc mu\u1ED1n xo\xE1 khai b\xE1o c\u0169?": "This song has already been declared. Are you sure you want to delete the previous declaration?",
  "B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o \u2014 vui l\xF2ng ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o.": "This song has already been declared \u2014 please choose to delete the previous declaration or view the submitted one.",
  "B\u1EA5m \u0111\u1EC3 xem h\u01B0\u1EDBng d\u1EABn \u0111i\u1EC1n form": "Click to see how to fill in the form",
  "B\u1EA5m T\u1EA3i l\xEAn \u0111\u1EC3 g\u1EEDi th\u1EB3ng v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m (t\u1ED1i \u0111a 500MB/file), ho\u1EB7c d\xE1n link n\u1EBFu file l\u1EDBn h\u01A1n.": "Press Upload to send straight to the product's Drive folder (max 500MB/file), or paste a link if the file is larger.",
  "B\u1EA1n c\xF3 th\u1EC3 xem l\u1EA1i, s\u1EEDa v\xE0 t\u1EA3i th\xEAm file t\u1EA1i trang ri\xEAng.": "You can review, edit and upload more files on your own page.",
  "B\u1EA2N DEMO": "DEMO VERSION",
  "B\u1EA3n khai b\xE1o (PDF) \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi {0}.": "The declaration (PDF) has been sent to {0}.",
  "B\u1EA3n khai b\xE1o (PDF) s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y.": "The declaration (PDF) will be sent to this email.",
  "B\u1EB1ng ch\u1EE9ng x\xE1c nh\u1EADn l\u01B0u tr\xEAn h\u1EC7 th\u1ED1ng VIEENT.": "Confirmation evidence is stored on the VIEENT system.",
  "B\u1EB1ng vi\u1EC7c \u0111i\u1EC1n v\xE0 g\u1EEDi B\u1EA3n Th\xF4ng Tin Ph\xE1t H\xE0nh n\xE0y, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 cam k\u1EBFt:": "By completing and submitting this Release Information form, you (the Partner and Artist) commit that:",
  "B\u1EA5t c\u1EE9 \u0111i\u1EC1u g\xEC b\u1EA1n mu\u1ED1n VIEENT l\u01B0u \xFD v\u1EC1 s\u1EA3n ph\u1EA9m n\xE0y (kh\xF4ng b\u1EAFt bu\u1ED9c).": "Anything you want VIEENT to know about this product (optional).",
  "B\u1EAFt \u0111\u1EA7u l\u1EA1i": "Start over",
  "B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n": "The Publisher has the right to",
  "B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu \u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.": "The Publisher has the right to immediately take down the product, suspend the cooperation and deduct revenue to remedy the consequences.",
  "Bi\u1EC3u di\u1EC5n": "Performing",
  "b\u1ED9 \u1EA3nh ngh\u1EC7 s\u0129 ch\u1EA5t l\u01B0\u1EE3ng cao": "high-quality set of artist photos",
  "B\u01B0\u1EDBc 1/2": "Step 1/2",
  "B\u01B0\u1EDBc 2 (ti\u1EBFp theo): Th\xF4ng tin ph\xE1t h\xE0nh": "Step 2 (next): Release information",
  "C. T\u01AF LI\u1EC6U THI\u1EBET K\u1EBE (DESIGN SPECS)": "C. DESIGN SPECS",
  "ca kh\xFAc n\xE0y": "this song",
  "Ca s\u0129 / ngh\u1EC7 s\u0129 tr\xECnh b\xE0y ch\xEDnh tr\xEAn b\u1EA3n ghi.": "The lead singer / main performing artist on the recording.",
  "c\xE1c ca kh\xFAc trong {0} n\xE0y": "the songs in this {0}",
  "C\xE1c \xF4 link ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Link boxes must start with http:// or https://.",
  "Link profile ngh\u1EC7 s\u0129 ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://. \xD4 ch\u01B0a \u0111\xFAng: {0}": "Artist profile links must start with http:// or https://. Boxes to fix: {0}",
  "Link b\xE0i g\u1ED1c ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The original-song link must start with http:// or https://.",
  "B\u1EA3n ph\xE1i sinh {0}: {1} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Version {0}: {1} must start with http:// or https://.",
  "\xD4 link \u201C{0}\u201D ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The \u201C{0}\u201D link box must start with http:// or https://.",
  "Link profile {0} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The {0} profile link must start with http:// or https://.",
  "Link sound demo {0} ph\u1EA3i l\xE0 \u0111\u01B0\u1EDDng link b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Sound demo link {0} must start with http:// or https://.",
  "C\xE1c \xF4 link ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://. \xD4 ch\u01B0a \u0111\xFAng: {0}": "Link boxes must start with http:// or https://. Boxes to fix: {0}",
  "C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:": "Rights licensed for use by the rights owner:",
  "C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:": "Rights I own:",
  "CAM K\u1EBET CH\u1ED0NG GIAN L\u1EACN & TR\xC1CH NHI\u1EC6M PH\xC1P L\xDD": "ANTI-FRAUD COMMITMENT & LEGAL RESPONSIBILITY",
  "Cam k\u1EBFt t\xE1c ph\u1EA9m g\u1EEDi ph\xE1t h\xE0nh l\xE0 t\xE1c ph\u1EA9m nguy\xEAn b\u1EA3n, t\u1EF1 s\xE1ng t\u1EA1o, kh\xF4ng sao ch\xE9p/nh\xE1i l\u1EA1i v\xE0 tu\xE2n th\u1EE7 \u0111\xFAng Lu\u1EADt S\u1EDF h\u1EEFu tr\xED tu\u1EC7.": "You commit that the submitted work is original and self-created, not copied/imitated, and complies with Intellectual Property law.",
  "C\u1EA3m \u01A1n b\u1EA1n.": "Thank you.",
  "C\u1EA3m \u01A1n b\u1EA1n. B\u1ED9 ph\u1EADn AR c\u1EE7a VIEENT s\u1EBD ki\u1EC3m tra v\xE0 x\xE1c nh\u1EADn.": "Thank you. VIEENT's AR team will review and confirm.",
  "C\u1EA7n \u0111i\u1EC1n \xEDt nh\u1EA5t": "Fill in at least",
  "C\u1EA7n \u0111i\u1EC1n \xEDt nh\u1EA5t {0} m\u1EE5c trong c\xE1c ph\u1EA7n Promo / \u0110\u1ECBnh h\u01B0\u1EDBng / Thi\u1EBFt k\u1EBF (lo\u1EA1i d\u1EF1 \xE1n Pitching).": "Fill in at least {0} items among the Promo / Direction / Design sections (Pitching projects).",
  "c\u1EA5p ph\xE9p {0}": "license {0}",
  "Ch\u1EC9 c\xF2n {0} ng\xE0y \u2014 d\u1EF1 \xE1n Pitching c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y.": "Only {0} days left \u2014 Pitching projects must be submitted at least 14 days ahead.",
  "Ch\u1EC9 c\xF2n {0} ng\xE0y l\xE0m vi\u1EC7c \u2014 d\u1EF1 \xE1n ch\u1EC9 ph\xE1t h\xE0nh c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c.": "Only {0} working days left \u2014 release-only projects must be submitted at least 4 working days ahead.",
  "Ch\u1EC9 ph\xE1t h\xE0nh / Only deliver": "Release only / Only deliver",
  "Ch\u1EC9 ph\xE1t h\xE0nh / ph\xE2n ph\u1ED1i (kh\xF4ng Pitching)": "Release / distribution only (no Pitching)",
  "Chi ti\u1EBFt t\u1EEBng track ({0})": "Track details ({0})",
  "Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n": "Copyright policy",
  "Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n & quy \u0111\u1ECBnh th\u1EDDi gian g\u1EEDi d\u1EF1 \xE1n (b\u1EA5m \u0111\u1EC3 xem)": "Copyright policy & project submission deadlines (click to view)",
  "Ch\xEDnh th\u1EE9c": "Final",
  "Cho bi\u1EBFt ch\u1EE9c v\u1ECB c\u1EE7a b\u1EA1n: \u0111\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129, label ngh\u1EC7 s\u0129, qu\u1EA3n l\xFD, nh\u1EA1c s\u0129, ...": "State your position: artist representative, artist's label, manager, composer, ...",
  'Ch\u1ECDn "Lo\u1EA1i d\u1EF1 \xE1n" \u1EDF tr\xEAn': 'Choose "Project type" above',
  "Ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n \u0111\u1EC3 ki\u1EC3m tra th\u1EDDi h\u1EA1n g\u1EEDi.": "Choose a project type to check the submission deadline.",
  "Ch\u1ECDn ng\xE0y ph\xE1t h\xE0nh \u0111\u1EC3 ki\u1EC3m tra th\u1EDDi h\u1EA1n g\u1EEDi d\u1EF1 \xE1n.": "Choose a release date to check the submission deadline.",
  "Ch\u1EE7 s\u1EDF h\u1EEFu k\xFD \u0111i\u1EC7n t\u1EED: nh\u1EADp \u0111\u1EE7 h\u1ECD t\xEAn v\xE0 email h\u1EE3p l\u1EC7, ho\u1EB7c \u0111\u1EC3 tr\u1ED1ng c\u1EA3 hai.": "Rights-owner e-signature: enter a full name and a valid email, or leave both empty.",
  "Ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn \u0111i\u1EC7n t\u1EED": "Rights owner's electronic confirmation",
  "Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email x\xE1c nh\u1EADn t\u1EDBi {0} \u2014 AR s\u1EBD g\u1EEDi l\u1EA1i.": "Could not send the confirmation email to {0} \u2014 AR will resend it.",
  "Ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c \u0111\u1EE7 file v\xE0o Drive (": "Not all files could be saved to Drive (",
  "Ch\u1EE9c v\u1EE5 / vai tr\xF2 c\u1EE7a b\u1EA1n (b\u1EAFt bu\u1ED9c):": "Your position / role (required):",
  "Ch\u1EE9c v\u1EE5:": "Position:",
  "clip / h\xECnh h\u1EADu tr\u01B0\u1EDDng thu \xE2m, quay MV": "clips / behind-the-scenes photos of recording and MV shooting",
  "C\xF3 l\u1ED7i khi t\u1EA1o file PDF. Vui l\xF2ng th\u1EED l\u1EA1i.": "An error occurred while creating the PDF. Please try again.",
  "C\xF3 th\u1EDDi h\u1EA1n": "Limited term",
  "C\xF2n": "Remaining",
  "C\xF2n {0} ng\xE0y \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n Pitching (t\u1ED1i thi\u1EC3u 14 ng\xE0y).": "{0} days left \u2014 meets the Pitching deadline (at least 14 days).",
  "C\xF2n {0} ng\xE0y l\xE0m vi\u1EC7c \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n (t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c).": "{0} working days left \u2014 meets the deadline (at least 4 working days).",
  "c\u1EE7a VIEENT": "of VIEENT",
  "c\u1EE7a VIEENT \u2014 khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c g\u1EAFn v\xE0o s\u1EA3n ph\u1EA9m n\xE0y.": "of VIEENT \u2014 the declaration will be attached to this product.",
  "\u0110\xE3 \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn c\xE1c th\xF4ng tin tr\xEAn, ch\u1EC9 nh\u1EB1m x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o.": "You agreed that VIEENT records the information above, solely to identify the person making the declaration.",
  "\u0110\xE3 g\u1EEDi khai b\xE1o": "Declaration sent",
  "\u0110\xE3 g\u1EEDi link x\xE1c nh\u1EADn t\u1EDBi {0}. Khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c AR x\xE1c nh\u1EADn sau khi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn.": "A confirmation link has been sent to {0}. The declaration will be confirmed by AR after the rights owner confirms.",
  "\u0110\xC3 G\u1EECI M\xC3": "CODE SENT",
  "\u0110\xE3 g\u1EEDi m\xE3 6 s\u1ED1 t\u1EDBi": "A 6-digit code has been sent to",
  "\u0110\xE3 g\u1EEDi m\u1ED9t b\u1EA3n sao ch\xE9p khai b\xE1o \u0111\u1EBFn h\xF2m th\u01B0 {0}. Vui l\xF2ng ki\u1EC3m tra h\xF2m th\u01B0 c\u1EE7a b\u1EA1n.": "A copy of the declaration has been sent to {0}. Please check your inbox.",
  "\u0110\xE3 hu\u1EF7": "Cancelled",
  "\u0110\xE3 hu\u1EF7 t\u1EA3i l\xEAn.": "Upload cancelled.",
  "\u0110\xE3 kh\xF4i ph\u1EE5c b\u1EA3n nh\xE1p t\u1EEB l\u1EA7n \u0111i\u1EC1n tr\u01B0\u1EDBc tr\xEAn thi\u1EBFt b\u1ECB n\xE0y.": "Restored the draft from your last visit on this device.",
  "\u0110\xE3 k\xFD": "Signed",
  "\u0110\xC3 K\xDD": "SIGNED",
  "\u0110\xE3 k\xFD & x\xE1c minh": "Signed & verified",
  "\u0110\xE3 l\u01B0u th\xF4ng tin ph\xE1t h\xE0nh": "Release information saved",
  "\u0110\xC3 M\u1EDE": "OPENED",
  "\u0110\xE3 x\xE1c nh\u1EADn email c\u0169. Khai b\xE1o m\u1EDBi d\u01B0\u1EDBi \u0111\xE2y s\u1EBD": "Your previous email has been confirmed. The new declaration below will",
  "D\xE1n link Drive ch\u1EE9a \u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng, ho\u1EB7c ghi r\xF5 \u0111\xE3 g\u1EEDi cho ai": "Paste a Drive link with screenshots of messages / emails / contract, or state who it was sent to",
  "\u0110ang b\u1EADt h\u01B0\u1EDBng d\u1EABn: ch\u1EEF \u0111\u1ECF trong \xF4 l\xE0 g\u1EE3i \xFD c\u1EA7n \u0111i\u1EC1n.": "Guide is on: red text in a box is a hint for what to fill in.",
  "\u0110ang ch\u1EDD t\u1EDBi l\u01B0\u1EE3t\u2026": "Waiting for your turn\u2026",
  "\u0110ang ghi nh\u1EADn\u2026": "Recording\u2026",
  "\u0110ang g\u1EEDi\u2026": "Sending\u2026",
  "\u0110ang ki\u1EC3m tra\u2026": "Checking\u2026",
  "\u0110ang l\u01B0u l\xEAn h\u1EC7 th\u1ED1ng & g\u1EEDi email\u2026 (v\xE0i gi\xE2y)": "Saving to the system & sending email\u2026 (a few seconds)",
  "\u0110ang l\u01B0u\u2026": "Saving\u2026",
  "\u0110ang t\u1EA3i\u2026": "Loading\u2026",
  "\u0110ang t\u1EA1o file PDF\u2026": "Creating the PDF\u2026",
  "\u0110ang t\u1EA1o PDF v\xE0 file Word, v\xE0 l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m\u2026": "Creating the PDF and Word files, and saving them to the product's Drive folder\u2026",
  "\u0110ang x\xE1c nh\u1EADn\u2026": "Confirming\u2026",
  "\u0110ang x\u1EED l\xFD\u2026": "Processing\u2026",
  "D\xE0nh cho c\xE1c d\u1EF1 \xE1n mu\u1ED1n Pitching Playlist/Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng v\xE0 nh\u1EADn h\u1ED7 tr\u1EE3 \u0111\u1ED3ng h\xE0nh truy\u1EC1n th\xF4ng t\u1EEB VIEENT.": "For projects that want Playlist/Banner pitching on the platforms and communications support from VIEENT.",
  "\u0111\u1EA7y \u0111\u1EE7 3 quy\u1EC1n": "all 3 rights",
  "\u0110\xE2y l\xE0 b\u1EA3n demo: d\u1EEF li\u1EC7u \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 ki\u1EC3m tra.": "This is a demo: data is saved for testing.",
  "\u0110\xE2y l\xE0 th\xF4ng tin b\u1EA1n \u0111\xE3 g\u1EEDi. B\u1EA1n c\xF3 th\u1EC3 xem, s\u1EEDa, t\u1EA3i l\u1EA1i file r\u1ED3i b\u1EA5m L\u01B0u thay \u0111\u1ED5i.": "This is the information you submitted. You can view it, edit it, re-upload files, then press Save changes.",
  "\u0111\u1EC3 bi\u1EBFt c\u1EA7n \u0111i\u1EC1n th\xEAm ph\u1EA7n n\xE0o.": "to see which sections still need to be filled in.",
  "\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 vui l\xF2ng l\u01B0u \xFD c\xE1c m\u1ED1c th\u1EDDi gian sau:": "To ensure the best release plan and promotion support, please note the following deadlines:",
  "\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t.": "To ensure the best release plan and promotion support.",
  "\u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.": "to remedy the consequences.",
  "\u0111\u1EC3 ph\xE1t h\xE0nh": "to release",
  "\u0110\u1EBFn {0}": "Until {0}",
  "\u0110\u1EBFn ng\xE0y": "Until",
  "\u0110i\u1EC1n link lyric ho\u1EB7c d\xE1n to\xE0n b\u1ED9 l\u1EDDi b\xE0i h\xE1t \u1EDF \u0111\xE2y": "Enter a lyrics link or paste the full lyrics here",
  "\u0110i\u1EC1n th\xEAm th\u1EC3 lo\u1EA1i, l\u1EDDi b\xE0i h\xE1t, ng\xE0y gi\u1EDD ph\xE1t h\xE0nh, t\u1EA3i file audio / artwork\u2026": "Add genres, lyrics, release date & time, upload the audio / artwork files\u2026",
  "\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng": "Terms of use",
  "\u0110\u1ECBnh d\u1EA1ng ng\xE0y": "Date format",
  "\u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung": "Content direction",
  "\u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:": "The Partner must fully and accurately declare the related parties + the specific ownership term for the 3 groups of rights:",
  "\u0110\u1ED1i t\xE1c ch\u1ECDn ch\u1EC9 ph\xE1t h\xE0nh: kh\xF4ng c\xF3 t\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0111\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung hay thi\u1EBFt k\u1EBF.": "The partner chose release only: no promo assets, content direction or design.",
  "\u0110\u1ED1i v\u1EDBi c\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, vui l\xF2ng g\u1EEDi k\xE8m x\xE1c nh\u1EADn t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu: \u1EA3nh ch\u1EE5p m\xE0n h\xECnh tin nh\u1EAFn / email ho\u1EB7c h\u1EE3p \u0111\u1ED3ng.": "For licensed rights, please attach confirmation from the owner: a screenshot of messages / emails, or the contract.",
  "\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%:": "For products NOT 100% owned:",
  "\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%: \u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:": "For products NOT 100% owned: the Partner must fully and accurately declare the related parties + the specific ownership term for the 3 groups of rights:",
  "\u0110\xF3ng": "Close",
  "D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching)": "Release / distribution only (no Pitching)",
  "D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching): tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c.": "Release / distribution only (no Pitching): at least 4 working days ahead.",
  "D\u1EF1 \xE1n G\u1EA5p (Ph\xE1t h\xE0nh trong 24 - 48h)": "Urgent project (release within 24 - 48h)",
  "D\u1EF1 \xE1n g\u1EA5p (ph\xE1t h\xE0nh trong 24\u201348h)": "Urgent project (release within 24\u201348h)",
  "D\u1EF1 \xE1n G\u1EA5p (ph\xE1t h\xE0nh trong 24\u201348h): TikTok t\u1ED1i thi\u1EC3u 24h \xB7 Zing MP3 t\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn Th\u1EE9 2 \u2013 Th\u1EE9 5) \xB7 Meta (Facebook/Instagram) t\u1ED1i thi\u1EC3u 04 ng\xE0y.": "Urgent project (release within 24\u201348h): TikTok at least 24h \xB7 Zing MP3 at least 48h (Monday \u2013 Thursday only) \xB7 Meta (Facebook/Instagram) at least 4 days.",
  "D\u1EF1 \xE1n g\u1EA5p: th\u1EDDi h\u1EA1n t\xF9y n\u1EC1n t\u1EA3ng \u2014 TikTok \u2265 24h, Zing MP3 \u2265 48h (ch\u1EC9 nh\u1EADn Th\u1EE9 2\u2013Th\u1EE9 5), Meta \u2265 04 ng\xE0y.": "Urgent project: deadline depends on the platform \u2014 TikTok \u2265 24h, Zing MP3 \u2265 48h (Mon\u2013Thu only), Meta \u2265 4 days.",
  "D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng": "Pitching & communications support project",
  "(ch\u01B0a \u0111\u1EB7t t\xEAn)": "(unnamed)",
  "b\xE0i": "songs",
  "\u25B2 Thu g\u1ECDn": "\u25B2 Collapse",
  "\u25BC M\u1EDF": "\u25BC Expand",
  "B\xE0i g\u1ED1c (kh\xF3a theo ph\u1EA7n Th\xF4ng tin chung)": "Original (locked to the shared information section)",
  "T\xEAn album / EP *": "Album / EP name *",
  "Lo\u1EA1i *": "Type *",
  "Artwork c\u1EE7a album": "Album artwork",
  "Link artwork c\u1EE7a album": "Album artwork link",
  "Artwork, ng\xE0y v\xE0 gi\u1EDD ph\xE1t h\xE0nh \xE1p d\u1EE5ng cho m\u1ECDi b\xE0i trong album.": "Artwork, release date and time apply to every song in the album.",
  "+ Th\xEAm b\xE0i v\xE0o album": "+ Add a song to this album",
  "T\xE1ch album (m\u1ECDi b\xE0i th\xE0nh Single)": "Split album (every song becomes a Single)",
  "Gom th\xE0nh album": "Group into an album",
  "G\u1EE1 kh\u1ECFi album (th\xE0nh Single)": "Remove from album (becomes a Single)",
  "C\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i \u1EDF ph\xEDa tr\xEAn (ch\u01B0a thu\u1ED9c album n\xE0o) \u0111\u1EC3 gom th\xE0nh album.": "You need at least 2 songs above (not already in an album) to group them into an album.",
  "Label": "Label",
  "Nh\u1EADp nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc": "Import many versions at once",
  "(Excel ho\u1EB7c d\xE1n v\u0103n b\u1EA3n)": "(Excel or pasted text)",
  "Kho nh\u1EA1c th\u01B0\u1EDDng c\xF3 r\u1EA5t nhi\u1EC1u b\xE0i \u2014 h\xE3y d\xF9ng file Excel m\u1EABu ho\u1EB7c d\xE1n v\u0103n b\u1EA3n \u1EDF \u0111\xE2y thay v\xEC nh\u1EADp tay t\u1EEBng b\xE0i.": "A music stock usually has many songs \u2014 use the Excel template or paste text here instead of typing each song by hand.",
  "Kh\xF4ng b\u1EAFt bu\u1ED9c. Nh\u1EADp t\u1EEB file Excel ho\u1EB7c v\u0103n b\u1EA3n s\u1EBD t\u1EF1 \u0111i\u1EC1n c\xE1c b\u1EA3n ph\xE1i sinh \u1EDF ph\u1EA7n b\xEAn d\u01B0\u1EDBi.": "Optional. Importing an Excel file or text fills the derivative versions in the section below.",
  "Th\xF4ng tin chung (b\xE0i g\u1ED1c & m\u1EB7c \u0111\u1ECBnh cho c\xE1c b\u1EA3n)": "Shared information (original song & defaults for all versions)",
  "M\u1EB7c \u0111\u1ECBnh cho m\u1ECDi b\u1EA3n ph\xE1i sinh": "Defaults for every derivative version",
  "M\u1ED7i l\u1EA7n b\u1EA5m s\u1EBD th\xEAm m\u1ED9t b\u1EA3n b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 c\xE1c th\xF4ng tin chung. M\u1ED7i b\u1EA3n l\xE0 m\u1ED9t Single \u2014 b\u1EA5m \u201CGom th\xE0nh album\u201D \u1EDF cu\u1ED1i b\u1EA3n \u0111\u1EC3 gom c\xE1c b\xE0i ph\xEDa tr\xEAn th\xE0nh EP / Album.": "Each click adds a version below, pre-filled with the song name and the shared information. Every version is a Single \u2014 press \u201CGroup into an album\u201D at the foot of a version to group the songs above it into an EP / Album.",
  "B\u1EA3n n\xE0y thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c KH\xC1C v\u1EDBi b\xE0i \u1EDF ph\u1EA7n Th\xF4ng tin chung": "This version belongs to a DIFFERENT original than the one in the shared information section",
  "Album {0}: vui l\xF2ng nh\u1EADp t\xEAn album / EP.": "Album {0}: please enter the album / EP name.",
  "Album {0}: link artwork ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Album {0}: the artwork link must start with http:// or https://.",
  "Album / EP": "Album / EP",
  "Album g\u1ED1c": "Original album",
  "(n\u1EBFu b\xE0i g\u1ED1c ph\xE1t h\xE0nh theo album \u2014 m\u1ED7i b\xE0i v\u1EABn c\xF3 th\xF4ng tin b\xE0i g\u1ED1c ri\xEAng b\xEAn d\u01B0\u1EDBi)": "(if the original was released as an album \u2014 each song still has its own original information below)",
  "UPC c\u1EE7a album g\u1ED1c": "UPC of the original album",
  "Link Spotify c\u1EE7a album g\u1ED1c": "Spotify link of the original album",
  "Th\xEAm s\u1EA3n ph\u1EA9m:": "Add a product:",
  "EP \u2014 nhi\u1EC1u b\xE0i": "EP \u2014 several songs",
  "Album \u2014 nhi\u1EC1u b\xE0i": "Album \u2014 several songs",
  "Single: m\u1ED9t b\xE0i g\u1ED1c + b\u1EA3n ph\xE1i sinh c\u1EE7a n\xF3. EP / Album: m\u1ED9t kh\u1ED1i chung (t\xEAn, artwork, ng\xE0y gi\u1EDD) v\xE0 c\xE1c b\xE0i b\xEAn trong, m\u1ED7i b\xE0i c\xF3 b\xE0i g\u1ED1c ri\xEAng.": "Single: one original + its derivative. EP / Album: one shared block (name, artwork, date and time) with the songs inside, each song with its own original.",
  "D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh": "Post-release communications project",
  "D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh: g\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y.": "Post-release communications project: submit at least 04 days before the release date.",
  "D\xE0nh cho d\u1EF1 \xE1n c\u1EA7n VIEENT h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng sau khi s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh (kh\xF4ng Pitching tr\u01B0\u1EDBc ph\xE1t h\xE0nh).": "For projects that need VIEENT's communications support after the product is released (no Pitching before release).",
  "D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng: tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y.": "Pitching & communications support project: at least 14 days ahead.",
  "D\u1EEF li\u1EC7u s\u1EA3n ph\u1EA9m (Metadata)": "Product data (Metadata)",
  "Email c\u1EE7a b\u1EA1n (b\u1EAFt bu\u1ED9c \u2014 b\u1EA3n ghi nh\u1EADn khai b\xE1o s\u1EBD g\u1EEDi v\u1EC1 \u0111\xE2y):": "Your email (required \u2014 the declaration receipt will be sent here):",
  "Email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o": "Email used for the declaration",
  "Email li\xEAn h\u1EC7": "Contact email",
  "Email li\xEAn h\u1EC7 kh\xF4ng h\u1EE3p l\u1EC7.": "The contact email is not valid.",
  "File h\xECnh": "Artwork file",
  "File h\xECnh thi\u1EBFt k\u1EBF": "Design artwork file",
  "File PDF \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i xu\u1ED1ng thi\u1EBFt b\u1ECB c\u1EE7a b\u1EA1n.": "The PDF file has been downloaded to your device.",
  "file PSD (Zing t\u1EF1 resize theo chu\u1EA9n hi\u1EC3n th\u1ECB)": "PSD file (Zing resizes it automatically to its display standard)",
  "File s\u1EA3n ph\u1EA9m": "Product files",
  "FORM KHAI B\xC1O": "DECLARATION FORM",
  "Ghi ch\xFA / l\u01B0u \xFD th\xEAm\u2026": "Notes / additional remarks\u2026",
  "Ghi ch\xFA quy\u1EC1n: {0}": "Rights note: {0}",
  "Ghi ch\xFA th\xEAm / Note": ["Additional note / Note", true],
  "Ghi ch\xFA th\xEAm cho track n\xE0y:": "Additional note for this track:",
  "Gi\u1EA3i th\xEDch": "Explanation",
  "Gi\u1EDD ph\xE1t h\xE0nh": "Release time",
  "gi\u1ED1ng ph\u1EA7n chung": "same as the general part",
  "G\xF5 t\xEAn h\xE3ng \u0111\u0129a (ho\u1EB7c t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)": "Type the label name (or the artist name if there is no label)",
  "G\u1EEDi khai b\xE1o": "Submit declaration",
  "G\u1EEDi m\xE3 x\xE1c nh\u1EADn 6 s\u1ED1 t\u1EDBi {0}": "Send a 6-digit confirmation code to {0}",
  "G\u1EEDi m\xE3 x\xE1c nh\u1EADn v\u1EC1 email c\u0169": "Send a confirmation code to the old email",
  "G\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c": "Submit at least 4 working days ahead",
  "G\u1EEDi tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y": "Submit at least 14 days ahead",
  "H\xE3y nh\u1EADp email b\u1EA1n \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o \u0111\u1EC3 x\xE1c nh\u1EADn khai b\xE1o tr\u01B0\u1EDBc. Email \u0111\xE3 s\u1EED d\u1EE5ng l\xE0": "Please enter the email you used for the previous declaration to confirm it first. The email used is",
  "H\u1EC7 th\u1ED1ng nh\u1EADn ra s\u1EA3n ph\u1EA9m": "The system recognised the product",
  "H\xECnh profile DSP": "DSP profile picture",
  "H\u1ECD v\xE0 t\xEAn ng\u01B0\u1EDDi \u0111i\u1EC1n form": "Name of the person filling in the form",
  "Ho\u1EB7c t\u1EA3i l\xEAn \u1EA3nh ch\u1EE5p minh ch\u1EE9ng (n\u1EBFu c\xF3)": "Or upload a screenshot as proof (if any)",
  "H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi": "Copyright declaration guide \xB7 New song",
  "H\u01B0\u1EDBng d\u1EABn nh\u1EADp metadata theo SPOTIFY": "Spotify metadata entry guide",
  "\u24D8 H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi": "\u24D8 Copyright declaration guide \xB7 New song",
  "\u24D8 N\u1EBFu b\u1EA1n kh\xF4ng nh\u1EADn \u0111\u01B0\u1EE3c b\u1EA3n ghi nh\u1EADn khai b\xE1o g\u1EEDi v\u1EC1 email, b\u1EA1n c\xF3 th\u1EC3 li\xEAn h\u1EC7 qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c tr\u1EF1c ti\u1EBFp \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nha": "\u24D8 If you do not receive the declaration receipt by email, you can contact your partner manager directly for help.",
  "IP: {0}  \xB7  V\u1ECB tr\xED g\u1EA7n \u0111\xFAng (theo IP): {1}": "IP: {0}  \xB7  Approximate location (by IP): {1}",
  "K\u1EBF ho\u1EA1ch truy\u1EC1n th\xF4ng": "Communications plan",
  "Khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc m\u1EDBi": "Copyright declaration for a new song",
  "khai b\xE1o c\u0169 (b\u1EA3n c\u0169 v\u1EABn \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).": "previous declaration (the old one is kept for reference).",
  "Khai b\xE1o m\u1EDBi \u0111\xE3 thay th\u1EBF khai b\xE1o c\u0169 c\u1EE7a b\xE0i h\xE1t (b\u1EA3n c\u0169 \u0111\u01B0\u1EE3c l\u01B0u l\u1EA1i \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).": "The new declaration replaced the song's previous declaration (the old one is kept for reference).",
  "Kh\xF4ng b\u1EAFt bu\u1ED9c. \u0110\u1EC3 tr\u1ED1ng = gi\u1ED1ng th\xF4ng tin chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF.": "Optional. Leave empty = same as the general information above. Click a track to open it.",
  "Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c. Vui l\xF2ng th\u1EED l\u1EA1i.": "Could not send. Please try again.",
  "Kh\xF4ng t\u1EA3i l\xEAn \u0111\u01B0\u1EE3c": "Could not upload",
  "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c PDF: ": "Could not create the PDF: ",
  "kh\xF4ng x\xE1c \u0111\u1ECBnh": "unknown",
  "K\xFD b\u1EDFi {0} ({1} \u2014 email do ng\u01B0\u1EDDi k\xFD t\u1EF1 nh\u1EADp, ch\u01B0a x\xE1c minh b\u1EB1ng m\xE3)": "Signed by {0} ({1} \u2014 email typed in by the signer, not verified by a code)",
  "Label / H\xE3ng \u0111\u0129a *": ["Label *", true],
  "L\u1ECBch s\u1EED v\u0103n b\u1EA3n (Document history)": "Document history",
  "Li\xEAn h\u1EC7: {0}": "Contact: {0}",
  "Link c\u1EE7a b\u1EA1n": "Your link",
  "Link \u0111\u1EC3 quay l\u1EA1i xem / s\u1EEDa th\xF4ng tin ph\xE1t h\xE0nh v\xE0 t\u1EA3i th\xEAm file": "Link to come back, view / edit the release information and upload more files",
  "Link kh\xF4ng h\u1EE3p l\u1EC7": "Invalid link",
  "Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3 \u2014 Drive, email, h\u1EE3p \u0111\u1ED3ng\u2026):": "Proof link from the rights owner (if any \u2014 Drive, email, contract\u2026):",
  "Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3):": "Proof link from the rights owner (if any):",
  "Link n\xE0y kh\xF4ng \u0111\xFAng ho\u1EB7c \u0111\xE3 b\u1ECB thay \u0111\u1ED5i. Vui l\xF2ng xin l\u1EA1i link t\u1EEB VIEENT.": "This link is incorrect or has been changed. Please ask VIEENT for a new link.",
  "Link profile ngh\u1EC7 s\u0129 tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1": "Artist profile links on digital music platforms",
  "Link sound demo ph\u1EA3i l\xE0 \u0111\u01B0\u1EDDng link b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "The sound demo link must be a URL starting with http:// or https://.",
  "Lo\u1EA1i {0}": "Type {0}",
  "Lo\u1EA1i d\u1EF1 \xE1n *": "Project type *",
  "Lo\u1EA1i d\u1EF1 \xE1n \u0111\xE3 ch\u1ECDn": "Selected project type",
  "Lo\u1EA1i h\xECnh": "Type",
  "Lo\u1EA1i h\xECnh / Type *": ["Type *", true],
  "L\u1ED7i {0}": "Error {0}",
  "L\u1EDDi b\xE0i h\xE1t": "Lyrics",
  "L\u1EDDi b\xE0i h\xE1t / Lyrics": ["Lyrics", true],
  "L\u1EDDi: {0}": "Lyrics: {0}",
  "L\u01B0u link n\xE0y \u0111\u1EC3 quay l\u1EA1i xem / s\u1EEDa th\xF4ng tin v\xE0 t\u1EA3i th\xEAm file b\u1EA5t c\u1EE9 l\xFAc n\xE0o.": "Save this link to come back, view / edit the information and upload more files at any time.",
  "L\u01B0u thay \u0111\u1ED5i": "Save changes",
  "L\u01B0u \xFD:": "Note:",
  "L\u01B0u \xFD: ": "Note: ",
  "L\u01B0u \xFD: b\u1EA3n PDF ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c l\xEAn h\u1EC7 th\u1ED1ng \u2014 vui l\xF2ng gi\u1EEF l\u1EA1i file v\u1EEBa t\u1EA3i v\xE0 g\u1EEDi cho AR n\u1EBFu \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u.": "Note: the PDF could not be saved to the system \u2014 please keep the file you just downloaded and send it to AR if asked.",
  "L\xFD do thay \u0111\u1ED5i khai b\xE1o:": "Reason for changing the declaration:",
  "L\xFD do th\u1EF1c hi\u1EC7n d\u1EF1 \xE1n, th\xF4ng \u0111i\u1EC7p ch\xEDnh, c\u1EA3m x\xFAc mong mu\u1ED1n mang \u0111\u1EBFn cho ng\u01B0\u1EDDi nghe.": "Why the project is made, the main message, the feeling it should bring to listeners.",
  "L\xFD do xo\xE1 khai b\xE1o c\u0169": "Reason for deleting the previous declaration",
  "Lyrics (c\xF3)": "Lyrics (provided)",
  "M\xE3 v\u0103n b\u1EA3n": "Document code",
  "master plan / timeline, n\u1EBFu c\xF3": "master plan / timeline, if any",
  "Master Rights (Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)": ["Master Rights (Recording rights)", true],
  "M\u1EA5t k\u1EBFt n\u1ED1i. Vui l\xF2ng th\u1EED l\u1EA1i.": "Connection lost. Please try again.",
  "M\xE0u s\u1EAFc \xE2m nh\u1EA1c, ch\u1EA5t li\u1EC7u / k\u1EF9 thu\u1EADt s\u1EA3n xu\u1EA5t, s\u1EF1 th\u1EED nghi\u1EC7m ho\u1EB7c pha tr\u1ED9n phong c\xE1ch.": "Musical colour, materials / production techniques, experiments or blends of styles.",
  "Metadata b\u1ED5 sung / Extra metadata": ["Extra metadata", true],
  "Minh ch\u1EE9ng quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p: ": "Proof of licensed rights: ",
  "minh ch\u1EE9ng: {0}": "proof: {0}",
  "M\u1EDF form khai b\xE1o b\u1EA3n quy\u1EC1n": "Open the copyright declaration form",
  "M\u1EDF ra \u0111\u1EC3 \u0111i\u1EC1n quy\u1EC1n ri\xEAng cho track n\xE0y n\u1EBFu kh\xE1c ph\u1EA7n x\xE1c nh\u1EADn chung (quy\u1EC1n s\u1EDF h\u1EEFu / c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng, th\u1EDDi h\u1EA1n). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC kh\xF4ng c\u1EA7n m\u1EDF.": "Open to fill in separate rights for this track if they differ from the general confirmation (ownership / license, platforms, term). Tracks that match the general part do not need to be opened.",
  "m\u1ECDi n\u1EC1n t\u1EA3ng": "all platforms",
  "M\u1ED7i track m\u1EB7c \u0111\u1ECBnh gi\u1ED1ng ph\u1EA7n chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF v\xE0 \u0111i\u1EC1n ri\xEAng n\u1EBFu track \u0111\xF3 kh\xE1c.": "Each track defaults to the general part above. Click a track to open it and fill in separately if it differs.",
  "m\u1ED9t s\u1ED1": "some",
  "M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn": "Some platforms by agreement",
  "m\u1EE5c c\u1EA7n s\u1EEDa (b\u1EA5m v\xE0o t\u1EEBng m\u1EE5c \u0111\u1EC3 \u0111\u1EBFn ch\u1ED7 c\u1EA7n s\u1EEDa):": "items to fix (click an item to go to it):",
  "M\u1EE5c \u0111\xEDch:": "Purpose:",
  "m\u1EE5c \u1EDF c\xE1c ph\u1EA7n b\xEAn d\u01B0\u1EDBi (hi\u1EC7n \u0111\xE3 \u0111i\u1EC1n": "items in the sections below (currently filled",
  "M\u1EE5c ti\xEAu v\xE0 \xFD \u0111\u1ECBnh": "Goals and intent",
  "M\xFAi gi\u1EDD m\xE1y: {0}  \xB7  M\xE0n h\xECnh: {1}": "Device time zone: {0}  \xB7  Screen: {1}",
  "N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:": "Licensed platforms:",
  "N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)": "Which platforms? (e.g. Spotify, Zing MP3)",
  "n\u1EC1n t\u1EA3ng: {0}": "platforms: {0}",
  "n\u1EBFu c\xF3": "if any",
  "N\u1EBFu m\u1ED9t track c\xF3 ch\u1EE7 s\u1EDF h\u1EEFu, quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng ho\u1EB7c th\u1EDDi h\u1EA1n kh\xE1c v\u1EDBi ph\u1EA7n x\xE1c nh\u1EADn chung \u1EDF tr\xEAn, h\xE3y ghi r\xF5 \u1EDF \xF4 c\u1EE7a track \u0111\xF3 (v\xED d\u1EE5: track 3 l\xE0 beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC \u0111\u1EC3 tr\u1ED1ng.": "If a track has a different owner, licensed rights, platforms or term than the general confirmation above, state it in that track's box (e.g. track 3 is a beat bought from producer X, licensed only until 12/2027). Leave empty for tracks that match the general part.",
  "n\u1EBFu ngh\u1EC7 s\u0129 mu\u1ED1n c\u1EADp nh\u1EADt h\xECnh profile tr\u01B0\u1EDBc khi ra m\u1EAFt": "if the artist wants to update the profile picture before the launch",
  "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: vui l\xF2ng ch\u1ECDn c\u1EA3 ng\xE0y b\u1EAFt \u0111\u1EA7u v\xE0 ng\xE0y k\u1EBFt th\xFAc.": "Posting term: please choose both a start date and an end date.",
  "Ng\xE0y g\u1EEDi": "Date sent",
  "Ng\xE0y g\u1EEDi:": "Date sent:",
  "ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu": "immediately take down the product, suspend the cooperation and deduct revenue",
  "Ng\xE0y ph\xE1t h\xE0nh": "Release date",
  "Ng\xE0y ph\xE1t h\xE0nh {0} \u0111\xE3 qua. B\u1EA1n v\u1EABn c\xF3 th\u1EC3 g\u1EEDi, nh\u01B0ng h\xE3y ki\u1EC3m tra l\u1EA1i ng\xE0y ph\xE1t h\xE0nh.": "The release date {0} has passed. You can still submit, but please double-check the release date.",
  "Ng\xE0y ph\xE1t h\xE0nh *": "Release date *",
  "Ng\xE0y ph\xE1t h\xE0nh ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n g\u1EEDi t\u1ED1i thi\u1EC3u. Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn \u0111\xE3 hi\u1EC3u \u1EDF m\u1EE5c Th\u1EDDi gian ph\xE1t h\xE0nh.": "The release date does not meet the minimum submission deadline. Please tick the acknowledgement in the Release timing section.",
  "Ng\xE0y ph\xE1t h\xE0nh demo TikTok": "TikTok demo release date",
  "Ng\xE0y ph\xE1t h\xE0nh: {0}": "Release date: {0}",
  "Ngh\u1EC7 s\u0129": "Artist",
  "Ngh\u1EC7 s\u0129 \u0111\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y \u2014 kh\xF4ng b\u1EAFt bu\u1ED9c \u0111i\u1EC1n l\u1EA1i (v\u1EABn c\xF3 th\u1EC3 th\xEAm / \u0111\u1ED5i link).": "The artist has released with VIEENT before \u2014 no need to fill in again (you can still add / change links).",
  "Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist": ["Featuring artist", true],
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (Main artist)": "Main artist",
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist": ["Main artist", true],
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist *": ["Main artist *", true],
  "Ngh\u1EC7 s\u0129: {0}": "Artist: {0}",
  "Nghi\xEAm c\u1EA5m m\u1ECDi h\xE0nh vi khai b\xE1o gi\u1EA3 m\u1EA1o, gian l\u1EADn ho\u1EB7c cung c\u1EA5p th\xF4ng tin/t\xE0i li\u1EC7u sai s\u1EF1 th\u1EADt.": "Any false or fraudulent declaration, or providing untrue information/documents, is strictly prohibited.",
  "Ng\u01B0\u1EDDi g\u1EEDi": "Sender",
  "Ng\u01B0\u1EDDi g\u1EEDi:": "Sender:",
  "Ng\u01B0\u1EDDi mix b\u1EA3n ghi.": "The person who mixed the recording.",
  "Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer": ["Mixer", true],
  "Ng\u01B0\u1EDDi s\u1EA3n xu\u1EA5t \xE2m nh\u1EA1c (h\xF2a \xE2m ph\u1ED1i kh\xED) c\u1EE7a b\u1EA3n ghi.": "The music producer (arranger) of the recording.",
  "Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi (Th\u01A1): {0}": "Lyricist (poem): {0}",
  "Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist": ["Lyricist", true],
  "Nh\xE0 s\u1EA3n xu\u1EA5t / Producer": ["Producer", true],
  "Nh\u1EA1c C\u1EE7a Tui (NCT)": "Nhac Cua Tui (NCT)",
  "Nh\u1EADp s\u1ED1 gi\xE2y (vd 75) ho\u1EB7c d\u1EA1ng ph\xFAt:gi\xE2y (vd 1:15 ho\u1EB7c 01:15) \u2014 h\u1EC7 th\u1ED1ng t\u1EF1 \u0111\u1ED5i sang gi\xE2y khi b\u1EA1n b\u1EA5m ra ngo\xE0i \xF4.": "Enter seconds (e.g. 75) or minutes:seconds (e.g. 1:15 or 01:15) \u2014 the system converts it to seconds when you click outside the box.",
  "Nh\u1EADp t\xEAn th\u1EADt (h\u1ECD v\xE0 t\xEAn) ho\u1EB7c \xEDt nh\u1EA5t 2 ch\u1EEF, m\u1ED7i ch\u1EEF t\u1EEB 2 k\xFD t\u1EF1 tr\u1EDF l\xEAn. Nhi\u1EC1u ng\u01B0\u1EDDi: c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y.": "Enter a real name (first and last name), or at least 2 words of 2+ characters each. Several people: separate them with commas.",
  "Nh\u1EEFng suy ngh\u0129, c\u1EA3m x\xFAc, c\xE2u chuy\u1EC7n truy\u1EC1n c\u1EA3m h\u1EE9ng g\u1EEDi g\u1EAFm trong t\xE1c ph\u1EA9m.": "The thoughts, feelings and inspiring stories put into the work.",
  "Performing Rights (Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)": ["Performing Rights (Performer / Artist rights)", true],
  "Ph\u1EA7n n\xE0y \xE1p d\u1EE5ng chung cho t\u1EA5t c\u1EA3 c\xE1c track trong {0}. Track n\xE0o kh\xE1c th\xEC ghi ch\xFA ri\xEAng \u1EDF cu\u1ED1i m\u1EE5c.": "This section applies to all tracks in this {0}. Note any track that differs separately at the end of the section.",
  "Ph\xE1t h\xE0nh chu\u1EA9n quy tr\xECnh, k\u1EF9 thu\u1EADt v\xE0 \u0111\u1EA3m b\u1EA3o \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh.": "Release that follows the proper process and technical standards, on the right release date.",
  "Phong c\xE1ch & c\xE1ch ti\u1EBFp c\u1EADn": "Style & approach",
  "Pitching & h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng": "Pitching & communications support",
  "Preview Time (gi\xE2y)": "Preview Time (seconds)",
  "Publishing Rights (Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)": ["Publishing Rights (Composition rights)", true],
  "Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan": "the Partner bears full legal responsibility and pays all related compensation costs",
  "Quy\u1EC1n B\u1EA3n ghi": ["Master Rights", true],
  "Quy\u1EC1n Bi\u1EC3u di\u1EC5n": ["Performing Rights", true],
  "Quy\u1EC1n c\u1EE7a ng\u01B0\u1EDDi bi\u1EC3u di\u1EC5n (ca s\u0129, nh\u1EA1c c\xF4ng): quy\u1EC1n \u0111\u1ED1i v\u1EDBi ph\u1EA7n tr\xECnh di\u1EC5n c\xF3 trong b\u1EA3n ghi \u2014 \u0111\u01B0\u1EE3c n\xEAu t\xEAn, b\u1EA3o v\u1EC7 s\u1EF1 to\xE0n v\u1EB9n c\u1EE7a ph\u1EA7n bi\u1EC3u di\u1EC5n, v\xE0 cho ph\xE9p / nh\u1EADn th\xF9 lao khi b\u1EA3n ghi \u0111\u01B0\u1EE3c khai th\xE1c.": "Performer's rights (singers, musicians): rights over the performance on the recording \u2014 to be credited, to protect the integrity of the performance, and to authorise / be paid when the recording is exploited.",
  "Quy\u1EC1n c\u1EE7a nh\xE0 s\u1EA3n xu\u1EA5t b\u1EA3n ghi \xE2m: quy\u1EC1n \u0111\u1ED1i v\u1EDBi ch\xEDnh b\u1EA3n thu \xE2m (file master) \u2014 ai b\u1ECF v\u1ED1n / s\u1EDF h\u1EEFu b\u1EA3n thu. Quy\u1EBFt \u0111\u1ECBnh vi\u1EC7c ph\xE1t h\xE0nh, ph\xE2n ph\u1ED1i, \u0111\u0103ng t\u1EA3i b\u1EA3n ghi l\xEAn c\xE1c n\u1EC1n t\u1EA3ng.": "Rights of the producer of the sound recording: rights over the recording itself (the master file) \u2014 whoever funded / owns the recording. Decides on releasing, distributing and uploading the recording to the platforms.",
  "Quy\u1EC1n ri\xEAng: {0}": "Separate rights: {0}",
  "QUY\u1EC0N S\u1EDE H\u1EEEU & T\xCDNH S\xC1NG T\u1EA0O": "OWNERSHIP & CREATIVITY",
  "Quy\u1EC1n T\xE1c gi\u1EA3": ["Publishing Rights", true],
  "Quy\u1EC1n t\xE1c gi\u1EA3 (nh\u1EA1c v\xE0 l\u1EDDi): quy\u1EC1n c\u1EE7a nh\u1EA1c s\u0129 / nh\xE0 xu\u1EA5t b\u1EA3n \xE2m nh\u1EA1c \u0111\u1ED1i v\u1EDBi ch\xEDnh t\xE1c ph\u1EA9m \xE2m nh\u1EA1c \u2014 cho ph\xE9p sao ch\xE9p, ph\xE1t h\xE0nh, bi\u1EC3u di\u1EC5n, \u0111\u01B0a l\xEAn m\u1EA1ng b\u1EA3n nh\u1EA1c / l\u1EDDi c\u1EE7a ca kh\xFAc.": "Copyright (music and lyrics): the rights of the composer / music publisher over the musical work itself \u2014 to authorise copying, releasing, performing and putting the score / lyrics online.",
  "S\u1EA3n ph\u1EA9m": "Product",
  "S\u1EA3n ph\u1EA9m n\xE0y \u0111\xE3 c\xF3 th\xF4ng tin ph\xE1t h\xE0nh \u0111\u01B0\u1EE3c g\u1EEDi.": "Release information has already been submitted for this product.",
  "S\u1EA3n ph\u1EA9m: {0} \u2014 {1}{2}": "Product: {0} \u2014 {1}{2}",
  "S\xE1ng t\xE1c / Composer": ["Composer", true],
  "S\xE1ng t\xE1c / Composer *": ["Composer *", true],
  "S\xE1ng t\xE1c, producer: {0}": "Composer, producer: {0}",
  "S\xE1ng t\xE1c:": "Composer:",
  "S\xE1ng t\xE1c: {0}": "Composer: {0}",
  "s\u1EDF h\u1EEFu {0}": "own {0}",
  "T\xE1c gi\u1EA3": "Author",
  "T\u1EA3i file PDF v\u1EEBa t\u1EA1o": "Download the PDF just created",
  "T\u1EA3i l\u1EA1i file PDF": "Download the PDF again",
  "T\xE0i li\u1EC7u ph\xE1t h\xE0nh": "Release documents",
  "T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng": "All platforms",
  "T\xEAn b\xE0i h\xE1t:": "Song title:",
  "T\xEAn ch\xEDnh th\u1EE9c c\u1EE7a ca kh\xFAc, \u0111\xFAng nh\u01B0 s\u1EBD hi\u1EC3n th\u1ECB khi ph\xE1t h\xE0nh.": "The official title of the song, exactly as it will appear on release.",
  "T\xEAn file": "File name",
  "T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin (b\u1EAFt bu\u1ED9c):": "Name of the person submitting the information (required):",
  "T\xEAn s\u1EA3n ph\u1EA9m": "Product title",
  "T\xEAn s\u1EA3n ph\u1EA9m / Product title": ["Product title", true],
  "T\xEAn s\u1EA3n ph\u1EA9m / Product title *": ["Product title *", true],
  "T\xEAn track {0}": "Track {0} title",
  "thay th\u1EBF": "replaced",
  "Th\u1EC3 lo\u1EA1i {0}": "Genre {0}",
  "Th\u1EC3 lo\u1EA1i / Genre": ["Genre", true],
  "Th\xEAm {0}": "Add {0}",
  "Th\xEAm link": "Add link",
  "Th\xEAm link ho\u1EB7c b\u1EA5m T\u1EA3i l\xEAn / Add a link or press Upload": ["Add a link or press Upload", true],
  "Th\xEAm link sound demo": "Add sound demo link",
  "Th\xEAm Preview Time": "Add Preview Time",
  "Thi\u1EBFt b\u1ECB: {0} \xB7 {1} \xB7 {2}": "Device: {0} \xB7 {1} \xB7 {2}",
  "Thi\u1EBFu": "Missing",
  "Thi\u1EBFu x\xE1c nh\u1EADn cho {0}. Ph\u1EA3i x\xE1c nh\u1EADn \u0111\u1EE7 3 quy\u1EC1n.": "Confirmation missing for {0}. All 3 rights must be confirmed.",
  "Thi\u1EBFu x\xE1c nh\u1EADn n\xE0o, b\xE0i h\xE1t s\u1EBD ch\u01B0a \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.": "If any confirmation is missing, the song will not be released.",
  "Th\u1EDDi gian g\u1EEDi t\u1ED1i thi\u1EC3u:": "Minimum lead time:",
  "Th\u1EDDi gian ph\xE1t h\xE0nh": "Release timing",
  "Th\u1EDDi h\u1EA1n (c\xF3 hi\u1EC7u l\u1EF1c \u0111\u1EBFn ng\xE0y):": "Term (valid until):",
  "th\u1EDDi h\u1EA1n {0} \u2192 {1}": "term {0} \u2192 {1}",
  "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:": "Term for uploading the recording:",
  "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: ng\xE0y b\u1EAFt \u0111\u1EA7u ph\u1EA3i tr\u01B0\u1EDBc ng\xE0y k\u1EBFt th\xFAc.": "Upload term: the start date must be before the end date.",
  "Th\u1EDDi h\u1EA1n: ": "Term: ",
  "Th\u1EDDi h\u1EA1n: {0}": "Term: {0}",
  "Th\u1EDDi h\u1EA1n: ch\u1ECDn ng\xE0y cu\u1ED1i c\xF9ng m\xE0 quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p c\xF2n hi\u1EC7u l\u1EF1c. \u0110\u1EC3 tr\u1ED1ng n\u1EBFu kh\xF4ng gi\u1EDBi h\u1EA1n / ch\u01B0a r\xF5.": "Term: choose the last date on which the licensed right is still valid. Leave empty if unlimited / unknown.",
  "TH\xD4NG TIN CHUNG": "GENERAL INFORMATION",
  "Th\xF4ng tin metadata": "Metadata",
  "Th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi": "Sender information",
  "TH\xD4NG TIN PH\xC1T H\xC0NH": "RELEASE INFORMATION",
  "Th\xF4ng tin ph\xE1t h\xE0nh \u0111\xE3 \u0111\u01B0\u1EE3c ghi nh\u1EADn.": "The release information has been recorded.",
  "Th\xF4ng tin ph\xE1t h\xE0nh \u0111\xE3 g\u1EEDi": "Release information sent",
  "Ti\u1EBFp t\u1EE5c \u2192": "Continue \u2192",
  "Ti\u1EBFp t\u1EE5c b\u01B0\u1EDBc 2 \u2192": "Continue to step 2 \u2192",
  "Ti\u1EBFp t\u1EE5c t\u1EEB {0}\u2026": "Continuing from {0}\u2026",
  "Ti\xEAu \u0111\u1EC1": "Title",
  "TikTok \u2265 24h \xB7 Zing MP3 \u2265 48h (Th\u1EE9 2\u2013Th\u1EE9 5) \xB7 Meta \u2265 04 ng\xE0y": "TikTok \u2265 24h \xB7 Zing MP3 \u2265 48h (Mon\u2013Thu) \xB7 Meta \u2265 4 days",
  "T\xF4i cam k\u1EBFt c\xE1c th\xF4ng tin khai b\xE1o l\xE0 ch\xEDnh x\xE1c; t\xF4i l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi to\xE0n b\u1ED9 n\u1ED9i dung \u0111\xE3 g\u1EEDi. T\xF4i ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt \u0111\u1ED1i v\u1EDBi m\u1ECDi khi\u1EBFu n\u1EA1i, tranh ch\u1EA5p ph\xE1t sinh li\xEAn quan \u0111\u1EBFn n\u1ED9i dung \u0111\xE3 khai b\xE1o, v\xE0 hi\u1EC3u r\u1EB1ng VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i, t\u1EA1m ng\u01B0ng ph\xE2n ph\u1ED1i ho\u1EB7c g\u1EE1 b\u1ECF n\u1ED9i dung n\u1EBFu ph\xE1t hi\u1EC7n th\xF4ng tin kh\xF4ng ch\xEDnh x\xE1c ho\u1EB7c c\xF3 tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.": "I confirm that the information declared is accurate; I am the owner or am lawfully authorised for all the content submitted. I bear full legal responsibility for any claims or disputes arising from the declared content, and I understand that VIEENT may refuse, suspend distribution of or remove the content if inaccurate information or a copyright dispute is found.",
  "T\xF4i cam k\u1EBFt c\xF3": "I confirm that I hold",
  "T\xF4i cam k\u1EBFt c\xF3 ": "I confirm that I hold ",
  "T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi": "I have read and agree to the",
  "T\xF4i \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn thi\u1EBFt b\u1ECB, n\u1EC1n t\u1EA3ng v\xE0 th\u1EDDi gian khi t\xF4i g\u1EEDi khai b\xE1o n\xE0y \u2014 ch\u1EC9 nh\u1EB1m m\u1EE5c \u0111\xEDch x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o.": "I agree that VIEENT records my device, platform and time when I submit this declaration \u2014 solely to identify the person making the declaration.",
  "T\xF4i hi\u1EC3u d\u1EF1 \xE1n g\u1EEDi ch\u01B0a \u0111\u1EE7 th\u1EDDi h\u1EA1n t\u1ED1i thi\u1EC3u \u2014 VIEENT c\xF3 th\u1EC3 kh\xF4ng k\u1ECBp h\u1ED7 tr\u1EE3 \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh. *": "I understand that this project was submitted without the minimum lead time \u2014 VIEENT may not be able to support the exact release date. *",
  "track \u2014 th\xEAm \u0111\u01B0\u1EE3c n\u1EBFu nhi\u1EC1u h\u01A1n; ghi \u0111\xFAng th\u1EE9 t\u1EF1 ph\xE1t h\xE0nh)": "tracks \u2014 add more if needed; list them in release order)",
  "Track {0} \u2013 S\xE1ng t\xE1c": "Track {0} \u2013 Composer",
  "Track n\xE0o kh\xE1c ph\u1EA7n chung?": "Which tracks differ from the general part?",
  "Tr\u1EA1ng th\xE1i": "Status",
  "Tr\xECnh b\xE0y:": "Performer:",
  "Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin:": "In case of disputes, copyright infringement or fraudulent information:",
  "Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin: Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan.": "In case of disputes, copyright infringement or fraudulent information: the Partner bears full legal responsibility and pays all related compensation costs.",
  "Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c": "At least 4 working days ahead",
  "Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y": "At least 14 days ahead",
  "T\u1EEB {0}": "From {0}",
  "T\u01B0 li\u1EC7u thi\u1EBFt k\u1EBF (Design specs)": "Design specs",
  "T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng (Promo assets)": "Promo assets",
  "T\u1EEB ng\xE0y": "From",
  "T\xF9y theo t\u1EEBng n\u1EC1n t\u1EA3ng": "Depends on the platform",
  "v\xE0": "and",
  "Vai tr\xF2 / ch\u1EE9c v\u1EE5": "Role / position",
  "vd 65 ho\u1EB7c 1:05": "e.g. 65 or 1:05",
  "vd: beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027": "e.g. beat bought from producer X, licensed only until 12/2027",
  "vd: \u0110\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129": "e.g. Artist representative",
  "V\xEC sao b\u1EA1n khai b\xE1o l\u1EA1i?": "Why are you declaring again?",
  "video k\xEAu g\u1ECDi fan tr\xEAn t\u1EA5t c\u1EA3 n\u1EC1n t\u1EA3ng": "video calling on fans across all platforms",
  "video ng\u1EAFn qu\u1EA3ng b\xE1 tr\u01B0\u1EDBc/sau ph\xE1t h\xE0nh": "short promo video before/after release",
  "VIEENT \u0111\xE3 x\xE1c nh\u1EADn th\xF4ng tin n\xE0y. N\u1EBFu b\u1EA1n s\u1EEDa v\xE0 g\u1EEDi l\u1EA1i, VIEENT s\u1EBD ki\u1EC3m tra l\u1EA1i.": "VIEENT has confirmed this information. If you edit and resubmit, VIEENT will review it again.",
  "VIEENT s\u1EBD ki\u1EC3m tra v\xE0 li\xEAn h\u1EC7 n\u1EBFu c\u1EA7n b\u1ED5 sung.": "VIEENT will review it and contact you if anything more is needed.",
  "VIEENT s\u1EBD li\xEAn k\u1EBFt v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EA1o h\u1ED3 s\u01A1 (PDF / Word) trong th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m.": "VIEENT will link it to the product and create the dossier (PDF / Word) in the product's Drive folder.",
  "v\u0129nh vi\u1EC5n": "permanent",
  "V\u0129nh vi\u1EC5n": "Permanent",
  "V\u1EDBi lo\u1EA1i d\u1EF1 \xE1n n\xE0y, b\u1EA1n kh\xF4ng c\u1EA7n \u0111i\u1EC1n c\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng, \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung v\xE0 Thi\u1EBFt k\u1EBF.": "For this project type, you do not need to fill in Promo assets, Content direction and Design.",
  "Vui l\xF2ng ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n (Pitching / ch\u1EC9 ph\xE1t h\xE0nh / g\u1EA5p).": "Please choose a project type (Pitching / release only / urgent).",
  "Vui l\xF2ng ch\u1ECDn lo\u1EA1i h\xECnh: Single / EP / Album.": "Please choose a type: Single / EP / Album.",
  "Vui l\xF2ng ch\u1ECDn n\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p.": "Please choose the licensed platforms.",
  "Vui l\xF2ng ch\u1ECDn ng\xE0y ph\xE1t h\xE0nh.": "Please choose a release date.",
  "Vui l\xF2ng ch\u1ECDn th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi.": "Please choose the term for uploading the recording.",
  "Vui l\xF2ng cung c\u1EA5p \u0111\u1EA7y \u0111\u1EE7 v\xE0 ch\xEDnh x\xE1c \u0111\u1EC3 s\u1EA3n ph\u1EA9m hi\u1EC3n th\u1ECB chu\u1EA9n x\xE1c tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1. \xD4 c\xF3 d\u1EA5u * l\xE0 b\u1EAFt bu\u1ED9c.": "Please provide complete and accurate information so the product displays correctly on digital music platforms. Fields marked * are required.",
  'Vui l\xF2ng \u0111i\u1EC1n \xEDt nh\u1EA5t {0} m\u1EE5c \u1EDF ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung{1} (hi\u1EC7n c\xF3 {2}), ho\u1EB7c ch\u1ECDn lo\u1EA1i d\u1EF1 \xE1n "Ch\u1EC9 ph\xE1t h\xE0nh".': 'Please fill in at least {0} items in the Promo assets / Content direction{1} sections (currently {2}), or choose the project type "Release only".',
  "Vui l\xF2ng \u0111i\u1EC1n v\xE0 t\xEDch \u0111\u1EE7 c\xE1c m\u1EE5c.": "Please fill in and tick all required items.",
  "Vui l\xF2ng nh\u1EADp ch\u1EE9c v\u1EE5 / vai tr\xF2 c\u1EE7a b\u1EA1n (vd: \u0111\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129, label ngh\u1EC7 s\u0129).": "Please enter your position / role (e.g. artist representative, artist's label).",
  "Vui l\xF2ng nh\u1EADp email h\u1EE3p l\u1EC7 c\u1EE7a b\u1EA1n \u2014 m\xE3 x\xE1c nh\u1EADn s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y.": "Please enter your valid email \u2014 the confirmation code will be sent to it.",
  "Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng).": "Please enter the Label (or the artist name if there is no label).",
  "Vui l\xF2ng nh\u1EADp l\xFD do thay \u0111\u1ED5i (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1).": "Please enter the reason for the change (at least 5 characters).",
  "Vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 tr\xECnh b\xE0y.": "Please enter the main artist.",
  "Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i h\xE1t.": "Please enter the song title.",
  "Vui l\xF2ng nh\u1EADp T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin.": "Please enter the name of the person submitting the information.",
  "Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi s\xE1ng t\xE1c.": "Please enter the composer's name.",
  "Vui l\xF2ng nh\u1EADp tracklist c\u1EE7a {0} (\xEDt nh\u1EA5t {1} track).": "Please enter the tracklist of the {0} (at least {1} tracks).",
  "Vui l\xF2ng th\xEAm link ho\u1EB7c t\u1EA3i l\xEAn File audio v\xE0 File h\xECnh (artwork) \u2014 hai m\u1EE5c n\xE0y b\u1EAFt bu\u1ED9c.": "Please add a link or upload the Audio file and the Artwork file \u2014 both are required.",
  'Vui l\xF2ng th\xEAm link profile ngh\u1EC7 s\u0129 tr\xEAn {0} (ho\u1EB7c t\xEDch "\u0110\xE3 ph\xE1t h\xE0nh v\u1EDBi VIEENT tr\u01B0\u1EDBc \u0111\xE2y").': 'Please add the artist profile link on {0} (or tick "Has released with VIEENT before").',
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn th\xF4ng tin x\xE1c minh.": "Please tick to agree that VIEENT records the verification information.",
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng v\xE0 Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n c\u1EE7a VIEENT.": "Please tick to agree to VIEENT's Terms of use and Copyright policy.",
  "Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn cam k\u1EBFt th\xF4ng tin khai b\xE1o ch\xEDnh x\xE1c v\xE0 quy\u1EC1n s\u1EDF h\u1EEFu / \u1EE7y quy\u1EC1n.": "Please tick to confirm that the declared information is accurate and that you own / are authorised for the rights.",
  "X\xE1c nh\u1EADn & xo\xE1 khai b\xE1o c\u0169": "Confirm & delete the previous declaration",
  "X\xE1c nh\u1EADn b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh": "Copyrights confirmation & release information",
  "X\xE1c nh\u1EADn m\xE3 & k\xFD b\u1EDFi {0} ({1})": "Confirm code & sign as {0} ({1})",
  "X\xE1c nh\u1EADn quy\u1EC1n": "Rights confirmation",
  "X\xE1c nh\u1EADn quy\u1EC1n \u2014 chung cho c\u1EA3 {0}": "Rights confirmation \u2014 for the whole {0}",
  "Xem / s\u1EEDa th\xF4ng tin \u0111\xE3 g\u1EEDi \u2192": "View / edit submitted information \u2192",
  "Xem & s\u1EEDa th\xF4ng tin": "View & edit information",
  "Xo\xE1 d\xF2ng": "Delete row",
  "Xo\xE1 link": "Delete link",
  "Xo\xE1 Preview Time": "Delete Preview Time",
  "Xo\xE1 track {0}": "Delete track {0}",
  "\xDD ngh\u0129a v\xE0 c\xE2u chuy\u1EC7n": "Meaning and story",
  "Zing MP3 / NCT / Spotify (khi BTV n\u1EC1n t\u1EA3ng y\xEAu c\u1EA7u)": "Zing MP3 / NCT / Spotify (when the platform editor requests it)",
  // Round 746 — AI Tagging
  "Cho bi\u1EBFt AI c\xF3 \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\xE1ng k\u1EC3 trong s\u1EA3n ph\u1EA9m n\xE0y hay kh\xF4ng. C\xE1c c\u1EDD n\xE0y \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi c\xE1c DSP g\u1EAFn nh\xE3n n\u1ED9i dung AI \u1EDF c\u1EA5p s\u1EA3n ph\u1EA9m.": "Indicate whether AI was used materially in this product. These flags are delivered to DSPs that tag AI content at the product level.",
  "Kh\xF4ng s\u1EED d\u1EE5ng AI \u0111\u1EC3 t\u1EA1o ra s\u1EA3n ph\u1EA9m n\xE0y": "No AI was used to create this product",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ED9t s\u1ED1 ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y": "AI was used to create some parts of this product",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 s\xE1ng t\xE1c b\xE0i h\xE1t (l\u1EDDi v\xE0 nh\u1EA1c)": "AI was used to write the song (lyrics and music)",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o beat c\u1EE7a b\u1EA3n thu (audio)": "AI was used to create the recording beat (audio)",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o vocal c\u1EE7a b\u1EA3n thu (audio)": "AI was used to create the recording vocal (audio)",
  "AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ECDi ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y": "AI was used to create every part of this product",
  "Li\xEAn quan: Nh\u1EA1c s\u0129 (Composer) + T\xE1c gi\u1EA3 l\u1EDDi (Lyricist)": "Related: Composer + Lyricist",
  "Li\xEAn quan: Producer + Mixer": "Related: Producer + Mixer",
  "Li\xEAn quan: Ngh\u1EC7 s\u0129 ch\xEDnh + Featuring": "Related: Main artist + Featuring artist",
  "VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n (100%) b\u1EB1ng AI.": "VIEENT does not accept products made 100% with AI.",
  "B\u1EA1n c\xF3 mu\u1ED1n t\u1EA1o s\u1EA3n ph\u1EA9m c\xF3 vocal ng\u01B0\u1EDDi th\u1EADt, ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng kh\xF4ng?": "Would you like to create a product with a real human vocal, or remake the beat by hand?",
  "C\xF3, t\xF4i s\u1EBD nh\u1EADp l\u1EA1i th\xF4ng tin": "Yes, I will re-enter the information",
  "Kh\xF4ng": "No",
  "Kh\xF4ng d\xF9ng AI": "No AI used",
  "AI t\u1EA1o to\xE0n b\u1ED9": "AI created every part",
  "Vi\u1EBFt b\xE0i h\xE1t (l\u1EDDi + nh\u1EA1c)": "Song writing (lyrics + music)",
  "Beat (audio)": "Beat (audio)",
  "Vocal (audio)": "Vocal (audio)",
  "Vui l\xF2ng ch\u1ECDn m\u1EE5c AI Tagging: s\u1EA3n ph\u1EA9m c\xF3 s\u1EED d\u1EE5ng AI hay kh\xF4ng.": "Please answer AI Tagging: was AI used in this product or not.",
  "Vui l\xF2ng t\xEDch \xEDt nh\u1EA5t m\u1ED9t ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m c\xF3 s\u1EED d\u1EE5ng AI.": "Please tick at least one part of the product that used AI.",
  "VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI. Vui l\xF2ng s\u1EED d\u1EE5ng vocal th\u1EADt ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng.": "VIEENT does not accept products made entirely with AI. Please use a real human vocal or remake the beat by hand.",
  // Round 747 — policy 04
  "04 . QUY \u0110\u1ECANH COVER, SOUNDALIKE & HIDDEN RECORDING": "04 . COVER, SOUNDALIKE & HIDDEN RECORDING POLICY",
  "COVER & SOUNDALIKE": "COVER & SOUNDALIKE",
  "Soundalike \u2013 VIEENT kh\xF4ng nh\u1EADn:": "Soundalike \u2013 VIEENT does not accept:",
  "b\u1EA3n b\u1EAFt ch\u01B0\u1EDBc b\u1EA3n g\u1ED1c t\u1EDBi m\u1EE9c kh\xF3 ph\xE2n bi\u1EC7t (gi\u1ECDng, \xE2m s\u1EAFc, ph\u1ED1i, s\u1EA3n xu\u1EA5t), k\u1EC3 c\u1EA3 speed up, slowed, \u0111\u1ED5i tempo. Ch\u1EC9 nh\u1EADn khi do ngh\u1EC7 s\u0129 g\u1ED1c l\xE0m ho\u1EB7c c\xF3 v\u0103n b\u1EA3n cho ph\xE9p c\u1EE7a ch\u1EE7 s\u1EDF h\u1EEFu b\u1EA3n ghi g\u1ED1c.": "recordings that imitate the original so closely they are hard to tell apart (voice, timbre, arrangement, production), including sped-up, slowed or tempo-changed versions. Accepted only when made by the original artist or with written permission from the owner of the original recording.",
  "Cover \u2013 ch\u1EC9 nh\u1EADn khi c\xF3 c\xE1ch th\u1EC3 hi\u1EC7n ri\xEAng v\xE0 \u0111\u1EE7 5 \u0111i\u1EC1u ki\u1EC7n:": "Cover \u2013 accepted only with its own interpretation and all 5 conditions:",
  "1. Ghi \u0111\xFAng t\xE1c gi\u1EA3 g\u1ED1c trong metadata.": "1. The original author is correctly credited in the metadata.",
  "2. D\xF9ng ngh\u1EC7 danh ri\xEAng, kh\xF4ng d\xF9ng t\xEAn ngh\u1EC7 s\u0129 g\u1ED1c hay t\xEAn d\u1EC5 g\xE2y nh\u1EA7m l\u1EABn.": "2. Uses its own artist name, not the original artist's name or a confusing one.",
  "3. ISRC m\u1EDBi, kh\xF4ng d\xF9ng l\u1EA1i ISRC c\u1EE7a b\u1EA3n g\u1ED1c hay b\u1EA3n kh\xE1c.": "3. A new ISRC, not reusing the ISRC of the original or any other recording.",
  "4. T\xEAn b\xE0i/ version kh\xF4ng nh\u1EAFc ngh\u1EC7 s\u0129 g\u1ED1c (\u201CCover of\u201D, \u201CIn the Style of\u201D, \u201CTribute to\u201D\u2026).": "4. The title/version does not mention the original artist (\u201CCover of\u201D, \u201CIn the Style of\u201D, \u201CTribute to\u201D\u2026).",
  "5. Kh\xF4ng gi\u1EA3 gi\u1ECDng ngh\u1EC7 s\u0129 kh\xE1c, k\u1EC3 c\u1EA3 gi\u1ECDng AI.": "5. Does not imitate another artist's voice, including AI voices.",
  "HIDDEN RECORDING (TIKTOK)": "HIDDEN RECORDING (TIKTOK)",
  "Hidden Recording \u2013 VIEENT kh\xF4ng nh\u1EADn:": "Hidden Recording \u2013 VIEENT does not accept:",
  "b\u1EA3n thu ch\u1EE9a b\xE0i h\xE1t kh\xF4ng \u0111\u01B0\u1EE3c ph\xE9p nh\u01B0ng c\u1ED1 t\xECnh che gi\u1EA5u (bi\u1EBFn \u0111\u1ED5i \xE2m thanh) ho\u1EB7c khai metadata sai l\u1EC7ch \u0111\u1EC3 l\u1ECDt b\u1ED9 l\u1ECDc ki\u1EC3m duy\u1EC7t, chi\u1EBFm doanh thu t\u1EEB video UGC.": "recordings that contain an unauthorized song but deliberately hide it (altering the audio) or declare false metadata to slip past moderation filters and take revenue from UGC videos.",
  "H\u1EADu qu\u1EA3:": "Consequences:",
  "b\u1ECB g\u1EE1 kh\u1ECFi th\u01B0 vi\u1EC7n nh\u1EA1c TikTok, lo\u1EA1i kh\u1ECFi h\u1EC7 th\u1ED1ng qu\xE9t UGC, kh\xF4ng \u0111\u01B0\u1EE3c t\xEDnh doanh thu; ph\xED": "removed from the TikTok music library, excluded from UGC scanning, earns no revenue; a fee of",
  "10 USD/b\u1EA3n": "10 USD/recording",
  "tr\u1EEB v\xE0o doanh thu th\xE1ng. G\u1EEDi l\u1EA1i v\u1EDBi m\xE3 \u0111\u1ECBnh danh m\u1EDBi m\xE0 v\u1EABn vi ph\u1EA1m s\u1EBD b\u1ECB ph\u1EA1t ti\u1EBFp.": "is deducted from monthly revenue. Re-submitting with a new identifier that still violates will be penalized again.",
  "Label vi ph\u1EA1m t\u1EEB 2 l\u1EA7n tr\u1EDF l\xEAn, VIEENT s\u1EBD ng\u01B0ng nh\u1EADn ph\xE1t h\xE0nh t\u1EEB label \u0111\xF3.": "A label that violates 2 or more times will no longer be accepted for release by VIEENT.",
  "\xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh qua VIEENT \xB7 Cover & Soundalike theo Spotify Covers and Soundalike Policy \xB7 Hidden Recording theo TikTok Problematic Delivery Penalty Program": "Applies to all products released via VIEENT \xB7 Cover & Soundalike per Spotify Covers and Soundalike Policy \xB7 Hidden Recording per TikTok Problematic Delivery Penalty Program",
  // Round 750 — one tick for terms + copyright + AI policy
  "Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT.": "Please tick to agree to VIEENT's Terms of use, Copyright policy and AI-assisted music release policy.",
  // Round 753 — public Phái sinh form
  "B\u1EA3n ph\xE1i sinh": "Derivative version",
  "Xo\xE1": "Delete",
  "T\xEAn b\xE0i *": "Title *",
  "Phi\xEAn b\u1EA3n *": "Version *",
  "\u2014 Ch\u1ECDn \u2014": "\u2014 Select \u2014",
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *": "Performing artist *",
  "Th\u1EC3 lo\u1EA1i": "Genre",
  "Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn": "Planned release date",
  "Link file audio *": "Audio file link *",
  "(link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem)": "(Drive / Dropbox\u2026 link with view access)",
  "Link artwork": "Artwork link",
  "(d\xE1n link ho\u1EB7c to\xE0n b\u1ED9 l\u1EDDi)": "(paste a link or the full lyrics)",
  "Ghi ch\xFA": "Note",
  "M\xE3 tham chi\u1EBFu c\u1EE7a b\u1EA1n:": "Your reference code:",
  "M\u1ED9t email x\xE1c nh\u1EADn \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi \u0111\u1EBFn h\xF2m th\u01B0 b\u1EA1n \u0111\xE3 nh\u1EADp (ki\u1EC3m tra c\u1EA3 m\u1EE5c Spam).": "A confirmation email has been sent to the address you entered (check your Spam folder too).",
  "H\xE3y l\u01B0u l\u1EA1i m\xE3 tham chi\u1EBFu n\xE0y \u0111\u1EC3 h\u1ECFi v\u1EC1 form sau n\xE0y.": "Please keep this reference code to ask about the form later.",
  "File audio *": "Audio file *",
  "t\u1EA3i file l\xEAn, ho\u1EB7c d\xE1n link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem": "upload the file, or paste a Drive / Dropbox\u2026 link with view access",
  "t\u1EA3i \u1EA3nh l\xEAn, ho\u1EB7c d\xE1n link": "upload the image, or paste a link",
  "Th\xF4ng tin b\xE0i g\u1ED1c \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n t\u1EEB link c\u1EE7a VIEENT.": "The original song details are filled in from your VIEENT link.",
  "B\u1EA1n v\u1EABn c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.": "You can still fill it in by hand below.",
  "Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c).": "Please choose your role (Label owner, Label team, or write another role).",
  "Vai tr\xF2 c\u1EE7a b\u1EA1n *": "Your role *",
  "Ch\u1EE7 s\u1EDF h\u1EEFu label": "Label owner (owns the label)",
  "\u0110\u1ED9i ng\u0169 \u0111\u1EA1i di\u1EC7n label": "Label team (represents the label)",
  "Kh\xE1c": "Other",
  "Ghi r\xF5 vai tr\xF2 c\u1EE7a b\u1EA1n": "Write your role",
  "\u2713 Label n\xE0y c\xF3 trong h\u1EC7 th\u1ED1ng VIEENT \u2014 b\u1EA1n c\xF3 th\u1EC3 ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB danh s\xE1ch b\xEAn d\u01B0\u1EDBi.": "\u2713 This label is in the VIEENT system \u2014 you can pick the original song from the list below.",
  "Label n\xE0y c\xF3 trong h\u1EC7 th\u1ED1ng VIEENT \u2014 b\u1EA1n c\xF3 th\u1EC3 ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB danh s\xE1ch b\xEAn d\u01B0\u1EDBi.": "This label is in the VIEENT system \u2014 you can pick the original song from the list below.",
  "Ch\u01B0a th\u1EA5y label n\xE0y trong h\u1EC7 th\u1ED1ng \u2014 b\u1EA1n v\u1EABn \u0111i\u1EC1n th\xF4ng tin b\xE0i g\u1ED1c b\u1EB1ng tay \u0111\u01B0\u1EE3c.": "We could not find this label in our system \u2014 you can still fill in the original song by hand.",
  "Ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB c\xE1c b\xE0i \u0111\xE3 ph\xE1t h\xE0nh c\u1EE7a label": "Pick the original song from the label's released songs",
  "T\xECm theo t\xEAn b\xE0i, ngh\u1EC7 s\u0129 ho\u1EB7c m\xE3 DID\u2026": "Search by song, artist or DID\u2026",
  "\u0110ang t\xECm\u2026": "Searching\u2026",
  "Kh\xF4ng th\u1EA5y b\xE0i n\xE0o. B\u1EA1n c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.": "No song found. You can fill it in by hand below.",
  "Ng\u01B0\u1EDDi th\u1EF1c hi\u1EC7n b\xE0i g\u1ED1c": "Original song credits",
  "(kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 d\xF9ng \u0111\u1EC3 sao ch\xE9p xu\u1ED1ng c\xE1c b\u1EA3n ph\xE1i sinh)": "(optional \u2014 used to copy down to the derivative versions)",
  "\u2935 L\u1EA5y th\xF4ng tin s\xE1ng t\u1EA1o t\u1EEB b\xE0i g\u1ED1c": "\u2935 Copy credits from the original",
  "\u2935 \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n": "\u2935 Apply to all versions",
  "H\xE3y \u0111i\u1EC1n Composer / Lyricist / Producer / Mixer c\u1EE7a b\xE0i g\u1ED1c \u1EDF m\u1EE5c 2 tr\u01B0\u1EDBc.": "Fill in the original's Composer / Lyricist / Producer / Mixer in section 2 first.",
  "T\xEAn b\u1EA3n ph\xE1i sinh \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n theo t\xEAn b\xE0i g\u1ED1c \u2014 h\xE3y th\xEAm phi\xEAn b\u1EA3n n\u1EBFu c\u1EA7n.": "The version name is pre-filled from the original title \u2014 add the version name if you like.",
  "B\u1EA3n n\xE0y thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c KH\xC1C v\u1EDBi b\xE0i \u1EDF m\u1EE5c 2": "This version belongs to a DIFFERENT original song than the one in section 2",
  "B\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y": "This version's original song",
  "B\xE0i g\u1ED1c": "Original",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp t\xEAn b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.": "Version {0}: please enter this version's original song title.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 c\u1EE7a b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.": "Version {0}: please enter the artist of this version's original song.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.": "Version {0}: please enter the DID or a link of this version's original song.",
  "(b\xE0i g\u1ED1c)": "(original)",
  "Kh\xF4ng nh\u1EADn ra d\xF2ng ti\xEAu \u0111\u1EC1. H\xE3y d\xF9ng file Excel m\u1EABu (n\xFAt t\u1EA3i m\u1EABu) v\xE0 gi\u1EEF nguy\xEAn t\xEAn c\xE1c c\u1ED9t.": "The header row was not recognised. Please use the Excel template (download button) and keep the column names.",
  "File kh\xF4ng c\xF3 d\xF2ng d\u1EEF li\u1EC7u n\xE0o.": "The file has no data rows.",
  "D\xF2ng": "Row",
  "ng\xE0y ph\xE1t h\xE0nh kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c, b\u1ECF qua.": "release date could not be read, skipped.",
  "link kh\xF4ng h\u1EE3p l\u1EC7": "invalid link",
  "kh\xF4ng hi\u1EC3u m\u1EE5c AI Tagging \u2014 h\xE3y ch\u1ECDn l\u1EA1i tr\xEAn form.": "AI Tagging value not understood \u2014 please choose it again on the form.",
  "VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI.": "VIEENT does not accept 100% AI products.",
  "Ch\u1EC9 \u0111\u1ECDc": "Only the first",
  "d\xF2ng \u0111\u1EA7u ti\xEAn.": "rows were read.",
  "File qu\xE1 l\u1EDBn (t\u1ED1i \u0111a 3 MB).": "File too large (max 3 MB).",
  "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file Excel n\xE0y.": "This Excel file could not be read.",
  "Nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc?": "Many versions at once?",
  "\u2B07 T\u1EA3i file Excel m\u1EABu": "\u2B07 Download the Excel template",
  "\u2B06 Nh\u1EADp t\u1EEB Excel": "\u2B06 Import from Excel",
  "\u0110ang \u0111\u1ECDc\u2026": "Reading\u2026",
  "M\u1ED7i d\xF2ng Excel l\xE0 m\u1ED9t b\u1EA3n ph\xE1i sinh v\xE0 c\xF3 th\u1EC3 thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c kh\xE1c nhau. Nh\u1EADp xong b\u1EA1n v\u1EABn xem v\xE0 s\u1EEDa t\u1EEBng b\u1EA3n b\xEAn d\u01B0\u1EDBi, r\u1ED3i t\u1EA3i file audio l\xEAn.": "Each Excel row is one derivative version and can belong to a different original song. After importing you can still review and edit every version below, then upload the audio files.",
  "b\u1EA3n ph\xE1i sinh": "derivative versions",
  "b\u1EA3n thu\u1ED9c b\xE0i g\u1ED1c kh\xE1c": "versions of other originals",
  "b\xE0i g\u1ED1c kh\xE1c nhau": "different originals",
  "Th\xEAm v\xE0o form": "Add to the form",
  "Hu\u1EF7": "Cancel",
  "Feature Artist": "Featured artist",
  "Feat. ngh\u1EC7 s\u0129\u2026": "Feat. artist\u2026",
  "T\xE1c quy\u1EC1n": "Rights",
  "T\xE1c quy\u1EC1n ri\xEAng cho b\u1EA3n n\xE0y": "Separate rights for this version",
  "gi\u1ED1ng m\u1EE5c 4": "same as section 4",
  "Ch\u1EC9 \u0111i\u1EC1n n\u1EBFu quy\u1EC1n c\u1EE7a b\u1EA3n n\xE0y kh\xE1c ph\u1EA7n chung \u1EDF m\u1EE5c 4. \u0110\xE3 \u0111i\u1EC1n th\xEC ph\u1EA3i \u0111\u1EE7 3 quy\u1EC1n, n\u1EC1n t\u1EA3ng v\xE0 th\u1EDDi h\u1EA1n.": "Fill in only if this version's rights differ from the shared block in section 4. If you do, all 3 rights, the platforms and the term are required.",
  "Ghi ch\xFA th\xEAm cho b\u1EA3n n\xE0y:": "Extra note for this version:",
  'Khai b\xE1o quy\u1EC1n \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh \u1EDF tr\xEAn, gi\u1ED1ng m\u1EE5c khai b\xE1o b\u1EA3n quy\u1EC1n c\u1EE7a form ph\xE1t h\xE0nh. \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n; n\u1EBFu m\u1ED9t b\u1EA3n c\xF3 quy\u1EC1n kh\xE1c, m\u1EDF "T\xE1c quy\u1EC1n ri\xEAng cho b\u1EA3n n\xE0y" trong b\u1EA3n \u0111\xF3.': 'Declare the rights for the derivative versions above, as in the rights declaration of the release form. It applies to all versions; if one version has different rights, open "Separate rights for this version" inside that version.',
  "B\u1EA3n ph\xE1i sinh {0}: {1}": "Version {0}: {1}",
  "\u0110\xE3 g\u1EEDi th\xE0nh c\xF4ng": "Sent successfully",
  "VIEENT \u0111\xE3 nh\u1EADn th\xF4ng tin c\xE1c b\u1EA3n ph\xE1i sinh c\u1EE7a b\u1EA1n v\xE0 s\u1EBD ki\u1EC3m tra, li\xEAn h\u1EC7 l\u1EA1i qua email n\u1EBFu c\u1EA7n b\u1ED5 sung.": "VIEENT has received your derivative versions and will review them and contact you by email if anything is missing.",
  "G\u1EEDi b\u1EA3n ph\xE1i sinh": "Submit derivative versions",
  "D\xE0nh cho c\xE1c phi\xEAn b\u1EA3n ph\xE1i sinh (Lofi, Remix, Speed up\u2026) c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh. Vui l\xF2ng \u0111i\u1EC1n \u0111\u1EE7 c\xE1c m\u1EE5c c\xF3 d\u1EA5u *.": "For derivative versions (Lofi, Remix, Speed up\u2026) of an already released song. Please fill in every field marked *.",
  "T\xEAn ng\u01B0\u1EDDi g\u1EEDi *": "Sender name *",
  "Email li\xEAn h\u1EC7 *": "Contact email *",
  "B\xE0i h\xE1t g\u1ED1c": "Original song",
  "B\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt ph\u1EA3i \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh.": "The original with a real human vocal must be released first, then the derivative versions.",
  "T\xEAn b\xE0i g\u1ED1c *": "Original title *",
  "Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *": "Original artist *",
  "M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c": "DID of the original",
  "Link b\xE0i g\u1ED1c": "Original link",
  "(Spotify / YouTube\u2026)": "(Spotify / YouTube\u2026)",
  "C\u1EA7n \xEDt nh\u1EA5t m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c.": "At least the DID or a link of the original is required.",
  "C\xE1c b\u1EA3n ph\xE1i sinh": "Derivative versions",
  "+ Th\xEAm b\u1EA3n ph\xE1i sinh": "+ Add a derivative version",
  "Ghi ch\xFA chung": "General note",
  "T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.": "I confirm the original (real human vocal) of the songs above has been released.",
  "T\xF4i cam k\u1EBFt l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh n\xE0y, v\xE0 ch\u1ECBu tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt v\u1EC1 th\xF4ng tin \u0111\xE3 khai.": "I declare that I am the owner or lawfully authorized for these derivative versions, and I am legally responsible for the information given.",
  "\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI": "Terms of use, Copyright policy and AI-assisted music release policy",
  "Vui l\xF2ng ki\u1EC3m tra l\u1EA1i:": "Please check:",
  "G\u1EEDi cho VIEENT": "Send to VIEENT",
  "Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi.": "Please enter the sender name.",
  "Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7.": "Please enter a valid contact email.",
  "Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i g\u1ED1c.": "Please enter the original title.",
  "Vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 c\u1EE7a b\xE0i g\u1ED1c.": "Please enter the original artist.",
  "Vui l\xF2ng nh\u1EADp m\xE3 DID ho\u1EB7c link (Spotify / YouTube\u2026) c\u1EE7a b\xE0i g\u1ED1c.": "Please enter the DID or a link (Spotify / YouTube\u2026) of the original.",
  "Vui l\xF2ng th\xEAm \xEDt nh\u1EA5t m\u1ED9t b\u1EA3n ph\xE1i sinh.": "Please add at least one derivative version.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp t\xEAn b\xE0i.": "Derivative version {0}: please enter the title.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng ch\u1ECDn phi\xEAn b\u1EA3n (Lofi, Remix\u2026).": "Derivative version {0}: please choose the version (Lofi, Remix\u2026).",
  "B\u1EA3n ph\xE1i sinh {0}: EP/Album c\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i (ho\u1EB7c x\xF3a danh s\xE1ch b\xE0i \u0111\u1EC3 g\u1EEDi nh\u01B0 Single).": "Derivative version {0}: an EP/Album needs at least 2 songs (or remove the song list to send it as a Single).",
  "B\u1EA3n ph\xE1i sinh {0}: b\xE0i s\u1ED1 {1} ch\u01B0a c\xF3 t\xEAn.": "Derivative version {0}: song {1} has no title.",
  'B\u1EA3n ph\xE1i sinh {0}: t\xEAn b\xE0i "{1}" b\u1ECB tr\xF9ng trong danh s\xE1ch b\xE0i.': 'Derivative version {0}: the song "{1}" appears twice in the song list.',
  "B\u1EA3n ph\xE1i sinh {0}: link audio c\u1EE7a b\xE0i {1} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.": "Derivative version {0}: the audio link of song {1} must start with http:// or https://.",
  "EP / Album \u2014 {0} b\xE0i": "EP / Album \u2014 {0} songs",
  "Single \u2014 1 b\xE0i": "Single \u2014 1 song",
  "M\u1ED7i b\xE0i c\xF3 t\xEAn ri\xEAng; file audio, credits c\u1EE7a t\u1EEBng b\xE0i l\xE0 t\xF9y ch\u1ECDn (t\xEAn s\u1EA3n ph\u1EA9m, t\xE1c quy\u1EC1n, artwork\u2026 d\xF9ng chung cho c\u1EA3 s\u1EA3n ph\u1EA9m).": "Each song has its own title; the audio file and credits of each song are optional (product name, rights, artwork\u2026 are shared by the whole product).",
  "S\u1EA3n ph\u1EA9m n\xE0y c\xF3 nhi\u1EC1u h\u01A1n m\u1ED9t b\xE0i (EP / Album)? B\u1EA5m th\xEAm b\xE0i.": "Does this product have more than one song (EP / Album)? Click Add song.",
  "X\xF3a b\xE0i n\xE0y": "Remove this song",
  "File audio c\u1EE7a b\xE0i n\xE0y": "Audio file of this song",
  "Link audio c\u1EE7a b\xE0i n\xE0y": "Audio link of this song",
  "(t\xF9y ch\u1ECDn)": "(optional)",
  "Credits c\u1EE7a b\xE0i (t\xF9y ch\u1ECDn)": "Song credits (optional)",
  "Th\xEAm b\xE0i": "Add song",
  "Sheet Songs: kh\xF4ng nh\u1EADn ra d\xF2ng ti\xEAu \u0111\u1EC1, b\u1ECF qua.": "Songs sheet: header row not recognised, skipped.",
  "EP/Album c\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i \u2014 ch\u1EC9 c\xF3 1 d\xF2ng trong sheet Songs, n\xEAn gi\u1EEF l\xE0 Single.": "An EP/Album needs at least 2 songs \u2014 only 1 row in the Songs sheet, so it stays a Single.",
  "Sheet Songs: kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m": "Songs sheet: product not found",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 tr\xECnh b\xE0y.": "Derivative version {0}: please enter the performing artist.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp link file audio (Drive\u2026).": "Derivative version {0}: please enter the audio file link (Drive\u2026).",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng ch\u1ECDn m\u1EE5c AI Tagging.": "Derivative version {0}: please answer AI Tagging.",
  "B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng t\xEDch \xEDt nh\u1EA5t m\u1ED9t ph\u1EA7n c\xF3 d\xF9ng AI.": "Derivative version {0}: please tick at least one part that used AI.",
  "B\u1EA3n ph\xE1i sinh {0}: VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.": "Derivative version {0}: VIEENT does not accept products made entirely with AI.",
  "Vui l\xF2ng x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.": "Please confirm the original (real human vocal) has been released.",
  "Vui l\xF2ng x\xE1c nh\u1EADn b\u1EA1n s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh.": "Please confirm you own or are lawfully authorized for the derivative versions.",
  "(\u0111i\u1EC1n m\u1ED9t l\u1EA7n, m\u1ED7i b\u1EA3n v\u1EABn s\u1EEDa ri\xEAng \u0111\u01B0\u1EE3c)": "(fill once; each version can still be edited)",
  "\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng": "screenshot of a message / email / contract",
  "M\u1ED7i l\u1EA7n b\u1EA5m s\u1EBD th\xEAm m\u1ED9t b\u1EA3n b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 c\xE1c th\xF4ng tin chung.": "Each click adds a version below, pre-filled with the song name and the shared details.",
  "Th\u1EDDi h\u1EA1n": "Term",
  "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y": "Performing artist",
  "T\xE1c quy\u1EC1n c\u1EE7a b\u1EA3n n\xE0y *": "Rights for this version *",
  "\u29C9 Gi\u1ED1ng b\u1EA3n tr\u01B0\u1EDBc": "\u29C9 Same as previous version",
  "\u29C9 Nh\xE2n b\u1EA3n": "\u29C9 Duplicate",
  "Artwork": "Artwork",
  "\u29C9 D\xF9ng c\xE2u tr\u1EA3 l\u1EDDi AI c\u1EE7a b\u1EA3n 1 cho t\u1EA5t c\u1EA3": "\u29C9 Use version 1's AI answers for all",
  "N\u1EC1n t\u1EA3ng": "Platforms",
  "\u29C9 \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n": "\u29C9 Apply to all versions",
  "B\u1EA5m \u0111\u1EC3 th\xEAm c\xE1c phi\xEAn b\u1EA3n b\u1EA1n mu\u1ED1n ph\xE1t h\xE0nh:": "Click to add the versions you want to release:",
  "S\u1EDF h\u1EEFu": "Owned",
  "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p c\u1EA3 3 quy\u1EC1n": "Licensed, all 3 rights",
  "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p": "Licensed",
  "T\u1EA1o th\xEAm m\u1ED9t b\u1EA3n gi\u1ED1ng b\u1EA3n n\xE0y (kh\xF4ng ch\xE9p file)": "Create another version like this one (files are not copied)",
  "S\u1EDF h\u1EEFu c\u1EA3 3 quy\u1EC1n": "Owns all 3 rights",
  "Tu\u1EF3 ch\u1EC9nh t\u1EEBng quy\u1EC1n": "Custom, per right",
  "Th\xF4ng tin chung cho m\u1ECDi b\u1EA3n": "Shared details for all versions",
  "B\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh: c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.": "Original already released: a Spotify link, or UPC / ISRC codes, are required.",
  "B\u1EA1n g\u1EEDi g\xEC? *": "What are you sending? *",
  "B\u1EA3n ph\xE1i sinh {0}: b\xE0i g\u1ED1c c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.": "Derivative version {0}: the original needs a Spotify link, or UPC / ISRC codes.",
  "B\u1EA3n ph\xE1i sinh {0}: m\xE3 ISRC ph\u1EA3i g\u1ED3m 12 k\xFD t\u1EF1.": "Derivative version {0}: the ISRC must be 12 characters.",
  "B\u1EA3n ph\xE1i sinh {0}: m\xE3 UPC ph\u1EA3i c\xF3 12\u201314 ch\u1EEF s\u1ED1.": "Derivative version {0}: the UPC must have 12\u201314 digits.",
  "Chuy\u1EC3n net \u2014 danh s\xE1ch b\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh": "Transfer \u2014 a list of originals already released",
  "Danh s\xE1ch b\xE0i g\u1ED1c & b\u1EA3n ph\xE1i sinh": "Originals & derivative versions",
  "Kho nh\u1EA1c \u2014 danh s\xE1ch b\xE0i g\u1ED1c ch\u01B0a ph\xE1t h\xE0nh": "Music stock \u2014 a list of originals not released yet",
  "Kh\xF4ng c\xF3 d\xF2ng n\xE0o c\xF3 tick phi\xEAn b\u1EA3n.": "No row has a version ticked.",
  "Label & th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi": "Label & sender details",
  "M\u1ED7i b\u1EA3n ph\xE1i sinh ghi r\xF5 b\xE0i g\u1ED1c c\u1EE7a n\xF3 (ch\u01B0a ph\xE1t h\xE0nh, kh\xF4ng c\u1EA7n link). Nhanh nh\u1EA5t: t\u1EA3i file Excel m\u1EABu, m\u1ED7i d\xF2ng m\u1ED9t b\xE0i g\u1ED1c, tick (x) c\xE1c phi\xEAn b\u1EA3n.": "Each derivative states its own original (not released yet, no link needed). Fastest: download the Excel template, one row per original, tick (x) the versions.",
  "M\u1ED7i b\u1EA3n ph\xE1i sinh ghi r\xF5 b\xE0i g\u1ED1c c\u1EE7a n\xF3 (\u0111\xE3 ph\xE1t h\xE0nh: link Spotify ho\u1EB7c UPC / ISRC). Nhanh nh\u1EA5t: t\u1EA3i file Excel m\u1EABu, m\u1ED7i d\xF2ng m\u1ED9t b\xE0i g\u1ED1c, tick (x) c\xE1c phi\xEAn b\u1EA3n.": "Each derivative states its own original (released: Spotify link or UPC / ISRC). Fastest: download the Excel template, one row per original, tick (x) the versions.",
  "M\u1ED7i d\xF2ng Excel l\xE0 M\u1ED8T B\xC0I G\u1ED0C; tick (x) c\xE1c phi\xEAn b\u1EA3n mu\u1ED1n ph\xE1t h\xE0nh, m\u1ED7i d\u1EA5u x t\u1EA1o m\u1ED9t b\u1EA3n ph\xE1i sinh. Nh\u1EADp xong b\u1EA1n v\u1EABn xem v\xE0 s\u1EEDa t\u1EEBng b\u1EA3n b\xEAn d\u01B0\u1EDBi.": "Each Excel row is ONE ORIGINAL; tick (x) the versions you want, each x creates one derivative version. You can still review and edit every version below.",
  "M\u1ED9t b\xE0i g\u1ED1c + c\xE1c b\u1EA3n ph\xE1i sinh": "One original + its derivative versions",
  "S\u1EEDa": "Edit",
  "T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn s\u1EBD \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc c\xE1c b\u1EA3n ph\xE1i sinh.": "I confirm the originals (real human vocals) of the songs above will be released before the derivative versions.",
  "b\xE0i g\u1ED1c": "originals",
  "b\u1EA3n \u0111\u1EA7u ti\xEAn.": "versions.",
  "ch\u01B0a tick phi\xEAn b\u1EA3n n\xE0o, b\u1ECF qua.": "no version ticked, skipped.",
  "\u2B07 M\u1EABu nhi\u1EC1u b\xE0i g\u1ED1c": "\u2B07 Template for many originals",
  "Form n\xE0y s\u1EBD \u0111\u01B0\u1EE3c th\xEAm v\xE0o l\xF4": "This form will be added to batch",
  "B\u1ECF": "Remove",
  "\u0110\xE3 g\u1EEDi form tr\u01B0\u1EDBc \u0111\xF3?": "Sent a form before?",
  "\u{1F4C2} Xem c\xE1c form \u0111\xE3 g\u1EEDi": "\u{1F4C2} See the forms I sent",
  "(d\xF9ng \u0111\xFAng Label v\xE0 email \u0111\xE3 d\xF9ng tr\u01B0\u1EDBc \u0111\xF3)": "(use the same Label and e-mail as before)",
  "Kh\xF4ng t\xECm th\u1EA5y form n\xE0o v\u1EDBi Label v\xE0 email n\xE0y.": "No form found for this Label and e-mail.",
  "b\u1EA3n": "versions",
  "\u1EA8n": "Hide",
  "Xem t\u1EEBng b\u1EA3n": "See each version",
  "\u2795 G\u1EEDi th\xEAm v\xE0o l\xF4 n\xE0y": "\u2795 Add to this batch",
  "Ho\u1EB7c t\u1EA3i l\xEAn file l\u1EDDi b\xE0i h\xE1t": "Or upload a lyrics file",
  "Word / PDF / v\u0103n b\u1EA3n \u2014 .docx, .pdf, .txt": "Word / PDF / text \u2014 .docx, .pdf, .txt",
  "\xD4 l\u1EDDi b\xE0i h\xE1t \u0111ang c\xF3 n\u1ED9i dung. Thay b\u1EB1ng link file v\u1EEBa t\u1EA3i l\xEAn?": "The lyrics box already has text. Replace it with the link to the uploaded file?",
  "Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh": "Post-release promotion",
  "G\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y": "Submit at least 04 days before the release date",
  "C\xF2n {0} ng\xE0y \u2014 \u0111\u1EE7 th\u1EDDi h\u1EA1n (t\u1ED1i thi\u1EC3u 04 ng\xE0y tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh).": "{0} days left \u2014 deadline met (at least 04 days before release).",
  "Ch\u1EC9 c\xF2n {0} ng\xE0y \u2014 d\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh c\u1EA7n g\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y.": "Only {0} days left \u2014 post-release promotion projects must be submitted at least 04 days before the release date.",
  "\u0110\u1ED9c quy\u1EC1n 2 n\u0103m": "Exclusive, 2 years",
  "\u0110\u1ED9c quy\u1EC1n 3 n\u0103m": "Exclusive, 3 years",
  "\u0110\u1ED9c quy\u1EC1n 5 n\u0103m": "Exclusive, 5 years",
  "\u0110\u1ED9c quy\u1EC1n V\u0129nh vi\u1EC5n": "Exclusive, perpetual",
  "VIEENT \u0111\u1EC1 xu\u1EA5t": "Let VIEENT propose",
  "\u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng": "Promotion support package proposal",
  'Ch\u1ECDn m\u1ED9t l\u1EF1a ch\u1ECDn. N\u1EBFu b\u1EA1n kh\xF4ng ch\u1ECDn, h\u1EC7 th\u1ED1ng m\u1EB7c \u0111\u1ECBnh l\xE0 "VIEENT \u0111\u1EC1 xu\u1EA5t".': `Choose one option. If you don't choose, it defaults to "Let VIEENT propose".`,
  "Kh\xF4ng b\u1EAFt bu\u1ED9c. N\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi sau v\xE0 c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT.": "Optional. If you don't have them yet, you can send now and update VIEENT later.",
  "C\xE1c ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 n\u1EBFu ch\u01B0a c\xF3, b\u1EA1n c\xF3 th\u1EC3 g\u1EEDi v\xE0 b\u1ED5 sung sau cho VIEENT. B\u1EA1n c\u1EA7n ch\u1ECDn \u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng \u1EDF cu\u1ED1i.": "The Promo assets / Content direction sections are optional \u2014 if you don't have them yet, send now and add them later. Please choose a Promotion support package at the end.",
  "B\u1EA1n ch\u01B0a \u0111i\u1EC1n m\u1EE5c n\xE0o \u1EDF ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung. N\u1EBFu g\u1EEDi b\xE2y gi\u1EDD, b\u1EA1n s\u1EBD c\u1EA7n g\u1EEDi c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT sau. V\u1EABn g\u1EEDi?": "You haven't filled anything in the Promo assets / Content direction section. If you send now, you will need to send VIEENT an update later. Send anyway?",
  "\u0110\u1EC0 XU\u1EA4T G\xD3I H\u1ED6 TR\u1EE2 TRUY\u1EC0N TH\xD4NG": "PROMOTION SUPPORT PACKAGE PROPOSAL",
  "G\xF3i \u0111\u1EC1 xu\u1EA5t": "Proposed package",
  'Vui l\xF2ng ch\u1ECDn m\u1ED9t \u0110\u1EC1 xu\u1EA5t g\xF3i h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng (ho\u1EB7c "VIEENT \u0111\u1EC1 xu\u1EA5t").': 'Please choose a Promotion support package proposal (or "Let VIEENT propose").',
  '\u2139\uFE0F Nh\u1EDB m\u1EDF quy\u1EC1n "Anyone with the link" \u0111\u1EC3 VIEENT sao ch\xE9p \u0111\u01B0\u1EE3c. N\u1EBFu ch\u01B0a m\u1EDF, VIEENT s\u1EBD li\xEAn h\u1EC7 l\u1EA1i \u2014 b\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.': `\u2139\uFE0F Please set sharing to "Anyone with the link" so VIEENT can copy the file. If it isn't, VIEENT will contact you \u2014 you can still submit.`,
  "\u2139\uFE0F Link ngo\xE0i Google Drive: VIEENT c\xF3 th\u1EC3 ph\u1EA3i t\u1EA3i tay. N\u1EBFu \u0111\u01B0\u1EE3c, h\xE3y d\xF9ng n\xFAt T\u1EA3i l\xEAn ho\u1EB7c link Google Drive (Anyone with the link). B\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.": "\u2139\uFE0F Links outside Google Drive may have to be downloaded by hand. If you can, use the Upload button or a Google Drive link (Anyone with the link). You can still submit."
};

// lib/i18n.js
var LANGS = ["vi", "bi", "en"];
var cur = "vi";
var pdfShort = false;
var subs = /* @__PURE__ */ new Set();
var KEY = "vieent-form-lang";
function getLang() {
  return cur;
}
function setLang(l, remember = true) {
  if (!LANGS.includes(l) || l === cur) return;
  cur = l;
  if (remember) {
    try {
      localStorage.setItem(KEY, l);
    } catch (e) {
    }
  }
  subs.forEach((f) => f());
}
var subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
var resetLang = () => {
  cur = "vi";
};
var fill = (s, args) => args.length ? String(s).replace(/\{(\d+)\}/g, (m, i) => args[i] == null ? "" : args[i]) : s;
function L(vi, ...args) {
  let en = EN[vi];
  let keepBi = false;
  if (Array.isArray(en)) {
    keepBi = en[1] === true;
    en = en[0];
  }
  if (cur === "vi" || en == null) return fill(vi, args);
  if (cur === "en") return fill(en, args);
  if (pdfShort && vi.length > 45) return fill(vi, args);
  return fill(keepBi ? vi : `${vi} / ${en}`, args);
}
function LE(vi, ...args) {
  const en = EN[vi];
  if (cur === "en" && en != null) return fill(Array.isArray(en) ? en[0] : en, args);
  return fill(vi, args);
}

// lib/ReleaseInfoPaste.js
import { jsx, jsxs } from "react/jsx-runtime";

// lib/Linkify.js
import React from "react";
import { Fragment, jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var RE = /https?:\/\/[^\s<>"']+/gi;
var TRAIL = /[.,;:!?)\]}»”’…]+$/;
function findLinks(text) {
  const s = String(text == null ? "" : text), out = [];
  for (const m of s.matchAll(RE)) {
    const url2 = m[0].replace(TRAIL, "");
    if (url2.length > 8) out.push({ url: url2, start: m.index, end: m.index + url2.length });
  }
  return out;
}
function LinkChips({ text }) {
  const links = findLinks(text);
  if (!links.length) return null;
  const seen = /* @__PURE__ */ new Set(), uniq = links.filter((l) => seen.has(l.url) ? false : (seen.add(l.url), true));
  return /* @__PURE__ */ jsxs2("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6, fontSize: 12.5 }, children: [
    /* @__PURE__ */ jsxs2("span", { style: { color: "#17652f", fontWeight: 700 }, children: [
      "\u{1F517} ",
      L("Link ph\xE1t hi\u1EC7n"),
      " (",
      uniq.length,
      "):"
    ] }),
    uniq.slice(0, 8).map((l) => /* @__PURE__ */ jsx2("a", { href: l.url, target: "_blank", rel: "noreferrer noopener", title: l.url, style: { maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: "1px solid #bfe3cb", background: "#effaf2", color: "#17652f", borderRadius: 999, padding: "2px 10px", textDecoration: "none", display: "inline-block" }, children: l.url.replace(/^https?:\/\//i, "") }, l.url)),
    uniq.length > 8 && /* @__PURE__ */ jsxs2("span", { style: { color: "#777" }, children: [
      "+",
      uniq.length - 8
    ] })
  ] });
}

// lib/ReleaseInfoSections.js
import { useState as useState2, useRef, useEffect } from "react";

// lib/driveResumable.js
var CH = 8 * 1024 * 1024;
var MAX_FAILS = 8;
var sleep = (ms, signal) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  if (signal) signal.addEventListener("abort", () => {
    clearTimeout(t);
    rej(Object.assign(new Error("\u0110\xE3 hu\u1EF7"), { name: "AbortError" }));
  }, { once: true });
});
var waitOnline = (signal) => new Promise((res, rej) => {
  if (typeof navigator === "undefined" || navigator.onLine !== false) return res();
  const on = () => {
    window.removeEventListener("online", on);
    res();
  };
  window.addEventListener("online", on);
  if (signal) signal.addEventListener("abort", () => {
    window.removeEventListener("online", on);
    rej(Object.assign(new Error("\u0110\xE3 hu\u1EF7"), { name: "AbortError" }));
  }, { once: true });
});
var rangeEnd = (res) => {
  const m = String(res.headers.get("Range") || "").match(/bytes=0-(\d+)/);
  return m ? Number(m[1]) : null;
};
var jsonId = async (res) => {
  try {
    return (await res.json()).id || null;
  } catch {
    return null;
  }
};
async function sessionStatus(uploadUrl, size, signal) {
  try {
    const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Range": `bytes */${size}` }, signal });
    if (res.status === 200 || res.status === 201) return { done: true, id: await jsonId(res) };
    if (res.status === 308) {
      const e = rangeEnd(res);
      return { done: false, next: e == null ? 0 : e + 1, known: true };
    }
    if (res.status === 404 || res.status === 410) return { expired: true };
    return null;
  } catch (e) {
    if (e.name === "AbortError") throw e;
    return null;
  }
}
async function cancelSession(uploadUrl) {
  try {
    await fetch(uploadUrl, { method: "DELETE", keepalive: true });
  } catch {
  }
}
async function resumableUpload({ file, uploadUrl, startAt = 0, signal, onProgress }) {
  const size = file.size;
  let start = startAt, id = null, fails = 0, firstTry = startAt === 0;
  const fail = (code, msg, extra = {}) => Object.assign(new Error(msg), { code, ...extra });
  while (start < size) {
    if (signal?.aborted) throw Object.assign(new Error("\u0110\xE3 hu\u1EF7"), { name: "AbortError" });
    const end = Math.min(start + CH, size);
    try {
      const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Range": `bytes ${start}-${end - 1}/${size}` }, body: file.slice(start, end), signal });
      if (res.status === 200 || res.status === 201) {
        id = await jsonId(res);
        start = size;
        fails = 0;
      } else if (res.status === 308) {
        const e = rangeEnd(res);
        const next = e == null ? end : e + 1;
        if (next > start) fails = 0;
        start = Math.min(next, size);
      } else if (res.status === 404 || res.status === 410) throw fail("expired", "Phi\xEAn t\u1EA3i l\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n.");
      else throw fail("failed", `Google tr\u1EA3 l\u1ED7i HTTP ${res.status}`);
      firstTry = false;
      onProgress?.(Math.min(1, start / size));
    } catch (err) {
      if (err.name === "AbortError" || err.code === "expired") throw err;
      fails += 1;
      if (fails >= MAX_FAILS) throw fail(firstTry && err instanceof TypeError ? "cors" : "failed", err.message || "M\u1EA5t k\u1EBFt n\u1ED1i", { maybeDone: size - start <= CH });
      await waitOnline(signal);
      await sleep(Math.min(1e3 * 2 ** (fails - 1), 15e3), signal);
      const st = await sessionStatus(uploadUrl, size, signal);
      if (st?.expired) throw fail("expired", "Phi\xEAn t\u1EA3i l\xEAn \u0111\xE3 h\u1EBFt h\u1EA1n.");
      if (st?.done) {
        id = st.id;
        start = size;
        onProgress?.(1);
      } else if (st && st.next != null) {
        start = Math.min(st.next, size);
        onProgress?.(start / size);
      } else if (firstTry && fails >= 3 && err instanceof TypeError) throw fail("cors", "Tr\xECnh duy\u1EC7t kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive.");
    }
  }
  return { id };
}

// lib/ReleaseInfoSections.js
import { Fragment as Fragment2, jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var OR = "#f26a0f";
var OR_DK = "#c2410c";
var BORDER = "#f5d9c3";
var card = { background: "#fff", border: "1px solid #ececec", borderRadius: 24, padding: "22px 22px 24px", marginBottom: 18 };
var inp = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #ddd", borderRadius: 10, fontSize: 15, background: "#fff", color: "#111", fontFamily: "inherit" };
var lab = { display: "block", fontWeight: 700, fontSize: 14, margin: "14px 0 5px", color: "#222" };
var hintS = { fontWeight: 400, color: "#777", fontSize: 12.5 };
function Field({ label, hint, children }) {
  return /* @__PURE__ */ jsxs3("div", { children: [
    /* @__PURE__ */ jsxs3("label", { style: lab, children: [
      label,
      " ",
      hint && /* @__PURE__ */ jsx3("span", { style: hintS, children: hint })
    ] }),
    children
  ] });
}
var dlBtn = { display: "block", padding: "12px 14px", borderRadius: 12, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, textDecoration: "none", fontSize: 15 };
var mb = (n) => (n / 1048576).toFixed(1) + " MB";
var post = async (path, body) => {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ? LE(j.error) : `HTTP ${r.status}`);
  return j;
};
var gate = { n: 0, q: [] };
var acquire = () => new Promise((res) => {
  const go = () => {
    gate.n++;
    res();
  };
  if (gate.n < 2) go();
  else gate.q.push(go);
});
var release = () => {
  gate.n--;
  const nx = gate.q.shift();
  if (nx) nx();
};
var SESS_DAYS = 6;
var sessKey = (who, field, f) => `ri-up:${who}:${field}:${f.name}:${f.size}:${f.lastModified}`;
var lsGet = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || "null");
    return v && Date.now() - v.at < SESS_DAYS * 864e5 ? v : null;
  } catch {
    return null;
  }
};
var lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
  }
};
var lsDel = (k) => {
  try {
    localStorage.removeItem(k);
  } catch {
  }
};
function FileSlot({ token, inboxKey, field, label, hint, value, onChange, inlineExtra = null, accept = "", noLink = false, domId = "" }) {
  const [busy, setBusy] = useState2(false);
  const [pct, setPct] = useState2(0);
  const [note, setNote] = useState2("");
  const [info, setInfo] = useState2("");
  const isArt = field === "files.artwork";
  const [thumb, setThumb] = useState2("");
  const [thumbBad, setThumbBad] = useState2(false);
  useEffect(() => () => {
    if (thumb) URL.revokeObjectURL(thumb);
  }, [thumb]);
  useEffect(() => {
    setThumbBad(false);
  }, [value]);
  const remoteThumb = isArt && !thumb && token && /^https?:\/\/(drive|docs)\.google\.com\//i.test(String(value || "")) && !thumbBad ? `/api/release-info/thumb?token=${encodeURIComponent(token)}&v=${encodeURIComponent(String(value).slice(-40))}` : "";
  const shown = thumb || remoteThumb;
  const ctl = useRef(null);
  useEffect(() => {
    if (!busy) return;
    const warn2 = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn2);
    return () => window.removeEventListener("beforeunload", warn2);
  }, [busy]);
  useEffect(() => () => {
    ctl.current?.abort();
  }, []);
  function cancel() {
    ctl.current?.abort();
  }
  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    const ac = new AbortController();
    ctl.current = ac;
    setBusy(true);
    setPct(0);
    setNote("");
    setInfo(L("\u0110ang ch\u1EDD t\u1EDBi l\u01B0\u1EE3t\u2026"));
    const api = token ? "/api/release-info/upload" : "/api/release-info/inbox";
    const who = token ? { token } : { inboxKey };
    if (isArt && /^image\//.test(file.type || "") && file.size < 60 * 1048576) setThumb(URL.createObjectURL(file));
    else if (isArt) setThumb("");
    const key = sessKey(token ? token.slice(-24) : inboxKey, field, file);
    let held = false, sess = null;
    try {
      await acquire();
      held = true;
      if (ac.signal.aborted) throw Object.assign(new Error(L("\u0110\xE3 hu\u1EF7")), { name: "AbortError" });
      let startAt = 0, fileId = null, done = false;
      sess = lsGet(key);
      if (sess) {
        const st = await sessionStatus(sess.uploadUrl, file.size, ac.signal);
        if (st?.done) {
          fileId = st.id;
          done = true;
        } else if (st && !st.expired && st.next != null) startAt = st.next;
        else if (!st || st.expired) {
          if (st?.expired) {
            sess = null;
            lsDel(key);
          } else startAt = 0;
        }
      }
      if (!sess) {
        const init = await post(api, { ...who, action: "init", field, filename: file.name, mimeType: file.type || "application/octet-stream", size: file.size });
        sess = { uploadUrl: init.uploadUrl, name: init.name, at: Date.now() };
        lsSet(key, sess);
        startAt = 0;
      }
      const onProgress = (r) => {
        setPct(Math.round(r * 100));
        setInfo(`${mb(r * file.size)} / ${mb(file.size)}`);
      };
      if (startAt > 0) {
        setNote(L("Ti\u1EBFp t\u1EE5c t\u1EEB {0}\u2026", mb(startAt)));
        onProgress(startAt / file.size);
      }
      if (!done) {
        try {
          const r = await resumableUpload({ file, uploadUrl: sess.uploadUrl, startAt, signal: ac.signal, onProgress });
          fileId = r.id;
        } catch (err) {
          if (err.code === "expired") {
            lsDel(key);
            const init = await post(api, { ...who, action: "init", field, filename: file.name, mimeType: file.type || "application/octet-stream", size: file.size });
            sess = { uploadUrl: init.uploadUrl, name: init.name, at: Date.now() };
            lsSet(key, sess);
            const r = await resumableUpload({ file, uploadUrl: sess.uploadUrl, startAt: 0, signal: ac.signal, onProgress });
            fileId = r.id;
          } else if (err.maybeDone) {
            fileId = null;
          } else throw err;
        }
      }
      setInfo(L("\u0110ang x\xE1c nh\u1EADn\u2026"));
      const fin = await post(api, { ...who, action: "finalize", field, name: sess.name, size: file.size, fileId });
      lsDel(key);
      onChange(fin.file.url);
      setNote(L("\u2713 \u0110\xE3 t\u1EA3i l\xEAn: {0} ({1})", file.name, mb(file.size)));
    } catch (err) {
      if (err.name === "AbortError") {
        if (sess?.uploadUrl) cancelSession(sess.uploadUrl);
        lsDel(key);
        setNote(L("\u0110\xE3 hu\u1EF7 t\u1EA3i l\xEAn."));
      } else if (err.code === "cors") {
        setNote(L("\u26A0\uFE0F Tr\xECnh duy\u1EC7t/m\u1EA1ng n\xE0y kh\xF4ng g\u1EEDi tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c l\xEAn Drive. H\xE3y th\u1EED m\u1EA1ng kh\xE1c ho\u1EB7c d\xE1n link (Drive/WeTransfer) v\xE0o \xF4 b\xEAn tr\xEAn."));
      } else {
        setNote("\u26A0\uFE0F " + (err.message || L("Kh\xF4ng t\u1EA3i l\xEAn \u0111\u01B0\u1EE3c")) + L(" \u2014 b\u1EA5m T\u1EA3i l\xEAn v\xE0 ch\u1ECDn l\u1EA1i \u0110\xDANG file n\xE0y \u0111\u1EC3 ti\u1EBFp t\u1EE5c t\u1EEB ch\u1ED7 \u0111\xE3 g\u1EEDi, ho\u1EB7c d\xE1n link thay th\u1EBF."));
      }
    }
    if (held) release();
    setBusy(false);
    setInfo("");
  }
  return /* @__PURE__ */ jsxs3(Field, { label, hint: hint ? `(${hint})` : "", children: [
    /* @__PURE__ */ jsxs3("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
      !noLink && /* @__PURE__ */ jsxs3("div", { className: "fs-wrap", style: { position: "relative", flex: "1 1 220px", display: "flex", flexDirection: "column", minWidth: 0 }, children: [
        inlineExtra && /* @__PURE__ */ jsx3("style", { children: `@media (max-width: 560px) { .fs-sw { position: static !important; transform: none !important; align-self: flex-start; margin: 0 0 6px !important; } .fs-wrap .fs-in { padding-right: 12px !important; } }` }),
        inlineExtra && /* @__PURE__ */ jsx3("div", { className: "fs-sw", style: { position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", zIndex: 1 }, children: inlineExtra }),
        /* @__PURE__ */ jsx3("input", { id: domId || "fld-" + field, className: "fs-in", style: { ...inp, width: "100%", paddingRight: inlineExtra ? 142 : 12 }, placeholder: L("Th\xEAm link ho\u1EB7c b\u1EA5m T\u1EA3i l\xEAn / Add a link or press Upload"), value: value || "", onChange: (e) => onChange(e.target.value) })
      ] }),
      (token || inboxKey) && (busy ? /* @__PURE__ */ jsxs3("button", { type: "button", onClick: cancel, style: { flex: "0 0 auto", padding: "11px 14px", borderRadius: 10, border: "1px solid #c33", color: "#a01818", fontWeight: 800, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", background: "#fff" }, children: [
        L("\u2715 Hu\u1EF7 ("),
        pct,
        "%)"
      ] }) : /* @__PURE__ */ jsxs3("label", { style: { flex: "0 0 auto", padding: "11px 14px", borderRadius: 10, border: `1px solid ${OR}`, color: OR_DK, fontWeight: 800, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap", background: "#fff" }, children: [
        L("\u2B06 T\u1EA3i l\xEAn"),
        /* @__PURE__ */ jsx3("input", { type: "file", accept: accept || void 0, style: { display: "none" }, onChange: pick })
      ] }))
    ] }),
    isArt && shown && /* @__PURE__ */ jsx3("img", { src: shown, alt: "Artwork", onError: () => {
      if (!thumb) setThumbBad(true);
    }, style: { display: "block", width: 120, height: 120, objectFit: "cover", borderRadius: 14, border: "1px solid #ddd", marginTop: 8, background: "#f4f4f4" } }),
    busy && /* @__PURE__ */ jsx3("div", { style: { height: 6, background: "#eee", borderRadius: 3, marginTop: 6 }, children: /* @__PURE__ */ jsx3("div", { style: { width: pct + "%", height: 6, background: OR, borderRadius: 3 } }) }),
    busy && /* @__PURE__ */ jsxs3("div", { style: { ...hintS, marginTop: 4 }, children: [
      info,
      " ",
      L("\xB7 \u0110\u1EEBng \u0111\xF3ng trang cho t\u1EDBi khi xong. M\u1EA5t m\u1EA1ng th\xEC t\u1EF1 th\u1EED l\u1EA1i.")
    ] }),
    note && /* @__PURE__ */ jsx3("div", { style: { ...hintS, marginTop: 4, color: note.startsWith("\u26A0\uFE0F") ? "#a01818" : "#17652f" }, children: note }),
    /^(files|promo|design)\./.test(field) && /^https?:\/\/\S+$/i.test(String(value || "").trim()) && !note.startsWith("\u2713") && !busy && (/^https?:\/\/(drive|docs)\.google\.com\//i.test(String(value).trim()) ? /* @__PURE__ */ jsx3("div", { style: { ...hintS, marginTop: 4 }, children: L('\u2139\uFE0F Nh\u1EDB m\u1EDF quy\u1EC1n "Anyone with the link" \u0111\u1EC3 VIEENT sao ch\xE9p \u0111\u01B0\u1EE3c. N\u1EBFu ch\u01B0a m\u1EDF, VIEENT s\u1EBD li\xEAn h\u1EC7 l\u1EA1i \u2014 b\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.') }) : /* @__PURE__ */ jsx3("div", { style: { ...hintS, marginTop: 4 }, children: L("\u2139\uFE0F Link ngo\xE0i Google Drive: VIEENT c\xF3 th\u1EC3 ph\u1EA3i t\u1EA3i tay. N\u1EBFu \u0111\u01B0\u1EE3c, h\xE3y d\xF9ng n\xFAt T\u1EA3i l\xEAn ho\u1EB7c link Google Drive (Anyone with the link). B\u1EA1n v\u1EABn g\u1EEDi b\xECnh th\u01B0\u1EDDng.") }))
  ] });
}
var LYRICS_ACCEPT = ".docx,.doc,.pdf,.txt,.rtf,.odt,.md";
function AiTaggingBlock({ f, setF, onReenter, onPolicy }) {
  const t = f.ai_tagging || { level: "", parts: { song: false, beat: false, vocal: false }, events: [] };
  const parts = t.parts || {};
  const isAll = t.level === "all" || t.level === "some" && parts.song && parts.beat && parts.vocal;
  const put = (patch, ev) => setF((o) => {
    const cur2 = o.ai_tagging || { level: "", parts: { song: false, beat: false, vocal: false }, events: [] };
    const evs = [...cur2.events || [], ...ev ? [{ ev, at: (/* @__PURE__ */ new Date()).toISOString() }] : []].slice(-30);
    return { ...o, ai_tagging: { ...cur2, ...patch, events: evs } };
  });
  const opt2 = (value, text) => /* @__PURE__ */ jsxs3("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 12px", border: `1px solid ${t.level === value ? OR : "#e5e5e5"}`, background: t.level === value ? "#fff7f0" : "#fff", borderRadius: 10, cursor: "pointer", marginTop: 8 }, children: [
    /* @__PURE__ */ jsx3("input", { type: "radio", name: "ai-tag-level", checked: t.level === value, onChange: () => put({ level: value }, "choose_" + value), style: { width: 20, height: 20, marginTop: 1, accentColor: OR, flexShrink: 0 } }),
    /* @__PURE__ */ jsx3("span", { style: { fontSize: 14.5, lineHeight: 1.4 }, children: text })
  ] });
  const sub = (key, text, who) => /* @__PURE__ */ jsxs3("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", cursor: "pointer" }, children: [
    /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: !!parts[key], onChange: (e) => put({ parts: { ...parts, [key]: e.target.checked } }, e.target.checked ? "tick_" + key : null), style: { width: 20, height: 20, marginTop: 1, accentColor: OR, flexShrink: 0 } }),
    /* @__PURE__ */ jsxs3("span", { style: { fontSize: 14, lineHeight: 1.4 }, children: [
      text,
      /* @__PURE__ */ jsx3("span", { style: { display: "block", color: "#777", fontSize: 12.5 }, children: who })
    ] })
  ] }, key);
  return /* @__PURE__ */ jsxs3("div", { id: "e-ai-tag", style: { marginTop: 14, borderRadius: 10 }, children: [
    /* @__PURE__ */ jsxs3("label", { style: { fontWeight: 700, fontSize: 14 }, children: [
      "AI Tagging ",
      /* @__PURE__ */ jsx3("span", { style: { color: "#d12a1c" }, children: "*" })
    ] }),
    /* @__PURE__ */ jsx3("p", { style: { margin: "4px 0 0", fontSize: 13, color: "#555", lineHeight: 1.45 }, children: L("Cho bi\u1EBFt AI c\xF3 \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\xE1ng k\u1EC3 trong s\u1EA3n ph\u1EA9m n\xE0y hay kh\xF4ng. C\xE1c c\u1EDD n\xE0y \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi c\xE1c DSP g\u1EAFn nh\xE3n n\u1ED9i dung AI \u1EDF c\u1EA5p s\u1EA3n ph\u1EA9m.") }),
    opt2("none", L("Kh\xF4ng s\u1EED d\u1EE5ng AI \u0111\u1EC3 t\u1EA1o ra s\u1EA3n ph\u1EA9m n\xE0y")),
    opt2("some", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ED9t s\u1ED1 ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y")),
    t.level === "some" && !isAll && /* @__PURE__ */ jsxs3("div", { style: { margin: "4px 0 0 30px", borderLeft: `3px solid ${BORDER}`, paddingLeft: 8 }, children: [
      sub("song", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 s\xE1ng t\xE1c b\xE0i h\xE1t (l\u1EDDi v\xE0 nh\u1EA1c)"), L("Li\xEAn quan: Nh\u1EA1c s\u0129 (Composer) + T\xE1c gi\u1EA3 l\u1EDDi (Lyricist)")),
      sub("beat", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o beat c\u1EE7a b\u1EA3n thu (audio)"), L("Li\xEAn quan: Producer + Mixer")),
      sub("vocal", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o vocal c\u1EE7a b\u1EA3n thu (audio)"), L("Li\xEAn quan: Ngh\u1EC7 s\u0129 ch\xEDnh + Featuring"))
    ] }),
    opt2("all", L("AI \u0111\u01B0\u1EE3c s\u1EED d\u1EE5ng \u0111\u1EC3 t\u1EA1o ra m\u1ECDi ph\u1EA7n c\u1EE7a s\u1EA3n ph\u1EA9m n\xE0y")),
    isAll && /* @__PURE__ */ jsxs3("div", { role: "alert", style: { marginTop: 10, padding: "12px 14px", border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12 }, children: [
      /* @__PURE__ */ jsxs3("b", { style: { color: "#b3261e", fontSize: 14.5 }, children: [
        "\u26A0\uFE0F ",
        L("VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n (100%) b\u1EB1ng AI.")
      ] }),
      /* @__PURE__ */ jsx3("p", { style: { margin: "6px 0 10px", fontSize: 14, lineHeight: 1.45 }, children: L("B\u1EA1n c\xF3 mu\u1ED1n t\u1EA1o s\u1EA3n ph\u1EA9m c\xF3 vocal ng\u01B0\u1EDDi th\u1EADt, ho\u1EB7c l\xE0m l\u1EA1i beat th\u1EE7 c\xF4ng kh\xF4ng?") }),
      /* @__PURE__ */ jsxs3("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx3("button", { type: "button", onClick: () => {
          put({ level: "", parts: { song: false, beat: false, vocal: false } }, "reenter_human");
          if (onReenter) onReenter();
        }, style: { padding: "10px 14px", borderRadius: 10, border: "none", background: OR, color: "#fff", fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }, children: L("C\xF3, t\xF4i s\u1EBD nh\u1EADp l\u1EA1i th\xF4ng tin") }),
        /* @__PURE__ */ jsx3("button", { type: "button", onClick: () => {
          put({ level: "", parts: { song: false, beat: false, vocal: false } }, "decline_human");
          if (onPolicy) onPolicy();
        }, style: { padding: "10px 14px", borderRadius: 10, border: "1px solid #ccc", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }, children: L("Kh\xF4ng") })
      ] })
    ] })
  ] });
}

// lib/PhaiSinhPickers.js
import { useEffect as useEffect2, useRef as useRef2, useState as useState3 } from "react";
import { jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
var ROLE_OWNER = "Label owner";
var ROLE_TEAM = "Label team";
var opt = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: `1px solid ${on ? OR : "#ddd"}`, background: on ? "rgba(242,106,15,.08)" : "#fff", borderRadius: 10, cursor: "pointer", fontWeight: 600, fontSize: 14, marginBottom: 6 });
function RolePicker({ value, onChange }) {
  const [other, setOther] = useState3(false);
  const kind = value === ROLE_OWNER ? "owner" : value === ROLE_TEAM ? "team" : other || value ? "other" : "";
  const row = (k, label, sub, v) => /* @__PURE__ */ jsxs4("label", { style: opt(kind === k), children: [
    /* @__PURE__ */ jsx4("input", { type: "radio", name: "ps-role", checked: kind === k, onChange: () => {
      setOther(k === "other");
      onChange(v);
    }, style: { width: 18, height: 18, accentColor: OR, flex: "none" } }),
    /* @__PURE__ */ jsxs4("span", { children: [
      label,
      sub && /* @__PURE__ */ jsx4("span", { style: { ...hintS, display: "block" }, children: sub })
    ] })
  ] }, k);
  return /* @__PURE__ */ jsxs4(Field, { label: L("Vai tr\xF2 c\u1EE7a b\u1EA1n *"), children: [
    row("owner", "Label owner", L("Ch\u1EE7 s\u1EDF h\u1EEFu label"), ROLE_OWNER),
    row("team", "Label team", L("\u0110\u1ED9i ng\u0169 \u0111\u1EA1i di\u1EC7n label"), ROLE_TEAM),
    row("other", L("Kh\xE1c"), "", kind === "other" && value !== ROLE_OWNER && value !== ROLE_TEAM ? value : ""),
    kind === "other" && /* @__PURE__ */ jsx4("input", { style: inp, value: value === ROLE_OWNER || value === ROLE_TEAM ? "" : value, maxLength: 120, placeholder: L("Ghi r\xF5 vai tr\xF2 c\u1EE7a b\u1EA1n"), onChange: (e) => onChange(e.target.value) })
  ] });
}
function LabelField({ value, onChange, matched, onMatched }) {
  const seq = useRef2(0);
  useEffect2(() => {
    const q = String(value || "").trim();
    const my = ++seq.current;
    if (q.length < 2) {
      onMatched(false);
      return void 0;
    }
    const t = setTimeout(async () => {
      try {
        const b = await fetch("/api/phai-sinh-form/catalog?match=1&label=" + encodeURIComponent(q), { cache: "no-store" }).then((r) => r.ok ? r.json() : {}).catch(() => ({}));
        if (my === seq.current) onMatched(!!b.matched);
      } catch (e) {
      }
    }, 300);
    return () => clearTimeout(t);
  }, [value]);
  return /* @__PURE__ */ jsxs4(Field, { label: L("Label / H\xE3ng \u0111\u0129a *"), children: [
    /* @__PURE__ */ jsx4("input", { style: inp, value, maxLength: 120, onChange: (e) => onChange(e.target.value), autoComplete: "off" }),
    matched ? /* @__PURE__ */ jsxs4("div", { style: { ...hintS, color: "#17652f", marginTop: 4 }, children: [
      "\u2713 ",
      L("Label n\xE0y c\xF3 trong h\u1EC7 th\u1ED1ng VIEENT \u2014 b\u1EA1n c\xF3 th\u1EC3 ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB danh s\xE1ch b\xEAn d\u01B0\u1EDBi.")
    ] }) : String(value || "").trim().length >= 2 && /* @__PURE__ */ jsx4("div", { style: { ...hintS, marginTop: 4 }, children: L("Ch\u01B0a th\u1EA5y label n\xE0y trong h\u1EC7 th\u1ED1ng \u2014 b\u1EA1n v\u1EABn \u0111i\u1EC1n th\xF4ng tin b\xE0i g\u1ED1c b\u1EB1ng tay \u0111\u01B0\u1EE3c.") })
  ] });
}
function OriginalPicker({ label, onPick }) {
  const [q, setQ] = useState3("");
  const [items, setItems] = useState3(null);
  const [busy, setBusy] = useState3(false);
  useEffect2(() => {
    let dead = false;
    setBusy(true);
    const t = setTimeout(() => {
      fetch(`/api/phai-sinh-form/catalog?label=${encodeURIComponent(label)}&q=${encodeURIComponent(q.trim())}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : {}).then((j) => {
        if (!dead) setItems(Array.isArray(j.items) ? j.items : []);
      }).catch(() => {
        if (!dead) setItems([]);
      }).finally(() => {
        if (!dead) setBusy(false);
      });
    }, q ? 300 : 0);
    return () => {
      dead = true;
      clearTimeout(t);
    };
  }, [label, q]);
  return /* @__PURE__ */ jsxs4("div", { style: { border: `1px dashed ${OR}`, borderRadius: 12, padding: 10, margin: "8px 0 12px", background: "#fffaf5" }, children: [
    /* @__PURE__ */ jsxs4("div", { style: { fontWeight: 800, fontSize: 14, color: OR_DK }, children: [
      "\u{1F50E} ",
      L("Ch\u1ECDn b\xE0i g\u1ED1c t\u1EEB c\xE1c b\xE0i \u0111\xE3 ph\xE1t h\xE0nh c\u1EE7a label")
    ] }),
    /* @__PURE__ */ jsx4("input", { style: { ...inp, margin: "8px 0" }, value: q, maxLength: 60, placeholder: L("T\xECm theo t\xEAn b\xE0i, ngh\u1EC7 s\u0129 ho\u1EB7c m\xE3 DID\u2026"), onChange: (e) => setQ(e.target.value) }),
    items === null || busy ? /* @__PURE__ */ jsx4("div", { style: hintS, children: L("\u0110ang t\xECm\u2026") }) : items.length === 0 ? /* @__PURE__ */ jsx4("div", { style: hintS, children: L("Kh\xF4ng th\u1EA5y b\xE0i n\xE0o. B\u1EA1n c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.") }) : /* @__PURE__ */ jsx4("div", { style: { maxHeight: 220, overflowY: "auto" }, children: items.map((it, i) => /* @__PURE__ */ jsxs4("button", { type: "button", onClick: () => onPick(it), style: { display: "block", width: "100%", textAlign: "left", padding: "8px 10px", border: "1px solid #eee", borderRadius: 8, background: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 14, marginBottom: 6 }, children: [
      /* @__PURE__ */ jsx4("b", { children: it.title }),
      " \u2014 ",
      it.artist,
      /* @__PURE__ */ jsxs4("span", { style: { ...hintS, display: "block" }, children: [
        it.did ? `DID ${it.did} \xB7 ` : "",
        it.release_date ? it.release_date.split("-").reverse().join("/") : ""
      ] })
    ] }, i)) })
  ] });
}

// lib/PhaiSinhFormPage.js
import { useEffect as useEffect5, useRef as useRef4, useState as useState10 } from "react";

// lib/ReleaseIntroStep.js
import { useEffect as useEffect3, useState as useState4 } from "react";
import { Fragment as Fragment3, jsx as jsx5, jsxs as jsxs5 } from "react/jsx-runtime";
var sec = { margin: "0 0 16px" };
var warn = { display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 12px", background: "#fffdf3", border: "1px solid #f1e3a6", borderRadius: 12, margin: "10px 0" };
var dot = (c) => /* @__PURE__ */ jsx5("span", { style: { color: c, fontSize: 13, lineHeight: "22px", flex: "none" }, children: "\u25CF" });
var PROJECTS = [
  { get name() {
    return L("D\u1EF1 \xE1n Pitching & H\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng");
  }, get min() {
    return L("Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 14 ng\xE0y");
  }, get why() {
    return L("D\xE0nh cho c\xE1c d\u1EF1 \xE1n mu\u1ED1n Pitching Playlist/Banner tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng v\xE0 nh\u1EADn h\u1ED7 tr\u1EE3 \u0111\u1ED3ng h\xE0nh truy\u1EC1n th\xF4ng t\u1EEB VIEENT.");
  } },
  { get name() {
    return L("D\u1EF1 \xE1n ch\u1EC9 Ph\xE1t h\xE0nh/Ph\xE2n ph\u1ED1i (Kh\xF4ng Pitching)");
  }, get min() {
    return L("Tr\u01B0\u1EDBc t\u1ED1i thi\u1EC3u 04 ng\xE0y l\xE0m vi\u1EC7c");
  }, get why() {
    return L("Ph\xE1t h\xE0nh chu\u1EA9n quy tr\xECnh, k\u1EF9 thu\u1EADt v\xE0 \u0111\u1EA3m b\u1EA3o \u0111\xFAng ng\xE0y ph\xE1t h\xE0nh.");
  } },
  { get name() {
    return L("D\u1EF1 \xE1n Truy\u1EC1n th\xF4ng sau ph\xE1t h\xE0nh");
  }, get min() {
    return L("G\u1EEDi tr\u01B0\u1EDBc ng\xE0y ph\xE1t h\xE0nh t\u1ED1i thi\u1EC3u 04 ng\xE0y");
  }, get why() {
    return L("D\xE0nh cho d\u1EF1 \xE1n c\u1EA7n VIEENT h\u1ED7 tr\u1EE3 truy\u1EC1n th\xF4ng sau khi s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh (kh\xF4ng Pitching tr\u01B0\u1EDBc ph\xE1t h\xE0nh).");
  } },
  { get name() {
    return L("D\u1EF1 \xE1n G\u1EA5p (Ph\xE1t h\xE0nh trong 24 - 48h)");
  }, get min() {
    return L("T\xF9y theo t\u1EEBng n\u1EC1n t\u1EA3ng");
  }, get why() {
    return L("\u2022 TikTok: T\u1ED1i thi\u1EC3u 24h.\n\u2022 Zing MP3: T\u1ED1i thi\u1EC3u 48h (ch\u1EC9 nh\u1EADn t\u1EEB Th\u1EE9 2 \u2013 Th\u1EE9 5).\n\u2022 Meta (Facebook/Instagram): T\u1ED1i thi\u1EC3u 04 ng\xE0y.");
  } }
];
function AiPolicyBody() {
  const items = [
    [L("1. Kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI"), L("Kh\xF4ng ti\u1EBFp nh\u1EADn c\xE1c s\u1EA3n ph\u1EA9m m\xE0 c\u1EA3 beat v\xE0 vocal \u0111\u1EC1u \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.")],
    [L("2. B\u1EAFt bu\u1ED9c c\xF3 b\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt"), L("M\u1ED7i t\xE1c ph\u1EA9m ph\u1EA3i c\xF3 m\u1ED9t b\u1EA3n g\u1ED1c do ca s\u0129 th\u1EADt th\u1EC3 hi\u1EC7n. B\u1EA3n g\u1ED1c n\xE0y \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh c\xF3 s\u1EED d\u1EE5ng AI.")],
    [L("3. Beat ph\u1EA3i c\xF3 s\u1EF1 s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi"), L("Beat ph\u1EA3i \u0111\u01B0\u1EE3c ch\u1EC9nh s\u1EEDa ho\u1EB7c s\u1EA3n xu\u1EA5t l\u1EA1i, th\u1EC3 hi\u1EC7n r\xF5 s\u1EF1 can thi\u1EC7p s\xE1ng t\u1EA1o c\u1EE7a con ng\u01B0\u1EDDi, kh\xF4ng d\xF9ng nguy\xEAn b\u1EA3n do AI t\u1EA1o ra.")],
    [L("4. Cung c\u1EA5p file multitrack (stems)"), L("\u0110\u1ED1i t\xE1c cam k\u1EBFt cung c\u1EA5p \u0111\u1EA7y \u0111\u1EE7 file multitrack (stems) khi VIEENT ho\u1EB7c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i y\xEAu c\u1EA7u.")],
    [L("5. S\u1EED d\u1EE5ng t\xE0i kho\u1EA3n AI c\xF3 quy\u1EC1n th\u01B0\u01A1ng m\u1EA1i"), L("N\u1EBFu s\u1EED d\u1EE5ng Suno, Udio ho\u1EB7c b\u1EA5t k\u1EF3 n\u1EC1n t\u1EA3ng t\u1EA1o nh\u1EA1c AI n\xE0o kh\xE1c, \u0111\u1ED1i t\xE1c ph\u1EA3i d\xF9ng g\xF3i tr\u1EA3 ph\xED (Pro / Premium / Creator\u2026) c\xF3 bao g\u1ED3m quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i (Commercial Rights).")],
    [L("6. Cam k\u1EBFt v\u1EC1 quy\u1EC1n v\xE0 tr\xE1ch nhi\u1EC7m"), L("\u0110\u1ED1i t\xE1c cam k\u1EBFt c\xF3 \u0111\u1EA7y \u0111\u1EE7 quy\u1EC1n khai th\xE1c th\u01B0\u01A1ng m\u1EA1i \u0111\u1ED1i v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EF1 ch\u1ECBu to\xE0n b\u1ED9 tr\xE1ch nhi\u1EC7m n\u1EBFu ph\xE1t sinh tranh ch\u1EA5p b\u1EA3n quy\u1EC1n.")]
  ];
  return /* @__PURE__ */ jsxs5(Fragment3, { children: [
    /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 10px" }, children: L("\u0110\u1EC3 b\u1EA3o \u0111\u1EA3m tu\xE2n th\u1EE7 ch\xEDnh s\xE1ch c\u1EE7a c\xE1c n\u1EC1n t\u1EA3ng ph\xE2n ph\u1ED1i v\xE0 h\u1EA1n ch\u1EBF r\u1EE7i ro b\u1EA3n quy\u1EC1n, VIEENT \xE1p d\u1EE5ng c\xE1c quy \u0111\u1ECBnh sau v\u1EDBi m\u1ECDi s\u1EA3n ph\u1EA9m \xE2m nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng c\xF4ng ngh\u1EC7 AI:") }),
    items.map(([t, b]) => /* @__PURE__ */ jsxs5("div", { style: { background: "#f3f3f3", borderRadius: 12, padding: "10px 14px", marginBottom: 8 }, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: t }),
      /* @__PURE__ */ jsx5("div", { style: { marginTop: 4 }, children: b })
    ] }, t)),
    /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 0", fontWeight: 700 }, children: L("VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i ph\xE1t h\xE0nh ho\u1EB7c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m vi ph\u1EA1m c\xE1c quy \u0111\u1ECBnh tr\xEAn.") })
  ] });
}
function CoverPolicyBody() {
  const box2 = { background: "#f3f3f3", borderRadius: 12, padding: "10px 14px", marginBottom: 8 };
  const conds = [L("1. Ghi \u0111\xFAng t\xE1c gi\u1EA3 g\u1ED1c trong metadata."), L("2. D\xF9ng ngh\u1EC7 danh ri\xEAng, kh\xF4ng d\xF9ng t\xEAn ngh\u1EC7 s\u0129 g\u1ED1c hay t\xEAn d\u1EC5 g\xE2y nh\u1EA7m l\u1EABn."), L("3. ISRC m\u1EDBi, kh\xF4ng d\xF9ng l\u1EA1i ISRC c\u1EE7a b\u1EA3n g\u1ED1c hay b\u1EA3n kh\xE1c."), L("4. T\xEAn b\xE0i/ version kh\xF4ng nh\u1EAFc ngh\u1EC7 s\u0129 g\u1ED1c (\u201CCover of\u201D, \u201CIn the Style of\u201D, \u201CTribute to\u201D\u2026)."), L("5. Kh\xF4ng gi\u1EA3 gi\u1ECDng ngh\u1EC7 s\u0129 kh\xE1c, k\u1EC3 c\u1EA3 gi\u1ECDng AI.")];
  return /* @__PURE__ */ jsxs5(Fragment3, { children: [
    /* @__PURE__ */ jsxs5("div", { style: { ...box2, marginTop: 8 }, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: L("COVER & SOUNDALIKE") }),
      /* @__PURE__ */ jsxs5("p", { style: { margin: "6px 0" }, children: [
        /* @__PURE__ */ jsx5("b", { children: L("Soundalike \u2013 VIEENT kh\xF4ng nh\u1EADn:") }),
        " ",
        L("b\u1EA3n b\u1EAFt ch\u01B0\u1EDBc b\u1EA3n g\u1ED1c t\u1EDBi m\u1EE9c kh\xF3 ph\xE2n bi\u1EC7t (gi\u1ECDng, \xE2m s\u1EAFc, ph\u1ED1i, s\u1EA3n xu\u1EA5t), k\u1EC3 c\u1EA3 speed up, slowed, \u0111\u1ED5i tempo. Ch\u1EC9 nh\u1EADn khi do ngh\u1EC7 s\u0129 g\u1ED1c l\xE0m ho\u1EB7c c\xF3 v\u0103n b\u1EA3n cho ph\xE9p c\u1EE7a ch\u1EE7 s\u1EDF h\u1EEFu b\u1EA3n ghi g\u1ED1c.")
      ] }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "6px 0 2px" }, children: /* @__PURE__ */ jsx5("b", { children: L("Cover \u2013 ch\u1EC9 nh\u1EADn khi c\xF3 c\xE1ch th\u1EC3 hi\u1EC7n ri\xEAng v\xE0 \u0111\u1EE7 5 \u0111i\u1EC1u ki\u1EC7n:") }) }),
      conds.map((c) => /* @__PURE__ */ jsx5("div", { style: { paddingLeft: 10 }, children: c }, c))
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: box2, children: [
      /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: L("HIDDEN RECORDING (TIKTOK)") }),
      /* @__PURE__ */ jsxs5("p", { style: { margin: "6px 0" }, children: [
        /* @__PURE__ */ jsx5("b", { children: L("Hidden Recording \u2013 VIEENT kh\xF4ng nh\u1EADn:") }),
        " ",
        L("b\u1EA3n thu ch\u1EE9a b\xE0i h\xE1t kh\xF4ng \u0111\u01B0\u1EE3c ph\xE9p nh\u01B0ng c\u1ED1 t\xECnh che gi\u1EA5u (bi\u1EBFn \u0111\u1ED5i \xE2m thanh) ho\u1EB7c khai metadata sai l\u1EC7ch \u0111\u1EC3 l\u1ECDt b\u1ED9 l\u1ECDc ki\u1EC3m duy\u1EC7t, chi\u1EBFm doanh thu t\u1EEB video UGC.")
      ] }),
      /* @__PURE__ */ jsxs5("p", { style: { margin: "6px 0 0" }, children: [
        /* @__PURE__ */ jsx5("b", { children: L("H\u1EADu qu\u1EA3:") }),
        " ",
        L("b\u1ECB g\u1EE1 kh\u1ECFi th\u01B0 vi\u1EC7n nh\u1EA1c TikTok, lo\u1EA1i kh\u1ECFi h\u1EC7 th\u1ED1ng qu\xE9t UGC, kh\xF4ng \u0111\u01B0\u1EE3c t\xEDnh doanh thu; ph\xED"),
        " ",
        /* @__PURE__ */ jsx5("b", { children: L("10 USD/b\u1EA3n") }),
        " ",
        L("tr\u1EEB v\xE0o doanh thu th\xE1ng. G\u1EEDi l\u1EA1i v\u1EDBi m\xE3 \u0111\u1ECBnh danh m\u1EDBi m\xE0 v\u1EABn vi ph\u1EA1m s\u1EBD b\u1ECB ph\u1EA1t ti\u1EBFp.")
      ] })
    ] }),
    /* @__PURE__ */ jsxs5("p", { style: { margin: "8px 0 0", fontWeight: 700 }, children: [
      "\u26D4 ",
      L("Label vi ph\u1EA1m t\u1EEB 2 l\u1EA7n tr\u1EDF l\xEAn, VIEENT s\u1EBD ng\u01B0ng nh\u1EADn ph\xE1t h\xE0nh t\u1EEB label \u0111\xF3.")
    ] }),
    /* @__PURE__ */ jsx5("p", { style: { margin: "6px 0 0", fontSize: 12, color: "#666" }, children: L("\xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 s\u1EA3n ph\u1EA9m ph\xE1t h\xE0nh qua VIEENT \xB7 Cover & Soundalike theo Spotify Covers and Soundalike Policy \xB7 Hidden Recording theo TikTok Problematic Delivery Penalty Program") })
  ] });
}
function TermsBlock() {
  return /* @__PURE__ */ jsxs5("details", { id: "terms-block", style: { ...card, padding: "14px 18px" }, children: [
    /* @__PURE__ */ jsx5("summary", { style: { cursor: "pointer", fontWeight: 800, fontSize: 17 }, children: L("Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n & quy \u0111\u1ECBnh th\u1EDDi gian g\u1EEDi d\u1EF1 \xE1n (b\u1EA5m \u0111\u1EC3 xem)") }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsxs5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: [
        L("01 . X\xC1C NH\u1EACN B\u1EA2N QUY\u1EC0N & CAM K\u1EBET S\u1EEC D\u1EE4NG"),
        getLang() === "vi" && /* @__PURE__ */ jsxs5(Fragment3, { children: [
          /* @__PURE__ */ jsx5("br", {}),
          "(COPYRIGHT DECLARATION & TERMS)"
        ] })
      ] }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 0" }, children: L("B\u1EB1ng vi\u1EC7c \u0111i\u1EC1n v\xE0 g\u1EEDi B\u1EA3n Th\xF4ng Tin Ph\xE1t H\xE0nh n\xE0y, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 cam k\u1EBFt:") }),
      /* @__PURE__ */ jsxs5("div", { style: warn, children: [
        /* @__PURE__ */ jsx5("span", { style: { fontSize: 18, lineHeight: "22px", flex: "0 0 auto", width: 24, textAlign: "center" }, children: "\u26A0\uFE0F" }),
        /* @__PURE__ */ jsxs5("div", { style: { flex: "1 1 auto", minWidth: 0 }, children: [
          /* @__PURE__ */ jsx5("b", { children: L("QUY\u1EC0N S\u1EDE H\u1EEEU & T\xCDNH S\xC1NG T\u1EA0O") }),
          /* @__PURE__ */ jsx5("p", { style: sec, children: L("Cam k\u1EBFt t\xE1c ph\u1EA9m g\u1EEDi ph\xE1t h\xE0nh l\xE0 t\xE1c ph\u1EA9m nguy\xEAn b\u1EA3n, t\u1EF1 s\xE1ng t\u1EA1o, kh\xF4ng sao ch\xE9p/nh\xE1i l\u1EA1i v\xE0 tu\xE2n th\u1EE7 \u0111\xFAng Lu\u1EADt S\u1EDF h\u1EEFu tr\xED tu\u1EC7.") }),
          /* @__PURE__ */ jsxs5("p", { style: { margin: "0 0 6px" }, children: [
            /* @__PURE__ */ jsx5("b", { children: L("\u0110\u1ED1i v\u1EDBi c\xE1c S\u1EA3n ph\u1EA9m KH\xD4NG s\u1EDF h\u1EEFu 100%:") }),
            /* @__PURE__ */ jsx5("br", {}),
            L("\u0110\u1ED1i t\xE1c b\u1EAFt bu\u1ED9c khai b\xE1o \u0111\u1EA7y \u0111\u1EE7, ch\xEDnh x\xE1c th\xF4ng tin c\xE1c b\xEAn li\xEAn quan + th\u1EDDi h\u1EA1n s\u1EDF h\u1EEFu c\u1EE5 th\u1EC3 \u0111\u1ED1i v\u1EDBi 03 nh\xF3m quy\u1EC1n:")
          ] }),
          /* @__PURE__ */ jsxs5("div", { children: [
            "\u25CB ",
            /* @__PURE__ */ jsx5("b", { children: "Master Rights" }),
            " ",
            /* @__PURE__ */ jsx5("i", { children: L("(Quy\u1EC1n Nh\xE0 xu\u1EA5t b\u1EA3n / B\u1EA3n Ghi)") })
          ] }),
          /* @__PURE__ */ jsxs5("div", { children: [
            "\u25CB ",
            /* @__PURE__ */ jsx5("b", { children: "Performing Rights" }),
            " ",
            /* @__PURE__ */ jsx5("i", { children: L("(Quy\u1EC1n Bi\u1EC3u di\u1EC5n / Ngh\u1EC7 s\u0129)") })
          ] }),
          /* @__PURE__ */ jsxs5("div", { children: [
            "\u25CB ",
            /* @__PURE__ */ jsx5("b", { children: "Publishing Rights" }),
            " ",
            /* @__PURE__ */ jsx5("i", { children: L("(Quy\u1EC1n T\xE1c gi\u1EA3 / S\xE1ng t\xE1c)") })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs5("div", { style: warn, children: [
        /* @__PURE__ */ jsx5("span", { style: { fontSize: 18, lineHeight: "22px", flex: "0 0 auto", width: 24, textAlign: "center" }, children: "\u26A0\uFE0F" }),
        /* @__PURE__ */ jsxs5("div", { style: { flex: "1 1 auto", minWidth: 0 }, children: [
          /* @__PURE__ */ jsx5("b", { children: L("CAM K\u1EBET CH\u1ED0NG GIAN L\u1EACN & TR\xC1CH NHI\u1EC6M PH\xC1P L\xDD") }),
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, marginTop: 8 }, children: [
            dot("#111"),
            /* @__PURE__ */ jsx5("span", { children: L("Nghi\xEAm c\u1EA5m m\u1ECDi h\xE0nh vi khai b\xE1o gi\u1EA3 m\u1EA1o, gian l\u1EADn ho\u1EB7c cung c\u1EA5p th\xF4ng tin/t\xE0i li\u1EC7u sai s\u1EF1 th\u1EADt.") })
          ] }),
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, marginTop: 6 }, children: [
            dot("#111"),
            /* @__PURE__ */ jsxs5("span", { children: [
              L("Trong tr\u01B0\u1EDDng h\u1EE3p ph\xE1t sinh tranh ch\u1EA5p, vi ph\u1EA1m b\u1EA3n quy\u1EC1n ho\u1EB7c gian l\u1EADn th\xF4ng tin:"),
              " ",
              /* @__PURE__ */ jsx5("b", { children: L("Qu\xFD \u0110\u1ED1i t\xE1c ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt, \u0111\u1ED3ng th\u1EDDi chi tr\u1EA3 to\xE0n b\u1ED9 chi ph\xED b\u1ED3i th\u01B0\u1EDDng thi\u1EC7t h\u1EA1i li\xEAn quan") }),
              "."
            ] })
          ] }),
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", gap: 8, marginTop: 6 }, children: [
            dot("#111"),
            /* @__PURE__ */ jsxs5("span", { children: [
              L("B\xEAn ph\xE1t h\xE0nh c\xF3 quy\u1EC1n"),
              " ",
              /* @__PURE__ */ jsx5("b", { children: L("ngay l\u1EADp t\u1EE9c g\u1EE1 b\u1ECF s\u1EA3n ph\u1EA9m, t\u1EA1m d\u1EEBng h\u1EE3p t\xE1c v\xE0 kh\u1EA5u tr\u1EEB doanh thu") }),
              " ",
              L("\u0111\u1EC3 kh\u1EAFc ph\u1EE5c h\u1EADu qu\u1EA3.")
            ] })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsxs5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: [
        L("02 . QUY \u0110\u1ECANH V\u1EC0 TH\u1EDCI GIAN G\u1EECI D\u1EF0 \xC1N"),
        getLang() === "vi" && /* @__PURE__ */ jsxs5(Fragment3, { children: [
          /* @__PURE__ */ jsx5("br", {}),
          "(DEADLINE SEEDING & RELEASE)"
        ] })
      ] }),
      /* @__PURE__ */ jsx5("p", { style: { margin: "8px 0 12px" }, children: L("\u0110\u1EC3 \u0111\u1EA3m b\u1EA3o k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh v\xE0 h\u1ED7 tr\u1EE3 qu\u1EA3ng b\xE1 \u0111\u1EA1t hi\u1EC7u qu\u1EA3 t\u1ED1t nh\u1EA5t, Qu\xFD \u0110\u1ED1i t\xE1c v\xE0 Ngh\u1EC7 s\u0129 vui l\xF2ng l\u01B0u \xFD c\xE1c m\u1ED1c th\u1EDDi gian sau:") }),
      PROJECTS.map((p) => /* @__PURE__ */ jsxs5("div", { style: { background: "#f3f3f3", borderRadius: 12, padding: "12px 14px", marginBottom: 8 }, children: [
        /* @__PURE__ */ jsx5("div", { style: { fontWeight: 800 }, children: p.name }),
        /* @__PURE__ */ jsxs5("div", { style: { marginTop: 4 }, children: [
          /* @__PURE__ */ jsxs5("span", { style: hintS, children: [
            L("Th\u1EDDi gian g\u1EEDi t\u1ED1i thi\u1EC3u:"),
            " "
          ] }),
          /* @__PURE__ */ jsx5("b", { children: p.min })
        ] }),
        /* @__PURE__ */ jsxs5("div", { style: { marginTop: 4, whiteSpace: "pre-line" }, children: [
          /* @__PURE__ */ jsxs5("span", { style: hintS, children: [
            L("M\u1EE5c \u0111\xEDch:"),
            " "
          ] }),
          p.why
        ] })
      ] }, p.name))
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsx5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: L("03 . QUY \u0110\u1ECANH PH\xC1T H\xC0NH NH\u1EA0C C\xD3 S\u1EEC D\u1EE4NG AI") }),
      /* @__PURE__ */ jsx5(AiPolicyBody, {})
    ] }),
    /* @__PURE__ */ jsxs5("div", { style: { ...card, border: "1px solid #222", borderRadius: 14, padding: "18px 16px" }, children: [
      /* @__PURE__ */ jsx5("h2", { style: { margin: 0, fontSize: 20, lineHeight: 1.25 }, children: L("04 . QUY \u0110\u1ECANH COVER, SOUNDALIKE & HIDDEN RECORDING") }),
      /* @__PURE__ */ jsx5(CoverPolicyBody, {})
    ] })
  ] });
}

// lib/rightsForm.js
var rsub = (x) => getLang() === "en" ? "" : `(${x.en})`;
var RIGHTS = [
  { key: "master", get vi() {
    return L("Quy\u1EC1n B\u1EA3n ghi");
  }, en: "Master Rights", checklist: "master" },
  { key: "performing", get vi() {
    return L("Quy\u1EC1n Bi\u1EC3u di\u1EC5n");
  }, en: "Performing Rights", checklist: "vocal" },
  { key: "publishing", get vi() {
    return L("Quy\u1EC1n T\xE1c gi\u1EA3");
  }, en: "Publishing Rights", checklist: "author" }
];

// lib/phaiSinhRights.js
var str = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
var iso = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(Date.parse(v)) ? String(v) : "";
var url = (v) => /^https?:\/\/\S+$/i.test(str(v, 500)) ? str(v, 500) : "";
var emptyRights = () => ({ owned: {}, licensed: {}, proof: "", proof_image: "", platforms: "", platforms_note: "", term: "", term_from: "", term_to: "" });
function cleanRights(i) {
  const x = i && typeof i === "object" ? i : {};
  const r = emptyRights();
  for (const k of RIGHTS) {
    r.owned[k.key] = x.owned?.[k.key] === true;
    r.licensed[k.key] = x.licensed?.[k.key] === true;
  }
  r.proof = str(x.proof, 600);
  r.proof_image = url(x.proof_image);
  r.platforms = x.platforms === "all" || x.platforms === "some" ? x.platforms : "";
  r.platforms_note = r.platforms === "some" ? str(x.platforms_note, 300) : "";
  r.term = x.term === "perpetual" || x.term === "limited" ? x.term : "";
  r.term_from = r.term === "limited" ? iso(x.term_from) : "";
  r.term_to = r.term === "limited" ? iso(x.term_to) : "";
  return r;
}
var rightsUsed = (r) => !!r && !!(r.proof || r.proof_image || r.platforms || r.term || RIGHTS.some((k) => r.owned?.[k.key] || r.licensed?.[k.key]));
function rightsErrors(r, LEf) {
  const out = [];
  const missing = [];
  for (const k of RIGHTS) {
    if (r.owned[k.key] && r.licensed[k.key]) out.push(LEf('{0}: ch\u1EC9 ch\u1ECDn "s\u1EDF h\u1EEFu" ho\u1EB7c "\u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p", kh\xF4ng ch\u1ECDn c\u1EA3 hai.', k.vi));
    if (!r.owned[k.key] && !r.licensed[k.key]) missing.push(k.vi);
  }
  if (missing.length) out.push(LEf("Thi\u1EBFu x\xE1c nh\u1EADn cho {0}. Ph\u1EA3i x\xE1c nh\u1EADn \u0111\u1EE7 3 quy\u1EC1n.", missing.join(", ")));
  if (RIGHTS.some((k) => r.licensed[k.key]) && !r.platforms) out.push(LEf("Vui l\xF2ng ch\u1ECDn n\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p."));
  if (!r.term) out.push(LEf("Vui l\xF2ng ch\u1ECDn th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi."));
  if (r.term === "limited" && r.term_from && r.term_to && r.term_from > r.term_to) out.push(LEf("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i: ng\xE0y b\u1EAFt \u0111\u1EA7u ph\u1EA3i tr\u01B0\u1EDBc ng\xE0y k\u1EBFt th\xFAc."));
  return out;
}
var vn = (d) => String(d || "").split("-").reverse().join("/");
var termText = (r) => r.term === "perpetual" ? "Kh\xF4ng th\u1EDDi h\u1EA1n" : r.term === "limited" ? r.term_from && r.term_to ? `${r.term_from} \u2192 ${r.term_to}` : r.term_from ? `${r.term_from} \u2192` : r.term_to ? `\u2192 ${r.term_to}` : "C\xF3 th\u1EDDi h\u1EA1n" : "";
function rightsSummary(r) {
  const own = RIGHTS.filter((k) => r.owned[k.key]).map((k) => k.vi), lic = RIGHTS.filter((k) => r.licensed[k.key]).map((k) => k.vi);
  return { owned: own.join(", "), licensed: lic.join(", "), term: termText(r) ? termText(r).replace(/(\d{4}-\d{2}-\d{2})/g, vn) : "", platforms: r.platforms === "all" ? "T\u1EA5t c\u1EA3" : r.platforms === "some" ? r.platforms_note || "M\u1ED9t s\u1ED1" : "" };
}

// lib/phaiSinhForm.js
var VERSIONS = ["Lofi", "Remix", "Speed up", "Slowed + Reverb", "Instrumental / Beat", "Acoustic", "Live", "Kh\xE1c"];
var MAX_TRACKS = 150;
var BATCH_TYPES = ["song", "chuyen_net", "kho_nhac"];
var str2 = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
var link = (v) => {
  let s = str2(String(v ?? "").replace(/[\u200b-\u200d\u2060\ufeff]/g, ""), 500);
  s = s.replace(/\uff1a/g, ":").replace(/\uff0f/g, "/").replace(/[\u00a0\u2000-\u200a\u202a-\u202f\u205f\u3000]/g, " ").trim();
  s = s.replace(/(^|\s)(https?)\s*:?\s*\/{1,3}\s*(?=[a-z0-9])/i, (m0, a, h2) => a + h2.toLowerCase() + "://");
  const sp = s.match(/^spotify:(artist|album|track|user|playlist|show|episode):([A-Za-z0-9]+)$/i);
  const m = s.match(/https?:\/\/\S+/i);
  if (sp) s = `https://open.spotify.com/${sp[1].toLowerCase()}/${sp[2]}`;
  else if (m && m.index > 0) s = m[0].replace(/[)>\]"'”’,.;]+$/, "");
  else if (!/^https?:\/\//i.test(s) && (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*/i.test(s) || /^www\.[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s))) s = "https://" + s;
  return s;
};
var isHttp = (s) => /^https?:\/\/\S+$/i.test(s);
var isoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN((/* @__PURE__ */ new Date(v + "T00:00:00Z")).getTime()) ? String(v) : "";
var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var autoName = (title, version) => title && version && version !== "Kh\xE1c" ? `${title} (${version})` : title || "";
var MAX_SONGS = 40;
var rid = () => Math.random().toString(36).slice(2, 10);
var ALBUM_KINDS = ["EP", "Album"];
var emptyAlbum = (kind) => ({ id: rid(), name: "", kind: kind || "EP", link_artwork: "", release_date: "", release_time: "", orig_upc: "", orig_link: "" });
function applyAlbumNames(tracks) {
  const key = (t) => String(t.album_name || "").trim().toLowerCase();
  const cnt = {};
  tracks.forEach((t) => {
    const k = key(t);
    if (k) cnt[k] = (cnt[k] || 0) + 1;
  });
  const byName = /* @__PURE__ */ new Map(), albums = [];
  const out = tracks.map((t) => {
    const { album_name, ...rest } = t;
    const k = key(t);
    if (!k || cnt[k] < 2) return rest;
    let al = byName.get(k);
    if (!al) {
      al = { ...emptyAlbum(cnt[k] <= 6 ? "EP" : "Album"), name: String(album_name).trim(), link_artwork: rest.link_artwork || "", release_date: rest.release_date || "", release_time: rest.release_time || "", orig_upc: rest.orig_upc || "", orig_link: rest.orig_link || "" };
      byName.set(k, al);
      albums.push(al);
    }
    return { ...rest, album: al.id };
  });
  return { tracks: out, albums };
}
var emptyTrack = () => ({
  _k: rid(),
  album: "",
  songs: [],
  ten_bai: "",
  version: "",
  artist: "",
  featuring: "",
  release_time: "",
  rights: emptyRights(),
  rights_note: "",
  composer: "",
  lyricist: "",
  producer: "",
  mixer: "",
  genre: "",
  release_date: "",
  link_audio: "",
  link_artwork: "",
  lyrics: "",
  note: "",
  ai_tagging: null,
  own_original: false,
  orig_title: "",
  orig_artist: "",
  orig_did: "",
  orig_link: "",
  orig_upc: "",
  orig_isrc: "",
  orig_composer: "",
  orig_lyricist: "",
  orig_producer: "",
  orig_mixer: ""
});
var EMPTY_FORM = { parent: "", batch_type: "song", albums: [], sender_name: "", sender_role: "", contact_email: "", label: "", original_title: "", original_artist: "", original_did: "", original_link: "", original_composer: "", original_lyricist: "", original_producer: "", original_mixer: "", note: "", tracks: [emptyTrack()], rights: emptyRights(), own_rights: false, original_released: false, agree_terms: false };
function cleanAi(a) {
  const x = a && typeof a === "object" ? a : {};
  const pt = { song: x.parts?.song === true, beat: x.parts?.beat === true, vocal: x.parts?.vocal === true };
  let level = ["none", "some", "all"].includes(x.level) ? x.level : "";
  if (level === "some" && pt.song && pt.beat && pt.vocal) level = "all";
  const evs = ["choose_none", "choose_some", "choose_all", "reenter_human", "decline_human", "tick_song", "tick_beat", "tick_vocal"];
  const events = (Array.isArray(x.events) ? x.events : []).filter((e) => e && evs.includes(e.ev)).slice(-30).map((e) => ({ ev: e.ev, at: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(e.at || "")) ? String(e.at) : "" }));
  return { level, parts: level === "some" ? pt : { song: false, beat: false, vocal: false }, events };
}
function cleanPhaiSinhForm(input) {
  const i = input || {};
  const errors = [];
  const bad = (key, error, target) => errors.push({ key, error, ...target ? { target } : {} });
  const d = {
    sender_name: str2(i.sender_name, 120),
    sender_role: str2(i.sender_role, 120),
    contact_email: str2(i.contact_email, 120).toLowerCase(),
    label: str2(i.label, 120),
    original_title: str2(i.original_title, 200),
    original_artist: str2(i.original_artist, 200),
    original_did: str2(i.original_did, 60),
    original_link: link(i.original_link),
    original_composer: str2(i.original_composer, 200),
    original_lyricist: str2(i.original_lyricist, 200),
    original_producer: str2(i.original_producer, 200),
    original_mixer: str2(i.original_mixer, 200),
    note: str2(i.note, 3e3),
    own_rights: i.own_rights === true,
    original_released: i.original_released === true,
    agree_terms: i.agree_terms === true,
    parent: /^PS-[A-F0-9]{8}$/.test(String(i.parent || "")) ? String(i.parent) : "",
    // Round 765 — "add to an earlier batch" (checked on the server: same label + same e-mail)
    batch_type: BATCH_TYPES.includes(i.batch_type) ? i.batch_type : "song",
    lang: ["vi", "bi", "en"].includes(i.lang) ? i.lang : "vi",
    inbox_key: /^[a-f0-9]{16,40}$/.test(String(i.inbox_key || "")) ? String(i.inbox_key) : ""
    // Round 756: Drive folder of the files uploaded on this form
  };
  d.rights = cleanRights(i.rights);
  d.tracks = (Array.isArray(i.tracks) ? i.tracks : []).slice(0, MAX_TRACKS).map((t) => ({
    album: /^[a-z0-9]{3,12}$/.test(String(t?.album || "")) ? String(t.album) : "",
    songs: (Array.isArray(t?.songs) ? t.songs : []).slice(0, MAX_SONGS).map((x) => ({ title: str2(x?.title, 200), link_audio: link(x?.link_audio), composer: str2(x?.composer, 200), lyricist: str2(x?.lyricist, 200), producer: str2(x?.producer, 200), mixer: str2(x?.mixer, 200) })),
    ten_bai: str2(t?.ten_bai, 200),
    version: str2(t?.version, 60),
    artist: str2(t?.artist, 200),
    featuring: str2(t?.featuring, 200),
    release_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t?.release_time || "")) ? String(t.release_time) : "",
    rights: cleanRights(t?.rights),
    rights_note: str2(t?.rights_note, 600),
    composer: str2(t?.composer, 200),
    lyricist: str2(t?.lyricist, 200),
    producer: str2(t?.producer, 200),
    mixer: str2(t?.mixer, 200),
    genre: str2(t?.genre, 80),
    release_date: isoDate(t?.release_date),
    link_audio: link(t?.link_audio),
    link_artwork: link(t?.link_artwork),
    lyrics: str2(t?.lyrics, 2e4),
    note: str2(t?.note, 1e3),
    ai_tagging: cleanAi(t?.ai_tagging),
    own_original: t?.own_original === true,
    orig_title: str2(t?.orig_title, 200),
    orig_artist: str2(t?.orig_artist, 200),
    orig_did: str2(t?.orig_did, 60),
    orig_link: link(t?.orig_link),
    orig_upc: str2(t?.orig_upc, 30).replace(/\D/g, "").slice(0, 14),
    orig_isrc: str2(t?.orig_isrc, 30).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12),
    orig_composer: str2(t?.orig_composer, 200),
    orig_lyricist: str2(t?.orig_lyricist, 200),
    orig_producer: str2(t?.orig_producer, 200),
    orig_mixer: str2(t?.orig_mixer, 200)
  }));
  d.albums = (Array.isArray(i.albums) ? i.albums : []).slice(0, 40).map((a) => ({ id: /^[a-z0-9]{3,12}$/.test(String(a?.id || "")) ? String(a.id) : "", name: str2(a?.name, 200), kind: ALBUM_KINDS.includes(a?.kind) ? a.kind : "EP", link_artwork: link(a?.link_artwork), release_date: isoDate(a?.release_date), release_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(a?.release_time || "")) ? String(a.release_time) : "", orig_upc: str2(a?.orig_upc, 30).replace(/\D/g, "").slice(0, 14), orig_link: link(a?.orig_link) })).filter((a) => a.id);
  const cnt = {};
  d.tracks.forEach((t) => {
    if (t.album) cnt[t.album] = (cnt[t.album] || 0) + 1;
  });
  d.albums = d.albums.filter((a) => (cnt[a.id] || 0) >= 2);
  const albById = Object.fromEntries(d.albums.map((a) => [a.id, a]));
  d.tracks.forEach((t) => {
    if (t.album && !albById[t.album]) t.album = "";
    const a = t.album ? albById[t.album] : null;
    if (a && d.batch_type !== "song") {
      if (!t.orig_upc && a.orig_upc) t.orig_upc = a.orig_upc;
      if (!t.orig_link && a.orig_link) t.orig_link = a.orig_link;
    }
    if (a) {
      if (a.link_artwork) t.link_artwork = a.link_artwork;
      if (a.release_date) t.release_date = a.release_date;
      if (a.release_time) t.release_time = a.release_time;
    }
  });
  d.tracks.forEach((t) => {
    if (t.songs.length === 1 && !t.songs[0].title) t.songs = [];
  });
  if (d.sender_name.length < 2) bad("sender", LE("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi."));
  if (!d.sender_role) bad("sender", LE("Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c)."));
  if (!EMAIL.test(d.contact_email)) bad("sender", LE("Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7."));
  if (!d.label) bad("sender", LE("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)."));
  const batch = d.batch_type !== "song";
  if (batch) {
    d.tracks.forEach((t) => {
      t.own_original = true;
    });
    const f0 = d.tracks[0];
    if (f0) {
      d.original_title = d.original_title || f0.orig_title;
      d.original_artist = d.original_artist || f0.orig_artist;
      d.original_did = d.original_did || f0.orig_did;
      d.original_link = d.original_link || f0.orig_link;
    }
  }
  if (!d.original_title) bad("original", LE("Vui l\xF2ng nh\u1EADp t\xEAn b\xE0i g\u1ED1c."));
  if (!d.original_artist) bad("original", LE("Vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 c\u1EE7a b\xE0i g\u1ED1c."));
  if (!batch && !d.original_did && !d.original_link) bad("original", LE("Vui l\xF2ng nh\u1EADp m\xE3 DID ho\u1EB7c link (Spotify / YouTube\u2026) c\u1EE7a b\xE0i g\u1ED1c."));
  if (d.original_link && !isHttp(d.original_link)) bad("original", LE("Link b\xE0i g\u1ED1c ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://."), "ps-fld-original_link");
  if (!d.tracks.length) bad("tracks", LE("Vui l\xF2ng th\xEAm \xEDt nh\u1EA5t m\u1ED9t b\u1EA3n ph\xE1i sinh."));
  d.albums.forEach((a, j) => {
    if (!a.name) bad("album-" + a.id, LE("Album {0}: vui l\xF2ng nh\u1EADp t\xEAn album / EP.", j + 1));
    if (a.link_artwork && !isHttp(a.link_artwork)) bad("album-" + a.id, LE("Album {0}: link artwork ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.", j + 1));
  });
  d.tracks.forEach((t, k) => {
    const n = k + 1;
    if (!t.ten_bai) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp t\xEAn b\xE0i.", n));
    [["link_audio", "link file audio"], ["link_artwork", "link artwork"], ["orig_link", "link b\xE0i g\u1ED1c"]].forEach(([fk, lb]) => {
      if (t[fk] && !isHttp(t[fk])) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: {1} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.", n, lb), `ps-fld-${k}-${fk}`);
    });
    if (t.songs.length === 1) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: EP/Album c\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i (ho\u1EB7c x\xF3a danh s\xE1ch b\xE0i \u0111\u1EC3 g\u1EEDi nh\u01B0 Single).", n));
    else if (t.songs.length) {
      const seen = /* @__PURE__ */ new Set();
      t.songs.forEach((x, j) => {
        if (!x.title) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: b\xE0i s\u1ED1 {1} ch\u01B0a c\xF3 t\xEAn.", n, j + 1));
        else if (seen.has(x.title.toLowerCase())) bad("track-" + k, LE('B\u1EA3n ph\xE1i sinh {0}: t\xEAn b\xE0i "{1}" b\u1ECB tr\xF9ng trong danh s\xE1ch b\xE0i.', n, x.title));
        seen.add(x.title.toLowerCase());
        if (x.link_audio && !isHttp(x.link_audio)) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: link audio c\u1EE7a b\xE0i {1} ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng http:// ho\u1EB7c https://.", n, j + 1));
      });
    }
    if (!t.version) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng ch\u1ECDn phi\xEAn b\u1EA3n (Lofi, Remix\u2026).", n));
    if (!t.artist) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 tr\xECnh b\xE0y.", n));
    if (!t.link_audio && !(t.songs.length >= 2 && t.songs.every((x) => x.link_audio))) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp link file audio (Drive\u2026).", n));
    if (t.own_original) {
      if (!t.orig_title) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp t\xEAn b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.", n));
      if (!t.orig_artist) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp ngh\u1EC7 s\u0129 c\u1EE7a b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.", n));
      if (d.batch_type === "chuyen_net") {
        if (!t.orig_link && !t.orig_upc && !t.orig_isrc && !t.orig_did) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: b\xE0i g\u1ED1c c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.", n));
      } else if (d.batch_type === "song" && !t.orig_did && !t.orig_link) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng nh\u1EADp m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y.", n));
      if (t.orig_upc && t.orig_upc.length < 12) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: m\xE3 UPC ph\u1EA3i c\xF3 12\u201314 ch\u1EEF s\u1ED1.", n));
      if (t.orig_isrc && t.orig_isrc.length !== 12) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: m\xE3 ISRC ph\u1EA3i g\u1ED3m 12 k\xFD t\u1EF1.", n));
    }
    const a = t.ai_tagging;
    if (!a.level) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng ch\u1ECDn m\u1EE5c AI Tagging.", n));
    else if (a.level === "some" && !(a.parts.song || a.parts.beat || a.parts.vocal)) bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: vui l\xF2ng t\xEDch \xEDt nh\u1EA5t m\u1ED9t ph\u1EA7n c\xF3 d\xF9ng AI.", n));
    else if (a.level === "all") bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m \u0111\u01B0\u1EE3c t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI.", n));
  });
  const sharedOn = rightsUsed(d.rights);
  if (sharedOn) rightsErrors(d.rights, LE).forEach((m) => bad("rights", m));
  d.tracks.forEach((t, k) => {
    if (!sharedOn || rightsUsed(t.rights)) rightsErrors(t.rights, LE).forEach((m) => bad("track-" + k, LE("B\u1EA3n ph\xE1i sinh {0}: {1}", k + 1, m)));
  });
  if (!d.original_released && d.batch_type !== "kho_nhac") bad("ticks", LE("Vui l\xF2ng x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh."));
  if (!d.own_rights) bad("ticks", LE("Vui l\xF2ng x\xE1c nh\u1EADn b\u1EA1n s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh."));
  if (!d.agree_terms) bad("ticks", LE("Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT."));
  return errors.length ? { ok: false, error: errors[0].error, errors } : { ok: true, data: d };
}

// lib/useLang.js
import { useEffect as useEffect4, useState as useState5, useSyncExternalStore } from "react";
import { jsx as jsx6, jsxs as jsxs6 } from "react/jsx-runtime";
function useLang(enabled = true) {
  const lang = useSyncExternalStore(subscribe, getLang, () => "vi");
  useEffect4(() => {
    if (!enabled) return;
    let q = "";
    try {
      q = new URLSearchParams(window.location.search).get("lang") || "";
    } catch (e) {
    }
    if (LANGS.includes(q)) {
      setLang(q);
      return;
    }
    try {
      const s = localStorage.getItem(KEY);
      if (LANGS.includes(s)) setLang(s, false);
    } catch (e) {
    }
  }, [enabled]);
  useEffect4(() => () => {
    resetLang();
  }, []);
  return enabled ? lang : "vi";
}
var OPTS = [["vi", "Ti\u1EBFng Vi\u1EC7t"], ["bi", "Song ng\u1EEF \xB7 Bilingual"], ["en", "English"]];
function LangSwitch() {
  const lang = useSyncExternalStore(subscribe, getLang, () => "vi");
  const [open, setOpen] = useState5(false);
  const now = OPTS.find((o) => o[0] === lang) || OPTS[0];
  return /* @__PURE__ */ jsxs6("div", { style: { position: "fixed", top: 10, right: 10, zIndex: 60, fontFamily: "inherit" }, children: [
    /* @__PURE__ */ jsxs6("button", { type: "button", "aria-haspopup": "menu", "aria-expanded": open, onClick: () => setOpen((o) => !o), style: { display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 999, border: "1px solid #ddd", background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.12)", fontSize: 14, fontWeight: 700, cursor: "pointer", color: "#222" }, children: [
      /* @__PURE__ */ jsx6("span", { "aria-hidden": "true", children: "\u{1F310}" }),
      lang === "bi" ? "VI \xB7 EN" : now[1],
      /* @__PURE__ */ jsx6("span", { "aria-hidden": "true", style: { fontSize: 11 }, children: "\u25BE" })
    ] }),
    open && /* @__PURE__ */ jsx6("div", { role: "menu", style: { marginTop: 6, background: "#fff", border: "1px solid #ddd", borderRadius: 14, boxShadow: "0 6px 20px rgba(0,0,0,.18)", overflow: "hidden", minWidth: 200 }, children: OPTS.map(([k, lb]) => /* @__PURE__ */ jsxs6("button", { type: "button", role: "menuitemradio", "aria-checked": lang === k, onClick: () => {
      setLang(k);
      setOpen(false);
    }, style: { display: "block", width: "100%", textAlign: "left", padding: "11px 14px", border: 0, borderBottom: "1px solid #f0f0f0", background: lang === k ? "#fff1e6" : "#fff", fontWeight: lang === k ? 800 : 500, fontSize: 14, cursor: "pointer", color: "#222" }, children: [
      lang === k ? "\u2713 " : "",
      lb
    ] }, k)) })
  ] });
}

// lib/PhaiSinhExcel.js
import { useRef as useRef3, useState as useState6 } from "react";

// lib/xlsxDates.js
function patchDateCells(XLSX, sheet, rows) {
  try {
    if (!sheet || !sheet["!ref"] || !Array.isArray(rows)) return rows;
    const rng = XLSX.utils.decode_range(sheet["!ref"]);
    if (rows.length !== rng.e.r - rng.s.r + 1) return rows;
    for (let r = rng.s.r; r <= rng.e.r; r++) {
      for (let c = rng.s.c; c <= rng.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (!cell || cell.t !== "n" || typeof cell.v !== "number" || cell.v < 1 || !cell.z || !XLSX.SSF.is_date(cell.z)) continue;
        const d = XLSX.SSF.parse_date_code(cell.v);
        if (!d || !d.y || d.y < 1900 || d.y > 2200) continue;
        const row = rows[r - rng.s.r];
        if (Array.isArray(row) && c - rng.s.c < row.length) row[c - rng.s.c] = `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
      }
    }
  } catch (e) {
  }
  return rows;
}

// lib/PhaiSinhExcel.js
import { jsx as jsx7, jsxs as jsxs7 } from "react/jsx-runtime";
var norm2 = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, "");
var COLS = [
  ["original_title", "T\xEAn b\xE0i g\u1ED1c *", ["tenbaigoc", "originaltitle", "originalsong", "baigoc"]],
  ["original_artist", "Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *", ["nghesibaigoc", "originalartist"]],
  ["original_link", "Link b\xE0i g\u1ED1c", ["linkbaigoc", "originallink"]],
  ["ten_bai", "T\xEAn b\u1EA3n ph\xE1i sinh *", ["tenbanphaisinh", "tenbai", "derivativetitle", "title", "songtitle"]],
  ["version", "Phi\xEAn b\u1EA3n *", ["phienban", "version"]],
  ["artist", "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *", ["nghesitrinhbay", "artist", "performer"]],
  ["featuring", "Feature Artist", ["featureartist", "featuring", "feat", "ft"]],
  ["composer", "Composer", ["composer", "sangtac"]],
  ["lyricist", "Lyricist", ["lyricist"]],
  ["producer", "Producer", ["producer"]],
  ["mixer", "Mixer", ["mixer"]],
  ["genre", "Th\u1EC3 lo\u1EA1i", ["theloai", "genre"]],
  ["release_date", "Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn (yyyy-mm-dd)", ["ngayphathanhdukien", "ngayphathanh", "releasedate"]],
  ["link_audio", "Link audio *", ["linkaudio", "audio", "audiolink"]],
  ["link_artwork", "Link artwork", ["linkartwork", "artwork", "artworklink"]],
  ["lyrics", "Lyrics / link l\u1EDDi b\xE0i h\xE1t", ["lyrics", "linklyrics", "loibaihat"]],
  ["note", "Ghi ch\xFA", ["ghichu", "note", "notes"]],
  ["ai_song", "AI - Song * (TRUE/FALSE)", ["aisong", "aitaggingsong"]],
  ["ai_beat", "AI - Beat * (TRUE/FALSE)", ["aibeat", "aitaggingbeat"]],
  ["ai_vocal", "AI - Vocal * (TRUE/FALSE)", ["aivocal", "aitaggingvocal"]],
  ["ai", "AI Tagging (c\u0169 / old)", ["aitagging", "ai"]],
  ["album", "Album / EP (t\xF9y ch\u1ECDn)", ["albumep", "album", "epalbum", "tenalbum", "ep", "tenep"]]
];
var ALIAS2 = {};
COLS.forEach(([k, h2, al]) => {
  ALIAS2[norm2(h2)] = k;
  al.forEach((a) => {
    ALIAS2[a] = k;
  });
});
var versionOf = (v) => {
  const n = norm2(v);
  if (!n) return "";
  if (n.includes("lofi")) return "Lofi";
  if (n.includes("remix")) return "Remix";
  if (n.includes("speed")) return "Speed up";
  if (n.includes("slow") || n.includes("reverb")) return "Slowed + Reverb";
  if (n.includes("instrumental") || n.includes("karaoke") || n === "beat") return "Instrumental / Beat";
  if (n.includes("acoustic")) return "Acoustic";
  if (n.includes("live")) return "Live";
  return "Kh\xE1c";
};
var TCOLS = (cols) => cols.filter((c) => c[0] !== "ai");
var boolOf = (v) => {
  const n = norm2(v);
  if (!n) return null;
  if (["true", "x", "1", "yes", "y", "co", "dung", "c\xF3"].includes(n)) return true;
  if (["false", "0", "no", "n", "khong", "sai"].includes(n)) return false;
  return void 0;
};
var aiFrom = (get, r) => {
  const v = ["ai_song", "ai_beat", "ai_vocal"].map((k) => boolOf(get(r, k)));
  if (v.every((x) => x === null)) return aiOf(get(r, "ai"));
  if (v.some((x) => x === void 0)) return { ai: null, bad: true };
  const parts = { song: !!v[0], beat: !!v[1], vocal: !!v[2] };
  const n = Object.values(parts).filter(Boolean).length;
  return { ai: { level: n === 0 ? "none" : n === 3 ? "all" : "some", parts, events: [] } };
};
var aiOf = (v) => {
  const n = norm2(v);
  if (!n) return { ai: null };
  if (n.includes("100") || n === "all" || n.includes("hoantoan") || n.includes("toanbo")) return { ai: { level: "all", parts: { song: true, beat: true, vocal: true }, events: [] } };
  if (n === "none" || n === "no" || n.startsWith("khong") || n.startsWith("none")) return { ai: { level: "none", parts: { song: false, beat: false, vocal: false }, events: [] } };
  const parts = { song: /song|sangtac|composition|lyric/.test(n), beat: /beat|nhac/.test(n), vocal: /vocal|giong|voice/.test(n) };
  if (!parts.song && !parts.beat && !parts.vocal) return { ai: null, bad: true };
  return { ai: { level: parts.song && parts.beat && parts.vocal ? "all" : "some", parts, events: [] } };
};
var dateOf = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};
var link2 = (v) => {
  const s = String(v ?? "").trim();
  return /^https?:\/\/\S+$/i.test(s) ? s : s ? null : "";
};
async function downloadTemplate() {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([TCOLS(COLS).map((c) => c[1])]);
  ws["!cols"] = TCOLS(COLS).map((c) => ({ wch: Math.max(18, c[1].length + 2) }));
  XLSX.utils.book_append_sheet(wb, ws, "B\u1EA3n ph\xE1i sinh");
  const help = [
    ["VIEENT \u2014 M\u1EABu nh\u1EADp nhi\u1EC1u b\u1EA3n ph\xE1i sinh / Template for many derivative versions"],
    [""],
    ["M\u1ED7i d\xF2ng \u1EDF sheet 'B\u1EA3n ph\xE1i sinh' l\xE0 M\u1ED8T b\u1EA3n ph\xE1i sinh. C\xE1c c\u1ED9t c\xF3 d\u1EA5u * l\xE0 b\u1EAFt bu\u1ED9c (link audio c\xF3 th\u1EC3 \u0111\u1EC3 tr\u1ED1ng v\xE0 t\u1EA3i file l\xEAn tr\xEAn form). / One row = one derivative version. Columns marked * are required (the audio link may stay empty and be uploaded on the form)."],
    ["Album / EP: ghi t\xEAn album ho\u1EB7c EP \u1EDF c\u1ED9t 'Album / EP'; c\xE1c b\u1EA3n c\xF3 c\xF9ng t\xEAn (t\u1EEB 2 b\u1EA3n tr\u1EDF l\xEAn) \u0111\u01B0\u1EE3c gom th\xE0nh m\u1ED9t album. \u0110\u1EC3 tr\u1ED1ng = Single. / Album / EP: write the album or EP name in the 'Album / EP' column; versions with the same name (2 or more) are grouped into one album. Empty = Single."],
    ["T\xE1c quy\u1EC1n khai b\xE1o \u1EDF m\u1EE5c 4 tr\xEAn form (\xE1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c d\xF2ng). / Rights are declared in section 4 of the form (applies to all rows)."],
    ["M\u1ED7i d\xF2ng c\xF3 th\u1EC3 thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c kh\xE1c nhau: \u0111i\u1EC1n T\xEAn / Ngh\u1EC7 s\u0129 ho\u1EB7c Link c\u1EE7a b\xE0i g\u1ED1c tr\xEAn ch\xEDnh d\xF2ng \u0111\xF3. / Each row can have a different original song: fill the original's title / artist or link on that row."],
    [""],
    ["Phi\xEAn b\u1EA3n / Version", VERSIONS.join(" | ")],
    ["AI - Song / Beat / Vocal", "M\u1ED7i c\u1ED9t tr\u1EA3 l\u1EDDi TRUE (c\xF3 d\xF9ng AI cho ph\u1EA7n \u0111\xF3) ho\u1EB7c FALSE (kh\xF4ng d\xF9ng). / Each column: TRUE = AI was used for that part, FALSE = not used. VIEENT kh\xF4ng nh\u1EADn 100% AI (c\u1EA3 ba TRUE)."],
    ["Ng\xE0y ph\xE1t h\xE0nh / Date", "yyyy-mm-dd (vd 2026-12-25) ho\u1EB7c dd/mm/yyyy"],
    ["Link", "B\u1EAFt \u0111\u1EA7u b\u1EB1ng https:// (Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem)"],
    [""],
    ["V\xED d\u1EE5 / Example (kh\xF4ng nh\u1EADp d\xF2ng n\xE0y / do not import this row)"],
    TCOLS(COLS).map((c) => c[1]),
    TCOLS(COLS).map((c) => ({ original_title: "T\xEAn b\xE0i A", original_artist: "Ngh\u1EC7 s\u0129 A", ten_bai: "T\xEAn b\xE0i A (Lofi)", version: "Lofi", artist: "Ngh\u1EC7 s\u0129 B", genre: "Lofi", release_date: "2026-12-25", link_audio: "https://drive.google.com/\u2026", ai_song: "FALSE", ai_beat: "FALSE", ai_vocal: "FALSE" })[c[0]] || "")
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(help);
  ws2["!cols"] = [{ wch: 28 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(wb, ws2, "H\u01B0\u1EDBng d\u1EABn");
  XLSX.writeFile(wb, "VIEENT-phai-sinh-mau.xlsx");
}
var BCOLS = [
  ["orig_title", "T\xEAn b\xE0i g\u1ED1c *", ["tenbaigoc", "originaltitle", "baigoc"]],
  ["orig_artist", "Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *", ["nghesibaigoc", "originalartist"]],
  ["orig_link", "Link Spotify b\xE0i g\u1ED1c", ["linkspotifybaigoc", "linkbaigoc", "spotify", "spotifylink", "originallink"]],
  ["orig_upc", "UPC", ["upc", "upcbaigoc"]],
  ["orig_isrc", "ISRC", ["isrc", "isrcbaigoc"]],
  ["artist", "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y (b\u1EA3n ph\xE1i sinh)", ["nghesitrinhbay", "artist", "performer"]],
  ["featuring", "Feature Artist", ["featureartist", "featuring", "feat", "ft"]],
  ["composer", "Composer", ["composer", "sangtac"]],
  ["lyricist", "Lyricist", ["lyricist"]],
  ["producer", "Producer", ["producer"]],
  ["mixer", "Mixer", ["mixer"]],
  ["genre", "Th\u1EC3 lo\u1EA1i", ["theloai", "genre"]],
  ["release_date", "Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn (yyyy-mm-dd)", ["ngayphathanhdukien", "ngayphathanh", "releasedate"]],
  ["link_audio", "Link audio (file / th\u01B0 m\u1EE5c Drive)", ["linkaudio", "audio", "audiolink"]],
  ["link_artwork", "Link artwork", ["linkartwork", "artwork"]],
  ["ai_song", "AI - Song * (TRUE/FALSE)", ["aisong", "aitaggingsong"]],
  ["ai_beat", "AI - Beat * (TRUE/FALSE)", ["aibeat", "aitaggingbeat"]],
  ["ai_vocal", "AI - Vocal * (TRUE/FALSE)", ["aivocal", "aitaggingvocal"]],
  ["ai", "AI Tagging (c\u0169 / old)", ["aitagging", "ai"]],
  ["album", "Album / EP (t\xF9y ch\u1ECDn)", ["albumep", "album", "epalbum", "tenalbum", "ep", "tenep"]]
];
var BALIAS = {};
BCOLS.forEach(([k, h2, al]) => {
  BALIAS[norm2(h2)] = k;
  al.forEach((a) => {
    BALIAS[a] = k;
  });
});
var VCOL = {};
VERSIONS.forEach((v) => {
  VCOL[norm2(v)] = v;
});
var tickOn = (v) => {
  const n = norm2(v);
  return !!n && !["0", "no", "khong", "false", "n"].includes(n);
};
async function downloadBatchTemplate(type) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const head = [...TCOLS(BCOLS).map((c) => c[1]), ...VERSIONS];
  const ws = XLSX.utils.aoa_to_sheet([head]);
  ws["!cols"] = head.map((h2) => ({ wch: Math.max(14, String(h2).length + 2) }));
  XLSX.utils.book_append_sheet(wb, ws, "Danh s\xE1ch b\xE0i g\u1ED1c");
  const help = [
    ["VIEENT \u2014 M\u1EABu g\u1EEDi NHI\u1EC0U B\xC0I G\u1ED0C c\xF9ng l\xFAc / Template for a batch of originals" + (type === "kho_nhac" ? " (Kho nh\u1EA1c)" : type === "chuyen_net" ? " (Chuy\u1EC3n net)" : "")],
    [""],
    ["M\u1ED7i d\xF2ng l\xE0 M\u1ED8T B\xC0I G\u1ED0C. \u1EDE c\xE1c c\u1ED9t phi\xEAn b\u1EA3n (Lofi, Remix\u2026), ghi x v\xE0o phi\xEAn b\u1EA3n n\xE0o b\u1EA1n mu\u1ED1n ph\xE1t h\xE0nh \u2014 m\u1ED7i d\u1EA5u x t\u1EA1o m\u1ED9t b\u1EA3n ph\xE1i sinh. / One row = ONE ORIGINAL SONG. Put an x under each version you want; every x becomes one derivative version."],
    ["Chuy\u1EC3n net (\u0111\xE3 ph\xE1t h\xE0nh): c\u1EA7n Link Spotify HO\u1EB6C UPC / ISRC c\u1EE7a b\xE0i g\u1ED1c. / Transfer (already released): the original needs a Spotify link OR UPC / ISRC."],
    ["Kho nh\u1EA1c (ch\u01B0a ph\xE1t h\xE0nh): kh\xF4ng c\u1EA7n link / m\xE3 c\u1EE7a b\xE0i g\u1ED1c. / Music stock (unreleased): no link or codes needed for the original."],
    ["Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y \u0111\u1EC3 tr\u1ED1ng = d\xF9ng ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c. T\xE1c quy\u1EC1n khai b\xE1o t\u1EEBng b\u1EA3n tr\xEAn form (c\xF3 n\xFAt \xE1p d\u1EE5ng cho t\u1EA5t c\u1EA3). / Empty performer = the original's artist. Rights are set per version on the form (with an apply-to-all button)."],
    ["Link audio: link m\u1ED9t file, ho\u1EB7c link TH\u01AF M\u1EE4C Drive ch\u1EE9a file c\u1EE7a c\u1EA3 danh s\xE1ch (\u0111\xE3 m\u1EDF quy\u1EC1n xem). / Audio link: one file, or a Drive FOLDER link holding the whole batch (view access on)."],
    ["AI - Song / Beat / Vocal", "M\u1ED7i c\u1ED9t tr\u1EA3 l\u1EDDi TRUE (c\xF3 d\xF9ng AI cho ph\u1EA7n \u0111\xF3) ho\u1EB7c FALSE (kh\xF4ng d\xF9ng). / Each column: TRUE = AI was used for that part, FALSE = not used. VIEENT kh\xF4ng nh\u1EADn 100% AI (c\u1EA3 ba TRUE)."],
    ["Ng\xE0y ph\xE1t h\xE0nh / Date", "yyyy-mm-dd (vd 2026-12-25) ho\u1EB7c dd/mm/yyyy"],
    [""],
    ["V\xED d\u1EE5 / Example (kh\xF4ng nh\u1EADp d\xF2ng n\xE0y / do not import this row)"],
    head,
    [...TCOLS(BCOLS).map((c) => ({ orig_title: "T\xEAn b\xE0i A", orig_artist: "Ngh\u1EC7 s\u0129 A", orig_link: "https://open.spotify.com/track/\u2026", release_date: "2026-12-25", link_audio: "https://drive.google.com/\u2026", ai_song: "FALSE", ai_beat: "FALSE", ai_vocal: "FALSE" })[c[0]] || ""), ...VERSIONS.map((v) => v === "Lofi" || v === "Remix" ? "x" : "")]
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(help);
  ws2["!cols"] = [{ wch: 28 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(wb, ws2, "H\u01B0\u1EDBng d\u1EABn");
  XLSX.writeFile(wb, "VIEENT-phai-sinh-lo-mau.xlsx");
}
function parseBatchRows(rows) {
  let hi = -1, map = {}, vmap = {};
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const m = {}, vm = {};
    (rows[i] || []).forEach((c, ci) => {
      const n = norm2(c);
      const k = BALIAS[n];
      if (k && !(k in m)) m[k] = ci;
      if (VCOL[n] && !(VCOL[n] in vm)) vm[VCOL[n]] = ci;
    });
    if ("orig_title" in m && Object.keys(vm).length >= 1) {
      hi = i;
      map = m;
      vmap = vm;
      break;
    }
  }
  if (hi < 0) return null;
  const warnings = [], tracks = [];
  const get = (r, k) => k in map ? String(r[map[k]] ?? "").trim() : "";
  let rowsRead = 0, noTick = 0;
  for (let ri = hi + 1; ri < rows.length; ri++) {
    const r = rows[ri] || [];
    const line = ri + 1;
    if (!get(r, "orig_title") && !get(r, "orig_artist")) continue;
    if (/^v[ií] d[uụ]|^example/i.test(String(r[0] ?? "").trim())) continue;
    rowsRead++;
    const vs = VERSIONS.filter((v) => v in vmap && tickOn(r[vmap[v]]));
    if (!vs.length) {
      noTick++;
      warnings.push(`${L("D\xF2ng")} ${line}: ${L("ch\u01B0a tick phi\xEAn b\u1EA3n n\xE0o, b\u1ECF qua.")}`);
      continue;
    }
    const d = dateOf(get(r, "release_date"));
    if (d === null) warnings.push(`${L("D\xF2ng")} ${line}: ${L("ng\xE0y ph\xE1t h\xE0nh kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c, b\u1ECF qua.")}`);
    const lk = {};
    for (const k of ["orig_link", "link_audio", "link_artwork"]) {
      const x = link2(get(r, k));
      if (x === null) {
        warnings.push(`${L("D\xF2ng")} ${line}: ${L("link kh\xF4ng h\u1EE3p l\u1EC7")} (${k}).`);
        lk[k] = "";
      } else lk[k] = x;
    }
    const a = aiFrom(get, r);
    if (a.bad) warnings.push(`${L("D\xF2ng")} ${line}: ${L("kh\xF4ng hi\u1EC3u m\u1EE5c AI Tagging \u2014 h\xE3y ch\u1ECDn l\u1EA1i tr\xEAn form.")}`);
    if (a.ai?.level === "all") warnings.push(`${L("D\xF2ng")} ${line}: ${L("VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI.")}`);
    for (const v of vs) {
      if (tracks.length >= MAX_TRACKS) break;
      const t = emptyTrack();
      t.own_original = true;
      t.version = v;
      t.orig_title = get(r, "orig_title");
      t.orig_artist = get(r, "orig_artist");
      t.orig_did = get(r, "orig_did");
      t.orig_link = lk.orig_link;
      t.orig_upc = get(r, "orig_upc").replace(/\D/g, "").slice(0, 14);
      t.orig_isrc = get(r, "orig_isrc").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      ["featuring", "composer", "lyricist", "producer", "mixer", "genre"].forEach((k) => {
        t[k] = get(r, k);
      });
      t.artist = get(r, "artist") || t.orig_artist;
      t.ten_bai = autoName(t.orig_title, v);
      t.release_date = d || "";
      t.link_audio = lk.link_audio;
      t.link_artwork = lk.link_artwork;
      t.ai_tagging = a.ai;
      t.album_name = get(r, "album");
      tracks.push(t);
    }
  }
  if (!tracks.length) return { error: L("Kh\xF4ng c\xF3 d\xF2ng n\xE0o c\xF3 tick phi\xEAn b\u1EA3n.") };
  if (tracks.length >= MAX_TRACKS) warnings.push(`${L("Ch\u1EC9 \u0111\u1ECDc")} ${MAX_TRACKS} ${L("b\u1EA3n \u0111\u1EA7u ti\xEAn.")}`);
  return { batch: true, tracks, main: { title: "", artist: "", did: "", link: "" }, warnings, stats: { total: tracks.length, own: tracks.length, others: rowsRead } };
}
function parseRows(rows, formMain) {
  let hi = -1, map = {};
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const m = {};
    (rows[i] || []).forEach((c, ci) => {
      const k = ALIAS2[norm2(c)];
      if (k && !(k in m)) m[k] = ci;
    });
    if (Object.keys(m).length >= 4 && "ten_bai" in m) {
      hi = i;
      map = m;
      break;
    }
  }
  if (hi < 0) return { error: L("Kh\xF4ng nh\u1EADn ra d\xF2ng ti\xEAu \u0111\u1EC1. H\xE3y d\xF9ng file Excel m\u1EABu (n\xFAt t\u1EA3i m\u1EABu) v\xE0 gi\u1EEF nguy\xEAn t\xEAn c\xE1c c\u1ED9t.") };
  const warnings = [];
  const get = (r, k) => k in map ? String(r[map[k]] ?? "").trim() : "";
  const data = rows.slice(hi + 1).map((r, i) => ({ r, line: hi + 2 + i })).filter(({ r }) => (r || []).some((c) => String(c ?? "").trim()));
  if (!data.length) return { error: L("File kh\xF4ng c\xF3 d\xF2ng d\u1EEF li\u1EC7u n\xE0o.") };
  const first = data.find(({ r }) => get(r, "original_title"));
  const main = formMain.title ? formMain : first ? { title: get(first.r, "original_title"), artist: get(first.r, "original_artist"), did: get(first.r, "original_did"), link: link2(get(first.r, "original_link")) || "" } : formMain;
  const mk = norm2(main.title) + "|" + norm2(main.artist);
  const tracks = [];
  const others = /* @__PURE__ */ new Set();
  let mainFill = null;
  for (const { r, line } of data.slice(0, MAX_TRACKS)) {
    const t = emptyTrack();
    ["ten_bai", "artist", "featuring", "composer", "lyricist", "producer", "mixer", "genre", "lyrics", "note"].forEach((k) => {
      t[k] = get(r, k);
    });
    const v = get(r, "version");
    t.version = versionOf(v);
    if (t.version === "Kh\xE1c" && v) t.note = (t.note ? t.note + " \xB7 " : "") + "Phi\xEAn b\u1EA3n ghi trong Excel: " + v;
    if (v && !VERSIONS.includes(t.version)) t.version = "Kh\xE1c";
    const d = dateOf(get(r, "release_date"));
    if (d === null) {
      warnings.push(`${L("D\xF2ng")} ${line}: ${L("ng\xE0y ph\xE1t h\xE0nh kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c, b\u1ECF qua.")}`);
      t.release_date = "";
    } else t.release_date = d;
    for (const k of ["link_audio", "link_artwork"]) {
      const x = link2(get(r, k));
      if (x === null) {
        warnings.push(`${L("D\xF2ng")} ${line}: ${L("link kh\xF4ng h\u1EE3p l\u1EC7")} (${k === "link_audio" ? "audio" : "artwork"}).`);
        t[k] = "";
      } else t[k] = x;
    }
    const a = aiFrom(get, r);
    if (a.bad) warnings.push(`${L("D\xF2ng")} ${line}: ${L("kh\xF4ng hi\u1EC3u m\u1EE5c AI Tagging \u2014 h\xE3y ch\u1ECDn l\u1EA1i tr\xEAn form.")}`);
    t.ai_tagging = a.ai;
    if (a.ai?.level === "all") warnings.push(`${L("D\xF2ng")} ${line}: ${L("VIEENT kh\xF4ng nh\u1EADn s\u1EA3n ph\u1EA9m 100% AI.")}`);
    const ot = get(r, "original_title"), oa = get(r, "original_artist");
    if (ot || oa) {
      const k = norm2(ot || main.title) + "|" + norm2(oa || main.artist);
      if (k === mk) {
        if (!mainFill) mainFill = { did: get(r, "original_did"), link: link2(get(r, "original_link")) || "" };
      } else {
        t.own_original = true;
        t.orig_title = ot;
        t.orig_artist = oa;
        t.orig_did = get(r, "original_did");
        t.orig_link = link2(get(r, "original_link")) || "";
        others.add(k);
      }
    }
    if (!t.ten_bai) t.ten_bai = autoName(t.own_original ? t.orig_title : main.title, t.version);
    t.album_name = get(r, "album");
    tracks.push(t);
  }
  if (data.length > MAX_TRACKS) warnings.push(`${L("Ch\u1EC9 \u0111\u1ECDc")} ${MAX_TRACKS} ${L("d\xF2ng \u0111\u1EA7u ti\xEAn.")}`);
  return { tracks, main, mainFill, warnings, stats: { total: tracks.length, own: tracks.filter((t) => t.own_original).length, others: others.size } };
}
function ExcelImport({ f, setF }) {
  const [res, setRes] = useState6(null);
  const [busy, setBusy] = useState6(false);
  const [err, setErr] = useState6("");
  const input = useRef3(null);
  const btn2 = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setRes(null);
    if (file.size > 3 * 1048576) {
      setErr(L("File qu\xE1 l\u1EDBn (t\u1ED1i \u0111a 3 MB)."));
      return;
    }
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellNF: true });
      const names = wb.SheetNames.slice().sort((a) => a === "B\u1EA3n ph\xE1i sinh" ? -1 : 0);
      let out = null;
      for (const name of names) {
        const sh = wb.Sheets[name];
        const rows = patchDateCells(XLSX, sh, XLSX.utils.sheet_to_json(sh, { header: 1, raw: false, defval: "" }));
        const r = parseBatchRows(rows) || parseRows(rows, { title: f.original_title, artist: f.original_artist, did: f.original_did, link: f.original_link });
        if (!r.error) {
          out = r;
          break;
        }
        out = out || r;
      }
      if (out?.error) setErr(out.error);
      else setRes({ ...out, fileName: file.name });
    } catch (x) {
      setErr(L("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c file Excel n\xE0y.") + " " + (x?.message || ""));
    }
    setBusy(false);
  }
  function apply() {
    if (!res) return;
    setF((o) => {
      const blank = (t) => !t.version && !t.artist && !t.link_audio && !t.orig_title && (!t.ten_bai || t.ten_bai === o.original_title);
      const keep = o.tracks.filter((t) => !blank(t));
      const lastR = [...keep].reverse().find((t) => rightsUsed(t.rights));
      const add = res.tracks.slice(0, Math.max(0, MAX_TRACKS - keep.length)).map((t) => lastR && !rightsUsed(t.rights) ? { ...t, rights: JSON.parse(JSON.stringify(lastR.rights)) } : t);
      const g = applyAlbumNames(add);
      const next = { ...o, tracks: [...keep, ...g.tracks], albums: [...o.albums || [], ...g.albums] };
      if (res.batch) {
        if (o.batch_type === "song") next.batch_type = "chuyen_net";
        return next;
      }
      if (!o.original_title) {
        next.original_title = res.main.title;
        next.original_artist = res.main.artist;
      }
      if (!next.original_did && (res.mainFill?.did || res.main.did)) next.original_did = res.mainFill?.did || res.main.did;
      if (!next.original_link && (res.mainFill?.link || res.main.link)) next.original_link = res.mainFill?.link || res.main.link;
      return next;
    });
    setRes(null);
  }
  return /* @__PURE__ */ jsxs7("div", { style: { border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "4px 0 10px", background: "#fafafa" }, children: [
    /* @__PURE__ */ jsxs7("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [
      /* @__PURE__ */ jsx7("b", { style: { fontSize: 13.5 }, children: L("Nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc?") }),
      /* @__PURE__ */ jsx7("button", { type: "button", style: btn2, onClick: () => (f.batch_type !== "song" ? downloadBatchTemplate(f.batch_type) : downloadTemplate()).catch((x) => setErr(x.message)), children: L("\u2B07 T\u1EA3i file Excel m\u1EABu") }),
      /* @__PURE__ */ jsx7("button", { type: "button", style: btn2, disabled: busy, onClick: () => input.current?.click(), children: busy ? L("\u0110ang \u0111\u1ECDc\u2026") : L("\u2B06 Nh\u1EADp t\u1EEB Excel") }),
      /* @__PURE__ */ jsx7("input", { ref: input, type: "file", accept: ".xlsx,.xls,.csv", style: { display: "none" }, onChange: pick })
    ] }),
    /* @__PURE__ */ jsx7("div", { style: { ...hintS, marginTop: 4 }, children: f.batch_type !== "song" ? L("M\u1ED7i d\xF2ng Excel l\xE0 M\u1ED8T B\xC0I G\u1ED0C; tick (x) c\xE1c phi\xEAn b\u1EA3n mu\u1ED1n ph\xE1t h\xE0nh, m\u1ED7i d\u1EA5u x t\u1EA1o m\u1ED9t b\u1EA3n ph\xE1i sinh. Nh\u1EADp xong b\u1EA1n v\u1EABn xem v\xE0 s\u1EEDa t\u1EEBng b\u1EA3n b\xEAn d\u01B0\u1EDBi.") : L("M\u1ED7i d\xF2ng Excel l\xE0 m\u1ED9t b\u1EA3n ph\xE1i sinh v\xE0 c\xF3 th\u1EC3 thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c kh\xE1c nhau. Nh\u1EADp xong b\u1EA1n v\u1EABn xem v\xE0 s\u1EEDa t\u1EEBng b\u1EA3n b\xEAn d\u01B0\u1EDBi, r\u1ED3i t\u1EA3i file audio l\xEAn.") }),
    err && /* @__PURE__ */ jsxs7("div", { style: { color: "#a01818", fontSize: 13, marginTop: 6 }, children: [
      "\u26A0\uFE0F ",
      err
    ] }),
    res && /* @__PURE__ */ jsxs7("div", { style: { marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }, children: [
      /* @__PURE__ */ jsxs7("div", { children: [
        "\u2705 ",
        /* @__PURE__ */ jsx7("b", { children: res.fileName }),
        ": ",
        res.stats.total,
        " ",
        L("b\u1EA3n ph\xE1i sinh"),
        res.stats.own ? ` \xB7 ${res.stats.own} ${L("b\u1EA3n thu\u1ED9c b\xE0i g\u1ED1c kh\xE1c")} (${res.stats.others} ${L("b\xE0i g\u1ED1c kh\xE1c nhau")})` : "",
        "."
      ] }),
      /* @__PURE__ */ jsxs7("div", { style: { maxHeight: 150, overflowY: "auto", margin: "6px 0", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }, children: [
        res.batch && /* @__PURE__ */ jsxs7("div", { children: [
          res.stats.others,
          " ",
          L("b\xE0i g\u1ED1c"),
          " \u2192 ",
          res.stats.total,
          " ",
          L("b\u1EA3n ph\xE1i sinh")
        ] }),
        res.tracks.slice(0, 40).map((t, i) => /* @__PURE__ */ jsxs7("div", { children: [
          i + 1,
          ". ",
          t.ten_bai || "\u2014",
          " \xB7 ",
          t.version || "?",
          " \xB7 ",
          t.artist || "?",
          t.own_original ? ` \xB7 \u2190 ${t.orig_artist} \u2013 ${t.orig_title}` : ""
        ] }, i))
      ] }),
      res.warnings.length > 0 && /* @__PURE__ */ jsxs7("ul", { style: { margin: "4px 0", paddingLeft: 18, color: "#9a5b00" }, children: [
        res.warnings.slice(0, 10).map((w, i) => /* @__PURE__ */ jsx7("li", { children: w }, i)),
        res.warnings.length > 10 && /* @__PURE__ */ jsx7("li", { children: "\u2026" })
      ] }),
      /* @__PURE__ */ jsxs7("div", { style: { display: "flex", gap: 8 }, children: [
        /* @__PURE__ */ jsx7("button", { type: "button", style: { ...btn2, background: OR, color: "#fff", border: "none" }, onClick: apply, children: L("Th\xEAm v\xE0o form") }),
        /* @__PURE__ */ jsx7("button", { type: "button", style: btn2, onClick: () => setRes(null), children: L("Hu\u1EF7") })
      ] })
    ] })
  ] });
}

// lib/PhaiSinhText.js
import { useMemo as useMemo2, useState as useState7 } from "react";
import { jsx as jsx8, jsxs as jsxs8 } from "react/jsx-runtime";
var TARGETS = [
  ["artist", "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y"],
  ["featuring", "Feature Artist"],
  ["composer", "Composer"],
  ["lyricist", "Lyricist"],
  ["producer", "Producer"],
  ["mixer", "Mixer"],
  ["genre", "Th\u1EC3 lo\u1EA1i"],
  ["album", "Album / EP"],
  ["note", "Ghi ch\xFA (gi\u1EEF l\u1EA1i d\u1EA1ng ch\u1EEF)"],
  ["skip", "B\u1ECF qua"]
];
var LS = "ps_text_alias_v1";
var loadMap = () => {
  try {
    return JSON.parse(localStorage.getItem(LS) || "{}") || {};
  } catch {
    return {};
  }
};
var saveMap = (m) => {
  try {
    localStorage.setItem(LS, JSON.stringify(m));
  } catch {
  }
};
function splitBlocks(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n").map((s) => s.trim());
  const blocks = [];
  let cur2 = [];
  const push = () => {
    if (cur2.length) blocks.push(cur2);
    cur2 = [];
  };
  const hasColon = (s) => /^[^:：]{1,40}[:：]/.test(s);
  for (const ln of lines) {
    if (!ln) {
      push();
      continue;
    }
    if (cur2.length && !hasColon(ln) && cur2.some(hasColon) && hasColon(cur2[cur2.length - 1])) push();
    cur2.push(ln);
  }
  push();
  return blocks;
}
var join = (a, b) => a ? a + ", " + b : b;
function parseTextBlocks(text, userMap = {}) {
  const warnings = [], tracks = [], unknown = /* @__PURE__ */ new Map();
  const numbered = isNumberedTemplate(text);
  const blocks = numbered ? splitNumbered(text) : splitBlocks(text);
  blocks.forEach((lines, bi) => {
    const t = emptyTrack();
    const notes = [];
    const tk = tokenize(lines, { numbered, userMap });
    let titleSet = false;
    const loose = tk.loose.filter((x) => !HEADING.test(x));
    if (!tk.entries.some((en) => (keysOf(en.label, userMap) || []).includes("title")) && loose.length) {
      t.ten_bai = loose[0];
      titleSet = true;
      loose.shift();
    }
    notes.push(...loose);
    for (const en of tk.entries) {
      const label = en.label, val = en.val;
      const keys = keysOf(label, userMap);
      if (!keys) {
        if (!val && !en.extra.length) continue;
        const u = unknown.get(norm(label)) || { label, count: 0, sample: val || en.extra[0] || "" };
        u.count++;
        unknown.set(norm(label), u);
        continue;
      }
      if (!val && !en.extra.length) continue;
      for (const k of keys) {
        if (k === "skip") continue;
        if (k === "title") {
          t.ten_bai = val;
          titleSet = true;
        } else if (k === "album") t.album_name = val;
        else if (k === "lyrics") {
          const lw = lyricsOrWriter(en);
          if (lw.kind === "lyrics") t.lyrics = lw.text;
          else if (lw.kind === "writer") t.lyricist = t.lyricist ? join(t.lyricist, lw.text) : lw.text;
        } else if (k === "release") {
          const r = parseRelease(val);
          if (!r.ok) warnings.push(`${L("B\xE0i")} ${bi + 1}: ${L("kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c ng\xE0y gi\u1EDD ph\xE1t h\xE0nh")} "${val}"`);
          if (r.date) t.release_date = r.date;
          if (r.time) t.release_time = r.time;
        } else if (k === "version") {
          const v = VERSIONS.find((x) => norm(x) === norm(val) || norm(val).includes(norm(x).slice(0, 4)));
          t.version = v || "Kh\xE1c";
        } else if (k === "link_audio" || k === "link_artwork") {
          const u = firstLink(val);
          if (u) t[k] = u;
          else if (val) warnings.push(`${L("B\xE0i")} ${bi + 1}: ${L("link kh\xF4ng h\u1EE3p l\u1EC7")} (${label})`);
        } else if (k === "note_demo" || k === "note_design" || k === "note_mv") {
          notes.push(`${NOTE_LABEL[k]}: ${val}`);
        } else if (NOTE_LABEL[k]) notes.push(`${NOTE_LABEL[k]}: ${val}`);
        else if (k === "note") notes.push(keys.length === 1 && ALIAS[norm(cleanLabel(label))] === "note" ? val : `${label}: ${val}`);
        else t[k] = t[k] ? join(t[k], val) : val;
      }
      if (!keys.includes("lyrics") && en.extra.length) notes.push(...en.extra.filter(Boolean));
    }
    if (notes.length) t.note = notes.join(" \xB7 ");
    if (!t.ten_bai) {
      warnings.push(`${L("B\xE0i")} ${bi + 1}: ${L("kh\xF4ng c\xF3 t\xEAn b\xE0i, b\u1ECF qua.")}`);
      return;
    }
    tracks.push(t);
  });
  if (tracks.length > MAX_TRACKS) warnings.push(`${L("Ch\u1EC9 \u0111\u1ECDc")} ${MAX_TRACKS} ${L("b\xE0i \u0111\u1EA7u ti\xEAn.")}`);
  return { tracks: tracks.slice(0, MAX_TRACKS), warnings, unknown: [...unknown.values()], blocks: blocks.length };
}
function TextImport({ f, setF }) {
  const [open, setOpen] = useState7(false);
  const [text, setText] = useState7("");
  const [map, setMap] = useState7(() => typeof window === "undefined" ? {} : loadMap());
  const [ver, setVer] = useState7("");
  const [done, setDone] = useState7("");
  const res = useMemo2(() => text.trim() ? parseTextBlocks(text, map) : null, [text, map]);
  const btn2 = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
  function setLabel(label, target) {
    const next = { ...map, [norm(label)]: target };
    setMap(next);
    saveMap(next);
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
      const g = applyAlbumNames(add);
      return { ...o, tracks: [...keep, ...g.tracks], albums: [...o.albums || [], ...g.albums] };
    });
    setDone(`${res.tracks.length} ${L("b\xE0i \u0111\xE3 th\xEAm v\xE0o form.")}`);
    setText("");
    setOpen(false);
  }
  const inp2 = { width: "100%", boxSizing: "border-box", border: "1px solid #ddd", borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit" };
  return /* @__PURE__ */ jsxs8("div", { style: { border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "4px 0 10px", background: "#fafafa" }, children: [
    /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [
      /* @__PURE__ */ jsx8("b", { style: { fontSize: 13.5 }, children: L("C\xF3 s\u1EB5n danh s\xE1ch d\u1EA1ng ch\u1EEF?") }),
      /* @__PURE__ */ jsx8("button", { type: "button", style: btn2, onClick: () => {
        setOpen((v) => !v);
        setDone("");
      }, children: open ? L("\u0110\xF3ng") : L("\u{1F4CB} D\xE1n v\u0103n b\u1EA3n") }),
      done && /* @__PURE__ */ jsxs8("span", { style: { fontSize: 13, color: "#1a7a3a" }, children: [
        "\u2705 ",
        done
      ] })
    ] }),
    open && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 8 }, children: [
      /* @__PURE__ */ jsx8("div", { style: { ...hintS, marginTop: 0 }, children: L("M\u1ED7i b\xE0i m\u1ED9t kh\u1ED1i, c\xE1ch nhau m\u1ED9t d\xF2ng tr\u1ED1ng. D\xF2ng \u0111\u1EA7u l\xE0 t\xEAn b\xE0i, c\xE1c d\xF2ng sau d\u1EA1ng 'Nh\xE3n: n\u1ED9i dung' (Main artist, Composer, Producer, Mixer, Ph\xE1t h\xE0nh\u2026).") }),
      /* @__PURE__ */ jsx8("textarea", { style: { ...inp2, minHeight: 150 }, value: text, onChange: (e) => {
        setText(e.target.value);
        setDone("");
      }, placeholder: "\u0110\u01B0\u1EDDng Bu\u1ED3n Em Nh\xE9\nMain artist: \u2026\nComposer: \u2026\nProducer, Mixer: \u2026\nPh\xE1t h\xE0nh: 19:19 ng\xE0y 23.01.27" }),
      res && /* @__PURE__ */ jsxs8("div", { style: { marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }, children: [
        res.unknown.length > 0 && /* @__PURE__ */ jsxs8("div", { style: { border: "1px solid #f0c27a", background: "#fff8ec", borderRadius: 8, padding: "6px 10px", marginBottom: 6 }, children: [
          /* @__PURE__ */ jsx8("b", { children: L("Nh\xE3n ch\u01B0a nh\u1EADn ra \u2014 ch\u1ECDn m\u1ED9t l\u1EA7n, \xE1p d\u1EE5ng cho m\u1ECDi b\xE0i:") }),
          res.unknown.map((u) => /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 }, children: [
            /* @__PURE__ */ jsxs8("span", { children: [
              "\u201C",
              u.label,
              "\u201D ",
              /* @__PURE__ */ jsxs8("span", { style: hintS, children: [
                "(",
                u.count,
                " ",
                L("l\u1EA7n"),
                " \xB7 vd: ",
                u.sample.slice(0, 30),
                ")"
              ] }),
              " \u2192"
            ] }),
            /* @__PURE__ */ jsxs8("select", { style: { ...inp2, width: "auto" }, value: "", onChange: (e) => e.target.value && setLabel(u.label, e.target.value), children: [
              /* @__PURE__ */ jsx8("option", { value: "", children: L("\u2014 ch\u1ECDn \u2014") }),
              TARGETS.map(([k, n]) => /* @__PURE__ */ jsx8("option", { value: k, children: L(n) }, k))
            ] })
          ] }, u.label))
        ] }),
        /* @__PURE__ */ jsxs8("div", { children: [
          "\u2705 ",
          /* @__PURE__ */ jsx8("b", { children: res.tracks.length }),
          " ",
          L("b\xE0i \u0111\u1ECDc \u0111\u01B0\u1EE3c"),
          " (",
          res.blocks,
          " ",
          L("kh\u1ED1i"),
          ")"
        ] }),
        /* @__PURE__ */ jsx8("div", { style: { maxHeight: 170, overflowY: "auto", margin: "6px 0", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }, children: res.tracks.slice(0, 40).map((t, i) => /* @__PURE__ */ jsxs8("div", { children: [
          i + 1,
          ". ",
          /* @__PURE__ */ jsx8("b", { children: t.ten_bai }),
          " \xB7 ",
          t.artist || "?",
          t.composer ? ` \xB7 \u270D ${t.composer}` : "",
          t.producer ? ` \xB7 \u{1F39B} ${t.producer}` : "",
          t.mixer && t.mixer !== t.producer ? ` \xB7 mix ${t.mixer}` : "",
          t.release_date ? ` \xB7 ${t.release_date}` : "",
          t.release_time ? ` ${t.release_time}` : ""
        ] }, i)) }),
        res.warnings.length > 0 && /* @__PURE__ */ jsx8("ul", { style: { margin: "4px 0", paddingLeft: 18, color: "#9a5b00" }, children: res.warnings.slice(0, 10).map((w, i) => /* @__PURE__ */ jsx8("li", { children: w }, i)) }),
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }, children: [
          /* @__PURE__ */ jsx8("span", { children: L("Phi\xEAn b\u1EA3n cho c\u1EA3 lo\u1EA1t (n\u1EBFu ch\u01B0a ghi):") }),
          /* @__PURE__ */ jsxs8("select", { style: { ...inp2, width: "auto" }, value: ver, onChange: (e) => setVer(e.target.value), children: [
            /* @__PURE__ */ jsx8("option", { value: "", children: L("\u2014 \u0111\u1EC3 tr\u1ED1ng, ch\u1ECDn sau \u2014") }),
            VERSIONS.map((v) => /* @__PURE__ */ jsx8("option", { value: v, children: v }, v))
          ] }),
          /* @__PURE__ */ jsx8("button", { type: "button", disabled: !res.tracks.length, style: { ...btn2, background: OR, color: "#fff", border: "none" }, onClick: apply, children: L("Th\xEAm v\xE0o form") }),
          /* @__PURE__ */ jsx8("button", { type: "button", style: btn2, onClick: () => {
            setText("");
          }, children: L("Xo\xE1") })
        ] })
      ] })
    ] })
  ] });
}

// lib/PhaiSinhHistory.js
import { useState as useState8 } from "react";
import { jsx as jsx9, jsxs as jsxs9 } from "react/jsx-runtime";
var EMAIL2 = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var ICON = { ticket: "\u2705", rejected: "\u26D4", waiting: "\u23F3" };
var btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
function PhaiSinhHistory({ label, email, parent, onParent }) {
  const [items, setItems] = useState8(null);
  const [busy, setBusy] = useState8(false);
  const [err, setErr] = useState8("");
  const [open, setOpen] = useState8("");
  const ok = !!label.trim() && EMAIL2.test(email.trim());
  async function load() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/phai-sinh-form/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      setItems(j.items || []);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }
  if (!ok && !parent) return null;
  return /* @__PURE__ */ jsxs9("div", { style: { border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "12px 0 0", background: "#fafafa" }, children: [
    parent ? /* @__PURE__ */ jsxs9("div", { style: { fontSize: 14 }, children: [
      "\u{1F4CE} ",
      L("Form n\xE0y s\u1EBD \u0111\u01B0\u1EE3c th\xEAm v\xE0o l\xF4"),
      " ",
      /* @__PURE__ */ jsx9("b", { children: parent }),
      " ",
      /* @__PURE__ */ jsx9("button", { type: "button", style: { ...btn, marginLeft: 8, padding: "3px 10px" }, onClick: () => onParent(""), children: L("B\u1ECF") })
    ] }) : /* @__PURE__ */ jsxs9("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [
      /* @__PURE__ */ jsx9("b", { style: { fontSize: 13.5 }, children: L("\u0110\xE3 g\u1EEDi form tr\u01B0\u1EDBc \u0111\xF3?") }),
      /* @__PURE__ */ jsx9("button", { type: "button", style: btn, disabled: busy, onClick: load, children: busy ? L("\u0110ang t\xECm\u2026") : L("\u{1F4C2} Xem c\xE1c form \u0111\xE3 g\u1EEDi") }),
      /* @__PURE__ */ jsx9("span", { style: hintS, children: L("(d\xF9ng \u0111\xFAng Label v\xE0 email \u0111\xE3 d\xF9ng tr\u01B0\u1EDBc \u0111\xF3)") })
    ] }),
    err && /* @__PURE__ */ jsxs9("div", { style: { color: "#a01818", fontSize: 13, marginTop: 6 }, children: [
      "\u26A0\uFE0F ",
      err
    ] }),
    !parent && items && !items.length && /* @__PURE__ */ jsx9("div", { style: { ...hintS, marginTop: 6 }, children: L("Kh\xF4ng t\xECm th\u1EA5y form n\xE0o v\u1EDBi Label v\xE0 email n\xE0y.") }),
    !parent && items?.map((it) => {
      const c = { ticket: 0, rejected: 0, waiting: 0 };
      it.rows.forEach((x) => {
        c[x.state]++;
      });
      return /* @__PURE__ */ jsxs9("div", { style: { borderTop: "1px solid #eee", marginTop: 8, paddingTop: 6, fontSize: 13.5 }, children: [
        /* @__PURE__ */ jsxs9("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [
          /* @__PURE__ */ jsxs9("span", { children: [
            /* @__PURE__ */ jsx9("b", { children: it.code }),
            " \xB7 ",
            new Date(it.created_at).toLocaleDateString(),
            " \xB7 ",
            it.count,
            " ",
            L("b\u1EA3n"),
            " \u2014 \u2705 ",
            c.ticket,
            " \xB7 \u23F3 ",
            c.waiting,
            " \xB7 \u26D4 ",
            c.rejected
          ] }),
          /* @__PURE__ */ jsxs9("span", { style: { display: "flex", gap: 6 }, children: [
            /* @__PURE__ */ jsx9("button", { type: "button", style: { ...btn, fontWeight: 600 }, onClick: () => setOpen(open === it.code ? "" : it.code), children: open === it.code ? L("\u1EA8n") : L("Xem t\u1EEBng b\u1EA3n") }),
            /* @__PURE__ */ jsx9("button", { type: "button", style: btn, onClick: () => onParent(it.code), children: L("\u2795 G\u1EEDi th\xEAm v\xE0o l\xF4 n\xE0y") })
          ] })
        ] }),
        open === it.code && /* @__PURE__ */ jsx9("div", { style: { maxHeight: 220, overflowY: "auto", margin: "6px 0", background: "#fff", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px" }, children: it.rows.map((x, i) => /* @__PURE__ */ jsxs9("div", { children: [
          ICON[x.state],
          " ",
          x.title,
          x.version ? ` (${x.version})` : "",
          x.reason ? /* @__PURE__ */ jsxs9("span", { style: { color: "#a01818" }, children: [
            " \u2014 ",
            x.reason
          ] }) : null
        ] }, i)) })
      ] }, it.code);
    })
  ] });
}

// lib/PhaiSinhRightsEditor.js
import { useState as useState9 } from "react";
import { Fragment as Fragment4, jsx as jsx10, jsxs as jsxs10 } from "react/jsx-runtime";
var box = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "11px 16px 11px 12px", background: "#fff", border: `1px solid ${on ? OR : "#f5d9c3"}`, borderRadius: 12, cursor: "pointer", flex: "1 1 200px", minWidth: 0, maxWidth: "100%", boxSizing: "border-box", fontWeight: 700, fontSize: 14.5 });
function Check({ on, onChange, label, sub, fit }) {
  return /* @__PURE__ */ jsxs10("label", { style: fit ? { ...box(on), flex: "1 1 max-content" } : box(on), children: [
    /* @__PURE__ */ jsx10("input", { type: "checkbox", checked: on, onChange: (e) => onChange(e.target.checked), style: { width: 20, height: 20, accentColor: OR, flexShrink: 0 } }),
    /* @__PURE__ */ jsxs10("span", { style: { minWidth: 0, overflowWrap: "anywhere" }, children: [
      label,
      sub && /* @__PURE__ */ jsx10("span", { style: { display: "block", fontWeight: 400, fontSize: 13, color: "#666" }, children: sub })
    ] })
  ] });
}
var h = { fontWeight: 700, margin: "12px 0 8px", fontSize: 14, display: "block" };
var dateS = { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" };
function RightsEditor({ r, setR, inboxKey = "", withImage = false, mode = "full" }) {
  const set = (patch) => setR({ ...r, ...patch });
  const tog = (grp, key, on) => {
    const other = grp === "owned" ? "licensed" : "owned";
    setR({ ...r, [grp]: { ...r[grp] || {}, [key]: on }, [other]: on ? { ...r[other] || {}, [key]: false } : r[other] || {} });
  };
  const anyLic = RIGHTS.some((x) => r.licensed?.[x.key]);
  const full = mode === "full";
  return /* @__PURE__ */ jsxs10("div", { children: [
    full && /* @__PURE__ */ jsxs10(Fragment4, { children: [
      /* @__PURE__ */ jsx10("div", { style: { ...h, marginTop: 0 }, children: L("C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:") }),
      /* @__PURE__ */ jsx10("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: RIGHTS.map((x) => /* @__PURE__ */ jsx10(Check, { on: !!r.owned?.[x.key], onChange: (on) => tog("owned", x.key, on), label: x.vi, sub: rsub(x) }, x.key)) }),
      /* @__PURE__ */ jsx10("div", { style: h, children: L("C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:") }),
      /* @__PURE__ */ jsx10("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: RIGHTS.map((x) => /* @__PURE__ */ jsx10(Check, { on: !!r.licensed?.[x.key], onChange: (on) => tog("licensed", x.key, on), label: x.vi, sub: rsub(x) }, x.key)) })
    ] }),
    anyLic && mode !== "term" && /* @__PURE__ */ jsxs10("div", { children: [
      /* @__PURE__ */ jsx10("label", { style: { ...h, marginTop: full ? 12 : 0 }, children: L("Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3):") }),
      /* @__PURE__ */ jsx10("textarea", { style: { ...inp, minHeight: 56 }, value: r.proof || "", maxLength: 600, onChange: (e) => set({ proof: e.target.value }) }),
      /* @__PURE__ */ jsx10(LinkChips, { text: r.proof }),
      withImage && inboxKey && /* @__PURE__ */ jsx10("div", { style: { marginTop: 8 }, children: /* @__PURE__ */ jsx10(FileSlot, { inboxKey, field: "proof.image", label: L("Ho\u1EB7c t\u1EA3i l\xEAn \u1EA3nh ch\u1EE5p minh ch\u1EE9ng (n\u1EBFu c\xF3)"), hint: L("\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng"), value: r.proof_image || "", onChange: (v) => set({ proof_image: String(v || "").slice(0, 500) }) }) })
    ] }),
    anyLic && mode !== "term" && /* @__PURE__ */ jsxs10(Fragment4, { children: [
      /* @__PURE__ */ jsx10("div", { style: h, children: L("N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:") }),
      /* @__PURE__ */ jsxs10("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx10(Check, { fit: true, on: r.platforms === "all", onChange: (on) => set({ platforms: on ? "all" : "" }), label: L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng") }),
        /* @__PURE__ */ jsx10(Check, { fit: true, on: r.platforms === "some", onChange: (on) => set({ platforms: on ? "some" : "" }), label: L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn") })
      ] }),
      r.platforms === "some" && /* @__PURE__ */ jsx10("input", { style: { ...inp, marginTop: 8 }, placeholder: L("N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)"), value: r.platforms_note || "", maxLength: 300, onChange: (e) => set({ platforms_note: e.target.value }) })
    ] }),
    /* @__PURE__ */ jsx10("div", { style: h, children: L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:") }),
    /* @__PURE__ */ jsxs10("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" }, children: [
      /* @__PURE__ */ jsx10(Check, { fit: true, on: r.term === "perpetual", onChange: (on) => set({ term: on ? "perpetual" : "" }), label: L("V\u0129nh vi\u1EC5n") }),
      /* @__PURE__ */ jsx10(Check, { fit: true, on: r.term === "limited", onChange: (on) => set({ term: on ? "limited" : "" }), label: L("C\xF3 th\u1EDDi h\u1EA1n") })
    ] }),
    r.term === "limited" && /* @__PURE__ */ jsx10("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }, children: [["term_from", L("T\u1EEB ng\xE0y")], ["term_to", L("\u0110\u1EBFn ng\xE0y")]].map(([k, lab2]) => /* @__PURE__ */ jsxs10("label", { style: { flex: "1 1 160px", fontSize: 13, fontWeight: 700 }, children: [
      lab2,
      ":",
      /* @__PURE__ */ jsx10("input", { type: "date", value: r[k] || "", min: k === "term_to" ? r.term_from || void 0 : void 0, onChange: (e) => set({ [k]: e.target.value }), style: dateS })
    ] }, k)) })
  ] });
}
var ALL = (v) => ({ master: v, performing: v, publishing: v });
var kindOf = (r) => {
  if (!rightsUsed(r)) return "";
  const o = RIGHTS.every((x) => r.owned?.[x.key]) && !RIGHTS.some((x) => r.licensed?.[x.key]);
  const l = RIGHTS.every((x) => r.licensed?.[x.key]) && !RIGHTS.some((x) => r.owned?.[x.key]);
  return o ? "owned" : l ? "licensed" : "custom";
};
var chipS = (on) => ({ padding: "9px 12px", borderRadius: 10, border: `1px solid ${on ? OR : "#ddd"}`, background: on ? "rgba(242,106,15,.10)" : "#fff", color: on ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" });
var miniS = { padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", color: "#444", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" };
function VersionRights({ t, upd, inboxKey = "", hasPrev = false, onCopyPrev, onApplyAll, anyOther = false }) {
  const kind = kindOf(t.rights);
  const [custom, setCustom] = useState9(false);
  const mode = custom || kind === "custom" ? "custom" : kind;
  const pick = (k) => {
    if (k === "custom") {
      setCustom(true);
      return;
    }
    setCustom(false);
    const base = { ...t.rights, owned: ALL(k === "owned"), licensed: ALL(k === "licensed") };
    upd({ rights: k === "owned" ? { ...base, term: base.term || "perpetual" } : base });
  };
  const sum = rightsUsed(t.rights) ? rightsSummary(t.rights) : null;
  return /* @__PURE__ */ jsxs10("div", { id: "ps-version-rights", style: { border: `1px solid ${rightsUsed(t.rights) ? OR : "#e7d3c2"}`, borderRadius: 12, padding: "10px 12px", margin: "10px 0", background: "#fff" }, children: [
    /* @__PURE__ */ jsx10("div", { style: { fontWeight: 800, fontSize: 14, marginBottom: 6 }, children: L("T\xE1c quy\u1EC1n c\u1EE7a b\u1EA3n n\xE0y *") }),
    /* @__PURE__ */ jsxs10("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [
      /* @__PURE__ */ jsx10("button", { type: "button", style: chipS(mode === "owned"), onClick: () => pick("owned"), children: L("S\u1EDF h\u1EEFu c\u1EA3 3 quy\u1EC1n") }),
      /* @__PURE__ */ jsx10("button", { type: "button", style: chipS(mode === "licensed"), onClick: () => pick("licensed"), children: L("\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p c\u1EA3 3 quy\u1EC1n") }),
      /* @__PURE__ */ jsx10("button", { type: "button", style: chipS(mode === "custom"), onClick: () => pick("custom"), children: L("Tu\u1EF3 ch\u1EC9nh t\u1EEBng quy\u1EC1n") }),
      hasPrev && /* @__PURE__ */ jsx10("button", { type: "button", style: miniS, onClick: onCopyPrev, children: L("\u29C9 Gi\u1ED1ng b\u1EA3n tr\u01B0\u1EDBc") }),
      anyOther && rightsUsed(t.rights) && /* @__PURE__ */ jsx10("button", { type: "button", style: miniS, onClick: onApplyAll, children: L("\u29C9 \xC1p d\u1EE5ng cho t\u1EA5t c\u1EA3 c\xE1c b\u1EA3n") })
    ] }),
    sum && /* @__PURE__ */ jsxs10("div", { style: { ...hintS, marginTop: 6 }, children: [
      "\u2713 ",
      L("S\u1EDF h\u1EEFu"),
      ": ",
      sum.owned || "\u2014",
      " \xB7 ",
      L("\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p"),
      ": ",
      sum.licensed || "\u2014",
      sum.platforms ? ` \xB7 ${L("N\u1EC1n t\u1EA3ng")}: ${sum.platforms}` : "",
      " \xB7 ",
      L("Th\u1EDDi h\u1EA1n"),
      ": ",
      sum.term || "\u2014"
    ] }),
    mode && /* @__PURE__ */ jsxs10("div", { style: { background: "#fdf1e8", border: "1px solid #f5d9c3", borderRadius: 12, padding: 10, marginTop: 8 }, children: [
      /* @__PURE__ */ jsx10(RightsEditor, { r: t.rights, setR: (r) => upd({ rights: r }), inboxKey, withImage: mode !== "owned", mode: mode === "custom" ? "full" : mode === "licensed" ? "licensed" : "term" }),
      mode === "custom" && /* @__PURE__ */ jsxs10(Fragment4, { children: [
        /* @__PURE__ */ jsx10("label", { style: h, children: L("Ghi ch\xFA th\xEAm cho b\u1EA3n n\xE0y:") }),
        /* @__PURE__ */ jsx10("textarea", { style: { ...inp, minHeight: 50 }, value: t.rights_note || "", maxLength: 600, placeholder: L("vd: beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027"), onChange: (e) => upd({ rights_note: e.target.value }) })
      ] })
    ] })
  ] });
}

// lib/PhaiSinhAlbum.js
import { jsx as jsx11, jsxs as jsxs11 } from "react/jsx-runtime";
var smallBtn = { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "5px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13 };
function AlbumBlock({ n, album, count, original, batchType = "song", inboxKey, open, onToggle, upd, onAddSong, onSplit, children }) {
  const lockedLine = original?.title ? `${original.artist ? original.artist + " \u2013 " : ""}${original.title}` : "";
  return /* @__PURE__ */ jsxs11("div", { id: "ps-album-" + album.id, style: { border: `2px solid ${OR}`, borderRadius: 14, padding: 12, margin: "14px 0", background: "#fff8f2" }, children: [
    /* @__PURE__ */ jsxs11("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }, children: [
      /* @__PURE__ */ jsxs11("b", { style: { fontSize: 15, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: [
        "\u{1F4BF} ",
        album.kind,
        " ",
        n,
        ": ",
        album.name || /* @__PURE__ */ jsx11("span", { style: hintS, children: L("(ch\u01B0a \u0111\u1EB7t t\xEAn)") }),
        " ",
        /* @__PURE__ */ jsxs11("span", { style: hintS, children: [
          "\xB7 ",
          count,
          " ",
          L("b\xE0i")
        ] })
      ] }),
      /* @__PURE__ */ jsx11("button", { type: "button", onClick: onToggle, style: smallBtn, children: open ? L("\u25B2 Thu g\u1ECDn") : L("\u25BC M\u1EDF") })
    ] }),
    open && /* @__PURE__ */ jsxs11("div", { children: [
      batchType === "song" ? /* @__PURE__ */ jsxs11("div", { style: { ...hintS, margin: "6px 0" }, children: [
        "\u{1F512} ",
        L("B\xE0i g\u1ED1c (kh\xF3a theo ph\u1EA7n Th\xF4ng tin chung)"),
        ": ",
        lockedLine || "\u2014"
      ] }) : /* @__PURE__ */ jsxs11("div", { style: { border: "1px solid #f1d7c0", borderRadius: 10, padding: "6px 10px", margin: "6px 0", background: "#fffdfb" }, children: [
        /* @__PURE__ */ jsxs11("div", { style: { fontWeight: 700, fontSize: 13.5 }, children: [
          L("Album g\u1ED1c"),
          " ",
          /* @__PURE__ */ jsx11("span", { style: hintS, children: L("(n\u1EBFu b\xE0i g\u1ED1c ph\xE1t h\xE0nh theo album \u2014 m\u1ED7i b\xE0i v\u1EABn c\xF3 th\xF4ng tin b\xE0i g\u1ED1c ri\xEAng b\xEAn d\u01B0\u1EDBi)") })
        ] }),
        /* @__PURE__ */ jsxs11("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
          /* @__PURE__ */ jsx11("div", { style: { flex: "1 1 160px" }, children: /* @__PURE__ */ jsx11(Field, { label: L("UPC c\u1EE7a album g\u1ED1c"), children: /* @__PURE__ */ jsx11("input", { style: inp, inputMode: "numeric", value: album.orig_upc || "", maxLength: 14, onChange: (e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") }) }) }) }),
          /* @__PURE__ */ jsx11("div", { style: { flex: "2 1 260px" }, children: /* @__PURE__ */ jsx11(Field, { label: L("Link Spotify c\u1EE7a album g\u1ED1c"), children: /* @__PURE__ */ jsx11("input", { style: inp, value: album.orig_link || "", maxLength: 500, onChange: (e) => upd({ orig_link: e.target.value }), placeholder: "https://" }) }) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs11("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx11("div", { style: { flex: "2 1 240px" }, children: /* @__PURE__ */ jsx11(Field, { label: L("T\xEAn album / EP *"), children: /* @__PURE__ */ jsx11("input", { id: "ps-fld-album-" + album.id, style: inp, value: album.name, maxLength: 200, onChange: (e) => upd({ name: e.target.value }) }) }) }),
        /* @__PURE__ */ jsx11("div", { style: { flex: "1 1 120px" }, children: /* @__PURE__ */ jsx11(Field, { label: L("Lo\u1EA1i *"), children: /* @__PURE__ */ jsx11("select", { style: inp, value: album.kind, onChange: (e) => upd({ kind: e.target.value }), children: ALBUM_KINDS.map((k) => /* @__PURE__ */ jsx11("option", { value: k, children: k }, k)) }) }) })
      ] }),
      inboxKey ? /* @__PURE__ */ jsx11(FileSlot, { domId: `ps-fld-album-${album.id}-artwork`, inboxKey, field: "files.artwork", label: L("Artwork c\u1EE7a album"), hint: L("t\u1EA3i \u1EA3nh l\xEAn, ho\u1EB7c d\xE1n link"), value: album.link_artwork, onChange: (v) => upd({ link_artwork: String(v || "").slice(0, 500) }) }) : /* @__PURE__ */ jsx11(Field, { label: L("Link artwork c\u1EE7a album"), children: /* @__PURE__ */ jsx11("input", { style: inp, value: album.link_artwork, maxLength: 500, onChange: (e) => upd({ link_artwork: e.target.value }), placeholder: "https://" }) }),
      /* @__PURE__ */ jsxs11("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx11("div", { style: { flex: "1 1 140px" }, children: /* @__PURE__ */ jsx11(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn"), children: /* @__PURE__ */ jsx11("input", { type: "date", style: inp, value: album.release_date, onChange: (e) => upd({ release_date: e.target.value }) }) }) }),
        /* @__PURE__ */ jsx11("div", { style: { flex: "1 1 110px" }, children: /* @__PURE__ */ jsx11(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx11("input", { type: "time", style: inp, value: album.release_time, onChange: (e) => upd({ release_time: e.target.value }) }) }) })
      ] }),
      /* @__PURE__ */ jsx11("div", { style: hintS, children: L("Artwork, ng\xE0y v\xE0 gi\u1EDD ph\xE1t h\xE0nh \xE1p d\u1EE5ng cho m\u1ECDi b\xE0i trong album.") }),
      children,
      /* @__PURE__ */ jsxs11("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }, children: [
        /* @__PURE__ */ jsx11("button", { type: "button", onClick: onAddSong, style: { ...smallBtn, border: `1px dashed ${OR}`, color: OR_DK }, children: L("+ Th\xEAm b\xE0i v\xE0o album") }),
        /* @__PURE__ */ jsx11("button", { type: "button", onClick: onSplit, style: smallBtn, children: L("T\xE1ch album (m\u1ECDi b\xE0i th\xE0nh Single)") })
      ] })
    ] })
  ] });
}

// lib/PhaiSinhFormPage.js
import { Fragment as Fragment5, jsx as jsx12, jsxs as jsxs12 } from "react/jsx-runtime";
var lockS = { background: "#f3f3f3", color: "#444" };
var sec2 = { fontWeight: 800, fontSize: 17, margin: "0 0 10px" };
var tick = { display: "flex", gap: 10, alignItems: "flex-start", margin: "10px 0", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" };
var PAIR = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 };
var CREDITS = ["composer", "lyricist", "producer", "mixer"];
function TrackCard({ n, t, upd, del, canDel, dup, inboxKey, orig: mainOrig, labelMatched, label, baseTitle, hasPrev, onCopyPrev, onApplyAll, anyOther, batchType = "song", collapsed = false, onOpen, onCollapse, inAlbum = false, onGom, gomHint = "", onUngroup }) {
  const set = (k, v) => upd({ [k]: v });
  const batch = batchType !== "song";
  const ownOn = batch || t.own_original;
  const base = ownOn ? t.orig_title : baseTitle;
  if (collapsed) {
    const miss = !t.version || !t.artist || !t.link_audio || !rightsUsed(t.rights) || !t.ai_tagging?.level;
    return /* @__PURE__ */ jsxs12("div", { id: "ps-track-" + (n - 1), style: { border: `1px solid ${miss ? "#e7d3c2" : "#cfe6d4"}`, borderRadius: 10, padding: "8px 12px", margin: "6px 0", background: "#fffdfb", display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }, children: [
      /* @__PURE__ */ jsxs12("span", { style: { fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: [
        miss ? "\u26A0\uFE0F" : "\u2705",
        " ",
        /* @__PURE__ */ jsxs12("b", { children: [
          n,
          "."
        ] }),
        " ",
        t.ten_bai || "\u2014",
        " ",
        /* @__PURE__ */ jsxs12("span", { style: hintS, children: [
          "\xB7 ",
          t.version || "?",
          " \xB7 ",
          t.artist || "?"
        ] })
      ] }),
      /* @__PURE__ */ jsxs12("span", { style: { display: "flex", gap: 6, flex: "none" }, children: [
        /* @__PURE__ */ jsx12("button", { type: "button", onClick: onOpen, style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700 }, children: L("S\u1EEDa") }),
        canDel && /* @__PURE__ */ jsx12("button", { type: "button", onClick: del, style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }, children: L("Xo\xE1") })
      ] })
    ] });
  }
  const setVersion = (v) => upd({ version: v, ...!t.ten_bai || t.ten_bai === base || t.ten_bai === autoName(base, t.version) ? { ten_bai: autoName(base, v) } : {} });
  const orig = ownOn ? { composer: t.orig_composer, lyricist: t.orig_lyricist, producer: t.orig_producer, mixer: t.orig_mixer } : mainOrig;
  const hasOrig = CREDITS.some((k) => orig?.[k]);
  const copyDown = () => {
    const patch = {};
    CREDITS.forEach((k) => {
      if (orig?.[k]) patch[k] = orig[k];
    });
    upd(patch);
  };
  return /* @__PURE__ */ jsxs12("div", { id: "ps-track-" + (n - 1), style: { border: "1px solid #e7d3c2", borderRadius: 12, padding: 12, margin: "10px 0", background: "#fffdfb" }, children: [
    /* @__PURE__ */ jsxs12("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }, children: [
      /* @__PURE__ */ jsxs12("b", { children: [
        L("B\u1EA3n ph\xE1i sinh"),
        " ",
        n
      ] }),
      /* @__PURE__ */ jsxs12("span", { style: { display: "flex", gap: 6 }, children: [
        onCollapse && /* @__PURE__ */ jsx12("button", { type: "button", onClick: onCollapse, title: L("Thu g\u1ECDn"), style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }, children: "\u25B2" }),
        /* @__PURE__ */ jsx12("button", { type: "button", onClick: dup, title: L("T\u1EA1o th\xEAm m\u1ED9t b\u1EA3n gi\u1ED1ng b\u1EA3n n\xE0y (kh\xF4ng ch\xE9p file)"), style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }, children: L("\u29C9 Nh\xE2n b\u1EA3n") }),
        canDel && /* @__PURE__ */ jsx12("button", { type: "button", onClick: del, style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }, children: L("Xo\xE1") })
      ] })
    ] }),
    /* @__PURE__ */ jsx12(Field, { label: L("Phi\xEAn b\u1EA3n *"), children: /* @__PURE__ */ jsxs12("select", { style: inp, value: t.version, onChange: (e) => setVersion(e.target.value), children: [
      /* @__PURE__ */ jsx12("option", { value: "", children: L("\u2014 Ch\u1ECDn \u2014") }),
      VERSIONS.map((v) => /* @__PURE__ */ jsx12("option", { value: v, children: v }, v))
    ] }) }),
    /* @__PURE__ */ jsx12(Field, { label: L("T\xEAn b\xE0i *"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.ten_bai, maxLength: 200, onChange: (e) => set("ten_bai", e.target.value) }) }),
    !batch && /* @__PURE__ */ jsxs12("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", margin: "10px 0 4px", cursor: "pointer", fontSize: 14, fontWeight: 600 }, children: [
      /* @__PURE__ */ jsx12("input", { type: "checkbox", checked: !!t.own_original, onChange: (e) => upd(e.target.checked ? { own_original: true } : { own_original: false }), style: { width: 18, height: 18, accentColor: OR, flex: "none", marginTop: 1 } }),
      /* @__PURE__ */ jsx12("span", { children: L("B\u1EA3n n\xE0y thu\u1ED9c m\u1ED9t b\xE0i g\u1ED1c KH\xC1C v\u1EDBi b\xE0i \u1EDF ph\u1EA7n Th\xF4ng tin chung") })
    ] }),
    ownOn && /* @__PURE__ */ jsxs12("div", { style: { border: `1px solid ${OR}`, borderRadius: 10, padding: 10, margin: "6px 0 8px", background: "#fffaf5" }, children: [
      /* @__PURE__ */ jsx12("div", { style: { fontWeight: 800, fontSize: 14, color: OR_DK, marginBottom: 4 }, children: L("B\xE0i g\u1ED1c c\u1EE7a b\u1EA3n n\xE0y") }),
      labelMatched && label && /* @__PURE__ */ jsx12(OriginalPicker, { label, onPick: (it) => upd({ orig_title: it.title, orig_artist: it.artist, orig_did: it.did || "", orig_composer: it.composer || "", orig_producer: it.producer || "", orig_mixer: it.mixer || "", ...!t.ten_bai || t.ten_bai === t.orig_title || t.ten_bai === autoName(t.orig_title, t.version) ? { ten_bai: autoName(it.title, t.version) } : {} }) }),
      /* @__PURE__ */ jsx12(Field, { label: L("T\xEAn b\xE0i g\u1ED1c *"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.orig_title, maxLength: 200, onChange: (e) => upd({ orig_title: e.target.value, ...!t.ten_bai || t.ten_bai === t.orig_title || t.ten_bai === autoName(t.orig_title, t.version) ? { ten_bai: autoName(e.target.value, t.version) } : {} }) }) }),
      /* @__PURE__ */ jsx12(Field, { label: L("Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.orig_artist, maxLength: 200, onChange: (e) => upd({ orig_artist: e.target.value }) }) }),
      batchType !== "kho_nhac" && /* @__PURE__ */ jsxs12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 160px" }, children: /* @__PURE__ */ jsx12(Field, { label: "UPC", hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { style: inp, inputMode: "numeric", value: t.orig_upc, maxLength: 14, onChange: (e) => upd({ orig_upc: e.target.value.replace(/\D/g, "") }) }) }) }),
        /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 160px" }, children: /* @__PURE__ */ jsx12(Field, { label: "ISRC", hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.orig_isrc, maxLength: 14, onChange: (e) => upd({ orig_isrc: e.target.value.toUpperCase() }) }) }) })
      ] }),
      batchType === "chuyen_net" && /* @__PURE__ */ jsx12("div", { style: hintS, children: L("B\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh: c\u1EA7n link Spotify, ho\u1EB7c m\xE3 UPC / ISRC.") }),
      batchType !== "kho_nhac" && /* @__PURE__ */ jsxs12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.orig_did, maxLength: 60, onChange: (e) => upd({ orig_did: e.target.value }) }) }) }),
        /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 260px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("Link b\xE0i g\u1ED1c"), hint: L("(Spotify / YouTube\u2026)"), children: /* @__PURE__ */ jsx12("input", { id: `ps-fld-${n - 1}-orig_link`, style: inp, value: t.orig_link, maxLength: 500, onChange: (e) => upd({ orig_link: e.target.value }), placeholder: "https://" }) }) })
      ] }),
      /* @__PURE__ */ jsx12("div", { style: PAIR, children: [["orig_composer", "Composer"], ["orig_lyricist", "Lyricist"], ["orig_producer", "Producer"], ["orig_mixer", "Mixer"]].map(([k, lab2]) => /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: lab2, hint: L("(b\xE0i g\u1ED1c)"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t[k], maxLength: 200, onChange: (e) => upd({ [k]: e.target.value }) }) }) }, k)) })
    ] }),
    /* @__PURE__ */ jsxs12("div", { style: PAIR, children: [
      /* @__PURE__ */ jsx12(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.artist, maxLength: 200, onChange: (e) => set("artist", e.target.value) }) }),
      /* @__PURE__ */ jsx12(Field, { label: L("Feature Artist"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.featuring, maxLength: 200, onChange: (e) => set("featuring", e.target.value), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") }) })
    ] }),
    inboxKey ? /* @__PURE__ */ jsx12(FileSlot, { domId: `ps-fld-${n - 1}-link_audio`, inboxKey, field: "files.audio", label: L("File audio *"), hint: L("t\u1EA3i file l\xEAn, ho\u1EB7c d\xE1n link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem"), value: t.link_audio, onChange: (v) => set("link_audio", String(v || "").slice(0, 500)) }) : /* @__PURE__ */ jsx12(Field, { label: L("Link file audio *"), hint: L("(link Drive / Dropbox\u2026 \u0111\xE3 m\u1EDF quy\u1EC1n xem)"), children: /* @__PURE__ */ jsx12("input", { id: `ps-fld-${n - 1}-link_audio`, style: inp, value: t.link_audio, maxLength: 500, onChange: (e) => set("link_audio", e.target.value), placeholder: "https://" }) }),
    !inAlbum && /* @__PURE__ */ jsx12(Fragment5, { children: inboxKey ? /* @__PURE__ */ jsx12(FileSlot, { domId: `ps-fld-${n - 1}-link_artwork`, inboxKey, field: "files.artwork", label: L("Artwork"), hint: L("t\u1EA3i \u1EA3nh l\xEAn, ho\u1EB7c d\xE1n link"), value: t.link_artwork, onChange: (v) => set("link_artwork", String(v || "").slice(0, 500)) }) : /* @__PURE__ */ jsx12(Field, { label: L("Link artwork"), children: /* @__PURE__ */ jsx12("input", { id: `ps-fld-${n - 1}-link_artwork`, style: inp, value: t.link_artwork, maxLength: 500, onChange: (e) => set("link_artwork", e.target.value), placeholder: "https://" }) }) }),
    /* @__PURE__ */ jsx12(VersionRights, { t, upd, inboxKey, hasPrev, onCopyPrev, onApplyAll, anyOther }),
    /* @__PURE__ */ jsx12("button", { type: "button", onClick: copyDown, disabled: !hasOrig, title: hasOrig ? "" : L("H\xE3y \u0111i\u1EC1n Composer / Lyricist / Producer / Mixer c\u1EE7a b\xE0i g\u1ED1c \u1EDF m\u1EE5c 2 tr\u01B0\u1EDBc."), style: { margin: "4px 0 0", padding: "6px 10px", borderRadius: 8, border: `1px solid ${hasOrig ? OR : "#ddd"}`, background: "#fff", color: hasOrig ? OR_DK : "#aaa", fontWeight: 700, fontSize: 13, cursor: hasOrig ? "pointer" : "not-allowed", fontFamily: "inherit" }, children: L("\u2935 L\u1EA5y th\xF4ng tin s\xE1ng t\u1EA1o t\u1EEB b\xE0i g\u1ED1c") }),
    /* @__PURE__ */ jsx12("div", { style: PAIR, children: [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab2]) => /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: lab2, children: /* @__PURE__ */ jsx12("input", { style: inp, value: t[k], maxLength: 200, onChange: (e) => set(k, e.target.value) }) }) }, k)) }),
    /* @__PURE__ */ jsxs12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
      /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("Th\u1EC3 lo\u1EA1i"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.genre, maxLength: 80, onChange: (e) => set("genre", e.target.value) }) }) }),
      !inAlbum && /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 140px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn"), children: /* @__PURE__ */ jsx12("input", { type: "date", style: inp, value: t.release_date, onChange: (e) => set("release_date", e.target.value) }) }) }),
      !inAlbum && /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 110px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { type: "time", style: inp, value: t.release_time, onChange: (e) => set("release_time", e.target.value) }) }) })
    ] }),
    /* @__PURE__ */ jsx12(Field, { label: L("L\u1EDDi b\xE0i h\xE1t / Lyrics"), hint: L("(d\xE1n link ho\u1EB7c to\xE0n b\u1ED9 l\u1EDDi)"), children: /* @__PURE__ */ jsx12("textarea", { style: { ...inp, minHeight: 80, resize: "vertical" }, value: t.lyrics, maxLength: 2e4, onChange: (e) => set("lyrics", e.target.value) }) }),
    inboxKey && /* @__PURE__ */ jsx12(FileSlot, { noLink: true, inboxKey, field: "files.lyrics", accept: LYRICS_ACCEPT, label: L("Ho\u1EB7c t\u1EA3i l\xEAn file l\u1EDDi b\xE0i h\xE1t"), hint: L("Word / PDF / v\u0103n b\u1EA3n \u2014 .docx, .pdf, .txt"), value: "", onChange: (url2) => {
      const cur2 = String(t.lyrics || "").trim();
      if (cur2 && !/^https?:\/\/\S+$/i.test(cur2) && !window.confirm(L("\xD4 l\u1EDDi b\xE0i h\xE1t \u0111ang c\xF3 n\u1ED9i dung. Thay b\u1EB1ng link file v\u1EEBa t\u1EA3i l\xEAn?"))) return;
      set("lyrics", String(url2 || "").slice(0, 500));
    } }),
    /* @__PURE__ */ jsx12(Field, { label: L("Ghi ch\xFA"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: t.note, maxLength: 1e3, onChange: (e) => set("note", e.target.value) }) }),
    /* @__PURE__ */ jsx12(
      AiTaggingBlock,
      {
        f: { ai_tagging: t.ai_tagging },
        setF: (fn) => upd({ ai_tagging: fn({ ai_tagging: t.ai_tagging }).ai_tagging }),
        onReenter: () => {
          try {
            document.getElementById("ps-track-" + (n - 1))?.scrollIntoView({ behavior: "smooth" });
          } catch (e) {
          }
        },
        onPolicy: () => {
          try {
            const el = document.getElementById("terms-block");
            if (el) {
              el.open = true;
              el.scrollIntoView({ behavior: "smooth" });
            }
          } catch (e) {
          }
        }
      }
    ),
    (onGom || onUngroup) && /* @__PURE__ */ jsxs12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10, paddingTop: 10, borderTop: "1px dashed #e7d3c2" }, children: [
      onGom && /* @__PURE__ */ jsxs12("button", { type: "button", onClick: onGom, style: { padding: "9px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }, children: [
        "\u{1F4BF} ",
        L("Gom th\xE0nh album")
      ] }),
      onUngroup && /* @__PURE__ */ jsx12("button", { type: "button", onClick: onUngroup, style: { padding: "9px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }, children: L("G\u1EE1 kh\u1ECFi album (th\xE0nh Single)") }),
      gomHint && /* @__PURE__ */ jsx12("span", { style: { ...hintS, color: "#a01818" }, children: gomHint })
    ] })
  ] });
}
function PhaiSinhFormPage({ token = "", bridge = null }) {
  useLang(true);
  const [f, setF] = useState10(() => bridge ? { ...EMPTY_FORM, label: bridge.label, sender_name: bridge.sender_name, sender_role: bridge.sender_role, contact_email: bridge.contact_email } : EMPTY_FORM);
  const N = (n) => n - (bridge ? 1 : 0);
  const [errs, setErrs] = useState10([]);
  const [busy, setBusy] = useState10(false);
  const [done, setDone] = useState10(false);
  const [inboxKey, setInboxKey] = useState10("");
  useEffect5(() => {
    try {
      let k = "";
      try {
        k = sessionStorage.getItem("ps_inbox_key") || "";
      } catch (e) {
      }
      if (!/^[a-f0-9]{24}$/.test(k)) {
        const a = new Uint8Array(12);
        crypto.getRandomValues(a);
        k = Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
        try {
          sessionStorage.setItem("ps_inbox_key", k);
        } catch (e) {
        }
      }
      setInboxKey(k);
    } catch (e) {
    }
  }, []);
  const [fixed, setFixed] = useState10({ title: false, artist: false, did: false });
  const [linkErr, setLinkErr] = useState10("");
  const [labelMatched, setLabelMatched] = useState10(!!bridge?.matched);
  const [dflt, setDflt] = useState10({ artist: "", composer: "", lyricist: "", producer: "", mixer: "", genre: "", featuring: "", release_date: "", release_time: "" });
  const [closed, setClosed] = useState10({});
  const [albClosed, setAlbClosed] = useState10({});
  const [gomMsg, setGomMsg] = useState10({ i: -1, text: "" });
  const [openIdx, setOpenIdx] = useState10(0);
  const prevTitle = useRef4("");
  useEffect5(() => {
    const prev = prevTitle.current, now = f.original_title;
    if (prev === now) return;
    prevTitle.current = now;
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => !t.own_original && (!t.ten_bai || t.ten_bai === prev || t.ten_bai === autoName(prev, t.version)) ? { ...t, ten_bai: autoName(now, t.version) } : t) }));
  }, [f.original_title]);
  useEffect5(() => {
    if (!token) return void 0;
    let dead = false;
    fetch("/api/phai-sinh-form/original?token=" + encodeURIComponent(token)).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (dead) return;
      if (!r.ok || !j.release) {
        setLinkErr(j.error || "Link kh\xF4ng h\u1EE3p l\u1EC7.");
        return;
      }
      const x = j.release;
      setF((o) => ({ ...o, original_title: x.title || o.original_title, original_artist: x.artist || o.original_artist, original_did: x.did || o.original_did, label: o.label || x.label || "" }));
      setFixed({ title: !!x.title, artist: !!x.artist, did: !!x.did });
    }).catch(() => {
      if (!dead) setLinkErr("Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c th\xF4ng tin b\xE0i g\u1ED1c. H\xE3y t\u1EA3i l\u1EA1i trang.");
    });
    return () => {
      dead = true;
    };
  }, [token]);
  const [sentInfo, setSentInfo] = useState10({ code: "", emailed: false });
  const [srvErr, setSrvErr] = useState10("");
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const langNow = getLang();
  useEffect5(() => {
    setErrs([]);
    setSrvErr("");
  }, [langNow]);
  const updTrack = (i, patch) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => k === i ? { ...t, ...patch } : t) }));
  const cloneRights = (r) => JSON.parse(JSON.stringify(r));
  const blankStarter = (t, o) => !t.version && !t.artist && !t.link_audio && !t.orig_title && (!t.ten_bai || t.ten_bai === o.original_title);
  const addVersion = (v) => setF((o) => {
    const keep = o.tracks.filter((t) => !blankStarter(t, o));
    if (keep.length >= MAX_TRACKS) return o;
    const last = keep[keep.length - 1];
    const batchOn = o.batch_type !== "song";
    const nt = { ...emptyTrack(), ...dflt, version: v, own_original: batchOn, ten_bai: batchOn ? "" : autoName(o.original_title, v), ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() };
    return { ...o, tracks: [...keep, nt] };
  });
  const setBatchType = (bt) => setF((o) => ({ ...o, batch_type: bt, tracks: bt === "song" ? o.tracks : o.tracks.map((t) => ({ ...t, own_original: true })) }));
  const setDefault = (k, v) => {
    const prev = dflt[k];
    setDflt((d) => ({ ...d, [k]: v }));
    setF((o) => ({ ...o, tracks: o.tracks.map((t) => !t[k] || t[k] === prev ? { ...t, [k]: v } : t) }));
  };
  const dupTrack = (i) => setF((o) => o.tracks.length >= MAX_TRACKS ? o : { ...o, tracks: [...o.tracks.slice(0, i + 1), { ...JSON.parse(JSON.stringify(o.tracks[i])), _k: rid(), songs: [], link_audio: "", link_artwork: "", version: "", ten_bai: o.tracks[i].own_original ? o.tracks[i].orig_title : o.original_title }, ...o.tracks.slice(i + 1)] });
  const copyPrevRights = (i) => setF((o) => ({ ...o, tracks: o.tracks.map((t, k) => k === i && i > 0 ? { ...t, rights: cloneRights(o.tracks[i - 1].rights), rights_note: o.tracks[i - 1].rights_note || "" } : t) }));
  const applyRightsAll = (i) => setF((o) => ({ ...o, tracks: o.tracks.map((t) => ({ ...t, rights: cloneRights(o.tracks[i].rights), rights_note: o.tracks[i].rights_note || "" })) }));
  const applyAiAll = () => setF((o) => ({ ...o, tracks: o.tracks.map((t) => ({ ...t, ai_tagging: o.tracks[0]?.ai_tagging ? JSON.parse(JSON.stringify(o.tracks[0].ai_tagging)) : null })) }));
  const tidy = (o) => {
    const cnt = {};
    o.tracks.forEach((t) => {
      if (t.album) cnt[t.album] = (cnt[t.album] || 0) + 1;
    });
    return { ...o, albums: (o.albums || []).filter((a) => (cnt[a.id] || 0) >= 2), tracks: o.tracks.map((t) => t.album && (cnt[t.album] || 0) < 2 ? { ...t, album: "" } : t) };
  };
  const openTrack = (i) => {
    const k = f.tracks[i]?._k;
    if (k) setClosed((c) => ({ ...c, [k]: false }));
    setOpenIdx(i);
    const a = f.tracks[i]?.album;
    if (a) setAlbClosed((c) => ({ ...c, [a]: false }));
  };
  const gom = (i) => {
    const ids = f.tracks.map((t, k) => k <= i && !t.album ? k : -1).filter((k) => k >= 0);
    if (ids.length < 2) {
      setGomMsg({ i, text: L("C\u1EA7n \xEDt nh\u1EA5t 2 b\xE0i \u1EDF ph\xEDa tr\xEAn (ch\u01B0a thu\u1ED9c album n\xE0o) \u0111\u1EC3 gom th\xE0nh album.") });
      return;
    }
    setGomMsg({ i: -1, text: "" });
    const al = emptyAlbum(ids.length <= 6 ? "EP" : "Album");
    const sel = new Set(ids);
    setF((o) => ({ ...o, albums: [...o.albums || [], al], tracks: o.tracks.map((t, k) => sel.has(k) ? { ...t, album: al.id } : t) }));
    setTimeout(() => {
      try {
        document.getElementById("ps-album-" + al.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
      }
    }, 60);
  };
  const ungroup = (i) => setF((o) => tidy({ ...o, tracks: o.tracks.map((t, k) => k === i ? { ...t, album: "" } : t) }));
  const splitAlbum = (aid) => setF((o) => tidy({ ...o, tracks: o.tracks.map((t) => t.album === aid ? { ...t, album: "" } : t) }));
  const updAlbum = (aid, patch) => setF((o) => ({ ...o, albums: (o.albums || []).map((a) => a.id === aid ? { ...a, ...patch } : a) }));
  const addToAlbum = (aid) => setF((o) => {
    if (o.tracks.length >= MAX_TRACKS) return o;
    const idx = o.tracks.map((t) => t.album).lastIndexOf(aid);
    const last = o.tracks[idx];
    const nt = { ...emptyTrack(), ...dflt, album: aid, version: "", ten_bai: autoName(o.original_title, ""), ai_tagging: last ? last.ai_tagging : null, rights: last && rightsUsed(last.rights) ? cloneRights(last.rights) : emptyRights() };
    return { ...o, tracks: [...o.tracks.slice(0, idx + 1), nt, ...o.tracks.slice(idx + 1)] };
  });
  const addProduct = (kind) => {
    if (kind === "Single") {
      addVersion("");
      setTimeout(() => {
        try {
          const els = document.querySelectorAll('[id^="ps-track-"]');
          els[els.length - 1]?.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (e) {
        }
      }, 80);
      return;
    }
    setF((o) => {
      const keep = o.tracks.filter((t) => !blankStarter(t, o));
      if (keep.length + 2 > MAX_TRACKS) return o;
      const al = emptyAlbum(kind);
      const mk = () => ({ ...emptyTrack(), ...dflt, album: al.id, own_original: true, version: "", ten_bai: "", ai_tagging: null, rights: emptyRights() });
      const last = keep[keep.length - 1];
      const seed = last && rightsUsed(last.rights) ? last.rights : null;
      const two = [mk(), mk()].map((t) => seed ? { ...t, rights: cloneRights(seed), ai_tagging: last.ai_tagging } : t);
      setTimeout(() => {
        try {
          document.getElementById("ps-album-" + al.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (e) {
        }
      }, 80);
      return { ...o, albums: [...o.albums || [], al], tracks: [...keep, ...two] };
    });
  };
  const delTrack = (i) => setF((o) => tidy({ ...o, tracks: o.tracks.filter((_, k) => k !== i) }));
  function goErr(e, open) {
    const m = /^track-(\d+)$/.exec(e.key);
    if (open && m) openTrack(Number(m[1]));
    const am = /^album-(.+)$/.exec(e.key);
    if (open && am) setAlbClosed((c) => ({ ...c, [am[1]]: false }));
    setTimeout(() => {
      const el = e.target && document.getElementById(e.target) || document.getElementById("ps-" + e.key);
      if (!el) return;
      el.style.scrollMarginTop = "90px";
      el.scrollIntoView({ behavior: "smooth", block: e.target ? "center" : "start" });
      if (e.target) {
        try {
          el.focus({ preventScroll: true });
        } catch (x) {
        }
      }
    }, open && m ? 80 : 0);
  }
  async function submit() {
    setSrvErr("");
    const v = cleanPhaiSinhForm({ ...f, lang: getLang() });
    if (!v.ok) {
      setErrs(v.errors);
      {
        const m = /^track-(\d+)$/.exec(v.errors[0].key);
        if (m) openTrack(Number(m[1]));
        const am = /^album-(.+)$/.exec(v.errors[0].key);
        if (am) setAlbClosed((c) => ({ ...c, [am[1]]: false }));
      }
      setTimeout(() => goErr(v.errors[0]), 80);
      return;
    }
    setErrs([]);
    setBusy(true);
    try {
      const r = await fetch("/api/phai-sinh-form", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ form: { ...v.data, inbox_key: inboxKey }, ...token && !linkErr ? { token } : {} }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      try {
        sessionStorage.removeItem("ps_inbox_key");
      } catch (e2) {
      }
      setSentInfo({ code: String(j.code || ""), emailed: !!j.emailed });
      setDone(true);
      try {
        window.scrollTo({ top: 0 });
      } catch (e) {
      }
    } catch (e) {
      setSrvErr(e.message);
    }
    setBusy(false);
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) {
    return /* @__PURE__ */ jsxs12("div", { className: "rf-shell", style: wrap, children: [
      /* @__PURE__ */ jsx12(LangSwitch, {}),
      /* @__PURE__ */ jsxs12("div", { style: { ...card, textAlign: "center", padding: "30px 18px" }, children: [
        /* @__PURE__ */ jsx12("div", { style: { fontSize: 44 }, children: "\u2705" }),
        /* @__PURE__ */ jsx12("h1", { style: { fontSize: 22, margin: "8px 0" }, children: L("\u0110\xE3 g\u1EEDi th\xE0nh c\xF4ng") }),
        /* @__PURE__ */ jsx12("p", { style: { color: "#555", lineHeight: 1.5 }, children: L("VIEENT \u0111\xE3 nh\u1EADn th\xF4ng tin c\xE1c b\u1EA3n ph\xE1i sinh c\u1EE7a b\u1EA1n v\xE0 s\u1EBD ki\u1EC3m tra, li\xEAn h\u1EC7 l\u1EA1i qua email n\u1EBFu c\u1EA7n b\u1ED5 sung.") }),
        sentInfo.code && /* @__PURE__ */ jsxs12("p", { style: { lineHeight: 1.5 }, children: [
          L("M\xE3 tham chi\u1EBFu c\u1EE7a b\u1EA1n:"),
          " ",
          /* @__PURE__ */ jsx12("b", { style: { fontSize: 18, letterSpacing: 1 }, children: sentInfo.code })
        ] }),
        /* @__PURE__ */ jsx12("p", { style: { color: "#555", fontSize: 13.5 }, children: sentInfo.emailed ? L("M\u1ED9t email x\xE1c nh\u1EADn \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi \u0111\u1EBFn h\xF2m th\u01B0 b\u1EA1n \u0111\xE3 nh\u1EADp (ki\u1EC3m tra c\u1EA3 m\u1EE5c Spam).") : L("H\xE3y l\u01B0u l\u1EA1i m\xE3 tham chi\u1EBFu n\xE0y \u0111\u1EC3 h\u1ECFi v\u1EC1 form sau n\xE0y.") })
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxs12("div", { className: "rf-shell", style: wrap, children: [
    /* @__PURE__ */ jsx12(LangSwitch, {}),
    /* @__PURE__ */ jsx12("h1", { style: { fontSize: 26, margin: "26px 0 4px" }, children: L("G\u1EEDi b\u1EA3n ph\xE1i sinh") }),
    /* @__PURE__ */ jsx12("p", { style: { color: "#555", marginTop: 0 }, children: L("D\xE0nh cho c\xE1c phi\xEAn b\u1EA3n ph\xE1i sinh (Lofi, Remix, Speed up\u2026) c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh. Vui l\xF2ng \u0111i\u1EC1n \u0111\u1EE7 c\xE1c m\u1EE5c c\xF3 d\u1EA5u *.") }),
    !bridge && /* @__PURE__ */ jsxs12("div", { id: "ps-label", style: card, children: [
      /* @__PURE__ */ jsxs12("h2", { style: sec2, children: [
        N(1),
        ". ",
        L("Label")
      ] }),
      /* @__PURE__ */ jsx12(LabelField, { value: f.label, onChange: (v) => set("label", v), matched: labelMatched, onMatched: setLabelMatched })
    ] }),
    /* @__PURE__ */ jsxs12("div", { id: "ps-sender", style: { ...card, padding: "14px 16px" }, children: [
      /* @__PURE__ */ jsxs12("h2", { style: { ...sec2, fontSize: 16 }, children: [
        N(2),
        ". ",
        L("Ng\u01B0\u1EDDi g\u1EEDi")
      ] }),
      /* @__PURE__ */ jsx12("div", { style: { fontWeight: 700, fontSize: 14, margin: "4px 0 6px" }, children: L("B\u1EA1n g\u1EEDi g\xEC? *") }),
      /* @__PURE__ */ jsx12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [["song", L("M\u1ED9t b\xE0i g\u1ED1c + c\xE1c b\u1EA3n ph\xE1i sinh"), ""], ["chuyen_net", L("Chuy\u1EC3n net \u2014 danh s\xE1ch b\xE0i g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh"), ""], ["kho_nhac", L("Kho nh\u1EA1c \u2014 danh s\xE1ch b\xE0i g\u1ED1c ch\u01B0a ph\xE1t h\xE0nh"), ""]].map(([k, lab2]) => /* @__PURE__ */ jsxs12("label", { style: { flex: "1 1 200px", display: "flex", gap: 8, alignItems: "center", padding: "8px 12px", background: "#fff", border: `1px solid ${f.batch_type === k ? OR : "#ddd"}`, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 13.5 }, children: [
        /* @__PURE__ */ jsx12("input", { type: "radio", name: "batch_type", checked: f.batch_type === k, onChange: () => setBatchType(k), style: { width: 18, height: 18, accentColor: OR } }),
        lab2
      ] }, k)) }),
      bridge ? /* @__PURE__ */ jsxs12("div", { style: { fontSize: 14, lineHeight: 1.6, margin: "6px 0 4px", padding: "8px 12px", background: "#fafafa", border: "1px solid #eee", borderRadius: 10 }, children: [
        /* @__PURE__ */ jsxs12("div", { children: [
          "Label: ",
          /* @__PURE__ */ jsx12("b", { children: f.label })
        ] }),
        /* @__PURE__ */ jsxs12("div", { children: [
          f.sender_name,
          " \xB7 ",
          f.sender_role,
          " \xB7 ",
          f.contact_email
        ] }),
        /* @__PURE__ */ jsx12("button", { type: "button", onClick: bridge.onBack, style: { marginTop: 4, border: "none", background: "none", color: OR_DK, fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: "inherit" }, children: L("\u2190 S\u1EEDa th\xF4ng tin n\xE0y") })
      ] }) : /* @__PURE__ */ jsxs12(Fragment5, { children: [
        /* @__PURE__ */ jsx12(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: f.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" }) }),
        /* @__PURE__ */ jsx12(RolePicker, { value: f.sender_role, onChange: (v) => set("sender_role", v) }),
        /* @__PURE__ */ jsx12(Field, { label: L("Email li\xEAn h\u1EC7 *"), children: /* @__PURE__ */ jsx12("input", { type: "email", style: inp, value: f.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" }) })
      ] }),
      /* @__PURE__ */ jsx12(PhaiSinhHistory, { label: f.label, email: f.contact_email, parent: f.parent, onParent: (c) => set("parent", c) })
    ] }),
    /* @__PURE__ */ jsxs12("div", { id: "ps-import", style: card, children: [
      /* @__PURE__ */ jsxs12("h2", { style: sec2, children: [
        N(3),
        ". ",
        L("Nh\u1EADp nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc"),
        " ",
        /* @__PURE__ */ jsx12("span", { style: hintS, children: L("(Excel ho\u1EB7c d\xE1n v\u0103n b\u1EA3n)") })
      ] }),
      f.batch_type === "kho_nhac" && /* @__PURE__ */ jsxs12("p", { style: { ...hintS, marginTop: 0, color: "#c2410c", fontWeight: 700 }, children: [
        "\u2B50 ",
        L("Kho nh\u1EA1c th\u01B0\u1EDDng c\xF3 r\u1EA5t nhi\u1EC1u b\xE0i \u2014 h\xE3y d\xF9ng file Excel m\u1EABu ho\u1EB7c d\xE1n v\u0103n b\u1EA3n \u1EDF \u0111\xE2y thay v\xEC nh\u1EADp tay t\u1EEBng b\xE0i.")
      ] }),
      f.batch_type === "chuyen_net" && /* @__PURE__ */ jsx12("p", { style: { ...hintS, marginTop: 0 }, children: L("M\u1ED7i b\u1EA3n ph\xE1i sinh ghi r\xF5 b\xE0i g\u1ED1c c\u1EE7a n\xF3 (\u0111\xE3 ph\xE1t h\xE0nh: link Spotify ho\u1EB7c UPC / ISRC). Nhanh nh\u1EA5t: t\u1EA3i file Excel m\u1EABu, m\u1ED7i d\xF2ng m\u1ED9t b\xE0i g\u1ED1c, tick (x) c\xE1c phi\xEAn b\u1EA3n.") }),
      f.batch_type === "song" && /* @__PURE__ */ jsx12("p", { style: { ...hintS, marginTop: 0 }, children: L("Kh\xF4ng b\u1EAFt bu\u1ED9c. Nh\u1EADp t\u1EEB file Excel ho\u1EB7c v\u0103n b\u1EA3n s\u1EBD t\u1EF1 \u0111i\u1EC1n c\xE1c b\u1EA3n ph\xE1i sinh \u1EDF ph\u1EA7n b\xEAn d\u01B0\u1EDBi.") }),
      /* @__PURE__ */ jsx12(ExcelImport, { f, setF }),
      /* @__PURE__ */ jsx12(TextImport, { f, setF })
    ] }),
    /* @__PURE__ */ jsxs12("div", { id: f.batch_type === "song" ? "ps-original" : "ps-shared", style: card, children: [
      /* @__PURE__ */ jsxs12("h2", { style: sec2, children: [
        N(4),
        ". ",
        f.batch_type === "song" ? L("Th\xF4ng tin chung (b\xE0i g\u1ED1c & m\u1EB7c \u0111\u1ECBnh cho c\xE1c b\u1EA3n)") : L("Th\xF4ng tin chung cho m\u1ECDi b\u1EA3n")
      ] }),
      f.batch_type === "song" && /* @__PURE__ */ jsxs12(Fragment5, { children: [
        /* @__PURE__ */ jsx12("div", { style: { fontWeight: 800, fontSize: 15, margin: "2px 0 4px" }, children: L("B\xE0i h\xE1t g\u1ED1c") }),
        /* @__PURE__ */ jsx12("p", { style: { ...hintS, marginTop: 0 }, children: L("B\u1EA3n g\u1ED1c vocal ng\u01B0\u1EDDi th\u1EADt ph\u1EA3i \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc, sau \u0111\xF3 m\u1EDBi ph\xE1t h\xE0nh c\xE1c b\u1EA3n ph\xE1i sinh.") }),
        token && !linkErr && (fixed.title || fixed.artist) && /* @__PURE__ */ jsxs12("p", { style: { ...hintS, marginTop: 0, color: "#17652f" }, children: [
          "\u{1F512} ",
          L("Th\xF4ng tin b\xE0i g\u1ED1c \u0111\u01B0\u1EE3c \u0111i\u1EC1n s\u1EB5n t\u1EEB link c\u1EE7a VIEENT.")
        ] }),
        linkErr && /* @__PURE__ */ jsxs12("p", { style: { ...hintS, marginTop: 0, color: "#a01818" }, children: [
          "\u26A0\uFE0F ",
          L(linkErr),
          " ",
          L("B\u1EA1n v\u1EABn c\xF3 th\u1EC3 \u0111i\u1EC1n tay b\xEAn d\u01B0\u1EDBi.")
        ] }),
        labelMatched && !fixed.title && /* @__PURE__ */ jsx12(OriginalPicker, { label: f.label, onPick: (it) => setF((o) => ({ ...o, original_title: it.title, original_artist: it.artist, original_did: it.did || o.original_did, original_composer: it.composer || "", original_producer: it.producer || "", original_mixer: it.mixer || "" })) }),
        /* @__PURE__ */ jsx12(Field, { label: L("T\xEAn b\xE0i g\u1ED1c *"), children: /* @__PURE__ */ jsx12("input", { style: { ...inp, ...fixed.title ? lockS : null }, readOnly: fixed.title, value: f.original_title, maxLength: 200, onChange: (e) => set("original_title", e.target.value) }) }),
        /* @__PURE__ */ jsx12(Field, { label: L("Ngh\u1EC7 s\u0129 b\xE0i g\u1ED1c *"), children: /* @__PURE__ */ jsx12("input", { style: { ...inp, ...fixed.artist ? lockS : null }, readOnly: fixed.artist, value: f.original_artist, maxLength: 200, onChange: (e) => set("original_artist", e.target.value) }) }),
        /* @__PURE__ */ jsxs12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
          /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("M\xE3 DID c\u1EE7a b\xE0i g\u1ED1c"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { style: { ...inp, ...fixed.did ? lockS : null }, readOnly: fixed.did, value: f.original_did, maxLength: 60, onChange: (e) => set("original_did", e.target.value) }) }) }),
          /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 260px" }, children: /* @__PURE__ */ jsx12(Field, { label: L("Link b\xE0i g\u1ED1c"), hint: L("(Spotify / YouTube\u2026)"), children: /* @__PURE__ */ jsx12("input", { id: "ps-fld-original_link", style: inp, value: f.original_link, maxLength: 500, onChange: (e) => set("original_link", e.target.value), placeholder: "https://" }) }) })
        ] }),
        /* @__PURE__ */ jsx12("div", { style: hintS, children: L("C\u1EA7n \xEDt nh\u1EA5t m\xE3 DID ho\u1EB7c link c\u1EE7a b\xE0i g\u1ED1c.") }),
        /* @__PURE__ */ jsxs12("div", { style: { fontWeight: 700, fontSize: 14, margin: "14px 0 2px" }, children: [
          L("Ng\u01B0\u1EDDi th\u1EF1c hi\u1EC7n b\xE0i g\u1ED1c"),
          " ",
          /* @__PURE__ */ jsx12("span", { style: hintS, children: L("(kh\xF4ng b\u1EAFt bu\u1ED9c \u2014 d\xF9ng \u0111\u1EC3 sao ch\xE9p xu\u1ED1ng c\xE1c b\u1EA3n ph\xE1i sinh)") })
        ] }),
        /* @__PURE__ */ jsx12("div", { style: PAIR, children: [["original_composer", "Composer"], ["original_lyricist", "Lyricist"], ["original_producer", "Producer"], ["original_mixer", "Mixer"]].map(([k, lab2]) => /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: lab2, children: /* @__PURE__ */ jsx12("input", { style: inp, value: f[k], maxLength: 200, onChange: (e) => set(k, e.target.value) }) }) }, k)) })
      ] }),
      /* @__PURE__ */ jsxs12("div", { style: { fontWeight: 800, fontSize: 15, margin: "16px 0 2px" }, children: [
        L("M\u1EB7c \u0111\u1ECBnh cho m\u1ECDi b\u1EA3n ph\xE1i sinh"),
        " ",
        /* @__PURE__ */ jsx12("span", { style: hintS, children: L("(\u0111i\u1EC1n m\u1ED9t l\u1EA7n, m\u1ED7i b\u1EA3n v\u1EABn s\u1EEDa ri\xEAng \u0111\u01B0\u1EE3c)") })
      ] }),
      /* @__PURE__ */ jsxs12("div", { children: [
        /* @__PURE__ */ jsxs12("div", { style: { ...PAIR, marginTop: 6 }, children: [
          /* @__PURE__ */ jsx12(Field, { label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: dflt.artist, maxLength: 200, onChange: (e) => setDefault("artist", e.target.value) }) }),
          /* @__PURE__ */ jsx12(Field, { label: L("Feature Artist"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: dflt.featuring, maxLength: 200, onChange: (e) => setDefault("featuring", e.target.value), placeholder: L("Feat. ngh\u1EC7 s\u0129\u2026") }) }),
          /* @__PURE__ */ jsx12(Field, { label: L("Ng\xE0y ph\xE1t h\xE0nh d\u1EF1 ki\u1EBFn"), children: /* @__PURE__ */ jsx12("input", { type: "date", style: inp, value: dflt.release_date, onChange: (e) => setDefault("release_date", e.target.value) }) }),
          /* @__PURE__ */ jsx12(Field, { label: L("Gi\u1EDD ph\xE1t h\xE0nh"), hint: L("(n\u1EBFu c\xF3)"), children: /* @__PURE__ */ jsx12("input", { type: "time", style: inp, value: dflt.release_time, onChange: (e) => setDefault("release_time", e.target.value) }) })
        ] }),
        /* @__PURE__ */ jsx12(Field, { label: L("Th\u1EC3 lo\u1EA1i"), children: /* @__PURE__ */ jsx12("input", { style: inp, value: dflt.genre, maxLength: 80, onChange: (e) => setDefault("genre", e.target.value) }) }),
        /* @__PURE__ */ jsx12("div", { style: PAIR, children: [["composer", "Composer"], ["lyricist", "Lyricist"], ["producer", "Producer"], ["mixer", "Mixer"]].map(([k, lab2]) => /* @__PURE__ */ jsx12("div", { style: { flex: "1 1 200px" }, children: /* @__PURE__ */ jsx12(Field, { label: lab2, children: /* @__PURE__ */ jsx12("input", { style: inp, value: dflt[k], maxLength: 200, onChange: (e) => setDefault(k, e.target.value) }) }) }, k)) }),
        (f.original_composer || f.original_lyricist || f.original_producer || f.original_mixer) && /* @__PURE__ */ jsx12("button", { type: "button", onClick: () => CREDITS.forEach((k) => {
          if (f["original_" + k]) setDefault(k, f["original_" + k]);
        }), style: { margin: "0 0 6px", padding: "6px 10px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }, children: L("\u2935 L\u1EA5y th\xF4ng tin s\xE1ng t\u1EA1o t\u1EEB b\xE0i g\u1ED1c") }),
        f.tracks.length > 1 && f.tracks[0]?.ai_tagging && /* @__PURE__ */ jsx12("button", { type: "button", onClick: applyAiAll, style: { margin: "0 0 4px 6px", padding: "6px 10px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }, children: L("\u29C9 D\xF9ng c\xE2u tr\u1EA3 l\u1EDDi AI c\u1EE7a b\u1EA3n 1 cho t\u1EA5t c\u1EA3") })
      ] })
    ] }),
    /* @__PURE__ */ jsxs12("div", { id: "ps-tracks", style: card, children: [
      /* @__PURE__ */ jsxs12("h2", { style: sec2, children: [
        N(5),
        ". ",
        f.batch_type === "song" ? L("C\xE1c b\u1EA3n ph\xE1i sinh") : L("Danh s\xE1ch b\xE0i g\u1ED1c & b\u1EA3n ph\xE1i sinh")
      ] }),
      f.batch_type === "song" && /* @__PURE__ */ jsx12("div", { style: { fontWeight: 800, fontSize: 14, margin: "4px 0 6px" }, children: L("B\u1EA5m \u0111\u1EC3 th\xEAm c\xE1c phi\xEAn b\u1EA3n b\u1EA1n mu\u1ED1n ph\xE1t h\xE0nh:") }),
      f.batch_type === "song" && /* @__PURE__ */ jsx12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }, children: VERSIONS.map((v) => {
        const c = f.tracks.filter((t) => t.version === v).length;
        return /* @__PURE__ */ jsx12("button", { type: "button", onClick: () => addVersion(v), style: { padding: "8px 12px", borderRadius: 999, border: `1px solid ${c ? OR : "#ddd"}`, background: c ? "rgba(242,106,15,.10)" : "#fff", color: c ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }, children: c ? `\u2713 ${v} \xD7${c}` : `+ ${v}` }, v);
      }) }),
      f.batch_type === "song" && /* @__PURE__ */ jsx12("div", { style: { ...hintS, marginTop: 0 }, children: L("M\u1ED7i l\u1EA7n b\u1EA5m s\u1EBD th\xEAm m\u1ED9t b\u1EA3n b\xEAn d\u01B0\u1EDBi, \u0111\xE3 \u0111i\u1EC1n s\u1EB5n t\xEAn b\xE0i v\xE0 c\xE1c th\xF4ng tin chung. M\u1ED7i b\u1EA3n l\xE0 m\u1ED9t Single \u2014 b\u1EA5m \u201CGom th\xE0nh album\u201D \u1EDF cu\u1ED1i b\u1EA3n \u0111\u1EC3 gom c\xE1c b\xE0i ph\xEDa tr\xEAn th\xE0nh EP / Album.") }),
      (() => {
        const blocks = [];
        const seen = /* @__PURE__ */ new Set();
        f.tracks.forEach((t, i) => {
          if (!t.album) blocks.push({ i });
          else if (!seen.has(t.album)) {
            seen.add(t.album);
            blocks.push({ album: t.album });
          }
        });
        const isCol = (t, i) => closed[t._k] !== void 0 ? closed[t._k] : f.tracks.length > 6 && openIdx !== i;
        const card1 = (t, i, inAlbum) => /* @__PURE__ */ jsx12(TrackCard, { batchType: f.batch_type, collapsed: isCol(t, i), onOpen: () => openTrack(i), onCollapse: () => setClosed((c) => ({ ...c, [t._k]: true })), inAlbum, onGom: f.batch_type === "song" && !inAlbum ? () => gom(i) : void 0, gomHint: gomMsg.i === i ? gomMsg.text : "", onUngroup: inAlbum ? () => ungroup(i) : void 0, labelMatched, label: f.label, baseTitle: f.original_title, orig: { composer: f.original_composer, lyricist: f.original_lyricist, producer: f.original_producer, mixer: f.original_mixer }, inboxKey, n: i + 1, t, upd: (patch) => updTrack(i, patch), canDel: f.tracks.length > 1, del: () => delTrack(i), dup: () => dupTrack(i), hasPrev: i > 0, onCopyPrev: () => copyPrevRights(i), onApplyAll: () => applyRightsAll(i), anyOther: f.tracks.length > 1 }, t._k || i);
        let an = 0;
        return blocks.map((b) => {
          if (b.i !== void 0) return card1(f.tracks[b.i], b.i, false);
          const al = (f.albums || []).find((x) => x.id === b.album);
          if (!al) return f.tracks.map((t, i) => t.album === b.album ? card1(t, i, false) : null);
          an += 1;
          const members = f.tracks.map((t, i) => ({ t, i })).filter((m) => m.t.album === al.id);
          return /* @__PURE__ */ jsx12(AlbumBlock, { n: an, album: al, count: members.length, original: { title: f.original_title, artist: f.original_artist }, batchType: f.batch_type, inboxKey, open: !albClosed[al.id], onToggle: () => setAlbClosed((c) => ({ ...c, [al.id]: !c[al.id] })), upd: (patch) => updAlbum(al.id, patch), onAddSong: () => addToAlbum(al.id), onSplit: () => splitAlbum(al.id), children: members.map((m) => card1(m.t, m.i, true)) }, al.id);
        });
      })(),
      f.batch_type !== "song" && f.tracks.length < MAX_TRACKS && /* @__PURE__ */ jsxs12("div", { style: { border: `1px dashed ${OR}`, borderRadius: 12, padding: "10px 12px", margin: "10px 0", background: "#fffaf5" }, children: [
        /* @__PURE__ */ jsx12("div", { style: { fontWeight: 800, fontSize: 14, marginBottom: 6 }, children: L("Th\xEAm s\u1EA3n ph\u1EA9m:") }),
        /* @__PURE__ */ jsx12("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [["Single", L("Single \u2014 1 b\xE0i")], ["EP", L("EP \u2014 nhi\u1EC1u b\xE0i")], ["Album", L("Album \u2014 nhi\u1EC1u b\xE0i")]].map(([k, lab2]) => /* @__PURE__ */ jsxs12("button", { type: "button", onClick: () => addProduct(k), style: { padding: "9px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }, children: [
          "+ ",
          lab2
        ] }, k)) }),
        /* @__PURE__ */ jsx12("div", { style: { ...hintS, marginTop: 6 }, children: L("Single: m\u1ED9t b\xE0i g\u1ED1c + b\u1EA3n ph\xE1i sinh c\u1EE7a n\xF3. EP / Album: m\u1ED9t kh\u1ED1i chung (t\xEAn, artwork, ng\xE0y gi\u1EDD) v\xE0 c\xE1c b\xE0i b\xEAn trong, m\u1ED7i b\xE0i c\xF3 b\xE0i g\u1ED1c ri\xEAng.") })
      ] }),
      f.batch_type === "song" && f.tracks.length < MAX_TRACKS && /* @__PURE__ */ jsx12("button", { type: "button", onClick: () => {
        addVersion("");
        setOpenIdx(f.tracks.filter((t) => !blankStarter(t, f)).length);
      }, style: { padding: "10px 14px", borderRadius: 10, border: `1px dashed ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }, children: L("+ Th\xEAm b\u1EA3n ph\xE1i sinh") }),
      /* @__PURE__ */ jsx12(Field, { label: L("Ghi ch\xFA chung"), children: /* @__PURE__ */ jsx12("textarea", { style: { ...inp, minHeight: 70, resize: "vertical" }, value: f.note, maxLength: 3e3, onChange: (e) => set("note", e.target.value) }) })
    ] }),
    /* @__PURE__ */ jsx12(TermsBlock, {}),
    /* @__PURE__ */ jsxs12("div", { id: "ps-ticks", children: [
      /* @__PURE__ */ jsxs12("label", { style: tick, children: [
        /* @__PURE__ */ jsx12("input", { type: "checkbox", checked: f.original_released, onChange: (e) => set("original_released", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }),
        /* @__PURE__ */ jsx12("span", { children: f.batch_type === "kho_nhac" ? L("T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn s\u1EBD \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\u01B0\u1EDBc c\xE1c b\u1EA3n ph\xE1i sinh.") : L("T\xF4i x\xE1c nh\u1EADn b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) c\u1EE7a c\xE1c b\xE0i tr\xEAn \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.") })
      ] }),
      /* @__PURE__ */ jsxs12("label", { style: tick, children: [
        /* @__PURE__ */ jsx12("input", { type: "checkbox", checked: f.own_rights, onChange: (e) => set("own_rights", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }),
        /* @__PURE__ */ jsx12("span", { children: L("T\xF4i cam k\u1EBFt l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi c\xE1c b\u1EA3n ph\xE1i sinh n\xE0y, v\xE0 ch\u1ECBu tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt v\u1EC1 th\xF4ng tin \u0111\xE3 khai.") })
      ] }),
      /* @__PURE__ */ jsxs12("label", { style: tick, children: [
        /* @__PURE__ */ jsx12("input", { type: "checkbox", checked: f.agree_terms, onChange: (e) => set("agree_terms", e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }),
        /* @__PURE__ */ jsxs12("span", { children: [
          L("T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi"),
          " ",
          /* @__PURE__ */ jsx12("a", { href: "#terms-block", onClick: () => {
            const el = document.getElementById("terms-block");
            if (el) el.open = true;
          }, style: { color: OR_DK, textDecoration: "underline" }, children: L("\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI") }),
          " ",
          L("c\u1EE7a VIEENT.")
        ] })
      ] })
    ] }),
    errs.length > 0 && /* @__PURE__ */ jsxs12("div", { role: "alert", style: { border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14 }, children: [
      /* @__PURE__ */ jsx12("b", { style: { color: "#b3261e" }, children: L("Vui l\xF2ng ki\u1EC3m tra l\u1EA1i:") }),
      /* @__PURE__ */ jsx12("ul", { style: { margin: "6px 0 0", paddingLeft: 18 }, children: errs.map((e, i) => /* @__PURE__ */ jsx12("li", { children: /* @__PURE__ */ jsx12("a", { href: "#", onClick: (ev) => {
        ev.preventDefault();
        goErr(e, true);
      }, style: { color: "#b3261e", textDecoration: "underline" }, children: e.error }) }, i)) })
    ] }),
    srvErr && /* @__PURE__ */ jsx12("div", { role: "alert", style: { border: "2px solid #d12a1c", background: "#fff4f2", borderRadius: 12, padding: "12px 14px", margin: "12px 0", fontSize: 14, color: "#b3261e" }, children: srvErr }),
    /* @__PURE__ */ jsx12("button", { type: "button", disabled: busy, onClick: submit, style: { width: "100%", padding: "14px", borderRadius: 12, border: "none", background: OR, color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }, children: busy ? L("\u0110ang g\u1EEDi\u2026") : L("G\u1EEDi cho VIEENT") })
  ] });
}

// lib/EntryFork.js
import { jsx as jsx13, jsxs as jsxs13 } from "react/jsx-runtime";
var OR2 = "#E8590C";
var OR_DK2 = "#B34508";
var KEY2 = "vieent_entry_carry_v1";
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function getCarry() {
  try {
    const j = JSON.parse(sessionStorage.getItem(KEY2) || "null");
    return j && typeof j === "object" ? j : null;
  } catch {
    return null;
  }
}
function setCarry(c) {
  try {
    sessionStorage.setItem(KEY2, JSON.stringify({ label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" }));
  } catch {
  }
}
function carryValid(c) {
  return !!(c && String(c.label || "").trim() && String(c.sender_name || "").trim().length >= 2 && String(c.sender_role || "").trim() && EMAIL_RE.test(String(c.contact_email || "").trim()));
}
function ForkCards({ value, onPick }) {
  const cards = [
    ["new", L("S\u1EA3n ph\u1EA9m m\u1EDBi"), L("Single / EP / Album ph\xE1t h\xE0nh l\u1EA7n \u0111\u1EA7u \u2014 khai b\xE1o b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh.")],
    ["phai_sinh", L("B\u1EA3n ph\xE1i sinh"), L("Lofi, Remix, Speed up\u2026 c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh (c\xF3 th\u1EC3 g\u1EEDi nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc).")]
  ];
  return /* @__PURE__ */ jsx13("div", { role: "radiogroup", "aria-label": L("B\u1EA1n g\u1EEDi g\xEC?"), style: { display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }, children: cards.map(([k, title, sub]) => {
    const on = value === k;
    return /* @__PURE__ */ jsxs13("button", { type: "button", role: "radio", "aria-checked": on, onClick: () => onPick(k), style: { flex: "1 1 260px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "16px 16px", borderRadius: 16, background: on ? "#fff3ea" : "#fff", border: `2px solid ${on ? OR2 : "#ddd"}`, boxShadow: on ? "0 2px 10px rgba(232,89,12,.18)" : "none" }, children: [
      /* @__PURE__ */ jsxs13("div", { style: { fontSize: 18, fontWeight: 800, color: on ? OR_DK2 : "#222" }, children: [
        on ? "\u25CF " : "\u25CB ",
        title
      ] }),
      /* @__PURE__ */ jsx13("div", { style: { fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }, children: sub })
    ] }, k);
  }) });
}

// lib/EntryBridge.js
import { jsx as jsx14, jsxs as jsxs14 } from "react/jsx-runtime";
function EntryBridge() {
  useLang(true);
  const [stage, setStage] = useState11("fork");
  const [branch, setBranch] = useState11("");
  const [c, setC] = useState11({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState11(false);
  const [err, setErr] = useState11("");
  useEffect6(() => {
    const saved = getCarry();
    if (saved) setC((o) => ({ ...o, ...saved }));
    let q = "";
    try {
      q = new URLSearchParams(window.location.search).get("fork") || "";
    } catch {
    }
    if (q === "phai_sinh" || q === "new") setBranch(q);
    if (q === "phai_sinh" && carryValid(saved)) setStage("phai_sinh");
  }, []);
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  function next() {
    if (!branch) return setErr(L("Vui l\xF2ng ch\u1ECDn b\u1EA1n g\u1EEDi s\u1EA3n ph\u1EA9m m\u1EDBi hay b\u1EA3n ph\xE1i sinh."));
    if (!String(c.label).trim()) return setErr(L("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)."));
    if (String(c.sender_name).trim().length < 2) return setErr(L("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi."));
    if (!String(c.sender_role).trim()) return setErr(L("Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c)."));
    if (!EMAIL_RE.test(String(c.contact_email).trim())) return setErr(L("Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7."));
    setErr("");
    setCarry(c);
    if (branch === "new") {
      window.location.href = "/newproject";
      return;
    }
    setStage("phai_sinh");
    try {
      window.scrollTo({ top: 0 });
    } catch {
    }
  }
  if (stage === "phai_sinh") return /* @__PURE__ */ jsx14(PhaiSinhFormPage, { bridge: { ...c, matched, onBack: () => {
    setStage("fork");
    try {
      window.scrollTo({ top: 0 });
    } catch {
    }
  } } });
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  return /* @__PURE__ */ jsxs14("div", { className: "rf-shell", style: wrap, children: [
    /* @__PURE__ */ jsx14(LangSwitch, {}),
    /* @__PURE__ */ jsx14("b", { style: { letterSpacing: 1 }, children: "VIEENT" }),
    /* @__PURE__ */ jsx14("h1", { style: { fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR }, children: L("G\u1EEDi s\u1EA3n ph\u1EA9m cho VIEENT") }),
    /* @__PURE__ */ jsx14("p", { style: { color: "#555", marginTop: 0 }, children: L("Ch\u1ECDn lo\u1EA1i s\u1EA3n ph\u1EA9m b\u1EA1n mu\u1ED1n g\u1EEDi, r\u1ED3i cho ch\xFAng t\xF4i bi\u1EBFt b\u1EA1n l\xE0 ai. B\u1EA1n ch\u1EC9 c\u1EA7n \u0111i\u1EC1n ph\u1EA7n n\xE0y m\u1ED9t l\u1EA7n.") }),
    /* @__PURE__ */ jsx14(ForkCards, { value: branch, onPick: (k) => {
      setBranch(k);
      setErr("");
    } }),
    /* @__PURE__ */ jsxs14("div", { style: card, children: [
      /* @__PURE__ */ jsx14("h2", { style: { margin: "0 0 8px", fontSize: 19 }, children: L("Label") }),
      /* @__PURE__ */ jsx14(LabelField, { value: c.label, onChange: (v) => set("label", v), matched, onMatched: setMatched })
    ] }),
    /* @__PURE__ */ jsxs14("div", { style: { ...card, padding: "14px 16px" }, children: [
      /* @__PURE__ */ jsx14("h2", { style: { margin: "0 0 8px", fontSize: 19 }, children: L("Ng\u01B0\u1EDDi g\u1EEDi") }),
      /* @__PURE__ */ jsx14(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *"), children: /* @__PURE__ */ jsx14("input", { style: inp, value: c.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" }) }),
      /* @__PURE__ */ jsx14(RolePicker, { value: c.sender_role, onChange: (v) => set("sender_role", v) }),
      /* @__PURE__ */ jsx14(Field, { label: L("Email li\xEAn h\u1EC7 *"), children: /* @__PURE__ */ jsx14("input", { type: "email", style: inp, value: c.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" }) })
    ] }),
    err && /* @__PURE__ */ jsx14("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 }, children: err }),
    /* @__PURE__ */ jsx14("button", { type: "button", onClick: next, style: { width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" }, children: L("Ti\u1EBFp t\u1EE5c \u2192") }),
    /* @__PURE__ */ jsx14("div", { style: { ...hintS, marginTop: 8, textAlign: "center" }, children: L("Ch\u01B0a ch\u1EAFc? B\u1EA3n ph\xE1i sinh l\xE0 phi\xEAn b\u1EA3n kh\xE1c c\u1EE7a m\u1ED9t b\xE0i \u0111\xE3 ph\xE1t h\xE0nh; c\xF2n l\u1EA1i ch\u1ECDn S\u1EA3n ph\u1EA9m m\u1EDBi.") })
  ] });
}
export {
  EntryBridge as default
};
