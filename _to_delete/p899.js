"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";
import { ROLE_LABELS } from "./permissions";
import TopBarReleaseSearch from "./TopBarReleaseSearch";
import ToolsButton from "./ToolsButton";
import { SIDEBAR_WIDTH } from "./Sidebar";
import { SWITCHER_LAYOUTS, readSwitcherLayout, setSwitcherLayout } from "./switcherPrefs";
const VIEW_AS_ROLES = ["exc", "teamlead", "admin"];
const VIEW_AS_TEAMS = ["AR", "Marketing", "Design", "OPS", "Legal"];
const THEME_OPTIONS = [
  { value: "dark", label: "\u263E Dark" },
  { value: "light", label: "\u2600 Light" }
];
const ZHYN_THEME_OPTION = { value: "zhyn", label: "\u2726 Cosmic" };
export default function TopBar({ isMobile, onMenuClick, showReleaseSearch, toolsPageKey }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { profile, realProfile, viewAs, setViewAs, signOut, canUseZhynTheme, teams, setActiveTeam } = useAuth();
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
  const [pwMessage, setPwMessage] = useState(null);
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
    setPwMessage({ type: "success", text: "Password set \u2014 you can now sign in with it, or keep using magic-link." });
  }
  async function handleLogout() {
    setOpen(false);
    await signOut();
    router.push("/login");
  }
  const showSearchBar = showReleaseSearch && !isMobile;
  const showToolsButton = !!toolsPageKey && !isMobile;
  const showLeftCluster = showSearchBar || showToolsButton;
  return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", top: 0, left: isMobile ? 0 : SIDEBAR_WIDTH, right: 0, zIndex: 300 } }, /* @__PURE__ */ React.createElement(
    "div",
    {
      "data-topbar": viewAs ? void 0 : "on",
      onClick: () => router.push("/releases"),
      style: {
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
        fontWeight: 700
      }
    },
    isMobile && /* @__PURE__ */ React.createElement(
      "div",
      {
        onClick: (e) => {
          e.stopPropagation();
          onMenuClick?.();
        },
        style: { cursor: "pointer", fontSize: 18, lineHeight: 1 }
      },
      "\u2630"
    ),
    showLeftCluster && /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { display: "flex", alignItems: "center", gap: 10, flex: showSearchBar ? 1 : void 0, maxWidth: showSearchBar ? 420 : void 0 } }, showSearchBar && /* @__PURE__ */ React.createElement(TopBarReleaseSearch, null), showToolsButton && /* @__PURE__ */ React.createElement(ToolsButton, { pageKey: toolsPageKey })),
    /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14 }, onClick: (e) => e.stopPropagation() }, viewAs && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, opacity: 0.9 } }, "\u{1F441} Viewing as ", viewAs.role, viewAs.segment ? ` \xB7 ${viewAs.segment}` : ""), /* @__PURE__ */ React.createElement(
      "div",
      {
        onClick: () => setOpen((o) => !o),
        style: { cursor: "pointer", padding: "10px 8px", margin: "-10px -8px" }
      },
      profile?.name || profile?.email || "Account",
      " \u25BE"
    ))
  ), open && /* @__PURE__ */ React.createElement(
    "div",
    {
      onClick: (e) => e.stopPropagation(),
      style: {
        position: "absolute",
        top: "100%",
        right: 20,
        zIndex: 200,
        background: "var(--bg-card)",
        border: "1px solid var(--border-strong)",
        borderRadius: 8,
        padding: 14,
        width: 260,
        boxShadow: "0 8px 24px rgba(0,0,0,0.3)"
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 } }, "Info"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-muted)", marginBottom: 2 } }, profile?.name || "\u2014", " ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-dim)" } }, "(", profile?.email, ")")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text-muted)", marginBottom: 2 } }, "Role: ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text)" } }, ROLE_LABELS[profile?.role] || profile?.role), profile?.segment && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 Team: ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text)" } }, profile.segment)), teams?.length > 1 && /* @__PURE__ */ React.createElement("select", { value: profile?.segment || "", onChange: (e) => {
      setActiveTeam(e.target.value);
      window.location.reload();
    }, style: { marginLeft: 6, fontSize: 11 } }, teams.map((t) => /* @__PURE__ */ React.createElement("option", { key: t, value: t }, t)))), !pwOpen ? /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => {
          setPwOpen(true);
          setPwMessage(null);
        },
        style: { marginTop: 6, background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 4, padding: "5px 10px", fontSize: 11, fontWeight: 700, color: "var(--text)", cursor: "pointer" }
      },
      "Change Password"
    ) : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-dim)", marginBottom: 6 } }, "Sets a password on your account \u2014 magic-link sign-in still works either way."), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "password",
        placeholder: "New password",
        value: pw1,
        onChange: (e) => setPw1(e.target.value),
        style: { width: "100%", boxSizing: "border-box", fontSize: 11, padding: "6px 8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4, marginBottom: 6 }
      }
    ), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "password",
        placeholder: "Confirm password",
        value: pw2,
        onChange: (e) => setPw2(e.target.value),
        style: { width: "100%", boxSizing: "border-box", fontSize: 11, padding: "6px 8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4, marginBottom: 6 }
      }
    ), pwMessage && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, marginBottom: 6, color: pwMessage.type === "error" ? "var(--error-fg)" : "var(--success-fg)" } }, pwMessage.text), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: handleChangePassword,
        disabled: pwSaving,
        style: { flex: 1, background: "var(--accent)", color: "var(--accent-on)", border: "none", borderRadius: 4, padding: "6px 0", fontSize: 11, fontWeight: 700, cursor: "pointer" }
      },
      pwSaving ? "Saving\u2026" : "Save"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => {
          setPwOpen(false);
          setPw1("");
          setPw2("");
          setPwMessage(null);
        },
        style: { flex: 1, background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 4, padding: "6px 0", fontSize: 11, fontWeight: 700, color: "var(--text)", cursor: "pointer" }
      },
      "Cancel"
    )))),
    isRealDev && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 } }, "View As"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-dim)", marginBottom: 8 } }, "Preview the app as another role/team \u2014 you're still really ", realProfile?.name, ", this only changes what UI renders."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 6 } }, /* @__PURE__ */ React.createElement(
      "select",
      {
        value: viewAs?.role || "",
        onChange: (e) => setViewAs(e.target.value ? { role: e.target.value, segment: viewAs?.segment || VIEW_AS_TEAMS[0] } : null),
        style: { flex: 1, fontSize: 11, padding: "5px 6px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4 }
      },
      /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Me (dev) \u2014"),
      VIEW_AS_ROLES.map((r) => /* @__PURE__ */ React.createElement("option", { key: r, value: r }, ROLE_LABELS[r]))
    ), /* @__PURE__ */ React.createElement(
      "select",
      {
        value: viewAs?.segment || "",
        disabled: !viewAs,
        onChange: (e) => setViewAs(viewAs ? { ...viewAs, segment: e.target.value } : null),
        style: { flex: 1, fontSize: 11, padding: "5px 6px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border-strong)", borderRadius: 4, opacity: viewAs ? 1 : 0.5 }
      },
      VIEW_AS_TEAMS.map((t) => /* @__PURE__ */ React.createElement("option", { key: t, value: t }, t))
    )), viewAs && /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setViewAs(null),
        style: { width: "100%", background: "transparent", border: "1px solid var(--border-strong)", borderRadius: 4, padding: "5px 0", fontSize: 11, fontWeight: 700, color: "var(--text)", cursor: "pointer" }
      },
      "Reset to me"
    )),
    /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6 } }, "Settings"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 6 } }, themeOptions.map((opt) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: opt.value,
        onClick: () => setTheme(opt.value),
        style: {
          flex: 1,
          background: theme === opt.value ? "var(--accent)" : "transparent",
          border: "1px solid var(--border-strong)",
          borderRadius: 4,
          padding: "6px 4px",
          fontSize: 10.5,
          fontWeight: 700,
          color: theme === opt.value ? "var(--accent-on)" : "var(--text)",
          cursor: "pointer"
        }
      },
      opt.label
    ))), showSwitcherPref && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text-dim)", margin: "8px 0 4px" } }, "Section switcher"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 6 } }, SWITCHER_LAYOUTS.map((opt) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: opt.value,
        onClick: () => setSwitcherLayout(opt.value),
        title: opt.value === "auto" ? "One row when it fits, otherwise a column" : opt.value === "horizontal" ? "Always a row (phones still get a column)" : "Always a column",
        style: {
          flex: 1,
          background: switcherLayout === opt.value ? "var(--accent)" : "transparent",
          border: "1px solid var(--border-strong)",
          borderRadius: 4,
          padding: "6px 4px",
          fontSize: 10.5,
          fontWeight: 700,
          color: switcherLayout === opt.value ? "var(--accent-on)" : "var(--text)",
          cursor: "pointer"
        }
      },
      opt.label
    )))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text-dim)" } }, "Zoom, Language \u2014 not built yet.")),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: handleLogout,
        style: { width: "100%", background: "transparent", border: "1px solid var(--error-border)", color: "var(--error-fg)", borderRadius: 4, padding: "6px 0", fontSize: 11, fontWeight: 700, cursor: "pointer" }
      },
      "Logout"
    )
  ));
}
