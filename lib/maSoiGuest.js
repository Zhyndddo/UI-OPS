// Round 749 — Ma Sói guest passes (server only). A guest has no account: the server mints a random id and signs it,
// the browser keeps the pass in localStorage and sends it back in the "x-ms-guest" header. token = <uuid>.<hmac>.
import { createHmac, timingSafeEqual, randomUUID } from "crypto";
const secret = () => process.env.RIGHTS_FORM_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sig = (id) => createHmac("sha256", secret()).update("masoi-guest:" + id).digest("base64url").slice(0, 22);
export function makeGuestToken() { const id = randomUUID(); return secret() ? { id, token: `${id}.${sig(id)}` } : null; }
export function readGuestToken(token) {
  const [id, s] = String(token || "").split(".");
  if (!secret() || !id || !s || !UUID.test(id)) return null;
  const a = Buffer.from(s), b = Buffer.from(sig(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
