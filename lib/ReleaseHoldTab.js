"use client";
// Round 817 — tab "Dừng sản phẩm" on the product detail page: Pending / Canceled / Reopen behind an email code. (Only mounted for canHoldRelease.)
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { holdState } from "./releaseHold.shared";
import DateInput from "./DateInput";

const LABEL = { pending: "Tạm dừng", canceled: "Hủy", reopen: "Mở lại" };
const box = { border: "1px solid rgba(255,80,80,0.55)", background: "rgba(255,80,80,0.10)", color: "#ff8a8a", borderRadius: 8, padding: "12px 14px", fontSize: 13, lineHeight: 1.55, marginBottom: 16 };

async function call(method, path, body) {
  const { data: sd } = await supabase.auth.getSession();
  const res = await fetch(path, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: body ? JSON.stringify(body) : undefined });
  return res.json().catch(() => ({ ok: false, error: "Phản hồi không hợp lệ." }));
}

export default function ReleaseHoldTab({ styles, release, profile, onApplied }) {
  const state = holdState(release);
  const [counts, setCounts] = useState(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(null);   // { op, challenge, masked }
  const [code, setCode] = useState("");
  const [newDate, setNewDate] = useState("");     // a pending song may come back with its new release date
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);           // { ok, text }

  useEffect(() => {
    let live = true;
    call("GET", `/api/release-hold?releaseId=${release.id}`).then((j) => { if (live && j.ok) setCounts({ open: j.open, hidden: j.hidden }); });
    return () => { live = false; };
  }, [release.id, state]);

  async function start(op) {
    setMsg(null);
    if (op !== "reopen" && reason.trim().length < 5) { setMsg({ ok: false, text: "Vui lòng nhập lý do (ít nhất 5 ký tự)." }); return; }
    const where = profile?.email ? `email ${profile.email}` : "email đăng nhập của bạn";
    const what = op === "reopen"
      ? "Mở lại sản phẩm: sản phẩm đếm lại ở mọi nơi và các ticket đã bị ẩn trở lại hàng đợi."
      : `${LABEL[op]} sản phẩm: rút khỏi dashboard, lịch, workstation, Friday và ẩn mọi ticket đang mở (Phái sinh, Manual claim, Media booking, Upload…).`;
    if (!window.confirm(`Xác nhận thông tin và gửi email\n\n${what}\n\nMã xác nhận 6 số sẽ được gửi tới ${where}.`)) return;
    setBusy(true);
    const j = await call("POST", "/api/release-hold", { releaseId: release.id, op, reason: reason.trim(), step: "request" });
    setBusy(false);
    if (!j.ok) { setMsg({ ok: false, text: j.error || "Không gửi được mã." }); return; }
    setPending({ op, challenge: j.challenge, masked: j.masked }); setCode("");
    setMsg({ ok: true, text: `Đã gửi mã tới ${j.masked}. Mã có hiệu lực 10 phút.` });
  }
  async function confirm() {
    if (!pending) return;
    setBusy(true); setMsg(null);
    const j = await call("POST", "/api/release-hold", { releaseId: release.id, op: pending.op, reason: reason.trim(), step: "confirm", challenge: pending.challenge, code: code.trim(), newDate: pending.op === "reopen" ? newDate : "" });
    setBusy(false);
    if (!j.ok) { setMsg({ ok: false, text: j.error || "Không xác nhận được." }); return; }
    setPending(null); setCode(""); setReason(""); setNewDate("");
    onApplied(j.patch);
    setMsg({ ok: true, text: `${LABEL[pending.op]} xong. ${j.moved ? `${j.moved} ticket ${pending.op === "reopen" ? "trở lại hàng đợi" : "đã được ẩn khỏi hàng đợi"}. ` : ""}${j.notified ? "Đã báo nhóm OPS upload." : "Chưa gửi được thông báo Telegram" + (j.notice_error ? ` (${j.notice_error})` : " (chưa cấu hình nhóm)") + "."}${j.warning ? " ⚠ " + j.warning : ""}` });
  }

  const btn = (op, color) => (
    <button type="button" disabled={busy || !!pending} onClick={() => start(op)}
      style={{ padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: busy || pending ? "not-allowed" : "pointer", border: `1px solid ${color}`, background: op === "reopen" ? "rgba(60,180,100,0.15)" : "rgba(255,80,80,0.12)", color, opacity: busy || pending ? 0.5 : 1 }}>
      {op === "pending" ? "⏸ Tạm dừng (Pending)" : op === "canceled" ? "🛑 Hủy (Canceled)" : "▶ Mở lại (Reopen)"}
    </button>
  );
  const ok = (op) => (op === "pending" ? state === null : op === "canceled" ? state !== "canceled" : state !== null);

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={box}>
        <b>⚠ Cảnh báo — chức năng này dừng hẳn sản phẩm.</b><br />
        Sản phẩm bị rút khỏi dashboard, lịch, các workstation và Friday, và <b>mọi ticket đang mở của sản phẩm sẽ bị ẩn khỏi hàng đợi</b> (Phái sinh, Manual claim, Media booking, Upload…). Trạng thái của ticket giữ nguyên, <b>Mở lại</b> sẽ đưa đúng các ticket đó trở lại. Mã xác nhận được gửi tới email đăng nhập của bạn và nhóm OPS upload sẽ được thông báo.
      </div>

      <div style={{ marginBottom: 14, fontSize: 13 }}>
        Trạng thái hiện tại:{" "}
        {state === null ? <b style={{ color: "#4cc38a" }}>Đang hoạt động</b>
          : <b style={{ color: "#ff8a8a" }}>{state === "pending" ? "TẠM DỪNG (Pending)" : "ĐÃ HỦY (Canceled)"}</b>}
        {state !== null && release.cancel_reason ? <span style={{ color: "var(--text-faint)" }}> · {release.cancel_reason}</span> : null}
        {state !== null && release.hold_prev_promotion_package ? <div style={{ color: "var(--text-faint)", fontSize: 12, marginTop: 4 }}>Promotion Package trước khi dừng: <b style={{ color: "var(--text)" }}>{release.hold_prev_promotion_package}</b> (ô đang ghi {release.promotion_package_url || "—"}; sẽ được trả lại khi mở lại)</div> : null}
        {counts && (state === null
          ? <div style={{ color: "var(--text-faint)", fontSize: 12, marginTop: 4 }}>{counts.open == null ? "" : `${counts.open} ticket đang mở của sản phẩm sẽ bị ẩn nếu dừng.`}</div>
          : <div style={{ color: "var(--text-faint)", fontSize: 12, marginTop: 4 }}>{counts.hidden == null ? "" : `${counts.hidden} ticket đang bị ẩn bởi lần dừng này, sẽ trở lại khi mở lại.`}</div>)}
      </div>

      {!pending ? (
        <>
          <label style={{ display: "block", fontSize: 12, color: "var(--text-faint)", marginBottom: 4 }}>Lý do {state !== null ? "(không bắt buộc khi mở lại)" : "(bắt buộc, sẽ gửi cho nhóm OPS)"}</label>
          <textarea className={styles.input} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: nghệ sĩ muốn dời phát hành sau Tết, chờ xác nhận của label…" style={{ width: "100%", boxSizing: "border-box", marginBottom: 12 }} />
          {state === "pending" && (
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, color: "var(--text-faint)", marginBottom: 4 }}>Ngày phát hành mới khi mở lại (không bắt buộc — để trống thì giữ ngày cũ)</label>
              <DateInput className={styles.input} value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {ok("pending") && btn("pending", "#ff6b6b")}
            {ok("canceled") && btn("canceled", "#ff6b6b")}
            {ok("reopen") && state !== null && btn("reopen", "#4cc38a")}
          </div>
        </>
      ) : (
        <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
          <div style={{ fontSize: 13, marginBottom: 8 }}>Nhập mã 6 số vừa gửi tới <b>{pending.masked}</b> để xác nhận <b>{LABEL[pending.op]}</b>.</div>
          <input className={styles.input} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" style={{ width: 140, letterSpacing: 4, fontSize: 18, textAlign: "center" }} />
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button type="button" disabled={busy || code.length !== 6} onClick={confirm} style={{ padding: "8px 16px", borderRadius: 8, fontWeight: 600, border: "1px solid #ff6b6b", background: "rgba(255,80,80,0.15)", color: "#ff8a8a", cursor: busy || code.length !== 6 ? "not-allowed" : "pointer", opacity: busy || code.length !== 6 ? 0.5 : 1 }}>{busy ? "Đang xử lý…" : `Xác nhận ${LABEL[pending.op].toLowerCase()}`}</button>
            <button type="button" disabled={busy} onClick={() => { setPending(null); setCode(""); setMsg(null); }} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid var(--border)", background: "none", color: "inherit", cursor: "pointer" }}>Hủy bỏ</button>
            <button type="button" disabled={busy} onClick={() => start(pending.op)} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid var(--border)", background: "none", color: "inherit", cursor: "pointer" }}>Gửi lại mã</button>
          </div>
        </div>
      )}
      {msg && <div style={{ marginTop: 12, fontSize: 13, color: msg.ok ? "#4cc38a" : "#ff8a8a" }}>{msg.text}</div>}
    </div>
  );
}
