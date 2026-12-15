import { withLbm } from "./lbmService.mjs";
let store, fails = 0;
const mkdb = () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: store }) }) }), update: (u) => ({ eq: async () => { store = { ...store, ...u }; return {}; } }) }) });
const conn = (exp, rt = "r1") => ({ profile_id: "p", connected_at: "x", mcp_url_enc: JSON.stringify({ url: "u" }), client_enc: JSON.stringify({ meta: {}, client: {} }), tokens_enc: JSON.stringify({ access_token: "A-" + exp, refresh_token: rt, expires_at: exp }) });
const run = async (name, setup, expect) => {
  setup();
  let out; try { out = await withLbm(mkdb(), "p", async (t) => t); } catch (e) { out = "ERR:" + e.code; }
  const ok = expect === null ? String(out).startsWith("A-") : out === expect; if (!ok) fails++; console.log(ok ? "PASS" : "FAIL", name, "->", out);
};
await run("valid token, no refresh", () => { store = conn(Date.now() + 3600e3); globalThis.__refresh = async () => { throw new Error("must not run"); }; }, null);

await run("expired + refresh ok", () => { store = conn(Date.now() - 1000); globalThis.__refresh = async () => ({ access_token: "A-new", refresh_token: "r2", expires_at: Date.now() + 3600e3 }); }, "A-new");
await run("refresh refused (invalid_grant) but another call saved fresh tokens", () => { store = conn(Date.now() - 1000); globalThis.__refresh = async () => { setTimeout(() => { store = conn(Date.now() + 3600e3, "r9"); }, 1800); throw Object.assign(new Error("x"), { code: "auth_expired" }); }; }, null);
await run("refresh refused for real", () => { store = conn(Date.now() - 1000); globalThis.__refresh = async () => { throw Object.assign(new Error("x"), { code: "auth_expired" }); }; }, "ERR:auth_expired");
await run("network error is NOT expired", () => { store = conn(Date.now() - 1000); globalThis.__refresh = async () => { throw new TypeError("fetch failed"); }; }, "ERR:lbm_unreachable");
await run("no refresh token", () => { store = conn(Date.now() - 1000, null); globalThis.__refresh = async () => ({}); }, "ERR:auth_expired");
console.log(fails ? "FAILED " + fails : "ALL PASS");
