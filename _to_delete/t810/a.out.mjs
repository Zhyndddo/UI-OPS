// lib/rejectArchive.js
var ARCHIVE_DAYS = 30;
var cutoffMs = () => Date.now() - ARCHIVE_DAYS * 864e5;
var ms = (s) => {
  const t = s ? Date.parse(s) : NaN;
  return Number.isFinite(t) ? t : 0;
};
var chunks = (a2, n) => {
  const o = [];
  for (let i = 0; i < a2.length; i += n) o.push(a2.slice(i, i + n));
  return o;
};
async function rightsRejectedSplit(db2) {
  const { data } = await db2.from("rights_declarations").select("id, confirmed_at, created_at").eq("status", "rejected").limit(5e3);
  const rows = data || [], cut = cutoffMs();
  const old = rows.filter((r) => Math.max(ms(r.confirmed_at), ms(r.created_at)) < cut);
  const recent = /* @__PURE__ */ new Set();
  for (const c of chunks(old.map((r) => r.id), 120)) {
    const { data: lg } = await db2.from("rights_declaration_log").select("declaration_id").in("declaration_id", c).gte("created_at", new Date(cut).toISOString()).limit(3e3);
    (lg || []).forEach((l) => recent.add(l.declaration_id));
  }
  const archived = new Set(old.filter((r) => !recent.has(r.id)).map((r) => r.id));
  return { archived: [...archived], active: rows.filter((r) => !archived.has(r.id)).map((r) => r.id) };
}
async function infoRejectedSplit(db2) {
  const { data } = await db2.from("release_info_forms").select("id, confirmed_at, updated_at, created_at").eq("status", "rejected").limit(5e3);
  const rows = data || [], cut = cutoffMs();
  const archived = new Set(rows.filter((r) => Math.max(ms(r.confirmed_at), ms(r.updated_at), ms(r.created_at)) < cut).map((r) => r.id));
  return { archived: [...archived], active: rows.filter((r) => !archived.has(r.id)).map((r) => r.id) };
}

// _to_delete/t810/a.mjs
var p = 0;
var f = 0;
var ok = (c, m) => {
  if (c) p++;
  else {
    f++;
    console.log("FAIL", m);
  }
};
var day = (n) => new Date(Date.now() - n * 864e5).toISOString();
var T = {
  rights_declarations: [
    { id: "A", status: "rejected", confirmed_at: day(40), created_at: day(50) },
    { id: "B", status: "rejected", confirmed_at: day(40), created_at: day(50) },
    { id: "C", status: "rejected", confirmed_at: day(5), created_at: day(9) },
    { id: "D", status: "rejected", confirmed_at: null, created_at: day(60) },
    { id: "X", status: "pending", confirmed_at: null, created_at: day(80) }
  ],
  rights_declaration_log: [{ declaration_id: "B", created_at: day(5) }, { declaration_id: "A", created_at: day(41) }],
  release_info_forms: [
    { id: "E", status: "rejected", confirmed_at: day(40), updated_at: day(40), created_at: day(45) },
    { id: "F", status: "rejected", confirmed_at: day(40), updated_at: day(2), created_at: day(45) },
    { id: "G", status: "rejected", confirmed_at: day(3), updated_at: day(3), created_at: day(4) }
  ]
};
var db = { from(t) {
  let rows = T[t] || [], filters = [];
  const q = { select() {
    return q;
  }, eq(c, v) {
    filters.push((r) => r[c] === v);
    return q;
  }, in(c, a2) {
    filters.push((r) => a2.includes(r[c]));
    return q;
  }, gte(c, v) {
    filters.push((r) => Date.parse(r[c]) >= Date.parse(v));
    return q;
  }, limit() {
    return Promise.resolve({ data: rows.filter((r) => filters.every((x) => x(r))), error: null });
  } };
  return q;
} };
var a = await rightsRejectedSplit(db);
ok(a.archived.sort().join() === "A,D", "rights archived " + a.archived);
ok(a.active.sort().join() === "B,C", "rights active " + a.active);
var b = await infoRejectedSplit(db);
ok(b.archived.join() === "E" && b.active.sort().join() === "F,G", "info " + JSON.stringify(b));
console.log(p + " pass, " + f + " fail");
