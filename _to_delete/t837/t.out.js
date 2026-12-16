// lib/chatParse.js
var norm = (s) => String(s ?? "").toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// lib/tgAliases.js
var cache = { at: 0, rows: [] };
var normPhrase = (s) => norm(String(s || "")).replace(/\s+/g, " ").trim();
async function loadAliases(db2) {
  if (Date.now() - cache.at < 6e4) return cache.rows;
  const { data, error } = await db2.from("tg_ask_aliases").select("phrase, replacement").eq("status", "approved").limit(500);
  cache = { at: Date.now(), rows: error ? [] : (data || []).sort((a, b) => b.phrase.length - a.phrase.length) };
  return cache.rows;
}
async function applyAliases(db2, q) {
  let out = q;
  for (const a of await loadAliases(db2).catch(() => [])) {
    const p = ` ${a.phrase} `;
    if (out.includes(p)) out = out.replace(p, ` ${normPhrase(a.replacement)} `);
  }
  return out;
}

// lib/tgAskLlm.js
var FORMS = [
  "<t\xEAn b\xE0i> thi\u1EBFu g\xEC",
  "ai l\xE0 PIC <t\xEAn b\xE0i>",
  "t\xECnh tr\u1EA1ng <t\xEAn b\xE0i>",
  "tu\u1EA7n n\xE0y ph\xE1t h\xE0nh",
  "ng\xE0y mai ph\xE1t h\xE0nh",
  "h\xF4m nay ph\xE1t h\xE0nh",
  "tu\u1EA7n sau ph\xE1t h\xE0nh",
  "th\xE1ng n\xE0y ph\xE1t h\xE0nh",
  "vi\u1EC7c c\u1EE7a <t\xEAn ng\u01B0\u1EDDi>",
  "qu\xE1 h\u1EA1n",
  "b\xE0i s\u1EAFp ra c\u1EE7a <t\xEAn ngh\u1EC7 s\u0129>",
  "ticket <t\xEAn b\xE0i>",
  "label <t\xEAn label> c\xF3 h\u1EE3p \u0111\u1ED3ng ch\u01B0a",
  "upload youtube h\xF4m nay",
  "upload youtube tu\u1EA7n n\xE0y",
  "b\xE0i n\xE0o \u0111ang pending"
];
var spent = { day: "", n: 0 };
var llmEnabled = () => !!(process.env.FRIDAY_LLM_API_KEY && process.env.FRIDAY_LLM_MODEL);
async function rewriteWithLlm(question) {
  if (!llmEnabled()) return null;
  const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  if (spent.day !== day) spent = { day, n: 0 };
  const cap = parseInt(process.env.FRIDAY_LLM_DAILY_CAP, 10) || 150;
  if (spent.n >= cap) return null;
  spent.n += 1;
  const url = process.env.FRIDAY_LLM_URL || "https://api.groq.com/openai/v1/chat/completions";
  const sys = "B\u1EA1n l\xE0 b\u1ED9 chuy\u1EC3n c\xE2u h\u1ECFi cho tr\u1EE3 l\xFD Friday c\u1EE7a m\u1ED9t c\xF4ng ty \xE2m nh\u1EA1c. Nhi\u1EC7m v\u1EE5: \u0111\u1ECDc c\xE2u h\u1ECFi ti\u1EBFng Vi\u1EC7t (c\xF3 th\u1EC3 vi\u1EBFt t\u1EAFt, thi\u1EBFu d\u1EA5u, sai ch\xEDnh t\u1EA3) v\xE0 vi\u1EBFt l\u1EA1i th\xE0nh M\u1ED8T trong c\xE1c d\u1EA1ng c\xE2u chu\u1EA9n sau, gi\u1EEF nguy\xEAn t\xEAn b\xE0i / ng\u01B0\u1EDDi / ngh\u1EC7 s\u0129 / label nh\u01B0 ng\u01B0\u1EDDi d\xF9ng g\xF5:\n" + FORMS.map((f) => "- " + f).join("\n") + '\nCh\u1EC9 tr\u1EA3 v\u1EC1 JSON m\u1ED9t d\xF2ng d\u1EA1ng {"rewrite":"..."}. N\u1EBFu c\xE2u h\u1ECFi kh\xF4ng kh\u1EDBp d\u1EA1ng n\xE0o, ho\u1EB7c b\u1EA1n kh\xF4ng ch\u1EAFc, tr\u1EA3 {"rewrite":null}. Kh\xF4ng gi\u1EA3i th\xEDch, kh\xF4ng tr\u1EA3 l\u1EDDi c\xE2u h\u1ECFi.';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8e3);
  try {
    const res = await fetch(url, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.FRIDAY_LLM_API_KEY}` },
      body: JSON.stringify({ model: process.env.FRIDAY_LLM_MODEL, temperature: 0, max_tokens: 80, messages: [{ role: "system", content: sys }, { role: "user", content: String(question || "").slice(0, 300) }] })
    });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    const txt = String(j?.choices?.[0]?.message?.content || "");
    const m = txt.match(/\{[^{}]*\}/);
    const out = m ? JSON.parse(m[0])?.rewrite : null;
    const s = typeof out === "string" ? out.replace(/\s+/g, " ").trim().slice(0, 160) : "";
    return s || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// _to_delete/t837/t.js
var db = { from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: [{ phrase: "bao gio ra", replacement: "tinh trang" }] }) }) }) }) };
(async () => {
  console.log(await applyAliases(db, " nang am xa dan bao gio ra "), llmEnabled(), await rewriteWithLlm("x"));
})();
