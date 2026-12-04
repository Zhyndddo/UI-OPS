// Round 759 — server helpers for the public Phái sinh form: is this label in our database, and which RELEASED songs does it have?
import { labelKey, labelSearchText } from "./labelName";

// exact match (ignoring case, accents, spacing and the "HĐ -" contract prefix) -> the stored label names, [] when the label is not in the Labels list
export async function matchLabelNames(db, label) {
  const key = labelKey(label);
  if (key.length < 2) return [];
  const q = labelSearchText(label).replace(/[%_\\,()]/g, " ").trim().slice(0, 60);
  if (q.length < 2) return [];
  const { data } = await db.from("labels").select("label_name").ilike("label_name", `%${q}%`).limit(40);
  return [...new Set((data || []).map((r) => String(r.label_name || "").trim()).filter((n) => n && labelKey(n) === key))];
}

// released products of those labels (release date today or earlier), newest first; q filters title / artist / DID
export async function labelReleases(db, names, q) {
  const variants = [...new Set(names.flatMap((n) => [n, labelSearchText(n)]).filter(Boolean))];
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const s = String(q || "").trim().replace(/[%_\\,()]/g, " ").slice(0, 60);
  let rq = db.from("releases").select("id, did, title, main_artist, publishing_composer, release_date").in("label", variants).not("release_date", "is", null).lte("release_date", today).order("release_date", { ascending: false }).limit(15);
  if (s) rq = rq.or(`title.ilike.%${s}%,main_artist.ilike.%${s}%,did.ilike.%${s}%`);
  const { data } = await rq;
  const rows = data || [];
  const by = {};
  if (rows.length) {   // producer / mixer from the rights declaration of that product, when there is one
    const { data: decl } = await db.from("rights_declarations").select("release_id, composer, producer, mixer, created_at").in("release_id", rows.map((r) => r.id)).in("status", ["pending", "confirmed"]).order("created_at", { ascending: false });
    for (const d of decl || []) if (!by[d.release_id]) by[d.release_id] = d;
  }
  return rows.map((r) => ({ did: r.did || "", title: r.title || "", artist: r.main_artist || "", release_date: r.release_date || "", composer: by[r.id]?.composer || r.publishing_composer || "", producer: by[r.id]?.producer || "", mixer: by[r.id]?.mixer || "" }));
}
