import { RIGHTS } from "./rightsForm";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const CONFIRM_SENTENCE = "T\xF4i x\xE1c nh\u1EADn th\xF4ng tin khai b\xE1o \u0111\u1EA7y \u0111\u1EE7 v\xE0 ch\xEDnh x\xE1c";
export const notifyEmails = () => (process.env.RIGHTS_NOTIFY_EMAILS || "leader@vieent.vn,ar@vieent.com").split(",").map((x) => x.trim()).filter(Boolean);
const T = {
  vi: {
    subject: (t) => `VIEENT \u2014 B\u1EA3n khai b\xE1o b\u1EA3n quy\u1EC1n: ${t}`,
    got: (t) => `VIEENT \u0111\xE3 nh\u1EADn khai b\xE1o b\u1EA3n quy\u1EC1n cho ca kh\xFAc <b>${t}</b>. B\u1EA3n PDF \u0111\xEDnh k\xE8m email n\xE0y.`,
    replaced: (r) => `Khai b\xE1o n\xE0y <b>thay th\u1EBF</b> khai b\xE1o tr\u01B0\u1EDBc \u0111\xF3 c\u1EE7a b\xE0i h\xE1t. L\xFD do: ${r}`,
    holder: (h) => `Ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n (${h}) s\u1EBD nh\u1EADn email y\xEAu c\u1EA7u k\xFD x\xE1c nh\u1EADn.`,
    ar: "B\u1ED9 ph\u1EADn AR s\u1EBD ki\u1EC3m tra v\xE0 x\xE1c nh\u1EADn. L\u01B0u \xFD: thi\u1EBFu x\xE1c nh\u1EADn n\xE0o, b\xE0i h\xE1t s\u1EBD ch\u01B0a \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.",
    confirm: `Xin h\xE3y nh\u1EA5n n\xFAt <b>Tr\u1EA3 l\u1EDDi t\u1EA5t c\u1EA3</b>, v\xE0 \u0111i\u1EC1n n\u1ED9i dung "<b>${CONFIRM_SENTENCE}</b>"`,
    helper: "C\xE2u c\u1EA7n g\u1EEDi (b\xF4i \u0111en b\u1EB1ng c\xE1ch b\u1EA5m 3 l\u1EA7n r\u1ED3i Ctrl/Cmd + C):",
    copy: "B\u1EA5m v\xE0o \u0111\xE2y \u0111\u1EC3 sao ch\xE9p",
    rows: { song: "B\xE0i h\xE1t", composer: "S\xE1ng t\xE1c", performer: "Tr\xECnh b\xE0y", producer: "Producer", mixer: "Mixer", owned: "Quy\u1EC1n s\u1EDF h\u1EEFu", licensed: "Quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p", platforms: "N\u1EC1n t\u1EA3ng", term: "Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i", sender: "Ng\u01B0\u1EDDi g\u1EEDi", role: "Ch\u1EE9c v\u1EE5" },
    all: "T\u1EA5t c\u1EA3",
    some: "M\u1ED9t s\u1ED1",
    perpetual: "V\u0129nh vi\u1EC5n",
    limited: "C\xF3 th\u1EDDi h\u1EA1n",
    rightName: (r) => r.vi
  },
  en: {
    subject: (t) => `VIEENT \u2014 Copyright declaration: ${t}`,
    got: (t) => `VIEENT has received the copyright declaration for the song <b>${t}</b>. The PDF is attached to this email.`,
    replaced: (r) => `This declaration <b>replaces</b> the song's earlier declaration. Reason: ${r}`,
    holder: (h) => `The rights holder (${h}) will receive an email asking for their signature.`,
    ar: "The AR team will review and confirm it. Note: until every confirmation is in, the song cannot be released.",
    confirm: `Please press <b>Reply all</b> and write: "<b>${CONFIRM_SENTENCE}</b>" (I confirm the declared information is complete and accurate to the facts)`,
    helper: "The sentence to send (triple-click to select, then Ctrl/Cmd + C):",
    copy: "Click here to copy it",
    rows: { song: "Song", composer: "Composer", performer: "Performer", producer: "Producer", mixer: "Mixer", owned: "Rights owned", licensed: "Rights licensed", platforms: "Platforms", term: "Term", sender: "Sender", role: "Role" },
    all: "All platforms",
    some: "Some",
    perpetual: "Perpetual",
    limited: "Limited term",
    rightName: (r) => r.en || r.vi
  }
};
export const rightsRefCode = (id) => id ? "RD-" + String(id).replace(/-/g, "").slice(0, 8).toUpperCase() : "";
function table(d, lg) {
  const t = T[lg];
  const list = (o) => RIGHTS.filter((r) => o?.[r.key]).map((r) => t.rightName(r)).join(", ") || "\u2014";
  const rows = [
    ...rightsRefCode(d.id) ? [[lg === "en" ? "Reference code" : "M\xE3 tham chi\u1EBFu", rightsRefCode(d.id)]] : [],
    [t.rows.song, d.song_title],
    [t.rows.composer, d.composer],
    [t.rows.performer, d.performer],
    [t.rows.producer, d.producer],
    [t.rows.mixer, d.mixer],
    [t.rows.owned, list(d.owned)],
    [t.rows.licensed, list(d.licensed)],
    [t.rows.platforms, d.platforms === "all" ? t.all : d.platforms_note || t.some],
    [t.rows.term, d.term === "perpetual" ? t.perpetual : `${t.limited} ${d.term_note || ""}`.trim()],
    [t.rows.sender, d.signer_name],
    [t.rows.role, d.signer_role]
  ];
  return `<table style="border-collapse:collapse;font-size:13px;margin:8px 0">${rows.map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;color:#666">${k}</td><td style="padding:3px 0"><b>${esc(v || "\u2014")}</b></td></tr>`).join("")}</table>`;
}
function helperBox(lg, origin) {
  const t = T[lg];
  const link = origin ? `<div style="margin-top:8px"><a href="${esc(origin)}/khai-bao/sao-chep?l=${lg === "en" ? "en" : "vi"}" style="color:#c2410c;font-weight:bold">\u{1F4CB} ${t.copy}</a></div>` : "";
  return `<div style="margin:10px 0;padding:12px 14px;background:#fffaf5;border:1px solid #f5c897;border-radius:8px"><div style="font-size:12px;color:#777;margin-bottom:6px">${t.helper}</div><div style="padding:10px 12px;background:#fff;border:1px dashed #e8620c;border-radius:6px;font-size:15px;font-weight:bold;color:#111;-webkit-user-select:all;user-select:all">${CONFIRM_SENTENCE}</div>${link}</div>`;
}
function block(lg, { d, replaced, reason, needsHolder, origin }) {
  const t = T[lg];
  return `<p>${t.got(esc(d.song_title))}</p>${table(d, lg)}${replaced ? `<p>${t.replaced(esc(reason))}</p>` : ""}${needsHolder ? `<p>${t.holder(esc(d.holder_name))}</p>` : ""}<p>${t.ar}</p><p style="background:#fff4e8;border:1px solid #f5c897;border-radius:8px;padding:10px 12px">${t.confirm}</p>${helperBox(lg, origin)}`;
}
export function buildRightsMail(lang, ctx) {
  const lg = lang === "en" || lang === "bi" ? lang : "vi";
  const wrap = (inner) => `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${inner}</div>`;
  const html = lg === "bi" ? wrap(block("vi", ctx) + `<hr style="border:none;border-top:1px solid #ddd;margin:16px 0">` + block("en", ctx)) : wrap(block(lg, ctx));
  const title = ctx.d.song_title;
  const subject = (lg === "bi" ? `VIEENT \u2014 B\u1EA3n khai b\xE1o b\u1EA3n quy\u1EC1n / Copyright declaration: ${title}` : T[lg].subject(title)).slice(0, 150);
  return { subject, html };
}
export const DRAFT_CONFIRM_SENTENCE = "T\xF4i x\xE1c nh\u1EADn th\xF4ng tin tr\xEAn \u0111\xE3 \u0111\u1EA7y \u0111\u1EE7 v\xE0 ch\xEDnh x\xE1c.";
export const DRAFT_TEXT = {
  vi: {
    hello: "K\xEDnh g\u1EEDi Qu\xFD \u0111\u1ED1i t\xE1c,",
    got: "VIEENT xin x\xE1c nh\u1EADn \u0111\xE3 nh\u1EADn \u0111\u01B0\u1EE3c th\xF4ng tin do Qu\xFD \u0111\u1ED1i t\xE1c cung c\u1EA5p.",
    updated: (r) => `Th\xF4ng tin n\xE0y l\xE0 b\u1EA3n c\u1EADp nh\u1EADt v\xE0 thay th\u1EBF khai b\xE1o tr\u01B0\u1EDBc \u0111\xF3 c\u1EE7a ca kh\xFAc.${r ? ` L\xFD do c\u1EADp nh\u1EADt: ${r}.` : ""}`,
    check: "Qu\xFD \u0111\u1ED1i t\xE1c vui l\xF2ng ki\u1EC3m tra l\u1EA1i to\xE0n b\u1ED9 n\u1ED9i dung \u0111\xE3 \u0111i\u1EC1n. Sau khi ho\xE0n t\u1EA5t vi\u1EC7c ki\u1EC3m tra, Qu\xFD \u0111\u1ED1i t\xE1c b\u1EA5m ch\u1ECDn <b>\u201CTr\u1EA3 l\u1EDDi t\u1EA5t c\u1EA3\u201D (Reply All)</b> tr\xEAn lu\u1ED3ng email n\xE0y v\u1EDBi n\u1ED9i dung x\xE1c nh\u1EADn nh\u01B0 sau:",
    basis: "Vi\u1EC7c x\xE1c nh\u1EADn c\u1EE7a Qu\xFD \u0111\u1ED1i t\xE1c l\xE0 c\u01A1 s\u1EDF \u0111\u1EC3 VIEENT tri\u1EC3n khai ph\xE1t h\xE0nh d\u1EF1 \xE1n. N\u1EBFu c\xF3 b\u1EA5t k\u1EF3 th\xF4ng tin n\xE0o c\u1EA7n \u0111i\u1EC1u ch\u1EC9nh, vui l\xF2ng li\xEAn h\u1EC7 b\u1ED9 ph\u1EADn qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c c\u1EE7a VIEENT \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nhanh ch\xF3ng.",
    bye: "Tr\xE2n tr\u1ECDng c\u1EA3m \u01A1n,",
    draft: "\u0110\xC2Y L\xC0 EMAIL NH\xC1P D\xD9NG \u0110\u1EC2 KI\u1EC2M TRA N\u1ED8I DUNG \u2014 ch\u01B0a \xE1p d\u1EE5ng cho kh\xE1ch.",
    helper: "N\u1ED9i dung c\u1EA7n g\u1EEDi (b\u1EA5m 3 l\u1EA7n \u0111\u1EC3 ch\u1ECDn, r\u1ED3i Ctrl/Cmd + C):"
  },
  en: {
    hello: "Dear Partner,",
    got: "VIEENT hereby confirms receipt of the information provided by you.",
    updated: (r) => `This submission is an update and replaces the song's previous declaration.${r ? ` Reason for the update: ${r}.` : ""}`,
    check: "Please review all of the information you have filled in. Once your review is complete, please select <b>\u201CReply All\u201D</b> on this email thread with the following confirmation:",
    basis: "Your confirmation is the basis on which VIEENT proceeds with the release of the project. Should any information need to be adjusted, please contact VIEENT's partner management team for prompt support.",
    bye: "Thank you and best regards,",
    draft: "THIS IS A DRAFT EMAIL FOR REVIEW \u2014 not yet used for partners.",
    helper: "The text to send (triple-click to select, then Ctrl/Cmd + C):"
  }
};
const D = DRAFT_TEXT;
const EN_SENTENCE = "I confirm that the information above is complete and accurate.";
function draftBlock(lg, { d, variant, reason }) {
  const t = D[lg];
  const sentence = lg === "en" ? EN_SENTENCE : DRAFT_CONFIRM_SENTENCE;
  return `<p>${t.hello}</p><p>${t.got}</p>${variant === "updated" ? `<p>${t.updated(esc(reason))}</p>` : ""}${table(d, lg)}<p>${t.check}</p><div style="margin:10px 0;padding:12px 14px;background:#fffaf5;border:1px solid #f5c897;border-radius:8px"><div style="padding:10px 12px;background:#fff;border:1px dashed #e8620c;border-radius:6px;font-size:15px;font-weight:bold;color:#111;-webkit-user-select:all;user-select:all">${sentence}</div></div><br><p>${t.basis}</p><p>${t.bye}<br><b>VIEENT</b></p>`;
}
export function buildRightsMailDraft(lang, ctx) {
  const lg = lang === "en" || lang === "bi" ? lang : "vi";
  const banner = (l) => ctx.live ? "" : `<div style="background:#fff1f0;border:1px solid #f3b4b4;color:#a11;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:bold;margin-bottom:12px">${D[l].draft}</div>`;
  const inner = lg === "bi" ? banner("vi") + draftBlock("vi", ctx) + `<hr style="border:none;border-top:1px solid #ddd;margin:16px 0">` + draftBlock("en", ctx) : banner(lg) + draftBlock(lg, ctx);
  const title = ctx.d.song_title;
  const subject = lg === "en" ? `VIEENT \u2014 Confirmation of receipt: ${title}` : lg === "bi" ? `VIEENT \u2014 X\xE1c nh\u1EADn ti\u1EBFp nh\u1EADn th\xF4ng tin / Confirmation of receipt: ${title}` : `VIEENT \u2014 X\xE1c nh\u1EADn ti\u1EBFp nh\u1EADn th\xF4ng tin khai b\xE1o: ${title}`;
  return { subject: (ctx.live ? subject : `[NH\xC1P] ${subject}`).slice(0, 160), html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${inner}</div>` };
}
export const newEmailOn = () => process.env.RIGHTS_EMAIL_NEW !== "0";
export function buildRightsMailCurrent(lang, ctx) {
  return newEmailOn() ? buildRightsMailDraft(lang, { ...ctx, live: true, variant: ctx.replaced ? "updated" : "new" }) : buildRightsMail(lang, ctx);
}
