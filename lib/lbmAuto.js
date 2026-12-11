// Round 798/802 — browser helpers for "Send Upload".
//  lbmConnected()   -> true | false | null (null = could not tell): has THIS person connected their own LabelMaster account?
//  lbmAutoCreate()  -> { patch, info }: creates the LBM draft for the person who pressed Send Upload (only if connected). It never alerts and never throws,
//                      so the page can create the LBM link FIRST, send the Telegram notices, and only then show `info`.
import { supabase } from "./supabaseClient";
const authHeader = async () => { const { data: sd } = await supabase.auth.getSession(); return { Authorization: `Bearer ${sd?.session?.access_token || ""}` }; };
export async function lbmConnected() {
  try { const res = await fetch("/api/lbm", { headers: await authHeader(), cache: "no-store" }); if (!res.ok) return null; const j = await res.json().catch(() => null); return j && typeof j.connected === "boolean" ? j.connected : null; }
  catch { return null; }
}
export async function lbmAutoCreate(releaseId) {
  try {
    const res = await fetch("/api/lbm/release", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify({ action: "create", release_id: releaseId, auto: true }) });
    const j = await res.json().catch(() => ({}));
    if (j.ok) return { patch: j.release_patch || null, info: `Đã tạo bản nháp trên LabelMaster.\n${(j.log || []).join("\n")}\n\nCòn lại: upload audio + ảnh bìa trên LBM rồi kiểm tra.` };
    if (j.skipped === "not_ready") return { patch: null, info: "Chưa tạo được trên LabelMaster (thiếu dữ liệu):\n- " + (j.reasons || []).join("\n- ") + "\n\nBổ sung rồi bấm “Tạo bản nháp trên LBM” ở tab URL." };
    if (!j.skipped && j.error) return { patch: null, info: "Không tạo được trên LabelMaster: " + j.error + (j.partial ? "\n(Sản phẩm nháp đã được tạo một phần — mở tab URL để xem.)" : "") };
  } catch { /* never block Send Upload */ }
  return { patch: null, info: "" };
}
