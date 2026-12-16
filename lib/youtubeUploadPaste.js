// Round 835 — "Dán yêu cầu": read the request text the gang sends (chat message + the Google-doc brief pasted under it) and fill the Upload YouTube form.
// Pure function (no network). Returns only the fields it could find: channel, title, description, material, brief, date (YYYY-MM-DD), time (HH:mm), is_premiere.
const unescapeMd = (s) => String(s || "").replace(/\\([\\`*_{}\[\]()#+\-.!|~>&])/g, "$1").replace(/\*\*/g, "").trim();
const urlIn = (s) => { const m = String(s || "").match(/\]\((https?:\/\/[^)\s]+)\)/) || String(s || "").match(/(https?:\/\/[^\s)\]]+)/); return m ? m[1] : ""; };
const lineOf = (text, re) => { const m = text.match(re); return m ? m[1] : ""; };
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function parseUploadRequest(raw, today = new Date()) {
  const text = String(raw || "");
  const out = {};
  const channel = lineOf(text, /set\s*up\s*youtube\s+(.+?)\s+giúp/i);
  if (channel) out.channel = unescapeMd(channel);
  const brief = urlIn(text.split(/\(MAD\s*#|SET UP KÊNH YOUTUBE/i)[0]);
  if (brief) out.brief = brief;

  const title = lineOf(text, /Tiêu\s*đề\s*:\s*([^\n]+)/i);
  if (title) out.title = unescapeMd(title);
  const descLine = lineOf(text, /Mô\s*tả\s*:\s*([^\n]+)/i);
  if (descLine) out.description = urlIn(descLine) || unescapeMd(descLine);
  const mat = lineOf(text, /Link\s*Video[^:\n]*:\s*([^\n]+)/i);
  if (urlIn(mat)) out.material = urlIn(mat);

  // date + time: "20h 17/12", "20h ngày 17/12", "20:00 17/12/2026"
  let m = text.match(/(\d{1,2})\s*(?:h|:)\s*(\d{2})?\s*(?:ngày\s*)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i);
  if (m) {
    const [, hh, mm, dd, mo, yy] = m;
    let y = yy ? (yy.length === 2 ? 2000 + Number(yy) : Number(yy)) : today.getFullYear();
    if (!yy) { const cand = new Date(y, Number(mo) - 1, Number(dd)); if (cand.getTime() < today.getTime() - 45 * 864e5) y += 1; }
    out.date = iso(y, Number(mo), Number(dd));
    out.time = `${String(hh).padStart(2, "0")}:${mm || "00"}`;
  }
  const prem = lineOf(text, /Công\s*Chiếu[^\n?]*\?\s*([^\n]*)/i);
  if (prem !== "" || /Công\s*Chiếu/i.test(text)) out.is_premiere = !!prem.trim() && !/^\W*(không|ko|no)\b/i.test(unescapeMd(prem));
  return out;
}
