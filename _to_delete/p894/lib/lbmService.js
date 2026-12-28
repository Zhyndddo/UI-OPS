import { enc, dec } from "./lbmCrypto";
import { checkMcpUrl, discover, registerClient, newPkce, authorizeUrl, exchangeCode, refreshTokens, withSession } from "./lbmMcp";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
export const redirectUri = () => `${SITE.replace(/\/$/, "")}/api/lbm/callback`;
const err = (code, message) => Object.assign(new Error(message), { code });
async function tlog(db, profileId, event, detail) {
  try {
    await db.from("lbm_token_log").insert({ profile_id: profileId, event, detail: String(detail || "").slice(0, 300) });
  } catch {
  }
}
export async function loadConn(db, profileId) {
  const { data } = await db.from("lbm_connections").select("*").eq("profile_id", profileId).maybeSingle();
  return data || null;
}
export const isConnected = (c) => !!(c && c.tokens_enc && c.connected_at);
export async function startConnect(db, profileId, rawUrl, returnTo) {
  const url = checkMcpUrl(rawUrl);
  const meta = await discover(url);
  const client = await registerClient(meta, redirectUri());
  const p = newPkce();
  const back = typeof returnTo === "string" && /^\/[A-Za-z0-9/_\-?=&.]*$/.test(returnTo) && !returnTo.startsWith("//") ? returnTo : "/";
  const row = { profile_id: profileId, mcp_url_enc: enc({ url }), client_enc: enc({ meta, client }), pending_enc: enc({ state: p.state, verifier: p.verifier, back, at: Date.now() }), tokens_enc: null, connected_at: null, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
  const { error } = await db.from("lbm_connections").upsert(row, { onConflict: "profile_id" });
  if (error) throw err("db", "Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c k\u1EBFt n\u1ED1i.");
  let stuck = false;
  try {
    const chk = await loadConn(db, profileId);
    stuck = dec(chk?.pending_enc)?.state === p.state;
  } catch {
    stuck = false;
  }
  await tlog(db, profileId, "connect_start", `state=${String(p.state).slice(0, 6)} stored_ok=${stuck}`);
  if (!stuck) throw err("db", "Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c l\u01B0\u1EE3t k\u1EBFt n\u1ED1i (\u0111\u1ECDc l\u1EA1i kh\xF4ng kh\u1EDBp) \u2014 th\u1EED b\u1EA5m K\u1EBFt n\u1ED1i l\u1EA1i.");
  return authorizeUrl({ meta, client, redirectUri: redirectUri(), state: p.state, challenge: p.challenge, resource: url });
}
export async function finishConnect(db, state, code) {
  if (!state || !code) throw err("bad_callback", "Thi\u1EBFu m\xE3 \u0111\u0103ng nh\u1EADp.");
  const { data: rows } = await db.from("lbm_connections").select("*").not("pending_enc", "is", null);
  let conn = null, pend = null;
  let decFail = 0;
  const seen = [];
  const norm = (x) => String(x || "").trim().replace(/ /g, "+");
  for (const r of rows || []) {
    try {
      const p = dec(r.pending_enc);
      seen.push(`${r.profile_id.slice(0, 6)}:len${String(p?.state || "").length}:${String(p?.state || "").slice(0, 6)}:at${p?.at ? Math.round((Date.now() - p.at) / 1e3) : "?"}s`);
      if (p && p.state && norm(p.state) === norm(state)) {
        conn = r;
        pend = p;
        break;
      }
    } catch {
      decFail++;
    }
  }
  if (!conn) {
    await tlog(db, null, "cb_no_match", `state=${String(state).slice(0, 6)} got_len=${String(state || "").length} pending_rows=${(rows || []).length} dec_fail=${decFail} stored=[${seen.join(" ")}]`);
    throw err("bad_state", "Phi\xEAn k\u1EBFt n\u1ED1i \u0111\xE3 h\u1EBFt h\u1EA1n \u2014 h\xE3y b\u1EA5m K\u1EBFt n\u1ED1i l\u1EA1i.");
  }
  if (Date.now() - (pend.at || 0) > 15 * 60 * 1e3) throw err("bad_state", "Phi\xEAn k\u1EBFt n\u1ED1i \u0111\xE3 qu\xE1 15 ph\xFAt \u2014 h\xE3y b\u1EA5m K\u1EBFt n\u1ED1i l\u1EA1i.");
  const { url } = dec(conn.mcp_url_enc);
  const { meta, client } = dec(conn.client_enc);
  const tokens = await exchangeCode({ meta, client, code, verifier: pend.verifier, redirectUri: redirectUri(), resource: url });
  const { error } = await db.from("lbm_connections").update({ tokens_enc: enc(tokens), pending_enc: null, connected_at: (/* @__PURE__ */ new Date()).toISOString(), updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("profile_id", conn.profile_id);
  if (error) throw err("db", "Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c \u0111\u0103ng nh\u1EADp.");
  await tlog(db, conn.profile_id, "connect_ok", `state=${String(state).slice(0, 6)}`);
  return { profileId: conn.profile_id, back: pend.back || "/" };
}
export async function disconnect(db, profileId) {
  await db.from("lbm_connections").delete().eq("profile_id", profileId);
}
async function access(db, profileId, minLifeMs = 60 * 1e3) {
  const conn = await loadConn(db, profileId);
  if (!isConnected(conn)) throw err("not_connected", "B\u1EA1n ch\u01B0a k\u1EBFt n\u1ED1i LabelMaster.");
  const { url } = dec(conn.mcp_url_enc);
  const { meta, client } = dec(conn.client_enc);
  let tokens = dec(conn.tokens_enc);
  if (tokens.expires_at - Date.now() < minLifeMs) {
    if (!tokens.refresh_token) throw err("auth_expired", "Phi\xEAn \u0111\u0103ng nh\u1EADp LabelMaster \u0111\xE3 h\u1EBFt h\u1EA1n \u2014 h\xE3y k\u1EBFt n\u1ED1i l\u1EA1i. [kh\xF4ng c\xF2n refresh token]");
    const claim = await db.from("lbm_connections").update({ updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("profile_id", profileId).eq("updated_at", conn.updated_at).select("profile_id");
    if (!(claim.data && claim.data.length)) {
      await tlog(db, profileId, "claim_lost", "another caller is refreshing");
      for (let i = 0; i < 4; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const again = await loadConn(db, profileId);
        if (!isConnected(again)) break;
        try {
          const t = dec(again.tokens_enc);
          if (t.expires_at - Date.now() > 60 * 1e3) return { url, token: t.access_token };
        } catch {
        }
      }
      const latest = await loadConn(db, profileId);
      if (!isConnected(latest)) throw err("not_connected", "B\u1EA1n ch\u01B0a k\u1EBFt n\u1ED1i LabelMaster.");
      try {
        tokens = dec(latest.tokens_enc);
      } catch {
      }
    }
    const oldRefresh = tokens.refresh_token;
    try {
      tokens = await refreshTokens({ meta, client, refresh_token: oldRefresh, resource: url });
      await tlog(db, profileId, "refresh_ok", `life=${Math.round((tokens.expires_at - Date.now()) / 1e3)}s rotated=${tokens.refresh_token !== oldRefresh}`);
    } catch (e) {
      await tlog(db, profileId, "refresh_fail", `${e?.code}: ${e?.message}`);
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const again = await loadConn(db, profileId);
        if (!isConnected(again)) break;
        try {
          const t = dec(again.tokens_enc);
          if (t.expires_at - Date.now() > 60 * 1e3) return { url, token: t.access_token };
        } catch {
        }
      }
      if (e?.code === "auth_expired") {
        try {
          const cur = await loadConn(db, profileId);
          const t = isConnected(cur) ? dec(cur.tokens_enc) : null;
          if (t && t.refresh_token === oldRefresh) {
            await db.from("lbm_connections").update({ connected_at: null }).eq("profile_id", profileId).eq("updated_at", cur.updated_at);
            await tlog(db, profileId, "marked_lost", "refresh token rejected (invalid_grant) \u2014 reconnect needed");
          }
        } catch {
        }
      }
      if (e?.code === "auth_expired") throw err("auth_expired", `Phi\xEAn \u0111\u0103ng nh\u1EADp LabelMaster \u0111\xE3 h\u1EBFt h\u1EA1n \u2014 h\xE3y k\u1EBFt n\u1ED1i l\u1EA1i. [${String(e.message || "").slice(0, 140)}]`);
      throw err("lbm_unreachable", "LabelMaster ch\u01B0a tr\u1EA3 l\u1EDDi khi l\xE0m m\u1EDBi \u0111\u0103ng nh\u1EADp \u2014 \u0111\u1EE3i m\u1ED9t ch\xFAt r\u1ED3i th\u1EED l\u1EA1i (k\u1EBFt n\u1ED1i v\u1EABn c\xF2n).");
    }
    await db.from("lbm_connections").update({ tokens_enc: enc(tokens), updated_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("profile_id", profileId);
  }
  return { url, token: tokens.access_token };
}
export async function keepAlive(db, profileId, minLifeMs = 20 * 60 * 1e3) {
  await access(db, profileId, minLifeMs);
  await withLbm(db, profileId, (tool) => tool("users_get_info", {}));
  return true;
}
export async function withLbm(db, profileId, fn) {
  const { url, token } = await access(db, profileId);
  try {
    return await withSession(url, token, fn);
  } catch (e) {
    if (e?.code === "auth_expired") await tlog(db, profileId, e.early ? "401_early" : "401_late", "LabelMaster refused the access token");
    if (e?.code !== "auth_expired" || !e.early) throw e;
    const fresh = await access(db, profileId, Infinity);
    try {
      return await withSession(fresh.url, fresh.token, fn);
    } catch (e2) {
      if (e2?.code === "auth_expired") await tlog(db, profileId, "401_after_refresh", "fresh token also refused");
      throw e2;
    }
  }
}
