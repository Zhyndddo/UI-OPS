"use client";

// lib/LbmCard.js
import { Fragment, useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { Fragment as Fragment2, jsx, jsxs } from "react/jsx-runtime";
var STATE_LABEL = { Draft: "Nh\xE1p", ReadyToReview: "Ch\u1EDD duy\u1EC7t", ReadyToPublish: "S\u1EB5n s\xE0ng ph\xE1t h\xE0nh", Published: "\u0110\xE3 ph\xE1t h\xE0nh", Takedown: "\u0110\xE3 g\u1EE1", Archived: "L\u01B0u tr\u1EEF", RequestForChanges: "C\u1EA7n s\u1EEDa", Import: "Import", Duplicated: "B\u1EA3n sao" };
var DEL_COLOR = (s) => /Completed/.test(s) ? "#2f9e44" : /Failed/.test(s) ? "#e03131" : "#f08c00";
var fmtDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  } catch {
    return "";
  }
};
var mmss = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.round((s || 0) % 60)).padStart(2, "0")}`;
var box = { border: "1px solid var(--border, #444)", borderRadius: 12, padding: "14px 16px", margin: "0 0 24px" };
var btn = { padding: "8px 14px", borderRadius: 10, border: "1px solid var(--border, #555)", background: "transparent", color: "inherit", cursor: "pointer", fontSize: 13 };
var btnMain = { ...btn, border: "none", background: "var(--accent, #E8590C)", color: "#fff", fontWeight: 600 };
var ST = { ok: ["\u2713", "#2f9e44"], default: ["\u2022", "#868e96"], missing: ["\u2717", "#e03131"] };
function DraftPreview({ pv }) {
  const { draft, resolved } = pv;
  const art = new Map((resolved?.artists || []).map((a) => [a.name, a]));
  return /* @__PURE__ */ jsxs("div", { style: { marginTop: 10, fontSize: 13 }, children: [
    /* @__PURE__ */ jsx("div", { style: { fontWeight: 600, color: draft.ready && !resolved?.problems?.length ? "#2f9e44" : "#e03131", marginBottom: 6 }, children: draft.ready ? resolved?.problems?.length ? "\u0110\u1EE7 d\u1EEF li\u1EC7u t\u1EEB app, nh\u01B0ng c\u1EA7n x\u1EED l\xFD tr\xEAn LBM:" : "\u0110\u1EE7 d\u1EEF li\u1EC7u \u0111\u1EC3 t\u1EA1o b\u1EA3n nh\xE1p tr\xEAn LBM." : "Ch\u01B0a \u0111\u1EE7 d\u1EEF li\u1EC7u \u0111\u1EC3 t\u1EA1o tr\xEAn LBM:" }),
    draft.errors.map((e, i) => /* @__PURE__ */ jsxs("div", { style: { color: "#e03131" }, children: [
      "\u2717 ",
      e
    ] }, i)),
    (resolved?.problems || []).map((e, i) => /* @__PURE__ */ jsxs("div", { style: { color: "#e03131" }, children: [
      "\u2717 ",
      e
    ] }, "p" + i)),
    !resolved && /* @__PURE__ */ jsx("div", { style: { color: "var(--text-faint)", marginTop: 4 }, children: "K\u1EBFt n\u1ED1i LabelMaster \u0111\u1EC3 ki\u1EC3m tra th\xEAm label, th\u1EC3 lo\u1EA1i v\xE0 ngh\u1EC7 s\u0129 c\xF3 s\u1EB5n tr\xEAn LBM." }),
    /* @__PURE__ */ jsx("div", { style: { display: "grid", gridTemplateColumns: "auto 1fr auto", gap: "4px 12px", marginTop: 8, alignItems: "start" }, children: draft.rows.map((r, i) => /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("div", { style: { color: "var(--text-faint)" }, children: r.field }),
      /* @__PURE__ */ jsxs("div", { style: { wordBreak: "break-word" }, children: [
        /* @__PURE__ */ jsx("span", { style: { color: ST[r.status][1] }, children: ST[r.status][0] }),
        " ",
        r.value || /* @__PURE__ */ jsx("i", { style: { color: "var(--text-faint)" }, children: "tr\u1ED1ng" })
      ] }),
      /* @__PURE__ */ jsx("div", { style: { color: "var(--text-faint)", fontSize: 11 }, children: r.src })
    ] }, i)) }),
    resolved && resolved.artists.length > 0 && /* @__PURE__ */ jsxs("div", { style: { marginTop: 8, fontSize: 12, color: "var(--text-faint)" }, children: [
      "Ngh\u1EC7 s\u0129 tr\xEAn LBM: ",
      resolved.artists.map((a) => `${a.name} ${a.exists ? "(\u0111\xE3 c\xF3)" : "(s\u1EBD t\u1EA1o m\u1EDBi)"}`).join(" \xB7 ")
    ] }),
    /* @__PURE__ */ jsxs("details", { style: { marginTop: 8 }, children: [
      /* @__PURE__ */ jsx("summary", { style: { cursor: "pointer", color: "var(--text-faint)" }, children: "Ghi ch\xFA s\u1EBD ghi v\xE0o LBM" }),
      /* @__PURE__ */ jsx("pre", { style: { whiteSpace: "pre-wrap", margin: "6px 0 0", fontFamily: "inherit", fontSize: 12 }, children: draft.product.notes })
    ] }),
    draft.warnings.length > 0 && /* @__PURE__ */ jsx("div", { style: { marginTop: 8, fontSize: 12, color: "var(--text-faint)" }, children: draft.warnings.map((w, i) => /* @__PURE__ */ jsxs("div", { children: [
      "\u26A0 ",
      w
    ] }, i)) })
  ] });
}
function LbmCard({ styles, releaseId }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [cands, setCands] = useState(null);
  const [pv, setPv] = useState(null);
  const call = useCallback(async (method, path, body) => {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(path, { method, headers: { Authorization: `Bearer ${data?.session?.access_token || ""}`, ...body ? { "Content-Type": "application/json" } : {} }, ...body ? { body: JSON.stringify(body) } : {} });
    return { ok: res.ok, j: await res.json().catch(() => ({})) };
  }, []);
  const load = useCallback(async () => {
    const { ok, j } = await call("GET", `/api/lbm/release?release_id=${encodeURIComponent(releaseId)}`);
    if (!ok) {
      setErr(j.error || "Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c.");
      return;
    }
    setErr("");
    setD(j);
  }, [call, releaseId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const r = q.get("lbm");
      if (r === "error") setErr(q.get("why") || "K\u1EBFt n\u1ED1i LabelMaster kh\xF4ng th\xE0nh c\xF4ng.");
      else if (r === "denied") setErr("B\u1EA1n \u0111\xE3 t\u1EEB ch\u1ED1i k\u1EBFt n\u1ED1i LabelMaster.");
    } catch {
    }
  }, []);
  const connect = async () => {
    setBusy(true);
    setErr("");
    const { ok, j } = await call("POST", "/api/lbm/connect", { mcp_url: url.trim(), return_to: `${window.location.pathname}` });
    if (ok && j.url) {
      window.location.href = j.url;
      return;
    }
    setErr(j.error || "Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c.");
    setBusy(false);
  };
  const search = async () => {
    setBusy(true);
    setErr("");
    const { ok, j } = await call("POST", "/api/lbm/release", { action: "search", release_id: releaseId });
    setBusy(false);
    if (!ok) {
      setErr(j.error || "Kh\xF4ng t\xECm \u0111\u01B0\u1EE3c.");
      if (j.code === "auth_expired") load();
      return;
    }
    setCands(j);
  };
  const preview = async () => {
    setBusy(true);
    setErr("");
    const { ok, j } = await call("POST", "/api/lbm/release", { action: "preview", release_id: releaseId });
    setBusy(false);
    if (!ok) {
      setErr(j.error || "Kh\xF4ng t\u1EA1o \u0111\u01B0\u1EE3c b\u1EA3n xem tr\u01B0\u1EDBc.");
      return;
    }
    setPv(j);
  };
  const link = async (id) => {
    setBusy(true);
    setErr("");
    const { ok, j } = await call("POST", "/api/lbm/release", { action: "link", release_id: releaseId, product_id: id });
    setBusy(false);
    if (!ok) {
      setErr(j.error || "Kh\xF4ng li\xEAn k\u1EBFt \u0111\u01B0\u1EE3c.");
      return;
    }
    setCands(null);
    load();
  };
  const unlink = async () => {
    if (!window.confirm("B\u1ECF li\xEAn k\u1EBFt s\u1EA3n ph\u1EA9m n\xE0y v\u1EDBi LabelMaster? (Kh\xF4ng xo\xE1 g\xEC tr\xEAn LabelMaster.)")) return;
    setBusy(true);
    await call("POST", "/api/lbm/release", { action: "unlink", release_id: releaseId });
    setBusy(false);
    load();
  };
  const disconnect = async () => {
    if (!window.confirm("Ng\u1EAFt k\u1EBFt n\u1ED1i LabelMaster c\u1EE7a b\u1EA1n kh\u1ECFi app? Link k\u1EBFt n\u1ED1i v\xE0 \u0111\u0103ng nh\u1EADp c\u1EE7a b\u1EA1n s\u1EBD b\u1ECB xo\xE1.")) return;
    setBusy(true);
    await call("DELETE", "/api/lbm");
    setBusy(false);
    load();
  };
  if (!d) return err ? /* @__PURE__ */ jsx("div", { style: box, children: /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "#e03131" }, children: err }) }) : null;
  const p = d.product, cached = d.cached;
  return /* @__PURE__ */ jsxs("div", { style: box, children: [
    /* @__PURE__ */ jsx("div", { className: styles?.subheading, style: { marginTop: 0 }, children: "LabelMaster (LBM)" }),
    err && /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "#e03131", marginBottom: 8 }, children: err }),
    !d.configured && /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "var(--text-faint)" }, children: "Ch\u01B0a c\u1EA5u h\xECnh kho\xE1 b\u1EA3o m\u1EADt (LBM_TOKEN_KEY) tr\xEAn server \u2014 ch\u01B0a k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c LabelMaster." }),
    !d.connected && d.configured && /* @__PURE__ */ jsxs("div", { children: [
      d.expired && /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "#f08c00", marginBottom: 6 }, children: "Phi\xEAn \u0111\u0103ng nh\u1EADp LabelMaster c\u1EE7a b\u1EA1n \u0111\xE3 h\u1EBFt h\u1EA1n \u2014 h\xE3y k\u1EBFt n\u1ED1i l\u1EA1i." }),
      cached && /* @__PURE__ */ jsxs("div", { style: { fontSize: 13, marginBottom: 8 }, children: [
        "\u0110\xE3 li\xEAn k\u1EBFt: ",
        /* @__PURE__ */ jsx("a", { href: cached.url, target: "_blank", rel: "noreferrer", children: "m\u1EDF tr\xEAn LBM" }),
        cached.status ? ` \xB7 ${STATE_LABEL[cached.status] || cached.status}` : "",
        cached.deliveries ? ` \xB7 ${cached.deliveries.done}/${cached.deliveries.total} store xong` : "",
        cached.checked_at ? ` (c\u1EADp nh\u1EADt ${fmtDate(cached.checked_at)})` : ""
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }, children: [
        "\u0110\u1EC3 xem tr\u1EA1ng th\xE1i tr\u1EF1c ti\u1EBFp, nghe th\u1EED v\xE0 li\xEAn k\u1EBFt v\u1EDBi LBM, b\u1EA1n c\u1EA7n k\u1EBFt n\u1ED1i t\xE0i kho\u1EA3n LabelMaster c\u1EE7a ",
        /* @__PURE__ */ jsx("b", { children: "ch\xEDnh b\u1EA1n" }),
        ": tr\xEAn LBM v\xE0o Settings \u2192 AI apps, t\u1EA1o m\u1ED9t k\u1EBFt n\u1ED1i r\u1ED3i d\xE1n link v\xE0o \u0111\xE2y, sau \u0111\xF3 \u0111\u0103ng nh\u1EADp LBM trong trang s\u1EBD m\u1EDF ra. App ch\u1EC9 h\xE0nh \u0111\u1ED9ng khi b\u1EA1n \u0111\xE3 k\u1EBFt n\u1ED1i."
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { marginBottom: 8 }, children: [
        /* @__PURE__ */ jsx("a", { href: "https://vieent.labelmaster.app/settings/ai-apps", target: "_blank", rel: "noreferrer", style: { ...btn, textDecoration: "none", display: "inline-block" }, children: "\u2460 M\u1EDF LBM \u0111\u1EC3 t\u1EA1o k\u1EBFt n\u1ED1i \u2197" }),
        " ",
        /* @__PURE__ */ jsx("span", { style: { fontSize: 12, color: "var(--text-faint)" }, children: "(d\xF9ng t\xE0i kho\u1EA3n LBM b\u1EA1n \u0111ang \u0111\u0103ng nh\u1EADp \u2014 ch\u1EC9 l\xE0m 1 l\u1EA7n)" })
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx("input", { type: "password", autoComplete: "off", value: url, onChange: (e) => setUrl(e.target.value), placeholder: "https://dsp-api.labelmaster.app/mcp/\u2026", style: { flex: "1 1 320px", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--border, #555)", background: "transparent", color: "inherit" } }),
        /* @__PURE__ */ jsx("button", { type: "button", style: btnMain, disabled: busy || !url.trim(), onClick: connect, children: "\u2461 K\u1EBFt n\u1ED1i LabelMaster" })
      ] })
    ] }),
    d.connected && !d.linked && /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }, children: "S\u1EA3n ph\u1EA9m n\xE0y ch\u01B0a \u0111\u01B0\u1EE3c li\xEAn k\u1EBFt v\u1EDBi LBM. T\xECm theo UPC (n\u1EBFu c\xF3) ho\u1EB7c t\xEAn b\xE0i r\u1ED3i x\xE1c nh\u1EADn \u0111\xFAng b\u1EA3n." }),
      /* @__PURE__ */ jsx("button", { type: "button", style: btnMain, disabled: busy, onClick: search, children: busy ? "\u0110ang t\xECm\u2026" : "T\xECm tr\xEAn LBM" }),
      cands && (cands.items.length === 0 ? /* @__PURE__ */ jsx("div", { style: { fontSize: 13, marginTop: 10 }, children: "Kh\xF4ng th\u1EA5y s\u1EA3n ph\u1EA9m n\xE0o kh\u1EDBp tr\xEAn LBM." }) : /* @__PURE__ */ jsxs("div", { style: { marginTop: 10, display: "grid", gap: 6 }, children: [
        /* @__PURE__ */ jsx("div", { style: { fontSize: 12, color: "var(--text-faint)" }, children: cands.exact ? "Kh\u1EDBp UPC:" : "Kh\u1EDBp theo t\xEAn \u2014 ki\u1EC3m tra k\u1EF9 tr\u01B0\u1EDBc khi li\xEAn k\u1EBFt:" }),
        cands.items.map((c) => /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 13 }, children: [
          /* @__PURE__ */ jsxs("span", { style: { flex: "1 1 260px" }, children: [
            /* @__PURE__ */ jsx("b", { children: c.title }),
            " \u2014 ",
            c.artist || "\u2014",
            " \xB7 ",
            STATE_LABEL[c.status] || c.status,
            c.upc ? ` \xB7 UPC ${c.upc}` : "",
            c.releaseDate ? ` \xB7 ${fmtDate(c.releaseDate)}` : "",
            " \xB7 ",
            /* @__PURE__ */ jsx("a", { href: c.url, target: "_blank", rel: "noreferrer", children: "xem" })
          ] }),
          /* @__PURE__ */ jsx("button", { type: "button", style: btn, disabled: busy, onClick: () => link(c.id), children: "Li\xEAn k\u1EBFt" })
        ] }, c.id))
      ] }))
    ] }),
    d.connected && d.linked && /* @__PURE__ */ jsxs("div", { children: [
      d.error && /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "#e03131", marginBottom: 6 }, children: d.error }),
      p ? /* @__PURE__ */ jsxs(Fragment2, { children: [
        /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }, children: [
          p.cover ? /* @__PURE__ */ jsx("img", { src: p.cover, alt: "", width: 96, height: 96, style: { borderRadius: 8, objectFit: "cover" } }) : null,
          /* @__PURE__ */ jsxs("div", { style: { flex: "1 1 260px", fontSize: 13, lineHeight: 1.6 }, children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("b", { children: p.title }),
              " \u2014 ",
              p.artist
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              "Tr\u1EA1ng th\xE1i LBM: ",
              /* @__PURE__ */ jsx("b", { children: STATE_LABEL[p.status] || p.status }),
              p.upc ? ` \xB7 UPC ${p.upc}` : "",
              p.releaseDate ? ` \xB7 ph\xE1t h\xE0nh ${fmtDate(p.releaseDate)}` : ""
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              "Giao nh\u1EADn: ",
              /* @__PURE__ */ jsxs("b", { children: [
                p.deliveries.done,
                "/",
                p.deliveries.total
              ] }),
              " store xong",
              p.deliveries.failed ? /* @__PURE__ */ jsxs("span", { style: { color: "#e03131" }, children: [
                " \xB7 ",
                p.deliveries.failed,
                " l\u1ED7i"
              ] }) : null,
              p.deliveries.running ? ` \xB7 ${p.deliveries.running} \u0111ang ch\u1EA1y` : "",
              p.deliveryDate ? ` \xB7 giao l\u1EA7n cu\u1ED1i ${fmtDate(p.deliveryDate)}` : ""
            ] }),
            /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("a", { href: p.url, target: "_blank", rel: "noreferrer", children: "M\u1EDF tr\xEAn LabelMaster \u2197" }) })
          ] })
        ] }),
        p.deliveries.rows.length > 0 && /* @__PURE__ */ jsx("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }, children: p.deliveries.rows.map((r, i) => /* @__PURE__ */ jsxs("span", { title: `${r.state}${r.retries ? ` \xB7 th\u1EED l\u1EA1i ${r.retries} l\u1EA7n` : ""}${r.date ? ` \xB7 ${fmtDate(r.date)}` : ""}`, style: { fontSize: 11, padding: "2px 8px", borderRadius: 999, border: `1px solid ${DEL_COLOR(r.state)}`, color: DEL_COLOR(r.state) }, children: [
          r.provider,
          r.takedown ? " (g\u1EE1)" : ""
        ] }, i)) }),
        p.tracks.map((t) => t.audioUrl ? /* @__PURE__ */ jsxs("div", { style: { marginTop: 12 }, children: [
          /* @__PURE__ */ jsxs("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 4 }, children: [
            t.order ? `${t.order}. ` : "",
            t.title,
            " \xB7 ",
            mmss(t.seconds),
            " \xB7 ",
            t.audioType,
            t.sizeMb ? ` ${Math.round(t.sizeMb)} MB` : ""
          ] }),
          /* @__PURE__ */ jsx("audio", { controls: true, preload: "none", src: t.audioUrl, style: { width: "100%", maxWidth: 520 } })
        ] }, t.id) : null)
      ] }) : /* @__PURE__ */ jsx("div", { style: { fontSize: 13 }, children: "\u0110ang t\u1EA3i t\u1EEB LBM\u2026" }),
      /* @__PURE__ */ jsxs("div", { style: { marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsx("button", { type: "button", style: btn, disabled: busy, onClick: load, children: "\u21BB L\xE0m m\u1EDBi" }),
        /* @__PURE__ */ jsx("button", { type: "button", style: btn, disabled: busy, onClick: unlink, children: "B\u1ECF li\xEAn k\u1EBFt" })
      ] })
    ] }),
    !d.linked && d.configured !== void 0 && /* @__PURE__ */ jsxs("div", { style: { marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--border, #555)" }, children: [
      /* @__PURE__ */ jsx("div", { style: { fontSize: 13, color: "var(--text-faint)", marginBottom: 8 }, children: "Ch\u01B0a c\xF3 tr\xEAn LBM? Xem tr\u01B0\u1EDBc d\u1EEF li\u1EC7u s\u1EBD \u0111\u01B0\u1EE3c t\u1EA1o (ch\u1EC9 xem \u2014 ch\u01B0a ghi g\xEC l\xEAn LBM)." }),
      /* @__PURE__ */ jsx("button", { type: "button", style: btn, disabled: busy, onClick: preview, children: busy ? "\u0110ang t\u1EA1o\u2026" : "Xem tr\u01B0\u1EDBc d\u1EEF li\u1EC7u t\u1EA1o tr\xEAn LBM" }),
      pv && /* @__PURE__ */ jsx(DraftPreview, { pv })
    ] }),
    d.connected && /* @__PURE__ */ jsx("div", { style: { marginTop: 10, fontSize: 12 }, children: /* @__PURE__ */ jsx("button", { type: "button", onClick: disconnect, style: { background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", textDecoration: "underline", padding: 0 }, children: "Ng\u1EAFt k\u1EBFt n\u1ED1i LabelMaster c\u1EE7a t\xF4i" }) })
  ] });
}
export {
  LbmCard as default
};
