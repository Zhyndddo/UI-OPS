"use client";
import "./DemoFetch";
import DemoBanner from "./DemoBanner";
import DateInput from "./DateInput";
import { LinkChips } from "./Linkify";
import { useEffect, useRef, useState } from "react";
import { RIGHTS, cleanDeclaration, rsub } from "./rightsForm";
import { composerRule } from "./personName";
import { TERMS_URL, COPYRIGHT_POLICY_URL } from "./releaseInfoForm";
import { buildRightsPdf } from "./rightsPdf";
import { buildInfoPdf } from "./releaseInfoPdf";
import { infoBlocks, metadataBlocks, infoFileName, metadataFileName } from "./releaseInfoDocs";
import { buildDocx } from "./docxLite";
import { cleanReleaseInfo, isMediaKind, restFilled, softMissing } from "./releaseInfoForm";
import { InfoPasteImport, META_KEYS } from "./ReleaseInfoPaste";
import { ForkCards, getCarry, setCarry } from "./EntryFork";
import { ReleaseInfoSections, AiTaggingBlock, FileSlot, TracksDetail, InfoTip, LyricsField, EMPTY as INFO_EMPTY, InfoDocsPanel, makeInfoDocs, prefillInfo, productPatch, infoSectionCount, INFO_MOBILE_CSS } from "./ReleaseInfoSections";
import ReleaseIntroStep, { TermsBlock, ProductCard } from "./ReleaseIntroStep";
import { L, LE, getLang } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
import { RolePicker } from "./PhaiSinhPickers";
const OR = "#f26a0f", OR_DK = "#c2410c", BORDER = "#f5d9c3";
const card = { background: "#fff", border: "1px solid #ececec", borderRadius: 24, padding: "22px 22px 24px", marginBottom: 18 };
const optBox = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px 12px 14px", background: "#fff", border: `1px solid ${on ? OR : BORDER}`, borderRadius: 12, cursor: "pointer", flex: "1 1 200px", minWidth: 0, maxWidth: "100%", boxSizing: "border-box", fontWeight: 700, fontSize: 15 });
function Num({ n, title }) {
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 40, height: 40, borderRadius: 20, background: "#fdeadd", color: OR_DK, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" } }, n), /* @__PURE__ */ React.createElement("h2", { style: { margin: 0, fontSize: 21 } }, title));
}
function rightsBlocks(d, who) {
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
const u8b64 = (u) => {
  let s2 = "";
  for (let i = 0; i < u.length; i += 32768) s2 += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return btoa(s2);
};
const blobUrl = (u, type) => URL.createObjectURL(new Blob([u], { type }));
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const HELP = {
  get song_title() {
    return L("T\xEAn ch\xEDnh th\u1EE9c c\u1EE7a ca kh\xFAc, \u0111\xFAng nh\u01B0 s\u1EBD hi\u1EC3n th\u1ECB khi ph\xE1t h\xE0nh.");
  },
  get composer() {
    return L("Nh\u1EADp t\xEAn th\u1EADt c\u1EE7a ng\u01B0\u1EDDi s\xE1ng t\xE1c. Nhi\u1EC1u ng\u01B0\u1EDDi: c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y.");
  },
  get performer() {
    return L("Ca s\u0129 / ngh\u1EC7 s\u0129 tr\xECnh b\xE0y ch\xEDnh tr\xEAn b\u1EA3n ghi.");
  },
  get producer() {
    return L("Ng\u01B0\u1EDDi s\u1EA3n xu\u1EA5t \xE2m nh\u1EA1c (h\xF2a \xE2m ph\u1ED1i kh\xED) c\u1EE7a b\u1EA3n ghi.");
  },
  get mixer() {
    return L("Ng\u01B0\u1EDDi mix b\u1EA3n ghi.");
  }
};
const RIGHT_HELP = {
  get master() {
    return L("Quy\u1EC1n c\u1EE7a nh\xE0 s\u1EA3n xu\u1EA5t b\u1EA3n ghi \xE2m: quy\u1EC1n \u0111\u1ED1i v\u1EDBi ch\xEDnh b\u1EA3n thu \xE2m (file master) \u2014 ai b\u1ECF v\u1ED1n / s\u1EDF h\u1EEFu b\u1EA3n thu. Quy\u1EBFt \u0111\u1ECBnh vi\u1EC7c ph\xE1t h\xE0nh, ph\xE2n ph\u1ED1i, \u0111\u0103ng t\u1EA3i b\u1EA3n ghi l\xEAn c\xE1c n\u1EC1n t\u1EA3ng.");
  },
  get performing() {
    return L("Quy\u1EC1n c\u1EE7a ng\u01B0\u1EDDi bi\u1EC3u di\u1EC5n (ca s\u0129, nh\u1EA1c c\xF4ng): quy\u1EC1n \u0111\u1ED1i v\u1EDBi ph\u1EA7n tr\xECnh di\u1EC5n c\xF3 trong b\u1EA3n ghi \u2014 \u0111\u01B0\u1EE3c n\xEAu t\xEAn, b\u1EA3o v\u1EC7 s\u1EF1 to\xE0n v\u1EB9n c\u1EE7a ph\u1EA7n bi\u1EC3u di\u1EC5n, v\xE0 cho ph\xE9p / nh\u1EADn th\xF9 lao khi b\u1EA3n ghi \u0111\u01B0\u1EE3c khai th\xE1c.");
  },
  get publishing() {
    return L("Quy\u1EC1n t\xE1c gi\u1EA3 (nh\u1EA1c v\xE0 l\u1EDDi): quy\u1EC1n c\u1EE7a nh\u1EA1c s\u0129 / nh\xE0 xu\u1EA5t b\u1EA3n \xE2m nh\u1EA1c \u0111\u1ED1i v\u1EDBi ch\xEDnh t\xE1c ph\u1EA9m \xE2m nh\u1EA1c \u2014 cho ph\xE9p sao ch\xE9p, ph\xE1t h\xE0nh, bi\u1EC3u di\u1EC5n, \u0111\u01B0a l\xEAn m\u1EA1ng b\u1EA3n nh\u1EA1c / l\u1EDDi c\u1EE7a ca kh\xFAc.");
  }
};
const HOW_HELP = () => [
  [L("S\u1EDF h\u1EEFu"), L("B\u1EA1n (ho\u1EB7c c\xF4ng ty b\u1EA1n) l\xE0 ch\u1EE7 c\u1EE7a quy\u1EC1n \u0111\xF3.")],
  [L("\u0110\u01B0\u1EE3c c\u1EA5p ph\xE9p"), L("Quy\u1EC1n thu\u1ED9c ng\u01B0\u1EDDi kh\xE1c, nh\u01B0ng h\u1ECD \u0111\xE3 cho ph\xE9p b\u1EA1n ph\xE1t h\xE0nh \u2014 c\u1EA7n g\u1EEDi k\xE8m x\xE1c nh\u1EADn (tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng).")]
];
function Check({ on, onChange, label, sub, fit }) {
  return /* @__PURE__ */ React.createElement("label", { style: fit ? { ...optBox(on), flex: "1 1 max-content" } : optBox(on) }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: on, onChange: (e) => onChange(e.target.checked), style: { width: 20, height: 20, accentColor: OR, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { minWidth: 0, overflowWrap: "anywhere" } }, label, sub && /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontWeight: 400, fontSize: 13, color: "#666" } }, sub)));
}
const trackRightsUsed = (t) => {
  const r = t.rights || {};
  return !!(String(t.rights_note || "").trim() || r.platforms || r.term || r.proof || RIGHTS.some((x) => r.owned?.[x.key] || r.licensed?.[x.key]));
};
function TrackRights({ n, t, upd, input, help }) {
  const r = t.rights || {};
  const setR = (patch) => upd({ rights: { ...r, ...patch } });
  const setRt = (grp, key, on) => {
    const other = grp === "owned" ? "licensed" : "owned";
    setR({ [grp]: { ...r[grp] || {}, [key]: on }, [other]: on ? { ...r[other] || {}, [key]: false } : r[other] || {} });
  };
  const used = trackRightsUsed(t);
  const anyLic = RIGHTS.some((x) => r.licensed?.[x.key]);
  const h = { fontWeight: 700, margin: "12px 0 8px", fontSize: 14 };
  return /* @__PURE__ */ React.createElement("details", { style: { border: `1px solid ${used ? OR : "#ececec"}`, borderRadius: 14, padding: "10px 12px", marginTop: 10, background: "#fff" } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", fontWeight: 700, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", null, n, ". ", t.title), /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 600, fontSize: 12.5, color: used ? OR_DK : "#777" } }, used ? L("\u25CF \u0111\xE3 ghi ri\xEAng") : L("gi\u1ED1ng ph\u1EA7n chung")), /* @__PURE__ */ React.createElement(InfoTip, { text: L("M\u1EDF ra \u0111\u1EC3 \u0111i\u1EC1n quy\u1EC1n ri\xEAng cho track n\xE0y n\u1EBFu kh\xE1c ph\u1EA7n x\xE1c nh\u1EADn chung (quy\u1EC1n s\u1EDF h\u1EEFu / c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng, th\u1EDDi h\u1EA1n). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC kh\xF4ng c\u1EA7n m\u1EDF.") })), /* @__PURE__ */ React.createElement("div", { style: { background: "#fdf1e8", border: `1px solid ${BORDER}`, borderRadius: 14, padding: 12, marginTop: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { ...h, marginTop: 0 } }, L("C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, RIGHTS.map((x) => /* @__PURE__ */ React.createElement(Check, { key: x.key, on: !!r.owned?.[x.key], onChange: (on) => setRt("owned", x.key, on), label: x.vi, sub: rsub(x) }))), /* @__PURE__ */ React.createElement("div", { style: h }, L("C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, RIGHTS.map((x) => /* @__PURE__ */ React.createElement(Check, { key: x.key, on: !!r.licensed?.[x.key], onChange: (on) => setRt("licensed", x.key, on), label: x.vi, sub: rsub(x) }))), anyLic && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { style: h }, L("Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3):")), /* @__PURE__ */ React.createElement("textarea", { style: { ...input, minHeight: 56 }, value: r.proof || "", maxLength: 500, onChange: (e) => setR({ proof: e.target.value }) }), /* @__PURE__ */ React.createElement(LinkChips, { text: r.proof })), /* @__PURE__ */ React.createElement("div", { style: h }, L("N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Check, { fit: true, on: r.platforms === "all", onChange: (on) => setR({ platforms: on ? "all" : "" }), label: L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng") }), /* @__PURE__ */ React.createElement(Check, { fit: true, on: r.platforms === "some", onChange: (on) => setR({ platforms: on ? "some" : "" }), label: L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn") })), r.platforms === "some" && /* @__PURE__ */ React.createElement("input", { style: { ...input, marginTop: 8 }, placeholder: L("N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)"), value: r.platforms_note || "", maxLength: 300, onChange: (e) => setR({ platforms_note: e.target.value }) }), /* @__PURE__ */ React.createElement("div", { style: h }, L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:"), /* @__PURE__ */ React.createElement(InfoTip, { text: L("Th\u1EDDi gian ngh\u1EC7 s\u0129 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EA3n ghi. Th\u1EDDi h\u1EA1n VIEENT ph\xE1t h\xE0nh v\u1EABn theo h\u1EE3p \u0111\u1ED3ng \u0111\xE3 k\xFD.") })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Check, { fit: true, on: r.term === "perpetual", onChange: (on) => setR({ term: on ? "perpetual" : "" }), label: L("V\u0129nh vi\u1EC5n") }), /* @__PURE__ */ React.createElement(Check, { fit: true, on: r.term === "limited", onChange: (on) => setR({ term: on ? "limited" : "" }), label: L("C\xF3 th\u1EDDi h\u1EA1n") })), r.term === "limited" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 } }, [["term_from", L("T\u1EEB ng\xE0y")], ["term_to", L("\u0110\u1EBFn ng\xE0y")]].map(([k, lab]) => /* @__PURE__ */ React.createElement("label", { key: k, style: { flex: "1 1 160px", fontSize: 13, fontWeight: 700 } }, lab, ":", /* @__PURE__ */ React.createElement(DateInput, { value: r[k] || "", min: k === "term_to" ? r.term_from || void 0 : void 0, onChange: (e) => setR({ [k]: e.target.value }), style: { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" } })))), /* @__PURE__ */ React.createElement("div", { style: h }, L("Ghi ch\xFA th\xEAm cho track n\xE0y:")), /* @__PURE__ */ React.createElement("textarea", { style: { ...input, minHeight: 56 }, value: t.rights_note || "", maxLength: 600, placeholder: L("vd: beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027"), onChange: (e) => upd({ rights_note: e.target.value }) }), /* @__PURE__ */ React.createElement(LinkChips, { text: t.rights_note })));
}
const openTerms = (e) => {
  const el = document.getElementById("terms-block");
  if (el) {
    e.preventDefault();
    el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
};
const SHOW_RIGHT_EXPIRY = false;
export default function RightsFormPageDemo(props) {
  useLang(!!props.demo);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, !props.embedded && /* @__PURE__ */ React.createElement(DemoBanner, null), props.demo && !props.embedded && /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement(RightsFormPageInner, { ...props }));
}
function OldDeclarationView({ v }) {
  const grey = { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", background: "#eceff1", color: "#666", fontSize: 14, fontFamily: "inherit" };
  const row = (label, val) => /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#777", fontWeight: 600, marginBottom: 3 } }, label), /* @__PURE__ */ React.createElement("input", { readOnly: true, disabled: true, style: grey, value: val || "\u2014" }));
  const rightLine = (r) => v.owned?.[r.key] ? L("Quy\u1EC1n s\u1EDF h\u1EEFu") : v.licensed?.[r.key] ? L("Quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p") + (v.licensed_until?.[r.key] ? ` (${String(v.licensed_until[r.key]).split("-").reverse().join("/")})` : "") : "\u2014";
  const platformsTxt = v.platforms === "all" ? L("T\u1EA5t c\u1EA3 n\u1EC1n t\u1EA3ng") : v.platforms === "some" ? v.platforms_note || L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng") : "";
  const termTxt = v.term === "perpetual" ? L("V\u0129nh vi\u1EC5n") : v.term === "limited" ? v.term_note || L("C\xF3 th\u1EDDi h\u1EA1n") : "";
  return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, padding: "12px 14px", borderRadius: 12, background: "#f4f5f6", border: "1px dashed #bbb" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: "#444" } }, L("B\u1EA3n \u0111\xE3 khai b\xE1o (ch\u1EC9 xem \u2014 kh\xF4ng th\u1EC3 s\u1EEDa, kh\xF4ng g\u1EEDi email)")), row(L("T\xEAn b\xE0i h\xE1t"), v.song_title), row(L("S\xE1ng t\xE1c"), v.composer), row(L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y"), v.performer), row(L("Producer"), v.producer), row(L("Mixer"), v.mixer), RIGHTS.map((r) => /* @__PURE__ */ React.createElement("div", { key: r.key }, row(r.vi, rightLine(r)))), row(L("N\u1EC1n t\u1EA3ng"), platformsTxt), row(L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:"), termTxt), v.created_at ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 12.5, color: "#888" } }, L("Khai b\xE1o l\xFAc"), " ", new Date(v.created_at).toLocaleString("vi-VN")) : null);
}
function RightsFormPageInner({ token = "", withInfo = false, demo = false, hideFork = false, embedded = false }) {
  const infoOn = !!withInfo;
  const [info, setInfo] = useState(INFO_EMPTY);
  useEffect(() => {
    if (!(demo && !token && withInfo)) return;
    const c = getCarry();
    if (c) {
      setInfo((o) => ({ ...o, label: o.label || c.label || "", sender_name: o.sender_name || c.sender_name || "", sender_role: o.sender_role || c.sender_role || "", contact_email: o.contact_email || c.contact_email || "" }));
      if (c.contact_email) setF((p) => ({ ...p, contact_email: p.contact_email || c.contact_email }));
    }
  }, []);
  const [aiPolicyOpen, setAiPolicyOpen] = useState(0);
  const [step, setStep] = useState(withInfo && !embedded ? 0 : 1);
  const [introErr, setIntroErr] = useState("");
  const [genreOpts, setGenreOpts] = useState([]);
  const [savedInfoStatus, setSavedInfoStatus] = useState("");
  const [inboxKey, setInboxKey] = useState("");
  useEffect(() => {
    try {
      const a = new Uint8Array(12);
      crypto.getRandomValues(a);
      setInboxKey(Array.from(a, (x) => x.toString(16).padStart(2, "0")).join(""));
    } catch (e) {
    }
  }, []);
  const [infoOut, setInfoOut] = useState({ status: "idle", pdfUrl: "", docs: null, msg: "" });
  const [localDocs, setLocalDocs] = useState([]);
  const [help, setHelp] = useState(false);
  const [picked, setPicked] = useState({ title: "", token: "" });
  const [state, setState] = useState(token ? "loading" : "ready");
  const [f, setF] = useState({ song_title: "", composer: "", performer: "", producer: "", mixer: "", owned: {}, licensed: {}, licensed_until: {}, contact_email: "", term_from: "", term_to: "", holder_name: "", holder_email: "", proof: "", proof_image: "", platforms: "", platforms_note: "", term: "", term_note: "", signer_name: "" });
  const [err, setErr] = useState("");
  const [errList, setErrList] = useState([]);
  const langNow = getLang();
  useEffect(() => {
    setErrList([]);
    setIntroErr("");
    setErr("");
  }, [langNow]);
  const errMarks = useRef([]);
  const ERR_ID = { meta: "sec-meta", tracks: "sec-tracks", rights: "sec-rights", holder: "sec-rights", platforms: "e-platforms", term: "e-term", extra: "sec-extra", time: "sec-time", files: "sec-files", promo: "sec-promo", package: "sec-package", sender: "sec-sender", reason: "e-reason", consent: "ck-consent", truth: "ck-truth", terms: "ck-terms", ai: "ck-ai", ai_tagging: "e-ai-tag" };
  const clearErrMarks = () => {
    errMarks.current.forEach((el) => {
      el.style.outline = "";
      el.style.outlineOffset = "";
    });
    errMarks.current = [];
  };
  const errTarget = (key, target) => {
    const own = target ? document.getElementById(target) : null;
    if (own) return own;
    const el = document.getElementById(ERR_ID[key] || "");
    if (!el) return null;
    return /^sec-/.test(ERR_ID[key]) ? el.parentElement || el : el;
  };
  const markErrs = (list) => {
    clearErrMarks();
    list.forEach(({ key, target }) => {
      const box = errTarget(key, target);
      if (!box || errMarks.current.includes(box)) return;
      box.style.outline = "2px solid #d12a1c";
      box.style.outlineOffset = "3px";
      errMarks.current.push(box);
    });
  };
  const [dup, setDup] = useState(null);
  const [dupMode, setDupMode] = useState("");
  const [mailAsk, setMailAsk] = useState(null);
  const askMail = (what, to) => new Promise((resolve) => setMailAsk({ what, to, resolve }));
  const answerMail = (yes) => {
    const r = mailAsk?.resolve;
    setMailAsk(null);
    if (r) r(!!yes);
  };
  const [dd, setDd] = useState({ email: "", reason: "", challenge: "", code: "", msg: "", busy: false, copyMsg: "", view: null });
  const [unlock, setUnlock] = useState(null);
  const [changeReason, setChangeReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [consent, setConsent] = useState(false);
  const tokens = useRef({ vt: "", st: "" });
  const [agreeTruth, setAgreeTruth] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const clientInfo = () => {
    try {
      return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: navigator.language, screen: `${screen.width}x${screen.height}`, platform: navigator.userAgentData?.platform || navigator.platform || "" };
    } catch (e) {
      return {};
    }
  };
  useEffect(() => {
    try {
      ["400", "600", "700", "800"].forEach((w) => document.fonts.load(`${w} 24px ${getComputedStyle(document.body).fontFamily}`, "Khai b\xE1o b\u1EA3n quy\u1EC1n"));
    } catch (e) {
    }
    if (!token) fetch("/api/rights-declaration?q=_warm").catch(() => {
    });
    fetch("/api/rights-declaration?view=1", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (j?.vt) tokens.current.vt = j.vt;
    }).catch(() => {
    });
  }, [token]);
  const [result, setResult] = useState(null);
  const hp = useRef(null);
  useEffect(() => {
    if (!token) return;
    fetch(`/api/rights-declaration?token=${encodeURIComponent(token)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (!j?.release) {
        setState("bad");
        return;
      }
      setF((p) => ({ ...p, song_title: j.release.title, performer: j.release.performer, composer: j.release.composer }));
      setState("ready");
    }).catch(() => setState("bad"));
  }, [token]);
  const multiRel = infoOn && (info.release_type === "EP" || info.release_type === "Album");
  const infoToken = token || (picked.token && picked.title === f.song_title ? picked.token : "");
  useEffect(() => {
    if (!infoOn) return;
    if (!infoToken) {
      fetch("/api/release-info?genres=1", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
        if (j && Array.isArray(j.genres)) setGenreOpts(j.genres);
      }).catch(() => {
      });
      return;
    }
    fetch(`/api/release-info?token=${encodeURIComponent(infoToken)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (!j?.release) return;
      setInfo((cur) => draftAppliedRef.current || hasPrefill.current ? cur : { ...prefillInfo(j), ...j.saved ? {} : { lyricist: cur.lyricist, genres: cur.genres, lyrics: cur.lyrics, project_kind: cur.project_kind, release_time: cur.release_time, preview_time: cur.preview_time, tiktok_demo_date: cur.tiktok_demo_date, profile_links: cur.profile_links, release_date: cur.release_date || prefillInfo(j).release_date } });
      setGenreOpts(Array.isArray(j.genres) ? j.genres : []);
      if (j.product && !draftAppliedRef.current && !hasPrefill.current) setInfo((cur) => productPatch(j.product, cur, j.genres));
      setSavedInfoStatus(j.saved ? String(j.saved.status || "submitted") : "");
    }).catch(() => {
    });
  }, [infoOn, infoToken]);
  const draftKey = `vieent_khaibao_draft_${token ? token.slice(0, 40) : "blank"}_demo_page`;
  const restoredRef = useRef(false);
  const draftAppliedRef = useRef(false);
  const hasPrefill = useRef(typeof window !== "undefined" && /[?&]p=/.test(window.location.search));
  const [draftNote, setDraftNote] = useState(false);
  useEffect(() => {
    if (state !== "ready" || restoredRef.current) return;
    restoredRef.current = true;
    try {
      const d = JSON.parse(window.localStorage.getItem(draftKey) || "null");
      if (!d || !d.f || Date.now() - (d.at || 0) > 14 * 864e5) return;
      setF((p) => ({ ...p, ...d.f }));
      if (infoOn && d.info) setInfo((cur) => ({ ...cur, ...d.info }));
      if (d.picked && d.picked.title) setPicked(d.picked);
      if (infoOn && d.step === 1) setStep(1);
      draftAppliedRef.current = true;
      setDraftNote(true);
    } catch (e) {
    }
  }, [state, draftKey, infoOn]);
  useEffect(() => {
    if (state !== "ready" || !restoredRef.current) return;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), f, info: infoOn ? info : null, step, picked }));
      } catch (e) {
      }
    }, 800);
    return () => clearTimeout(t);
  }, [state, draftKey, f, info, step, picked, infoOn]);
  useEffect(() => {
    if (state !== "ready" || !hasPrefill.current) return;
    const p = new URLSearchParams(window.location.search).get("p");
    hasPrefill.current = false;
    fetch(`/api/rights-declaration?prefill=${encodeURIComponent(p || "")}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (!j?.form) return;
      draftAppliedRef.current = true;
      setF((o) => ({ ...o, ...j.form }));
      if (infoOn && j.info && Object.keys(j.info).length) setInfo((o) => ({ ...o, ...prefillInfo({ saved: { answers: j.info } }) }));
    }).catch(() => {
    });
  }, [state, infoOn]);
  const clearDraft = () => {
    try {
      window.localStorage.removeItem(draftKey);
    } catch (e) {
    }
  };
  const reopenUrl = infoOn && infoToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/newprojectdemo/${encodeURIComponent(infoToken)}/thong-tin` : "";
  const reopenBox = infoOn && savedInfoStatus && reopenUrl ? /* @__PURE__ */ React.createElement("div", { style: { background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "12px 14px", margin: "10px 0", fontSize: 14 } }, /* @__PURE__ */ React.createElement("b", null, L("S\u1EA3n ph\u1EA9m n\xE0y \u0111\xE3 c\xF3 th\xF4ng tin ph\xE1t h\xE0nh \u0111\u01B0\u1EE3c g\u1EEDi.")), " ", L("B\u1EA1n c\xF3 th\u1EC3 xem l\u1EA1i, s\u1EEDa v\xE0 t\u1EA3i th\xEAm file t\u1EA1i trang ri\xEAng."), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("a", { href: reopenUrl, style: { display: "inline-block", padding: "10px 14px", borderRadius: 10, background: OR, color: "#fff", fontWeight: 800, textDecoration: "none" } }, L("Xem / s\u1EEDa th\xF4ng tin \u0111\xE3 g\u1EEDi \u2192")))) : null;
  const draftBox = draftNote ? /* @__PURE__ */ React.createElement("div", { style: { background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "10px 14px", margin: "12px 0 0", fontSize: 14 } }, L("\u0110\xE3 kh\xF4i ph\u1EE5c b\u1EA3n nh\xE1p t\u1EEB l\u1EA7n \u0111i\u1EC1n tr\u01B0\u1EDBc tr\xEAn thi\u1EBFt b\u1ECB n\xE0y."), " ", /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    clearDraft();
    window.location.reload();
  }, style: { border: "none", background: "none", color: "#c2410c", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0 } }, L("B\u1EAFt \u0111\u1EA7u l\u1EA1i"))) : null;
  const mergedInfo = (d) => ({ ...info, song_title: d.song_title, performer: d.performer, composer: d.composer, producer: d.producer, mixer: d.mixer, lyricist: String(info.lyricist || "").trim() || d.composer, contact_email: d.contact_email });
  const metaOrder = [
    { key: "song_title", store: "f", label: L("T\xEAn s\u1EA3n ph\u1EA9m / Product title") },
    { key: "performer", store: "f", label: L("Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y / Main artist") },
    ...infoOn ? [{ key: "featuring", store: "info", label: L("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c / Featuring artist"), hint: L("(n\u1EBFu c\xF3 / if any)") }] : [],
    { key: "composer", store: "f", label: L("S\xE1ng t\xE1c / Composer"), copy: infoOn ? "lyricist" : "", short: L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi") },
    ...infoOn ? [{ key: "lyricist", store: "info", label: L("Ng\u01B0\u1EDDi vi\u1EBFt l\u1EDDi / Lyricist"), hint: L("(tr\u1ED1ng = nh\u01B0 ng\u01B0\u1EDDi s\xE1ng t\xE1c / empty = same as composer)"), copy: "composer", short: L("S\xE1ng t\xE1c") }] : [],
    { key: "producer", store: "f", label: L("Nh\xE0 s\u1EA3n xu\u1EA5t / Producer"), copy: "mixer", short: "Mixer" },
    { key: "mixer", store: "f", label: L("Ng\u01B0\u1EDDi ph\u1ED1i \xE2m / Mixer"), copy: "producer", short: "Producer" }
  ];
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  useEffect(() => {
    setUnlock(null);
    setDupMode("");
    setDd((d) => ({ ...d, challenge: "", code: "", msg: "", copyMsg: "", view: null }));
    const t = f.song_title.trim(), a = f.performer.trim();
    if (t.length < 2 || !a) {
      setDup(null);
      return;
    }
    let live = true;
    const h = setTimeout(() => {
      fetch(`/api/rights-declaration?check=1&title=${encodeURIComponent(t)}&artist=${encodeURIComponent(a)}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
        if (live) setDup(j);
      }).catch(() => {
      });
    }, 600);
    return () => {
      live = false;
      clearTimeout(h);
    };
  }, [f.song_title, f.performer]);
  const locked = !!(dup?.declared && !unlock);
  async function dupCall(payload) {
    setDd((d) => ({ ...d, busy: true, msg: "" }));
    const { r, j } = await post({ claim: dup.claim, ...payload });
    setDd((d) => ({ ...d, busy: false }));
    if (!r.ok) {
      setDd((d) => ({ ...d, msg: j.error ? LE(j.error) : LE("L\u1ED7i {0}", r.status) }));
      return null;
    }
    return j;
  }
  async function viewOld() {
    setDupMode("view");
    const j = await dupCall({ action: "view" });
    if (j?.view) setDd((d) => ({ ...d, view: j.view }));
  }
  async function sendOldCode() {
    if (!await askMail(L("M\xE3 x\xE1c nh\u1EADn 6 s\u1ED1 \u0111\u1EC3 xo\xE1 khai b\xE1o c\u0169"), [dd.email.trim() || dup?.masked || L("email \u0111\xE3 d\xF9ng cho khai b\xE1o c\u0169")])) return;
    const j = await dupCall({ action: "old_code", typed_email: dd.email, reason: dd.reason });
    if (j) setDd((d) => ({ ...d, challenge: j.challenge, code: "", maskedTo: j.masked || "" }));
  }
  async function verifyOld() {
    const j = await dupCall({ action: "old_verify", challenge: dd.challenge, code: dd.code.trim(), typed_email: dd.email, reason: dd.reason });
    if (j) {
      setUnlock({ replaceToken: j.replaceToken });
      setChangeReason(dd.reason);
    }
  }
  const setRight = (grp, key, on) => setF((p) => {
    const other = grp === "owned" ? "licensed" : "owned";
    return { ...p, [grp]: { ...p[grp], [key]: on }, [other]: on ? { ...p[other], [key]: false } : p[other] };
  });
  const post = async (payload) => {
    const r = await fetch("/api/rights-declaration", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ website: hp.current?.value || "", ...payload }) });
    return { r, j: await r.json().catch(() => ({})) };
  };
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setErr("");
    setErrList([]);
    clearErrMarks();
    const senderName = String(info.sender_name || "").trim(), senderRole = String(info.sender_role || "").trim();
    if (locked) {
      setErr(LE("B\xE0i h\xE1t n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o \u2014 vui l\xF2ng ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 ho\u1EB7c xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o."));
      return;
    }
    const errs = [];
    const add = (key, msg, target) => {
      if (!errs.some((x) => x.msg === msg)) errs.push({ key, msg, ...target ? { target } : {} });
    };
    if (!senderName) add("sender", LE("Vui l\xF2ng nh\u1EADp T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin."));
    if (!senderRole) add("sender", LE("Vui l\xF2ng nh\u1EADp ch\u1EE9c v\u1EE5 / vai tr\xF2 c\u1EE7a b\u1EA1n (vd: \u0111\u1EA1i di\u1EC7n ngh\u1EC7 s\u0129, label ngh\u1EC7 s\u0129)."));
    const v = cleanDeclaration({ ...f, signer_name: senderName, signer_role: senderRole });
    if (!v.ok) (v.errors || [{ key: "meta", error: v.error }]).forEach((x) => add(x.key, x.error, x.target));
    {
      const nk = (x) => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const people = (x) => String(x || "").split(/[,;&\/+]| và | and /i).map(nk).filter(Boolean);
      const mains = people(f.performer);
      const dup2 = infoOn ? people(info.featuring).find((x) => mains.includes(x)) : "";
      if (dup2) add("meta", LE("Ngh\u1EC7 s\u0129 h\u1EE3p t\xE1c kh\xF4ng th\u1EC3 tr\xF9ng v\u1EDBi ngh\u1EC7 s\u0129 tr\xECnh b\xE0y ch\xEDnh (\u201C{0}\u201D).", dup2));
      const one = people(f.composer).find((x) => x.split(" ").length < 2);
      if (one) add("meta", LE("Ng\u01B0\u1EDDi s\xE1ng t\xE1c ph\u1EA3i l\xE0 t\xEAn th\u1EADt g\u1ED3m \xEDt nh\u1EA5t 2 t\u1EEB (\u201C{0}\u201D ch\u1EC9 c\xF3 1 t\u1EEB). Nhi\u1EC1u ng\u01B0\u1EDDi: c\xE1ch nhau b\u1EB1ng d\u1EA5u ph\u1EA9y.", one));
    }
    if (unlock && changeReason.trim().length < 5) add("reason", LE("Vui l\xF2ng nh\u1EADp l\xFD do thay \u0111\u1ED5i (\xEDt nh\u1EA5t 5 k\xFD t\u1EF1)."));
    if (infoOn && v.data) {
      const ci = cleanReleaseInfo(mergedInfo(v.data), { intro: true });
      if (!ci.ok) (ci.errors || [{ key: "meta", error: ci.error }]).forEach((x) => {
        if (x.key === "sender" && errs.some((e2) => e2.key === "sender" && /email/i.test(e2.msg))) return;
        add(x.key, x.error, x.target);
      });
      else if (genreOpts.length) (ci.data.genres || []).forEach((g, i) => {
        if (!genreOpts.some((o) => o.value === g)) add("meta", LE("Th\u1EC3 lo\u1EA1i \u201C{0}\u201D kh\xF4ng c\xF3 trong danh s\xE1ch. H\xE3y b\u1EA5m v\xE0o \xF4 Th\u1EC3 lo\u1EA1i v\xE0 ch\u1ECDn l\u1EA1i t\u1EEB danh s\xE1ch.", g), `genre-sel-${i}`);
      });
    }
    if (!consent) add("consent", LE("Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn th\xF4ng tin x\xE1c minh."));
    if (!agreeTruth) add("truth", LE("Vui l\xF2ng t\xEDch x\xE1c nh\u1EADn cam k\u1EBFt th\xF4ng tin khai b\xE1o ch\xEDnh x\xE1c v\xE0 quy\u1EC1n s\u1EDF h\u1EEFu / \u1EE7y quy\u1EC1n."));
    if (!agreeTerms) add("terms", LE("Vui l\xF2ng t\xEDch \u0111\u1ED3ng \xFD \u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng, Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n v\xE0 Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI c\u1EE7a VIEENT."));
    if (errs.length) {
      setErrList(errs);
      if (errs[0].key === "intro") {
        setIntroErr(errs[0].msg);
        if (embedded) {
          setTimeout(() => {
            try {
              document.getElementById("prod-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
            } catch (e2) {
            }
          }, 50);
        } else goStep(0);
        return;
      }
      const shown = errs.filter((x) => x.key !== "intro");
      markErrs(shown);
      setTimeout(() => {
        const t = errTarget(errs[0].key, errs[0].target);
        if (t) {
          t.style.scrollMarginTop = "90px";
          t.scrollIntoView({ behavior: "smooth", block: errs[0].target ? "center" : "start" });
          if (errs[0].target) {
            try {
              t.focus({ preventScroll: true });
            } catch (e2) {
            }
          }
        }
      }, 30);
      return;
    }
    if (infoOn && v.data) {
      if (isMediaKind(mergedInfo(v.data).project_kind) && restFilled(mergedInfo(v.data)) === 0 && !window.confirm(L("B\u1EA1n ch\u01B0a \u0111i\u1EC1n m\u1EE5c n\xE0o \u1EDF ph\u1EA7n T\u01B0 li\u1EC7u truy\u1EC1n th\xF4ng / \u0110\u1ECBnh h\u01B0\u1EDBng n\u1ED9i dung. N\u1EBFu g\u1EEDi b\xE2y gi\u1EDD, b\u1EA1n s\u1EBD c\u1EA7n g\u1EEDi c\u1EADp nh\u1EADt b\u1ED5 sung cho VIEENT sau. V\u1EABn g\u1EEDi?"))) {
        const t = document.getElementById("sec-promo");
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    if (infoOn && v.data) {
      const softMiss = softMissing(mergedInfo(v.data));
      if (softMiss.length && !window.confirm(L("B\u1EA1n ch\u01B0a \u0111i\u1EC1n: {0}. C\xE1c m\u1EE5c n\xE0y kh\xF4ng b\u1EAFt bu\u1ED9c, nh\u01B0ng \u0111i\u1EC1n \u0111\u1EE7 gi\xFAp VIEENT ph\xE1t h\xE0nh nhanh h\u01A1n v\xE0 tr\xE1nh ph\u1EA3i h\u1ECFi l\u1EA1i. V\u1EABn g\u1EEDi?", softMiss.join(", ")))) return;
    }
    {
      const to = [v.data.contact_email, v.data.holder_email].filter(Boolean);
      if (unlock) to.push(L("email c\u1EE7a khai b\xE1o c\u0169 (th\xF4ng b\xE1o b\u1ECB thay th\u1EBF)"));
      if (to.length && !await askMail(L("B\u1EA3n ghi nh\u1EADn khai b\xE1o (PDF) v\xE0 th\xF4ng b\xE1o"), to)) return;
    }
    setBusy(true);
    try {
      setStage(L("\u0110ang ghi nh\u1EADn\u2026"));
      const vr = await post({ action: "attest", form: v.data, consent: true, agreements: { consent, truth: agreeTruth, terms: agreeTerms, ai_policy: agreeTerms, lang: getLang() }, client: clientInfo(), viewToken: tokens.current.vt });
      if (!vr.r.ok) {
        setErr(vr.j.error ? LE(vr.j.error) : LE("L\u1ED7i {0}", vr.r.status));
        setBusy(false);
        return;
      }
      setStage(L("\u0110ang t\u1EA1o file PDF\u2026"));
      const fam = getComputedStyle(document.body).fontFamily;
      const bytes = await buildRightsPdf({ ...v.data, release_date: info.release_date || "" }, null, fam, null);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      let infoPdf64 = "";
      if (infoOn) {
        try {
          const ib = await buildInfoPdf(infoBlocks({ ...mergedInfo(v.data), sender_name: senderName, sender_role: senderRole }));
          let s2 = "";
          for (let i = 0; i < ib.length; i += 32768) s2 += String.fromCharCode.apply(null, ib.subarray(i, i + 32768));
          infoPdf64 = btoa(s2);
        } catch (e2) {
        }
      }
      let docxBody = {};
      const localDocs2 = [];
      try {
        const mi = { ...mergedInfo(v.data), sender_name: senderName, sender_role: senderRole };
        if (infoOn) {
          const [wi, wm] = [await buildDocx(infoBlocks(mi)), await buildDocx(metadataBlocks(mi))];
          docxBody = { infoDocxBase64: u8b64(wi), metaDocxBase64: u8b64(wm) };
          localDocs2.push({ name: infoFileName(mi) + ".docx", label: L("\u2B07 T\u1EA3i file Word \u2014 Th\xF4ng tin ph\xE1t h\xE0nh (.docx)"), url: blobUrl(wi, DOCX) }, { name: metadataFileName(mi) + ".docx", label: L("\u2B07 T\u1EA3i file Word \u2014 Metadata (Lyrics) (.docx)"), url: blobUrl(wm, DOCX) });
          if (infoPdf64) {
            const bin2 = atob(infoPdf64), ab = new Uint8Array(bin2.length);
            for (let i = 0; i < bin2.length; i++) ab[i] = bin2.charCodeAt(i);
            localDocs2.unshift({ name: infoFileName(mi) + ".pdf", label: L("\u2B07 T\u1EA3i PDF \u2014 Th\xF4ng tin ph\xE1t h\xE0nh"), url: blobUrl(ab, "application/pdf") });
          }
        } else {
          const wr = await buildDocx(rightsBlocks(v.data, { name: senderName, role: senderRole }));
          docxBody = { rightsDocxBase64: u8b64(wr) };
          localDocs2.push({ name: "Khai-bao-ban-quyen.docx", label: L("\u2B07 T\u1EA3i file Word \u2014 Khai b\xE1o b\u1EA3n quy\u1EC1n (.docx)"), url: blobUrl(wr, DOCX) });
        }
      } catch (e2) {
      }
      setLocalDocs(localDocs2);
      const pdfBlobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      setStage(L("\u0110ang l\u01B0u l\xEAn h\u1EC7 th\u1ED1ng & g\u1EEDi email\u2026 (v\xE0i gi\xE2y)"));
      const { r, j } = await post({ token: token || (picked.token && picked.title === f.song_title ? picked.token : ""), form: v.data, pdfBase64: btoa(bin), ...infoPdf64 ? { infoPdfBase64: infoPdf64 } : {}, ...docxBody, auditToken: vr.j.auditToken, ...infoOn ? { info: mergedInfo(v.data), infoDemo: !!demo, inboxKey } : {}, ...unlock ? { replaceToken: unlock.replaceToken, change_reason: changeReason.trim() } : {} });
      if (!r.ok) {
        setErr(j.error ? LE(j.error) : LE("L\u1ED7i {0}", r.status));
        setResult({ pdfBlobUrl, failed: true });
        setBusy(false);
        return;
      }
      setResult({ replaced: !!j.replaced, pdfBlobUrl, pdfSaved: j.pdfSaved, emailed: !!j.emailed, email: v.data.contact_email, signRequested: !!j.signRequested, holderMailed: j.holderMailed, holderEmail: v.data.holder_email });
      if (infoOn) {
        setInfoOut({ status: "working", pdfUrl: "", docs: null, msg: "" });
        if (infoToken) makeInfoDocs(infoToken, mergedInfo(v.data)).then(setInfoOut);
        else setInfoOut({ status: "unlinked", pdfUrl: "", docs: null, msg: "" });
      }
      clearDraft();
      setState("done");
      if (j.emailed) {
        setBusy(false);
        return;
      }
      const a = document.createElement("a");
      a.href = pdfBlobUrl;
      a.download = `Khai-bao-ban-quyen-${(v.data.song_title || "ca-khuc").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (ex) {
      setErr(LE("C\xF3 l\u1ED7i khi t\u1EA1o file PDF. Vui l\xF2ng th\u1EED l\u1EA1i."));
    }
    setBusy(false);
    setStage("");
  }
  const wrap = { minHeight: "100vh", background: "#fafafa", color: "#111", padding: "20px 16px 48px" };
  const inner = { maxWidth: 760, margin: "0 auto" };
  if (state === "loading") return /* @__PURE__ */ React.createElement("div", { style: wrap }, /* @__PURE__ */ React.createElement("div", { style: inner }, L("\u0110ang t\u1EA3i\u2026")));
  if (state === "bad") return /* @__PURE__ */ React.createElement("div", { style: wrap }, /* @__PURE__ */ React.createElement("div", { style: inner }, /* @__PURE__ */ React.createElement("h1", null, L("Link kh\xF4ng h\u1EE3p l\u1EC7")), /* @__PURE__ */ React.createElement("p", null, L("Link n\xE0y kh\xF4ng \u0111\xFAng ho\u1EB7c \u0111\xE3 b\u1ECB thay \u0111\u1ED5i. Vui l\xF2ng xin l\u1EA1i link t\u1EEB VIEENT."))));
  if (state === "done") return /* @__PURE__ */ React.createElement("div", { style: wrap }, /* @__PURE__ */ React.createElement("div", { style: inner }, /* @__PURE__ */ React.createElement("div", { style: { ...card, textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 44 } }, "\u2705"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 26 } }, L("\u0110\xE3 g\u1EEDi khai b\xE1o")), result?.replaced && /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 700 } }, L("Khai b\xE1o m\u1EDBi \u0111\xE3 thay th\u1EBF khai b\xE1o c\u0169 c\u1EE7a b\xE0i h\xE1t (b\u1EA3n c\u0169 \u0111\u01B0\u1EE3c l\u01B0u l\u1EA1i \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).")), /* @__PURE__ */ React.createElement("p", null, L("C\u1EA3m \u01A1n b\u1EA1n. B\u1ED9 ph\u1EADn AR c\u1EE7a VIEENT s\u1EBD ki\u1EC3m tra v\xE0 x\xE1c nh\u1EADn."), " ", result?.emailed ? L("B\u1EA3n khai b\xE1o (PDF) \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi t\u1EDBi {0}.", result.email) : L("File PDF \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i xu\u1ED1ng thi\u1EBFt b\u1ECB c\u1EE7a b\u1EA1n."), result?.email && !result?.emailed ? L(" Kh\xF4ng g\u1EEDi \u0111\u01B0\u1EE3c email, n\xEAn file \u0111\xE3 \u0111\u01B0\u1EE3c t\u1EA3i v\u1EC1 thi\u1EBFt b\u1ECB.") : ""), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 14, color: "#9a3412", fontWeight: 600 } }, L("\u24D8 N\u1EBFu b\u1EA1n kh\xF4ng nh\u1EADn \u0111\u01B0\u1EE3c b\u1EA3n ghi nh\u1EADn khai b\xE1o g\u1EEDi v\u1EC1 email, b\u1EA1n c\xF3 th\u1EC3 li\xEAn h\u1EC7 qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c tr\u1EF1c ti\u1EBFp \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nha")), result?.signRequested && /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 700, color: "#2b4a7a" } }, result.holderMailed === false ? L("Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email x\xE1c nh\u1EADn t\u1EDBi {0} \u2014 AR s\u1EBD g\u1EEDi l\u1EA1i.", result.holderEmail) : L("\u0110\xE3 g\u1EEDi link x\xE1c nh\u1EADn t\u1EDBi {0}. Khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c AR x\xE1c nh\u1EADn sau khi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n x\xE1c nh\u1EADn.", result.holderEmail)), /* @__PURE__ */ React.createElement("a", { href: result?.pdfBlobUrl, download: "Khai-bao-ban-quyen.pdf", style: { color: OR_DK, fontWeight: 700 } }, L("T\u1EA3i l\u1EA1i file PDF")), localDocs.length > 0 && (infoOut.status === "unlinked" || !infoOn) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left", fontSize: 14 } }, /* @__PURE__ */ React.createElement("b", null, L("File \u0111\u1EC3 xem l\u1EA1i nh\u1EEFng g\xEC b\u1EA1n \u0111\xE3 \u0111i\u1EC1n")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 8 } }, localDocs.map((x) => /* @__PURE__ */ React.createElement("a", { key: x.name, href: x.url, download: x.name, style: { color: OR_DK, fontWeight: 700 } }, x.label))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#777", marginTop: 6 } }, L("C\xE1c file n\xE0y c\u0169ng \u0111\xE3 \u0111\u01B0\u1EE3c g\u1EEDi k\xE8m email x\xE1c nh\u1EADn."))), infoOn && infoOut.status === "unlinked" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left", fontSize: 14 } }, /* @__PURE__ */ React.createElement("b", null, L("Th\xF4ng tin ph\xE1t h\xE0nh \u0111\xE3 \u0111\u01B0\u1EE3c ghi nh\u1EADn.")), " ", L("VIEENT s\u1EBD li\xEAn k\u1EBFt v\u1EDBi s\u1EA3n ph\u1EA9m v\xE0 t\u1EA1o h\u1ED3 s\u01A1 (PDF / Word) trong th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m.")), infoOn && infoToken && infoOut.status !== "unlinked" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement(InfoDocsPanel, { token: infoToken, out: infoOut })), reopenUrl && infoOut.status !== "unlinked" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, padding: "12px 14px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left", fontSize: 14 } }, /* @__PURE__ */ React.createElement("b", null, L("Link \u0111\u1EC3 quay l\u1EA1i xem / s\u1EEDa th\xF4ng tin ph\xE1t h\xE0nh v\xE0 t\u1EA3i th\xEAm file")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 } }, /* @__PURE__ */ React.createElement("input", { readOnly: true, value: reopenUrl, onFocus: (e) => e.target.select(), style: { flex: "1 1 220px", minWidth: 0, padding: "10px 12px", border: "1px solid #ddd", borderRadius: 10, fontSize: 14 } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    try {
      navigator.clipboard.writeText(reopenUrl);
    } catch (e) {
    }
  }, style: { padding: "10px 14px", borderRadius: 10, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 800, cursor: "pointer" } }, "Copy link"))), !infoOn && process.env.NEXT_PUBLIC_RELEASE_INFO_STEP2 === "1" && (token || picked.token) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 18, padding: "14px 16px", border: `1px solid ${BORDER}`, borderRadius: 14, textAlign: "left" } }, /* @__PURE__ */ React.createElement("b", null, L("B\u01B0\u1EDBc 2 (ti\u1EBFp theo): Th\xF4ng tin ph\xE1t h\xE0nh")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: "#555", margin: "4px 0 10px" } }, L("\u0110i\u1EC1n th\xEAm th\u1EC3 lo\u1EA1i, l\u1EDDi b\xE0i h\xE1t, ng\xE0y gi\u1EDD ph\xE1t h\xE0nh, t\u1EA3i file audio / artwork\u2026")), /* @__PURE__ */ React.createElement("a", { href: `/newprojectdemo/${encodeURIComponent(token || picked.token)}/thong-tin`, style: { display: "inline-block", padding: "11px 16px", borderRadius: 12, background: OR, color: "#fff", fontWeight: 800, textDecoration: "none" } }, L("Ti\u1EBFp t\u1EE5c b\u01B0\u1EDBc 2 \u2192"))), result?.pdfSaved === false && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, color: "#888" } }, L("L\u01B0u \xFD: b\u1EA3n PDF ch\u01B0a l\u01B0u \u0111\u01B0\u1EE3c l\xEAn h\u1EC7 th\u1ED1ng \u2014 vui l\xF2ng gi\u1EEF l\u1EA1i file v\u1EEBa t\u1EA3i v\xE0 g\u1EEDi cho AR n\u1EBFu \u0111\u01B0\u1EE3c y\xEAu c\u1EA7u.")))));
  const goStep = (n) => {
    setStep(n);
    try {
      window.scrollTo({ top: 0 });
    } catch (e) {
    }
  };
  const goToErr = (key, target) => {
    if (key === "intro") {
      goStep(0);
      return;
    }
    const t = errTarget(key, target);
    if (t) {
      t.style.scrollMarginTop = "90px";
      t.scrollIntoView({ behavior: "smooth", block: target ? "center" : "start" });
      if (target) {
        try {
          t.focus({ preventScroll: true });
        } catch (e) {
        }
      }
    }
  };
  function introNext() {
    const multi = info.release_type === "EP" || info.release_type === "Album";
    if (!String(info.label || "").trim()) {
      setIntroErr(LE("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng)."));
      return;
    }
    if (!info.release_type) {
      setIntroErr(LE("Vui l\xF2ng ch\u1ECDn lo\u1EA1i h\xECnh: Single / EP / Album."));
      return;
    }
    if (demo && !token) {
      if (String(info.sender_name || "").trim().length < 2) {
        setIntroErr(LE("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi."));
        return;
      }
      if (!String(info.sender_role || "").trim()) {
        setIntroErr(LE("Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c)."));
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(f.contact_email || "").trim())) {
        setIntroErr(LE("Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7."));
        return;
      }
    }
    if (multi && (info.tracks || []).filter((t) => String((typeof t === "string" ? t : t?.title) || "").trim()).length < (info.release_type === "Album" ? 6 : 4)) {
      setIntroErr(LE("Vui l\xF2ng nh\u1EADp tracklist c\u1EE7a {0} (\xEDt nh\u1EA5t {1} track).", info.release_type, info.release_type === "Album" ? 6 : 4));
      return;
    }
    setIntroErr("");
    goStep(1);
  }
  const pin = { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" };
  const senderCard = /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "14px 16px" } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Ng\u01B0\u1EDDi g\u1EEDi")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *")), /* @__PURE__ */ React.createElement("input", { style: pin, value: info.sender_name || "", maxLength: 120, onChange: (e) => setInfo((o) => ({ ...o, sender_name: e.target.value })), autoComplete: "name" })), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement(RolePicker, { value: info.sender_role || "", onChange: (v) => setInfo((o) => ({ ...o, sender_role: v })) })), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, L("Email li\xEAn h\u1EC7 *")), /* @__PURE__ */ React.createElement("input", { type: "email", inputMode: "email", style: pin, value: f.contact_email, maxLength: 120, placeholder: "ten@email.com", autoComplete: "email", onChange: (e) => {
    set("contact_email", e.target.value);
    setInfo((o) => ({ ...o, contact_email: e.target.value }));
  } })));
  if (infoOn && step === 0) return /* @__PURE__ */ React.createElement("div", { style: wrap, className: "rf-shell" }, /* @__PURE__ */ React.createElement("style", null, INFO_MOBILE_CSS), /* @__PURE__ */ React.createElement("div", { style: inner }, !embedded && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("span", { style: { color: "#666", fontSize: 14 } }, L("B\u01B0\u1EDBc 1/2"))), draftBox, reopenBox, demo && !token && !hideFork && /* @__PURE__ */ React.createElement(ForkCards, { value: "new", onPick: (k) => {
    if (k === "phai_sinh") {
      setCarry({ label: info.label, sender_name: info.sender_name, sender_role: info.sender_role, contact_email: f.contact_email || info.contact_email });
      window.location.href = "/newphaisinhdemo?fork=phai_sinh";
    }
  } }), /* @__PURE__ */ React.createElement(ReleaseIntroStep, { f: info, setF: setInfo, onNext: introNext, err: introErr, demo, openAi: aiPolicyOpen, hideLabel: embedded, extra: demo && !token && !embedded ? senderCard : null })));
  const anyLicensed = RIGHTS.some((r) => f.licensed[r.key]);
  const input = { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" };
  return /* @__PURE__ */ React.createElement("form", { onSubmit: submit, style: wrap, autoComplete: "off", className: `rf-shell${help ? " rf-help" : ""}` }, mailAsk && /* @__PURE__ */ React.createElement("div", { role: "dialog", "aria-modal": "true", onClick: () => answerMail(false), style: { position: "fixed", inset: 0, zIndex: 90, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { background: "#fff", color: "#222", borderRadius: 16, padding: "20px 18px", maxWidth: 460, width: "100%", boxShadow: "0 12px 40px rgba(0,0,0,.3)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 28, lineHeight: 1 } }, "\u2709\uFE0F"), /* @__PURE__ */ React.createElement("h3", { style: { margin: "10px 0 6px", fontSize: 19, color: OR_DK } }, L("X\xE1c nh\u1EADn th\xF4ng tin v\xE0 g\u1EEDi email")), /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 6px", fontSize: 14.5, lineHeight: 1.5 } }, L("B\u1EA5m x\xE1c nh\u1EADn s\u1EBD G\u1EECI EMAIL:"), " ", /* @__PURE__ */ React.createElement("b", null, mailAsk.what)), /* @__PURE__ */ React.createElement("ul", { style: { margin: "0 0 10px", paddingLeft: 20, fontSize: 14.5 } }, mailAsk.to.map((t, i) => /* @__PURE__ */ React.createElement("li", { key: i }, /* @__PURE__ */ React.createElement("b", null, t)))), /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 14px", fontSize: 13, color: "#777" } }, L("Ch\u1EC9 b\u1EA5m x\xE1c nh\u1EADn khi \u0111\xFAng l\xE0 b\u1EA1n mu\u1ED1n g\u1EEDi. B\u1EA5m H\u1EE7y \u0111\u1EC3 quay l\u1EA1i, kh\xF4ng c\xF3 email n\xE0o \u0111\u01B0\u1EE3c g\u1EEDi.")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", autoFocus: true, onClick: () => answerMail(true), style: { flex: "1 1 200px", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("X\xE1c nh\u1EADn & g\u1EEDi email")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => answerMail(false), style: { flex: "0 1 110px", padding: "14px", background: "#fff", color: "#333", border: "1px solid #ccc", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, L("H\u1EE7y"))))), /* @__PURE__ */ React.createElement("div", { style: inner }, /* @__PURE__ */ React.createElement("input", { ref: hp, name: "website", tabIndex: -1, autoComplete: "off", "aria-hidden": "true", style: { position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setHelp((h) => !h), "aria-pressed": help, title: L("B\u1EA5m \u0111\u1EC3 xem h\u01B0\u1EDBng d\u1EABn \u0111i\u1EC1n form"), style: { color: help ? OR_DK : "#555", fontSize: 13, fontWeight: 700, background: help ? "#fdeadd" : "none", border: `1px dashed ${help ? OR : "#bbb"}`, borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" } }, L("\u24D8 H\u01B0\u1EDBng d\u1EABn khai b\xE1o b\u1EA3n quy\u1EC1n \xB7 Ca kh\xFAc m\u1EDBi"))), /* @__PURE__ */ React.createElement("span", { style: { background: OR, color: "#fff", fontWeight: 800, padding: "8px 18px", borderRadius: 20, fontSize: 14, display: "inline-block" } }, L("FORM KHAI B\xC1O")), draftBox, reopenBox, infoOn && embedded && /* @__PURE__ */ React.createElement("div", { id: "prod-card", style: { margin: "12px 0 4px" } }, /* @__PURE__ */ React.createElement(ProductCard, { f: info, setF: setInfo, hideLabel: true }), introErr && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 } }, introErr)), infoOn && !embedded && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => goStep(0), style: { border: "none", background: "none", color: OR_DK, fontWeight: 700, cursor: "pointer", padding: "10px 0 0", fontFamily: "inherit" } }, "\u2190 ", info.label || "Label", " \xB7 ", info.release_type || L("Lo\u1EA1i h\xECnh"), " ", L("(s\u1EEDa)")), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 34, margin: "14px 0 4px", lineHeight: 1.15 } }, infoOn ? L("X\xE1c nh\u1EADn b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh") : L("Khai b\xE1o b\u1EA3n quy\u1EC1n ca kh\xFAc m\u1EDBi")), /* @__PURE__ */ React.createElement("style", null, INFO_MOBILE_CSS), /* @__PURE__ */ React.createElement("style", null, `
        html, body { overflow-x: hidden; }
        .rf-shell, .rf-shell * { box-sizing: border-box; min-width: 0; }
        .rf-shell { overflow-wrap: anywhere; word-break: normal; -webkit-text-size-adjust: 100%; }
        .rf-shell input, .rf-shell textarea, .rf-shell select, .rf-shell button { max-width: 100%; font-size: 16px; }
        .rf-shell h1 { overflow-wrap: break-word; }
        @media (max-width: 560px) {
          .rf-shell { padding: 12px 10px 40px !important; }
          .rf-shell h1 { font-size: 25px !important; line-height: 1.2 !important; }
          .rf-shell h2 { font-size: 18px !important; }
          .rf-shell label { flex: 1 1 100% !important; }
          .rf-shell div[style*="flex: 1 1 200px"] { flex: 1 1 100% !important; }
          .rf-shell input[inputmode="numeric"] { letter-spacing: 6px !important; font-size: 22px !important; }
          .rf-shell input[type="date"], .rf-shell input[data-date] { min-height: 44px; }
          .rf-shell button { min-height: 44px; }
        }
        .rf-help input::placeholder, .rf-help textarea::placeholder { color: #d12a1c; opacity: 0.85; font-weight: 600; }
      `), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Vui l\xF2ng \u0111i\u1EC1n v\xE0 t\xEDch \u0111\u1EE7 c\xE1c m\u1EE5c."), help && /* @__PURE__ */ React.createElement("b", { style: { color: "#d12a1c" } }, " ", L("\u0110ang b\u1EADt h\u01B0\u1EDBng d\u1EABn: ch\u1EEF \u0111\u1ECF trong \xF4 l\xE0 g\u1EE3i \xFD c\u1EA7n \u0111i\u1EC1n."))), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-meta", n: 1, title: L("Th\xF4ng tin metadata") }), infoOn ? /* @__PURE__ */ React.createElement(InfoPasteImport, { f: info, setF: setInfo, extraApply: (p) => setF((o) => {
    const n = { ...o };
    META_KEYS.forEach((k) => {
      if (p[k]) n[k] = p[k];
    });
    return n;
  }) }) : /* @__PURE__ */ React.createElement(InfoPasteImport, { onlyKeys: META_KEYS, extraApply: (p) => setF((o) => {
    const n = { ...o };
    META_KEYS.forEach((k) => {
      if (p[k]) n[k] = p[k];
    });
    return n;
  }) }), metaOrder.map((m) => {
    const val = m.store === "info" ? info[m.key] || "" : f[m.key] || "";
    const put = (v) => m.store === "info" ? setInfo((o) => ({ ...o, [m.key]: v })) : set(m.key, v);
    const twin = m.copy ? metaOrder.find((x) => x.key === m.copy) : null;
    const twinVal = twin ? twin.store === "info" ? info[twin.key] || "" : f[twin.key] || "" : "";
    return /* @__PURE__ */ React.createElement("div", { key: m.key, style: { marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, m.label, m.hint && /* @__PURE__ */ React.createElement(React.Fragment, null, " ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 400, color: "#777", fontSize: 12.5 } }, m.hint)), ":", m.key === "composer" && /* @__PURE__ */ React.createElement(InfoTip, { text: composerRule() })), twin && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        disabled: !String(twinVal).trim(),
        onClick: () => put(twinVal),
        title: L("Ch\xE9p n\u1ED9i dung t\u1EEB \xF4 {0} sang \xF4 n\xE0y", twin.short),
        style: { border: `1px solid ${OR}`, background: "#fff", color: OR_DK, borderRadius: 8, padding: "2px 9px", fontSize: 12, fontWeight: 700, cursor: String(twinVal).trim() ? "pointer" : "default", opacity: String(twinVal).trim() ? 1 : 0.4, fontFamily: "inherit" }
      },
      L("\u21A4 Gi\u1ED1ng {0}", twin.short)
    )), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement(
      "input",
      {
        style: { ...input, color: OR_DK, fontWeight: 700 },
        value: val,
        onChange: (e) => put(e.target.value),
        maxLength: 200,
        placeholder: help ? HELP[m.key] || "" : "",
        autoComplete: "off"
      }
    )));
  }), infoOn && /* @__PURE__ */ React.createElement(LyricsField, { token: infoToken, inboxKey: infoToken ? "" : inboxKey, value: info.lyrics, onChange: (v) => setInfo((o) => ({ ...o, lyrics: v })) }), infoOn && /* @__PURE__ */ React.createElement(AiTaggingBlock, { f: info, setF: setInfo, onReenter: () => {
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
    }
  }, onPolicy: () => {
    setAiPolicyOpen((n) => n + 1);
    goStep(0);
  } })), dup?.release && !dup.declared && /* @__PURE__ */ React.createElement("div", { style: { background: "#eef6ff", border: "1px solid #c7d8f5", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 } }, L("H\u1EC7 th\u1ED1ng nh\u1EADn ra s\u1EA3n ph\u1EA9m"), " ", /* @__PURE__ */ React.createElement("b", null, dup.release.title), " ", L("c\u1EE7a VIEENT \u2014 khai b\xE1o s\u1EBD \u0111\u01B0\u1EE3c g\u1EAFn v\xE0o s\u1EA3n ph\u1EA9m n\xE0y.")), dup?.declared && !unlock && /* @__PURE__ */ React.createElement("div", { style: { ...card, border: "2px solid #d12a1c", background: "#fff5f4" } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#d12a1c", color: "#fff", fontWeight: 800, fontSize: 18, borderRadius: 12, padding: "14px 16px", textAlign: "center" } }, L("B\xE0i h\xE1t \u0111\xE3 \u0111\u01B0\u1EE3c khai b\xE1o, b\u1EA1n c\xF3 ch\u1EAFc mu\u1ED1n xo\xE1 khai b\xE1o c\u0169?")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setDupMode("delete"), style: { flex: 1, minWidth: 180, padding: "12px", fontWeight: 800, fontSize: 15, borderRadius: 12, border: "none", cursor: "pointer", background: dupMode === "delete" ? "#a11" : "#d12a1c", color: "#fff", fontFamily: "inherit" } }, L("1. \u0110\u1ED3ng \xFD xo\xE1")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: viewOld, style: { flex: 1, minWidth: 180, padding: "12px", fontWeight: 800, fontSize: 15, borderRadius: 12, border: "2px solid #d12a1c", cursor: "pointer", background: "#fff", color: "#d12a1c", fontFamily: "inherit" } }, L("2. Xem l\u1EA1i b\u1EA3n \u0111\xE3 khai b\xE1o"))), dupMode === "delete" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 14 } }, /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 8px" } }, L("H\xE3y nh\u1EADp email b\u1EA1n \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o \u0111\u1EC3 x\xE1c nh\u1EADn khai b\xE1o tr\u01B0\u1EDBc. Email \u0111\xE3 s\u1EED d\u1EE5ng l\xE0"), " ", /* @__PURE__ */ React.createElement("b", null, dup.masked || L("(kh\xF4ng c\xF3)")), (dup.maskedAlt || []).length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, " ", L("ho\u1EB7c email kh\xE1c VIEENT \u0111\xE3 cho ph\xE9p:"), " ", /* @__PURE__ */ React.createElement("b", null, dup.maskedAlt.join(", "))), " ", L("Nh\xE2n vi\xEAn VIEENT c\xF3 th\u1EC3 d\xF9ng email n\u1ED9i b\u1ED9 (email \u0111\u0103ng nh\u1EADp h\u1EC7 th\u1ED1ng).")), /* @__PURE__ */ React.createElement("input", { type: "email", style: input, placeholder: L("Email \u0111\xE3 d\xF9ng \u0111\u1EC3 khai b\xE1o"), value: dd.email, onChange: (e) => setDd((d) => ({ ...d, email: e.target.value })), disabled: !!dd.challenge }), /* @__PURE__ */ React.createElement("textarea", { style: { ...input, marginTop: 8, minHeight: 70 }, placeholder: L("L\xFD do xo\xE1 khai b\xE1o c\u0169"), value: dd.reason, onChange: (e) => setDd((d) => ({ ...d, reason: e.target.value })), maxLength: 500, disabled: !!dd.challenge }), !dd.challenge ? /* @__PURE__ */ React.createElement("button", { type: "button", disabled: dd.busy, onClick: sendOldCode, style: { marginTop: 8, padding: "10px 16px", fontWeight: 800, borderRadius: 10, border: "none", background: "#d12a1c", color: "#fff", cursor: "pointer", fontFamily: "inherit" } }, dd.busy ? L("\u0110ang g\u1EEDi\u2026") : L("G\u1EEDi m\xE3 x\xE1c nh\u1EADn v\u1EC1 email c\u0169")) : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, marginBottom: 4 } }, L("\u0110\xE3 g\u1EEDi m\xE3 6 s\u1ED1 t\u1EDBi"), " ", dd.maskedTo || dup.masked, L(". Nh\u1EADp m\xE3:")), /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", maxLength: 6, value: dd.code, onChange: (e) => setDd((d) => ({ ...d, code: e.target.value.replace(/\D/g, "").slice(0, 6) })), placeholder: "______", style: { ...input, fontSize: 24, letterSpacing: 8, textAlign: "center", fontWeight: 800 } }), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: dd.busy || dd.code.length !== 6, onClick: verifyOld, style: { marginTop: 8, padding: "10px 16px", fontWeight: 800, borderRadius: 10, border: "none", background: "#d12a1c", color: "#fff", cursor: "pointer", fontFamily: "inherit" } }, dd.busy ? L("\u0110ang ki\u1EC3m tra\u2026") : L("X\xE1c nh\u1EADn & xo\xE1 khai b\xE1o c\u0169")))), dupMode === "view" && dd.view && /* @__PURE__ */ React.createElement(OldDeclarationView, { v: dd.view }), dd.msg && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, color: "#a11", fontWeight: 700 } }, dd.msg)), unlock && /* @__PURE__ */ React.createElement("div", { style: { background: "#fff8e6", border: "1px solid #f0d089", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 } }, L("\u0110\xE3 x\xE1c nh\u1EADn email c\u0169. Khai b\xE1o m\u1EDBi d\u01B0\u1EDBi \u0111\xE2y s\u1EBD"), " ", /* @__PURE__ */ React.createElement("b", null, L("thay th\u1EBF")), " ", L("khai b\xE1o c\u0169 (b\u1EA3n c\u0169 v\u1EABn \u0111\u01B0\u1EE3c l\u01B0u \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu).")), /* @__PURE__ */ React.createElement("div", { style: locked ? { filter: "blur(3px) grayscale(1)", opacity: 0.45, pointerEvents: "none", userSelect: "none" } : void 0, "aria-hidden": locked }, multiRel && /* @__PURE__ */ React.createElement(TracksDetail, { f: info, setF: setInfo, n: 2 }), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-rights", n: multiRel ? 3 : 2, title: multiRel ? L("X\xE1c nh\u1EADn quy\u1EC1n \u2014 chung cho c\u1EA3 {0}", info.release_type) : L("X\xE1c nh\u1EADn quy\u1EC1n"), sub: multiRel ? L("Ph\u1EA7n n\xE0y \xE1p d\u1EE5ng chung cho t\u1EA5t c\u1EA3 c\xE1c track trong {0}. Track n\xE0o kh\xE1c th\xEC ghi ch\xFA ri\xEAng \u1EDF cu\u1ED1i m\u1EE5c.", info.release_type) : void 0 }), /* @__PURE__ */ React.createElement("div", { style: { background: "#fdf1e8", border: `1px solid ${BORDER}`, borderRadius: 18, padding: 16 } }, /* @__PURE__ */ React.createElement("p", { style: { marginTop: 0 } }, L("T\xF4i cam k\u1EBFt c\xF3"), " ", /* @__PURE__ */ React.createElement("b", null, L("\u0111\u1EA7y \u0111\u1EE7 3 quy\u1EC1n")), " ", L("\u0111\u1EC3 ph\xE1t h\xE0nh"), " ", multiRel ? L("c\xE1c ca kh\xFAc trong {0} n\xE0y", info.release_type) : L("ca kh\xFAc n\xE0y"), L(", g\u1ED3m:")), help && /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1px solid #f2b58e", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontSize: 13, lineHeight: 1.55, color: "#d12a1c" } }, RIGHTS.map((r) => /* @__PURE__ */ React.createElement("div", { key: r.key, style: { marginBottom: 6 } }, /* @__PURE__ */ React.createElement("b", null, r.vi, rsub(r) ? ` ${rsub(r)}` : "", ":"), " ", RIGHT_HELP[r.key])), HOW_HELP().map(([k, v]) => /* @__PURE__ */ React.createElement("div", { key: k }, /* @__PURE__ */ React.createElement("b", null, k, ":"), " ", v))), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "10px 0 8px" } }, L("C\xE1c quy\u1EC1n t\xF4i s\u1EDF h\u1EEFu:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, RIGHTS.map((r) => /* @__PURE__ */ React.createElement(Check, { key: r.key, on: !!f.owned[r.key], onChange: (on) => setRight("owned", r.key, on), label: r.vi, sub: rsub(r) }))), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "16px 0 8px" } }, L("C\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EDFi ch\u1EE7 s\u1EDF h\u1EEFu quy\u1EC1n:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, RIGHTS.map((r) => /* @__PURE__ */ React.createElement("div", { key: r.key, style: { flex: "1 1 200px", display: "flex", flexDirection: SHOW_RIGHT_EXPIRY ? "column" : "row", gap: 6 } }, /* @__PURE__ */ React.createElement(Check, { on: !!f.licensed[r.key], onChange: (on) => setRight("licensed", r.key, on), label: r.vi, sub: rsub(r) }), SHOW_RIGHT_EXPIRY && /* @__PURE__ */ React.createElement("label", { style: { fontSize: 13, fontWeight: 700, opacity: f.licensed[r.key] ? 1 : 0.45 } }, L("Th\u1EDDi h\u1EA1n (c\xF3 hi\u1EC7u l\u1EF1c \u0111\u1EBFn ng\xE0y):"), /* @__PURE__ */ React.createElement(
    DateInput,
    {
      disabled: !f.licensed[r.key],
      value: f.licensed_until[r.key] || "",
      onChange: (e) => setF((p) => ({ ...p, licensed_until: { ...p.licensed_until, [r.key]: e.target.value } })),
      style: { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: f.licensed[r.key] ? "#fff" : "#f3f3f3" }
    }
  ))))), SHOW_RIGHT_EXPIRY && help && /* @__PURE__ */ React.createElement("div", { style: { color: "#d12a1c", fontSize: 12, fontWeight: 600, marginTop: 6 } }, L("Th\u1EDDi h\u1EA1n: ch\u1ECDn ng\xE0y cu\u1ED1i c\xF9ng m\xE0 quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p c\xF2n hi\u1EC7u l\u1EF1c. \u0110\u1EC3 tr\u1ED1ng n\u1EBFu kh\xF4ng gi\u1EDBi h\u1EA1n / ch\u01B0a r\xF5.")), /* @__PURE__ */ React.createElement("div", { style: { background: "#fde3d3", border: "1px solid #f2b58e", color: "#b0390b", fontWeight: 700, borderRadius: 12, padding: "12px 14px", margin: "14px 0", fontSize: 14 } }, L("\u0110\u1ED1i v\u1EDBi c\xE1c quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, vui l\xF2ng g\u1EEDi k\xE8m x\xE1c nh\u1EADn t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu: \u1EA3nh ch\u1EE5p m\xE0n h\xECnh tin nh\u1EAFn / email ho\u1EB7c h\u1EE3p \u0111\u1ED3ng.")), anyLicensed && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, L("Link minh ch\u1EE9ng t\u1EEB ch\u1EE7 s\u1EDF h\u1EEFu (n\u1EBFu c\xF3 \u2014 Drive, email, h\u1EE3p \u0111\u1ED3ng\u2026):")), /* @__PURE__ */ React.createElement("textarea", { style: { ...input, minHeight: 64 }, value: f.proof, onChange: (e) => set("proof", e.target.value), maxLength: 500, placeholder: help ? L("D\xE1n link Drive ch\u1EE9a \u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng, ho\u1EB7c ghi r\xF5 \u0111\xE3 g\u1EEDi cho ai") : "" }), /* @__PURE__ */ React.createElement(LinkChips, { text: f.proof }), (infoToken || infoOn && inboxKey) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement(FileSlot, { token: infoToken, inboxKey: infoToken ? "" : inboxKey, field: "proof.image", label: L("Ho\u1EB7c t\u1EA3i l\xEAn \u1EA3nh ch\u1EE5p minh ch\u1EE9ng (n\u1EBFu c\xF3)"), hint: L("\u1EA3nh ch\u1EE5p tin nh\u1EAFn / email / h\u1EE3p \u0111\u1ED3ng \u2014 \u0111\u01B0\u1EE3c l\u01B0u v\xE0o th\u01B0 m\u1EE5c Drive c\u1EE7a s\u1EA3n ph\u1EA9m"), value: f.proof_image, onChange: (v) => set("proof_image", v) }))), /* @__PURE__ */ React.createElement("div", { id: "e-platforms", style: { fontWeight: 700, margin: "10px 0 8px" } }, L("N\u1EC1n t\u1EA3ng \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p:")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Check, { fit: true, on: f.platforms === "all", onChange: (on) => set("platforms", on ? "all" : ""), label: L("T\u1EA5t c\u1EA3 c\xE1c n\u1EC1n t\u1EA3ng") }), /* @__PURE__ */ React.createElement(Check, { fit: true, on: f.platforms === "some", onChange: (on) => set("platforms", on ? "some" : ""), label: L("M\u1ED9t s\u1ED1 n\u1EC1n t\u1EA3ng theo th\u1ECFa thu\u1EADn") })), f.platforms === "some" && /* @__PURE__ */ React.createElement("input", { style: { ...input, marginTop: 8 }, placeholder: L("N\u1EC1n t\u1EA3ng n\xE0o? (v\xED d\u1EE5: Spotify, Zing MP3)"), value: f.platforms_note, onChange: (e) => set("platforms_note", e.target.value), maxLength: 300 }), /* @__PURE__ */ React.createElement("div", { id: "e-term", style: { fontWeight: 700, margin: "16px 0 8px" } }, L("Th\u1EDDi h\u1EA1n \u0111\u0103ng t\u1EA3i b\u1EA3n ghi:"), /* @__PURE__ */ React.createElement(InfoTip, { text: L("Th\u1EDDi gian ngh\u1EC7 s\u0129 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p s\u1EED d\u1EE5ng b\u1EA3n ghi. Th\u1EDDi h\u1EA1n VIEENT ph\xE1t h\xE0nh v\u1EABn theo h\u1EE3p \u0111\u1ED3ng \u0111\xE3 k\xFD.") })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Check, { fit: true, on: f.term === "perpetual", onChange: (on) => set("term", on ? "perpetual" : ""), label: L("V\u0129nh vi\u1EC5n") }), /* @__PURE__ */ React.createElement(Check, { fit: true, on: f.term === "limited", onChange: (on) => set("term", on ? "limited" : ""), label: L("C\xF3 th\u1EDDi h\u1EA1n") })), f.term === "limited" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 } }, [["term_from", L("T\u1EEB ng\xE0y")], ["term_to", L("\u0110\u1EBFn ng\xE0y")]].map(([k, lab]) => /* @__PURE__ */ React.createElement("label", { key: k, style: { flex: "1 1 200px", fontSize: 13, fontWeight: 700 } }, lab, ":", /* @__PURE__ */ React.createElement(
    DateInput,
    {
      value: f[k],
      min: k === "term_to" ? f.term_from || void 0 : void 0,
      onChange: (e) => set(k, e.target.value),
      style: { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" }
    }
  ))))), multiRel && (info.tracks || []).some((t) => String((typeof t === "string" ? t : t?.title) || "").trim()) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, L("Track n\xE0o kh\xE1c ph\u1EA7n chung?"), /* @__PURE__ */ React.createElement(InfoTip, { text: L("N\u1EBFu m\u1ED9t track c\xF3 ch\u1EE7 s\u1EDF h\u1EEFu, quy\u1EC1n \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p, n\u1EC1n t\u1EA3ng ho\u1EB7c th\u1EDDi h\u1EA1n kh\xE1c v\u1EDBi ph\u1EA7n x\xE1c nh\u1EADn chung \u1EDF tr\xEAn, h\xE3y ghi r\xF5 \u1EDF \xF4 c\u1EE7a track \u0111\xF3 (v\xED d\u1EE5: track 3 l\xE0 beat mua c\u1EE7a producer X, ch\u1EC9 \u0111\u01B0\u1EE3c c\u1EA5p ph\xE9p \u0111\u1EBFn 12/2027). Track n\xE0o gi\u1ED1ng ph\u1EA7n chung th\xEC \u0111\u1EC3 tr\u1ED1ng.") })), /* @__PURE__ */ React.createElement("div", { style: { color: "#777", fontSize: 12.5, margin: "4px 0 8px" } }, L("M\u1ED7i track m\u1EB7c \u0111\u1ECBnh gi\u1ED1ng ph\u1EA7n chung \u1EDF tr\xEAn. B\u1EA5m v\xE0o track \u0111\u1EC3 m\u1EDF v\xE0 \u0111i\u1EC1n ri\xEAng n\u1EBFu track \u0111\xF3 kh\xE1c.")), (info.tracks || []).map((t, i) => {
    const tt = typeof t === "string" ? { title: t } : t || {};
    if (!String(tt.title || "").trim()) return null;
    return /* @__PURE__ */ React.createElement(TrackRights, { key: i, n: i + 1, t: tt, input, help, upd: (patch) => setInfo((o) => ({ ...o, tracks: (o.tracks || []).map((x, xi) => xi === i ? { ...typeof x === "string" ? { title: x } : x, ...patch } : x) })) });
  }))), infoOn && /* @__PURE__ */ React.createElement(ReleaseInfoSections, { token: infoToken, inboxKey: infoToken ? "" : inboxKey, f: info, setF: setInfo, genreOpts, n0: multiRel ? 4 : 3, core: false, modern: true }), infoOn && /* @__PURE__ */ React.createElement(TermsBlock, null), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(Num, { id: "sec-sender", n: infoOn ? (multiRel ? 4 : 3) + infoSectionCount(info) : 3, title: L("Th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi") }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, L("T\xEAn Ng\u01B0\u1EDDi G\u1EEDi Th\xF4ng Tin (b\u1EAFt bu\u1ED9c):")), /* @__PURE__ */ React.createElement("input", { style: { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" }, value: info.sender_name || "", onChange: (e) => setInfo((o) => ({ ...o, sender_name: e.target.value })), maxLength: 120, placeholder: L("H\u1ECD v\xE0 t\xEAn ng\u01B0\u1EDDi \u0111i\u1EC1n form"), autoComplete: "name" })), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16 } }, /* @__PURE__ */ React.createElement(RolePicker, { value: info.sender_role || "", onChange: (v) => setInfo((o) => ({ ...o, sender_role: v })) })), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16 } }, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, L("Email c\u1EE7a b\u1EA1n (b\u1EAFt bu\u1ED9c \u2014 b\u1EA3n ghi nh\u1EADn khai b\xE1o s\u1EBD g\u1EEDi v\u1EC1 \u0111\xE2y):")), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "email",
      inputMode: "email",
      style: { width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 16, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit" },
      value: f.contact_email,
      onChange: (e) => set("contact_email", e.target.value),
      maxLength: 120,
      placeholder: "ten@email.com",
      autoComplete: "email",
      title: L("B\u1EA3n khai b\xE1o (PDF) s\u1EBD \u0111\u01B0\u1EE3c g\u1EEDi v\u1EC1 email n\xE0y.")
    }
  ))), /* @__PURE__ */ React.createElement("label", { id: "ck-consent", style: { display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: consent, onChange: (e) => setConsent(e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, L("T\xF4i \u0111\u1ED3ng \xFD cho VIEENT ghi nh\u1EADn thi\u1EBFt b\u1ECB, n\u1EC1n t\u1EA3ng v\xE0 th\u1EDDi gian khi t\xF4i g\u1EEDi khai b\xE1o n\xE0y \u2014 ch\u1EC9 nh\u1EB1m m\u1EE5c \u0111\xEDch x\xE1c \u0111\u1ECBnh ng\u01B0\u1EDDi khai b\xE1o."))), /* @__PURE__ */ React.createElement("label", { id: "ck-truth", style: { display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: agreeTruth, onChange: (e) => setAgreeTruth(e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, L("T\xF4i cam k\u1EBFt c\xE1c th\xF4ng tin khai b\xE1o l\xE0 ch\xEDnh x\xE1c; t\xF4i l\xE0 ch\u1EE7 s\u1EDF h\u1EEFu ho\u1EB7c \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n h\u1EE3p ph\xE1p \u0111\u1ED1i v\u1EDBi to\xE0n b\u1ED9 n\u1ED9i dung \u0111\xE3 g\u1EEDi. T\xF4i ch\u1ECBu ho\xE0n to\xE0n tr\xE1ch nhi\u1EC7m tr\u01B0\u1EDBc ph\xE1p lu\u1EADt \u0111\u1ED1i v\u1EDBi m\u1ECDi khi\u1EBFu n\u1EA1i, tranh ch\u1EA5p ph\xE1t sinh li\xEAn quan \u0111\u1EBFn n\u1ED9i dung \u0111\xE3 khai b\xE1o, v\xE0 hi\u1EC3u r\u1EB1ng VIEENT c\xF3 quy\u1EC1n t\u1EEB ch\u1ED1i, t\u1EA1m ng\u01B0ng ph\xE2n ph\u1ED1i ho\u1EB7c g\u1EE1 b\u1ECF n\u1ED9i dung n\u1EBFu ph\xE1t hi\u1EC7n th\xF4ng tin kh\xF4ng ch\xEDnh x\xE1c ho\u1EB7c c\xF3 tranh ch\u1EA5p b\u1EA3n quy\u1EC1n."))), /* @__PURE__ */ React.createElement("label", { id: "ck-terms", style: { display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 14px", fontSize: 14, fontWeight: 600, background: "#fff", border: "1px solid #ddd", borderRadius: 12, padding: "12px 14px" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: agreeTerms, onChange: (e) => setAgreeTerms(e.target.checked), style: { width: 20, height: 20, accentColor: OR, marginTop: 2, flex: "none" } }), /* @__PURE__ */ React.createElement("span", null, L("T\xF4i \u0111\xE3 \u0111\u1ECDc v\xE0 \u0111\u1ED3ng \xFD v\u1EDBi"), " ", /* @__PURE__ */ React.createElement("a", { href: TERMS_URL || "#terms-block", target: TERMS_URL ? "_blank" : void 0, rel: "noreferrer", onClick: TERMS_URL ? void 0 : openTerms, style: { color: OR_DK, textDecoration: "underline" } }, L("\u0110i\u1EC1u kho\u1EA3n s\u1EED d\u1EE5ng")), ", ", /* @__PURE__ */ React.createElement("a", { href: COPYRIGHT_POLICY_URL || "#terms-block", target: COPYRIGHT_POLICY_URL ? "_blank" : void 0, rel: "noreferrer", onClick: COPYRIGHT_POLICY_URL ? void 0 : openTerms, style: { color: OR_DK, textDecoration: "underline" } }, L("Ch\xEDnh s\xE1ch b\u1EA3n quy\u1EC1n")), " ", L("v\xE0"), " ", /* @__PURE__ */ React.createElement("a", { href: "#terms-block", onClick: openTerms, style: { color: OR_DK, textDecoration: "underline" } }, L("Quy \u0111\u1ECBnh ph\xE1t h\xE0nh nh\u1EA1c c\xF3 s\u1EED d\u1EE5ng AI")), " ", L("c\u1EE7a VIEENT."))), unlock && /* @__PURE__ */ React.createElement("div", { id: "e-reason", style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("label", { style: { fontWeight: 700, fontSize: 14 } }, L("L\xFD do thay \u0111\u1ED5i khai b\xE1o:")), /* @__PURE__ */ React.createElement("textarea", { style: { ...input, minHeight: 70 }, value: changeReason, onChange: (e) => setChangeReason(e.target.value), maxLength: 500, placeholder: L("V\xEC sao b\u1EA1n khai b\xE1o l\u1EA1i?") })), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff7ed", border: "1px solid #f5d9c3", color: "#9a3412", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14, fontWeight: 600 } }, L("\u24D8 N\u1EBFu b\u1EA1n kh\xF4ng nh\u1EADn \u0111\u01B0\u1EE3c b\u1EA3n ghi nh\u1EADn khai b\xE1o g\u1EEDi v\u1EC1 email, b\u1EA1n c\xF3 th\u1EC3 li\xEAn h\u1EC7 qu\u1EA3n l\xFD \u0111\u1ED1i t\xE1c tr\u1EF1c ti\u1EBFp \u0111\u1EC3 \u0111\u01B0\u1EE3c h\u1ED7 tr\u1EE3 nha")), errList.length > 0 && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { position: "fixed", left: 12, right: 12, bottom: 12, maxWidth: 680, margin: "0 auto", zIndex: 50, maxHeight: "40vh", overflowY: "auto", background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 14, padding: "12px 38px 12px 14px", fontWeight: 600, fontSize: 14, boxShadow: "0 6px 24px rgba(0,0,0,.18)" } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": L("\u0110\xF3ng"), onClick: () => {
    setErrList([]);
    clearErrMarks();
  }, style: { position: "absolute", top: 6, right: 8, border: "none", background: "none", color: "#a11", fontSize: 20, cursor: "pointer", lineHeight: 1 } }, "\xD7"), errList.length > 1 && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 6 } }, L("C\xF2n"), " ", errList.length, " ", L("m\u1EE5c c\u1EA7n s\u1EEDa (b\u1EA5m v\xE0o t\u1EEBng m\u1EE5c \u0111\u1EC3 \u0111\u1EBFn ch\u1ED7 c\u1EA7n s\u1EEDa):")), /* @__PURE__ */ React.createElement("ol", { style: { margin: 0, paddingLeft: errList.length > 1 ? 20 : 0, listStyle: errList.length > 1 ? "decimal" : "none" } }, errList.map((x, i) => /* @__PURE__ */ React.createElement("li", { key: i, style: { margin: "4px 0" } }, /* @__PURE__ */ React.createElement("a", { href: "#", onClick: (e) => {
    e.preventDefault();
    goToErr(x.key, x.target);
  }, style: { color: "#a11", textDecoration: "underline" } }, x.msg))))), err && /* @__PURE__ */ React.createElement("div", { style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontWeight: 600 } }, err, result?.failed && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("a", { href: result.pdfBlobUrl, download: "Khai-bao-ban-quyen.pdf", style: { color: OR_DK } }, L("T\u1EA3i file PDF v\u1EEBa t\u1EA1o")))), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: busy, style: { width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 } }, busy ? stage || L("\u0110ang x\u1EED l\xFD\u2026") : L("G\u1EEDi khai b\xE1o")), /* @__PURE__ */ React.createElement("p", { style: { marginTop: 18, borderTop: "2px solid #222", paddingTop: 12, fontWeight: 700 } }, /* @__PURE__ */ React.createElement("span", { style: { color: OR_DK } }, L("L\u01B0u \xFD:")), " ", L("Thi\u1EBFu x\xE1c nh\u1EADn n\xE0o, b\xE0i h\xE1t s\u1EBD ch\u01B0a \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh.")))));
}
