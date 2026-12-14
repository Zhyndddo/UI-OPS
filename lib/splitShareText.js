// Round 808 — the % each label gets in a split share (releases.split_share_entries: [{ percentage, shared_label, scope }]), as plain text.
// Used by the Splitshare ticket list and by the Telegram notice.
const pct = (v) => String(v == null ? "" : v).replace(/%/g, "").trim();
export function splitShareParts(entries) {
  return (Array.isArray(entries) ? entries : [])
    .filter((e) => e && (String(e.shared_label || "").trim() || pct(e.percentage)))
    .map((e) => ({ label: String(e.shared_label || "").trim() || "?", pct: pct(e.percentage), scope: e.scope === "include_derivative" ? "include_derivative" : "only_new_release" }));
}
// "Label A 85% · Label B 15%"  (+ the total when it is not 100, + a note when it also covers derivatives)
export function splitShareLine(entries) {
  const parts = splitShareParts(entries);
  if (!parts.length) return "";
  const sum = parts.reduce((a, p) => a + (Number(String(p.pct).replace(",", ".")) || 0), 0);
  const base = parts.map((p) => `${p.label} ${p.pct ? p.pct + "%" : "?"}`).join(" · ");
  const odd = parts.every((p) => p.pct !== "" && !Number.isNaN(Number(String(p.pct).replace(",", ".")))) && Math.abs(sum - 100) > 0.001 ? ` (tổng ${Math.round(sum * 100) / 100}%)` : "";
  const deriv = parts.some((p) => p.scope === "include_derivative") ? " · gồm bản phái sinh" : "";
  return base + odd + deriv;
}
