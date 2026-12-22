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
function requestTypeLabel(key) {
  return REQUEST_TYPES.find((t) => t.key === key)?.label || key || "\u2014";
}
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
function platformOptionsForType(requestType) {
  const allowed = new Set(PLATFORMS_BY_REQUEST_TYPE[requestType] || ALL_PLATFORMS.map(([k]) => k));
  return ALL_PLATFORMS.filter(([k]) => allowed.has(k));
}
var FIELDS_BY_REQUEST_TYPE = {
  verification: [
    { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
    { key: "profileLink", label: "Link Profile C\u1EA7n Verify", type: "url", required: true },
    { key: "email", label: "Email Ngh\u1EC7 S\u0129", type: "text", required: true }
  ],
  new: [
    { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
    { key: "socialLink", label: "Link Social (FB / Tiktok / Youtube)", type: "url", required: true },
    { key: "photoBioLink", label: "Link H\xECnh \u1EA2nh & Bio", type: "url", required: true },
    { key: "latestSong", label: "B\xE0i \u0110\xE3 Ph\xE1t H\xE0nh G\u1EA7n Nh\u1EA5t", type: "text" }
  ],
  // Round 415 (Phase 2) — Profile Management's 5 actions rebuilt around
  // the same "one card, multiple platforms ticked" shell Verification/NEW
  // Profile got in Round 414. `perPlatform: true` means this field's stored
  // value is an object keyed by platform (`{ [platformKey]: value }`)
  // instead of a scalar — one input is rendered per ticked platform
  // (lib/ArtistProfileFieldGroup.js). `gatedBy: "hasExistingProfile"` means
  // that per-platform input only appears once that platform's gate field
  // reads "Yes" (see hasExistingProfile below — this round makes it a REAL
  // gate, superseding the "informational only" note it used to carry).
  update_bio: [
    { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
    { key: "profileLink", label: "Link Profile", type: "url", required: true, perPlatform: true },
    { key: "photoBioLink", label: "File/Link H\xECnh & Bio", type: "url", required: true }
  ],
  add_song: [
    { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
    // Real gate as of Round 415 — per platform. "No" blocks that platform
    // (not the whole ticket); the platform is simply dropped from the
    // ticket's effective platform set. See validateManagementFields below.
    { key: "hasExistingProfile", label: "Ngh\u1EC7 s\u0129 \u0111\xE3 c\xF3 profile/tab nh\u1EA1c tr\xEAn n\u1EC1n t\u1EA3ng n\xE0y?", type: "select", options: ["", "Yes", "No"], perPlatform: true },
    { key: "profileLink", label: "Link Profile", type: "url", required: true, perPlatform: true, gatedBy: "hasExistingProfile" },
    { key: "songLink", label: "Link B\xE0i H\xE1t C\u1EA7n Map", type: "url", required: true, perPlatform: true, gatedBy: "hasExistingProfile", multiline: true }
  ],
  remove_song: [
    { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
    { key: "profileLink", label: "Link Profile", type: "url", required: true, perPlatform: true },
    { key: "songLinkRemove", label: "Link B\xE0i H\xE1t C\u1EA7n Remove", type: "url", required: true, perPlatform: true, multiline: true }
  ],
  merge: [
    { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
    { key: "wrongProfileLink", label: "Link Profile Sai", type: "url", required: true, perPlatform: true },
    // Round 196 — added so the "phải trùng tên" check (below,
    // mergeNamesMismatch) has something to actually compare: this app
    // can't read what name a platform profile page displays on its own,
    // so the two names are captured here as free text, straight off
    // what's shown on each profile. Round 415: this is now a HARD BLOCK,
    // not a warning — see validateManagementFields.
    { key: "wrongProfileName", label: "T\xEAn Hi\u1EC3n Th\u1ECB Tr\xEAn Profile Sai", type: "text", required: true },
    { key: "correctProfileLink", label: "Link Profile \u0110\xFAng", type: "url", required: true, perPlatform: true },
    { key: "correctProfileName", label: "T\xEAn Hi\u1EC3n Th\u1ECB Tr\xEAn Profile \u0110\xFAng", type: "text", required: true },
    // "cho add nhiều link" — free textarea, one link per line, rather than
    // a repeating-input widget this app has no existing pattern for
    // (Manual Claim's URL field uses the same one-link-per-line textarea
    // idiom for the same reason — see lib/ticketConfigs.js's manual_claim
    // multiline url field).
    { key: "mergeSongLinks", label: "Link B\xE0i H\xE1t C\u1EA7n G\u1ED9p V\u1EC1 Profile \u0110\xFAng (m\u1ED7i link 1 d\xF2ng)", type: "textarea", required: true, multiline: true, perPlatform: true }
  ],
  transfer: [
    // Spec: "old profile alias (add field for each platform ticked)" — so
    // unlike Round 414's draft plan, oldStageName is perPlatform too; only
    // newStageName stays a single "new alias" field.
    { key: "oldStageName", label: "T\xEAn Ngh\u1EC7 Danh C\u0169", type: "text", required: true, perPlatform: true },
    { key: "newStageName", label: "T\xEAn Ngh\u1EC7 Danh M\u1EDBi", type: "text", required: true },
    { key: "oldProfileLink", label: "Link Profile C\u0169", type: "url", required: true, perPlatform: true },
    // Not required — spec: "not required, tooltip: mặc định sẽ chuyển hết
    // bài từ cũ sang mới".
    { key: "newProfileLink", label: "Link Profile M\u1EDBi", type: "url", required: false, perPlatform: true, tooltip: "M\u1EB7c \u0111\u1ECBnh s\u1EBD chuy\u1EC3n h\u1EBFt b\xE0i t\u1EEB c\u0169 sang m\u1EDBi." }
  ]
};
function fieldsForType(requestType) {
  return FIELDS_BY_REQUEST_TYPE[requestType] || FIELDS_BY_REQUEST_TYPE.new;
}
function mergeNamesMismatch(wrongProfileName, correctProfileName) {
  const a = (wrongProfileName || "").trim();
  const b = (correctProfileName || "").trim();
  if (!a || !b) return false;
  return a !== b;
}
function effectivePlatformsFor(type, platforms, values) {
  const fields = fieldsForType(type);
  const gateField = fields.find((f) => f.gatedBy);
  if (!gateField) return platforms || [];
  const gateValues = values?.[gateField.gatedBy] || {};
  return (platforms || []).filter((p) => gateValues[p] === "Yes");
}
function validateManagementFields(type, platforms, values) {
  if (type === "merge" && mergeNamesMismatch(values?.wrongProfileName, values?.correctProfileName)) {
    return { ok: false, blocked: true, missing: false, reason: "T\xEAn hi\u1EC3n th\u1ECB tr\xEAn 2 profile kh\xF4ng tr\xF9ng nhau \u2014 kh\xF4ng th\u1EC3 g\u1ED9p. C\u1EA7n t\u1EA1o m\u1EDBi tr\u01B0\u1EDBc." };
  }
  const effective = effectivePlatformsFor(type, platforms, values);
  if (effective.length === 0) {
    return { ok: false, blocked: false, missing: true, reason: "Ch\u01B0a ch\u1ECDn n\u1EC1n t\u1EA3ng h\u1EE3p l\u1EC7 n\xE0o." };
  }
  const fields = fieldsForType(type);
  for (const f of fields) {
    if (f.key === "artistName" || f.key === "newStageName") {
      if (f.required && !(values?.[f.key] || "").trim()) return { ok: false, blocked: false, missing: true, reason: `Thi\u1EBFu ${f.label}.` };
      continue;
    }
    if (!f.required) continue;
    if (f.perPlatform) {
      const fv = values?.[f.key] || {};
      const hasAllEffective = effective.every((p) => (fv[p] || "").toString().trim());
      if (!hasAllEffective) return { ok: false, blocked: false, missing: true, reason: `Thi\u1EBFu ${f.label} cho m\u1ED9t ho\u1EB7c nhi\u1EC1u n\u1EC1n t\u1EA3ng \u0111\xE3 ch\u1ECDn.` };
    } else if (!(values?.[f.key] || "").trim()) {
      return { ok: false, blocked: false, missing: true, reason: `Thi\u1EBFu ${f.label}.` };
    }
  }
  return { ok: true, blocked: false, missing: false, reason: "" };
}
function buildManagementTicketData(type, platforms, values) {
  const effective = effectivePlatformsFor(type, platforms, values);
  const data = { requestType: type, platforms: effective };
  fieldsForType(type).forEach((f) => {
    if (f.key === "artistName" || f.key === "newStageName") {
      data[f.key] = values?.[f.key] || "";
      return;
    }
    if (f.perPlatform) {
      const fv = values?.[f.key] || {};
      const narrowed = {};
      effective.forEach((p) => {
        narrowed[p] = fv[p] || "";
      });
      data[f.key] = narrowed;
    } else {
      data[f.key] = values?.[f.key] || "";
    }
  });
  return data;
}

// lib/requestForm.js
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var s = (v, n) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);
var F = (key, label, o = {}) => ({ key, label, type: "text", ...o });
var SONG = [F("ten_bai", "T\xEAn b\xE0i", { required: true }), F("artist", "Ngh\u1EC7 s\u0129", { required: true }), F("did", "M\xE3 DID c\u1EE7a b\xE0i (n\u1EBFu b\u1EA1n bi\u1EBFt)")];
var NOTE = F("note", "Ghi ch\xFA", { type: "textarea" });
var BK_TIKTOK_COLS = ["TIKTOK CAPCUT", "TIKTOK LYRICS", "M\u1EAAU CAPCUT", "TIKTOK NEWS", "TIKTOK REUP MV"];
var BK_ADS_METRICS = ["L\u01B0\u1EE3t ti\u1EBFp c\u1EADn", "L\u01B0\u1EE3t t\u01B0\u01A1ng t\xE1c", "L\u01B0\u1EE3t truy c\u1EADp (Link click)", "Thruplay (Views)", "L\u01B0\u1EE3t xem video", "L\u01B0\u1EE3t theo d\xF5i", "HPTO", "In-Stream Audio", "In-Stream Video", "In-Feed Display", "In-Feed Video"];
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
  // Round 867 — based on the internal "Booking Không Trong Package (Nghệ Sĩ Trả)" ticket (lib/ticketConfigs.js booking_not_in_package): a booking for a product
  // that is NOT in a package — Hạng Mục (TikTok Channel | Ads), then the TikTok link(s) or the Ads platform + metric + quantity. Marketing picks the Brand, so it is not asked here.
  booking_vsounder: {
    vi: "Booking VSounder",
    sub: "G\u1EEDi y\xEAu c\u1EA7u booking (TikTok Channel ho\u1EB7c Ads) cho m\u1ED9t s\u1EA3n ph\u1EA9m kh\xF4ng n\u1EB1m trong package.",
    group: "Booking",
    ticket: "booking_not_in_package",
    fields: [
      F("ten_bai", "T\xEAn b\xE0i / s\u1EA3n ph\u1EA9m", { required: true }),
      F("artist", "Ngh\u1EC7 s\u0129", { required: true }),
      F("did", "M\xE3 DID (n\u1EBFu s\u1EA3n ph\u1EA9m \u0111\xE3 c\xF3 DID)"),
      F("release_date", "Ng\xE0y ph\xE1t h\xE0nh (n\u1EBFu ch\u01B0a c\xF3 DID)"),
      F("category", "H\u1EA1ng m\u1EE5c", { type: "select", options: ["TikTok Channel", "Ads"], required: true }),
      F("tiktok_col", "Lo\u1EA1i k\xEAnh TikTok", { type: "select", options: BK_TIKTOK_COLS, required: true, showIf: { key: "category", equals: "TikTok Channel" } }),
      F("linkUrl", "Link b\xE0i \u0111\u0103ng c\u1EA7n booking (m\u1ED7i d\xF2ng m\u1ED9t link)", { type: "textarea", required: true, max: 4e3, showIf: { key: "category", equals: "TikTok Channel" } }),
      F("platform", "N\u1EC1n t\u1EA3ng ch\u1EA1y Ads", { type: "select", options: ["Facebook", "YouTube", "TikTok", "Spotify"], required: true, showIf: { key: "category", equals: "Ads" } }),
      F("ads_metric", "Ch\u1EC9 s\u1ED1 c\u1EA7n ch\u1EA1y", { type: "select", options: BK_ADS_METRICS, required: true, showIf: { key: "category", equals: "Ads" } }),
      F("soLuong", "S\u1ED1 l\u01B0\u1EE3ng / s\u1ED1 li\u1EC7u c\u1EA7n \u0111\u1EA1t", { required: true, showIf: { key: "category", equals: "Ads" } }),
      NOTE
    ]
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
function cleanRequestForm(f) {
  if (!f || typeof f !== "object") return { ok: false, error: "Form tr\u1ED1ng." };
  const kind = String(f.kind || "");
  const K = REQUEST_KINDS[kind];
  if (!K) return { ok: false, error: "Vui l\xF2ng ch\u1ECDn lo\u1EA1i y\xEAu c\u1EA7u." };
  const d = { kind, label: s(f.label, 160), sender_name: s(f.sender_name, 120), sender_role: s(f.sender_role, 120), contact_email: s(f.contact_email, 160).toLowerCase() };
  if (!d.label) return { ok: false, error: "Vui l\xF2ng nh\u1EADp Label." };
  if (d.sender_name.length < 2) return { ok: false, error: "Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi." };
  if (!d.sender_role) return { ok: false, error: "Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n." };
  if (!EMAIL_RE.test(d.contact_email)) return { ok: false, error: "Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7." };
  const proof = s(f.proof, 600);
  if (/^https:\/\/(drive|docs)\.google\.com\//i.test(proof)) d.proof = proof;
  const ik = s(f.inbox_key, 40);
  if (/^[a-f0-9]{16,40}$/.test(ik)) d.inbox_key = ik;
  if (K.special === "artist_profile") {
    const type = String(f.request_type || "");
    if (!REQUEST_TYPES.some((t) => t.key === type)) return { ok: false, error: "Vui l\xF2ng ch\u1ECDn lo\u1EA1i y\xEAu c\u1EA7u profile." };
    const allowed = new Set(platformOptionsForType(type).map(([k]) => k));
    d.request_type = type;
    d.platforms = (Array.isArray(f.platforms) ? f.platforms : []).map(String).filter((p) => allowed.has(p));
    d.values = {};
    for (const fl of fieldsForType(type)) {
      const raw = f.values && f.values[fl.key];
      if (fl.perPlatform) {
        const o = {};
        d.platforms.forEach((p) => {
          o[p] = s(raw && raw[p], 2e3);
        });
        d.values[fl.key] = o;
      } else d.values[fl.key] = s(raw, 2e3);
    }
    d.note = s(f.note, 4e3);
    const v = validateManagementFields(type, d.platforms, d.values);
    if (!v.ok) return { ok: false, error: v.reason || "Thi\u1EBFu th\xF4ng tin." };
    return { ok: true, data: d };
  }
  for (const fl of K.fields) {
    if (fl.showIf && d[fl.showIf.key] !== fl.showIf.equals) {
      d[fl.key] = "";
      continue;
    }
    const v = s(f[fl.key], fl.max || (fl.type === "textarea" ? 4e3 : 300));
    if (fl.type === "select" && v && !fl.options.includes(v)) return { ok: false, error: `${fl.label}: l\u1EF1a ch\u1ECDn kh\xF4ng h\u1EE3p l\u1EC7.` };
    if (fl.required && !v) return { ok: false, error: `Vui l\xF2ng \u0111i\u1EC1n: ${fl.label}.` };
    d[fl.key] = v;
  }
  return { ok: true, data: d };
}
function requestTitle(p) {
  if (p.kind === "other") return p.title || "";
  if (p.kind === "booking_vsounder") return `${p.ten_bai || p.event || ""} \u2014 ${p.artist || ""}`;
  if (p.kind === "report_conflict") return `${p.assetTitle || ""} \u2014 ${p.artist || ""}`;
  if (p.kind === "artist_profile") {
    const v = p.values || {};
    return `${requestTypeLabel(p.request_type)} \u2014 ${v.artistName || v.oldStageName && Object.values(v.oldStageName)[0] || ""}`;
  }
  return `${p.ten_bai || ""} \u2014 ${p.artist || ""}`;
}
function buildRequestTicketData(sub, who, code, relatedDid = "") {
  const p = sub.payload || {}, from = `T\u1EEB form c\xF4ng khai ${code} \u2014 ${who}${p.proof ? `
Minh ch\u1EE9ng: ${p.proof}` : ""}`;
  switch (sub.kind) {
    case "manual_claim":
      return { label: p.label, tenBai: p.ten_bai, artist: p.artist, claimTimestamp: p.claim_timestamp || "", url: p.url, note: [p.note, from].filter(Boolean).join("\n") };
    case "takedown":
      return { request: `G\u1EE1 b\xE0i: ${p.ten_bai} \u2014 ${p.artist}`, chiTiet: [`Link c\u1EA7n g\u1EE1:
${p.url}`, `L\xFD do: ${p.reason}`, p.note, from].filter(Boolean).join("\n\n") };
    case "report_conflict": {
      const o = { label: p.label };
      REQUEST_KINDS.report_conflict.fields.forEach((fl) => {
        o[fl.key] = p[fl.key] || "";
      });
      o.note = [p.note, from].filter(Boolean).join("\n");
      return o;
    }
    case "artist_profile":
      return { releaseId: "", ...buildManagementTicketData(p.request_type, p.platforms, p.values), note: [p.note, from].filter(Boolean).join("\n") };
    case "youtube_ads":
      return { relatedDid: relatedDid || p.did || "", adUrl: p.adUrl, soLuong: p.soLuong || "", note: [`${p.ten_bai} \u2014 ${p.artist}`, p.note, from].filter(Boolean).join("\n") };
    case "booking_vsounder": {
      const did = relatedDid || p.did || "", ads = p.category === "Ads";
      return {
        relatedDid: did,
        productName: did ? "" : p.ten_bai,
        nonDidArtist: did ? "" : p.artist,
        nonDidReleaseDate: did ? "" : p.release_date || "",
        tenBai: p.ten_bai,
        label: p.label,
        category: p.category,
        platform: ads ? p.platform : "",
        hangMuc: ads ? p.ads_metric : p.tiktok_col,
        linkUrl: ads ? "" : p.linkUrl,
        soLuong: ads ? p.soLuong : "",
        note: [p.note, from].filter(Boolean).join("\n")
      };
    }
    case "other":
      return { request: p.title, chiTiet: [p.note, p.url && `Link: ${p.url}`, from].filter(Boolean).join("\n\n") };
    default:
      return { releaseId: relatedDid || p.did || "", note: [`${p.ten_bai} \u2014 ${p.artist}`, p.note, from].filter(Boolean).join("\n") };
  }
}

// _to_delete/t874.mjs
for (const extra of [{ category: "Ads", platform: "Facebook", ads_metric: "View", soLuong: "1000" }, { category: "TikTok Channel", tiktok_col: "", linkUrl: "https://tiktok.com/x" }]) {
  const form = { kind: "booking_vsounder", label: "L", sender_name: "A B", sender_role: "Label team", contact_email: "an.thien@vieent.vn", ten_bai: "Bai", artist: "Ar", did: "", release_date: "2027-01-01", note: "", ...extra };
  const c = cleanRequestForm(form);
  console.log(JSON.stringify(c).slice(0, 400));
  if (c.ok) {
    const t = buildRequestTicketData({ payload: c.data, id: "x", contact_email: "a@b.vn", label: "L" }, "me", "RQ-1");
    console.log(Object.keys(t).join(","));
    console.log(requestTitle(c.data));
  }
}
