import { supabaseAdmin } from "./supabaseAdmin";
import { CODE_TEMPLATES } from "./pictureRenderConfig";
const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();
export const LEGACY_TEMPLATE_ID = "invitation";
export function templateById(id) {
  return CODE_TEMPLATES.find((t) => t.id === id) || null;
}
export async function resolveCode(given) {
  const code = clean(given);
  if (!code || code.length > 64) return "";
  try {
    const { data } = await supabaseAdmin.from("picture_codes").select("template_id, active").eq("code", code).maybeSingle();
    if (data?.active && templateById(data.template_id)) return data.template_id;
  } catch (e) {
  }
  const legacy = clean(process.env.PICTURE_PUBLIC_CODE);
  if (legacy && legacy === code && templateById(LEGACY_TEMPLATE_ID)) return LEGACY_TEMPLATE_ID;
  return "";
}
