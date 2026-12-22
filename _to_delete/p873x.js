import { RIGHTS } from "./rightsForm";
import { L } from "./i18n";
export function rightsBlocks(d, who) {
  const yn = (k) => d.owned?.[k] ? L("S\u1EDF h\u1EEFu") : d.licensed?.[k] ? L("\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p") + (d.licensed_until?.[k] ? " (" + d.licensed_until[k].split("-").reverse().join("/") + ")" : "") : "\u2014";
  const dash = (x) => String(x || "").trim() ? String(x) : "\u2014";
  return [
    { t: "title", text: L("Khai b\xE1o b\u1EA3n quy\u1EC1n") },
    { t: "sub", text: dash(d.song_title) },
    { t: "h1", text: L("Th\xF4ng tin metadata") },
    { t: "kv", k: L("T\xEAn s\u1EA3n ph\u1EA9m"), v: dash(d.song_title) },
    { t: "kv", k: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y"), v: dash(d.performer) },
    { t: "kv", k: L("S\xE1ng t\xE1c"), v: dash(d.composer) },
    { t: "kv", k: "Producer", v: dash(d.producer) },
    { t: "kv", k: "Mixer", v: dash(d.mixer) },
    { t: "h1", text: L("Quy\u1EC1n s\u1EDF h\u1EEFu") },
    ...RIGHTS.map((r) => ({ t: "kv", k: r.vi, v: yn(r.key) })),
    { t: "kv", k: L("N\u1EC1n t\u1EA3ng"), v: d.platforms === "all" ? L("T\u1EA5t c\u1EA3 n\u1EC1n t\u1EA3ng") : dash(d.platforms_note) },
    { t: "kv", k: L("Th\u1EDDi h\u1EA1n"), v: d.term === "perpetual" ? L("V\u0129nh vi\u1EC5n") : dash(d.term_note) },
    ...d.proof ? [{ t: "kv", k: L("Minh ch\u1EE9ng"), v: d.proof }] : [],
    ...d.holder_name ? [{ t: "kv", k: L("Ch\u1EE7 s\u1EDF h\u1EEFu k\xFD x\xE1c nh\u1EADn"), v: `${d.holder_name} <${d.holder_email}>` }] : [],
    { t: "h1", text: L("Ng\u01B0\u1EDDi g\u1EEDi") },
    { t: "kv", k: L("T\xEAn"), v: dash(who.name) },
    { t: "kv", k: L("Vai tr\xF2"), v: dash(who.role) },
    { t: "kv", k: "Email", v: dash(d.contact_email) }
  ];
}
