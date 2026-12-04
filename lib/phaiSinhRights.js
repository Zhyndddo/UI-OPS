// Round 761 — "Tác quyền" for the public Phái sinh form: the same three rights as /newproject (Master / Performing / Publishing), declared once for the whole
// form and optionally overridden per version. Shared by browser + server (no React here). The ticket's Tác Quyền text is built in the same layout
// as the internal ticket form's checklist (Owner / Validity / Contract / Fully held per right).
import { RIGHTS } from "./rightsForm";

const str = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const iso = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(Date.parse(v)) ? String(v) : "");
const url = (v) => (/^https?:\/\/\S+$/i.test(str(v, 500)) ? str(v, 500) : "");
export const emptyRights = () => ({ owned: {}, licensed: {}, proof: "", proof_image: "", platforms: "", platforms_note: "", term: "", term_from: "", term_to: "" });

export function cleanRights(i) {
  const x = i && typeof i === "object" ? i : {};
  const r = emptyRights();
  for (const k of RIGHTS) {
    r.owned[k.key] = x.owned?.[k.key] === true;   // both ticked is kept as sent: rightsErrors reports it
    r.licensed[k.key] = x.licensed?.[k.key] === true;
  }
  r.proof = str(x.proof, 600); r.proof_image = url(x.proof_image);
  r.platforms = x.platforms === "all" || x.platforms === "some" ? x.platforms : "";
  r.platforms_note = r.platforms === "some" ? str(x.platforms_note, 300) : "";
  r.term = x.term === "perpetual" || x.term === "limited" ? x.term : "";
  r.term_from = r.term === "limited" ? iso(x.term_from) : ""; r.term_to = r.term === "limited" ? iso(x.term_to) : "";
  return r;
}
// does this (per-version) rights object hold anything? empty = "same as the shared block"
export const rightsUsed = (r) => !!r && !!(r.proof || r.proof_image || r.platforms || r.term || RIGHTS.some((k) => r.owned?.[k.key] || r.licensed?.[k.key]));
export const effRights = (d, t) => (rightsUsed(t?.rights) ? t.rights : d.rights);

// list of problems (already translated through `LEf`); [] = complete
export function rightsErrors(r, LEf) {
  const out = [];
  const missing = [];
  for (const k of RIGHTS) {
    if (r.owned[k.key] && r.licensed[k.key]) out.push(LEf("{0}: chỉ chọn \"sở hữu\" hoặc \"được cấp phép\", không chọn cả hai.", k.vi));
    if (!r.owned[k.key] && !r.licensed[k.key]) missing.push(k.vi);
  }
  if (missing.length) out.push(LEf("Thiếu xác nhận cho {0}. Phải xác nhận đủ 3 quyền.", missing.join(", ")));
  if (RIGHTS.some((k) => r.licensed[k.key]) && !r.platforms) out.push(LEf("Vui lòng chọn nền tảng được cấp phép."));
  if (!r.term) out.push(LEf("Vui lòng chọn thời hạn đăng tải bản ghi."));
  if (r.term === "limited" && r.term_from && r.term_to && r.term_from > r.term_to) out.push(LEf("Thời hạn đăng tải: ngày bắt đầu phải trước ngày kết thúc."));
  return out;
}

const BLOCKS = { master: "Quyền nhà xuất bản (quyền liên quan) - BẢN GHI", performing: "Quyền của người biểu diễn (quyền liên quan) - NGHỆ SĨ BIỂU DIỄN", publishing: "Quyền tác giả - TÁC GIẢ SÁNG TÁC" };
const vn = (d) => String(d || "").split("-").reverse().join("/");
const termText = (r) => (r.term === "perpetual" ? "Không thời hạn" : r.term === "limited" ? (r.term_from && r.term_to ? `${r.term_from} → ${r.term_to}` : r.term_from ? `${r.term_from} →` : r.term_to ? `→ ${r.term_to}` : "Có thời hạn") : "");
const sender = (d) => `Người gửi form${d.label ? ` (label ${d.label})` : ""}`;

// the text saved as the ticket's "Tác Quyền" (same layout as the internal ticket's checklist text)
export function tacQuyenText(d, t) {
  const r = effRights(d, t);
  const blocks = RIGHTS.map((k) => {
    const lines = [];
    if (r.owned[k.key]) lines.push(`Owner: ${sender(d)} — sở hữu`);
    else if (r.licensed[k.key]) lines.push(`Owner: Chủ sở hữu khác — cấp phép cho ${sender(d)}`);
    const tt = termText(r); if (tt) lines.push(`Validity: ${tt}`);
    const proof = [r.proof, r.proof_image].filter(Boolean).join(" ");
    if (r.licensed[k.key] && proof) lines.push(`Contract: ${proof}`);
    if (r.owned[k.key] || r.licensed[k.key]) lines.push(`Fully held: ${r.owned[k.key] ? "Yes" : "No"}`);
    return lines.length ? `${BLOCKS[k.key]}\n${lines.join("\n")}` : null;
  }).filter(Boolean);
  const extra = [];
  if (RIGHTS.some((k) => r.licensed[k.key])) extra.push(`Nền tảng được cấp phép: ${r.platforms === "all" ? "Tất cả các nền tảng" : r.platforms_note || "Một số nền tảng theo thỏa thuận"}`);
  if (t?.rights_note) extra.push(`Ghi chú quyền: ${t.rights_note}`);
  extra.push("(Khai báo qua form công khai)");
  return [...blocks, extra.join("\n")].join("\n\n");
}
// short one-line summary (inbox, email, log sheet)
export function rightsSummary(r) {
  const own = RIGHTS.filter((k) => r.owned[k.key]).map((k) => k.vi), lic = RIGHTS.filter((k) => r.licensed[k.key]).map((k) => k.vi);
  return { owned: own.join(", "), licensed: lic.join(", "), term: termText(r) ? termText(r).replace(/(\d{4}-\d{2}-\d{2})/g, vn) : "", platforms: r.platforms === "all" ? "Tất cả" : r.platforms === "some" ? r.platforms_note || "Một số" : "" };
}
