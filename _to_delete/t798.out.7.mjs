// lib/lbmDraft.js
var str = (v) => String(v ?? "").trim();
var names = (v) => String(v ?? "").split(/\s*[,;/&]\s*|\s+(?:ft\.?|feat\.?|x)\s+/i).map((x) => x.trim()).filter(Boolean);
var lc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
var dedupe = (arr) => {
  const seen = /* @__PURE__ */ new Set();
  return arr.filter((n2) => {
    const k = lc(n2);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};
var first = (...xs) => xs.map(str).find(Boolean) || "";
var PUBLISHER = "VIEENT Music";
var fullName = (n2) => lc(n2).split(" ").filter(Boolean).length >= 2;
function isoVN(date, time) {
  const d2 = /^\d{4}-\d{2}-\d{2}$/.test(str(date)) ? str(date) : "";
  if (!d2) return { iso: "", hasTime: false };
  const t = /^(\d{1,2}):(\d{2})/.exec(str(time));
  return { iso: `${d2}T${t ? `${t[1].padStart(2, "0")}:${t[2]}` : "00:00"}:00+07:00`, hasTime: !!t };
}
function aiOf(rel2, info2) {
  const lv = info2?.ai_tagging?.level;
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
function buildDraft(rel2, info2) {
  const r = rel2 || {}, i = info2 || {};
  const errors = [], warnings = [], rows = [];
  const row = (field, value, src, status = "ok") => rows.push({ field, value: Array.isArray(value) ? value.join(", ") : value || "", src, status });
  const title = first(i.song_title, r.title);
  const mains = dedupe(names(first(i.performer, r.main_artist)));
  const feats = dedupe(names(first(i.featuring, r.feature_artist))).filter((n2) => !mains.some((m) => lc(m) === lc(n2)));
  const composers = dedupe(names(first(i.composer, r.composer)));
  const lyricists = dedupe(names(first(i.lyricist)));
  const producers = dedupe(names(first(i.producer, r.producer)));
  const mixers = dedupe(names(first(i.mixer, r.mixer)));
  const label = str(r.label);
  const type = str(r.single_album_ep) || "Single";
  const { iso, hasTime } = isoVN(first(i.release_date, r.release_date), first(i.release_time, r.release_time));
  const genres = (Array.isArray(i.genres) && i.genres.length ? i.genres : [r.genre]).map(str).filter(Boolean).slice(0, 2);
  const ai = aiOf(r, i);
  const year = iso ? Number(iso.slice(0, 4)) : null;
  if (!title) errors.push("Thi\u1EBFu t\xEAn b\xE0i.");
  row("T\xEAn b\xE0i", title, "app", title ? "ok" : "missing");
  if (type !== "Single") errors.push(`Lo\u1EA1i ${type}: b\u1EA3n \u0111\u1EA7u ti\xEAn ch\u1EC9 t\u1EA1o t\u1EF1 \u0111\u1ED9ng Single \u2014 h\xE3y t\u1EA1o ${type} tr\u1EF1c ti\u1EBFp tr\xEAn LBM.`);
  row("Lo\u1EA1i", type, "app", type === "Single" ? "ok" : "missing");
  if (!mains.length) errors.push("Thi\u1EBFu ngh\u1EC7 s\u0129 ch\xEDnh.");
  else if (mains.length > 4) errors.push("C\xF3 h\u01A1n 4 ngh\u1EC7 s\u0129 ch\xEDnh \u2014 LBM ch\u1EC9 cho t\u1ED1i \u0111a 4 (d\xF9ng Various Artists).");
  row("Ngh\u1EC7 s\u0129 ch\xEDnh", mains, "app", mains.length && mains.length <= 4 ? "ok" : "missing");
  row("Feature", feats, "app");
  if (!label) errors.push("Thi\u1EBFu Label.");
  row("Label", label, "app", label ? "ok" : "missing");
  if (!iso) errors.push("Thi\u1EBFu ng\xE0y ph\xE1t h\xE0nh.");
  else if (!hasTime) warnings.push("Ch\u01B0a c\xF3 gi\u1EDD ph\xE1t h\xE0nh \u2014 \u0111ang \u0111\u1EC3 00:00.");
  row("Ng\xE0y ph\xE1t h\xE0nh", iso ? iso.replace("T", " ").replace(":00+07:00", " (GMT+7)") : "", "app", iso ? "ok" : "missing");
  composers.length ? composers.forEach((n2) => {
    if (!fullName(n2)) errors.push(`Composer "${n2}" ch\u01B0a \u0111\u1EE7 h\u1ECD v\xE0 t\xEAn \u2014 LBM b\u1EAFt bu\u1ED9c h\u1ECD t\xEAn \u0111\u1EA7y \u0111\u1EE7.`);
  }) : errors.push("Thi\u1EBFu Composer (S\xE1ng t\xE1c).");
  row("Composer", composers, "app", composers.length && composers.every(fullName) ? "ok" : "missing");
  lyricists.length ? lyricists.forEach((n2) => {
    if (!fullName(n2)) errors.push(`Lyricist "${n2}" ch\u01B0a \u0111\u1EE7 h\u1ECD v\xE0 t\xEAn \u2014 LBM b\u1EAFt bu\u1ED9c h\u1ECD t\xEAn \u0111\u1EA7y \u0111\u1EE7.`);
  }) : errors.push("Thi\u1EBFu Lyricist (t\xE1c gi\u1EA3 l\u1EDDi) \u2014 LBM b\u1EAFt bu\u1ED9c v\u1EDBi b\xE0i c\xF3 l\u1EDDi.");
  row("Lyricist", lyricists, "form th\xF4ng tin", lyricists.length && lyricists.every(fullName) ? "ok" : "missing");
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
  row("Smartlink", str(r.smartlink), "app", r.smartlink ? "ok" : "default");
  warnings.push("Audio (WAV/FLAC) v\xE0 \u1EA3nh b\xECa 3000\xD73000 c\u1EA7n upload th\u1EE7 c\xF4ng tr\xEAn LBM sau khi t\u1EA1o \u2014 app ch\u01B0a upload file.");
  warnings.push("UPC/ISRC \u0111\u01B0\u1EE3c LBM c\u1EA5p khi giao nh\u1EADn; tag (FULL+CID\u2026) v\xE0 b\u1EA3n quy\u1EC1n theo track c\u1EA7n \u0111i\u1EC1n tr\xEAn LBM.");
  const when = iso ? iso.slice(0, 10) + " " + iso.slice(11, 19) : "";
  const notes = notesBlock({ title, artist: mains.join(", "), when, channel: str(r.requester_segment), drive: str(r.drive_link), share: str(r.link_share), smartlink: str(r.smartlink), upc: str(r.upc), report: str(r.link_media_report) });
  const contributors = [
    ...mains.map((n2) => ({ name: n2, role: "MainArtist" })),
    ...feats.map((n2) => ({ name: n2, role: "FeaturedArtist" })),
    ...composers.map((n2) => ({ name: n2, role: "Composer" })),
    ...lyricists.map((n2) => ({ name: n2, role: "Lyricist" })),
    { name: PUBLISHER, role: "MusicPublisher" },
    ...producers.map((n2) => ({ name: n2, role: "Producer" })),
    ...mixers.map((n2) => ({ name: n2, role: "Mixer" })),
    ...mains.map((n2) => ({ name: n2, role: "Performer", performerRole: "Vocals" })),
    ...feats.map((n2) => ({ name: n2, role: "Performer", performerRole: "Vocals" }))
  ];
  const product = { title, releaseType: type, labelName: label, releaseDate: iso, originalReleaseDate: iso, genreNames: genres, containsAi: ai, cLineText: owner, cLineYear: year, pLineText: owner, pLineYear: year, rightHolder: owner, metadataLanguageCode: "vi", metadataAudioLanguageCode: "vi", metadataParentalAdvisory: "NotExplicit", smartlink: str(r.smartlink), notes };
  return { product, contributors, rows, errors, warnings, ready: errors.length === 0 };
}
async function resolveDraft(tool2, draft) {
  const out = { label: null, genres: [], artists: [], problems: [] };
  const list = (d2) => Array.isArray(d2) ? d2 : Array.isArray(d2?.data) ? d2.data : [];
  const lab = list(await tool2("labels_get_labels", { search: draft.product.labelName, page: 1, pageSize: 20 }).catch(() => []));
  const hit = lab.find((l) => lc(l.name) === lc(draft.product.labelName));
  if (hit) out.label = { id: hit.id, name: hit.name };
  else out.problems.push(`Label "${draft.product.labelName}" ch\u01B0a c\xF3 tr\xEAn LBM \u2014 h\xE3y t\u1EA1o label tr\xEAn LBM tr\u01B0\u1EDBc.`);
  if (draft.product.genreNames.length) {
    const gs = list(await tool2("genres_get_genres", {}).catch(() => []));
    draft.product.genreNames.forEach((g) => {
      const m = gs.find((x) => lc(x.name) === lc(g));
      if (m) out.genres.push({ id: m.id, name: m.name });
      else out.problems.push(`Th\u1EC3 lo\u1EA1i "${g}" ch\u01B0a kh\u1EDBp v\u1EDBi danh s\xE1ch th\u1EC3 lo\u1EA1i c\u1EE7a LBM.`);
    });
  }
  const uniq = dedupe(draft.contributors.map((c) => c.name));
  for (const n2 of uniq) {
    const rs3 = list(await tool2("artists_get_all", { search: n2, page: 1, pageSize: 10 }).catch(() => []));
    const m = rs3.find((a) => lc(a.name) === lc(n2));
    out.artists.push(m ? { name: n2, id: m.id, exists: true } : { name: n2, id: null, exists: false });
  }
  return out;
}

// _to_delete/t798.mjs
var n = 0;
var ok = (c, m) => {
  n++;
  if (!c) {
    console.log("FAIL", m);
    process.exitCode = 1;
  }
};
var rel = { title: "PAPA (c\u1EE7a Mina)", main_artist: "QuocDat", composer: "Hu\u1EF3nh Qu\u1ED1c \u0110\u1EA1t", producer: "JayD", mixer: "Lewiuy", label: "QuocDat", release_date: "2026-11-26", release_time: "16:00:00", genre: "Pop", single_album_ep: "Single", drive_link: "https://drive/x", link_share: "https://share/y", smartlink: "https://vieent.lnk.to/papacuamina", upc: "016627830715", link_media_report: "https://internal.vieent.com/pick-package/ab", requester_segment: "VIEENT", gen_ai: "No AI" };
var info = { lyricist: "Hu\u1EF3nh Qu\u1ED1c \u0110\u1EA1t", ai_tagging: { level: "none" }, genres: ["Pop"] };
var d = buildDraft(rel, info);
ok(d.ready && d.errors.length === 0, "PAPA ready: " + d.errors.join("|"));
ok(d.product.releaseDate === "2026-11-26T16:00:00+07:00" && d.product.containsAi === "None" && d.product.cLineYear === 2026 && d.product.cLineText === "QuocDat", "product fields");
var roles = d.contributors.map((c) => c.role + ":" + c.name).join(" ");
ok(/MainArtist:QuocDat/.test(roles) && /Composer:Huỳnh Quốc Đạt/.test(roles) && /Lyricist:Huỳnh Quốc Đạt/.test(roles) && /MusicPublisher:VIEENT Music/.test(roles) && /Producer:JayD/.test(roles) && /Mixer:Lewiuy/.test(roles) && /Performer:QuocDat/.test(roles), "contributors " + roles);
ok(d.product.notes.includes("4. LINKDASH: \n5. UPC: 016627830715") && d.product.notes.includes("CHANNEL: VIEENT") && d.product.notes.startsWith("T\xEAn B\xE0i H\xE1t: PAPA (c\u1EE7a Mina)\nCa s\u0129: QuocDat\nNg\xE0y Ph\xE1t H\xE0nh: 2026-11-26 16:00:00"), "notes block");
d = buildDraft({ ...rel, composer: "\u0110\u1EA1t" }, info);
ok(!d.ready && d.errors.some((e) => /Composer "Đạt"/.test(e)), "composer full name");
d = buildDraft(rel, { ...info, lyricist: "" });
ok(d.errors.some((e) => /Lyricist/.test(e)), "lyricist required");
d = buildDraft(rel, { ...info, ai_tagging: { level: "all" } });
ok(d.errors.some((e) => /AI/.test(e)), "all-AI refused");
d = buildDraft({ ...rel, gen_ai: "" }, { lyricist: "Hu\u1EF3nh Qu\u1ED1c \u0110\u1EA1t" });
ok(d.errors.some((e) => /AI/.test(e)), "AI required");
d = buildDraft({ ...rel, single_album_ep: "EP" }, info);
ok(d.errors.some((e) => /EP/.test(e)), "EP not auto");
d = buildDraft({ ...rel, main_artist: "A, B, C, D, E" }, info);
ok(d.errors.some((e) => /tối đa 4/.test(e)), "max 4 main");
d = buildDraft({ ...rel, main_artist: "Tabee Nguy\u1EC5n", feature_artist: "Tabee Nguy\u1EC5n, Nguy\u1EC5n LyNa" }, info);
ok(d.contributors.filter((c) => c.role === "FeaturedArtist").map((c) => c.name).join() === "Nguy\u1EC5n LyNa", "feature \u2260 main");
d = buildDraft({ ...rel, release_time: "" }, info);
ok(d.warnings.some((w) => /giờ/.test(w)) && d.product.releaseDate.endsWith("T00:00:00+07:00"), "no time warning");
d = buildDraft({}, null);
ok(!d.ready && d.errors.length >= 6, "empty release lists everything: " + d.errors.length);
ok(fullName("Hu\u1EF3nh Qu\u1ED1c \u0110\u1EA1t") && !fullName("QuocDat") && !fullName(" "), "fullName");
d = buildDraft(rel, info);
var tool = async (name, args) => ({ labels_get_labels: { data: [{ id: 400, name: "QuocDat" }] }, genres_get_genres: [{ id: 17, name: "Pop" }], artists_get_all: { data: args.search === "QuocDat" ? [{ id: 5554, name: "QuocDat" }] : [] } })[name];
var rs = await resolveDraft(tool, d);
ok(rs.label?.id === 400 && rs.genres[0].id === 17 && rs.artists.find((a) => a.name === "QuocDat").exists && !rs.artists.find((a) => a.name === "JayD").exists && rs.problems.length === 0, "resolve");
var rs2 = await resolveDraft(async () => [], d);
ok(rs2.problems.some((p) => /Label/.test(p)), "label missing flagged");
console.log(n + " checks run", process.exitCode ? "WITH FAILURES" : "all passed");
