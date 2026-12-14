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
  const d2 = /^\d{4}-\d{2}-\d{2}$/.test(str(date)) ? str(date) : "";
  if (!d2) return { iso: "", hasTime: false };
  const t = /^(\d{1,2}):(\d{2})/.exec(str(time));
  return { iso: `${d2}T${t ? `${t[1].padStart(2, "0")}:${t[2]}` : "00:00"}:00+07:00`, hasTime: !!t };
}
function aiOf(rel, info2) {
  const lv = info2?.ai_tagging?.level;
  if (lv === "none") return "None";
  if (lv === "some") return "Partly";
  if (lv === "all") return "All";
  const g = str(rel.gen_ai);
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
function buildDraft(rel, info2, tracks) {
  const r = rel || {}, i = info2 || {};
  const errors = [], warnings = [], rows = [];
  const row = (field, value, src, status = "ok") => rows.push({ field, value: Array.isArray(value) ? value.join(", ") : value || "", src, status });
  const title = first(i.song_title, r.title);
  const mains = dedupe(names(first(i.performer, r.main_artist)));
  const feats = dedupe(names(first(i.featuring, r.feature_artist))).filter((n) => !mains.some((m2) => lc(m2) === lc(n)));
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
  const ownerOf = (cl, k) => str(cl?.[k]?.owner).replace(/\s*\n+\s*/g, ", ").slice(0, 200);
  const RIGHT_TYPES = { master: "RecordProducerRight", vocal: "PerformerRight", author: "AuthorRight" };
  const dmy = (v) => /^\d{4}-\d{2}-\d{2}/.test(String(v || "")) ? String(v).slice(0, 10).split("-").reverse().join("/") : "";
  const recordsOf = (cl) => Object.keys(RIGHT_TYPES).map((k) => {
    const e = cl?.[k] || {}, ownerName = ownerOf(cl, k);
    if (!ownerName) return null;
    const until = !e.noTimeLimit && /^\d{4}-\d{2}-\d{2}/.test(String(e.validTo || "")) ? `${String(e.validTo).slice(0, 10)}T23:59:59+07:00` : "";
    const notes2 = [e.contract ? `H\u1EE3p \u0111\u1ED3ng: ${str(e.contract)}` : "", e.noTimeLimit ? "Kh\xF4ng th\u1EDDi h\u1EA1n" : dmy(e.validFrom) ? `Hi\u1EC7u l\u1EF1c t\u1EEB ${dmy(e.validFrom)}` : "", str(e.note) ? `Ghi ch\xFA: ${str(e.note)}` : ""].filter(Boolean).join(" | ").slice(0, 2e3);
    return { type: RIGHT_TYPES[k], ownerName, ...until ? { expiresAt: until } : {}, notes: notes2 || null };
  }).filter(Boolean);
  const heldOf = (cl) => {
    const all = !!r.rights_fully_held, y = (k) => all || cl?.[k]?.fullyHeld === "yes";
    const h = { master: y("master"), vocal: y("vocal"), author: y("author") };
    return h.master || h.vocal || h.author ? h : null;
  };
  const rawTracks = Array.isArray(tracks) && tracks.length ? tracks : Array.isArray(i.tracks) ? i.tracks.map((t) => typeof t === "string" ? { track_name: t } : { track_name: t?.title, main_artist: t?.performer, feature_artist: t?.featuring, composer: t?.composer, lyricist: t?.lyricist, producer: t?.producer, mixer: t?.mixer }) : [];
  const multi = type === "EP" || type === "Album";
  const tl = multi ? rawTracks.filter((t) => str(t?.track_name)).slice(0, 60).map((t) => {
    const tm = dedupe(names(str(t.main_artist))), tmains = tm.length ? tm : mains;
    const tf = dedupe(names(str(t.feature_artist))).filter((n) => !tmains.some((m2) => lc(m2) === lc(n)));
    const pick = (v, fb) => {
      const x = dedupe(names(str(v)));
      return x.length ? x : fb;
    };
    const tc = pick(t.composer, composers), tly = pick(t.lyricist, lyricists), tp = pick(t.producer, producers), tmx = pick(t.mixer, mixers);
    return { title: str(t.track_name), mains: tmains, feats: tf, composers: tc, lyricists: tly, producers: tp, mixers: tmx, cl: t.copyright_checklist || null };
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
  const relCl = r.copyright_checklist || null;
  const pOwner = ownerOf(relCl, "master") || owner, cOwner = ownerOf(relCl, "author") || owner;
  const fromChecklist = !!(ownerOf(relCl, "master") || ownerOf(relCl, "author"));
  row("\u2117 (b\u1EA3n ghi, n\u0103m)", pOwner && year ? `${pOwner}, ${year}` : "", fromChecklist && ownerOf(relCl, "master") ? "checklist b\u1EA3n quy\u1EC1n" : "m\u1EB7c \u0111\u1ECBnh theo ngh\u1EC7 s\u0129 ch\xEDnh", "default");
  row("\xA9 (t\xE1c gi\u1EA3, n\u0103m)", cOwner && year ? `${cOwner}, ${year}` : "", fromChecklist && ownerOf(relCl, "author") ? "checklist b\u1EA3n quy\u1EC1n" : "m\u1EB7c \u0111\u1ECBnh theo ngh\u1EC7 s\u0129 ch\xEDnh", "default");
  const singleHeld = type === "Single" ? heldOf(relCl) : null;
  const heldTxt = (h) => h ? [h.master && "b\u1EA3n ghi", h.vocal && "bi\u1EC3u di\u1EC5n", h.author && "t\xE1c gi\u1EA3"].filter(Boolean).join(" + ") : "";
  if (type === "Single") row("Fully held (quy\u1EC1n n\u1EAFm gi\u1EEF)", heldTxt(singleHeld) || "kh\xF4ng \u0111\xE1nh d\u1EA5u", singleHeld ? "checklist b\u1EA3n quy\u1EC1n / c\xF4ng t\u1EAFc Fully held" : "app", singleHeld ? "ok" : "default");
  else row("Fully held (quy\u1EC1n n\u1EAFm gi\u1EEF)", `${tl.filter((t) => heldOf(t.cl || relCl)).length}/${tl.length} b\xE0i c\xF3 \u0111\xE1nh d\u1EA5u`, "checklist t\u1EEBng b\xE0i", "default");
  row("Ng\xF4n ng\u1EEF (metadata + audio)", "vi", "m\u1EB7c \u0111\u1ECBnh", "default");
  row("Parental advisory", "NotExplicit", "m\u1EB7c \u0111\u1ECBnh", "default");
  row("Gi\xE1 (release / track)", "Digital45 / Front", "m\u1EB7c \u0111\u1ECBnh nh\u01B0 c\xE1c s\u1EA3n ph\u1EA9m hi\u1EC7n c\xF3", "default");
  row("Smartlink", str(r.smartlink), "app", r.smartlink ? "ok" : "default");
  warnings.push("Audio (WAV/FLAC) v\xE0 \u1EA3nh b\xECa 3000\xD73000 c\u1EA7n upload th\u1EE7 c\xF4ng tr\xEAn LBM sau khi t\u1EA1o \u2014 app ch\u01B0a upload file.");
  warnings.push("UPC/ISRC \u0111\u01B0\u1EE3c LBM c\u1EA5p khi giao nh\u1EADn; tag (FULL+CID\u2026) c\u1EA7n \u0111i\u1EC1n tr\xEAn LBM. \u2117/\xA9 v\xE0 Fully held \u0111\u01B0\u1EE3c \u0111i\u1EC1n theo checklist b\u1EA3n quy\u1EC1n n\u1EBFu \u0111\xE3 c\xF3 \u2014 ch\u01B0a c\xF3 th\xEC m\u1EB7c \u0111\u1ECBnh theo ngh\u1EC7 s\u0129 ch\xEDnh.");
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
    const m2 = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(v);
    return m2 ? m2[3] != null ? Number(m2[1]) * 3600 + Number(m2[2]) * 60 + Number(m2[3]) : Number(m2[1]) * 60 + Number(m2[2]) : null;
  })();
  const product = { clipStartSeconds: clipSec, title, releaseType: type, labelName: label, releaseDate: iso, originalReleaseDate: iso, genreNames: genres, containsAi: ai, cLineText: cOwner, cLineYear: year, pLineText: pOwner, pLineYear: year, rightHolder: pOwner, metadataLanguageCode: "vi", metadataAudioLanguageCode: "vi", metadataParentalAdvisory: "NotExplicit", releasePriceTier: "Digital45", trackPriceTier: "Front", smartlink: str(r.smartlink), notes };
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
  const outTracks = tl.map((t) => ({ title: t.title, contributors: contribOf(t), held: heldOf(t.cl || relCl), pLine: ownerOf(t.cl, "master"), cLine: ownerOf(t.cl, "author"), records: recordsOf(t.cl) }));
  tl.forEach((t) => {
    [...t.composers, ...t.lyricists].forEach((n) => {
      if (!fullName(n)) warnings.push(`B\xE0i "${t.title}": "${n}" ch\u01B0a \u0111\u1EE7 h\u1ECD v\xE0 t\xEAn \u2014 s\u1EEDa tr\xEAn LBM tr\u01B0\u1EDBc khi g\u1EEDi duy\u1EC7t.`);
    });
  });
  if (multi && rawTracks.length > tl.length) warnings.push(`${rawTracks.length - tl.length} b\xE0i kh\xF4ng c\xF3 t\xEAn ho\u1EB7c v\u01B0\u1EE3t gi\u1EDBi h\u1EA1n 60 n\xEAn b\u1ECB b\u1ECF qua \u2014 th\xEAm tr\xEAn LBM.`);
  const singleRecords = type === "Single" ? recordsOf(relCl) : [];
  const nRec = type === "Single" ? singleRecords.length : outTracks.reduce((n, t) => n + t.records.length, 0);
  rows.push({ field: "B\u1EA3n ghi quy\u1EC1n (owner / h\u1EA1n / h\u1EE3p \u0111\u1ED3ng)", value: nRec ? `${nRec} b\u1EA3n ghi` : "kh\xF4ng c\xF3 owner trong checklist", src: "checklist b\u1EA3n quy\u1EC1n", status: nRec ? "ok" : "default" });
  return { product, singleHeld, singleRecords, year, contributors, tracks: outTracks, rows, errors: [...new Set(errors)], warnings: [...new Set(warnings)], ready: new Set(errors).size === 0 };
}

// _to_delete/t811/d.mjs
var ok = (c, s) => console.log(c ? "PASS" : "FAIL", s);
var base = { title: "B\xE0i A", main_artist: "Huy V\u0129nh", label: "Music Co.", single_album_ep: "Single", release_date: "2026-12-26", release_time: "19:30", publishing_composer: "Nguy\u1EC5n V\u0103n An", credit_lyricist: "Nguy\u1EC5n V\u0103n An", credit_producer: "Tr\u1EA7n V\u0103n B\xECnh", credit_mixer: "L\xEA V\u0103n C\u01B0\u1EDDng" };
var info = { ai_tagging: { level: "none" }, genres: ["Pop"] };
var d = buildDraft({ ...base, copyright_checklist: { master: { owner: "C\xF4ng ty ABC", fullyHeld: "yes" }, vocal: { owner: "Huy V\u0129nh", fullyHeld: "no" }, author: { owner: "Nguy\u1EC5n V\u0103n An\nv\xE0 B\xECnh", fullyHeld: "yes" } } }, info, []);
ok(d.product.pLineText === "C\xF4ng ty ABC" && d.product.rightHolder === "C\xF4ng ty ABC", "single: \u2117 owner from master: " + d.product.pLineText);
ok(d.product.cLineText === "Nguy\u1EC5n V\u0103n An, v\xE0 B\xECnh", "single: \xA9 owner from author (newline -> comma): " + d.product.cLineText);
ok(d.product.pLineYear === 2026 && d.product.cLineYear === 2026, "years");
ok(d.singleHeld && d.singleHeld.master && !d.singleHeld.vocal && d.singleHeld.author, "single fully held flags");
d = buildDraft({ ...base }, info, []);
ok(d.product.pLineText === "Huy V\u0129nh" && d.product.cLineText === "Huy V\u0129nh" && d.singleHeld === null, "single default: main artist, no fully-held call");
d = buildDraft({ ...base, rights_fully_held: true }, info, []);
ok(d.singleHeld && d.singleHeld.master && d.singleHeld.vocal && d.singleHeld.author, "rights_fully_held ticks all three");
d = buildDraft({ ...base, single_album_ep: "EP" }, info, [
  { track_name: "T1", copyright_checklist: { master: { owner: "H\xE3ng X", fullyHeld: "yes" }, author: { owner: "T\xE1c gi\u1EA3 Y" } } },
  { track_name: "T2", copyright_checklist: {} }
]);
ok(d.tracks.length === 2 && d.tracks[0].pLine === "H\xE3ng X" && d.tracks[0].cLine === "T\xE1c gi\u1EA3 Y" && d.tracks[0].held?.master === true, "EP track 1 own owners + held");
ok(d.tracks[1].pLine === "" && d.tracks[1].held === null, "EP track 2 inherits (no owner, no held)");
ok(d.ready === true || d.errors.length === 0, "still ready: " + JSON.stringify(d.errors));
d = buildDraft({ ...base, copyright_checklist: { master: { owner: "H\xE3ng X", validFrom: "2026-01-02", validTo: "2027-12-31", contract: "https://drive.google.com/file/d/abc", note: "ok" }, vocal: { owner: "" }, author: { owner: "T\xE1c gi\u1EA3 Y", noTimeLimit: true } } }, info, []);
ok(d.singleRecords.length === 2, "two records (vocal has no owner)");
var m = d.singleRecords.find((x) => x.type === "RecordProducerRight");
var a2 = d.singleRecords.find((x) => x.type === "AuthorRight");
ok(m.expiresAt === "2027-12-31T23:59:59+07:00", "expiry from validTo: " + m.expiresAt);
ok(m.notes.includes("https://drive.google.com/file/d/abc") && m.notes.includes("02/01/2026") && m.notes.includes("Ghi ch\xFA: ok"), "notes: " + m.notes);
ok(!a2.expiresAt && a2.notes === "Kh\xF4ng th\u1EDDi h\u1EA1n", "no expiry when Kh\xF4ng th\u1EDDi h\u1EA1n");
d = buildDraft({ ...base, single_album_ep: "EP" }, info, [{ track_name: "T1", copyright_checklist: { master: { owner: "H\xE3ng X", validTo: "2027-01-01" } } }, { track_name: "T2" }]);
ok(d.tracks[0].records.length === 1 && d.tracks[1].records.length === 0, "EP per-track records");
