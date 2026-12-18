import { rightsMailer } from "./mailer";
import { callDrive } from "./releaseDriveFolder";
import { effOriginal, songsText } from "./phaiSinhForm";
import { rightsSummary, rightsUsed, effRights } from "./phaiSinhRights";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const refCode = (id) => "PS-" + String(id || "").replace(/-/g, "").slice(0, 8).toUpperCase();
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "");
export const songKey = (title, artist) => norm(title) + "|" + norm(artist);
export const allSongKeys = (d) => [.../* @__PURE__ */ new Set([songKey(d.original_title, d.original_artist), ...(d.tracks || []).map((t) => {
  const o = effOriginal(d, t);
  return songKey(o.title, o.artist);
})])].filter((k) => k !== "|").slice(0, 40);
export const albumTag = (d, t) => {
  const a = t && t.album ? (d.albums || []).find((x) => x.id === t.album) : null;
  return a ? ` [${a.kind}: ${a.name}]` : "";
};
export const trackKey = (t) => norm(t?.ten_bai) + "|" + norm(t?.version);
export const songKeysOf = (t) => [trackKey(t), ...(Array.isArray(t?.songs) ? t.songs : []).map((x) => norm(x?.title) + "|" + norm(t?.version))].filter((k) => k !== "|");
export async function findPhaiSinhDuplicates(db, d, excludeId) {
  try {
    const keys = [.../* @__PURE__ */ new Set([songKey(d.original_title, d.original_artist), ...(d.tracks || []).map((t) => {
      const o = effOriginal(d, t);
      return songKey(o.title, o.artist);
    })])].filter((k) => k !== "|").slice(0, 10);
    const found = /* @__PURE__ */ new Map();
    for (const k of keys) {
      const cols = "id, status, created_at, sender_name, label, original_title, original_artist, payload";
      const [a, b] = await Promise.all([
        db.from("phai_sinh_submissions").select(cols).eq("payload->>_key", k).neq("status", "rejected").order("created_at", { ascending: false }).limit(20),
        db.from("phai_sinh_submissions").select(cols).contains("payload", { _keys: [k] }).neq("status", "rejected").order("created_at", { ascending: false }).limit(20)
      ]);
      for (const r of [...a.data || [], ...b.data || []]) if (r.id !== excludeId && !found.has(r.id)) found.set(r.id, r);
    }
    const mine = new Set((d.tracks || []).flatMap(songKeysOf));
    return [...found.values()].sort((x, y) => String(y.created_at).localeCompare(String(x.created_at))).slice(0, 20).map((r) => ({
      id: r.id,
      status: r.status,
      created_at: r.created_at,
      sender_name: r.sender_name,
      label: r.label,
      same_tracks: ((r.payload || {}).tracks || []).filter((t) => songKeysOf(t).some((k) => mine.has(k))).map((t) => `${t.ten_bai} (${t.version})`)
    }));
  } catch (e) {
    console.error("[phai-sinh dup]", e.message);
    return [];
  }
}
const rightsOf = (d, t) => {
  const r = effRights(d, t);
  return r && rightsUsed(r) ? rightsSummary(r) : null;
};
const rightsHtml = (d, lg) => {
  const en = lg === "en";
  const rows = (d.tracks || []).map((t) => {
    const x = rightsOf(d, t);
    return x ? `<li>${esc(t.ten_bai || "")}: ${en ? "Owned" : "S\u1EDF h\u1EEFu"}: ${esc(x.owned || "\u2014")} \xB7 ${en ? "Licensed" : "\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p"}: ${esc(x.licensed || "\u2014")}${x.platforms ? ` \xB7 ${en ? "Platforms" : "N\u1EC1n t\u1EA3ng"}: ${esc(x.platforms)}` : ""} \xB7 ${en ? "Term" : "Th\u1EDDi h\u1EA1n"}: ${esc(x.term || "\u2014")}</li>` : "";
  }).join("");
  return rows ? `<p style="font-size:13px"><b>${en ? "Rights declared" : "T\xE1c quy\u1EC1n \u0111\xE3 khai b\xE1o"}:</b></p><ul style="font-size:13px">${rows}</ul>` : "";
};
const aiLine = (a, lang) => {
  const en = lang === "en";
  if (!a || !a.level) return "";
  if (a.level === "none") return en ? "No AI used" : "Kh\xF4ng d\xF9ng AI";
  const parts = [a.parts?.song && (en ? "composition" : "s\xE1ng t\xE1c"), a.parts?.beat && "beat", a.parts?.vocal && "vocal"].filter(Boolean).join(", ");
  return (en ? "AI used: " : "C\xF3 d\xF9ng AI: ") + parts;
};
export async function sendPhaiSinhConfirmation(d, id) {
  const m = d.contact_email ? rightsMailer() : null;
  if (!m) return false;
  const code = refCode(id);
  const lang = d.lang || "vi";
  const editUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://internal.vieent.com"}/newphaisinh/edit?code=${encodeURIComponent(code)}`;
  const rows = (d.tracks || []).map((t, i) => `<li><b>${esc(t.ten_bai)}</b> \u2014 ${esc(t.version)} \xB7 ${esc(t.artist)}${esc(albumTag(d, t))}${(t.songs || []).length >= 2 ? `<br><span style="font-size:12.5px">EP/Album (${t.songs.length}): ${t.songs.map((x) => esc(x.title)).join(" \xB7 ")}</span>` : ""}${t.own_original ? ` <span style="color:#666">(${lang === "en" ? "original" : "b\xE0i g\u1ED1c"}: ${esc(t.orig_artist)} \u2013 ${esc(t.orig_title)})</span>` : ""}${t.release_date ? ` \xB7 ${esc(t.release_date.split("-").reverse().join("/"))}` : ""}<br><span style="color:#666;font-size:12.5px">${esc(aiLine(t.ai_tagging, lang === "en" ? "en" : "vi"))} \xB7 <a href="${esc(t.link_audio)}">audio</a></span></li>`).join("");
  const viBlock = `<p>VIEENT \u0111\xE3 nh\u1EADn form <b>Ph\xE1i sinh</b> c\u1EE7a b\u1EA1n. M\xE3 tham chi\u1EBFu: <b style="font-size:16px">${code}</b></p>
<p><b>B\xE0i g\u1ED1c:</b> ${esc(d.original_artist)} \u2013 ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p>
<p><b>${(d.tracks || []).length} b\u1EA3n ph\xE1i sinh:</b></p><ol>${rows}</ol>
${rightsHtml(d, "vi")}<p>B\u1ED9 ph\u1EADn AR s\u1EBD ki\u1EC3m tra v\xE0 li\xEAn h\u1EC7 l\u1EA1i qua email n\xE0y n\u1EBFu c\u1EA7n b\u1ED5 sung. Khi c\u1EA7n h\u1ECFi v\u1EC1 form, h\xE3y ghi k\xE8m m\xE3 ${code}.</p>
<p>C\u1EA7n s\u1EEDa ho\u1EB7c b\u1ED5 sung? V\xE0o <a href="${editUrl}">${editUrl}</a>, nh\u1EADp m\xE3 <b>${code}</b> v\xE0 email n\xE0y (s\u1EEDa \u0111\u01B0\u1EE3c t\u1EDBi khi AR ti\u1EBFp nh\u1EADn).</p>
<p style="font-size:12px;color:#666">B\u1EA1n \u0111\xE3 x\xE1c nh\u1EADn: b\u1EA3n g\u1ED1c (vocal ng\u01B0\u1EDDi th\u1EADt) \u0111\xE3 ph\xE1t h\xE0nh \xB7 s\u1EDF h\u1EEFu / \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p c\xE1c b\u1EA3n ph\xE1i sinh \xB7 \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT.</p>`;
  const enBlock = `<p>VIEENT has received your <b>derivative (Ph\xE1i sinh)</b> form. Reference code: <b style="font-size:16px">${code}</b></p>
<p><b>Original song:</b> ${esc(d.original_artist)} \u2013 ${esc(d.original_title)}<br><b>Label:</b> ${esc(d.label)}</p>
<p><b>${(d.tracks || []).length} derivative version(s):</b></p><ol>${rows}</ol>
${rightsHtml(d, "en")}<p>Our AR team will review it and contact you at this address if anything is missing. Please quote ${code} when you ask about this form.</p>
<p>Need to change something? Open <a href="${editUrl}">${editUrl}</a> and enter code <b>${code}</b> with this e-mail (possible until our AR team picks it up).</p>
<p style="font-size:12px;color:#666">You confirmed: the original (human vocal) has been released \xB7 you own or are legally authorised for the derivative versions \xB7 you agree to VIEENT's Terms of Use, Copyright Policy and AI Music Release Policy.</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${lang === "en" ? enBlock : lang === "bi" ? viBlock + "<hr style='border:none;border-top:1px solid #ddd;margin:16px 0'>" + enBlock : viBlock}</div>`;
  const subject = (lang === "en" ? `VIEENT \u2014 Derivative form received ${code}: ${d.original_title}` : `VIEENT \u2014 \u0110\xE3 nh\u1EADn form Ph\xE1i sinh ${code}: ${d.original_title}`).slice(0, 150);
  try {
    await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: d.contact_email, subject, html });
    return true;
  } catch (e) {
    console.error("[phai-sinh mail]", e.message);
    return false;
  }
}
export async function keepPhaiSinhFiles(d, id) {
  if (!d.inbox_key) return "";
  try {
    const j = await callDrive({ action: "phaiSinhKeep", inboxKey: d.inbox_key, code: refCode(id), title: d.original_title }, 3e4);
    if (!j?.ok) console.error("[phai-sinh keep] failed:", j?.error);
    return j?.ok && j.url ? j.url : "";
  } catch (e) {
    console.error("[phai-sinh keep]", e.message);
    return "";
  }
}
export async function logPhaiSinhRow(d, id, folderUrl = "") {
  try {
    const tr = d.tracks || [];
    const dates = tr.map((t) => t.release_date).filter(Boolean).sort();
    const uniq = (k) => [...new Set(tr.map((t) => t[k]).filter(Boolean))].join(", ");
    const row = {
      title: tr.map((t) => `${t.ten_bai} (${t.version})${songsText(t)}${albumTag(d, t)}`).join("; "),
      performer: uniq("artist"),
      composer: uniq("composer"),
      type: `Ph\xE1i sinh (${tr.length} b\u1EA3n)`,
      releaseDate: dates[0] || "",
      label: d.label,
      sender: d.sender_name,
      role: d.sender_role || "",
      email: d.contact_email,
      owned: tr.map((t) => {
        const x = rightsOf(d, t);
        return x ? `${t.ten_bai}: ${x.owned || "\u2014"}` : "";
      }).filter(Boolean).join("; ") || "S\u1EDF h\u1EEFu / \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p c\xE1c b\u1EA3n ph\xE1i sinh: c\xF3",
      licensed: tr.map((t) => {
        const x = rightsOf(d, t);
        return x && x.licensed ? `${t.ten_bai}: ${[x.licensed, x.platforms && "n\u1EC1n t\u1EA3ng: " + x.platforms, x.term && "th\u1EDDi h\u1EA1n: " + x.term].filter(Boolean).join(", ")}` : "";
      }).filter(Boolean).join("; "),
      replaced: "",
      pdfUrl: "",
      infoPdfUrl: "",
      folderUrl: folderUrl || "",
      id: refCode(id),
      did: d.original_did || "",
      proof: [...tr.flatMap((t) => {
        const r = effRights(d, t);
        return [r?.proof, r?.proof_image];
      }), `B\xE0i g\u1ED1c: ${d.original_artist} \u2013 ${d.original_title}${d.original_link ? " " + d.original_link : ""}`, ...tr.map((t) => `${t.ten_bai}${t.own_original ? " [b\xE0i g\u1ED1c: " + t.orig_artist + " \u2013 " + t.orig_title + "]" : ""}: ${t.link_audio} | ${aiLine(t.ai_tagging, "vi")}`)].join("\n"),
      agreed: `b\u1EA3n g\u1ED1c \u0111\xE3 ph\xE1t h\xE0nh: ${d.original_released ? "c\xF3" : "KH\xD4NG"}; s\u1EDF h\u1EEFu/\u1EE7y quy\u1EC1n: ${d.own_rights ? "c\xF3" : "KH\xD4NG"}; \u0111i\u1EC1u kho\u1EA3n + b\u1EA3n quy\u1EC1n + quy \u0111\u1ECBnh AI: ${d.agree_terms ? "c\xF3" : "KH\xD4NG"} | ${d.lang || "vi"}`
    };
    const j = await callDrive({ action: "declLogRow", row }, 15e3);
    if (!j?.ok) console.error("[phai-sinh log] failed:", j?.error);
    return !!j?.ok;
  } catch (e) {
    console.error("[phai-sinh log]", e.message);
    return false;
  }
}
export async function notifyArGroup(html) {
  try {
    const { sendTelegramTo } = await import("./telegram");
    const { arChatIds } = await import("./tgChats");
    const chat = arChatIds()[0];
    if (chat) await sendTelegramTo(chat, html);
  } catch (e) {
    console.error("[phai-sinh notify]", e.message);
  }
}
export const eh = esc;
export async function sendPhaiSinhRejectEmail(sub, reason, rejRows = null, acceptedCount = 0) {
  const p = sub.payload || {};
  const m = sub.contact_email ? rightsMailer() : null;
  if (!m) return false;
  const code = refCode(sub.id), lang = p.lang || "vi";
  const why = String(reason || "").trim();
  const list = (rejRows || []).map((x) => `<li><b>${esc(x.title)}</b>${x.version ? ` (${esc(x.version)})` : ""}${x.reason ? " \u2014 " + esc(x.reason) : ""}</li>`).join("");
  const viR = `<p>C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 g\u1EEDi form <b>Ph\xE1i sinh</b> (m\xE3 <b>${code}</b>). VIEENT <b>ch\u01B0a th\u1EC3 nh\u1EADn ${(rejRows || []).length} b\u1EA3n</b> sau:</p><ul>${list}</ul>${why ? `<p><b>Ghi ch\xFA:</b> ${esc(why)}</p>` : ""}<p>${acceptedCount ? `${acceptedCount} b\u1EA3n c\xF2n l\u1EA1i trong form \u0111\xE3 \u0111\u01B0\u1EE3c VIEENT ch\u1EA5p nh\u1EADn v\xE0 s\u1EBD \u0111\u01B0\u1EE3c x\u1EED l\xFD.` : ""} B\u1EA1n c\xF3 th\u1EC3 ch\u1EC9nh l\u1EA1i c\xE1c b\u1EA3n tr\xEAn r\u1ED3i g\u1EEDi form m\u1EDBi, ho\u1EB7c tr\u1EA3 l\u1EDDi email n\xE0y (ghi k\xE8m m\xE3 ${code}).</p>`;
  const enR = `<p>Thank you for sending your <b>derivative (Ph\xE1i sinh)</b> form (code <b>${code}</b>). VIEENT <b>cannot accept ${(rejRows || []).length} version(s)</b>:</p><ul>${list}</ul>${why ? `<p><b>Note:</b> ${esc(why)}</p>` : ""}<p>${acceptedCount ? `The other ${acceptedCount} version(s) in the form have been accepted and will be processed.` : ""} You can correct the versions above and send a new form, or reply to this email (please quote ${code}).</p>`;
  const vi = rejRows?.length ? viR : `<p>C\u1EA3m \u01A1n b\u1EA1n \u0111\xE3 g\u1EEDi form <b>Ph\xE1i sinh</b> (m\xE3 <b>${code}</b>) cho b\xE0i <b>${esc(sub.original_artist)} \u2013 ${esc(sub.original_title)}</b>. R\u1EA5t ti\u1EBFc VIEENT <b>ch\u01B0a th\u1EC3 nh\u1EADn</b> form n\xE0y.</p>
${why ? `<p><b>L\xFD do:</b> ${esc(why)}</p>` : ""}<p>B\u1EA1n c\xF3 th\u1EC3 ch\u1EC9nh l\u1EA1i th\xF4ng tin r\u1ED3i g\u1EEDi form m\u1EDBi, ho\u1EB7c tr\u1EA3 l\u1EDDi email n\xE0y \u0111\u1EC3 trao \u0111\u1ED5i v\u1EDBi b\u1ED9 ph\u1EADn AR (ghi k\xE8m m\xE3 ${code}).</p>`;
  const en = rejRows?.length ? enR : `<p>Thank you for sending your <b>derivative (Ph\xE1i sinh)</b> form (code <b>${code}</b>) for <b>${esc(sub.original_artist)} \u2013 ${esc(sub.original_title)}</b>. Unfortunately VIEENT <b>cannot accept</b> this form yet.</p>
${why ? `<p><b>Reason:</b> ${esc(why)}</p>` : ""}<p>You can correct the details and send a new form, or reply to this email to talk to our AR team (please quote ${code}).</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${lang === "en" ? en : lang === "bi" ? vi + "<hr style='border:none;border-top:1px solid #ddd;margin:16px 0'>" + en : vi}</div>`;
  try {
    await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, to: sub.contact_email, subject: (lang === "en" ? `VIEENT \u2014 Derivative form ${code} not accepted` : `VIEENT \u2014 Form Ph\xE1i sinh ${code} ch\u01B0a \u0111\u01B0\u1EE3c nh\u1EADn`).slice(0, 150), html });
    return true;
  } catch (e) {
    console.error("[phai-sinh reject mail]", e.message);
    return false;
  }
}
