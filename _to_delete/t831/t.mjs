import { logLbm, canWriteLbm } from "./lbmLog.mjs";
const store = new Map();
const fake = { from: () => ({
  select: () => ({ eq: (_c, k) => ({ maybeSingle: async () => ({ data: store.get(k) || null }) }) }),
  upsert: async (row) => { store.set(row.key, row); return {}; },
}) };
const A = "11111111-1111-4111-8111-111111111111", R = "22222222-2222-4222-8222-222222222222";
await logLbm(fake, { actor: A, releaseId: R, productId: 27636, action: "create", ok: true });
await logLbm(fake, { actor: A, releaseId: R, productId: 27636, action: "create", ok: false });
await logLbm(fake, { actor: A, releaseId: R, action: "link", ok: true });
await logLbm(fake, { actor: null, releaseId: null, action: "catalog", ok: true });
await logLbm(null, { actor: A, action: "x" });   // must not throw
await logLbm({ from: () => { throw new Error("boom"); } }, { actor: A, action: "x" });   // must not throw
const rows = [...store.values()];
const a = rows.find((r) => r.actor === A), sys = rows.find((r) => !r.actor);
const ok = [
  rows.length === 2,
  a.entries.create.n === 2 && a.entries.create.ok === 1 && a.entries.create.fail === 1,
  a.entries.link.n === 1 && a.lbm_product_id === 27636 && a.via === "oauth",
  sys.via === "system" && sys.entries.catalog.n === 1,
  canWriteLbm({ role: "admin" }) && canWriteLbm({ segment: "AR" }) && !canWriteLbm({ role: "member", segment: "OPS" }) && !canWriteLbm(null),
];
console.log(ok.map((x) => (x ? "ok" : "FAIL")).join(" "), ok.every(Boolean) ? "-> all passed" : "-> FAILED");
