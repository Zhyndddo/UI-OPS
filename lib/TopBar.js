"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";
// import NotificationBell from "./NotificationBell";   // Round 628 — off, see below
import { ROLE_LABELS } from "./permissions";
import TopBarReleaseSearch from "./TopBarReleaseSearch";
import ToolsButton from "./ToolsButton";
import { SIDEBAR_WIDTH } from "./Sidebar";
import { SWITCHER_LAYOUTS, readSwitcherLayout, setSwitcherLayout } from "./switcherPrefs";

// Matches the doc: orange bar, click to go home (the Dashboard, not the
// Tools diagnostic), right side shows ONLY the account name, click opens
// Info (role/team display) / Settings / Logout. Real identity now — Info
// shows the actual profiles row, not an editable simulation. "Change
// password" used to say "doesn't apply" (magic-link sign-in, no password
// existed) — per explicit request, Info now has a real "Change Password"
// control. Supabase Auth's `updateUser({ password })` works on any signed-
// in session regardless of how they signed in, so this SETS a password on
// top of magic-link — it doesn't replace or disable magic-link sign-in,
// which still works exactly as before.
//
// Design's Overload toggle moved OUT of here — it's specific to Design
// tickets, so it now lives on the Design ticket page itself (see
// app/tickets/design/page.js) instead of floating globally in every
// team's topbar.
// Round 57 — added "teamlead" now that it's a real rank between exc and
// admin (see lib/permissions.js). "dev" is deliberately never an option
// here — you can't view-as the top rank, only look down from it.
const VIEW_AS_ROLES = ["exc", "teamlead", "admin"];
// Same real-assignable-team list as app/config/page.js's TEAMS — Round
// 262 folded Youtube/Publishing/Operation back into "OPS" (see
// lib/teamTypes.js's header comment).
const VIEW_AS_TEAMS = ["AR", "Marketing", "Design", "OPS", "Legal"];

// Round 186 — theme options in the Settings panel below. Dark/Light are
// always both shown. The third theme (a real third value on ThemeContext
// — see that file, internal value still "zhyn") only shows as a third
// option for the one account AuthContext.js's `canUseZhynTheme` allows;
// everyone else's panel looks exactly like the original 2-option toggle.
// Round 216 — renamed from "Zhyn's Special" to "Cosmic" per explicit
// request; only the user-facing label changed, the stored value/CSS
// selector ([data-theme="zhyn"] in app/globals.css) stayed "zhyn" so
// anyone's already-saved preference in localStorage keeps working.
const THEME_OPTIONS = [
  { value: "dark", label: "☾ Dark" },
  { value: "light", label: "☀ Light" },
];
const ZHYN_THEME_OPTION = { value: "zhyn", label: "✦ Cosmic" };

// Round 87 — isMobile/onMenuClick drive the hamburger that opens
// Sidebar's off-canvas drawer (see AppShell.js/Sidebar.js). Both are
// undefined on desktop, where the hamburger simply doesn't render.
//
// Round 152 — showReleaseSearch (computed in AppShell.js from the current
// pathname) renders TopBarReleaseSearch directly in the bar itself when
// on a release detail page, per explicit request ("the search bar ...
// go up to the topbar ... right inside it"). Desktop only for now —
// TopBar's mobile layout is already tight (hamburger + viewAs badge +
// notification bell + account name all competing for one row), and a
// search input + popup dropdown in that same cramped space risked an
// awkward wrap/overflow that wasn't worth the risk for a first pass.
// Round 155 item 1 — toolsPageKey (computed in AppShell.js from the
// pathname via lib/toolDirectory.js's pageKeyForPathname) renders a small
// "🔗 Tools" button that pops open that page's slice of the compiled tools
// directory, right in the topbar. Desktop only, same reasoning as
// showReleaseSearch right above — Milestone is deliberately never passed
// here (its links go inline next to each chart's own tab name instead).
export default function TopBar({ isMobile, onMenuClick, showReleaseSearch, toolsPageKey }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { profile, realProfile, viewAs, setViewAs, signOut, canUseZhynTheme, teams, setActiveTeam } = useAuth();
  // Round 549/550 — corner switcher layout choice (everyone since Round 550).
  const showSwitcherPref = true;
  const [switcherLayout, setSwitcherLayoutState] = useState("auto");
  useEffect(() => {
    const sync = () => setSwitcherLayoutState(readSwitcherLayout());
    sync();
    window.addEventListener("switcher-layout-change", sync);
    return () => window.removeEventListener("switcher-layout-change", sync);
  }, []);
  const themeOptions = canUseZhynTheme ? [...THEME_OPTIONS, ZHYN_THEME_OPTION] : THEME_OPTIONS;
  const [open, setOpen] = useState(false);
  const isRealDev = realProfile?.role === "dev";
  const [pwOpen, setPwOpen] = useState(false);
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState(null); // { type: "error" | "success", text }

  async function handleChangePassword() {
    setPwMessage(null);
    if (pw1.length < 6) {
      setPwMessage({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    if (pw1 !== pw2) {
      setPwMessage({ type: "error", text: "Passwords don't match." });
      return;
    }
    setPwSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pw1 });
    setPwSaving(false);
    if (error) {
      setPwMessage({ type: "error", text: error.message });
      return;
    }
    setPw1("");
    setPw2("");
    setPwMessage({ type: "success", text: "Password set — you can now sign in with it, or keep using magic-link." });
  }

  async function handleLogout() {
    setOpen(false);
    await signOut();
    router.push("/login");
  }

  const showSearchBar = showReleaseSearch && !isMobile;
  const showToolsButton = !!toolsPageKey && !isMobile;
  const showLeftCluster = showSearchBar || showToolsButton;

  // Round 246 — fixed instead of sticky, per explicit request. Sticky only
  // stays pinned within its own scroll context; it silently breaks the
  // moment any ancestor between here and the scrolling document gets an
  // overflow/transform/filter of its own (a real risk — the app has more
  // than a few of those). Fixed is anchored to the viewport unconditionally,
  // so it can never come unstuck that way. Trade-off: fixed is taken
  // completely out of flow, so AppShell.js now has to reserve the space
  // itself (paddingTop: var(--topbar-height) on the content column) instead
  // of that space existing automatically — see the comment there. left is
  // pinned to the sidebar's right edge (0 on mobile, where the sidebar is
  // an off-canvas drawer instead of a docked column) so the bar spans only
  // the content column, matching what sticky looked like before.
  return (
    <div style={{ position: "fixed", top: 0, left: isMobile ? 0 : SIDEBAR_WIDTH, right: 0, zIndex: 300 }}>
      <div
        data-topbar={viewAs ? undefined : "on"}
        onClick={() => router.push("/releases")}
        style={{
          background: viewAs ? "#7a3fd1" : "var(--tet-bar, var(--accent))",
          transition: "background 0.6s ease",
          color: "var(--accent-on)",
          padding: "10px 20px",
          minHeight: "var(--topbar-height)",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: showLeftCluster ? "space-between" : isMobile ? "space-between" : "flex-end",
          gap: 14,
          cursor: "pointer",
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        {isMobile && (
          <div
            onClick={(e) => { e.stopPropagation(); onMenuClick?.(); }}
            style={{ cursor: "pointer", fontSize: 18, lineHeight: 1 }}
          >
            ☰
          </div>
        )}
        {showLeftCluster && (
          <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", alignItems: "center", gap: 10, flex: showSearchBar ? 1 : undefined, maxWidth: showSearchBar ? 420 : undefined }}>
            {showSearchBar && <TopBarReleaseSearch />}
            {showToolsButton && <ToolsButton pageKey={toolsPageKey} />}
          </div>
        )}
        {/* Round 254 — per explicit report: clicking near the bell or the
            account name often "missed" and fell through to the bar's own
            onClick above (navigate to Dashboard), because both were only
            ever as clickable as their own tight icon/text bounds. Two
            layers of fix, both invisible (no border, no visible change):
            this whole cluster now also stops propagation on its own — so
            even a click in the GAP between the bell and the name (still
            technically inside the orange bar) never reaches the
            navigate-to-dashboard handler — and each of the two triggers
            below additionally gets real extra padding offset by an equal
            negative margin, which grows its actual clickable hit box
            outward into the surrounding whitespace without changing
            anything about the bar's visual layout or spacing. */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }} onClick={(e) => e.stopPropagation()}>
          {viewAs && (
            <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.9 }}>
              👁 Viewing as {viewAs.role}{viewAs.segment ? ` · ${viewAs.segment}` : ""}
            </span>
          )}
          {/* Round 628 — bell switched off (nobody used it; it polled the database every 30 s per open tab → Disk IO budget).
              To bring it back: restore <NotificationBell /> here. */}
          <div
            onClick={() => setOpen((o) => !o)}
            style={{ cursor: "pointer", padding: "10px 8px", margin: "-10px -8px" }}
          >
            {profile?.name || profile?.email || "Account"} ▾
          </div>
        </div>
      </div>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: "100%",
            right: 20,
            zIndex: 200,
            background: "var(--bg-card)",
            border: "1px solid var(--border-strong)",
            borderRadius: 8,
            padding: 14,
            width: 260,
            boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
          }}
        >
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 }}>
              Info
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 2 }}>
              {profile?.name || "—"} <span style={{ color: "var(--text-dim)" }}>({profile?.email})</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 2 }}>
              Role: <span style={{ color: "var(--text)" }}>{ROLE_LABELS[profile?.role] || profile?.role}</span>
              {profile?.segment && <> · Team: <span style={{ color: "var(--text)" }}>{profile.segment}</span></>}
              {teams?.length > 1 && (
                <select value={profile?.segment || ""} onChange={(e) => { setActiveTeam(e.target.value); window.location.reload(); }} style={{ marginLeft: 6, fontSize: 11 }}>
                  {teams.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              )}
            </div>
            {!pwOpen ? (
              <button
                onClick={() => { setPwOpen(true); setPwMessage(null); }}
                style={{ marginTop: 6, background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 4, padding: "5px 10px", fontSize: 11, fontWeight: 700, color: "var(--text)", cursor: "pointer" }}
              >
                Change Password
              </button>
            ) : (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 10, color: "var(--text-dim)", marginBottom: 6 }}>
                  Sets a password on your account — magic-link sign-in still works either way.
                </div>
                <input
                  type="password"
                  placeholder="New password"
                  value={pw1}
                  onChange={(e) => setPw1(e.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", fontSize: 11, padding: "6px 8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4, marginBottom: 6 }}
                />
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", fontSize: 11, padding: "6px 8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4, marginBottom: 6 }}
                />
                {pwMessage && (
                  <div style={{ fontSize: 10, marginBottom: 6, color: pwMessage.type === "error" ? "var(--error-fg)" : "var(--success-fg)" }}>
                    {pwMessage.text}
                  </div>
                )}
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={handleChangePassword}
                    disabled={pwSaving}
                    style={{ flex: 1, background: "var(--accent)", color: "var(--accent-on)", border: "none", borderRadius: 4, padding: "6px 0", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                  >
                    {pwSaving ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={() => { setPwOpen(false); setPw1(""); setPw2(""); setPwMessage(null); }}
                    style={{ flex: 1, background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 4, padding: "6px 0", fontSize: 11, fontWeight: 700, color: "var(--text)", cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {isRealDev && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 }}>
                View As
              </div>
              <div style={{ fontSize: 10, color: "var(--text-dim)", marginBottom: 8 }}>
                Preview the app as another role/team — you're still really {realProfile?.name}, this only changes what UI renders.
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                <select
                  value={viewAs?.role || ""}
                  onChange={(e) => setViewAs(e.target.value ? { role: e.target.value, segment: viewAs?.segment || VIEW_AS_TEAMS[0] } : null)}
                  style={{ flex: 1, fontSize: 11, padding: "5px 6px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4 }}
                >
                  <option value="">— Me (dev) —</option>
                  {VIEW_AS_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
                <select
                  value={viewAs?.segment || ""}
                  disabled={!viewAs}
                  onChange={(e) => setViewAs(viewAs ? { ...viewAs, segment: e.target.value } : null)}
                  style={{ flex: 1, fontSize: 11, padding: "5px 6px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4, opacity: viewAs ? 1 : 0.5 }}
                >
                  {VIEW_AS_TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              {viewAs && (
                <button
                  onClick={() => setViewAs(null)}
                  style={{ width: "100%", background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 4, padding: "5px 0", fontSize: 11, fontWeight: 700, color: "var(--text)", cursor: "pointer" }}
                >
                  Reset to me
                </button>
              )}
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 }}>
              Settings
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              {themeOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  style={{
                    flex: 1,
                    background: theme === opt.value ? "var(--accent)" : "transparent",
                    border: "1px solid var(--border-strong)",
                    borderRadius: 4,
                    padding: "6px 4px",
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: theme === opt.value ? "var(--accent-on)" : "var(--text)",
                    cursor: "pointer",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {showSwitcherPref && (
              <>
                <div style={{ fontSize: 10, color: "var(--text-dim)", margin: "8px 0 4px" }}>Section switcher</div>
                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  {SWITCHER_LAYOUTS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setSwitcherLayout(opt.value)}
                      title={opt.value === "auto" ? "One row when it fits, otherwise a column" : opt.value === "horizontal" ? "Always a row (phones still get a column)" : "Always a column"}
                      style={{
                        flex: 1,
                        background: switcherLayout === opt.value ? "var(--accent)" : "transparent",
                        border: "1px solid var(--border-strong)",
                        borderRadius: 4,
                        padding: "6px 4px",
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: switcherLayout === opt.value ? "var(--accent-on)" : "var(--text)",
                        cursor: "pointer",
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div style={{ fontSize: 11, color: "var(--text-dim)" }}>
              Zoom, Language — not built yet.
            </div>
          </div>

          <button
            onClick={handleLogout}
            style={{ width: "100%", background: "transparent", border: "1px solid var(--error-border)", color: "var(--error-fg)", borderRadius: 4, padding: "6px 0", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
