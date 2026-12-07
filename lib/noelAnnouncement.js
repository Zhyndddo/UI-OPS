// Round 782 — Secret Santa note: ONE text used by the in-app gift box (re-readable any time) and by the Telegram announcement.
export const SANTA_TITLE = "🎅 Secret Santa — chào mừng mọi người!";
export const SANTA_LINES = [
  "Chào mừng mọi người đến với Secret Santa! 🎁",
  "Mời mọi người mang quà đến văn phòng vào ngày 24/12.",
  "Nếu mang quà đến sớm hơn, bạn có thể để ngay dưới chân cây Noel ở tầng trệt văn phòng 🎄",
];
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const santaDefaultText = () => `${SANTA_TITLE}\n\n${SANTA_LINES.join("\n")}`;
// plain text (first line = title, shown bold) -> Telegram HTML. An admin can edit the text before sending.
export const santaTelegramHtml = (text) => {
  const t = String(text || "").trim() || santaDefaultText();
  const [first, ...rest] = t.split("\n");
  return `<b>${esc(first)}</b>${rest.length ? "\n" + rest.map(esc).join("\n") : ""}`;
};
