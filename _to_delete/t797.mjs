import http from "node:http";
import { discover, registerClient, newPkce, authorizeUrl, exchangeCode, refreshTokens, withSession, checkMcpUrl } from "../lib/lbmMcp.js";
import { enc, dec } from "../lib/lbmCrypto.js";
import { findCandidates, readProduct, summarizeDeliveries } from "../lib/lbmProduct.js";
process.env.LBM_TOKEN_KEY = "test-key-test-key-1234";
let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
const srv = http.createServer(async (req, res) => {
  const base = `http://127.0.0.1:${srv.address().port}`;
  let body = ""; for await (const c of req) body += c;
  const send = (code, obj, h = {}) => { res.writeHead(code, { "Content-Type": "application/json", ...h }); res.end(JSON.stringify(obj)); };
  if (req.url.startsWith("/.well-known/oauth-protected-resource")) return send(200, { authorization_servers: [base], scopes_supported: ["mcp"] });
  if (req.url.startsWith("/.well-known/oauth-authorization-server")) return send(200, { authorization_endpoint: base + "/authorize", token_endpoint: base + "/token", registration_endpoint: base + "/register" });
  if (req.url === "/register") { const j = JSON.parse(body); return send(201, { client_id: "cid-1", redirect_uris: j.redirect_uris }); }
  if (req.url === "/token") { const p = new URLSearchParams(body); if (p.get("grant_type") === "authorization_code") return send(p.get("code_verifier") && p.get("code") === "good" ? 200 : 400, p.get("code") === "good" ? { access_token: "AT1", refresh_token: "RT1", expires_in: 3600 } : { error: "invalid_grant" }); return send(200, { access_token: "AT2", expires_in: 3600 }); }
  if (req.url.startsWith("/mcp/")) {
    if ((req.headers.authorization || "") !== "Bearer AT1") return send(401, {}, { "WWW-Authenticate": `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource"` });
    const m = JSON.parse(body);
    if (m.method === "initialize") return send(200, { jsonrpc: "2.0", id: m.id, result: { protocolVersion: "2025-06-18", capabilities: {} } }, { "Mcp-Session-Id": "S1" });
    if (m.method === "notifications/initialized") { res.writeHead(202); return res.end(); }
    if (req.headers["mcp-session-id"] !== "S1") return send(400, {});
    if (m.method === "tools/call") {
      const t = m.params.name; let out = [];
      if (t === "products_search_products") out = { data: [{ id: 5, title: "PAPA (của Mina)", displayArtistName: "QuocDat", status: "Published", upcCode: "016627830715", releaseDate: "2026-11-26T16:00:00+07:00", label: { name: "QuocDat" } }, { id: 6, title: "Khác", displayArtistName: "X", status: "Draft", upcCode: null }] };
      if (t === "products_get_product_details") out = { id: 5, title: "PAPA (của Mina)", displayArtistName: "QuocDat", status: "Published", upcCode: "016627830715", smartlink: "https://vieent.lnk.to/papacuamina", label: { name: "QuocDat" }, coverPreviewImageUrl: "https://x/c.png" };
      if (t === "delivery_batch_job_get_by_product") out = [{ provider: "Spotify_", state: "Completed", retryCount: 1 }, { provider: "TikTok", state: "Failed" }, { provider: "Deezer", state: "Running" }];
      if (t === "product_tracks_get_by_product") out = [{ id: 9, title: null, order: 1, trackMedias: [{ type: "Wav", mediaUrl: "https://x/a.wav", isValidFile: true, durationInSeconds: 178, fileSizeInMB: 49 }, { type: "Flac", mediaUrl: "https://x/a.flac", isValidFile: true, durationInSeconds: 178, fileSizeInMB: 34 }] }];
      const payload = { jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: JSON.stringify(out) }] } };
      if (t === "products_search_products") { res.writeHead(200, { "Content-Type": "text/event-stream" }); return res.end(`event: message\ndata: ${JSON.stringify(payload)}\n\n`); }   // SSE reply
      return send(200, payload);
    }
  }
  send(404, {});
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`, url = base + "/mcp/abcdefghijklmnop";
const meta = await discover(url); ok(meta.token_endpoint === base + "/token" && meta.registration_endpoint, "discover");
const client = await registerClient(meta, "https://app/cb"); ok(client.client_id === "cid-1", "register");
const p = newPkce(); ok(p.challenge.length >= 43 && p.verifier.length >= 43 && p.state, "pkce");
const au = new URL(authorizeUrl({ meta, client, redirectUri: "https://app/cb", state: p.state, challenge: p.challenge, resource: url }));
ok(au.searchParams.get("code_challenge_method") === "S256" && au.searchParams.get("resource") === url && au.searchParams.get("client_id") === "cid-1", "authorize url");
const tk = await exchangeCode({ meta, client, code: "good", verifier: p.verifier, redirectUri: "https://app/cb", resource: url }); ok(tk.access_token === "AT1" && tk.expires_at > Date.now(), "exchange");
let bad = null; try { await exchangeCode({ meta, client, code: "nope", verifier: p.verifier, redirectUri: "x" }); } catch (e) { bad = e.code; } ok(bad === "auth_expired", "bad code → " + bad);
const rf = await refreshTokens({ meta, client, refresh_token: "RT1" }); ok(rf.access_token === "AT2" && rf.refresh_token === "RT1", "refresh keeps refresh token");
let un = null; try { await withSession(url, "WRONG", async () => {}); } catch (e) { un = e.code; } ok(un === "auth_expired", "401 → auth_expired");
await withSession(url, "AT1", async (tool) => {
  const c = await findCandidates(tool, { upc: "016627830715", title: "PAPA", main_artist: "QuocDat" }); ok(c.exact && c.items.length === 1 && c.items[0].url.endsWith("/products/5"), "find by UPC (SSE reply)");
  const c2 = await findCandidates(tool, { upc: "", title: "papa của mina", main_artist: "QuocDat" }); ok(!c2.exact && c2.items[0]?.id === 5 && !c2.items.some((x) => x.id === 6), "find by title (accents/case)");
  const pr = await readProduct(tool, 5);
  ok(pr.status === "Published" && pr.deliveries.total === 3 && pr.deliveries.done === 1 && pr.deliveries.failed === 1 && pr.deliveries.running === 1, "deliveries summary");
  ok(pr.tracks[0].audioType === "Flac" && pr.tracks[0].audioUrl.endsWith(".flac") && pr.tracks[0].title === "PAPA (của Mina)", "smallest audio + title fallback");
  ok(pr.smartlink.includes("papacuamina") && pr.cover === "https://x/c.png", "smartlink/cover");
});
const e1 = enc({ a: 1, u: "https://x" }); ok(dec(e1).a === 1 && !e1.includes("https"), "crypto roundtrip"); let tamper = null; try { dec(e1.slice(0, -3) + "AAA"); } catch { tamper = true; } ok(tamper, "tamper detected");
ok(checkMcpUrl("https://dsp-api.labelmaster.app/mcp/17871c5242992a85e532e9ac9569568ed8d4dcdd5ab3de1d09a98d80b81a304e").includes("/mcp/"), "url ok");
for (const b of ["http://dsp-api.labelmaster.app/mcp/aaaaaaaaaaaaaaaaaaaa", "https://evil.com/mcp/aaaaaaaaaaaaaaaaaaaa", "https://dsp-api.labelmaster.app.evil.com/mcp/aaaaaaaaaaaaaaaa", "https://dsp-api.labelmaster.app/other"]) { let x = null; try { checkMcpUrl(b); } catch (e) { x = e.code; } ok(x === "bad_url", "reject " + b); }
srv.close(); console.log(n + " checks run", process.exitCode ? "WITH FAILURES" : "all passed");
