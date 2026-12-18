// Round 754 — public Phái sinh form: reference code, duplicate check, confirmation email to the sender, Drive log row (server only).
// Everything here is best effort: a failure never blocks the submission.
import { rightsMailer } from "./mailer";
import { callDriveDemoAware, sendMailDemoAware, isDemoRow, formSeg } from "./demoMode";
import { effOriginal, songsText } from "./phaiSinhForm";
import { rightsSummary, rightsUsed, effRights } from "./phaiSinhRights";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const refCode = (id) => "PS-" + String(id || "").replace(/-/g, "").slice(0, 8).toUpperCase();

// "Sơn Tùng M-TP" and "son tung m tp" are the same song for the duplicate check
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");
export const songKey = (title, artist) => norm(title) + "|" + norm(artist);
export const allSongKeys = (d) => [...new Set([songKey(d.original_title, d.original_artist), ...(d.tracks || []).map((t) => { const o = effOriginal(d, t); return songKey(o.title, o.artist); })])].filter((k) => k !== "|").slice(0, 40);
// Round 789 — " [EP: name]" for a song that belongs to an album of this form
export const albumTag = (d, t) => { const a = t && t.album ? (d.albums || []).find((x) => x.id === t.album) : null; return a ? ` [${a.kind}: ${a.name}]` : ""; };
export const trackKey = (t) => norm(t?.ten_bai) + "|" + norm(t?.version);
// Round 787 — an EP/Album product also matches on each of its songs (same song title + same version)
export const songKeysOf = (t) => [trackKey(t), ...((Array.isArray(t?.songs) ? t.songs : []).map((x) => norm(x?.title) + "|" + norm(t?.version)))].filter((k) => k !== "|");

// Earlier non-rejected forms for the same original song(s) — every original the form carries (main + the versions that have their own). d = cleaned form data; excludeId = the submission itself.
export async function findPhaiSinhDuplicates(db, d, excludeId, demo = false) {
  try {
    const keys = [...new Set([songKey(d.original_title, d.original_artist), ...(d.tracks || []).map((t) => { const o = effOriginal(d, t); return songKey(o.title, o.artist); })])].filter((k) => k !== "|").slice(0, 10);
    const found = new Map();
    for (const k of keys) {
      const cols = "id, status, created_at, sender_name, label, original_title, original_artist, payload";
      const [a, b] = await Promise.all([
        db.from("phai_sinh_submissions").select(cols).eq("payload->>_key", k).neq("status", "rejected").order("created_at", { ascending: false }).limit(20),
        db.from("phai_sinh_submissions").select(cols).contains("payload", { _keys: [k] }).neq("status", "rejected").order("created_at", { ascending: false }).limit(20),
      ]);
      for (const r of [...(a.data || []), ...(b.data || [])]) if (r.id !== excludeId && !found.has(r.id) && isDemoRow(r) === demo) found.set(r.id, r);   // Round 854 — demo forms only see demo forms
    }
    const mine = new Set((d.tracks || []).flatMap(songKeysOf));
    return [...found.values()].sort((x, y) => String(y.created_at).localeCompare(String(x.created_at))).slice(0, 20).map((r) => ({
      id: r.id, status: r.status, created_at: r.created_at, sender_name: r.sender_name, label: r.label,
      same_tracks: ((r.payload || {}).tracks || []).filter((t) => songKeysOf(t).some((k) => mine.has(k))).map((t) => `${t.ten_bai} (${t.version})`),
    }));
  } catch (e) { console.error("[phai-sinh dup]", e.message); return []; }
}

const rightsOf = (d, t) => { const r = effRights(d, t); return r && rightsUsed(r) ? rightsSummary(r) : null; };
const rightsHtml = (d, lg) => {
  const en = lg === "en";
  const rows = (d.tracks || []).map((t) => { const x = rightsOf(d, t); return x ? `<li>${esc(t.ten_bai || "")}: ${en ? "Owned" : "Sở hữu"}: ${esc(x.owned || "—")} · ${en ? "Licensed" : "Được cấp phép"}: ${esc(x.licensed || "—")}${x.platforms ? ` · ${en ? "Platforms" : "Nền tảng"}: ${esc(x.platforms)}` : ""} · ${en ? "Term" : "Thời hạn"}: ${esc(x.term || "—")}</li>` : ""; }).join("");
  return rows ? `<p style="font-size:13px"><b>${en ? "Rights declared" : "Tác quyền đã khai báo"}:</b></p><ul style="font-size:13px">${rows}</ul>` : "";
};
const aiLine = (a, lang) => {
  const en = lang === "en";
  if (!a || !a.level) return "";
  if (a.level === "none") return en ? "No AI used" : "Không dùng AI";
  const parts = [a.parts?.song && (en ? "composition" : "sáng tác"), a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", ");
  return (en ? "AI used: " : "Có dùng AI: ") + parts;
};

export async function sendPhaiSinhConfirmation(d, id, demo = false) {
  const m = d.contact_email ? rightsMailer() : null;
  if (!m) return false;
  const code = refCode(id);
  const lang = d.lang || "vi";
  const editUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com"}/${formSeg(demo, "newphaisinh")}/edit?code=${encodeURIComponent(code)}`;   // Round 852
  const rows = (d.tracks || []).map((t, i) => `<li><b>${esc(t.ten_bai)}</b> — ${esc(t.version)} · ${esc(t.artist)}${esc(albumTag(d, t))}${(t.songs || []).length >= 2 ? `<br><span style="font-size:12.5px">EP/Album (${t.songs.length}): ${t.songs.map((x) => esc(x.title)).join(" · ")}</span>` : ""}${t.own_original ? ` <span style="color:#666">(${lang === "en" ? "original" : "bài gốc"}: ${esc(t.orig_artist)} – ${esc(t.orig_title)})</span>` : ""}${t.release_date ? ` · ${esc(t.release_date.split("-").reverse().join("/"))}` : ""}<br><span style="color:#666;font-size:12.5px">${esc(aiLine(t.ai_tagging, lang === "en" ? "en" : "vi"))} · <a href="${esc(t.link_audio)}">audio</a></span></li>`).join("");
  const viBlock = `<p>VIEENT đã nhận form <b>Phái sinh</b> của bạn. Mã tham chiếu: <b style="font-size:16px">${code}</b></p>
<p><b>Bài gốc:</b> ${esc(d.original_artist)} – ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p>
<p><b>${(d.tracks || []).length} bản phái sinh:</b></p><ol>${rows}</ol>
${rightsHtml(d, "vi")}<p>Bộ phận AR sẽ kiểm tra và liên hệ lại qua email này nếu cần bổ sung. Khi cần hỏi về form, hãy ghi kèm mã ${code}.</p>
<p>Cần sửa hoặc bổ sung? Vào <a href="${editUrl}">${editUrl}</a>, nhập mã <b>${code}</b> và email này (sửa được tới khi AR tiếp nhận).</p>
<p style="font-size:12px;color:#666">Bạn đã xác nhận: bản gốc (vocal người thật) đã phát hành · sở hữu / được ủy quyền hợp pháp các bản phái sinh · đồng ý Điều khoản sử dụng, Chính sách bản quyền và Quy định phát hành nhạc có sử dụng AI của VIEENT.</p>`;
  const enBlock = `<p>VIEENT has received your <b>derivative (Phái sinh)</b> form. Reference code: <b style="font-size:16px">${code}</b></p>
<p><b>Original song:</b> ${esc(d.original_artist)} – ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p>
<p><b>${(d.tracks || []).length} derivative version(s):</b></p><ol>${rows}</ol>
${rightsHtml(d, "en")}<p>Our AR team will review it and contact you at this address if anything is missing. Please quote ${code} when you ask about this form.</p>
<p>Need to change something? Open <a href="${editUrl}">${editUrl}</a> and enter code <b>${code}</b> with this e-mail (possible until our AR team picks it up).</p>
<p style="font-size:12px;color:#666">You confirmed: the original (human vocal) has been released · you own or are legally authorised for the derivative versions · you agree to VIEENT's Terms of Use, Copyright Policy and AI Music Release Policy.</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${lang === "en" ? enBlock : lang === "bi" ? viBlock + "<hr style='border:none;border-top:1px solid #ddd;margin:16px 0'>" + enBlock : viBlock}</div>`;
  const subject = (lang === "en" ? `VIEENT — Derivative form received ${code}: ${d.original_title}` : `VIEENT — Đã nhận form Phái sinh ${code}: ${d.original_title}`).slice(0, 150);
  try {
    await sendMailDemoAware(m, demo, { to: d.contact_email, subject, html });
    return true;
  } catch (e) { console.error("[phai-sinh mail]", e.message); return false; }
}

// Round 756 — move the form's upload folder out of the temporary inbox into NEW RELEASE / PHÁI SINH (needs Apps Script v16; an older script just answers "unknown" and the files stay in the inbox).
export async function keepPhaiSinhFiles(d, id, demo = false) {
  if (!d.inbox_key) return "";
  try {
    const j = await callDriveDemoAware(demo, { action: "phaiSinhKeep", inboxKey: d.inbox_key, code: refCode(id), title: d.original_title }, 30000);
    if (!j?.ok) console.error("[phai-sinh keep] failed:", j?.error);
    return j?.ok && j.url ? j.url : "";
  } catch (e) { console.error("[phai-sinh keep]", e.message); return ""; }
}

// One row in the same Drive log sheet as the rights declarations (Apps Script action declLogRow, no new script version needed).
// Column "Loại" says "Phái sinh"; "Mã khai báo" holds the PS- reference code; the three ticks go to the last column.
export async function logPhaiSinhRow(d, id, folderUrl = "", demo = false) {
  try {
    const tr = d.tracks || [];
    const dates = tr.map((t) => t.release_date).filter(Boolean).sort();
    const uniq = (k) => [...new Set(tr.map((t) => t[k]).filter(Boolean))].join(", ");
    const row = {
      title: tr.map((t) => `${t.ten_bai} (${t.version})${songsText(t)}${albumTag(d, t)}`).join("; "), performer: uniq("artist"), composer: uniq("composer"),
      type: `Phái sinh (${tr.length} bản)`, releaseDate: dates[0] || "", label: d.label, sender: d.sender_name, role: d.sender_role || "", email: d.contact_email,
      owned: tr.map((t) => { const x = rightsOf(d, t); return x ? `${t.ten_bai}: ${x.owned || "—"}` : ""; }).filter(Boolean).join("; ") || "Sở hữu / được ủy quyền hợp pháp các bản phái sinh: có",
      licensed: tr.map((t) => { const x = rightsOf(d, t); return x && x.licensed ? `${t.ten_bai}: ${[x.licensed, x.platforms && "nền tảng: " + x.platforms, x.term && "thời hạn: " + x.term].filter(Boolean).join(", ")}` : ""; }).filter(Boolean).join("; "), replaced: "", pdfUrl: "", infoPdfUrl: "", folderUrl: folderUrl || "",
      id: refCode(id), did: d.original_did || "",
      proof: [...tr.flatMap((t) => { const r = effRights(d, t); return [r?.proof, r?.proof_image]; }), `Bài gốc: ${d.original_artist} – ${d.original_title}${d.original_link ? " " + d.original_link : ""}`, ...tr.map((t) => `${t.ten_bai}${t.own_original ? " [bài gốc: " + t.orig_artist + " – " + t.orig_title + "]" : ""}: ${t.link_audio} | ${aiLine(t.ai_tagging, "vi")}`)].join("\n"),
      agreed: `bản gốc đã phát hành: ${d.original_released ? "có" : "KHÔNG"}; sở hữu/ủy quyền: ${d.own_rights ? "có" : "KHÔNG"}; điều khoản + bản quyền + quy định AI: ${d.agree_terms ? "có" : "KHÔNG"} | ${d.lang || "vi"}`,
    };
    const j = await callDriveDemoAware(demo, { action: "declLogRow", row }, 15000);
    if (!j?.ok) console.error("[phai-sinh log] failed:", j?.error);
    return !!j?.ok;
  } catch (e) { console.error("[phai-sinh log]", e.message); return false; }
}

// ---------------- Round 758 — follow-ups ----------------
// Telegram message to the AR group (best effort; same chat as the "new form" notice)
export async function notifyArGroup(html) {
  try {
    const { sendTelegramTo } = await import("./telegram");
    const { arChatIds } = await import("./tgChats");
    const chat = arChatIds()[0];
    if (chat) await sendTelegramTo(chat, html);
  } catch (e) { console.error("[phai-sinh notify]", e.message); }
}
export const eh = esc;

// Reject email to the sender: reference code + the reason AR typed (if any). Returns true when sent.
export async function sendPhaiSinhRejectEmail(sub, reason, rejRows = null, acceptedCount = 0) {
  const p = sub.payload || {};
  const m = sub.contact_email ? rightsMailer() : null;
  if (!m) return false;
  const code = refCode(sub.id), lang = p.lang || "vi";
  const why = String(reason || "").trim();
  const list = (rejRows || []).map((x) => `<li><b>${esc(x.title)}</b>${x.version ? ` (${esc(x.version)})` : ""}${x.reason ? " — " + esc(x.reason) : ""}</li>`).join("");
  const viR = `<p>Cảm ơn bạn đã gửi form <b>Phái sinh</b> (mã <b>${code}</b>). VIEENT <b>chưa thể nhận ${(rejRows || []).length} bản</b> sau:</p><ul>${list}</ul>${why ? `<p><b>Ghi chú:</b> ${esc(why)}</p>` : ""}<p>${acceptedCount ? `${acceptedCount} bản còn lại trong form đã được VIEENT chấp nhận và sẽ được xử lý.` : ""} Bạn có thể chỉnh lại các bản trên rồi gửi form mới, hoặc trả lời email này (ghi kèm mã ${code}).</p>`;
  const enR = `<p>Thank you for sending your <b>derivative (Phái sinh)</b> form (code <b>${code}</b>). VIEENT <b>cannot accept ${(rejRows || []).length} version(s)</b>:</p><ul>${list}</ul>${why ? `<p><b>Note:</b> ${esc(why)}</p>` : ""}<p>${acceptedCount ? `The other ${acceptedCount} version(s) in the form have been accepted and will be processed.` : ""} You can correct the versions above and send a new form, or reply to this email (please quote ${code}).</p>`;
  const vi = rejRows?.length ? viR : `<p>Cảm ơn bạn đã gửi form <b>Phái sinh</b> (mã <b>${code}</b>) cho bài <b>${esc(sub.original_artist)} – ${esc(sub.original_title)}</b>. Rất tiếc VIEENT <b>chưa thể nhận</b> form này.</p>
${why ? `<p><b>Lý do:</b> ${esc(why)}</p>` : ""}<p>Bạn có thể chỉnh lại thông tin rồi gửi form mới, hoặc trả lời email này để trao đổi với bộ phận AR (ghi kèm mã ${code}).</p>`;
  const en = rejRows?.length ? enR : `<p>Thank you for sending your <b>derivative (Phái sinh)</b> form (code <b>${code}</b>) for <b>${esc(sub.original_artist)} – ${esc(sub.original_title)}</b>. Unfortunately VIEENT <b>cannot accept</b> this form yet.</p>
${why ? `<p><b>Reason:</b> ${esc(why)}</p>` : ""}<p>You can correct the details and send a new form, or reply to this email to talk to our AR team (please quote ${code}).</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${lang === "en" ? en : lang === "bi" ? vi + "<hr style='border:none;border-top:1px solid #ddd;margin:16px 0'>" + en : vi}</div>`;
  try {
    await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: sub.contact_email, subject: (lang === "en" ? `VIEENT — Derivative form ${code} not accepted` : `VIEENT — Form Phái sinh ${code} chưa được nhận`).slice(0, 150), html });
    return true;
  } catch (e) { console.error("[phai-sinh reject mail]", e.message); return false; }
}
