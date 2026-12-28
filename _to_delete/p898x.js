"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./AuthContext";
import { canRunPackageSimulator, canSendSecretMessages, isAdminOrAbove, seesAllTeams } from "./permissions";
import { loadMyActiveSecretMessages, getHiddenSecretMessageIds } from "./secretMessages";
import {
  loadMyActiveSystemMessages,
  getHiddenSystemMessageIds,
  hideSystemMessageForProfile,
  getSnoozedSystemMessageIds,
  snoozeSystemMessageForProfile,
  clearSnoozedSystemMessages
} from "./systemMessages";
import { rollForwardIfNeeded, persistRollForward } from "./weeklyTasks";
import { ensureBoSungDataDigest } from "./boSungDataDigest";
import { watchForAfkReturn, DEFAULT_AFK_THRESHOLD_MS } from "./afkTracker";
import { hasTeam } from "./teamTypes";
const SNOOZE_RESET_THRESHOLD_MS = 24 * 60 * 60 * 1e3;
const NAV = [
  { label: "Dashboard", href: "/releases" },
  { label: "Workstation", href: "/workstation" },
  { label: "Tickets", href: "/tickets" },
  // Round 56 added "Report" (coherent read across releases/booking/package
  // data — tables + charts). Round 57 merged the old standalone "Summary"
  // worklist (per-team not-done counts) into Report as a second tab ("Team
  // Worklist"), so there's just one nav entry now. /summary still works —
  // it redirects to /report — but isn't linked from the sidebar anymore.
  // Round 255 — devOnly per explicit request ("lock the report sidebar
  // item for dev role only"). Same convention every other role gate in
  // this app already uses (there's no real access control anywhere — see
  // sql/reference/prod_schema_clean.sql, no RLS at all — so "hide the nav
  // link" IS the actual gate, same as Tools/Task Table etc. being visible
  // to everyone by design); app/report/page.js itself has no matching
  // redirect guard, consistent with that same convention.
  // Round 273 — widened from dev-only to admin-and-up (isAdminOrAbove,
  // lib/permissions.js's 4-tier model — admin AND dev both pass now), per
  // explicit request ("add admin role to the sidebar item report").
  { label: "Report", href: "/report", adminOnly: true },
  // Round 82 item 1 — read-only compiled overview of every workstation +
  // ticket type, one row each with a clickable row count.
  { label: "Task Table", href: "/task-table" },
  // Round 172 item 3 — kanban calendar of releases (last/this/next week,
  // grouped by pipeline stage), per explicit request.
  { label: "Calendar", href: "/calendar" },
  // Round 155 item 1 — compiled external-tools directory (team-per-tab,
  // grouped by page). Visible to everyone (view-only) same as every NAV
  // entry above — editing is dev-gated INSIDE the page itself, not by
  // hiding the sidebar link. Desktop-only content, but the link itself
  // still shows on mobile per explicit request ("mobile only get the
  // sidebar item") — see app/tool-directory/page.js's mobile branch.
  { label: "Tools", href: "/tool-directory" },
  // Round 750 — read-only Telegram chat window (AR / Ops groups); the API checks the Friday link + group membership.
  { label: "Telegram", href: "/telegram-chat" },
  // Round 408 — item 2 from the original Round 404 request: a sidebar
  // item for VCPMC's catalog, "under a different name" per explicit
  // request — "Royalty Catalog" rather than naming VCPMC directly. Visible
  // to everyone (view-only reference, same convention as Reference/Tools)
  // — the Reports review sub-tab inside the page itself is what's
  // admin-gated (isAdminOrAbove), not this link.
  { label: "Royalty Catalog", href: "/royalty-catalog" }
];
const KHAC_HREF = "/tickets/khac";
const DEFAULT_KHAC_LABEL = "C\u1EE9u m\u1EA1ng Zhyn \u01A1i";
const AR_NAV = [
  { label: "Artist List", href: "/artists" },
  { label: "Label List", href: "/labels" }
];
const DEV_NAV = [{ label: "NEW REQUEST", href: "/new-release" }, { label: "FULL CATALOG", href: "/full-catalog" }, { label: "LABELMASTER BACKFILL", href: "/labelmaster-backfill" }, { label: "YEAR-END REPORT", href: "/year-end" }];
export const SIDEBAR_WIDTH = 250;
export default function Sidebar({ open = true, onClose, mobile = false }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { profile } = useAuth();
  const [totalReleases, setTotalReleases] = useState(null);
  const [khacLabel, setKhacLabel] = useState(DEFAULT_KHAC_LABEL);
  const [secretMessages, setSecretMessages] = useState([]);
  const [secretPopup, setSecretPopup] = useState(null);
  const [systemMessages, setSystemMessages] = useState([]);
  const [systemPopup, setSystemPopup] = useState(null);
  const showArNav = hasTeam(profile, "AR") || seesAllTeams(profile);
  const showPackageRunner = canRunPackageSimulator(profile);
  const isDev = profile?.role === "dev";
  const isAdminUp = isAdminOrAbove(profile);
  const canSendSecret = canSendSecretMessages(profile);
  const navItems = [...NAV, ...showArNav ? AR_NAV : [], ...isDev ? DEV_NAV : [{ label: "YEAR-END REPORT", href: "/year-end" }], { label: "DESIGN REQUEST", href: "/design-request" }, { label: khacLabel, href: KHAC_HREF }].filter((item) => !item.devOnly || isDev).filter((item) => !item.adminOnly || isAdminUp).map((item, i) => ({ ...item, num: String(i + 1).padStart(2, "0") }));
  useEffect(() => {
    if (!supabase) return;
    supabase.from("app_settings").select("value").eq("key", "khac_sidebar_label").maybeSingle().then(({ data }) => {
      if (typeof data?.value === "string" && data.value.trim()) setKhacLabel(data.value);
    });
  }, []);
  useEffect(() => {
    if (!supabase) return;
    supabase.from("releases").select("id", { count: "exact", head: true }).is("cancelled_at", null).then(({ count }) => setTotalReleases(count ?? 0));
  }, []);
  useEffect(() => {
    if (!supabase || !profile?.id) return;
    let cancelled = false;
    async function poll() {
      if (typeof document !== "undefined" && document.hidden) return;
      const allRows = await loadMyActiveSecretMessages(supabase, profile);
      if (cancelled) return;
      const hidden = getHiddenSecretMessageIds(profile.id);
      const rows = allRows.filter((m) => !hidden.includes(m.id));
      setSecretMessages(rows);
      let seen = [];
      try {
        seen = JSON.parse(window.localStorage.getItem(`vieent_secret_seen_${profile.id}`) || "[]");
      } catch {
      }
      const unseen = rows.filter((m) => !seen.includes(m.id));
      if (unseen.length > 0) {
        setSecretPopup(unseen[0]);
      }
    }
    poll();
    const interval = setInterval(() => {
      if (!document.hidden) poll();
    }, 6e5);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [profile?.id]);
  function dismissSecretPopup() {
    if (!secretPopup || !profile?.id) {
      setSecretPopup(null);
      return;
    }
    try {
      const seen = JSON.parse(window.localStorage.getItem(`vieent_secret_seen_${profile.id}`) || "[]");
      window.localStorage.setItem(`vieent_secret_seen_${profile.id}`, JSON.stringify([...seen, secretPopup.id].slice(-200)));
    } catch {
    }
    setSecretPopup(null);
  }
  useEffect(() => {
    if (!supabase || !profile?.id) return;
    let cancelled = false;
    async function poll() {
      if (typeof document !== "undefined" && document.hidden) return;
      const allRows = await loadMyActiveSystemMessages(supabase, profile);
      if (cancelled) return;
      const hidden = getHiddenSystemMessageIds(profile.id);
      const snoozed = getSnoozedSystemMessageIds(profile.id);
      const rows = allRows.filter((m) => !hidden.includes(m.id) && !snoozed.includes(m.id));
      setSystemMessages(rows);
      let seen = [];
      try {
        seen = JSON.parse(window.localStorage.getItem(`vieent_system_seen_${profile.id}`) || "[]");
      } catch {
      }
      const unseen = rows.filter((m) => !seen.includes(m.id));
      if (unseen.length > 0) setSystemPopup(unseen[0]);
    }
    poll();
    const interval = setInterval(() => {
      if (!document.hidden) poll();
    }, 3e5);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [profile?.id]);
  function dismissSystemPopup() {
    if (!systemPopup || !profile?.id) {
      setSystemPopup(null);
      return;
    }
    try {
      const seen = JSON.parse(window.localStorage.getItem(`vieent_system_seen_${profile.id}`) || "[]");
      window.localStorage.setItem(`vieent_system_seen_${profile.id}`, JSON.stringify([...seen, systemPopup.id].slice(-200)));
    } catch {
    }
    setSystemPopup(null);
  }
  function hideSystemPopupUntilNextLogin() {
    if (!systemPopup || !profile?.id) {
      setSystemPopup(null);
      return;
    }
    snoozeSystemMessageForProfile(profile.id, systemPopup.id);
    setSystemMessages((prev) => prev.filter((m) => m.id !== systemPopup.id));
    try {
      const seen = JSON.parse(window.localStorage.getItem(`vieent_system_seen_${profile.id}`) || "[]");
      window.localStorage.setItem(`vieent_system_seen_${profile.id}`, JSON.stringify([...seen, systemPopup.id].slice(-200)));
    } catch {
    }
    setSystemPopup(null);
  }
  useEffect(() => {
    if (!supabase || !profile?.id) return;
    let cancelled = false;
    async function runDailyGenerators() {
      if (cancelled) return;
      const { data: tasks } = await supabase.from("weekly_tasks").select("*").eq("assignee_profile_id", profile.id).eq("active", true);
      if (cancelled || !tasks) return;
      const { rolled, patches } = rollForwardIfNeeded(tasks);
      if (patches.length > 0) await persistRollForward(supabase, patches);
      const undone = rolled.filter((t) => !t.done);
      if (undone.length > 0) {
        const { hasSystemMessageToday, createSystemMessage } = await import("./systemMessages");
        const already = await hasSystemMessageToday(supabase, { kind: "weekly_task_reminder", profileId: profile.id });
        if (!already && !cancelled) {
          await createSystemMessage(supabase, {
            kind: "weekly_task_reminder",
            title: `${undone.length} weekly task${undone.length > 1 ? "s" : ""} still open this week`,
            body: undone.map((t) => `\u2022 ${t.text} (repeated ${t.repeat_count}x)`).join("\n"),
            link: "/task-table",
            recipientProfileIds: [profile.id],
            source: { taskIds: undone.map((t) => t.id) },
            hoursValid: 24
          });
        }
      }
      if (!cancelled) ensureBoSungDataDigest(supabase, profile).catch((e) => console.error(e));
    }
    runDailyGenerators();
    const stopWatchingAfk = watchForAfkReturn(() => {
      runDailyGenerators();
    }, DEFAULT_AFK_THRESHOLD_MS);
    const stopWatchingSnoozeReset = watchForAfkReturn(() => {
      if (!cancelled) clearSnoozedSystemMessages(profile.id);
    }, SNOOZE_RESET_THRESHOLD_MS);
    return () => {
      cancelled = true;
      stopWatchingAfk();
      stopWatchingSnoozeReset();
    };
  }, [profile?.id]);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, secretPopup && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 24, maxWidth: 420, boxShadow: "0 12px 40px rgba(0,0,0,0.5)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--accent)", fontWeight: 700, letterSpacing: 1, marginBottom: 10 } }, "\u{1F512} SECRET MESSAGE"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "var(--text)", whiteSpace: "pre-wrap", marginBottom: 18 } }, secretPopup.message), /* @__PURE__ */ React.createElement("button", { onClick: dismissSecretPopup, style: { background: "var(--accent)", border: "none", borderRadius: 6, padding: "8px 20px", color: "var(--accent-on)", cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "Got it"))), systemPopup && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 10, padding: 24, maxWidth: 420, boxShadow: "0 12px 40px rgba(0,0,0,0.5)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--accent)", fontWeight: 700, letterSpacing: 1, marginBottom: 10 } }, "\u{1F514} SYSTEM MESSAGE"), systemPopup.title && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: "var(--text)", fontWeight: 700, marginBottom: 8 } }, systemPopup.title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "var(--text)", whiteSpace: "pre-wrap", marginBottom: 18 } }, systemPopup.body), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap" } }, systemPopup.link && /* @__PURE__ */ React.createElement(
    Link,
    {
      href: systemPopup.link,
      onClick: dismissSystemPopup,
      style: { background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "8px 20px", color: "var(--text)", textDecoration: "none", fontSize: 12, fontWeight: 700 }
    },
    "View"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: hideSystemPopupUntilNextLogin,
      title: "Hides this from your sidebar too \u2014 comes back once you've been away 24h+ and return",
      style: { background: "transparent", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 16px", color: "var(--text-faint)", cursor: "pointer", fontSize: 12, fontWeight: 700 }
    },
    "Hide until next login"
  ), /* @__PURE__ */ React.createElement("button", { onClick: dismissSystemPopup, style: { background: "var(--accent)", border: "none", borderRadius: 6, padding: "8px 20px", color: "var(--accent-on)", cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "Got it")))), mobile && open && /* @__PURE__ */ React.createElement(
    "div",
    {
      onClick: onClose,
      style: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 99 }
    }
  ), /* @__PURE__ */ React.createElement(
    "div",
    {
      style: {
        position: "fixed",
        top: 0,
        left: 0,
        // Round 284 — on desktop the new BottomBar starts at left:
        // SIDEBAR_WIDTH (see BottomBar.js), so it never overlaps this
        // column at all and bottom:0 here is still correct. On mobile
        // BottomBar spans the full width (left:0) and outranks this
        // drawer's zIndex 100 with its own 300, so without this the
        // drawer's bottom-most content (the theme toggle button, see
        // below) would render UNDER the fixed bottom bar whenever the
        // drawer is open — stop the column short by that same height
        // instead, same idiom AppShell already uses for page content.
        bottom: mobile ? "var(--bottombar-height)" : 0,
        width: SIDEBAR_WIDTH,
        background: "var(--bg)",
        borderRight: "1px solid var(--border)",
        display: "flex",
        flexDirection: "column",
        zIndex: 100,
        transform: open ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.2s ease",
        boxShadow: mobile && open ? "4px 0 24px rgba(0,0,0,0.4)" : "none"
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { padding: "24px 20px 16px", display: "flex", alignItems: "flex-start", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 } }, /* @__PURE__ */ React.createElement(
      "div",
      {
        id: "noel-hat-slot",
        style: {
          width: 20,
          height: 20,
          borderRadius: "50%",
          background: "var(--accent)",
          flexShrink: 0,
          position: "relative"
        }
      }
    ), /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 800, fontSize: 14, letterSpacing: 1 } }, "VIEENT")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--accent)", fontWeight: 700, letterSpacing: 1 } }, "// PROJECT MGMT")), mobile && /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: onClose,
        style: { background: "none", border: "none", color: "var(--text-faint)", fontSize: 18, cursor: "pointer", lineHeight: 1, padding: 2 }
      },
      "\u2715"
    )),
    /* @__PURE__ */ React.createElement("div", { style: { borderBottom: "2px solid var(--accent)", marginBottom: 8 } }),
    /* @__PURE__ */ React.createElement("nav", { style: { flex: 1, overflowY: "auto" } }, navItems.map((item) => {
      const active = pathname === item.href || item.href !== "/" && pathname.startsWith(item.href);
      return /* @__PURE__ */ React.createElement(
        Link,
        {
          key: item.href,
          href: item.href,
          style: {
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 20px",
            textDecoration: "none",
            color: active ? "var(--accent)" : "var(--text)",
            background: active ? "var(--bg-hover)" : "transparent",
            borderLeft: active ? "2px solid var(--accent)" : "2px solid transparent",
            fontSize: 13,
            fontWeight: active ? 700 : 400
          }
        },
        /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "var(--text-faint)" } }, item.num),
        item.label
      );
    })),
    /* @__PURE__ */ React.createElement("div", { id: "noel-house-slot", style: { position: "relative", height: 0 } }),
    /* @__PURE__ */ React.createElement("div", { style: { borderTop: "1px solid var(--border)", padding: "10px 20px" } }, /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/reference",
        style: {
          display: "block",
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/reference" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none"
        }
      },
      "Reference"
    ), /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/config",
        style: {
          display: "block",
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/config" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none"
        }
      },
      "Config"
    ), (secretMessages.length > 0 || canSendSecret) && /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/secret-messages",
        style: {
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/secret-messages" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none",
          fontWeight: secretMessages.length > 0 ? 700 : 400
        }
      },
      "\u{1F512} Secret",
      secretMessages.length > 0 ? ` (${secretMessages.length})` : ""
    ), systemMessages.length > 0 && /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/system-messages",
        style: {
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/system-messages" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none",
          fontWeight: 700
        }
      },
      "\u{1F514} System (",
      systemMessages.length,
      ")"
    ), isDev && /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/system-log",
        style: {
          display: "block",
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/system-log" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none"
        }
      },
      "System Log"
    ), showPackageRunner && /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/package-runner",
        style: {
          display: "block",
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/package-runner" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none"
        }
      },
      "Package Runner"
    ), isAdminUp && /* @__PURE__ */ React.createElement(
      Link,
      {
        href: "/tools/converged-packages",
        style: {
          display: "block",
          padding: "6px 0",
          fontSize: 12,
          color: pathname === "/tools/converged-packages" ? "var(--accent)" : "var(--text-muted)",
          textDecoration: "none"
        }
      },
      "Converged Packages"
    )),
    /* @__PURE__ */ React.createElement("div", { style: { borderTop: "1px solid var(--border)", padding: "16px 20px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--accent)", fontWeight: 700, letterSpacing: 1, marginBottom: 6 } }, "// TOTAL"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 26, fontWeight: 800, marginBottom: 2 } }, totalReleases === null ? "\u2026" : totalReleases), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-muted)", marginBottom: 14 } }, "Releases"), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: toggleTheme,
        style: {
          width: "100%",
          background: "transparent",
          border: "1px solid var(--border-strong)",
          borderRadius: 6,
          padding: "8px 0",
          fontSize: 11,
          fontWeight: 700,
          color: "var(--text)",
          cursor: "pointer"
        }
      },
      theme === "dark" ? "\u2600 LIGHT" : "\u263E DARK"
    ))
  ));
}
