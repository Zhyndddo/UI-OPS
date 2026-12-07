// Round 766 — ONE e-mail per rights declaration: To = the artist, Cc = the two VIEENT groups (leader + AR); the artist is asked to "Reply all" with a confirmation sentence.
// Same template for everyone, written in the language the artist chose on the form (vi / bi / en). Server-only, no DB.
import { RIGHTS } from "./rightsForm";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const CONFIRM_SENTENCE = "Tôi xác nhận thông tin khai báo đầy đủ và chính xác thực tế";
export const notifyEmails = () => (process.env.RIGHTS_NOTIFY_EMAILS || "leader@vieent.vn,ar@vieent.com").split(",").map((x) => x.trim()).filter(Boolean);

const T = {
  vi: {
    subject: (t) => `VIEENT — Bản khai báo bản quyền: ${t}`,
    got: (t) => `VIEENT đã nhận khai báo bản quyền cho ca khúc <b>${t}</b>. Bản PDF đính kèm email này.`,
    replaced: (r) => `Khai báo này <b>thay thế</b> khai báo trước đó của bài hát. Lý do: ${r}`,
    holder: (h) => `Chủ sở hữu quyền (${h}) sẽ nhận email yêu cầu ký xác nhận.`,
    ar: "Bộ phận AR sẽ kiểm tra và xác nhận. Lưu ý: thiếu xác nhận nào, bài hát sẽ chưa được phát hành.",
    confirm: `Xin hãy nhấn nút <b>Trả lời tất cả</b>, và điền nội dung "<b>${CONFIRM_SENTENCE}</b>"`,
    helper: "Câu cần gửi (bôi đen bằng cách bấm 3 lần rồi Ctrl/Cmd + C):", copy: "Bấm vào đây để sao chép",
    rows: { song: "Bài hát", composer: "Sáng tác", performer: "Trình bày", producer: "Producer", mixer: "Mixer", owned: "Quyền sở hữu", licensed: "Quyền được cấp phép", platforms: "Nền tảng", term: "Thời hạn đăng tải", sender: "Người gửi", role: "Chức vụ" },
    all: "Tất cả", some: "Một số", perpetual: "Vĩnh viễn", limited: "Có thời hạn",
    rightName: (r) => r.vi,
  },
  en: {
    subject: (t) => `VIEENT — Copyright declaration: ${t}`,
    got: (t) => `VIEENT has received the copyright declaration for the song <b>${t}</b>. The PDF is attached to this email.`,
    replaced: (r) => `This declaration <b>replaces</b> the song's earlier declaration. Reason: ${r}`,
    holder: (h) => `The rights holder (${h}) will receive an email asking for their signature.`,
    ar: "The AR team will review and confirm it. Note: until every confirmation is in, the song cannot be released.",
    confirm: `Please press <b>Reply all</b> and write: "<b>${CONFIRM_SENTENCE}</b>" (I confirm the declared information is complete and accurate to the facts)`,
    helper: "The sentence to send (triple-click to select, then Ctrl/Cmd + C):", copy: "Click here to copy it",
    rows: { song: "Song", composer: "Composer", performer: "Performer", producer: "Producer", mixer: "Mixer", owned: "Rights owned", licensed: "Rights licensed", platforms: "Platforms", term: "Term", sender: "Sender", role: "Role" },
    all: "All platforms", some: "Some", perpetual: "Perpetual", limited: "Limited term",
    rightName: (r) => r.en || r.vi,
  },
};

function table(d, lg) {
  const t = T[lg];
  const list = (o) => RIGHTS.filter((r) => o?.[r.key]).map((r) => t.rightName(r)).join(", ") || "—";
  const rows = [
    [t.rows.song, d.song_title], [t.rows.composer, d.composer], [t.rows.performer, d.performer], [t.rows.producer, d.producer], [t.rows.mixer, d.mixer],
    [t.rows.owned, list(d.owned)], [t.rows.licensed, list(d.licensed)],
    [t.rows.platforms, d.platforms === "all" ? t.all : d.platforms_note || t.some],
    [t.rows.term, d.term === "perpetual" ? t.perpetual : `${t.limited} ${d.term_note || ""}`.trim()],
    [t.rows.sender, d.signer_name], [t.rows.role, d.signer_role],
  ];
  return `<table style="border-collapse:collapse;font-size:13px;margin:8px 0">${rows.map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#666">${k}</td><td style="padding:3px 0"><b>${esc(v || "—")}</b></td></tr>`).join("")}</table>`;
}

// helper box: the exact sentence on its own line (user-select:all = one click selects it, triple-click always works) + a link to a one-tap copy page
function helperBox(lg, origin) {
  const t = T[lg];
  const link = origin ? `<div style="margin-top:8px"><a href="${esc(origin)}/khai-bao/sao-chep?l=${lg === "en" ? "en" : "vi"}" style="color:#c2410c;font-weight:bold">📋 ${t.copy}</a></div>` : "";
  return `<div style="margin:10px 0;padding:12px 14px;background:#fffaf5;border:1px solid #f5c897;border-radius:8px"><div style="font-size:12px;color:#777;margin-bottom:6px">${t.helper}</div><div style="padding:10px 12px;background:#fff;border:1px dashed #e8620c;border-radius:6px;font-size:15px;font-weight:bold;color:#111;-webkit-user-select:all;user-select:all">${CONFIRM_SENTENCE}</div>${link}</div>`;
}

function block(lg, { d, replaced, reason, needsHolder, origin }) {
  const t = T[lg];
  return `<p>${t.got(esc(d.song_title))}</p>${table(d, lg)}${replaced ? `<p>${t.replaced(esc(reason))}</p>` : ""}${needsHolder ? `<p>${t.holder(esc(d.holder_name))}</p>` : ""}<p>${t.ar}</p><p style="background:#fff4e8;border:1px solid #f5c897;border-radius:8px;padding:10px 12px">${t.confirm}</p>${helperBox(lg, origin)}`;
}

// lang: "vi" | "en" | "bi"
export function buildRightsMail(lang, ctx) {
  const lg = lang === "en" || lang === "bi" ? lang : "vi";
  const wrap = (inner) => `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${inner}</div>`;
  const html = lg === "bi" ? wrap(block("vi", ctx) + `<hr style="border:none;border-top:1px solid #ddd;margin:16px 0">` + block("en", ctx)) : wrap(block(lg, ctx));
  const title = ctx.d.song_title;
  const subject = (lg === "bi" ? `VIEENT — Bản khai báo bản quyền / Copyright declaration: ${title}` : T[lg].subject(title)).slice(0, 150);
  return { subject, html };
}
