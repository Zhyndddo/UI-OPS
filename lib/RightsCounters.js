"use client";
// Round 810 — counters for "Xác nhận bản quyền và Thông tin phát hành": how many are still to do, how many are rejected and waiting, how many are archived.
//   useRightsCounts()      -> [counts, reload]  counts = { rights: {pending, rejected, archived}, info: {...} } (null until loaded / not allowed)
//   <RightsCounterChips /> two small links for the dashboard
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabaseClient";

export function useRightsCounts() {
  const [counts, setCounts] = useState(null);
  const reload = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/rights-declaration/admin?counts=1", { headers: { Authorization: `Bearer ${data?.session?.access_token || ""}` } });
      const j = await res.json().catch(() => ({}));
      setCounts(res.ok && j.rights ? j : null);
    } catch (e) { setCounts(null); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return [counts, reload];
}

// Round 819 — bigger chips; a chip with anything waiting to be checked (pending > 0) pulses so nobody misses it. No motion if the OS asks for reduced motion.
const chip = { display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 18px", borderRadius: 999, border: "1px solid var(--border)", fontSize: 14, fontWeight: 600, textDecoration: "none", color: "inherit", whiteSpace: "nowrap" };
const num = (n, hot) => <b style={{ color: hot && n > 0 ? "#ff7a1a" : "inherit", fontSize: 17 }}>{n}</b>;
const BLINK_CSS = "@keyframes rcPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,122,26,.0);border-color:rgba(255,122,26,.55);background:rgba(255,122,26,.08)}50%{box-shadow:0 0 0 6px rgba(255,122,26,.28);border-color:#ff7a1a;background:rgba(255,122,26,.22)}}@media (prefers-reduced-motion:reduce){.rc-blink{animation:none!important;border-color:#ff7a1a!important}}";

export function RightsCounterChips() {
  const [c] = useRightsCounts();
  if (!c) return null;
  const item = (label, v, base, pendingTab) => (
    <span className={v.pending > 0 ? "rc-blink" : undefined} style={v.pending > 0 ? { ...chip, border: "2px solid #ff7a1a", animation: "rcPulse 1.4s ease-in-out infinite" } : chip} title={`${label}: chưa xử lý ${v.pending} · đã reject, chưa có phản hồi ${v.rejected} · lưu trữ (reject, 30 ngày không thao tác) ${v.archived}`}>
      <Link href={`${base}tab=${pendingTab}`} style={{ color: "inherit", textDecoration: "none" }}>{label}: chờ {num(v.pending, true)}</Link>
      <span style={{ opacity: 0.4 }}>·</span>
      <Link href={`${base}tab=rejected`} style={{ color: "inherit", textDecoration: "none" }}>reject {num(v.rejected, true)}</Link>
    </span>
  );
  return (
    <span style={{ display: "inline-flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      <style>{BLINK_CSS}</style>
      {c.merged ? item("Sản phẩm mới", c.merged, "/tickets/khai-bao-ban-quyen?", "pending") : <>
        {item("Bản quyền", c.rights, "/tickets/khai-bao-ban-quyen?", "pending")}
        {item("Thông tin phát hành", c.info, "/tickets/khai-bao-ban-quyen?view=info&", "submitted")}
      </>}
      {c.phaiSinh && item("Phái sinh", c.phaiSinh, "/tickets/khai-bao-ban-quyen?view=phaisinh&", "new")}
      {c.requests && (
        <span className={c.requests.pending > 0 ? "rc-blink" : undefined} style={c.requests.pending > 0 ? { ...chip, border: "2px solid #ff7a1a", animation: "rcPulse 1.4s ease-in-out infinite" } : chip} title={`Yêu cầu từ đối tác (/newrequest): chờ ${c.requests.pending}`}>
          <Link href="/tickets/yeu-cau-doi-tac" style={{ color: "inherit", textDecoration: "none" }}>Yêu cầu đối tác: chờ {num(c.requests.pending, true)}</Link>
        </span>
      )}
    </span>
  );
}
