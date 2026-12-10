// Round 797 — POST { mcp_url, return_to } (signed-in staff) -> { url }  the LabelMaster sign-in address; the browser then goes there.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { startConnect } from "../../../../lib/lbmService";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await getCallerProfile(request);
  if (!me) return NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore });
  const b = await request.json().catch(() => ({}));
  try {
    const url = await startConnect(supabaseAdmin, me.id, b.mcp_url, b.return_to);
    return NextResponse.json({ url }, { headers: noStore });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Không kết nối được.", code: e.code || "" }, { status: e.code === "bad_url" ? 400 : 502, headers: noStore });
  }
}
