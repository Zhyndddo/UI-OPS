"use client";
import DateInput from "../../lib/DateInput";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";
import { fmtDate, uploadPercent, isBookingDone } from "../../lib/helpers";
import { MARKETING_CHECKLIST_FIELDS } from "../../lib/GateFields";
import { localDateStr } from "../../lib/releaseDateHighlight";
import SearchBox, { matchesQuery } from "../../lib/SearchBox";
import styles from "../shared.module.css";
import LoadingSkeleton from "../../lib/LoadingSkeleton";
import ReleaseKanban from "../../lib/ReleaseKanban";
const MS_DAY = 24 * 60 * 60 * 1e3;
const GATE_LABELS_LOCAL = { false: "No", true: "Yes", update: "TBU" };
const DATA_META_FIELDS = [
  ["meta_audio", "Audio"],
  ["meta_artwork", "Artwork"],
  ["meta_working_files", "Working Files"],
  ["meta_lyric", "Lyric"],
  ["meta_mv", "MV"],
  ["meta_doc", "Metadata"]
];
const DATA_PROGRESS_FIELDS = [...DATA_META_FIELDS, ...MARKETING_CHECKLIST_FIELDS.map(([k, l]) => [k, l])];
function computeDataProgress(release) {
  const done = DATA_PROGRESS_FIELDS.filter(([k]) => release[k] === "true").length;
  const percent = Math.round(done / DATA_PROGRESS_FIELDS.length * 100);
  const details = DATA_PROGRESS_FIELDS.map(([k, l]) => ({ label: l, value: GATE_LABELS_LOCAL[release[k] || "false"] }));
  return { percent, details };
}
function computeOperationProgress(release) {
  const percent = uploadPercent(release);
  const keys = [
    ["link_lbm", "LBM Link"],
    ["link_share", "Share Link"],
    ["smartlink", "Smartlink"]
  ];
  if (release.gate_pre_order === "true") keys.push(["link_preorder", "Pre-order Link"]);
  const details = keys.map(([k, l]) => ({ label: l, value: release[k] ? "Filled" : "Empty" }));
  return { percent, details };
}
function computeMarketingProgress(release, joins) {
  const booking = joins.bookingByRelease[release.id] || { total: 0, done: 0 };
  const pitchRequested = release.gate_pitching === "true";
  const pitchTicket = joins.pitchingByDid[release.did];
  const total = booking.total + (pitchRequested ? 1 : 0);
  const done = booking.done + (pitchRequested && pitchTicket?.status === "COMPLETE" ? 1 : 0);
  const percent = total > 0 ? Math.round(done / total * 100) : 0;
  const details = [
    { label: "Booking Entries", value: booking.total ? `${booking.done}/${booking.total} done` : "None" },
    {
      label: "Pitching",
      value: !pitchRequested ? "Not requested" : pitchTicket?.status === "COMPLETE" ? "Complete" : pitchTicket ? `In progress (${pitchTicket.status})` : "Requested, no ticket yet"
    }
  ];
  return { percent, details };
}
function computeLegalProgress(release, joins) {
  const ticket = joins.phuLucByDid[release.did];
  const fields = [
    { label: "M\xE3 PL", value: ticket?.data?.maPL || "" },
    { label: "VCPMC \u0110\u1ED9c Quy\u1EC1n", value: ticket?.data?.vcpmcDocQuyen ? "Yes" : "" },
    { label: "Gi\xE1 Tr\u1ECB Ph\u1EE5 L\u1EE5c", value: release.phu_luc_gia_tri || "" },
    { label: "Link Ph\u1EE5 L\u1EE5c", value: release.link_phu_luc || "" },
    { label: "Ng\xE0y G\u1EEDi", value: release.phu_luc_ngay_gui || "" },
    { label: "Ng\xE0y K\xFD", value: release.phu_luc_ngay_ky || "" }
  ];
  const done = fields.filter((f) => f.value).length;
  const percent = Math.round(done / fields.length * 100);
  const details = fields.map((f) => ({ label: f.label, value: f.value || "Not set" }));
  return { percent, details };
}
function TeamPill({ label, percent, details }) {
  const [hoverEl, setHoverEl] = useState(null);
  const [pos, setPos] = useState(null);
  function handleEnter(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = 220;
    const left = Math.min(rect.left, window.innerWidth - width - 8);
    setPos({ top: rect.bottom + 6, left: Math.max(8, left) });
    setHoverEl(true);
  }
  const pct = Number(percent) || 0;
  const tone = pct >= 100 ? { bg: "rgba(148,163,184,0.18)", fg: "#94a3b8" } : pct > 0 ? { bg: "rgba(250,204,21,0.18)", fg: "#facc15" } : { bg: "rgba(249,115,22,0.20)", fg: "#fb923c" };
  return /* @__PURE__ */ React.createElement(
    "span",
    {
      onMouseEnter: handleEnter,
      onMouseLeave: () => setHoverEl(false),
      style: {
        display: "inline-flex",
        alignItems: "center",
        fontSize: 10,
        fontWeight: 700,
        padding: "2px 6px",
        borderRadius: 4,
        background: tone.bg,
        color: tone.fg,
        position: "relative"
      }
    },
    label,
    " ",
    percent,
    "%",
    hoverEl && pos && /* @__PURE__ */ React.createElement(
      "div",
      {
        onClick: (e) => e.preventDefault(),
        style: {
          position: "fixed",
          top: pos.top,
          left: pos.left,
          width: 220,
          zIndex: 300,
          background: "var(--bg-card)",
          border: "1px solid var(--border-strong)",
          borderRadius: 8,
          padding: 10,
          boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
          textAlign: "left"
        }
      },
      /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--accent)", marginBottom: 6, textTransform: "uppercase" } }, label, " \u2014 ", percent, "%"),
      details.map((d, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, color: "var(--text-muted)", marginBottom: 2 } }, /* @__PURE__ */ React.createElement("span", null, d.label), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text)", fontWeight: 600, textAlign: "right" } }, d.value)))
    )
  );
}
function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return d;
}
function addDays(date, n) {
  return new Date(date.getTime() + n * MS_DAY);
}
function fmtRange(start, end) {
  const opts = { day: "2-digit", month: "2-digit" };
  return `${start.toLocaleDateString("vi-VN", opts)} \u2013 ${end.toLocaleDateString("vi-VN", opts)}`;
}
function ReleaseCard({ r, joins }) {
  const dataP = computeDataProgress(r);
  const opsP = computeOperationProgress(r);
  const mktP = computeMarketingProgress(r, joins);
  const legalP = computeLegalProgress(r, joins);
  const typeTag = r.single_album_ep === "EP" ? "EP" : r.single_album_ep === "Album" ? "Album" : /kho\s*nh[aạ]c/i.test(r.project_type || "") ? "Kho nh\u1EA1c" : "";
  return /* @__PURE__ */ React.createElement(
    Link,
    {
      href: `/releases/${r.id}`,
      style: {
        display: "block",
        position: "relative",
        background: "var(--bg)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "8px 10px",
        textDecoration: "none",
        color: "var(--text)"
      }
    },
    typeTag && /* @__PURE__ */ React.createElement("span", { title: typeTag, style: { position: "absolute", top: 0, right: 0, padding: "1px 6px", fontSize: 9, fontWeight: 800, letterSpacing: 0.4, textTransform: "uppercase", color: "#fff", background: typeTag === "Album" ? "#7b3fe4" : typeTag === "EP" ? "#d6684a" : "#2a8c6a", borderRadius: "0 6px 0 6px" } }, typeTag),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, paddingRight: typeTag ? 44 : 0 } }, r.title || "\u2014"),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)" } }, r.main_artist || "\u2014"),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-faint)", marginTop: 2 } }, fmtDate(r.release_date), " \xB7 ", r.did || "\u2014"),
    /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginTop: 2 } }, r.project_type || "No Package Yet"),
    /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 } }, /* @__PURE__ */ React.createElement(TeamPill, { label: "Data", percent: dataP.percent, details: dataP.details }), /* @__PURE__ */ React.createElement(TeamPill, { label: "Ops", percent: opsP.percent, details: opsP.details }), /* @__PURE__ */ React.createElement(TeamPill, { label: "Mkt", percent: mktP.percent, details: mktP.details }), /* @__PURE__ */ React.createElement(TeamPill, { label: "Legal", percent: legalP.percent, details: legalP.details }))
  );
}
export default function CalendarPage() {
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teamJoins, setTeamJoins] = useState({ bookingByRelease: {}, pitchingByDid: {}, phuLucByDid: {} });
  const [query, setQuery] = useState("");
  const [view, setView] = useState("calendar");
  const [day, setDay] = useState(localDateStr(/* @__PURE__ */ new Date()));
  const [dayReleases, setDayReleases] = useState([]);
  const [dayJoins, setDayJoins] = useState({ bookingByRelease: {}, pitchingByDid: {}, phuLucByDid: {} });
  const [dayLoading, setDayLoading] = useState(false);
  useEffect(() => {
    if (view !== "day" || !supabase || !day) return;
    let alive = true;
    (async () => {
      setDayLoading(true);
      const { data } = await supabase.from("releases").select(
        "id, did, title, main_artist, project_type, release_date, release_category, single_album_ep, meta_audio, meta_artwork, meta_working_files, meta_lyric, meta_mv, meta_doc, gate_artist_profile, gate_artist_photo, gate_project_proposal, gate_pitching, gate_pre_order, link_lbm, link_share, smartlink, link_preorder, phu_luc_gia_tri, link_phu_luc, phu_luc_ngay_gui, phu_luc_ngay_ky"
      ).is("cancelled_at", null).eq("release_date", day).order("title");
      const rows = data || [];
      const joins = await loadTeamJoins(rows);
      if (!alive) return;
      setDayReleases(rows);
      setDayJoins(joins);
      setDayLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [view, day]);
  const shiftDay = (n) => {
    const [y, m, d] = day.split("-").map(Number);
    setDay(localDateStr(new Date(y, m - 1, d + n)));
  };
  const weeks = useMemo(() => {
    const thisStart = startOfWeek(/* @__PURE__ */ new Date());
    return [
      { key: "last", label: "Last Week", start: addDays(thisStart, -7) },
      { key: "this", label: "This Week", start: thisStart },
      { key: "next", label: "Next Week", start: addDays(thisStart, 7) }
    ].map((w) => ({ ...w, end: addDays(w.start, 6) }));
  }, []);
  useEffect(() => {
    if (!supabase || weeks.length === 0) return;
    const rangeStart = weeks[0].start;
    const rangeEnd = addDays(weeks[weeks.length - 1].end, 1);
    (async () => {
      setLoading(true);
      const { data } = await supabase.from("releases").select(
        "id, did, title, main_artist, project_type, release_date, release_category, single_album_ep, meta_audio, meta_artwork, meta_working_files, meta_lyric, meta_mv, meta_doc, gate_artist_profile, gate_artist_photo, gate_project_proposal, gate_pitching, gate_pre_order, link_lbm, link_share, smartlink, link_preorder, phu_luc_gia_tri, link_phu_luc, phu_luc_ngay_gui, phu_luc_ngay_ky"
      ).is("cancelled_at", null).gte("release_date", localDateStr(rangeStart)).lt("release_date", localDateStr(rangeEnd)).order("release_date");
      const rows = data || [];
      setReleases(rows);
      setTeamJoins(await loadTeamJoins(rows));
      setLoading(false);
    })();
  }, []);
  async function loadTeamJoins(rows) {
    const releaseIds = rows.map((r) => r.id);
    const dids = rows.map((r) => r.did).filter(Boolean);
    if (!supabase || releaseIds.length === 0) return { bookingByRelease: {}, pitchingByDid: {}, phuLucByDid: {} };
    const [bookingsResult, tabsResult] = await Promise.all([
      supabase.from("media_booking_entries").select("release_id, status").in("release_id", releaseIds),
      supabase.from("ticket_tabs").select("id, key").in("key", ["pitching", "phu_luc"])
    ]);
    const bookingByRelease = {};
    (bookingsResult.data || []).forEach((b) => {
      if (!bookingByRelease[b.release_id]) bookingByRelease[b.release_id] = { total: 0, done: 0 };
      bookingByRelease[b.release_id].total++;
      if (isBookingDone(b.status)) bookingByRelease[b.release_id].done++;
    });
    const tabByKey = {};
    (tabsResult.data || []).forEach((t) => tabByKey[t.key] = t);
    const pitchingByDid = {};
    const phuLucByDid = {};
    if (dids.length) {
      const [pitchingRes, phuLucRes] = await Promise.all([
        tabByKey.pitching ? supabase.from("tickets").select("status, data").eq("tab_id", tabByKey.pitching.id).is("deleted_at", null).filter("data->>releaseId", "in", `(${dids.join(",")})`) : Promise.resolve({ data: [] }),
        tabByKey.phu_luc ? supabase.from("tickets").select("data").eq("tab_id", tabByKey.phu_luc.id).is("deleted_at", null).filter("data->>releaseId", "in", `(${dids.join(",")})`) : Promise.resolve({ data: [] })
      ]);
      (pitchingRes.data || []).forEach((t) => {
        const did = t.data?.releaseId;
        if (did) pitchingByDid[did] = t;
      });
      (phuLucRes.data || []).forEach((t) => {
        const did = t.data?.releaseId;
        if (did) phuLucByDid[did] = t;
      });
    }
    return { bookingByRelease, pitchingByDid, phuLucByDid };
  }
  function releasesForWeek(week) {
    return releases.filter((r) => {
      if (!r.release_date) return false;
      const day2 = String(r.release_date).slice(0, 10);
      return day2 >= localDateStr(week.start) && day2 <= localDateStr(week.end);
    }).filter((r) => matchesQuery(r, query));
  }
  function dateGroups(weekReleases) {
    const groups = {};
    weekReleases.forEach((r) => {
      const date = r.release_date || "\u2014";
      if (!groups[date]) groups[date] = [];
      groups[date].push(r);
    });
    Object.keys(groups).forEach((date) => {
      groups[date].sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    });
    return Object.keys(groups).sort((a, b) => a === "\u2014" ? 1 : b === "\u2014" ? -1 : new Date(b) - new Date(a)).map((date) => ({ date, items: groups[date] }));
  }
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container, style: { maxWidth: 1400 } }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Overview"), /* @__PURE__ */ React.createElement("h1", { className: styles.title }, "Calendar"), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 12, marginTop: -16, marginBottom: 24 } }, "Releases by release date \u2014 last, this, and next week, grouped by date. Each card shows its package/stage."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 16 } }, [["calendar", "Calendar"], ["day", "Day"], ["kanban", "Kanban"]].map(([k, l]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: k,
      type: "button",
      onClick: () => setView(k),
      className: `${styles.tabBtn} ${view === k ? styles.tabBtnActive : ""}`,
      style: { border: view === k ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: view === k ? "rgba(255,107,26,0.1)" : "transparent" }
    },
    l
  ))), view === "kanban" ? /* @__PURE__ */ React.createElement(ReleaseKanban, null) : view === "day" ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => shiftDay(-1) }, "\u2039"), /* @__PURE__ */ React.createElement(DateInput, { className: styles.input, style: { maxWidth: 170 }, value: day, onChange: (e) => e.target.value && setDay(e.target.value) }), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => shiftDay(1) }, "\u203A"), /* @__PURE__ */ React.createElement("button", { type: "button", className: styles.btnSecondary, onClick: () => setDay(localDateStr(/* @__PURE__ */ new Date())) }, "H\xF4m nay"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, fmtDate(day), " \xB7 ", dayReleases.filter((r) => matchesQuery(r, query)).length, " release")), /* @__PURE__ */ React.createElement(SearchBox, { value: query, onChange: setQuery, placeholder: "Search this list\u2026" }), dayLoading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : dayReleases.filter((r) => matchesQuery(r, query)).length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, "Kh\xF4ng c\xF3 release n\xE0o trong ng\xE0y n\xE0y.") : /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 } }, dayReleases.filter((r) => matchesQuery(r, query)).map((r) => /* @__PURE__ */ React.createElement(ReleaseCard, { key: r.id, r, joins: dayJoins })))) : /* @__PURE__ */ React.createElement(React.Fragment, null, !loading && /* @__PURE__ */ React.createElement(SearchBox, { value: query, onChange: setQuery, placeholder: "Search this list\u2026" }), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 16, alignItems: "flex-start", overflowX: "auto" } }, weeks.map((week) => {
    const weekReleases = releasesForWeek(week);
    const groups = dateGroups(weekReleases);
    return /* @__PURE__ */ React.createElement("div", { key: week.key, style: { flex: "1 1 0", minWidth: 280, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 700, color: week.key === "this" ? "var(--accent)" : "var(--text)" } }, week.label), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)" } }, fmtRange(week.start, week.end), " \xB7 ", weekReleases.length, " release", weekReleases.length === 1 ? "" : "s")), groups.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)" } }, "No releases this week.") : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 12 } }, groups.map(({ date, items }) => /* @__PURE__ */ React.createElement("div", { key: date }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 6 } }, date === "\u2014" ? "No Date" : fmtDate(date), " ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 400 } }, "(", items.length, ")")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, items.map((r) => /* @__PURE__ */ React.createElement(ReleaseCard, { key: r.id, r, joins: teamJoins })))))));
  }))))));
}
