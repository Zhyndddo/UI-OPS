// Round 837 — optional free-LLM helper for Friday. It NEVER answers: it only rewrites an unclear question into wording the rules already understand
// (then the normal rules answer from the app's data). Only the question text leaves the app — no release / ticket / people data is sent.
// Off unless env FRIDAY_LLM_API_KEY and FRIDAY_LLM_MODEL are set. FRIDAY_LLM_URL defaults to Groq's OpenAI-compatible endpoint
// (https://api.groq.com/openai/v1/chat/completions); any OpenAI-compatible provider works. FRIDAY_LLM_DAILY_CAP (default 150) limits calls per day.
const FORMS = [
  "<tên bài> thiếu gì", "ai là PIC <tên bài>", "tình trạng <tên bài>",
  "tuần này phát hành", "ngày mai phát hành", "hôm nay phát hành", "tuần sau phát hành", "tháng này phát hành",
  "việc của <tên người>", "quá hạn",
  "bài sắp ra của <tên nghệ sĩ>", "ticket <tên bài>", "label <tên label> có hợp đồng chưa",
  "upload youtube hôm nay", "upload youtube tuần này", "bài nào đang pending",
];
let spent = { day: "", n: 0 };

export const llmEnabled = () => !!(process.env.FRIDAY_LLM_API_KEY && process.env.FRIDAY_LLM_MODEL);

export async function rewriteWithLlm(question) {
  if (!llmEnabled()) return null;
  const day = new Date().toISOString().slice(0, 10);
  if (spent.day !== day) spent = { day, n: 0 };
  const cap = parseInt(process.env.FRIDAY_LLM_DAILY_CAP, 10) || 150;
  if (spent.n >= cap) return null;
  spent.n += 1;
  const url = process.env.FRIDAY_LLM_URL || "https://api.groq.com/openai/v1/chat/completions";
  const sys = "Bạn là bộ chuyển câu hỏi cho trợ lý Friday của một công ty âm nhạc. Nhiệm vụ: đọc câu hỏi tiếng Việt (có thể viết tắt, thiếu dấu, sai chính tả) và viết lại thành MỘT trong các dạng câu chuẩn sau, giữ nguyên tên bài / người / nghệ sĩ / label như người dùng gõ:\n"
    + FORMS.map((f) => "- " + f).join("\n")
    + "\nChỉ trả về JSON một dòng dạng {\"rewrite\":\"...\"}. Nếu câu hỏi không khớp dạng nào, hoặc bạn không chắc, trả {\"rewrite\":null}. Không giải thích, không trả lời câu hỏi.";
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.FRIDAY_LLM_API_KEY}` },
      body: JSON.stringify({ model: process.env.FRIDAY_LLM_MODEL, temperature: 0, max_tokens: 80, messages: [{ role: "system", content: sys }, { role: "user", content: String(question || "").slice(0, 300) }] }),
    });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    const txt = String(j?.choices?.[0]?.message?.content || "");
    const m = txt.match(/\{[^{}]*\}/);
    const out = m ? JSON.parse(m[0])?.rewrite : null;
    const s = typeof out === "string" ? out.replace(/\s+/g, " ").trim().slice(0, 160) : "";
    return s || null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}
