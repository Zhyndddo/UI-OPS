// Round 854 — imported (side effect only) by the demo page copies. Every fetch to /api/... made from a page whose first path segment ends with "demo"
// (/newphaisinhdemo, /newrequestdemo, ...) carries  x-vieent-demo: 1  so the server sends mail/Telegram/Drive to the test targets (lib/demoMode.js).
// It looks at the path at CALL time, so after leaving the demo (client-side navigation) real pages are never marked demo.
if (typeof window !== "undefined" && !window.__vieentDemoFetch) {
  window.__vieentDemoFetch = true;
  const orig = window.fetch.bind(window);
  window.fetch = (input, init) => {
    try {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const seg = (window.location.pathname.split("/")[1] || "").toLowerCase();
      if (url.startsWith("/api/") && seg.endsWith("demo")) {
        const h = new Headers((init && init.headers) || (typeof input !== "string" && input ? input.headers : undefined) || undefined);
        h.set("x-vieent-demo", "1");
        return orig(input, { ...(init || {}), headers: h });
      }
    } catch { /* fall through to the plain call */ }
    return orig(input, init);
  };
}
export const DEMO_FETCH = true;
