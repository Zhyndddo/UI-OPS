// Round 783 — browser: fire-and-forget call to /api/team-notice (never blocks or breaks the action that triggered it).
import { supabase } from "./supabaseClient";
export async function notifyTeam(type, payload, delayMs = 0) {
  const go = async () => {
    try {
      const { data: sd } = await supabase.auth.getSession();
      await fetch("/api/team-notice", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ type, ...payload }) });
    } catch { /* best effort */ }
  };
  if (delayMs) setTimeout(go, delayMs); else await go();
}
