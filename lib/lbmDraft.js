// Round 798 — release → LabelMaster draft (PURE, no network). Builds the fields LBM needs, applies LBM's own rules (guides: required roles,
// full-name composers, ≤4 main artists, AI flag) and says what is missing — shown as a PREVIEW before anything is created. Server + client safe.
const str = (v) => String(v ?? "").trim();
const BLANKS = new Set(["n a", "na", "none", "no", "nil", "null", "khong", "khong co", "chua co", "khong ro", "undefined"]);   // Round 799b — "N/A" typed in a credit box is NOT a person (it used to be split into "N" and "A")
const names = (v) => (BLANKS.has(lc(v)) ? "" : String(v ?? "")).split(/\s*[,;/&]\s*|\s+(?:ft\.?|feat\.?|x)\s+/i).map((x) => x.trim()).filter(Boolean);
// Round 810 — letters of ANY script count (Korean / Chinese / Thai names used to normalise to "" and were dropped as blank)
const lc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const dedupe = (arr) => { const seen = new Set(); return arr.filter((n) => { const k = lc(n); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
const first = (...xs) => xs.map(str).find(Boolean) || "";
export const PUBLISHER = "VIEENT Music";
// a name with no Latin letters (Korean, Chinese, Thai…) cannot be judged by word count, so it is accepted as complete
export const fullName = (n) => { const k = lc(n); return k.split(" ").filter(Boolean).length >= 2 || (!/[a-z]/.test(k) && /\p{L}/u.test(k)); };

function isoVN(date, time) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(str(date)) ? str(date) : "";
  if (!d) return { iso: "", hasTime: false };
  const t = /^(\d{1,2}):(\d{2})/.exec(str(time));
  return { iso: `${d}T${t ? `${t[1].padStart(2, "0")}:${t[2]}` : "00:00"}:00+07:00`, hasTime: !!t };
}
function aiOf(rel, info) {
  const lv = info?.ai_tagging?.level;
  if (lv === "none") return "None"; if (lv === "some") return "Partly"; if (lv === "all") return "All";
  const g = str(rel.gen_ai);
  if (/fully|^all/i.test(g)) return "All"; if (/part/i.test(g)) return "Partly"; if (/^no/i.test(g)) return "None";
  return "";
}

// the notes block the team already writes on every LBM product (LINKDASH is filled after create)
export function notesBlock({ title, artist, when, channel, drive, share, smartlink, upc, report, linkdash }) {
  return [
    `Tên Bài Hát: ${title}`, `Ca sĩ: ${artist}`, `Ngày Phát Hành: ${when}`,
    "---------------------", `CHANNEL: ${channel}`, "---------------------",
    `1. LINK DRIVE: ${drive}`, `2. LINK SHARE: ${share}`, `3. SMARTLINK: ${smartlink}`, `4. LINKDASH: ${linkdash || ""}`, `5. UPC: ${upc}`, `7. MEDIA REPORT: ${report}`,
  ].join("\n");
}

export function buildDraft(rel, info, tracks) {   // tracks: release_tracks rows (EP / Album) — else the tracklist typed in the info form
  const r = rel || {}, i = info || {};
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
  // Round 812 — copyright checklist (master = record producer ℗, vocal = performer, author = © / composition): owners fill the C/P-lines, "fully held" ticks the track's rights.
  //   Read plain keys on purpose (lib/copyrightChecklist.js is a client module). Product-wide "Fully held" (releases.rights_fully_held) holds all three.
  const ownerOf = (cl, k) => str(cl?.[k]?.owner).replace(/\s*\n+\s*/g, ", ").slice(0, 200);
  // one LBM copyright record per right that has an Owner: owner + expiry (validTo, none when "Không thời hạn") + notes (contract link, valid-from, AR note).
  //   A contract FILE cannot be uploaded from here (no file bytes), so its link travels in the notes.
  const RIGHT_TYPES = { master: "RecordProducerRight", vocal: "PerformerRight", author: "AuthorRight" };
  const dmy = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || "")) ? String(v).slice(0, 10).split("-").reverse().join("/") : "");
  const recordsOf = (cl) => Object.keys(RIGHT_TYPES).map((k) => {
    const e = cl?.[k] || {}, ownerName = ownerOf(cl, k);
    if (!ownerName) return null;
    const until = !e.noTimeLimit && /^\d{4}-\d{2}-\d{2}/.test(String(e.validTo || "")) ? `${String(e.validTo).slice(0, 10)}T23:59:59+07:00` : "";
    const notes = [e.contract ? `Hợp đồng: ${str(e.contract)}` : "", e.noTimeLimit ? "Không thời hạn" : (dmy(e.validFrom) ? `Hiệu lực từ ${dmy(e.validFrom)}` : ""), str(e.note) ? `Ghi chú: ${str(e.note)}` : ""].filter(Boolean).join(" | ").slice(0, 2000);
    return { type: RIGHT_TYPES[k], ownerName, ...(until ? { expiresAt: until } : {}), notes: notes || null };
  }).filter(Boolean);
  const heldOf = (cl) => {
    const all = !!r.rights_fully_held, y = (k) => all || cl?.[k]?.fullyHeld === "yes";
    const h = { master: y("master"), vocal: y("vocal"), author: y("author") };
    return h.master || h.vocal || h.author ? h : null;
  };

  // Round 802 — EP / Album: one blank track per song, with the track's own credits (falls back to the release's names when a track has none)
  const rawTracks = Array.isArray(tracks) && tracks.length ? tracks : (Array.isArray(i.tracks) ? i.tracks.map((t) => (typeof t === "string" ? { track_name: t } : { track_name: t?.title, main_artist: t?.performer, feature_artist: t?.featuring, composer: t?.composer, lyricist: t?.lyricist, producer: t?.producer, mixer: t?.mixer })) : []);
  const multi = type === "EP" || type === "Album";
  const tl = multi ? rawTracks.filter((t) => str(t?.track_name)).slice(0, 60).map((t) => {
    const tm = dedupe(names(str(t.main_artist))), tmains = tm.length ? tm : mains;
    const tf = dedupe(names(str(t.feature_artist))).filter((n) => !tmains.some((m) => lc(m) === lc(n)));
    const pick = (v, fb) => { const x = dedupe(names(str(v))); return x.length ? x : fb; };
    const tc = pick(t.composer, composers), tly = pick(t.lyricist, lyricists), tp = pick(t.producer, producers), tmx = pick(t.mixer, mixers);
    return { title: str(t.track_name), mains: tmains, feats: tf, composers: tc, lyricists: tly, producers: tp, mixers: tmx, cl: t.copyright_checklist || null };
  }) : [];
  if (multi && tl.length) {   // the product carries everyone credited on any track
    composers = dedupe([...composers, ...tl.flatMap((t) => t.composers)]); lyricists = dedupe([...lyricists, ...tl.flatMap((t) => t.lyricists)]);
    producers = dedupe([...producers, ...tl.flatMap((t) => t.producers)]); mixers = dedupe([...mixers, ...tl.flatMap((t) => t.mixers)]);
  }
  if (!title) errors.push("Thiếu tên bài."); row("Tên bài", title, "app", title ? "ok" : "missing");
  if (!["Single", "EP", "Album"].includes(type)) errors.push(`Loại "${type}" chưa hỗ trợ tạo tự động (chỉ Single / EP / Album).`);
  if (multi && !tl.length) warnings.push(`${type} chưa có danh sách bài (tracks) — vẫn tạo ${type}, bạn thêm track và điền metadata trên LBM sau.`);   // Round 803 — track gaps never block the create
  row("Loại", type, "app", ["Single", "EP", "Album"].includes(type) ? "ok" : "missing");
  if (multi) row(`Danh sách bài (${tl.length})`, tl.map((t, n) => `${n + 1}. ${t.title}`), "tab Tracks / form", tl.length ? "ok" : "default");
  if (!mains.length) errors.push("Thiếu nghệ sĩ chính."); else if (mains.length > 4) errors.push("Có hơn 4 nghệ sĩ chính — LBM chỉ cho tối đa 4 (dùng Various Artists).");
  row("Nghệ sĩ chính", mains, "app", mains.length && mains.length <= 4 ? "ok" : "missing");
  row("Feature", feats, "app");
  if (!label) errors.push("Thiếu Label."); row("Label", label, "app", label ? "ok" : "missing");
  if (!iso) errors.push("Thiếu ngày phát hành."); else if (!hasTime) warnings.push("Chưa có giờ phát hành — đang để 00:00.");
  row("Ngày phát hành", iso ? iso.replace("T", " ").replace(":00+07:00", " (GMT+7)") : "", "app", iso ? "ok" : "missing");
  composers.length ? composers.forEach((n) => { if (!fullName(n)) errors.push(`Composer "${n}" chưa đủ họ và tên — LBM bắt buộc họ tên đầy đủ.`); }) : errors.push("Thiếu Composer (Sáng tác).");
  row("Composer", composers, "app", composers.length && composers.every(fullName) ? "ok" : "missing");
  lyricists.length ? lyricists.forEach((n) => { if (!fullName(n)) errors.push(`Lyricist "${n}" chưa đủ họ và tên — LBM bắt buộc họ tên đầy đủ.`); }) : errors.push("Thiếu Lyricist (tác giả lời) — LBM bắt buộc với bài có lời.");
  row("Lyricist", lyricists, "app / form", lyricists.length && lyricists.every(fullName) ? "ok" : "missing");
  if (!producers.length) errors.push("Thiếu Producer."); row("Producer", producers, "app", producers.length ? "ok" : "missing");
  if (!mixers.length) errors.push("Thiếu Mixer."); row("Mixer", mixers, "app", mixers.length ? "ok" : "missing");
  row("Music Publisher", PUBLISHER, "mặc định", "default");
  if (!ai) errors.push("Thiếu khai báo AI (None / Partly / All) — LBM bắt buộc."); else if (ai === "All") errors.push("Sản phẩm tạo hoàn toàn bằng AI — VIEENT không nhận.");
  row("AI (containsAi)", ai, i.ai_tagging?.level ? "form thông tin" : "app", ai && ai !== "All" ? "ok" : "missing");
  if (!genres.length) warnings.push("Chưa có thể loại (genre).");
  row("Thể loại", genres, i.genres?.length ? "form thông tin" : "app", genres.length ? "ok" : "missing");
  const owner = mains[0] || "";
  const relCl = r.copyright_checklist || null;
  const pOwner = ownerOf(relCl, "master") || owner, cOwner = ownerOf(relCl, "author") || owner;
  const fromChecklist = !!(ownerOf(relCl, "master") || ownerOf(relCl, "author"));
  row("℗ (bản ghi, năm)", pOwner && year ? `${pOwner}, ${year}` : "", fromChecklist && ownerOf(relCl, "master") ? "checklist bản quyền" : "mặc định theo nghệ sĩ chính", "default");
  row("© (tác giả, năm)", cOwner && year ? `${cOwner}, ${year}` : "", fromChecklist && ownerOf(relCl, "author") ? "checklist bản quyền" : "mặc định theo nghệ sĩ chính", "default");
  const singleHeld = type === "Single" ? heldOf(relCl) : null;
  const heldTxt = (h) => (h ? [h.master && "bản ghi", h.vocal && "biểu diễn", h.author && "tác giả"].filter(Boolean).join(" + ") : "");
  if (type === "Single") row("Fully held (quyền nắm giữ)", heldTxt(singleHeld) || "không đánh dấu", singleHeld ? "checklist bản quyền / công tắc Fully held" : "app", singleHeld ? "ok" : "default");
  else row("Fully held (quyền nắm giữ)", `${tl.filter((t) => heldOf(t.cl || relCl)).length}/${tl.length} bài có đánh dấu`, "checklist từng bài", "default");
  row("Ngôn ngữ (metadata + audio)", "vi", "mặc định", "default");
  row("Parental advisory", "NotExplicit", "mặc định", "default");
  row("Giá (release / track)", "Digital45 / Front", "mặc định như các sản phẩm hiện có", "default");
  row("Smartlink", str(r.smartlink), "app", r.smartlink ? "ok" : "default");
  warnings.push("Audio (WAV/FLAC) và ảnh bìa 3000×3000 cần upload thủ công trên LBM sau khi tạo — app chưa upload file.");
  warnings.push("UPC/ISRC được LBM cấp khi giao nhận; tag (FULL+CID…) cần điền trên LBM. ℗/© và Fully held được điền theo checklist bản quyền nếu đã có — chưa có thì mặc định theo nghệ sĩ chính.");

  const when = iso ? iso.slice(0, 10) + " " + iso.slice(11, 19) : "";
  const notes = notesBlock({ title, artist: mains.join(", "), when, channel: str(r.requester_segment), drive: str(r.drive_link), share: str(r.link_share), smartlink: str(r.smartlink), upc: str(r.upc), report: str(r.link_media_report) });
  const contributors = [
    ...mains.map((n) => ({ name: n, role: "MainArtist" })), ...feats.map((n) => ({ name: n, role: "FeaturedArtist" })),
    ...composers.map((n) => ({ name: n, role: "Composer" })), ...lyricists.map((n) => ({ name: n, role: "Lyricist" })),
    { name: PUBLISHER, role: "MusicPublisher" },
    ...producers.map((n) => ({ name: n, role: "Producer" })), ...mixers.map((n) => ({ name: n, role: "Mixer" })),
    ...mains.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" })), ...feats.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" })),
  ];
  const clipSec = (() => { const v = str(i.preview_time); if (!v) return null; if (/^\d+(\.\d+)?$/.test(v)) return Math.round(Number(v)); const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(v); return m ? (m[3] != null ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2])) : null; })();   // Round 801 — TikTok clip start (the blank track's preview time)
  const product = { clipStartSeconds: clipSec, title, releaseType: type, labelName: label, releaseDate: iso, originalReleaseDate: iso, genreNames: genres, containsAi: ai, cLineText: cOwner, cLineYear: year, pLineText: pOwner, pLineYear: year, rightHolder: pOwner, metadataLanguageCode: "vi", metadataAudioLanguageCode: "vi", metadataParentalAdvisory: "NotExplicit", releasePriceTier: "Digital45", trackPriceTier: "Front", smartlink: str(r.smartlink), notes };
  const contribOf = (t) => [
    ...t.mains.map((n) => ({ name: n, role: "MainArtist" })), ...t.feats.map((n) => ({ name: n, role: "FeaturedArtist" })),
    ...t.composers.map((n) => ({ name: n, role: "Composer" })), ...t.lyricists.map((n) => ({ name: n, role: "Lyricist" })),
    { name: PUBLISHER, role: "MusicPublisher" },
    ...t.producers.map((n) => ({ name: n, role: "Producer" })), ...t.mixers.map((n) => ({ name: n, role: "Mixer" })),
    ...t.mains.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" })), ...t.feats.map((n) => ({ name: n, role: "Performer", performerRole: "Vocals" })),
  ];
  const outTracks = tl.map((t) => ({ title: t.title, contributors: contribOf(t), held: heldOf(t.cl || relCl), pLine: ownerOf(t.cl, "master"), cLine: ownerOf(t.cl, "author"), records: recordsOf(t.cl) }));
  tl.forEach((t) => { [...t.composers, ...t.lyricists].forEach((n) => { if (!fullName(n)) warnings.push(`Bài "${t.title}": "${n}" chưa đủ họ và tên — sửa trên LBM trước khi gửi duyệt.`); }); });
  if (multi && rawTracks.length > tl.length) warnings.push(`${rawTracks.length - tl.length} bài không có tên hoặc vượt giới hạn 60 nên bị bỏ qua — thêm trên LBM.`);
  const singleRecords = type === "Single" ? recordsOf(relCl) : [];
  const nRec = type === "Single" ? singleRecords.length : outTracks.reduce((n, t) => n + t.records.length, 0);
  rows.push({ field: "Bản ghi quyền (owner / hạn / hợp đồng)", value: nRec ? `${nRec} bản ghi` : "không có owner trong checklist", src: "checklist bản quyền", status: nRec ? "ok" : "default" });
  return { product, singleHeld, singleRecords, year, contributors, tracks: outTracks, rows, errors: [...new Set(errors)], warnings: [...new Set(warnings)], ready: new Set(errors).size === 0 };
}

// READ-ONLY lookups on LBM for the preview: label id, genre ids, which artists already exist (the rest would be created)
// LBM list tools may answer a bare array, {data:[…]}, or {result:[…]} / {items:[…]} (MCP wraps arrays) — take the first array we find
export const listOf = (d) => {
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object") { for (const k of ["data", "result", "results", "items", "value"]) if (Array.isArray(d[k])) return d[k]; const a = Object.values(d).find(Array.isArray); if (a) return a; }
  return [];
};
export async function resolveDraft(tool, draft) {
  const out = { label: null, genres: [], artists: [], problems: [] };
  const list = listOf;
  let labErr = "", genErr = "";
  const lab = list(await tool("labels_get_labels", {}).catch((e) => { labErr = e?.message || "lỗi"; return []; }));   // returns every label this person can access — match by name here
  const hit = lab.find((l) => lc(l.name) === lc(draft.product.labelName)) || lab.find((l) => lc(l.alias) === lc(draft.product.labelName));
  if (hit) out.label = { id: hit.id, name: hit.name }; else if (labErr || !lab.length) out.problems.push(`Không đọc được danh sách label từ LBM (${labErr || "danh sách trống"}) — thử lại hoặc kết nối lại LBM.`); else out.problems.push(`Label "${draft.product.labelName}" chưa có trên LBM — hãy tạo label trên LBM trước.`);
  if (draft.product.genreNames.length) {
    const gs = list(await tool("genres_get_genres", {}).catch((e) => { genErr = e?.message || "lỗi"; return []; }));
    if (!gs.length) out.problems.push(`Không đọc được danh sách thể loại từ LBM (${genErr || "danh sách trống"}).`);
    if (gs.length) draft.product.genreNames.forEach((g) => { const m = gs.find((x) => lc(x.name) === lc(g)); if (m) out.genres.push({ id: m.id, name: m.name }); else out.problems.push(`Thể loại "${g}" chưa khớp với danh sách thể loại của LBM.`); });
  }
  const uniq = dedupe([...draft.contributors, ...(draft.tracks || []).flatMap((t) => t.contributors)].map((c) => c.name));
  for (const n of uniq) {
    const rs = list(await tool("artists_get_all", { search: n, page: 1, pageSize: 10 }).catch(() => []));
    const m = rs.find((a) => lc(a.name) === lc(n));
    out.artists.push(m ? { name: n, id: m.id, exists: true } : { name: n, id: null, exists: false });
  }
  return out;
}
