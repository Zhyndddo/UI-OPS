"use client";
import NumberInput from "../../../lib/NumberInput";
import { Suspense, useEffect, useRef, useState } from "react";
import { fillMissingCellsAfterClone } from "../../../lib/cloneFillCells";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import AppShell from "../../../lib/AppShell";
import { supabase } from "../../../lib/supabaseClient";
import { resolvePackageForRelease } from "../../../lib/resolvePackage";
import { fmtDate, statusColor } from "../../../lib/helpers";
import { useAuth } from "../../../lib/AuthContext";
import { filterProfilesByTeam } from "../../../lib/workstationHelpers";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import Pagination from "../../../lib/Pagination";
import SearchBox from "../../../lib/SearchBox";
import PicTagInput from "../../../lib/PicTagInput";
import styles from "../../shared.module.css";
import LoadingSkeleton from "../../../lib/LoadingSkeleton";
import { statusNeedsNote, withStatusNote } from "../../../lib/statusNoteGate";
import YoutubeAdsFields from "../../../lib/YoutubeAdsFields";
import { useIsMobile } from "../../../lib/useIsMobile";
import { logTicketStatusChange, logPicReassign, logPackageLineConvergence, logPackageLineChange, logPackageEvent } from "../../../lib/auditLog";
import { runOne } from "../../../lib/packageSimulator";
import { ARTIST_PROFILE_LINKS_SETTING_KEY, DEFAULT_LINKFIRE_URL } from "../../../lib/externalTools";
import UrlField from "../../../lib/UrlField";
import { canEditMediaBookingTicket } from "../../../lib/permissions";
import { hasTeam } from "../../../lib/teamTypes";
import { rosterQuery } from "../../../lib/roster";
function fmtVnd(n) {
  if (n === null || n === void 0 || n === "") return "\u2014";
  return new Intl.NumberFormat("vi-VN").format(n) + " \u0111";
}
function fmtThousands(n) {
  if (n === null || n === void 0 || n === "") return "";
  const num = typeof n === "number" ? n : parseFloat(n);
  if (Number.isNaN(num)) return "";
  return new Intl.NumberFormat("vi-VN").format(num);
}
function ThousandInput({ value, onCommit, style, className }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(() => fmtThousands(value));
  useEffect(() => {
    if (!editing) setText(fmtThousands(value));
  }, [value, editing]);
  return /* @__PURE__ */ React.createElement(
    "input",
    {
      type: editing ? "number" : "text",
      className,
      style,
      value: text,
      onFocus: () => {
        setEditing(true);
        setText(value === null || value === void 0 ? "" : String(value));
      },
      onChange: (e) => setText(e.target.value),
      onBlur: (e) => {
        setEditing(false);
        const raw = e.target.value.trim();
        const parsed = raw === "" ? null : parseFloat(raw);
        onCommit(Number.isNaN(parsed) ? null : parsed);
        setText(fmtThousands(Number.isNaN(parsed) ? null : parsed));
      }
    }
  );
}
const TICKET_COLUMNS = "*, profiles!tickets_pic_profile_id_fkey(name), requesterProfile:profiles!tickets_requester_profile_id_fkey(name)";
const RELEASE_COLUMNS_FOR_TICKETS = "id, did, title, main_artist, label, release_date, release_time, drive_link, link_media_report";
export default function MediaBookingList() {
  return /* @__PURE__ */ React.createElement(Suspense, { fallback: /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container }, "Loading\u2026"))) }, /* @__PURE__ */ React.createElement(MediaBookingListInner, null));
}
function MediaBookingListInner() {
  const { profile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [profiles, setProfiles] = useState([]);
  const [releasesByDid, setReleasesByDid] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  const [openTicket, setOpenTicket] = useState(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const isExecutorView = !profile?.segment || hasTeam(profile, "Marketing");
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  async function openTicketById(id) {
    const { data } = await supabase.from("tickets").select(TICKET_COLUMNS).eq("id", id).maybeSingle();
    if (data) setOpenTicket(data);
  }
  function openTicketAndSync(t) {
    setOpenTicket(t);
    router.push(`${pathname}?ticket=${t.id}`);
  }
  function closeTicketAndSync() {
    setOpenTicket(null);
    router.push(pathname);
  }
  useEffect(() => {
    const ticketId = searchParams.get("ticket");
    if (ticketId) openTicketById(ticketId);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(t);
  }, [query]);
  const firstFilterRunRef = useRef(true);
  useEffect(() => {
    if (firstFilterRunRef.current) {
      firstFilterRunRef.current = false;
      return;
    }
    setPage(1);
  }, [debouncedQuery, statusFilter]);
  useEffect(() => {
    if (!supabase) return;
    loadTab();
    rosterQuery(supabase).order("name").then(({ data }) => setProfiles(filterProfilesByTeam(data || [], "Marketing")));
  }, []);
  async function loadTab() {
    const { data: tabRow } = await supabase.from("ticket_tabs").select("*").eq("key", "media_booking").single();
    setTab(tabRow);
    if (tabRow && !statusFilter) setStatusFilter(tabRow.status_options[0]);
  }
  useEffect(() => {
    if (!supabase || !tab) return;
    if (isExecutorView && !statusFilter) return;
    loadPage();
  }, [tab, statusFilter, isExecutorView, debouncedQuery, page, pageSize]);
  async function loadPage() {
    setLoading(true);
    const { data: rpcResult, error: rpcError } = await supabase.rpc("media_booking_ticket_page", {
      p_tab_id: tab.id,
      p_status: isExecutorView ? statusFilter : null,
      p_is_executor: isExecutorView,
      p_search: debouncedQuery || null,
      p_page: page,
      p_page_size: pageSize
    });
    if (rpcError) {
      setTickets([]);
      setTotalRows(0);
      setLoading(false);
      return;
    }
    const ids = rpcResult?.ticket_ids || [];
    setTotalRows(rpcResult?.total || 0);
    if (ids.length === 0) {
      setTickets([]);
      setReleasesByDid({});
      setLoading(false);
      return;
    }
    const { data } = await supabase.from("tickets").select(TICKET_COLUMNS).in("id", ids);
    const byId = {};
    (data || []).forEach((t) => {
      byId[t.id] = t;
    });
    const pageTickets = ids.map((id) => byId[id]).filter(Boolean);
    setTickets(pageTickets);
    const dids = [...new Set(pageTickets.map((t) => t.data?.releaseId).filter(Boolean))];
    if (dids.length > 0) {
      const { data: rels } = await supabase.from("releases").select(RELEASE_COLUMNS_FOR_TICKETS).in("did", dids);
      const map = {};
      (rels || []).forEach((r) => {
        map[r.did] = r;
      });
      setReleasesByDid(map);
    } else {
      setReleasesByDid({});
    }
    setLoading(false);
  }
  async function updatePics(t, ids) {
    const patch = { pic_profile_ids: ids.length > 0 ? ids : null, pic_profile_id: ids[0] || null };
    if (ids.length > 0 && t.status === tab.default_status) {
      const nextStatus = tab.status_options[1];
      if (nextStatus) {
        patch.status = nextStatus;
        patch.status_log = { ...t.status_log, [nextStatus]: (/* @__PURE__ */ new Date()).toISOString() };
      }
    }
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, ...patch } : x));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    logPicReassign({ actor: profile?.id, entity: "ticket", entityId: t.id, before: t.pic_profile_id, after: ids[0] || null });
    loadPage();
  }
  async function updateStatus(t, newStatus) {
    const newLog = { ...t.status_log, [newStatus]: (/* @__PURE__ */ new Date()).toISOString() };
    const patch = { status: newStatus, status_log: newLog };
    if (newStatus === "REFUND") {
      patch.pic_profile_id = null;
      patch.pic_profile_ids = null;
    }
    if (statusNeedsNote(newStatus)) {
      const newData = withStatusNote(t.data, newStatus);
      if (!newData) return;
      patch.data = newData;
    }
    setTickets((prev) => prev.map((x) => x.id === t.id ? { ...x, ...patch } : x));
    await supabase.from("tickets").update(patch).eq("id", t.id);
    logTicketStatusChange({ actor: profile?.id, ticketId: t.id, prevStatus: t.status, newStatus, statusOptions: tab?.status_options });
    if (newStatus === "COMPLETE") {
      const did = t.data?.releaseId;
      if (did) {
        const { data: rel } = await supabase.from("releases").select("id, project_type").eq("did", did).maybeSingle();
        if (rel?.project_type === "SENT TO MARKETING") {
          await supabase.from("releases").update({ project_type: "DEALING" }).eq("id", rel.id);
          setReleasesByDid((prev) => prev[did] ? { ...prev, [did]: { ...prev[did], project_type: "DEALING" } } : prev);
        }
        if (rel && rel.id) {
          const { data: intPkg } = await supabase.from("media_booking_packages").select("id, name").eq("release_id", rel.id).in("name", ["INT MEDIA", "Internal Package"]).limit(1).maybeSingle();
          if (intPkg && (intPkg.name === "INT MEDIA" || t.data?.proposedPackage === "INT MEDIA")) {
            const r = await runOne({ did, legacyDid: "", contractType: "INT MEDIA" }, { allowOverwrite: false });
            if (r.ok) {
              setReleasesByDid((prev) => prev[did] ? { ...prev, [did]: { ...prev[did], project_type: "INT MEDIA", package_locked: true } } : prev);
            }
          }
        }
      }
    }
    if (isExecutorView) loadPage();
  }
  return /* @__PURE__ */ React.createElement(AppShell, null, /* @__PURE__ */ React.createElement("div", { className: styles.page }, /* @__PURE__ */ React.createElement("div", { className: styles.container, style: { maxWidth: 1100 } }, /* @__PURE__ */ React.createElement(TypeSwitcher, { kind: "ticket", current: "media_booking" }), /* @__PURE__ */ React.createElement("div", { className: styles.topRow }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Ticket"), /* @__PURE__ */ React.createElement("h1", { className: styles.title, style: { marginBottom: 0 } }, "Media Booking")), /* @__PURE__ */ React.createElement(Link, { href: "/tickets/media-booking/new", className: styles.btnPrimary }, "+ New Ticket")), /* @__PURE__ */ React.createElement(SearchBox, { value: query, onChange: setQuery, placeholder: "Search this list\u2026" }), isExecutorView && tab && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" } }, tab.status_options.map((s) => /* @__PURE__ */ React.createElement("button", { key: s, onClick: () => setStatusFilter(s), className: `${styles.tabBtn} ${statusFilter === s ? styles.tabBtnActive : ""}`, style: { border: statusFilter === s ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: statusFilter === s ? "rgba(255,107,26,0.1)" : "transparent" } }, s))), loading ? /* @__PURE__ */ React.createElement(LoadingSkeleton, null) : tickets.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, isExecutorView ? `No tickets with status "${statusFilter}".` : "No tickets yet.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Release (DID)"), /* @__PURE__ */ React.createElement("th", null, "Release"), /* @__PURE__ */ React.createElement("th", null, "URL Drive"), /* @__PURE__ */ React.createElement("th", null, "Package Url"), /* @__PURE__ */ React.createElement("th", null, "Propose Package"), /* @__PURE__ */ React.createElement("th", null, "PIC"), /* @__PURE__ */ React.createElement("th", null, "Requester"), /* @__PURE__ */ React.createElement("th", null, "Status"))), /* @__PURE__ */ React.createElement("tbody", null, tickets.map((t) => {
    const color = statusColor(t.status);
    const rel = releasesByDid[t.data?.releaseId];
    return /* @__PURE__ */ React.createElement("tr", { key: t.id, onClick: () => openTicketAndSync(t), style: { cursor: "pointer" } }, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: styles.rowLink }, t.data?.releaseId)), /* @__PURE__ */ React.createElement("td", { style: { fontSize: 11, lineHeight: 1.5 } }, rel ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-muted)", fontWeight: 700 } }, rel.title, " - ", rel.main_artist), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)" } }, "Label: ", rel.label || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)" } }, fmtDate(rel.release_date), " ", rel.release_time || "")) : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)" } }, "\u2014")), /* @__PURE__ */ React.createElement("td", { onClick: (e) => e.stopPropagation(), style: { maxWidth: 160, fontSize: 11 } }, rel?.drive_link ? /* @__PURE__ */ React.createElement("a", { href: rel.drive_link.split("\n")[0], target: "_blank", rel: "noopener noreferrer", style: { color: "#ff6b1a", wordBreak: "break-all" } }, rel.drive_link.split("\n")[0]) : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)" } }, "\u2014")), /* @__PURE__ */ React.createElement("td", { onClick: (e) => e.stopPropagation(), style: { maxWidth: 160, fontSize: 11 } }, rel?.link_media_report ? /* @__PURE__ */ React.createElement("a", { href: rel.link_media_report, target: "_blank", rel: "noopener noreferrer", style: { color: "#ff6b1a", wordBreak: "break-all" } }, rel.link_media_report) : /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)" } }, "\u2014")), /* @__PURE__ */ React.createElement("td", null, t.data?.proposedPackage || "\u2014"), /* @__PURE__ */ React.createElement("td", { onClick: (e) => e.stopPropagation(), style: { minWidth: 160 } }, isExecutorView ? /* @__PURE__ */ React.createElement(PicTagInput, { styles, value: t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : []), onChange: (ids) => updatePics(t, ids), profiles }) : (t.pic_profile_ids || (t.pic_profile_id ? [t.pic_profile_id] : [])).map((id) => profiles.find((p) => p.id === id)?.name || (id === t.pic_profile_id ? t.profiles?.name : null)).filter(Boolean).join(", ") || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { fontSize: 11 } }, t.requesterProfile?.name || "\u2014"), /* @__PURE__ */ React.createElement("td", { onClick: (e) => e.stopPropagation(), title: t.data?.note || void 0 }, isExecutorView ? /* @__PURE__ */ React.createElement("select", { value: t.status, onChange: (e) => updateStatus(t, e.target.value), style: { background: color.bg, color: color.fg, border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontWeight: 700 } }, tab.status_options.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s))) : /* @__PURE__ */ React.createElement("span", { className: styles.statusBadge, style: { background: color.bg, color: color.fg } }, t.status)));
  }))), /* @__PURE__ */ React.createElement(Pagination, { page, setPage, pageSize, setPageSize, totalPages, totalRows, styles })))), openTicket && /* @__PURE__ */ React.createElement(
    PackageBuilderPopup,
    {
      ticket: openTicket,
      onClose: closeTicketAndSync,
      onStatusChange: (newStatus) => {
        updateStatus(openTicket, newStatus);
        setOpenTicket((t) => ({ ...t, status: newStatus }));
      },
      initialPackageId: searchParams.get("package"),
      initialShowBuild: searchParams.get("build") === "1",
      onDeepLinkChange: ({ packageId, showBuild }) => {
        const params = new URLSearchParams(searchParams.toString());
        if (showBuild) params.set("build", "1");
        else params.delete("build");
        if (packageId) params.set("package", packageId);
        else params.delete("package");
        router.replace(`${pathname}?${params.toString()}`);
      }
    }
  ));
}
const CATEGORY_ORDER = ["Social", "Community", "Ads"];
const PLATFORMS = ["Facebook", "Instagram", "TikTok", "YouTube", "Thread"];
const PHASES = [
  ["count_tung_hint", "Tung Hint"],
  ["count_out_now", "Out Now"],
  ["count_listen_now", "Listen Now"],
  ["count_addin_post", "Add-in Post"]
];
const PHASE_GROUPS = [["Pre-release", 1], ["Release", 2], ["Post-release", 1]];
const PHASE_GROUP_START_KEYS = new Set((() => {
  const starts = [];
  let idx = 0;
  for (const [, span] of PHASE_GROUPS) {
    starts.push(PHASES[idx][0]);
    idx += span;
  }
  return starts;
})());
const BRANDS = ["VIEENT", "ENVI"];
const COMMUNITY_BRANDS = ["PAGE BOLERO / MT", "PAGE VPOP", "PAGE INDIE"];
const TIKTOK_GROUPS = {
  "In-house": ["TIKTOK BOLERO / MT", "TIKTOK VPOP", "TIKTOK INDIE", "CAPCUT"],
  "Partner": ["EXT TIKTOK - BK MUSIC", "EXT TIKTOK - DUCTH", "EXT TIKTOK - BK GROUP", "EXT TIKTOK - CTV M\u1EAAU"]
};
const TIKTOK_ALL_BRANDS = Object.values(TIKTOK_GROUPS).flat();
const TIKTOK_SUBCHANNELS = ["TIKTOK CAPCUT", "TIKTOK LYRICS", "M\u1EAAU CAPCUT", "TIKTOK NEWS", "TIKTOK REUP MV"];
const ADS_BRANDS = ["Facebook Ads", "YouTube Ads", "TikTok Ads", "Spotify Ads"];
const ADS_BRAND_COLORS = {
  "Facebook Ads": "#1a7a4c",
  "YouTube Ads": "#c9b91a",
  "TikTok Ads": "#e0672c",
  "Spotify Ads": "#3f7de0"
};
const ADS_METRICS = {
  "Facebook Ads": ["L\u01B0\u1EE3t ti\u1EBFp c\u1EADn", "L\u01B0\u1EE3t t\u01B0\u01A1ng t\xE1c", "L\u01B0\u1EE3t truy c\u1EADp (Link click)"],
  "YouTube Ads": ["Thruplay (Views)"],
  "TikTok Ads": ["L\u01B0\u1EE3t ti\u1EBFp c\u1EADn", "L\u01B0\u1EE3t xem video", "L\u01B0\u1EE3t theo d\xF5i", "L\u01B0\u1EE3t truy c\u1EADp (Link click)"],
  "Spotify Ads": ["HPTO", "In-Stream Audio", "In-Stream Video", "In-Feed Display", "In-Feed Video"]
};
const YOUTUBE_ADS_DEFAULT_DETAIL = "\xC1p d\u1EE5ng k\xEAnh youtube ngh\u1EC7 s\u0129 thu\u1ED9c MCN, MV th\u1EDDi l\u01B0\u1EE3ng d\u01B0\u1EDBi 5 ph\xFAt";
const TIKTOK_COUNTS_GROUP_ORDER = ["Partner", "In-house"];
const TIKTOK_COUNTS_GROUP_LABELS = { "Partner": "EXTERNAL", "In-house": "INTERNAL" };
const TIKTOK_COUNTS_BRAND_COLORS = {
  "EXT TIKTOK - BK MUSIC": "#5b7fdb",
  "EXT TIKTOK - DUCTH": "#5b7fdb",
  "EXT TIKTOK - BK GROUP": "#5b7fdb",
  "EXT TIKTOK - CTV M\u1EAAU": "#5b7fdb",
  "TIKTOK BOLERO / MT": "#2f6b4f",
  "TIKTOK VPOP": "#d9c22e",
  "TIKTOK INDIE": "#3fa7a0",
  "CAPCUT": "#e07b39"
};
function CategoryCountsPopup({ isTikTokChannel, isAds, brandList, currentBrand, categoryTotals, tiktokBrandTotals, tiktokBrand }) {
  if (isTikTokChannel) {
    const orderedBrands = TIKTOK_COUNTS_GROUP_ORDER.flatMap((g) => TIKTOK_GROUPS[g]);
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, TIKTOK_COUNTS_GROUP_ORDER.map((g) => /* @__PURE__ */ React.createElement("div", { key: g, style: { flex: TIKTOK_GROUPS[g].length, background: "#141414", color: "#fff", textAlign: "center", fontSize: 11, fontWeight: 700, padding: "6px 0", letterSpacing: 0.5 } }, TIKTOK_COUNTS_GROUP_LABELS[g]))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, orderedBrands.map((b) => /* @__PURE__ */ React.createElement("div", { key: b, style: { flex: 1, background: TIKTOK_COUNTS_BRAND_COLORS[b], color: "#fff", textAlign: "center", fontSize: 10, fontWeight: 700, padding: "6px 4px" } }, b))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, orderedBrands.map((b) => /* @__PURE__ */ React.createElement("div", { key: b, style: { flex: 1, textAlign: "center", fontSize: 13, fontWeight: 700, padding: "8px 4px", background: b === tiktokBrand ? "rgba(255,107,26,0.1)" : "var(--bg-card)", borderTop: "1px solid var(--border)" } }, tiktokBrandTotals[b] || 0))));
  }
  if (brandList && brandList.length > 0) {
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, brandList.map((b) => /* @__PURE__ */ React.createElement("div", { key: b, style: { flex: 1, background: "#141414", color: "#fff", textAlign: "center", fontSize: 11, fontWeight: 700, padding: "6px 4px" } }, b))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, brandList.map((b) => /* @__PURE__ */ React.createElement("div", { key: b, style: { flex: 1, textAlign: "center", fontSize: 13, fontWeight: 700, padding: "8px 0", background: b === currentBrand ? "rgba(255,107,26,0.1)" : "var(--bg-card)", borderTop: "1px solid var(--border)" } }, categoryTotals[b] || 0))));
  }
  return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-faint)" } }, isAds ? "T\u1ED5ng S\u1ED1 L\u01B0\u1EE3ng (m\u1ECDi metric)" : "S\u1ED1 L\u01B0\u1EE3ng B\xE0i \u0110\u0103ng"), /* @__PURE__ */ React.createElement("strong", { style: { fontSize: 15 } }, categoryTotals[""] || 0));
}
function PackageBuilderPopup({ ticket, onClose, onStatusChange, initialPackageId, initialShowBuild, onDeepLinkChange }) {
  const { profile } = useAuth();
  const canEdit = canEditMediaBookingTicket(profile);
  const [release, setRelease] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [brand, setBrand] = useState("VIEENT");
  const [communityBrand, setCommunityBrand] = useState(COMMUNITY_BRANDS[0]);
  const [adsBrand, setAdsBrand] = useState(ADS_BRANDS[0]);
  const [tiktokGroup, setTiktokGroup] = useState("In-house");
  const [tiktokBrand, setTiktokBrand] = useState(TIKTOK_GROUPS["In-house"][0]);
  const [tiktokBrandTotals, setTiktokBrandTotals] = useState({});
  const [categoryTotals, setCategoryTotals] = useState({});
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [summarizedCategoryIds, setSummarizedCategoryIds] = useState(/* @__PURE__ */ new Set());
  const [skippedCategoryIds, setSkippedCategoryIds] = useState(/* @__PURE__ */ new Set());
  const [dot2Targets, setDot2Targets] = useState(null);
  const [showDot2Popup, setShowDot2Popup] = useState(false);
  const [magicLinkUrl, setMagicLinkUrl] = useState(null);
  const [linkfireUrl, setLinkfireUrl] = useState(DEFAULT_LINKFIRE_URL);
  const [loading, setLoading] = useState(true);
  const [showBuildPopup, setShowBuildPopup] = useState(!!initialShowBuild);
  const isMobile = useIsMobile();
  const [mobileTab, setMobileTab] = useState("data");
  const [summarizedRows, setSummarizedRows] = useState([]);
  const [packages, setPackages] = useState([]);
  const [activePackageId, setActivePackageId] = useState(null);
  const activePackage = packages.find((p) => p.id === activePackageId);
  const appliedInitialPackageRef = useRef(false);
  useEffect(() => {
    if (appliedInitialPackageRef.current) return;
    if (loading) return;
    appliedInitialPackageRef.current = true;
    if (initialPackageId && packages.some((p) => p.id === initialPackageId)) {
      setActivePackageId(initialPackageId);
    }
  }, [loading, packages]);
  useEffect(() => {
    if (!onDeepLinkChange) return;
    if (!appliedInitialPackageRef.current) return;
    onDeepLinkChange({ packageId: activePackageId || null, showBuild: showBuildPopup });
  }, [activePackageId, showBuildPopup]);
  const [referenceTiers, setReferenceTiers] = useState([]);
  const [namePopup, setNamePopup] = useState(null);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [showClonePopup, setShowClonePopup] = useState(false);
  const [priceDefaults, setPriceDefaults] = useState(DEFAULT_UNIT_PRICES);
  const priceDefaultsRef = useRef(DEFAULT_UNIT_PRICES);
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const isSocial = selectedCategory?.name === "Social";
  const isCommunity = selectedCategory?.name === "Community";
  const isTikTokChannel = selectedCategory?.name === "TikTok Channel";
  const isAds = selectedCategory?.name === "Ads";
  const rowOptions = isTikTokChannel ? TIKTOK_SUBCHANNELS : PLATFORMS;
  const currentBrand = isSocial ? brand : isCommunity ? communityBrand : isAds ? adsBrand : null;
  const brandList = isSocial ? BRANDS : isCommunity ? COMMUNITY_BRANDS : isAds ? ADS_BRANDS : null;
  async function loadAll() {
    setLoading(true);
    const { data: rel } = await supabase.from("releases").select("*").eq("did", ticket.data?.releaseId).maybeSingle();
    setRelease(rel);
    const { data: cats } = await supabase.from("package_categories").select("*").order("sort_order");
    setCategories(cats || []);
    if (cats && cats.length > 0) setSelectedCategoryId((prev) => prev ?? cats[0].id);
    await refreshPriceDefaults();
    const { data: extLinks } = await supabase.from("app_settings").select("value").eq("key", ARTIST_PROFILE_LINKS_SETTING_KEY).maybeSingle();
    if (extLinks?.value?.linkfire) setLinkfireUrl(extLinks.value.linkfire);
    if (rel) {
      const [{ data: rollups }, { data: pkgs }, { data: tiers }, { data: link }] = await Promise.all([
        supabase.from("media_booking_package_categories").select("*, package_categories(name)").eq("release_id", rel.id),
        // Round 287 — media_booking_package_entry_snapshots joined in
        // alongside the lines every package already carried, so
        // snapshotEntriesFor (below) can read a package's grid history
        // straight off `packages` without a separate fetch.
        supabase.from("media_booking_packages").select("*, media_booking_package_lines(*), media_booking_package_entry_snapshots(*)").eq("release_id", rel.id).order("sort_order"),
        // Round 453 followup — terms_text added alongside items (already
        // fetched for referenceDetailFor) so the new "Edit Commitment
        // Terms" popup can show the current global default as a starting
        // point when a package has no override yet.
        supabase.from("contract_type_packages").select("contract_type, items, terms_text"),
        supabase.from("magic_links").select("token").eq("release_id", rel.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
      ]);
      setPackages(pkgs || []);
      let chosenPackageId = null;
      if (pkgs && pkgs.length > 0) {
        const chosen = resolvePackageForRelease(rel.project_type, pkgs);
        chosenPackageId = (chosen || pkgs[0]).id;
        setActivePackageId(chosenPackageId);
      }
      const scopedRollups = chosenPackageId ? (rollups || []).filter((r) => r.package_id === chosenPackageId) : [];
      setSummarizedRows(scopedRollups);
      setSummarizedCategoryIds(new Set(scopedRollups.map((r) => r.category_id)));
      const byCategory = {};
      scopedRollups.forEach((r) => {
        byCategory[r.category_id] = byCategory[r.category_id] ?? true;
        byCategory[r.category_id] = byCategory[r.category_id] && r.skipped;
      });
      setSkippedCategoryIds(new Set(Object.keys(byCategory).filter((id) => byCategory[id])));
      setReferenceTiers(tiers || []);
      setMagicLinkUrl(link ? `${window.location.origin}/pick-package/${link.token}` : null);
    }
    setLoading(false);
  }
  async function refreshPriceDefaults() {
    const { data: priceSetting } = await supabase.from("global_settings").select("value").eq("key", UNIT_PRICE_DEFAULTS_SETTING_KEY).maybeSingle();
    if (priceSetting?.value) {
      try {
        const parsed = JSON.parse(priceSetting.value);
        const merged = {
          categories: { ...DEFAULT_UNIT_PRICES.categories, ...parsed.categories || {} },
          ads: { ...DEFAULT_UNIT_PRICES.ads, ...parsed.ads || {} },
          addons: { ...DEFAULT_UNIT_PRICES.addons, ...parsed.addons || {} }
        };
        priceDefaultsRef.current = merged;
        setPriceDefaults(merged);
      } catch {
      }
    }
  }
  useEffect(() => {
    loadAll();
  }, []);
  async function cloneFromRelease(sourceReleaseId) {
    if (!release) return;
    const [{ data: srcEntries }, { data: srcRollups }, { data: srcPkgs }] = await Promise.all([
      supabase.from("media_booking_content_entries").select("*").eq("release_id", sourceReleaseId),
      supabase.from("media_booking_package_categories").select("*").eq("release_id", sourceReleaseId),
      supabase.from("media_booking_packages").select("*, media_booking_package_lines(*)").eq("release_id", sourceReleaseId).order("sort_order")
    ]);
    logPackageEvent({
      actor: profile?.id,
      releaseId: release.id,
      packageId: release.id,
      packageName: null,
      source: "clone",
      detail: { source_release_id: sourceReleaseId, source_packages: (srcPkgs || []).map((p) => ({ name: p.name, sort_order: p.sort_order, total: (p.media_booking_package_lines || []).reduce((a, l) => a + (l.amount || 0), 0) })), replaced_packages: packages.map((p) => ({ name: p.name, id: p.id })) }
    });
    await Promise.all([
      supabase.from("media_booking_content_entries").delete().eq("release_id", release.id),
      supabase.from("media_booking_package_categories").delete().eq("release_id", release.id),
      supabase.from("media_booking_packages").delete().eq("release_id", release.id)
    ]);
    const pkgIdMap = /* @__PURE__ */ new Map();
    if (srcPkgs && srcPkgs.length > 0) {
      for (const pkg of srcPkgs) {
        const { id, release_id, created_at, media_booking_package_lines, ...pkgRest } = pkg;
        const { data: newPkg } = await supabase.from("media_booking_packages").insert({ ...pkgRest, release_id: release.id }).select().single();
        if (!newPkg) continue;
        pkgIdMap.set(id, newPkg.id);
        if (media_booking_package_lines && media_booking_package_lines.length > 0) {
          const lineRows = media_booking_package_lines.map(({ id: lineId, package_id, ...lineRest }) => ({ ...lineRest, package_id: newPkg.id }));
          await supabase.from("media_booking_package_lines").insert(lineRows);
        }
      }
    }
    if (srcEntries && srcEntries.length > 0) {
      const rows = srcEntries.filter((e) => pkgIdMap.has(e.package_id)).map(({ id, release_id, created_at, package_id, ...rest }) => ({ ...rest, release_id: release.id, package_id: pkgIdMap.get(package_id) }));
      if (rows.length > 0) await supabase.from("media_booking_content_entries").insert(rows);
    }
    if (srcRollups && srcRollups.length > 0) {
      const rows = srcRollups.filter((r) => pkgIdMap.has(r.package_id)).map(({ id, release_id, updated_at, package_id, ...rest }) => ({ ...rest, release_id: release.id, package_id: pkgIdMap.get(package_id) }));
      if (rows.length > 0) await supabase.from("media_booking_package_categories").insert(rows);
    }
    try {
      await fillMissingCellsAfterClone(supabase, Array.from(pkgIdMap.values()), categories);
    } catch (e) {
    }
    await loadAll();
  }
  async function refreshSummarizedRows() {
    if (!release || !activePackage) return [];
    const { data: rollups } = await supabase.from("media_booking_package_categories").select("*, package_categories(name)").eq("release_id", release.id).eq("package_id", activePackage.id);
    setSummarizedRows(rollups || []);
    return rollups || [];
  }
  useEffect(() => {
    if (!selectedCategoryId || !release || !activePackage) return;
    (async () => {
      if (isTikTokChannel) {
        const { data: data2 } = await supabase.from("media_booking_content_entries").select("*").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId).eq("brand", tiktokBrand).order("sort_order");
        setEntries(data2 || []);
        setSummary(null);
        const { data: rollups2 } = await supabase.from("media_booking_package_categories").select("brand, total_posts").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId);
        const totals2 = {};
        TIKTOK_ALL_BRANDS.forEach((b) => totals2[b] = 0);
        (rollups2 || []).forEach((r) => {
          if (r.brand) totals2[r.brand] = r.total_posts;
        });
        setTiktokBrandTotals(totals2);
        const { data: targets } = await supabase.from("media_booking_dot2_targets").select("creation_target, links_paid_target").eq("release_id", release.id).eq("category_id", selectedCategoryId).maybeSingle();
        setDot2Targets(targets || null);
        return;
      }
      let query = supabase.from("media_booking_content_entries").select("*").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId);
      if (isSocial) query = query.eq("brand", brand);
      if (isCommunity) query = query.eq("brand", communityBrand);
      const { data } = await query.order("sort_order");
      setEntries(data || []);
      setSummary(null);
      const { data: rollups } = await supabase.from("media_booking_package_categories").select("brand, total_posts").eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId);
      const totals = {};
      if (brandList) brandList.forEach((b) => totals[b] = 0);
      else totals[""] = 0;
      (rollups || []).forEach((r) => {
        totals[r.brand ?? ""] = r.total_posts;
      });
      setCategoryTotals(totals);
    })();
  }, [selectedCategoryId, brand, communityBrand, tiktokBrand, release, activePackage]);
  async function addRow(platform, brandOverride) {
    if (!activePackage) return;
    const rowBrand = brandOverride ?? (isSocial ? brand : isCommunity ? communityBrand : isTikTokChannel ? tiktokBrand : "");
    const defaultUnitPrice = isAds ? priceDefaultsRef.current.ads[rowBrand]?.[platform] ?? null : null;
    const { data } = await supabase.from("media_booking_content_entries").insert({ release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, platform, brand: rowBrand, unit_price: defaultUnitPrice, sort_order: entries.length }).select().single();
    if (data) setEntries((prev) => [...prev, data]);
    setSummary(null);
  }
  async function updateEntryCount(entry, field, value) {
    setEntries((prev) => prev.map((e) => e.id === entry.id ? { ...e, [field]: value } : e));
    await supabase.from("media_booking_content_entries").update({ [field]: value }).eq("id", entry.id);
    setSummary(null);
  }
  async function removeEntry(entry) {
    await supabase.from("media_booking_content_entries").delete().eq("id", entry.id);
    const remaining = entries.filter((e) => e.id !== entry.id);
    setEntries(remaining);
    setSummary(null);
    const scopeBrand = isAds ? entry.brand || "" : isSocial ? brand : isCommunity ? communityBrand : isTikTokChannel ? tiktokBrand : "";
    const left = isAds ? remaining.filter((e) => (e.brand || "") === scopeBrand) : remaining;
    const hadRollup = (summarizedRows || []).some((r) => r.category_id === selectedCategoryId && (r.brand || "") === scopeBrand && (r.total_posts || r.total_money));
    if (left.length === 0 && hadRollup && activePackage) await handleSummarize(remaining);
  }
  async function handleSummarize(override) {
    const ents = Array.isArray(override) ? override : entries;
    if (!activePackage) return;
    await refreshPriceDefaults();
    if (isTikTokChannel) {
      const rows2 = ents.map((e) => ({
        ...e,
        totalPosts: (e.channel_count || 0) * (e.count_posts || 0) + (e.channel_count_dot2 || 0) * (e.count_posts_dot2 || 0)
      }));
      setSummary(rows2);
      const brandTotal = rows2.reduce((sum, r) => sum + r.totalPosts, 0);
      const subchannelTotals = {};
      rows2.forEach((r) => {
        if (!r.platform) return;
        subchannelTotals[r.platform] = (subchannelTotals[r.platform] || 0) + r.totalPosts;
      });
      await supabase.from("media_booking_package_categories").upsert(
        { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: tiktokBrand, total_posts: brandTotal, platform_quantities: Object.keys(subchannelTotals).length > 0 ? subchannelTotals : null, skipped: false, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
        { onConflict: "release_id,package_id,category_id,brand" }
      );
      setTiktokBrandTotals((prev) => ({ ...prev, [tiktokBrand]: brandTotal }));
      setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
      setSkippedCategoryIds((prev) => {
        const next = new Set(prev);
        next.delete(selectedCategoryId);
        return next;
      });
      const freshRows2 = await refreshSummarizedRows();
      const freshGroup2 = groupSummarizedRows(freshRows2).find((g) => g.categoryId === selectedCategoryId);
      await syncPackageLine(freshGroup2);
      await saveEntrySnapshot(selectedCategoryId, tiktokBrand, ents);
      return;
    }
    if (isAds) {
      const rows2 = ents.map((e) => ({ ...e, amount: (e.count_posts || 0) * (e.unit_price || 0) }));
      setSummary(rows2);
      const totalsByBrand = {};
      const removedBrands = [];
      for (const adsBrandKey of ADS_BRANDS) {
        const brandRows = rows2.filter((r) => r.brand === adsBrandKey);
        const totalMoney = brandRows.reduce((sum, r) => sum + r.amount, 0);
        const totalQty = brandRows.reduce((sum, r) => sum + (r.count_posts || 0), 0);
        const detailText = brandRows.filter((r) => (r.count_posts || 0) > 0).map((r) => `SL ${r.count_posts} ${r.platform}`).join("; ");
        if (brandRows.length === 0 || totalQty === 0 && !detailText) {
          await supabase.from("media_booking_package_categories").delete().eq("release_id", release.id).eq("package_id", activePackage.id).eq("category_id", selectedCategoryId).eq("brand", adsBrandKey);
          const staleLines = (activePackage.media_booking_package_lines || []).filter((l) => l.category_id === selectedCategoryId && (l.brand || "") === adsBrandKey);
          if (staleLines.length > 0) {
            const staleIds = staleLines.map((l) => l.id);
            await supabase.from("media_booking_package_lines").delete().in("id", staleIds);
            setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.filter((l) => !staleIds.includes(l.id)) }));
          }
          removedBrands.push(adsBrandKey);
          continue;
        }
        totalsByBrand[adsBrandKey] = totalQty;
        const metricQuantities = {};
        brandRows.forEach((r) => {
          if ((r.count_posts || 0) > 0) metricQuantities[r.platform] = r.count_posts;
        });
        await supabase.from("media_booking_package_categories").upsert(
          { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: adsBrandKey, total_posts: totalQty, total_money: totalMoney, detail_text: detailText || null, metric_quantities: Object.keys(metricQuantities).length > 0 ? metricQuantities : null, skipped: false, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
          { onConflict: "release_id,package_id,category_id,brand" }
        );
        await syncPackageLine({ key: `${selectedCategoryId}::${adsBrandKey}`, categoryId: selectedCategoryId, categoryName: "Ads", isAds: true, brand: adsBrandKey, totalMoney, totalPosts: totalQty, detailText, metricQuantities });
        await saveEntrySnapshot(selectedCategoryId, adsBrandKey, ents.filter((e) => e.brand === adsBrandKey));
      }
      setCategoryTotals((prev) => {
        const next = { ...prev, ...totalsByBrand };
        removedBrands.forEach((b) => {
          delete next[b];
        });
        return next;
      });
      setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
      setSkippedCategoryIds((prev) => {
        const next = new Set(prev);
        next.delete(selectedCategoryId);
        return next;
      });
      await refreshSummarizedRows();
      return;
    }
    const byPlatform = {};
    PLATFORMS.forEach((p) => byPlatform[p] = { platform: p, channelCount: 0, totalPosts: 0 });
    ents.forEach((e) => {
      if (!e.platform) return;
      const rowChannels = e.channel_count || 1;
      const rowPosts = PHASES.reduce((sum, [key]) => sum + (e[key] || 0), 0);
      byPlatform[e.platform].channelCount += rowChannels;
      byPlatform[e.platform].totalPosts += rowChannels * rowPosts;
    });
    const rows = PLATFORMS.map((p) => byPlatform[p]).filter((r) => r.channelCount > 0);
    setSummary(rows);
    const totalPosts = rows.reduce((sum, r) => sum + r.totalPosts, 0);
    const rollupBrand = isSocial ? brand : isCommunity ? communityBrand : "";
    const platformTotals = {};
    rows.forEach((r) => {
      platformTotals[r.platform] = r.totalPosts;
    });
    await supabase.from("media_booking_package_categories").upsert(
      { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: rollupBrand, total_posts: totalPosts, platform_quantities: Object.keys(platformTotals).length > 0 ? platformTotals : null, skipped: false, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
      { onConflict: "release_id,package_id,category_id,brand" }
    );
    setCategoryTotals((prev) => ({ ...prev, [rollupBrand]: totalPosts }));
    setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
    setSkippedCategoryIds((prev) => {
      const next = new Set(prev);
      next.delete(selectedCategoryId);
      return next;
    });
    const freshRows = await refreshSummarizedRows();
    const freshGroup = groupSummarizedRows(freshRows).find((g) => g.categoryId === selectedCategoryId);
    await syncPackageLine(freshGroup);
    await saveEntrySnapshot(selectedCategoryId, rollupBrand, ents);
  }
  async function handleSkip() {
    if (!activePackage) return;
    const rollupBrand = isTikTokChannel ? "" : isSocial ? brand : isCommunity ? communityBrand : "";
    await supabase.from("media_booking_package_categories").upsert(
      { release_id: release.id, package_id: activePackage.id, category_id: selectedCategoryId, brand: rollupBrand, total_posts: 0, skipped: true, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
      { onConflict: "release_id,package_id,category_id,brand" }
    );
    setSummarizedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
    setSkippedCategoryIds((prev) => new Set(prev).add(selectedCategoryId));
    await refreshSummarizedRows();
  }
  async function saveDot2Targets(patch) {
    const merged = { ...dot2Targets, ...patch };
    setDot2Targets(merged);
    await supabase.from("media_booking_dot2_targets").upsert(
      { release_id: release.id, category_id: selectedCategoryId, ...merged, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
      { onConflict: "release_id,category_id" }
    );
  }
  const allCategoriesSummarized = categories.length > 0 && categories.every((c) => summarizedCategoryIds.has(c.id));
  async function createPackage(name, cloneFromId) {
    const { data: pkg } = await supabase.from("media_booking_packages").insert({ release_id: release.id, name, sort_order: packages.length }).select().single();
    if (!pkg) return;
    logPackageEvent({ actor: profile?.id, releaseId: release.id, packageId: pkg.id, packageName: name, source: "create_package", detail: cloneFromId ? { cloned_from_package_id: cloneFromId } : null });
    let lines = [];
    if (cloneFromId) {
      const source = packages.find((p) => p.id === cloneFromId);
      const cloneRows = (source?.media_booking_package_lines || []).map((l, i) => ({
        package_id: pkg.id,
        category_id: l.category_id,
        brand: l.brand,
        unit: l.unit,
        quantity: l.quantity,
        detail: l.detail,
        unit_price: l.unit_price,
        amount: l.amount,
        metric_quantities: l.metric_quantities || null,
        // Round 114
        sort_order: i
      }));
      if (cloneRows.length > 0) {
        const { data: inserted } = await supabase.from("media_booking_package_lines").insert(cloneRows).select();
        lines = inserted || [];
      }
      const [{ data: srcPkgEntries }, { data: srcPkgRollups }] = await Promise.all([
        supabase.from("media_booking_content_entries").select("*").eq("package_id", cloneFromId),
        supabase.from("media_booking_package_categories").select("*").eq("package_id", cloneFromId)
      ]);
      if (srcPkgEntries && srcPkgEntries.length > 0) {
        const entryRows = srcPkgEntries.map(({ id, package_id, created_at, ...rest }) => ({ ...rest, package_id: pkg.id }));
        await supabase.from("media_booking_content_entries").insert(entryRows);
      }
      if (srcPkgRollups && srcPkgRollups.length > 0) {
        const rollupRows = srcPkgRollups.map(({ id, package_id, updated_at, ...rest }) => ({ ...rest, package_id: pkg.id }));
        await supabase.from("media_booking_package_categories").insert(rollupRows);
      }
    } else {
      const groups = groupSummarizedRows(summarizedRows.filter((r) => !r.skipped));
      const insertRows = groups.map((g, i) => {
        if (g.isAds) {
          const isYoutubeAds = g.brand === "YouTube Ads";
          return {
            package_id: pkg.id,
            category_id: g.categoryId,
            brand: g.brand,
            // Round 125 follow-up — this "seed a brand-new package from
            // already-summarized rows" path was missed by Round 103's fix:
            // syncPackageLine (the normal Summarize-time path) and the
            // clone-from-another-product path both already force YouTube
            // Ads's Chi Tiết to the fixed MCN text, but this one still
            // wrote g.detailText raw — the old "SL 20000 Thruplay (Views)"
            // auto-generated string (see handleSummarize's Ads branch),
            // never the fixed text, for any release where "Create Package"
            // was the very first action after summarizing (no prior
            // syncPackageLine call to have already overwritten it).
            unit: null,
            quantity: isYoutubeAds ? g.totalPosts ?? null : null,
            detail: isYoutubeAds ? YOUTUBE_ADS_DEFAULT_DETAIL : g.detailText || null,
            amount: g.totalMoney ?? null,
            metric_quantities: g.metricQuantities || null,
            // Round 114
            sort_order: i
          };
        }
        const unitPrice = priceDefaultsRef.current.categories[g.categoryName] ?? null;
        return {
          package_id: pkg.id,
          category_id: g.categoryId,
          brand: "",
          unit: referenceDetailFor(referenceTiers, g.categoryName)?.unit || "B\xE0i \u0110\u0103ng",
          quantity: g.totalPosts,
          detail: referenceDetailFor(referenceTiers, g.categoryName)?.detail || null,
          unit_price: unitPrice,
          amount: unitPrice != null ? unitPrice * (g.totalPosts || 0) : null,
          brand_column_quantities: g.brandColumnQuantities ?? null,
          // Round 120
          sort_order: i
        };
      });
      if (insertRows.length > 0) {
        const { data: inserted } = await supabase.from("media_booking_package_lines").insert(insertRows).select();
        lines = inserted || [];
      }
    }
    setPackages((prev) => [...prev, { ...pkg, media_booking_package_lines: lines }]);
    setActivePackageId(pkg.id);
    setNamePopup(null);
  }
  async function deletePackage(pkg) {
    if (!window.confirm(`Delete package "${pkg.name}"? This can't be undone.`)) return;
    const { data: deleted, error } = await supabase.from("media_booking_packages").delete().eq("id", pkg.id).select("id");
    if (error || !deleted || deleted.length === 0) {
      window.alert(`Couldn't delete package "${pkg.name}" \u2014 ${error ? error.message : "the database removed nothing (no permission, or it was already gone). Reload and try again."}`);
      return;
    }
    logPackageEvent({ actor: profile?.id, releaseId: release.id, packageId: pkg.id, packageName: pkg.name, source: "delete_package", detail: { lines_removed: (pkg.media_booking_package_lines || []).length } });
    setPackages((prev) => {
      const next = prev.filter((p) => p.id !== pkg.id);
      if (activePackageId === pkg.id) setActivePackageId(next[0]?.id || null);
      return next;
    });
  }
  function tiktokDisplayTotals() {
    const cells = selectedCategoryId ? lineFor(selectedCategoryId, "")?.brand_column_quantities : null;
    if (!cells || typeof cells !== "object" || Object.keys(cells).length === 0) return tiktokBrandTotals;
    const totals = {};
    TIKTOK_ALL_BRANDS.forEach((b) => totals[b] = 0);
    Object.entries(cells).forEach(([k, v]) => {
      const b = k.split("::")[0];
      if (b in totals) totals[b] += Number(v) || 0;
    });
    return totals;
  }
  function lineFor(categoryId, brand2) {
    return (activePackage?.media_booking_package_lines || []).find((l) => l.category_id === categoryId && (l.brand || "") === (brand2 || ""));
  }
  async function dedupeLinesFor(categoryId, brand2) {
    const matches = (activePackage?.media_booking_package_lines || []).filter((l) => l.category_id === categoryId && (l.brand || "") === (brand2 || ""));
    if (matches.length <= 1) return matches[0] || null;
    const [keep, ...extras] = matches;
    const extraIds = extras.map((l) => l.id);
    await supabase.from("media_booking_package_lines").delete().in("id", extraIds);
    setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.filter((l) => !extraIds.includes(l.id)) }));
    return keep;
  }
  function snapshotEntriesFor(categoryId, brand2) {
    return (activePackage?.media_booking_package_entry_snapshots || []).find((s) => s.category_id === categoryId && (s.brand || "") === (brand2 || ""));
  }
  async function saveEntrySnapshot(categoryId, brand2, rows) {
    if (!activePackage) return;
    const payload = { package_id: activePackage.id, category_id: categoryId, brand: brand2 || "", entries: rows, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
    const { data } = await supabase.from("media_booking_package_entry_snapshots").upsert(payload, { onConflict: "package_id,category_id,brand" }).select().single();
    if (!data) return;
    setPackages((prev) => prev.map((p) => {
      if (p.id !== activePackage.id) return p;
      const existing = p.media_booking_package_entry_snapshots || [];
      const idx = existing.findIndex((s) => s.category_id === categoryId && (s.brand || "") === (brand2 || ""));
      const next = idx >= 0 ? existing.map((s, i) => i === idx ? data : s) : [...existing, data];
      return { ...p, media_booking_package_entry_snapshots: next };
    }));
  }
  function formatSnapshotLine(e, isAdsCategory, isTikTok) {
    if (isAdsCategory) {
      const amt = (e.count_posts || 0) * (e.unit_price || 0);
      return `${e.platform}: ${e.count_posts || 0} \xD7 ${fmtVnd(e.unit_price || 0)} = ${fmtVnd(amt)}`;
    }
    if (isTikTok) {
      const d2 = (e.channel_count_dot2 || 0) * (e.count_posts_dot2 || 0);
      const total = (e.channel_count || 0) * (e.count_posts || 0) + d2;
      return `${e.platform}: ${e.channel_count || 0} k\xEAnh \xD7 ${e.count_posts || 0} b\xE0i${d2 ? ` + \u0110\u1EE3t 2 ${e.channel_count_dot2 || 0} \xD7 ${e.count_posts_dot2 || 0}` : ""} = ${total}`;
    }
    const phaseSum = PHASES.reduce((s, [key]) => s + (e[key] || 0), 0);
    const channels = e.channel_count || 1;
    return `${e.platform}: ${channels} k\xEAnh \xD7 ${phaseSum} b\xE0i = ${channels * phaseSum}`;
  }
  function groupSummarizedRows(rows) {
    const groups = {};
    rows.forEach((r) => {
      const categoryName = r.package_categories?.name || "";
      if (categoryName === "Ads") {
        const key = `${r.category_id}::${r.brand || ""}`;
        groups[key] = { key, categoryId: r.category_id, categoryName, isAds: true, brand: r.brand, totalPosts: r.total_posts, detailText: r.detail_text, totalMoney: r.total_money, metricQuantities: r.metric_quantities || null, rows: [r] };
      } else {
        const key = r.category_id;
        if (!groups[key]) groups[key] = { key, categoryId: r.category_id, categoryName, isAds: false, brand: "", totalPosts: 0, rows: [], brandColumnQuantities: {} };
        groups[key].totalPosts += r.total_posts || 0;
        groups[key].rows.push(r);
        if (r.platform_quantities) {
          Object.entries(r.platform_quantities).forEach(([col, qty]) => {
            groups[key].brandColumnQuantities[`${r.brand || ""}::${col}`] = qty;
          });
        }
      }
    });
    Object.values(groups).forEach((g) => {
      if (g.brandColumnQuantities && Object.keys(g.brandColumnQuantities).length === 0) g.brandColumnQuantities = null;
    });
    return Object.values(groups);
  }
  function currentGroup() {
    const groups = groupSummarizedRows(summarizedRows);
    if (isAds) return groups.find((g) => g.categoryId === selectedCategoryId && g.brand === adsBrand) || null;
    return groups.find((g) => g.categoryId === selectedCategoryId) || null;
  }
  function checkPackageLineConvergence({ categoryId, brand: brand2, existing, newQuantity, newUnitPrice }) {
    if (newQuantity == null || !release) return;
    const key = (b) => b || "";
    const sibling = packages.find((p) => {
      if (p.id === activePackage.id) return false;
      const line = (p.media_booking_package_lines || []).find(
        (l) => l.category_id === categoryId && key(l.brand) === key(brand2)
      );
      return !!line && line.quantity === newQuantity && (line.unit_price ?? null) === (newUnitPrice ?? null);
    });
    if (!sibling) return;
    logPackageLineConvergence({
      actor: profile?.id,
      releaseId: release.id,
      packageId: activePackage.id,
      packageName: activePackage.name,
      categoryId,
      brand: brand2,
      lineId: existing?.id ?? null,
      beforeQuantity: existing?.quantity ?? null,
      beforeUnitPrice: existing?.unit_price ?? null,
      afterQuantity: newQuantity,
      afterUnitPrice: newUnitPrice,
      matchedPackageId: sibling.id,
      matchedPackageName: sibling.name
    });
  }
  function auditLineWrite(source, line, afterPatch, pkg = activePackage) {
    if (!release || !pkg) return;
    const pick = (o) => ({ quantity: o?.quantity ?? null, amount: o?.amount ?? null, unit_price: o?.unit_price ?? null });
    logPackageLineChange({
      actor: profile?.id,
      releaseId: release.id,
      packageId: pkg.id,
      packageName: pkg.name,
      lineId: line?.id ?? null,
      source,
      before: line ? pick(line) : null,
      after: pick({ ...line || {}, ...afterPatch })
    });
  }
  async function syncPackageLine(group) {
    if (!activePackage || !group) return;
    const existing = await dedupeLinesFor(group.categoryId, group.brand);
    if (group.isAds) {
      const isYoutubeAds = group.brand === "YouTube Ads";
      const qty = isYoutubeAds ? group.totalPosts ?? null : null;
      const metricQuantities = Object.keys(group.metricQuantities || {}).length > 0 ? group.metricQuantities : null;
      if (existing) {
        const backfillYoutubeUnitPrice = existing.unit_price == null ? qty ? Math.round((group.totalMoney ?? 0) / qty) : release?.package_locked ? null : priceDefaultsRef.current.ads["YouTube Ads"]?.["Thruplay (Views)"] ?? null : null;
        const patch = isYoutubeAds ? { quantity: qty, amount: group.totalMoney ?? null, detail: YOUTUBE_ADS_DEFAULT_DETAIL, metric_quantities: metricQuantities, ...backfillYoutubeUnitPrice != null ? { unit_price: backfillYoutubeUnitPrice } : {} } : { quantity: qty, amount: group.totalMoney ?? null, metric_quantities: metricQuantities };
        if (isYoutubeAds) {
          checkPackageLineConvergence({
            categoryId: group.categoryId,
            brand: group.brand,
            existing,
            newQuantity: qty,
            newUnitPrice: patch.unit_price !== void 0 ? patch.unit_price : existing.unit_price
          });
        }
        auditLineWrite("summarize", existing, patch);
        await supabase.from("media_booking_package_lines").update(patch).eq("id", existing.id);
        setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => l.id === existing.id ? { ...l, ...patch } : l) }));
      } else {
        const unitPrice = isYoutubeAds ? qty ? Math.round((group.totalMoney ?? 0) / qty) : priceDefaultsRef.current.ads["YouTube Ads"]?.["Thruplay (Views)"] ?? null : null;
        const detail = isYoutubeAds ? YOUTUBE_ADS_DEFAULT_DETAIL : group.detailText || null;
        const insertPayload = {
          package_id: activePackage.id,
          category_id: group.categoryId,
          brand: group.brand,
          unit: null,
          quantity: qty,
          detail,
          unit_price: unitPrice,
          amount: group.totalMoney ?? null,
          metric_quantities: metricQuantities,
          sort_order: (activePackage.media_booking_package_lines || []).length
        };
        if (isYoutubeAds) {
          checkPackageLineConvergence({
            categoryId: group.categoryId,
            brand: group.brand,
            existing: null,
            newQuantity: qty,
            newUnitPrice: unitPrice
          });
        }
        const { data: line } = await supabase.from("media_booking_package_lines").insert(insertPayload).select().single();
        if (line) setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: [...p.media_booking_package_lines || [], line] }));
      }
      return;
    }
    const categoryName = group.categoryName;
    if (existing) {
      const backfillUnitPrice = existing.unit_price == null ? release?.package_locked ? null : priceDefaultsRef.current.categories[categoryName] ?? null : existing.unit_price;
      const prevGroup = groupSummarizedRows(summarizedRows).find((g) => g.categoryId === group.categoryId);
      const prevGridTotal = prevGroup ? prevGroup.totalPosts : null;
      const cellsJson = (o) => JSON.stringify(Object.keys(o || {}).sort().map((k) => [k, o[k]]));
      let unlockAfterOverwrite = false;
      if (existing.manual_lock) {
        const totalDiffers = group.totalPosts !== existing.quantity;
        const cellsDiffer = cellsJson(existing.brand_column_quantities) !== cellsJson(group.brandColumnQuantities);
        if (totalDiffers || cellsDiffer) {
          const proceedLocked = window.confirm(
            `"${categoryName}" is LOCKED on this tier (typed by hand or restored from a backup).

On the line now: total ${existing.quantity}.
From this tier's DSP grid: total ${group.totalPosts}${cellsDiffer ? " (the per-column numbers differ too)" : ""}.

OK = replace the line with the grid numbers and unlock it.
Cancel = keep the line as it is.`
          );
          if (!proceedLocked) return;
          unlockAfterOverwrite = true;
        } else {
          unlockAfterOverwrite = true;
        }
      }
      if (!existing.manual_lock && existing.quantity != null && prevGridTotal != null && existing.quantity !== prevGridTotal && group.totalPosts !== existing.quantity) {
        const proceed = window.confirm(
          `"${categoryName}" is ${existing.quantity} on this line, but the DSP grid says ${group.totalPosts}.

The line was changed by hand. Summarize will replace it with ${group.totalPosts}, and the next Summarize will do the same again.

OK = replace the line with ${group.totalPosts}.
Cancel = keep ${existing.quantity} (then fix the DSP grid so it matches, and Summarize again).`
        );
        if (!proceed) return;
      }
      const patch = { quantity: group.totalPosts, brand_column_quantities: group.brandColumnQuantities ?? null, ...existing.unit_price == null && backfillUnitPrice != null ? { unit_price: backfillUnitPrice } : {}, ...unlockAfterOverwrite ? { manual_lock: false } : {} };
      const amount = computeLineAmount({ ...existing, ...patch });
      const fullPatch = { ...patch, amount };
      checkPackageLineConvergence({
        categoryId: group.categoryId,
        brand: existing.brand,
        existing,
        newQuantity: fullPatch.quantity,
        newUnitPrice: fullPatch.unit_price !== void 0 ? fullPatch.unit_price : existing.unit_price
      });
      auditLineWrite("summarize", existing, fullPatch);
      await supabase.from("media_booking_package_lines").update(fullPatch).eq("id", existing.id);
      setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => l.id === existing.id ? { ...l, ...fullPatch } : l) }));
    } else {
      const unitPrice = priceDefaultsRef.current.categories[categoryName] ?? null;
      const insertPayload = {
        package_id: activePackage.id,
        category_id: group.categoryId,
        brand: "",
        unit: referenceDetailFor(referenceTiers, categoryName)?.unit || "B\xE0i \u0110\u0103ng",
        quantity: group.totalPosts,
        detail: referenceDetailFor(referenceTiers, categoryName)?.detail || null,
        unit_price: unitPrice,
        amount: unitPrice != null ? unitPrice * (group.totalPosts || 0) : null,
        brand_column_quantities: group.brandColumnQuantities ?? null,
        sort_order: (activePackage.media_booking_package_lines || []).length
      };
      checkPackageLineConvergence({
        categoryId: group.categoryId,
        brand: insertPayload.brand,
        existing: null,
        newQuantity: insertPayload.quantity,
        newUnitPrice: insertPayload.unit_price
      });
      const { data: line } = await supabase.from("media_booking_package_lines").insert(insertPayload).select().single();
      if (line) setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: [...p.media_booking_package_lines || [], line] }));
    }
  }
  async function updateLine(line, patch) {
    const merged = { ...line, ...patch };
    const cat = categories.find((c) => c.id === line.category_id);
    const isAdsLine = cat?.name === "Ads";
    const amount = isAdsLine ? line.amount : computeLineAmount(merged);
    const fullPatch = { ...patch, amount, ...patch.quantity !== void 0 ? { manual_lock: true } : {} };
    if (patch.quantity !== void 0 || patch.unit_price !== void 0) {
      checkPackageLineConvergence({
        categoryId: line.category_id,
        brand: line.brand,
        existing: line,
        newQuantity: merged.quantity,
        newUnitPrice: merged.unit_price
      });
    }
    auditLineWrite("edit", line, fullPatch);
    let writePatch = fullPatch;
    const { error: writeErr } = await supabase.from("media_booking_package_lines").update(fullPatch).eq("id", line.id);
    if (writeErr && "manual_lock" in fullPatch) {
      const { manual_lock: _ignored, ...withoutLock } = fullPatch;
      writePatch = withoutLock;
      await supabase.from("media_booking_package_lines").update(withoutLock).eq("id", line.id);
    }
    setPackages((prev) => prev.map((p) => p.id !== activePackageId ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => l.id === line.id ? { ...l, ...writePatch } : l) }));
  }
  async function syncYoutubeAdsLine(line, field, value) {
    const adsCategoryId = line.category_id;
    const { data: existingEntry } = await supabase.from("media_booking_content_entries").select("*").eq("release_id", release.id).eq("package_id", line.package_id).eq("category_id", adsCategoryId).eq("brand", "YouTube Ads").order("sort_order").limit(1).maybeSingle();
    let entryAfter;
    if (existingEntry) {
      await supabase.from("media_booking_content_entries").update({ [field]: value }).eq("id", existingEntry.id);
      entryAfter = { ...existingEntry, [field]: value };
    } else {
      const insertPayload = {
        release_id: release.id,
        package_id: line.package_id,
        category_id: adsCategoryId,
        brand: "YouTube Ads",
        platform: "Thruplay (Views)",
        count_posts: field === "count_posts" ? value : 0,
        unit_price: field === "unit_price" ? value : priceDefaultsRef.current.ads["YouTube Ads"]?.["Thruplay (Views)"] ?? null,
        sort_order: 0
      };
      const { data: inserted } = await supabase.from("media_booking_content_entries").insert(insertPayload).select().single();
      entryAfter = inserted;
    }
    if (!entryAfter) return;
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === entryAfter.id);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = entryAfter;
      return next;
    });
    const totalMoney = (entryAfter.count_posts || 0) * (entryAfter.unit_price || 0);
    await supabase.from("media_booking_package_categories").upsert(
      { release_id: release.id, package_id: line.package_id, category_id: adsCategoryId, brand: "YouTube Ads", total_posts: entryAfter.count_posts || 0, total_money: totalMoney, skipped: false, updated_at: (/* @__PURE__ */ new Date()).toISOString() },
      { onConflict: "release_id,package_id,category_id,brand" }
    );
    const linePatch = { quantity: entryAfter.count_posts || 0, unit_price: entryAfter.unit_price ?? null, amount: totalMoney };
    checkPackageLineConvergence({
      categoryId: adsCategoryId,
      brand: "YouTube Ads",
      existing: line,
      newQuantity: linePatch.quantity,
      newUnitPrice: linePatch.unit_price
    });
    auditLineWrite("youtube_ads_edit", line, linePatch);
    await supabase.from("media_booking_package_lines").update(linePatch).eq("id", line.id);
    setPackages((prev) => prev.map((p) => p.id !== activePackageId ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.map((l) => l.id === line.id ? { ...l, ...linePatch } : l) }));
  }
  function toggleLinePricing(line) {
    updateLine(line, { is_package_priced: !line.is_package_priced });
  }
  async function toggleRecordingStudio() {
    if (!release) return;
    const next = !release.recording_studio_included;
    setRelease((r) => ({ ...r, recording_studio_included: next }));
    await supabase.from("releases").update({ recording_studio_included: next }).eq("id", release.id);
  }
  async function saveTermsOverride(pkg, text) {
    if (!pkg) return;
    const value = text && text.trim() ? text : null;
    setPackages((prev) => prev.map((p) => p.id === pkg.id ? { ...p, terms_text_override: value } : p));
    await supabase.from("media_booking_packages").update({ terms_text_override: value }).eq("id", pkg.id);
  }
  async function saveYoutubeAdsField(field, value) {
    if (!release) return;
    setRelease((r) => ({ ...r, [field]: value }));
    await supabase.from("releases").update({ [field]: value }).eq("id", release.id);
  }
  async function addPrebuiltLine(addon) {
    if (!activePackage) return;
    const defaultAmount = priceDefaultsRef.current.addons?.[addon.name] ?? null;
    const { data: line } = await supabase.from("media_booking_package_lines").insert({
      package_id: activePackage.id,
      category_id: null,
      platform: addon.name,
      brand: "",
      unit: addon.unit,
      quantity: 1,
      detail: addon.detail,
      amount: defaultAmount,
      sort_order: (activePackage.media_booking_package_lines || []).length
    }).select().single();
    if (line) setPackages((prev) => prev.map((p) => p.id !== activePackage.id ? p : { ...p, media_booking_package_lines: [...p.media_booking_package_lines || [], line] }));
  }
  async function deleteLine(line) {
    auditLineWrite("delete_line", line, { quantity: null, amount: null, unit_price: null });
    await supabase.from("media_booking_package_lines").delete().eq("id", line.id);
    setPackages((prev) => prev.map((p) => p.id !== activePackageId ? p : { ...p, media_booking_package_lines: p.media_booking_package_lines.filter((l) => l.id !== line.id) }));
  }
  async function reorderLines(orderedLines) {
    setPackages((prev) => prev.map((p) => p.id !== activePackageId ? p : { ...p, media_booking_package_lines: orderedLines.map((l, i) => ({ ...l, sort_order: i })) }));
    await Promise.all(orderedLines.map((l, i) => supabase.from("media_booking_package_lines").update({ sort_order: i }).eq("id", l.id)));
  }
  async function handleGenerateLink() {
    if (!release) return;
    setGeneratingLink(true);
    const { data, error } = await supabase.from("magic_links").insert({ release_id: release.id }).select("token").single();
    setGeneratingLink(false);
    if (!error && data) {
      const url = `${window.location.origin}/pick-package/${data.token}`;
      await supabase.from("releases").update({ link_media_report: url }).eq("id", release.id);
      setMagicLinkUrl(url);
    }
  }
  const hasSavedPackage = packages.length > 0;
  if (!canEdit) {
    return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 0 : 20 }, onClick: onClose }, /* @__PURE__ */ React.createElement(
      "div",
      {
        style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, maxWidth: 420, width: "100%", padding: 24 },
        onClick: (e) => e.stopPropagation()
      },
      /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Not available for your role."),
      /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, style: { marginTop: 16 }, onClick: onClose }, "Close")
    ));
  }
  const shownTiktokTotals = isTikTokChannel ? tiktokDisplayTotals() : tiktokBrandTotals;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 0 : 20 }, onClick: onClose }, /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        background: "var(--bg)",
        border: isMobile ? "none" : "1px solid var(--border-strong)",
        borderRadius: isMobile ? 0 : 10,
        maxWidth: isMobile ? "100vw" : showBuildPopup ? 1600 : 900,
        width: "100%",
        height: isMobile ? "100vh" : void 0,
        maxHeight: isMobile ? "100vh" : "88vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      },
      onClick: (e) => e.stopPropagation()
    },
    loading ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState, style: { padding: 24 } }, "Loading\u2026") : /* @__PURE__ */ React.createElement(React.Fragment, null, isMobile && showBuildPopup && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", borderBottom: "1px solid var(--border)", flexShrink: 0 } }, [["data", "Data Entry"], ["package", "Package"]].map(([key, label]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key,
        onClick: () => setMobileTab(key),
        style: {
          flex: 1,
          padding: "12px 0",
          fontSize: 13,
          fontWeight: 700,
          cursor: "pointer",
          border: "none",
          borderBottom: mobileTab === key ? "2px solid var(--accent)" : "2px solid transparent",
          background: "transparent",
          color: mobileTab === key ? "var(--accent-soft)" : "var(--text-faint)"
        }
      },
      label
    ))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flex: 1, overflow: "hidden", flexDirection: isMobile ? "column" : "row" } }, (!isMobile || !showBuildPopup || mobileTab === "data") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { width: isMobile ? "100%" : showBuildPopup ? 160 : 190, borderRight: isMobile ? "none" : "1px solid var(--border)", borderBottom: isMobile ? "1px solid var(--border)" : "none", flexShrink: 0, padding: 16, overflowY: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 10 } }, "H\u1EA1ng M\u1EE5c"), categories.map((c) => {
      const done = summarizedCategoryIds.has(c.id);
      const skipped = skippedCategoryIds.has(c.id);
      return /* @__PURE__ */ React.createElement(
        "button",
        {
          key: c.id,
          onClick: () => setSelectedCategoryId(c.id),
          style: {
            display: "block",
            width: "100%",
            textAlign: "left",
            padding: "8px 10px",
            fontSize: 13,
            fontWeight: 700,
            borderRadius: 6,
            marginBottom: 4,
            cursor: "pointer",
            border: selectedCategoryId === c.id ? "1px solid var(--accent)" : "1px solid transparent",
            background: selectedCategoryId === c.id ? "rgba(255,107,26,0.1)" : "transparent",
            color: selectedCategoryId === c.id ? "var(--accent-soft)" : "var(--text)"
          }
        },
        c.name,
        " ",
        done && /* @__PURE__ */ React.createElement("span", { style: { color: skipped ? "var(--text-faint)" : "var(--success-fg)" } }, "\u25CF"),
        skipped && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "var(--text-faint)", marginLeft: 4 } }, "SKIPPED")
      );
    }), isSocial && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 } }, "Brand"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4 } }, BRANDS.map((b) => /* @__PURE__ */ React.createElement("button", { key: b, onClick: () => setBrand(b), style: { flex: 1, padding: "6px 0", fontSize: 12, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: brand === b ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: brand === b ? "rgba(255,107,26,0.1)" : "transparent", color: brand === b ? "var(--accent-soft)" : "var(--text)" } }, b)))), isCommunity && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 } }, "Brand"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 4 } }, COMMUNITY_BRANDS.map((b) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: b,
        onClick: () => setCommunityBrand(b),
        style: { textAlign: "left", padding: "6px 8px", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: communityBrand === b ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: communityBrand === b ? "rgba(255,107,26,0.1)" : "transparent", color: communityBrand === b ? "var(--accent-soft)" : "var(--text)" }
      },
      b
    )))), isAds && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 } }, "Ad Platform"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 4 } }, ADS_BRANDS.map((b) => {
      const brandEntryCount = entries.filter((e) => e.brand === b).length;
      return /* @__PURE__ */ React.createElement(
        "button",
        {
          key: b,
          onClick: () => setAdsBrand(b),
          style: {
            textAlign: "left",
            padding: "6px 8px",
            fontSize: 11,
            fontWeight: 700,
            borderRadius: 6,
            cursor: "pointer",
            border: adsBrand === b ? `1px solid ${ADS_BRAND_COLORS[b]}` : "1px solid var(--border-strong)",
            background: adsBrand === b ? ADS_BRAND_COLORS[b] : "transparent",
            color: adsBrand === b ? "#fff" : "var(--text)"
          }
        },
        b,
        " ",
        brandEntryCount > 0 && /* @__PURE__ */ React.createElement("span", { style: { opacity: 0.8 } }, "(", brandEntryCount, ")")
      );
    }))), isTikTokChannel && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 } }, "Group"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 14 } }, Object.keys(TIKTOK_GROUPS).map((g) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: g,
        onClick: () => {
          setTiktokGroup(g);
          setTiktokBrand(TIKTOK_GROUPS[g][0]);
        },
        style: { flex: 1, padding: "6px 0", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: tiktokGroup === g ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: tiktokGroup === g ? "rgba(255,107,26,0.1)" : "transparent", color: tiktokGroup === g ? "var(--accent-soft)" : "var(--text)" }
      },
      g
    ))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 } }, "Brand"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 4 } }, TIKTOK_GROUPS[tiktokGroup].map((b) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: b,
        onClick: () => setTiktokBrand(b),
        style: { textAlign: "left", padding: "6px 8px", fontSize: 11, fontWeight: 700, borderRadius: 6, cursor: "pointer", border: tiktokBrand === b ? "1px solid var(--accent)" : "1px solid var(--border-strong)", background: tiktokBrand === b ? "rgba(255,107,26,0.1)" : "transparent", color: tiktokBrand === b ? "var(--accent-soft)" : "var(--text)" }
      },
      b,
      " ",
      shownTiktokTotals[b] > 0 && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--success-fg)" } }, "\u25CF")
    ))))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, padding: 20, overflowY: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Package Builder"), /* @__PURE__ */ React.createElement("h2", { style: { fontSize: 18, fontWeight: 800, margin: 0 } }, release?.title || ticket.data?.releaseId), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)" } }, release?.main_artist, " \xB7 ", selectedCategory?.name, isSocial ? ` \u2014 ${brand}` : "", isCommunity ? ` \u2014 ${communityBrand}` : "", isTikTokChannel ? ` \u2014 ${tiktokBrand}` : "", isAds ? ` \u2014 ${adsBrand}` : "")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: () => setShowClonePopup(true) }, "Clone from another product"), /* @__PURE__ */ React.createElement("button", { onClick: onClose, style: { background: "none", border: "none", color: "var(--text-faint)", fontSize: 20, cursor: "pointer" } }, "\u2715"))), !activePackage ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Create a package first \u2014 the grid saves into whichever package is active.", /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: () => {
      setShowBuildPopup(true);
      setNamePopup("create");
    } }, "Create package"))) : /* @__PURE__ */ React.createElement(React.Fragment, null, !isAds && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" } }, rowOptions.map((p) => /* @__PURE__ */ React.createElement("button", { key: p, className: styles.btnSmall, onClick: () => addRow(p) }, "+ ", p))), isAds ? (
      // Ads keeps its own metric list + Đơn Giá-at-entry-level
      // shape, but now shows only the ad-platform group picked
      // in the left "Ad Platform" bracket (same single-active-
      // brand pattern as Social/Community/TikTok Channel)
      // instead of stacking all 4 colored tables at once.
      // Summarize still mushes ALL 4 groups' entries into one
      // rollup regardless of which is on screen — this is
      // purely a display change.
      (() => {
        const brandEntries = entries.filter((e) => e.brand === adsBrand);
        return /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { background: ADS_BRAND_COLORS[adsBrand], color: "#fff", padding: "8px 12px", fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 } }, adsBrand), /* @__PURE__ */ React.createElement("div", { style: { padding: 10, display: "flex", gap: 6, flexWrap: "wrap", borderBottom: brandEntries.length > 0 ? "1px solid var(--border)" : void 0 } }, ADS_METRICS[adsBrand].map((metric) => /* @__PURE__ */ React.createElement("button", { key: metric, className: styles.btnSmall, onClick: () => addRow(metric, adsBrand) }, "+ ", metric))), brandEntries.length > 0 ? /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null), /* @__PURE__ */ React.createElement("th", null, "S\u1ED1 L\u01B0\u1EE3ng"), /* @__PURE__ */ React.createElement("th", null, "\u0110\u01A1n Gi\xE1"), /* @__PURE__ */ React.createElement("th", null, "Th\xE0nh Ti\u1EC1n"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, brandEntries.map((entry) => /* @__PURE__ */ React.createElement("tr", { key: entry.id }, /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12, fontWeight: 700 } }, entry.platform), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
          "input",
          {
            type: "number",
            className: styles.input,
            style: { width: 80, padding: "4px 6px", fontSize: 12 },
            defaultValue: entry.count_posts || 0,
            onBlur: (e) => updateEntryCount(entry, "count_posts", parseInt(e.target.value, 10) || 0)
          }
        )), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
          ThousandInput,
          {
            className: styles.input,
            style: { width: 90, padding: "4px 6px", fontSize: 12 },
            value: entry.unit_price || 0,
            onCommit: (n) => updateEntryCount(entry, "unit_price", n ?? 0)
          }
        )), /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12, fontWeight: 700 } }, fmtVnd((entry.count_posts || 0) * (entry.unit_price || 0))), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("button", { onClick: () => removeEntry(entry), style: { background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" } }, "\u2715")))))) : /* @__PURE__ */ React.createElement("div", { style: { padding: 14, fontSize: 12, color: "var(--text-faint)" } }, "No metrics added yet for ", adsBrand, "."));
      })()
    ) : entries.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Pick a DSP above to add a row.") : isTikTokChannel ? /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { rowSpan: 2 }, "K\xEAnh"), /* @__PURE__ */ React.createElement("th", { colSpan: 2, style: { textAlign: "center" } }, "\u0110\u1EE2T 1"), /* @__PURE__ */ React.createElement("th", { colSpan: 2, style: { textAlign: "center", borderLeft: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setShowDot2Popup(true),
        style: { background: "none", border: "none", color: "var(--accent-soft)", fontWeight: 700, fontSize: 11, cursor: "pointer", padding: 0, textTransform: "uppercase", letterSpacing: 0.5 },
        title: "Set Creation c\u1EA7n \u0111\u1EA1t / S\u1ED1 Link \u0110\xE3 Tr\u1EA3 C\u1EA7n \u0110\u1EA1t for \u0110\u1EE3t 2"
      },
      "\u0110\u1EE2T 2 \u2699"
    )), summary && /* @__PURE__ */ React.createElement("th", { rowSpan: 2, style: { borderLeft: "1px solid var(--border)" } }, "S\u1ED1 L\u01B0\u1EE3ng B\xE0i \u0110\u0103ng"), /* @__PURE__ */ React.createElement("th", { rowSpan: 2 })), /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { style: { fontSize: 10, fontWeight: 400 } }, "S\u1ED1 K\xEAnh"), /* @__PURE__ */ React.createElement("th", { style: { fontSize: 10, fontWeight: 400 } }, "S\u1ED1 B\xE0i"), /* @__PURE__ */ React.createElement("th", { style: { fontSize: 10, fontWeight: 400, borderLeft: "1px solid var(--border)" } }, "S\u1ED1 K\xEAnh"), /* @__PURE__ */ React.createElement("th", { style: { fontSize: 10, fontWeight: 400 } }, "S\u1ED1 B\xE0i"))), /* @__PURE__ */ React.createElement("tbody", null, entries.map((entry) => {
      const summaryRow = summary?.find((r) => r.id === entry.id);
      return /* @__PURE__ */ React.createElement("tr", { key: entry.id }, /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12, fontWeight: 700 } }, entry.platform), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "number",
          className: styles.input,
          style: { width: 55, padding: "4px 6px", fontSize: 12 },
          defaultValue: entry.channel_count || 0,
          onBlur: (e) => updateEntryCount(entry, "channel_count", parseInt(e.target.value, 10) || 0)
        }
      )), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "number",
          className: styles.input,
          style: { width: 55, padding: "4px 6px", fontSize: 12 },
          defaultValue: entry.count_posts || 0,
          onBlur: (e) => updateEntryCount(entry, "count_posts", parseInt(e.target.value, 10) || 0)
        }
      )), /* @__PURE__ */ React.createElement("td", { style: { borderLeft: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "number",
          className: styles.input,
          style: { width: 55, padding: "4px 6px", fontSize: 12 },
          defaultValue: entry.channel_count_dot2 || 0,
          onBlur: (e) => updateEntryCount(entry, "channel_count_dot2", parseInt(e.target.value, 10) || 0)
        }
      )), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "number",
          className: styles.input,
          style: { width: 55, padding: "4px 6px", fontSize: 12 },
          defaultValue: entry.count_posts_dot2 || 0,
          onBlur: (e) => updateEntryCount(entry, "count_posts_dot2", parseInt(e.target.value, 10) || 0)
        }
      )), summary && /* @__PURE__ */ React.createElement("td", { style: { borderLeft: "1px solid var(--border)", fontWeight: 700 } }, summaryRow?.totalPosts ?? 0), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("button", { onClick: () => removeEntry(entry), style: { background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" } }, "\u2715")));
    }))) : /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { rowSpan: 2 }, "DSP"), isCommunity && /* @__PURE__ */ React.createElement("th", { rowSpan: 2 }, "S\u1ED1 K\xEAnh"), PHASE_GROUPS.map(([label, span], i) => /* @__PURE__ */ React.createElement("th", { key: label, colSpan: span, style: { textAlign: "center", borderLeft: i > 0 ? "1px solid var(--border)" : void 0 } }, label)), /* @__PURE__ */ React.createElement("th", { rowSpan: 2 })), /* @__PURE__ */ React.createElement("tr", null, PHASES.map(([key, label]) => /* @__PURE__ */ React.createElement("th", { key: label, style: { fontSize: 10, fontWeight: 400, borderLeft: PHASE_GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : void 0 } }, label)))), /* @__PURE__ */ React.createElement("tbody", null, entries.map((entry) => /* @__PURE__ */ React.createElement("tr", { key: entry.id }, /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12, fontWeight: 700 } }, entry.platform), isCommunity && /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "number",
        className: styles.input,
        style: { width: 55, padding: "4px 6px", fontSize: 12 },
        defaultValue: entry.channel_count ?? 1,
        onBlur: (e) => updateEntryCount(entry, "channel_count", parseInt(e.target.value, 10) || 0)
      }
    )), PHASES.map(([key]) => /* @__PURE__ */ React.createElement("td", { key, style: { borderLeft: PHASE_GROUP_START_KEYS.has(key) ? "1px solid var(--border)" : void 0 } }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "number",
        className: styles.input,
        style: { width: 55, padding: "4px 6px", fontSize: 12 },
        defaultValue: entry[key] || 0,
        onBlur: (e) => updateEntryCount(entry, key, parseInt(e.target.value, 10) || 0)
      }
    ))), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("button", { onClick: () => removeEntry(entry), style: { background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer" } }, "\u2715")))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: () => handleSummarize(), disabled: entries.length === 0 }, "Summarize"), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: styles.btnSecondary,
        onClick: handleSkip,
        disabled: entries.length > 0,
        title: entries.length > 0 ? "Can't skip \u2014 this H\u1EA1ng M\u1EE5c already has rows" : "Mark as intentionally not applicable"
      },
      "Skip"
    ))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, activePackage && (() => {
      const group = currentGroup();
      if (!group) return null;
      const line = lineFor(group.categoryId, group.brand);
      if (!line) return null;
      return /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", fontSize: 11, color: "var(--success-fg)" } }, '\u2713 In "', activePackage.name, '"');
    })()), activePackage && release?.project_type && (() => {
      const isChosenPackage = resolvePackageForRelease(release.project_type, packages)?.id === activePackage.id;
      const label = isChosenPackage ? release.package_locked ? "This package has been chosen by artist, please be advised that changing the number will affect the promotion package url as well as the booking board." : "This package matches the release's current package type \u2014 numbers here will show on the booking board." : release.package_locked ? "This package is not chosen by artist, editing will not affect booking board." : "This package does not match the release's current package type \u2014 numbers here will NOT show on the booking board.";
      return /* @__PURE__ */ React.createElement(
        "div",
        {
          style: {
            marginTop: 8,
            fontSize: 12,
            fontWeight: 700,
            padding: "8px 12px",
            borderRadius: 6,
            background: isChosenPackage ? "var(--warn-bg)" : "var(--bg-hover)",
            color: isChosenPackage ? "var(--warn-fg)" : "var(--text-faint)",
            border: `1px solid ${isChosenPackage ? "var(--warn-fg)" : "var(--border)"}`
          }
        },
        label
      );
    })(), activePackage && (() => {
      const group = currentGroup();
      if (!group) return null;
      const line = lineFor(group.categoryId, group.brand);
      if (!line) return null;
      const isAdsLine = group.isAds;
      const isYoutubeAdsLine = isAdsLine && group.brand === "YouTube Ads";
      const isOtherAdsLine = isAdsLine && !isYoutubeAdsLine;
      return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 6 } }, 'Already in "', activePackage.name, '" \u2014 edit directly, or Summarize above to overwrite from the grid'), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement("label", { style: { fontSize: 11, color: "var(--text-faint)" } }, "S\u1ED1 L\u01B0\u1EE3ng", isYoutubeAdsLine ? /* @__PURE__ */ React.createElement("div", { style: { padding: "4px 8px", fontSize: 12, marginTop: 2 } }, line.quantity ?? 0, " thruplay") : isOtherAdsLine ? (
        // Round 114 — this used to be a flat "— (per-
        // entry on the grid)" because there was no
        // single Số Lượng for a multi-metric Ads brand.
        // There's still no single number (that's still
        // true — edit the metric rows on the left grid,
        // not here), but the real per-metric quantities
        // ARE now persisted on the line (metric_quantities,
        // written by handleSummarize) — so show that
        // breakdown instead of a bare dash.
        /* @__PURE__ */ React.createElement("div", { style: { padding: "4px 8px", fontSize: 12, marginTop: 2, color: "var(--text-faint)" }, title: "Not a single number for this brand \u2014 edit the metric rows on the left grid instead." }, Object.keys(line.metric_quantities || {}).length > 0 ? Object.entries(line.metric_quantities).map(([m, q]) => `${q} ${m}`).join(", ") : "\u2014 (per-entry on the grid)")
      ) : /* @__PURE__ */ React.createElement(
        "input",
        {
          key: `${line.id}-qty`,
          type: "number",
          className: styles.input,
          style: { display: "block", padding: "4px 8px", fontSize: 12, width: 100, marginTop: 2 },
          defaultValue: line.quantity ?? "",
          onBlur: (e) => updateLine(line, { quantity: e.target.value === "" ? null : Number(e.target.value) })
        }
      )), /* @__PURE__ */ React.createElement("label", { style: { fontSize: 11, color: "var(--text-faint)" } }, "\u0110\u01A1n Gi\xE1", isOtherAdsLine ? (
        // Same reasoning as Số Lượng above — a per-unit
        // price doesn't exist at the line level for a
        // brand priced per-entry on the left grid.
        /* @__PURE__ */ React.createElement("div", { style: { padding: "4px 8px", fontSize: 12, marginTop: 2, color: "var(--text-faint)" } }, fmtVnd(line.amount))
      ) : /* @__PURE__ */ React.createElement(
        NumberInput,
        {
          decimal: true,
          key: `${line.id}-price`,
          className: styles.input,
          style: { display: "block", padding: "4px 8px", fontSize: 12, width: 130, marginTop: 2 },
          defaultValue: line.unit_price ?? "",
          onBlur: (e) => updateLine(line, { unit_price: e.target.value === "" ? null : Number(e.target.value) })
        }
      )), /* @__PURE__ */ React.createElement("label", { style: { fontSize: 11, color: "var(--text-faint)", flex: "1 1 200px" } }, "Chi Ti\u1EBFt", isYoutubeAdsLine ? /* @__PURE__ */ React.createElement("div", { style: { padding: "4px 8px", fontSize: 12, marginTop: 2 } }, line.detail || YOUTUBE_ADS_DEFAULT_DETAIL) : /* @__PURE__ */ React.createElement(
        "input",
        {
          key: `${line.id}-detail`,
          className: styles.input,
          style: { display: "block", padding: "4px 8px", fontSize: 12, width: "100%", marginTop: 2, boxSizing: "border-box" },
          defaultValue: line.detail || "",
          onBlur: (e) => updateLine(line, { detail: e.target.value || null })
        }
      )), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "var(--text-faint)" } }, "Th\xE0nh Ti\u1EC1n: ", /* @__PURE__ */ React.createElement("strong", { style: { color: "var(--text)" } }, fmtVnd(line.amount)), isAdsLine && /* @__PURE__ */ React.createElement("span", null, " (not recomputed from S\u1ED1 L\u01B0\u1EE3ng \xD7 \u0110\u01A1n Gi\xE1 for Ads \u2014 edit Th\xE0nh Ti\u1EC1n in the Packages panel if it needs to change)"))));
    })(), activePackage && (() => {
      const currentRealBrand = isAds ? adsBrand : isSocial ? brand : isCommunity ? communityBrand : isTikTokChannel ? tiktokBrand : "";
      const snap = snapshotEntriesFor(selectedCategoryId, currentRealBrand);
      if (!snap || !Array.isArray(snap.entries) || snap.entries.length === 0) return null;
      return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, background: "var(--bg-hover)", border: "1px dashed var(--border-strong)", borderRadius: 8, padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 6 } }, 'Grid snapshot from "', activePackage.name, '" \u2014 as of its last Summarize for this brand'), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 3 } }, snap.entries.map((e) => /* @__PURE__ */ React.createElement("div", { key: e.id, style: { fontSize: 12, color: "var(--text-muted)" } }, formatSnapshotLine(e, isAds, isTikTokChannel)))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-faint)", marginTop: 6 } }, "Read-only \u2014 the grid above is always live/shared across every package; edit it and Summarize again to update this package's numbers."));
    })(), isTikTokChannel && Object.values(shownTiktokTotals).some((v) => v > 0) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 10 } }, "Brand Comparison \u2014 ", selectedCategory?.name), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 } }, Object.entries(TIKTOK_GROUPS).map(([group, brands]) => /* @__PURE__ */ React.createElement("div", { key: group }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", marginBottom: 6 } }, group), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 4 } }, brands.map((b) => /* @__PURE__ */ React.createElement(
      "div",
      {
        key: b,
        style: {
          display: "flex",
          justifyContent: "space-between",
          fontSize: 12,
          padding: "5px 8px",
          borderRadius: 5,
          background: b === tiktokBrand ? "rgba(255,107,26,0.1)" : "transparent",
          color: b === tiktokBrand ? "var(--accent-soft)" : "var(--text)"
        }
      },
      /* @__PURE__ */ React.createElement("span", null, b),
      /* @__PURE__ */ React.createElement("strong", null, shownTiktokTotals[b] || 0)
    ))))))), summarizedCategoryIds.has(selectedCategoryId) && /* @__PURE__ */ React.createElement(
      CategoryCountsPopup,
      {
        isTikTokChannel,
        isAds,
        brandList,
        currentBrand,
        categoryTotals,
        tiktokBrandTotals: shownTiktokTotals,
        tiktokBrand
      }
    ), summary && !isTikTokChannel && !isAds && /* @__PURE__ */ React.createElement("table", { className: styles.table, style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "DSP"), /* @__PURE__ */ React.createElement("th", null, "S\u1ED1 L\u01B0\u1EE3ng B\xE0i \u0110\u0103ng"), /* @__PURE__ */ React.createElement("th", null, "S\u1ED1 L\u01B0\u1EE3ng K\xEAnh"))), /* @__PURE__ */ React.createElement("tbody", null, summary.map((row) => /* @__PURE__ */ React.createElement("tr", { key: row.platform }, /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12 } }, row.platform), /* @__PURE__ */ React.createElement("td", null, row.totalPosts), /* @__PURE__ */ React.createElement("td", null, row.channelCount))))), ticket.data?.feedback?.text && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase" } }, "Feed Back T\u1EEB \u0110\u1ED1i T\xE1c"), ticket.data.feedback.submittedAt && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)" } }, new Date(ticket.data.feedback.submittedAt).toLocaleString("vi-VN"))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, whiteSpace: "pre-wrap", lineHeight: 1.5 } }, ticket.data.feedback.text)), release?.gate_co_trong_net_youtube === "true" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 8 } }, "AR Request \u2014 YouTube Ads Setup"), /* @__PURE__ */ React.createElement(
      YoutubeAdsFields,
      {
        styles,
        url: release.youtube_ads_url,
        bookingNote: release.youtube_ads_booking_note,
        onChangeUrl: (v) => saveYoutubeAdsField("youtube_ads_url", v),
        onChangeBookingNote: (v) => saveYoutubeAdsField("youtube_ads_booking_note", v)
      }
    )))), showBuildPopup && (!isMobile || mobileTab === "package") && /* @__PURE__ */ React.createElement(
      PackagesPanel,
      {
        release,
        categories,
        packages,
        activePackageId,
        setActivePackageId,
        activePackage,
        namePopup,
        setNamePopup,
        createPackage,
        deletePackage,
        addPrebuiltLine,
        deleteLine,
        reorderLines,
        updateLine,
        syncYoutubeAdsLine,
        onToggleRecordingStudio: toggleRecordingStudio,
        onSaveField: saveYoutubeAdsField,
        referenceTiers,
        onSaveTermsOverride: saveTermsOverride,
        linkfireUrl,
        magicLinkUrl,
        generatingLink,
        onGenerateLink: handleGenerateLink,
        proposedPackage: ticket.data?.proposedPackage,
        onHide: () => setShowBuildPopup(false),
        mobile: isMobile
      }
    )), /* @__PURE__ */ React.createElement("div", { style: { borderTop: "1px solid var(--border)", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)" } }, packages.length === 0 ? "No package yet \u2014 create one, then Summarize each H\u1EA1ng M\u1EE5c into it." : allCategoriesSummarized ? "All H\u1EA1ng M\u1EE5c summarized." : `Summarize all ${categories.length} H\u1EA1ng M\u1EE5c before building a package.`), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: styles.btnPrimary,
        onClick: () => {
          setShowBuildPopup((v) => !v);
          if (packages.length === 0) setNamePopup("create");
        },
        disabled: packages.length > 0 && !allCategoriesSummarized
      },
      showBuildPopup ? "Hide Packages" : packages.length === 0 ? "Create Package" : "Build Package"
    ), packages.length > 0 && /* @__PURE__ */ React.createElement("button", { className: styles.btnSecondary, onClick: onClose, title: "Everything is already saved \u2014 this just closes the ticket." }, "Save & Close"))))
  ), showDot2Popup && /* @__PURE__ */ React.createElement(
    Dot2TargetsPopup,
    {
      targets: dot2Targets,
      onSave: saveDot2Targets,
      onClose: () => setShowDot2Popup(false)
    }
  ), showClonePopup && /* @__PURE__ */ React.createElement(
    ClonePickerPopup,
    {
      excludeReleaseId: release?.id,
      onPick: async (sourceReleaseId) => {
        setShowClonePopup(false);
        setLoading(true);
        await cloneFromRelease(sourceReleaseId);
      },
      onClose: () => setShowClonePopup(false)
    }
  ));
}
function ClonePickerPopup({ excludeReleaseId, onPick, onClose }) {
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const locked = [];
        for (let from = 0; from < 5e3; from += 1e3) {
          const { data, error } = await supabase.from("releases").select("id, did, title, main_artist, label, package_locked, project_type").eq("package_locked", true).is("cancelled_at", null).order("created_at", { ascending: false }).range(from, from + 999);
          if (error) throw error;
          locked.push(...data || []);
          if (!data || data.length < 1e3) break;
        }
        const pool = locked.filter((r) => r.id !== excludeReleaseId);
        const withPkg = /* @__PURE__ */ new Set();
        for (let i = 0; i < pool.length; i += 60) {
          const ids = pool.slice(i, i + 60).map((r) => r.id);
          const { data, error } = await supabase.from("media_booking_packages").select("release_id").in("release_id", ids).limit(2e3);
          if (error) throw error;
          (data || []).forEach((p) => withPkg.add(p.release_id));
        }
        setCandidates(pool.filter((r) => withPkg.has(r.id)));
      } catch (e) {
        setLoadErr(e?.message || "Could not load products");
      }
      setLoading(false);
    })();
  }, [excludeReleaseId]);
  const matches = query.trim() ? candidates.filter((r) => `${r.title} ${r.main_artist} ${r.did} ${r.label || ""}`.toLowerCase().includes(query.trim().toLowerCase())) : candidates;
  function handlePick(r) {
    if (!window.confirm(`Clone "${r.title}" (${r.did})'s whole package into this ticket? This replaces any manual numbers/packages already entered here \u2014 it can't be undone.`)) return;
    onPick(r.id);
  }
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 700, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }, onClick: onClose }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 480, width: "100%", maxHeight: "80vh", display: "flex", flexDirection: "column" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Clone from another product"), /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 15, fontWeight: 800, margin: "0 0 4px" } }, "Pick a product with a complete package"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginBottom: 12 } }, "Only releases with a locked package that's actually been built show up here."), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: styles.input,
      style: { width: "100%", padding: "8px 10px", fontSize: 13, marginBottom: 12 },
      placeholder: "Search by product name, artist, or DID\u2026",
      value: query,
      onChange: (e) => setQuery(e.target.value),
      autoFocus: true
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { overflowY: "auto", flex: 1 } }, loading ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState, style: { padding: 16 } }, "Loading\u2026") : loadErr ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState, style: { padding: 16, color: "#ff6b6b" } }, "Could not load the list: ", loadErr) : matches.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState, style: { padding: 16 } }, "No matching products with a complete package.") : matches.map((r) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: r.id,
      onClick: () => handlePick(r),
      style: { padding: "10px 8px", fontSize: 12, cursor: "pointer", borderBottom: "1px solid var(--border)" },
      onMouseEnter: (e) => e.currentTarget.style.background = "var(--bg-hover)",
      onMouseLeave: (e) => e.currentTarget.style.background = "transparent"
    },
    /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, color: "var(--text)" } }, r.title),
    /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-faint)" } }, r.main_artist, " \xB7 ", r.label || "\u2014", " \xB7 ", r.did, " \xB7 ", r.project_type || "\u2014")
  ))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 14 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: onClose, style: { flex: 1 } }, "Cancel"))));
}
function TermsOverridePopup({ packageName, currentOverride, globalDefault, onSave, onClose }) {
  const [text, setText] = useState(currentOverride || globalDefault || "");
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 650, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }, onClick: onClose }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 560, width: "100%", maxHeight: "85vh", display: "flex", flexDirection: "column" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Commitment terms exception"), /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 15, fontWeight: 800, margin: "0 0 4px" } }, 'Edit \u0110I\u1EC0U KI\u1EC6N CAM K\u1EBET \u2014 "', packageName, '"'), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-faint)", marginBottom: 12 } }, 'Only changes this package on this release. The shared default in Config \u2192 Package Terms, and every other release using this tier, stays untouched. A real per-release terms system is planned as part of the feedback-route rework \u2014 this is a stopgap for one-off exceptions like a different "XX n\u0103m" number.'), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      className: styles.input,
      style: { width: "100%", flex: 1, minHeight: 240, padding: 10, fontSize: 12, fontFamily: "monospace", resize: "vertical" },
      value: text,
      onChange: (e) => setText(e.target.value),
      autoFocus: true
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 14 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: onClose, style: { flex: 1 } }, "Cancel"), currentOverride && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: () => onSave(null),
      title: "Clear the override \u2014 this package goes back to showing the shared Config \u2192 Package Terms default",
      style: { flex: 1 }
    },
    "Reset to Default"
  ), /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: () => onSave(text), style: { flex: 1 } }, "Save for This Package"))));
}
function Dot2TargetsPopup({ targets, onSave, onClose }) {
  const [creationTarget, setCreationTarget] = useState(targets?.creation_target ?? "");
  const [linksPaidTarget, setLinksPaidTarget] = useState(targets?.links_paid_target ?? "");
  function save() {
    onSave({
      creation_target: creationTarget === "" ? null : parseFloat(creationTarget),
      links_paid_target: linksPaidTarget === "" ? null : parseFloat(linksPaidTarget)
    });
    onClose();
  }
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 600, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }, onClick: onClose }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 320, width: "100%" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// \u0110\u1EE3t 2"), /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 15, fontWeight: 800, margin: "0 0 14px" } }, "Targets for this release"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("label", { style: { fontSize: 11, color: "var(--text-faint)", display: "block", marginBottom: 4 } }, "Creation c\u1EA7n \u0111\u1EA1t"), /* @__PURE__ */ React.createElement(
    NumberInput,
    {
      className: styles.input,
      style: { width: "100%", padding: "8px 10px", fontSize: 13 },
      value: creationTarget,
      onChange: (e) => setCreationTarget(e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 16 } }, /* @__PURE__ */ React.createElement("label", { style: { fontSize: 11, color: "var(--text-faint)", display: "block", marginBottom: 4 } }, "S\u1ED1 Link \u0110\xE3 Tr\u1EA3 C\u1EA7n \u0110\u1EA1t"), /* @__PURE__ */ React.createElement(
    NumberInput,
    {
      className: styles.input,
      style: { width: "100%", padding: "8px 10px", fontSize: 13 },
      value: linksPaidTarget,
      onChange: (e) => setLinksPaidTarget(e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: onClose, style: { flex: 1 } }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: save, style: { flex: 1 } }, "Save"))));
}
const CATEGORY_REFERENCE_ALIASES = {
  "social": ["social vieent"],
  "community": ["page c\u1ED9ng \u0111\u1ED3ng"],
  "ads": ["ads facebook", "ads youtube"]
};
function referenceDetailFor(referenceTiers, categoryName) {
  const aliases = CATEGORY_REFERENCE_ALIASES[categoryName?.toLowerCase()] || [];
  for (const t of referenceTiers) {
    const item = (t.items || []).find((it) => aliases.some((a) => (it.category || "").toLowerCase() === a));
    if (item) return item;
  }
  return null;
}
const PREBUILT_ADDONS = [
  { name: "Design", unit: "G\xF3i", detail: "H\u1ED7 tr\u1EE3 thi\u1EBFt k\u1EBF \u1EA3nh social, resize t\u1EEB Key visual" },
  { name: "Discovery Mode on Spotify", unit: "G\xF3i", detail: "\u0110\u1EC1 xu\u1EA5t & tri\u1EC3n khai Discovery Mode theo chu k\u1EF3 h\xE0ng th\xE1ng" },
  { name: "Priority Pitching Spotify Homepage Banner", unit: "G\xF3i", detail: "Banner Trang Ch\u1EE7 Spotify th\xE1ng 6 ho\u1EB7c th\xE1ng 7" },
  // Round 54 — 3 more, straight off the "Quyền Lợi Dành Riêng Cho Đối Tác
  // Phát Hành VIEENT" reference sheet (same source PartnerBenefits() on the
  // magic-link page renders from). Recording Studio was here too — round 68
  // pulled it out into its own release-level toggle (see the Recording
  // Studio button below, near the package tabs) since it's picked per
  // product, not per package, and needs to show on the magic link
  // regardless of which package the artist ends up choosing — a real
  // package line couldn't do that.
  { name: "19 Creative Space", unit: "G\xF3i", detail: "Kh\xF4ng gian mi\u1EC5n ph\xED \u0111\u1EC3 th\u1EF1c hi\u1EC7n quay ph\u1ECFng v\u1EA5n, live session, MV ..." },
  { name: "Pitching Playlist/Banner", unit: "G\xF3i", detail: "N\u1EC1n T\u1EA3ng: Zingmp3, NCT, Spotify, Apple Music\nK\u1EBFt qu\u1EA3 Pitching s\u1EBD \u0111\u01B0\u1EE3c c\u1EADp nh\u1EADt sau khi n\u1EC1n t\u1EA3ng tr\u1EA3 k\u1EBFt qu\u1EA3 v\u1EC1" }
];
const DEFAULT_UNIT_PRICES = {
  categories: {
    "TikTok Channel": 7e5,
    "Social": 2e5,
    "Community": 2e5
  },
  // Round 152 — prebuilt add-on lines (see PREBUILT_ADDONS below) used to
  // always insert with amount: null, leaving Đơn Giá blank until someone
  // typed it in by hand every single time a package added one. Per
  // explicit request, "Design" and "Priority Pitching Spotify Homepage
  // Banner" now seed with real defaults, same Config → Media Booking
  // Pricing mechanism as categories/ads above — see MEDIA_BOOKING_PRICE_
  // ADDONS in app/config/page.js, kept in sync with this object the same
  // way categories/ads already are (see the comment above DEFAULT_UNIT_
  // PRICES). Only these 2 addons have a configured default per the
  // request; the other 3 PREBUILT_ADDONS keep their old "blank, type it
  // in" behavior until asked for.
  addons: {
    "Design": 1e7,
    "Priority Pitching Spotify Homepage Banner": 2e7
  },
  ads: {
    "Facebook Ads": { "L\u01B0\u1EE3t ti\u1EBFp c\u1EADn": 30, "L\u01B0\u1EE3t t\u01B0\u01A1ng t\xE1c": 300, "L\u01B0\u1EE3t truy c\u1EADp (Link click)": 2e3 },
    "YouTube Ads": { "Thruplay (Views)": 55 },
    "TikTok Ads": { "L\u01B0\u1EE3t ti\u1EBFp c\u1EADn": 15, "L\u01B0\u1EE3t xem video": 15, "L\u01B0\u1EE3t theo d\xF5i": 1500, "L\u01B0\u1EE3t truy c\u1EADp (Link click)": 2500 },
    "Spotify Ads": { "HPTO": 26e3, "In-Stream Audio": 26e3, "In-Stream Video": 26e3, "In-Feed Display": 26e3, "In-Feed Video": 26e3 }
  }
};
const UNIT_PRICE_DEFAULTS_SETTING_KEY = "media_booking_unit_price_defaults";
function computeLineAmount(line) {
  if (line.unit_price == null) return null;
  const qty = line.is_package_priced ? line.package_count : line.quantity;
  if (qty == null) return null;
  return line.unit_price * qty;
}
function PackageNamePopup({ existingNames, onConfirm, onCancel }) {
  const vinhVienTaken = existingNames.includes("\u0110\u1ED9c Quy\u1EC1n V\u0129nh Vi\u1EC5n");
  const internalTaken = existingNames.includes("Internal Package") || existingNames.includes("INT MEDIA");
  const [tierMode, setTierMode] = useState(vinhVienTaken ? "years" : "vinhVien");
  const [years, setYears] = useState("2");
  const name = tierMode === "vinhVien" ? "\u0110\u1ED9c Quy\u1EC1n V\u0129nh Vi\u1EC5n" : tierMode === "internal" ? "Internal Package" : `\u0110\u1ED9c Quy\u1EC1n ${years} n\u0103m`;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 600, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }, onClick: onCancel }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 20, maxWidth: 320, width: "100%" }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Name Package"), /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 15, fontWeight: 800, margin: "0 0 14px" } }, "Which tier is this?"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: () => !vinhVienTaken && setTierMode("vinhVien"),
      disabled: vinhVienTaken,
      style: tierMode === "vinhVien" ? { border: "1px solid var(--accent)", color: "var(--accent-soft)" } : void 0,
      title: vinhVienTaken ? "Already created for this release" : void 0
    },
    "V\u0129nh Vi\u1EC5n"
  ), /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: () => setTierMode("years"), style: tierMode === "years" ? { border: "1px solid var(--accent)", color: "var(--accent-soft)" } : void 0 }, "Custom Years"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: () => !internalTaken && setTierMode("internal"),
      disabled: internalTaken,
      style: tierMode === "internal" ? { border: "1px solid var(--accent)", color: "var(--accent-soft)" } : void 0,
      title: internalTaken ? "Already created for this release" : "Internal-only tracking package \u2014 never shown to the artist"
    },
    "Internal Package"
  ), tierMode === "years" && /* @__PURE__ */ React.createElement("input", { type: "number", className: styles.input, style: { width: 60, padding: "4px 8px", fontSize: 12 }, value: years, onChange: (e) => setYears(e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-faint)", marginBottom: 16 } }, "Will be named: ", /* @__PURE__ */ React.createElement("strong", { style: { color: "var(--text)" } }, name)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: onCancel, style: { flex: 1 } }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: () => onConfirm(name), style: { flex: 1 } }, "Confirm"))));
}
function PackagesPanel({
  release,
  categories,
  packages,
  activePackageId,
  setActivePackageId,
  activePackage,
  namePopup,
  setNamePopup,
  createPackage,
  deletePackage,
  addPrebuiltLine,
  deleteLine,
  reorderLines,
  updateLine,
  syncYoutubeAdsLine,
  onToggleRecordingStudio,
  onSaveField,
  linkfireUrl,
  magicLinkUrl,
  generatingLink,
  onGenerateLink,
  proposedPackage,
  onHide,
  mobile,
  referenceTiers,
  onSaveTermsOverride
}) {
  const hasSavedPackage = packages.length > 0;
  const [termsPopupOpen, setTermsPopupOpen] = useState(false);
  const globalTermsDefault = activePackage ? referenceTiers.find((t) => (t.contract_type || "").trim().toLowerCase() === (activePackage.name || "").trim().toLowerCase())?.terms_text || "" : "";
  const [dragIndex, setDragIndex] = useState(null);
  const sortedLines = [...activePackage?.media_booking_package_lines || []].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  function handleDrop(targetIndex) {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...sortedLines];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDragIndex(null);
    reorderLines(next);
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { width: mobile ? "100%" : 620, flexShrink: 0, borderLeft: mobile ? "none" : "1px solid var(--border)", padding: 20, display: "flex", flexDirection: "column", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: styles.eyebrow }, "// Packages"), /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 16, fontWeight: 800, margin: 0 } }, release?.title)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement(
    "a",
    {
      href: linkfireUrl,
      target: "_blank",
      rel: "noopener noreferrer",
      className: styles.btnSecondary,
      style: { textDecoration: "none", display: "inline-flex", alignItems: "center" }
    },
    "\u{1F517} Short Links"
  ), /* @__PURE__ */ React.createElement("button", { onClick: onHide, title: "Hide this panel \u2014 the package stays as-is", style: { background: "none", border: "none", color: "var(--text-faint)", fontSize: 18, cursor: "pointer" } }, "\u2715"))), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: onToggleRecordingStudio,
      title: "Whether this product includes Recording Studio \u2014 shown on the magic link no matter which package is picked",
      style: {
        marginBottom: 14,
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        border: release?.recording_studio_included ? "1px solid var(--accent)" : "1px solid var(--border-strong)",
        background: release?.recording_studio_included ? "rgba(255,107,26,0.15)" : "transparent",
        color: release?.recording_studio_included ? "var(--accent)" : "var(--text-muted)"
      }
    },
    release?.recording_studio_included ? "\u2713 Recording Studio included" : "+ Recording Studio"
  ), activePackage && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: styles.btnSmall,
      onClick: () => setTermsPopupOpen(true),
      title: `Override the \u0110I\u1EC0U KI\u1EC6N CAM K\u1EBET text for "${activePackage.name}" only \u2014 doesn't touch Config \u2192 Package Terms`,
      style: {
        marginBottom: 14,
        marginLeft: 8,
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        border: activePackage.terms_text_override ? "1px solid var(--accent)" : "1px solid var(--border-strong)",
        background: activePackage.terms_text_override ? "rgba(255,107,26,0.15)" : "transparent",
        color: activePackage.terms_text_override ? "var(--accent)" : "var(--text-muted)"
      }
    },
    activePackage.terms_text_override ? "\u2713 Commitment terms overridden" : "+ Edit Commitment Terms"
  ), termsPopupOpen && activePackage && /* @__PURE__ */ React.createElement(
    TermsOverridePopup,
    {
      packageName: activePackage.name,
      currentOverride: activePackage.terms_text_override,
      globalDefault: activePackage.frozen_terms?.terms_text ?? globalTermsDefault,
      onSave: (text) => {
        onSaveTermsOverride(activePackage, text);
        setTermsPopupOpen(false);
      },
      onClose: () => setTermsPopupOpen(false)
    }
  ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginBottom: 14, flexWrap: "wrap", alignItems: "center" } }, packages.map((p) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: p.id,
      onClick: () => setActivePackageId(p.id),
      className: `${styles.tabBtn} ${activePackageId === p.id ? styles.tabBtnActive : ""}`,
      style: { border: activePackageId === p.id ? "1px solid var(--accent)" : "1px solid var(--border)", borderRadius: 6, background: activePackageId === p.id ? "rgba(255,107,26,0.1)" : "transparent", display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }
    },
    p.name,
    /* @__PURE__ */ React.createElement("span", { onClick: (e) => {
      e.stopPropagation();
      deletePackage(p);
    }, style: { color: "var(--text-faint)", fontSize: 11 } }, "\u2715")
  )), /* @__PURE__ */ React.createElement("button", { className: styles.btnSmall, onClick: () => setNamePopup(packages.length === 0 ? "create" : "clone") }, packages.length === 0 ? "+ Create Package" : "Clone Package")), activePackage && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" } }, PREBUILT_ADDONS.map((addon) => /* @__PURE__ */ React.createElement("button", { key: addon.name, className: styles.btnSmall, onClick: () => addPrebuiltLine(addon) }, "+ ", addon.name))), /* @__PURE__ */ React.createElement("div", { className: styles.scrollBox, style: { flex: 1, overflowY: "auto", marginBottom: 14 } }, !activePackage ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, 'No package yet \u2014 click "Create Package" above.') : (activePackage.media_booking_package_lines || []).length === 0 ? /* @__PURE__ */ React.createElement("div", { className: styles.emptyState }, "Pick a H\u1EA1ng M\u1EE5c on the left and click Summarize \u2014 it lands here automatically.") : (
    // Round 86 follow-up item 2 — every tier, INT MEDIA included,
    // now renders through this same full editable table (was a
    // separate "mushed" names-only branch for INT MEDIA — see the
    // comment on the removed isIntMedia flag above).
    /* @__PURE__ */ React.createElement("table", { className: styles.table }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null), /* @__PURE__ */ React.createElement("th", null, "H\u1EA1ng M\u1EE5c"), /* @__PURE__ */ React.createElement("th", null, "T\u1ED5ng s\u1ED1 l\u01B0\u1EE3ng"), /* @__PURE__ */ React.createElement("th", null, "Chi Ti\u1EBFt"), /* @__PURE__ */ React.createElement("th", null, "\u0110\u01A1n Gi\xE1"), /* @__PURE__ */ React.createElement("th", null, "Th\xE0nh Ti\u1EC1n"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, sortedLines.map((line, index) => {
      const cat = categories.find((c) => c.id === line.category_id);
      const isAdsLine = cat?.name === "Ads";
      const isYoutubeAdsLine = isAdsLine && line.brand === "YouTube Ads";
      return /* @__PURE__ */ React.createElement(
        "tr",
        {
          key: line.id,
          onDragOver: (e) => e.preventDefault(),
          onDrop: () => handleDrop(index),
          style: { background: dragIndex === index ? "rgba(255,107,26,0.06)" : void 0 }
        },
        /* @__PURE__ */ React.createElement(
          "td",
          {
            draggable: true,
            onDragStart: () => setDragIndex(index),
            onDragEnd: () => setDragIndex(null),
            style: { cursor: "grab", color: "var(--text-faint)", fontSize: 13, width: 20, userSelect: "none" },
            title: "Drag to reorder"
          },
          "\u22EE\u22EE"
        ),
        /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12 } }, cat?.name || line.platform || "\u2014", line.brand ? ` \u2014 ${line.brand}` : ""),
        /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12, color: "var(--text-muted)" } }, isYoutubeAdsLine ? (
          // Round 103 — view-only, summed from this
          // brand's own rows on the left grid (Summarize
          // writes line.quantity), shown with its unit —
          // no longer a typed-in number here.
          /* @__PURE__ */ React.createElement("span", null, line.quantity ?? 0, " thruplay")
        ) : isAdsLine ? (
          // Round 64 — item 2: Ads never carries a real
          // quantity at the package-line level (it's
          // priced per-entry, then summed into one lump
          // amount per brand), so there's nothing real to
          // show here — display a fixed "1 Gói" so the
          // column isn't just a blank dash.
          /* @__PURE__ */ React.createElement("span", null, "1 G\xF3i")
        ) : line.is_package_priced ? /* @__PURE__ */ React.createElement("span", null, line.package_count ?? "\u2014", " G\xF3i") : /* @__PURE__ */ React.createElement("span", null, line.quantity ?? "\u2014", " ", line.unit), line.manual_lock && /* @__PURE__ */ React.createElement(
          "button",
          {
            type: "button",
            title: "Locked: typed by hand or restored from a backup. Resync won't touch it and Summarize asks first. Click to unlock.",
            onClick: () => updateLine(line, { manual_lock: false }),
            style: { marginLeft: 6, fontSize: 11, border: "1px solid var(--border)", borderRadius: 4, background: "transparent", color: "var(--text-muted)", cursor: "pointer", padding: "0 4px" }
          },
          "\u{1F512}"
        )),
        /* @__PURE__ */ React.createElement("td", { style: { minWidth: 260 } }, isYoutubeAdsLine ? (
          // Round 103 — reverted back to a fixed, view-only
          // text for YouTube Ads specifically (Round 78 had
          // made this freely editable, same as every other
          // Ads brand) — always the same MCN copy,
          // rewritten by syncPackageLine on every
          // Summarize, so this just mirrors it rather than
          // taking manual edits.
          /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-muted)" } }, line.detail || YOUTUBE_ADS_DEFAULT_DETAIL)
        ) : /* @__PURE__ */ React.createElement(
          "textarea",
          {
            className: styles.textarea,
            style: { width: "100%", padding: "4px 6px", fontSize: 11, minHeight: 44, boxSizing: "border-box" },
            defaultValue: line.detail || "",
            onBlur: (e) => updateLine(line, { detail: e.target.value || null })
          }
        )),
        /* @__PURE__ */ React.createElement("td", null, isYoutubeAdsLine ? /* @__PURE__ */ React.createElement(
          ThousandInput,
          {
            className: styles.input,
            style: { width: 90, padding: "4px 6px", fontSize: 12 },
            value: line.unit_price ?? "",
            onCommit: (n) => syncYoutubeAdsLine(line, "unit_price", n ?? 0)
          }
        ) : isAdsLine ? (
          // Round 64 — item 2: pairs with the "1 Gói"
          // shown in the quantity column — since Số
          // Lượng is being displayed as 1, the "default"
          // Đơn Giá for that one package is just the
          // line's own total amount. Read-only (not a
          // real editable per-unit price — Ads pricing
          // stays per-entry on the left grid).
          /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "var(--text-muted)" } }, fmtVnd(line.amount))
        ) : /* @__PURE__ */ React.createElement(
          ThousandInput,
          {
            className: styles.input,
            style: { width: 90, padding: "4px 6px", fontSize: 12 },
            value: line.unit_price ?? "",
            onCommit: (n) => updateLine(line, { unit_price: n })
          }
        )),
        /* @__PURE__ */ React.createElement("td", { style: { fontSize: 12, fontWeight: 700 } }, fmtVnd(line.amount)),
        /* @__PURE__ */ React.createElement("td", { style: { whiteSpace: "nowrap" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => deleteLine(line), style: { background: "none", border: "none", color: "var(--text-faint)", cursor: "pointer", fontSize: 11 } }, "Delete"))
      );
    })))
  )), hasSavedPackage && /* @__PURE__ */ React.createElement(React.Fragment, null, !magicLinkUrl ? /* @__PURE__ */ React.createElement("button", { className: styles.btnPrimary, onClick: onGenerateLink, disabled: generatingLink, style: { width: "100%" } }, generatingLink ? "Generating\u2026" : "Create magic link and send package to product") : /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, padding: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--text-faint)", textTransform: "uppercase", marginBottom: 4 } }, release?.media_report_status ? "Media Report" : "Package Offer"), /* @__PURE__ */ React.createElement("a", { href: magicLinkUrl, target: "_blank", rel: "noopener noreferrer", style: { color: "var(--accent)", fontSize: 12, wordBreak: "break-all" } }, magicLinkUrl)), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-faint)", fontSize: 10, marginTop: 8, marginBottom: 0 } }, "Double check the package before you send \u2014 the artist sees this once it's sent."))), namePopup && /* @__PURE__ */ React.createElement(
    PackageNamePopup,
    {
      existingNames: packages.map((p) => p.name),
      onCancel: () => setNamePopup(null),
      onConfirm: (name) => createPackage(name, namePopup === "clone" ? activePackageId : null)
    }
  ));
}
