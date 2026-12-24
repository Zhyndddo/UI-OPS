"use client";

import { useState } from "react";

// Round 891 — year-end pie (donut) charts, the 12-month "year wheel", and decision prompts computed from the same numbers.
// Colours: fixed order (never cycled), at most 6 slices + a grey "Khác"; every slice also carries its count and % in the legend,
// so identity is never colour alone. Text stays in ink tokens. Palette was chosen by hand (the dataviz validator script was not available here).
const ORANGE = "#ff7a1a";
const CAT = ["#ff7a1a", "#2b6cb0", "#2f9e6f", "#8e5bd6", "#d6456b", "#c9a227"];
const OTHER = "#9aa0a6";
const fmt = (n) => (n == null || n === "" ? "" : Number(n).toLocaleString("en-US"));

const polar = (cx, cy, r, deg) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
const wedge = (cx, cy, r0, r1, a0, a1) => {
  const [x0, y0] = polar(cx, cy, r1, a0), [x1, y1] = polar(cx, cy, r1, a1), [x2, y2] = polar(cx, cy, r0, a1), [x3, y3] = polar(cx, cy, r0, a0);
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${x0} ${y0} A${r1} ${r1} 0 ${big} 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 ${big} 0 ${x3} ${y3} Z`;
};

export function foldRows(rows, keep = 6) {
  const list = rows.filter((r) => (r.v || 0) > 0).sort((a, b) => b.v - a.v);
  if (list.length <= keep + 1) return list;
  const rest = list.slice(keep).reduce((t, r) => t + r.v, 0);
  return [...list.slice(0, keep), { k: "Khác", v: rest, other: true }];
}

export function Donut({ title, rows, unit = "", note }) {
  const [hi, setHi] = useState(null);
  const list = foldRows(rows);
  const total = list.reduce((t, r) => t + r.v, 0);
  if (!total) return null;
  let acc = 0;
  const slices = list.map((r, i) => { const a0 = (acc / total) * 360; acc += r.v; return { ...r, i, a0, a1: (acc / total) * 360, color: r.other ? OTHER : CAT[i % CAT.length] }; });
  const cur = hi != null ? slices[hi] : null;
  const pct = (v) => Math.round((v / total) * 1000) / 10;
  return (
    <div style={{ marginBottom: 22 }}>
      <h4 style={{ margin: "0 0 8px" }}>{title}</h4>
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <svg viewBox="0 0 200 200" width="190" height="190" role="img" aria-label={title} style={{ flex: "none" }}>
          {slices.length === 1
            ? <circle cx="100" cy="100" r="66" fill="none" strokeWidth="28" stroke={slices[0].color} onMouseEnter={() => setHi(0)} onMouseLeave={() => setHi(null)} />
            : slices.map((s) => (
              <path key={s.i} d={wedge(100, 100, 52, hi === s.i ? 84 : 80, s.a0, Math.max(s.a0 + 0.5, s.a1))} fill={s.color} style={{ stroke: "var(--bg-card)", strokeWidth: 2, cursor: "pointer", opacity: hi == null || hi === s.i ? 1 : 0.5 }}
                onMouseEnter={() => setHi(s.i)} onMouseLeave={() => setHi(null)}><title>{`${s.k}: ${fmt(s.v)}${unit} (${pct(s.v)}%)`}</title></path>
            ))}
          <text x="100" y={cur ? 94 : 100} textAnchor="middle" style={{ fill: "var(--text)", fontSize: 20, fontWeight: 800 }}>{cur ? pct(cur.v) + "%" : fmt(total)}</text>
          <text x="100" y={cur ? 112 : 118} textAnchor="middle" style={{ fill: "var(--text-faint)", fontSize: 10.5 }}>{cur ? (cur.k.length > 18 ? cur.k.slice(0, 17) + "…" : cur.k) : (unit || "tổng")}</text>
        </svg>
        <div style={{ flex: "1 1 220px", minWidth: 200 }}>
          {slices.map((s) => (
            <div key={s.i} onMouseEnter={() => setHi(s.i)} onMouseLeave={() => setHi(null)}
              style={{ display: "grid", gridTemplateColumns: "14px 1fr auto auto", gap: 8, alignItems: "center", padding: "3px 0", fontSize: 13, opacity: hi == null || hi === s.i ? 1 : 0.55 }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: s.color, display: "inline-block" }} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.k}</span>
              <b style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(s.v)}</b>
              <span style={{ color: "var(--text-faint)", fontVariantNumeric: "tabular-nums", minWidth: 44, textAlign: "right" }}>{pct(s.v)}%</span>
            </div>
          ))}
          {note && <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 6 }}>{note}</div>}
        </div>
      </div>
    </div>
  );
}

// 12 months around a circle, starting at 12 o'clock clockwise. One hue; bar length = projects in that month; the busiest month is labelled.
export function YearWheel({ title, byMonth }) {
  const [hi, setHi] = useState(null);
  const vals = Array.from({ length: 12 }, (_, i) => Number((byMonth.find((m) => m.m === i + 1) || {}).count) || 0);
  const total = vals.reduce((t, v) => t + v, 0);
  if (!total) return null;
  const max = Math.max(...vals), peak = vals.indexOf(max);
  const cur = hi != null ? hi : null;
  return (
    <div style={{ marginBottom: 22 }}>
      <h4 style={{ margin: "0 0 8px" }}>{title}</h4>
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <svg viewBox="0 0 300 300" width="280" height="280" role="img" aria-label={title} style={{ flex: "none" }}>
          {[0.5, 1].map((g) => <circle key={g} cx="150" cy="150" r={46 + g * 74} fill="none" style={{ stroke: "var(--border)", strokeWidth: 1, strokeDasharray: g === 1 ? "none" : "3 3" }} />)}
          {vals.map((v, i) => {
            const a0 = i * 30 + 2, a1 = i * 30 + 28, len = v ? Math.max(4, (v / max) * 74) : 2;
            const [lx, ly] = polar(150, 150, 142, i * 30 + 15);
            return (
              <g key={i} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} style={{ cursor: "pointer" }}>
                <path d={wedge(150, 150, 46, 46 + 74, a0, a1)} fill="transparent"><title>{`Tháng ${i + 1}: ${v} dự án`}</title></path>
                <path d={wedge(150, 150, 46, 46 + len, a0, a1)} fill={ORANGE} style={{ stroke: "var(--bg-card)", strokeWidth: 1.5, opacity: cur == null || cur === i ? (v ? 1 : 0.25) : 0.45 }} />
                <text x={lx} y={ly + 4} textAnchor="middle" style={{ fill: i === peak ? "var(--text)" : "var(--text-faint)", fontSize: 11, fontWeight: i === peak ? 800 : 500 }}>{i + 1}</text>
              </g>
            );
          })}
          <text x="150" y="146" textAnchor="middle" style={{ fill: "var(--text)", fontSize: 24, fontWeight: 800 }}>{cur != null ? vals[cur] : total}</text>
          <text x="150" y="164" textAnchor="middle" style={{ fill: "var(--text-faint)", fontSize: 11 }}>{cur != null ? `dự án · tháng ${cur + 1}` : "dự án cả năm"}</text>
        </svg>
        <div style={{ flex: "1 1 200px", fontSize: 13 }}>
          <div>Tháng đông nhất: <b>tháng {peak + 1}</b> ({max} dự án, {Math.round((max / total) * 100)}% cả năm)</div>
          <div style={{ marginTop: 6, color: "var(--text-faint)" }}>Quý 1–4: {[0, 3, 6, 9].map((s) => vals.slice(s, s + 3).reduce((t, v) => t + v, 0)).join(" · ")}</div>
          <table style={{ marginTop: 8, borderCollapse: "collapse", fontSize: 12 }}>
            <tbody>{[0, 6].map((s) => <tr key={s}>{vals.slice(s, s + 6).map((v, i) => <td key={i} style={{ padding: "2px 8px", textAlign: "center", borderBottom: "1px solid var(--border)" }}><div style={{ color: "var(--text-faint)", fontSize: 10 }}>T{s + i + 1}</div><b>{v}</b></td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// Decision prompts, every figure computed from the report data. They are prompts for the team, not conclusions.
export function yearEndInsights(data) {
  const o = data?.overview || {}, out = [];
  const total = Number(o.total) || 0;
  if (!total) return out;

  const groups = (o.groups || []).filter((g) => g.count > 0).sort((a, b) => b.count - a.count);
  if (groups.length) {
    const top = groups[0], second = groups[1];
    out.push({ title: "Thể loại: tập trung hay dàn trải", fact: `${top.k} chiếm ${top.pct}% (${top.count}/${total} dự án)${second ? `, kế tiếp ${second.k} ${second.pct}%` : ""}.`,
      decision: top.pct >= 50 ? "Một thể loại gánh hơn nửa lịch phát hành: nên chọn xem đó là thế mạnh cần đầu tư tiếp (đội ngũ, đối tác playlist) hay là rủi ro cần mở thêm 1–2 thể loại thử nghiệm." : "Danh mục khá cân bằng: có thể phân bổ ngân sách marketing theo hiệu quả từng nhóm thay vì chia đều, bắt đầu từ nhóm có stream trên mỗi dự án cao nhất." });
  }

  const by = Array.from({ length: 12 }, (_, i) => Number((o.byMonth || []).find((m) => m.m === i + 1)?.count) || 0);
  const avg = total / 12, quiet = by.map((v, i) => (v <= avg * 0.4 ? i + 1 : 0)).filter(Boolean), peak = by.indexOf(Math.max(...by)) + 1;
  const q4 = by.slice(9).reduce((t, v) => t + v, 0);
  out.push({ title: "Nhịp phát hành theo tháng", fact: `Đông nhất tháng ${peak} (${Math.max(...by)} dự án); quý 4 chiếm ${pctOf(q4, total)}%${quiet.length ? `; tháng thưa: ${quiet.join(", ")}` : ""}.`,
    decision: quiet.length ? "Dời bớt dự án từ tháng đông sang tháng thưa để tránh tắc khâu duyệt/giao hàng và không cạnh tranh sự chú ý của chính mình; lên kế hoạch nhân sự cho tháng đông từ trước." : "Lịch phát hành đều: giữ nhịp này và dành tháng đông nhất làm tháng chốt các dự án trọng điểm." });

  const eps = (Number(o.ep) || 0) + (Number(o.album) || 0);
  out.push({ title: "Cơ cấu định dạng", fact: `Single ${o.single || 0} (${pctOf(o.single || 0, total)}%) · EP ${o.ep || 0} · Album ${o.album || 0}.`,
    decision: pctOf(eps, total) < 15 ? "Phần lớn là Single: cân nhắc gom một số single cùng nghệ sĩ thành EP để tăng thời lượng nghe và doanh thu trên mỗi nghệ sĩ." : "EP/Album đã có tỷ trọng đáng kể: đo xem EP/Album có giữ được stream sau tháng đầu tốt hơn Single không, rồi quyết định tăng hay giảm." });

  const aT = Number(o.artistsTotal) || 0;
  if (aT) {
    const top3 = (data.artist?.top || []).map((a) => a.releases).sort((a, b) => b - a).slice(0, 3).reduce((t, v) => t + v, 0);
    out.push({ title: "Nghệ sĩ mới và nghệ sĩ cũ", fact: `${o.artistsNew}/${aT} nghệ sĩ là mới (${pctOf(o.artistsNew, aT)}%); 3 nghệ sĩ nhiều dự án nhất chiếm ${pctOf(top3, total)}% số dự án.`,
      decision: pctOf(o.artistsNew, aT) >= 50 ? "Tỷ lệ nghệ sĩ mới cao: ưu tiên quy trình tiếp nhận nhanh và theo dõi giữ chân (nghệ sĩ nào phát hành lần 2 trong năm sau)." : "Phần lớn là nghệ sĩ quen: quyết định có dành ngân sách tìm nghệ sĩ mới hay đào sâu hợp tác dài hạn với nhóm hiện có." });
  }

  const labels = (o.labels || []).filter((g) => g.count > 0).sort((a, b) => b.count - a.count);
  if (labels.length > 1) out.push({ title: "Phụ thuộc vào label", fact: `${labels[0].k} chiếm ${labels[0].pct}% dự án; 3 label đầu chiếm ${pctOf(labels.slice(0, 3).reduce((t, g) => t + g.count, 0), total)}%.`,
    decision: labels[0].pct >= 40 ? "Một label chiếm tỷ trọng lớn: xem xét hợp đồng/điều khoản với label đó và có kế hoạch mở rộng các label còn lại." : "Phân bổ label khá đều: có thể chuẩn hoá quy trình chung cho mọi label." });

  const st = data.lbm?.stream;
  if (st?.rows?.length && st.total) {
    const t1 = st.rows[0].streams, t10 = st.rows.slice(0, 10).reduce((t, r) => t + r.streams, 0);
    out.push({ title: "Hit dẫn dắt hay đều tay (stream LabelMaster)", fact: `Bài số 1 chiếm ${pctOf(t1, st.total)}% và top 10 chiếm ${pctOf(t10, st.total)}% tổng stream của các sản phẩm đã lấy số.`,
      decision: pctOf(t10, st.total) >= 70 ? "Doanh thu dựa vào ít hit: dồn ngân sách đẩy các bài đang chạy (playlist, quảng cáo, video ngắn), đồng thời lên kế hoạch phát hành tiếp nối cho nghệ sĩ của các bài top." : "Stream phân bố rộng: đầu tư vào danh mục dài hạn (tối ưu metadata, playlist) có hiệu quả hơn là chạy theo một bài." });
  }

  const q = data.quality;
  if (q?.checked) out.push({ title: "Chất lượng dữ liệu", fact: `${q.withGaps}/${q.checked} sản phẩm đã phát hành còn thiếu ít nhất một mục (sáng tác, lyricist, producer, mixer, thể loại, UPC, link LBM).`,
    decision: q.withGaps ? "Bổ sung trước khi chốt tính phí/chia doanh thu và trước khi nộp báo cáo năm; mỗi thiếu sót ở bản quyền sẽ làm sai báo cáo chia." : "Dữ liệu đủ: có thể dùng các biểu đồ trên làm căn cứ chính thức." });

  return out;
}
