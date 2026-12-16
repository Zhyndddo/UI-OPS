"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import DateInput from "./DateInput";
import { logTicketCreate } from "./auditLog";
import { parseUploadRequest } from "./youtubeUploadPaste";
import { VIDEO_STATUSES, statusColor, statusLabel } from "./youtubeUpload";
const TAB_KEY = "upload_youtube";
const WD = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => {
  const t = /* @__PURE__ */ new Date();
  return iso(t.getFullYear(), t.getMonth(), t.getDate());
};
const vn = (s) => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "";
const EMPTY = { channel: "", time: "", brief: "", title: "", description: "", material: "", date: "", is_premiere: false, is_send: false, video_link: "", video_status: "not_public", video_status_auto: true };
const box = { border: "1px solid var(--border, #d9dce1)", borderRadius: 8, background: "var(--card, transparent)" };
const inp = { width: "100%", padding: "6px 8px", border: "1px solid var(--border, #d9dce1)", borderRadius: 6, background: "transparent", color: "inherit", font: "inherit", boxSizing: "border-box" };
const lab = { fontSize: 12, opacity: 0.75, display: "block", margin: "8px 0 2px" };
const btn = { padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border, #d9dce1)", background: "transparent", color: "inherit", cursor: "pointer", font: "inherit" };
export default function UploadYoutubeCalendar() {
  const { profile } = useAuth();
  const [tab, setTab] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const now = /* @__PURE__ */ new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [edit, setEdit] = useState(null);
  const [paste, setPaste] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [overDay, setOverDay] = useState("");
  const load = useCallback(async () => {
    setErr("");
    const { data: t, error: te } = await supabase.from("ticket_tabs").select("id, default_status, status_options").eq("key", TAB_KEY).maybeSingle();
    if (te || !t) {
      setErr(te?.message || "Ch\u01B0a c\xF3 tab Upload YouTube \u2014 ch\u1EA1y file sql/pending/add-round834-upload-youtube.sql tr\u01B0\u1EDBc.");
      setLoading(false);
      return;
    }
    setTab(t);
    const { data, error } = await supabase.from("tickets").select("id, data, status, status_log, deadline, pic_profile_id, created_at").eq("tab_id", t.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1e3);
    if (error) setErr(error.message);
    else setRows(data || []);
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (typeof window === "undefined" || !rows.length || edit) return;
    const id = new URLSearchParams(window.location.search).get("ticket");
    const r = id && rows.find((x) => x.id === id);
    if (r) open(r);
  }, [rows]);
  const open = (r) => setEdit({ id: r.id, status: r.status, form: { ...EMPTY, ...r.data || {}, date: r.data?.date || (r.deadline || "").slice(0, 10) } });
  const openNew = (date = "") => setEdit({ id: null, status: tab?.default_status || "REQUESTED", form: { ...EMPTY, date } });
  const fromPaste = () => {
    const f = parseUploadRequest(paste || "");
    if (!Object.keys(f).length) {
      setErr("Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c g\xEC t\u1EEB \u0111o\u1EA1n d\xE1n \u2014 ki\u1EC3m tra l\u1EA1i n\u1ED9i dung.");
      return;
    }
    setErr("");
    setPaste(null);
    setEdit({ id: null, status: tab?.default_status || "REQUESTED", form: { ...EMPTY, ...f } });
  };
  const set = (k, v) => setEdit((e) => ({ ...e, form: { ...e.form, [k]: v } }));
  const byDay = useMemo(() => {
    const m = {};
    for (const r of rows) {
      const d = (r.data?.date || (r.deadline || "")).slice(0, 10);
      if (d) (m[d] ||= []).push(r);
    }
    return m;
  }, [rows]);
  const pending = useMemo(() => rows.filter((r) => r.status !== "CANCELED" && (!r.data?.date || r.data?.video_status !== "public" && r.status !== "COMPLETE")).sort((a, b) => String(a.data?.date || "9999").localeCompare(String(b.data?.date || "9999"))), [rows]);
  const grid = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const lead = (first.getDay() + 6) % 7;
    const days = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(iso(cursor.y, cursor.m, d));
    while (cells.length % 7) cells.push(null);
    return cells;
  }, [cursor]);
  async function save() {
    const f = edit.form;
    if (!f.title.trim()) {
      setErr("Ti\xEAu \u0111\u1EC1 kh\xF4ng \u0111\u01B0\u1EE3c \u0111\u1EC3 tr\u1ED1ng.");
      return;
    }
    setBusy(true);
    setErr("");
    let failed = false;
    const data = { ...f, title: f.title.trim() };
    if (edit.id) {
      const prev = rows.find((r) => r.id === edit.id);
      const merged = { ...prev?.data || {}, ...data };
      const patch = { data: merged, deadline: f.date || null };
      if (edit.status !== prev?.status) {
        patch.status = edit.status;
        patch.status_log = { ...prev?.status_log || {}, [edit.status]: (/* @__PURE__ */ new Date()).toISOString() };
      }
      const { error } = await supabase.from("tickets").update(patch).eq("id", edit.id);
      if (error) {
        setErr(error.message);
        failed = true;
      }
    } else {
      const { data: ins, error } = await supabase.from("tickets").insert({
        tab_id: tab.id,
        data,
        deadline: f.date || null,
        status: tab.default_status,
        status_log: { [tab.default_status]: (/* @__PURE__ */ new Date()).toISOString() },
        requester_segment: profile?.segment || null,
        requester_name: profile?.name || null,
        requester_profile_id: profile?.id || null,
        pic_profile_id: profile?.id || null,
        pic_profile_ids: profile?.id ? [profile.id] : []
      }).select("id").single();
      if (error) {
        setErr(error.message);
        failed = true;
      } else logTicketCreate({ actor: profile?.id, ticketId: ins?.id });
    }
    setBusy(false);
    if (!failed) {
      setEdit(null);
      load();
    }
  }
  async function moveTo(id, day) {
    const r = rows.find((x) => x.id === id);
    if (!r || (r.data?.date || "") === day) return;
    setRows((rs) => rs.map((x) => x.id === id ? { ...x, data: { ...x.data, date: day }, deadline: day } : x));
    const { error } = await supabase.from("tickets").update({ data: { ...r.data || {}, date: day }, deadline: day }).eq("id", id);
    if (error) {
      setErr(error.message);
      load();
    }
  }
  async function api(action, extra = {}) {
    const { data: s } = await supabase.auth.getSession();
    const res = await fetch("/api/youtube-upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${s?.session?.access_token || ""}` }, body: JSON.stringify({ action, ...extra }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) throw new Error(j.error || `L\u1ED7i ${res.status}`);
    return j;
  }
  async function checkNow() {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const j = await api("check", edit?.id ? { ticketIds: [edit.id] } : {});
      setMsg(`\u0110\xE3 ki\u1EC3m tra ${j.checked ?? 0} video, ${j.changed ?? 0} \u0111\u1ED5i tr\u1EA1ng th\xE1i (ngu\u1ED3n: ${j.source === "youtube_api" ? "YouTube API" : j.source === "oembed" ? "oEmbed" : "kh\xF4ng c\xF3"}).`);
      await load();
      if (edit?.id) {
        const { data } = await supabase.from("tickets").select("data").eq("id", edit.id).single();
        if (data) setEdit((e) => ({ ...e, form: { ...e.form, ...data.data } }));
      }
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }
  async function sendResult() {
    if (!edit?.id) {
      setErr("L\u01B0u ticket tr\u01B0\u1EDBc khi g\u1EEDi.");
      return;
    }
    if (!window.confirm("G\u1EEDi link video n\xE0y v\xE0o nh\xF3m Telegram?")) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("send", { ticketId: edit.id });
      setMsg("\u0110\xE3 g\u1EEDi v\xE0o nh\xF3m.");
      set("is_send", true);
      await load();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  }
  async function remove() {
    if (!edit?.id || !window.confirm("Xo\xE1 ticket n\xE0y?")) return;
    const { error } = await supabase.from("tickets").update({ deleted_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", edit.id);
    if (error) setErr(error.message);
    else {
      setEdit(null);
      load();
    }
  }
  const monthLabel = `Th\xE1ng ${cursor.m + 1}/${cursor.y}`;
  const nav = (n) => setCursor((c) => {
    const d = new Date(c.y, c.m + n, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const today = todayIso();
  const chip = (r) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: r.id,
      draggable: true,
      onDragStart: () => setDragId(r.id),
      onDragEnd: () => {
        setDragId(null);
        setOverDay("");
      },
      onClick: () => open(r),
      title: `${r.data?.title || ""} \u2014 ${statusLabel(r.data?.video_status)}`,
      style: { fontSize: 11, padding: "2px 5px", borderRadius: 4, marginBottom: 2, cursor: "grab", background: statusColor(r.data?.video_status) + "26", borderLeft: `3px solid ${statusColor(r.data?.video_status)}`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: r.status === "CANCELED" ? 0.45 : 1 }
    },
    r.data?.is_premiere ? "\u2605 " : "",
    r.data?.is_send ? "\u2713 " : "",
    r.data?.time ? r.data.time + " " : "",
    r.data?.title || "(kh\xF4ng t\xEAn)"
  );
  return /* @__PURE__ */ React.createElement("div", { style: { padding: 16, maxWidth: 1400, margin: "0 auto" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("h2", { style: { margin: 0, flex: "1 1 auto" } }, "Upload YouTube"), /* @__PURE__ */ React.createElement("button", { style: btn, onClick: () => nav(-1) }, "\u2039"), /* @__PURE__ */ React.createElement("strong", { style: { minWidth: 110, textAlign: "center" } }, monthLabel), /* @__PURE__ */ React.createElement("button", { style: btn, onClick: () => nav(1) }, "\u203A"), /* @__PURE__ */ React.createElement("button", { style: btn, onClick: () => setCursor({ y: now.getFullYear(), m: now.getMonth() }) }, "H\xF4m nay"), /* @__PURE__ */ React.createElement("button", { style: btn, disabled: busy, onClick: checkNow }, "Ki\u1EC3m tra tr\u1EA1ng th\xE1i"), /* @__PURE__ */ React.createElement("button", { style: btn, onClick: () => setPaste(""), disabled: !tab }, "D\xE1n y\xEAu c\u1EA7u"), /* @__PURE__ */ React.createElement("button", { style: { ...btn, background: "#c4302b", borderColor: "#c4302b", color: "#fff" }, onClick: () => openNew(""), disabled: !tab }, "+ Th\xEAm")), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#c0392b", marginBottom: 8 } }, err), msg && /* @__PURE__ */ React.createElement("div", { style: { color: "#1f9d55", marginBottom: 8 } }, msg), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8, fontSize: 12 } }, VIDEO_STATUSES.map((s) => /* @__PURE__ */ React.createElement("span", { key: s.key }, /* @__PURE__ */ React.createElement("span", { style: { display: "inline-block", width: 10, height: 10, borderRadius: 2, background: s.color, marginRight: 4 } }), s.label)), /* @__PURE__ */ React.createElement("span", null, "\u2605 premiere \xB7 \u2713 \u0111\xE3 g\u1EEDi nh\xF3m")), loading ? /* @__PURE__ */ React.createElement("div", null, "\u0110ang t\u1EA3i\u2026") : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 640px", minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 4, fontSize: 12, opacity: 0.7, textAlign: "center" } }, WD.map((w) => /* @__PURE__ */ React.createElement("div", { key: w }, w))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 } }, grid.map((d, i) => d ? /* @__PURE__ */ React.createElement(
    "div",
    {
      key: d,
      onDragOver: (e) => {
        e.preventDefault();
        setOverDay(d);
      },
      onDrop: (e) => {
        e.preventDefault();
        if (dragId) moveTo(dragId, d);
        setDragId(null);
        setOverDay("");
      },
      onDoubleClick: () => openNew(d),
      style: { ...box, minHeight: 88, padding: 4, outline: overDay === d ? "2px dashed #c4302b" : d === today ? "2px solid #c4302b" : "none", overflow: "hidden" }
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.7, marginBottom: 2 } }, Number(d.slice(8))),
    (byDay[d] || []).map(chip)
  ) : /* @__PURE__ */ React.createElement("div", { key: "x" + i }))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.6, marginTop: 6 } }, "K\xE9o th\u1EA3 th\u1EBB sang ng\xE0y kh\xE1c \u0111\u1EC3 \u0111\u1ED5i ng\xE0y upload \xB7 b\u1EA5m \u0111\xFAp v\xE0o m\u1ED9t ng\xE0y \u0111\u1EC3 th\xEAm video m\u1EDBi.")), /* @__PURE__ */ React.createElement("div", { style: { ...box, flex: "0 0 300px", padding: 10, maxHeight: "75vh", overflow: "auto" } }, /* @__PURE__ */ React.createElement("strong", null, "C\u1EA7n upload (", pending.length, ")"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.65, margin: "2px 0 8px" } }, "Ch\u01B0a c\xF3 ng\xE0y, ho\u1EB7c video ch\u01B0a public."), pending.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { opacity: 0.6, fontSize: 13 } }, "Kh\xF4ng c\xF2n g\xEC c\u1EA7n upload."), pending.map((r) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: r.id,
      draggable: true,
      onDragStart: () => setDragId(r.id),
      onDragEnd: () => {
        setDragId(null);
        setOverDay("");
      },
      onClick: () => open(r),
      style: { padding: "6px 8px", marginBottom: 6, borderRadius: 6, cursor: "pointer", border: "1px solid var(--border, #d9dce1)", borderLeft: `4px solid ${statusColor(r.data?.video_status)}` }
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 600 } }, r.data?.is_premiere ? "\u2605 " : "", r.data?.title || "(kh\xF4ng t\xEAn)"),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.7 } }, r.data?.date ? vn(r.data.date) : "Ch\u01B0a c\xF3 ng\xE0y", " \xB7 ", statusLabel(r.data?.video_status), r.data?.is_send ? " \xB7 \u2713 \u0111\xE3 g\u1EEDi" : "")
  )))), paste !== null && /* @__PURE__ */ React.createElement("div", { onClick: () => setPaste(null), style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1e3, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { background: "var(--bg, #fff)", color: "inherit", borderRadius: 10, padding: 18, width: 620, maxWidth: "100%", boxShadow: "0 10px 40px rgba(0,0,0,.3)" } }, /* @__PURE__ */ React.createElement("h3", { style: { margin: "0 0 6px" } }, "D\xE1n y\xEAu c\u1EA7u set up"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, opacity: 0.7, marginBottom: 6 } }, "D\xE1n nguy\xEAn tin nh\u1EAFn c\u1EE7a team (k\xE8m n\u1ED9i dung doc brief n\u1EBFu c\xF3). M\xE1y t\u1EF1 \u0111i\u1EC1n k\xEAnh, ti\xEAu \u0111\u1EC1, m\xF4 t\u1EA3, link video, ng\xE0y gi\u1EDD, premiere \u2014 b\u1EA1n xem l\u1EA1i r\u1ED3i l\u01B0u."), /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 260 }, value: paste, onChange: (e) => setPaste(e.target.value), autoFocus: true }), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#c0392b", marginTop: 6 } }, err), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 12 } }, /* @__PURE__ */ React.createElement("button", { style: { ...btn, background: "#c4302b", borderColor: "#c4302b", color: "#fff" }, onClick: fromPaste, disabled: !paste?.trim() }, "\u0110i\u1EC1n v\xE0o form"), /* @__PURE__ */ React.createElement("button", { style: { ...btn, marginLeft: "auto" }, onClick: () => setPaste(null) }, "\u0110\xF3ng")))), edit && /* @__PURE__ */ React.createElement("div", { onClick: () => setEdit(null), style: { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1e3, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { background: "var(--bg, #fff)", color: "inherit", borderRadius: 10, padding: 18, width: 520, maxWidth: "100%", maxHeight: "92vh", overflow: "auto", boxShadow: "0 10px 40px rgba(0,0,0,.3)" } }, /* @__PURE__ */ React.createElement("h3", { style: { margin: "0 0 4px" } }, edit.id ? "S\u1EEDa video" : "Th\xEAm video upload"), /* @__PURE__ */ React.createElement("label", { style: lab }, "K\xEAnh YouTube"), /* @__PURE__ */ React.createElement("input", { style: inp, value: edit.form.channel, onChange: (e) => set("channel", e.target.value), placeholder: "vd. M.A.D Production" }), /* @__PURE__ */ React.createElement("label", { style: lab }, "Ti\xEAu \u0111\u1EC1 *"), /* @__PURE__ */ React.createElement("input", { style: inp, value: edit.form.title, onChange: (e) => set("title", e.target.value) }), /* @__PURE__ */ React.createElement("label", { style: lab }, "M\xF4 t\u1EA3 (link ho\u1EB7c n\u1ED9i dung)"), /* @__PURE__ */ React.createElement("textarea", { style: { ...inp, minHeight: 90 }, value: edit.form.description, onChange: (e) => set("description", e.target.value) }), /* @__PURE__ */ React.createElement("label", { style: lab }, "Link brief set up (doc)"), /* @__PURE__ */ React.createElement("input", { style: inp, value: edit.form.brief, onChange: (e) => set("brief", e.target.value), placeholder: "https://docs.google.com/\u2026" }), /* @__PURE__ */ React.createElement("label", { style: lab }, "T\u01B0 li\u1EC7u (link)"), /* @__PURE__ */ React.createElement("input", { style: inp, value: edit.form.material, onChange: (e) => set("material", e.target.value), placeholder: "https://\u2026" }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 160px" } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "Ng\xE0y upload"), /* @__PURE__ */ React.createElement(DateInput, { value: edit.form.date, onChange: (e) => set("date", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { flex: "0 0 110px" } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "Gi\u1EDD"), /* @__PURE__ */ React.createElement("input", { type: "time", style: inp, value: edit.form.time, onChange: (e) => set("time", e.target.value) })), /* @__PURE__ */ React.createElement("label", { style: { ...lab, display: "flex", alignItems: "center", gap: 6, marginTop: 26 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!edit.form.is_premiere, onChange: (e) => set("is_premiere", e.target.checked) }), " Premiere")), /* @__PURE__ */ React.createElement("label", { style: lab }, "Link video"), /* @__PURE__ */ React.createElement("input", { style: inp, value: edit.form.video_link, onChange: (e) => set("video_link", e.target.value), placeholder: "https://youtube.com/watch?v=\u2026" }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 180px" } }, /* @__PURE__ */ React.createElement("label", { style: lab }, "Tr\u1EA1ng th\xE1i video"), /* @__PURE__ */ React.createElement("select", { style: inp, value: edit.form.video_status, onChange: (e) => setEdit((x) => ({ ...x, form: { ...x.form, video_status: e.target.value, video_status_auto: false } })) }, VIDEO_STATUSES.map((s) => /* @__PURE__ */ React.createElement("option", { key: s.key, value: s.key }, s.label)))), /* @__PURE__ */ React.createElement("label", { style: { ...lab, display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: edit.form.video_status_auto !== false, onChange: (e) => set("video_status_auto", e.target.checked) }), " T\u1EF1 \u0111\u1ED9ng ki\u1EC3m tra", edit.form.video_status_auto === false ? " (\u0111ang kho\xE1 \u2014 b\u1EA1n t\u1EF1 \u0111\u1EB7t tr\u1EA1ng th\xE1i)" : "")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.6, marginTop: 2 } }, "Ch\u1ECDn tr\u1EA1ng th\xE1i b\u1EB1ng tay s\u1EBD t\u1EF1 t\u1EAFt ki\u1EC3m tra t\u1EF1 \u0111\u1ED9ng cho video n\xE0y; tick l\u1EA1i \xF4 tr\xEAn \u0111\u1EC3 cho m\xE1y ki\u1EC3m tra ti\u1EBFp."), edit.form.video_status_checked_at && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, opacity: 0.6, marginTop: 2 } }, "Ki\u1EC3m tra l\xFAc ", new Date(edit.form.video_status_checked_at).toLocaleString("vi-VN"), " (", edit.form.video_status_source === "youtube_api" ? "YouTube API" : edit.form.video_status_source === "oembed" ? "oEmbed" : edit.form.video_status_source || "\u2014", ")"), /* @__PURE__ */ React.createElement("label", { style: { ...lab, display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!edit.form.is_send, onChange: (e) => set("is_send", e.target.checked) }), " \u0110\xE3 g\u1EEDi link k\u1EBFt qu\u1EA3 v\xE0o nh\xF3m", edit.form.sent_at ? ` (${new Date(edit.form.sent_at).toLocaleString("vi-VN")})` : ""), edit.id && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { style: lab }, "Tr\u1EA1ng th\xE1i ticket"), /* @__PURE__ */ React.createElement("select", { style: inp, value: edit.status, onChange: (e) => setEdit({ ...edit, status: e.target.value }) }, (tab?.status_options || ["REQUESTED", "PROCESS", "COMPLETE", "CANCELED"]).map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s)))), err && /* @__PURE__ */ React.createElement("div", { style: { color: "#c0392b", marginTop: 8 } }, err), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { style: { ...btn, background: "#c4302b", borderColor: "#c4302b", color: "#fff" }, disabled: busy, onClick: save }, "L\u01B0u"), edit.id && edit.form.video_link && /* @__PURE__ */ React.createElement("button", { style: btn, disabled: busy, onClick: checkNow }, "Ki\u1EC3m tra ngay"), edit.id && /* @__PURE__ */ React.createElement("button", { style: btn, disabled: busy || !edit.form.video_link, onClick: sendResult, title: edit.form.video_link ? "" : "C\u1EA7n link video tr\u01B0\u1EDBc" }, "G\u1EEDi link v\xE0o nh\xF3m"), edit.id && /* @__PURE__ */ React.createElement("button", { style: { ...btn, color: "#c0392b" }, onClick: remove }, "Xo\xE1"), /* @__PURE__ */ React.createElement("button", { style: { ...btn, marginLeft: "auto" }, onClick: () => setEdit(null) }, "\u0110\xF3ng")))));
}
