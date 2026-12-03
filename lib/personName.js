// Round 737 — messages follow the form language (lib/i18n.js)
import { L, LE, getLang } from "./i18n";
// Round 724 — composer name rule (browser + server): real name, or at least 2 words, each word >= 2 characters.
// Several composers may be separated by , ; & / + "và" / "and" / "x"-free separators; every person is checked on its own.
export const COMPOSER_RULE_VI = "Nhập tên thật (họ và tên) hoặc ít nhất 2 chữ, mỗi chữ từ 2 ký tự trở lên. Nhiều người sáng tác: cách nhau bằng dấu phẩy.";
export const COMPOSER_RULE_EN = "Use a real full name, or at least 2 words with 2+ characters each. Several composers: separate with commas.";
export const composerRule = () => (getLang() === "en" ? COMPOSER_RULE_EN : getLang() === "vi" ? COMPOSER_RULE_VI : `${COMPOSER_RULE_VI} / ${COMPOSER_RULE_EN}`);   // vi keeps the old "VI / EN" tooltip
export function composerError(v, label = LE("Sáng tác")) {
  const s = String(v == null ? "" : v).trim();
  if (!s) return "";
  const people = s.split(/\s*(?:,|;|\/|&|\+|\s+và\s+|\s+and\s+)\s*/i).map((x) => x.trim()).filter(Boolean);
  for (const p of people) {
    const words = p.split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.some((w) => w.replace(/[.\-'’]/g, "").length < 2)) {
      return LE('{0}: "{1}" chưa hợp lệ — cần tên thật (họ và tên) hoặc ít nhất 2 chữ, mỗi chữ từ 2 ký tự trở lên.', label, p);
    }
  }
  return "";
}
