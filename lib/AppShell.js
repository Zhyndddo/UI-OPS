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

// Wraps internal (staff-facing) pages with auth-gating + the sidebar +
// topbar. Deliberately NOT applied at the root layout level — the
// magic-link picker page (/pick-package/[token]) is for external artists,
// must never require login, and must never show internal navigation.
//
// Round 87 — mobile app shell, phase 1 of the mobile plan (see
// DATA_FIXES.md). Below the 768px breakpoint the sidebar becomes an
// off-canvas drawer (starts closed, opened via TopBar's hamburger) instead
// of a permanently-docked 250px column eating a third of a phone screen;
// content drops its marginLeft to 0 to match. Desktop is completely
// unaffected — isMobile stays false, sidebar renders open exactly as
// before, marginLeft stays SIDEBAR_WIDTH.
// Round 508 — shown on every page while the ticket/package write lock is on (see lib/readOnlyLock.js).
function ReadOnlyBanner() {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!LOCK_ACTIVE) return undefined;
    let timer;
    const onBlocked = () => {
      setBlocked(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBlocked(false), 4000);
    };
    window.addEventListener("readonly-blocked", onBlocked);
    return () => { window.removeEventListener("readonly-blocked", onBlocked); clearTimeout(timer); };
  }, []);
  if (!LOCK_ACTIVE) return null;
  return (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 9000, display: "flex", justifyContent: "center", pointerEvents: "none", padding: 8 }}>
      <div style={{ background: blocked ? "#ff6b1a" : "rgba(30,30,40,0.92)", color: blocked ? "#0a0a0a" : "#ffca4d", border: "1px solid #ffca4d", borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 700, boxShadow: "0 6px 24px rgba(0,0,0,0.4)" }}>
        {blocked ? "Nothing was saved — tickets and packages are read-only right now." : "🔒 Tickets and packages are read-only (temporary lock) — you can view, not change."}
      </div>
    </div>
  );
}

export default function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, profile, loading, notInRoster, signOut, recheckRoster } = useAuth();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !session) {
      // Round 587 — remember the survey link so login can bring people back to it
      try { if ((pathname || "").startsWith("/training-survey")) sessionStorage.setItem("post_login", pathname); } catch (e) { /* ignore */ }
      router.push("/login");
    }
  }, [loading, session, router, pathname]);

  // Auto-close the drawer on any navigation — covers every way a page can
  // change (nav Link clicks, the topbar's own click-to-go-home, logout's
  // router.push), not just the sidebar's own Link onClick handlers.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (loading) {
    return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>Loading…</div>;
  }

  if (!session) {
    return null; // redirecting to /login
  }

  if (notInRoster) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
        <div style={{ maxWidth: 420, textAlign: "center", padding: 24 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            Not on the team roster yet
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 20 }}>
            You're signed in, but this email isn't in the system yet. Ask an admin or dev to add you on
            the Team page before you can access anything here.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button
              onClick={recheckRoster}
              style={{ background: "var(--accent)", border: "none", borderRadius: 6, padding: "8px 20px", color: "var(--accent-on)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}
            >
              Try Again
            </button>
            <button
              onClick={signOut}
              style={{ background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 6, padding: "8px 20px", color: "var(--text)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Round 152 — release detail pages are /releases/<id>; the list page
  // itself is plain /releases (no trailing slash), so startsWith("/releases/")
  // correctly matches only the detail page, never the list.
  const showReleaseSearch = !!pathname?.startsWith("/releases/");
  // Round 155 item 1 — which page's tools-directory bucket (if any) gets a
  // "🔗 Tools" topbar button. null on every page not in TOOLS_BUTTON_ROUTES
  // (TopBar simply doesn't render the button then).
  const toolsPageKey = pageKeyForPathname(pathname);

  return (
    // Round 284 — BottomBarProvider has to wrap both {children} (where a
    // page's lib/Pagination.js instance lives, arbitrarily deep) and
    // <BottomBar> itself (which reads what got registered) — see
    // lib/BottomBarContext.js for the plumbing.
    <BottomBarProvider>
      <Sidebar open={isMobile ? sidebarOpen : true} onClose={() => setSidebarOpen(false)} mobile={isMobile} />
      <TopBar isMobile={isMobile} onMenuClick={() => setSidebarOpen(true)} showReleaseSearch={showReleaseSearch} toolsPageKey={toolsPageKey} />
      {/* Round 246 — TopBar is now position:fixed (see TopBar.js), out of
          normal flow entirely, so it no longer pushes this column down by
          itself the way an in-flow sticky bar did. paddingTop reserves that
          same space by hand instead — must track --topbar-height (defined
          in globals.css) or content renders underneath the bar. Round 284
          — paddingBottom does the same for the new fixed BottomBar
          (--bottombar-height), present on every page now, not just
          paginated ones (see BottomBar.js's own comment). */}
      <div style={{ marginLeft: isMobile ? 0 : SIDEBAR_WIDTH, minHeight: "100vh", paddingTop: "var(--topbar-height)", paddingBottom: "var(--bottombar-height)" }}>
        {children}
      </div>
      <MaSoiWolfInvite />
      {/* Round 280 — renders null unless the signed-in profile is on AR
          and actually has outstanding Bổ Sung DATA rows tagged to them;
          see lib/BoSungDataReminder.js for the full gating/snooze logic. */}
      <BoSungDataReminder />
      {/* Round 471 — once-a-day (GMT+7) greeting listing what is waiting for
          this person, plus the unassigned-ticket nag; see lib/MorningGreeting.js. */}
      <MorningGreeting />
      {/* Round 284 — "top bar, left side bar, and bottom bar — bottom bar
          is for paging and this logo watermark." Site-wide, every page,
          same as Sidebar/TopBar — see BottomBar.js. */}
      <BottomBar isMobile={isMobile} />
      <ReadOnlyBanner />
      {/* Round 527 — Women's Day (15–22 Oct) decoration, Cosmic theme only; renders null otherwise. */}
      <CosmicDecor />
      {/* Round 558 — Halloween decoration; tester account only until lib/HalloweenDecor.js EVERYONE = true. */}
      <HalloweenDecor />
      {/* Round 594 — Teachers' Day (20/11): everyone, 15–22 Nov (Vietnam date) — see lib/teachersDay.js. */}
      <TeachersDayDecor />
      {/* Round 670 — Noel: twinkling bulbs + snow, 1–31 Dec (Vietnam date), switch bottom-left; see lib/NoelDecor.js. */}
      <NoelDecor />
      {/* Round 895 — Lunar New Year (Tết Đinh Mùi): lanterns + petals, 28/12/2026 – 20/02/2027, switch bottom-left; see lib/TetDecor.js. */}
      <TetDecor />
      {/* Round 530 — chat prototype; renders null for every account except lib/chatProto.js's list. */}
      <ChatDock />
      {/* Round 531 — UI Next (opt-in, off by default); see lib/uiNext.js */}
      <UiNextHost />
      {/* Round 548 — corner section switcher; renders null for everyone except lib/uiTesters.js's list. */}
      <SectionSwitcher isMobile={isMobile} />
    </BottomBarProvider>
  );
}
