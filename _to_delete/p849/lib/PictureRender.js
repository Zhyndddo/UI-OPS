"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient";
import { PICTURE_TEMPLATES, MAX_NAMES_PER_BATCH, PUBLIC_MAX_NAMES } from "./pictureRenderConfig";
import { makeZip } from "./zipStore";
import { jpegToPdf } from "./pdfStore";
import PictureCodesPanel from "./PictureCodesPanel";
const cache = {};
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the template picture " + src));
    img.src = src;
  });
}
async function loadAssets(t) {
  if (cache[t.id]) return cache[t.id];
  const a = { img: null, family: t.text.fallbackFamily };
  if (t.src) a.img = await loadImage(t.src);
  if (t.font?.src) {
    try {
      const face = new FontFace(t.font.family, `url(${t.font.src})`, { weight: t.font.weight || "400", style: t.font.style || "normal" });
      await face.load();
      document.fonts.add(face);
      a.family = `"${t.font.family}", ${t.text.fallbackFamily}`;
    } catch (e) {
    }
  }
  cache[t.id] = a;
  return a;
}
function wrapLines(ctx, text, limit) {
  const words = text.split(/\s+/).filter(Boolean), lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (cur && ctx.measureText(t).width > limit) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(ctx, T, text, set, setSize, getSize) {
  const capK = 0.727;
  let size = T.fontSize, lines = [text];
  for (; size >= T.minFontSize; size -= 4) {
    setSize(size);
    set();
    lines = wrapLines(ctx, text, T.maxWidth);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const cap2 = size * capK, block = (lines.length - 1) * size * T.lineHeight + cap2 + size * 0.2;
    const allowed = size >= T.fontSize * 0.7 ? 1 : size >= T.fontSize * 0.5 ? 2 : 4;
    if (widest <= T.maxWidth && block <= T.maxHeight && lines.length <= allowed) break;
  }
  if (size < T.minFontSize) {
    size = T.minFontSize;
    setSize(size);
    set();
    lines = wrapLines(ctx, text, T.maxWidth);
  }
  if (lines.length > 1) {
    const n = lines.length;
    let lo = 0, hi = T.maxWidth;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (wrapLines(ctx, text, mid).length <= n) hi = mid;
      else lo = mid;
    }
    const bal = wrapLines(ctx, text, hi);
    if (bal.length === n && Math.max(...bal.map((l) => ctx.measureText(l).width)) <= T.maxWidth) lines = bal;
  }
  const cap = size * capK, lh = size * T.lineHeight, total = (lines.length - 1) * lh + cap;
  const first = T.y - total / 2 + cap;
  lines.forEach((l, i) => ctx.fillText(l, T.x, first + i * lh));
  void getSize;
}
function drawTemplate(ctx, t, a, name) {
  const W = a.img ? a.img.naturalWidth : t.width, H = a.img ? a.img.naturalHeight : t.height;
  const T = t.text;
  if (a.img) ctx.drawImage(a.img, 0, 0, W, H);
  else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#3a3355");
    g.addColorStop(1, "#8a4b1d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = `600 30px ${T.fallbackFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("PLACEHOLDER PICTURE \u2014 send the real one", W / 2, 90);
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 3;
    const bx = T.align === "left" ? T.x : T.align === "right" ? T.x - T.maxWidth : T.x - T.maxWidth / 2;
    ctx.strokeRect(bx, T.y - T.fontSize * 0.8, T.maxWidth, T.fontSize * 1.6);
    ctx.setLineDash([]);
  }
  let text = String(name || "").trim();
  if (T.uppercase) text = text.toLocaleUpperCase("vi-VN");
  let size = T.fontSize;
  const set = () => {
    ctx.font = `${T.fontStyle || "normal"} ${T.fontWeight} ${size}px ${a.family}`;
  };
  set();
  ctx.fillStyle = T.color;
  ctx.textAlign = T.align;
  ctx.textBaseline = T.baseline;
  if (T.wrap) {
    drawWrapped(ctx, T, text, set, (v) => {
      size = v;
    }, () => size);
    return { W, H };
  }
  while (ctx.measureText(text).width > T.maxWidth && size > T.minFontSize) {
    size -= 2;
    set();
  }
  ctx.fillText(text, T.x, T.y);
  return { W, H };
}
async function renderFile(t, name, kind = "pdf") {
  const a = await loadAssets(t);
  const c = document.createElement("canvas");
  const W = a.img ? a.img.naturalWidth : t.width, H = a.img ? a.img.naturalHeight : t.height;
  c.width = W;
  c.height = H;
  drawTemplate(c.getContext("2d"), t, a, name);
  if (kind === "png") {
    const png = await new Promise((res) => c.toBlob((b) => res(b), "image/png"));
    c.width = 0;
    c.height = 0;
    return { data: new Uint8Array(await png.arrayBuffer()), type: "image/png", ext: "png" };
  }
  const jpg = await new Promise((res) => c.toBlob((b) => res(b), "image/jpeg", 0.92));
  c.width = 0;
  c.height = 0;
  const bytes = new Uint8Array(await jpg.arrayBuffer());
  if (kind === "jpg") return { data: bytes, type: "image/jpeg", ext: "jpg" };
  return { data: jpegToPdf(bytes, W, H), type: "application/pdf", ext: "pdf" };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const safeFile = (s) => String(s || "picture").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "picture";
const mb = (n) => (n / 1048576).toFixed(1) + " MB";
export default function PictureRender({ publicCode = "", templateId = "" }) {
  const isPublic = !!publicCode;
  const [tid, setTid] = useState(templateId || PICTURE_TEMPLATES[0].id);
  const t = (isPublic ? PICTURE_TEMPLATES.find((x) => x.id === templateId) : null) || PICTURE_TEMPLATES.find((x) => x.id === tid) || PICTURE_TEMPLATES[0];
  const maxNames = isPublic ? PUBLIC_MAX_NAMES : MAX_NAMES_PER_BATCH;
  const [text, setText] = useState("");
  const [toDrive, setToDrive] = useState(true);
  const [kind, setKind] = useState("pdf");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState("");
  const [log, setLog] = useState(null);
  async function loadLog() {
    if (isPublic) return;
    try {
      const r = await fetch("/api/picture-render-log", { headers: { Authorization: `Bearer ${await token()}` } });
      const j = await r.json().catch(() => ({}));
      setLog(r.ok ? { rows: j.rows || [], sheetUrl: j.sheetUrl } : { rows: [], err: j.error || `HTTP ${r.status}` });
    } catch (e) {
      setLog({ rows: [], err: e.message });
    }
  }
  useEffect(() => {
    loadLog();
  }, []);
  function downloadLogCsv() {
    const q = (v) => {
      let x = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(x)) x = "'" + x;
      return '"' + x.replace(/"/g, '""') + '"';
    };
    const lines = [["Time (Vietnam)", "Name as typed", "Who", "File", "Drive link"], ...log?.rows || []].map((r) => r.map(q).join(","));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `picture-render-names_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5e3);
  }
  const todayVn = (/* @__PURE__ */ new Date()).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  const logToday = (log?.rows || []).filter((r) => String(r[0]).startsWith(todayVn)).length;
  const logNames = new Set((log?.rows || []).map((r) => String(r[1]).trim().toLowerCase())).size;
  const previewRef = useRef(null);
  const names = Array.from(new Set(text.split("\n").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean)));
  const tooMany = names.length > maxNames;
  useEffect(() => {
    let dead = false;
    (async () => {
      const a = await loadAssets(t);
      if (dead || !previewRef.current) return;
      const c = previewRef.current;
      c.width = a.img ? a.img.naturalWidth : t.width;
      c.height = a.img ? a.img.naturalHeight : t.height;
      drawTemplate(c.getContext("2d"), t, a, names[0] || "Nguy\u1EC5n V\u0103n A");
    })().catch((e) => setMsg(e.message));
    return () => {
      dead = true;
    };
  }, [names[0], t.id]);
  async function savePreview() {
    const name = names[0] || "Nguy\u1EC5n V\u0103n A";
    setMsg("");
    try {
      const f = await renderFile(t, name, kind);
      const url = URL.createObjectURL(new Blob([f.data], { type: f.type }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeFile(name)}.${f.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5e3);
    } catch (e) {
      setMsg(e.message);
    }
  }
  async function sharePreview() {
    const name = names[0] || "Nguy\u1EC5n V\u0103n A";
    setMsg("");
    try {
      const f = await renderFile(t, name, "jpg");
      const file = new File([f.data], `${safeFile(name)}.jpg`, { type: "image/jpeg" });
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e && e.name !== "AbortError") setMsg(e.message || "Could not open the share sheet.");
    }
  }
  const canShare = typeof navigator !== "undefined" && !!navigator.canShare && (() => {
    try {
      return navigator.canShare({ files: [new File([new Uint8Array(1)], "a.jpg", { type: "image/jpeg" })] });
    } catch (e) {
      return false;
    }
  })();
  async function token() {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || "";
  }
  async function saveToDrive(blob, filename, name) {
    const auth = isPublic ? { "x-access-code": encodeURIComponent(publicCode) } : { Authorization: `Bearer ${await token()}` };
    const r = await fetch(isPublic ? "/api/picture-render-public" : "/api/picture-render", {
      method: "POST",
      headers: { ...auth, "Content-Type": blob.type, "x-filename": encodeURIComponent(filename), "x-name": encodeURIComponent(name || ""), "x-folder": encodeURIComponent(t.driveFolder) },
      body: blob
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  }
  async function run() {
    if (!names.length || busy || tooMany) return;
    setBusy(true);
    setMsg("");
    const list = names.map((n) => ({ name: n, state: "wait", drive: toDrive ? "wait" : "", note: "" }));
    setRows(list);
    const used = /* @__PURE__ */ new Map();
    const files = [];
    const uploads = [];
    let active = 0;
    const queue = [];
    const pump = () => {
      while (active < 3 && queue.length) {
        const job = queue.shift();
        active++;
        job().finally(() => {
          active--;
          pump();
        });
      }
    };
    for (let i = 0; i < list.length; i++) {
      const row = list[i];
      try {
        const base = safeFile(row.name);
        const k = (used.get(base) || 0) + 1;
        used.set(base, k);
        const f = await renderFile(t, row.name, kind);
        const fname = (k > 1 ? `${base}-${k}` : base) + "." + f.ext;
        files.push({ name: fname, data: f.data, type: f.type });
        row.state = "ok";
        if (toDrive) {
          if (f.data.length > 4.4 * 1024 * 1024) {
            row.drive = "skip";
            row.note = `too big for Drive upload (${mb(f.data.length)}) \u2014 still in the download`;
          } else {
            uploads.push(new Promise((resolve) => queue.push(async () => {
              try {
                await saveToDrive(new Blob([f.data], { type: f.type }), fname, row.name);
                row.drive = "ok";
              } catch (e) {
                row.drive = "fail";
                row.note = e.message;
              }
              setRows([...list]);
              resolve();
            })));
            pump();
          }
        }
      } catch (e) {
        row.state = "fail";
        row.note = e.message;
      }
      setRows([...list]);
      await tick();
    }
    await Promise.all(uploads);
    if (files.length === 1) {
      const url = URL.createObjectURL(new Blob([files[0].data], { type: files[0].type }));
      const a = document.createElement("a");
      a.href = url;
      a.download = files[0].name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5e3);
    } else if (files.length > 1) {
      const zip = makeZip(files.map((x) => ({ name: x.name, data: x.data })));
      const url = URL.createObjectURL(zip);
      const a = document.createElement("a");
      a.href = url;
      a.download = `picture-render_${t.id}_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1e4);
    }
    setMsg(`${files.length} of ${list.length} picture(s) rendered${files.length ? " and downloaded" : ""}.`);
    setBusy(false);
    if (toDrive) setTimeout(loadLog, 1500);
  }
  const driveFails = rows.filter((r) => r.drive === "fail" || r.drive === "skip").length;
  return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 24 } }, !isPublic && /* @__PURE__ */ React.createElement(PictureCodesPanel, null), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 800, marginBottom: 6 } }, "Picture render \u2014 ", isPublic ? t.label : /* @__PURE__ */ React.createElement("select", { value: t.id, onChange: (e) => setTid(e.target.value), style: { marginLeft: 4, padding: "3px 8px", fontSize: 13, fontWeight: 700, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit" } }, PICTURE_TEMPLATES.map((x) => /* @__PURE__ */ React.createElement("option", { key: x.id, value: x.id }, x.label)))), !isPublic && typeof window !== "undefined" && /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", margin: "0 0 8px" } }, "Public link (needs the access code): ", /* @__PURE__ */ React.createElement("b", null, window.location.origin, "/picture"), " ", /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => {
        try {
          navigator.clipboard.writeText(`${window.location.origin}/picture`);
          setMsg("Public link copied.");
        } catch (e) {
          setMsg("Could not copy \u2014 select the link and copy it.");
        }
      },
      style: { marginLeft: 6, padding: "2px 10px", fontSize: 12, fontWeight: 700, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", cursor: "pointer" }
    },
    "Copy"
  )), !isPublic && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, margin: "0 0 10px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } }, log === null ? /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)" } }, "Loading the name log\u2026") : log.err ? /* @__PURE__ */ React.createElement("span", { style: { color: "#ff9a6b" } }, "Name log not available: ", log.err) : /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, log.rows.length), " picture", log.rows.length === 1 ? "" : "s", " saved to Drive so far (", logNames, " different name", logNames === 1 ? "" : "s", "), ", /* @__PURE__ */ React.createElement("b", null, logToday), " today."), log && !log.err && log.rows.length > 0 && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: downloadLogCsv, style: { padding: "3px 10px", fontSize: 12, fontWeight: 700, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", cursor: "pointer" } }, "Download names (CSV)"), log?.sheetUrl && /* @__PURE__ */ React.createElement("a", { href: log.sheetUrl, target: "_blank", rel: "noreferrer", style: { fontSize: 12 } }, "Open the sheet")), /* @__PURE__ */ React.createElement("p", { style: { fontSize: 12, color: "var(--text-faint)", margin: "0 0 12px" } }, "Type one name per line (up to ", maxNames, "). Each name is printed at the fixed spot on the picture. One name downloads as one file, several as one zip.", toDrive ? " Pictures are also saved to the Drive folder: " : "", toDrive ? t.driveFolder : ""), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 300px", maxWidth: 420 } }, /* @__PURE__ */ React.createElement(
    "textarea",
    {
      value: text,
      onChange: (e) => setText(e.target.value),
      disabled: busy,
      rows: 10,
      placeholder: "Nguy\u1EC5n V\u0103n A\nTr\u1EA7n Th\u1ECB B\n\u2026",
      style: { width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", font: "inherit", resize: "vertical" }
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, alignItems: "center", fontSize: 13, margin: "10px 0 0" } }, /* @__PURE__ */ React.createElement("span", null, "Format:"), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 5, alignItems: "center" } }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "pr-kind", checked: kind === "pdf", onChange: () => setKind("pdf"), disabled: busy }), " PDF"), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 5, alignItems: "center" } }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "pr-kind", checked: kind === "jpg", onChange: () => setKind("jpg"), disabled: busy }), " JPG"), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 5, alignItems: "center" } }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: "pr-kind", checked: kind === "png", onChange: () => setKind("png"), disabled: busy }), " PNG")), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", gap: 8, alignItems: "center", fontSize: 13, margin: "10px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: toDrive, onChange: (e) => setToDrive(e.target.checked), disabled: busy }), " Also save to Google Drive"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: run,
      disabled: !names.length || busy || tooMany,
      style: { padding: "9px 18px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: busy ? "default" : "pointer", opacity: !names.length || busy || tooMany ? 0.5 : 1 }
    },
    busy ? "Rendering\u2026" : `Render ${names.length || ""} picture${names.length === 1 ? "" : "s"}`
  ), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: tooMany ? "#ff6b6b" : "var(--text-faint)" } }, tooMany ? `Max ${maxNames} names per batch.` : `${names.length} name${names.length === 1 ? "" : "s"}`)), msg && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13 } }, msg, driveFails ? ` ${driveFails} could not be saved to Drive (see the list).` : "")), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 280px", maxWidth: 420 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 6 } }, "Preview (first name)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", margin: "0 0 8px" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: savePreview,
      disabled: busy,
      style: { padding: "7px 14px", fontSize: 13, fontWeight: 700, borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", cursor: "pointer", opacity: busy ? 0.5 : 1 }
    },
    "Save this preview (",
    kind.toUpperCase(),
    ")"
  ), canShare && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: sharePreview,
      disabled: busy,
      style: { padding: "7px 14px", fontSize: 13, fontWeight: 700, borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-card)", color: "inherit", cursor: "pointer", opacity: busy ? 0.5 : 1 }
    },
    "Share / save to Photos"
  )), /* @__PURE__ */ React.createElement("canvas", { ref: previewRef, style: { width: "100%", height: "auto", border: "1px solid var(--border)", borderRadius: 8, background: "#111" } }))), rows.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, maxWidth: 760, fontSize: 12.5 } }, rows.map((r, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 10, padding: "4px 0", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("span", { style: { width: 22 } }, r.state === "wait" ? "\u2026" : r.state === "ok" ? "\u2705" : "\u274C"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, r.name), /* @__PURE__ */ React.createElement("span", { style: { color: r.drive === "fail" || r.drive === "skip" ? "#ff9a6b" : "var(--text-faint)" } }, r.drive === "ok" ? "Drive \u2713" : r.drive === "wait" ? "Drive \u2026" : r.drive === "fail" || r.drive === "skip" ? "Drive \u2717" : "", " ", r.note)))));
}
