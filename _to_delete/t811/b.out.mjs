// lib/rightsAltEmail.js
var ALT_EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
var ALT_ACTIONS = ["alt_email_added", "alt_email_removed"];
async function altEmailsFor(db2, ids) {
  const out = /* @__PURE__ */ new Map(), list = [...new Set((ids || []).filter(Boolean))];
  for (let i = 0; i < list.length; i += 120) {
    const { data } = await db2.from("rights_declaration_log").select("declaration_id, action, reason, detail, actor, created_at").in("declaration_id", list.slice(i, i + 120)).in("action", ALT_ACTIONS).order("created_at", { ascending: true }).limit(3e3);
    for (const r of data || []) {
      const email = String(r.detail?.email || "").trim().toLowerCase();
      if (!email) continue;
      const cur = new Map((out.get(r.declaration_id) || []).map((x) => [x.email, x]));
      if (r.action === "alt_email_added") cur.set(email, { email, reason: r.reason || "", at: r.created_at, by: r.actor || "" });
      else cur.delete(email);
      out.set(r.declaration_id, [...cur.values()]);
    }
  }
  return out;
}
async function altEmailList(db2, id) {
  return (await altEmailsFor(db2, [id])).get(id) || [];
}

// _to_delete/t811/b.mjs
var rows = [
  { declaration_id: "d1", action: "alt_email_added", reason: "M\u1EA5t email c\u0169", detail: { email: "A@x.com" }, actor: "ar1", created_at: "t1" },
  { declaration_id: "d1", action: "alt_email_added", reason: "H\u1ED9i vi\xEAn", detail: { email: "b@x.com" }, actor: "ar1", created_at: "t2" },
  { declaration_id: "d1", action: "alt_email_removed", reason: "g\u1EE1", detail: { email: "a@X.com" }, actor: "ar2", created_at: "t3" },
  { declaration_id: "d2", action: "alt_email_added", reason: "x", detail: { email: "c@x.com" }, actor: "ar1", created_at: "t1" },
  { declaration_id: "d3", action: "alt_email_added", reason: "x", detail: {}, actor: "ar1", created_at: "t1" }
];
var db = { from: () => ({ select: () => ({ in: () => ({ in: () => ({ order: () => ({ limit: async () => ({ data: rows }) }) }) }) }) }) };
var m = await altEmailsFor(db, ["d1", "d2", "d3"]);
var ok = (c, s) => console.log(c ? "PASS" : "FAIL", s);
ok(m.get("d1").length === 1 && m.get("d1")[0].email === "b@x.com", "d1: add a, add b, remove a (case-insens) -> only b");
ok(m.get("d2")[0].email === "c@x.com" && m.get("d2")[0].reason === "x", "d2 kept with reason");
ok(!m.has("d3"), "row with no email ignored");
ok((await altEmailList(db, "d9")).length === 0, "unknown id -> empty");
ok(ALT_EMAIL_RE.test("a@b.co") && !ALT_EMAIL_RE.test("a b@c.com") && !ALT_EMAIL_RE.test("abc"), "email regex");
