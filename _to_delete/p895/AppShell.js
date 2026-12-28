"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Sidebar, { SIDEBAR_WIDTH } from "./Sidebar";
import TopBar from "./TopBar";
import BottomBar from "./BottomBar";
import { BottomBarProvider } from "./BottomBarContext";
import { useAuth } from "./AuthContext";
import { useIsMobile } from "./useIsMobile";
import { pageKeyForPathname } from "./toolDirectory";
import BoSungDataReminder from "./BoSungDataReminder";
import MorningGreeting from "./MorningGreeting";
import { LOCK_ACTIVE } from "./readOnlyLock";
import CosmicDecor from "./CosmicDecor";
import HalloweenDecor from "./HalloweenDecor";
import TeachersDayDecor from "./TeachersDayDecor";
import NoelDecor from "./NoelDecor";
import TetDecor from "./TetDecor";
import ChatDock from "./ChatDock";
import UiNextHost from "./UiNextHost";
import SectionSwitcher from "./SectionSwitcher";
import MaSoiWolfInvite from "./MaSoiWolfInvite";
function ReadOnlyBanner() {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!LOCK_ACTIVE) return void 0;
    let timer;
    const onBlocked = () => {
      setBlocked(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBlocked(false), 4e3);
    };
    window.addEventListener("readonly-blocked", onBlocked);
    return () => {
      window.removeEventListener("readonly-blocked", onBlocked);
      clearTimeout(timer);
    };
  }, []);
  if (!LOCK_ACTIVE) return null;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 9e3, display: "flex", justifyContent: "center", pointerEvents: "none", padding: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: blocked ? "#ff6b1a" : "rgba(30,30,40,0.92)", color: blocked ? "#0a0a0a" : "#ffca4d", border: "1px solid #ffca4d", borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 700, boxShadow: "0 6px 24px rgba(0,0,0,0.4)" } }, blocked ? "Nothing was saved \u2014 tickets and packages are read-only right now." : "\u{1F512} Tickets and packages are read-only (temporary lock) \u2014 you can view, not change."));
}
export default function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, profile, loading, notInRoster, signOut, recheckRoster } = useAuth();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    if (!loading && !session) {
      try {
        if ((pathname || "").startsWith("/training-survey")) sessionStorage.setItem("post_login", pathname);
      } catch (e) {
      }
      router.push("/login");
    }
  }, [loading, session, router, pathname]);
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);
  if (loading) {
    return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" } }, "Loading\u2026");
  }
  if (!session) {
    return null;
  }
  if (notInRoster) {
    return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 420, textAlign: "center", padding: 24 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 8 } }, "Not on the team roster yet"), /* @__PURE__ */ React.createElement("p", { style: { color: "var(--text-muted)", fontSize: 13, marginBottom: 20 } }, "You're signed in, but this email isn't in the system yet. Ask an admin or dev to add you on the Team page before you can access anything here."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, justifyContent: "center" } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: recheckRoster,
        style: { background: "var(--accent)", border: "none", borderRadius: 6, padding: "8px 20px", color: "var(--accent-on)", cursor: "pointer", fontSize: 12, fontWeight: 700 }
      },
      "Try Again"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: signOut,
        style: { background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "8px 20px", color: "var(--text)", cursor: "pointer", fontSize: 12, fontWeight: 700 }
      },
      "Sign out"
    ))));
  }
  const showReleaseSearch = !!pathname?.startsWith("/releases/");
  const toolsPageKey = pageKeyForPathname(pathname);
  return (
    // Round 284 — BottomBarProvider has to wrap both {children} (where a
    // page's lib/Pagination.js instance lives, arbitrarily deep) and
    // <BottomBar> itself (which reads what got registered) — see
    // lib/BottomBarContext.js for the plumbing.
    /* @__PURE__ */ React.createElement(BottomBarProvider, null, /* @__PURE__ */ React.createElement(Sidebar, { open: isMobile ? sidebarOpen : true, onClose: () => setSidebarOpen(false), mobile: isMobile }), /* @__PURE__ */ React.createElement(TopBar, { isMobile, onMenuClick: () => setSidebarOpen(true), showReleaseSearch, toolsPageKey }), /* @__PURE__ */ React.createElement("div", { style: { marginLeft: isMobile ? 0 : SIDEBAR_WIDTH, minHeight: "100vh", paddingTop: "var(--topbar-height)", paddingBottom: "var(--bottombar-height)" } }, children), /* @__PURE__ */ React.createElement(MaSoiWolfInvite, null), /* @__PURE__ */ React.createElement(BoSungDataReminder, null), /* @__PURE__ */ React.createElement(MorningGreeting, null), /* @__PURE__ */ React.createElement(BottomBar, { isMobile }), /* @__PURE__ */ React.createElement(ReadOnlyBanner, null), /* @__PURE__ */ React.createElement(CosmicDecor, null), /* @__PURE__ */ React.createElement(HalloweenDecor, null), /* @__PURE__ */ React.createElement(TeachersDayDecor, null), /* @__PURE__ */ React.createElement(NoelDecor, null), /* @__PURE__ */ React.createElement(TetDecor, null), /* @__PURE__ */ React.createElement(ChatDock, null), /* @__PURE__ */ React.createElement(UiNextHost, null), /* @__PURE__ */ React.createElement(SectionSwitcher, { isMobile }))
  );
}
