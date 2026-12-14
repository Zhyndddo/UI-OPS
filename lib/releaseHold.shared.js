// Round 817 — the one rule both the browser and the server need: which stop state a release is in. (lib/releaseHold.js is server-only.)
export const holdState = (rel) => rel?.hold_status === "pending" || rel?.hold_status === "canceled" ? rel.hold_status : (rel?.cancelled_at ? "canceled" : null);
