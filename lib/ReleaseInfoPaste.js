"use client";
// Round 792 — /newproject: paste the partner's text ("1. Tên bài hát: …  2. Thể loại: …") and prefill the form.
// Same reader as /newphaisinh (lib/pasteTemplate.js). Only fills what was found; nothing is submitted.
import { useMemo, useState } from "react";
import { norm, keysOf, isNumberedTemplate, splitNumbered, tokenize, parseRelease, firstLink, lyricsOrWriter, HEADING } from "./pasteTemplate";
import { previewSeconds } from "./releaseInfoForm";
import { L } from "./i18n";

const OR = "#E8590C", OR_DK = "#B34508";
const splitPlain = (text) => String(text || "").replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.split("\n"));

// -> { patch, items:[[label,value]], warnings, unknown:[label], blocks }
export function parseInfoPaste(text, now = new Date()) {
  const numbered = isNumberedTemplate(text);
  const blocks = (numbered ? splitNumbered(text) : splitPlain(text)).filter((b) => b.some((l) => l.trim()));
  const warnings = [], items = [], unknown = [];
  const patch = { files: {}, promo: {} };
  const notes = [];
  if (!blocks.length) return { patch, items, warnings, unknown, blocks: 0 };
  if (blocks.length > 1) warnings.push(L("Có nhiều hơn một sản phẩm trong văn bản — chỉ đọc sản phẩm đầu tiên (mỗi lần gửi một sản phẩm)."));
  const tk = tokenize(blocks[0], { numbered });
  let curKey = "";
  const K2P = { title: "song_title", artist: "performer" };
  const add = (label, v) => items.push([label, v, curKey]);
  const loose = tk.loose.filter((x) => !HEADING.test(x));
  const hasTitle = tk.entries.some((e) => (keysOf(e.label) || []).includes("title"));
  if (!hasTitle && loose.length) { curKey = "song_title"; patch.song_title = loose[0]; add(L("Tên sản phẩm"), loose[0]); }
  for (const en of tk.entries) {
    const keys = keysOf(en.label);
    const val = en.val;
    if (!val && !en.extra.length) continue;   // empty answers are skipped
    if (!keys) { unknown.push(en.label); continue; }
    for (const k of keys) {
      curKey = K2P[k] || k;
      if (k === "title") { patch.song_title = val; add(L("Tên sản phẩm"), val); }
      else if (k === "artist") { patch.performer = val; add(L("Nghệ sĩ trình bày"), val); }
      else if (k === "featuring") { patch.featuring = val; add(L("Nghệ sĩ hợp tác"), val); }
      else if (k === "composer") { patch.composer = val; add(L("Sáng tác"), val); }
      else if (k === "producer") { patch.producer = val; add(L("Nhà sản xuất"), val); }
      else if (k === "mixer") { patch.mixer = val; add(L("Mixer"), val); }
      else if (k === "lyricist") { patch.lyricist = val; add(L("Người viết lời"), val); }
      else if (k === "lyrics") {
        const lw = lyricsOrWriter(en);
        if (lw.kind === "writer") { patch.lyricist = lw.text; add(L("Người viết lời"), lw.text); }
        else if (lw.kind === "lyrics") { patch.lyrics = lw.text; add(L("Lời bài hát"), lw.text.split("\n").slice(0, 2).join(" / ") + (lw.text.includes("\n") ? " …" : "")); }
      } else if (k === "genre") {
        const g = val.split(/\s*(?:,|;|\/|&)\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 2);
        if (g.length) { patch.genres = g; add(L("Thể loại"), g.join(", ")); }
      } else if (k === "release") {
        const r = parseRelease(val, now);
        if (!r.ok) warnings.push(`${L("Không đọc được ngày giờ phát hành")}: "${val}"`);
        if (r.date) patch.release_date = r.date;
        if (r.time) patch.release_time = r.time;
        if (r.ok) add(L("Ngày giờ phát hành"), [r.date && r.date.split("-").reverse().join("/"), r.time].filter(Boolean).join(" "));
      } else if (k === "note_start") { patch.preview_time = previewSeconds(val); add(L("Preview Time"), patch.preview_time); }
      else if (k === "note_part2") { patch.preview_extra = [previewSeconds(val)]; add(L("Preview 2"), patch.preview_extra[0]); }
      else if (k === "note_demo") {
        const r = parseRelease(val, now);
        if (r.date) { patch.tiktok_demo_date = r.date; add(L("Ngày phát hành demo TikTok"), r.date.split("-").reverse().join("/")); } else warnings.push(`${L("Không đọc được ngày demo TikTok")}: "${val}"`);
      } else if (k === "link_audio" || k === "link_artwork" || k === "note_mv" || k === "note_design") {
        const fld = { link_audio: ["files", "audio", "File audio"], link_artwork: ["files", "artwork", "File hình"], note_mv: ["files", "mv", "File MV"], note_design: ["promo", "design_file", "File hình thiết kế"] }[k];
        const u = firstLink(val);
        if (u) { patch[fld[0]][fld[1]] = u; add(fld[2], u); }
        else { notes.push(`${fld[2]}: ${val}`); add(fld[2], `${val} (${L("chưa có link — ghi vào Ghi chú")})`); }
      } else if (k === "note") { notes.push(val); }
      // version / album / unlisted keys do not exist on this form
    }
  }
  if (notes.length) patch.noteAdd = notes.join(" · ");
  return { patch, items, warnings, unknown: [...new Set(unknown)], blocks: blocks.length };
}

export const META_KEYS = ["song_title", "composer", "performer", "producer", "mixer"];
export function applyInfoPaste(o, patch, only) {
  const next = { ...o };
  for (const [k, v] of Object.entries(patch)) {
    if (only && !only.includes(k)) continue;
    if (k === "files" || k === "promo") { if (Object.keys(v).length) next[k] = { ...(o[k] || {}), ...v }; }
    else if (k === "genres") next.genres = [v[0] || "", v[1] || ""];
    else if (k === "noteAdd") { if (!String(o.note || "").includes(v)) next.note = o.note ? o.note + "\n" + v : v; }
    else next[k] = v;
  }
  return next;
}

// extraApply(patch): used by the combined rights + info form, where title / composer / artist / producer / mixer live in a second state; onlyKeys limits the fill (rights-only form)
export function InfoPasteImport({ f, setF, extraApply, onlyKeys }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [done, setDone] = useState("");
  const res = useMemo(() => { const r = text.trim() ? parseInfoPaste(text) : null; if (r && onlyKeys) r.items = r.items.filter((it) => onlyKeys.includes(it[2])); return r; }, [text, onlyKeys]);
  const btn = { padding: "7px 12px", borderRadius: 8, border: `1px solid ${OR}`, background: "#fff", color: OR_DK, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
  const hint = { fontSize: 12.5, color: "#666", lineHeight: 1.45 };
  function apply() {
    if (!res?.items.length) return;
    if (setF) setF((o) => applyInfoPaste(o, res.patch, onlyKeys));
    if (extraApply) extraApply(res.patch);
    setDone(`${res.items.length} ${L("mục đã điền vào form — vui lòng kiểm tra lại.")}`);
    setText(""); setOpen(false);
  }
  return (
    <div style={{ border: "1px dashed #ccc", borderRadius: 10, padding: "8px 10px", margin: "0 0 12px", background: "#fafafa" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ fontSize: 13.5 }}>{L("Đã có thông tin dạng chữ?")}</b>
        <button type="button" style={btn} onClick={() => { setOpen((v) => !v); setDone(""); }}>{open ? L("Đóng") : L("📋 Dán thông tin để điền nhanh")}</button>
        {done && <span style={{ fontSize: 13, color: "#1a7a3a" }}>✅ {done}</span>}
      </div>
      {open && (
        <div style={{ marginTop: 8 }}>
          <div style={hint}>{L("Dán toàn bộ nội dung (vd: “1. Tên bài hát: … 2. Thể loại: … 3. Nghệ sĩ trình bày: …”). Hệ thống tự điền các ô nhận ra được; bạn kiểm tra lại trước khi gửi.")}</div>
          <textarea style={{ width: "100%", boxSizing: "border-box", border: "1px solid #ddd", borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit", minHeight: 150, marginTop: 6 }} value={text} onChange={(e) => { setText(e.target.value); setDone(""); }} placeholder={"1. Tên bài hát: …\n2. Thể loại: …\n3. Nghệ sĩ trình bày: …\n4. Sáng tác: …\n10. Ngày giờ phát hành: ngày 26/12 - 19h30\n11. File audio: https://…"} />
          {res && (
            <div style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }}>
              {res.items.length === 0 ? <div style={{ color: "#9a5b00" }}>{L("Chưa nhận ra mục nào. Mỗi dòng cần dạng “Nhãn: nội dung”.")}</div> : (
                <div style={{ maxHeight: 190, overflowY: "auto", margin: "0 0 6px", border: "1px solid #eee", borderRadius: 8, padding: "4px 8px", background: "#fff" }}>
                  {res.items.map(([l, v], i) => <div key={i}><b>{l}:</b> {String(v).slice(0, 120)}</div>)}
                </div>
              )}
              {res.unknown.length > 0 && <div style={{ ...hint, color: "#9a5b00" }}>{L("Không nhận ra, bỏ qua")}: {res.unknown.join(", ")}</div>}
              {res.warnings.length > 0 && <ul style={{ margin: "4px 0", paddingLeft: 18, color: "#9a5b00" }}>{res.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>}
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" disabled={!res.items.length} style={{ ...btn, background: OR, color: "#fff", border: "none" }} onClick={apply}>{L("Điền vào form")}</button>
                <button type="button" style={btn} onClick={() => setText("")}>{L("Xoá")}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
