// Round 757 — public: the original song behind a signed Phái sinh link (token = same signed per-release token as the rights form).
//   GET ?token=...  -> { release: { title, artist, did, label } }  |  404 when the token is not valid
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { readRightsToken } from "../../../../lib/rightsToken";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("psorig:" + ip) >= 60) return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: noStore });
  await addHit("psorig:" + ip);
  const id = readRightsToken(new URL(request.url).searchParams.get("token"));
  if (!id) return NextResponse.json({ error: "Link không hợp lệ." }, { status: 404, headers: noStore });
  const { data } = await supabaseAdmin.from("releases").select("title, main_artist, did, label").eq("id", id).maybeSingle();
  if (!data) return NextResponse.json({ error: "Không tìm thấy sản phẩm." }, { status: 404, headers: noStore });
  return NextResponse.json({ release: { title: data.title || "", artist: data.main_artist || "", did: data.did || "", label: data.label || "" } }, { headers: noStore });
}
