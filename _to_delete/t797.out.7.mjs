// _to_delete/t797.mjs
import http from "node:http";

// lib/lbmMcp.js
import crypto from "node:crypto";
var LBM_HOST = "dsp-api.labelmaster.app";
var LBM_WEB = "https://vieent.labelmaster.app";
var PROTO = "2025-06-18";
var b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var err = (code, message, extra) => Object.assign(new Error(message), { code, ...extra || {} });
function checkMcpUrl(raw) {
  let u;
  try {
    u = new URL(String(raw || "").trim());
  } catch {
    throw err("bad_url", "Link k\u1EBFt n\u1ED1i kh\xF4ng h\u1EE3p l\u1EC7.");
  }
  if (u.protocol !== "https:" || u.hostname !== LBM_HOST || !/^\/mcp\/[A-Za-z0-9_-]{16,}\/?$/.test(u.pathname)) throw err("bad_url", "\u0110\xE2y kh\xF4ng ph\u1EA3i link k\u1EBFt n\u1ED1i LabelMaster (d\u1EA1ng https://dsp-api.labelmaster.app/mcp/\u2026).");
  return u.origin + u.pathname.replace(/\/$/, "");
}
async function getJson(url2) {
  try {
    const r = await fetch(url2, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15e3) });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}
async function discover(mcpUrl) {
  const u = new URL(mcpUrl);
  let prm = null;
  try {
    const r = await fetch(mcpUrl, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: PROTO, capabilities: {}, clientInfo: { name: "vieent-internal", version: "1" } } }), signal: AbortSignal.timeout(15e3) });
    const h = r.headers.get("www-authenticate") || "";
    const m = /resource_metadata="([^"]+)"/i.exec(h);
    if (m) prm = await getJson(m[1]);
  } catch {
  }
  prm = prm || await getJson(`${u.origin}/.well-known/oauth-protected-resource${u.pathname}`) || await getJson(`${u.origin}/.well-known/oauth-protected-resource`);
  const asBase = String(prm?.authorization_servers?.[0] || u.origin).replace(/\/$/, "");
  const a = new URL(asBase);
  const meta2 = await getJson(`${a.origin}/.well-known/oauth-authorization-server${a.pathname === "/" ? "" : a.pathname}`) || await getJson(`${a.origin}/.well-known/oauth-authorization-server`) || await getJson(`${a.origin}/.well-known/openid-configuration`);
  if (!meta2?.authorization_endpoint || !meta2?.token_endpoint) throw err("no_oauth", "Kh\xF4ng t\xECm th\u1EA5y trang \u0111\u0103ng nh\u1EADp OAuth c\u1EE7a LabelMaster.");
  return { authorization_endpoint: meta2.authorization_endpoint, token_endpoint: meta2.token_endpoint, registration_endpoint: meta2.registration_endpoint || null, scopes: prm?.scopes_supported || meta2.scopes_supported || [] };
}
async function registerClient(meta2, redirectUri) {
  const id = process.env.LBM_OAUTH_CLIENT_ID;
  if (id) return { client_id: id, client_secret: process.env.LBM_OAUTH_CLIENT_SECRET || null };
  if (!meta2.registration_endpoint) throw err("no_registration", "LabelMaster kh\xF4ng cho \u0111\u0103ng k\xFD \u1EE9ng d\u1EE5ng t\u1EF1 \u0111\u1ED9ng \u2014 c\u1EA7n LBM_OAUTH_CLIENT_ID / LBM_OAUTH_CLIENT_SECRET.");
  const r = await fetch(meta2.registration_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    signal: AbortSignal.timeout(15e3),
    body: JSON.stringify({ client_name: "VIEENT Internal", redirect_uris: [redirectUri], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.client_id) throw err("no_registration", `LabelMaster t\u1EEB ch\u1ED1i \u0111\u0103ng k\xFD \u1EE9ng d\u1EE5ng (${j.error_description || j.error || r.status}).`);
  return { client_id: j.client_id, client_secret: j.client_secret || null };
}
function newPkce() {
  const verifier = b64u(crypto.randomBytes(48));
  return { verifier, challenge: b64u(crypto.createHash("sha256").update(verifier).digest()), state: b64u(crypto.randomBytes(18)) };
}
function authorizeUrl({ meta: meta2, client: client2, redirectUri, state, challenge, resource }) {
  const u = new URL(meta2.authorization_endpoint);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", client2.client_id);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("state", state);
  u.searchParams.set("code_challenge", challenge);
  u.searchParams.set("code_challenge_method", "S256");
  if (resource) u.searchParams.set("resource", resource);
  if (meta2.scopes?.length) u.searchParams.set("scope", meta2.scopes.join(" "));
  return u.toString();
}
async function tokenCall(meta2, client2, params) {
  const body = new URLSearchParams({ ...params, client_id: client2.client_id });
  if (client2.client_secret) body.set("client_secret", client2.client_secret);
  const r = await fetch(meta2.token_endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body, signal: AbortSignal.timeout(15e3) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw err(j.error === "invalid_grant" ? "auth_expired" : "token", `LabelMaster t\u1EEB ch\u1ED1i \u0111\u0103ng nh\u1EADp (${j.error_description || j.error || r.status}).`);
  return { access_token: j.access_token, refresh_token: j.refresh_token || params.refresh_token || null, expires_at: Date.now() + Math.max(60, Number(j.expires_in) || 3600) * 1e3 };
}
var exchangeCode = ({ meta: meta2, client: client2, code, verifier, redirectUri, resource }) => tokenCall(meta2, client2, { grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri, ...resource ? { resource } : {} });
var refreshTokens = ({ meta: meta2, client: client2, refresh_token, resource }) => tokenCall(meta2, client2, { grant_type: "refresh_token", refresh_token, ...resource ? { resource } : {} });
function parseBody(text, ctype, id) {
  if (/text\/event-stream/i.test(ctype || "")) {
    let found = null;
    for (const block of String(text).split(/\r?\n\r?\n/)) {
      const data = block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
      if (!data) continue;
      try {
        const m = JSON.parse(data);
        if (m && m.id === id) found = m;
      } catch {
      }
    }
    return found;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
async function withSession(mcpUrl, token, fn) {
  let sessionId = "";
  let seq = 0;
  const post = async (msg, wantReply) => {
    const r = await fetch(mcpUrl, {
      method: "POST",
      signal: AbortSignal.timeout(45e3),
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${token}`, "MCP-Protocol-Version": PROTO, ...sessionId ? { "Mcp-Session-Id": sessionId } : {} },
      body: JSON.stringify(msg)
    });
    if (r.status === 401 || r.status === 403) throw err("auth_expired", "Phi\xEAn \u0111\u0103ng nh\u1EADp LabelMaster \u0111\xE3 h\u1EBFt h\u1EA1n.");
    const sid = r.headers.get("mcp-session-id");
    if (sid) sessionId = sid;
    if (!wantReply) return null;
    const text = await r.text();
    if (!r.ok) throw err("http", `LabelMaster tr\u1EA3 l\u1ED7i ${r.status}.`);
    const m = parseBody(text, r.headers.get("content-type"), msg.id);
    if (!m) throw err("bad_reply", "LabelMaster tr\u1EA3 l\u1EDDi kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c.");
    if (m.error) throw err("rpc", m.error.message || "L\u1ED7i LabelMaster.", { rpc: m.error });
    return m.result;
  };
  await post({ jsonrpc: "2.0", id: ++seq, method: "initialize", params: { protocolVersion: PROTO, capabilities: {}, clientInfo: { name: "vieent-internal", version: "1" } } }, true);
  await post({ jsonrpc: "2.0", method: "notifications/initialized" }, false).catch(() => {
  });
  const tool = async (name, args) => {
    const res = await post({ jsonrpc: "2.0", id: ++seq, method: "tools/call", params: { name, arguments: args || {} } }, true);
    const text = (res?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    let data = res?.structuredContent ?? null;
    if (data == null && text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (res?.isError) throw err("tool", typeof data === "string" ? data.slice(0, 300) : data?.message || data?.title || "LabelMaster b\xE1o l\u1ED7i.", { data });
    return data;
  };
  return fn(tool);
}

// lib/lbmCrypto.js
import crypto2 from "node:crypto";
var key = () => {
  const k = process.env.LBM_TOKEN_KEY;
  if (!k || k.length < 16) throw Object.assign(new Error("LBM_TOKEN_KEY ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh (\u226516 k\xFD t\u1EF1)."), { code: "no_key" });
  return crypto2.createHash("sha256").update(k).digest();
};
function enc(obj) {
  const iv = crypto2.randomBytes(12);
  const c = crypto2.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64")).join(".");
}
function dec(s) {
  if (!s) return null;
  const [iv, tag, ct] = String(s).split(".").map((x) => Buffer.from(x, "base64"));
  const d = crypto2.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString("utf8"));
}

// lib/lbmProduct.js
var productUrl = (id) => `${LBM_WEB}/products/${id}`;
var norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
var list = (d) => Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [];
var slim = (p2) => ({ id: p2.id, title: p2.title, artist: p2.displayArtistName || "", status: p2.status, upc: p2.upcCode || "", releaseDate: p2.releaseDate || null, label: p2.label?.name || "", url: productUrl(p2.id) });
async function findCandidates(tool, rel) {
  const upc = String(rel.upc || "").replace(/\D/g, "");
  if (upc.length >= 8) {
    const r2 = await tool("products_search_products", { body: { search: upc, page: 1, pageSize: 5 } });
    const hit = list(r2).filter((p2) => String(p2.upcCode || "").replace(/\D/g, "") === upc);
    if (hit.length) return { exact: true, items: hit.map(slim) };
  }
  const title = String(rel.title || "").trim();
  if (!title) return { exact: false, items: [] };
  const r = await tool("products_search_products", { body: { search: title, page: 1, pageSize: 15 } });
  const t = norm(title), a = norm(rel.main_artist);
  const items = list(r).filter((p2) => norm(p2.title) === t || norm(p2.title).includes(t) || t.includes(norm(p2.title))).map(slim);
  const scored = items.map((p2) => ({ p: p2, s: (norm(p2.title) === t ? 2 : 1) + (a && norm(p2.artist).includes(a) ? 2 : 0) })).sort((x, y) => y.s - x.s);
  return { exact: false, items: scored.map((x) => x.p).slice(0, 6) };
}
var DONE = /* @__PURE__ */ new Set(["Completed", "CompletedWithWarning", "TakedownCompleted", "TakedownCompletedWithWarning"]);
var FAIL = /* @__PURE__ */ new Set(["Failed", "AcknowledgementFailed", "TakedownFailed", "TakedownAcknowledgementFailed"]);
function summarizeDeliveries(jobs) {
  const rows = list(jobs).map((j) => ({ provider: String(j.provider || "").replace(/_/g, " ").trim(), state: j.state, date: j.deliveryDate || null, retries: j.retryCount || 0, takedown: /^Takedown/.test(j.state || "") }));
  const done = rows.filter((r) => DONE.has(r.state)).length, failed = rows.filter((r) => FAIL.has(r.state)).length;
  return { total: rows.length, done, failed, running: rows.length - done - failed, rows };
}
var MEDIA_ORDER = ["Mp3", "FullPreview", "ClipPreview", "Flac", "Wav"];
async function readProduct(tool, productId) {
  const id = String(productId);
  const [d, jobs, tracks] = await Promise.all([
    tool("products_get_product_details", { id }),
    tool("delivery_batch_job_get_by_product", { productId: id }).catch(() => []),
    tool("product_tracks_get_by_product", { productId: id }).catch(() => [])
  ]);
  const media = list(tracks).map((t) => {
    const ms = (t.trackMedias || []).filter((m) => m.mediaUrl && m.isValidFile !== false);
    const pick = MEDIA_ORDER.map((ty) => ms.find((m) => m.type === ty)).find(Boolean) || ms[0] || null;
    return { id: t.id, title: t.title || d.title || "", order: t.order, isrc: t.isrcCode || "", seconds: pick?.durationInSeconds || 0, audioType: pick?.type || "", audioUrl: pick?.mediaUrl || "", sizeMb: pick?.fileSizeInMB || 0 };
  });
  return {
    id: d.id,
    url: productUrl(d.id),
    title: d.title,
    artist: d.displayArtistName || "",
    status: d.status,
    upc: d.upcCode || "",
    releaseDate: d.releaseDate || null,
    deliveryDate: d.deliveryDate || null,
    smartlink: d.smartlink || "",
    label: d.label?.name || "",
    cover: d.coverPreviewImageUrl || d.coverImageUrl || "",
    deliveries: summarizeDeliveries(jobs),
    tracks: media
  };
}

// _to_delete/t797.mjs
process.env.LBM_TOKEN_KEY = "test-key-test-key-1234";
var n = 0;
var ok = (c, m) => {
  n++;
  if (!c) {
    console.log("FAIL", m);
    process.exitCode = 1;
  }
};
var srv = http.createServer(async (req, res) => {
  const base2 = `http://127.0.0.1:${srv.address().port}`;
  let body = "";
  for await (const c of req) body += c;
  const send = (code, obj, h = {}) => {
    res.writeHead(code, { "Content-Type": "application/json", ...h });
    res.end(JSON.stringify(obj));
  };
  if (req.url.startsWith("/.well-known/oauth-protected-resource")) return send(200, { authorization_servers: [base2], scopes_supported: ["mcp"] });
  if (req.url.startsWith("/.well-known/oauth-authorization-server")) return send(200, { authorization_endpoint: base2 + "/authorize", token_endpoint: base2 + "/token", registration_endpoint: base2 + "/register" });
  if (req.url === "/register") {
    const j = JSON.parse(body);
    return send(201, { client_id: "cid-1", redirect_uris: j.redirect_uris });
  }
  if (req.url === "/token") {
    const p2 = new URLSearchParams(body);
    if (p2.get("grant_type") === "authorization_code") return send(p2.get("code_verifier") && p2.get("code") === "good" ? 200 : 400, p2.get("code") === "good" ? { access_token: "AT1", refresh_token: "RT1", expires_in: 3600 } : { error: "invalid_grant" });
    return send(200, { access_token: "AT2", expires_in: 3600 });
  }
  if (req.url.startsWith("/mcp/")) {
    if ((req.headers.authorization || "") !== "Bearer AT1") return send(401, {}, { "WWW-Authenticate": `Bearer resource_metadata="${base2}/.well-known/oauth-protected-resource"` });
    const m = JSON.parse(body);
    if (m.method === "initialize") return send(200, { jsonrpc: "2.0", id: m.id, result: { protocolVersion: "2025-06-18", capabilities: {} } }, { "Mcp-Session-Id": "S1" });
    if (m.method === "notifications/initialized") {
      res.writeHead(202);
      return res.end();
    }
    if (req.headers["mcp-session-id"] !== "S1") return send(400, {});
    if (m.method === "tools/call") {
      const t = m.params.name;
      let out = [];
      if (t === "products_search_products") out = { data: [{ id: 5, title: "PAPA (c\u1EE7a Mina)", displayArtistName: "QuocDat", status: "Published", upcCode: "016627830715", releaseDate: "2026-11-26T16:00:00+07:00", label: { name: "QuocDat" } }, { id: 6, title: "Kh\xE1c", displayArtistName: "X", status: "Draft", upcCode: null }] };
      if (t === "products_get_product_details") out = { id: 5, title: "PAPA (c\u1EE7a Mina)", displayArtistName: "QuocDat", status: "Published", upcCode: "016627830715", smartlink: "https://vieent.lnk.to/papacuamina", label: { name: "QuocDat" }, coverPreviewImageUrl: "https://x/c.png" };
      if (t === "delivery_batch_job_get_by_product") out = [{ provider: "Spotify_", state: "Completed", retryCount: 1 }, { provider: "TikTok", state: "Failed" }, { provider: "Deezer", state: "Running" }];
      if (t === "product_tracks_get_by_product") out = [{ id: 9, title: null, order: 1, trackMedias: [{ type: "Wav", mediaUrl: "https://x/a.wav", isValidFile: true, durationInSeconds: 178, fileSizeInMB: 49 }, { type: "Flac", mediaUrl: "https://x/a.flac", isValidFile: true, durationInSeconds: 178, fileSizeInMB: 34 }] }];
      const payload = { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: JSON.stringify(out) }] } };
      if (t === "products_search_products") {
        res.writeHead(200, { "Content-Type": "text/event-stream" });
        return res.end(`event: message
data: ${JSON.stringify(payload)}

`);
      }
      return send(200, payload);
    }
  }
  send(404, {});
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
var base = `http://127.0.0.1:${srv.address().port}`;
var url = base + "/mcp/abcdefghijklmnop";
var meta = await discover(url);
ok(meta.token_endpoint === base + "/token" && meta.registration_endpoint, "discover");
var client = await registerClient(meta, "https://app/cb");
ok(client.client_id === "cid-1", "register");
var p = newPkce();
ok(p.challenge.length >= 43 && p.verifier.length >= 43 && p.state, "pkce");
var au = new URL(authorizeUrl({ meta, client, redirectUri: "https://app/cb", state: p.state, challenge: p.challenge, resource: url }));
ok(au.searchParams.get("code_challenge_method") === "S256" && au.searchParams.get("resource") === url && au.searchParams.get("client_id") === "cid-1", "authorize url");
var tk = await exchangeCode({ meta, client, code: "good", verifier: p.verifier, redirectUri: "https://app/cb", resource: url });
ok(tk.access_token === "AT1" && tk.expires_at > Date.now(), "exchange");
var bad = null;
try {
  await exchangeCode({ meta, client, code: "nope", verifier: p.verifier, redirectUri: "x" });
} catch (e) {
  bad = e.code;
}
ok(bad === "auth_expired", "bad code \u2192 " + bad);
var rf = await refreshTokens({ meta, client, refresh_token: "RT1" });
ok(rf.access_token === "AT2" && rf.refresh_token === "RT1", "refresh keeps refresh token");
var un = null;
try {
  await withSession(url, "WRONG", async () => {
  });
} catch (e) {
  un = e.code;
}
ok(un === "auth_expired", "401 \u2192 auth_expired");
await withSession(url, "AT1", async (tool) => {
  const c = await findCandidates(tool, { upc: "016627830715", title: "PAPA", main_artist: "QuocDat" });
  ok(c.exact && c.items.length === 1 && c.items[0].url.endsWith("/products/5"), "find by UPC (SSE reply)");
  const c2 = await findCandidates(tool, { upc: "", title: "papa c\u1EE7a mina", main_artist: "QuocDat" });
  ok(!c2.exact && c2.items[0]?.id === 5 && !c2.items.some((x) => x.id === 6), "find by title (accents/case)");
  const pr = await readProduct(tool, 5);
  ok(pr.status === "Published" && pr.deliveries.total === 3 && pr.deliveries.done === 1 && pr.deliveries.failed === 1 && pr.deliveries.running === 1, "deliveries summary");
  ok(pr.tracks[0].audioType === "Flac" && pr.tracks[0].audioUrl.endsWith(".flac") && pr.tracks[0].title === "PAPA (c\u1EE7a Mina)", "smallest audio + title fallback");
  ok(pr.smartlink.includes("papacuamina") && pr.cover === "https://x/c.png", "smartlink/cover");
});
var e1 = enc({ a: 1, u: "https://x" });
ok(dec(e1).a === 1 && !e1.includes("https"), "crypto roundtrip");
var tamper = null;
try {
  dec(e1.slice(0, -3) + "AAA");
} catch {
  tamper = true;
}
ok(tamper, "tamper detected");
ok(checkMcpUrl("https://dsp-api.labelmaster.app/mcp/17871c5242992a85e532e9ac9569568ed8d4dcdd5ab3de1d09a98d80b81a304e").includes("/mcp/"), "url ok");
for (const b of ["http://dsp-api.labelmaster.app/mcp/aaaaaaaaaaaaaaaaaaaa", "https://evil.com/mcp/aaaaaaaaaaaaaaaaaaaa", "https://dsp-api.labelmaster.app.evil.com/mcp/aaaaaaaaaaaaaaaa", "https://dsp-api.labelmaster.app/other"]) {
  let x = null;
  try {
    checkMcpUrl(b);
  } catch (e) {
    x = e.code;
  }
  ok(x === "bad_url", "reject " + b);
}
srv.close();
console.log(n + " checks run", process.exitCode ? "WITH FAILURES" : "all passed");
