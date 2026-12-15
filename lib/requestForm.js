// Round 823 — shared by the public form (/newrequest), its API and the AR inbox: the three request kinds and their server-side cleaning.
export const REQUEST_KINDS = {
  manual_claim: { vi: "Manual claim", sub: "Claim tay các link vi phạm / UGC của một bài.", ticket: "manual_claim" },
  takedown: { vi: "Gỡ bài (takedown)", sub: "Yêu cầu gỡ một bài / video khỏi nền tảng.", ticket: "khac" },
  other: { vi: "Yêu cầu khác", sub: "Bất kỳ yêu cầu nào không thuộc hai loại trên.", ticket: "khac" },
};
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const s = (v, n) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);

export function cleanRequestForm(f) {
  if (!f || typeof f !== "object") return { ok: false, error: "Form trống." };
  const kind = String(f.kind || "");
  if (!REQUEST_KINDS[kind]) return { ok: false, error: "Vui lòng chọn loại yêu cầu." };
  const d = { kind, label: s(f.label, 160), sender_name: s(f.sender_name, 120), sender_role: s(f.sender_role, 120), contact_email: s(f.contact_email, 160).toLowerCase() };
  if (!d.label) return { ok: false, error: "Vui lòng nhập Label." };
  if (d.sender_name.length < 2) return { ok: false, error: "Vui lòng nhập tên người gửi." };
  if (!d.sender_role) return { ok: false, error: "Vui lòng chọn vai trò của bạn." };
  if (!EMAIL_RE.test(d.contact_email)) return { ok: false, error: "Vui lòng nhập email liên hệ hợp lệ." };
  d.ten_bai = s(f.ten_bai, 200); d.artist = s(f.artist, 200); d.url = s(f.url, 4000); d.claim_timestamp = s(f.claim_timestamp, 200);
  d.reason = s(f.reason, 300); d.title = s(f.title, 200); d.note = s(f.note, 4000);
  if (kind === "other") { if (!d.title) return { ok: false, error: "Vui lòng nhập tiêu đề yêu cầu." }; if (!d.note) return { ok: false, error: "Vui lòng mô tả chi tiết yêu cầu." }; }
  else {
    if (!d.ten_bai) return { ok: false, error: "Vui lòng nhập tên bài." };
    if (!d.artist) return { ok: false, error: "Vui lòng nhập nghệ sĩ." };
    if (!d.url) return { ok: false, error: kind === "takedown" ? "Vui lòng dán link cần gỡ." : "Vui lòng dán link cần claim." };
    if (kind === "takedown" && !d.reason) return { ok: false, error: "Vui lòng ghi lý do gỡ bài." };
  }
  return { ok: true, data: d };
}
export const requestCode = (id) => "RQ-" + String(id || "").replace(/-/g, "").slice(0, 8).toUpperCase();
export const requestTitle = (p) => (p.kind === "other" ? p.title : `${p.ten_bai} — ${p.artist}`);
