// Round 751 — Friday: products that still have no rights declaration (pending/confirmed). Used by /norights (AR group + DM)
// and by the weekly nudge (/api/cron/rights-nudge). Window: released up to 45 days ago or coming in the next 60 days.
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const vnToday = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(new Date(iso + "T00:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
const dmy = (iso) => (iso ? iso.split("-").reverse().slice(0, 2).join("/") : "—");

export async function noRightsRows(db, { pastDays = 45, futureDays = 60 } = {}) {
  const today = vnToday();
  const { data: rs, error } = await db.from("releases").select("id, did, title, main_artist, release_date")
    .gte("release_date", addDays(today, -pastDays)).lte("release_date", addDays(today, futureDays)).order("release_date", { ascending: true }).limit(3000);
  if (error) throw new Error(error.message);
  const have = new Set();
  const ids = (rs || []).map((r) => r.id);
  for (let i = 0; i < ids.length; i += 300) {
    const { data: d } = await db.from("rights_declarations").select("release_id").in("status", ["pending", "confirmed"]).in("release_id", ids.slice(i, i + 300));
    for (const x of d || []) have.add(x.release_id);
  }
  return (rs || []).filter((r) => !have.has(r.id)).map((r) => ({ ...r, past: r.release_date < today }));
}

export function noRightsHtml(rows, { limit = 15, title = "📝 Chưa có xác nhận bản quyền" } = {}) {
  if (!rows.length) return `<b>${title}</b>\n✅ Không có sản phẩm nào đang thiếu (45 ngày qua → 60 ngày tới).`;
  const up = rows.filter((r) => !r.past), past = rows.filter((r) => r.past);
  const line = (r) => `• ${dmy(r.release_date)} · ${esc(r.main_artist || "?")} – ${esc(r.title || "?")}${r.did ? ` (${esc(r.did)})` : ""}`;
  const shown = [...up, ...past].slice(0, limit);
  const L = [`<b>${title}</b>`, `${rows.length} sản phẩm (${up.length} sắp phát hành, ${past.length} đã phát hành) — khoảng 45 ngày qua → 60 ngày tới.`, ""];
  if (shown.some((r) => !r.past)) L.push("<b>Sắp phát hành</b>", ...shown.filter((r) => !r.past).map(line), "");
  if (shown.some((r) => r.past)) L.push("<b>Đã phát hành</b>", ...shown.filter((r) => r.past).map(line), "");
  if (rows.length > shown.length) L.push(`…và ${rows.length - shown.length} sản phẩm nữa.`);
  L.push("Link gửi nghệ sĩ: Dashboard → nút Missing rights (xuất file).");
  return L.join("\n").trim();
}
