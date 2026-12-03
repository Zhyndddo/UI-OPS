"use client";
// Round 750 — read-only Telegram chat window (AR / Ops groups). Reads Friday's log through /api/telegram-chat; sending stays in Telegram.
import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";

const POLL_MS = 6000;
const card = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, marginBottom: 12 };
const chip = (on) => ({ padding: "6px 12px", borderRadius: 999, border: "1px solid " + (on ? "#ff7a1a" : "var(--border)"), background: on ? "rgba(255,122,26,.15)" : "transparent", color: "inherit", fontWeight: on ? 800 : 600, fontSize: 13, cursor: "pointer" });
const COLORS = ["#ff9a4a", "#6bc4ff", "#8ee08e", "#e08ee0", "#ffd24d", "#ff8a8a", "#8ad9d0", "#b7a1ff"];
const colorOf = (n) => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
const dayKey = (iso) => new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const hhmm = (iso) => new Date(iso).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });

export default function TelegramChatPage() {
  const [chats, setChats] = useState(null);
  const [chat, setChat] = useState("");
  const [thread, setThread] = useState(null);   // null = all topics, 0 = General, n = topic
  const [threads, setThreads] = useState([]);
  const [msgs, setMsgs] = useState([]);
  const [err, setErr] = useState("");
  const [unlinked, setUnlinked] = useState(false);
  const [older, setOlder] = useState(true);
  const listRef = useRef(null);
  const stick = useRef(true);
  const maxId = useRef(0);
  const minId = useRef(0);

  const call = useCallback(async (body) => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/telegram-chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 403 && j.error === "unlinked") { setUnlinked(true); return null; }
    if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
    return j;
  }, []);

  const first = useCallback(async (c, t) => {
    try {
      setErr("");
      const j = await call({ chat: c || undefined, thread: t === null ? undefined : t });
      if (!j) return;
      setChats(j.chats); if (!c && j.chat) setChat(j.chat);
      setThreads(j.threads || []);
      setMsgs(j.messages); setOlder(j.messages.length >= 80);
      maxId.current = j.messages.length ? j.messages[j.messages.length - 1].id : 0;
      minId.current = j.messages.length ? j.messages[0].id : 0;
      stick.current = true;
    } catch (e) { setErr(e.message); }
  }, [call]);

  useEffect(() => { first(chat, thread); }, [chat, thread]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!chat) return undefined;
    const t = setInterval(async () => {
      if (document.visibilityState !== "visible" || !maxId.current) return;
      try {
        const j = await call({ chat, thread: thread === null ? undefined : thread, after: maxId.current });
        if (j && j.messages.length) { maxId.current = j.messages[j.messages.length - 1].id; setMsgs((o) => [...o, ...j.messages]); }
      } catch (e) { /* next tick */ }
    }, POLL_MS);
    return () => clearInterval(t);
  }, [chat, thread, call]);

  useEffect(() => { const el = listRef.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [msgs]);

  async function loadOlder() {
    try {
      const j = await call({ chat, thread: thread === null ? undefined : thread, before: minId.current });
      if (!j) return;
      stick.current = false;
      if (j.messages.length) { minId.current = j.messages[0].id; setMsgs((o) => [...j.messages, ...o]); }
      setOlder(j.messages.length >= 80);
    } catch (e) { setErr(e.message); }
  }

  const rows = []; let lastDay = "";
  for (const m of msgs) { const d = dayKey(m.at); if (d !== lastDay) { rows.push({ sep: d, id: "d" + d }); lastDay = d; } rows.push(m); }

  return (
    <AppShell>
      <div style={{ maxWidth: 820, margin: "0 auto", padding: "16px 14px 40px" }}>
        <h1 style={{ fontSize: 22, margin: "0 0 4px" }}>💬 Telegram chat</h1>
        <p style={{ fontSize: 12.5, color: "var(--text-faint)", margin: "0 0 12px" }}>Chỉ đọc — tin nhắn lấy từ nhóm Telegram (cập nhật mỗi vài giây, lưu 30 ngày). Muốn nhắn, hãy nhắn trực tiếp trong Telegram.</p>
        {err && <div style={{ ...card, borderColor: "#ff6b6b", color: "#ff9a9a", fontSize: 13.5 }}>{err}</div>}
        {unlinked && (
          <div style={card}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Bạn chưa liên kết Telegram với tài khoản</div>
            <div style={{ fontSize: 13.5 }}>Mở Telegram, nhắn riêng cho Friday: <code>/link email-công-ty-của-bạn</code>, nhập mã xác nhận, rồi quay lại trang này.</div>
          </div>
        )}
        {chats && chats.length === 0 && !unlinked && <div style={card}><div style={{ fontSize: 13.5 }}>Bạn chưa ở trong nhóm Telegram nào mà Friday đọc, nên chưa có gì để hiển thị.</div></div>}
        {chats && chats.length > 0 && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              {chats.map((c) => <button key={c.key} type="button" style={chip(chat === c.key)} onClick={() => { setThread(null); setChat(c.key); }}>{c.label}</button>)}
            </div>
            {threads.length > 1 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                <button type="button" style={chip(thread === null)} onClick={() => setThread(null)}>Tất cả topic</button>
                {threads.slice(0, 12).map((t) => <button key={t.id} type="button" style={chip(thread === t.id)} onClick={() => setThread(t.id)}>{t.id ? `Topic #${t.id}` : "General"} · {t.n}</button>)}
              </div>
            )}
            <div ref={listRef} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}
              style={{ ...card, height: "62vh", overflowY: "auto", padding: "10px 12px" }}>
              {older && msgs.length > 0 && <div style={{ textAlign: "center", marginBottom: 8 }}><button type="button" style={chip(false)} onClick={loadOlder}>Tải tin cũ hơn</button></div>}
              {msgs.length === 0 && <div style={{ fontSize: 13.5, color: "var(--text-faint)" }}>Chưa có tin nhắn nào.</div>}
              {rows.map((m) => m.sep
                ? <div key={m.id} style={{ textAlign: "center", fontSize: 12, color: "var(--text-faint)", margin: "10px 0 6px" }}>— {m.sep} —</div>
                : (
                  <div key={m.id} style={{ margin: "6px 0", fontSize: 14, lineHeight: 1.5 }}>
                    <span style={{ fontWeight: 800, color: colorOf(m.sender) }}>{m.sender}</span>
                    <span style={{ fontSize: 11.5, color: "var(--text-faint)", marginLeft: 8 }}>{hhmm(m.at)}{thread === null && m.thread_id ? ` · #${m.thread_id}` : ""}</span>
                    <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.text}</div>
                  </div>
                ))}
            </div>
          </>
        )}
        {!chats && !err && !unlinked && <div style={{ fontSize: 14, color: "var(--text-faint)" }}>Đang tải…</div>}
      </div>
    </AppShell>
  );
}
