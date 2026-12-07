// Round 782 — Secret Santa note: ONE text used by the in-app gift box (re-readable any time) and by the Telegram announcement.
export const SANTA_TITLE = "🎅 Mùa Noel đã đến gần rồi cả nhà mình ơiiii?!";
export const SANTA_LINES = [
  "Ngoài trời đang trở lạnh rồi, nhưng không phải ông trời muốn bạn tìm người yêu đâu, là ông trời muốn bạn tham gia Secret Santa của nhà mình đó. 🎁",
  "Mời mọi người mang quà đến văn phòng vào ngày 24/12. Nếu mang quà đến sớm hơn, bạn có thể để món quà tại chân cây Noel ở tầng trệt văn phòng nhoo!🎄",
  "Chúng mình sẽ cùng trao quà và mở quà",
];
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const santaDefaultText = () => `${SANTA_TITLE}\n\n${SANTA_LINES.join("\n\n")}`;
// plain text (first line = title, shown bold) -> Telegram HTML. An admin can edit the text before sending.
export const santaTelegramHtml = (text) => {
  const t = String(text || "").trim() || santaDefaultText();
  const [first, ...rest] = t.split("\n");
  return `<b>${esc(first)}</b>${rest.length ? "\n" + rest.map(esc).join("\n") : ""}`;
};
