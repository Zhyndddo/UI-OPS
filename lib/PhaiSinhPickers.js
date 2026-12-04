"use client";
// Round 759 — pieces of the public Phái sinh form: single-choice role, label field with database match, original-song picker.
import { useEffect, useRef, useState } from "react";
import { Field, inp, hintS, OR, OR_DK } from "./ReleaseInfoSections";
import { L } from "./i18n";

export const ROLE_OWNER = "Label owner", ROLE_TEAM = "Label team";
const opt = (on) => ({ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: `1px solid ${on ? OR : "#ddd"}`, background: on ? "rgba(242,106,15,.08)" : "#fff", borderRadius: 10, cursor: "pointer", fontWeight: 600, fontSize: 14, marginBottom: 6 });

export function RolePicker({ value, onChange }) {
  const [other, setOther] = useState(false);
  const kind = value === ROLE_OWNER ? "owner" : value === ROLE_TEAM ? "team" : other || value ? "other" : "";
  const row = (k, label, sub, v) => (
    <label key={k} style={opt(kind === k)}>
      <input type="radio" name="ps-role" checked={kind === k} onChange={() => { setOther(k === "other"); onChange(v); }} style={{ width: 18, height: 18, accentColor: OR, flex: "none" }} />
      <span>{label}{sub && <span style={{ ...hintS, display: "block" }}>{sub}</span>}</span>
    </label>
  );
  return (
    <Field label={L("Vai trò của bạn *")}>
      {row("owner", "Label owner", L("Chủ sở hữu label"), ROLE_OWNER)}
      {row("team", "Label team", L("Đội ngũ đại diện label"), ROLE_TEAM)}
      {row("other", L("Khác"), "", kind === "other" && value !== ROLE_OWNER && value !== ROLE_TEAM ? value : "")}
      {kind === "other" && <input style={inp} value={value === ROLE_OWNER || value === ROLE_TEAM ? "" : value} maxLength={120} placeholder={L("Ghi rõ vai trò của bạn")} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

// Label text box: suggestions while typing; a green tick when the name is in the VIEENT Labels list (then the original song can be picked from the label's released songs)
export function LabelField({ value, onChange, matched, onMatched }) {
  const [sug, setSug] = useState([]);
  const [open, setOpen] = useState(false);
  const seq = useRef(0);
  useEffect(() => {
    const q = String(value || "").trim();
    const my = ++seq.current;
    if (q.length < 2) { setSug([]); onMatched(false); return undefined; }
    const t = setTimeout(async () => {
      try {
        const [a, b] = await Promise.all([
          fetch("/api/release-info?labels=" + encodeURIComponent(q), { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
          fetch("/api/phai-sinh-form/catalog?match=1&label=" + encodeURIComponent(q), { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
        ]);
        if (my !== seq.current) return;
        setSug(Array.isArray(a.labels) ? a.labels : []);
        onMatched(!!b.matched);
      } catch (e) { /* the box still works by hand */ }
    }, 300);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Field label={L("Label / Hãng đĩa *")} hint={L("(ghi tên hãng đĩa, hoặc tên nghệ sĩ nếu không có hãng)")}>
      <div style={{ position: "relative" }}>
        <input style={inp} value={value} maxLength={120} onChange={(e) => { onChange(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} autoComplete="off" />
        {open && sug.length > 0 && !(sug.length === 1 && sug[0].toLowerCase() === String(value).trim().toLowerCase()) && (
          <div style={{ position: "absolute", left: 0, right: 0, top: "100%", zIndex: 5, background: "#fff", border: "1px solid #ddd", borderRadius: 10, boxShadow: "0 6px 18px rgba(0,0,0,.12)", overflow: "hidden" }}>
            {sug.map((n) => <button key={n} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(n); setOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", border: "none", background: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}>{n}</button>)}
          </div>
        )}
      </div>
      {matched
        ? <div style={{ ...hintS, color: "#17652f", marginTop: 4 }}>✓ {L("Label này có trong hệ thống VIEENT — bạn có thể chọn bài gốc từ danh sách bên dưới.")}</div>
        : String(value || "").trim().length >= 2 && <div style={{ ...hintS, marginTop: 4 }}>{L("Chưa thấy label này trong hệ thống — bạn vẫn điền thông tin bài gốc bằng tay được.")}</div>}
    </Field>
  );
}

// Search the matched label's RELEASED songs and fill the original-song fields from the one picked
export function OriginalPicker({ label, onPick }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let dead = false;
    setBusy(true);
    const t = setTimeout(() => {
      fetch(`/api/phai-sinh-form/catalog?label=${encodeURIComponent(label)}&q=${encodeURIComponent(q.trim())}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : {})).then((j) => { if (!dead) setItems(Array.isArray(j.items) ? j.items : []); })
        .catch(() => { if (!dead) setItems([]); }).finally(() => { if (!dead) setBusy(false); });
    }, q ? 300 : 0);
    return () => { dead = true; clearTimeout(t); };
  }, [label, q]);
  return (
    <div style={{ border: `1px dashed ${OR}`, borderRadius: 12, padding: 10, margin: "8px 0 12px", background: "#fffaf5" }}>
      <div style={{ fontWeight: 800, fontSize: 14, color: OR_DK }}>🔎 {L("Chọn bài gốc từ các bài đã phát hành của label")}</div>
      <input style={{ ...inp, margin: "8px 0" }} value={q} maxLength={60} placeholder={L("Tìm theo tên bài, nghệ sĩ hoặc mã DID…")} onChange={(e) => setQ(e.target.value)} />
      {items === null || busy ? <div style={hintS}>{L("Đang tìm…")}</div> : items.length === 0 ? <div style={hintS}>{L("Không thấy bài nào. Bạn có thể điền tay bên dưới.")}</div> : (
        <div style={{ maxHeight: 220, overflowY: "auto" }}>
          {items.map((it, i) => (
            <button key={i} type="button" onClick={() => onPick(it)} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 10px", border: "1px solid #eee", borderRadius: 8, background: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 14, marginBottom: 6 }}>
              <b>{it.title}</b> — {it.artist}<span style={{ ...hintS, display: "block" }}>{it.did ? `DID ${it.did} · ` : ""}{it.release_date ? it.release_date.split("-").reverse().join("/") : ""}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
