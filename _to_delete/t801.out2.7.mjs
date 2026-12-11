// lib/lbmDraft.js
var str = (v) => String(v ?? "").trim();
var BLANKS = /* @__PURE__ */ new Set(["n a", "na", "none", "no", "nil", "null", "khong", "khong co", "chua co", "khong ro", "undefined"]);
var names = (v) => (BLANKS.has(String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()) ? "" : String(v ?? "")).split(/\s*[,;/&]\s*|\s+(?:ft\.?|feat\.?|x)\s+/i).map((x) => x.trim()).filter(Boolean);
var lc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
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
var fullName = (n) => lc(n).split(" ").filter(Boolean).length >= 2;
function isoVN(date, time) {
  const d2 = /^\d{4}-\d{2}-\d{2}$/.test(str(date)) ? str(date) : "";
  if (!d2) return { iso: "", hasTime: false };
  const t = /^(\d{1,2}):(\d{2})/.exec(str(time));
  return { iso: `${d2}T${t ? `${t[1].padStart(2, "0")}:${t[2]}` : "00:00"}:00+07:00`, hasTime: !!t };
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
function buildDraft(rel2, info) {
  const r2 = rel2 || {}, i = info || {};
  const errors = [], warnings = [], rows = [];
  const row = (field, value, src, status = "ok") => rows.push({ field, value: Array.isArray(value) ? value.join(", ") : value || "", src, status });
  const title = first(i.song_title, r2.title);
  const mains = dedupe(names(first(i.performer, r2.main_artist)));
  const feats = dedupe(names(first(i.featuring, r2.feature_artist))).filter((n) => !mains.some((m) => lc(m) === lc(n)));
  const composers = dedupe(names(first(r2.publishing_composer, i.composer, r2.composer)));
  const lyricists = dedupe(names(first(r2.credit_lyricist, i.lyricist)));
  const producers = dedupe(names(first(r2.credit_producer, i.producer, r2.producer)));
  const mixers = dedupe(names(first(r2.credit_mixer, i.mixer, r2.mixer)));
  const label = str(r2.label);
  const type = str(r2.single_album_ep) || "Single";
  const { iso, hasTime } = isoVN(first(i.release_date, r2.release_date), first(i.release_time, r2.release_time));
  const genres = (Array.isArray(i.genres) && i.genres.length ? i.genres : [r2.genre]).map(str).filter(Boolean).slice(0, 2);
  const ai = aiOf(r2, i);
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
  row("Smartlink", str(r2.smartlink), "app", r2.smartlink ? "ok" : "default");
  warnings.push("Audio (WAV/FLAC) v\xE0 \u1EA3nh b\xECa 3000\xD73000 c\u1EA7n upload th\u1EE7 c\xF4ng tr\xEAn LBM sau khi t\u1EA1o \u2014 app ch\u01B0a upload file.");
  warnings.push("UPC/ISRC \u0111\u01B0\u1EE3c LBM c\u1EA5p khi giao nh\u1EADn; tag (FULL+CID\u2026) v\xE0 b\u1EA3n quy\u1EC1n theo track c\u1EA7n \u0111i\u1EC1n tr\xEAn LBM.");
  const when = iso ? iso.slice(0, 10) + " " + iso.slice(11, 19) : "";
  const notes = notesBlock({ title, artist: mains.join(", "), when, channel: str(r2.requester_segment), drive: str(r2.drive_link), share: str(r2.link_share), smartlink: str(r2.smartlink), upc: str(r2.upc), report: str(r2.link_media_report) });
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
  const product = { clipStartSeconds: clipSec, title, releaseType: type, labelName: label, releaseDate: iso, originalReleaseDate: iso, genreNames: genres, containsAi: ai, cLineText: owner, cLineYear: year, pLineText: owner, pLineYear: year, rightHolder: owner, metadataLanguageCode: "vi", metadataAudioLanguageCode: "vi", metadataParentalAdvisory: "NotExplicit", releasePriceTier: "Digital45", trackPriceTier: "Front", smartlink: str(r2.smartlink), notes };
  return { product, contributors, rows, errors, warnings, ready: errors.length === 0 };
}
var listOf = (d2) => {
  if (Array.isArray(d2)) return d2;
  if (d2 && typeof d2 === "object") {
    for (const k of ["data", "result", "results", "items", "value"]) if (Array.isArray(d2[k])) return d2[k];
    const a = Object.values(d2).find(Array.isArray);
    if (a) return a;
  }
  return [];
};
async function resolveDraft(tool2, draft) {
  const out2 = { label: null, genres: [], artists: [], problems: [] };
  const list = listOf;
  let labErr = "", genErr = "";
  const lab = list(await tool2("labels_get_labels", {}).catch((e) => {
    labErr = e?.message || "l\u1ED7i";
    return [];
  }));
  const hit = lab.find((l) => lc(l.name) === lc(draft.product.labelName)) || lab.find((l) => lc(l.alias) === lc(draft.product.labelName));
  if (hit) out2.label = { id: hit.id, name: hit.name };
  else if (labErr || !lab.length) out2.problems.push(`Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c danh s\xE1ch label t\u1EEB LBM (${labErr || "danh s\xE1ch tr\u1ED1ng"}) \u2014 th\u1EED l\u1EA1i ho\u1EB7c k\u1EBFt n\u1ED1i l\u1EA1i LBM.`);
  else out2.problems.push(`Label "${draft.product.labelName}" ch\u01B0a c\xF3 tr\xEAn LBM \u2014 h\xE3y t\u1EA1o label tr\xEAn LBM tr\u01B0\u1EDBc.`);
  if (draft.product.genreNames.length) {
    const gs = list(await tool2("genres_get_genres", {}).catch((e) => {
      genErr = e?.message || "l\u1ED7i";
      return [];
    }));
    if (!gs.length) out2.problems.push(`Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c danh s\xE1ch th\u1EC3 lo\u1EA1i t\u1EEB LBM (${genErr || "danh s\xE1ch tr\u1ED1ng"}).`);
    if (gs.length) draft.product.genreNames.forEach((g) => {
      const m = gs.find((x) => lc(x.name) === lc(g));
      if (m) out2.genres.push({ id: m.id, name: m.name });
      else out2.problems.push(`Th\u1EC3 lo\u1EA1i "${g}" ch\u01B0a kh\u1EDBp v\u1EDBi danh s\xE1ch th\u1EC3 lo\u1EA1i c\u1EE7a LBM.`);
    });
  }
  const uniq = dedupe(draft.contributors.map((c) => c.name));
  for (const n of uniq) {
    const rs = list(await tool2("artists_get_all", { search: n, page: 1, pageSize: 10 }).catch(() => []));
    const m = rs.find((a) => lc(a.name) === lc(n));
    out2.artists.push(m ? { name: n, id: m.id, exists: true } : { name: n, id: null, exists: false });
  }
  return out2;
}

// lib/lbmMcp.js
var LBM_WEB = "https://vieent.labelmaster.app";

// lib/lbmProduct.js
var productUrl = (id) => `${LBM_WEB}/products/${id}`;

// lib/lbmCreateRun.js
var idOf = (r2) => {
  const v = r2 && typeof r2 === "object" ? r2.id ?? r2.productId ?? r2.artistId ?? r2.data?.id : r2;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
var stepErr = (step, e, extra) => Object.assign(new Error(`${step}: ${e.message || e}`), { code: e.code || "step", step, ...extra || {} });
async function createOnLbm(tool2, draft, resolved, onCreated) {
  const P = draft.product;
  if (!resolved?.label?.id) throw stepErr("Label", new Error("Label ch\u01B0a c\xF3 tr\xEAn LBM."));
  const log = [];
  const artistId = {};
  for (const a of resolved.artists || []) {
    if (a.exists && a.id) {
      artistId[a.name] = a.id;
      continue;
    }
    try {
      const r2 = await tool2("artists_create", { body: { name: a.name } });
      const id = idOf(r2);
      if (!id) throw new Error("LBM kh\xF4ng tr\u1EA3 v\u1EC1 id ngh\u1EC7 s\u0129.");
      artistId[a.name] = id;
      log.push(`T\u1EA1o ngh\u1EC7 s\u0129 ${a.name}`);
    } catch (e) {
      throw stepErr(`T\u1EA1o ngh\u1EC7 s\u0129 "${a.name}"`, e);
    }
  }
  let productId;
  try {
    const r2 = await tool2("products_create_draft_product", { body: { title: P.title, labelId: resolved.label.id, releaseType: P.releaseType, type: "New" } });
    productId = idOf(r2);
    if (!productId) throw new Error("LBM kh\xF4ng tr\u1EA3 v\u1EC1 id s\u1EA3n ph\u1EA9m.");
    log.push("T\u1EA1o s\u1EA3n ph\u1EA9m nh\xE1p");
  } catch (e) {
    throw stepErr("T\u1EA1o s\u1EA3n ph\u1EA9m nh\xE1p", e);
  }
  if (onCreated) await onCreated(productId);
  const fail = (step, e) => stepErr(step, e, { productId });
  try {
    await tool2("products_update_product", { id: String(productId), body: {
      title: P.title,
      titleVersion: null,
      labelId: resolved.label.id,
      releaseType: P.releaseType,
      type: "New",
      isCompilation: false,
      catalogNumber: null,
      upcCode: null,
      releaseDate: P.releaseDate,
      originalReleaseDate: P.originalReleaseDate,
      cLineText: P.cLineText,
      cLineYear: P.cLineYear,
      pLineText: P.pLineText,
      pLineYear: P.pLineYear,
      rightHolder: P.rightHolder,
      metadataLanguageCode: P.metadataLanguageCode,
      metadataAudioLanguageCode: P.metadataAudioLanguageCode,
      metadataParentalAdvisory: P.metadataParentalAdvisory,
      containsAi: P.containsAi,
      releasePriceTier: P.releasePriceTier,
      trackPriceTier: P.trackPriceTier,
      primaryGenreId: resolved.genres?.[0]?.id ?? null,
      secondaryGenreId: resolved.genres?.[1]?.id ?? null,
      contributors: draft.contributors.map((c) => ({ artistId: artistId[c.name], contributorRole: c.role, ...c.performerRole ? { performerRole: c.performerRole } : {} }))
    } });
    log.push("\u0110i\u1EC1n th\xF4ng tin v\xE0 ng\u01B0\u1EDDi tham gia");
  } catch (e) {
    throw fail("\u0110i\u1EC1n th\xF4ng tin s\u1EA3n ph\u1EA9m", e);
  }
  if (P.smartlink) {
    try {
      await tool2("products_update_smartlink", { id: String(productId), body: { smartlink: P.smartlink } });
      log.push("\u0110i\u1EC1n smartlink");
    } catch (e) {
      log.push(`\u26A0 Smartlink ch\u01B0a \u0111i\u1EC1n \u0111\u01B0\u1EE3c (${e.message})`);
    }
  }
  if (P.releaseType === "Single") {
    try {
      const t = await tool2("product_tracks_add_draft_track_without_audio_file", { body: { productId } });
      let trackId = idOf(t);
      if (!trackId) {
        const g = await tool2("product_tracks_get_by_product", { productId: String(productId) });
        const arr = Array.isArray(g) ? g : g?.data || g?.result || [];
        trackId = idOf(arr[arr.length - 1]);
      }
      if (!trackId) throw new Error("LBM kh\xF4ng tr\u1EA3 v\u1EC1 id track.");
      await tool2("product_tracks_update_track", { id: String(trackId), body: {
        productId,
        title: P.title,
        titleVersion: null,
        contributors: [],
        isrcCode: null,
        secondaryIsrcCode: null,
        youtubeVideoId: null,
        clipStartTimeInSeconds: Number.isInteger(P.clipStartSeconds) ? P.clipStartSeconds : null,
        cLineText: null,
        cLineYear: null,
        pLineText: null,
        pLineYear: null,
        rightHolder: null,
        metadataAudioLanguageCode: null,
        metadataParentalAdvisory: null,
        containsAi: null,
        primaryGenreId: null,
        secondaryGenreId: null
      } });
      log.push("T\u1EA1o track tr\u1ED1ng (ch\u01B0a c\xF3 audio) v\xE0 \u0111i\u1EC1n t\xEAn b\xE0i");
    } catch (e) {
      log.push(`\u26A0 Track tr\u1ED1ng ch\u01B0a t\u1EA1o \u0111\u01B0\u1EE3c (${e.message}) \u2014 th\xEAm tay tr\xEAn LBM`);
    }
  }
  try {
    const notes = P.notes.replace(/^4\. LINKDASH: .*$/m, `4. LINKDASH: ${productUrl(productId)}`);
    await tool2("products_update_notes", { id: String(productId), body: { notes } });
    log.push("Ghi ch\xFA (LINK DRIVE / SHARE / SMARTLINK / LINKDASH / UPC / MEDIA REPORT)");
  } catch (e) {
    log.push(`\u26A0 Ghi ch\xFA ch\u01B0a ghi \u0111\u01B0\u1EE3c (${e.message})`);
  }
  let validation = null;
  try {
    const v = await tool2("products_validate", { id: String(productId) });
    validation = typeof v === "string" ? v.slice(0, 1500) : JSON.stringify(v).slice(0, 1500);
  } catch {
  }
  return { productId, url: productUrl(productId), log, validation };
}

// _to_delete/t801.mjs
var rel = { title: "Kh\xF4ng M\u1ED9t Ai Thi\u1EBFu Ai", main_artist: "C\u1ED9ng Em", label: "C\u1ED9ng Em", single_album_ep: "Single", release_date: "2026-12-21", release_time: "19:00", genre: "Pop", publishing_composer: "C\u1ED9ng Em", credit_lyricist: "C\u1ED9ng Em", credit_producer: "C\u1ED9ng Em", credit_mixer: "C\u1ED9ng Em" };
var d = buildDraft(rel, { genres: ["R&B/Soul", "Pop"], preview_time: "01:05" });
console.log("ready", d.ready, "errors", JSON.stringify(d.errors), "clip", d.product.clipStartSeconds);
var calls = [];
var tool = async (n, a) => {
  calls.push(n);
  if (n === "labels_get_labels") return { result: [{ id: 628, name: "C\u1ED9ng Em" }] };
  if (n === "genres_get_genres") return { result: [{ id: 1, name: "Pop" }, { id: 2, name: "R&B/Soul" }] };
  if (n === "artists_get_all") return { data: [{ id: 7, name: a.search }] };
  if (n === "products_create_draft_product") return { id: 27636 };
  if (n === "product_tracks_add_draft_track_without_audio_file") return { id: 555 };
  if (n === "product_tracks_update_track") {
    console.log("track body", JSON.stringify(a.body));
    return {};
  }
  return {};
};
var r = await resolveDraft(tool, d);
var out = await createOnLbm(tool, d, r, async () => {
});
console.log(calls.filter((c) => !/get_all|labels_get|genres_get/.test(c)).join(" > "));
console.log(out.log.join(" | "));
