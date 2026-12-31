"use client";
// Round 904 — DEMO: "Bảng tính" layout for the Chuyển net / Kho nhạc tab of the Phái sinh form.
// One song per row, one column per field (like an Excel / Google Sheet). Type straight into a cell, or copy a block of cells in Excel / Google Sheets
// and paste it (Ctrl+V) into any cell: it fills right and down from there and adds rows as needed. Rights + AI tagging stay in the row's "Chi tiết".
// Enter / ↑ / ↓ move between rows. Everything is written through onCells(), so the parent keeps ONE place that edits the form state.
import { Fragment, useRef } from "react";
import { L } from "./i18n";
import { OR, OR_DK } from "./ReleaseInfoSections";

// key, header, width (px), kind
const BASE = [
  ["ten_bai", "Tên bài *", 200, "text"],
  ["artist", "Nghệ sĩ trình bày *", 170, "text"],
  ["featuring", "Feature Artist", 140, "text"],
];
const PUBLISHED = [
  ["orig_upc", "UPC", 120, "num"],
  ["orig_isrc", "ISRC", 130, "text"],
  ["orig_link", "Link bài hát (Spotify / YouTube…)", 210, "text"],
  ["orig_did", "Mã DID", 110, "text"],
];
const REST = [
  ["link_audio", "Link file audio *", 220, "text"],
  ["link_artwork", "Link artwork", 190, "text"],
  ["composer", "Composer", 140, "text"],
  ["lyricist", "Lyricist", 140, "text"],
  ["producer", "Producer", 140, "text"],
  ["mixer", "Mixer", 130, "text"],
  ["genre", "Thể loại", 120, "text"],
  ["release_date", "Ngày phát hành", 140, "date"],
  ["release_time", "Giờ", 95, "time"],
  ["lyrics", "Lời / link lời", 200, "text"],
  ["note", "Ghi chú", 180, "text"],
];
export const sheetColumns = (batchType) => [...BASE, ...(batchType === "chuyen_net" ? PUBLISHED : []), ...REST];

// what a pasted cell becomes: dates → yyyy-mm-dd, times → hh:mm, UPC digits only, ISRC upper-case
export function cleanCell(k, raw) {
  let v = String(raw ?? "").replace(/\r/g, "").trim();
  if (k === "release_date") {
    const m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(v);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
  }
  if (k === "release_time") { const m = /^(\d{1,2})[:h.](\d{2})/.exec(v); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : ""; }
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
  const focusCell = (r, c) => { const el = wrap.current?.querySelector(`[data-r="${r}"][data-c="${c}"]`); if (el) { el.focus(); if (el.select && el.type !== "date" && el.type !== "time") el.select(); } };

  const onPaste = (e, r, c) => {
    const text = (e.clipboardData || window.clipboardData)?.getData("text") || "";
    if (!/[\t\n]/.test(text.replace(/\r?\n$/, ""))) return;       // a single value pastes normally
    e.preventDefault();
    const rows = text.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map((x) => x.split("\t"));
    const cells = [];
    rows.forEach((cells2, dr) => cells2.forEach((raw, dc) => { const col = cols[c + dc]; if (col) cells.push({ i: r + dr, k: col[0], v: cleanCell(col[0], raw) }); }));
    onCells(cells);
  };
  const onKey = (e, r, c) => {
    if (e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); if (r + 1 >= tracks.length) { if (e.key === "Enter" && tracks.length < max) { onAddRows(1); setTimeout(() => focusCell(r + 1, c), 60); } } else focusCell(r + 1, c); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (r > 0) focusCell(r - 1, c); }
  };

  return (
    <div>
      <div style={{ fontSize: 13, color: "#555", margin: "0 0 8px", lineHeight: 1.5 }}>
        {L("Gõ thẳng vào từng ô, hoặc copy nhiều ô trong Excel / Google Sheet rồi dán (Ctrl+V) vào ô đầu tiên: dữ liệu tự điền sang phải và xuống dưới, tự thêm dòng. Enter hoặc ↑ ↓ để đổi dòng. Quyền & AI của mỗi bài nhập ở nút “Chi tiết”.")}
      </div>
      <div ref={wrap} style={{ overflow: "auto", maxHeight: "68vh", border: "1px solid #e0d2c2", borderRadius: 10, background: "#fff" }}>
        <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", width: "max-content" }}>
          <thead>
            <tr>
              <th style={{ ...th, left: 0, zIndex: 3, width: 40, textAlign: "center" }}>#</th>
              {cols.map(([k, h, w]) => <th key={k} style={{ ...th, minWidth: w }}>{L(h)}</th>)}
              <th style={{ ...th, minWidth: 150 }}>{L("Đủ chưa")}</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t, r) => {
              const miss = why(t);
              const open = openRow === r;
              return (
                <Fragment key={t._k || r}>
                  <tr id={"ps-track-" + r}>
                    <td style={{ ...td, position: "sticky", left: 0, zIndex: 1, textAlign: "center", color: "#777", fontWeight: 700, fontSize: 12.5, background: "#faf6f0" }}>{r + 1}</td>
                    {cols.map(([k, , w, kind], c) => (
                      <td key={k} style={{ ...td, minWidth: w }}>
                        <input data-r={r} data-c={c} type={kind === "date" ? "date" : kind === "time" ? "time" : "text"} inputMode={kind === "num" ? "numeric" : undefined}
                          value={get(t, k)} style={cellIn} maxLength={k === "lyrics" ? 20000 : 500} aria-label={`${L(cols[c][1])} ${r + 1}`}
                          onChange={(e) => onCells([{ i: r, k, v: cleanCell(k, e.target.value) }])}
                          onPaste={(e) => onPaste(e, r, c)} onKeyDown={(e) => onKey(e, r, c)}
                          onFocus={(e) => { e.currentTarget.parentElement.style.boxShadow = `inset 0 0 0 2px ${OR}`; }} onBlur={(e) => { e.currentTarget.parentElement.style.boxShadow = "none"; }} />
                      </td>
                    ))}
                    <td style={{ ...td, padding: "4px 8px", whiteSpace: "nowrap" }}>
                      <span title={miss.length ? miss.join(" · ") : L("Đã đủ thông tin")} style={{ marginRight: 6 }}>{miss.length ? "⚠️" : "✅"}</span>
                      <button type="button" onClick={() => onToggle(r)} aria-expanded={open} style={{ ...miniBtn, color: OR_DK, fontWeight: 700 }}>{open ? "▲" : "▼ " + L("Chi tiết")}</button>{" "}
                      <button type="button" onClick={() => onDup(r)} title={L("Nhân bản dòng này")} style={miniBtn}>⧉</button>{" "}
                      {tracks.length > 1 && <button type="button" onClick={() => onDelete(r)} title={L("Xoá dòng này")} aria-label={L("Xoá dòng này")} style={miniBtn}>✕</button>}
                    </td>
                  </tr>
                  {open && (
                    <tr><td colSpan={cols.length + 2} style={{ ...td, padding: "10px 12px", background: "#fffdfb" }}>
                      <div style={{ fontSize: 12.5, color: "#777", marginBottom: 6 }}>{miss.length ? `${L("Còn thiếu")}: ${miss.join(" · ")}` : L("Đã đủ thông tin")}</div>
                      {renderDetail(r)}
                    </td></tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "8px 0 0" }}>
        <button type="button" disabled={tracks.length >= max} onClick={() => { onAddRows(1); setTimeout(() => focusCell(tracks.length, 0), 60); }} style={{ ...miniBtn, padding: "8px 14px", color: OR_DK, fontWeight: 800, border: `1px solid ${OR}` }}>{L("+ Thêm 1 dòng")}</button>
        <button type="button" disabled={tracks.length >= max} onClick={() => onAddRows(10)} style={{ ...miniBtn, padding: "8px 14px" }}>{L("+ Thêm 10 dòng")}</button>
        <span style={{ fontSize: 13, color: "#666" }}>{tracks.length} {L("bài")} · {L("tối đa")} {max}</span>
      </div>
    </div>
  );
}
