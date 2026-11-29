// _to_delete/t723.jsx
import React2 from "react";
import { renderToStaticMarkup } from "react-dom/server";

// lib/Linkify.js
import React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var RE = /https?:\/\/[^\s<>"']+/gi;
var TRAIL = /[.,;:!?)\]}»”’…]+$/;
function findLinks(text) {
  const s = String(text == null ? "" : text), out = [];
  for (const m of s.matchAll(RE)) {
    const url = m[0].replace(TRAIL, "");
    if (url.length > 8) out.push({ url, start: m.index, end: m.index + url.length });
  }
  return out;
}
function Linkified({ text, style }) {
  const s = String(text == null ? "" : text), links = findLinks(s);
  if (!links.length) return /* @__PURE__ */ jsx(Fragment, { children: s });
  const parts = [];
  let at = 0;
  links.forEach((l, i) => {
    if (l.start > at) parts.push(s.slice(at, l.start));
    parts.push(/* @__PURE__ */ jsx("a", { href: l.url, target: "_blank", rel: "noreferrer noopener", style, children: l.url }, i));
    at = l.end;
  });
  if (at < s.length) parts.push(s.slice(at));
  return /* @__PURE__ */ jsx(Fragment, { children: parts });
}
function LinkChips({ text }) {
  const links = findLinks(text);
  if (!links.length) return null;
  const seen = /* @__PURE__ */ new Set(), uniq = links.filter((l) => seen.has(l.url) ? false : (seen.add(l.url), true));
  return /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6, fontSize: 12.5 }, children: [
    /* @__PURE__ */ jsxs("span", { style: { color: "#17652f", fontWeight: 700 }, children: [
      "\u{1F517} Link ph\xE1t hi\u1EC7n (",
      uniq.length,
      "):"
    ] }),
    uniq.slice(0, 8).map((l) => /* @__PURE__ */ jsx("a", { href: l.url, target: "_blank", rel: "noreferrer noopener", title: l.url, style: { maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: "1px solid #bfe3cb", background: "#effaf2", color: "#17652f", borderRadius: 999, padding: "2px 10px", textDecoration: "none", display: "inline-block" }, children: l.url.replace(/^https?:\/\//i, "") }, l.url)),
    uniq.length > 8 && /* @__PURE__ */ jsxs("span", { style: { color: "#777" }, children: [
      "+",
      uniq.length - 8
    ] })
  ] });
}

// _to_delete/t723.jsx
import { jsx as jsx2 } from "react/jsx-runtime";
var t = "xem https://drive.google.com/a?x=1&y=2. v\xE0 (https://youtu.be/abc), https://x.co/z\nhttp://a.b/c";
console.log(JSON.stringify(findLinks(t).map((l) => l.url)));
console.log(renderToStaticMarkup(/* @__PURE__ */ jsx2(Linkified, { text: t })).replace(/ target[^>]*>/g, ">"));
console.log(renderToStaticMarkup(/* @__PURE__ */ jsx2(LinkChips, { text: "kh\xF4ng c\xF3 link" })) === "", renderToStaticMarkup(/* @__PURE__ */ jsx2(LinkChips, { text: t })).includes("Link ph\xE1t hi\u1EC7n (4)"));
