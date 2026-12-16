// lib/chatParse.js
var norm = (s) => String(s ?? "").toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// lib/artistProfileRequestTypes.js
var REQUEST_TYPES = [
  { key: "verification", label: "Artist Verification", group: "new" },
  { key: "new", label: "NEW Profile", group: "new" },
  { key: "update_bio", label: "Update \u1EA2nh & Bio", group: "management" },
  { key: "add_song", label: "Add Song", group: "management" },
  { key: "remove_song", label: "Remove Song", group: "management" },
  { key: "merge", label: "G\u1ED9p Profile", group: "management" },
  { key: "transfer", label: "Chuy\u1EC3n Profile", group: "management" }
];
var REQUEST_TYPE_KEYS = REQUEST_TYPES.map((t) => t.key);
var ALL_PLATFORMS = [
  ["spotify", "Spotify"],
  ["apple", "Apple"],
  ["tiktok", "Tiktok"],
  ["facebook", "Facebook"],
  ["youtube", "Youtube (k\xEAnh trong net)"],
  ["zing", "Zing"],
  ["nct", "NCT"]
];
var PLATFORMS_BY_REQUEST_TYPE = {
  verification: ["spotify", "apple", "tiktok"],
  new: ["spotify", "apple", "tiktok", "nct", "zing", "youtube"],
  update_bio: ALL_PLATFORMS.map(([k]) => k),
  add_song: ALL_PLATFORMS.map(([k]) => k),
  remove_song: ALL_PLATFORMS.map(([k]) => k),
  merge: ALL_PLATFORMS.map(([k]) => k),
  transfer: ALL_PLATFORMS.map(([k]) => k)
};

// lib/requestForm.js
var F = (key, label, o = {}) => ({ key, label, type: "text", ...o });
var SONG = [F("ten_bai", "T\xEAn b\xE0i", { required: true }), F("artist", "Ngh\u1EC7 s\u0129", { required: true }), F("did", "M\xE3 DID c\u1EE7a b\xE0i (n\u1EBFu b\u1EA1n bi\u1EBFt)")];
var NOTE = F("note", "Ghi ch\xFA", { type: "textarea" });
var REQUEST_KINDS = {
  manual_claim: {
    vi: "Manual claim",
    sub: "Claim tay c\xE1c link vi ph\u1EA1m / UGC c\u1EE7a m\u1ED9t b\xE0i.",
    group: "Claim \xB7 G\u1EE1 \xB7 Xung \u0111\u1ED9t",
    ticket: "manual_claim",
    fields: [F("ten_bai", "T\xEAn b\xE0i", { required: true }), F("artist", "Ngh\u1EC7 s\u0129", { required: true }), F("url", "Link c\u1EA7n claim (m\u1ED7i d\xF2ng m\u1ED9t link, ho\u1EB7c link Google Sheet)", { type: "textarea", required: true, max: 4e3 }), F("claim_timestamp", "Th\u1EDDi \u0111i\u1EC3m claim (n\u1EBFu c\xF3)"), NOTE]
  },
  takedown: {
    vi: "G\u1EE1 b\xE0i (takedown)",
    sub: "Y\xEAu c\u1EA7u g\u1EE1 m\u1ED9t b\xE0i / video kh\u1ECFi n\u1EC1n t\u1EA3ng.",
    group: "Claim \xB7 G\u1EE1 \xB7 Xung \u0111\u1ED9t",
    ticket: "khac",
    fields: [F("ten_bai", "T\xEAn b\xE0i", { required: true }), F("artist", "Ngh\u1EC7 s\u0129", { required: true }), F("url", "Link c\u1EA7n g\u1EE1 (m\u1ED7i d\xF2ng m\u1ED9t link)", { type: "textarea", required: true, max: 4e3 }), F("reason", "L\xFD do g\u1EE1 b\xE0i", { required: true }), NOTE]
  },
  report_conflict: {
    vi: "Report Conflict",
    sub: "B\xE1o xung \u0111\u1ED9t / b\xE0i b\u1ECB ng\u01B0\u1EDDi kh\xE1c \u0111\u0103ng tr\xE1i ph\xE9p tr\xEAn TikTok, YouTube, Facebook, Spotify.",
    group: "Claim \xB7 G\u1EE1 \xB7 Xung \u0111\u1ED9t",
    ticket: "report_conflict",
    fields: [
      F("conflictType", "N\u1EC1n t\u1EA3ng", { type: "select", options: ["TikTok", "YouTube", "Facebook", "Spotify"], required: true }),
      F("assetTitle", "T\xEAn b\xE0i b\u1ECB xung \u0111\u1ED9t", { required: true }),
      F("artist", "Ngh\u1EC7 s\u0129", { required: true }),
      F("reportedURL", "Link b\u1ECB xung \u0111\u1ED9t (c\u1EA7n report)", { required: true }),
      F("reportedISRC", "ISRC b\u1ECB report"),
      F("reportedUPC", "UPC b\u1ECB report"),
      F("officialSongTitle", "T\xEAn b\xE0i ch\xEDnh th\u1EE9c"),
      F("officialArtist", "Ngh\u1EC7 s\u0129 ch\xEDnh th\u1EE9c"),
      F("officialURL", "Link ch\xEDnh th\u1EE9c (Official sound / MV)"),
      F("officialISRC", "ISRC ch\xEDnh th\u1EE9c"),
      F("officialUPC", "UPC ch\xEDnh th\u1EE9c"),
      F("tiktokProfile", "Link profile TikTok c\u1EE7a ngh\u1EC7 s\u0129"),
      NOTE
    ]
  },
  artist_profile: { vi: "Artist Profile", sub: "T\u1EA1o m\u1EDBi, verify, c\u1EADp nh\u1EADt, g\u1ED9p ho\u1EB7c chuy\u1EC3n profile ngh\u1EC7 s\u0129 tr\xEAn c\xE1c n\u1EC1n t\u1EA3ng.", group: "Artist Profile", ticket: "artist_profile", special: "artist_profile" },
  co_trong_net_youtube: { vi: "C\xF3 trong Net YouTube", sub: "\u0110\u01B0a b\xE0i v\xE0o Net YouTube.", group: "Y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng", ticket: "co_trong_net_youtube", fields: [...SONG, NOTE] },
  pre_order_itunes: { vi: "Pre-order iTunes", sub: "\u0110\u1EB7t pre-order tr\xEAn iTunes.", group: "Y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng", ticket: "pre_order_itunes", fields: [...SONG, NOTE] },
  priority_sync_lyric: { vi: "Priority Sync Lyric", sub: "\u0110\u1ED3ng b\u1ED9 l\u1EDDi \u01B0u ti\xEAn.", group: "Y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng", ticket: "priority_sync_lyric", fields: [...SONG, NOTE] },
  mv_spotify: { vi: "Music Video on Spotify", sub: "\u0110\u01B0a MV l\xEAn Spotify.", group: "Y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng", ticket: "mv_spotify", fields: [...SONG, NOTE] },
  discovery_mode_spotify: { vi: "Discovery Mode on Spotify", sub: "\u0110\u0103ng k\xFD Discovery Mode tr\xEAn Spotify.", group: "Y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng", ticket: "discovery_mode_spotify", fields: [...SONG, NOTE] },
  youtube_ads: {
    vi: "YouTube Ads",
    sub: "Ch\u1EA1y qu\u1EA3ng c\xE1o YouTube cho m\u1ED9t b\xE0i.",
    group: "Y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng",
    ticket: "youtube_ads",
    fields: [F("ten_bai", "T\xEAn b\xE0i", { required: true }), F("artist", "Ngh\u1EC7 s\u0129", { required: true }), F("did", "M\xE3 DID c\u1EE7a b\xE0i (n\u1EBFu b\u1EA1n bi\u1EBFt)"), F("adUrl", "Link video ch\u1EA1y Ads", { required: true }), F("soLuong", "S\u1ED1 l\u01B0\u1EE3ng \u0111\u1EB7t (n\u1EBFu c\xF3)"), NOTE]
  },
  other: {
    vi: "Y\xEAu c\u1EA7u kh\xE1c",
    sub: "B\u1EA5t k\u1EF3 y\xEAu c\u1EA7u n\xE0o kh\xF4ng thu\u1ED9c c\xE1c lo\u1EA1i tr\xEAn.",
    group: "Kh\xE1c",
    ticket: "khac",
    fields: [F("title", "Ti\xEAu \u0111\u1EC1", { required: true }), F("note", "M\xF4 t\u1EA3 chi ti\u1EBFt", { type: "textarea", required: true }), F("url", "Link li\xEAn quan (n\u1EBFu c\xF3)", { type: "textarea", max: 4e3 })]
  }
};
var REQUEST_GROUPS = [...new Set(Object.values(REQUEST_KINDS).map((k) => k.group))];

// lib/tgTicket.js
var KEYWORDS = [["bao xung dot", "report_conflict"], ["report conflict", "report_conflict"], ["manual claim", "manual_claim"], ["xung dot", "report_conflict"], ["conflict", "report_conflict"], ["claim", "manual_claim"], ["mc", "manual_claim"]];
function parseTicketArgs(text) {
  const raw = String(text || "").trim();
  const words = raw.split(/\s+/);
  const head = words.slice(0, 3).map((w) => norm(w));
  const hit = KEYWORDS.find(([kw]) => {
    const k = kw.split(" ");
    return k.every((w, i) => head[i] === w);
  });
  if (!hit) return null;
  const kind = hit[1], drop = hit[0].split(" ").length;
  const rest = words.slice(drop).join(" ");
  const urls = [...new Set((rest.match(/https?:\/\/[^\s<>)\]]+/g) || []).map((u) => u.replace(/[.,;]+$/, "")))].slice(0, 20);
  const noLinks = rest.replace(/https?:\/\/[^\s<>)\]]+/g, " ").replace(/[ \t]+/g, " ").trim();
  const [song, ...noteParts] = noLinks.split(/\s+-\s+/);
  return { kind, query: (song || "").trim(), urls, note: noteParts.join(" - ").trim() };
}

// _to_delete/t838/t.js
for (const t of [
  "claim N\u1EAFng \u1EA4m Xa D\u1EA7n https://tiktok.com/@a/video/1 https://youtu.be/x - b\u1ECB re-up",
  "manual claim Ch\xE0o con https://drive.google.com/sheet",
  "conflict Hai Ch\u1EEF Y\xEAn B\xECnh https://www.tiktok.com/@x/video/9 https://open.spotify.com/track/abc - nh\u1EA1c n\u1EC1n b\u1ECB d\xF9ng",
  "b\xE1o xung \u0111\u1ED9t Abc https://youtu.be/1",
  "claim T\xEAn b\xE0i",
  "random"
]) console.log(JSON.stringify(parseTicketArgs(t)));
