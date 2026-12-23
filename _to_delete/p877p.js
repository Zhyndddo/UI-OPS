"use client";
import { useEffect, useState } from "react";
import { card, inp, Field, hintS, OR, FileSlot } from "../../lib/ReleaseInfoSections";
import { LabelField, RolePicker } from "../../lib/PhaiSinhPickers";
import { getCarry, LIGHT_PAGE_CSS } from "../../lib/EntryFork";
import { REQUEST_KINDS, REQUEST_GROUPS } from "../../lib/requestForm";
import { REQUEST_TYPES, fieldsForType, platformOptionsForType, YOUTUBE_PLATFORM_NOTE } from "../../lib/artistProfileRequestTypes";
import { L } from "../../lib/i18n";
import AfterSendActions from "../../lib/AfterSendActions";
import { useLang, LangSwitch } from "../../lib/useLang";
export default function NewRequestPage() {
  useLang(true);
  const [f, setF] = useState({ kind: "", label: "", sender_name: "", sender_role: "", contact_email: "", request_type: "", platforms: [], values: {} });
  const [matched, setMatched] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [locked, setLocked] = useState(false);
  const [pickSet, setPickSet] = useState(null);
  const [editing, setEditing] = useState(null);
  const [dup, setDup] = useState(null);
  const [extra, setExtra] = useState([]);
  const [inboxKey, setInboxKey] = useState("");
  useEffect(() => {
    try {
      const a = new Uint8Array(12);
      crypto.getRandomValues(a);
      setInboxKey([...a].map((x) => x.toString(16).padStart(2, "0")).join(""));
    } catch {
    }
  }, []);
  useEffect(() => {
    const c = getCarry();
    if (c) setF((o) => ({ ...o, label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" }));
    try {
      const k2 = new URLSearchParams(window.location.search).get("kind");
      if (k2 && REQUEST_KINDS[k2]) {
        setF((o) => ({ ...o, kind: k2 }));
        setLocked(true);
      }
    } catch {
    }
    try {
      const sp = new URLSearchParams(window.location.search);
      const arr = String(sp.get("kinds") || "").split(",").filter((x) => REQUEST_KINDS[x]);
      if (arr.length && !sp.get("kind")) {
        setPickSet(arr);
        setF((o) => ({ ...o, kind: o.kind || arr[0] }));
      }
    } catch {
    }
    try {
      if (new URLSearchParams(window.location.search).get("edit") === "1") {
        const e = JSON.parse(sessionStorage.getItem("rq_edit_demo") || "null");
        if (e?.code && e.form) {
          setF((o) => ({ ...o, ...e.form, platforms: e.form.platforms || [], values: e.form.values || {} }));
          setEditing({ code: e.code, email: e.email });
        }
      }
    } catch {
    }
  }, []);
  useEffect(() => {
    setExtra([]);
  }, [f.kind]);
  const set = (k2, v) => setF((o) => ({ ...o, [k2]: v }));
  const setX = (i, k2, v) => setExtra((a) => a.map((x, j) => j === i ? { ...x, [k2]: v } : x));
  const addSong = () => setExtra((a) => {
    const kf = (REQUEST_KINDS[f.kind]?.fields || []).filter((fl) => fl.type === "select" && f[fl.key]);
    const o = {};
    kf.forEach((fl) => {
      o[fl.key] = f[fl.key];
    });
    return a.length >= 9 ? a : [...a, o];
  });
  const setVal = (k2, v) => setF((o) => ({ ...o, values: { ...o.values, [k2]: v } }));
  const setPer = (k2, p, v) => setF((o) => ({ ...o, values: { ...o.values, [k2]: { ...o.values[k2] || {}, [p]: v } } }));
  const togglePlat = (p) => setF((o) => ({ ...o, platforms: o.platforms.includes(p) ? o.platforms.filter((x) => x !== p) : [...o.platforms, p] }));
  async function submit(force) {
    setErr("");
    setBusy(true);
    setDup(null);
    try {
      const r = editing ? await fetch("/api/request-form/edit", { method: "POST", headers: { "Content-Type": "application/json", "x-vieent-demo": "1" }, body: JSON.stringify({ action: "save", code: editing.code, email: editing.email, form: { ...f, inbox_key: inboxKey } }) }) : await fetch("/api/request-form", { method: "POST", headers: { "Content-Type": "application/json", "x-vieent-demo": "1" }, body: JSON.stringify({ form: { ...f, inbox_key: inboxKey, ...extra.length && multi ? { extra } : {} }, force: force === true }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.duplicate) {
        setDup(j);
        try {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch {
        }
        return;
      }
      if (!r.ok) throw new Error(j.error || `L\u1ED7i ${r.status}`);
      if (editing) {
        try {
          sessionStorage.removeItem("rq_edit_demo");
        } catch {
        }
        j.updated = true;
      }
      setDone(j);
      try {
        window.scrollTo({ top: 0 });
      } catch {
      }
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 60px", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  if (done) return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 26, color: OR } }, done.updated ? L("\u0110\xE3 c\u1EADp nh\u1EADt y\xEAu c\u1EA7u c\u1EE7a b\u1EA1n") : L("\u0110\xE3 nh\u1EADn y\xEAu c\u1EA7u c\u1EE7a b\u1EA1n")), /* @__PURE__ */ React.createElement("div", { style: card }, done.items && done.items.length > 1 ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 6px" } }, L("\u0110\xE3 t\u1EA1o"), " ", /* @__PURE__ */ React.createElement("b", null, done.items.length), " ", L("phi\u1EBFu ri\xEAng \u2014 m\u1ED7i b\xE0i m\u1ED9t m\xE3:")), /* @__PURE__ */ React.createElement("ul", { style: { margin: 0, paddingLeft: 18 } }, done.items.map((x) => /* @__PURE__ */ React.createElement("li", { key: x.code, style: { margin: "3px 0" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, x.code), " \u2014 ", x.title, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: `/newrequestdemo/status?code=${encodeURIComponent(x.code)}`, style: { color: OR, fontWeight: 700 } }, L("theo d\xF5i")))))) : /* @__PURE__ */ React.createElement("p", { style: { margin: 0 } }, L("M\xE3 tham chi\u1EBFu"), ": ", /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18 } }, done.code)), /* @__PURE__ */ React.createElement("p", { style: hintS }, done.emailed ? L("Ch\xFAng t\xF4i \u0111\xE3 g\u1EEDi email x\xE1c nh\u1EADn t\u1EDBi \u0111\u1ECBa ch\u1EC9 b\u1EA1n nh\u1EADp.") : L("Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c email x\xE1c nh\u1EADn \u2014 h\xE3y l\u01B0u l\u1EA1i m\xE3 tr\xEAn.")), /* @__PURE__ */ React.createElement(AfterSendActions, { code: done.code }), /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0" } }, /* @__PURE__ */ React.createElement("a", { href: `/newrequestdemo/status?code=${encodeURIComponent(done.code)}`, style: { color: OR, fontWeight: 800 } }, L("Xem t\xECnh tr\u1EA1ng y\xEAu c\u1EA7u \u2192"))), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
    setDone(null);
    setF((o) => ({ label: o.label, sender_name: o.sender_name, sender_role: o.sender_role, contact_email: o.contact_email, kind: "", request_type: "", platforms: [], values: {}, proof: "" }));
    try {
      const a = new Uint8Array(12);
      crypto.getRandomValues(a);
      setInboxKey([...a].map((x) => x.toString(16).padStart(2, "0")).join(""));
    } catch {
    }
  }, style: { marginTop: 8, padding: "10px 16px", borderRadius: 10, border: "1px solid #ccc", background: "#fff", cursor: "pointer" } }, L("G\u1EEDi y\xEAu c\u1EA7u kh\xE1c"))));
  const k = f.kind, K = REQUEST_KINDS[k];
  const multi = !!K && !K.special && !editing && !["other", "booking_vsounder"].includes(k);
  const input = (fl, val, on) => fl.type === "textarea" ? /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: fl.max > 1e3 ? 100 : 76 }, value: val || "", maxLength: fl.max || 4e3, onChange: (e) => on(e.target.value) }) : fl.type === "select" ? /* @__PURE__ */ React.createElement("select", { style: inp, value: val || "", onChange: (e) => on(e.target.value) }, ["", ...fl.options || []].map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o || "\u2014"))) : /* @__PURE__ */ React.createElement("input", { style: inp, value: val || "", maxLength: fl.max || 300, onChange: (e) => on(e.target.value) });
  return /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement("div", { style: { background: "#FFF3CD", border: "1px solid #E0B000", color: "#6B5200", padding: "8px 12px", borderRadius: 10, margin: "0 0 10px", fontSize: 13 } }, "\u{1F9EA} ", /* @__PURE__ */ React.createElement("b", null, "DEMO"), " \u2014 trang th\u1EED nghi\u1EC7m: email ch\u1EC9 g\u1EEDi v\u1EC1 h\u1ED9p th\u01B0 th\u1EED, kh\xF4ng t\u1EDBi VIEENT hay \u0111\u1ED1i t\xE1c th\u1EADt."), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR } }, locked && K ? L(K.vi) : L("G\u1EEDi y\xEAu c\u1EA7u cho VIEENT")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, locked && K ? L(K.sub) : L("Ch\u1ECDn lo\u1EA1i y\xEAu c\u1EA7u. B\u1ED9 ph\u1EADn AR s\u1EBD ki\u1EC3m tra v\xE0 ph\u1EA3n h\u1ED3i qua email.")), locked && /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 12px", fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { color: OR, fontWeight: 800 } }, L("\u2190 Ch\u1ECDn vi\u1EC7c kh\xE1c")), " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: "/newrequestdemo", style: { color: "#555" } }, L("Xem t\u1EA5t c\u1EA3 lo\u1EA1i y\xEAu c\u1EA7u"))), pickSet && !locked && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 10px", fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { color: OR, fontWeight: 800 } }, L("\u2190 Ch\u1ECDn vi\u1EC7c kh\xE1c"))), /* @__PURE__ */ React.createElement("div", { role: "tablist", "aria-label": L("Lo\u1EA1i y\xEAu c\u1EA7u"), style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, margin: "0 0 14px" } }, pickSet.map((key) => {
    const v = REQUEST_KINDS[key], on = k === key;
    return /* @__PURE__ */ React.createElement("button", { key, type: "button", role: "tab", "aria-selected": on, onClick: () => {
      set("kind", key);
      setErr("");
    }, style: { textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "12px 14px", borderRadius: 14, border: `2px solid ${on ? OR : "#ddd"}`, background: on ? "#fff4ea" : "#fff" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15.5, fontWeight: 800, color: on ? OR : "#222" } }, L(v.vi)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#555", marginTop: 3 } }, L(v.sub)));
  }))), !locked && !pickSet && REQUEST_GROUPS.map((g) => /* @__PURE__ */ React.createElement("div", { key: g, style: { margin: "0 0 10px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: 0.6, color: "#777", margin: "0 0 6px" } }, L(g).toUpperCase()), /* @__PURE__ */ React.createElement("div", { role: "radiogroup", style: { display: "flex", gap: 8, flexWrap: "wrap" } }, Object.entries(REQUEST_KINDS).filter(([, v]) => v.group === g).map(([key, v]) => /* @__PURE__ */ React.createElement("button", { key, type: "button", role: "radio", "aria-checked": k === key, onClick: () => {
    set("kind", key);
    setErr("");
  }, style: { flex: "1 1 200px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "12px 14px", borderRadius: 14, border: `2px solid ${k === key ? OR : "#ddd"}`, background: k === key ? "#fff4ea" : "#fff" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15.5, fontWeight: 800, color: k === key ? OR : "#222" } }, k === key ? "\u25CF " : "\u25CB ", L(v.vi)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#555", marginTop: 3 } }, L(v.sub))))))), /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Label")), /* @__PURE__ */ React.createElement(LabelField, { value: f.label, onChange: (v) => set("label", v), matched, onMatched: setMatched })), /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "14px 16px" } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L("Ng\u01B0\u1EDDi g\u1EEDi")), /* @__PURE__ */ React.createElement(Field, { label: L("T\xEAn ng\u01B0\u1EDDi g\u1EEDi *") }, /* @__PURE__ */ React.createElement("input", { style: inp, value: f.sender_name, maxLength: 120, onChange: (e) => set("sender_name", e.target.value), autoComplete: "name" })), /* @__PURE__ */ React.createElement(RolePicker, { value: f.sender_role, onChange: (v) => set("sender_role", v) }), /* @__PURE__ */ React.createElement(Field, { label: L("Email li\xEAn h\u1EC7 *") }, /* @__PURE__ */ React.createElement("input", { type: "email", style: inp, value: f.contact_email, maxLength: 120, onChange: (e) => set("contact_email", e.target.value), autoComplete: "email" }))), K && K.special === "artist_profile" && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L(K.vi)), /* @__PURE__ */ React.createElement(Field, { label: L("B\u1EA1n c\u1EA7n g\xEC? *") }, /* @__PURE__ */ React.createElement("select", { style: inp, value: f.request_type, onChange: (e) => setF((o) => ({ ...o, request_type: e.target.value, platforms: [], values: {} })) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014"), REQUEST_TYPES.map((t) => /* @__PURE__ */ React.createElement("option", { key: t.key, value: t.key }, t.label)))), f.request_type && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Field, { label: L("N\u1EC1n t\u1EA3ng *") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap" } }, platformOptionsForType(f.request_type).map(([pk, pl]) => /* @__PURE__ */ React.createElement("label", { key: pk, style: { fontSize: 14 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: f.platforms.includes(pk), onChange: () => togglePlat(pk) }), " ", pl))), f.platforms.includes("youtube") && /* @__PURE__ */ React.createElement("div", { style: hintS }, YOUTUBE_PLATFORM_NOTE)), fieldsForType(f.request_type).map((fl) => fl.perPlatform ? f.platforms.filter((pk) => !fl.gatedBy || (f.values[fl.gatedBy] || {})[pk] === "Yes").map((pk) => /* @__PURE__ */ React.createElement(Field, { key: fl.key + pk, label: `${fl.label} \u2014 ${platformOptionsForType(f.request_type).find(([x]) => x === pk)?.[1] || pk}${fl.required ? " *" : ""}`, hint: fl.tooltip }, input({ ...fl, type: fl.type === "select" ? "select" : fl.multiline ? "textarea" : "text" }, (f.values[fl.key] || {})[pk], (v) => setPer(fl.key, pk, v)))) : /* @__PURE__ */ React.createElement(Field, { key: fl.key, label: `${fl.label}${fl.required ? " *" : ""}` }, input(fl, f.values[fl.key], (v) => setVal(fl.key, v)))), /* @__PURE__ */ React.createElement(Field, { label: L("Ghi ch\xFA") }, /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 70 }, value: f.note || "", maxLength: 4e3, onChange: (e) => set("note", e.target.value) })))), K && !K.special && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L(K.vi), multi && extra.length ? ` \u2014 ${L("B\xE0i")} 1` : ""), K.fields.filter((fl) => !fl.showIf || f[fl.showIf.key] === fl.showIf.equals).map((fl) => /* @__PURE__ */ React.createElement(Field, { key: fl.key, label: `${L(fl.label)}${fl.required ? " *" : ""}` }, input(fl, f[fl.key], (v) => set(fl.key, v))))), multi && extra.map((x, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: card }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 8px", fontSize: 19 } }, L(K.vi), " \u2014 ", L("B\xE0i"), " ", i + 2), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setExtra((a) => a.filter((_, j) => j !== i)), style: { border: "1px solid #ddd", background: "#fff", borderRadius: 8, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 13.5 } }, L("Xo\xE1 b\xE0i"))), K.fields.filter((fl) => !fl.showIf || x[fl.showIf.key] === fl.showIf.equals || f[fl.showIf.key] === fl.showIf.equals).map((fl) => /* @__PURE__ */ React.createElement(Field, { key: fl.key, label: `${L(fl.label)}${fl.required ? " *" : ""}` }, input(fl, x[fl.key] || "", (v) => setX(i, fl.key, v)))))), multi && extra.length < 9 && /* @__PURE__ */ React.createElement("div", { style: { margin: "0 0 12px" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: addSong, style: { width: "100%", padding: "12px 14px", borderRadius: 12, border: `2px dashed ${OR}`, background: "#fff", color: OR, fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit" } }, "+ ", L("Th\xEAm b\xE0i kh\xE1c")), /* @__PURE__ */ React.createElement("p", { style: { ...hintS, margin: "6px 0 0" } }, L("M\u1ED7i b\xE0i l\xE0 m\u1ED9t phi\u1EBFu ri\xEAng, c\xF3 m\xE3 ri\xEAng. Ng\u01B0\u1EDDi g\u1EEDi, label v\xE0 minh ch\u1EE9ng d\xF9ng chung."))), K && inboxKey && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement(FileSlot, { demo: true, inboxKey, field: "proof.image", label: L("Minh ch\u1EE9ng (kh\xF4ng b\u1EAFt bu\u1ED9c)"), hint: L("\u1EA3nh ch\u1EE5p m\xE0n h\xECnh, h\u1EE3p \u0111\u1ED3ng, gi\u1EA5y \u1EE7y quy\u1EC1n\u2026 ho\u1EB7c d\xE1n link Google Drive"), value: f.proof || "", onChange: (v) => set("proof", v), accept: "image/*,.pdf,.doc,.docx" })), dup && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "14px 16px", margin: "0 0 12px" } }, /* @__PURE__ */ React.createElement("b", null, L("B\u1EA1n \u0111\xE3 g\u1EEDi y\xEAu c\u1EA7u t\u01B0\u01A1ng t\u1EF1 v\xE0 ch\u01B0a x\u1EED l\xFD xong.")), " ", L("M\xE3"), ": ", /* @__PURE__ */ React.createElement("b", null, dup.code), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 } }, dup.editable && /* @__PURE__ */ React.createElement("a", { href: `/newrequestdemo/edit?code=${encodeURIComponent(dup.code)}`, style: { padding: "9px 14px", background: OR, color: "#fff", borderRadius: 10, fontWeight: 800, textDecoration: "none" } }, L("S\u1EEDa y\xEAu c\u1EA7u \u0111\xF3")), /* @__PURE__ */ React.createElement("a", { href: `/newrequestdemo/status?code=${encodeURIComponent(dup.code)}`, style: { padding: "9px 14px", border: `2px solid ${OR}`, color: OR, borderRadius: 10, fontWeight: 800, textDecoration: "none" } }, L("Xem t\xECnh tr\u1EA1ng")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => submit(true), style: { padding: "9px 14px", background: "#fff", border: "2px solid #bbb", color: "#444", borderRadius: 10, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, L("\u0110\xE2y l\xE0 vi\u1EC7c kh\xE1c, v\u1EABn g\u1EEDi m\u1EDBi")))), editing && /* @__PURE__ */ React.createElement("div", { role: "status", style: { background: "#eef6ff", border: "1px solid #b9d4f5", color: "#1d4f8f", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px", fontWeight: 600 } }, L("\u0110ang s\u1EEDa y\xEAu c\u1EA7u"), " ", editing.code, " \u2014 ", L("s\u1EEDa xong b\u1EA5m G\u1EEDi \u0111\u1EC3 c\u1EADp nh\u1EADt (kh\xF4ng t\u1EA1o y\xEAu c\u1EA7u m\u1EDBi).")), err && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { background: "#fde8e8", border: "1px solid #f3b4b4", color: "#a11", borderRadius: 12, padding: "12px 14px", margin: "0 0 12px", fontWeight: 600 } }, err), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy || !k, onClick: () => submit(), style: { width: "100%", padding: "16px", background: OR, color: "#fff", border: "none", borderRadius: 14, fontSize: 18, fontWeight: 800, cursor: busy || !k ? "not-allowed" : "pointer", opacity: busy || !k ? 0.6 : 1 } }, busy ? L("\u0110ang g\u1EEDi\u2026") : L("G\u1EEDi y\xEAu c\u1EA7u")));
}
