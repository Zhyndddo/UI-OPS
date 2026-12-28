// Round 797 — per-person LBM connection (server only): connect (browser OAuth), keep tokens fresh, run MCP tools as THAT person.
import { enc, dec } from "./lbmCrypto";
import { checkMcpUrl, discover, registerClient, newPkce, authorizeUrl, exchangeCode, refreshTokens, withSession } from "./lbmMcp";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com";
export const redirectUri = () => `${SITE.replace(/\/$/, "")}/api/lbm/callback`;
const err = (code, message) => Object.assign(new Error(message), { code });

// Round 833 — diagnostic breadcrumbs (best effort; a missing table just means no log). Never stores tokens.
async function tlog(db, profileId, event, detail) {
  try { await db.from("lbm_token_log").insert({ profile_id: profileId, event, detail: String(detail || "").slice(0, 300) }); } catch { /* optional */ }
}

export async function loadConn(db, profileId) {
  const { data } = await db.from("lbm_connections").select("*").eq("profile_id", profileId).maybeSingle();
  return data || null;
}
export const isConnected = (c) => !!(c && c.tokens_enc && c.connected_at);

// step 1 — remember the person's connection URL, return the LBM sign-in address (they sign in AS the LBM user who created that connection)
export async function startConnect(db, profileId, rawUrl, returnTo) {
  const url = checkMcpUrl(rawUrl);
  const meta = await discover(url);
  const client = await registerClient(meta, redirectUri());
  const p = newPkce();
  const back = typeof returnTo === "string" && /^\/[A-Za-z0-9/_\-?=&.]*$/.test(returnTo) && !returnTo.startsWith("//") ? returnTo : "/";
  const row = { profile_id: profileId, mcp_url_enc: enc({ url }), client_enc: enc({ meta, client }), pending_enc: enc({ state: p.state, verifier: p.verifier, back, at: Date.now() }), tokens_enc: null, connected_at: null, updated_at: new Date().toISOString() };
  const { error } = await db.from("lbm_connections").upsert(row, { onConflict: "profile_id" });
  if (error) throw err("db", "Không lưu được kết nối.");
  // Round 833 — read the row straight back: the callback must find THIS state, so prove the write stuck before sending the person to LabelMaster
  let stuck = false;
  try { const chk = await loadConn(db, profileId); stuck = dec(chk?.pending_enc)?.state === p.state; } catch { stuck = false; }
  await tlog(db, profileId, "connect_start", `state=${String(p.state).slice(0, 6)} stored_ok=${stuck}`);
  if (!stuck) throw err("db", "Không lưu được lượt kết nối (đọc lại không khớp) — thử bấm Kết nối lại.");
  return authorizeUrl({ meta, client, redirectUri: redirectUri(), state: p.state, challenge: p.challenge, resource: url });
}

// step 2 — LBM sends the browser back with ?code&state; state = "<profileId>.<random>" is not used: we look the person up by the stored state
export async function finishConnect(db, state, code) {
  if (!state || !code) throw err("bad_callback", "Thiếu mã đăng nhập.");
  const { data: rows } = await db.from("lbm_connections").select("*").not("pending_enc", "is", null);
  let conn = null, pend = null;
  let decFail = 0;
  const seen = [];
  const norm = (x) => String(x || "").trim().replace(/ /g, "+");   // a "+" that lost its meaning in the URL comes back as a space
  for (const r of rows || []) {
    try {
      const p = dec(r.pending_enc);
      seen.push(`${r.profile_id.slice(0, 6)}:len${String(p?.state || "").length}:${String(p?.state || "").slice(0, 6)}:at${p?.at ? Math.round((Date.now() - p.at) / 1000) : "?"}s`);
      if (p && p.state && norm(p.state) === norm(state)) { conn = r; pend = p; break; }
    } catch { decFail++; /* other key / corrupt */ }
  }
  if (!conn) {
    await tlog(db, null, "cb_no_match", `state=${String(state).slice(0, 6)} got_len=${String(state || "").length} pending_rows=${(rows || []).length} dec_fail=${decFail} stored=[${seen.join(" ")}]`);
    throw err("bad_state", "Phiên kết nối đã hết hạn — hãy bấm Kết nối lại.");
  }
  if (Date.now() - (pend.at || 0) > 15 * 60 * 1000) throw err("bad_state", "Phiên kết nối đã quá 15 phút — hãy bấm Kết nối lại.");
  const { url } = dec(conn.mcp_url_enc);
  const { meta, client } = dec(conn.client_enc);
  const tokens = await exchangeCode({ meta, client, code, verifier: pend.verifier, redirectUri: redirectUri(), resource: url });
  const { error } = await db.from("lbm_connections").update({ tokens_enc: enc(tokens), pending_enc: null, connected_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("profile_id", conn.profile_id);
  if (error) throw err("db", "Không lưu được đăng nhập.");
  await tlog(db, conn.profile_id, "connect_ok", `state=${String(state).slice(0, 6)}`);
  return { profileId: conn.profile_id, back: pend.back || "/" };
}

export async function disconnect(db, profileId) {
  await db.from("lbm_connections").delete().eq("profile_id", profileId);
}

async function access(db, profileId, minLifeMs = 60 * 1000) {
  const conn = await loadConn(db, profileId);
  if (!isConnected(conn)) throw err("not_connected", "Bạn chưa kết nối LabelMaster.");
  const { url } = dec(conn.mcp_url_enc);
  const { meta, client } = dec(conn.client_enc);
  let tokens = dec(conn.tokens_enc);
  if (tokens.expires_at - Date.now() < minLifeMs) {
    if (!tokens.refresh_token) throw err("auth_expired", "Phiên đăng nhập LabelMaster đã hết hạn — hãy kết nối lại. [không còn refresh token]");
    // Round 833 — only ONE caller may spend the refresh token: LabelMaster rotates it, and spending the old one twice can make it cancel the whole login.
    // Claim = move updated_at only if nobody else did since we read the row; the loser waits for the winner's fresh token instead of refreshing too.
    const claim = await db.from("lbm_connections").update({ updated_at: new Date().toISOString() }).eq("profile_id", profileId).eq("updated_at", conn.updated_at).select("profile_id");
    if (!(claim.data && claim.data.length)) {
      await tlog(db, profileId, "claim_lost", "another caller is refreshing");
      for (let i = 0; i < 4; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const again = await loadConn(db, profileId);
        if (!isConnected(again)) break;
        try { const t = dec(again.tokens_enc); if (t.expires_at - Date.now() > 60 * 1000) return { url, token: t.access_token }; } catch { /* keep waiting */ }
      }
      const latest = await loadConn(db, profileId);   // the winner never finished: take over with whatever is stored now
      if (!isConnected(latest)) throw err("not_connected", "Bạn chưa kết nối LabelMaster.");
      try { tokens = dec(latest.tokens_enc); } catch { /* keep ours */ }
    }
    const oldRefresh = tokens.refresh_token;
    try { tokens = await refreshTokens({ meta, client, refresh_token: oldRefresh, resource: url }); await tlog(db, profileId, "refresh_ok", `life=${Math.round((tokens.expires_at - Date.now()) / 1000)}s rotated=${tokens.refresh_token !== oldRefresh}`); }
    catch (e) {
      await tlog(db, profileId, "refresh_fail", `${e?.code}: ${e?.message}`);
      // Round 821 — a failed refresh does NOT always mean the person lost the connection:
      //  · LabelMaster rotates the refresh token, so when two calls refresh at the same moment (the release card + the daily catalog run, or the card's own
      //    parallel requests) the second one is refused although the first one has just saved a fresh token → look at what is stored before giving up;
      //  · a timeout / LabelMaster hiccup is not "expired" at all → say "try again", never tell the person to reconnect.
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const again = await loadConn(db, profileId);
        if (!isConnected(again)) break;
        try { const t = dec(again.tokens_enc); if (t.expires_at - Date.now() > 60 * 1000) return { url, token: t.access_token }; } catch { /* keep waiting */ }
      }
      // Round 894 — a refresh token LabelMaster rejects (invalid_grant) never works again: if nobody stored a newer one meanwhile, mark the connection as lost
      // (keep the tokens, clear connected_at) so the 10-minute callers stop hammering LabelMaster and the person is asked to reconnect once. Connecting again sets it back.
      if (e?.code === "auth_expired") {
        try {
          const cur = await loadConn(db, profileId);
          const t = isConnected(cur) ? dec(cur.tokens_enc) : null;
          if (t && t.refresh_token === oldRefresh) {
            await db.from("lbm_connections").update({ connected_at: null }).eq("profile_id", profileId).eq("updated_at", cur.updated_at);
            await tlog(db, profileId, "marked_lost", "refresh token rejected (invalid_grant) — reconnect needed");
          }
        } catch { /* best effort */ }
      }
      // Round 833 — keep LabelMaster's own reason so we can tell "refresh token expired" from "token reused" (shown after the text)
      if (e?.code === "auth_expired") throw err("auth_expired", `Phiên đăng nhập LabelMaster đã hết hạn — hãy kết nối lại. [${String(e.message || "").slice(0, 140)}]`);
      throw err("lbm_unreachable", "LabelMaster chưa trả lời khi làm mới đăng nhập — đợi một chút rồi thử lại (kết nối vẫn còn).");
    }
    await db.from("lbm_connections").update({ tokens_enc: enc(tokens), updated_at: new Date().toISOString() }).eq("profile_id", profileId);
  }
  return { url, token: tokens.access_token };
}

// Round 833 — keep-alive: refresh the stored token when it has less than minLifeMs left, so a connection nobody touches for a day does not lapse
export async function keepAlive(db, profileId, minLifeMs = 20 * 60 * 1000) {
  await access(db, profileId, minLifeMs);
  await withLbm(db, profileId, (tool) => tool("users_get_info", {}));   // a real call: proves the token is alive on LabelMaster (and refreshes it if LabelMaster dropped it early)
  return true;
}

// run MCP tools as this person; never runs for someone who is not connected
// Round 833 — LabelMaster can refuse an access token before our own clock says it expires (the stored "connected" flag then still looks fine).
// A 401 before anything was done → force-refresh with the refresh token and try once more; only a failed refresh is a real "reconnect".
export async function withLbm(db, profileId, fn) {
  const { url, token } = await access(db, profileId);
  try { return await withSession(url, token, fn); }
  catch (e) {
    if (e?.code === "auth_expired") await tlog(db, profileId, e.early ? "401_early" : "401_late", "LabelMaster refused the access token");
    if (e?.code !== "auth_expired" || !e.early) throw e;
    const fresh = await access(db, profileId, Infinity);
    try { return await withSession(fresh.url, fresh.token, fn); }
    catch (e2) { if (e2?.code === "auth_expired") await tlog(db, profileId, "401_after_refresh", "fresh token also refused"); throw e2; }
  }
}
