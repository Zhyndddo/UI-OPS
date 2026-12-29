"use client";
import "../../lib/DemoFetch";
import TrackingPanel from "../../lib/TrackingPanel";
import DemoBanner from "../../lib/DemoBanner";
import { useEffect, useRef, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { getLastSent } from "../../lib/AfterSendActions";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getRememberedCarry, rememberCarry, forgetCarry, carryValid, setCarry, EMAIL_RE, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { AiWarningDialog } from "../../lib/ReleaseIntroStep";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";
const OR_DK = "#B34508";
const CARDS = [
  [
    "music",
    "G\u1EEDi nh\u1EA1c",
    "S\u1EA3n ph\u1EA9m m\u1EDBi, b\u1EA3n ph\xE1i sinh, chuy\u1EC3n net v\xE0 kho nh\u1EA1c.",
    "/newuploaddemo?loai=moi",
    "Ch\u1ECDn khi b\u1EA1n mu\u1ED1n g\u1EEDi b\xE0i cho VIEENT: s\u1EA3n ph\u1EA9m m\u1EDBi ch\u01B0a ph\xE1t h\xE0nh, b\u1EA3n ph\xE1i sinh (lofi, remix\u2026) c\u1EE7a b\xE0i \u0111\xE3 ph\xE1t h\xE0nh, ho\u1EB7c chuy\u1EC3n net / \u0111\u01B0a nhi\u1EC1u b\xE0i v\xE0o kho nh\u1EA1c. B\u1EA1n ch\u1ECDn \u0111\xFAng lo\u1EA1i \u1EDF thanh ph\xEDa tr\xEAn c\u1EE7a trang k\u1EBF ti\u1EBFp."
  ],
  [
    "request",
    "G\u1EEDi y\xEAu c\u1EA7u",
    "Claim TikTok, report conflict, profile ngh\u1EC7 s\u0129.",
    "/newrequestdemo?kinds=manual_claim,report_conflict,artist_profile",
    "Ch\u1ECDn khi b\u1EA1n c\u1EA7n VIEENT x\u1EED l\xFD gi\xFAp: claim tay video TikTok, b\xE1o b\xE0i b\u1ECB \u0111\u0103ng tr\xE1i ph\xE9p / xung \u0111\u1ED9t b\u1EA3n quy\u1EC1n, ho\u1EB7c t\u1EA1o / verify / chuy\u1EC3n profile ngh\u1EC7 s\u0129. B\u1EA1n ch\u1ECDn \u0111\xFAng lo\u1EA1i \u1EDF thanh ph\xEDa tr\xEAn c\u1EE7a trang k\u1EBF ti\u1EBFp."
  ],
  [
    "vsounder",
    "Booking VSounder",
    "G\u1EEDi y\xEAu c\u1EA7u booking cho VSounder.",
    "/newrequestdemo?kind=booking_vsounder",
    "Ch\u1ECDn khi b\u1EA1n mu\u1ED1n \u0111\u1EB7t l\u1ECBch / g\u1EEDi y\xEAu c\u1EA7u booking cho VSounder (s\u1EF1 ki\u1EC7n, ch\u01B0\u01A1ng tr\xECnh, l\u1ECBch di\u1EC5n). Ghi r\xF5 ngh\u1EC7 s\u0129, ng\xE0y d\u1EF1 ki\u1EBFn v\xE0 m\xF4 t\u1EA3."
  ]
];
const PATTERN_NAMES = ["S\u1EA3n ph\u1EA9m m\u1EDBi", "B\u1EA3n ph\xE1i sinh", "Chuy\u1EC3n net v\xE0 kho nh\u1EA1c", "Claim TikTok", "Report conflict", "Profile ngh\u1EC7 s\u0129", "Booking VSounder"];
function Tip({ text }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const place = () => {
    const r = btnRef.current && btnRef.current.getBoundingClientRect();
    if (!r) return;
    const w = Math.min(280, window.innerWidth * 0.72);
    const left = Math.max(8, Math.min(r.right - w + 6, window.innerWidth - w - 8));
    const below = r.bottom + 8;
    const top = below + 170 > window.innerHeight ? Math.max(8, r.top - 8) : below;
    setPos({ left, top, w, up: below + 170 > window.innerHeight });
  };
  const show = () => {
    place();
    setOpen(true);
  };
  const flip = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (open) setOpen(false);
    else show();
  };
  return /* @__PURE__ */ React.createElement("span", { style: { position: "relative", display: "inline-block" }, onMouseEnter: show, onMouseLeave: () => setOpen(false) }, /* @__PURE__ */ React.createElement(
    "span",
    {
      ref: btnRef,
      role: "button",
      tabIndex: 0,
      "aria-label": L("Gi\u1EA3i th\xEDch"),
      "aria-expanded": open,
      onClick: flip,
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") flip(e);
        else if (e.key === "Escape") setOpen(false);
      },
      onBlur: () => setOpen(false),
      style: { display: "inline-flex", width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, cursor: "help", color: OR, border: `1.5px solid ${OR}`, background: "#fff", userSelect: "none" }
    },
    "?"
  ), open && pos && /* @__PURE__ */ React.createElement("span", { role: "tooltip", style: { position: "fixed", zIndex: 80, left: pos.left, top: pos.top, transform: pos.up ? "translateY(-100%)" : "none", width: pos.w, background: "#222", color: "#fff", padding: "10px 12px", borderRadius: 10, fontSize: 13, lineHeight: 1.45, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.25)" } }, L(text)));
}
function problemOf(c) {
  if (!String(c.label).trim()) return L("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng).");
  if (String(c.sender_name).trim().length < 2) return L("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi.");
  if (!String(c.sender_role).trim()) return L("Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c).");
  if (!EMAIL_RE.test(String(c.contact_email).trim())) return L("Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7.");
  return "";
}
const CHIPS = {
  music: [["S\u1EA3n ph\u1EA9m m\u1EDBi", "/newuploaddemo?loai=moi"], ["B\u1EA3n ph\xE1i sinh", "/newuploaddemo?loai=phai_sinh"], ["Chuy\u1EC3n net / Kho nh\u1EA1c", "/newuploaddemo?loai=batch"]],
  request: [["Claim TikTok", "/newrequestdemo?kind=manual_claim"], ["Report conflict", "/newrequestdemo?kind=report_conflict"], ["Profile ngh\u1EC7 s\u0129", "/newrequestdemo?kind=artist_profile"]]
};
export default function ArtistsPageZeroDemo() {
  useLang(true);
  const [editing, setEditing] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);
  const [lk, setLk] = useState("");
  const touched = useRef({});
  const looked = useRef("");
  const senderRef = useRef(null);
  const [trackRun, setTrackRun] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const [rcode, setRcode] = useState("");
  const [remail, setRemail] = useState("");
  const [cerr, setCerr] = useState("");
  const [cinfo, setCinfo] = useState("");
  const [cbusy, setCbusy] = useState(false);
  const [c, setC] = useState({ label: "", sender_name: "", sender_role: "", contact_email: "" });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const saved = getRememberedCarry();
    if (saved) {
      setC((o) => ({ ...o, ...saved }));
      looked.current = String(saved.contact_email || "").trim().toLowerCase();
      setEditing(!carryValid(saved));
    }
  }, []);
  const [lastCode, setLastCode] = useState("");
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("code"), last = getLastSent();
      if (last) setLastCode(last.code);
      const use = String(q || last && last.code || "").toUpperCase();
      if (use) setRcode(use);
      if (q) setShowCode(true);
    } catch (e) {
    }
  }, []);
  const set = (k, v) => {
    if (k !== "contact_email") touched.current[k] = true;
    setC((o) => ({ ...o, [k]: v }));
  };
  useEffect(() => {
    const em = String(c.contact_email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(em) || em === looked.current) return void 0;
    const t = setTimeout(async () => {
      looked.current = em;
      touched.current = {};
      setLk("busy");
      try {
        const r = await fetch("/api/sender-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em }) });
        const j = await r.json().catch(() => ({}));
        if (j && j.found) {
          setC((o) => ({ ...o, label: j.label || o.label, sender_name: j.sender_name || o.sender_name, sender_role: j.sender_role || o.sender_role }));
          setLk("found");
          setEditing(true);
        } else setLk("none");
      } catch {
        setLk("");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [c.contact_email]);
  useEffect(() => {
    if (!problemOf(c)) rememberCarry(c);
  }, [c]);
  const problem = () => problemOf(c);
  const forget = () => {
    forgetCarry();
    looked.current = "";
    touched.current = {};
    setLk("");
    setC({ label: "", sender_name: "", sender_role: "", contact_email: "" });
    setMatched(false);
    setEditing(true);
  };
  async function openByCode() {
    setCerr("");
    setCinfo("");
    setCbusy(true);
    const code = rcode.trim().toUpperCase(), email = String(c.contact_email || "").trim();
    const mix = (k, old) => String(c[k] || "").trim() ? String(c[k]).trim() : String(old || "");
    try {
      const post = async (url) => {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "load", code, email }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
        return j;
      };
      if (/^RD-/.test(code)) {
        setCinfo(L("RD-\u2026 l\xE0 m\xE3 tham chi\u1EBFu c\u1EE7a b\u1EA3n khai b\xE1o b\u1EA3n quy\u1EC1n. Khai b\xE1o \u0111\xE3 g\u1EEDi kh\xF4ng s\u1EEDa tr\u1EF1c ti\u1EBFp \u0111\u01B0\u1EE3c: m\u1EDF trang khai b\xE1o, nh\u1EADp l\u1EA1i t\xEAn b\xE0i, ch\u1ECDn xo\xE1 khai b\xE1o c\u0169 (c\xF3 x\xE1c nh\u1EADn qua email) r\u1ED3i g\u1EEDi b\u1EA3n m\u1EDBi. C\u1EA7n h\u1ED7 tr\u1EE3 th\xEC tr\u1EA3 l\u1EDDi email c\u1EE7a VIEENT k\xE8m m\xE3 n\xE0y."));
        return;
      }
      if (/^RQ-/.test(code)) {
        const j = await post("/api/request-form/edit");
        if (!j.found) throw new Error(L("Kh\xF4ng t\xECm th\u1EA5y y\xEAu c\u1EA7u kh\u1EDBp m\xE3 v\xE0 email n\xE0y. H\xE3y ki\u1EC3m tra l\u1EA1i m\xE3 trong email x\xE1c nh\u1EADn."));
        if (j.locked) {
          setCinfo(j.message);
          return;
        }
        sessionStorage.setItem("rq_edit_demo", JSON.stringify({ code, email, form: { ...j.form, label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role) } }));
        setCarry({ label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role), contact_email: j.form.contact_email || email });
        window.location.href = `/newrequestdemo?kind=${encodeURIComponent(j.kind)}&edit=1`;
        return;
      }
      if (/^PS-/.test(code)) {
        const j = await post("/api/phai-sinh-form/edit");
        if (!j.found) throw new Error(L("Kh\xF4ng t\xECm th\u1EA5y form kh\u1EDBp m\xE3 v\xE0 email n\xE0y. H\xE3y ki\u1EC3m tra l\u1EA1i m\xE3 trong email x\xE1c nh\u1EADn."));
        if (j.locked) {
          setCinfo(j.message);
          return;
        }
        const nf = { ...j.form, label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role) };
        sessionStorage.setItem("ps_edit_demo", JSON.stringify({ code, email, form: nf }));
        setCarry({ label: nf.label, sender_name: nf.sender_name, sender_role: nf.sender_role, contact_email: nf.contact_email || email });
        window.location.href = "/newuploaddemo?loai=phai_sinh&edit=1";
        return;
      }
      throw new Error(L("M\xE3 kh\xF4ng \u0111\xFAng d\u1EA1ng. M\xE3 b\u1EAFt \u0111\u1EA7u b\u1EB1ng RQ-, PS- ho\u1EB7c RD- (xem trong email x\xE1c nh\u1EADn)."));
    } catch (e) {
      setCerr(e.message);
    } finally {
      setCbusy(false);
    }
  }
  function pick(e) {
    const p = problem();
    if (p) {
      e.preventDefault();
      setErr(p);
      setEditing(true);
      try {
        senderRef.current && senderRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch {
      }
      return;
    }
    rememberCarry(c);
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222", position: "relative", zIndex: 1 };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS, `@keyframes vfUp{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion: reduce){.vf-card{animation:none !important}}`), /* @__PURE__ */ React.createElement("div", { "aria-hidden": "true", style: { position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.2, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: "-30%", top: "-30%", width: "160%", height: "160%", transform: "rotate(-16deg)", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gridAutoRows: 104, alignItems: "center", justifyItems: "center" } }, Array.from({ length: 330 }, (_, n) => (n + Math.floor(n / 9)) % 2 === 0 ? /* @__PURE__ */ React.createElement("img", { key: n, src: "/brand/vieent-badge-black.png", alt: "", style: { width: 150, height: "auto" } }) : /* @__PURE__ */ React.createElement("span", { key: n, style: { fontWeight: 800, fontSize: 17, color: OR_DK, whiteSpace: "normal", maxWidth: 150, textAlign: "center", lineHeight: 1.15 } }, L(PATTERN_NAMES[Math.floor(n / 2) % PATTERN_NAMES.length]))))), /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 30, margin: "14px 0 4px", lineHeight: 1.15, color: OR } }, L("VIEENT for artists")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Cho ch\xFAng t\xF4i bi\u1EBFt b\u1EA1n l\xE0 ai, r\u1ED3i ch\u1ECDn vi\u1EC7c b\u1EA1n c\u1EA7n l\xE0m. B\u1EA1n ch\u1EC9 c\u1EA7n \u0111i\u1EC1n ph\u1EA7n n\xE0y m\u1ED9t l\u1EA7n.")), /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "12px 16px", borderColor: showCode ? OR : void 0 } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => {
        setShowCode((v) => !v);
        setCerr("");
        setCinfo("");
      },
      "aria-expanded": showCode,
      style: { width: "100%", display: "flex", alignItems: "center", gap: 10, border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }
    },
    /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 17, fontWeight: 800, color: "#222" } }, L("T\xF4i c\xF3 m\xE3")), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 13, color: "#555", marginTop: 2 } }, L("\u0110\xE3 g\u1EEDi tr\u01B0\u1EDBc \u0111\xF3? Nh\u1EADp m\xE3 trong email x\xE1c nh\u1EADn \u0111\u1EC3 s\u1EEDa ho\u1EB7c b\u1ED5 sung."))),
    /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { fontSize: 18, color: OR, fontWeight: 800 } }, showCode ? "\u25B2" : "\u25BC")
  ), showCode && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: rcode, maxLength: 14, placeholder: "RQ-XXXXXXXX / PS-XXXXXXXX", onChange: (e) => setRcode(e.target.value.toUpperCase()), autoFocus: true })), lastCode && rcode === lastCode && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, color: "#9a3412" } }, L("\u24D8 \u0110ang d\xF9ng m\xE3 phi\u1EBFu b\u1EA1n g\u1EEDi g\u1EA7n nh\u1EA5t ({0}). Mu\u1ED1n s\u1EEDa phi\u1EBFu kh\xE1c, \u0111\u1ED5i m\xE3 trong \xF4 tr\xEAn.", lastCode)), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("M\xE3 \u0111\u01B0\u1EE3c ki\u1EC3m tra v\u1EDBi Email li\xEAn h\u1EC7 \u1EDF ph\u1EA7n Ng\u01B0\u1EDDi g\u1EEDi b\xEAn d\u01B0\u1EDBi (\u0111i\u1EC1n email b\u1EA1n \u0111\xE3 d\xF9ng khi g\u1EEDi). Label / Ng\u01B0\u1EDDi g\u1EEDi b\u1EA1n \u0111i\u1EC1n s\u1EBD \u0111\u01B0\u1EE3c d\xF9ng thay cho th\xF4ng tin c\u0169; \xF4 n\xE0o \u0111\u1EC3 tr\u1ED1ng s\u1EBD l\u1EA5y t\u1EEB y\xEAu c\u1EA7u \u0111\xE3 g\u1EEDi.")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: cbusy || !rcode || !c.contact_email, onClick: openByCode, style: { marginTop: 6, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 800, cursor: cbusy || !rcode || !c.contact_email ? "not-allowed" : "pointer", opacity: cbusy || !rcode || !c.contact_email ? 0.6 : 1 } }, cbusy ? L("\u0110ang m\u1EDF\u2026") : L("M\u1EDF \u0111\u1EC3 s\u1EEDa")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: !/^(RQ|PS|RD)-[0-9A-F]{8}$/.test(rcode.trim()) || !c.contact_email, onClick: () => {
    setCerr("");
    setCinfo("");
    setTrackRun((n) => n + 1);
  }, style: { marginTop: 8, width: "100%", padding: "12px", background: "#fff", color: OR, border: `2px solid ${OR}`, borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", opacity: /^(RQ|PS|RD)-[0-9A-F]{8}$/.test(rcode.trim()) && c.contact_email ? 1 : 0.6 } }, L("Ch\u1EC9 xem t\xECnh tr\u1EA1ng phi\u1EBFu n\xE0y")), /* @__PURE__ */ React.createElement(TrackingPanel, { code: rcode.trim(), email: String(c.contact_email || "").trim(), runKey: trackRun }), cerr && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0", fontWeight: 600 } }, cerr), cinfo && /* @__PURE__ */ React.createElement("div", { role: "status", style: { background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0" } }, cinfo), /* @__PURE__ */ React.createElement("p", { style: hintS }, /* @__PURE__ */ React.createElement("a", { href: "/tracuudemo", style: { color: OR, fontWeight: 800 } }, L("M\u1EDF trang tra c\u1EE9u ri\xEAng (ho\u1EB7c qu\xE9t QR) \u2192"))))), /* @__PURE__ */ React.createElement("div", { ref: senderRef, style: { ...card, padding: "14px 16px", borderColor: err ? "#e5484d" : void 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: editing ? 8 : 0 } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: 0, fontSize: 19, flex: 1 } }, L("Ng\u01B0\u1EDDi g\u1EEDi")), !editing && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setEditing(true), style: { border: `1.5px solid ${OR}`, background: "#fff", color: OR, borderRadius: 10, padding: "6px 12px", fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("\u0110\u1ED5i"))), !editing ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, lineHeight: 1.5 } }, /* @__PURE__ */ React.createElement("b", null, c.sender_name), " \xB7 ", c.label, /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("span", { style: { color: "#555" } }, c.sender_role, " \xB7 ", c.contact_email), /* @__PURE__ */ React.createElement("div", { style: hintS }, L("\u0110\xE3 nh\u1EDB tr\xEAn m\xE1y n\xE0y, l\u1EA7n sau b\u1EA1n kh\xF4ng ph\u1EA3i nh\u1EADp l\u1EA1i."), " ", /* @__PURE__ */ React.createElement("button", { type: "button", onClick: forget, style: { border: "none", background: "none", padding: 0, color: OR, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit", fontSize: "inherit" } }, L("Kh\xF4ng ph\u1EA3i b\u1EA1n?")))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Field, { label: L("Email li\xEAn h\u1EC7 *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: c.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" })), lk === "busy" && /* @__PURE__ */ React.createElement("p", { style: hintS }, L("\u0110ang ki\u1EC3m tra email\u2026")), lk === "found" && /* @__PURE__ */ React.createElement("p", { style: { ...hintS, color: "#166534" } }, L("\u2713 \u0110\xE3 \u0111i\u1EC1n s\u1EB5n t\u1EEB l\u1EA7n g\u1EEDi tr\u01B0\u1EDBc c\u1EE7a email n\xE0y. B\u1EA1n ki\u1EC3m tra l\u1EA1i, s\u1EEDa n\u1EBFu c\u1EA7n.")), /* @__PURE__ */ React.createElement("div", { style: { margin: "4px 0 10px" } }, /* @__PURE__ */ React.createElement("h3", { style: { margin: "0 0 6px", fontSize: 16 } }, L("Label")), /* @__PURE__ */ React.createElement(LabelField, { value: c.label, onChange: (v) => set("label", v), matched, onMatched: setMatched })), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: c.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" })), /* @__PURE__ */ React.createElement(RolePicker, { value: c.sender_role, onChange: (v) => set("sender_role", v) }), !problem() && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    setErr("");
    setEditing(false);
  }, style: { marginTop: 10, width: "100%", padding: "12px", background: "#fff", color: OR, border: `2px solid ${OR}`, borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("Xong")))), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), /* @__PURE__ */ React.createElement("h2", { style: { fontSize: 20, margin: "6px 0 10px" } }, L("B\u1EA1n mu\u1ED1n g\u1EEDi g\xEC?")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 } }, CARDS.map(([k, title, sub, href, tip], i) => /* @__PURE__ */ React.createElement("div", { key: k, className: "vf-card", style: { position: "relative", border: "2px solid #ddd", borderRadius: 16, background: "#fff", padding: "16px 44px 14px 18px", boxSizing: "border-box", animation: "vfUp .55s cubic-bezier(.2,.8,.2,1) both", animationDelay: `${i * 70}ms` } }, /* @__PURE__ */ React.createElement("a", { href, onClick: pick, title: L(tip), style: { display: "block", textDecoration: "none", color: "inherit" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800, color: OR } }, L(title)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 } }, L(sub))), CHIPS[k] && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 } }, CHIPS[k].map(([t, h]) => /* @__PURE__ */ React.createElement("a", { key: h, href: h, onClick: pick, style: { fontSize: 13, fontWeight: 700, color: OR_DK, textDecoration: "none", border: `1.5px solid ${OR}`, borderRadius: 999, padding: "5px 11px", background: "#fff7f0" } }, L(t)))), k === "music" && /* @__PURE__ */ React.createElement("div", { role: "note", style: { marginTop: 10, background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 10, padding: "8px 10px", fontSize: 12.5, lineHeight: 1.45 } }, L("\u26A0 VIEENT kh\xF4ng nh\u1EADn nh\u1EA1c do AI t\u1EA1o ra khi ch\u01B0a \u0111\xE1p \u1EE9ng quy \u0111\u1ECBnh ph\xE1t h\xE0nh."), " ", /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAiOpen(true), style: { border: "none", background: "none", padding: 0, color: OR_DK, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", fontWeight: 700 } }, L("Xem quy \u0111\u1ECBnh"))), /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", top: 12, right: 12 } }, /* @__PURE__ */ React.createElement(Tip, { text: tip }))))), /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 14, textAlign: "center" } }, L("C\u1EA7n g\u1EE1 b\xE0i, y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng (Spotify, YouTube, iTunes\u2026) ho\u1EB7c y\xEAu c\u1EA7u kh\xE1c?"), " ", /* @__PURE__ */ React.createElement("a", { href: "/newrequestdemo", onClick: pick, style: { color: OR, fontWeight: 800 } }, L("G\u1EEDi y\xEAu c\u1EA7u kh\xE1c \u2192")))), aiOpen && /* @__PURE__ */ React.createElement(AiWarningDialog, { onBack: () => setAiOpen(false), onContinue: () => setAiOpen(false) }));
}
