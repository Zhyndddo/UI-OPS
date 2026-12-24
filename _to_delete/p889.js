export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"]
};
import { NextResponse } from "next/server";
import { supabaseAdmin } from "./lib/supabaseAdmin";
import { RESERVED_SLUGS, normalizeSlug, canRewriteToDestination } from "./lib/shortLinks";
const CANONICAL_CASE = { "/vieentforartists": "/VIEENTforartists", "/vieentforartistsdemo": "/VIEENTforartistsdemo" };
export async function middleware(request) {
  const pathname = request.nextUrl.pathname;
  const canon = CANONICAL_CASE[pathname.replace(/\/+$/, "").toLowerCase()];
  if (canon && pathname !== canon) {
    const u = request.nextUrl.clone();
    u.pathname = canon;
    return NextResponse.redirect(u, 308);
  }
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length !== 1) return NextResponse.next();
  const slug = normalizeSlug(segments[0]);
  if (RESERVED_SLUGS.has(slug)) return NextResponse.next();
  if (!supabaseAdmin) return NextResponse.next();
  const { data: link } = await supabaseAdmin.from("short_links").select("id, destination_url, revoked_at, click_count").eq("slug", slug).maybeSingle();
  if (!link || link.revoked_at) return NextResponse.next();
  supabaseAdmin.from("short_links").update({ click_count: (link.click_count || 0) + 1, last_used_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", link.id).then(() => {
  });
  if (canRewriteToDestination(link.destination_url)) {
    const dest = new URL(link.destination_url);
    const rewritten = request.nextUrl.clone();
    rewritten.pathname = dest.pathname;
    rewritten.search = dest.search;
    return NextResponse.rewrite(rewritten);
  }
  return NextResponse.redirect(link.destination_url, { status: 302 });
}
