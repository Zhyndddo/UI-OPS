"use client";
// Round 793 — the fork of the combined entry: "Sản phẩm mới" (/newproject flow) or "Bản phái sinh" (Lofi, Remix… of a released song).
// ForkCards = the two big cards; getCarry/setCarry = label + sender typed on the first page, carried into whichever form follows (sessionStorage, best effort).
import { L } from "./i18n";

const OR = "#E8590C", OR_DK = "#B34508";
const KEY = "vieent_entry_carry_v1";
// Round 806 — the public entry / Phái sinh pages had no page background: in a dark system theme they showed a dark page behind light cards. Always light, like /newproject.
export const LIGHT_PAGE_CSS = "html,body{background:#fafafa !important;color:#222 !important;color-scheme:light}";
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function getCarry() { try { const j = JSON.parse(sessionStorage.getItem(KEY) || "null"); return j && typeof j === "object" ? j : null; } catch { return null; } }
export function setCarry(c) { try { sessionStorage.setItem(KEY, JSON.stringify({ label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" })); } catch { /* private window: the next page just asks again */ } }
export function carryValid(c) { return !!(c && String(c.label || "").trim() && String(c.sender_name || "").trim().length >= 2 && String(c.sender_role || "").trim() && EMAIL_RE.test(String(c.contact_email || "").trim())); }

export function ForkCards({ value, onPick }) {
  const cards = [
    ["new", L("Sản phẩm mới"), L("Single / EP / Album phát hành lần đầu — khai báo bản quyền & thông tin phát hành.")],
    ["phai_sinh", L("Bản phái sinh"), L("Lofi, Remix, Speed up… của một bài hát đã phát hành (có thể gửi nhiều bản cùng lúc).")],
    // Round 868 — the old second card is now two: derivatives of ONE song, and a whole LIST of songs (chuyển net = already released on Spotify, kho nhạc = not released yet). Same wording as the merged page.
    ["batch", L("Chuyển net / kho nhạc"), L("Cả danh sách bài: đã phát hành trên Spotify (chuyển net) hoặc chưa phát hành (kho nhạc).")],
  ];
  return (
    <div role="radiogroup" aria-label={L("Bạn gửi gì?")} style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }}>
      {cards.map(([k, title, sub]) => {
        const on = value === k;
        return (
          <button key={k} type="button" role="radio" aria-checked={on} onClick={() => onPick(k)} style={{ flex: "1 1 220px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "16px 16px", borderRadius: 16, background: on ? "#fff3ea" : "#fff", border: `2px solid ${on ? OR : "#ddd"}`, boxShadow: on ? "0 2px 10px rgba(232,89,12,.18)" : "none" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: on ? OR_DK : "#222" }}>{on ? "● " : "○ "}{title}</div>
            <div style={{ fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }}>{sub}</div>
          </button>
        );
      })}
    </div>
  );
}
