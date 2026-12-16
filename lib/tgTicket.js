// Round 838 — "/ticket" in the Friday group: make a Manual claim or Report Conflict ticket from chat.
//   /ticket claim <bài> <link> [<link>…] [- ghi chú]
//   /ticket conflict <bài> <link bị xung đột> [<link chính thức>] [- ghi chú]
// Friday shows a card (song, links, note) with ✅ / ❌. Only a person who has /link-ed their app account can press ✅; the ticket then uses the
// SAME data mapping as the public /newrequest form (lib/requestForm.js buildRequestTicketData), the requester is the person who pressed, and the
// PIC is the AR of that song. Tickets raise the usual Telegram notice through the DB trigger.
import { norm } from "./chatParse";
import { searchReleases, releaseUrl } from "./tgTags";
import { REQUEST_KINDS, buildRequestTicketData } from "./requestForm";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const TICKET_USAGE = "Cách dùng:\n<code>/ticket claim Tên bài https://link1 https://link2 - ghi chú</code>\n<code>/ticket conflict Tên bài https://link-bị-xung-đột https://link-chính-thức - ghi chú</code>\nMình hỏi lại trước khi tạo; chỉ người đã /link tài khoản app mới bấm xác nhận được.";
const KEYWORDS = [["bao xung dot", "report_conflict"], ["report conflict", "report_conflict"], ["manual claim", "manual_claim"], ["xung dot", "report_conflict"], ["conflict", "report_conflict"], ["claim", "manual_claim"], ["mc", "manual_claim"]];
const platformOf = (u) => /tiktok\.com/i.test(u) ? "TikTok" : /youtu(\.be|be\.com)/i.test(u) ? "YouTube" : /facebook\.com|fb\.(com|watch)/i.test(u) ? "Facebook" : /spotify\.com/i.test(u) ? "Spotify" : "";

export function parseTicketArgs(text) {
  const raw = String(text || "").trim();
  const words = raw.split(/\s+/);
  const head = words.slice(0, 3).map((w) => norm(w));
  const hit = KEYWORDS.find(([kw]) => { const k = kw.split(" "); return k.every((w, i) => head[i] === w); });
  if (!hit) return null;
  const kind = hit[1], drop = hit[0].split(" ").length;
  const rest = words.slice(drop).join(" ");
  const urls = [...new Set((rest.match(/https?:\/\/[^\s<>)\]]+/g) || []).map((u) => u.replace(/[.,;]+$/, "")))].slice(0, 20);
  const noLinks = rest.replace(/https?:\/\/[^\s<>)\]]+/g, " ").replace(/[ \t]+/g, " ").trim();
  const [song, ...noteParts] = noLinks.split(/\s+-\s+/);
  return { kind, query: (song || "").trim(), urls, note: noteParts.join(" - ").trim() };
}

const buttons = (id) => ({ inline_keyboard: [[{ text: "✅ Tạo ticket", callback_data: `tn:y:${id}` }, { text: "❌ Không", callback_data: `tn:n:${id}` }]] });
const kindVi = (k) => REQUEST_KINDS[k]?.vi || k;

async function card(db, d, rel) {
  const L = [`🎫 <b>${esc(kindVi(d.kind))}</b> — <a href="${releaseUrl(rel.id)}">${esc(rel.title)}</a>${rel.main_artist ? " — " + esc(rel.main_artist) : ""}`];
  if (d.kind === "report_conflict") { L.push(`Nền tảng: ${esc(platformOf(d.urls[0]) || "?")}`, `Link bị xung đột: ${esc(d.urls[0])}`); if (d.urls[1]) L.push(`Link chính thức: ${esc(d.urls[1])}`); }
  else L.push(`${d.urls.length} link:`, ...d.urls.slice(0, 6).map((u) => "• " + esc(u)), ...(d.urls.length > 6 ? [`… và ${d.urls.length - 6} link nữa`] : []));
  if (d.note) L.push(`Ghi chú: ${esc(d.note)}`);
  L.push("", "Bấm ✅ để tạo ticket (cần đã /link tài khoản app).");
  return { text: L.join("\n"), markup: buttons(d.id) };
}

export async function startTicket(db, m, argText) {
  const p = parseTicketArgs(argText);
  if (!p) return { text: TICKET_USAGE, markup: null };
  if (!p.query) return { text: `Thiếu tên bài.\n\n${TICKET_USAGE}`, markup: null };
  if (!p.urls.length) return { text: `Thiếu link — ${kindVi(p.kind)} cần ít nhất một link.\n\n${TICKET_USAGE}`, markup: null };
  if (p.kind === "report_conflict" && !platformOf(p.urls[0])) return { text: "Mình chưa nhận ra nền tảng của link đầu tiên (TikTok, YouTube, Facebook, Spotify). Tạo trong app giúp nhé.", markup: null };
  let found = await searchReleases(db, p.query);
  const words = norm(p.query).split(" ").filter(Boolean);
  for (let n = words.length - 1; !found.length && n >= 1; n--) found = await searchReleases(db, words.slice(0, n).join(" "));
  if (!found.length) return { text: `Mình không tìm thấy bài “${esc(p.query)}” trong app. Kiểm tra lại tên rồi gõ lại nhé.`, markup: null };
  if (found.length > 1) return { text: `Có ${found.length} bài khớp “${esc(p.query)}”:\n` + found.slice(0, 5).map((r) => `• ${esc(r.title)}${r.main_artist ? " — " + esc(r.main_artist) : ""}`).join("\n") + "\nGõ rõ hơn (thêm tên nghệ sĩ) rồi gõ lại nhé.", markup: null };
  const rel = found[0];
  const poster = [m.from?.first_name, m.from?.last_name].filter(Boolean).join(" ") || m.from?.username || "?";
  const { data, error } = await db.from("tg_ticket_drafts").upsert({ chat_id: String(m.chat.id), msg_id: m.message_id, poster_tg_id: m.from?.id || null, poster_name: poster, kind: p.kind, release_id: rel.id, query: p.query.slice(0, 200), urls: p.urls, note: p.note.slice(0, 1000) || null }, { onConflict: "chat_id,msg_id", ignoreDuplicates: true }).select().maybeSingle();
  if (error || !data) return { text: "Mình chưa ghi nhận được yêu cầu này (có thể chưa chạy SQL của Round 838). Bạn thử lại sau nhé.", markup: null };
  return card(db, data, rel);
}

// Buttons: tn:y:<draft> (create) · tn:n:<draft> (cancel)
export async function handleTicketNewCb(db, cb, linkedProfile) {
  const [, act, idRaw] = String(cb.data || "").split(":");
  const id = parseInt(idRaw, 10);
  if (!["y", "n"].includes(act) || !id) return { answer: "?" };
  const { data: d } = await db.from("tg_ticket_drafts").select("*").eq("id", id).maybeSingle();
  if (!d) return { answer: "Không tìm thấy yêu cầu." };
  const who = [cb.from?.first_name, cb.from?.last_name].filter(Boolean).join(" ") || cb.from?.username || "?";
  if (d.status !== "open") return { answer: d.status === "created" ? "Ticket này đã được tạo rồi." : "Yêu cầu này đã bị huỷ.", clearButtons: true };
  if (act === "n") { await db.from("tg_ticket_drafts").update({ status: "cancelled" }).eq("id", id); return { answer: "Ok, không tạo.", edit: `🎫 ${esc(kindVi(d.kind))} — ${esc(who)} chọn không tạo. Không có gì thay đổi.` }; }
  const lk = await linkedProfile(cb.from.id).catch(() => null);
  if (!lk) return { answer: "Bạn cần /link tài khoản app trước (nhắn riêng cho Friday)." };
  const { data: me } = await db.from("profiles").select("id, name, segment").eq("id", lk.profile_id).maybeSingle();
  const { data: rel } = await db.from("releases").select("id, did, title, main_artist, label, ar_pic_profile_id").eq("id", d.release_id).maybeSingle();
  if (!rel) return { answer: "Không tìm thấy bài." };
  const tabKey = REQUEST_KINDS[d.kind]?.ticket;
  const { data: tab } = await db.from("ticket_tabs").select("id, default_status").eq("key", tabKey).maybeSingle();
  if (!tab) return { answer: "Không tìm thấy loại ticket.", send: `⚠️ Chưa tạo được ticket: không thấy tab “${esc(tabKey)}”. Tạo trong app giúp nhé.` };
  // same mapping as the public form
  const urls = d.urls || [];
  const payload = d.kind === "manual_claim"
    ? { label: rel.label || "", ten_bai: rel.title, artist: rel.main_artist || "", url: urls.join("\n"), note: d.note || "" }
    : { label: rel.label || "", conflictType: platformOf(urls[0]), assetTitle: rel.title, artist: rel.main_artist || "", reportedURL: urls[0] || "", officialURL: urls[1] || "", officialSongTitle: urls[1] ? rel.title : "", note: d.note || "" };
  const data = buildRequestTicketData({ kind: d.kind, payload }, who, "Friday", rel.did || "");
  data.note = [d.note, `Tạo từ Telegram (Friday) — ${d.poster_name || who}, xác nhận bởi ${me?.name || who}`].filter(Boolean).join("\n");
  const now = new Date().toISOString();
  const pic = rel.ar_pic_profile_id || null;
  const { data: created, error } = await db.from("tickets").insert({
    tab_id: tab.id, data, status: tab.default_status, status_log: { [tab.default_status]: now },
    requester_segment: me?.segment || null, requester_name: me?.name || who, requester_profile_id: lk.profile_id,
    ...(pic ? { pic_profile_id: pic, pic_profile_ids: [pic] } : {}),
  }).select("id").single();
  if (error || !created) return { answer: "Không tạo được.", send: `⚠️ Chưa tạo được ticket: ${esc(error?.message || "lỗi không rõ")}. Bạn tạo trong app giúp nhé.` };
  await db.from("tg_ticket_drafts").update({ status: "created", ticket_id: created.id }).eq("id", id);
  try { await db.from("audit_log").insert({ actor: lk.profile_id, action: "create", entity: "ticket", entity_id: created.id, field: "via", after_val: `Friday (Telegram) — ${who}` }); } catch (e) { /* best-effort */ }
  const link = `${process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com"}${d.kind === "manual_claim" ? "/tickets/manual-claim" : "/tickets/report-conflict"}`;
  return { answer: "Đã tạo ✅", edit: `✅ Đã tạo ticket <b>${esc(kindVi(d.kind))}</b> cho <a href="${releaseUrl(rel.id)}">${esc(rel.title)}</a> — bởi ${esc(who)}.\n<a href="${link}">Mở danh sách ticket</a>` };
}
