// Round 826 — the artist's request out of the partner form (release_info_forms.answers), as plain items: one line per thing Marketing may have to do.
// Shared by the "Gửi gói cho Marketing" panel (browser) and the Marketing notice (server).
import { PROJECT_KINDS, SUPPORT_PACKAGES, PROMO_FIELDS, DIRECTION_FIELDS, DESIGN_FIELDS } from "./releaseInfoForm";
const one = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const cut = (t, n) => (t.length > n ? t.slice(0, n) + "…" : t);

export function requestItems(ans) {
  if (!ans || typeof ans !== "object") return [];
  const out = [];
  const kind = PROJECT_KINDS.find((k) => k.key === ans.project_kind);
  if (kind) out.push({ key: "kind", text: `Loại dự án: ${kind.label}` });
  const pk = SUPPORT_PACKAGES.find((p) => p.key === ans.support_package);
  if (pk) out.push({ key: "package", text: `Gói hỗ trợ đề xuất: ${pk.label}` });
  PROMO_FIELDS.forEach((f) => { const v = one(ans.promo && ans.promo[f.key]); if (v) out.push({ key: "promo_" + f.key, text: `${f.label}: ${cut(v, 160)}` }); });
  DESIGN_FIELDS.forEach((f) => { const v = one(ans.design && ans.design[f.key]); if (v) out.push({ key: "design_" + f.key, text: `${f.label}: ${cut(v, 160)}` }); });
  DIRECTION_FIELDS.forEach((f) => { const v = one(ans.direction && ans.direction[f.key]); if (v) out.push({ key: "dir_" + f.key, text: `${f.label}: ${cut(v, 220)}` }); });
  const note = one(ans.note);   // Round 828 — the artist's own free note
  if (note) out.push({ key: "note", text: `Ghi chú của nghệ sĩ: ${cut(note, 400)}` });
  return out;
}
