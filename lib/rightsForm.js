// Round 633 — shared pieces of the public rights-declaration form (browser + server).
import { composerError } from "./personName";
import { L, LE, getLang } from "./i18n";
// the small "(Master Rights)" line under a right: not needed in English-only mode, where the main label already is the English name
export const rsub = (x) => (getLang() === "en" ? "" : `(${x.en})`);
export const RIGHTS = [
  { key: "master", get vi() { return L("Quyền Bản ghi"); }, en: "Master Rights", checklist: "master" },
  { key: "performing", get vi() { return L("Quyền Biểu diễn"); }, en: "Performing Rights", checklist: "vocal" },
  { key: "publishing", get vi() { return L("Quyền Tác giả"); }, en: "Publishing Rights", checklist: "author" },
];
// PDF page geometry shared by the drawing code and the Dropbox Sign signature field (mock-up units; the page is 595 pt wide).
export const PDF_MW = 1660;
export const PDF_MH = 2344;            // normal page
export const PDF_MH_HOLDER = 2560;     // taller page when a right holder must sign (extra band at the bottom)
export const AUDIT_H = 960;             // extra band at the bottom with the verification record (Round 639)
export const HOLDER_BOX = { x: 700, y: 2440, w: 829, h: 100 };
export const META_FIELDS = [
  { key: "song_title", get label() { return L("Tên sản phẩm / Product title"); } },
  { key: "composer", get label() { return L("Sáng tác / Composer"); } },
  { key: "performer", get label() { return L("Nghệ sĩ trình bày / Main artist"); } },
  { key: "producer", get label() { return L("Nhà sản xuất / Producer"); } },
  { key: "mixer", get label() { return L("Người phối âm / Mixer"); } },
];
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);

// Returns { ok:true, data } or { ok:false, error } (Vietnamese messages, shown to the submitter).
// Round 731 — collects EVERY problem (not just the first): { ok:false, error: first message, errors:[{ key, error }], data }.
// `key` says which block of the form it belongs to (the page scrolls to it): meta | rights | platforms | term | holder | sender.
export function cleanDeclaration(input) {
  const i = input || {};
  const errors = [];
  const bad = (key, error) => errors.push({ key, error });
  // "Có thời hạn" = two date pickers (from / to); stored as one readable string in term_note (no new column)
  const isoOk = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x));
  const vn = (x) => x.split("-").reverse().join("/");
  const tf = isoOk(str(i.term_from, 10)) ? str(i.term_from, 10) : "", tt = isoOk(str(i.term_to, 10)) ? str(i.term_to, 10) : "";
  if (i.term === "limited" && tf && tt && tf > tt) bad("term", LE("Thời hạn đăng tải: ngày bắt đầu phải trước ngày kết thúc."));
  if (i.term === "limited" && !(tf && tt) && !str(i.term_note, 200)) bad("term", LE("Thời hạn đăng tải: vui lòng chọn cả ngày bắt đầu và ngày kết thúc."));   // Round 774: "Có thời hạn" needs its period (it is printed on the PDF)
  const termNote = i.term === "limited" && (tf || tt) ? (tf && tt ? `${vn(tf)} – ${vn(tt)}` : tf ? L("Từ {0}", vn(tf)) : L("Đến {0}", vn(tt))) : str(i.term_note, 200);
  const data = {
    song_title: str(i.song_title, 200), composer: str(i.composer, 200), performer: str(i.performer, 200),
    producer: str(i.producer, 200), mixer: str(i.mixer, 200),
    owned: {}, licensed: {},
    // Round 735: the uploaded proof picture (Drive link) is added to the proof text as its own line, so the PDF / email / ticket show it as a link
    proof: [str(i.proof, 1000), /^https?:\/\/\S+$/i.test(str(i.proof_image, 500)) ? L("Ảnh minh chứng: ") + str(i.proof_image, 500) : ""].filter(Boolean).join("\n").slice(0, 1000),
    platforms: i.platforms === "all" || i.platforms === "some" ? i.platforms : "",
    platforms_note: str(i.platforms_note, 300),
    term: i.term === "perpetual" || i.term === "limited" ? i.term : "",
    term_note: termNote,
    signer_name: str(i.signer_name, 120), signer_role: str(i.signer_role, 120),
    licensed_until: {},
    holder_name: str(i.holder_name, 120),
    holder_email: str(i.holder_email, 120),
    contact_email: str(i.contact_email, 120),
  };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(data.contact_email)) bad("sender", LE("Vui lòng nhập email hợp lệ của bạn — mã xác nhận sẽ được gửi về email này."));
  if (!data.song_title) bad("meta", LE("Vui lòng nhập tên bài hát."));
  { const ce = composerError(data.composer); if (ce) bad("meta", ce); }
  const missing = [];
  for (const r of RIGHTS) {
    data.owned[r.key] = !!i.owned?.[r.key];
    data.licensed[r.key] = !!i.licensed?.[r.key];
    const until = str(i.licensed_until?.[r.key], 10);
    if (data.licensed[r.key] && /^\d{4}-\d{2}-\d{2}$/.test(until) && !isNaN(Date.parse(until))) data.licensed_until[r.key] = until;
    if (data.owned[r.key] && data.licensed[r.key]) bad("rights", LE("{0}: chỉ chọn \"sở hữu\" hoặc \"được cấp phép\", không chọn cả hai.", r.vi));
    if (!data.owned[r.key] && !data.licensed[r.key]) missing.push(r.vi);
  }
  if (missing.length) bad("rights", LE("Thiếu xác nhận cho {0}. Phải xác nhận đủ 3 quyền.", missing.join(", ")));
  const anyLicensed = RIGHTS.some((r) => data.licensed[r.key]);
  // right-holder e-signature (Dropbox Sign) is OPTIONAL: both fields filled = a signing request is sent, both empty = skipped
  if ((data.holder_name || data.holder_email) && (!data.holder_name || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(data.holder_email))) bad("holder", LE("Chủ sở hữu ký điện tử: nhập đủ họ tên và email hợp lệ, hoặc để trống cả hai."));
  if (!anyLicensed) { data.holder_name = ""; data.holder_email = ""; }
  if (anyLicensed && !data.platforms) bad("platforms", LE("Vui lòng chọn nền tảng được cấp phép."));
  if (!data.term) bad("term", LE("Vui lòng chọn thời hạn đăng tải bản ghi."));
  if (!data.signer_name) data.signer_name = data.performer || data.composer || "";   // the mock-up has no separate name field
  if (errors.length) return { ok: false, error: errors[0].error, errors, data };
  return { ok: true, data };
}
