"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../lib/AuthContext";
import { yearEndSheets } from "../../lib/yearEndSheets";
import { shortCount } from "../../lib/yearEnd";
import { Donut, YearWheel, yearEndInsights } from "../../lib/YearEndCharts";

// Round 808 — year-end wrap-up report (dev only). Builds every number from the app's own data and exports the VIEENT ON RECORD workbook.
const card = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, marginBottom: 14 };
const btn = { padding: "9px 16px", fontWeight: 800, borderRadius: 8, border: "none", background: "#ff7a1a", color: "#fff", cursor: "pointer" };
const th = { textAlign: "left", padding: "6px 10px", fontSize: 11, color: "var(--text-faint)", fontWeight: 600, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" };
const td = { padding: "6px 10px", fontSize: 13, borderBottom: "1px solid var(--border)", verticalAlign: "top" };
const tabBtn = (on) => ({ padding: "6px 12px", borderRadius: 8, border: "1px solid var(--border)", background: on ? "#ff7a1a" : "transparent", color: on ? "#fff" : "inherit", fontWeight: 700, cursor: "pointer", fontSize: 12 });

const TABS = [["overview", "Tổng quan"], ["music", "Music"], ["artist", "Artist"], ["moment", "Moment"], ["project", "Project"], ["months", "12 tháng"], ["data", "Dữ liệu"], ["visual", "Trực quan"], ["card", "Thẻ nghệ sĩ"]];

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


const ORANGE = "#ff7a1a";
const fmt = (n) => (n == null || n === "" ? "" : Number(n).toLocaleString("en-US"));

// Round 832 — one-colour horizontal bar chart (single series: no palette needed, value printed at the end of each bar, hover shows the exact number).
function Bars({ title, rows, unit = "" }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...rows.map((r) => r.v || 0));
  if (!rows.length) return null;
  return (
    <div style={{ marginBottom: 18 }}>
      <h4 style={{ margin: "0 0 8px" }}>{title}</h4>
      <div role="img" aria-label={title}>
        {rows.map((r, i) => (
          <div key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} title={`${r.k}: ${fmt(r.v)}${unit}`}
            style={{ display: "grid", gridTemplateColumns: "minmax(90px, 200px) 1fr 90px", gap: 8, alignItems: "center", padding: "3px 0", opacity: hover == null || hover === i ? 1 : 0.55 }}>
            <div style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.k}</div>
            <div style={{ background: "var(--border)", borderRadius: 4, height: 12 }}>
              <div style={{ width: `${Math.max(1, ((r.v || 0) / max) * 100)}%`, height: 12, background: ORANGE, borderRadius: "0 4px 4px 0" }} />
            </div>
            <div style={{ fontSize: 12, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.label ?? fmt(r.v)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function YearEndPage() {
  const { profile } = useAuth();
  const isDev = profile?.role === "dev";   // Round 893 — everyone signed in sees the report; only dev runs the LabelMaster stream fetch / save
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("overview");
  const [month, setMonth] = useState(1);
  // Round 892 — the last report is kept for everyone; the recalculate button blinks once it is older than 4 hours (or when nothing is saved yet)
  const [cacheInfo, setCacheInfo] = useState(null);   // { at, by } | null
  const [cacheLoaded, setCacheLoaded] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNowMs(Date.now()), 60000); return () => clearInterval(t); }, []);
  // Round 832 — LabelMaster top-stream fetch (preview first, nothing saved until confirmed)
  const [lbm, setLbm] = useState({ phase: "idle", keys: null, states: null, preview: null, msg: "", err: "" });
  const timer = useRef(null);
  const [cardArtist, setCardArtist] = useState(0);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function lbmCall(body) {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/lbm-streams", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ year, ...body }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
    return j;
  }
  async function lbmPoll(keys, tries) {
    try {
      const j = await lbmCall({ action: "poll", keys });
      if (j.ready) { setLbm((x) => ({ ...x, phase: "preview", states: j.states, preview: j.preview, msg: "" })); return; }
      if (tries > 60) throw new Error("LabelMaster chạy báo cáo quá lâu (hơn 15 phút). Thử lại sau.");
      setLbm((x) => ({ ...x, states: j.states, msg: `Đang chờ LabelMaster (lần ${tries + 1})…` }));
      timer.current = setTimeout(() => lbmPoll(keys, tries + 1), 15000);
    } catch (e) { setLbm((x) => ({ ...x, phase: "idle", err: e.message })); }
  }
  // Round 833 — on the Data tab: remember the last job. Unsaved job younger than 6 h -> resume it; otherwise just show how old the saved numbers are.
  const [lbmInfo, setLbmInfo] = useState(null);
  useEffect(() => {
    if (!isDev || tab !== "data" || !data || lbmInfo !== null || lbm.phase !== "idle") return;
    setLbmInfo(false);
    lbmCall({ action: "latest" }).then((j) => {
      setLbmInfo({ lastSaved: j.lastSaved || null, job: j.job || null });
      const job = j.job;
      if (job && !job.saved_at && Date.now() - new Date(job.started_at).getTime() < 6 * 3600 * 1000) {
        setLbm({ phase: "running", keys: job.keys, states: null, preview: null, msg: "Tiếp tục báo cáo đã gửi trước đó…", err: "" });
        lbmPoll(job.keys, 0);
      }
    }).catch(() => setLbmInfo({ lastSaved: null, job: null }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, data]);

  async function lbmStart() {
    if (timer.current) clearTimeout(timer.current);
    setLbm({ phase: "running", keys: null, states: null, preview: null, msg: "Đang gửi yêu cầu cho LabelMaster…", err: "" });
    try {
      const j = await lbmCall({ action: "start" });
      setLbm((x) => ({ ...x, keys: j.keys, msg: "Đã gửi, mỗi báo cáo cần 2–10 phút." }));
      timer.current = setTimeout(() => lbmPoll(j.keys, 0), 8000);
    } catch (e) { setLbm({ phase: "idle", keys: null, states: null, preview: null, msg: "", err: e.message }); }
  }
  async function lbmSave() {
    if (!lbm.keys) return;
    const n = ["Stream", "Short"].reduce((a, ct) => a + (lbm.preview?.[ct]?.matched?.length || 0), 0);
    if (!window.confirm(`Lưu ${n} dòng số stream của năm ${year} vào app?\nChỉ ghi bảng số stream; không đổi gì trên LabelMaster hay trên sản phẩm.`)) return;
    setLbm((x) => ({ ...x, phase: "saving", err: "" }));
    try {
      const j = await lbmCall({ action: "save", keys: lbm.keys });
      setLbm((x) => ({ ...x, phase: "done", msg: `Đã lưu ${j.saved} dòng.` }));
      load();
    } catch (e) { setLbm((x) => ({ ...x, phase: "preview", err: e.message })); }
  }

  const load = useCallback(async () => {
    setBusy(true); setErr("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/year-end", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ year }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
      setData(j);
      setCacheInfo(j._cache?.saved ? { at: j.generatedAt, by: j._cache.by } : { at: j.generatedAt, by: "", unsaved: true });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }, [year]);

  useEffect(() => {
    let dead = false;
    setCacheLoaded(false);
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(`/api/year-end?year=${year}`, { headers: { Authorization: `Bearer ${session?.access_token || ""}` }, cache: "no-store" });
        const j = await res.json().catch(() => ({}));
        if (dead) return;
        if (res.ok && j.cached?.data) { setData(j.cached.data); setCacheInfo({ at: j.cached.generatedAt, by: j.cached.by }); }
        else { setData(null); setCacheInfo(null); }
      } catch { /* no saved copy */ }
      if (!dead) setCacheLoaded(true);
    })();
    return () => { dead = true; };
  }, [year]);

  async function buildWorkbook() {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    for (const s of yearEndSheets(data)) {
      const ws = XLSX.utils.aoa_to_sheet(s.rows);
      const w = [];
      for (const r of s.rows) r.forEach((c, i) => { w[i] = Math.max(w[i] || 8, Math.min(48, String(c ?? "").length + 2)); });
      ws["!cols"] = w.map((wch) => ({ wch }));
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    }
    return { XLSX, wb };
  }

  async function exportXlsx() {
    if (!data) return;
    const { XLSX, wb } = await buildWorkbook();
    XLSX.writeFile(wb, `VIEENT_ON_RECORD_${data.year}.xlsx`);
  }

  // Round 901 — the same workbook, converted into a Google Sheet in Drive (Apps Script v21)
  const [gsheet, setGsheet] = useState({ busy: false, url: "", err: "" });
  async function exportGoogleSheet() {
    if (!data || gsheet.busy) return;
    setGsheet({ busy: true, url: "", err: "" });
    try {
      const { XLSX, wb } = await buildWorkbook();
      const xlsx = XLSX.write(wb, { type: "base64", bookType: "xlsx" });
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/year-end/sheet", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` }, body: JSON.stringify({ year: data.year, xlsx }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.url) throw new Error(j.error || `HTTP ${res.status}`);
      setGsheet({ busy: false, url: j.url, err: "" });
    } catch (e) { setGsheet({ busy: false, url: "", err: String(e.message || e) }); }
  }

  const o = data?.overview;
  const ageH = cacheInfo?.at ? (nowMs - new Date(cacheInfo.at).getTime()) / 3600000 : null;
  const stale = cacheLoaded && !busy && (!data || ageH == null || ageH > 4);

  return (
    <AppShell>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "16px 16px 40px" }}>
        <h2 style={{ margin: "0 0 4px" }}>Year-end report</h2>
        <div style={{ color: "var(--text-faint)", fontSize: 13, marginBottom: 14 }}>
          Tổng kết năm (VIEENT ON RECORD). Mọi số liệu lấy từ database của app; bấm tạo để tính lại, rồi xuất Excel. Số do app chưa lưu (Subs, Followers, sự kiện, Rising Star) để trống cho team nhập.
        </div>
        <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: 13 }}>Năm <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} style={{ width: 90, marginLeft: 6, padding: 6, borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit" }} /></label>
          <style>{"@keyframes yePulse{0%,100%{box-shadow:0 0 0 0 rgba(255,122,26,0)}50%{box-shadow:0 0 0 7px rgba(255,122,26,.35)}}@media (prefers-reduced-motion: reduce){.ye-blink{animation:none!important;outline:3px solid #ffb673}}"}</style>
          <button className={stale ? "ye-blink" : undefined} style={{ ...btn, ...(stale ? { animation: "yePulse 1.2s ease-in-out infinite" } : null) }} onClick={load} disabled={busy}>{busy ? "Đang tính…" : data ? "Tính lại" : "Tạo báo cáo"}</button>
          <button style={{ ...btn, background: data ? "#1f9d55" : "#888" }} onClick={exportXlsx} disabled={!data}>Xuất Excel</button>
          {["dev", "admin"].includes(String(profile?.role || "").toLowerCase()) && <button style={{ ...btn, background: data ? "#1a73e8" : "#888" }} onClick={exportGoogleSheet} disabled={!data || gsheet.busy}>{gsheet.busy ? "Đang tạo Google Sheet…" : "Xuất Google Sheet"}</button>}
          {gsheet.url && <a href={gsheet.url} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 700 }}>Mở Google Sheet →</a>}
          {gsheet.err && <span style={{ fontSize: 12, color: "#d33" }}>{gsheet.err}</span>}
          {data && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>Tạo lúc {data.generatedAt.slice(0, 16).replace("T", " ")} UTC{cacheInfo?.by ? ` · bởi ${cacheInfo.by}` : ""}{cacheInfo?.unsaved ? " · chưa lưu được cho người khác (chạy SQL Round 892)" : ""}</span>}
          {stale && <span style={{ fontSize: 12, fontWeight: 700, color: "#c2570c" }}>{data ? `Số liệu đã ${ageH != null ? Math.floor(ageH) : "?"} giờ chưa tính lại (quá 4 giờ) — nên bấm "Tính lại".` : "Chưa có báo cáo đã lưu — bấm \"Tạo báo cáo\"."}</span>}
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

            {tab === "data" && (
              <div style={card}>
                <h4 style={{ margin: "0 0 6px" }}>Stream từ LabelMaster (top 100 mỗi loại, năm {data.year})</h4>
                <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8 }}>
                  Dùng kết nối LabelMaster của chính bạn. Chỉ đọc báo cáo, rồi ghép với sản phẩm bằng mã LBM, UPC, hoặc tên bài + nghệ sĩ. Bạn xem trước, bấm Lưu mới ghi vào app.
                  {data.lbm?.fetchedAt ? ` Đang dùng số đã lưu lúc ${String(data.lbm.fetchedAt).slice(0, 16).replace("T", " ")} UTC (${data.lbm.releases} sản phẩm), không cần chờ; bấm lấy lại chỉ khi muốn làm mới.` : " Chưa lưu lần nào."}
                </div>
                {!isDev && <div style={{ fontSize: 12.5, marginBottom: 8 }}>Chỉ tài khoản dev mới lấy được số stream mới từ LabelMaster; bạn vẫn xem được số đã lưu.</div>}
                {isDev && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
                  <button style={btn} onClick={lbmStart} disabled={lbm.phase === "running" || lbm.phase === "saving"}>{lbm.phase === "running" ? "Đang chạy…" : data.lbm?.fetchedAt ? "Làm mới số stream từ LabelMaster" : "Lấy top stream từ LabelMaster"}</button>
                  {lbm.phase === "preview" && <button style={{ ...btn, background: "#1f9d55" }} onClick={lbmSave}>Lưu vào app</button>}
                  {lbm.msg && <span style={{ fontSize: 12 }}>{lbm.msg}</span>}
                </div>}
                {lbm.err && <div style={{ color: "#d33", fontSize: 13, marginBottom: 8 }}>{lbm.err}</div>}
                {lbm.states && lbm.phase === "running" && <div style={{ fontSize: 12, marginBottom: 8 }}>Stream: {lbm.states.Stream} · Short: {lbm.states.Short}</div>}
                {lbm.preview && ["Stream", "Short"].map((ct) => (
                  <div key={ct} style={{ marginBottom: 10 }}>
                    <b>{ct}</b>: {lbm.preview[ct].total} dòng, ghép được {lbm.preview[ct].matched.length}, chưa ghép {lbm.preview[ct].unmatchedCount ?? lbm.preview[ct].unmatched.length}
                    <Table head={["#", "Sản phẩm trong app", "Nghệ sĩ", "Streams", "Ghép bằng"]} rows={lbm.preview[ct].matched.slice(0, 15).map((m) => [m.rank, m.release.title, m.release.main_artist, fmt(m.streams), m.how])} />
                    {lbm.preview[ct].unmatched.length > 0 && <details><summary style={{ fontSize: 12, cursor: "pointer" }}>Chưa ghép ({lbm.preview[ct].unmatched.length} đầu tiên, có thể là sản phẩm không có trong app hoặc phát hành năm khác)</summary>
                      <Table head={["#", "Tên trên LBM", "Nghệ sĩ", "Streams"]} rows={lbm.preview[ct].unmatched.map((u) => [u.rank, u.title, u.artist, fmt(u.streams)])} /></details>}
                  </div>
                ))}
                <h4 style={{ margin: "14px 0 6px" }}>Dữ liệu còn thiếu ({data.quality.withGaps}/{data.quality.checked} sản phẩm đã phát hành trong năm)</h4>
                <Table head={["Trường", "Thiếu"]} rows={data.quality.perField.map((f) => [f.k, f.missing])} />
                <Table head={["DID", "Bài", "Nghệ sĩ", "Ngày", "Đang thiếu"]} rows={data.quality.rows.slice(0, 40).map((r) => [r.did, r.title, r.artist, r.date, r.missing.join(", ")])} />
                <div style={{ fontSize: 12, color: "var(--text-faint)" }}>Chỉ hiện 40 sản phẩm thiếu nhiều nhất (bảng đầy đủ nằm ở sheet "DỮ LIỆU THIẾU" khi xuất Excel). Credits thiếu của sản phẩm mới thường do sản phẩm chưa lên LabelMaster; chạy lại backfill credits sau khi LBM có dữ liệu.</div>
              </div>
            )}
            {tab === "visual" && (
              <div style={card}>
                <YearWheel title="Bánh xe 12 tháng (số dự án mỗi tháng)" byMonth={o.byMonth} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "6px 24px" }}>
                  <Donut title="Nhóm thể loại" unit="dự án" rows={o.groups.map((g) => ({ k: g.k, v: g.count }))} />
                  <Donut title="Định dạng" unit="dự án" rows={[{ k: "Single", v: o.single }, { k: "EP", v: o.ep }, { k: "Album", v: o.album }]} />
                  <Donut title="Nghệ sĩ cũ / mới" unit="nghệ sĩ" rows={[{ k: "Đã phát hành trước đó", v: o.artistsOld }, { k: "Mới", v: o.artistsNew }]} />
                  <Donut title="Label" unit="dự án" rows={(o.labels || []).map((g) => ({ k: g.k, v: g.count }))} />
                  {data.lbm?.stream?.rows?.length > 0 && <Donut title="Top 5 sản phẩm theo Stream so với phần còn lại (LabelMaster)" unit="streams" note="Chỉ gồm các sản phẩm đã lấy số ở tab Dữ liệu." rows={[...data.lbm.stream.rows.slice(0, 5).map((r) => ({ k: `${r.title} · ${r.artist}`, v: r.streams })), { k: "Phần còn lại", v: Math.max(0, (data.lbm.stream.total || 0) - data.lbm.stream.rows.slice(0, 5).reduce((t, r) => t + r.streams, 0)), other: true }]} />}
                </div>
                <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, margin: "6px 0 18px" }}>
                  <h4 style={{ margin: "0 0 4px" }}>Gợi ý quyết định từ các con số</h4>
                  <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 8 }}>Số liệu tự tính từ báo cáo hiện tại; phần "Nên cân nhắc" chỉ là gợi ý cho cuộc họp, không phải kết luận.</div>
                  {yearEndInsights(data).map((x, i) => (
                    <div key={i} style={{ padding: "8px 0", borderTop: i ? "1px solid var(--border)" : "none" }}>
                      <div style={{ fontWeight: 800, fontSize: 13.5 }}>{x.title}</div>
                      <div style={{ fontSize: 13, margin: "2px 0" }}>{x.fact}</div>
                      <div style={{ fontSize: 13, color: "var(--text-dim, var(--text-faint))" }}><b>Nên cân nhắc:</b> {x.decision}</div>
                    </div>
                  ))}
                </div>
                <Bars title="Số dự án theo tháng" rows={o.byMonth.map((m) => ({ k: `Tháng ${m.m}`, v: m.count }))} />
                <Bars title="Nhóm thể loại" rows={o.groups.map((g) => ({ k: g.k, v: g.count, label: `${g.count} (${g.pct}%)` }))} />
                <Bars title="Top 10 nghệ sĩ theo số dự án" rows={[...data.artist.top].sort((a, b) => b.releases - a.releases).slice(0, 10).map((a) => ({ k: a.name, v: a.releases }))} />
                {data.lbm?.stream?.rows?.length > 0 && <Bars title="Top 10 sản phẩm theo Stream (LabelMaster)" rows={data.lbm.stream.rows.slice(0, 10).map((r) => ({ k: `${r.title} · ${r.artist}`, v: r.streams, label: shortCount(r.streams) }))} />}
                {data.lbm?.short?.rows?.length > 0 && <Bars title="Top 10 sản phẩm theo Short (LabelMaster)" rows={data.lbm.short.rows.slice(0, 10).map((r) => ({ k: `${r.title} · ${r.artist}`, v: r.streams, label: shortCount(r.streams) }))} />}
                {!(data.lbm?.stream?.rows?.length) && <div style={{ fontSize: 12, color: "var(--text-faint)" }}>Chưa có số stream LabelMaster: vào tab "Dữ liệu" để lấy, rồi quay lại đây.</div>}
              </div>
            )}
            {tab === "card" && (() => {
              const a = data.artist.top[cardArtist] || data.artist.top[0];
              if (!a) return <div style={card}>Chưa có nghệ sĩ.</div>;
              const nm = String(a.name || "").toLowerCase();
              const songs = data.months.flatMap((m) => m.rows).filter((r) => String(r[5] || "").toLowerCase().includes(nm)).sort((x, y) => String(x[10]).localeCompare(String(y[10])));
              const lbmRows = [...(data.lbm?.stream?.rows || []), ...(data.lbm?.short?.rows || [])].filter((r) => String(r.artist || "").toLowerCase().includes(nm));
              return (
                <div>
                  <style>{"@media print { body * { visibility: hidden; } .yec-print, .yec-print * { visibility: visible; } .yec-print { position: absolute; left: 0; top: 0; width: 100%; border: none !important; } }"}</style>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
                    <select value={cardArtist} onChange={(e) => setCardArtist(Number(e.target.value))} style={{ padding: 6, borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit", maxWidth: 260 }}>
                      {data.artist.top.map((x, i) => <option key={i} value={i}>{x.n}. {x.name}</option>)}
                    </select>
                    <button style={btn} onClick={() => window.print()}>In / Lưu PDF</button>
                    <span style={{ fontSize: 12, color: "var(--text-faint)" }}>Chọn nghệ sĩ rồi In; trong hộp thoại in chọn "Lưu dưới dạng PDF" để gửi lại cho nghệ sĩ.</span>
                  </div>
                  <div className="yec-print" style={{ ...card, maxWidth: 760, background: "#fff", color: "#111" }}>
                    <div style={{ fontSize: 11, letterSpacing: 2, color: ORANGE, fontWeight: 800 }}>VIEENT ON RECORD {data.year}</div>
                    <h2 style={{ margin: "4px 0 2px", fontSize: 28 }}>{a.name}</h2>
                    <div style={{ fontSize: 13, color: "#555", marginBottom: 12 }}>{a.isNew ? "Nghệ sĩ mới của VIEENT trong năm" : "Nghệ sĩ đồng hành cùng VIEENT"}</div>
                    <div style={{ display: "flex", gap: 22, flexWrap: "wrap", marginBottom: 14 }}>
                      {[["Dự án trong năm", a.releases], ["Streams LabelMaster", a.lbmStreams ? shortCount(a.lbmStreams) : (a.lbmReleaseStreams ? shortCount(a.lbmReleaseStreams) : "")], ["Spotify monthly listeners", a.monthlyListeners ? fmt(a.monthlyListeners) : ""]].filter(([, v]) => v !== "" && v != null).map(([k, v]) => (
                        <div key={k}><div style={{ fontSize: 26, fontWeight: 800 }}>{v}</div><div style={{ fontSize: 11, color: "#555" }}>{k}</div></div>
                      ))}
                    </div>
                    {songs.length > 0 && <>
                      <div style={{ fontWeight: 700, margin: "6px 0" }}>Các dự án phát hành</div>
                      {songs.map((r, i) => <div key={i} style={{ fontSize: 13, padding: "3px 0", borderBottom: "1px solid #eee" }}>{r[10]} · {r[4]} <span style={{ color: "#777" }}>({r[2]})</span></div>)}
                    </>}
                    {lbmRows.length > 0 && <>
                      <div style={{ fontWeight: 700, margin: "12px 0 6px" }}>Số nghe nổi bật (LabelMaster, nằm trong top)</div>
                      {lbmRows.slice(0, 8).map((r, i) => <div key={i} style={{ fontSize: 13, padding: "3px 0", borderBottom: "1px solid #eee" }}>{r.title} · {shortCount(r.streams)}</div>)}
                    </>}
                  </div>
                </div>
              );
            })()}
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
