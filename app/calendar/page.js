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
// Round 172 item 3 — new sidebar entry, per explicit request: "make me a
// new side bar item, label 'Calendar'; this is like a kanban calendar.
// taking the result from the recent 3 weeks, last-this-next for data."
// Clarified in follow-up: cards = releases, anchored to release_date.
//
// Layout: 3 columns (Last Week / This Week / Next Week, Mon–Sun). Each
// column groups its releases by release DATE (Round 410 — was grouped
// into lanes by project_type/pipeline stage before; per explicit request
// ("sort the table and group not by type but by date") that's gone —
// project_type is now folded into each card itself instead, as the
// release's package/pipeline-stage label, rather than being the thing
// cards are bucketed under. Date groups within a column are ordered
// latest-first, matching Round 397's existing "later date on top"
// convention this replaces. Tapping a card opens that release's detail
// page.
const MS_DAY = 24 * 60 * 60 * 1000;

// Round 255 item 3 — per-team completion pills, one per project card, per
// explicit request: "add the percentage of data, operation, marketing,
// legal as pill tag for each project... when hover over the pill tag, show
// the field (read only) belongs to that task." Each team's percentage is
// deliberately computed from the SAME source fields/tables the rest of the
// app already treats as that team's canonical checklist — nothing new is
// introduced, this just aggregates and displays it.
const GATE_LABELS_LOCAL = { false: "No", true: "Yes", update: "TBU" };

// The two yes/no/tbu checklists that make up "Data" — per explicit
// correction, just the checklists themselves, no Data Request fields: the
// Metadata Checklist (same 6 fields/order as META_ITEMS in
// app/releases/[id]/page.js, and the same keys metadataPercent in
// lib/helpers.js counts) plus the Marketing Checklist
// (lib/GateFields.js's MARKETING_CHECKLIST_FIELDS — Artist Info/Artist
// Photo/Project Proposal, 3 fields).
const DATA_META_FIELDS = [
  ["meta_audio", "Audio"],
  ["meta_artwork", "Artwork"],
  ["meta_working_files", "Working Files"],
  ["meta_lyric", "Lyric"],
  ["meta_mv", "MV"],
  ["meta_doc", "Metadata"],
];
const DATA_PROGRESS_FIELDS = [...DATA_META_FIELDS, ...MARKETING_CHECKLIST_FIELDS.map(([k, l]) => [k, l])];

function computeDataProgress(release) {
  const done = DATA_PROGRESS_FIELDS.filter(([k]) => release[k] === "true").length;
  const percent = Math.round((done / DATA_PROGRESS_FIELDS.length) * 100);
  const details = DATA_PROGRESS_FIELDS.map(([k, l]) => ({ label: l, value: GATE_LABELS_LOCAL[release[k] || "false"] }));
  return { percent, details };
}

// Operation — reuses lib/helpers.js's own uploadPercent() untouched so this
// can never drift from the Upload workstation's own definition of "done";
// details list mirrors that same function's field set.
function computeOperationProgress(release) {
  const percent = uploadPercent(release);
  const keys = [
    ["link_lbm", "LBM Link"],
    ["link_share", "Share Link"],
    ["smartlink", "Smartlink"],
  ];
  if (release.gate_pre_order === "true") keys.push(["link_preorder", "Pre-order Link"]);
  const details = keys.map(([k, l]) => ({ label: l, value: release[k] ? "Filled" : "Empty" }));
  return { percent, details };
}

// Marketing — package/media booking entries plus Pitching's own ticket
// completion pooled into one total, per explicit request ("by the package
// ticket booking (and the pitching, since it was share, and the other is
// already full)") — Pitching's completion counts toward Marketing here,
// not Operation (Operation already has its own self-contained metric
// above).
function computeMarketingProgress(release, joins) {
  const booking = joins.bookingByRelease[release.id] || { total: 0, done: 0 };
  const pitchRequested = release.gate_pitching === "true";
  const pitchTicket = joins.pitchingByDid[release.did];
  const total = booking.total + (pitchRequested ? 1 : 0);
  const done = booking.done + (pitchRequested && pitchTicket?.status === "COMPLETE" ? 1 : 0);
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const details = [
    { label: "Booking Entries", value: booking.total ? `${booking.done}/${booking.total} done` : "None" },
    {
      label: "Pitching",
      value: !pitchRequested
        ? "Not requested"
        : pitchTicket?.status === "COMPLETE"
        ? "Complete"
        : pitchTicket
        ? `In progress (${pitchTicket.status})`
        : "Requested, no ticket yet",
    },
  ];
  return { percent, details };
}

// Legal — Phụ Lục Truyền Thông only, per explicit request ("currently just
// use the phụ lục truyền thông and every field of it is a step toward
// completion"): the ticket's own data.maPL/data.vcpmcDocQuyen, plus the 4
// release-row fields the pick-package/phụ lục flow writes onto
// releases.phu_luc_*.
function computeLegalProgress(release, joins) {
  const ticket = joins.phuLucByDid[release.did];
  const fields = [
    { label: "Mã PL", value: ticket?.data?.maPL || "" },
    { label: "VCPMC Độc Quyền", value: ticket?.data?.vcpmcDocQuyen ? "Yes" : "" },
    { label: "Giá Trị Phụ Lục", value: release.phu_luc_gia_tri || "" },
    { label: "Link Phụ Lục", value: release.link_phu_luc || "" },
    { label: "Ngày Gửi", value: release.phu_luc_ngay_gui || "" },
    { label: "Ngày Ký", value: release.phu_luc_ngay_ky || "" },
  ];
  const done = fields.filter((f) => f.value).length;
  const percent = Math.round((done / fields.length) * 100);
  const details = fields.map((f) => ({ label: f.label, value: f.value || "Not set" }));
  return { percent, details };
}

// Compact pill + hover popover — fixed-position (same clipping-safety
// convention as Booking Board's CellPopup) so it always escapes the card's
// own box regardless of where in the 3-column board the card sits.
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

  // Round 671 — 0 = orange, 1-99 = yellow, 100 = grey
  const pct = Number(percent) || 0;
  const tone = pct >= 100
    ? { bg: "rgba(148,163,184,0.18)", fg: "#94a3b8" }
    : pct > 0
      ? { bg: "rgba(250,204,21,0.18)", fg: "#facc15" }
      : { bg: "rgba(249,115,22,0.20)", fg: "#fb923c" };

  return (
    <span
      onMouseEnter={handleEnter}
      onMouseLeave={() => setHoverEl(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        fontSize: 10,
        fontWeight: 700,
        padding: "2px 6px",
        borderRadius: 4,
        background: tone.bg,
        color: tone.fg,
        position: "relative",
      }}
    >
      {label} {percent}%
      {hoverEl && pos && (
        <div
          onClick={(e) => e.preventDefault()}
          style={{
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
            textAlign: "left",
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", marginBottom: 6, textTransform: "uppercase" }}>
            {label} — {percent}%
          </div>
          {details.map((d, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>
              <span>{d.label}</span>
              <span style={{ color: "var(--text)", fontWeight: 600, textAlign: "right" }}>{d.value}</span>
            </div>
          ))}
        </div>
      )}
    </span>
  );
}

function startOfWeek(date) {
  // Monday-anchored week, matching the app's other week-based UI (Booking
  // Board etc. all read Mon–Sun as "the week").
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return d;
}

function addDays(date, n) {
  return new Date(date.getTime() + n * MS_DAY);
}

function fmtRange(start, end) {
  const opts = { day: "2-digit", month: "2-digit" };
  return `${start.toLocaleDateString("vi-VN", opts)} – ${end.toLocaleDateString("vi-VN", opts)}`;
}


// Round 689 — one release card, shared by the week columns and the new Day view
function ReleaseCard({ r, joins }) {
  const dataP = computeDataProgress(r);
  const opsP = computeOperationProgress(r);
  const mktP = computeMarketingProgress(r, joins);
  const legalP = computeLegalProgress(r, joins);
  // Round 725: small corner tag — EP / Album (from the product type), or Kho nhạc when the package says so
  const typeTag = r.single_album_ep === "EP" ? "EP" : r.single_album_ep === "Album" ? "Album" : /kho\s*nh[aạ]c/i.test(r.project_type || "") ? "Kho nhạc" : "";
  return (
    <Link
        href={`/releases/${r.id}`}
      style={{
        display: "block",
        position: "relative",
        background: "var(--bg)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "8px 10px",
        textDecoration: "none",
        color: "var(--text)",
      }}
    >
      {typeTag && (
        <span title={typeTag} style={{ position: "absolute", top: 0, right: 0, padding: "1px 6px", fontSize: 9, fontWeight: 800, letterSpacing: 0.4, textTransform: "uppercase", color: "#fff", background: typeTag === "Album" ? "#7b3fe4" : typeTag === "EP" ? "#d6684a" : "#2a8c6a", borderRadius: "0 6px 0 6px" }}>{typeTag}</span>
      )}
      <div style={{ fontSize: 12, fontWeight: 700, paddingRight: typeTag ? 44 : 0 }}>{r.title || "—"}</div>
      <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{r.main_artist || "—"}</div>
      <div style={{ fontSize: 10, color: "var(--text-faint)", marginTop: 2 }}>{fmtDate(r.release_date)} · {r.did || "—"}</div>
      {/* Round 410 — "fold the package name into each entry too": this
          used to be the lane header every card sat under (project_type —
          either the pipeline stage it's still in, or the resolved
          package name once locked); now it's just a small tag on the
          card itself, since cards are grouped by date instead. */}
      <div style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginTop: 2 }}>
        {r.project_type || "No Package Yet"}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
        <TeamPill label="Data" percent={dataP.percent} details={dataP.details} />
        <TeamPill label="Ops" percent={opsP.percent} details={opsP.details} />
        <TeamPill label="Mkt" percent={mktP.percent} details={mktP.details} />
        <TeamPill label="Legal" percent={legalP.percent} details={legalP.details} />
      </div>
    </Link>
  );
}

export default function CalendarPage() {
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  // Round 255 item 3 — joins backing the 4 team-progress pills, keyed by
  // release id (booking) / release did (pitching + phụ lục, matching the
  // same key those tickets are stored against everywhere else in the app).
  const [teamJoins, setTeamJoins] = useState({ bookingByRelease: {}, pitchingByDid: {}, phuLucByDid: {} });
  // Round 278 — quick index search, same box/behavior as every ticket list.
  const [query, setQuery] = useState("");
  const [view, setView] = useState("calendar");   // Round 688 — "calendar" | "kanban" | "day"
  // Round 689 — Day view: one calendar day, all its releases as cards
  const [day, setDay] = useState(localDateStr(new Date()));
  const [dayReleases, setDayReleases] = useState([]);
  const [dayJoins, setDayJoins] = useState({ bookingByRelease: {}, pitchingByDid: {}, phuLucByDid: {} });
  const [dayLoading, setDayLoading] = useState(false);
  useEffect(() => {
    if (view !== "day" || !supabase || !day) return;
    let alive = true;
    (async () => {
      setDayLoading(true);
      const { data } = await supabase.from("releases").select(
        "id, did, title, main_artist, project_type, release_date, release_category, single_album_ep, " +
          "meta_audio, meta_artwork, meta_working_files, meta_lyric, meta_mv, meta_doc, " +
          "gate_artist_profile, gate_artist_photo, gate_project_proposal, gate_pitching, gate_pre_order, " +
          "link_lbm, link_share, smartlink, link_preorder, phu_luc_gia_tri, link_phu_luc, phu_luc_ngay_gui, phu_luc_ngay_ky"
      ).is("cancelled_at", null).eq("release_date", day).order("title");
      const rows = data || [];
      const joins = await loadTeamJoins(rows);
      if (!alive) return;
      setDayReleases(rows); setDayJoins(joins); setDayLoading(false);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, day]);
  const shiftDay = (n) => { const [y, m, d] = day.split("-").map(Number); setDay(localDateStr(new Date(y, m - 1, d + n))); };

  const weeks = useMemo(() => {
    const thisStart = startOfWeek(new Date());
    return [
      { key: "last", label: "Last Week", start: addDays(thisStart, -7) },
      { key: "this", label: "This Week", start: thisStart },
      { key: "next", label: "Next Week", start: addDays(thisStart, 7) },
    ].map((w) => ({ ...w, end: addDays(w.start, 6) }));
  }, []);

  useEffect(() => {
    if (!supabase || weeks.length === 0) return;
    const rangeStart = weeks[0].start;
    const rangeEnd = addDays(weeks[weeks.length - 1].end, 1); // exclusive upper bound
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("releases")
        .select(
          "id, did, title, main_artist, project_type, release_date, release_category, single_album_ep, " +
            "meta_audio, meta_artwork, meta_working_files, meta_lyric, meta_mv, meta_doc, " +
            "gate_artist_profile, gate_artist_photo, gate_project_proposal, " +
            "gate_pitching, gate_pre_order, " +
            "link_lbm, link_share, smartlink, link_preorder, " +
            "phu_luc_gia_tri, link_phu_luc, phu_luc_ngay_gui, phu_luc_ngay_ky"
        )
        // Round 268 — was rangeStart/rangeEnd.toISOString().slice(0, 10),
        // same bug class as the Releases dashboard's stat cards (see
        // app/releases/page.js's calendarBounds comment): toISOString()
        // converts to a UTC instant first, which lands on the previous
        // calendar day for any local time before ~07:00 in GMT+7 — so
        // between midnight and 7am this range silently shifted back a
        // day, fetching the wrong week's releases. localDateStr keeps it
        // in local calendar terms, matching release_date's own format.
        .is("cancelled_at", null)   // Round 669 — cancelled products are not shown
        .gte("release_date", localDateStr(rangeStart))
        .lt("release_date", localDateStr(rangeEnd))
        .order("release_date");
      const rows = data || [];
      setReleases(rows);
      setTeamJoins(await loadTeamJoins(rows));
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Same "batch-fetch just for the rows on screen" pattern as
  // app/releases/page.js's loadPageJoins (booking-percent query in
  // particular is copied verbatim from there).
  async function loadTeamJoins(rows) {
    const releaseIds = rows.map((r) => r.id);
    const dids = rows.map((r) => r.did).filter(Boolean);
    if (!supabase || releaseIds.length === 0) return { bookingByRelease: {}, pitchingByDid: {}, phuLucByDid: {} };

    const [bookingsResult, tabsResult] = await Promise.all([
      supabase.from("media_booking_entries").select("release_id, status").in("release_id", releaseIds),
      supabase.from("ticket_tabs").select("id, key").in("key", ["pitching", "phu_luc"]),
    ]);

    const bookingByRelease = {};
    (bookingsResult.data || []).forEach((b) => {
      if (!bookingByRelease[b.release_id]) bookingByRelease[b.release_id] = { total: 0, done: 0 };
      bookingByRelease[b.release_id].total++;
      if (isBookingDone(b.status)) bookingByRelease[b.release_id].done++;
    });

    const tabByKey = {};
    (tabsResult.data || []).forEach((t) => (tabByKey[t.key] = t));

    const pitchingByDid = {};
    const phuLucByDid = {};
    if (dids.length) {
      const [pitchingRes, phuLucRes] = await Promise.all([
        tabByKey.pitching
          ? supabase.from("tickets").select("status, data").eq("tab_id", tabByKey.pitching.id).is("deleted_at", null).filter("data->>releaseId", "in", `(${dids.join(",")})`)
          : Promise.resolve({ data: [] }),
        tabByKey.phu_luc
          ? supabase.from("tickets").select("data").eq("tab_id", tabByKey.phu_luc.id).is("deleted_at", null).filter("data->>releaseId", "in", `(${dids.join(",")})`)
          : Promise.resolve({ data: [] }),
      ]);
      (pitchingRes.data || []).forEach((t) => { const did = t.data?.releaseId; if (did) pitchingByDid[did] = t; });
      (phuLucRes.data || []).forEach((t) => { const did = t.data?.releaseId; if (did) phuLucByDid[did] = t; });
    }

    return { bookingByRelease, pitchingByDid, phuLucByDid };
  }

  function releasesForWeek(week) {
    return releases.filter((r) => {
      if (!r.release_date) return false;
      // Round 670 — compare plain "YYYY-MM-DD" strings: new Date("2026-11-22") is UTC midnight, which is BEFORE the local-midnight week end in GMT+7, so Sunday was dropped
      const day = String(r.release_date).slice(0, 10);
      return day >= localDateStr(week.start) && day <= localDateStr(week.end);
    }).filter((r) => matchesQuery(r, query));
  }

  // Round 410 — replaces the old lane-by-project_type grouping. Groups by
  // release_date itself (one group per calendar day present that week),
  // ordered latest-first — same direction Round 397 established for the
  // old lane grouping, just applied to date groups instead of lanes now.
  // Within a date group every item shares the same release_date, so the
  // tiebreak is alphabetical by title rather than by date.
  function dateGroups(weekReleases) {
    const groups = {};
    weekReleases.forEach((r) => {
      const date = r.release_date || "—";
      if (!groups[date]) groups[date] = [];
      groups[date].push(r);
    });
    Object.keys(groups).forEach((date) => {
      groups[date].sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    });
    return Object.keys(groups)
      .sort((a, b) => (a === "—" ? 1 : b === "—" ? -1 : new Date(b) - new Date(a)))
      .map((date) => ({ date, items: groups[date] }));
  }

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container} style={{ maxWidth: 1400 }}>
          <div className={styles.eyebrow}>// Overview</div>
          <h1 className={styles.title}>Calendar</h1>
          <p style={{ color: "var(--text-faint)", fontSize: 12, marginTop: -16, marginBottom: 24 }}>
            Releases by release date — last, this, and next week, grouped by date. Each card shows its package/stage.
          </p>

          <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
            {[["calendar", "Calendar"], ["day", "Day"], ["kanban", "Kanban"]].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setView(k)} className={`${styles.tabBtn} ${view === k ? styles.tabBtnActive : ""}`}
                style={{ border: view === k ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: view === k ? "rgba(255,107,26,0.1)" : "transparent" }}>{l}</button>
            ))}
          </div>

          {view === "kanban" ? <ReleaseKanban /> : view === "day" ? (
            <div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                <button type="button" className={styles.btnSecondary} onClick={() => shiftDay(-1)}>‹</button>
                <DateInput className={styles.input} style={{ maxWidth: 170 }} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
                <button type="button" className={styles.btnSecondary} onClick={() => shiftDay(1)}>›</button>
                <button type="button" className={styles.btnSecondary} onClick={() => setDay(localDateStr(new Date()))}>Hôm nay</button>
                <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{fmtDate(day)} · {dayReleases.filter((r) => matchesQuery(r, query)).length} release</span>
              </div>
              <SearchBox value={query} onChange={setQuery} placeholder="Search this list…" />
              {dayLoading ? <LoadingSkeleton /> : dayReleases.filter((r) => matchesQuery(r, query)).length === 0 ? (
                <div style={{ fontSize: 12, color: "var(--text-faint)" }}>Không có release nào trong ngày này.</div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
                  {dayReleases.filter((r) => matchesQuery(r, query)).map((r) => <ReleaseCard key={r.id} r={r} joins={dayJoins} />)}
                </div>
              )}
            </div>
          ) : <>
          {!loading && <SearchBox value={query} onChange={setQuery} placeholder="Search this list…" />}

          {loading ? (
            <LoadingSkeleton />
          ) : (
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start", overflowX: "auto" }}>
              {weeks.map((week) => {
                const weekReleases = releasesForWeek(week);
                const groups = dateGroups(weekReleases);
                return (
                  <div key={week.key} style={{ flex: "1 1 0", minWidth: 280, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: week.key === "this" ? "var(--accent)" : "var(--text)" }}>{week.label}</div>
                      <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{fmtRange(week.start, week.end)} · {weekReleases.length} release{weekReleases.length === 1 ? "" : "s"}</div>
                    </div>

                    {groups.length === 0 ? (
                      <div style={{ fontSize: 12, color: "var(--text-faint)" }}>No releases this week.</div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {groups.map(({ date, items }) => (
                          <div key={date}>
                            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 6 }}>
                              {date === "—" ? "No Date" : fmtDate(date)} <span style={{ fontWeight: 400 }}>({items.length})</span>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                              {items.map((r) => <ReleaseCard key={r.id} r={r} joins={teamJoins} />)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          </>}
        </div>
      </div>
    </AppShell>
  );
}
