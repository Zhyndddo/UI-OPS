// Round 737 — messages follow the form language (lib/i18n.js)
import { getLang } from "./i18n";
// Round 724 — composer name rule (browser + server): real name, or at least 2 words, each word >= 2 characters.
// Several composers may be separated by , ; & / + "và" / "and" / "x"-free separators; every person is checked on its own.
export const COMPOSER_RULE_VI = "Nhập tên thật của người sáng tác. Nhiều người sáng tác: cách nhau bằng dấu phẩy.";
export const COMPOSER_RULE_EN = "Use the composer's real name. Several composers: separate with commas.";
export const composerRule = () => (getLang() === "en" ? COMPOSER_RULE_EN : getLang() === "vi" ? COMPOSER_RULE_VI : `${COMPOSER_RULE_VI} / ${COMPOSER_RULE_EN}`);   // vi keeps the old "VI / EN" tooltip
// Round 792 — the "2 words, 2+ characters each" rule was removed (names like "Y Chel Nie" are real); any non-empty name is accepted.
export function composerError() {
  return "";
}
