// lib/teamTypes.js
var profileTeams = (p) => [...new Set([p?.segment, p?.segment2, ...Array.isArray(p?.segments_extra) ? p.segments_extra : []].filter(Boolean))];
var hasTeam = (p, team) => profileTeams(p).includes(team);

// lib/permissions.js
var ROLE_RANK = { exc: 0, teamlead: 1, admin: 2, superadmin: 3, dev: 4 };
function hasExtra(profile, id) {
  return Array.isArray(profile?.extra_permissions) && profile.extra_permissions.includes(id);
}
function roleRank(profile) {
  return ROLE_RANK[profile?.role] ?? -1;
}
function roleAtLeast(profile, role) {
  return roleRank(profile) >= (ROLE_RANK[role] ?? Infinity);
}
function isDev(profile) {
  return profile?.role === "dev";
}
function isAdminOrAbove(profile) {
  return roleAtLeast(profile, "admin");
}
function isTeamLeadOrAbove(profile) {
  return roleAtLeast(profile, "teamlead");
}
function canHoldRelease(profile) {
  if (hasExtra(profile, "canHoldRelease")) return true;
  return isDev(profile) || isAdminOrAbove(profile) || hasTeam(profile, "AR") && isTeamLeadOrAbove(profile);
}

// lib/rightsOtp.js
import { createHmac, createHash, timingSafeEqual, randomBytes } from "crypto";
var secret = () => process.env.RIGHTS_FORM_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
var mac = (s) => createHmac("sha256", secret()).update(s).digest();
var eq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
function sign(payload, kind) {
  const p = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return p + "." + mac(kind + "|" + p).toString("base64url");
}
function unsign(token, kind) {
  const [p, s] = String(token || "").split(".");
  if (!p || !s || !secret() || !eq(s, mac(kind + "|" + p).toString("base64url"))) return null;
  try {
    return JSON.parse(Buffer.from(p, "base64url").toString());
  } catch (e) {
    return null;
  }
}
var codeFor = (email, exp, n) => String(mac(`otp|${email}|${exp}|${n}`).readUInt32BE(0) % 1e6).padStart(6, "0");
function newChallenge(email) {
  const exp = Date.now() + 10 * 60 * 1e3, n = randomBytes(6).toString("hex");
  return { challenge: sign({ e: email, x: exp, n }, "otp"), code: codeFor(email, exp, n) };
}
function readChallenge(challenge2) {
  const c = unsign(challenge2, "otp");
  return c && c.x > Date.now() ? c : null;
}
var codeMatches = (c, email, code2) => c.e === email && eq(String(code2 || "").trim(), codeFor(c.e, c.x, c.n));

// _to_delete/t817/p.mjs
process.env.RIGHTS_FORM_SECRET = "test-secret";
var ok = 0;
var bad = 0;
var T = (n, c) => {
  c ? ok++ : (bad++, console.log("FAIL", n));
};
var P = (role, segment, extra) => ({ role, segment, team: segment, teams: segment ? [segment] : [], extra_permissions: extra || [] });
T("AR teamlead", canHoldRelease(P("teamlead", "AR")));
T("AR member no", !canHoldRelease(P("exc", "AR")));
T("OPS teamlead no", !canHoldRelease(P("teamlead", "OPS")));
T("Marketing teamlead no", !canHoldRelease(P("teamlead", "Marketing")));
T("admin yes", canHoldRelease(P("admin", "OPS")));
T("superadmin yes", canHoldRelease(P("superadmin", "")));
T("dev yes", canHoldRelease(P("dev", "")));
T("extra grant", canHoldRelease(P("exc", "OPS", ["canHoldRelease"])));
T("null", !canHoldRelease(null));
var bind = "hold:rel-1:canceled:p1";
var { challenge, code } = newChallenge(bind);
var cc = readChallenge(challenge);
T("code ok", cc && codeMatches(cc, bind, code) && codeMatches(cc, bind, ` ${code} `));
T("wrong code", !codeMatches(cc, bind, "000000") || code === "000000");
T("other op rejected", !codeMatches(cc, "hold:rel-1:reopen:p1", code));
T("other person rejected", !codeMatches(cc, "hold:rel-1:canceled:p2", code));
T("other release rejected", !codeMatches(cc, "hold:rel-2:canceled:p1", code));
T("garbage challenge", readChallenge("abc.def") == null);
console.log(ok, "pass", bad, "fail");
