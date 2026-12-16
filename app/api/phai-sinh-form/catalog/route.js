// Round 759 — public: (1) is this label in the VIEENT Labels list?  (2) its already-RELEASED songs, to pick the original song from.
//   GET ?label=<name>&match=1        -> { matched, label }
//   GET ?label=<name>&q=<text>       -> { matched, label, items:[{ did, title, artist, release_date, composer, producer, mixer }] }   (max 15, released only)
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { countHits, addHit, clientIp } from "../../../../lib/eventRateLimit";
import { matchLabelNames, labelReleases } from "../../../../lib/phaiSinhCatalog";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  const ip = clientIp(request);
  if (await countHits("pscat:" + ip) >= 120) return NextResponse.json({ error: "Quá nhiều lượt truy cập. Thử lại sau ít phút." }, { status: 429, headers: noStore });
  await addHit("pscat:" + ip);
  const sp = new URL(request.url).searchParams;
  const names = await matchLabelNames(supabaseAdmin, sp.get("label") || "");
  if (!names.length) return NextResponse.json({ matched: false, items: [] }, { headers: noStore });
  if (sp.get("match") === "1") return NextResponse.json({ matched: true, label: names[0] }, { headers: noStore });
  return NextResponse.json({ matched: true, label: names[0], items: await labelReleases(supabaseAdmin, names, sp.get("q") || "") }, { headers: noStore });
}
