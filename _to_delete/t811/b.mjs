import { altEmailsFor, altEmailList, ALT_EMAIL_RE } from "../../lib/rightsAltEmail.js";
const rows = [
  { declaration_id: "d1", action: "alt_email_added", reason: "Mất email cũ", detail: { email: "A@x.com" }, actor: "ar1", created_at: "t1" },
  { declaration_id: "d1", action: "alt_email_added", reason: "Hội viên", detail: { email: "b@x.com" }, actor: "ar1", created_at: "t2" },
  { declaration_id: "d1", action: "alt_email_removed", reason: "gỡ", detail: { email: "a@X.com" }, actor: "ar2", created_at: "t3" },
  { declaration_id: "d2", action: "alt_email_added", reason: "x", detail: { email: "c@x.com" }, actor: "ar1", created_at: "t1" },
  { declaration_id: "d3", action: "alt_email_added", reason: "x", detail: {}, actor: "ar1", created_at: "t1" },
];
const q = (ids) => { const b = { in: () => b, order: () => b, then: (f) => f({ data: rows.filter((r) => ids ? true : true) }) }; return b; };
const db = { from: () => ({ select: () => ({ in: () => ({ in: () => ({ order: () => ({ limit: async () => ({ data: rows }) }) }) }) }) }) };
const m = await altEmailsFor(db, ["d1", "d2", "d3"]);
const ok = (c, s) => console.log(c ? "PASS" : "FAIL", s);
ok(m.get("d1").length === 1 && m.get("d1")[0].email === "b@x.com", "d1: add a, add b, remove a (case-insens) -> only b");
ok(m.get("d2")[0].email === "c@x.com" && m.get("d2")[0].reason === "x", "d2 kept with reason");
ok(!m.has("d3"), "row with no email ignored");
ok((await altEmailList(db, "d9")).length === 0, "unknown id -> empty");
ok(ALT_EMAIL_RE.test("a@b.co") && !ALT_EMAIL_RE.test("a b@c.com") && !ALT_EMAIL_RE.test("abc"), "email regex");
