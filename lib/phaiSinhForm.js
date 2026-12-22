// Round 753 — public Phái sinh form: shared field list + cleaning/validation (browser shows the errors, the server re-checks everything).
import { LE } from "./i18n";
import { emptyRights, cleanRights, rightsUsed, rightsErrors } from "./phaiSinhRights";

export const VERSIONS = ["Lofi", "Remix", "Speed up", "Slowed + Reverb", "Instrumental / Beat", "Acoustic", "Live", "Khác"];
export const MAX_TRACKS = 150;
// Round 763 — what the sender is sending: one song (original + derivatives) or a BATCH of originals — "chuyen_net" (already on Spotify) / "kho_nhac" (not released yet)
export const BATCH_TYPES = ["song", "chuyen_net", "kho_nhac"];
const str = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
// Round 772: tolerant (invisible characters dropped, Spotify URI -> link, "domain/path" gets https://) and a wrong value is KEPT so the form can name the box; see isHttp below
const link = (v) => {
  let s = str(String(v ?? "").replace(/[\u200b-\u200d\u2060\ufeff]/g, ""), 500);
  // Round 792 — phone keyboards: full-width ：／, no-break spaces, "https//", "https:/", "https: //" are repaired; stray ) > " , . after a cut-out link are dropped
  s = s.replace(/\uff1a/g, ":").replace(/\uff0f/g, "/").replace(/[\u00a0\u2000-\u200a\u202a-\u202f\u205f\u3000]/g, " ").trim();
  s = s.replace(/(^|\s)(https?)\s*:?\s*\/{1,3}\s*(?=[a-z0-9])/i, (m0, a, h) => a + h.toLowerCase() + "://");
  const sp = s.match(/^spotify:(artist|album|track|user|playlist|show|episode):([A-Za-z0-9]+)$/i);
  const m = s.match(/https?:\/\/\S+/i);
  if (sp) s = `https://open.spotify.com/${sp[1].toLowerCase()}/${sp[2]}`;
  else if (m && m.index > 0) s = m[0].replace(/[)>\]"'”’,.;]+$/, "");
  else if (!/^https?:\/\//i.test(s) && (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*/i.test(s) || /^www\.[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s))) s = "https://" + s;
  return s;
};
const isHttp = (s) => /^https?:\/\/\S+$/i.test(s);
const isoDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(new Date(v + "T00:00:00Z").getTime()) ? String(v) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Round 762 — the name a version starts with: "Title (Lofi)"; "Khác" / no version = just the title
export const autoName = (title, version) => (title && version && version !== "Khác" ? `${title} (${version})` : title || "");
// Round 787 — a product (one version card) holds ONE song (songs = [], a Single) or an EP/Album tracklist (songs = 2..MAX_SONGS items)
export const MAX_SONGS = 40;
export const emptySong = () => ({ title: "", link_audio: "", composer: "", lyricist: "", producer: "", mixer: "" });
export const songsText = (t) => (Array.isArray(t?.songs) && t.songs.length >= 2 ? ` [EP/Album ${t.songs.length}: ${t.songs.map((x) => x.title).join("; ")}]` : "");
// Round 789 — "Gom thành album": tracks keep their own cards; track.album = id of an album in form.albums ("" = a Single). _k = stable React key (never sent).
export const rid = () => Math.random().toString(36).slice(2, 10);
export const ALBUM_KINDS = ["EP", "Album"];
export const emptyAlbum = (kind) => ({ id: rid(), name: "", kind: kind || "EP", link_artwork: "", release_date: "", release_time: "", orig_upc: "", orig_link: "" });
// Round 790 — Excel / pasted text name the album per row (t.album_name): rows with the same name (2 or more) become one album, the rest stay Singles
export function applyAlbumNames(tracks) {
  const key = (t) => String(t.album_name || "").trim().toLowerCase();
  const cnt = {}; tracks.forEach((t) => { const k = key(t); if (k) cnt[k] = (cnt[k] || 0) + 1; });
  const byName = new Map(), albums = [];
  const out = tracks.map((t) => {
    const { album_name, ...rest } = t; const k = key(t);
    if (!k || cnt[k] < 2) return rest;
    let al = byName.get(k);
    if (!al) { al = { ...emptyAlbum(cnt[k] <= 6 ? "EP" : "Album"), name: String(album_name).trim(), link_artwork: rest.link_artwork || "", release_date: rest.release_date || "", release_time: rest.release_time || "", orig_upc: rest.orig_upc || "", orig_link: rest.orig_link || "" }; byName.set(k, al); albums.push(al); }
    return { ...rest, album: al.id };
  });
  return { tracks: out, albums };
}
export const emptyTrack = () => ({ _k: rid(), album: "", songs: [], ten_bai: "", version: "", artist: "", featuring: "", release_time: "", rights: emptyRights(), rights_note: "", composer: "", lyricist: "", producer: "", mixer: "", genre: "", release_date: "", link_audio: "", link_artwork: "", lyrics: "", note: "", ai_tagging: null,
  own_original: false, song: "", orig_title: "", orig_artist: "", orig_did: "", orig_link: "", orig_upc: "", orig_isrc: "", orig_composer: "", orig_lyricist: "", orig_producer: "", orig_mixer: "" });   // Round 760: a version of a DIFFERENT original song than the form's main one
export const EMPTY_FORM = { parent: "", batch_type: "song", albums: [], sender_name: "", sender_role: "", contact_email: "", label: "", original_title: "", original_artist: "", original_did: "", original_link: "", original_composer: "", original_lyricist: "", original_producer: "", original_mixer: "", note: "", tracks: [emptyTrack()], rights: emptyRights(), own_rights: false, original_released: false, agree_terms: false };

// same shape as the /newproject AI Tagging block: level none|some|all, parts, events — "all" (100% AI) is never accepted
function cleanAi(a) {
  const x = a && typeof a === "object" ? a : {};
  const pt = { song: x.parts?.song === true, beat: x.parts?.beat === true, vocal: x.parts?.vocal === true };
  let level = ["none", "some", "all"].includes(x.level) ? x.level : "";
  if (level === "some" && pt.song && pt.beat && pt.vocal) level = "all";
  const evs = ["choose_none", "choose_some", "choose_all", "reenter_human", "decline_human", "tick_song", "tick_beat", "tick_vocal"];
  const events = (Array.isArray(x.events) ? x.events : []).filter((e) => e && evs.includes(e.ev)).slice(-30).map((e) => ({ ev: e.ev, at: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(e.at || "")) ? String(e.at) : "" }));
  return { level, parts: level === "some" ? pt : { song: false, beat: false, vocal: false }, events };
}

// returns { ok:true, data } | { ok:false, error, errors:[{ key, error }] }  (key = form block to scroll to: sender | original | tracks | ticks)
// Round 875 (demo) — opts.v2: only the song name, the performer, the composer and the lyricist are required (the original's DID / link / artist are optional)
export function cleanPhaiSinhForm(input, opts = {}) {
  const v2 = opts.v2 === true;
  const i = input || {};
  const errors = [];
  const bad = (key, error, target) => errors.push({ key, error, ...(target ? { target } : {}) });
  const d = {
    sender_name: str(i.sender_name, 120), sender_role: str(i.sender_role, 120), contact_email: str(i.contact_email, 120).toLowerCase(),
    label: str(i.label, 120), original_title: str(i.original_title, 200), original_artist: str(i.original_artist, 200),
    original_did: str(i.original_did, 60), original_link: link(i.original_link),
    original_composer: str(i.original_composer, 200), original_lyricist: str(i.original_lyricist, 200), original_producer: str(i.original_producer, 200), original_mixer: str(i.original_mixer, 200), note: str(i.note, 3000),
    own_rights: i.own_rights === true, original_released: i.original_released === true, agree_terms: i.agree_terms === true,
    parent: /^PS-[A-F0-9]{8}$/.test(String(i.parent || "")) ? String(i.parent) : "",   // Round 765 — "add to an earlier batch" (checked on the server: same label + same e-mail)
    batch_type: BATCH_TYPES.includes(i.batch_type) ? i.batch_type : "song",
    lang: ["vi", "bi", "en"].includes(i.lang) ? i.lang : "vi",
    inbox_key: /^[a-f0-9]{16,40}$/.test(String(i.inbox_key || "")) ? String(i.inbox_key) : "",   // Round 756: Drive folder of the files uploaded on this form
  };
  d.rights = cleanRights(i.rights);
  d.tracks = (Array.isArray(i.tracks) ? i.tracks : []).slice(0, MAX_TRACKS).map((t) => ({
    album: /^[a-z0-9]{3,12}$/.test(String(t?.album || "")) ? String(t.album) : "",
    songs: (Array.isArray(t?.songs) ? t.songs : []).slice(0, MAX_SONGS).map((x) => ({ title: str(x?.title, 200), link_audio: link(x?.link_audio), composer: str(x?.composer, 200), lyricist: str(x?.lyricist, 200), producer: str(x?.producer, 200), mixer: str(x?.mixer, 200) })),
    ten_bai: str(t?.ten_bai, 200), version: str(t?.version, 60), artist: str(t?.artist, 200), featuring: str(t?.featuring, 200),
    release_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t?.release_time || "")) ? String(t.release_time) : "", rights: cleanRights(t?.rights), rights_note: str(t?.rights_note, 600), composer: str(t?.composer, 200), lyricist: str(t?.lyricist, 200),
    producer: str(t?.producer, 200), mixer: str(t?.mixer, 200), genre: str(t?.genre, 80), release_date: isoDate(t?.release_date),
    link_audio: link(t?.link_audio), link_artwork: link(t?.link_artwork), lyrics: str(t?.lyrics, 20000), note: str(t?.note, 1000), ai_tagging: cleanAi(t?.ai_tagging),
    own_original: t?.own_original === true, orig_title: str(t?.orig_title, 200), orig_artist: str(t?.orig_artist, 200), orig_did: str(t?.orig_did, 60), orig_link: link(t?.orig_link), orig_upc: str(t?.orig_upc, 30).replace(/\D/g, "").slice(0, 14), orig_isrc: str(t?.orig_isrc, 30).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12),
    orig_composer: str(t?.orig_composer, 200), orig_lyricist: str(t?.orig_lyricist, 200), orig_producer: str(t?.orig_producer, 200), orig_mixer: str(t?.orig_mixer, 200),
  }));
  // Round 789 — albums: cleaned, then an album with fewer than 2 songs dissolves (its song becomes a Single); the album's artwork / date / time are copied onto its songs
  d.albums = (Array.isArray(i.albums) ? i.albums : []).slice(0, 40).map((a) => ({ id: /^[a-z0-9]{3,12}$/.test(String(a?.id || "")) ? String(a.id) : "", name: str(a?.name, 200), kind: ALBUM_KINDS.includes(a?.kind) ? a.kind : "EP", link_artwork: link(a?.link_artwork), release_date: isoDate(a?.release_date), release_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(a?.release_time || "")) ? String(a.release_time) : "", orig_upc: str(a?.orig_upc, 30).replace(/\D/g, "").slice(0, 14), orig_link: link(a?.orig_link) })).filter((a) => a.id);
  const cnt = {}; d.tracks.forEach((t) => { if (t.album) cnt[t.album] = (cnt[t.album] || 0) + 1; });
  d.albums = d.albums.filter((a) => (cnt[a.id] || 0) >= 2);
  const albById = Object.fromEntries(d.albums.map((a) => [a.id, a]));
  d.tracks.forEach((t) => {
    if (t.album && !albById[t.album]) t.album = "";
    const a = t.album ? albById[t.album] : null;
    if (a && d.batch_type !== "song") { if (!t.orig_upc && a.orig_upc) t.orig_upc = a.orig_upc; if (!t.orig_link && a.orig_link) t.orig_link = a.orig_link; }   // the original album's UPC / link are the default for its songs
    if (a) { if (a.link_artwork) t.link_artwork = a.link_artwork; if (a.release_date) t.release_date = a.release_date; if (a.release_time) t.release_time = a.release_time; }
  });
  d.tracks.forEach((t) => { if (t.songs.length === 1 && !t.songs[0].title) t.songs = []; });   // a lone empty row = still a Single
  if (d.sender_name.length < 2) bad("sender", LE("Vui lòng nhập tên người gửi."));
  if (!d.sender_role) bad("sender", LE("Vui lòng chọn vai trò của bạn (Label owner, Label team hoặc ghi rõ vai trò khác)."));
  if (!EMAIL.test(d.contact_email)) bad("sender", LE("Vui lòng nhập email liên hệ hợp lệ."));
  if (!d.label) bad("sender", LE("Vui lòng nhập Label (hoặc ghi tên nghệ sĩ nếu không có hãng)."));
  const batch = d.batch_type !== "song";
  if (batch) {   // Round 763 — every row carries its own original; the form's main original just mirrors the first row (for lists, e-mails, the inbox)
    d.tracks.forEach((t) => { t.own_original = true; });
    const f0 = d.tracks[0];
    if (f0) { d.original_title = d.original_title || f0.orig_title; d.original_artist = d.original_artist || f0.orig_artist; d.original_did = d.original_did || f0.orig_did; d.original_link = d.original_link || f0.orig_link; }
  }
  if (!d.original_title) bad("original", LE("Vui lòng nhập tên bài gốc."));
  if (v2 && !d.original_artist) d.original_artist = (d.tracks.find((t) => t.artist) || {}).artist || "";   // v2: the original's artist defaults to the performer
  if (!v2 && !d.original_artist) bad("original", LE("Vui lòng nhập nghệ sĩ của bài gốc."));
  if (!v2 && !batch && !d.original_did && !d.original_link) bad("original", LE("Vui lòng nhập mã DID hoặc link (Spotify / YouTube…) của bài gốc."));
  if (d.original_link && !isHttp(d.original_link)) bad("original", LE("Link bài gốc phải bắt đầu bằng http:// hoặc https://."), "ps-fld-original_link");
  if (!d.tracks.length) bad("tracks", LE("Vui lòng thêm ít nhất một bản phái sinh."));
  d.albums.forEach((a, j) => {
    if (!a.name) bad("album-" + a.id, LE("Album {0}: vui lòng nhập tên album / EP.", j + 1));
    if (a.link_artwork && !isHttp(a.link_artwork)) bad("album-" + a.id, LE("Album {0}: link artwork phải bắt đầu bằng http:// hoặc https://.", j + 1));
  });
  d.tracks.forEach((t, k) => {
    const n = k + 1;
    if (!t.ten_bai) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập tên bài.", n));
    [["link_audio", "link file audio"], ["link_artwork", "link artwork"], ["orig_link", "link bài gốc"]].forEach(([fk, lb]) => { if (t[fk] && !isHttp(t[fk])) bad("track-" + k, LE("Bản phái sinh {0}: {1} phải bắt đầu bằng http:// hoặc https://.", n, lb), `ps-fld-${k}-${fk}`); });
    if (t.songs.length === 1) bad("track-" + k, LE("Bản phái sinh {0}: EP/Album cần ít nhất 2 bài (hoặc xóa danh sách bài để gửi như Single).", n));
    else if (t.songs.length) {
      const seen = new Set();
      t.songs.forEach((x, j) => {
        if (!x.title) bad("track-" + k, LE("Bản phái sinh {0}: bài số {1} chưa có tên.", n, j + 1));
        else if (seen.has(x.title.toLowerCase())) bad("track-" + k, LE("Bản phái sinh {0}: tên bài \"{1}\" bị trùng trong danh sách bài.", n, x.title));
        seen.add(x.title.toLowerCase());
        if (x.link_audio && !isHttp(x.link_audio)) bad("track-" + k, LE("Bản phái sinh {0}: link audio của bài {1} phải bắt đầu bằng http:// hoặc https://.", n, j + 1));
      });
    }
    if (v2 && d.batch_type === "song") {
      if (!t.composer) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập Composer.", n));
      if (!t.lyricist) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập Lyricist.", n));
    }
    if (!t.version) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng chọn phiên bản (Lofi, Remix…).", n));
    if (!t.artist) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập nghệ sĩ trình bày.", n));
    if (!t.link_audio && !(t.songs.length >= 2 && t.songs.every((x) => x.link_audio))) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập link file audio (Drive…).", n));
    if (t.own_original) {
      if (!t.orig_title) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập tên bài gốc của bản này.", n));
      if (!t.orig_artist) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập nghệ sĩ của bài gốc của bản này.", n));
      if (d.batch_type === "chuyen_net") { if (!t.orig_link && !t.orig_upc && !t.orig_isrc && !t.orig_did) bad("track-" + k, LE("Bản phái sinh {0}: bài gốc cần link Spotify, hoặc mã UPC / ISRC.", n)); }
      else if (!v2 && d.batch_type === "song" && !t.orig_did && !t.orig_link) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng nhập mã DID hoặc link của bài gốc của bản này.", n));
      if (t.orig_upc && t.orig_upc.length < 12) bad("track-" + k, LE("Bản phái sinh {0}: mã UPC phải có 12–14 chữ số.", n));
      if (t.orig_isrc && t.orig_isrc.length !== 12) bad("track-" + k, LE("Bản phái sinh {0}: mã ISRC phải gồm 12 ký tự.", n));
    }
    const a = t.ai_tagging;
    if (!a.level) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng chọn mục AI Tagging.", n));
    else if (a.level === "some" && !(a.parts.song || a.parts.beat || a.parts.vocal)) bad("track-" + k, LE("Bản phái sinh {0}: vui lòng tích ít nhất một phần có dùng AI.", n));
    else if (a.level === "all") bad("track-" + k, LE("Bản phái sinh {0}: VIEENT không nhận sản phẩm được tạo hoàn toàn bằng AI.", n));
  });
  // Round 762 — Tác quyền is per version: every version must have its own complete rights (an old shared block, if one is sent, still counts for versions without their own)
  const sharedOn = rightsUsed(d.rights);
  if (sharedOn) rightsErrors(d.rights, LE).forEach((m) => bad("rights", m));
  d.tracks.forEach((t, k) => { if (!sharedOn || rightsUsed(t.rights)) rightsErrors(t.rights, LE).forEach((m) => bad("track-" + k, LE("Bản phái sinh {0}: {1}", k + 1, m))); });
  if (!d.original_released && d.batch_type !== "kho_nhac") bad("ticks", LE("Vui lòng xác nhận bản gốc (vocal người thật) đã được phát hành."));
  if (!d.own_rights) bad("ticks", LE("Vui lòng xác nhận bạn sở hữu hoặc được ủy quyền hợp pháp đối với các bản phái sinh."));
  if (!d.agree_terms) bad("ticks", LE("Vui lòng tích đồng ý Điều khoản sử dụng, Chính sách bản quyền và Quy định phát hành nhạc có sử dụng AI của VIEENT."));
  return errors.length ? { ok: false, error: errors[0].error, errors } : { ok: true, data: d };
}

// Round 760 — the original song of ONE version: its own when the sender marked "a different original", otherwise the form's main one
export function effOriginal(d, t) {
  return t && t.own_original
    ? { title: t.orig_title, artist: t.orig_artist, did: t.orig_did, link: t.orig_link, composer: t.orig_composer, lyricist: t.orig_lyricist, producer: t.orig_producer, mixer: t.orig_mixer, own: true, upc: t.orig_upc, isrc: t.orig_isrc }
    : { title: d.original_title, artist: d.original_artist, did: d.original_did, link: d.original_link, composer: d.original_composer, lyricist: d.original_lyricist, producer: d.original_producer, mixer: d.original_mixer, own: false };
}
