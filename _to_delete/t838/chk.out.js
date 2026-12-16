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
    const v = s(f[fl.key], fl.max || (fl.type === "textarea" ? 4e3 : 300));
    if (fl.type === "select" && v && !fl.options.includes(v)) return { ok: false, error: `${fl.label}: l\u1EF1a ch\u1ECDn kh\xF4ng h\u1EE3p l\u1EC7.` };
    if (fl.required && !v) return { ok: false, error: `Vui l\xF2ng \u0111i\u1EC1n: ${fl.label}.` };
    d[fl.key] = v;
  }
  return { ok: true, data: d };
}
function requestTitle(p) {
  if (p.kind === "other") return p.title || "";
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
    case "other":
      return { request: p.title, chiTiet: [p.note, p.url && `Link: ${p.url}`, from].filter(Boolean).join("\n\n") };
    default:
      return { releaseId: relatedDid || p.did || "", note: [`${p.ten_bai} \u2014 ${p.artist}`, p.note, from].filter(Boolean).join("\n") };
  }
}

// lib/ticketConfigs.js
var TICKET_CONFIGS = {
  // design intentionally NOT here anymore — it has its own bespoke pages
  // now (app/tickets/design/page.js + new/page.js) since it needs the
  // real Platform → Design Type → Size cascade, salvaged from v1's actual
  // Config admin panel. Every other type below still uses the generic
  // list+form system.
  phai_sinh: {
    // NOTE: the create form is now a bespoke page
    // (app/tickets/phai-sinh/new/page.js) — Type + Deadline share a row,
    // Composer/Lyricist are paired, and Artist/Label reference the
    // Artist/Label List tables, none of which the generic NewTicketPage
    // renderer supports well enough to be worth the special-casing. This
    // fields list (and defaultDeadlineFrom below) is kept only as a record
    // of the field set/labels — it's no longer read by any create form.
    // The list view (app/tickets/phai-sinh/page.js) is also bespoke and
    // doesn't read this config either.
    defaultDeadlineFrom: "releaseDate",
    label: "Ph\xE1i Sinh",
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["description", "tacQuyen", "note", "url", "refLink"],
    fields: [
      { key: "tenBai", label: "T\xEAn B\xE0i", type: "text", required: true },
      { key: "relatedDid", label: "Related DID", type: "relatedDid" },
      { key: "artist", label: "Artist", type: "text", required: true },
      { key: "featureArtist", label: "Feature Artist", type: "text" },
      { key: "label", label: "Label", type: "text" },
      { key: "typeRequest", label: "Type", type: "text" },
      { key: "composer", label: "Composer", type: "text" },
      { key: "lyricist", label: "Lyricist", type: "text" },
      { key: "producer", label: "Producer", type: "text" },
      { key: "mixer", label: "Mixer", type: "text" },
      { key: "url", label: "URL", type: "url" },
      // refLink (LBM url) and note are no longer collected at ticket
      // creation — OPS fills them in later from the list view — but the
      // keys stay real data fields once a ticket exists, so they're kept
      // here for the record.
      { key: "refLink", label: "LBM url", type: "url" },
      { key: "tacQuyen", label: "T\xE1c Quy\u1EC1n", type: "textarea", required: true },
      { key: "releaseDate", label: "Release Date", type: "date" },
      { key: "releaseTime", label: "Release Time", type: "text" },
      { key: "description", label: "Description", type: "textarea", defaultValue: "Full CID, FB +4 ng\xE0y, TikTok +7 ng\xE0y" },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  // media_booking intentionally NOT here anymore — bespoke pages now
  // (app/tickets/media-booking/page.js + new/page.js), since it's where
  // the real package-building popup lives (Propose Package template
  // picker + editable itemized package + magic link generation).
  manual_claim: {
    releaseFieldMap: { attachTo: "tenBai", map: { tenBai: "title", artist: "main_artist", label: "label" } },
    label: "Manual Claim",
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note", "url"],
    fields: [
      { key: "label", label: "Label", type: "text", required: true },
      { key: "tenBai", label: "T\xEAn B\xE0i", type: "text", required: true },
      { key: "artist", label: "Artist", type: "text", required: true },
      // Round 80 — plain free-typed text, not a real timestamp/date picker
      // (per explicit request), optional at creation, editable anytime
      // after — same as every other field on this ticket.
      { key: "claimTimestamp", label: "Claim Timestamp", type: "text" },
      {
        key: "url",
        label: "URL",
        type: "url",
        required: true,
        // Multiple claims often mean multiple links — paste rows straight
        // out of Excel (each row keeps its own line) or just hit Enter
        // between them. The Manual Claim list shows each line as its own
        // clickable link when it's a real URL (see MultiLinkCell).
        multiline: true,
        placeholder: "https://\u2026\nhttps://\u2026\nhttps://\u2026",
        helpText: "One link per line \u2014 paste straight from Excel or press Enter between links. Too many to list? Put them in a Google Sheet and paste that sheet's link here instead."
      },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  // report_conflict intentionally NOT here anymore — bespoke pages now
  // (app/tickets/report-conflict/page.js + new/page.js), as of Round 144.
  // Reasons this outgrew the generic engine: a Type-dependent field (the
  // Official link slot edits officialURL for TikTok/Facebook/Spotify but
  // linkMVYoutube for YouTube), a grouped/sectioned form layout, an
  // auto-fill map wider than releaseFieldMap supports (Label/Original
  // Release Date/Official Song Title/Official Artist/Official ISRC/
  // Official UPC, all off the picked release), and — the generic engine
  // has no support for this at all — a genuinely different column SET per
  // status tab on the list view, several of them computed (combined
  // "A / B" display columns, dates read off status_log, a Hủy tab hidden
  // from the bar entirely while the underlying status stays valid). Old
  // field list kept below purely as a historical record of the pre-Round-
  // 144 shape — nothing reads it anymore.
  // report_conflict_LEGACY_UNUSED: {
  //   releaseFieldMap: { attachTo: "assetTitle", map: { assetTitle: "title", artist: "main_artist" } },
  //   label: "Report Conflict",
  //   requesterTeam: "AR",
  //   executorTeam: "OPS",
  //   bothEditable: ["note"],
  //   fields: [
  //     { key: "conflictType", label: "Type", type: "text", required: true },
  //     { key: "assetTitle", label: "Asset Title", type: "text", required: true },
  //     { key: "artist", label: "Artist", type: "text" },
  //     { key: "reportedURL", label: "Reported Sound Link", type: "url", required: true },
  //     { key: "officialSongTitle", label: "Official Song Title", type: "text", required: true },
  //     { key: "officialArtist", label: "Official Artist", type: "text", required: true },
  //     { key: "officialISRC", label: "Official ISRC", type: "text" },
  //     { key: "officialUPC", label: "Official UPC", type: "text" },
  //     { key: "officialURL", label: "Official URL", type: "url" },
  //     { key: "originalReleaseDate", label: "Original Release Date", type: "text" },
  //     { key: "tiktokProfile", label: "TikTok Profile", type: "text" },
  //     { key: "linkMVYoutube", label: "MV YouTube Link", type: "url" },
  //     { key: "originalSoundLink", label: "Original Sound Link", type: "url" },
  //     { key: "textBlock", label: "Text Block", type: "textarea" },
  //     { key: "note", label: "Note", type: "textarea" },
  //   ],
  // },
  artist_profile: {
    label: "Artist Profile",
    // Also auto-created from gate_artist_profile_verify at New Release
    // creation and from the release detail page's Save — one ticket PER
    // ARTIST checked in that gate's panel (see lib/GateFields.js's
    // ArtistProfileVerifyPanel), not one shared ticket for the whole
    // release. Round 97 follow-up — oneTicketPerRelease turned OFF here
    // (was on): that flag makes this manual "+ New Ticket" form's
    // ReleasePicker hide any release that already has ANY ticket of this
    // type, which was right back when it really was "at most one per
    // release" but is now wrong — a release with one artist's ticket
    // already sent can still need a second one for a different artist,
    // and hiding it from the picker's suggestions was exactly the gap
    // flagged after round 97 shipped. Off means every release shows up in
    // suggestions regardless of existing tickets — the real per-artist
    // idempotency guard lives in the gate's own panel/saveTab() logic, not
    // here; this only ever controlled picker suggestions, never a hard
    // block (the DID can always be typed by hand either way).
    oneTicketPerRelease: false,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: [],
    // Round 166 — the manual "+ New Ticket" form (app/tickets/artist-
    // profile/new/page.js) no longer reads this `fields` array; it went
    // bespoke like the list page already was, because the real field set
    // now depends on which of 7 request types is picked (see
    // lib/artistProfileRequestTypes.js — the new single source of truth
    // for both pages). Left here unchanged, matching the OLD flat shape,
    // purely as the legacy-ticket display fallback the list page's
    // isLegacyTicket()/DetailCell still reads for tickets created before
    // this round (including ones still auto-created from the release
    // detail page's Artist Profile Verify gate, which is unchanged this
    // round and still writes this exact shape).
    fields: [
      { key: "artistName", label: "T\xEAn Ngh\u1EC7 S\u0129", type: "text", required: true },
      { key: "email", label: "Email Ngh\u1EC7 S\u0129", type: "text", required: true },
      { key: "latestSong", label: "B\xE0i H\xE1t Ph\xE1t H\xE0nh G\u1EA7n Nh\u1EA5t", type: "text" },
      { key: "spotifyUrl", label: "Spotify URL", type: "url" },
      { key: "appleUrl", label: "Apple URL", type: "url" },
      { key: "fbUrl", label: "Facebook URL", type: "url" }
    ]
  },
  stream_update: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Stream Update",
    requesterTeam: null,
    executorTeam: null,
    bothEditable: [],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "platform", label: "Platform", type: "text", required: true },
      { key: "metric", label: "Metric", type: "text" },
      { key: "value", label: "Value", type: "text" }
    ]
  },
  // ── Data Request / Legal Request sub-tickets ────────────────────────────
  // One ticket type per gate field on the release detail page's Data
  // Request / Marketing Request / Legal Request groups (lib/GateFields.js),
  // per the "every request tick gets a related ticket" wave. Deliberately
  // minimal ("leave blank" per explicit request) — just enough to exist,
  // link back to the originating release, and carry a note. Each is
  // triggered from the release page (see the "Send Ticket"/"Open Ticket"
  // affordance added to GateGrid) once its gate field is ticked "Yes", but
  // can also be created standalone here via the generic /new form, same as
  // Stream Update. Flesh out fields on each one individually as follow-up
  // rounds cover them — this round is the placeholder/plumbing pass only.
  // This config block is no longer read by anything as of round 32 — both
  // the list (app/tickets/co-trong-net-youtube/page.js) and the manual
  // create form (…/new/page.js) are fully bespoke now (Teaser/Official/
  // Short-period/Mô Tả don't fit the generic engine's one-column-per-field
  // model). Kept only as a record of the original placeholder field set.
  co_trong_net_youtube: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "C\xF3 Trong Net YouTube",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note"],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  pre_order_itunes: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Pre-order Itunes",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note"],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  priority_sync_lyric: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Priority Sync Lyric",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note"],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  mv_spotify: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Music Video on Spotify",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note"],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  // Also no longer read by anything as of round 32 — bespoke list
  // (app/tickets/discovery-mode-spotify/page.js) and create form
  // (…/new/page.js), same reason/pattern as Sony Publish/Music Video on
  // Spotify (Link LBM mapped straight back to the release, Clip Status is
  // a single-choice dropdown the generic engine has no concept of). Kept
  // only as a record of the original placeholder field set.
  discovery_mode_spotify: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Discovery Mode on Spotify",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note"],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  // This config block only backs the generic manual "New Ticket" form
  // (app/tickets/sony-publish/new) — the real list view is fully bespoke
  // (app/tickets/sony-publish/page.js), same as Music Video on
  // Spotify/Pre-order Itunes/Priority Sync Lyric. Sony Publish's real
  // auto-creation is special-cased (not the generic "Yes -> ticket"
  // pattern every other type here uses): it only fires once the 4
  // required Metadata Checklist fields are all filled, and creating it
  // also sends the release to the Upload workstation — see
  // app/new-release/page.js's performInsert() and app/releases/[id]/
  // page.js's saveTab() for that logic, and SonyPublishLockRow.js /
  // useSonyPublishDids.js for the Upload/Pre-release Workstation row
  // lock that kicks in once this ticket exists.
  sony_publish: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Sony Publish",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "OPS",
    bothEditable: ["note"],
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  split_share: {
    // Distinct from releases.split_share_entries (the inline % / Shared
    // Label / Scope editor already on the Legal Request group) — that
    // editor is untouched. This ticket is the new Legal-team tracking
    // surface for the request itself, not a replacement for the entries.
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Splitshare",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "Legal",
    bothEditable: ["note"],
    // Round 609 — Legal creator can pick the PIC; defaults to Ti Đà.
    defaultPicEmail: "Dang.nguyen@vieent.com",
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  phu_luc_mg: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Ph\u1EE5 L\u1EE5c MG",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "Legal",
    bothEditable: ["note"],
    // Round 455 — Legal is a one-person team today; new tickets of this
    // type default-assign that person as PIC at creation (NewTicketPage
    // resolves this email to a profile id at submit time, same idiom as
    // `khac`'s isSelfTask default). A real human pick on the list page
    // afterward still wins/overrides, same as every other PIC field.
    defaultPicEmail: "Dang.nguyen@vieent.com",
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  phu_luc_publishing: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "Ph\u1EE5 L\u1EE5c Publishing",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "Legal",
    bothEditable: ["note"],
    // Round 455 — see phu_luc_mg's defaultPicEmail comment just above.
    defaultPicEmail: "Dang.nguyen@vieent.com",
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" }
    ]
  },
  // phu_luc_truyen_thong retired per explicit correction — it was never a
  // real distinct ticket type, it IS the existing "phu_luc" type (see
  // that type's own definition, and GATE_TICKET_TYPES's comment in
  // lib/GateFields.js). The config block that used to live here, the
  // /tickets/phu-luc-truyen-thong wrapper pages, and its ticket_tabs seed
  // row are all removed — see add-round31-*.sql for the matching cleanup
  // of any tickets a stray earlier version of this app may have already
  // created under that key.
  // Round 82 item 3 — 3 new blank Legal Request-style ticket types, per
  // explicit request ("blank template"). Same minimal shape as
  // split_share/phu_luc_mg/phu_luc_publishing directly above (DID + note,
  // one ticket per release, AR requests / Legal executes) — no bespoke
  // fields of their own.
  hop_dong_youtube: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "H\u1EE3p \u0110\u1ED3ng Youtube",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "Legal",
    bothEditable: ["note"],
    // Round 609 — Legal creator can pick the PIC; defaults to Ti Đà.
    defaultPicEmail: "Dang.nguyen@vieent.com",
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" },
      // Round 702 — filled by Legal in the list (not on the creation form)
      { key: "contractUrl", label: "Link h\u1EE3p \u0111\u1ED3ng", type: "url", createHidden: true },
      { key: "sentDate", label: "Ng\xE0y g\u1EEDi", type: "date", createHidden: true },
      { key: "signedDate", label: "Ng\xE0y k\xFD", type: "date", createHidden: true }
    ],
    listFieldKeys: ["releaseId", "contractUrl", "sentDate", "signedDate", "note"]
  },
  hop_dong_publishing: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "H\u1EE3p \u0110\u1ED3ng Publishing",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "Legal",
    bothEditable: ["note"],
    // Round 609 — Legal creator can pick the PIC; defaults to Ti Đà.
    defaultPicEmail: "Dang.nguyen@vieent.com",
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" },
      // Round 702 — filled by Legal in the list (not on the creation form)
      { key: "contractUrl", label: "Link h\u1EE3p \u0111\u1ED3ng", type: "url", createHidden: true },
      { key: "sentDate", label: "Ng\xE0y g\u1EEDi", type: "date", createHidden: true },
      { key: "signedDate", label: "Ng\xE0y k\xFD", type: "date", createHidden: true }
    ],
    listFieldKeys: ["releaseId", "contractUrl", "sentDate", "signedDate", "note"]
  },
  hop_dong_nhac_so: {
    releaseFieldMap: { attachTo: "releaseId", map: { releaseId: "did" } },
    label: "H\u1EE3p \u0110\u1ED3ng Nh\u1EA1c S\u1ED1",
    oneTicketPerRelease: true,
    requesterTeam: "AR",
    executorTeam: "Legal",
    bothEditable: ["note"],
    // Round 609 — Legal creator can pick the PIC; defaults to Ti Đà.
    defaultPicEmail: "Dang.nguyen@vieent.com",
    fields: [
      { key: "releaseId", label: "DID", type: "text", required: true },
      { key: "note", label: "Note", type: "textarea" },
      // Round 702 — filled by Legal in the list (not on the creation form)
      { key: "contractUrl", label: "Link h\u1EE3p \u0111\u1ED3ng", type: "url", createHidden: true },
      { key: "sentDate", label: "Ng\xE0y g\u1EEDi", type: "date", createHidden: true },
      { key: "signedDate", label: "Ng\xE0y k\xFD", type: "date", createHidden: true }
    ],
    listFieldKeys: ["releaseId", "contractUrl", "sentDate", "signedDate", "note"]
  },
  khac: {
    label: "Kh\xE1c",
    requesterTeam: null,
    executorTeam: null,
    bothEditable: [],
    fields: [
      { key: "request", label: "Request", type: "text", required: true },
      { key: "chiTiet", label: "Chi Ti\u1EBFt", type: "textarea" },
      // Round 86 item 1 — switched from a free-typed email to a searchable
      // NAME field (lib/ProfileSearchField.js), referencing profiles from
      // ALL teams (not team-scoped) per explicit request. Still defaults
      // to Zhyn so every "Khác" ticket lands on their radar without anyone
      // having to remember to add it, but "Zhyn" has no literal profiles
      // row anywhere — it's the dev-team nickname for whoever's email is
      // an.thien@vieent.vn (see lib/Sidebar.js's DEFAULT_KHAC_LABEL). The
      // literal string below is a resolution marker, not a real name —
      // NewTicketPage looks up the real profiles.name for that email at
      // mount and swaps it in if the field is still untouched. Anyone
      // filling out the form can still edit or clear it either way.
      { key: "alsoNotify", label: "Also Notify (CC)", type: "profileSearch", defaultValue: "__ZHYN__" },
      // Round 325 — "personal ticket aka self note", per explicit request:
      // a Khác ticket can now be flagged as a private task for just its
      // own requester instead of the normal fully-shared ("Tất cả") view.
      // NewTicketPage.js auto-assigns the requester as PIC when this is
      // checked (so it counts toward their own Task Table row the same
      // way any other PIC'd ticket does — see app/task-table/page.js's
      // "khac" column), and TicketListPage.js filters every fetch so no
      // one but the requester ever sees it in the list (see
      // selfTaskVisibilityFilter). Excluded from the list's data columns
      // (lib/TicketListPage.js's COMPUTED_REPLACES) since it's a
      // visibility flag, not something to display/edit as a field value —
      // shown instead as a small "🔒 Personal" badge.
      { key: "selfTask", label: "Self Task \u2014 only visible to you", type: "checkbox", defaultValue: false, helpText: "Personal note/reminder. Assigns you as PIC and hides this ticket from everyone else." }
    ]
  },
  // Round 106 item 4a — "YouTube Ads" ticket, for ads run OUTSIDE the
  // Booking Board/Package flow entirely (per explicit request: "làm cái
  // ticket mới để chạy ads ngoài"). No shared data with media_booking —
  // this is its own standalone record. relatedDid is optional (an ads run
  // may or may not tie back to a specific release); when it IS filled in,
  // the magic link page (app/pick-package/[token]/page.js) looks up any
  // youtube_ads tickets whose relatedDid matches the release's DID and
  // shows a card next to the normal package display with the booked
  // quantity + result, per explicit clarification: "add a column right
  // next to the normal package in the magic links so that the booking
  // number show how many has been booked and what is the result."
  // requesterTeam/executorTeam both null — single unified view, same as
  // media_booking/stream_update — Marketing runs these themselves
  // start to finish (see teamTypes.js).
  youtube_ads: {
    releaseFieldMap: { attachTo: "relatedDid", map: { relatedDid: "did" } },
    label: "YouTube Ads",
    requesterTeam: null,
    executorTeam: null,
    bothEditable: [],
    fields: [
      { key: "relatedDid", label: "DID Li\xEAn Quan (n\u1EBFu c\xF3)", type: "relatedDid" },
      { key: "adUrl", label: "Link Ads", type: "url" },
      { key: "soLuong", label: "S\u1ED1 L\u01B0\u1EE3ng \u0110\u1EB7t (booked)", type: "text", placeholder: "vd: 55000 thruplay" },
      { key: "note", label: "Note", type: "textarea" },
      // Filled in after the ads actually run — kept as its own field
      // (rather than reusing "note") so the magic link card can show it
      // as a distinct labeled value.
      { key: "result", label: "K\u1EBFt Qu\u1EA3 (result)", type: "textarea", helpText: "\u0110i\u1EC1n sau khi ads \u0111\xE3 ch\u1EA1y xong." }
    ]
  },
  // Round 834 — "Upload YouTube": one record per video to upload, shown on a month calendar (app/tickets/upload-youtube/page.js, lib/UploadYoutubeCalendar.js).
  // Single unified view like youtube_ads (no requester/executor split); ticket_tabs.executor_team = 'OPS' so a new ticket pings the OPS group.
  // data keys: title (required), description (link or text), material (url), date (YYYY-MM-DD), is_premiere, is_send (result link already posted to the group),
  // video_link, video_status (not_public | public | premiere | hidden), video_status_auto (default true: lib/youtubeUploadServer.js rechecks hourly),
  // video_status_checked_at, video_status_source, sent_at, sent_by.
  upload_youtube: {
    label: "Upload YouTube",
    requesterTeam: null,
    executorTeam: null,
    bothEditable: [],
    fields: [
      { key: "title", label: "Ti\xEAu \u0111\u1EC1", type: "text", required: true },
      { key: "description", label: "M\xF4 t\u1EA3 (link ho\u1EB7c n\u1ED9i dung)", type: "textarea" },
      { key: "material", label: "T\u01B0 li\u1EC7u (link)", type: "url" },
      { key: "date", label: "Ng\xE0y upload", type: "date" },
      { key: "is_premiere", label: "Premiere", type: "checkbox", defaultValue: false },
      { key: "is_send", label: "\u0110\xE3 g\u1EEDi link k\u1EBFt qu\u1EA3 v\xE0o nh\xF3m", type: "checkbox", defaultValue: false },
      { key: "video_link", label: "Link video", type: "url" }
    ]
  },
  // Round 106 item 4b — "Booking Not In Package" — the "Nghệ Sĩ Trả"
  // (artist-pays) counterpart to Media Booking/Booking Board's "Vieent
  // Trả" (company-pays, tracked in the report). Per explicit correction,
  // this is NOT wired into Media Booking or the Booking Board at all —
  // "not related to the current package ticket and booking board. so same
  // mechanic but don't have auto ticket, just manual request" — so it's a
  // wholly independent ticket type through the generic engine, same
  // field-shape idea (Hạng Mục/brand/quantity) as a booking request but
  // created manually only, no auto-trigger.
  // Round 448 — per explicit request, this is now also the data source
  // behind Workstation > NON-PACKAGE BOOKING (app/workstation/non-package-
  // booking/page.js), a Booking-Board-shaped grid over these same tickets.
  // Two changes drove this: a new "Tên Bài / Info" column (tenBai — a
  // free-typed label, since a Nghệ Sĩ Trả booking isn't always tied to a
  // release already in the catalog), and the former free-text
  // hangMuc/brand pair becoming real Hạng Mục → Brand → Cột cascading
  // picks, scoped to just TikTok Channel + Ads (same vocabulary Booking
  // Board itself uses — TIKTOK_CHANNEL_GROUPS/TIKTOK_SUBCHANNELS/
  // ADS_METRICS, exported from app/booking/page.js), same as Booking
  // Board's own 2-layer Hạng Mục → sub-filter → column shape. Rendered
  // bespoke by NewTicketPage.js (see its NonPackageBookingFields) rather
  // than through the generic text-input path — see that component's own
  // comment for exactly which fields are bespoke and why.
  //
  // Field MEANING, for whoever reads a raw ticket row:
  //   category  — "TikTok Channel" | "Ads" (which vocabulary brand/hangMuc
  //               below are drawn from)
  //   brand     — the Booking Board brand (e.g. "EXT TIKTOK - BK MUSIC",
  //               "Facebook Ads")
  //   hangMuc   — NOT the top-level category despite the label (kept for
  //               backward compatibility — this is what Cost Marketing's
  //               artistQty() has always matched as the COLUMN: a TikTok
  //               subchannel type, or an Ads metric name)
  //   linkUrl / linkStatus   — TikTok Channel entries only (a real posted
  //               link + Chưa Booking/Đã Gửi/Done, same vocabulary as
  //               Booking Board's own BrandCell)
  //   soLuong / adsStatus    — Ads entries only (a quantity + Booking
  //               Board's own ADS_STATUS_OPTIONS run status)
  // Exactly one of the two pairs above is ever filled in on a given
  // ticket, depending on `category` — enforced by the bespoke form, not
  // by this config (the generic required-field check only covers
  // relatedDid; category/brand/hangMuc/the conditional pair are validated
  // inside NewTicketPage's handleSubmit via a typeKey-specific check, the
  // same pattern Design's overload lock and Khác's selfTask already use).
  booking_not_in_package: {
    // Round 492 — picking a DID also fills Tên Bài / Info from the release title.
    releaseFieldMap: { attachTo: "relatedDid", map: { relatedDid: "did", tenBai: "title", label: "label" } },
    // Round 492 — the executor picks Brand on the list (the requester no longer
    // does); completing with Brand empty warns, since the ticket then can't
    // land in Cost Marketing.
    brandSelectByCategory: true,
    warnEmptyBrandOnComplete: true,
    label: "Booking Kh\xF4ng Trong Package (Ngh\u1EC7 S\u0129 Tr\u1EA3)",
    // Round 491 — list columns (default is just the first 4 fields): the Note
    // gets its own column; links belong in Link, not in Note.
    listFieldKeys: ["relatedDid", "nonDidCode", "tenBai", "label", "brand", "hangMuc", "linkUrl", "soLuong", "note"],
    // Round 562 — AR requests, Marketing executes (was null/null = one unified view).
    // Marketing keeps the full executor view; AR gets the requester view (plain table, narrow edit rights).
    // NOTE: ticket_tabs.executor_team (new-ticket ping) is deliberately NOT changed, so Marketing creating
    // its own tickets does not start pinging its own team — see Config > Notifications / Team Access.
    requesterTeam: "AR",
    executorTeam: "Marketing",
    bothEditable: [],
    fields: [
      // Round 488 — required unless the ticket is for a non-DID product
      // (then productName is set instead; NewTicketPage validates the either/or).
      { key: "relatedDid", label: "DID", type: "relatedDid", required: true },
      { key: "productName", label: "Non-DID Product", type: "text" },
      // Round 492 — generated "DID" of a non-DID product (ND-…), plus the
      // artist / release date typed for it.
      { key: "nonDidCode", label: "Non-DID Code", type: "text" },
      { key: "nonDidArtist", label: "Ngh\u1EC7 S\u0129 (Non-DID)", type: "text" },
      { key: "nonDidReleaseDate", label: "Ng\xE0y Ph\xE1t H\xE0nh (Non-DID)", type: "text" },
      { key: "tenBai", label: "T\xEAn B\xE0i / Info", type: "text" },
      // Round 493 — the release's label (auto-filled from the DID), searchable.
      { key: "label", label: "Label", type: "text" },
      { key: "category", label: "H\u1EA1ng M\u1EE5c", type: "text" },
      // Round 507 — Ads only: FB / YOUTUBE / TIKTOK / SPOTIFY, picked above Metric on the form.
      { key: "platform", label: "Platform", type: "text" },
      { key: "brand", label: "Brand", type: "text" },
      { key: "hangMuc", label: "C\u1ED9t", type: "text" },
      { key: "linkUrl", label: "Link", type: "url" },
      { key: "linkStatus", label: "Tr\u1EA1ng Th\xE1i Link", type: "text" },
      { key: "soLuong", label: "S\u1ED1 L\u01B0\u1EE3ng / S\u1ED1 Li\u1EC7u", type: "text" },
      { key: "adsStatus", label: "Tr\u1EA1ng Th\xE1i Ch\u1EA1y", type: "text" },
      { key: "note", label: "Note", type: "textarea", helpText: "Free-text remarks only. Put the post URL in Link \u2014 the Booking Kh\xF4ng Package workstation and Cost Marketing read Link / S\u1ED1 L\u01B0\u1EE3ng, never this note." }
    ]
  }
};

// _to_delete/t838/chk.js
var base = { label: "Lbl", sender_name: "Tester", sender_role: "Artist", contact_email: "a@b.co" };
var sample = (fl) => fl.type === "select" ? fl.options[0] : fl.key.toLowerCase().includes("url") || fl.key === "adUrl" ? "https://x.com/a" : fl.key === "soLuong" ? "100" : "abc";
for (const [kind, K] of Object.entries(REQUEST_KINDS)) {
  if (K.special) {
    console.log(kind.padEnd(24), "special (skipped)");
    continue;
  }
  const f = { kind, ...base };
  K.fields.forEach((fl) => {
    f[fl.key] = sample(fl);
  });
  const c = cleanRequestForm(f);
  if (!c.ok) {
    console.log(kind.padEnd(24), "CLEAN FAIL:", c.error);
    continue;
  }
  const data = buildRequestTicketData({ kind, payload: c.data }, "Tester", "RQ-TEST", "DID1");
  const cfg = TICKET_CONFIGS[K.ticket];
  const cfgKeys = cfg ? cfg.fields.map((x) => x.key) : null;
  const req = cfg ? cfg.fields.filter((x) => x.required).map((x) => x.key) : [];
  const missReq = cfg ? req.filter((k) => !data[k]) : [];
  const unknown = cfg ? Object.keys(data).filter((k) => !cfgKeys.includes(k)) : [];
  console.log(kind.padEnd(24), "->", K.ticket.padEnd(24), cfg ? `cfg ok; required missing: [${missReq}] extra keys: [${unknown}]` : "no generic config (bespoke page) keys: " + Object.keys(data).join(","), "| title:", requestTitle({ kind, ...c.data }));
}
