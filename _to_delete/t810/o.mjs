// lib/lbmDraft.js
var str = (v) => String(v ?? "").trim();
var BLANKS = /* @__PURE__ */ new Set(["n a", "na", "none", "no", "nil", "null", "khong", "khong co", "chua co", "khong ro", "undefined"]);
var names = (v) => (BLANKS.has(lc(v)) ? "" : String(v ?? "")).split(/\s*[,;/&]\s*|\s+(?:ft\.?|feat\.?|x)\s+/i).map((x) => x.trim()).filter(Boolean);
var lc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
var dedupe = (arr) => {
  const seen = /* @__PURE__ */ new Set();
  return arr.filter((n) => {
    const k = lc(n);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};
var first = (...xs) => xs.map(str).find(Boolean) || "";
var PUBLISHER = "VIEENT Music";
var fullName = (n) => {
  const k = lc(n);
  return k.split(" ").filter(Boolean).length >= 2 || !/[a-z]/.test(k) && /\p{L}/u.test(k);
};
function isoVN(date, time) {
  const d5 = /^\d{4}-\d{2}-\d{2}$/.test(str(date)) ? str(date) : "";
  if (!d5) return { iso: "", hasTime: false };
  const t = /^(\d{1,2}):(\d{2})/.exec(str(time));
  return { iso: `${d5}T${t ? `${t[1].padStart(2, "0")}:${t[2]}` : "00:00"}:00+07:00`, hasTime: !!t };
}
function aiOf(rel2, info) {
  const lv = info?.ai_tagging?.level;
  if (lv === "none") return "None";
  if (lv === "some") return "Partly";
  if (lv === "all") return "All";
  const g = str(rel2.gen_ai);
  if (/fully|^all/i.test(g)) return "All";
  if (/part/i.test(g)) return "Partly";
  if (/^no/i.test(g)) return "None";
  return "";
}
function notesBlock({ title, artist, when, channel, drive, share, smartlink, upc, report, linkdash }) {
  return [
    `T\xEAn B\xE0i H\xE1t: ${title}`,
    `Ca s\u0129: ${artist}`,
    `Ng\xE0y Ph\xE1t H\xE0nh: ${when}`,
    "---------------------",
    `CHANNEL: ${channel}`,
    "---------------------",
    `1. LINK DRIVE: ${drive}`,
    `2. LINK SHARE: ${share}`,
    `3. SMARTLINK: ${smartlink}`,
    `4. LINKDASH: ${linkdash || ""}`,
    `5. UPC: ${upc}`,
    `7. MEDIA REPORT: ${report}`
  ].join("\n");
}
function buildDraft(rel2, info, tracks) {
  const r = rel2 || {}, i = info || {};
  const errors = [], warnings = [], rows = [];
  const row = (field, value, src, status = "ok") => rows.push({ field, value: Array.isArray(value) ? value.join(", ") : value || "", src, status });
  const title = first(i.song_title, r.title);
  const mains = dedupe(names(first(i.performer, r.main_artist)));
  const feats = dedupe(names(first(i.featuring, r.feature_artist))).filter((n) => !mains.some((m) => lc(m) === lc(n)));
  let composers = dedupe(names(first(r.publishing_composer, i.composer, r.composer)));
  let lyricists = dedupe(names(first(r.credit_lyricist, i.lyricist)));
  let producers = dedupe(names(first(r.credit_producer, i.producer, r.producer)));
  let mixers = dedupe(names(first(r.credit_mixer, i.mixer, r.mixer)));
  const label = str(r.label);
  const type = str(r.single_album_ep) || "Single";
  const { iso, hasTime } = isoVN(first(i.release_date, r.release_date), first(i.release_time, r.release_time));
  const genres = (Array.isArray(i.genres) && i.genres.length ? i.genres : [r.genre]).map(str).filter(Boolean).slice(0, 2);
  const ai = aiOf(r, i);
  const year = iso ? Number(iso.slice(0, 4)) : null;
  const rawTracks = Array.isArray(tracks) && tracks.length ? tracks : Array.isArray(i.tracks) ? i.tracks.map((t) => typeof t === "string" ? { track_name: t } : { track_name: t?.title, main_artist: t?.performer, feature_artist: t?.featuring, composer: t?.composer, lyricist: t?.lyricist, producer: t?.producer, mixer: t?.mixer }) : [];
  const multi = type === "EP" || type === "Album";
  const tl = multi ? rawTracks.filter((t) => str(t?.track_name)).slice(0, 60).map((t) => {
    const tm = dedupe(names(str(t.main_artist))), tmains = tm.length ? tm : mains;
    const tf = dedupe(names(str(t.feature_artist))).filter((n) => !tmains.some((m) => lc(m) === lc(n)));
    const pick = (v, fb) => {
      const x = dedupe(names(str(v)));
      return x.length ? x : fb;
    };
    const tc = pick(t.composer, composers), tly = pick(t.lyricist, lyricists), tp = pick(t.producer, producers), tmx = pick(t.mixer, mixers);
    return { title: str(t.track_name), mains: tmains, feats: tf, composers: tc, lyricists: tly, producers: tp, mixers: tmx };
  }) : [];
  if (multi && tl.length) {
    composers = dedupe([...composers, ...tl.flatMap((t) => t.composers)]);
    lyricists = dedupe([...lyricists, ...tl.flatMap((t) => t.lyricists)]);
    producers = dedupe([...producers, ...tl.flatMap((t) => t.producers)]);
    mixers = dedupe([...mixers, ...tl.flatMap((t) => t.mixers)]);
  }
  if (!title) errors.push("Thi\u1EBFu t\xEAn b\xE0i.");
  row("T\xEAn b\xE0i", title, "app", title ? "ok" : "missing");
  if (!["Single", "EP", "Album"].includes(type)) errors.push(`Lo\u1EA1i "${type}" ch\u01B0a h\u1ED7 tr\u1EE3 t\u1EA1o t\u1EF1 \u0111\u1ED9ng (ch\u1EC9 Single / EP / Album).`);
  if (multi && !tl.length) warnings.push(`${type} ch\u01B0a c\xF3 danh s\xE1ch b\xE0i (tracks) \u2014 v\u1EABn t\u1EA1o ${type}, b\u1EA1n th\xEAm track v\xE0 \u0111i\u1EC1n metadata tr\xEAn LBM sau.`);
  row("Lo\u1EA1i", type, "app", ["Single", "EP", "Album"].includes(type) ? "ok" : "missing");
  if (multi) row(`Danh s\xE1ch b\xE0i (${tl.length})`, tl.map((t, n) => `${n + 1}. ${t.title}`), "tab Tracks / form", tl.length ? "ok" : "default");
  if (!mains.length) errors.push("Thi\u1EBFu ngh\u1EC7 s\u0129 ch\xEDnh.");
  else if (mains.length > 4) errors.push("C\xF3 h\u01A1n 4 ngh\u1EC7 s\u0129 ch\xEDnh \u2014 LBM ch\u1EC9 cho t\u1ED1i \u0111a 4 (d\xF9ng Various Artists).");
  row("Ngh\u1EC7 s\u0129 ch\xEDnh", mains, "app", mains.length && mains.length <= 4 ? "ok" : "missing");
  row("Feature", feats, "app");
  if (!label) errors.push("Thi\u1EBFu Label.");
  row("Label", label, "app", label ? "ok" : "missing");
  if (!iso) errors.push("Thi\u1EBFu ng\xE0y ph\xE1t h\xE0nh.");
  else if (!hasTime) warnings.push("Ch\u01B0a c\xF3 gi\u1EDD ph\xE1t h\xE0nh \u2014 \u0111ang \u0111\u1EC3 00:00.");
  row("Ng\xE0y ph\xE1t h\xE0nh", iso ? iso.replace("T", " ").replace(":00+07:00", " (GMT+7)") : "", "app", iso ? "ok" : "missing");
  composers.length ? composers.forEach((n) => {
    if (!fullName(n)) errors.push(`Composer "${n}" ch\u01B0a \u0111\u1EE7 h\u1ECD v\xE0 t\xEAn \u2014 LBM b\u1EAFt bu\u1ED9c h\u1ECD t\xEAn \u0111\u1EA7y \u0111\u1EE7.`);
  }) : errors.push("Thi\u1EBFu Composer (S\xE1ng t\xE1c).");
  row("Composer", composers, "app", composers.length && composers.every(fullName) ? "ok" : "missing");
  lyricists.length ? lyricists.forEach((n) => {
    if (!fullName(n)) errors.push(`Lyricist "${n}" ch\u01B0a \u0111\u1EE7 h\u1ECD v\xE0 t\xEAn \u2014 LBM b\u1EAFt bu\u1ED9c h\u1ECD t\xEAn \u0111\u1EA7y \u0111\u1EE7.`);
  }) : errors.push("Thi\u1EBFu Lyricist (t\xE1c gi\u1EA3 l\u1EDDi) \u2014 LBM b\u1EAFt bu\u1ED9c v\u1EDBi b\xE0i c\xF3 l\u1EDDi.");
  row("Lyricist", lyricists, "app / form", lyricists.length && lyricists.every(fullName) ? "ok" : "missing");
  if (!producers.length) errors.push("Thi\u1EBFu Producer.");
  row("Producer", producers, "app", producers.length ? "ok" : "missing");
  if (!mixers.length) errors.push("Thi\u1EBFu Mixer.");
  row("Mixer", mixers, "app", mixers.length ? "ok" : "missing");
  row("Music Publisher", PUBLISHER, "m\u1EB7c \u0111\u1ECBnh", "default");
  if (!ai) errors.push("Thi\u1EBFu khai b\xE1o AI (None / Partly / All) \u2014 LBM b\u1EAFt bu\u1ED9c.");
  else if (ai === "All") errors.push("S\u1EA3n ph\u1EA9m t\u1EA1o ho\xE0n to\xE0n b\u1EB1ng AI \u2014 VIEENT kh\xF4ng nh\u1EADn.");
  row("AI (containsAi)", ai, i.ai_tagging?.level ? "form th\xF4ng tin" : "app", ai && ai !== "All" ? "ok" : "missing");
  if (!genres.length) warnings.push("Ch\u01B0a c\xF3 th\u1EC3 lo\u1EA1i (genre).");
  row("Th\u1EC3 lo\u1EA1i", genres, i.genres?.length ? "form th\xF4ng tin" : "app", genres.length ? "ok" : "missing");
  const owner = mains[0] || "";
  row("\xA9 / \u2117 (ch\u1EE7 s\u1EDF h\u1EEFu, n\u0103m)", owner && year ? `${owner}, ${year}` : "", "m\u1EB7c \u0111\u1ECBnh theo ngh\u1EC7 s\u0129 ch\xEDnh", "default");
  row("Ng\xF4n ng\u1EEF (metadata + audio)", "vi", "m\u1EB7c \u0111\u1ECBnh", "default");
  row("Parental advisory", "NotExplicit", "m\u1EB7c \u0111\u1ECBnh", "default");
  row("Gi\xE1 (release / track)", "Digital45 / Front", "m\u1EB7c \u0111\u1ECBnh nh\u01B0 c\xE1c s\u1EA3n ph\u1EA9m hi\u1EC7n c\xF3", "default");
  row("Smartlink", str(r.smartlink), "app", r.smartlink ? "ok" : "default");
  warnings.push("Audio (WAV/FLAC) v\xE0 \u1EA3nh b\xECa 3000\xD73000 c\u1EA7n upload th\u1EE7 c\xF4ng tr\xEAn LBM sau khi t\u1EA1o \u2014 app ch\u01B0a upload file.");
  warnings.push("UPC/ISRC \u0111\u01B0\u1EE3c LBM c\u1EA5p khi giao nh\u1EADn; tag (FULL+CID\u2026) v\xE0 b\u1EA3n quy\u1EC1n theo track c\u1EA7n \u0111i\u1EC1n tr\xEAn LBM.");
  const when = iso ? iso.slice(0, 10) + " " + iso.slice(11, 19) : "";
  const notes = notesBlock({ title, artist: mains.join(", "), when, channel: str(r.requester_segment), drive: str(r.drive_link), share: str(r.link_share), smartlink: str(r.smartlink), upc: str(r.upc), report: str(r.link_media_report) });
  const contributors = [
    ...mains.map((n) => ({ name: n, role: "MainArtist" })),
    ...feats.map((n) => ({ name: n, role: "FeaturedArtist" })),
    ...composers.map((n) => ({ name: n, role: "Composer" })),
    ...lyricists.map((n) => ({ name: n, role: "Lyricist" })),
    { name: PUBLISHER, role: "MusicPublisher" },
    ...producers.map((n) => ({ name: n, role: "Producer" })),
    ...mixers.map((n) => ({ name: n, role: "Mixer" })),
    ...mains.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" })),
    ...feats.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" }))
  ];
  const clipSec = (() => {
    const v = str(i.preview_time);
    if (!v) return null;
    if (/^\d+(\.\d+)?$/.test(v)) return Math.round(Number(v));
    const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(v);
    return m ? m[3] != null ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2]) : null;
  })();
  const product = { clipStartSeconds: clipSec, title, releaseType: type, labelName: label, releaseDate: iso, originalReleaseDate: iso, genreNames: genres, containsAi: ai, cLineText: owner, cLineYear: year, pLineText: owner, pLineYear: year, rightHolder: owner, metadataLanguageCode: "vi", metadataAudioLanguageCode: "vi", metadataParentalAdvisory: "NotExplicit", releasePriceTier: "Digital45", trackPriceTier: "Front", smartlink: str(r.smartlink), notes };
  const contribOf = (t) => [
    ...t.mains.map((n) => ({ name: n, role: "MainArtist" })),
    ...t.feats.map((n) => ({ name: n, role: "FeaturedArtist" })),
    ...t.composers.map((n) => ({ name: n, role: "Composer" })),
    ...t.lyricists.map((n) => ({ name: n, role: "Lyricist" })),
    { name: PUBLISHER, role: "MusicPublisher" },
    ...t.producers.map((n) => ({ name: n, role: "Producer" })),
    ...t.mixers.map((n) => ({ name: n, role: "Mixer" })),
    ...t.mains.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" })),
    ...t.feats.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" }))
  ];
  const outTracks = tl.map((t) => ({ title: t.title, contributors: contribOf(t) }));
  tl.forEach((t) => {
    [...t.composers, ...t.lyricists].forEach((n) => {
      if (!fullName(n)) warnings.push(`B\xE0i "${t.title}": "${n}" ch\u01B0a \u0111\u1EE7 h\u1ECD v\xE0 t\xEAn \u2014 s\u1EEDa tr\xEAn LBM tr\u01B0\u1EDBc khi g\u1EEDi duy\u1EC7t.`);
    });
  });
  if (multi && rawTracks.length > tl.length) warnings.push(`${rawTracks.length - tl.length} b\xE0i kh\xF4ng c\xF3 t\xEAn ho\u1EB7c v\u01B0\u1EE3t gi\u1EDBi h\u1EA1n 60 n\xEAn b\u1ECB b\u1ECF qua \u2014 th\xEAm tr\xEAn LBM.`);
  return { product, contributors, tracks: outTracks, rows, errors: [...new Set(errors)], warnings: [...new Set(warnings)], ready: new Set(errors).size === 0 };
}

// _to_delete/t810/e.mjs
var p = 0;
var f = 0;
var ok = (c, m) => {
  if (c) p++;
  else {
    f++;
    console.log("FAIL", m);
  }
};
var rel = { title: "Not MOB", main_artist: "NICORUS", label: "EEZO", release_date: "2026-12-15", single_album_ep: "Single", genre: "R&B/Soul", publishing_composer: "Ph\u1EA1m V\u0103n T\xE2m", credit_lyricist: "Ph\u1EA1m V\u0103n T\xE2m, V\u0169 V\u0103n Nam", credit_producer: "Micheal Vu, \uAC1C\uC774\uB9AC", credit_mixer: "\uAC1C\uC774\uB9AC" };
var d = buildDraft(rel, {}, []);
var mixer = d.rows.find((r) => r.field === "Mixer");
var prod = d.rows.find((r) => r.field === "Producer");
ok(mixer && mixer.status === "ok" && mixer.value === "\uAC1C\uC774\uB9AC", "mixer kept " + JSON.stringify(mixer));
ok(prod && prod.value === "Micheal Vu, \uAC1C\uC774\uB9AC", "producer kept both " + JSON.stringify(prod));
ok(!d.errors.some((e) => /Mixer/.test(e)), "no missing-mixer error " + JSON.stringify(d.errors));
ok(fullName("\uAC1C\uC774\uB9AC") && fullName("Nguy\u1EC5n V\u0103n A") && !fullName("Nguyen") && fullName("\u738B\u5C0F\u660E"), "fullName rules");
var d2 = buildDraft({ ...rel, credit_mixer: "N/A", credit_producer: "none" }, {}, []);
ok(d2.errors.some((e) => /Mixer/.test(e)), "N/A still blank -> missing mixer");
var d3 = buildDraft({ ...rel, credit_mixer: "Ph\u1EA1m V\u0103n T\xE2m, pham van tam" }, {}, []);
ok(d3.rows.find((r) => r.field === "Mixer").value === "Ph\u1EA1m V\u0103n T\xE2m", "accent dedupe");
var d4 = buildDraft({ ...rel, main_artist: "NICORUS", feature_artist: "\uAC1C\uC774\uB9AC" }, {}, []);
ok(d4.rows.find((r) => r.field === "Feature").value.includes("\uAC1C\uC774\uB9AC"), "korean feature kept");
console.log(p + " pass, " + f + " fail");
