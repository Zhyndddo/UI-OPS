// Round 797 — AES-256-GCM for the LBM connection URL + tokens (server only). Key = env LBM_TOKEN_KEY (any long random string).
import crypto from "node:crypto";
const key = () => {
  const k = process.env.LBM_TOKEN_KEY;
  if (!k || k.length < 16) throw Object.assign(new Error("LBM_TOKEN_KEY chưa được cấu hình (≥16 ký tự)."), { code: "no_key" });
  return crypto.createHash("sha256").update(k).digest();
};
export function enc(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64")).join(".");
}
export function dec(s) {
  if (!s) return null;
  const [iv, tag, ct] = String(s).split(".").map((x) => Buffer.from(x, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString("utf8"));
}
