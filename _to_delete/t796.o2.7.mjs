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

// lib/tgNotice.js
function noticeRoutes(type) {
  const raw = String(process.env[`TELEGRAM_NOTICE_${String(type).toUpperCase().replace(/[^A-Z0-9]+/g, "_")}`] || "");
  return raw.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const [chat, tp] = x.split(":");
    return { chat, topic: tp ? parseInt(tp, 10) || null : null };
  });
}

// lib/teamNotices.js
var SITE = "https://internal.vieent.com";
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var a = (url, label) => `<a href="${esc(url)}">${esc(label)}</a>`;
function when(date, time) {
  const [y, m, d] = String(date || "").split("-");
  const day = y && m && d ? `${d}.${m}.${y}` : "";
  const t = /^(\d{1,2}):(\d{2})/.exec(String(time || ""));
  return [t ? `${Number(t[1])}h${t[2] === "00" ? "" : t[2]}` : "", day].filter(Boolean).join(" ");
}
var head = (rel) => [
  `<b>${esc(rel.title)}</b>${rel.main_artist ? ` - ${esc(rel.main_artist)}` : ""}${rel.did ? ` \xB7 ${esc(rel.did)}` : ""}`,
  rel.label ? `Label: ${esc(rel.label)}` : "",
  rel.release_date ? `Ph\xE1t h\xE0nh: ${esc(when(rel.release_date, rel.release_time))}` : ""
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
function mediaBookingText(rel, ticketId, variant, sender) {
  const v = MB_TITLE[variant] ? variant : "new";
  return [
    MB_TITLE[v],
    ...head(rel),
    MB_NOTE[v],
    [ticketId ? a(`${SITE}/tickets/media-booking?ticket=${encodeURIComponent(ticketId)}`, "Ticket Media Booking") : a(`${SITE}/tickets/media-booking`, "Media Booking"), a(`${SITE}/releases/${rel.id}?focus=media_booking`, "Trang s\u1EA3n ph\u1EA9m")].join(" \xB7 "),
    sender ? `(g\u1EEDi b\u1EDFi ${esc(sender)})` : ""
  ].filter(Boolean).join("\n");
}

// lib/ticketNotice.js
var SITE2 = "https://internal.vieent.com";
var esc2 = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));
var skipTabs = () => String(process.env.TICKET_NOTICE_SKIP_TABS ?? "newrelease_upload").split(/[\s,]+/).filter(Boolean);
function teamType(team) {
  const t = String(team || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (t && noticeRoutes(`ticket_${t}`).length) return `ticket_${t}`;
  return noticeRoutes("ticket").length ? "ticket" : null;
}
function topicRoutes(tabKey, type, data) {
  const map = {};
  for (const part of String(process.env.TELEGRAM_TICKET_TOPICS || "").split(/[,;\n]+/)) {
    const i = part.indexOf("=");
    if (i > 0) map[part.slice(0, i).trim().toLowerCase().replace(/-/g, "_")] = part.slice(i + 1).trim();
  }
  const k = String(tabKey).toLowerCase().replace(/-/g, "_");
  const v = k === "pitching" && data?.priority && map.pitching_priority || map[k];
  if (!v) return null;
  const [a2, b] = v.split(":");
  if (b !== void 0) return [{ chat: a2, topic: parseInt(b, 10) || null }];
  const base = noticeRoutes(type)[0];
  return base ? [{ chat: base.chat, topic: parseInt(a2, 10) || null }] : null;
}
var TITLE_FIELD = { phai_sinh: "tenBai", manual_claim: "tenBai", report_conflict: "assetTitle", artist_profile: "artistName", khac: "request", design: "project" };
async function productOf(db2, tabKey, data) {
  let title = TITLE_FIELD[tabKey] ? data?.[TITLE_FIELD[tabKey]] : null;
  let rel = null;
  const rid = data?.releaseId;
  if (rid) {
    const q = db2.from("releases").select("id, did, title, main_artist");
    const { data: r } = await (isUuid(rid) ? q.eq("id", rid) : q.eq("did", rid)).maybeSingle();
    rel = r || null;
  }
  return { title: title || rel?.title || "", artist: rel?.main_artist || "", did: rel?.did || "", relId: rel?.id || null };
}
var EVENT = {
  create: { icon: "\u{1F195}", text: "Ticket m\u1EDBi" },
  complete: { icon: "\u2705", text: "Ticket ho\xE0n th\xE0nh" },
  reopen: { icon: "\u{1F501}", text: "Ticket m\u1EDF l\u1EA1i / g\u1EEDi l\u1EA1i" }
};
async function buildTicketNotice(db2, row) {
  const { data: t } = await db2.from("tickets").select("id, tab_id, data, status, requester_segment, requester_name, executor, pic_profile_id, deadline, deleted_at").eq("id", row.ticket_id).maybeSingle();
  if (!t) return { skip: "ticket not found" };
  if (t.deleted_at) return { skip: "ticket deleted" };
  const { data: tab } = await db2.from("ticket_tabs").select("key, label, executor_team").eq("id", t.tab_id).maybeSingle();
  if (!tab) return { skip: "tab not found" };
  if (row.event !== "complete" && skipTabs().includes(tab.key)) return { skip: "covered by its own notice" };
  if (tab.key === "media_booking" && row.event !== "complete") {
    const d = t.data || {};
    const q = db2.from("releases").select("id, did, title, main_artist, label, release_date, release_time");
    const { data: rl } = await (isUuid(d.releaseId) ? q.eq("id", d.releaseId) : q.eq("did", d.releaseId)).maybeSingle();
    if (!rl) return { skip: "release not found" };
    const isInt = d.proposedPackage === "INT MEDIA";
    const variant = row.event === "create" ? isInt ? "int_new" : "new" : d.feedback ? "feedback" : isInt ? "int_update" : "resend";
    const mbRoutes = topicRoutes("media_booking", "media_booking", t.data) || (noticeRoutes("media_booking").length ? noticeRoutes("media_booking") : null) || (teamType(tab.executor_team) ? noticeRoutes(teamType(tab.executor_team)) : []);
    if (!mbRoutes?.length) return { skip: "no route for media_booking" };
    return { type: "media_booking", routes: mbRoutes, html: mediaBookingText(rl, t.id, variant, t.requester_name || "") };
  }
  const type = teamType(tab.executor_team);
  const isMbDone = tab.key === "media_booking" && row.event === "complete";
  const doneRoutes = isMbDone ? topicRoutes("media_booking_done", type, t.data) || (noticeRoutes("media_booking_done").length ? noticeRoutes("media_booking_done") : null) : null;
  const routes = doneRoutes || topicRoutes(tab.key, type, t.data) || (type ? noticeRoutes(type) : null);
  if (!routes?.length) return { skip: `no route for team ${tab.executor_team || "-"}` };
  const p = await productOf(db2, tab.key, t.data || {});
  let pic = "";
  if (t.pic_profile_id) {
    const { data: pr } = await db2.from("profiles").select("name").eq("id", t.pic_profile_id).maybeSingle();
    pic = pr?.name || "";
  }
  const ev = EVENT[row.event] || EVENT.create;
  let url = `${SITE2}/tickets/${String(tab.key).replace(/_/g, "-")}?ticket=${encodeURIComponent(t.id)}`;
  let linkLabel = "M\u1EDF ticket";
  if (isMbDone && p.relId) {
    const { data: ml } = await db2.from("magic_links").select("token").eq("release_id", p.relId).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (ml?.token) {
      url = `${SITE2}/pick-package/${ml.token}`;
      linkLabel = "M\u1EDF g\xF3i (Package)";
    }
  }
  const dl = t.deadline ? new Date(t.deadline).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
  const from = [t.requester_name, t.requester_segment].filter(Boolean).join(" \xB7 ");
  const lines = [
    `${ev.icon} <b>${ev.text}</b> \u2014 ${esc2(tab.label)}`,
    p.title ? `<b>${esc2(p.title)}</b>${p.artist ? ` - ${esc2(p.artist)}` : ""}${p.did ? ` \xB7 ${esc2(p.did)}` : ""}` : "",
    row.event === "reopen" && row.prev_status ? `Tr\u1EA1ng th\xE1i: ${esc2(row.prev_status)} \u2192 ${esc2(row.new_status || t.status)}` : "",
    from ? `T\u1EEB: ${esc2(from)}` : "",
    pic ? `PIC: ${esc2(pic)}` : "",
    dl && row.event !== "complete" ? `Deadline: ${esc2(dl)}` : "",
    [`<a href="${esc2(url)}">${linkLabel}</a>`, p.relId ? `<a href="${SITE2}/releases/${p.relId}">Trang s\u1EA3n ph\u1EA9m</a>` : ""].filter(Boolean).join(" \xB7 ")
  ].filter(Boolean);
  return { type: type || "ticket", routes, html: lines.join("\n") };
}

// _to_delete/t796.mjs
var rows = { tickets: { id: "t1", tab_id: "tab", data: { releaseId: "DID-1", proposedPackage: "INT MEDIA" }, status: "REQUESTED", requester_name: "An", executor: null, deleted_at: null }, ticket_tabs: { key: "media_booking", label: "Media Booking", executor_team: "Marketing" }, releases: { id: "r1", did: "DID-1", title: "Ban M\xEA", main_artist: "Minh Chi", label: "X", release_date: "2026-12-26", release_time: "19:30" } };
var db = { from: (t) => {
  const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: rows[t] }), order: () => q, limit: () => q };
  return q;
} };
process.env.TELEGRAM_NOTICE_MEDIA_BOOKING = "-100:5";
for (const ev of ["create", "reopen"]) console.log(ev, JSON.stringify(await buildTicketNotice(db, { ticket_id: "t1", event: ev })));
