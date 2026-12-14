"use client";

import { useCallback, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../lib/AuthContext";
import { yearEndSheets } from "../../lib/yearEndSheets";
import { shortCount } from "../../lib/yearEnd";

// Round 808 — year-end wrap-up report (dev only). Builds every number from the app's own data and exports the VIEENT ON RECORD workbook.
const card = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, marginBottom: 14 };
const btn = { padding: "9px 16px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: "pointer" };
const th = { textAlign: "left", padding: "6px 10px", fontSize: 11, color: "var(--text-faint)", fontWeight: 600, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
const td = { padding: "6px 10px", fontSize: 13, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
const tabBtn = (on) => ({ padding: "6px 12px", borderRadius: 8, border: "1px solid var(--border)", background: on ? "#ff7a1a" : "transparent", color: on ? "#fff" : "inherit", fontWeight: 700, cursor: "pointer", fontSize: 12 });

const TABS = [["overview", "Tổng quan"], ["music", "Music"], ["artist", "Artist"], ["moment", "Moment"], ["project", "Project"], ["months", "12 tháng"]];

function Table({ head, rows }) {
  return (
    <div style={{ overflowX: "auto", marginBottom: 12 }}>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead><tr>{head.map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={td}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default function YearEndPage() {
  const { profile } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("overview");
  const [month, setMonth] = useState(1);

  const load = useCallback(async () => {
    setBusy(true); setErr("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/year-end", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ year }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
      setData(j);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }, [year]);

  async function exportXlsx() {
    if (!data) return;
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    for (const s of yearEndSheets(data)) {
      const ws = XLSX.utils.aoa_to_sheet(s.rows);
      const w = [];
      for (const r of s.rows) r.forEach((c, i) => { w[i] = Math.max(w[i] || 8, Math.min(48, String(c ?? "").length + 2)); });
      ws["!cols"] = w.map((wch) => ({ wch }));
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    }
    XLSX.writeFile(wb, `VIEENT_ON_RECORD_${data.year}.xlsx`);
  }

  if (profile && profile.role !== "dev") return <AppShell><div style={{ padding: 24 }}>This page is for the dev account only.</div></AppShell>;
  const o = data?.overview;

  return (
    <AppShell>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "16px 16px 40px" }}>
        <h2 style={{ margin: "0 0 4px" }}>Year-end report</h2>
        <div style={{ color: "var(--text-faint)", fontSize: 13, marginBottom: 14 }}>
          Tổng kết năm (VIEENT ON RECORD). Mọi số liệu lấy từ database của app; bấm tạo để tính lại, rồi xuất Excel. Số do app chưa lưu (Subs, Followers, sự kiện, Rising Star) để trống cho team nhập.
        </div>
        <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: 13 }}>Năm <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} style={{ width: 90, marginLeft: 6, padding: 6, borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit" }} /></label>
          <button style={btn} onClick={load} disabled={busy}>{busy ? "Đang tính…" : data ? "Tính lại" : "Tạo báo cáo"}</button>
          <button style={{ ...btn, background: data ? "#1f9d55" : "#888" }} onClick={exportXlsx} disabled={!data}>Xuất Excel</button>
          {data && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>Tạo lúc {data.generatedAt.slice(0, 16).replace("T", " ")} UTC</span>}
        </div>
        {err && <div style={{ ...card, borderColor: "#d33", color: "#d33" }}>{err}</div>}
        {data?.notes?.length > 0 && <div style={{ ...card, borderColor: "#e0a100" }}><b>Cảnh báo:</b>{data.notes.map((n, i) => <div key={i} style={{ fontSize: 12 }}>{n}</div>)}</div>}

        {data && (
          <>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {TABS.map(([k, l]) => <button key={k} style={tabBtn(tab === k)} onClick={() => setTab(k)}>{l}</button>)}
            </div>

            {tab === "overview" && (
              <div style={card}>
                <Table head={["Chỉ số", "Giá trị", "Ghi chú"]} rows={[
                  ["Tổng dự án", o.total, `Single ${o.single} · EP ${o.ep} · Album ${o.album}`],
                  ["Nghệ sĩ", o.artistsTotal, `Cũ ${o.artistsOld} · Mới ${o.artistsNew}`],
                  ["Bài trên bảng xếp hạng", o.chartTracks, "Milestone"],
                  ["Sản phẩm có playlist", o.playlistReleases, `${o.playlistMentions} lượt`],
                  ["Sản phẩm có banner / vị trí", o.placeReleases, ""],
                  ["TikTok views", shortCount(o.tiktokViews), `${shortCount(o.tiktokCreations)} creations`],
                  ["Spotify streams", shortCount(o.spotifyStreams), ""],
                  ["YouTube views", shortCount(o.youtubeViews), ""],
                ]} />
                <Table head={["Nhóm thể loại", "Dự án", "%"]} rows={o.groups.map((g) => [g.k, g.count, g.pct + "%"])} />
                <Table head={["Tháng", "Dự án"]} rows={o.byMonth.map((m) => [m.m, m.count])} />
              </div>
            )}
            {tab === "music" && (
              <div style={card}>
                <Table head={["Thể loại", "Dự án", "%"]} rows={o.genres.map((g) => [g.k, g.count, g.pct + "%"])} />
                <Table head={["EP / Album", "Loại", "Nghệ sĩ", "Ngày", "Thể loại"]} rows={data.music.eps.map((e) => [e.title, e.type, e.artist, e.date, e.genre])} />
                <Table head={["Bảng xếp hạng", "Số bài", "Hạng 1", "Hạng cao nhất", "Bài"]} rows={data.charts.map((c) => [c.chart, c.tracks, c.no1, c.bestRank, c.bestTrack])} />
              </div>
            )}
            {tab === "artist" && (
              <div style={card}>
                <Table head={["#", "Nghệ sĩ", "Dự án", "Cũ / Mới", "Spotify streams (nhập tay)", "Streams LBM", "Monthly listeners"]} rows={data.artist.top.map((a) => [a.n, a.name, a.releases, a.isNew ? "Mới" : "Cũ", a.spotifyStreams ? shortCount(a.spotifyStreams) : "", a.lbmStreams != null ? shortCount(a.lbmStreams) : "", a.monthlyListeners != null ? Number(a.monthlyListeners).toLocaleString("en-US") : ""])} />
              </div>
            )}
            {tab === "moment" && (
              <div style={card}>
                <h4 style={{ margin: "0 0 6px" }}>TikTok — {shortCount(data.moment.tiktok.total)} views</h4>
                <Table head={["Ngưỡng", "Số bài", "%"]} rows={data.moment.tiktok.thresholds.map((t) => [t.label, t.count, t.pct + "%"])} />
                <Table head={["#", "Bài", "Nghệ sĩ", "Views", "Creations", "Hạng chart"]} rows={data.moment.tiktok.rows.slice(0, 20).map((r) => [r.n, r.title, r.artist, shortCount(r.views), r.creations ? shortCount(r.creations) : "", r.chart])} />
                <h4 style={{ margin: "10px 0 6px" }}>YouTube — {shortCount(data.moment.youtube.total)} views</h4>
                <Table head={["Ngưỡng", "Số bài", "%"]} rows={data.moment.youtube.thresholds.map((t) => [t.label, t.count, t.pct + "%"])} />
                <Table head={["#", "Bài", "Nghệ sĩ", "Views", "Hạng chart"]} rows={data.moment.youtube.rows.slice(0, 20).map((r) => [r.n, r.title, r.artist, shortCount(r.views), r.chart])} />
              </div>
            )}
            {tab === "project" && (
              <div style={card}>
                <Table head={["Loại dự án", "Dự án", "%"]} rows={o.projectTypes.map((g) => [g.k, g.count, g.pct + "%"])} />
                <h4 style={{ margin: "10px 0 6px" }}>Remarkable achievement</h4>
                <Table head={["#", "Bài", "Nghệ sĩ", "Spotify", "TikTok", "YouTube", "Playlist", "Hạng chart"]} rows={data.achievements.slice(0, 20).map((a, i) => [i + 1, a.title, a.artist, a.spotify ? shortCount(a.spotify) : "", a.tiktok ? shortCount(a.tiktok) : "", a.youtube ? shortCount(a.youtube) : "", a.playlists || "", a.bestRank])} />
              </div>
            )}
            {tab === "months" && (
              <div style={card}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  {data.months.map((m) => <button key={m.m} style={tabBtn(month === m.m)} onClick={() => setMonth(m.m)}>{m.m} ({m.rows.length})</button>)}
                </div>
                <Table head={["DID", "Loại dự án", "Label", "Dự án", "Nghệ sĩ", "Feature", "Thể loại", "Ngày"]} rows={(data.months[month - 1]?.rows || []).map((r) => [r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[10]])} />
              </div>
            )}
            <div style={{ ...card, fontSize: 12 }}>
              <b>Cần nhập tay:</b>
              {data.manual.map((t, i) => <div key={i}>• {t}</div>)}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
