export const RESERVED_SLUGS = /* @__PURE__ */ new Set([
  "api",
  "sw-channels.js",
  // Round 564 — offline service worker for /channels/*
  "artists",
  "booking",
  "booking-channels",
  "calendar",
  "channels",
  "config",
  "cost-report",
  "labels",
  "login",
  "new-release",
  "package-categories",
  "package-runner",
  "performance-report",
  "pick-package",
  "reference",
  "releases",
  "report",
  "reset-password",
  "secret-messages",
  "set-password",
  "full-catalog",
  // Round 577 — dev-only catalog upload
  "year-end",
  // Round 808 — dev-only year-end wrap-up report
  "labelmaster-backfill",
  // Round 593 — dev-only Labelmaster report backfill
  "picture",
  // Round 570 — public Picture render page
  "santa",
  // Round 882 — Secret Santa gift hunt (/santa host page + /santa/<code> player page)
  "ma-soi",
  // Round 576 — Ma Sói game
  "hit-makers",
  // Round 620 — Hit Makers board game (+ /hit-makers/guest)
  "training-survey",
  // Round 587 — pre-training survey form + results
  "register",
  // Round 574 — public event registration
  "khai-bao",
  // Round 633 — public rights-declaration form
  "khai-bao-demo",
  // Round 695 — old name of /newproject (still reserved: it redirects)
  "newproject",
  // Round 736 — the combined rights + release-info form (was /khai-bao-demo)
  "checkin",
  // Round 574 — door check-in scanner
  "upload-test",
  // Round 568 — owner-only Drive upload proof of concept
  "short-links",
  "summary",
  "task-table",
  "team-building-survey",
  "tickets",
  "tool-directory",
  "tools",
  "tro-gia-booking",
  "workstation",
  // generic reserved words worth blocking even though nothing here uses
  // them yet — avoids a future route silently becoming unreachable the
  // same way, and avoids anything that reads as a system path.
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "_next",
  "static",
  "admin"
]);
export function normalizeSlug(raw) {
  return (raw || "").trim().toLowerCase();
}
const SLUG_FORMAT = /^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$/;
export function isValidSlugFormat(slug) {
  return Boolean(slug) && SLUG_FORMAT.test(slug);
}
export function validateSlugFormat(slug) {
  if (!slug) return "Slug can't be blank.";
  if (!SLUG_FORMAT.test(slug)) {
    return "Slug can only use lowercase letters, numbers, and hyphens (no leading/trailing hyphen), 2-64 characters.";
  }
  if (RESERVED_SLUGS.has(slug)) {
    return `"${slug}" is already one of this app's own pages \u2014 pick a different slug.`;
  }
  return null;
}
export const INTERNAL_HOSTNAMES = /* @__PURE__ */ new Set(["internal.vieent.com", "ui-ops.vercel.app"]);
export function canRewriteToDestination(destinationUrl) {
  try {
    const u = new URL(destinationUrl);
    return INTERNAL_HOSTNAMES.has(u.hostname) && !u.hash;
  } catch {
    return false;
  }
}
