import { rightsRejectedSplit, infoRejectedSplit } from "../../lib/rejectArchive.js";
let p = 0, f = 0; const ok = (c, m) => { if (c) p++; else { f++; console.log("FAIL", m); } };
const day = (n) => new Date(Date.now() - n * 86400000).toISOString();
const T = {
  rights_declarations: [
    { id: "A", status: "rejected", confirmed_at: day(40), created_at: day(50) },
    { id: "B", status: "rejected", confirmed_at: day(40), created_at: day(50) },
    { id: "C", status: "rejected", confirmed_at: day(5), created_at: day(9) },
    { id: "D", status: "rejected", confirmed_at: null, created_at: day(60) },
    { id: "X", status: "pending", confirmed_at: null, created_at: day(80) },
  ],
  rights_declaration_log: [{ declaration_id: "B", created_at: day(5) }, { declaration_id: "A", created_at: day(41) }],
  release_info_forms: [
    { id: "E", status: "rejected", confirmed_at: day(40), updated_at: day(40), created_at: day(45) },
    { id: "F", status: "rejected", confirmed_at: day(40), updated_at: day(2), created_at: day(45) },
    { id: "G", status: "rejected", confirmed_at: day(3), updated_at: day(3), created_at: day(4) },
  ],
};
const db = { from(t) {
  let rows = T[t] || [], filters = [];
  const q = { select() { return q; }, eq(c, v) { filters.push((r) => r[c] === v); return q; }, in(c, a) { filters.push((r) => a.includes(r[c])); return q; }, gte(c, v) { filters.push((r) => Date.parse(r[c]) >= Date.parse(v)); return q; }, limit() { return Promise.resolve({ data: rows.filter((r) => filters.every((x) => x(r))), error: null }); } };
  return q;
} };
const a = await rightsRejectedSplit(db);
ok(a.archived.sort().join() === "A,D", "rights archived " + a.archived);
ok(a.active.sort().join() === "B,C", "rights active " + a.active);
const b = await infoRejectedSplit(db);
ok(b.archived.join() === "E" && b.active.sort().join() === "F,G", "info " + JSON.stringify(b));
console.log(p + " pass, " + f + " fail");
