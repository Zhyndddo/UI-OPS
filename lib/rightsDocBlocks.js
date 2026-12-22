// Round 873 — a plain Word summary of a declaration (browser + server), used when the info part is off
import { RIGHTS } from "./rightsForm";
import { L } from "./i18n";
export function rightsBlocks(d, who) {
  const yn = (k) => (d.owned?.[k] ? L("Sở hữu") : d.licensed?.[k] ? L("Được cấp phép") + (d.licensed_until?.[k] ? " (" + d.licensed_until[k].split("-").reverse().join("/") + ")" : "") : "—");
  const dash = (x) => (String(x || "").trim() ? String(x) : "—");
  return [
    { t: "title", text: L("Khai báo bản quyền") }, { t: "sub", text: dash(d.song_title) },
    { t: "h1", text: L("Thông tin metadata") },
    { t: "kv", k: L("Tên sản phẩm"), v: dash(d.song_title) }, { t: "kv", k: L("Nghệ sĩ trình bày"), v: dash(d.performer) }, { t: "kv", k: L("Sáng tác"), v: dash(d.composer) },
    { t: "kv", k: "Producer", v: dash(d.producer) }, { t: "kv", k: "Mixer", v: dash(d.mixer) },
    { t: "h1", text: L("Quyền sở hữu") },
    ...RIGHTS.map((r) => ({ t: "kv", k: r.vi, v: yn(r.key) })),
    { t: "kv", k: L("Nền tảng"), v: d.platforms === "all" ? L("Tất cả nền tảng") : dash(d.platforms_note) },
    { t: "kv", k: L("Thời hạn"), v: d.term === "perpetual" ? L("Vĩnh viễn") : dash(d.term_note) },
    ...(d.proof ? [{ t: "kv", k: L("Minh chứng"), v: d.proof }] : []),
    ...(d.holder_name ? [{ t: "kv", k: L("Chủ sở hữu ký xác nhận"), v: `${d.holder_name} <${d.holder_email}>` }] : []),
    { t: "h1", text: L("Người gửi") },
    { t: "kv", k: L("Tên"), v: dash(who.name) }, { t: "kv", k: L("Vai trò"), v: dash(who.role) }, { t: "kv", k: "Email", v: dash(d.contact_email) },
  ];
}
