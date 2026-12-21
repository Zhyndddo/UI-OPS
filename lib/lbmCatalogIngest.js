// Round 807 — daily FULL CATALOG straight from LabelMaster (server only). Reads the scheduled TRACK report (default id 497) through the
// stored LBM connection of one person (lbm_catalog_run.service_profile_id), streams the CSV from its download link in resumable pieces
// (HTTP Range + a saved byte offset, every call ends before the 60 s limit), writes only new / changed tracks into full_catalog and
// removes the ones that left the report. Same result as the manual upload on /full-catalog, with no file to carry.
import { withLbm, keepAlive } from "./lbmService";
import { csvStream, trackReportReader } from "./csvParse";
import { sendTelegramTo } from "./telegram";

export const REPORT_ID = Number(process.env.LBM_CATALOG_REPORT_ID) || 497;
const COLS = ["id", "isrc", "upc", "title", "track_title", "title_version", "product_title", "product_version", "track_order", "label", "main_artist", "featured_artist", "release_date", "title_key", "row_hash"];
const FLUSH_AT = 2000;          // parsed rows per database round
const READ_MARGIN_MS = 14000;   // stop reading when this little time is left (finish writing + save the offset)
const LATE_UTC_MIN = 3 * 60 + 30;   // 10:30 Vietnam: still nothing for today -> tell the team

const err = (code, message) => Object.assign(new Error(message), { code });
export const vnDay = (d) => new Date(new Date(d).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (next < items.length) { const it = items[next++]; await fn(it); } }));
}
const missing = (e) => (/seen_run|lbm_catalog_run|relation|does not exist|schema cache/i.test(e?.message || "") ? "Chưa chạy add-round807-lbm-catalog-auto.sql trong Supabase." : e?.message || "Lỗi database.");

// ---- state ----
export async function loadState(db) {
  const { data, error } = await db.from("lbm_catalog_run").select("*").eq("id", 1).maybeSingle();
  if (error) throw err("db", missing(error));
  return data || { id: 1, stage: "idle", byte_offset: 0 };
}
async function save(db, patch) {
  const { error } = await db.from("lbm_catalog_run").upsert({ id: 1, ...patch, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) throw err("db", missing(error));
}
async function lock(db) {
  await db.from("lbm_catalog_run").upsert({ id: 1 }, { onConflict: "id", ignoreDuplicates: true });
  const now = new Date().toISOString();
  const { data, error } = await db.from("lbm_catalog_run").update({ lock_until: new Date(Date.now() + 80000).toISOString() }).eq("id", 1).or(`lock_until.is.null,lock_until.lt.${now}`).select("id");
  if (error) throw err("db", missing(error));
  return !!(data && data.length);
}
const unlock = (db) => db.from("lbm_catalog_run").update({ lock_until: null }).eq("id", 1);

// alerts go as a private Telegram message (never a group) to the person whose Telegram is linked to this e-mail (/link in the bot)
export const ALERT_EMAIL = process.env.LBM_CATALOG_ALERT_EMAIL || "an.thien@vieent.vn";
async function alertDm(db, html) {
  const { data: p } = await db.from("profiles").select("id").ilike("email", ALERT_EMAIL).maybeSingle();
  if (!p) return { ok: false, error: "no profile for " + ALERT_EMAIL };
  const { data: lk } = await db.from("tg_links").select("dm_chat_id").eq("profile_id", p.id).maybeSingle();
  if (!lk?.dm_chat_id) return { ok: false, error: ALERT_EMAIL + " chưa /link Telegram với bot" };
  return sendTelegramTo(lk.dm_chat_id, html);
}
// one Telegram alert per kind per day
async function alertOnce(db, st, kind, html) {
  const key = `${vnDay(Date.now())}:${kind}`;
  if (st.alerted_key === key) return;
  let r = null;
  try { r = await alertDm(db, html); } catch (e) { r = { ok: false, error: e.message }; }   // the alert is best effort
  if (r && !r.ok) await db.from("lbm_catalog_run").update({ last_error: `(không gửi được cảnh báo Telegram: ${r.error})` }).eq("id", 1);
  await db.from("lbm_catalog_run").update({ alerted_key: key }).eq("id", 1);
}

// ---- LabelMaster side ----
function pickUrl(data) {
  const walk = (v, depth) => {
    if (typeof v === "string") return /^https:\/\//i.test(v.trim()) ? v.trim() : null;
    if (v && typeof v === "object" && depth < 3) for (const x of Object.values(v)) { const r = walk(x, depth + 1); if (r) return r; }
    return null;
  };
  const u = walk(data, 0);
  if (!u) throw err("no_url", "LabelMaster chưa trả link tải (báo cáo có thể đang tạo).");
  const h = new URL(u).hostname;
  if (!/\.amazonaws\.com$/i.test(h)) throw err("bad_url", "Link tải không nằm trên kho file của LabelMaster — bỏ qua cho an toàn.");
  return u;
}
// the report's own facts + a fresh download link (signed links last 7 days; we ask again on every call instead of storing one)
export async function fetchReportInfo(db, profileId) {
  return withLbm(db, profileId, async (tool) => {
    const rep = await tool("download_reports_get_download_report", { id: REPORT_ID });
    if (!rep || typeof rep !== "object" || !rep.id) throw err("report", "Không đọc được báo cáo " + REPORT_ID + " trên LabelMaster.");
    const ready = rep.state === "Completed" && !!rep.completedDate;
    let url = null;
    if (ready) url = pickUrl(await tool("download_reports_get_download_url", { id: REPORT_ID }));
    return { rep, ready, url };
  });
}

// ---- reading the CSV (bytes are read as latin1 so 1 character = 1 byte; cells are converted back to utf-8) ----
const fixCell = (s) => (typeof s === "string" && /[\x80-\xff]/.test(s) ? Buffer.from(s, "latin1").toString("utf8") : s);
const asLatin1 = (u8) => Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString("latin1");
const cleanRow = (r) => {
  const o = {};
  for (const c of COLS) o[c] = r[c] === undefined || r[c] === "" ? null : r[c];
  o.id = Number(o.id); o.title = String(o.title || ""); o.main_artist = String(o.main_artist || ""); o.title_key = String(o.title_key || "");
  return o;
};

async function applyBatch(db, rows, runNo) {
  const ids = rows.map((r) => r.id);
  const stored = new Map();
  await pool(chunk(ids, 300), 4, async (g) => {
    const { data, error } = await db.from("full_catalog").select("id, row_hash").in("id", g);
    if (error) throw err("db", missing(error));
    for (const x of data || []) stored.set(x.id, x.row_hash);
  });
  const changed = rows.filter((r) => stored.get(r.id) !== r.row_hash);
  const same = rows.filter((r) => stored.get(r.id) === r.row_hash).map((r) => r.id);
  await pool(chunk(changed, 1000), 3, async (c) => {
    const { error } = await db.from("full_catalog").upsert(c.map((r) => ({ ...cleanRow(r), seen_run: runNo })).filter((o) => Number.isFinite(o.id) && o.id > 0 && o.title), { onConflict: "id" });
    if (error) throw err("db", missing(error));
  });
  await pool(chunk(same, 300), 4, async (g) => {
    const { error } = await db.from("full_catalog").update({ seen_run: runNo }).in("id", g);
    if (error) throw err("db", missing(error));
  });
  const added = changed.filter((r) => !stored.has(r.id)).length;
  return { ok: rows.length, added, updated: changed.length - added, unchanged: same.length, noIsrc: rows.filter((r) => !r.isrc).length };
}

// read from the saved offset until the time budget is spent or the file ends. Returns true when the whole file has been read.
async function readPiece(db, st, url, t0, budgetMs) {
  const left = () => budgetMs - (Date.now() - t0);
  const offset = Number(st.byte_offset) || 0;
  const res = await fetch(url, { headers: offset > 0 ? { Range: `bytes=${offset}-` } : {}, signal: AbortSignal.timeout(Math.max(8000, left())) });
  if (offset > 0 && res.status !== 206) throw err("no_range", "Kho file không cho đọc tiếp từ giữa file (không trả 206).");
  if (!res.ok || !res.body) throw err("http", `Không tải được file báo cáo (HTTP ${res.status}).`);
  const cr = /\/(\d+)\s*$/.exec(res.headers.get("content-range") || "");
  const totalBytes = cr ? Number(cr[1]) : offset + (Number(res.headers.get("content-length")) || 0);

  const rd = trackReportReader(st.header || null);
  let baseAbs = offset, lastEnd = offset, headerEnd = null, first = true, parser = null, finished = false;
  const onRow = (cells, endPos) => { rd.onRow(cells.map(fixCell)); lastEnd = baseAbs + endPos; };
  if (st.header) parser = csvStream(null, onRow, rd.wantIdxs());
  else parser = csvStream((cells, endPos) => { const keep = rd.onHeader(cells.map(fixCell)); headerEnd = baseAbs + endPos; lastEnd = headerEnd; return keep; }, onRow);

  const acc = { ok: 0, added: 0, updated: 0, unchanged: 0, noIsrc: 0 };
  let header = st.header || null;
  const flush = async () => {
    if (!header && rd.idx) header = rd.idx;
    const batch = rd.rows.splice(0);
    if (batch.length) { const r = await applyBatch(db, batch, st.run_no); for (const k of Object.keys(acc)) acc[k] += r[k]; }
    // save the progress at a row boundary: the next call starts exactly here
    await save(db, { byte_offset: lastEnd, total_bytes: totalBytes || null, header, rows_ok: (st.rows_ok || 0) + acc.ok, added: (st.added || 0) + acc.added, updated: (st.updated || 0) + acc.updated, unchanged: (st.unchanged || 0) + acc.unchanged, no_isrc: (st.no_isrc || 0) + acc.noIsrc });
  };

  const reader = res.body.getReader();
  try {
    for (;;) {
      if (left() < READ_MARGIN_MS) break;
      const { value, done } = await reader.read();
      if (done) { finished = true; break; }
      let text = asLatin1(value);
      if (first) { first = false; if (!st.header && offset === 0 && text.startsWith("\xEF\xBB\xBF")) { text = text.slice(3); baseAbs += 3; } }
      parser.push(text);
      if (rd.rows.length >= FLUSH_AT) await flush();
    }
    if (finished) parser.end();
  } finally { try { await reader.cancel(); } catch { /* already closed */ } }
  await flush();
  return { finished, rows: rd.stats, header, offset: lastEnd, totalBytes };
}

// Round 864 — "Lỗi database." with no detail came from a step with an empty error message: name the step + code so the alert says where it broke
const stepErr = (step, e) => err("db", `${missing(e)} [bước: ${step}${e?.code ? `, mã ${e.code}` : ""}${e?.details ? `, ${String(e.details).slice(0, 80)}` : ""}${e?.hint ? `, ${String(e.hint).slice(0, 80)}` : ""}]`);
async function finalize(db, st, runNo, rep) {
  const { count: stamped, error: e1 } = await db.from("full_catalog").select("id", { count: "exact", head: true }).eq("seen_run", runNo);
  if (e1) throw stepErr("đếm dòng đã đọc", e1);
  const { count: total, error: e2 } = await db.from("full_catalog").select("id", { count: "exact", head: true });
  if (e2) throw stepErr("đếm tổng danh mục", e2);
  const { data: meta } = await db.from("full_catalog_meta").select("row_count").eq("id", 1).maybeSingle();
  const expected = Number(rep?.totalRecords) || Number(st.expected) || 0, prev = Number(meta?.row_count) || 0;
  if (expected && stamped < expected * 0.97) throw err("short", `Chỉ đọc được ${stamped} track, báo cáo có ${expected} — chưa cập nhật danh mục.`);
  if (prev && stamped < prev * 0.6) throw err("short", `File nhỏ hơn nhiều so với danh mục hiện tại (${stamped} so với ${prev}) — chưa xoá gì, kiểm tra báo cáo ${REPORT_ID}.`);
  const removed = (total || 0) - (stamped || 0);
  if (removed > 0) {
    const { error } = await db.from("full_catalog").delete().or(`seen_run.is.null,seen_run.neq.${runNo}`);
    if (error) throw stepErr(`xoá ${removed} dòng không còn trong báo cáo`, error);
  }
  const { error: mErr } = await db.from("full_catalog_meta").upsert({
    id: 1, row_count: stamped, file_name: `LabelMaster report ${REPORT_ID} (tự động)`, uploaded_by: "tự động (LabelMaster)", finished_at: new Date().toISOString(),
    counts: { tracks: stamped, "with ISRC": stamped - (st.no_isrc || 0) },
  }, { onConflict: "id" });
  if (mErr) throw stepErr("ghi thông tin lần chạy", mErr);
  return { tracks: stamped, removed };
}

// Round 833 — called every ~30 min around the clock: refreshes the chosen person's LabelMaster token before it idles out (the daily run only touched it 08:00-10:50, so overnight it could lapse)
export async function keepAliveLbm(db) {
  const st = await loadState(db);
  if (!st.service_profile_id) return { status: "no_service" };
  try { await keepAlive(db, st.service_profile_id); return { status: "ok" }; }
  catch (e) {
    if (e.code === "auth_expired" || e.code === "not_connected") {
      await save(db, { last_error: e.message });
      await alertOnce(db, st, "auth", "⚠️ <b>Danh mục LBM tự động</b>: kết nối LabelMaster đã hết hạn (phát hiện lúc giữ phiên) — người đã chọn cần mở một release bất kỳ → tab URL → thẻ LabelMaster → Kết nối lại, rồi bấm “Dùng kết nối LBM của tôi”.\n<i>Lý do: " + String(e.message || "").replace(/[<>&]/g, " ").slice(0, 220) + "</i>");
    }
    return { status: "error", error: e.message };
  }
}

// ---- one call: checks the report, reads one piece, finishes when the file is complete ----
export async function runLbmCatalog(db, { force = false, budgetMs = 46000 } = {}) {
  const t0 = Date.now();
  if (!(await lock(db))) return { status: "busy" };
  let st = null;
  try {
    st = await loadState(db);
    const today = vnDay(Date.now());
    if (!force && st.stage === "done" && st.day === today) return { status: "done_today" };
    if (!force && st.stage === "error" && st.day === today) return { status: "error_today", error: st.last_error };   // a final problem (file too small …): no endless retries; "Run now" on the dev page tries again
    if (!st.service_profile_id) {
      await alertOnce(db, st, "noconn", "⚠️ <b>Danh mục LBM tự động</b>: chưa chọn kết nối LabelMaster để chạy. Vào trang Full Catalog, bấm “Dùng kết nối LBM của tôi”.");
      return { status: "error", error: "Chưa chọn kết nối LabelMaster (trang Full Catalog → Dùng kết nối LBM của tôi)." };
    }
    let info;
    try { info = await fetchReportInfo(db, st.service_profile_id); }
    catch (e) {
      if (e.code === "auth_expired" || e.code === "not_connected") {
        await save(db, { last_error: e.message });   // not a final error: it runs again by itself once the person reconnects
        await alertOnce(db, st, "auth", "⚠️ <b>Danh mục LBM tự động</b>: kết nối LabelMaster đã hết hạn — người đã chọn cần mở một release bất kỳ → tab URL → thẻ LabelMaster, dán lại link kết nối (LBM → Settings → AI apps) và bấm “Kết nối LabelMaster”; sau đó vào trang Full Catalog, bấm “Use my LabelMaster connection” rồi “Run now”.");
      }
      throw e;
    }
    const { rep, ready, url } = info;
    const completed = rep.completedDate ? new Date(rep.completedDate).toISOString() : null;
    const fresh = ready && (force || vnDay(completed) === today);
    if (!fresh) {
      const utcMin = new Date().getUTCHours() * 60 + new Date().getUTCMinutes();
      if (utcMin >= LATE_UTC_MIN) await alertOnce(db, st, "late", `⚠️ <b>Danh mục LBM tự động</b>: đến giờ vẫn chưa có báo cáo ${REPORT_ID} của hôm nay (lần xong gần nhất: ${completed ? completed.replace("T", " ").slice(0, 16) + " UTC" : "chưa có"}). Kworb 11:00 sẽ dùng danh mục hôm qua — kiểm tra báo cáo trên LabelMaster hoặc tải CSV tay ở trang Full Catalog.`);
      return { status: "waiting", completed, state: rep.state };
    }

    const sameRun = st.stage === "reading" && st.completed_date && new Date(st.completed_date).getTime() === new Date(completed).getTime() && st.run_no;
    if (!sameRun) {
      st = { ...st, stage: "reading", day: today, report_id: REPORT_ID, completed_date: completed, run_no: Date.now(), byte_offset: 0, total_bytes: null, header: null, expected: Number(rep.totalRecords) || null, rows_ok: 0, added: 0, updated: 0, unchanged: 0, no_isrc: 0, attempts: 0, last_error: null, started_at: new Date().toISOString(), finished_at: null };
      await save(db, { stage: "reading", day: today, report_id: REPORT_ID, completed_date: completed, run_no: st.run_no, byte_offset: 0, total_bytes: null, header: null, expected: st.expected, rows_ok: 0, added: 0, updated: 0, unchanged: 0, no_isrc: 0, attempts: 0, last_error: null, started_at: st.started_at, finished_at: null });
    }
    let piece;
    try { piece = await readPiece(db, st, url, t0, budgetMs); }
    catch (e) {
      const attempts = (st.attempts || 0) + 1;
      await save(db, { attempts, last_error: e.message });
      if (attempts >= 3) await alertOnce(db, st, "fail", `⚠️ <b>Danh mục LBM tự động</b> lỗi ${attempts} lần liên tiếp: ${String(e.message).slice(0, 200)}. Có thể tải CSV tay ở trang Full Catalog.`);
      throw e;
    }
    if (!piece.finished) { await save(db, { attempts: 0, last_error: null }); return { status: "reading", offset: piece.offset, total: piece.totalBytes }; }
    let res;
    try { res = await finalize(db, st, st.run_no, rep); }
    catch (e) {
      await save(db, { stage: "error", last_error: e.message });
      await alertOnce(db, st, "final", `⚠️ <b>Danh mục LBM tự động</b>: ${String(e.message).slice(0, 300)}`);
      throw e;
    }
    await save(db, { stage: "done", finished_at: new Date().toISOString(), last_error: null, attempts: 0 });
    return { status: "done", ...res };
  } finally { await unlock(db); }
}

// no-write check for the dev page: can this server reach the report, its download link, and read the first bytes (Range)?
export async function testLbmCatalog(db, profileId) {
  const info = await fetchReportInfo(db, profileId);
  const out = { report: { id: REPORT_ID, state: info.rep.state, completedDate: info.rep.completedDate || null, totalRecords: info.rep.totalRecords || null, enabledSchedule: !!info.rep.enabledSchedule }, ready: info.ready };
  if (!info.url) return out;
  out.host = new URL(info.url).hostname;
  const r = await fetch(info.url, { headers: { Range: "bytes=0-262143" }, signal: AbortSignal.timeout(20000) });
  out.http = { status: r.status, acceptRanges: r.headers.get("accept-ranges"), contentRange: r.headers.get("content-range") };
  if (r.ok) {
    const buf = new Uint8Array(await r.arrayBuffer());
    let text = asLatin1(buf);
    if (text.startsWith("\xEF\xBB\xBF")) text = text.slice(3);
    const rd = trackReportReader();
    let rows = 0;
    const p = csvStream((cells) => rd.onHeader(cells.map(fixCell)), (cells) => { if (rows < 5) rd.onRow(cells.map(fixCell)); rows++; });
    p.push(text);
    out.header = "ok";
    out.sample = rd.rows.slice(0, 3).map((x) => ({ id: x.id, title: x.title, artist: x.main_artist, upc: x.upc, isrc: x.isrc }));
  }
  return out;
}
