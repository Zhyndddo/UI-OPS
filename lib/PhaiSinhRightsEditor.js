"use client";
// Round 761 — the "Tác quyền" editor of the public Phái sinh form (same fields and wording as the /newproject rights block).
// Used twice: once for the whole form (section 4) and, collapsed, inside a version when its rights differ.
import DateInput from "./DateInput";
import { RIGHTS, rsub } from "./rightsForm";
import { LinkChips } from "./Linkify";
import { FileSlot, InfoTip, inp, hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { useState } from "react";
import { rightsUsed, rightsSummary } from "./phaiSinhRights";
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

// mode: "full" = all three rights + proof + platforms + term; "licensed" = proof + platforms + term (all 3 rights are licensed);
//       "term" = just the term (all 3 rights are owned); the choice of owned / licensed per right is made by the presets in VersionRights
export function RightsEditor({ r, setR, inboxKey = "", withImage = false, mode = "full" }) {
  const set = (patch) => setR({ ...r, ...patch });
  const tog = (grp, key, on) => { const other = grp === "owned" ? "licensed" : "owned"; setR({ ...r, [grp]: { ...(r[grp] || {}), [key]: on }, [other]: on ? { ...(r[other] || {}), [key]: false } : (r[other] || {}) }); };
  const anyLic = RIGHTS.some((x) => r.licensed?.[x.key]);
  const full = mode === "full";
  return (
    <div>
      {full && (<>
        <div style={{ ...h, marginTop: 0 }}>{L("Các quyền tôi sở hữu:")}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {RIGHTS.map((x) => <Check key={x.key} on={!!r.owned?.[x.key]} onChange={(on) => tog("owned", x.key, on)} label={x.vi} sub={rsub(x)} />)}
        </div>
        <div style={h}>{L("Các quyền được cấp phép sử dụng bởi chủ sở hữu quyền:")}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {RIGHTS.map((x) => <Check key={x.key} on={!!r.licensed?.[x.key]} onChange={(on) => tog("licensed", x.key, on)} label={x.vi} sub={rsub(x)} />)}
        </div>
      </>)}
      {anyLic && mode !== "term" && (
        <div>
          <label style={{ ...h, marginTop: full ? 12 : 0 }}>{L("Link minh chứng từ chủ sở hữu (nếu có):")}</label>
          <textarea style={{ ...inp, minHeight: 56 }} value={r.proof || ""} maxLength={600} onChange={(e) => set({ proof: e.target.value })} />
          <LinkChips text={r.proof} />
          {withImage && inboxKey && <div style={{ marginTop: 8 }}><FileSlot inboxKey={inboxKey} field="proof.image" label={L("Hoặc tải lên ảnh chụp minh chứng (nếu có)")} hint={L("ảnh chụp tin nhắn / email / hợp đồng")} value={r.proof_image || ""} onChange={(v) => set({ proof_image: String(v || "").slice(0, 500) })} /></div>}
        </div>
      )}
      {anyLic && mode !== "term" && (<>
        <div style={h}>{L("Nền tảng được cấp phép:")}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Check fit on={r.platforms === "all"} onChange={(on) => set({ platforms: on ? "all" : "" })} label={L("Tất cả các nền tảng")} />
          <Check fit on={r.platforms === "some"} onChange={(on) => set({ platforms: on ? "some" : "" })} label={L("Một số nền tảng theo thỏa thuận")} />
        </div>
        {r.platforms === "some" && <input style={{ ...inp, marginTop: 8 }} placeholder={L("Nền tảng nào? (ví dụ: Spotify, Zing MP3)")} value={r.platforms_note || ""} maxLength={300} onChange={(e) => set({ platforms_note: e.target.value })} />}
      </>)}
      <div style={h}>{L("Thời hạn đăng tải bản ghi:")}<InfoTip text={L("Thời gian nghệ sĩ sở hữu hoặc được cấp phép sử dụng bản ghi. Thời hạn VIEENT phát hành vẫn theo hợp đồng đã ký.")} /></div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Check fit on={r.term === "perpetual"} onChange={(on) => set({ term: on ? "perpetual" : "" })} label={L("Vĩnh viễn")} />
        <Check fit on={r.term === "limited"} onChange={(on) => set({ term: on ? "limited" : "" })} label={L("Có thời hạn")} />
      </div>
      {r.term === "limited" && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
          {[["term_from", L("Từ ngày")], ["term_to", L("Đến ngày")]].map(([k, lab]) => (
            <label key={k} style={{ flex: "1 1 160px", fontSize: 13, fontWeight: 700 }}>{lab}:
              <DateInput value={r[k] || ""} min={k === "term_to" ? r.term_from || undefined : undefined} onChange={(e) => set({ [k]: e.target.value })} style={dateS} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

const ALL = (v) => ({ master: v, performing: v, publishing: v });
const kindOf = (r) => {
  if (!rightsUsed(r)) return "";
  const o = RIGHTS.every((x) => r.owned?.[x.key]) && !RIGHTS.some((x) => r.licensed?.[x.key]);
  const l = RIGHTS.every((x) => r.licensed?.[x.key]) && !RIGHTS.some((x) => r.owned?.[x.key]);
  return o ? "owned" : l ? "licensed" : "custom";
};
const chipS = (on) => ({ padding: "9px 12px", borderRadius: 10, border: `1px solid ${on ? OR : "#ddd"}`, background: on ? "rgba(242,106,15,.10)" : "#fff", color: on ? OR_DK : "#333", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" });
const miniS = { padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", color: "#444", fontWeight: 600, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" };

// Round 762 — every version has its OWN rights row: one-click presets, or the full 3-right form for mixed cases
export function VersionRights({ t, upd, inboxKey = "", hasPrev = false, onCopyPrev, onApplyAll, anyOther = false }) {
  const kind = kindOf(t.rights);
  const [custom, setCustom] = useState(false);
  const mode = custom || kind === "custom" ? "custom" : kind;
  const pick = (k) => {
    if (k === "custom") { setCustom(true); return; }
    setCustom(false);
    const base = { ...t.rights, owned: ALL(k === "owned"), licensed: ALL(k === "licensed") };
    upd({ rights: k === "owned" ? { ...base, term: base.term || "perpetual" } : base });
  };
  const sum = rightsUsed(t.rights) ? rightsSummary(t.rights) : null;
  return (
    <div id="ps-version-rights" style={{ border: `1px solid ${rightsUsed(t.rights) ? OR : "#e7d3c2"}`, borderRadius: 12, padding: "10px 12px", margin: "10px 0", background: "#fff" }}>
      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 6 }}>{L("Tác quyền của bản này *")}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" style={chipS(mode === "owned")} onClick={() => pick("owned")}>{L("Sở hữu cả 3 quyền")}</button>
        <button type="button" style={chipS(mode === "licensed")} onClick={() => pick("licensed")}>{L("Được cấp phép cả 3 quyền")}</button>
        <button type="button" style={chipS(mode === "custom")} onClick={() => pick("custom")}>{L("Tuỳ chỉnh từng quyền")}</button>
        {hasPrev && <button type="button" style={miniS} onClick={onCopyPrev}>{L("⧉ Giống bản trước")}</button>}
        {anyOther && rightsUsed(t.rights) && <button type="button" style={miniS} onClick={onApplyAll}>{L("⧉ Áp dụng cho tất cả các bản")}</button>}
      </div>
      {sum && <div style={{ ...hintS, marginTop: 6 }}>✓ {L("Sở hữu")}: {sum.owned || "—"} · {L("Được cấp phép")}: {sum.licensed || "—"}{sum.platforms ? ` · ${L("Nền tảng")}: ${sum.platforms}` : ""} · {L("Thời hạn")}: {sum.term || "—"}</div>}
      {mode && (
        <div style={{ background: "#fdf1e8", border: "1px solid #f5d9c3", borderRadius: 12, padding: 10, marginTop: 8 }}>
          <RightsEditor r={t.rights} setR={(r) => upd({ rights: r })} inboxKey={inboxKey} withImage={mode !== "owned"} mode={mode === "custom" ? "full" : mode === "licensed" ? "licensed" : "term"} />
          {mode === "custom" && (<>
            <label style={h}>{L("Ghi chú thêm cho bản này:")}</label>
            <textarea style={{ ...inp, minHeight: 50 }} value={t.rights_note || ""} maxLength={600} placeholder={L("vd: beat mua của producer X, chỉ được cấp phép đến 12/2027")} onChange={(e) => upd({ rights_note: e.target.value })} />
          </>)}
        </div>
      )}
    </div>
  );
}
