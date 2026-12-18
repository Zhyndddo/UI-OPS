"use client";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getCarry, setCarry, EMAIL_RE, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { L } from "../../lib/i18n";
import { useLang, LangSwitch } from "../../lib/useLang";
const OR_DK = "#B34508";
const CARDS = [
  [
    "new",
    "S\u1EA3n ph\u1EA9m m\u1EDBi",
    "Single / EP / Album ph\xE1t h\xE0nh l\u1EA7n \u0111\u1EA7u.",
    "/newproject",
    "Ch\u1ECDn khi b\u1EA1n c\xF3 b\xE0i ho\u1EB7c album CH\u01AFA ph\xE1t h\xE0nh v\xE0 mu\u1ED1n khai b\xE1o b\u1EA3n quy\u1EC1n + th\xF4ng tin ph\xE1t h\xE0nh \u0111\u1EC3 VIEENT ph\xE1t h\xE0nh."
  ],
  [
    "phai_sinh",
    "B\u1EA3n ph\xE1i sinh",
    "Lofi, Remix, Speed up\u2026 c\u1EE7a m\u1ED9t b\xE0i \u0111\xE3 ph\xE1t h\xE0nh.",
    "/newphaisinh?fork=phai_sinh",
    "Ch\u1ECDn khi b\u1EA1n mu\u1ED1n ph\xE1t h\xE0nh th\xEAm m\u1ED9t phi\xEAn b\u1EA3n kh\xE1c (lofi, remix, speed up, instrumental\u2026) c\u1EE7a m\u1ED9t b\xE0i \u0110\xC3 ph\xE1t h\xE0nh. C\xF3 th\u1EC3 g\u1EEDi nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc."
  ],
  [
    "net_kho",
    "B\u1EA3n chuy\u1EC3n net v\xE0 kho nh\u1EA1c",
    "G\u1EEDi h\xE0ng lo\u1EA1t b\xE0i b\u1EB1ng file Excel ho\u1EB7c d\xE1n v\u0103n b\u1EA3n.",
    "/newphaisinh?fork=phai_sinh&batch=chuyen_net",
    "Ch\u1ECDn khi b\u1EA1n chuy\u1EC3n C\u1EA2 DANH S\xC1CH b\xE0i \u0111\xE3 c\xF3 tr\xEAn Spotify sang VIEENT (chuy\u1EC3n net), ho\u1EB7c \u0111\u01B0a nhi\u1EC1u b\xE0i ch\u01B0a ph\xE1t h\xE0nh v\xE0o kho nh\u1EA1c. Trong form c\xF3 n\xFAt \u0111\u1ED5i gi\u1EEFa hai lo\u1EA1i v\xE0 file Excel m\u1EABu."
  ],
  [
    "claim",
    "Claim TikTok",
    "Claim tay c\xE1c video / link d\xF9ng nh\u1EA1c c\u1EE7a b\u1EA1n.",
    "/newrequest?kind=manual_claim",
    "Ch\u1ECDn khi c\xF3 video TikTok (ho\u1EB7c link kh\xE1c) d\xF9ng b\xE0i c\u1EE7a b\u1EA1n m\xE0 ch\u01B0a \u0111\u01B0\u1EE3c claim, v\xE0 b\u1EA1n mu\u1ED1n VIEENT claim tay gi\xFAp. Chu\u1EA9n b\u1ECB link video ho\u1EB7c file Google Sheet."
  ],
  [
    "conflict",
    "Report conflict",
    "B\xE1o b\xE0i b\u1ECB \u0111\u0103ng tr\xE1i ph\xE9p / xung \u0111\u1ED9t b\u1EA3n quy\u1EC1n.",
    "/newrequest?kind=report_conflict",
    "Ch\u1ECDn khi c\xF3 ng\u01B0\u1EDDi kh\xE1c \u0111\u0103ng ho\u1EB7c claim b\xE0i c\u1EE7a b\u1EA1n tr\xEAn TikTok, YouTube, Facebook hay Spotify v\xE0 b\u1EA1n c\u1EA7n VIEENT b\xE1o xung \u0111\u1ED9t. C\u1EA7n link b\xE0i b\u1ECB xung \u0111\u1ED9t v\xE0 link b\u1EA3n ch\xEDnh th\u1EE9c."
  ],
  [
    "profile",
    "Profile ngh\u1EC7 s\u0129",
    "T\u1EA1o, verify, c\u1EADp nh\u1EADt, g\u1ED9p ho\u1EB7c chuy\u1EC3n profile.",
    "/newrequest?kind=artist_profile",
    "Ch\u1ECDn khi c\u1EA7n l\xE0m vi\u1EC7c v\u1EDBi trang ngh\u1EC7 s\u0129 tr\xEAn Spotify, Apple Music, YouTube\u2026: t\u1EA1o m\u1EDBi, x\xE1c minh (verify), \u0111\u1ED5i t\xEAn / \u1EA3nh, g\u1ED9p hai profile ho\u1EB7c chuy\u1EC3n b\xE0i sang profile kh\xE1c."
  ],
  [
    "vsounder",
    "Booking VSounder",
    "G\u1EEDi y\xEAu c\u1EA7u booking cho VSounder.",
    "/newrequest?kind=booking_vsounder",
    "Ch\u1ECDn khi b\u1EA1n mu\u1ED1n \u0111\u1EB7t l\u1ECBch / g\u1EEDi y\xEAu c\u1EA7u booking cho VSounder (s\u1EF1 ki\u1EC7n, ch\u01B0\u01A1ng tr\xECnh, l\u1ECBch di\u1EC5n). Ghi r\xF5 ngh\u1EC7 s\u0129, ng\xE0y d\u1EF1 ki\u1EBFn v\xE0 m\xF4 t\u1EA3."
  ]
];
function Tip({ text }) {
  const [open, setOpen] = useState(false);
  const flip = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setOpen((o) => !o);
  };
  return /* @__PURE__ */ React.createElement("span", { style: { position: "relative", display: "inline-block" }, onMouseEnter: () => setOpen(true), onMouseLeave: () => setOpen(false) }, /* @__PURE__ */ React.createElement(
    "span",
    {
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
  ), open && /* @__PURE__ */ React.createElement("span", { role: "tooltip", style: { position: "absolute", zIndex: 20, top: 32, right: -6, width: "min(280px, 72vw)", background: "#222", color: "#fff", padding: "10px 12px", borderRadius: 10, fontSize: 13, lineHeight: 1.45, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.25)" } }, L(text)));
}
export default function ArtistsPageZero() {
  useLang(true);
  const [open, setOpen] = useState(false);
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
    const saved = getCarry();
    if (saved) setC((o) => ({ ...o, ...saved }));
  }, []);
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  function problem() {
    if (!String(c.label).trim()) return L("Vui l\xF2ng nh\u1EADp Label (ho\u1EB7c ghi t\xEAn ngh\u1EC7 s\u0129 n\u1EBFu kh\xF4ng c\xF3 h\xE3ng).");
    if (String(c.sender_name).trim().length < 2) return L("Vui l\xF2ng nh\u1EADp t\xEAn ng\u01B0\u1EDDi g\u1EEDi.");
    if (!String(c.sender_role).trim()) return L("Vui l\xF2ng ch\u1ECDn vai tr\xF2 c\u1EE7a b\u1EA1n (Label owner, Label team ho\u1EB7c ghi r\xF5 vai tr\xF2 kh\xE1c).");
    if (!EMAIL_RE.test(String(c.contact_email).trim())) return L("Vui l\xF2ng nh\u1EADp email li\xEAn h\u1EC7 h\u1EE3p l\u1EC7.");
    return "";
  }
  function next() {
    const p = problem();
    if (p) {
      setErr(p);
      return;
    }
    setErr("");
    setCarry(c);
    setOpen(true);
  }
  useEffect(() => {
    if (!open) return void 0;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);
  async function openByCode() {
    setCerr("");
    setCinfo("");
    setCbusy(true);
    const code = rcode.trim().toUpperCase(), email = remail.trim() || String(c.contact_email || "").trim();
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
        sessionStorage.setItem("rq_edit", JSON.stringify({ code, email, form: { ...j.form, label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role) } }));
        setCarry({ label: mix("label", j.form.label), sender_name: mix("sender_name", j.form.sender_name), sender_role: mix("sender_role", j.form.sender_role), contact_email: j.form.contact_email || email });
        window.location.href = `/newrequest?kind=${encodeURIComponent(j.kind)}&edit=1`;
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
        sessionStorage.setItem("ps_edit", JSON.stringify({ code, email, form: nf }));
        setCarry({ label: nf.label, sender_name: nf.sender_name, sender_role: nf.sender_role, contact_email: nf.contact_email || email });
        window.location.href = "/newphaisinh?fork=phai_sinh&edit=1";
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
      setOpen(false);
      try {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
      }
      return;
    }
    setCarry(c);
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222", position: "relative", zIndex: 1 };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS, `@keyframes vfUp{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion: reduce){.vf-card{animation:none !important}}`), /* @__PURE__ */ React.createElement("div", { "aria-hidden": "true", style: { position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.2, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: "-30%", top: "-30%", width: "160%", height: "160%", transform: "rotate(-16deg)", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gridAutoRows: 104, alignItems: "center", justifyItems: "center" } }, Array.from({ length: 330 }, (_, n) => (n + Math.floor(n / 9)) % 2 === 0 ? /* @__PURE__ */ React.createElement("img", { key: n, src: "/brand/vieent-badge-black.png", alt: "", style: { width: 150, height: "auto" } }) : /* @__PURE__ */ React.createElement("span", { key: n, style: { fontWeight: 800, fontSize: 17, color: OR_DK, whiteSpace: "nowrap" } }, L(CARDS[Math.floor(n / 2) % CARDS.length][1]))))), /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 30, margin: "14px 0 4px", lineHeight: 1.15, color: OR } }, L("VIEENT for artists")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Cho ch\xFAng t\xF4i bi\u1EBFt b\u1EA1n l\xE0 ai, r\u1ED3i ch\u1ECDn vi\u1EC7c b\u1EA1n c\u1EA7n l\xE0m. B\u1EA1n ch\u1EC9 c\u1EA7n \u0111i\u1EC1n ph\u1EA7n n\xE0y m\u1ED9t l\u1EA7n.")), /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "12px 16px", borderColor: showCode ? OR : void 0 } }, /* @__PURE__ */ React.createElement(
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
  ), showCode && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement(Field, { label: L("M\xE3 *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: rcode, maxLength: 14, placeholder: "RQ-XXXXXXXX / PS-XXXXXXXX", onChange: (e) => setRcode(e.target.value.toUpperCase()), autoFocus: true })), /* @__PURE__ */ React.createElement(Field, { label: L("Email \u0111\xE3 d\xF9ng khi g\u1EEDi") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: remail, maxLength: 120, placeholder: c.contact_email || "", onChange: (e) => setRemail(e.target.value), autoComplete: "email" })), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("\u0110\u1EC3 tr\u1ED1ng th\xEC d\xF9ng email \u1EDF ph\u1EA7n Ng\u01B0\u1EDDi g\u1EEDi b\xEAn d\u01B0\u1EDBi. Ph\u1EA7n Label / Ng\u01B0\u1EDDi g\u1EEDi b\u1EA1n \u0111\xE3 \u0111i\u1EC1n b\xEAn d\u01B0\u1EDBi s\u1EBD \u0111\u01B0\u1EE3c d\xF9ng thay cho th\xF4ng tin c\u0169; \xF4 n\xE0o \u0111\u1EC3 tr\u1ED1ng s\u1EBD l\u1EA5y t\u1EEB y\xEAu c\u1EA7u \u0111\xE3 g\u1EEDi.")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: cbusy || !rcode || !(remail || c.contact_email), onClick: openByCode, style: { marginTop: 6, width: "100%", padding: "14px", background: OR, color: "#fff", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 800, cursor: cbusy || !rcode || !(remail || c.contact_email) ? "not-allowed" : "pointer", opacity: cbusy || !rcode || !(remail || c.contact_email) ? 0.6 : 1 } }, cbusy ? L("\u0110ang m\u1EDF\u2026") : L("M\u1EDF \u0111\u1EC3 s\u1EEDa")), cerr && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0", fontWeight: 600 } }, cerr), cinfo && /* @__PURE__ */ React.createElement("div", { role: "status", style: { background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "12px 14px", margin: "12px 0 0" } }, cinfo), /* @__PURE__ */ React.createElement("p", { style: hintS }, /* @__PURE__ */ React.createElement("a", { href: "/newrequest/status", style: { color: OR, fontWeight: 800 } }, L("Ch\u1EC9 mu\u1ED1n xem t\xECnh tr\u1EA1ng y\xEAu c\u1EA7u? \u2192"))))), /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Label")), /* @__PURE__ */ React.createElement(LabelField, { value: c.label, onChange: (v) => set("label", v), matched, onMatched: setMatched })), /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "14px 16px" } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Ng\u01B0\u1EDDi g\u1EEDi")), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: c.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" })), /* @__PURE__ */ React.createElement(RolePicker, { value: c.sender_role, onChange: (v) => set("sender_role", v) }), /* @__PURE__ */ React.createElement(Field, { label: L("Email li\xEAn h\u1EC7 *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: c.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" }))), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: next, style: { width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: "pointer" } }, L("Ti\u1EBFp t\u1EE5c")), /* @__PURE__ */ React.createElement("div", { style: { ...hintS, marginTop: 14, textAlign: "center" } }, L("C\u1EA7n g\u1EE1 b\xE0i, y\xEAu c\u1EA7u n\u1EC1n t\u1EA3ng (Spotify, YouTube, iTunes\u2026) ho\u1EB7c y\xEAu c\u1EA7u kh\xE1c?"), " ", /* @__PURE__ */ React.createElement("a", { href: "/newrequest", onClick: pick, style: { color: OR, fontWeight: 800 } }, L("G\u1EEDi y\xEAu c\u1EA7u kh\xE1c \u2192"))), open && /* @__PURE__ */ React.createElement("div", { onClick: () => setOpen(false), style: { position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 } }, /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": L("B\u1EA1n mu\u1ED1n g\u1EEDi g\xEC?"),
      onClick: (e) => e.stopPropagation(),
      style: { background: "#fff", borderRadius: 18, width: "min(860px, 100%)", maxHeight: "92vh", overflowY: "auto", padding: "18px 18px 22px", boxShadow: "0 20px 60px rgba(0,0,0,.35)" }
    },
    /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("h2", { style: { fontSize: 22, margin: "0 0 4px", color: "#222" } }, L("B\u1EA1n mu\u1ED1n g\u1EEDi g\xEC?")), /* @__PURE__ */ React.createElement("p", { style: { ...hintS, margin: "0 0 12px" } }, L("B\u1EA5m v\xE0o m\u1ED9t th\u1EBB \u0111\u1EC3 m\u1EDF \u0111\xFAng trang. B\u1EA5m d\u1EA5u ? n\u1EBFu ch\u01B0a ch\u1EAFc n\xEAn ch\u1ECDn th\u1EBB n\xE0o."))), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setOpen(false), "aria-label": L("\u0110\xF3ng"), style: { border: "none", background: "#eee", borderRadius: 18, width: 36, height: 36, fontSize: 20, lineHeight: 1, cursor: "pointer", color: "#444" } }, "\xD7")),
    /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 } }, CARDS.map(([k, title, sub, href, tip], i) => /* @__PURE__ */ React.createElement("div", { key: k, className: "vf-card", style: { position: "relative", animation: "vfUp .55s cubic-bezier(.2,.8,.2,1) both", animationDelay: `${i * 70}ms` } }, /* @__PURE__ */ React.createElement("a", { href, onClick: pick, title: L(tip), style: { display: "block", textDecoration: "none", color: "inherit", padding: "16px 44px 16px 18px", borderRadius: 16, border: "2px solid #ddd", background: "#fff", height: "100%", boxSizing: "border-box" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800, color: OR } }, L(title)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 } }, L(sub))), /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", top: 12, right: 12 } }, /* @__PURE__ */ React.createElement(Tip, { text: tip })))))
  )))));
}
