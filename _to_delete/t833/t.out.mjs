// lib/supabaseClient.js
import { createClient } from "@supabase/supabase-js";

// lib/readOnlyLock.js
var LOCK_ACTIVE = process.env.NEXT_PUBLIC_LOCK_TICKETS_PACKAGES !== "off";
var LOCKED_TABLES = /* @__PURE__ */ new Set([
  // tickets (every ticket type lives in `tickets`; `ticket_tabs` is the type/status config)
  "tickets",
  "ticket_tabs",
  // packages
  "media_booking_packages",
  "media_booking_package_lines",
  "media_booking_package_categories",
  "media_booking_content_entries",
  "release_package_items"
]);
var RELEASE_PACKAGE_KEYS = /* @__PURE__ */ new Set(["project_type", "package_locked", "package_total_value", "int_media_requested"]);
var WRITE_METHODS = /* @__PURE__ */ new Set(["insert", "update", "upsert", "delete"]);
function isPackageOnlyReleasePatch(method, payload) {
  if (method !== "update" || !payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const keys = Object.keys(payload);
  return keys.length > 0 && keys.every((k) => RELEASE_PACKAGE_KEYS.has(k));
}
var lastNotice = 0;
function notifyBlocked(table, method) {
  if (typeof window === "undefined") return;
  console.warn(`[read-only lock] ${method} on "${table}" was blocked.`);
  const now = Date.now();
  if (now - lastNotice < 2500) return;
  lastNotice = now;
  window.dispatchEvent(new CustomEvent("readonly-blocked", { detail: { table, method } }));
}
function blockedBuilder(table, method) {
  const result = {
    data: null,
    error: { message: "Tickets and packages are read-only right now \u2014 nothing was saved.", code: "READ_ONLY_LOCK", details: `${method} ${table}`, hint: null },
    count: null,
    status: 403,
    statusText: "Read-only lock"
  };
  const settled = Promise.resolve(result);
  const proxy = new Proxy(function() {
  }, {
    get(_t, prop) {
      if (prop === "then") return settled.then.bind(settled);
      if (prop === "catch") return settled.catch.bind(settled);
      if (prop === "finally") return settled.finally.bind(settled);
      return () => proxy;
    },
    apply() {
      return proxy;
    }
  });
  return proxy;
}
function applyReadOnlyLock(client) {
  if (!client || !LOCK_ACTIVE) return client;
  const originalFrom = client.from.bind(client);
  client.from = (table) => {
    const builder = originalFrom(table);
    const fullyLocked = LOCKED_TABLES.has(table);
    if (!fullyLocked && table !== "releases") return builder;
    return new Proxy(builder, {
      get(target, prop) {
        const value = Reflect.get(target, prop, target);
        if (typeof value !== "function") return value;
        if (WRITE_METHODS.has(prop)) {
          return (...args) => {
            if (fullyLocked || isPackageOnlyReleasePatch(prop, args[0])) {
              notifyBlocked(table, prop);
              return blockedBuilder(table, prop);
            }
            return value.apply(target, args);
          };
        }
        return value.bind(target);
      }
    });
  };
  return client;
}

// lib/supabaseClient.js
var supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
var supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
var supabase = supabaseUrl && supabaseAnonKey ? applyReadOnlyLock(createClient(supabaseUrl, supabaseAnonKey)) : null;

// lib/notDoneCounts.js
var CACHE_TTL_MS = 5 * 60 * 1e3;

// lib/chatActions.js
var ACTION_LABELS = { time_change: "\u0110\u1ED5i gi\u1EDD / ng\xE0y ph\xE1t h\xE0nh", deliver: "\u0110\xE3 b\xE0n giao / g\u1EEDi", confirm: "X\xE1c nh\u1EADn", pitching: "Pitching", lyric_fix: "S\u1EEDa lyric", sound_cut: "C\u1EAFt / ch\u1EC9nh nh\u1EA1c" };

// lib/tgIntake.js
var KIND = { upload: "Upload", phai_sinh: "Ph\xE1i sinh", presave: "Link pre-save", create_release: "T\u1EA1o release", ...ACTION_LABELS };

// lib/labelHelpers.js
var LABEL_PREFIX = "H\u0110 - ";
function stripLabelPrefix(name) {
  const trimmed = (name || "").trim();
  return trimmed.startsWith(LABEL_PREFIX) ? trimmed.slice(LABEL_PREFIX.length) : trimmed;
}

// lib/tgUploadNotice.js
function whenText(date, time) {
  const [y, m2, d] = String(date || "").split("-");
  const day = y && m2 && d ? `${d}.${m2}.${y}` : "";
  const t = /^(\d{1,2}):(\d{2})/.exec(String(time || ""));
  const hh = t ? `${Number(t[1])}h${t[2] === "00" ? "" : t[2]}` : "";
  return [hh, day].filter(Boolean).join(" ");
}

// lib/pickerOptions.js
var MV_TYPE_OPTIONS = ["", "Full", "Lyric", "Visualization"];

// lib/releaseInfoForm.js
var MV_TYPES = MV_TYPE_OPTIONS.filter(Boolean);

// lib/bookingSend.js
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var plain = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "");
var hashtag = (s) => {
  const p = plain(s);
  return p ? "#" + p : "";
};
var artistTags = (a3) => String(a3 || "").split(/\s*(?:,|;|&|\+|\/|\bfeat\.?\b|\bft\.?\b|\bx\b|\bvà\b)\s*/i).map(hashtag).filter(Boolean).slice(0, 4);
var whenLine = (date, time) => {
  const w = whenText(date, time);
  const m2 = /^(\d{1,2}h\d{0,2})\s+(.+)$/.exec(w);
  return m2 ? `${m2[1]}, ${m2[2]}` : w || "";
};
var isUrl = (s) => /^https?:\/\/\S+$/i.test(String(s || "").trim());
var firstUrl = (s) => {
  const w = String(s || "").trim().split(/\s+/)[0];
  return isUrl(w) ? w : "";
};
var lyricsDefaultLink = (lyrics, linkShare, docUrl) => firstUrl(docUrl) || firstUrl(lyrics) || firstUrl(linkShare);
var lyricsLine = (lyricsLink, lyrics, linkShare, docUrl) => {
  const u = firstUrl(lyricsLink) || lyricsDefaultLink(lyrics, linkShare, docUrl);
  return u ? esc(u) : "(ch\u01B0a c\xF3)";
};
function buildBookingText(ctx2, { lineIds = [], formKeys = [], extra = "", linkSound = "", audioCut = "", lyricsLink = "" }) {
  const rel2 = ctx2.release;
  const artist = String(rel2.main_artist || "").trim();
  const picked = ctx2.lines.filter((l) => lineIds.includes(l.id));
  const items = [...picked.map((l) => l.label), ...String(extra || "").split(/\n+/).map((x) => x.trim()).filter(Boolean)];
  const formPicked = (ctx2.formItems || []).filter((f) => formKeys.includes(f.key));
  const tags = [hashtag(rel2.title), ...artistTags(artist), "#vieentmusic"].filter(Boolean);
  const html = [
    `<b>${esc([stripLabelPrefix(rel2.label), ctx2.packageName, rel2.title, artist].filter(Boolean).join(" - "))}</b>`,
    `\u2022 Ph\xE1t h\xE0nh: ${esc(whenLine(rel2.release_date, rel2.release_time)) || "(ch\u01B0a c\xF3)"}`,
    `\u2022 H\u1EA1ng m\u1EE5c:${items.length ? "\n" + items.map((x) => `   \u2013 ${esc(x)}`).join("\n") : " (ch\u01B0a ch\u1ECDn)"}`,
    ...formPicked.length ? [`\u2022 Y\xEAu c\u1EA7u c\u1EE7a ngh\u1EC7 s\u0129 (form):
${formPicked.map((f) => `   \u2013 ${esc(f.text)}`).join("\n")}`] : [],
    `\u2022 Link sound: ${esc(String(linkSound || "").trim()) || "(ch\u01B0a c\xF3)"}`,
    `\u2022 Audio cut: ${esc(String(audioCut || "").trim()) || "(ch\u01B0a c\xF3)"}`,
    `\u2022 Lyrics: ${lyricsLine(lyricsLink, ctx2.lyrics, ctx2.release.link_share, ctx2.lyricsDoc)}`,
    `\u2022 Link data: ${esc(String(rel2.drive_link || "").trim().split(/\s+/)[0]) || "(ch\u01B0a c\xF3)"}`,
    ctx2.picHtml ? `\u2022 PIC: ${ctx2.picHtml}` : "",
    tags.join(" ")
  ].join("\n");
  return { html, items, formPicked };
}

// lib/teamNotices.js
var SITE = "https://internal.vieent.com";
var esc2 = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var a = (url, label) => `<a href="${esc2(url)}">${esc2(label)}</a>`;
function when(date, time) {
  const [y, m2, d] = String(date || "").split("-");
  const day = y && m2 && d ? `${d}.${m2}.${y}` : "";
  const t = /^(\d{1,2}):(\d{2})/.exec(String(time || ""));
  return [t ? `${Number(t[1])}h${t[2] === "00" ? "" : t[2]}` : "", day].filter(Boolean).join(" ");
}
var head = (rel2) => [
  `<b>${esc2(rel2.title)}</b>${rel2.main_artist ? ` - ${esc2(rel2.main_artist)}` : ""}${rel2.did ? ` \xB7 ${esc2(rel2.did)}` : ""}`,
  rel2.label ? `Label: ${esc2(stripLabelPrefix(rel2.label))}` : "",
  rel2.release_date ? `Ph\xE1t h\xE0nh: ${esc2(when(rel2.release_date, rel2.release_time))}` : ""
];
var MB_TITLE = {
  new: "\u{1F3AC} <b>Media Booking \u2014 y\xEAu c\u1EA7u m\u1EDBi</b>",
  resend: "\u{1F501} <b>Media Booking \u2014 g\u1EEDi l\u1EA1i / c\u1EADp nh\u1EADt</b> (c\xF9ng ticket)",
  feedback: "\u{1F501} <b>Media Booking \u2014 ngh\u1EC7 s\u0129 y\xEAu c\u1EA7u \u0111\u1ED5i g\xF3i</b> (c\xF9ng ticket)",
  int_new: "\u{1F3AC} <b>Media Booking \u2014 y\xEAu c\u1EA7u m\u1EDBi (g\xF3i INT Package)</b>",
  int_update: "\u{1F501} <b>Media Booking \u2014 c\u1EADp nh\u1EADt: th\xEAm g\xF3i INT Package</b> (c\xF9ng ticket)"
};
var MB_NOTE = {
  new: "C\u1EA7n Marketing d\u1EF1ng g\xF3i media cho s\u1EA3n ph\u1EA9m n\xE0y.",
  resend: "AR c\u1EA7n Marketing d\u1EF1ng l\u1EA1i g\xF3i (kh\xF4ng ph\u1EA3i ticket m\u1EDBi).",
  feedback: "Ngh\u1EC7 s\u0129 \u0111\xE3 g\u1EEDi ph\u1EA3n h\u1ED3i qua magic link mu\u1ED1n \u0111\u1ED5i g\xF3i \u2014 xem n\u1ED9i dung ph\u1EA3n h\u1ED3i trong ticket.",
  int_new: "C\u1EA7n Marketing d\u1EF1ng g\xF3i INT Package.",
  int_update: "C\u1EA7n Marketing b\u1ED5 sung g\xF3i INT Package (ticket \u0111\xE3 c\xF3, \u0111\u01B0\u1EE3c m\u1EDF l\u1EA1i)."
};
function mediaBookingText(rel2, ticketId, variant, sender, tdata, pic) {
  const v = MB_TITLE[variant] ? variant : "new";
  const items = Array.isArray(tdata?.requestItems) ? tdata.requestItems.filter(Boolean) : [];
  const note = String(tdata?.requestNote || "").trim();
  return [
    MB_TITLE[v],
    ...head(rel2),
    pic ? `PIC: ${pic}` : "",
    items.length ? "<b>Y\xEAu c\u1EA7u c\u1EE7a ngh\u1EC7 s\u0129 (form):</b>\n" + items.map((x) => `\u2022 ${esc2(x)}`).join("\n") : "",
    note ? `<b>Ghi ch\xFA th\xEAm t\u1EEB AR:</b> ${esc2(note)}` : "",
    MB_NOTE[v],
    [ticketId ? a(`${SITE}/tickets/media-booking?ticket=${encodeURIComponent(ticketId)}`, "Ticket Media Booking") : a(`${SITE}/tickets/media-booking`, "Media Booking"), a(`${SITE}/releases/${rel2.id}?focus=media_booking`, "Trang s\u1EA3n ph\u1EA9m")].join(" \xB7 "),
    sender ? `(g\u1EEDi b\u1EDFi ${esc2(sender)})` : ""
  ].filter(Boolean).join("\n");
}

// lib/supabaseAdmin.js
import { createClient as createClient2 } from "@supabase/supabase-js";
var supabaseUrl2 = process.env.NEXT_PUBLIC_SUPABASE_URL;
var serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
var supabaseAdmin = supabaseUrl2 && serviceRoleKey ? createClient2(supabaseUrl2, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  // Round 833 — Next 14 keeps the answer of an identical GET in its Data Cache, so a repeated select (same URL) could return an OLD row: the LabelMaster
  // sign-in then saw yesterday's pending state / tokens. Server reads must always hit the database.
  global: { fetch: (input, init) => fetch(input, { ...init || {}, cache: "no-store" }) }
}) : null;

// lib/releaseHold.js
var esc3 = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var SITE2 = "https://internal.vieent.com";
function buildHoldNotice(rel2, op, reason, actorName, moved, pic) {
  const head2 = op === "pending" ? "\u23F8\uFE0F <b>S\u1EA2N PH\u1EA8M T\u1EA0M D\u1EEANG</b>" : op === "canceled" ? "\u{1F6D1} <b>S\u1EA2N PH\u1EA8M \u0110\xC3 H\u1EE6Y</b>" : "\u25B6\uFE0F <b>S\u1EA2N PH\u1EA8M M\u1EDE L\u1EA0I</b>";
  const artists = String(rel2.main_artist || "").trim();
  return [
    head2,
    `<b>${esc3(rel2.title)}</b>${artists ? ` - ${esc3(artists)}` : ""}${rel2.did ? ` \xB7 ${esc3(rel2.did)}` : ""}`,
    rel2.release_date ? `Ph\xE1t h\xE0nh: ${esc3(whenText(rel2.release_date, rel2.release_time))}` : "",
    op === "reopen" ? "" : `L\xFD do: ${esc3(reason)}`,
    `Ng\u01B0\u1EDDi th\u1EF1c hi\u1EC7n: ${esc3(actorName || "\u2014")}`,
    pic ? `PIC: ${pic}` : "",
    op === "reopen" ? `${moved} ticket \u0111\u01B0\u1EE3c \u0111\u01B0a tr\u1EDF l\u1EA1i h\xE0ng \u0111\u1EE3i.` : `\u0110\xE3 r\xFAt s\u1EA3n ph\u1EA9m kh\u1ECFi dashboard, Ph\xE1i sinh, Manual claim v\xE0 c\xE1c h\xE0ng \u0111\u1EE3i${moved ? ` (${moved} ticket \u0111ang m\u1EDF \u0111\u01B0\u1EE3c \u1EA9n \u0111i)` : ""}. Kh\xF4ng upload, kh\xF4ng l\xE0m ti\u1EBFp cho \u0111\u1EBFn khi c\xF3 th\xF4ng b\xE1o m\u1EDF l\u1EA1i.`,
    `<a href="${SITE2}/releases/${rel2.id}">Trang s\u1EA3n ph\u1EA9m</a>`
  ].filter(Boolean).join("\n");
}

// _to_delete/t833/t.mjs
var rel = { id: "r1", did: "D1", title: "B\xE0i M\u1ED9t", main_artist: "Ngh\u1EC7 S\u0129", label: "H\u0110 - VIEENT", release_date: "2026-12-26", release_time: "19:30", drive_link: "https://drive.google.com/x", link_share: "" };
var ctx = { release: rel, packageName: "INT MEDIA", lines: [], formItems: [], lyrics: "", lyricsDoc: "", picHtml: '<a href="tg://user?id=1">An</a>' };
var a2 = buildBookingText(ctx, {}).html;
var b = buildBookingText({ ...ctx, picHtml: "" }, {}).html;
var m = mediaBookingText(rel, "t1", "new", "Sender", null, "@an_thien");
var m0 = mediaBookingText(rel, "t1", "new", "Sender", null, "");
var h = buildHoldNotice(rel, "pending", "ch\u1EDD ng\xE0y", "Zhyn", 2, "@an_thien");
var h0 = buildHoldNotice(rel, "pending", "ch\u1EDD ng\xE0y", "Zhyn", 2, "");
var ok = [a2.includes("\u2022 PIC: <a href"), !b.includes("PIC"), m.includes("PIC: @an_thien"), !m0.includes("PIC"), h.includes("PIC: @an_thien"), !h0.includes("PIC")];
console.log(ok.map((x) => x ? "ok" : "FAIL").join(" "), ok.every(Boolean) ? "-> all passed" : "-> FAILED");
