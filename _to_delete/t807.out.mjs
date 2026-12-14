// _to_delete/t807.entry.mjs
import http from "node:http";

// _to_delete/t807lib/lbmService.js
async function withLbm(db2, pid, fn) {
  const L = globalThis.__lbm;
  return fn(async (name) => {
    if (name === "download_reports_get_download_report") return L.report;
    return "https://prod-dsp-media-assets.s3-accelerate.amazonaws.com/x/file.csv?X-Amz-Signature=abc";
  });
}

// _to_delete/t807lib/kworbVn.js
function normKey(s) {
  return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
}
function titleKey(s) {
  return normKey(String(s || "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s[-–]\s.*$/, " "));
}

// _to_delete/t807lib/csvParse.js
var KEY_VERSION = 1;
function csvStream(onHeader, onRow, preset) {
  let row = [], cell = "", q2 = false, qq = false, col = 0, has = false, skipLF = false, first = true, started = false, want = null, base = 0, at = 0;
  if (Array.isArray(preset)) {
    first = false;
    started = true;
    want = [];
    for (const i of preset) want[i] = true;
  }
  const keep = () => !want || want[col];
  const endRow = (pos) => {
    if (keep()) row[col] = cell;
    const empty = !has && col === 0;
    const cells = row;
    row = [];
    cell = "";
    col = 0;
    has = false;
    if (empty) return;
    if (first) {
      first = false;
      const idxs = onHeader(cells, pos);
      want = [];
      for (const i of idxs) want[i] = true;
      return;
    }
    onRow(cells, pos);
  };
  return {
    push(text) {
      let s = text;
      if (!started) {
        started = true;
        if (s.charCodeAt(0) === 65279) s = s.slice(1);
      }
      for (let i = 0; i < s.length; i++) {
        at = base + i + 1;
        const c = s[i];
        if (skipLF) {
          skipLF = false;
          if (c === "\n") continue;
        }
        if (qq) {
          qq = false;
          if (c === '"') {
            if (keep()) cell += '"';
            continue;
          }
          q2 = false;
        }
        if (q2) {
          if (c === '"') qq = true;
          else if (keep()) cell += c;
        } else if (c === '"') {
          q2 = true;
          has = true;
        } else if (c === ",") {
          if (keep()) row[col] = cell;
          cell = "";
          col++;
          has = true;
        } else if (c === "\n" || c === "\r") {
          if (c === "\r") skipLF = true;
          endRow(at);
        } else {
          has = true;
          if (keep()) cell += c;
        }
      }
      base += s.length;
    },
    end() {
      if (has || col > 0 || cell !== "") endRow(base);
    }
  };
}
function hash16(str) {
  let a = 2166136261, b = 16777619 ^ 2654435769;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c, 2246822507) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}
var norm = (h) => String(h || "").toLowerCase().replace(/[^a-z0-9]/g, "");
var dateOnly = (v) => {
  const m = String(v || "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
};
var NEED = ["id", "productTitle", "mainArtist"];
var WANT = { id: "id", order: "order", title: "title", titleVersion: "titleversion", upc: "upccode", isrc: "isrccode", productTitle: "producttitle", productVersion: "producttitleversion", releaseDate: "productreleasedate", label: "label", mainArtist: "mainartist", featuredArtist: "featuredartist" };
function trackReportReader(presetIdx = null) {
  let idx = presetIdx || null;
  const rows = [], seen = /* @__PURE__ */ new Set();
  const stats = { skipped: 0, noArtist: 0, noIsrc: 0, usedProductTitle: 0 };
  return {
    stats,
    rows,
    get idx() {
      return idx;
    },
    wantIdxs() {
      return Object.values(idx || {}).filter((i) => i >= 0);
    },
    onHeader(cells) {
      idx = {};
      const byName = {};
      cells.forEach((h, i) => {
        byName[norm(h)] = i;
      });
      for (const [k, name] of Object.entries(WANT)) idx[k] = byName[name] == null ? -1 : byName[name];
      for (const k of NEED) if (idx[k] < 0) throw new Error(`Column "${WANT[k]}" not found \u2014 is this the track report (ProductTrack_report)?`);
      return Object.values(idx).filter((i) => i >= 0);
    },
    onRow(r2) {
      const g = (k) => idx[k] < 0 ? "" : String(r2[idx[k]] ?? "").trim();
      const id = Number(g("id"));
      const own = g("title"), product = g("productTitle");
      const title = own || product;
      if (!Number.isFinite(id) || id <= 0 || !title || seen.has(id)) {
        stats.skipped++;
        return;
      }
      seen.add(id);
      if (!own) stats.usedProductTitle++;
      if (!g("mainArtist")) stats.noArtist++;
      if (!g("isrc")) stats.noIsrc++;
      const o = {
        id,
        isrc: g("isrc") || null,
        upc: g("upc") || null,
        title,
        track_title: own || null,
        title_version: g("titleVersion") || null,
        product_title: product || null,
        product_version: g("productVersion") || null,
        track_order: Number(g("order")) || null,
        label: g("label") || null,
        main_artist: g("mainArtist"),
        featured_artist: g("featuredArtist") || null,
        release_date: dateOnly(g("releaseDate")),
        title_key: titleKey(title)
      };
      o.row_hash = hash16([KEY_VERSION, o.id, o.isrc, o.upc, o.title, o.track_title, o.title_version, o.product_title, o.product_version, o.track_order, o.label, o.main_artist, o.featured_artist, o.release_date, o.title_key].join("|"));
      rows.push(o);
    }
  };
}

// _to_delete/t807lib/telegram.js
async function sendTelegramTo(chat, h) {
  globalThis.__lbm.alerts.push([chat, h]);
  return { ok: true };
}

// _to_delete/t807lib/lbmCatalogIngest.js
var REPORT_ID = Number(process.env.LBM_CATALOG_REPORT_ID) || 497;
var COLS = ["id", "isrc", "upc", "title", "track_title", "title_version", "product_title", "product_version", "track_order", "label", "main_artist", "featured_artist", "release_date", "title_key", "row_hash"];
var FLUSH_AT = 2e3;
var READ_MARGIN_MS = 14e3;
var LATE_UTC_MIN = 3 * 60 + 30;
var err = (code, message) => Object.assign(new Error(message), { code });
var vnDay = (d) => new Date(new Date(d).getTime() + 7 * 3600 * 1e3).toISOString().slice(0, 10);
var chunk = (a, n) => {
  const o = [];
  for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n));
  return o;
};
async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) {
      const it = items[next++];
      await fn(it);
    }
  }));
}
var missing = (e) => /seen_run|lbm_catalog_run|relation|does not exist|schema cache/i.test(e?.message || "") ? "Ch\u01B0a ch\u1EA1y add-round807-lbm-catalog-auto.sql trong Supabase." : e?.message || "L\u1ED7i database.";
async function loadState(db2) {
  const { data, error } = await db2.from("lbm_catalog_run").select("*").eq("id", 1).maybeSingle();
  if (error) throw err("db", missing(error));
  return data || { id: 1, stage: "idle", byte_offset: 0 };
}
async function save(db2, patch) {
  const { error } = await db2.from("lbm_catalog_run").upsert({ id: 1, ...patch, updated_at: (/* @__PURE__ */ new Date()).toISOString() }, { onConflict: "id" });
  if (error) throw err("db", missing(error));
}
async function lock(db2) {
  await db2.from("lbm_catalog_run").upsert({ id: 1 }, { onConflict: "id", ignoreDuplicates: true });
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const { data, error } = await db2.from("lbm_catalog_run").update({ lock_until: new Date(Date.now() + 8e4).toISOString() }).eq("id", 1).or(`lock_until.is.null,lock_until.lt.${now}`).select("id");
  if (error) throw err("db", missing(error));
  return !!(data && data.length);
}
var unlock = (db2) => db2.from("lbm_catalog_run").update({ lock_until: null }).eq("id", 1);
var ALERT_EMAIL = process.env.LBM_CATALOG_ALERT_EMAIL || "an.thien@vieent.vn";
async function alertDm(db2, html) {
  const { data: p } = await db2.from("profiles").select("id").ilike("email", ALERT_EMAIL).maybeSingle();
  if (!p) return { ok: false, error: "no profile for " + ALERT_EMAIL };
  const { data: lk } = await db2.from("tg_links").select("dm_chat_id").eq("profile_id", p.id).maybeSingle();
  if (!lk?.dm_chat_id) return { ok: false, error: ALERT_EMAIL + " ch\u01B0a /link Telegram v\u1EDBi bot" };
  return sendTelegramTo(lk.dm_chat_id, html);
}
async function alertOnce(db2, st2, kind, html) {
  const key = `${vnDay(Date.now())}:${kind}`;
  if (st2.alerted_key === key) return;
  let r2 = null;
  try {
    r2 = await alertDm(db2, html);
  } catch (e) {
    r2 = { ok: false, error: e.message };
  }
  if (r2 && !r2.ok) await db2.from("lbm_catalog_run").update({ last_error: `(kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c c\u1EA3nh b\xE1o Telegram: ${r2.error})` }).eq("id", 1);
  await db2.from("lbm_catalog_run").update({ alerted_key: key }).eq("id", 1);
}
function pickUrl(data) {
  const walk = (v, depth) => {
    if (typeof v === "string") return /^https:\/\//i.test(v.trim()) ? v.trim() : null;
    if (v && typeof v === "object" && depth < 3) for (const x of Object.values(v)) {
      const r2 = walk(x, depth + 1);
      if (r2) return r2;
    }
    return null;
  };
  const u = walk(data, 0);
  if (!u) throw err("no_url", "LabelMaster ch\u01B0a tr\u1EA3 link t\u1EA3i (b\xE1o c\xE1o c\xF3 th\u1EC3 \u0111ang t\u1EA1o).");
  const h = new URL(u).hostname;
  if (!/\.amazonaws\.com$/i.test(h)) throw err("bad_url", "Link t\u1EA3i kh\xF4ng n\u1EB1m tr\xEAn kho file c\u1EE7a LabelMaster \u2014 b\u1ECF qua cho an to\xE0n.");
  return u;
}
async function fetchReportInfo(db2, profileId) {
  return withLbm(db2, profileId, async (tool) => {
    const rep = await tool("download_reports_get_download_report", { id: REPORT_ID });
    if (!rep || typeof rep !== "object" || !rep.id) throw err("report", "Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c b\xE1o c\xE1o " + REPORT_ID + " tr\xEAn LabelMaster.");
    const ready = rep.state === "Completed" && !!rep.completedDate;
    let url = null;
    if (ready) url = pickUrl(await tool("download_reports_get_download_url", { id: REPORT_ID }));
    return { rep, ready, url };
  });
}
var fixCell = (s) => typeof s === "string" && /[\x80-\xff]/.test(s) ? Buffer.from(s, "latin1").toString("utf8") : s;
var asLatin1 = (u8) => Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString("latin1");
var cleanRow = (r2) => {
  const o = {};
  for (const c of COLS) o[c] = r2[c] === void 0 || r2[c] === "" ? null : r2[c];
  o.id = Number(o.id);
  o.title = String(o.title || "");
  o.main_artist = String(o.main_artist || "");
  o.title_key = String(o.title_key || "");
  return o;
};
async function applyBatch(db2, rows, runNo) {
  const ids = rows.map((r2) => r2.id);
  const stored = /* @__PURE__ */ new Map();
  await pool(chunk(ids, 300), 4, async (g) => {
    const { data, error } = await db2.from("full_catalog").select("id, row_hash").in("id", g);
    if (error) throw err("db", missing(error));
    for (const x of data || []) stored.set(x.id, x.row_hash);
  });
  const changed = rows.filter((r2) => stored.get(r2.id) !== r2.row_hash);
  const same = rows.filter((r2) => stored.get(r2.id) === r2.row_hash).map((r2) => r2.id);
  await pool(chunk(changed, 1e3), 3, async (c) => {
    const { error } = await db2.from("full_catalog").upsert(c.map((r2) => ({ ...cleanRow(r2), seen_run: runNo })).filter((o) => Number.isFinite(o.id) && o.id > 0 && o.title), { onConflict: "id" });
    if (error) throw err("db", missing(error));
  });
  await pool(chunk(same, 300), 4, async (g) => {
    const { error } = await db2.from("full_catalog").update({ seen_run: runNo }).in("id", g);
    if (error) throw err("db", missing(error));
  });
  const added = changed.filter((r2) => !stored.has(r2.id)).length;
  return { ok: rows.length, added, updated: changed.length - added, unchanged: same.length, noIsrc: rows.filter((r2) => !r2.isrc).length };
}
async function readPiece(db2, st2, url, t0, budgetMs) {
  const left = () => budgetMs - (Date.now() - t0);
  const offset = Number(st2.byte_offset) || 0;
  const res = await fetch(url, { headers: offset > 0 ? { Range: `bytes=${offset}-` } : {}, signal: AbortSignal.timeout(Math.max(8e3, left())) });
  if (offset > 0 && res.status !== 206) throw err("no_range", "Kho file kh\xF4ng cho \u0111\u1ECDc ti\u1EBFp t\u1EEB gi\u1EEFa file (kh\xF4ng tr\u1EA3 206).");
  if (!res.ok || !res.body) throw err("http", `Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c file b\xE1o c\xE1o (HTTP ${res.status}).`);
  const cr = /\/(\d+)\s*$/.exec(res.headers.get("content-range") || "");
  const totalBytes = cr ? Number(cr[1]) : offset + (Number(res.headers.get("content-length")) || 0);
  const rd = trackReportReader(st2.header || null);
  let baseAbs = offset, lastEnd = offset, headerEnd = null, first = true, parser = null, finished = false;
  const onRow = (cells, endPos) => {
    rd.onRow(cells.map(fixCell));
    lastEnd = baseAbs + endPos;
  };
  if (st2.header) parser = csvStream(null, onRow, rd.wantIdxs());
  else parser = csvStream((cells, endPos) => {
    const keep = rd.onHeader(cells.map(fixCell));
    headerEnd = baseAbs + endPos;
    lastEnd = headerEnd;
    return keep;
  }, onRow);
  const acc = { ok: 0, added: 0, updated: 0, unchanged: 0, noIsrc: 0 };
  let header = st2.header || null;
  const flush = async () => {
    if (!header && rd.idx) header = rd.idx;
    const batch = rd.rows.splice(0);
    if (batch.length) {
      const r2 = await applyBatch(db2, batch, st2.run_no);
      for (const k of Object.keys(acc)) acc[k] += r2[k];
    }
    await save(db2, { byte_offset: lastEnd, total_bytes: totalBytes || null, header, rows_ok: (st2.rows_ok || 0) + acc.ok, added: (st2.added || 0) + acc.added, updated: (st2.updated || 0) + acc.updated, unchanged: (st2.unchanged || 0) + acc.unchanged, no_isrc: (st2.no_isrc || 0) + acc.noIsrc });
  };
  const reader = res.body.getReader();
  try {
    for (; ; ) {
      if (left() < READ_MARGIN_MS) break;
      const { value, done } = await reader.read();
      if (done) {
        finished = true;
        break;
      }
      let text = asLatin1(value);
      if (first) {
        first = false;
        if (!st2.header && offset === 0 && text.startsWith("\xEF\xBB\xBF")) {
          text = text.slice(3);
          baseAbs += 3;
        }
      }
      parser.push(text);
      if (rd.rows.length >= FLUSH_AT) await flush();
    }
    if (finished) parser.end();
  } finally {
    try {
      await reader.cancel();
    } catch {
    }
  }
  await flush();
  return { finished, rows: rd.stats, header, offset: lastEnd, totalBytes };
}
async function finalize(db2, st2, runNo, rep) {
  const { count: stamped, error: e1 } = await db2.from("full_catalog").select("id", { count: "exact", head: true }).eq("seen_run", runNo);
  if (e1) throw err("db", missing(e1));
  const { count: total, error: e2 } = await db2.from("full_catalog").select("id", { count: "exact", head: true });
  if (e2) throw err("db", missing(e2));
  const { data: meta } = await db2.from("full_catalog_meta").select("row_count").eq("id", 1).maybeSingle();
  const expected = Number(rep?.totalRecords) || Number(st2.expected) || 0, prev = Number(meta?.row_count) || 0;
  if (expected && stamped < expected * 0.97) throw err("short", `Ch\u1EC9 \u0111\u1ECDc \u0111\u01B0\u1EE3c ${stamped} track, b\xE1o c\xE1o c\xF3 ${expected} \u2014 ch\u01B0a c\u1EADp nh\u1EADt danh m\u1EE5c.`);
  if (prev && stamped < prev * 0.6) throw err("short", `File nh\u1ECF h\u01A1n nhi\u1EC1u so v\u1EDBi danh m\u1EE5c hi\u1EC7n t\u1EA1i (${stamped} so v\u1EDBi ${prev}) \u2014 ch\u01B0a xo\xE1 g\xEC, ki\u1EC3m tra b\xE1o c\xE1o ${REPORT_ID}.`);
  const removed = (total || 0) - (stamped || 0);
  if (removed > 0) {
    const { error } = await db2.from("full_catalog").delete().or(`seen_run.is.null,seen_run.neq.${runNo}`);
    if (error) throw err("db", missing(error));
  }
  const { error: mErr } = await db2.from("full_catalog_meta").upsert({
    id: 1,
    row_count: stamped,
    file_name: `LabelMaster report ${REPORT_ID} (t\u1EF1 \u0111\u1ED9ng)`,
    uploaded_by: "t\u1EF1 \u0111\u1ED9ng (LabelMaster)",
    finished_at: (/* @__PURE__ */ new Date()).toISOString(),
    counts: { tracks: stamped, "with ISRC": stamped - (st2.no_isrc || 0) }
  }, { onConflict: "id" });
  if (mErr) throw err("db", missing(mErr));
  return { tracks: stamped, removed };
}
async function runLbmCatalog(db2, { force = false, budgetMs = 46e3 } = {}) {
  const t0 = Date.now();
  if (!await lock(db2)) return { status: "busy" };
  let st2 = null;
  try {
    st2 = await loadState(db2);
    const today = vnDay(Date.now());
    if (!force && st2.stage === "done" && st2.day === today) return { status: "done_today" };
    if (!force && st2.stage === "error" && st2.day === today) return { status: "error_today", error: st2.last_error };
    if (!st2.service_profile_id) {
      await alertOnce(db2, st2, "noconn", "\u26A0\uFE0F <b>Danh m\u1EE5c LBM t\u1EF1 \u0111\u1ED9ng</b>: ch\u01B0a ch\u1ECDn k\u1EBFt n\u1ED1i LabelMaster \u0111\u1EC3 ch\u1EA1y. V\xE0o trang Full Catalog, b\u1EA5m \u201CD\xF9ng k\u1EBFt n\u1ED1i LBM c\u1EE7a t\xF4i\u201D.");
      return { status: "error", error: "Ch\u01B0a ch\u1ECDn k\u1EBFt n\u1ED1i LabelMaster (trang Full Catalog \u2192 D\xF9ng k\u1EBFt n\u1ED1i LBM c\u1EE7a t\xF4i)." };
    }
    let info;
    try {
      info = await fetchReportInfo(db2, st2.service_profile_id);
    } catch (e) {
      if (e.code === "auth_expired" || e.code === "not_connected") {
        await save(db2, { last_error: e.message });
        await alertOnce(db2, st2, "auth", "\u26A0\uFE0F <b>Danh m\u1EE5c LBM t\u1EF1 \u0111\u1ED9ng</b>: k\u1EBFt n\u1ED1i LabelMaster \u0111\xE3 h\u1EBFt h\u1EA1n \u2014 ng\u01B0\u1EDDi \u0111\xE3 ch\u1ECDn c\u1EA7n v\xE0o trang Full Catalog, b\u1EA5m \u201CK\u1EBFt n\u1ED1i l\u1EA1i\u201D, r\u1ED3i \u201CD\xF9ng k\u1EBFt n\u1ED1i LBM c\u1EE7a t\xF4i\u201D.");
      }
      throw e;
    }
    const { rep, ready, url } = info;
    const completed = rep.completedDate ? new Date(rep.completedDate).toISOString() : null;
    const fresh = ready && (force || vnDay(completed) === today);
    if (!fresh) {
      const utcMin = (/* @__PURE__ */ new Date()).getUTCHours() * 60 + (/* @__PURE__ */ new Date()).getUTCMinutes();
      if (utcMin >= LATE_UTC_MIN) await alertOnce(db2, st2, "late", `\u26A0\uFE0F <b>Danh m\u1EE5c LBM t\u1EF1 \u0111\u1ED9ng</b>: \u0111\u1EBFn gi\u1EDD v\u1EABn ch\u01B0a c\xF3 b\xE1o c\xE1o ${REPORT_ID} c\u1EE7a h\xF4m nay (l\u1EA7n xong g\u1EA7n nh\u1EA5t: ${completed ? completed.replace("T", " ").slice(0, 16) + " UTC" : "ch\u01B0a c\xF3"}). Kworb 11:00 s\u1EBD d\xF9ng danh m\u1EE5c h\xF4m qua \u2014 ki\u1EC3m tra b\xE1o c\xE1o tr\xEAn LabelMaster ho\u1EB7c t\u1EA3i CSV tay \u1EDF trang Full Catalog.`);
      return { status: "waiting", completed, state: rep.state };
    }
    const sameRun = st2.stage === "reading" && st2.completed_date && new Date(st2.completed_date).getTime() === new Date(completed).getTime() && st2.run_no;
    if (!sameRun) {
      st2 = { ...st2, stage: "reading", day: today, report_id: REPORT_ID, completed_date: completed, run_no: Date.now(), byte_offset: 0, total_bytes: null, header: null, expected: Number(rep.totalRecords) || null, rows_ok: 0, added: 0, updated: 0, unchanged: 0, no_isrc: 0, attempts: 0, last_error: null, started_at: (/* @__PURE__ */ new Date()).toISOString(), finished_at: null };
      await save(db2, { stage: "reading", day: today, report_id: REPORT_ID, completed_date: completed, run_no: st2.run_no, byte_offset: 0, total_bytes: null, header: null, expected: st2.expected, rows_ok: 0, added: 0, updated: 0, unchanged: 0, no_isrc: 0, attempts: 0, last_error: null, started_at: st2.started_at, finished_at: null });
    }
    let piece;
    try {
      piece = await readPiece(db2, st2, url, t0, budgetMs);
    } catch (e) {
      const attempts = (st2.attempts || 0) + 1;
      await save(db2, { attempts, last_error: e.message });
      if (attempts >= 3) await alertOnce(db2, st2, "fail", `\u26A0\uFE0F <b>Danh m\u1EE5c LBM t\u1EF1 \u0111\u1ED9ng</b> l\u1ED7i ${attempts} l\u1EA7n li\xEAn ti\u1EBFp: ${String(e.message).slice(0, 200)}. C\xF3 th\u1EC3 t\u1EA3i CSV tay \u1EDF trang Full Catalog.`);
      throw e;
    }
    if (!piece.finished) {
      await save(db2, { attempts: 0, last_error: null });
      return { status: "reading", offset: piece.offset, total: piece.totalBytes };
    }
    let res;
    try {
      res = await finalize(db2, st2, st2.run_no, rep);
    } catch (e) {
      await save(db2, { stage: "error", last_error: e.message });
      await alertOnce(db2, st2, "final", `\u26A0\uFE0F <b>Danh m\u1EE5c LBM t\u1EF1 \u0111\u1ED9ng</b>: ${String(e.message).slice(0, 300)}`);
      throw e;
    }
    await save(db2, { stage: "done", finished_at: (/* @__PURE__ */ new Date()).toISOString(), last_error: null, attempts: 0 });
    return { status: "done", ...res };
  } finally {
    await unlock(db2);
  }
}
async function testLbmCatalog(db2, profileId) {
  const info = await fetchReportInfo(db2, profileId);
  const out2 = { report: { id: REPORT_ID, state: info.rep.state, completedDate: info.rep.completedDate || null, totalRecords: info.rep.totalRecords || null, enabledSchedule: !!info.rep.enabledSchedule }, ready: info.ready };
  if (!info.url) return out2;
  out2.host = new URL(info.url).hostname;
  const r2 = await fetch(info.url, { headers: { Range: "bytes=0-262143" }, signal: AbortSignal.timeout(2e4) });
  out2.http = { status: r2.status, acceptRanges: r2.headers.get("accept-ranges"), contentRange: r2.headers.get("content-range") };
  if (r2.ok) {
    const buf = new Uint8Array(await r2.arrayBuffer());
    let text = asLatin1(buf);
    if (text.startsWith("\xEF\xBB\xBF")) text = text.slice(3);
    const rd = trackReportReader();
    let rows = 0;
    const p = csvStream((cells) => rd.onHeader(cells.map(fixCell)), (cells) => {
      if (rows < 5) rd.onRow(cells.map(fixCell));
      rows++;
    });
    p.push(text);
    out2.header = "ok";
    out2.sample = rd.rows.slice(0, 3).map((x) => ({ id: x.id, title: x.title, artist: x.main_artist, upc: x.upc, isrc: x.isrc }));
  }
  return out2;
}

// _to_delete/t807.entry.mjs
var N = 6e3;
var head = ["Id", "Order", "Title", "TitleVersion", "UpcCode", "IsrcCode", "ProductTitle", "ProductTitleVersion", "ProductReleaseDate", "Label", "Download Link", "MainArtist", "FeaturedArtist"];
var q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
function makeCsv(n, mut = {}) {
  const lines = [head.join(",")];
  for (let i = 1; i <= n; i++) {
    const t2 = mut[i]?.title ?? (i % 7 === 0 ? `B\xE0i "h\xE1t" s\u1ED1 ${i}, c\xF3 ph\u1EA9y
xu\u1ED1ng d\xF2ng` : `\u0110\xEAm M\u01B0a \u01AF\u1EDBt L\u1EA1nh ${i}`);
    lines.push([i, 1, q(t2), "", `0${1e9 + i}`, `VNX${String(i).padStart(9, "0")}`, q(`S\u1EA3n ph\u1EA9m ${i}`), "", "2026-11-30T00:00:00Z", "VIEENT", "https://x.example/" + "a".repeat(300), q(`Ngh\u1EC7 s\u0129 ${i % 50}`), ""].join(","));
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
var csv = Buffer.from(makeCsv(N), "utf8");
var server = http.createServer((req, res) => {
  const r2 = /bytes=(\d+)-/.exec(req.headers.range || "");
  const body = r2 ? csv.subarray(Number(r2[1])) : csv;
  if (r2) res.writeHead(206, { "Content-Range": `bytes ${Number(r2[1])}-${csv.length - 1}/${csv.length}`, "Accept-Ranges": "bytes" });
  else res.writeHead(200, { "Content-Length": csv.length });
  let i = 0;
  const tick = () => {
    if (i >= body.length) return res.end();
    res.write(body.subarray(i, i + 65536));
    i += 65536;
    setTimeout(tick, 4);
  };
  tick();
});
await new Promise((r2) => server.listen(0, r2));
var port = server.address().port;
var realFetch = globalThis.fetch;
globalThis.fetch = (u, o) => String(u).includes("amazonaws.com") ? realFetch(`http://127.0.0.1:${port}/f.csv`, o) : realFetch(u, o);
var DEF = { lbm_catalog_run: { stage: "idle", byte_offset: 0, rows_ok: 0, added: 0, updated: 0, unchanged: 0, no_isrc: 0, attempts: 0 } };
var tables = { full_catalog: /* @__PURE__ */ new Map(), lbm_catalog_run: /* @__PURE__ */ new Map(), full_catalog_meta: /* @__PURE__ */ new Map(), profiles: /* @__PURE__ */ new Map([["p1", { id: "p1", email: "An.Thien@vieent.vn" }]]), tg_links: /* @__PURE__ */ new Map([["p1", { id: "p1", profile_id: "p1", dm_chat_id: 555 }]]) };
var calls = 0;
var match = (row, f) => f.every((x) => x(row));
function orFilter(str) {
  const parts = str.split(",");
  return (row) => parts.some((p) => {
    const [c, op, ...v] = p.split(".");
    const val = v.join(".");
    if (op === "is") return row[c] == null;
    if (op === "neq") return row[c] != null && String(row[c]) !== val;
    if (op === "lt") return row[c] != null && String(row[c]) < val;
    return false;
  });
}
var Q = class {
  constructor(t2) {
    this.t = t2;
    this.op = "select";
    this.f = [];
    this.o = {};
  }
  select(c, o) {
    if (this.op === "select") {
      this.cols = c;
      this.o = o || {};
    } else this.ret = true;
    return this;
  }
  upsert(rows, o) {
    this.op = "upsert";
    this.rows = Array.isArray(rows) ? rows : [rows];
    this.uo = o || {};
    return this;
  }
  update(p) {
    this.op = "update";
    this.p = p;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(c, v) {
    this.f.push((r2) => r2[c] === v || String(r2[c]) === String(v));
    return this;
  }
  ilike(c, v) {
    this.f.push((r2) => String(r2[c]).toLowerCase() === String(v).toLowerCase());
    return this;
  }
  in(c, a) {
    this.f.push((r2) => a.includes(r2[c]));
    return this;
  }
  or(s) {
    this.f.push(orFilter(s));
    return this;
  }
  maybeSingle() {
    this.single = true;
    return this;
  }
  then(res, rej) {
    return Promise.resolve().then(() => this.run()).then(res, rej);
  }
  run() {
    calls++;
    const T = tables[this.t];
    if (this.op === "upsert") {
      for (const r2 of this.rows) {
        const k = r2.id;
        if (T.has(k)) {
          if (!this.uo.ignoreDuplicates) T.set(k, { ...T.get(k), ...r2 });
        } else T.set(k, { ...DEF[this.t] || {}, ...r2 });
      }
      return { data: null, error: null };
    }
    const hit = [...T.values()].filter((r2) => match(r2, this.f));
    if (this.op === "update") {
      for (const r2 of hit) Object.assign(r2, this.p);
      return { data: this.ret ? hit.map((r2) => ({ id: r2.id })) : null, error: null };
    }
    if (this.op === "delete") {
      for (const r2 of hit) T.delete(r2.id);
      return { data: null, error: null };
    }
    if (this.o.head) return { count: hit.length, error: null };
    const out2 = hit.map((r2) => {
      if (!this.cols || this.cols === "*") return { ...r2 };
      const o = {};
      for (const c of this.cols.split(",").map((x) => x.trim())) o[c] = r2[c];
      return o;
    });
    return this.single ? { data: out2[0] || null, error: null } : { data: out2, error: null };
  }
};
var db = { from: (t2) => new Q(t2) };
globalThis.__lbm = { report: { id: 497, state: "Completed", completedDate: (/* @__PURE__ */ new Date()).toISOString(), totalRecords: N, enabledSchedule: true }, alerts: [] };
var out = [];
var ok = (name, cond, extra = "") => {
  out.push(`${cond ? "PASS" : "FAIL"}  ${name} ${extra}`);
  if (!cond) process.exitCode = 1;
};
var r = await runLbmCatalog(db);
ok("no connection chosen is reported", r.status === "error" && globalThis.__lbm.alerts.length === 1 && globalThis.__lbm.alerts[0][0] === 555, JSON.stringify(r));
tables.lbm_catalog_run.get(1).service_profile_id = "p1";
tables.lbm_catalog_run.get(1).alerted_key = null;
var rounds = 0;
var last;
for (; rounds < 60; rounds++) {
  last = await runLbmCatalog(db, { force: true, budgetMs: 14e3 + 90 });
  if (last.status !== "reading") break;
}
ok("run finished", last.status === "done", `after ${rounds + 1} calls ${JSON.stringify(last)}`);
ok("multi-piece resume really happened", rounds >= 2, `rounds=${rounds + 1}`);
ok("all rows stored", tables.full_catalog.size === N, `size=${tables.full_catalog.size}`);
var row7 = tables.full_catalog.get(7);
ok("quoted comma + line break kept", row7.title.includes("\n") && row7.title.includes("ph\u1EA9y"), JSON.stringify(row7.title));
ok("utf-8 intact", tables.full_catalog.get(1).title === "\u0110\xEAm M\u01B0a \u01AF\u1EDBt L\u1EA1nh 1" && tables.full_catalog.get(2).main_artist === "Ngh\u1EC7 s\u0129 2", tables.full_catalog.get(2).main_artist);
ok("meta stamped", tables.full_catalog_meta.get(1)?.row_count === N, JSON.stringify(tables.full_catalog_meta.get(1)));
var st = await loadState(db);
ok("state done + counts", st.stage === "done" && st.rows_ok === N && st.added === N, `${st.stage} ok=${st.rows_ok} added=${st.added}`);
r = await runLbmCatalog(db);
ok("done today is skipped", r.status === "done_today");
csv = Buffer.from(makeCsv(N + 4, { 10: { title: "T\xEAn m\u1EDBi 10" }, 20: { title: "T\xEAn m\u1EDBi 20" }, 30: { title: "T\xEAn m\u1EDBi 30" } }), "utf8");
{
  const lines = csv.toString("utf8").split("\r\n");
  const keep = lines.filter((l) => !/^10[0-4],/.test(l));
  csv = Buffer.from(keep.join("\r\n"), "utf8");
}
globalThis.__lbm.report = { ...globalThis.__lbm.report, completedDate: new Date(Date.now() + 1e3).toISOString(), totalRecords: N + 4 - 5 };
tables.lbm_catalog_run.get(1).stage = "done";
tables.lbm_catalog_run.get(1).day = "1999-01-01";
for (let i = 0; i < 60; i++) {
  last = await runLbmCatalog(db, { force: true, budgetMs: 14e3 + 90 });
  if (last.status !== "reading") break;
}
st = await loadState(db);
ok("second day done", last.status === "done", JSON.stringify(last));
ok("new/changed/unchanged counted", st.added === 4 && st.updated === 3 + 0 && st.unchanged === N - 5 - 3, `added=${st.added} updated=${st.updated} unchanged=${st.unchanged}`);
ok("rows that left the report removed", !tables.full_catalog.has(100) && !tables.full_catalog.has(104) && tables.full_catalog.has(105) && last.removed === 5, `removed=${last.removed}`);
ok("changed title written", tables.full_catalog.get(10).title === "T\xEAn m\u1EDBi 10");
ok("catalog size", tables.full_catalog.size === N + 4 - 5, `size=${tables.full_catalog.size}`);
globalThis.__lbm.report = { ...globalThis.__lbm.report, completedDate: new Date(Date.now() - 2 * 864e5).toISOString() };
tables.lbm_catalog_run.get(1).day = "1999-01-01";
r = await runLbmCatalog(db);
ok("yesterday's report waits", r.status === "waiting", JSON.stringify(r));
globalThis.__lbm.report = { ...globalThis.__lbm.report, completedDate: new Date(Date.now() + 5e3).toISOString(), totalRecords: 100 };
csv = Buffer.from(makeCsv(100), "utf8");
var before = tables.full_catalog.size;
var threw = "";
try {
  for (let i = 0; i < 20; i++) {
    const x = await runLbmCatalog(db, { force: true, budgetMs: 4e4 });
    if (x.status !== "reading") break;
  }
} catch (e) {
  threw = e.message;
}
ok("tiny file refused, catalog untouched", /nhỏ hơn nhiều|Chỉ đọc/.test(threw) && tables.full_catalog.size >= before, threw);
ok("final error is not retried by cron", (await runLbmCatalog(db)).status === "error_today");
globalThis.__lbm.report = { ...globalThis.__lbm.report, totalRecords: N };
csv = Buffer.from(makeCsv(N), "utf8");
var t = await testLbmCatalog(db, "p1");
ok("test helper reads header + sample", t.header === "ok" && t.sample?.length === 3 && t.http.status === 206, JSON.stringify(t.http) + " " + JSON.stringify(t.sample?.[0]));
console.log(out.join("\n"));
server.close();
