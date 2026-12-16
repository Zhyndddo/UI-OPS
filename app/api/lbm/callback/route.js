// Round 797 — GET ?code&state : LabelMaster sends the browser back here after sign-in. Stores the person's tokens, then returns them to the page they came from.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { finishConnect } from "../../../../lib/lbmService";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const u = new URL(request.url);
  const site = process.env.NEXT_PUBLIC_SITE_URL || u.origin;
  const go = (path, q) => NextResponse.redirect(new URL(`${path}${path.includes("?") ? "&" : "?"}${q}`, site), { headers: { "Cache-Control": "no-store" } });
  if (!supabaseAdmin) return go("/lbm-result", "lbm=error");
  if (u.searchParams.get("error")) return go("/lbm-result", `lbm=denied`);
  try {
    const r = await finishConnect(supabaseAdmin, u.searchParams.get("state"), u.searchParams.get("code"));
    return go(r.back, "lbm=ok");
  } catch (e) {
    return go("/lbm-result", `lbm=error&why=${encodeURIComponent(String(e.message || "").slice(0, 200))}`);
  }
}
