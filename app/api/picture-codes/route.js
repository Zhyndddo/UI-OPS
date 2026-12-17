// Round 849 — staff (admin / dev) manage the /picture access codes: list, add, switch off/on, delete.
import { NextResponse } from "next/server";
import { supabaseAdmin, getCallerProfile } from "../../../lib/supabaseAdmin";
import { PICTURE_TEMPLATES } from "../../../lib/pictureRenderConfig";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // no 0/O/1/I
function makeCode() { let s = ""; const b = crypto.getRandomValues(new Uint8Array(8)); for (const x of b) s += ALPHA[x % ALPHA.length]; return s; }

async function guard(request) {
  const caller = await getCallerProfile(request);
  if (!caller) return { err: NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore }) };
  if (!["admin", "superadmin", "dev"].includes(caller.role)) return { err: NextResponse.json({ error: "Admins and dev only." }, { status: 403, headers: noStore }) };
  return { caller };
}

export async function GET(request) {
  const g = await guard(request); if (g.err) return g.err;
  const { data, error } = await supabaseAdmin.from("picture_codes").select("code, template_id, label, active, created_by, created_at").order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: /does not exist|schema cache/i.test(error.message) ? "Run sql/pending/add-round849-picture-codes.sql first." : error.message }, { status: 500, headers: noStore });
  return NextResponse.json({ codes: data || [], legacy: !!String(process.env.PICTURE_PUBLIC_CODE || "").trim() }, { headers: noStore });
}

export async function POST(request) {
  const g = await guard(request); if (g.err) return g.err;
  let b = {}; try { b = await request.json(); } catch (e) { /* empty */ }
  const code = String(b.code || "").trim();
  if (b.action === "add") {
    if (!PICTURE_TEMPLATES.some((t) => t.id === b.template_id)) return NextResponse.json({ error: "Unknown template." }, { status: 400, headers: noStore });
    const use = code || makeCode();
    if (!/^[A-Za-z0-9._-]{4,40}$/.test(use)) return NextResponse.json({ error: "Code: 4-40 letters, digits, . _ - (no spaces)." }, { status: 400, headers: noStore });
    const { error } = await supabaseAdmin.from("picture_codes").insert({ code: use, template_id: b.template_id, label: String(b.label || "").trim().slice(0, 120) || null, created_by: String(g.caller.email || g.caller.name || g.caller.role || "").slice(0, 120) });
    if (error) return NextResponse.json({ error: /duplicate/i.test(error.message) ? "That code already exists." : error.message }, { status: 400, headers: noStore });
    return NextResponse.json({ ok: true, code: use }, { headers: noStore });
  }
  if (!code) return NextResponse.json({ error: "Code missing." }, { status: 400, headers: noStore });
  if (b.action === "toggle") {
    const { error } = await supabaseAdmin.from("picture_codes").update({ active: !!b.active }).eq("code", code);
    return error ? NextResponse.json({ error: error.message }, { status: 500, headers: noStore }) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (b.action === "delete") {
    const { error } = await supabaseAdmin.from("picture_codes").delete().eq("code", code);
    return error ? NextResponse.json({ error: error.message }, { status: 500, headers: noStore }) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
}
