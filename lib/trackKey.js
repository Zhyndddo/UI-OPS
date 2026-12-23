// Round 878 — server only: a signed "track key" for one form (its code + row id). It goes into the QR code / link of the confirmation, so scanning it opens the tracking page
// for THAT form without typing the e-mail. It proves nothing else (no e-mail inside) and expires after 180 days.
import { sign, unsign } from "./rightsOtp";
export const trackKey = (code, id) => sign({ c: String(code || "").toUpperCase(), i: String(id || ""), x: Date.now() + 180 * 86400000 }, "track");
export const trackKeyOk = (k, code) => { const p = unsign(k, "track"); return p && p.c === String(code || "").toUpperCase() && p.i && Number(p.x) > Date.now() ? p : null; };
