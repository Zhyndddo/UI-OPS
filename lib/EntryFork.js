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
// Round 902 — DEMO page 0 remembers the sender on this device (localStorage), so coming back needs no typing; the forms read it through getRememberedCarry().
const LKEY = "vieent_sender_v1";
export function getRememberedCarry() { const c = getCarry(); if (c) return c; try { const j = JSON.parse(localStorage.getItem(LKEY) || "null"); return j && typeof j === "object" ? j : null; } catch { return null; } }
export function rememberCarry(c) { setCarry(c); try { localStorage.setItem(LKEY, JSON.stringify({ label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" })); } catch { /* ignore */ } }
export function forgetCarry() { try { sessionStorage.removeItem(KEY); localStorage.removeItem(LKEY); } catch { /* ignore */ } }

export function ForkCards({ value, onPick }) {
  const cards = [
    ["new", L("Sản phẩm mới"), L("Single / EP / Album phát hành lần đầu — khai báo bản quyền & thông tin phát hành.")],
    // Round 870 — one card for the three derivative-like kinds; the form itself asks "Một bài gốc + các bản phái sinh / Chuyển net / Kho nhạc"
    ["phai_sinh", L("Phái sinh · Chuyển net · Kho nhạc"), L("Lofi, Remix, Speed up… của bài đã phát hành, hoặc cả danh sách bài để chuyển net / đưa vào kho nhạc.")],
  ];
  return (
    <div role="radiogroup" aria-label={L("Bạn gửi gì?")} style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }}>
      {cards.map(([k, title, sub]) => {
        const on = value === k;
        return (
          <button key={k} type="button" role="radio" aria-checked={on} onClick={() => onPick(k)} style={{ flex: "1 1 260px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "16px 16px", borderRadius: 16, background: on ? "#fff3ea" : "#fff", border: `2px solid ${on ? OR : "#ddd"}`, boxShadow: on ? "0 2px 10px rgba(232,89,12,.18)" : "none" }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: on ? OR_DK : "#222" }}>{on ? "● " : "○ "}{title}</div>
            <div style={{ fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 }}>{sub}</div>
          </button>
        );
      })}
    </div>
  );
}
