import { holdState, opAllowed, applyHold, buildHoldNotice, countTickets } from "../../lib/releaseHold.js";
let ok = 0, bad = 0; const T = (n, c) => { c ? ok++ : (bad++, console.log("FAIL", n)); };
// fake db: tickets with data.releaseId = DID or id, some already deleted by hand, some hidden by an earlier hold
const mk = () => {
  const tickets = [
    { id: "t1", data: { releaseId: "DID-1" }, deleted_at: null, deleted_by: null, status: "REQUESTED" },
    { id: "t2", data: { releaseId: "rel-1" }, deleted_at: null, deleted_by: null, status: "COMPLETE" },
    { id: "t3", data: { releaseId: "DID-1" }, deleted_at: "2026-01-01", deleted_by: "someone", status: "REQUESTED" },   // deleted by hand: must stay deleted
    { id: "t4", data: { releaseId: "DID-2" }, deleted_at: null, deleted_by: null, status: "REQUESTED" },               // another product
    { id: "t5", data: { releaseId: "DID-1" }, deleted_at: "2026-02-01", deleted_by: "hold:rel-1", status: "REQUESTED" }, // hidden by a previous hold
  ];
  const rel = { id: "rel-1", did: "DID-1", title: "Song <A>", main_artist: "Art & B", release_date: "2026-12-26", release_time: "19:30:00", cancelled_at: null, hold_status: null };
  const audit = []; const relUpd = [];
  const db = { tickets, rel, audit, relUpd, from(t) {
    const st = { t, filters: [], op: "select", payload: null, ids: null };
    const run = () => {
      if (t === "tickets" && st.op === "select") {
        let rows = tickets.filter((r) => st.filters.every(([k, v, kind]) => kind === "eq" ? (k === "data->>releaseId" ? r.data.releaseId === v : r[k] === v) : r[k] == null));
        return { data: rows.map((r) => ({ id: r.id })), error: null };
      }
      if (t === "tickets" && st.op === "update") { for (const r of tickets) if (st.ids.includes(r.id)) Object.assign(r, st.payload); return { error: null }; }
      if (t === "releases" && st.op === "update") { relUpd.push(st.payload); Object.assign(rel, st.payload); return { error: null }; }
      if (t === "audit_log") { audit.push(st.payload); return { error: null }; }
      return { error: null };
    };
    const q = { select() { return q; }, eq(k, v) { st.filters.push([k, v, "eq"]); return q; }, is(k) { st.filters.push([k, null, "is"]); return q; }, limit() { return q; },
      update(p) { st.op = "update"; st.payload = p; return q; }, in(k, ids) { st.ids = ids; return q; }, insert(p) { st.op = "insert"; st.payload = p; return q; },
      then(res, rej) { try { res(run()); } catch (e) { rej && rej(e); } } };
    return q;
  } };
  return db;
};
T("state none", holdState({}) === null && holdState({ hold_status: null, cancelled_at: null }) === null);
T("state old cancel", holdState({ cancelled_at: "x" }) === "canceled");
T("state pending", holdState({ hold_status: "pending", cancelled_at: "x" }) === "pending");
T("transitions", opAllowed(null, "pending") && opAllowed(null, "canceled") && !opAllowed(null, "reopen") && opAllowed("pending", "canceled") && !opAllowed("pending", "pending") && opAllowed("pending", "reopen") && !opAllowed("canceled", "canceled") && !opAllowed("canceled", "pending") && opAllowed("canceled", "reopen") && !opAllowed(null, "bogus"));
{
  const db = mk();
  const c = await countTickets(db, db.rel);
  T("count open/hidden", c.open === 2 && c.hidden === 1);
  const r = await applyHold(db, db.rel, "pending", "Nghệ sĩ dời lịch", { id: "p1" });
  T("pending ok", r.ok && r.moved === 2 && !r.warning);
  T("release patched", db.rel.hold_status === "pending" && !!db.rel.cancelled_at && db.rel.cancel_reason === "[PENDING] Nghệ sĩ dời lịch" && db.rel.cancelled_by === "p1");
  const byId = Object.fromEntries(db.tickets.map((t) => [t.id, t]));
  T("t1 t2 hidden with marker", byId.t1.deleted_at && byId.t1.deleted_by === "hold:rel-1" && byId.t2.deleted_by === "hold:rel-1");
  T("status kept", byId.t1.status === "REQUESTED" && byId.t2.status === "COMPLETE");
  T("hand-deleted untouched", byId.t3.deleted_by === "someone" && byId.t3.deleted_at === "2026-01-01");
  T("other product untouched", byId.t4.deleted_at === null);
  T("audit pending", db.audit.length === 1 && db.audit[0].action === "hold_pending" && db.audit[0].before_val === "active");
  const r2 = await applyHold(db, db.rel, "canceled", "Hủy hợp đồng", { id: "p2" });
  T("pending -> canceled", r2.ok && r2.moved === 0 && db.rel.hold_status === "canceled" && db.rel.cancel_reason === "Hủy hợp đồng");
  const r3 = await applyHold(db, db.rel, "reopen", "", { id: "p3" });
  T("reopen restores exactly the held ones", r3.ok && r3.moved === 3 && db.rel.hold_status === null && db.rel.cancelled_at === null && db.rel.cancel_reason === null);
  const b2 = Object.fromEntries(db.tickets.map((t) => [t.id, t]));
  T("t1 t2 t5 back, t3 still deleted", b2.t1.deleted_at === null && b2.t2.deleted_at === null && b2.t5.deleted_at === null && b2.t3.deleted_by === "someone");
  T("audit restore", db.audit.at(-1).action === "restore" && db.audit.at(-1).after_val === "active");
}
{
  const db = mk();
  db.from = ((orig) => (t) => { const q = orig(t); if (t === "releases") { const u = q.update; q.update = (p) => { const x = u(p); x.then = (res) => res({ error: { message: "column hold_status does not exist" } }); return x; }; } return q; })(db.from);
  const r = await applyHold(db, db.rel, "pending", "lý do dài", { id: "p1" });
  T("missing column → clear message, tickets untouched", !r.ok && /add-round817/.test(r.error) && db.tickets.every((t) => t.deleted_by !== "hold:rel-1" || t.id === "t5"));
}
const n1 = buildHoldNotice({ id: "rel-1", did: "DID-1", title: "Song <A>", main_artist: "Art & B", release_date: "2026-12-26", release_time: "19:30:00" }, "pending", "lý do <x>", "Leader", 2);
T("notice pending", n1.includes("TẠM DỪNG") && n1.includes("Song &lt;A&gt;") && n1.includes("Art &amp; B") && n1.includes("Lý do: lý do &lt;x&gt;") && n1.includes("Leader") && n1.includes("2 ticket") && n1.includes("/releases/rel-1"));
const n2 = buildHoldNotice({ id: "r", title: "T", main_artist: "" }, "canceled", "x lý do", "L", 0);
T("notice canceled", n2.includes("ĐÃ HỦY") && !n2.includes("ticket đang mở"));
const n3 = buildHoldNotice({ id: "r", title: "T", main_artist: "A" }, "reopen", "", "L", 3);
T("notice reopen", n3.includes("MỞ LẠI") && n3.includes("3 ticket được đưa trở lại") && !n3.includes("Lý do"));
console.log(ok, "pass", bad, "fail");
