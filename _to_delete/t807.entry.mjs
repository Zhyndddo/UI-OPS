import http from "node:http";
import { runLbmCatalog, testLbmCatalog, loadState } from "./t807lib/lbmCatalogIngest.js";
import { trackReportReader, csvStream } from "./t807lib/csvParse.js";

// ---- fake CSV: BOM, CRLF, quotes, commas + line breaks inside quotes, Vietnamese, long junk column ----
const N = 6000;
const head = ["Id","Order","Title","TitleVersion","UpcCode","IsrcCode","ProductTitle","ProductTitleVersion","ProductReleaseDate","Label","Download Link","MainArtist","FeaturedArtist"];
const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
function makeCsv(n, mut = {}) {
  const lines = [head.join(",")];
  for (let i = 1; i <= n; i++) {
    const t = mut[i]?.title ?? (i % 7 === 0 ? `Bài "hát" số ${i}, có phẩy\nxuống dòng` : `Đêm Mưa Ướt Lạnh ${i}`);
    lines.push([i, 1, q(t), "", `0${1000000000 + i}`, `VNX${String(i).padStart(9, "0")}`, q(`Sản phẩm ${i}`), "", "2026-11-30T00:00:00Z", "VIEENT", "https://x.example/" + "a".repeat(300), q(`Nghệ sĩ ${i % 50}`), ""].join(","));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}
let csv = Buffer.from(makeCsv(N), "utf8");
const server = http.createServer((req, res) => {
  const r = /bytes=(\d+)-/.exec(req.headers.range || "");
  const body = r ? csv.subarray(Number(r[1])) : csv;
  if (r) res.writeHead(206, { "Content-Range": `bytes ${Number(r[1])}-${csv.length - 1}/${csv.length}`, "Accept-Ranges": "bytes" }); else res.writeHead(200, { "Content-Length": csv.length });
  let i = 0;   // slow, in 64 KB pieces, so a call with a tiny time budget really stops in the middle of the file
  const tick = () => { if (i >= body.length) return res.end(); res.write(body.subarray(i, i + 65536)); i += 65536; setTimeout(tick, 4); };
  tick();
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const realFetch = globalThis.fetch;
globalThis.fetch = (u, o) => String(u).includes("amazonaws.com") ? realFetch(`http://127.0.0.1:${port}/f.csv`, o) : realFetch(u, o);

// ---- tiny fake supabase ----
const DEF = { lbm_catalog_run: { stage: "idle", byte_offset: 0, rows_ok: 0, added: 0, updated: 0, unchanged: 0, no_isrc: 0, attempts: 0 } };
const tables = { full_catalog: new Map(), lbm_catalog_run: new Map(), full_catalog_meta: new Map(), profiles: new Map([["p1", { id: "p1", email: "An.Thien@vieent.vn" }]]), tg_links: new Map([["p1", { id: "p1", profile_id: "p1", dm_chat_id: 555 }]]) };
let calls = 0;
const match = (row, f) => f.every((x) => x(row));
function orFilter(str) { const parts = str.split(","); return (row) => parts.some((p) => { const [c, op, ...v] = p.split("."); const val = v.join("."); if (op === "is") return row[c] == null; if (op === "neq") return row[c] != null && String(row[c]) !== val; if (op === "lt") return row[c] != null && String(row[c]) < val; return false; }); }
class Q {
  constructor(t) { this.t = t; this.op = "select"; this.f = []; this.o = {}; }
  select(c, o) { if (this.op === "select") { this.cols = c; this.o = o || {}; } else this.ret = true; return this; }
  upsert(rows, o) { this.op = "upsert"; this.rows = Array.isArray(rows) ? rows : [rows]; this.uo = o || {}; return this; }
  update(p) { this.op = "update"; this.p = p; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c, v) { this.f.push((r) => r[c] === v || String(r[c]) === String(v)); return this; }
  ilike(c, v) { this.f.push((r) => String(r[c]).toLowerCase() === String(v).toLowerCase()); return this; }
  in(c, a) { this.f.push((r) => a.includes(r[c])); return this; }
  or(s) { this.f.push(orFilter(s)); return this; }
  maybeSingle() { this.single = true; return this; }
  then(res, rej) { return Promise.resolve().then(() => this.run()).then(res, rej); }
  run() {
    calls++;
    const T = tables[this.t];
    if (this.op === "upsert") {
      for (const r of this.rows) { const k = r.id; if (T.has(k)) { if (!this.uo.ignoreDuplicates) T.set(k, { ...T.get(k), ...r }); } else T.set(k, { ...(DEF[this.t] || {}), ...r }); }
      return { data: null, error: null };
    }
    const hit = [...T.values()].filter((r) => match(r, this.f));
    if (this.op === "update") { for (const r of hit) Object.assign(r, this.p); return { data: this.ret ? hit.map((r) => ({ id: r.id })) : null, error: null }; }
    if (this.op === "delete") { for (const r of hit) T.delete(r.id); return { data: null, error: null }; }
    if (this.o.head) return { count: hit.length, error: null };
    const out = hit.map((r) => { if (!this.cols || this.cols === "*") return { ...r }; const o = {}; for (const c of this.cols.split(",").map((x) => x.trim())) o[c] = r[c]; return o; });
    return this.single ? { data: out[0] || null, error: null } : { data: out, error: null };
  }
}
const db = { from: (t) => new Q(t) };

// ---- mocked LBM (via the module alias) ----
globalThis.__lbm = { report: { id: 497, state: "Completed", completedDate: new Date().toISOString(), totalRecords: N, enabledSchedule: true }, alerts: [] };

const out = [];
const ok = (name, cond, extra = "") => { out.push(`${cond ? "PASS" : "FAIL"}  ${name} ${extra}`); if (!cond) process.exitCode = 1; };

// no service profile -> alert, no crash
let r = await runLbmCatalog(db);
ok("no connection chosen is reported", r.status === "error" && globalThis.__lbm.alerts.length === 1 && globalThis.__lbm.alerts[0][0] === 555, JSON.stringify(r));
tables.lbm_catalog_run.get(1).service_profile_id = "p1";
tables.lbm_catalog_run.get(1).alerted_key = null;

// 1) first run with a tiny budget -> several pieces, then done
let rounds = 0, last;
for (; rounds < 60; rounds++) {
  last = await runLbmCatalog(db, { force: true, budgetMs: 14000 + 90 });   // margin 14 s -> reads ~90 ms per call
  if (last.status !== "reading") break;
}
ok("run finished", last.status === "done", `after ${rounds + 1} calls ${JSON.stringify(last)}`);
ok("multi-piece resume really happened", rounds >= 2, `rounds=${rounds + 1}`);
ok("all rows stored", tables.full_catalog.size === N, `size=${tables.full_catalog.size}`);
const row7 = tables.full_catalog.get(7);
ok("quoted comma + line break kept", row7.title.includes("\n") && row7.title.includes("phẩy"), JSON.stringify(row7.title));
ok("utf-8 intact", tables.full_catalog.get(1).title === "Đêm Mưa Ướt Lạnh 1" && tables.full_catalog.get(2).main_artist === "Nghệ sĩ 2", tables.full_catalog.get(2).main_artist);
ok("meta stamped", tables.full_catalog_meta.get(1)?.row_count === N, JSON.stringify(tables.full_catalog_meta.get(1)));
let st = await loadState(db);
ok("state done + counts", st.stage === "done" && st.rows_ok === N && st.added === N, `${st.stage} ok=${st.rows_ok} added=${st.added}`);

// 2) done today -> skip
r = await runLbmCatalog(db);
ok("done today is skipped", r.status === "done_today");

// 3) next day: 3 titles changed, 5 rows removed, 4 added -> only differences written, stale removed
csv = Buffer.from(makeCsv(N + 4, { 10: { title: "Tên mới 10" }, 20: { title: "Tên mới 20" }, 30: { title: "Tên mới 30" } }), "utf8");
// drop rows 100..104 from the file
{ const lines = csv.toString("utf8").split("\r\n"); const keep = lines.filter((l) => !/^10[0-4],/.test(l)); csv = Buffer.from(keep.join("\r\n"), "utf8"); }
globalThis.__lbm.report = { ...globalThis.__lbm.report, completedDate: new Date(Date.now() + 1000).toISOString(), totalRecords: N + 4 - 5 };
tables.lbm_catalog_run.get(1).stage = "done"; tables.lbm_catalog_run.get(1).day = "1999-01-01";
for (let i = 0; i < 60; i++) { last = await runLbmCatalog(db, { force: true, budgetMs: 14000 + 90 }); if (last.status !== "reading") break; }
st = await loadState(db);
ok("second day done", last.status === "done", JSON.stringify(last));
ok("new/changed/unchanged counted", st.added === 4 && st.updated === 3 + 0 && st.unchanged === N - 5 - 3, `added=${st.added} updated=${st.updated} unchanged=${st.unchanged}`);
ok("rows that left the report removed", !tables.full_catalog.has(100) && !tables.full_catalog.has(104) && tables.full_catalog.has(105) && last.removed === 5, `removed=${last.removed}`);
ok("changed title written", tables.full_catalog.get(10).title === "Tên mới 10");
ok("catalog size", tables.full_catalog.size === N + 4 - 5, `size=${tables.full_catalog.size}`);

// 4) report older than today -> waiting (no force)
globalThis.__lbm.report = { ...globalThis.__lbm.report, completedDate: new Date(Date.now() - 2 * 86400000).toISOString() };
tables.lbm_catalog_run.get(1).day = "1999-01-01";
r = await runLbmCatalog(db);
ok("yesterday's report waits", r.status === "waiting", JSON.stringify(r));

// 5) too-small file -> refuses, nothing deleted
globalThis.__lbm.report = { ...globalThis.__lbm.report, completedDate: new Date(Date.now() + 5000).toISOString(), totalRecords: 100 };
csv = Buffer.from(makeCsv(100), "utf8");
const before = tables.full_catalog.size;
let threw = ""; try { for (let i = 0; i < 20; i++) { const x = await runLbmCatalog(db, { force: true, budgetMs: 40000 }); if (x.status !== "reading") break; } } catch (e) { threw = e.message; }
ok("tiny file refused, catalog untouched", /nhỏ hơn nhiều|Chỉ đọc/.test(threw) && tables.full_catalog.size >= before, threw);
ok("final error is not retried by cron", (await runLbmCatalog(db)).status === "error_today");

// 6) test helper
globalThis.__lbm.report = { ...globalThis.__lbm.report, totalRecords: N };
csv = Buffer.from(makeCsv(N), "utf8");
const t = await testLbmCatalog(db, "p1");
ok("test helper reads header + sample", t.header === "ok" && t.sample?.length === 3 && t.http.status === 206, JSON.stringify(t.http) + " " + JSON.stringify(t.sample?.[0]));
console.log(out.join("\n"));
server.close();
