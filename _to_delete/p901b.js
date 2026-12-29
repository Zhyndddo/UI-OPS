import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { callDrive } from "../../../../lib/releaseDriveFolder";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || !["dev", "admin"].includes(String(me.role || "").toLowerCase())) return bad("Ch\u1EC9 dev / admin \u0111\u01B0\u1EE3c xu\u1EA5t Google Sheet.", 403);
  let b = {};
  try {
    b = await request.json();
  } catch {
    return bad("D\u1EEF li\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7.");
  }
  const year = Number(b.year);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("N\u0103m kh\xF4ng h\u1EE3p l\u1EC7.");
  const xlsx = String(b.xlsx || "");
  if (xlsx.length < 300) return bad("Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u \u0111\u1EC3 xu\u1EA5t.");
  if (xlsx.length > 4e6) return bad("File qu\xE1 l\u1EDBn \u0111\u1EC3 g\u1EEDi m\u1ED9t l\u1EA7n (tr\xEAn 4 MB). Xu\u1EA5t Excel r\u1ED3i t\u1EA3i l\xEAn Drive.", 413);
  const stamp = new Date(Date.now() + 7 * 3600 * 1e3).toISOString().slice(0, 16).replace("T", " ").replace(":", "h");
  const j = await callDrive({ action: "yearEndSheet", name: `VIEENT_ON_RECORD_${year} (${stamp})`, xlsx }, 55e3);
  if (!j?.ok) return bad(j?.error ? `Drive: ${j.error}` : "Apps Script ch\u01B0a tr\u1EA3 l\u1EDDi (\u0111\xE3 d\xE1n b\u1EA3n v21 v\xE0 Deploy new version ch\u01B0a?).", 502);
  return NextResponse.json({ ok: true, url: j.url, name: j.name });
}
