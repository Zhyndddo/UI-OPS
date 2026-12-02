// Round 723 — links inside free text: anything that starts with http:// or https:// and runs to the next space / line break.
// Trailing punctuation (. , ; : ! ? ) ] } …) is not part of the link.
import React from "react";
import { L } from "./i18n";

const RE = /https?:\/\/[^\s<>"']+/gi;
const TRAIL = /[.,;:!?)\]}»”’…]+$/;

// [{ url, start, end }] in order
export function findLinks(text) {
  const s = String(text == null ? "" : text), out = [];
  for (const m of s.matchAll(RE)) {
    const url = m[0].replace(TRAIL, "");
    if (url.length > 8) out.push({ url, start: m.index, end: m.index + url.length });
  }
  return out;
}
export const hasLink = (text) => findLinks(text).length > 0;

// read-only display: the text with every link clickable (opens in a new tab)
export function Linkified({ text, style }) {
  const s = String(text == null ? "" : text), links = findLinks(s);
  if (!links.length) return <>{s}</>;
  const parts = []; let at = 0;
  links.forEach((l, i) => {
    if (l.start > at) parts.push(s.slice(at, l.start));
    parts.push(<a key={i} href={l.url} target="_blank" rel="noreferrer noopener" style={style}>{l.url}</a>);
    at = l.end;
  });
  if (at < s.length) parts.push(s.slice(at));
  return <>{parts}</>;
}

// under a form box: "🔗 Link phát hiện" chips so the sender can click and check each link before submitting
export function LinkChips({ text }) {
  const links = findLinks(text);
  if (!links.length) return null;
  const seen = new Set(), uniq = links.filter((l) => (seen.has(l.url) ? false : (seen.add(l.url), true)));
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6, fontSize: 12.5 }}>
      <span style={{ color: "#17652f", fontWeight: 700 }}>🔗 {L("Link phát hiện")} ({uniq.length}):</span>
      {uniq.slice(0, 8).map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noreferrer noopener" title={l.url} style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: "1px solid #bfe3cb", background: "#effaf2", color: "#17652f", borderRadius: 999, padding: "2px 10px", textDecoration: "none", display: "inline-block" }}>{l.url.replace(/^https?:\/\//i, "")}</a>
      ))}
      {uniq.length > 8 && <span style={{ color: "#777" }}>+{uniq.length - 8}</span>}
    </div>
  );
}
