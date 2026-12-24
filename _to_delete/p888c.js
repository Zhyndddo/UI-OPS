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
  ["batch", "Chuy\u1EC3n net / Kho nh\u1EA1c", "C\u1EA3 danh s\xE1ch b\xE0i: \u0111\xE3 ph\xE1t h\xE0nh (chuy\u1EC3n net) ho\u1EB7c ch\u01B0a (kho nh\u1EA1c).", "Ch\u1ECDn khi b\u1EA1n g\u1EEDi C\u1EA2 DANH S\xC1CH b\xE0i g\u1ED1c. \u0110\xE3 ph\xE1t h\xE0nh tr\xEAn Spotify = chuy\u1EC3n net (c\u1EA7n link Spotify ho\u1EB7c m\xE3 UPC / ISRC); ch\u01B0a ph\xE1t h\xE0nh = \u0111\u01B0a v\xE0o kho nh\u1EA1c. C\xF3 file Excel m\u1EABu v\xE0 d\xE1n v\u0103n b\u1EA3n."]
];
const IDS = KINDS.map((k) => k[0]);
function setUrl(kind, bt) {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("loai", kind);
    if (kind === "batch") u.searchParams.set("batch", bt || "kho_nhac");
    else u.searchParams.delete("batch");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {
  }
}
export default function UploadHubDemo() {
  useLang(true);
  const [ready, setReady] = useState(false);
  const [kind, setKind] = useState("");
  const [bt, setBt] = useState("kho_nhac");
  const [seen, setSeen] = useState({});
  const [carry, setCarryState] = useState(null);
  useEffect(() => {
    let q = "", b = "";
    try {
      const sp = new URLSearchParams(window.location.search);
      q = sp.get("loai") || "";
      b = sp.get("batch") || "";
    } catch {
    }
    let btype = b === "chuyen_net" ? "chuyen_net" : "kho_nhac";
    if (q === "chuyen_net" || q === "kho_nhac") {
      btype = q;
      q = "batch";
    }
    const k = IDS.includes(q) ? q : "phai_sinh";
    setBt(btype);
    setUrl(k, btype);
    setCarryState(getCarry());
    setKind(k);
    setSeen({ [k]: true });
    setReady(true);
  }, []);
  function pickBt(v) {
    setBt(v);
    setUrl("batch", v);
  }
  function pick(k) {
    if (k === kind) return;
    setUrl(k, bt);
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
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "rf-shell", style: wrap }, /* @__PURE__ */ React.createElement("style", null, LIGHT_PAGE_CSS), /* @__PURE__ */ React.createElement(DemoBanner, null), /* @__PURE__ */ React.createElement(LangSwitch, null), /* @__PURE__ */ React.createElement("b", { style: { letterSpacing: 1 } }, "VIEENT"), /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0", fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { color: OR, fontWeight: 800 } }, L("\u2190 Ch\u1ECDn vi\u1EC7c kh\xE1c")), " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: "/tracuudemo", style: { color: OR, fontWeight: 700 } }, L("Tra c\u1EE9u phi\u1EBFu \u0111\xE3 g\u1EEDi"))), /* @__PURE__ */ React.createElement("h1", { style: { fontSize: 28, margin: "14px 0 4px", lineHeight: 1.15, color: OR } }, L("G\u1EEDi nh\u1EA1c cho VIEENT")), /* @__PURE__ */ React.createElement("p", { style: { color: "#555", marginTop: 0 } }, L("Ch\u1ECDn lo\u1EA1i b\u1EA1n mu\u1ED1n g\u1EEDi. Ph\u1EA7n b\xEAn d\u01B0\u1EDBi \u0111\u1ED5i theo l\u1EF1a ch\u1ECDn; d\u1EEF li\u1EC7u \u0111\xE3 nh\u1EADp \u1EDF m\u1ED7i lo\u1EA1i \u0111\u01B0\u1EE3c gi\u1EEF khi b\u1EA1n chuy\u1EC3n qua l\u1EA1i.")), /* @__PURE__ */ React.createElement("div", { role: "tablist", "aria-label": L("Lo\u1EA1i g\u1EEDi"), style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, margin: "8px 0 16px" } }, KINDS.map(([k, title, sub, tip]) => /* @__PURE__ */ React.createElement(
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
  ))), kind === "batch" && /* @__PURE__ */ React.createElement("div", { style: { ...card, padding: "12px 14px", margin: "0 0 14px" } }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: bt === "chuyen_net", onChange: (e) => pickBt(e.target.checked ? "chuyen_net" : "kho_nhac"), style: { width: 22, height: 22, accentColor: OR, flex: "none", marginTop: 1 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 15, fontWeight: 800 } }, L("C\xE1c b\xE0i trong danh s\xE1ch \u0111\xE3 \u0111\u01B0\u1EE3c ph\xE1t h\xE0nh tr\xEAn n\u1EC1n t\u1EA3ng nh\u1EA1c s\u1ED1 (b\u1EA5t k\u1EF3 n\u1EC1n t\u1EA3ng n\xE0o)"))), /* @__PURE__ */ React.createElement("p", { style: { ...hintS, margin: "8px 0 0" } }, bt === "chuyen_net" ? L("Vi\u1EC7c \u0111\xE3 ph\xE1t h\xE0nh b\xE0i v\xE0 g\u1EEDi \u0111\u1EBFn VIEENT \u0111\u01B0\u1EE3c xem l\xE0 chuy\u1EC3n net v\u1EC1 VIEENT, m\u1EDDi b\u1EA1n g\u1EEDi k\xE8m ISRC/UPC ho\u1EB7c url b\xE0i h\xE1t tr\xEAn Spotify.") : L("Kh\xF4ng tick: b\xE0i ch\u01B0a ph\xE1t h\xE0nh, g\u1EEDi v\xE0o kho nh\u1EA1c \u2014 kh\xF4ng c\u1EA7n ISRC / UPC hay link b\xE0i h\xE1t."))), ready && !ok && /* @__PURE__ */ React.createElement("div", { style: card }, /* @__PURE__ */ React.createElement("h2", { style: { margin: "0 0 6px", fontSize: 19 } }, L("C\u1EA7n th\xF4ng tin ng\u01B0\u1EDDi g\u1EEDi tr\u01B0\u1EDBc")), /* @__PURE__ */ React.createElement("p", { style: hintS }, L("H\xE3y \u0111i\u1EC1n Label v\xE0 ng\u01B0\u1EDDi g\u1EEDi \u1EDF trang \u0111\u1EA7u (m\u1ED9t l\u1EA7n), r\u1ED3i quay l\u1EA1i \u0111\xE2y.")), /* @__PURE__ */ React.createElement("a", { href: "/VIEENTforartistsdemo", style: { display: "inline-block", marginTop: 8, padding: "12px 18px", background: OR, color: "#fff", borderRadius: 12, fontWeight: 800, textDecoration: "none" } }, L("V\u1EC1 trang \u0111\u1EA7u")))), ready && ok && seen.moi && /* @__PURE__ */ React.createElement("div", { style: { display: kind === "moi" ? "block" : "none" } }, /* @__PURE__ */ React.createElement(RightsFormPageDemo, { withInfo: true, demo: true, hideFork: true, embedded: true })), ready && ok && IDS.filter((k) => k !== "moi" && seen[k]).map((k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: kind === k ? "block" : "none" } }, /* @__PURE__ */ React.createElement(PhaiSinhFormPageDemo, { keySuffix: "_" + k, bridge: { ...carry, matched: false, onBack: goBack, hideKind: true, ...k === "batch" ? { batch: bt } : {} } }))));
}
