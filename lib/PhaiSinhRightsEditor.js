"use client";
// Round 761 — the "Tác quyền" editor of the public Phái sinh form (same fields and wording as the /newproject rights block).
// Used twice: once for the whole form (section 4) and, collapsed, inside a version when its rights differ.
import { RIGHTS, rsub } from "./rightsForm";
import { LinkChips } from "./Linkify";
import { FileSlot, inp, hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { rightsUsed } from "./phaiSinhRights";
import { L } from "./i18n";

const box = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "11px 16px 11px 12px", background: "#fff", border: `1px solid ${on ? OR : "#f5d9c3"}`, borderRadius: 12, cursor: "pointer", flex: "1 1 200px", minWidth: 0, maxWidth: "100%", boxSizing: "border-box", fontWeight: 700, fontSize: 14.5 });
function Check({ on, onChange, label, sub, fit }) {
  return (
    <label style={fit ? { ...box(on), flex: "1 1 max-content" } : box(on)}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} style={{ width: 20, height: 20, accentColor: OR, flexShrink: 0 }} />
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{label}{sub && <span style={{ display: "block", fontWeight: 400, fontSize: 13, color: "#666" }}>{sub}</span>}</span>
    </label>
  );
}
const h = { fontWeight: 700, margin: "12px 0 8px", fontSize: 14, display: "block" };
const dateS = { width: "100%", boxSizing: "border-box", marginTop: 4, padding: "9px 10px", fontSize: 15, border: "1px solid #ddd", borderRadius: 10, fontFamily: "inherit", background: "#fff" };

export function RightsEditor({ r, setR, inboxKey = "", withImage = false }) {
  const set = (patch) => setR({ ...r, ...patch });
  const tog = (grp, key, on) => { const other = grp === "owned" ? "licensed" : "owned"; setR({ ...r, [grp]: { ...(r[grp] || {}), [key]: on }, [other]: on ? { ...(r[other] || {}), [key]: false } : (r[other] || {}) }); };
  const anyLic = RIGHTS.some((x) => r.licensed?.[x.key]);
  return (
    <div>
      <div style={{ ...h, marginTop: 0 }}>{L("Các quyền tôi sở hữu:")}</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {RIGHTS.map((x) => <Check key={x.key} on={!!r.owned?.[x.key]} onChange={(on) => tog("owned", x.key, on)} label={x.vi} sub={rsub(x)} />)}
      </div>
      <div style={h}>{L("Các quyền được cấp phép sử dụng bởi chủ sở hữu quyền:")}</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {RIGHTS.map((x) => <Check key={x.key} on={!!r.licensed?.[x.key]} onChange={(on) => tog("licensed", x.key, on)} label={x.vi} sub={rsub(x)} />)}
      </div>
      {anyLic && (
        <div>
          <label style={h}>{L("Link minh chứng từ chủ sở hữu (nếu có):")}</label>
          <textarea style={{ ...inp, minHeight: 56 }} value={r.proof || ""} maxLength={600} onChange={(e) => set({ proof: e.target.value })} />
          <LinkChips text={r.proof} />
          {withImage && inboxKey && <div style={{ marginTop: 8 }}><FileSlot inboxKey={inboxKey} field="proof.image" label={L("Hoặc tải lên ảnh chụp minh chứng (nếu có)")} hint={L("ảnh chụp tin nhắn / email / hợp đồng")} value={r.proof_image || ""} onChange={(v) => set({ proof_image: String(v || "").slice(0, 500) })} /></div>}
        </div>
      )}
      <div id="e-ps-platforms" style={h}>{L("Nền tảng được cấp phép:")}</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Check fit on={r.platforms === "all"} onChange={(on) => set({ platforms: on ? "all" : "" })} label={L("Tất cả các nền tảng")} />
        <Check fit on={r.platforms === "some"} onChange={(on) => set({ platforms: on ? "some" : "" })} label={L("Một số nền tảng theo thỏa thuận")} />
      </div>
      {r.platforms === "some" && <input style={{ ...inp, marginTop: 8 }} placeholder={L("Nền tảng nào? (ví dụ: Spotify, Zing MP3)")} value={r.platforms_note || ""} maxLength={300} onChange={(e) => set({ platforms_note: e.target.value })} />}
      <div style={h}>{L("Thời hạn đăng tải bản ghi:")}</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Check fit on={r.term === "perpetual"} onChange={(on) => set({ term: on ? "perpetual" : "" })} label={L("Vĩnh viễn")} />
        <Check fit on={r.term === "limited"} onChange={(on) => set({ term: on ? "limited" : "" })} label={L("Có thời hạn")} />
      </div>
      {r.term === "limited" && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
          {[["term_from", L("Từ ngày")], ["term_to", L("Đến ngày")]].map(([k, lab]) => (
            <label key={k} style={{ flex: "1 1 160px", fontSize: 13, fontWeight: 700 }}>{lab}:
              <input type="date" value={r[k] || ""} min={k === "term_to" ? r.term_from || undefined : undefined} onChange={(e) => set({ [k]: e.target.value })} style={dateS} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// inside one version: collapsed, "same as section 4" unless something is filled in
export function VersionRights({ t, upd }) {
  const used = rightsUsed(t.rights) || !!t.rights_note;
  return (
    <details style={{ border: `1px solid ${used ? OR : "#ececec"}`, borderRadius: 12, padding: "8px 10px", margin: "8px 0", background: "#fff" }}>
      <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 14 }}>
        {L("Tác quyền riêng cho bản này")} <span style={{ fontWeight: 600, fontSize: 12.5, color: used ? OR_DK : "#777" }}>{used ? L("● đã ghi riêng") : L("giống mục 4")}</span>
      </summary>
      <div style={{ background: "#fdf1e8", border: "1px solid #f5d9c3", borderRadius: 12, padding: 10, marginTop: 8 }}>
        <div style={{ ...hintS, marginBottom: 6 }}>{L("Chỉ điền nếu quyền của bản này khác phần chung ở mục 4. Đã điền thì phải đủ 3 quyền, nền tảng và thời hạn.")}</div>
        <RightsEditor r={t.rights} setR={(r) => upd({ rights: r })} />
        <label style={h}>{L("Ghi chú thêm cho bản này:")}</label>
        <textarea style={{ ...inp, minHeight: 50 }} value={t.rights_note || ""} maxLength={600} placeholder={L("vd: beat mua của producer X, chỉ được cấp phép đến 12/2027")} onChange={(e) => upd({ rights_note: e.target.value })} />
      </div>
    </details>
  );
}
