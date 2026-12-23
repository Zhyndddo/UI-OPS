// Round 879 — PUBLIC QR maker for /picture (access code of the "QR code" type): link -> QR code PNG, returned to the page AND saved in Drive
// (picture-render/qr-code, name "<link> - QR code.png") with one row in the Google Sheet "QR code log" (Apps Script v19d, action qrSave).
// Protected like /api/picture-render-public: access code (picture_codes, template "qr"), per-IP + global limits in server memory, http(s) links only. Nothing is written to the database.
import { NextResponse } from "next/server";
import qrcode from "../../../lib/vendor/qrcode-generator";
import { qrPng } from "../../../lib/qrPng";
import { resolveCode } from "../../../lib/pictureCodes";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { QR_SIZES } from "../../../lib/pictureRenderConfig";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT_PER_IP = 40, LIMIT_BAD_CODES_PER_IP = 8, LIMIT_GLOBAL = 300;
const hits = new Map();
function count(key) { const now = Date.now(); const arr = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS); hits.set(key, arr); return arr.length; }
function add(key) { count(key); hits.get(key).push(Date.now()); }
function sweep() { if (hits.size > 5000) { const now = Date.now(); for (const [k, a] of hits) if (!a.length || now - a[a.length - 1] > WINDOW_MS) hits.delete(k); } }

// "https://www.vieent.com/a/b?x=1" -> "vieent.com-a-b-x-1"  (what the file name carries so the PNG can be matched to its link)
function linkSlug(link) {
  let u; try { u = new URL(link); } catch { return "link"; }
  const raw = (u.hostname.replace(/^www\./i, "") + u.pathname + (u.search || "")).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d");
  return raw.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "link";
}

export async function POST(request) {
  sweep();
  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  if (count("bad:" + ip) >= LIMIT_BAD_CODES_PER_IP) return NextResponse.json({ error: "Too many wrong codes. Try again in 10 minutes." }, { status: 429, headers: noStore });
  let given = ""; try { given = clean(decodeURIComponent(request.headers.get("x-access-code") || "")); } catch { given = ""; }
  const tplId = given ? await resolveCode(given) : "";
  if (tplId !== "qr") { add("bad:" + ip); return NextResponse.json({ error: "Wrong access code." }, { status: 401, headers: noStore }); }
  if (count("qr:" + ip) >= LIMIT_PER_IP || count("qr:all") >= LIMIT_GLOBAL) return NextResponse.json({ error: "Too many QR codes just now. Wait a few minutes." }, { status: 429, headers: noStore });

  let b = {}; try { b = await request.json(); } catch { b = {}; }
  const link = String(b.link || "").trim();
  let url; try { url = new URL(link); } catch { url = null; }
  if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.includes(".") || link.length > 1800 || /\s/.test(link)) return NextResponse.json({ error: "Paste one full link that starts with http:// or https:// (no spaces)." }, { status: 400, headers: noStore });
  const target = (QR_SIZES.find((s) => s.id === b.size) || QR_SIZES[1]).px;

  let png, px;
  try {
    const qr = qrcode(0, "M"); qr.addData(link); qr.make();
    const n = qr.getModuleCount() + 8, scale = Math.max(2, Math.round(target / n));
    png = qrPng(link, scale); px = n * scale;
  } catch { return NextResponse.json({ error: "That link is too long to fit in a QR code." }, { status: 400, headers: noStore }); }
  add("qr:" + ip); add("qr:all");

  const name = `${linkSlug(link)} - QR code.png`;
  let who = "public page";
  try { const { data } = await supabaseAdmin.from("picture_codes").select("label").eq("code", given).maybeSingle(); if (data?.label) who = String(data.label).slice(0, 100); } catch { /* the log just says "public page" */ }
  let saved = false, savedName = name, warn = "";
  const hook = clean(process.env.DRIVE_WEBHOOK_URL || process.env.HALLOWEEN_DRIVE_WEBHOOK_URL), secret = clean(process.env.DRIVE_SECRET || process.env.HALLOWEEN_DRIVE_SECRET);
  if (!hook || !secret) warn = "Drive is not set up, the QR was not saved there.";
  else {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const res = await fetch(hook, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow", signal: ctrl.signal, body: JSON.stringify({ secret, action: "qrSave", filename: name, link, px, who, dataBase64: png.toString("base64") }) });
      const j = await res.json().catch(() => null);
      if (j?.ok) { saved = true; if (j.name) savedName = j.name; if (j.logged === false) warn = "Saved in Drive, but the log row could not be written."; }
      else warn = "Drive did not save the QR (" + String(j?.error || `HTTP ${res.status}`).slice(0, 120) + "). Your download still works" + (/Unknown|qrSave|action/i.test(String(j?.error || "")) ? " — the Apps Script needs the v19d update." : ".");
    } catch { warn = "Drive save failed. Your download still works."; } finally { clearTimeout(timer); }
  }
  return NextResponse.json({ ok: true, name: savedName, px, saved, warn, png: png.toString("base64") }, { headers: noStore });   // the Drive link is not returned to the public
}
