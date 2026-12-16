"use client";
import { useCallback, useEffect, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../lib/AuthContext";
import { canHoldRelease } from "../../lib/permissions";
import styles from "../shared.module.css";
const inp = { padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 6, background: "transparent", color: "inherit", font: "inherit", boxSizing: "border-box", width: "100%" };
const btn = { padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit", cursor: "pointer", font: "inherit", fontSize: 12 };
const SRC = { claude: "Claude (r\xE0 so\xE1t h\u1EB1ng ng\xE0y)", llm: "AI h\u1ED7 tr\u1EE3", manual: "Nh\u1EADp tay" };
export default function FridayAliasesPage() {
  const { profile } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState({});
  const [add, setAdd] = useState({ phrase: "", replacement: "", note: "" });
  const call = useCallback(async (method, body) => {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/friday-aliases", { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` }, body: body ? JSON.stringify(body) : void 0 });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
    return j;
  }, []);
  const load = useCallback(async () => {
    setErr("");
    try {
      setData(await call("GET"));
    } catch (e) {
      setErr(e.message);
      setData({ aliases: [], misses: [] });
    }
  }, [call]);
  useEffect(() => {
    load();
  }, [load]);
  async function run(body) {
    setBusy(true);
    setErr("");
    try {
      await call("POST", body);
      await load();
      return true;
    } catch (e) {
      setErr(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const allowed = canHoldRelease(profile);
  const by = (s) => (data?.aliases || []).filter((a) => a.status === s);
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Friday"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "Friday h\u1ECDc c\xE1ch h\u1ECFi"), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 13, opacity: 0.75, maxWidth: 760 } }, "M\u1ED7i s\xE1ng Claude \u0111\u1ECDc c\xE1c c\xE2u nh\xF3m h\u1ECFi Friday v\xE0 \u0111\u1EC1 xu\u1EA5t c\xE1ch hi\u1EC3u m\u1EDBi. B\u1EA1n duy\u1EC7t \u1EDF \u0111\xE2y: sau khi b\u1EA5m \u0110\u1ED3ng \xFD, khi ai g\xF5 c\u1EE5m t\u1EEB \u0111\xF3, Friday s\u1EBD hi\u1EC3u nh\u01B0 c\xE2u chu\u1EA9n b\xEAn c\u1EA1nh. B\u1EA1n c\u0169ng c\xF3 th\u1EC3 t\u1EF1 th\xEAm h\u01B0\u1EDBng d\u1EABn."), !allowed && /* @__PURE__ */ React.createElement("div", { style: { color: "#c0392b" } }, "Ch\u1EC9 AR team leader tr\u1EDF l\xEAn, admin ho\u1EB7c dev d\xF9ng \u0111\u01B0\u1EE3c trang n\xE0y."), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#c0392b", margin: "8px 0" } }, err), allowed && data && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h3", null, "Ch\u1EDD b\u1EA1n duy\u1EC7t (", by("suggested").length, ")"), by("suggested").length === 0 && /* @__PURE__ */ React.createElement("div", { style: { opacity: 0.6, fontSize: 13 } }, "Ch\u01B0a c\xF3 \u0111\u1EC1 xu\u1EA5t m\u1EDBi."), by("suggested").map((a) => /* @__PURE__ */ React.createElement("div", { key: a.id, style: { border: "1px solid var(--border)", borderRadius: 8, padding: 10, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13 } }, "Khi ai g\xF5: ", /* @__PURE__ */ React.createElement("b", null, "\u201C", a.phrase, "\u201D")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, opacity: 0.7, margin: "2px 0 6px" } }, SRC[a.source] || a.source, a.example ? ` \xB7 v\xED d\u1EE5 th\u1EADt: \u201C${a.example}\u201D` : "", a.reason ? ` \xB7 ${a.reason}` : ""), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "hi\u1EC3u l\xE0:"), /* @__PURE__ */ React.createElement("input", { style: { ...inp, flex: "1 1 260px", width: "auto" }, value: edit[a.id] ?? a.replacement, onChange: (e) => setEdit({ ...edit, [a.id]: e.target.value }) }), /* @__PURE__ */ React.createElement("button", { style: { ...btn, background: "#1f9d55", borderColor: "#1f9d55", color: "#fff" }, disabled: busy, onClick: () => run({ action: "decide", id: a.id, status: "approved", replacement: edit[a.id] ?? a.replacement }) }, "\u0110\u1ED3ng \xFD"), /* @__PURE__ */ React.createElement("button", { style: btn, disabled: busy, onClick: () => run({ action: "decide", id: a.id, status: "rejected" }) }, "B\u1ECF")))), /* @__PURE__ */ React.createElement("h3", { style: { marginTop: 22 } }, "Th\xEAm h\u01B0\u1EDBng d\u1EABn"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("input", { style: { ...inp, flex: "1 1 220px", width: "auto" }, placeholder: "Khi ai g\xF5\u2026 (vd. bao gi\u1EDD ra)", value: add.phrase, onChange: (e) => setAdd({ ...add, phrase: e.target.value }) }), /* @__PURE__ */ React.createElement("input", { style: { ...inp, flex: "1 1 220px", width: "auto" }, placeholder: "Hi\u1EC3u l\xE0\u2026 (vd. t\xECnh tr\u1EA1ng)", value: add.replacement, onChange: (e) => setAdd({ ...add, replacement: e.target.value }) }), /* @__PURE__ */ React.createElement("input", { style: { ...inp, flex: "1 1 160px", width: "auto" }, placeholder: "Ghi ch\xFA (kh\xF4ng b\u1EAFt bu\u1ED9c)", value: add.note, onChange: (e) => setAdd({ ...add, note: e.target.value }) }), /* @__PURE__ */ React.createElement("button", { style: btn, disabled: busy || !add.phrase.trim() || !add.replacement.trim(), onClick: async () => {
    if (await run({ action: "add", ...add })) setAdd({ phrase: "", replacement: "", note: "" });
  } }, "Th\xEAm")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, opacity: 0.65, marginTop: 4 } }, "\u201CHi\u1EC3u l\xE0\u201D n\xEAn l\xE0 c\xE1ch n\xF3i Friday \u0111\xE3 bi\u1EBFt, v\xED d\u1EE5: ", /* @__PURE__ */ React.createElement("i", null, "t\xECnh tr\u1EA1ng"), ", ", /* @__PURE__ */ React.createElement("i", null, "thi\u1EBFu g\xEC"), ", ", /* @__PURE__ */ React.createElement("i", null, "ph\xE1t h\xE0nh tu\u1EA7n n\xE0y"), ", ", /* @__PURE__ */ React.createElement("i", null, "qu\xE1 h\u1EA1n"), ", ", /* @__PURE__ */ React.createElement("i", null, "ticket"), ". G\xF5 kh\xF4ng d\u1EA5u c\u0169ng \u0111\u01B0\u1EE3c."), /* @__PURE__ */ React.createElement("h3", { style: { marginTop: 22 } }, "\u0110ang d\xF9ng (", by("approved").length, ")"), by("approved").map((a) => /* @__PURE__ */ React.createElement("div", { key: a.id, style: { display: "flex", gap: 8, alignItems: "center", padding: "4px 0", borderBottom: "1px solid var(--border)", fontSize: 13 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, "\u201C", a.phrase, "\u201D \u2192 ", /* @__PURE__ */ React.createElement("b", null, a.replacement), a.note ? /* @__PURE__ */ React.createElement("span", { style: { opacity: 0.6 } }, " \xB7 ", a.note) : null, /* @__PURE__ */ React.createElement("span", { style: { opacity: 0.5 } }, " \xB7 ", SRC[a.source] || a.source, a.decided_by ? ` \xB7 ${a.decided_by}` : "")), /* @__PURE__ */ React.createElement("button", { style: btn, disabled: busy, onClick: () => run({ action: "decide", id: a.id, status: "rejected" }) }, "T\u1EAFt"))), /* @__PURE__ */ React.createElement("h3", { style: { marginTop: 22 } }, "C\xE2u Friday ch\u01B0a hi\u1EC3u (14 ng\xE0y)"), (data.misses || []).length === 0 && /* @__PURE__ */ React.createElement("div", { style: { opacity: 0.6, fontSize: 13 } }, "Kh\xF4ng c\xF3. \u{1F389}"), (data.misses || []).map((m, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 13, padding: "2px 0" } }, "\xD7", m.n, " \u201C", m.question, "\u201D ", /* @__PURE__ */ React.createElement("button", { style: { ...btn, marginLeft: 6 }, onClick: () => setAdd({ ...add, phrase: m.question.toLowerCase().slice(0, 80) }) }, "D\xF9ng l\xE0m c\u1EE5m t\u1EEB")))))));
}
