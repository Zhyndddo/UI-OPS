// Round 783 — browser: call /api/team-notice without blocking the action that triggered it.
// Round 795 — a FAILED notice (not "no route configured") is no longer silent: the person who pressed the button sees a short warning, so a missed Telegram message is caught at once.
import { supabase } from "./supabaseClient";
const warn = (type, why) => { try { window.alert(`Thông báo Telegram (${type}) chưa gửi được: ${why}\nTicket / thao tác vẫn đã được lưu — hãy nhắn nhóm thủ công và báo dev nếu lặp lại.`); } catch { /* no window */ } };
export async function notifyTeam(type, payload, delayMs = 0) {
  const go = async () => {
    try {
      const { data: sd } = await supabase.auth.getSession();
      const res = await fetch("/api/team-notice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ type, ...payload }) });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) warn(type, "phiên đăng nhập đã hết hạn — hãy tải lại trang và đăng nhập lại.");
      else if (!res.ok || j.ok === false) warn(type, j.error || `HTTP ${res.status}`);
    } catch (e) { warn(type, "mất kết nối mạng (" + (e?.message || "lỗi") + ")."); }
  };
  if (delayMs) setTimeout(go, delayMs); else await go();
}
