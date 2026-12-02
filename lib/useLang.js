"use client";
// Round 737 — React side of lib/i18n.js
import { useEffect, useState, useSyncExternalStore } from "react";
import { LANGS, LANG_KEY, getLang, setLang, subscribe, resetLang } from "./i18n";

// Call once at the top of a page component: re-renders it when the language changes and applies ?lang= / the remembered choice.
export function useLang(enabled = true) {
  const lang = useSyncExternalStore(subscribe, getLang, () => "vi");
  useEffect(() => {
    if (!enabled) return;
    let q = "";
    try { q = new URLSearchParams(window.location.search).get("lang") || ""; } catch (e) { /* ignore */ }
    if (LANGS.includes(q)) { setLang(q); return; }
    try { const s = localStorage.getItem(LANG_KEY); if (LANGS.includes(s)) setLang(s, false); } catch (e) { /* ignore */ }
  }, [enabled]);
  useEffect(() => () => { resetLang(); }, []);   // leaving the form: other pages (AR boards...) must never inherit English
  return enabled ? lang : "vi";
}

const OPTS = [["vi", "Tiếng Việt"], ["bi", "Song ngữ · Bilingual"], ["en", "English"]];
// Round 737 — floating language button (top right): Tiếng Việt / Song ngữ / English
export function LangSwitch() {
  const lang = useSyncExternalStore(subscribe, getLang, () => "vi");
  const [open, setOpen] = useState(false);
  const now = OPTS.find((o) => o[0] === lang) || OPTS[0];
  return (
    <div style={{ position: "fixed", top: 10, right: 10, zIndex: 60, fontFamily: "inherit" }}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 999, border: "1px solid #ddd", background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.12)", fontSize: 14, fontWeight: 700, cursor: "pointer", color: "#222" }}>
        <span aria-hidden="true">🌐</span>{lang === "bi" ? "VI · EN" : now[1]}<span aria-hidden="true" style={{ fontSize: 11 }}>▾</span>
      </button>
      {open && (
        <div role="menu" style={{ marginTop: 6, background: "#fff", border: "1px solid #ddd", borderRadius: 14, boxShadow: "0 6px 20px rgba(0,0,0,.18)", overflow: "hidden", minWidth: 200 }}>
          {OPTS.map(([k, lb]) => (
            <button key={k} type="button" role="menuitemradio" aria-checked={lang === k} onClick={() => { setLang(k); setOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "11px 14px", border: 0, borderBottom: "1px solid #f0f0f0", background: lang === k ? "#fff1e6" : "#fff", fontWeight: lang === k ? 800 : 500, fontSize: 14, cursor: "pointer", color: "#222" }}>
              {lang === k ? "✓ " : ""}{lb}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
