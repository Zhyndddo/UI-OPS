"use client";
import { L } from "./i18n";
const OR = "#E8590C", OR_DK = "#B34508";
const KEY = "vieent_entry_carry_v1";
export const LIGHT_PAGE_CSS = "html,body{background:#fafafa !important;color:#222 !important;color-scheme:light}";
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function getCarry() {
  try {
    const j = JSON.parse(sessionStorage.getItem(KEY) || "null");
    return j && typeof j === "object" ? j : null;
  } catch {
    return null;
  }
}
export function setCarry(c) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ label: c.label || "", sender_name: c.sender_name || "", sender_role: c.sender_role || "", contact_email: c.contact_email || "" }));
  } catch {
  }
}
export function carryValid(c) {
  return !!(c && String(c.label || "").trim() && String(c.sender_name || "").trim().length >= 2 && String(c.sender_role || "").trim() && EMAIL_RE.test(String(c.contact_email || "").trim()));
}
export function ForkCards({ value, onPick }) {
  const cards = [
    ["new", L("S\u1EA3n ph\u1EA9m m\u1EDBi"), L("Single / EP / Album ph\xE1t h\xE0nh l\u1EA7n \u0111\u1EA7u \u2014 khai b\xE1o b\u1EA3n quy\u1EC1n & th\xF4ng tin ph\xE1t h\xE0nh.")],
    ["phai_sinh", L("B\u1EA3n ph\xE1i sinh"), L("Lofi, Remix, Speed up\u2026 c\u1EE7a m\u1ED9t b\xE0i h\xE1t \u0111\xE3 ph\xE1t h\xE0nh (c\xF3 th\u1EC3 g\u1EEDi nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc).")],
    // Round 868 — the old second card is now two: derivatives of ONE song, and a whole LIST of songs (chuyển net = already released on Spotify, kho nhạc = not released yet). Same wording as the merged page.
    ["batch", L("Chuy\u1EC3n net / kho nh\u1EA1c"), L("C\u1EA3 danh s\xE1ch b\xE0i: \u0111\xE3 ph\xE1t h\xE0nh tr\xEAn Spotify (chuy\u1EC3n net) ho\u1EB7c ch\u01B0a ph\xE1t h\xE0nh (kho nh\u1EA1c).")]
  ];
  return /* @__PURE__ */ React.createElement("div", { role: "radiogroup", "aria-label": L("B\u1EA1n g\u1EEDi g\xEC?"), style: { display: "flex", gap: 10, flexWrap: "wrap", margin: "0 0 14px" } }, cards.map(([k, title, sub]) => {
    const on = value === k;
    return /* @__PURE__ */ React.createElement("button", { key: k, type: "button", role: "radio", "aria-checked": on, onClick: () => onPick(k), style: { flex: "1 1 220px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "16px 16px", borderRadius: 16, background: on ? "#fff3ea" : "#fff", border: `2px solid ${on ? OR : "#ddd"}`, boxShadow: on ? "0 2px 10px rgba(232,89,12,.18)" : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800, color: on ? OR_DK : "#222" } }, on ? "\u25CF " : "\u25CB ", title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: "#555", marginTop: 4, lineHeight: 1.45 } }, sub));
  }));
}
