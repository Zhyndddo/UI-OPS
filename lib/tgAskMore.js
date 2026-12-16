// Round 836 — more questions Friday can answer with /ask (rules only, app data only, nothing invented). Called by askFriday before the "one release by name" search.
//   "bài sắp ra của <nghệ sĩ>" / "<nghệ sĩ> có bài nào" / "bài của <nghệ sĩ>"  -> that artist's upcoming + latest releases
//   "ticket <bài>" / "ticket của <bài>"                                         -> open tickets of that release
//   "label <tên> có hợp đồng chưa"                                              -> contract / hợp tác tags of that label
//   "upload youtube hôm nay | ngày mai | tuần này | tuần sau"                   -> the Upload YouTube calendar (Round 834)
//   "<bài> bị dừng chưa" / "bài nào đang pending"                               -> products on hold / cancelled
import { norm } from "./chatParse";
import { allReleases, releaseUrl, searchReleases } from "./tgTags";
import { todayUTC } from "./digestData";
import { anyHopTacDone, hopTacTagStatus, HOP_TAC_TICKET_TYPE } from "./labelHopTacStatus";
import { statusLabel } from "./youtubeUpload";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dmy = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().slice(0, 2).join("/") : "?");
const DONE = ["COMPLETE", "CANCELED", "CANCEL", "REFUND", "Hoàn thành", "Từ chối", "Hủy"];

export async function askMore(db, q, rg) {
  // 1) Upload YouTube calendar
  if (/\b(youtube|ytb)\b/.test(q) && /\b(upload|dang|lich|set up|setup)\b/.test(q) && rg) {
    const { data: tab } = await db.from("ticket_tabs").select("id").eq("key", "upload_youtube").maybeSingle();
    if (!tab) return "Mình chưa thấy ticket Upload YouTube trong app (cần chạy SQL Round 834).";
    const { data } = await db.from("tickets").select("id, status, data, deadline").eq("tab_id", tab.id).is("deleted_at", null).limit(500);
    const rows = (data || []).filter((t) => { const d = String(t.data?.date || t.deadline || "").slice(0, 10); return d && d >= rg.from && d <= rg.to && t.status !== "CANCELED"; })
      .sort((a, b) => String(a.data?.date || a.deadline).localeCompare(String(b.data?.date || b.deadline)) || String(a.data?.time || "").localeCompare(String(b.data?.time || "")));
    if (!rows.length) return `Không có video YouTube nào cần upload ${rg.label} (${dmy(rg.from)}${rg.from !== rg.to ? "–" + dmy(rg.to) : ""}).`;
    const L = [`<b>▶️ Upload YouTube ${rg.label}</b> — ${rows.length} video`];
    rows.forEach((t) => { const d = t.data || {}; L.push(`• ${dmy(d.date || t.deadline)}${d.time ? " " + esc(d.time) : ""} · ${d.channel ? esc(d.channel) + " · " : ""}${esc(d.title || "(không tên)")}${d.is_premiere ? " ★" : ""} — ${esc(statusLabel(d.video_status))}${d.is_send ? " ✓ đã gửi nhóm" : ""}`); });
    return L.join("\n");
  }

  // 2) label contract
  const lm = /\blabel ([a-z0-9 .&'-]+?) (?:co )?(?:hop dong|hd|ky hop dong|da ky)/.exec(q) || /\bhop dong (?:cua )?label ([a-z0-9 .&'-]+?)(?: chua| the nao| ra sao)? $/.exec(q);
  if (lm) {
    const toks = lm[1].trim().split(" ").filter(Boolean);
    const { data } = await db.from("labels").select("label_name, contract_signed, hop_tac, hop_tac_status").limit(3000);
    const hits = (data || []).filter((l) => toks.every((t) => ` ${norm(l.label_name).replace(/^hd /, "")} `.includes(` ${t} `))).slice(0, 5);
    if (!hits.length) return `Mình không tìm thấy label "${esc(lm[1].trim())}".`;
    return hits.map((l) => {
      const pending = /^hd\b/.test(norm(l.label_name));
      const tags = Object.keys(HOP_TAC_TICKET_TYPE).map((tag) => { const s = hopTacTagStatus(l, tag); return `${tag}: ${s === "done" ? "✅ xong" : s === "pending" ? "⏳ đang làm ticket" : "—"}`; });
      return [`<b>${esc(l.label_name)}</b>`, `• Hợp đồng: ${l.contract_signed || anyHopTacDone(l) ? "✅ đã ký" : pending ? "⚠️ chưa ký (tên còn tiền tố HĐ)" : "chưa đánh dấu đã ký"}`, `• Hợp tác: ${tags.join(" · ")}`].join("\n");
    }).join("\n\n");
  }

  // 3) open tickets of one release
  const tm = /^ (?:ticket|tickets) (?:cua |cho |bai )*(.+?) $/.exec(q) || /^ (.+?) (?:con |dang )?(?:ticket|tickets) (?:nao|gi|nao dang mo)? ?$/.exec(q);
  if (tm) {
    const found = await searchReleases(db, tm[1]);
    if (!found.length) return `Mình không tìm thấy bài "${esc(tm[1].trim())}".`;
    const r = found[0];
    const { data: rel } = await db.from("releases").select("did, title").eq("id", r.id).maybeSingle();
    if (!rel?.did) return `<b>${esc(r.title)}</b> chưa có DID nên mình chưa nối được ticket.`;
    const { data: t1 } = await db.from("tickets").select("id, tab_id, status, data, deleted_at").is("deleted_at", null).eq("data->>releaseId", rel.did).limit(200);
    const { data: t2 } = await db.from("tickets").select("id, tab_id, status, data, deleted_at").is("deleted_at", null).eq("data->>relatedDid", rel.did).limit(200);
    const all = [...new Map([...(t1 || []), ...(t2 || [])].map((t) => [t.id, t])).values()].filter((t) => !DONE.includes(t.status));
    const { data: tabs } = await db.from("ticket_tabs").select("id, label").in("id", [...new Set(all.map((t) => t.tab_id))]);
    const tl = Object.fromEntries((tabs || []).map((x) => [x.id, x.label]));
    if (!all.length) return `<b><a href="${releaseUrl(r.id)}">${esc(rel.title)}</a></b> — không còn ticket nào đang mở. 🎉`;
    return [`<b><a href="${releaseUrl(r.id)}">${esc(rel.title)}</a></b> — ${all.length} ticket đang mở`, ...all.slice(0, 20).map((t) => `• ${esc(tl[t.tab_id] || "Ticket")}: ${esc(t.status)}`)].join("\n");
  }

  // 4) products on hold / cancelled
  if (/\b(pending|tam dung|bi dung|bi huy|dang dung)\b/.test(q) && /\b(bai|release|san pham|du an)\b/.test(q) && q.trim().split(" ").length <= 7) {
    const { data } = await db.from("releases").select("id, title, main_artist, cancel_reason, hold_status, cancelled_at").not("cancelled_at", "is", null).order("cancelled_at", { ascending: false }).limit(25);
    if (!data?.length) return "Hiện không có sản phẩm nào bị tạm dừng hay huỷ.";
    return [`<b>⏸ Sản phẩm đang dừng / huỷ — ${data.length}</b> (mới nhất trước)`, ...data.map((r) => `• ${r.hold_status === "pending" ? "⏸" : "🛑"} <a href="${releaseUrl(r.id)}">${esc(r.title)}</a>${r.main_artist ? " — " + esc(r.main_artist) : ""}${r.cancel_reason ? ": " + esc(String(r.cancel_reason).replace(/^\[PENDING\]\s*/, "").slice(0, 80)) : ""}`)].join("\n");
  }

  // 5) one artist's releases
  const am = /\bbai (?:sap ra |moi nhat |moi |da ra )?cua (.+?) $/.exec(q) || /^ (.+?) (?:sap ra|co|da ra) bai (?:nao|gi)(?: roi)? $/.exec(q) || /\btat ca bai cua (.+?) $/.exec(q);
  if (am) {
    const toks = am[1].trim().split(" ").filter(Boolean);
    const rows = (await allReleases(db)).filter((r) => toks.every((t) => ` ${norm(r.main_artist)} `.includes(` ${t} `)));
    if (!rows.length) return null;   // maybe it was a song title: let the release search try
    const today = todayUTC();
    const up = rows.filter((r) => r.release_date && r.release_date >= today).sort((a, b) => a.release_date.localeCompare(b.release_date));
    const past = rows.filter((r) => !r.release_date || r.release_date < today).slice(0, 5);
    const L = [`<b>🎤 ${esc(am[1].trim())}</b> — ${rows.length} bài trong app`];
    if (up.length) { L.push("", "<b>Sắp phát hành</b>"); up.slice(0, 8).forEach((r) => L.push(`• ${dmy(r.release_date)} <a href="${releaseUrl(r.id)}">${esc(r.title)}</a>`)); } else L.push("", "Chưa có bài nào sắp phát hành.");
    if (past.length) { L.push("", "<b>Gần đây nhất</b>"); past.forEach((r) => L.push(`• ${dmy(r.release_date)} <a href="${releaseUrl(r.id)}">${esc(r.title)}</a>`)); }
    return L.join("\n");
  }
  return null;
}
