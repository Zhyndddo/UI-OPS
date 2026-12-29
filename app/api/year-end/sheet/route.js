// Round 901 — "Xuất Google Sheet": the page sends the finished workbook (xlsx, base64); Apps Script v21 converts it to a Google Sheet in Drive and returns the link.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../../lib/supabaseAdmin";
import { callDrive } from "../../../../lib/releaseDriveFolder";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function POST(request) {
  if (!supabaseAdmin) return bad("Server not configured.", 500);
  const me = await getCallerProfile(request);
  if (!me || !["dev", "admin"].includes(String(me.role || "").toLowerCase())) return bad("Chỉ dev / admin được xuất Google Sheet.", 403);
  let b = {};
  try { b = await request.json(); } catch { return bad("Dữ liệu không hợp lệ."); }
  const year = Number(b.year);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return bad("Năm không hợp lệ.");
  const xlsx = String(b.xlsx || "");
  if (xlsx.length < 300) return bad("Chưa có dữ liệu để xuất.");
  if (xlsx.length > 4_000_000) return bad("File quá lớn để gửi một lần (trên 4 MB). Xuất Excel rồi tải lên Drive.", 413);
  const stamp = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " ").replace(":", "h");
  const j = await callDrive({ action: "yearEndSheet", name: `VIEENT_ON_RECORD_${year} (${stamp})`, xlsx }, 55000);
  if (!j?.ok) return bad(j?.error ? `Drive: ${j.error}` : "Apps Script chưa trả lời (đã dán bản v21 và Deploy new version chưa?).", 502);
  return NextResponse.json({ ok: true, url: j.url, name: j.name });
}
