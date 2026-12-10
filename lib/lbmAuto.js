// Round 798 — browser helper: after "Send Upload", create the LBM draft for the person who pressed it — but ONLY if they connected their own LBM account.
// Never blocks or fails Send Upload; not connected = silent; not ready / failed = one short alert so the team knows to finish it on LBM.
import { supabase } from "./supabaseClient";
export async function lbmAutoCreate(releaseId) {
  try {
    const { data: sd } = await supabase.auth.getSession();
    const res = await fetch("/api/lbm/release", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sd?.session?.access_token || ""}` }, body: JSON.stringify({ action: "create", release_id: releaseId, auto: true }) });
    const j = await res.json().catch(() => ({}));
    if (j.ok) { window.alert(`Đã tạo bản nháp trên LabelMaster.\n${(j.log || []).join("\n")}\n\nCòn lại: upload audio + ảnh bìa trên LBM rồi kiểm tra.`); return; }
    if (j.skipped === "not_ready") window.alert("Chưa tạo được trên LabelMaster (thiếu dữ liệu):\n- " + (j.reasons || []).join("\n- ") + "\n\nBổ sung rồi bấm “Tạo bản nháp trên LBM” ở tab URL.");
    else if (!j.skipped && j.error) window.alert("Không tạo được trên LabelMaster: " + j.error + (j.partial ? "\n(Sản phẩm nháp đã được tạo một phần — mở tab URL để xem.)" : ""));
  } catch { /* never block Send Upload */ }
}
