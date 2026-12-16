"use client";
// Round 834 — "Upload YouTube" ticket page: a month calendar (one card per video on its upload date, coloured by video status, drag a card to
// another day to move it) with a side list of what still needs uploading (no date yet / not public yet). Click a card or a row to edit; "+ Thêm" to create.
// Records are ordinary tickets of the tab key "upload_youtube" (data: title, description, material, date, is_premiere, is_send, video_link,
// video_status, video_status_auto, …). Status is rechecked hourly on the server (lib/youtubeUploadServer.js); "Kiểm tra ngay" forces it.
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
const todayIso = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth(), t.getDate()); };
const vn = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");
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
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [edit, setEdit] = useState(null);   // { id|null, form, status }
  const [paste, setPaste] = useState(null);   // null = closed, string = text
  const [dragId, setDragId] = useState(null);
  const [overDay, setOverDay] = useState("");

  const load = useCallback(async () => {
    setErr("");
    const { data: t, error: te } = await supabase.from("ticket_tabs").select("id, default_status, status_options").eq("key", TAB_KEY).maybeSingle();
    if (te || !t) { setErr(te?.message || "Chưa có tab Upload YouTube — chạy file sql/pending/add-round834-upload-youtube.sql trước."); setLoading(false); return; }
    setTab(t);
    const { data, error } = await supabase.from("tickets").select("id, data, status, status_log, deadline, pic_profile_id, created_at").eq("tab_id", t.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1000);
    if (error) setErr(error.message); else setRows(data || []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {   // ?ticket=<id> from the Telegram link opens that ticket
    if (typeof window === "undefined" || !rows.length || edit) return;
    const id = new URLSearchParams(window.location.search).get("ticket");
    const r = id && rows.find((x) => x.id === id);
    if (r) open(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const open = (r) => setEdit({ id: r.id, status: r.status, form: { ...EMPTY, ...(r.data || {}), date: r.data?.date || (r.deadline || "").slice(0, 10) } });
  const openNew = (date = "") => setEdit({ id: null, status: tab?.default_status || "REQUESTED", form: { ...EMPTY, date } });
  const fromPaste = () => {
    const f = parseUploadRequest(paste || "");
    if (!Object.keys(f).length) { setErr("Không đọc được gì từ đoạn dán — kiểm tra lại nội dung."); return; }
    setErr(""); setPaste(null);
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
  const pending = useMemo(() => rows.filter((r) => r.status !== "CANCELED" && (!r.data?.date || (r.data?.video_status !== "public" && r.status !== "COMPLETE"))).sort((a, b) => String(a.data?.date || "9999").localeCompare(String(b.data?.date || "9999"))), [rows]);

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
    if (!f.title.trim()) { setErr("Tiêu đề không được để trống."); return; }
    setBusy(true); setErr("");
    let failed = false;
    const data = { ...f, title: f.title.trim() };
    if (edit.id) {
      const prev = rows.find((r) => r.id === edit.id);
      const merged = { ...(prev?.data || {}), ...data };
      const patch = { data: merged, deadline: f.date || null };
      if (edit.status !== prev?.status) { patch.status = edit.status; patch.status_log = { ...(prev?.status_log || {}), [edit.status]: new Date().toISOString() }; }
      const { error } = await supabase.from("tickets").update(patch).eq("id", edit.id);
      if (error) { setErr(error.message); failed = true; }
    } else {
      const { data: ins, error } = await supabase.from("tickets").insert({
        tab_id: tab.id, data, deadline: f.date || null, status: tab.default_status, status_log: { [tab.default_status]: new Date().toISOString() },
        requester_segment: profile?.segment || null, requester_name: profile?.name || null, requester_profile_id: profile?.id || null,
        pic_profile_id: profile?.id || null, pic_profile_ids: profile?.id ? [profile.id] : [],
      }).select("id").single();
      if (error) { setErr(error.message); failed = true; } else logTicketCreate({ actor: profile?.id, ticketId: ins?.id });
    }
    setBusy(false);
    if (!failed) { setEdit(null); load(); }
  }

  async function moveTo(id, day) {
    const r = rows.find((x) => x.id === id);
    if (!r || (r.data?.date || "") === day) return;
    setRows((rs) => rs.map((x) => (x.id === id ? { ...x, data: { ...x.data, date: day }, deadline: day } : x)));
    const { error } = await supabase.from("tickets").update({ data: { ...(r.data || {}), date: day }, deadline: day }).eq("id", id);
    if (error) { setErr(error.message); load(); }
  }

  async function api(action, extra = {}) {
    const { data: s } = await supabase.auth.getSession();
    const res = await fetch("/api/youtube-upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${s?.session?.access_token || ""}` }, body: JSON.stringify({ action, ...extra }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) throw new Error(j.error || `Lỗi ${res.status}`);
    return j;
  }
  async function checkNow() {
    setBusy(true); setErr(""); setMsg("");
    try {
      const j = await api("check", edit?.id ? { ticketIds: [edit.id] } : {});
      setMsg(`Đã kiểm tra ${j.checked ?? 0} video, ${j.changed ?? 0} đổi trạng thái (nguồn: ${j.source === "youtube_api" ? "YouTube API" : j.source === "oembed" ? "oEmbed" : "không có"}).`);
      await load();
      if (edit?.id) { const { data } = await supabase.from("tickets").select("data").eq("id", edit.id).single(); if (data) setEdit((e) => ({ ...e, form: { ...e.form, ...data.data } })); }
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function sendResult() {
    if (!edit?.id) { setErr("Lưu ticket trước khi gửi."); return; }
    if (!window.confirm("Gửi link video này vào nhóm Telegram?")) return;
    setBusy(true); setErr(""); setMsg("");
    try { await api("send", { ticketId: edit.id }); setMsg("Đã gửi vào nhóm."); set("is_send", true); await load(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function remove() {
    if (!edit?.id || !window.confirm("Xoá ticket này?")) return;
    const { error } = await supabase.from("tickets").update({ deleted_at: new Date().toISOString() }).eq("id", edit.id);
    if (error) setErr(error.message); else { setEdit(null); load(); }
  }

  const monthLabel = `Tháng ${cursor.m + 1}/${cursor.y}`;
  const nav = (n) => setCursor((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const today = todayIso();

  const chip = (r) => (
    <div key={r.id} draggable onDragStart={() => setDragId(r.id)} onDragEnd={() => { setDragId(null); setOverDay(""); }} onClick={() => open(r)} title={`${r.data?.title || ""} — ${statusLabel(r.data?.video_status)}`}
      style={{ fontSize: 11, padding: "2px 5px", borderRadius: 4, marginBottom: 2, cursor: "grab", background: statusColor(r.data?.video_status) + "26", borderLeft: `3px solid ${statusColor(r.data?.video_status)}`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: r.status === "CANCELED" ? 0.45 : 1 }}>
      {r.data?.is_premiere ? "★ " : ""}{r.data?.is_send ? "✓ " : ""}{r.data?.time ? r.data.time + " " : ""}{r.data?.title || "(không tên)"}
    </div>
  );

  return (
    <div style={{ padding: 16, maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <h2 style={{ margin: 0, flex: "1 1 auto" }}>Upload YouTube</h2>
        <button style={btn} onClick={() => nav(-1)}>‹</button>
        <strong style={{ minWidth: 110, textAlign: "center" }}>{monthLabel}</strong>
        <button style={btn} onClick={() => nav(1)}>›</button>
        <button style={btn} onClick={() => setCursor({ y: now.getFullYear(), m: now.getMonth() })}>Hôm nay</button>
        <button style={btn} disabled={busy} onClick={checkNow}>Kiểm tra trạng thái</button>
        <button style={btn} onClick={() => setPaste("")} disabled={!tab}>Dán yêu cầu</button>
        <button style={{ ...btn, background: "#c4302b", borderColor: "#c4302b", color: "#fff" }} onClick={() => openNew("")} disabled={!tab}>+ Thêm</button>
      </div>
      {err && <div style={{ color: "#c0392b", marginBottom: 8 }}>{err}</div>}
      {msg && <div style={{ color: "#1f9d55", marginBottom: 8 }}>{msg}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8, fontSize: 12 }}>
        {VIDEO_STATUSES.map((s) => <span key={s.key}><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: s.color, marginRight: 4 }} />{s.label}</span>)}
        <span>★ premiere · ✓ đã gửi nhóm</span>
      </div>
      {loading ? <div>Đang tải…</div> : (
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 640px", minWidth: 0 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 4, fontSize: 12, opacity: 0.7, textAlign: "center" }}>{WD.map((w) => <div key={w}>{w}</div>)}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
              {grid.map((d, i) => d ? (
                <div key={d} onDragOver={(e) => { e.preventDefault(); setOverDay(d); }} onDrop={(e) => { e.preventDefault(); if (dragId) moveTo(dragId, d); setDragId(null); setOverDay(""); }} onDoubleClick={() => openNew(d)}
                  style={{ ...box, minHeight: 88, padding: 4, outline: overDay === d ? "2px dashed #c4302b" : d === today ? "2px solid #c4302b" : "none", overflow: "hidden" }}>
                  <div style={{ fontSize: 11, opacity: 0.7, marginBottom: 2 }}>{Number(d.slice(8))}</div>
                  {(byDay[d] || []).map(chip)}
                </div>
              ) : <div key={"x" + i} />)}
            </div>
            <div style={{ fontSize: 11, opacity: 0.6, marginTop: 6 }}>Kéo thả thẻ sang ngày khác để đổi ngày upload · bấm đúp vào một ngày để thêm video mới.</div>
          </div>
          <div style={{ ...box, flex: "0 0 300px", padding: 10, maxHeight: "75vh", overflow: "auto" }}>
            <strong>Cần upload ({pending.length})</strong>
            <div style={{ fontSize: 11, opacity: 0.65, margin: "2px 0 8px" }}>Chưa có ngày, hoặc video chưa public.</div>
            {pending.length === 0 && <div style={{ opacity: 0.6, fontSize: 13 }}>Không còn gì cần upload.</div>}
            {pending.map((r) => (
              <div key={r.id} draggable onDragStart={() => setDragId(r.id)} onDragEnd={() => { setDragId(null); setOverDay(""); }} onClick={() => open(r)}
                style={{ padding: "6px 8px", marginBottom: 6, borderRadius: 6, cursor: "pointer", border: "1px solid var(--border, #d9dce1)", borderLeft: `4px solid ${statusColor(r.data?.video_status)}` }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{r.data?.is_premiere ? "★ " : ""}{r.data?.title || "(không tên)"}</div>
                <div style={{ fontSize: 11, opacity: 0.7 }}>{r.data?.date ? vn(r.data.date) : "Chưa có ngày"} · {statusLabel(r.data?.video_status)}{r.data?.is_send ? " · ✓ đã gửi" : ""}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {paste !== null && (
        <div onClick={() => setPaste(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 12 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg, #fff)", color: "inherit", borderRadius: 10, padding: 18, width: 620, maxWidth: "100%", boxShadow: "0 10px 40px rgba(0,0,0,.3)" }}>
            <h3 style={{ margin: "0 0 6px" }}>Dán yêu cầu set up</h3>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>Dán nguyên tin nhắn của team (kèm nội dung doc brief nếu có). Máy tự điền kênh, tiêu đề, mô tả, link video, ngày giờ, premiere — bạn xem lại rồi lưu.</div>
            <textarea style={{ ...inp, minHeight: 260 }} value={paste} onChange={(e) => setPaste(e.target.value)} autoFocus />
            {err && <div style={{ color: "#c0392b", marginTop: 6 }}>{err}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button style={{ ...btn, background: "#c4302b", borderColor: "#c4302b", color: "#fff" }} onClick={fromPaste} disabled={!paste?.trim()}>Điền vào form</button>
              <button style={{ ...btn, marginLeft: "auto" }} onClick={() => setPaste(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
      {edit && (
        <div onClick={() => setEdit(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 12 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg, #fff)", color: "inherit", borderRadius: 10, padding: 18, width: 520, maxWidth: "100%", maxHeight: "92vh", overflow: "auto", boxShadow: "0 10px 40px rgba(0,0,0,.3)" }}>
            <h3 style={{ margin: "0 0 4px" }}>{edit.id ? "Sửa video" : "Thêm video upload"}</h3>
            <label style={lab}>Kênh YouTube</label>
            <input style={inp} value={edit.form.channel} onChange={(e) => set("channel", e.target.value)} placeholder="vd. M.A.D Production" />
            <label style={lab}>Tiêu đề *</label>
            <input style={inp} value={edit.form.title} onChange={(e) => set("title", e.target.value)} />
            <label style={lab}>Mô tả (link hoặc nội dung)</label>
            <textarea style={{ ...inp, minHeight: 90 }} value={edit.form.description} onChange={(e) => set("description", e.target.value)} />
            <label style={lab}>Link brief set up (doc)</label>
            <input style={inp} value={edit.form.brief} onChange={(e) => set("brief", e.target.value)} placeholder="https://docs.google.com/…" />
            <label style={lab}>Tư liệu (link)</label>
            <input style={inp} value={edit.form.material} onChange={(e) => set("material", e.target.value)} placeholder="https://…" />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 160px" }}><label style={lab}>Ngày upload</label><DateInput value={edit.form.date} onChange={(e) => set("date", e.target.value)} /></div>
              <div style={{ flex: "0 0 110px" }}><label style={lab}>Giờ</label><input type="time" style={inp} value={edit.form.time} onChange={(e) => set("time", e.target.value)} /></div>
              <label style={{ ...lab, display: "flex", alignItems: "center", gap: 6, marginTop: 26 }}><input type="checkbox" checked={!!edit.form.is_premiere} onChange={(e) => set("is_premiere", e.target.checked)} /> Premiere</label>
            </div>
            <label style={lab}>Link video</label>
            <input style={inp} value={edit.form.video_link} onChange={(e) => set("video_link", e.target.value)} placeholder="https://youtube.com/watch?v=…" />
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ flex: "1 1 180px" }}>
                <label style={lab}>Trạng thái video</label>
                <select style={inp} value={edit.form.video_status} onChange={(e) => setEdit((x) => ({ ...x, form: { ...x.form, video_status: e.target.value, video_status_auto: false } }))}>{VIDEO_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
              </div>
              <label style={{ ...lab, display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={edit.form.video_status_auto !== false} onChange={(e) => set("video_status_auto", e.target.checked)} /> Tự động kiểm tra{edit.form.video_status_auto === false ? " (đang khoá — bạn tự đặt trạng thái)" : ""}</label>
            </div>
            <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>Chọn trạng thái bằng tay sẽ tự tắt kiểm tra tự động cho video này; tick lại ô trên để cho máy kiểm tra tiếp.</div>
            {edit.form.video_status_checked_at && <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>Kiểm tra lúc {new Date(edit.form.video_status_checked_at).toLocaleString("vi-VN")} ({edit.form.video_status_source === "youtube_api" ? "YouTube API" : edit.form.video_status_source === "oembed" ? "oEmbed" : edit.form.video_status_source || "—"})</div>}
            <label style={{ ...lab, display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={!!edit.form.is_send} onChange={(e) => set("is_send", e.target.checked)} /> Đã gửi link kết quả vào nhóm{edit.form.sent_at ? ` (${new Date(edit.form.sent_at).toLocaleString("vi-VN")})` : ""}</label>
            {edit.id && (
              <>
                <label style={lab}>Trạng thái ticket</label>
                <select style={inp} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{(tab?.status_options || ["REQUESTED", "PROCESS", "COMPLETE", "CANCELED"]).map((s) => <option key={s} value={s}>{s}</option>)}</select>
              </>
            )}
            {err && <div style={{ color: "#c0392b", marginTop: 8 }}>{err}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
              <button style={{ ...btn, background: "#c4302b", borderColor: "#c4302b", color: "#fff" }} disabled={busy} onClick={save}>Lưu</button>
              {edit.id && edit.form.video_link && <button style={btn} disabled={busy} onClick={checkNow}>Kiểm tra ngay</button>}
              {edit.id && <button style={btn} disabled={busy || !edit.form.video_link} onClick={sendResult} title={edit.form.video_link ? "" : "Cần link video trước"}>Gửi link vào nhóm</button>}
              {edit.id && <button style={{ ...btn, color: "#c0392b" }} onClick={remove}>Xoá</button>}
              <button style={{ ...btn, marginLeft: "auto" }} onClick={() => setEdit(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
