// Round 737 — tiny language layer for the public form (/newproject, and the live /khai-bao pages sharing the same code).
// Modes: "vi" (default, the text exactly as written in the code), "bi" (Tiếng Việt / English side by side), "en" (English only).
// L("văn bản tiếng Việt") looks the text up in EN (lib/i18nEn.js); a text with no entry stays Vietnamese in every mode.
// L("Có {0} bài", n) fills {0}, {1}... (used for texts with numbers/names inside).
// The language lives in this module (so plain functions - validators, PDF builders - can call L too); components re-render through useLang().
import { EN } from "./i18nEn";

export const LANGS = ["vi", "bi", "en"];
let cur = "vi";
let pdfShort = false;   // while the fixed-layout rights PDF is drawn: long texts stay in ONE language in bilingual mode (they would overflow the boxes)
export const setPdfShort = (b) => { pdfShort = !!b; };
const subs = new Set();
const KEY = "vieent-form-lang";

export function getLang() { return cur; }
export function setLang(l, remember = true) {
  if (!LANGS.includes(l) || l === cur) return;
  cur = l;
  if (remember) { try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ } }
  subs.forEach((f) => f());
}
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const resetLang = () => { cur = "vi"; };
export { KEY as LANG_KEY };

const fill = (s, args) => (args.length ? String(s).replace(/\{(\d+)\}/g, (m, i) => (args[i] == null ? "" : args[i])) : s);

export function L(vi, ...args) {
  let en = EN[vi]; let keepBi = false;
  if (Array.isArray(en)) { keepBi = en[1] === true; en = en[0]; }
  if (cur === "vi" || en == null) return fill(vi, args);
  if (cur === "en") return fill(en, args);
  if (pdfShort && vi.length > 45) return fill(vi, args);
  return fill(keepBi ? vi : `${vi} / ${en}`, args);   // bi
}
// Round 746 — ERROR texts: English only in English mode; Vietnamese in Vietnamese AND bilingual mode (never "vi / en" in a red error box).
export function LE(vi, ...args) {
  const en = EN[vi];
  if (cur === "en" && en != null) return fill(Array.isArray(en) ? en[0] : en, args);
  return fill(vi, args);
}
// Pick whole blocks (long legal text): <Pick vi={...} en={...} /> shows Vietnamese, English, or both (Vietnamese first).
export function pick(vi, en) { return cur === "vi" ? vi : cur === "en" ? en : [vi, en]; }

