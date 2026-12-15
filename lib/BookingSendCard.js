"use client";
// Round 794 — release page → Media Booking tab: "Booking gửi Marketing". AR ticks the hạng mục of the artist's confirmed package, fills Link sound /
// Audio cut, reads the exact text, and confirms — the app then posts it to the Marketing group. Several sends per product are normal (partial bookings).
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient";

const fmt = (iso) => { try { return new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
const strip = (html) => String(html || "").replace(/<a [^>]*>(.*?)<\/a>/g, "$1").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

export default function BookingSendCard({ styles, releaseId }) {
  const [ctx, setCtx] = useState(null);
  const [err, setErr] = useState("");
  const [ticked, setTicked] = useState({});
  const [fticked, setFticked] = useState({});   // Round 828 — the artist's form lines
  const [extra, setExtra] = useState("");
  const [sound, setSound] = useState("");
  const [cut, setCut] = useState("");
  const [lyr, setLyr] = useState("");
  const [resend, setResend] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const seq = useRef(0);

  const call = useCallback(async (method, body) => {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(method === "GET" ? `/api/booking-send?release_id=${encodeURIComponent(releaseId)}` : "/api/booking-send", {
      method, headers: { Authorization: `Bearer ${data?.session?.access_token || ""}`, ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const j = await res.json().catch(() => ({}));
    return { ok: res.ok, j };
  }, [releaseId]);

  const load = useCallback(async (keepInputs) => {
    const { ok, j } = await call("GET");
    if (!ok) { setErr(j.error || "Không tải được."); return; }
    setErr(""); setCtx(j);
    if (!keepInputs) { setSound(j.last?.link_sound || ""); setCut(j.last?.audio_cut || ""); setLyr(j.lyricsDefault || ""); }
  }, [call]);
  useEffect(() => { load(false); }, [load]);

  const lineIds = Object.keys(ticked).filter((k) => ticked[k]);
  const formKeys = Object.keys(fticked).filter((k) => fticked[k]);
  // live preview of the exact message (debounced)
  useEffect(() => {
    if (!ctx) return undefined;
    const my = ++seq.current;
    const t = setTimeout(async () => {
      const { ok, j } = await call("POST", { action: "preview", release_id: releaseId, line_ids: lineIds, form_keys: formKeys, extra, link_sound: sound, audio_cut: cut, lyrics_link: lyr });
      if (ok && my === seq.current) setText(strip(j.html));
    }, 350);
    return () => clearTimeout(t);
  }, [ctx, ticked, fticked, extra, sound, cut, lyr]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send() {
    setMsg("");
    if (!window.confirm((ctx?.contractWarning ? "⚠️ " + ctx.contractWarning + "\n\n" : "") + "Xác nhận đã kiểm tra nội dung? Tin nhắn sẽ được gửi ngay vào nhóm Marketing.")) return;
    setBusy(true);
    const { ok, j } = await call("POST", { action: "send", release_id: releaseId, line_ids: lineIds, form_keys: formKeys, extra, link_sound: sound, audio_cut: cut, lyrics_link: lyr, resend });
    setBusy(false);
    if (!ok) { setMsg("⚠️ " + (j.error || "Không gửi được.")); return; }
    setMsg("✅ Đã gửi cho Marketing.");
    setTicked({}); setFticked({}); setExtra(""); setResend(false);
    load(true);
  }

  const inp = { width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--border, #444)", background: "transparent", color: "inherit", fontFamily: "inherit", fontSize: 13 };
  if (err) return <div style={{ margin: "0 0 20px", fontSize: 12, color: "var(--text-faint)" }}>Booking gửi Marketing: {err}</div>;
  if (!ctx) return null;
  const sentCount = Object.keys(ctx.sentMap || {}).length;
  return (
    <div style={{ border: "1px solid var(--border, #444)", borderRadius: 12, padding: "14px 16px", margin: "0 0 24px" }}>
      <div className={styles?.subheading} style={{ marginTop: 0 }}>Booking gửi Marketing</div>
      {!ctx.locked ? (
        <div style={{ fontSize: 13, color: "var(--text-faint)" }}>Nghệ sĩ chưa chốt gói — chưa gửi được. Khi gói đã chốt, bạn tick hạng mục, kiểm tra nội dung rồi xác nhận để gửi cho Marketing.</div>
      ) : (<>
        <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8 }}>Gói đã chốt: <b>{ctx.packageName || "—"}</b>{sentCount ? ` · đã gửi ${sentCount}/${ctx.lines.length} hạng mục` : ""}. Chỉ tick những hạng mục Marketing cần chạy lúc này.</div>
        {ctx.lines.length === 0 ? <div style={{ fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }}>Gói này không có hạng mục chi tiết — ghi hạng mục cần chạy vào ô “Hạng mục khác” bên dưới.</div> : (
          <div style={{ display: "grid", gap: 4, marginBottom: 8 }}>
            {ctx.lines.map((l) => {
              const s = ctx.sentMap[l.id];
              const dis = !!s && !resend;
              return (
                <label key={l.id} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, opacity: dis ? 0.55 : 1, cursor: dis ? "not-allowed" : "pointer" }}>
                  <input type="checkbox" disabled={dis} checked={!!ticked[l.id]} onChange={(e) => setTicked((t) => ({ ...t, [l.id]: e.target.checked }))} />
                  <span>{l.label}{s ? <span style={{ color: "var(--text-faint)" }}> — đã gửi {fmt(s.at)}{s.by ? ` (${s.by})` : ""}</span> : null}</span>
                </label>
              );
            })}
            {sentCount > 0 && <label style={{ fontSize: 12, color: "var(--text-faint)", display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={resend} onChange={(e) => setResend(e.target.checked)} /> Cho phép gửi lại hạng mục đã gửi (vd nghệ sĩ chọn lại gói)</label>}
          </div>
        )}
        {ctx.contractWarning && <div style={{ fontSize: 12.5, color: "#c33", border: "1px solid #c33", borderRadius: 8, padding: "6px 10px", marginBottom: 8 }}>⚠️ {ctx.contractWarning}</div>}
        {(ctx.formItems || []).length > 0 && (
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 4 }}>Yêu cầu của nghệ sĩ trong form (tick dòng nào gửi cùng):</div>
            <div style={{ display: "grid", gap: 4 }}>
              {ctx.formItems.map((f) => (
                <label key={f.key} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13, overflowWrap: "anywhere" }}>
                  <input type="checkbox" checked={!!fticked[f.key]} onChange={(e) => setFticked((t) => ({ ...t, [f.key]: e.target.checked }))} />
                  <span>{f.text}</span>
                </label>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", marginBottom: 8 }}>
          <label style={{ fontSize: 12 }}>Ghi chú / hạng mục khác (mỗi dòng một mục, nếu cần)<textarea style={{ ...inp, minHeight: 54, resize: "vertical" }} value={extra} onChange={(e) => setExtra(e.target.value)} /></label>
          <div style={{ display: "grid", gap: 8 }}>
            <label style={{ fontSize: 12 }}>Link sound (AR điền)<input style={inp} value={sound} onChange={(e) => setSound(e.target.value)} placeholder="https://…" /></label>
            <label style={{ fontSize: 12 }}>Audio cut (AR điền)<input style={inp} value={cut} onChange={(e) => setCut(e.target.value)} placeholder="vd 0:45 – 1:15 hoặc link" /></label>
            <label style={{ fontSize: 12 }}>Link lyrics (bỏ trống = lấy Link Share của sản phẩm)<input style={inp} value={lyr} onChange={(e) => setLyr(e.target.value)} placeholder="https://…" /></label>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 4 }}>Nội dung sẽ gửi (Link data tự lấy từ hệ thống):</div>
        <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", margin: "0 0 10px", padding: "10px 12px", borderRadius: 8, border: "1px dashed var(--border, #555)", fontSize: 13, fontFamily: "inherit" }}>{text || "…"}</pre>
        <button type="button" onClick={send} disabled={busy || (!lineIds.length && !formKeys.length && !extra.trim())} style={{ padding: "10px 16px", borderRadius: 10, border: "none", background: "var(--accent, #E8590C)", color: "#fff", fontWeight: 800, cursor: busy || (!lineIds.length && !extra.trim()) ? "not-allowed" : "pointer", opacity: busy || (!lineIds.length && !extra.trim()) ? 0.6 : 1 }}>{busy ? "Đang gửi…" : "✅ Tôi đã kiểm tra — gửi cho Marketing"}</button>
        {msg && <span style={{ marginLeft: 10, fontSize: 13 }}>{msg}</span>}
        {ctx.history.length > 0 && (
          <details style={{ marginTop: 12, fontSize: 12 }}>
            <summary style={{ cursor: "pointer", color: "var(--text-faint)" }}>Lịch sử gửi ({ctx.history.length})</summary>
            {ctx.history.map((h) => <div key={h.id} style={{ marginTop: 4 }}>{fmt(h.created_at)} · {h.sent_by_name || "—"} · {[...(h.items || []).map((x) => x.label), ...(h.extra_items ? [h.extra_items.replace(/\n+/g, "; ")] : [])].join(" · ") || "—"}</div>)}
          </details>
        )}
      </>)}
    </div>
  );
}
