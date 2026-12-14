"use client";
// Round 815 — "Gửi Telegram" next to a product's Link Share / Smartlink: OPS posts it to Telegram through Friday by hand (AR PIC tagged).
import { useState } from "react";
import { supabase } from "./supabaseClient";

const NAMES = { link_share: "Link share", smartlink: "Smartlink" };

export default function TgLinkNoticeButton({ styles, releaseId, kind, value }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const has = !!String(value || "").trim();
  async function send() {
    if (!has || busy) return;
    if (!window.confirm(`Gửi ${NAMES[kind]} này lên Telegram (qua Friday) và tag AR PIC của sản phẩm?\n\nBấm OK để gửi.`)) return;
    setBusy(true); setMsg("");
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/link-notice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data?.session?.access_token || ""}` }, body: JSON.stringify({ releaseId, kind, seen: value }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) setMsg(j.error || `Lỗi ${res.status}`);
      else setMsg(j.tagged ? "Đã gửi, đã tag AR PIC." : "Đã gửi (sản phẩm chưa có AR PIC để tag).");
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 }}>
      <button type="button" className={styles.btnSmall} onClick={send} disabled={!has || busy} title={has ? `Gửi ${NAMES[kind]} lên Telegram qua Friday, tag AR PIC` : `Chưa có ${NAMES[kind]}`}>{busy ? "Đang gửi…" : "📨 Gửi Telegram"}</button>
      {msg && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{msg}</span>}
    </span>
  );
}
