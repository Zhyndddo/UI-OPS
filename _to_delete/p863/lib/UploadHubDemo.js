"use client";
import "./DemoFetch";
import { useEffect, useState } from "react";
import { card, hintS, OR } from "./ReleaseInfoSections";
import { getCarry, carryValid, LIGHT_PAGE_CSS } from "./EntryFork";
import PhaiSinhFormPageDemo from "./PhaiSinhFormPageDemo";
import RightsFormPageDemo from "./RightsFormPageDemo";
import DemoBanner from "./DemoBanner";
import { L } from "./i18n";
import { useLang, LangSwitch } from "./useLang";
const KINDS = [
  ["moi", "S\u1EA3n ph\u1EA9m m\u1EDBi", "Single / EP / Album ch\u01B0a ph\xE1t h\xE0nh.", "Ch\u1ECDn khi b\u1EA1n c\xF3 b\xE0i ho\u1EB7c album CH\u01AFA ph\xE1t h\xE0nh v\xE0 mu\u1ED1n khai b\xE1o b\u1EA3n quy\u1EC1n + th\xF4ng tin ph\xE1t h\xE0nh."],
  ["phai_sinh", "B\u1EA3n ph\xE1i sinh", "Lofi, Remix, Speed up\u2026 c\u1EE7a b\xE0i \u0111\xE3 ph\xE1t h\xE0nh.", "Ch\u1ECDn khi mu\u1ED1n ph\xE1t h\xE0nh th\xEAm m\u1ED9t phi\xEAn b\u1EA3n (lofi, remix, speed up, instrumental\u2026) c\u1EE7a m\u1ED9t b\xE0i \u0110\xC3 ph\xE1t h\xE0nh. G\u1EEDi \u0111\u01B0\u1EE3c nhi\u1EC1u b\u1EA3n c\xF9ng l\xFAc."],
  ["kho_nhac", "Kho nh\u1EA1c", "\u0110\u01B0a nhi\u1EC1u b\xE0i ch\u01B0a ph\xE1t h\xE0nh v\xE0o kho nh\u1EA1c.", "Ch\u1ECDn khi b\u1EA1n mu\u1ED1n \u0111\u01B0a c\u1EA3 danh s\xE1ch b\xE0i (ch\u01B0a ph\xE1t h\xE0nh) v\xE0o kho nh\u1EA1c c\u1EE7a VIEENT. C\xF3 file Excel m\u1EABu v\xE0 d\xE1n v\u0103n b\u1EA3n."],
  ["chuyen_net", "Chuy\u1EC3n net", "Chuy\u1EC3n c\u1EA3 danh s\xE1ch b\xE0i \u0111\xE3 c\xF3 tr\xEAn Spotify sang VIEENT.", "Ch\u1ECDn khi b\u1EA1n chuy\u1EC3n C\u1EA2 DANH S\xC1CH b\xE0i \u0111\xE3 ph\xE1t h\xE0nh tr\xEAn Spotify sang VIEENT. C\u1EA7n link Spotify ho\u1EB7c m\xE3 UPC / ISRC c\u1EE7a b\xE0i g\u1ED1c."]
];
const IDS = KINDS.map((k) => k[0]);
const BATCH = { kho_nhac: "kho_nhac", chuyen_net: "chuyen_net" };
function setUrl(kind) {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("loai", kind);
    if (BATCH[kind]) u.searchParams.set("batch", BATCH[kind]);
    else u.searchParams.delete("batch");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {
  }
}
export default function UploadHubDemo() {
  useLang(true);
  const [ready, setReady] = useState(false);
  const [kind, setKind] = useState("");
  const [seen, setSeen] = useState({});
  const [carry, setCarryState] = useState(null);
  useEffect(() => {
    let q = "";
    try {
      q = new URLSearchParams(window.location.search).get("loai") || "";
    } catch {
    }
    const k = IDS.includes(q) ? q : "phai_sinh";
    setUrl(k);
    setCarryState(getCarry());
    setKind(k);
    setSeen({ [k]: true });
    setReady(true);
  }, []);
  function pick(k) {
    if (k === kind) return;
    setUrl(k);
    setKind(k);
    setSeen((o) => ({ ...o, [k]: true }));
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
    }
  }
  const wrap = { maxWidth: 760, margin: "0 auto", padding: "18px 14px 0", fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#222" };
  const ok = carryValid(carry);
  const goBack = () => {
    try {
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
    } catch {
    }
    window.location.href = "/VIEENTforartistsdemo";
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR } }, L("G\u1EEDi nh\u1EA1c cho VIEENT")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Ch\u1ECDn lo\u1EA1i b\u1EA1n mu\u1ED1n g\u1EEDi. Ph\u1EA7n b\xEAn d\u01B0\u1EDBi \u0111\u1ED5i theo l\u1EF1a ch\u1ECDn; d\u1EEF li\u1EC7u \u0111\xE3 nh\u1EADp \u1EDF m\u1ED7i lo\u1EA1i \u0111\u01B0\u1EE3c gi\u1EEF khi b\u1EA1n chuy\u1EC3n qua l\u1EA1i.")), /* @__PURE__ */ React.createElement("div", { role: "tablist", "aria-label": L("Lo\u1EA1i g\u1EEDi"), style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, margin: "8px 0 16px" } }, KINDS.map(([k, title, sub, tip]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: k,
      type: "button",
      role: "tab",
      "aria-selected": kind === k,
      title: L(tip),
      onClick: () => pick(k),
      style: { textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "12px 14px", borderRadius: 14, border: `2px solid ${kind === k ? OR : "#ddd"}`, background: kind === k ? "#FFF3E9" : "#fff", boxShadow: kind === k ? "0 2px 10px rgba(240,106,10,.18)" : "none" }
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, color: kind === k ? OR : "#222" } }, L(title)),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#555", marginTop: 3, lineHeight: 1.4 } }, L(sub))
  ))), ready && !ok && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 6px", fontSize: 19 } }, L("C\u1EA7n th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi tr\u01B0\u1EDBc")), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("H\xE3y \u0111i\u1EC1n Label v\xE0 ng\u01B0\u1EDDi g\u1EEDi \u1EDF trang \u0111\u1EA7u (m\u1ED9t l\u1EA7n), r\u1ED3i quay l\u1EA1i \u0111\xE2y.")), /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { display: "inline-block", marginTop: 8, padding: "12px 18px", background: OR, color: "#fff", borderRadius: 12, fontWeight: 800, textDecoration: "none" } }, L("V\u1EC1 trang \u0111\u1EA7u")))), ready && ok && seen.moi && /* @__PURE__ */ React.createElement("div", { style: { display: kind === "moi" ? "block" : "none" } }, /* @__PURE__ */ React.createElement(RightsFormPageDemo, { withInfo: true, demo: true, hideFork: true, embedded: true })), ready && ok && IDS.filter((k) => k !== "moi" && seen[k]).map((k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: kind === k ? "block" : "none" } }, /* @__PURE__ */ React.createElement(PhaiSinhFormPageDemo, { keySuffix: "_" + k, bridge: { ...carry, matched: false, onBack: goBack, hideKind: true } }))));
}
