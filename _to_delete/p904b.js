"use client";
import { Fragment, useRef } from "react";
import { L } from "./i18n";
import { OR, OR_DK } from "./ReleaseInfoSections";
const BASE = [
  ["ten_bai", "T\xEAn b\xE0i *", 200, "text"],
  ["artist", "Ngh\u1EC7 s\u0129 tr\xECnh b\xE0y *", 170, "text"],
  ["featuring", "Feature Artist", 140, "text"]
];
const PUBLISHED = [
  ["orig_upc", "UPC", 120, "num"],
  ["orig_isrc", "ISRC", 130, "text"],
  ["orig_link", "Link b\xE0i h\xE1t (Spotify / YouTube\u2026)", 210, "text"],
  ["orig_did", "M\xE3 DID", 110, "text"]
];
const REST = [
  ["link_audio", "Link file audio *", 220, "text"],
  ["link_artwork", "Link artwork", 190, "text"],
  ["composer", "Composer", 140, "text"],
  ["lyricist", "Lyricist", 140, "text"],
  ["producer", "Producer", 140, "text"],
  ["mixer", "Mixer", 130, "text"],
  ["genre", "Th\u1EC3 lo\u1EA1i", 120, "text"],
  ["release_date", "Ng\xE0y ph\xE1t h\xE0nh", 140, "date"],
  ["release_time", "Gi\u1EDD", 95, "time"],
  ["lyrics", "L\u1EDDi / link l\u1EDDi", 200, "text"],
  ["note", "Ghi ch\xFA", 180, "text"]
];
export const sheetColumns = (batchType) => [...BASE, ...batchType === "chuyen_net" ? PUBLISHED : [], ...REST];
export function cleanCell(k, raw) {
  let v = String(raw ?? "").replace(/\r/g, "").trim();
  if (k === "release_date") {
    const m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(v);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
  }
  if (k === "release_time") {
    const m = /^(\d{1,2})[:h.](\d{2})/.exec(v);
    return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
  }
  if (k === "orig_upc") return v.replace(/\D/g, "").slice(0, 14);
  if (k === "orig_isrc") return v.replace(/[\s-]/g, "").toUpperCase().slice(0, 14);
  return v;
}
const cellIn = { width: "100%", boxSizing: "border-box", border: "none", background: "transparent", padding: "7px 8px", font: "inherit", fontSize: 13.5, color: "inherit", outline: "none", minHeight: 34 };
const th = { position: "sticky", top: 0, zIndex: 2, background: "#f6efe7", borderBottom: "1px solid #e0d2c2", borderRight: "1px solid #eadfd2", padding: "7px 8px", fontSize: 12, fontWeight: 800, textAlign: "left", whiteSpace: "nowrap" };
const td = { borderBottom: "1px solid #eee4d8", borderRight: "1px solid #f1e8dc", padding: 0, background: "#fff" };
const miniBtn = { padding: "4px 8px", borderRadius: 7, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 12.5 };
export function BatchSheet({ tracks, batchType, get, why, onCells, onAddRows, onDelete, onDup, openRow, onToggle, renderDetail, max }) {
  const cols = sheetColumns(batchType);
  const wrap = useRef(null);
  const focusCell = (r, c) => {
    const el = wrap.current?.querySelector(`[data-r="${r}"][data-c="${c}"]`);
    if (el) {
      el.focus();
      if (el.select && el.type !== "date" && el.type !== "time") el.select();
    }
  };
  const onPaste = (e, r, c) => {
    const text = (e.clipboardData || window.clipboardData)?.getData("text") || "";
    if (!/[\t\n]/.test(text.replace(/\r?\n$/, ""))) return;
    e.preventDefault();
    const rows = text.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map((x) => x.split("	"));
    const cells = [];
    rows.forEach((cells2, dr) => cells2.forEach((raw, dc) => {
      const col = cols[c + dc];
      if (col) cells.push({ i: r + dr, k: col[0], v: cleanCell(col[0], raw) });
    }));
    onCells(cells);
  };
  const onKey = (e, r, c) => {
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      if (r + 1 >= tracks.length) {
        if (e.key === "Enter" && tracks.length < max) {
          onAddRows(1);
          setTimeout(() => focusCell(r + 1, c), 60);
        }
      } else focusCell(r + 1, c);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (r > 0) focusCell(r - 1, c);
    }
  };
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#555", margin: "0 0 8px", lineHeight: 1.5 } }, L("G\xF5 th\u1EB3ng v\xE0o t\u1EEBng \xF4, ho\u1EB7c copy nhi\u1EC1u \xF4 trong Excel / Google Sheet r\u1ED3i d\xE1n (Ctrl+V) v\xE0o \xF4 \u0111\u1EA7u ti\xEAn: d\u1EEF li\u1EC7u t\u1EF1 \u0111i\u1EC1n sang ph\u1EA3i v\xE0 xu\u1ED1ng d\u01B0\u1EDBi, t\u1EF1 th\xEAm d\xF2ng. Enter ho\u1EB7c \u2191 \u2193 \u0111\u1EC3 \u0111\u1ED5i d\xF2ng. Quy\u1EC1n & AI c\u1EE7a m\u1ED7i b\xE0i nh\u1EADp \u1EDF n\xFAt \u201CChi ti\u1EBFt\u201D.")), /* @__PURE__ */ React.createElement("div", { ref: wrap, style: { overflow: "auto", maxHeight: "68vh", border: "1px solid #e0d2c2", borderRadius: 10, background: "#fff" } }, /* @__PURE__ */ React.createElement("table", { style: { borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", width: "max-content" } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { style: { ...th, left: 0, zIndex: 3, width: 40, textAlign: "center" } }, "#"), cols.map(([k, h, w]) => /* @__PURE__ */ React.createElement("th", { key: k, style: { ...th, minWidth: w } }, L(h))), /* @__PURE__ */ React.createElement("th", { style: { ...th, minWidth: 150 } }, L("\u0110\u1EE7 ch\u01B0a")))), /* @__PURE__ */ React.createElement("tbody", null, tracks.map((t, r) => {
    const miss = why(t);
    const open = openRow === r;
    return /* @__PURE__ */ React.createElement(Fragment, { key: t._k || r }, /* @__PURE__ */ React.createElement("tr", { id: "ps-track-" + r }, /* @__PURE__ */ React.createElement("td", { style: { ...td, position: "sticky", left: 0, zIndex: 1, textAlign: "center", color: "#777", fontWeight: 700, fontSize: 12.5, background: "#faf6f0" } }, r + 1), cols.map(([k, , w, kind], c) => /* @__PURE__ */ React.createElement("td", { key: k, style: { ...td, minWidth: w } }, /* @__PURE__ */ React.createElement(
      "input",
      {
        "data-r": r,
        "data-c": c,
        type: kind === "date" ? "date" : kind === "time" ? "time" : "text",
        inputMode: kind === "num" ? "numeric" : void 0,
        value: get(t, k),
        style: cellIn,
        maxLength: k === "lyrics" ? 2e4 : 500,
        "aria-label": `${L(cols[c][1])} ${r + 1}`,
        onChange: (e) => onCells([{ i: r, k, v: cleanCell(k, e.target.value) }]),
        onPaste: (e) => onPaste(e, r, c),
        onKeyDown: (e) => onKey(e, r, c),
        onFocus: (e) => {
          e.currentTarget.parentElement.style.boxShadow = `inset 0 0 0 2px ${OR}`;
        },
        onBlur: (e) => {
          e.currentTarget.parentElement.style.boxShadow = "none";
        }
      }
    ))), /* @__PURE__ */ React.createElement("td", { style: { ...td, padding: "4px 8px", whiteSpace: "nowrap" } }, /* @__PURE__ */ React.createElement("span", { title: miss.length ? miss.join(" \xB7 ") : L("\u0110\xE3 \u0111\u1EE7 th\xF4ng tin"), style: { marginRight: 6 } }, miss.length ? "\u26A0\uFE0F" : "\u2705"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => onToggle(r), "aria-expanded": open, style: { ...miniBtn, color: OR_DK, fontWeight: 700 } }, open ? "\u25B2" : "\u25BC " + L("Chi ti\u1EBFt")), " ", /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => onDup(r), title: L("Nh\xE2n b\u1EA3n d\xF2ng n\xE0y"), style: miniBtn }, "\u29C9"), " ", tracks.length > 1 && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => onDelete(r), title: L("Xo\xE1 d\xF2ng n\xE0y"), "aria-label": L("Xo\xE1 d\xF2ng n\xE0y"), style: miniBtn }, "\u2715"))), open && /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: cols.length + 2, style: { ...td, padding: "10px 12px", background: "#fffdfb" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#777", marginBottom: 6 } }, miss.length ? `${L("C\xF2n thi\u1EBFu")}: ${miss.join(" \xB7 ")}` : L("\u0110\xE3 \u0111\u1EE7 th\xF4ng tin")), renderDetail(r))));
  })))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "8px 0 0" } }, /* @__PURE__ */ React.createElement("button", { type: "button", disabled: tracks.length >= max, onClick: () => {
    onAddRows(1);
    setTimeout(() => focusCell(tracks.length, 0), 60);
  }, style: { ...miniBtn, padding: "8px 14px", color: OR_DK, fontWeight: 800, border: `1px solid ${OR}` } }, L("+ Th\xEAm 1 d\xF2ng")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: tracks.length >= max, onClick: () => onAddRows(10), style: { ...miniBtn, padding: "8px 14px" } }, L("+ Th\xEAm 10 d\xF2ng")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#666" } }, tracks.length, " ", L("b\xE0i"), " \xB7 ", L("t\u1ED1i \u0111a"), " ", max)));
}
