// Round 797 — minimal MCP (Streamable HTTP) + OAuth 2.1 (PKCE, dynamic client registration) client for LabelMaster. Server only, no dependencies.
import crypto from "node:crypto";
export const LBM_HOST = "dsp-api.labelmaster.app";
export const LBM_WEB = "https://vieent.labelmaster.app";
const PROTO = "2025-06-18";
const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const err = (code, message, extra) => Object.assign(new Error(message), { code, ...(extra || {}) });

export function checkMcpUrl(raw) {
  let u;
  try { u = new URL(String(raw || "").trim()); } catch { throw err("bad_url", "Link kết nối không hợp lệ."); }
  if (u.protocol !== "https:" || u.hostname !== LBM_HOST || !/^\/mcp\/[A-Za-z0-9_-]{16,}\/?$/.test(u.pathname)) throw err("bad_url", "Đây không phải link kết nối LabelMaster (dạng https://dsp-api.labelmaster.app/mcp/…).");
  return u.origin + u.pathname.replace(/\/$/, "");
}

async function getJson(url) {
  try {
    const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

// find the OAuth endpoints: 401 challenge → protected-resource metadata → authorization-server metadata (with sensible fallbacks)
export async function discover(mcpUrl) {
  const u = new URL(mcpUrl);
  let prm = null;
  try {
    const r = await fetch(mcpUrl, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: PROTO, capabilities: {}, clientInfo: { name: "vieent-internal", version: "1" } } }), signal: AbortSignal.timeout(15000) });
    const h = r.headers.get("www-authenticate") || "";
    const m = /resource_metadata="([^"]+)"/i.exec(h);
    if (m) prm = await getJson(m[1]);
  } catch { /* fall through */ }
  prm = prm || (await getJson(`${u.origin}/.well-known/oauth-protected-resource${u.pathname}`)) || (await getJson(`${u.origin}/.well-known/oauth-protected-resource`));
  const asBase = String(prm?.authorization_servers?.[0] || u.origin).replace(/\/$/, "");
  const a = new URL(asBase);
  const meta = (await getJson(`${a.origin}/.well-known/oauth-authorization-server${a.pathname === "/" ? "" : a.pathname}`)) || (await getJson(`${a.origin}/.well-known/oauth-authorization-server`)) || (await getJson(`${a.origin}/.well-known/openid-configuration`));
  if (!meta?.authorization_endpoint || !meta?.token_endpoint) throw err("no_oauth", "Không tìm thấy trang đăng nhập OAuth của LabelMaster.");
  return { authorization_endpoint: meta.authorization_endpoint, token_endpoint: meta.token_endpoint, registration_endpoint: meta.registration_endpoint || null, scopes: prm?.scopes_supported || meta.scopes_supported || [] };
}

export async function registerClient(meta, redirectUri) {
  const id = process.env.LBM_OAUTH_CLIENT_ID;
  if (id) return { client_id: id, client_secret: process.env.LBM_OAUTH_CLIENT_SECRET || null };
  if (!meta.registration_endpoint) throw err("no_registration", "LabelMaster không cho đăng ký ứng dụng tự động — cần LBM_OAUTH_CLIENT_ID / LBM_OAUTH_CLIENT_SECRET.");
  const r = await fetch(meta.registration_endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ client_name: "VIEENT Internal", redirect_uris: [redirectUri], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.client_id) throw err("no_registration", `LabelMaster từ chối đăng ký ứng dụng (${j.error_description || j.error || r.status}).`);
  return { client_id: j.client_id, client_secret: j.client_secret || null };
}

export function newPkce() {
  const verifier = b64u(crypto.randomBytes(48));
  return { verifier, challenge: b64u(crypto.createHash("sha256").update(verifier).digest()), state: b64u(crypto.randomBytes(18)) };
}

export function authorizeUrl({ meta, client, redirectUri, state, challenge, resource }) {
  const u = new URL(meta.authorization_endpoint);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", client.client_id);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("state", state);
  u.searchParams.set("code_challenge", challenge);
  u.searchParams.set("code_challenge_method", "S256");
  if (resource) u.searchParams.set("resource", resource);
  if (meta.scopes?.length) u.searchParams.set("scope", meta.scopes.join(" "));
  return u.toString();
}

// Round 894 — the refresh call gets a longer wait (35 s, was 15 s): LabelMaster rotates the refresh token, so giving up on a request it already accepted loses the new token for good (happened 23/12/2026 23:00 UTC).
async function tokenCall(meta, client, params, timeoutMs = 15000) {
  const body = new URLSearchParams({ ...params, client_id: client.client_id });
  if (client.client_secret) body.set("client_secret", client.client_secret);
  const r = await fetch(meta.token_endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body, signal: AbortSignal.timeout(timeoutMs) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw err(j.error === "invalid_grant" ? "auth_expired" : "token", `LabelMaster từ chối đăng nhập (${j.error_description || j.error || r.status}).`);
  return { access_token: j.access_token, refresh_token: j.refresh_token || params.refresh_token || null, expires_at: Date.now() + Math.max(60, Number(j.expires_in) || 3600) * 1000 };
}
export const exchangeCode = ({ meta, client, code, verifier, redirectUri, resource }) => tokenCall(meta, client, { grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri, ...(resource ? { resource } : {}) });
export const refreshTokens = ({ meta, client, refresh_token, resource }) => tokenCall(meta, client, { grant_type: "refresh_token", refresh_token, ...(resource ? { resource } : {}) }, 35000);

// ---- MCP over Streamable HTTP ----
function parseBody(text, ctype, id) {
  if (/text\/event-stream/i.test(ctype || "")) {
    let found = null;
    for (const block of String(text).split(/\r?\n\r?\n/)) {
      const data = block.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
      if (!data) continue;
      try { const m = JSON.parse(data); if (m && m.id === id) found = m; } catch { /* skip */ }
    }
    return found;
  }
  try { return JSON.parse(text); } catch { return null; }
}

export async function withSession(mcpUrl, token, fn) {
  let sessionId = "";
  let seq = 0;
  const post = async (msg, wantReply) => {
    const r = await fetch(mcpUrl, { method: "POST", signal: AbortSignal.timeout(45000),
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${token}`, "MCP-Protocol-Version": PROTO, ...(sessionId ? { "Mcp-Session-Id": sessionId } : {}) }, body: JSON.stringify(msg) });
    // Round 833 — "early" = nothing has been done on LabelMaster yet (initialize or the first tool call), so the caller may safely refresh the token and try once more
    if (r.status === 401) throw Object.assign(err("auth_expired", "Phiên đăng nhập LabelMaster đã hết hạn."), { early: seq <= 2 });
    // Round 833 — 403 is NOT an expired login (the card still works): it is LabelMaster/its firewall refusing THIS call (permission or rate limit). Say so and keep its words.
    if (r.status === 403) {
      const body = String(await r.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 160);
      throw err("forbidden", `LabelMaster từ chối yêu cầu (403)${body ? `: ${body}` : ""} — đăng nhập vẫn còn, có thể do quyền hoặc gọi quá dày; thử lại sau ít phút.`);
    }
    const sid = r.headers.get("mcp-session-id"); if (sid) sessionId = sid;
    if (!wantReply) return null;
    const text = await r.text();
    if (!r.ok) throw err("http", `LabelMaster trả lỗi ${r.status}.`);
    const m = parseBody(text, r.headers.get("content-type"), msg.id);
    if (!m) throw err("bad_reply", "LabelMaster trả lời không đọc được.");
    if (m.error) throw err("rpc", m.error.message || "Lỗi LabelMaster.", { rpc: m.error });
    return m.result;
  };
  await post({ jsonrpc: "2.0", id: ++seq, method: "initialize", params: { protocolVersion: PROTO, capabilities: {}, clientInfo: { name: "vieent-internal", version: "1" } } }, true);
  await post({ jsonrpc: "2.0", method: "notifications/initialized" }, false).catch(() => {});
  const tool = async (name, args) => {
    const res = await post({ jsonrpc: "2.0", id: ++seq, method: "tools/call", params: { name, arguments: args || {} } }, true);
    const text = (res?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    let data = res?.structuredContent ?? null;
    if (data == null && text) { try { data = JSON.parse(text); } catch { data = text; } }
    if (res?.isError) throw err("tool", typeof data === "string" ? data.slice(0, 300) : (data?.message || data?.title || "LabelMaster báo lỗi."), { data });
    return data;
  };
  return fn(tool);
}
