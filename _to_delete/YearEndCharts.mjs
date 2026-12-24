"use client";
const useState=(v)=>[v,()=>{}];
const ORANGE = "#ff7a1a";
const CAT = ["#ff7a1a", "#2b6cb0", "#2f9e6f", "#8e5bd6", "#d6456b", "#c9a227"];
const OTHER = "#9aa0a6";
const fmt = (n) => n == null || n === "" ? "" : Number(n).toLocaleString("en-US");
const polar = (cx, cy, r, deg) => {
  const a = deg * Math.PI / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};
const wedge = (cx, cy, r0, r1, a0, a1) => {
  const [x0, y0] = polar(cx, cy, r1, a0), [x1, y1] = polar(cx, cy, r1, a1), [x2, y2] = polar(cx, cy, r0, a1), [x3, y3] = polar(cx, cy, r0, a0);
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${x0} ${y0} A${r1} ${r1} 0 ${big} 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 ${big} 0 ${x3} ${y3} Z`;
};
function foldRows(rows, keep = 6) {
  const list = rows.filter((r) => (r.v || 0) > 0).sort((a, b) => b.v - a.v);
  if (list.length <= keep + 1) return list;
  const rest = list.slice(keep).reduce((t, r) => t + r.v, 0);
  return [...list.slice(0, keep), { k: "Kh\xE1c", v: rest, other: true }];
}
function Donut({ title, rows, unit = "", note }) {
  const [hi, setHi] = useState(null);
  const list = foldRows(rows);
  const total = list.reduce((t, r) => t + r.v, 0);
  if (!total) return null;
  let acc = 0;
  const slices = list.map((r, i) => {
    const a0 = acc / total * 360;
    acc += r.v;
    return { ...r, i, a0, a1: acc / total * 360, color: r.other ? OTHER : CAT[i % CAT.length] };
  });
  const cur = hi != null ? slices[hi] : null;
  const pct = (v) => Math.round(v / total * 1e3) / 10;
  return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 22 } }, /* @__PURE__ */ React.createElement("h4", { style: { margin: "0 0 8px" } }, title), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 200 200", width: "190", height: "190", role: "img", "aria-label": title, style: { flex: "none" } }, slices.length === 1 ? /* @__PURE__ */ React.createElement("circle", { cx: "100", cy: "100", r: "66", fill: "none", strokeWidth: "28", stroke: slices[0].color, onMouseEnter: () => setHi(0), onMouseLeave: () => setHi(null) }) : slices.map((s) => /* @__PURE__ */ React.createElement(
    "path",
    {
      key: s.i,
      d: wedge(100, 100, 52, hi === s.i ? 84 : 80, s.a0, Math.max(s.a0 + 0.5, s.a1)),
      fill: s.color,
      style: { stroke: "var(--bg-card)", strokeWidth: 2, cursor: "pointer", opacity: hi == null || hi === s.i ? 1 : 0.5 },
      onMouseEnter: () => setHi(s.i),
      onMouseLeave: () => setHi(null)
    },
    /* @__PURE__ */ React.createElement("title", null, `${s.k}: ${fmt(s.v)}${unit} (${pct(s.v)}%)`)
  )), /* @__PURE__ */ React.createElement("text", { x: "100", y: cur ? 94 : 100, textAnchor: "middle", style: { fill: "var(--text)", fontSize: 20, fontWeight: 800 } }, cur ? pct(cur.v) + "%" : fmt(total)), /* @__PURE__ */ React.createElement("text", { x: "100", y: cur ? 112 : 118, textAnchor: "middle", style: { fill: "var(--text-faint)", fontSize: 10.5 } }, cur ? cur.k.length > 18 ? cur.k.slice(0, 17) + "\u2026" : cur.k : unit || "t\u1ED5ng")), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 220px", minWidth: 200 } }, slices.map((s) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: s.i,
      onMouseEnter: () => setHi(s.i),
      onMouseLeave: () => setHi(null),
      style: { display: "grid", gridTemplateColumns: "14px 1fr auto auto", gap: 8, alignItems: "center", padding: "3px 0", fontSize: 13, opacity: hi == null || hi === s.i ? 1 : 0.55 }
    },
    /* @__PURE__ */ React.createElement("span", { style: { width: 12, height: 12, borderRadius: 3, background: s.color, display: "inline-block" } }),
    /* @__PURE__ */ React.createElement("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, s.k),
    /* @__PURE__ */ React.createElement("b", { style: { fontVariantNumeric: "tabular-nums" } }, fmt(s.v)),
    /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-faint)", fontVariantNumeric: "tabular-nums", minWidth: 44, textAlign: "right" } }, pct(s.v), "%")
  )), note && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "var(--text-faint)", marginTop: 6 } }, note))));
}
function YearWheel({ title, byMonth }) {
  const [hi, setHi] = useState(null);
  const vals = Array.from({ length: 12 }, (_, i) => Number((byMonth.find((m) => m.m === i + 1) || {}).count) || 0);
  const total = vals.reduce((t, v) => t + v, 0);
  if (!total) return null;
  const max = Math.max(...vals), peak = vals.indexOf(max);
  const cur = hi != null ? hi : null;
  return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 22 } }, /* @__PURE__ */ React.createElement("h4", { style: { margin: "0 0 8px" } }, title), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 300 300", width: "280", height: "280", role: "img", "aria-label": title, style: { flex: "none" } }, [0.5, 1].map((g) => /* @__PURE__ */ React.createElement("circle", { key: g, cx: "150", cy: "150", r: 46 + g * 74, fill: "none", style: { stroke: "var(--border)", strokeWidth: 1, strokeDasharray: g === 1 ? "none" : "3 3" } })), vals.map((v, i) => {
    const a0 = i * 30 + 2, a1 = i * 30 + 28, len = v ? Math.max(4, v / max * 74) : 2;
    const [lx, ly] = polar(150, 150, 142, i * 30 + 15);
    return /* @__PURE__ */ React.createElement("g", { key: i, onMouseEnter: () => setHi(i), onMouseLeave: () => setHi(null), style: { cursor: "pointer" } }, /* @__PURE__ */ React.createElement("path", { d: wedge(150, 150, 46, 46 + 74, a0, a1), fill: "transparent" }, /* @__PURE__ */ React.createElement("title", null, `Th\xE1ng ${i + 1}: ${v} d\u1EF1 \xE1n`)), /* @__PURE__ */ React.createElement("path", { d: wedge(150, 150, 46, 46 + len, a0, a1), fill: ORANGE, style: { stroke: "var(--bg-card)", strokeWidth: 1.5, opacity: cur == null || cur === i ? v ? 1 : 0.25 : 0.45 } }), /* @__PURE__ */ React.createElement("text", { x: lx, y: ly + 4, textAnchor: "middle", style: { fill: i === peak ? "var(--text)" : "var(--text-faint)", fontSize: 11, fontWeight: i === peak ? 800 : 500 } }, i + 1));
  }), /* @__PURE__ */ React.createElement("text", { x: "150", y: "146", textAnchor: "middle", style: { fill: "var(--text)", fontSize: 24, fontWeight: 800 } }, cur != null ? vals[cur] : total), /* @__PURE__ */ React.createElement("text", { x: "150", y: "164", textAnchor: "middle", style: { fill: "var(--text-faint)", fontSize: 11 } }, cur != null ? `d\u1EF1 \xE1n \xB7 th\xE1ng ${cur + 1}` : "d\u1EF1 \xE1n c\u1EA3 n\u0103m")), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 200px", fontSize: 13 } }, /* @__PURE__ */ React.createElement("div", null, "Th\xE1ng \u0111\xF4ng nh\u1EA5t: ", /* @__PURE__ */ React.createElement("b", null, "th\xE1ng ", peak + 1), " (", max, " d\u1EF1 \xE1n, ", Math.round(max / total * 100), "% c\u1EA3 n\u0103m)"), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, color: "var(--text-faint)" } }, "Qu\xFD 1\u20134: ", [0, 3, 6, 9].map((s) => vals.slice(s, s + 3).reduce((t, v) => t + v, 0)).join(" \xB7 ")), /* @__PURE__ */ React.createElement("table", { style: { marginTop: 8, borderCollapse: "collapse", fontSize: 12 } }, /* @__PURE__ */ React.createElement("tbody", null, [0, 6].map((s) => /* @__PURE__ */ React.createElement("tr", { key: s }, vals.slice(s, s + 6).map((v, i) => /* @__PURE__ */ React.createElement("td", { key: i, style: { padding: "2px 8px", textAlign: "center", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)", fontSize: 10 } }, "T", s + i + 1), /* @__PURE__ */ React.createElement("b", null, v))))))))));
}
const pctOf = (a, b) => b ? Math.round(a / b * 100) : 0;
function yearEndInsights(data) {
  const o = data?.overview || {}, out = [];
  const total = Number(o.total) || 0;
  if (!total) return out;
  const groups = (o.groups || []).filter((g) => g.count > 0).sort((a, b) => b.count - a.count);
  if (groups.length) {
    const top = groups[0], second = groups[1];
    out.push({
      title: "Th\u1EC3 lo\u1EA1i: t\u1EADp trung hay d\xE0n tr\u1EA3i",
      fact: `${top.k} chi\u1EBFm ${top.pct}% (${top.count}/${total} d\u1EF1 \xE1n)${second ? `, k\u1EBF ti\u1EBFp ${second.k} ${second.pct}%` : ""}.`,
      decision: top.pct >= 50 ? "M\u1ED9t th\u1EC3 lo\u1EA1i g\xE1nh h\u01A1n n\u1EEDa l\u1ECBch ph\xE1t h\xE0nh: n\xEAn ch\u1ECDn xem \u0111\xF3 l\xE0 th\u1EBF m\u1EA1nh c\u1EA7n \u0111\u1EA7u t\u01B0 ti\u1EBFp (\u0111\u1ED9i ng\u0169, \u0111\u1ED1i t\xE1c playlist) hay l\xE0 r\u1EE7i ro c\u1EA7n m\u1EDF th\xEAm 1\u20132 th\u1EC3 lo\u1EA1i th\u1EED nghi\u1EC7m." : "Danh m\u1EE5c kh\xE1 c\xE2n b\u1EB1ng: c\xF3 th\u1EC3 ph\xE2n b\u1ED5 ng\xE2n s\xE1ch marketing theo hi\u1EC7u qu\u1EA3 t\u1EEBng nh\xF3m thay v\xEC chia \u0111\u1EC1u, b\u1EAFt \u0111\u1EA7u t\u1EEB nh\xF3m c\xF3 stream tr\xEAn m\u1ED7i d\u1EF1 \xE1n cao nh\u1EA5t."
    });
  }
  const by = Array.from({ length: 12 }, (_, i) => Number((o.byMonth || []).find((m) => m.m === i + 1)?.count) || 0);
  const avg = total / 12, quiet = by.map((v, i) => v <= avg * 0.4 ? i + 1 : 0).filter(Boolean), peak = by.indexOf(Math.max(...by)) + 1;
  const q4 = by.slice(9).reduce((t, v) => t + v, 0);
  out.push({
    title: "Nh\u1ECBp ph\xE1t h\xE0nh theo th\xE1ng",
    fact: `\u0110\xF4ng nh\u1EA5t th\xE1ng ${peak} (${Math.max(...by)} d\u1EF1 \xE1n); qu\xFD 4 chi\u1EBFm ${pctOf(q4, total)}%${quiet.length ? `; th\xE1ng th\u01B0a: ${quiet.join(", ")}` : ""}.`,
    decision: quiet.length ? "D\u1EDDi b\u1EDBt d\u1EF1 \xE1n t\u1EEB th\xE1ng \u0111\xF4ng sang th\xE1ng th\u01B0a \u0111\u1EC3 tr\xE1nh t\u1EAFc kh\xE2u duy\u1EC7t/giao h\xE0ng v\xE0 kh\xF4ng c\u1EA1nh tranh s\u1EF1 ch\xFA \xFD c\u1EE7a ch\xEDnh m\xECnh; l\xEAn k\u1EBF ho\u1EA1ch nh\xE2n s\u1EF1 cho th\xE1ng \u0111\xF4ng t\u1EEB tr\u01B0\u1EDBc." : "L\u1ECBch ph\xE1t h\xE0nh \u0111\u1EC1u: gi\u1EEF nh\u1ECBp n\xE0y v\xE0 d\xE0nh th\xE1ng \u0111\xF4ng nh\u1EA5t l\xE0m th\xE1ng ch\u1ED1t c\xE1c d\u1EF1 \xE1n tr\u1ECDng \u0111i\u1EC3m."
  });
  const eps = (Number(o.ep) || 0) + (Number(o.album) || 0);
  out.push({
    title: "C\u01A1 c\u1EA5u \u0111\u1ECBnh d\u1EA1ng",
    fact: `Single ${o.single || 0} (${pctOf(o.single || 0, total)}%) \xB7 EP ${o.ep || 0} \xB7 Album ${o.album || 0}.`,
    decision: pctOf(eps, total) < 15 ? "Ph\u1EA7n l\u1EDBn l\xE0 Single: c\xE2n nh\u1EAFc gom m\u1ED9t s\u1ED1 single c\xF9ng ngh\u1EC7 s\u0129 th\xE0nh EP \u0111\u1EC3 t\u0103ng th\u1EDDi l\u01B0\u1EE3ng nghe v\xE0 doanh thu tr\xEAn m\u1ED7i ngh\u1EC7 s\u0129." : "EP/Album \u0111\xE3 c\xF3 t\u1EF7 tr\u1ECDng \u0111\xE1ng k\u1EC3: \u0111o xem EP/Album c\xF3 gi\u1EEF \u0111\u01B0\u1EE3c stream sau th\xE1ng \u0111\u1EA7u t\u1ED1t h\u01A1n Single kh\xF4ng, r\u1ED3i quy\u1EBFt \u0111\u1ECBnh t\u0103ng hay gi\u1EA3m."
  });
  const aT = Number(o.artistsTotal) || 0;
  if (aT) {
    const top3 = (data.artist?.top || []).map((a) => a.releases).sort((a, b) => b - a).slice(0, 3).reduce((t, v) => t + v, 0);
    out.push({
      title: "Ngh\u1EC7 s\u0129 m\u1EDBi v\xE0 ngh\u1EC7 s\u0129 c\u0169",
      fact: `${o.artistsNew}/${aT} ngh\u1EC7 s\u0129 l\xE0 m\u1EDBi (${pctOf(o.artistsNew, aT)}%); 3 ngh\u1EC7 s\u0129 nhi\u1EC1u d\u1EF1 \xE1n nh\u1EA5t chi\u1EBFm ${pctOf(top3, total)}% s\u1ED1 d\u1EF1 \xE1n.`,
      decision: pctOf(o.artistsNew, aT) >= 50 ? "T\u1EF7 l\u1EC7 ngh\u1EC7 s\u0129 m\u1EDBi cao: \u01B0u ti\xEAn quy tr\xECnh ti\u1EBFp nh\u1EADn nhanh v\xE0 theo d\xF5i gi\u1EEF ch\xE2n (ngh\u1EC7 s\u0129 n\xE0o ph\xE1t h\xE0nh l\u1EA7n 2 trong n\u0103m sau)." : "Ph\u1EA7n l\u1EDBn l\xE0 ngh\u1EC7 s\u0129 quen: quy\u1EBFt \u0111\u1ECBnh c\xF3 d\xE0nh ng\xE2n s\xE1ch t\xECm ngh\u1EC7 s\u0129 m\u1EDBi hay \u0111\xE0o s\xE2u h\u1EE3p t\xE1c d\xE0i h\u1EA1n v\u1EDBi nh\xF3m hi\u1EC7n c\xF3."
    });
  }
  const labels = (o.labels || []).filter((g) => g.count > 0).sort((a, b) => b.count - a.count);
  if (labels.length > 1) out.push({
    title: "Ph\u1EE5 thu\u1ED9c v\xE0o label",
    fact: `${labels[0].k} chi\u1EBFm ${labels[0].pct}% d\u1EF1 \xE1n; 3 label \u0111\u1EA7u chi\u1EBFm ${pctOf(labels.slice(0, 3).reduce((t, g) => t + g.count, 0), total)}%.`,
    decision: labels[0].pct >= 40 ? "M\u1ED9t label chi\u1EBFm t\u1EF7 tr\u1ECDng l\u1EDBn: xem x\xE9t h\u1EE3p \u0111\u1ED3ng/\u0111i\u1EC1u kho\u1EA3n v\u1EDBi label \u0111\xF3 v\xE0 c\xF3 k\u1EBF ho\u1EA1ch m\u1EDF r\u1ED9ng c\xE1c label c\xF2n l\u1EA1i." : "Ph\xE2n b\u1ED5 label kh\xE1 \u0111\u1EC1u: c\xF3 th\u1EC3 chu\u1EA9n ho\xE1 quy tr\xECnh chung cho m\u1ECDi label."
  });
  const st = data.lbm?.stream;
  if (st?.rows?.length && st.total) {
    const t1 = st.rows[0].streams, t10 = st.rows.slice(0, 10).reduce((t, r) => t + r.streams, 0);
    out.push({
      title: "Hit d\u1EABn d\u1EAFt hay \u0111\u1EC1u tay (stream LabelMaster)",
      fact: `B\xE0i s\u1ED1 1 chi\u1EBFm ${pctOf(t1, st.total)}% v\xE0 top 10 chi\u1EBFm ${pctOf(t10, st.total)}% t\u1ED5ng stream c\u1EE7a c\xE1c s\u1EA3n ph\u1EA9m \u0111\xE3 l\u1EA5y s\u1ED1.`,
      decision: pctOf(t10, st.total) >= 70 ? "Doanh thu d\u1EF1a v\xE0o \xEDt hit: d\u1ED3n ng\xE2n s\xE1ch \u0111\u1EA9y c\xE1c b\xE0i \u0111ang ch\u1EA1y (playlist, qu\u1EA3ng c\xE1o, video ng\u1EAFn), \u0111\u1ED3ng th\u1EDDi l\xEAn k\u1EBF ho\u1EA1ch ph\xE1t h\xE0nh ti\u1EBFp n\u1ED1i cho ngh\u1EC7 s\u0129 c\u1EE7a c\xE1c b\xE0i top." : "Stream ph\xE2n b\u1ED1 r\u1ED9ng: \u0111\u1EA7u t\u01B0 v\xE0o danh m\u1EE5c d\xE0i h\u1EA1n (t\u1ED1i \u01B0u metadata, playlist) c\xF3 hi\u1EC7u qu\u1EA3 h\u01A1n l\xE0 ch\u1EA1y theo m\u1ED9t b\xE0i."
    });
  }
  const q = data.quality;
  if (q?.checked) out.push({
    title: "Ch\u1EA5t l\u01B0\u1EE3ng d\u1EEF li\u1EC7u",
    fact: `${q.withGaps}/${q.checked} s\u1EA3n ph\u1EA9m \u0111\xE3 ph\xE1t h\xE0nh c\xF2n thi\u1EBFu \xEDt nh\u1EA5t m\u1ED9t m\u1EE5c (s\xE1ng t\xE1c, lyricist, producer, mixer, th\u1EC3 lo\u1EA1i, UPC, link LBM).`,
    decision: q.withGaps ? "B\u1ED5 sung tr\u01B0\u1EDBc khi ch\u1ED1t t\xEDnh ph\xED/chia doanh thu v\xE0 tr\u01B0\u1EDBc khi n\u1ED9p b\xE1o c\xE1o n\u0103m; m\u1ED7i thi\u1EBFu s\xF3t \u1EDF b\u1EA3n quy\u1EC1n s\u1EBD l\xE0m sai b\xE1o c\xE1o chia." : "D\u1EEF li\u1EC7u \u0111\u1EE7: c\xF3 th\u1EC3 d\xF9ng c\xE1c bi\u1EC3u \u0111\u1ED3 tr\xEAn l\xE0m c\u0103n c\u1EE9 ch\xEDnh th\u1EE9c."
  });
  return out;
}
export {
  Donut,
  YearWheel,
  foldRows,
  yearEndInsights
};
