// Round 754 — public Phái sinh form: reference code, duplicate check, confirmation email to the sender, Drive log row (server only).
// Everything here is best effort: a failure never blocks the submission.
import { rightsMailer } from "./mailer";
import { callDrive } from "./releaseDriveFolder";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const refCode = (id) => "PS-" + String(id || "").replace(/-/g, "").slice(0, 8).toUpperCase();

// "Sơn Tùng M-TP" and "son tung m tp" are the same song for the duplicate check
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");
export const songKey = (title, artist) => norm(title) + "|" + norm(artist);
export const trackKey = (t) => norm(t?.ten_bai) + "|" + norm(t?.version);

// Earlier non-rejected forms for the same original song. d = cleaned form data; excludeId = the submission itself.
export async function findPhaiSinhDuplicates(db, d, excludeId) {
  try {
    let q = db.from("phai_sinh_submissions").select("id, status, created_at, sender_name, label, original_title, original_artist, payload").eq("payload->>_key", songKey(d.original_title, d.original_artist)).neq("status", "rejected").order("created_at", { ascending: false }).limit(20);
    if (excludeId) q = q.neq("id", excludeId);
    const { data } = await q;
    const mine = new Set((d.tracks || []).map(trackKey));
    return (data || []).map((r) => ({
      id: r.id, status: r.status, created_at: r.created_at, sender_name: r.sender_name, label: r.label,
      same_tracks: ((r.payload || {}).tracks || []).filter((t) => mine.has(trackKey(t))).map((t) => `${t.ten_bai} (${t.version})`),
    }));
  } catch (e) { console.error("[phai-sinh dup]", e.message); return []; }
}

const aiLine = (a, lang) => {
  const en = lang === "en";
  if (!a || !a.level) return "";
  if (a.level === "none") return en ? "No AI used" : "Không dùng AI";
  const parts = [a.parts?.song && (en ? "composition" : "sáng tác"), a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", ");
  return (en ? "AI used: " : "Có dùng AI: ") + parts;
};

export async function sendPhaiSinhConfirmation(d, id) {
  const m = d.contact_email ? rightsMailer() : null;
  if (!m) return false;
  const code = refCode(id);
  const lang = d.lang || "vi";
  const rows = (d.tracks || []).map((t, i) => `<li><b>${esc(t.ten_bai)}</b> — ${esc(t.version)} · ${esc(t.artist)}${t.release_date ? ` · ${esc(t.release_date.split("-").reverse().join("/"))}` : ""}<br><span style="color:#666;font-size:12.5px">${esc(aiLine(t.ai_tagging, lang === "en" ? "en" : "vi"))} · <a href="${esc(t.link_audio)}">audio</a></span></li>`).join("");
  const viBlock = `<p>VIEENT đã nhận form <b>Phái sinh</b> của bạn. Mã tham chiếu: <b style="font-size:16px">${code}</b></p>
<p><b>Bài gốc:</b> ${esc(d.original_artist)} – ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p>
<p><b>${(d.tracks || []).length} bản phái sinh:</b></p><ol>${rows}</ol>
<p>Bộ phận AR sẽ kiểm tra và liên hệ lại qua email này nếu cần bổ sung. Khi cần hỏi về form, hãy ghi kèm mã ${code}.</p>
<p style="font-size:12px;color:#666">Bạn đã xác nhận: bản gốc (vocal người thật) đã phát hành · sở hữu / được ủy quyền hợp pháp các bản phái sinh · đồng ý Điều khoản sử dụng, Chính sách bản quyền và Quy định phát hành nhạc có sử dụng AI của VIEENT.</p>`;
  const enBlock = `<p>VIEENT has received your <b>derivative (Phái sinh)</b> form. Reference code: <b style="font-size:16px">${code}</b></p>
<p><b>Original song:</b> ${esc(d.original_artist)} – ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p>
<p><b>${(d.tracks || []).length} derivative version(s):</b></p><ol>${rows}</ol>
<p>Our AR team will review it and contact you at this address if anything is missing. Please quote ${code} when you ask about this form.</p>
<p style="font-size:12px;color:#666">You confirmed: the original (human vocal) has been released · you own or are legally authorised for the derivative versions · you agree to VIEENT's Terms of Use, Copyright Policy and AI Music Release Policy.</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${lang === "en" ? enBlock : lang === "bi" ? viBlock + "<hr style='border:none;border-top:1px solid #ddd;margin:16px 0'>" + enBlock : viBlock}</div>`;
  const subject = (lang === "en" ? `VIEENT — Derivative form received ${code}: ${d.original_title}` : `VIEENT — Đã nhận form Phái sinh ${code}: ${d.original_title}`).slice(0, 150);
  try {
    await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: d.contact_email, subject, html });
    return true;
  } catch (e) { console.error("[phai-sinh mail]", e.message); return false; }
}

// One row in the same Drive log sheet as the rights declarations (Apps Script action declLogRow, no new script version needed).
// Column "Loại" says "Phái sinh"; "Mã khai báo" holds the PS- reference code; the three ticks go to the last column.
export async function logPhaiSinhRow(d, id) {
  try {
    const tr = d.tracks || [];
    const dates = tr.map((t) => t.release_date).filter(Boolean).sort();
    const uniq = (k) => [...new Set(tr.map((t) => t[k]).filter(Boolean))].join(", ");
    const row = {
      title: tr.map((t) => `${t.ten_bai} (${t.version})`).join("; "), performer: uniq("artist"), composer: uniq("composer"),
      type: `Phái sinh (${tr.length} bản)`, releaseDate: dates[0] || "", label: d.label, sender: d.sender_name, role: d.sender_role || "", email: d.contact_email,
      owned: "Sở hữu / được ủy quyền hợp pháp các bản phái sinh: có", licensed: "", replaced: "", pdfUrl: "", infoPdfUrl: "", folderUrl: "",
      id: refCode(id), did: d.original_did || "",
      proof: [`Bài gốc: ${d.original_artist} – ${d.original_title}${d.original_link ? " " + d.original_link : ""}`, ...tr.map((t) => `${t.ten_bai}: ${t.link_audio} | ${aiLine(t.ai_tagging, "vi")}`)].join("\n"),
      agreed: `bản gốc đã phát hành: ${d.original_released ? "có" : "KHÔNG"}; sở hữu/ủy quyền: ${d.own_rights ? "có" : "KHÔNG"}; điều khoản + bản quyền + quy định AI: ${d.agree_terms ? "có" : "KHÔNG"} | ${d.lang || "vi"}`,
    };
    const j = await callDrive({ action: "declLogRow", row }, 15000);
    if (!j?.ok) console.error("[phai-sinh log] failed:", j?.error);
    return !!j?.ok;
  } catch (e) { console.error("[phai-sinh log]", e.message); return false; }
}
