// Round 797 — GET -> { connected, configured }   DELETE -> disconnect me from LabelMaster (removes my stored URL + tokens)
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { loadConn, isConnected, disconnect } from "../../../lib/lbmService";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await getCallerProfile(request);
  if (!me) return NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore });
  const c = await loadConn(supabaseAdmin, me.id);
  return NextResponse.json({ connected: isConnected(c), since: c?.connected_at || null, configured: !!process.env.LBM_TOKEN_KEY }, { headers: noStore });
}
export async function DELETE(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const me = await getCallerProfile(request);
  if (!me) return NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore });
  await disconnect(supabaseAdmin, me.id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
