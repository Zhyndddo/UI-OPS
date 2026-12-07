// Round 772 — shared "jump to the wrong box" helpers for the public forms (stand-alone info page). Browser only.
export const INFO_ERR_ID = { intro: "e-intro", meta: "sec-meta", tracks: "sec-tracks", extra: "sec-extra", time: "sec-time", files: "sec-files", promo: "sec-promo", package: "sec-package", sender: "sec-sender", ai_tagging: "e-ai-tag" };
export function errBox(x, ids = INFO_ERR_ID) {
  const own = x.target ? document.getElementById(x.target) : null;
  if (own) return own;
  const id = ids[x.key] || "";
  const el = id ? document.getElementById(id) : null;
  if (!el) return null;
  return /^sec-/.test(id) ? el.parentElement || el : el;
}
export function markErrBoxes(list, ids) {
  const out = [];
  list.forEach((x) => { const b = errBox(x, ids); if (!b || out.includes(b)) return; b.style.outline = "2px solid #d12a1c"; b.style.outlineOffset = "3px"; out.push(b); });
  return out;
}
export const clearErrBoxes = (arr) => { (arr || []).forEach((el) => { el.style.outline = ""; el.style.outlineOffset = ""; }); };
export function jumpToErr(x, ids) {
  const t = errBox(x, ids);
  if (!t) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  t.style.scrollMarginTop = "90px";
  t.scrollIntoView({ behavior: "smooth", block: x.target ? "center" : "start" });
  if (x.target) { try { t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
}
