// Round 794 — "Booking gửi Marketing" (server only): AR ticks the hạng mục of the artist's confirmed package, fills Link sound / Audio cut, reads the text,
// confirms -> the message is posted to the Marketing group. A product can be sent in several parts (each send = one row in booking_sends).
// Where: TELEGRAM_NOTICE_BOOKING_SEND (chat[:topic]) | "booking_send=chat:topic" in TELEGRAM_TICKET_TOPICS | else the Media Booking notice group (TELEGRAM_NOTICE_MEDIA_BOOKING).
import { postNotice, noticeRoutes } from "./tgNotice";
import { resolvePackageForRelease } from "./resolvePackage";
import { whenText } from "./tgUploadNotice";
import { requestItems } from "./formRequestSummary";
import { stripLabelPrefix, withLabelPrefix, labelContractWarning } from "./labelHelpers";
import { picTag } from "./tgLinkNotice";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "");
export const hashtag = (s) => { const p = plain(s); return p ? "#" + p : ""; };
const artistTags = (a) => String(a || "").split(/\s*(?:,|;|&|\+|\/|\bfeat\.?\b|\bft\.?\b|\bx\b|\bvà\b)\s*/i).map(hashtag).filter(Boolean).slice(0, 4);

export function bookingRoutes() {
  const own = noticeRoutes("booking_send");
  if (own.length) return own;
  const base = noticeRoutes("media_booking");
  for (const part of String(process.env.TELEGRAM_TICKET_TOPICS || "").split(/[,;\n]+/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim().toLowerCase().replace(/-/g, "_") === "booking_send") {
      const [a, b] = part.slice(i + 1).trim().split(":");
      if (b !== undefined) return [{ chat: a, topic: parseInt(b, 10) || null }];
      return base[0] ? [{ chat: base[0].chat, topic: parseInt(a, 10) || null }] : [];
    }
  }
  return base;
}

const dmy = (d) => String(d || "").split("-").reverse().join(".");
const whenLine = (date, time) => {
  const w = whenText(date, time);   // "19h30 26.12.2026"
  const m = /^(\d{1,2}h\d{0,2})\s+(.+)$/.exec(w);
  return m ? `${m[1]}, ${m[2]}` : w || "";
};
const lineLabel = (l, catName) => {
  const base = (catName || l.platform || "—") + (l.brand ? ` — ${l.brand}` : "");
  return l.quantity != null && l.quantity !== "" ? `${base} × ${l.quantity}${l.unit ? " " + l.unit : ""}` : base;
};
const isUrl = (s) => /^https?:\/\/\S+$/i.test(String(s || "").trim());
// Round 804 — the Lyrics line never points at the internal product page any more: AR's own "Link lyrics" box first, then a lyrics value that
// already is a link, then the product's Link Share; nothing of those = "(chưa có)".
const firstUrl = (s) => { const w = String(s || "").trim().split(/\s+/)[0]; return isUrl(w) ? w : ""; };
// Round 805 — the lyrics .docx we file ourselves in the product's Drive Data folder ("Metadata (Lyrics …)", release_info_forms.docs.metadata_docx) comes FIRST.
export const lyricsDefaultLink = (lyrics, linkShare, docUrl) => firstUrl(docUrl) || firstUrl(lyrics) || firstUrl(linkShare);
const lyricsLine = (lyricsLink, lyrics, linkShare, docUrl) => {
  const u = firstUrl(lyricsLink) || lyricsDefaultLink(lyrics, linkShare, docUrl);
  return u ? esc(u) : "(chưa có)";
};

// everything the card needs
export async function loadBookingContext(db, releaseId) {
  const { data: rel } = await db.from("releases").select("id, did, title, main_artist, label, release_date, release_time, drive_link, project_type, package_locked, link_share, ar_pic_profile_id").eq("id", releaseId).maybeSingle();
  if (!rel) return null;
  const [{ data: pkgs }, { data: cats }, { data: sends }, { data: inf }] = await Promise.all([
    db.from("media_booking_packages").select("*, media_booking_package_lines(*)").eq("release_id", releaseId).order("sort_order", { foreignTable: "media_booking_package_lines" }),
    db.from("package_categories").select("id, name"),
    db.from("booking_sends").select("id, items, extra_items, link_sound, audio_cut, sent_by_name, tg_status, created_at").eq("release_id", releaseId).eq("tg_status", "sent").order("id", { ascending: false }).limit(30),
    db.from("release_info_forms").select("answers, status, docs").eq("release_id", releaseId).in("status", ["submitted", "confirmed"]).maybeSingle(),
  ]);
  // Round 828 — does the label list say the contract is signed? (labels.contract_signed); unknown label = fall back to the "HĐ - " prefix
  let signed = null;
  if (rel.label) {
    const names = [rel.label, stripLabelPrefix(rel.label), withLabelPrefix(rel.label)];
    const { data: lrow } = await db.from("labels").select("label_name, contract_signed").in("label_name", names).limit(1);
    if (lrow && lrow[0]) signed = !!lrow[0].contract_signed;
  }
  const catName = Object.fromEntries((cats || []).map((c) => [c.id, c.name]));
  const pkg = resolvePackageForRelease(rel.project_type, pkgs || []);
  const lines = (pkg?.media_booking_package_lines || []).map((l) => ({ id: l.id, label: lineLabel(l, catName[l.category_id]) }));
  const sentMap = {};
  for (const s of sends || []) for (const it of s.items || []) if (it?.id && !sentMap[it.id]) sentMap[it.id] = { at: s.created_at, by: s.sent_by_name || "" };
  const last = (sends || [])[0] || null;
  const picHtml = await picTag(db, rel.ar_pic_profile_id).catch(() => "");   // Round 833 — the product's AR PIC goes into the Telegram text
  return {
    picHtml,
    release: rel, labelName: stripLabelPrefix(rel.label), contractWarning: labelContractWarning(rel.label, rel.project_type, signed),
    formItems: requestItems(inf?.answers), packageName: rel.project_type || "", locked: !!rel.package_locked, lines, sentMap, history: sends || [],
    last: { link_sound: last?.link_sound || "", audio_cut: last?.audio_cut || "" },
    lyrics: String(inf?.answers?.lyrics || "").trim(),
    lyricsDoc: String(inf?.docs?.metadata_docx || "").trim(),
    lyricsDefault: lyricsDefaultLink(inf?.answers?.lyrics, rel.link_share, inf?.docs?.metadata_docx),
  };
}

export function buildBookingText(ctx, { lineIds = [], formKeys = [], extra = "", linkSound = "", audioCut = "", lyricsLink = "" }) {
  const rel = ctx.release;
  const artist = String(rel.main_artist || "").trim();
  const picked = ctx.lines.filter((l) => lineIds.includes(l.id));
  const items = [...picked.map((l) => l.label), ...String(extra || "").split(/\n+/).map((x) => x.trim()).filter(Boolean)];
  const formPicked = (ctx.formItems || []).filter((f) => formKeys.includes(f.key));
  const tags = [hashtag(rel.title), ...artistTags(artist), "#vieentmusic"].filter(Boolean);
  const html = [
    `<b>${esc([stripLabelPrefix(rel.label), ctx.packageName, rel.title, artist].filter(Boolean).join(" - "))}</b>`,
    `• Phát hành: ${esc(whenLine(rel.release_date, rel.release_time)) || "(chưa có)"}`,
    `• Hạng mục:${items.length ? "\n" + items.map((x) => `   – ${esc(x)}`).join("\n") : " (chưa chọn)"}`,
    ...(formPicked.length ? [`• Yêu cầu của nghệ sĩ (form):\n${formPicked.map((f) => `   – ${esc(f.text)}`).join("\n")}`] : []),
    `• Link sound: ${esc(String(linkSound || "").trim()) || "(chưa có)"}`,
    `• Audio cut: ${esc(String(audioCut || "").trim()) || "(chưa có)"}`,
    `• Lyrics: ${lyricsLine(lyricsLink, ctx.lyrics, ctx.release.link_share, ctx.lyricsDoc)}`,
    `• Link data: ${esc(String(rel.drive_link || "").trim().split(/\s+/)[0]) || "(chưa có)"}`,
    ctx.picHtml ? `• PIC: ${ctx.picHtml}` : "",
    tags.join(" "),
  ].join("\n");
  return { html, items, formPicked };
}

export async function sendBooking(db, ctx, input, caller) {
  const routes = bookingRoutes();
  if (!routes.length) return { ok: false, status: 400, error: "Chưa cấu hình nhóm nhận (TELEGRAM_NOTICE_BOOKING_SEND hoặc TELEGRAM_NOTICE_MEDIA_BOOKING)." };
  const built = buildBookingText(ctx, input);
  const r = await postNotice("booking_send", built.html, { onlyIfRouted: true, routes });
  const picked = ctx.lines.filter((l) => (input.lineIds || []).includes(l.id));
  const formDone = (built.formPicked || []).map((f) => ({ id: "form:" + f.key, label: f.text }));
  const { error } = await db.from("booking_sends").insert({
    release_id: ctx.release.id, package_name: ctx.packageName, line_ids: picked.map((l) => l.id), items: [...picked.map((l) => ({ id: l.id, label: l.label })), ...formDone],
    extra_items: String(input.extra || "").trim() || null, link_sound: String(input.linkSound || "").trim() || null, audio_cut: String(input.audioCut || "").trim() || null,
    text_sent: built.html, sent_by: caller.id, sent_by_name: caller.name || caller.email || "", tg_status: r.ok ? "sent" : "failed", tg_error: r.ok ? null : String(r.error || "").slice(0, 300),
  });
  if (!r.ok) return { ok: false, status: 502, error: r.error || "Gửi Telegram không thành công." };
  return { ok: true, saved: !error };
}
